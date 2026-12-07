# ActorTemplate 与黄金快照

> Substrate 会为每个 ActorTemplate 拍摄一次快照，此后创建的 actor 都以挂起状态从该快照起步，因此首次调用需要承担一次恢复开销。

你的智能体镜像需要几秒钟才能导入依赖库并加载工具。使用 Deployment 时，每个新 pod 都要把这几秒重付一遍。Substrate 把这项开销前移到了模板阶段。它会先启动镜像一次、拍下快照，之后每个新 actor 都基于这份快照创建。开销并不会凭空消失：发往新 actor 的第一个请求会恢复这份快照，而且恢复耗时随快照中的内存量增长。

读完本节后，你能编写一个 ActorTemplate、确认它的黄金快照已经就绪，并预估新 actor 的首次调用耗时。

## 我们使用的模板 {#s-actortemplate-and-the-golden-snapshot-the-template-we-used}

**ActorTemplate：** 对 actor 的完整描述，包括容器、资源上限、数据卷、可运行它的 worker pool 以及快照设置。模板归属于单个 atespace，由 `ate-api-server` 存入 Postgres。它不是 Kubernetes 对象，因此 `kubectl get` 不会列出它。

下面这份模板来自我们的五组恢复测试之一。这个 actor 是一个小型 Go 服务，它会常驻持有 200 MiB 随机字节并统计收到的请求次数。

```listing
title: 持有 200 MiB 内存的 ActorTemplate
source: capture/lab/C-resume-vs-size/tmpl-200.yaml
lang: yaml
note: 完整文件。我们用 kubectl ate create actor-template -f 创建了它。
---
metadata:
  atespace: lab-c
  name: ballast-200
workerSelector:
  matchLabels:
    workload: ballast
containers:
- name: ballast
  image: localhost:5001/ballast@sha256:93dba82ad560e7fc4ccb2a33a63d64713b519a7895ba3fd98130ce789eab7fd3
  command:
  - /ballast
  - --mb=200
  wakeupProbe:
    httpGet:
      path: /readyz
      port: 80
resources:
  limits:
    cpuMillicores: 1000
    memoryBytes: 478150656
snapshotConfig:
  preferredFidelity: SNAPSHOT_FIDELITY_MEMORY
```

有五个字段决定 actor 的行为。

