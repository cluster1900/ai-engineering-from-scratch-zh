# WorkerPool

> WorkerPool 是由你决定规模的一组 worker pod，每个 pod 都会按照自身的 CPU 和内存上限来上报可用容量。

你创建了一个 actor，发去一个请求，然后去找对应的 pod。集群里根本没有和这个 actor 同名的 pod。这个 actor 跑在一个早于它就存在的 worker pod 里面，而且同一个 pod 里还承载着其他 actor。创建出这些 worker pod 的对象正是 WorkerPool。

读完本节后，你能编写一个 WorkerPool、读懂 `kubectl ate get workers` 的输出，并说清每个容量数字来自哪里。

## 三个 CRD，但里面没有 Actor {#s-workerpool-three-crds-and-no-actor-among-them}

**WorkerPool：** 一个归属于特定 namespace 的 Kubernetes 对象，用于申请若干个同一沙箱类别的 worker pod。

Substrate 会向集群安装三个 CRD，全部位于 `ate.dev` API 组的 `v1` 版本。其中只有 WorkerPool 是你日常经常编写的。SandboxConfig 用于指定某类沙箱的二进制文件，安装器会为每个类别创建默认对象。CSIDriverConfig 属于外部数据卷的预览特性。

```listing
title: 安装完成后集群里的 CRD
source: capture/lab/A-quickstart/60-state.log
lang: text
note: 快速入门完成后采集的状态转储中的三行。
---
csidriverconfigs.ate.dev   Cluster      v1(storage)   2026-11-12T10:05:33Z
sandboxconfigs.ate.dev     Cluster      v1(storage)   2026-11-12T10:05:33Z
workerpools.ate.dev        Namespaced   v1(storage)   2026-11-12T10:05:33Z
```

Actor、ActorTemplate 和 atespace 都不在这张列表里。它们是 Postgres 中由 `ate-api-server` 提供服务的记录，因此 `kubectl get` 查不到它们 {{run}}。管理池用 `kubectl`，管理跑在池上的所有对象用 `kubectl ate`。

## 我们使用的池 {#s-workerpool-the-pool-we-used}

本手册的大部分实测数据都来自下面这个池。它申请了两个 gVisor worker，每个配置 2 颗 CPU 和 3 GiB 内存。

```listing
title: 包含两个 worker 的 WorkerPool
source: capture/lab/C-resume-vs-size/pool.yaml
lang: yaml
note: 池定义上方的 Namespace 对象已删节。
---
apiVersion: ate.dev/v1
kind: WorkerPool
metadata:
  name: ballast
  namespace: lab-c
  labels:
    workload: ballast
spec:
  replicas: 2
  workerImage: localhost:5001/ateworker-gvisor@sha256:ad6957f41bccaa8bb5f3eb5b34b7812babb862f1a3187a11578c21a7d799491c
  sandboxClasses:
  - name: gvisor
  template:
    resources:
      limits:
        cpu: "2"
        memory: 3Gi
      requests:
        cpu: 500m
        memory: 3Gi
```

其中四个字段决定了核心行为 {{code}}：

- `spec.replicas` 是 worker pod 的数量。WorkerPool 带有 `scale` 子资源，因此 `kubectl scale` 和自动扩缩容组件都可以调整它。
- `spec.workerImage` 是对应沙箱类别的 worker 二进制镜像。`gvisor` 使用 `ateworker-gvisor`，`microvm` 使用 `ateworker-microvm`。
- `spec.sandboxClasses` 在 v1.0.0 中只能填一项，且创建后不能更改其 `name`。[沙箱类别](#s-sandbox-classes)一节对比了两种类别。
- `spec.template.resources.limits` 决定每个 worker 的容量，是整份对象里最关键的字段。

标签 `workload: ballast` 写在池对象自身的 `metadata.labels` 下。ActorTemplate 通过 `workerSelector.matchLabels` 匹配池时，读取的正是池对象上的标签。写在 `spec.template.labels` 下的标签只会传给 Deployment 及其 pod，不影响该池接收哪些 actor {{code}}。

选择器是模板与池之间唯一的关联。池所在的 namespace 和 Kubernetes RBAC 都不会限制哪些模板可以选中它 {{code}}。actor 还可以追加自己的 `workerSelector`，从而进一步缩小模板的选择范围，修改会在下一次恢复时生效。请给每个池贴上只有目标模板才会使用的专属标签。

## 从池定义到已注册的 worker {#s-workerpool-from-the-pool-to-a-registered-worker}

```figure
id: fig-4-1
kind: flow
title: 从一个 WorkerPool 到两个已注册的 worker
claim: WorkerPool 会生成 worker pod 的 Deployment，每个 pod 都会对应一条按其 pod 上限上报容量的 Worker 记录.
caption: 从左到右阅读。灰色代表 Kubernetes，蓝色代表 Substrate 控制平面，紫色代表 worker 侧。每个 worker 下方的数字来自 kubectl ate get workers 的一行输出。 From capture/lab/C-resume-vs-size/pool.yaml and capture/lab/I-capacity/02-workers-when-full.txt.
```

从写下 YAML 到 worker 可以承接 actor，中间有四个步骤 {{code}}：

1. `ate-controller` 读取 WorkerPool，创建一个副本数相同的 Deployment。每个 pod 都带有标签 `ate.dev/worker-pool`。
2. `ate-controller` 监听这些 pod，在 `ate-api-server` 中为每个 pod 创建一条 Worker 记录，记录名就是 pod 的 UID。
3. 节点上的 `atelet` 注册该 worker，并上报它能运行哪些沙箱运行时。
4. 等 pod 进入 Ready 状态后，Worker 转入 `WORKER_STATE_ACTIVE`。只有活跃状态的 worker 才会接收 actor。

**Worker：** `ate-api-server` 中对应单个 worker pod 的记录，包含它的状态、总容量以及已被 actor 预订的资源量。

Worker 有三种状态。`WORKER_STATE_UNAVAILABLE` 表示已注册但尚未 Ready。`WORKER_STATE_ACTIVE` 表示可以承接 actor。`WORKER_STATE_DRAINING` 表示 pod 正在终止，worker 进入该状态后不会再离开。

终止中的 worker pod 故意退出得很慢。控制器会把它的终止宽限期设为 3,600 秒，而 worker 会给上面的 actor 最多 30 分钟来停机 {{code}}。因此，对跑着 actor 的池做滚动发布可能会耗时这么久。

## `kubectl ate get workers` 展示的内容 {#s-workerpool-what-kubectl-ate-get-workers-shows}

我们在池上同时运行四个各占 1 颗 CPU 的 actor 时执行了这条命令。

```listing
title: 两个 worker 均已满载
source: capture/lab/I-capacity/02-workers-when-full.txt
lang: text
---
NAME                                   POOL      STATE                 ACTORS   CPU(MILLICORES)   MEMORY         POD                              AGE
b17a6492-9643-42f1-bfdb-8bb88ee46772   ballast   WORKER_STATE_ACTIVE   2/1000   2000/2000         512Mi/3008Mi   lab-c/ballast-65cf95d875-bzgjd   114s
ee4ba8b4-dbfa-4555-a621-7cf7662c1091   ballast   WORKER_STATE_ACTIVE   2/1000   2000/2000         512Mi/3008Mi   lab-c/ballast-65cf95d875-f65dl   114s
```

中间三列各自都是一对数值：已预订量在前，总容量在后。

| 列名 | 总容量来源 | 我们测试池中的数值 |
|---|---|---|
| `ACTORS` | worker 参数 `--max-actors`，默认 1000 | 2 / 1000 |
| `CPU(MILLICORES)` | worker 容器的 CPU 上限 | 2000 / 2000 |
| `MEMORY` | 内存上限减去 worker 为自身预留的部分 | 512Mi / 3008Mi |

worker 从 3 GiB 上限里为自己留了 64 MiB，所以上报容量为 3008Mi。上限设为 1 GiB 的示例池上报 960Mi，扣除的同样是 64 MiB {{run}}。

已预订一侧是当前运行在该 worker 上的所有 actor 在各自 ActorTemplate 中声明的上限之和。这里每个 actor 声明了 1000 毫核和 256 MiB。两个 actor 就占满了全部 CPU 容量，而内存只占了六分之一。此时 worker 已满，瓶颈在 CPU。

`cpuMillicores` 有双重作用。worker 不仅用它做放置记账，还会把它按每 100 ms 周期的 CPU 配额写入沙箱 {{code}}。文档说明节点内核会把 actor 节流到这个配额以内 {{docs}}。

这项配额是一道硬上限。我们用一个执行固定循环步数的程序做了测试，该任务在单颗空闲核上约需 5 秒。我们分别用 1 线程和 4 线程在四个模板下运行，并在每次运行前后从节点上读取该 actor 的 cgroup CPU 时间。

**我们实测了**第二台 x86 服务器虚拟机（16 vCPU、23 GB）上的表现，表格每行跑三次。测试池包含一个 Kubernetes 上限为 6 CPU 的 worker pod。

| `cpuMillicores` | 线程数 | 墙钟耗时（s） | 实际消耗宿主机核数 |
|---|---|---|---|
| 250 | 1 | 27.1 到 27.6 | 0.25 |
| 250 | 4 | 26.5 到 27.9 | 0.25 |
| 500 | 1 | 12.7 到 13.1 | 0.50 到 0.51 |
| 500 | 4 | 12.4 到 12.8 | 0.50 |
| 1000 | 1 | 4.9 到 5.4 | 1.01 |
| 1000 | 4 | 5.3 到 5.5 | 1.00 到 1.01 |
| 2000 | 1 | 4.1 到 4.5 | 1.12 |
| 2000 | 4 | 1.38 到 1.42 | 1.96 到 2.01 |

```figure
id: fig-4-1b
kind: chart
title: actor 在四种 CPU 上限下实际消耗的宿主机核数
claim: 在 250、500 和 1000 毫核上限下，actor 实际消耗 0.25、0.50 和 1.0 颗宿主机核心，在 2000 毫核下则需要四个线程才能跑满 2.0 核.
caption: 纵轴为相对模板上限实际消耗的核数。实线代表 1 线程，虚线代表 4 线程，每个点对应一次运行。细虚线代表上限本身。 From capture/lab/summary/cpu-limit-x86.json.
```

actor 从未超出它声明的宿主机核数上限。在 1000 毫核及以下，4 线程拿到的 CPU 并不比 1 线程多。同样的计算量，在 250 毫核下的耗时是 1000 毫核下的 5.4 倍。只有一行不受上限约束：2000 毫核下单线程只用了 1.12 核，因为单个线程本来就只能跑满一颗核，而 4 线程则吃满了整个上限。

这道硬上限是通过 worker pod cgroup 内部为每个 actor 单独建子 cgroup 实现的。worker pod 的 `cpu.max=600000 100000`，对应其 6 CPU 的 Kubernetes 上限。在它下面，每个 actor 都有一个以自身 uid 加 `_sandbox` 后缀命名的子 cgroup，其 `cpu.max` 正是模板上限，该 actor 的 gVisor 进程就跑在里面。

```listing
title: 节点上报的四个 actor 的 CPU 配额
source: capture/lab/Q-network/n-cpu-limit/42-cgroup-after.txt
lang: text
note: 完整文件，在实验结束后读取。各列依次为毫核上限、微秒级配额与周期，以及 cgroup 计数器。
---
250 25000/100000 usage_usec 41467478 nr_periods 1672 nr_throttled 1649 throttled_usec 428931388 
500 50000/100000 usage_usec 38723256 nr_periods 793 nr_throttled 765 throttled_usec 157096786 
1000 100000/100000 usage_usec 31895780 nr_periods 345 nr_throttled 312 throttled_usec 30529410 
2000 200000/100000 usage_usec 23220151 nr_periods 204 nr_throttled 38 throttled_usec 854079 
```

由此引出沙箱内部的两个容易误导人的事实。

- **actor 自己看不到配额上限。** 在全部四种上限下，测试程序都读到了 2 颗 CPU，而且无法读取 cgroup 文件。根据 CPU 数量自动设定线程池大小的运行时，在 250 毫核下照样会按 2 核开线程。
- **在被节流的沙箱内部读取的 CPU 时间是不准的。** 在 250 毫核、1 线程下，程序自己上报消耗了 22 到 24 秒 CPU 时间，但同一次运行在宿主机上实际只用了 6.9 秒。切勿在 actor 内部用 `getrusage` 或 `/proc` 统计 CPU 消耗，必须读节点上的 cgroup。

第二个事实解释了我们早先的一次误判。当时一条示例命令在 500 毫核上限下于 2.38 秒墙钟时间内上报了 2.0 秒 CPU 时间，表面上看起来像是没有限流。其实那 2.0 秒读自沙箱内部，不能作数。[工具沙箱](#s-a-tool-sandbox)记录了那次实验与订正。

我们每次只测了一个 actor。内存上限以及同一 worker 上多个繁忙 actor 共存时的 CPU 限流留待下一版测试。表中还有一行现象尚未解释：在 2000 毫核下，4 线程跑完同样工作只消耗了 2.8 秒宿主机 CPU，而 1 线程消耗了 4.6 到 5.1 秒。

已挂起的 actor 不占用任何预订量。该命令只统计正在运行的 actor。

有两个 `kubectl` 的习惯在这条命令上不适用。它没有 `-A` 参数，默认就会列出所有 namespace 的 worker。它支持四个过滤项：`-n` 按单个 Kubernetes namespace 过滤，`-l` 按池标签过滤，`-a` 过滤正承载某 atespace actor 的 worker，以及 `--sandbox-class`。

## 不设上限的池会上报整台节点的容量 {#s-workerpool-a-pool-without-limits-reports-the-whole-node}

kagent v1.0.0 默认安装了一个名为 `kagent-default` 的池，完全没有配置 `resources`。我们在一台 16 vCPU、31 GiB 的虚拟机上查看了它的 worker。

```listing
title: 未设资源上限的池所对应的 worker
source: capture/lab/K-kagent/inventory/workers-end.txt
lang: text
---
NAME                                   POOL             STATE                 ACTORS   CPU(MILLICORES)   MEMORY         POD                                      AGE
6dfb9d1d-cce7-4e42-af53-799a4132fa5d   kagent-default   WORKER_STATE_ACTIVE   0/1000   0/16000           0/32797744Ki   kagent/kagent-default-679c58c6cb-pljdk   19m
```

这个 worker 宣称拥有节点上的全部 16 颗 CPU 和全部内存。Substrate 文档称未设上限的 worker 会上报 0 且不受限制，但我们的实测与之相反：worker 读取了整台节点的规格并直接上报。也有用户在更大的集群上报告了相同现象 {{issue #3479}}。

结果就是一份毫无保障的虚假容量。因为 pod 没设上限，Kubernetes 根本没有为它预留任何资源。同一台节点上的第二个池也会再次宣称拥有同样的 16 颗 CPU，而控制平面、数据平面和 Postgres 也全跑在这台节点上。[Substrate 上的 kagent 1.0](#s-kagent-on-substrate)展示了这个 worker 在负载下的实际表现。

我们的立场：务必给每个池设置 `limits`，并且把内存的 request 设成与 limit 相等。这样一来，worker 上报的内存才是 Kubernetes 真正预留好的内存。Kubernetes 对 CPU 也只保证到 request 为止。前面那个例子申请了 500 毫核却上报 2 颗 CPU。如果要求 actor 必须拿到它们预订的 CPU，请把 CPU 的 request 也设成与 limit 相等。[规划池容量](#s-sizing-a-pool)会把这条原则换算成具体数字。

在把池交给业务团队之前，还有一点安全边界必须清楚。worker pod 以 root 身份运行，拥有 `SYS_ADMIN` 和 `NET_ADMIN` 权限，且 seccomp 配置为 unconfined {{run}}。真正隔离 actor 的是 pod 里面的沙箱。pod 本身并没有把 worker 与宿主机节点隔离开，因此请把池部署在受信任的节点上。

```takeaways
- 管理 WorkerPool 用 kubectl，管理 worker、actor 和模板用 kubectl ate。
- 把用于匹配的标签写在池的 metadata.labels 下，模板只读这里。
- 为每个池设置 CPU 和内存 limits，并让内存 request 等于 limit。
- 看 kubectl ate get workers 的每组斜杠数值时，前面是已预订，后面是总容量。
- 把 cpuMillicores 视为单个 actor 的硬上限，并在模板里自行配置线程数。
- 统计 actor 的 CPU 消耗必须读取节点上的 cgroup，绝不要在沙箱内部读。
- 做好心理准备：池的滚动更新最多可能等待运行中的 actor 30 分钟。
```

Sources: capture/lab/summary/demos-x86.json, capture/lab/N-demos/tool-sandbox/tasks.tsv, capture/lab/summary/cpu-limit-x86.json, capture/lab/Q-network/n-cpu-limit/40-work.tsv, capture/lab/Q-network/n-cpu-limit/42-cgroup-after.txt, capture/lab/Q-network/n-cpu-limit/22-cgroup-250.txt, capture/lab/Q-network/n-cpu-limit/41-info-250.json, capture/lab/Q-network/n-cpu-limit/03-worker-pod-resources.json, capture/lab/Q-network/n-cpu-limit/10-burn.tsv, capture/lab/A-quickstart/60-state.log, capture/lab/C-resume-vs-size/pool.yaml, capture/lab/C-resume-vs-size/tmpl-0.yaml, capture/lab/I-capacity/02-workers-when-full.txt, capture/lab/I-capacity/03-actors-when-full.txt, capture/lab/I-capacity/14-workers-full.txt, capture/lab/K-kagent/inventory/workers-end.txt, capture/lab/K-kagent/inventory/workerpools.yaml, capture/lab/K-kagent/inventory/worker-pod-spec.json; api/infra/k8s/ate/v1/workerpool_types.go, cmd/atecontroller/internal/controllers/workerpool_apply.go, cmd/atecontroller/internal/workersync/syncer.go, cmd/ateworker-gvisor/main.go, cmd/ateworker-gvisor/memory.go, api/ateapi/v1/ateapi.proto (Worker, WorkerStatus, WorkerState), cmd/kubectl-ate/internal/cmd/worker.go at v1.0.0; docs/reference/api-guide.md at v1.0.0; issue https://github.com/agent-substrate/substrate/issues/3479.