- `image` 必须指定镜像摘要（digest），只写标签（tag）会被拒绝 {{code}}。我们用的是普通 `docker build` 打出来的 `scratch` 镜像，没有针对 Substrate 做任何改动。
- `resources.limits` 必须同时填写两项数值 {{code}}。调度器会按这两项向 worker 的容量记账，[第 4.1 节](#s-workerpool)会展开说明。
- `workerSelector` 用于匹配 WorkerPool 对象上的标签。[第 3.6 节](#s-atespaces)说明为什么 pool 所在的 namespace 不起作用。
- `wakeupProbe` 是每次恢复时都会执行的就绪探针。只有探针通过后，actor 才会进入 `ACTOR_STATE_RUNNING` {{docs}}。
- `preferredFidelity` 指定快照保留多少状态。[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)对比了三个保真度级别。

模板一旦创建就不可修改，API 也没有提供更新模板的调用 {{code}}。要发布新代码，需要创建一个新模板，再用 `kubectl ate update actor --template` 迁移每个已挂起的 actor {{docs}}。

我们用镜像不同的两个模板实测了这项迁移操作。如果 actor 正在运行，更新请求会被拒绝。

```listing
title: 在运行中的 actor 上更换模板
source: capture/lab/V-validation/06-template-move/10-move.tsv
lang: text
note: 追踪日志中的一行。行首的时间和事件名已删节。
---
…Error: failed to update actor: rpc error: code = FailedPrecondition desc = actor must be ACTOR_STATE_SUSPENDED to change its actor template (got: ACTOR_STATE_RUNNING) 
```

对已挂起的 actor 执行更新则会成功，随后的下一次调用会运行新镜像。内存中的计数器重新从 1 开始，根文件系统上的计数器也是如此。`durableDir` 卷上的计数器则继续递增到 4。也就是说，这次迁移保留了 `durableDir` 卷，并丢弃了旧的内存快照。带外部卷的迁移留待下一版测试。操作前请先挂起 actor，并预期下一次调用会对新镜像执行一次冷启动。

## 黄金快照只构建一次 {#s-actortemplate-and-the-golden-snapshot-the-golden-snapshot-is-built-once}

**黄金快照：** Substrate 从新模板启动一个临时 actor 并为其拍下的快照。Substrate 会把它存放在一个名为黄金 tag 的标签下，该模板此后创建的每个新 actor 都从这个 tag 起步。

`ate-api-server` 分四步构建黄金快照 {{docs}}。

1. 在模板所属的 atespace 中创建一个临时黄金 actor，并将其恢复运行。
2. 等待该 actor 就绪。如果某个容器没有配置 `wakeupProbe`，还会额外等待 20 秒 {{code}}。
3. 按模板的 `preferredFidelity` 挂起该 actor，并将快照复制到已发布的 tag 下。
4. 删除临时黄金 actor，并把该 tag 写入模板的 status 中。

我们 kagent 集群上 `ate-api-server` 的日志完整记录了一个模板的这四个步骤。

```listing
title: 一个模板的黄金 actor：从创建到删除
source: capture/lab/K-kagent/logs/actor-state-changes.tsv
lang: text
note: 文件的前七行。各列依次为时间、actor 的 uid、操作和新状态。
---
2026-11-12T10:16:44.165402326Z	dd7b8625-0d96-4d7d-89da-4ec9cc3b914a	create	suspended
2026-11-12T10:16:44.178659651Z	dd7b8625-0d96-4d7d-89da-4ec9cc3b914a	resume	resuming
2026-11-12T10:16:54.017864285Z	dd7b8625-0d96-4d7d-89da-4ec9cc3b914a	resume	running
2026-11-12T10:16:54.03004179Z	dd7b8625-0d96-4d7d-89da-4ec9cc3b914a	suspend	suspending
2026-11-12T10:16:54.180722259Z	dd7b8625-0d96-4d7d-89da-4ec9cc3b914a	suspend	suspended
2026-11-12T10:16:54.238242923Z	dd7b8625-0d96-4d7d-89da-4ec9cc3b914a	delete	deleting
2026-11-12T10:16:54.328177186Z	dd7b8625-0d96-4d7d-89da-4ec9cc3b914a	delete	deleted
```

时间戳显示恢复阶段花了 9.84 秒，因为黄金 actor 是唯一需要从零启动镜像的 actor。挂起阶段仅用了 0.15 秒。该模板采用仅保存文件的保真度，所以快照里不含内存数据。

构建黄金快照只需承担一次完整的应用启动开销。

**我们实测了** x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上的一个 Python 服务模板，样本量 n=1。该服务在启动时会构造一个包含一百万个值的字典。在 `create actor-template` 之后 39.3 秒，黄金 tag 就绪。首次请求到达时进程已经存活 32.9 秒，可见大部分时间都花在 gVisor 下的应用启动上。随后用五个新 actor 测试，基于该模板的新 actor 响应首次调用的中位耗时为 0.63 秒。[第 3.3 节](#s-suspendactor-and-resumeactor)会展示这个服务的代码。

模板创建完成的那一刻，黄金 tag 还没有生成。在恢复测试中，我们在创建五个模板 21 秒后查看了列表。

```listing
title: 创建 21 秒后的五个模板
source: capture/lab/C-resume-vs-size/02-templates.txt
lang: text
note: 完整文件。1,000 MiB 的模板此时尚无黄金 tag。
---
ATESPACE   NAME           GOLDEN TAG                             ERROR   AGE
lab-c      ballast-0      e32029d7-3d9b-4212-8953-e88d7cede5b4           21s
lab-c      ballast-1000                                                  20s
lab-c      ballast-200    b9f97b82-b187-419d-8789-6c8c7b8a6c8c           20s
lab-c      ballast-50     0382e2fc-99db-461a-8845-a90d93484443           21s
lab-c      ballast-500    2fa7aaf9-1fe8-4076-9350-af27ba338a6b           20s
```

到第 118 秒再次查看时，五个模板就都有了 tag。在创建 actor 之前，务必先等 `GOLDEN TAG` 列出现值。提前创建的 actor 不会记录任何快照。它在首次调用时会从镜像冷启动，并一直维持这次冷启动状态，直到自己第一次被挂起 {{docs}}。

我们实测了这种竞态条件。我们在创建模板后紧接着创建 actor，`create actor` 返回了成功。

```listing
title: 在黄金快照存在之前创建的 actor
source: capture/lab/V-validation/05-golden-race/10-race.tsv
lang: text
note: 追踪日志中的四行。actor rc1 创建得更早，actor rc2 在黄金 tag 就绪后创建，中间的行已删节。
---
2026-11-12T12:49:47.365Z	rc1-state	ACTOR_STATE_SUSPENDED	-	
2026-11-12T12:49:48.542Z	rc1-first-call	200	0.983729	tag=v3 count=1 mb=200 fill=random sum=26936 rootfs=-1 data=-1 pid=1 process_age_s=0.8 child[none]
…
2026-11-12T12:50:00.900Z	golden-ready	waited 11.137 s more
2026-11-12T12:50:01.888Z	rc2-state-new	ACTOR_STATE_SUSPENDED	-	SNAPSHOT_OWNER_TAG:SNAPSHOT_FIDELITY_MEMORY:SNAPSHOT_STORAGE_STATE_COMPLETED:gen1
```

**我们实测了**这一场景一次，测试环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），使用一个 200 MiB 的 actor。抢先创建的 actor 处于 `ACTOR_STATE_SUSPENDED` 状态，快照列表为空。它的首次调用是冷启动，耗时 0.98 秒。11 秒后黄金 tag 就绪，此后创建的新 actor 首次调用耗时 0.93 秒。对另一个模板抢先创建的五个 actor，在 25 秒后依然没有任何快照。

因此，提前创建的 actor 永远不会事后接管黄金快照。它只有在自己第一次挂起时才会获得快照。我们的测试 actor 不到一秒就能启动，所以两次首次调用的耗时差不多。如果换成一个需要 30 秒才能启动的应用，抢先创建的 actor 在首次调用时就得白白等上 30 秒。

你可以通过 `snapshotConfig.goldenSnapshotConfig.mode: GOLDEN_SNAPSHOT_MODE_DISABLED` 关闭黄金快照 {{code}}。关闭后，每个新 actor 都会直接从镜像启动。

## 新 actor 以挂起状态起步 {#s-actortemplate-and-the-golden-snapshot-a-new-actor-starts-suspended}

`kubectl ate create actor` 只在 Postgres 中写入一行记录，不接触任何 worker，因此执行耗时与模板无关。新创建的 actor 处于挂起状态。只要创建那一刻模板已经有黄金 tag，这个新 actor 就会立刻自带一份快照。

```listing
title: 刚创建完时的 actor my-counter-1
source: capture/lab/B-lifecycle/00-actor-before.json
lang: json
note: sandboxRuntime 块和文件末尾已删节。
---
{
  "actorTemplate": {
    "atespace": "ate-demo-counter",
    "name": "counter"
  },
  "metadata": {
    "atespace": "ate-demo-counter",
    "createTime": "2026-11-12T10:13:40.987568669Z",
    "name": "my-counter-1",
    "uid": "6f80f612-7547-4f5b-b3ab-831595621806",
    "updateTime": "2026-11-12T10:13:40.987568669Z",
    "version": "1"
  },
  "status": {
    "lastAssignedGeneration": 1,
    "snapshots": [
      {
        "actorTemplateUid": "71a3a39c-5f37-4d6e-937f-9c314fea7668",
        "durableSnapshot": {
          "object": {
            "snapshotUri": "gs://ate-snapshots/atespaces/ate-demo-counter/tags/ad19ee28-1519-432a-bcc5-40cf99cce3ca"
          },
          "state": "SNAPSHOT_STORAGE_STATE_COMPLETED"
        },
        "fidelity": "SNAPSHOT_FIDELITY_MEMORY",
        "generation": 1,
        "owner": "SNAPSHOT_OWNER_TAG",
        …
    "state": "ACTOR_STATE_SUSPENDED"
  }
}
```

重点看三个字段。`state` 为 `ACTOR_STATE_SUSPENDED`，说明此时还没有任何沙箱。`owner` 为 `SNAPSHOT_OWNER_TAG`，说明该 actor 借用了黄金 tag 的快照，本身还没有专属快照。URI 中包含 `tags` 路径段，里面不带 actor 的 uid。只有等到第一次挂起时，actor 才会写出属于自己的快照。

```figure
id: fig-3-1
kind: flow
title: 从 ActorTemplate 到首次调用
claim: Substrate 为每个模板构建一次黄金快照，此后创建的 actor 都以挂起状态从该快照起步.
caption: 上排每个模板执行一次，下排每个 actor 执行一次。编号与图例对应。名称与秒数取自 x86 服务器虚拟机上的恢复测试。 From capture/lab/C-resume-vs-size/10-local.tsv and capture/lab/C-resume-vs-size/02-templates.txt.
```

## 首次调用承担恢复开销 {#s-actortemplate-and-the-golden-snapshot-the-first-call-pays-for-the-restore}

发往新 actor 的第一个请求会恢复黄金快照。对于小型 actor，这几乎难以察觉。对于大型 actor，这往往是它一生中响应最慢的一次请求。

| 模板中的内存量 | 新 actor 首次调用中位数 | 5 次测试最快与最慢 | 同一 actor 后续恢复中位数 |
|---|---|---|---|
| 0 MiB | 0.23 s | 0.22 到 0.24 s | 0.22 s |
| 50 MiB | 0.25 s | 0.24 到 0.40 s | 0.24 s |
| 200 MiB | 0.62 s | 0.56 到 0.86 s | 0.47 s |
| 500 MiB | 5.76 s | 1.86 到 6.76 s | 1.07 s |
| 1,000 MiB | 6.60 s | 3.46 到 12.75 s | 2.16 s |

**我们实测了**这些耗时，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），使用 gVisor，每个内存规格各测五个新 actor。每次耗时都是通过 `kubectl ate proxy` 发起单个请求、在客户端侧测得的时间。同一路径下发往已运行 actor 的请求只需 0.06 秒。后续恢复列是从节点本地快照进行 10 次恢复的中位数。全部 25 个 actor 的 `kubectl ate create actor` 都在 0.20 到 0.26 秒内返回。

```figure
id: fig-3-1b
kind: chart
title: 新 actor 首次调用耗时与内存大小的关系
claim: 在 1,000 MiB 时，新 actor 的首次调用耗时 3.5 到 12.7 秒，而后续恢复只需 2.2 秒.
caption: 每个蓝绿色点是一个新 actor 的首次调用，每个规格各五个，蓝绿色折线连接中位数。紫色折线是单个 actor 从节点进行十次后续恢复的中位数。测于 x86 服务器虚拟机。 From capture/lab/summary/resume-x86.json.
```

在 200 MiB 及以下，首次调用的耗时与后续恢复大致相当。到了 500 MiB 及以上，首次调用耗时达到后续恢复的三到五倍，而且波动幅度很大。我们没有找到这种波动的原因，但可以确认节点把数据存在了哪里。节点的 `snapshot-cache` 目录占用了 1,765 MiB，而我们五个模板的快照大小加起来正好是 1,760 MiB。

我们的立场：黄金快照适合用来消化耗时的启动代码，但不适合存放大块内存。如果你的模板占用超过约 200 MiB 内存，最好在用户发起请求前先给每个新 actor 发一次预热请求。请使用不会改变状态的请求：我们的计数器每次调用都会加一。发完之后再将其挂起。之后从节点副本恢复时，耗时就会沿着下方那条更低的曲线走。

```takeaways
- 用摘要（digest）固定模板的镜像版本，并同时设置两项资源上限。
- 为每个容器配置 wakeupProbe，避免构建黄金快照时多等 20 秒。
- 先等待 GOLDEN TAG 列出现，再创建第一个 actor。
- 发布新代码时先建新模板，将每个 actor 挂起后再迁移。
- 对内存较大的新 actor，在用户访问前先发一次不改状态的请求。
```

Sources: capture/lab/summary/resume-x86.json, capture/lab/C-resume-vs-size/tmpl-200.yaml, capture/lab/C-resume-vs-size/02-templates.txt, capture/lab/C-resume-vs-size/09-templates-at-start.txt, capture/lab/C-resume-vs-size/10-local.tsv, capture/lab/C-resume-vs-size/20-storage-footprint.txt, capture/lab/C-resume-vs-size/00-image.txt, capture/lab/B-lifecycle/00-actor-before.json, capture/lab/K-kagent/logs/actor-state-changes.tsv, capture/lab/summary/kagent-turns-x86.json, capture/lab/summary/footprint-x86.json, capture/lab/summary/validation-memory-x86.json, capture/lab/V-validation/02-python-runtime/10-python.tsv, capture/lab/V-validation/05-golden-race/10-race.tsv, capture/lab/V-validation/06-template-move/10-move.tsv. Agent Substrate v1.0.0: api/ateapi/v1/ateapi.proto (ActorTemplate, GoldenSnapshotMode, Snapshot, SnapshotOwner), cmd/ateapi/internal/controlapi/template_reconciler.go (goldenSnapshotWarmup), docs/reference/api-guide.md (The Golden Snapshot, Container Wakeup Probe, UpdateActor).
