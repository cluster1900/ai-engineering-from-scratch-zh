# Atespace 与命名体系

> atespace 在 Substrate API 中对 actor、模板和 tag 分组，它并不是 Kubernetes namespace，尽管两者经常同名。

你跑了 `kubectl get ns` 想找自己的 actor 住在哪里。你看到了一个和示例同名的 namespace，里面有 worker pod，却看不到任何 actor。接着你给新团队建了第二个 atespace，结果里面的模板依然跑到了第一个团队的池子上。这两种现象背后的原因只有一个：Substrate 维护着两套各自独立的命名空间，彼此之间只靠标签相连。

读完本节后，你能创建一个 atespace 并在其中为 actor 和模板命名。你还能通过模板正确选中 worker pool，并根据 URI 在对象存储里定位快照。

## Atespace 不是 namespace {#s-atespaces-an-atespace-is-not-a-namespace}

**Atespace：** Substrate API 中用来归集 actor、ActorTemplate 和 tag 的逻辑分组。atespace 是 Postgres 里的一行记录。在其中创建任何资源前必须先创建它，而且只有当它为空时才能删除 {{docs}}。

| 对象 | 存放位置 | 查看方式 |
|---|---|---|
| Atespace | Substrate API，全局作用域 | `kubectl ate get atespaces` |
| Actor | Substrate API，归属单个 atespace | `kubectl ate get actors -a <atespace>` |
| ActorTemplate | Substrate API，归属单个 atespace | `kubectl ate get actor-templates -a <atespace>` |
| Tag | Substrate API，归属单个 atespace | `kubectl ate get tags -a <atespace>` |
| 访问策略 | Substrate API，每个 atespace 一份 | [第 5.2 节](#s-access-policies) |
| WorkerPool、worker pod | Kubernetes，归属单个 namespace | `kubectl get workerpools -n <namespace>` |
| Worker 记录 | Substrate API，全局作用域 | `kubectl ate get workers` |

在我们的测试环境里，我们给这两类对象起了相同的名字。这只是我们自己的约定，Substrate 并没有这么要求。

```listing
title: 我们给 namespace、WorkerPool 和 atespace 起的名称
source: capture/lab/_scripts/c1-ballast-setup.sh
lang: bash
note: 准备恢复测试的脚本片段。池规格以及三部分之间的行已删节。
---
kind: Namespace
metadata:
  name: lab-c
…
kind: WorkerPool
metadata:
  name: ballast
  namespace: lab-c
  labels:
    workload: ballast
…
kubectl apply -f pool.yaml
kubectl ate create atespace lab-c 2>&1 | tail -1
```

`kubectl apply` 把 namespace 和池写入 Kubernetes。`kubectl ate create atespace` 通过 `ate-api-server` 往数据库写了一行。快速入门示例也用 `ate-demo-counter` 做了同样的同名安排，导致新手容易以为两者是同一个对象。

```figure
id: fig-3-6
kind: tree
title: atespace 与 Kubernetes namespace 对比
claim: atespace 容纳模板、actor 和 tag，namespace 容纳 worker pool，两者之间仅由标签选择器连接.
caption: 两棵树均从上往下阅读。左树存于 Postgres，右树存于 Kubernetes。虚线箭头表示模板的 workerSelector。名称取自恢复测试。 From capture/lab/_scripts/c1-ballast-setup.sh and capture/lab/C-resume-vs-size/tmpl-200.yaml.
```

atespace 是权限控制的边界。授予某个 atespace 的角色会覆盖其中的每一个 actor 和模板，系统没有面向单个 actor 的授权粒度 {{docs}}。不要复用已删除 atespace 的名称。官方文档警告，曾授权给旧 atespace 的请求有可能访问到同名的新 atespace {{docs}}。

## WorkerPool 选择可跨 namespace {#s-atespaces-pool-selection-crosses-namespaces}

模板通过 `workerSelector.matchLabels` 选择 worker。调度器拿这些标签去比对 WorkerPool 对象本身上的标签，它既不看 pod 上的标签，也不看池所在的 namespace {{code}}。每个 worker 都会带一份其 WorkerPool 对象的标签副本，调度器直接拿这份副本做匹配。

从源码和文档可以推出三条规则。

- 只支持精确相等的标签匹配，不支持集合表达式 {{code}}。
- actor 可以追加自己的选择器。调度器会同时应用两者的选择器，因此 actor 的选择器只会进一步缩小范围，修改会在下一次恢复时生效 {{code}}。
- 不写选择器的模板可以调度到任意池上 {{docs}}。

因此，池所在的 namespace 并不是隔离栅栏。任何 atespace 里的模板都可以写出任意池的标签，Kubernetes 在该 namespace 上的 RBAC 拦不住它 {{code}}。v1.0.0 的文档里没有明说这条规则。它是源码的直接推论，而且我们下面的实验证实了这一点。

我们实测了这个场景。我们新建了 atespace `xa`，但没有创建同名的 Kubernetes namespace。接着我们在 `xa` 里创建了一个模板，选择标签 `workload: vpool`，而带有该标签的池位于 `lab-v` 这个 namespace 中。

```listing
title: 属于 atespace xa 的 actor 跑在了 namespace lab-v 的 worker pod 上
source: capture/lab/V-validation/07-cross-namespace-pool/13-actors.txt
lang: text
note: 文件的全部两行，末尾三列已删节。
---
ATESPACE   NAME   TEMPLATE     STATE                 WORKER POD                     …
xa         x1     xa/cross-0   ACTOR_STATE_RUNNING   lab-v/vpool-69595c64bf-p4slt   …
```

模板就在那个池子上构建了黄金快照，actor 也跑在了 `lab-v` 的 worker pod 上。

另一种常见失误是选择器匹配不到任何池，而 Substrate 并不会在创建时报错拒绝。我们在 `xa` 中创建了第二个模板，标签写成 `workload: no-such-pool`。创建调用返回成功，但模板永远拿不到黄金 tag，`ERROR` 列也一直空着。发往该模板 actor 的请求最终失败。

```listing
title: 模板选择器匹配不到任何池时的请求结果
source: capture/lab/V-validation/07-cross-namespace-pool/10-cross.tsv
lang: text
note: 追踪日志中的一行。
---
2026-11-12T12:51:40.304Z	call-unmatched-selector	503	5.060180	actor xa/x2 unavailable: no worker has room for the actor
```

**我们实测了**这两个模板各一次，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）。落到 `lab-v` 池上的 actor 首次请求在 0.26 秒内返回 200。写错选择器的请求则空等了 5.06 秒，最后拿到 503。

这段报错文本和池满时一字不差。`ate-api-server` 在 40 秒的日志里为这个模板连续记录了 8 次相同原因，但模板本身没有显示任何错误。每当你看到 `no worker has room for the actor`，先去核对选择器和池标签，别急着加 worker。[第 8.3 节](#s-symptom-cause-fix)收录了这一排障条目。

kagent 给出了一套填补这一缺口的命名约定：它把池的名称和 namespace 写进两个标签里，模板同时匹配这两个标签。

```listing
title: kagent 写入模板的选择器
source: capture/lab/K-kagent/session1/actor-template.yaml
lang: yaml
note: 文件的最后四行。
---
workerSelector:
  matchLabels:
    kagent.dev/worker-pool-name: kagent-default
    kagent.dev/worker-pool-namespace: kagent
```

第二个标签看起来像是在校验 namespace，但本质上和其他标签并无区别。只要另一个 namespace 里的池也贴了这两个标签，一样会被选中。

查看 worker 列表的命令则分别针对两套命名空间提供了过滤参数。

```listing
title: kubectl ate get workers 的过滤选项
source: capture/lab/A-quickstart/60-state.log
lang: text
note: 该命令打印出的帮助文本中的四行。
---
-a, --atespace string        filter worker pods hosting actors in a specific atespace
…
-n, --namespace string       scope output to a specific Kubernetes namespace
--sandbox-class string   filter by sandbox class (e.g. gvisor, microvm)
-l, --selector string        filter by worker pool labels
```

## 命名规则 {#s-atespaces-names}

Substrate API 中的每个名称都必须符合 DNS 标签规范：只含小写字母、数字和连字符，最长 63 个字符 {{code}}。名称在创建时即固定。

| 名称类型 | 格式 | 我们实验中的示例 |
|---|---|---|
| Actor 地址 | `<atespace>/<name>` | `ate-demo-counter/my-counter-1` |
| 模板引用 | `<atespace>/<name>` | `lab-c/ballast-200` |
| Actor uid | 由服务端分配 | `6f80f612-7547-4f5b-b3ab-831595621806` |
| Worker 名称 | worker pod 的 uid | `c572e96d-dd9b-4500-b0e3-880a98d9f61d` |
| 黄金 tag 名称 | 模板的 uid | `b9f97b82-b187-419d-8789-6c8c7b8a6c8c` |
| kagent actor | `session-<session id>` | `session-01a1cf43-d760-747a-b907-5e0640126e4e` |

Actor 地址是你最常打交道的形式。报错文本会直接打印它，`kubectl ate` 用 `-a` 和名称参数分别接收它的前后两半，路由器则从请求头里读取它。[第 6.1 节](#s-the-router-and-ingress)会介绍这个请求头。

当你删掉一个 actor 再用相同名字重建时，uid 非常关键。新 actor 会得到一个全新的 uid。由于快照路径里包含 uid，新 actor 不会误恢复旧 actor 的状态 {{docs}}。

## 我们观察到的快照 URI 布局 {#s-atespaces-the-snapshot-uri-layout-we-saw}

actor 对象里的每条快照记录都有一个 `snapshotUri`。路径中明确包含了 atespace 和所有者信息。

```listing
title: my-counter-1 首次挂起后的两条快照 URI
source: capture/lab/B-lifecycle/22-actor-after-async-suspend.yaml
lang: yaml
note: 文件中的两行。第一条是黄金快照，第二条是该 actor 自己的快照。
---
snapshotUri: gs://ate-snapshots/atespaces/ate-demo-counter/tags/ad19ee28-1519-432a-bcc5-40cf99cce3ca
…
snapshotUri: gs://ate-snapshots/atespaces/ate-demo-counter/actors/6f80f612-7547-4f5b-b3ab-831595621806/snapshots/8faccdff-15cc-493d-8474-5ebcb1c18d56
```

| 所有者 | 路径布局 |
|---|---|
| Tag | `<location>/atespaces/<atespace>/tags/<tag uid>` |
| Actor | `<location>/atespaces/<atespace>/actors/<actor uid>/snapshots/<snapshot uuid>` |
| Actor（节点本地） | `/var/lib/ate/snapshots/<actor uid>/local-checkpoint/<snapshot uuid>` |

我们还发现了三个单看路径布局看不出来的细节。

- 在 kind 安装环境中，前缀写的是 `gs://ate-snapshots/`，尽管底层的对象存储其实是集群里的 rustfs pod。
- kagent 会为每个模板单独指定存储位置，它的 URI 以 `s3://ate-snapshots/kagent/` 开头。这个字段在上游项目里属于预览特性 {{docs}}。
- 黄金快照 URI 的最后一段是 tag 的 uid，而不是 tag 的名称（tag 名称是模板的 uid）。

路径里包含 atespace 是有意为之。对象存储可以按路径前缀授权，这样你就能只把某个 atespace 的快照读权限授给对应团队 {{docs}}。我们没有实测这类授权。

我们的立场：当同一个团队同时管理某组业务和池时，像示例一样让 atespace 和 namespace 同名。同时请把池标签当成调度放置规则，而不是安全边界。任何 atespace 都可以填写这些标签，我们在 v1.0.0 中没有发现任何能把池锁死在单个 atespace 下的配置项。请有意识地设计标签，并核查有哪些模板引用了它们。

```takeaways
- 在创建第一个模板之前，先用 kubectl ate create atespace 创建 atespace。
- 查看 actor 请用 kubectl ate，因为 kubectl get 只能看到池和 pod。
- 为每个 WorkerPool 有意识地打标签，因为任何模板都能按标签选中它。
- 为每个模板写明 workerSelector，避免它落到集群里的任意池上。
- 新模板迟迟拿不到黄金 tag 时，先核对选择器和池标签是否匹配。
- 从快照 URI 中可以直接读出 atespace、所有者和 uid。
- 不要复用已删除 atespace 的名称。
```

Sources: capture/lab/_scripts/c1-ballast-setup.sh, capture/lab/C-resume-vs-size/tmpl-200.yaml, capture/lab/C-resume-vs-size/pool.yaml, capture/lab/C-resume-vs-size/02-templates.txt, capture/lab/C-resume-vs-size/actor-b200-1-suspended.json, capture/lab/C-resume-vs-size/snapdir-b200-1.txt, capture/lab/A-quickstart/60-state.log, capture/lab/A-quickstart/50-create-actor.log, capture/lab/B-lifecycle/22-actor-after-async-suspend.yaml, capture/lab/B-lifecycle/26-actor-after-revert.yaml, capture/lab/K-kagent/session1/actor-template.yaml, capture/lab/K-kagent/session1/actors-after-turn1.json, capture/lab/D-durability/46-after-reboot-followup.txt, capture/lab/V-validation/07-cross-namespace-pool/10-cross.tsv, capture/lab/V-validation/07-cross-namespace-pool/12-kubernetes-namespace-xa.txt, capture/lab/V-validation/07-cross-namespace-pool/13-actors.txt, capture/lab/V-validation/07-cross-namespace-pool/15-templates-with-unmatched-selector.txt, capture/lab/V-validation/07-cross-namespace-pool/tmpl-cross-none.yaml, capture/lab/V-validation/10-preview-feature/13-ateapi-lines.log. Agent Substrate v1.0.0: api/ateapi/v1/ateapi.proto (ResourceMetadata, Selector, Actor.worker_selector, Worker), docs/reference/glossary.md (Atespace), docs/reference/resource-model.md, docs/reference/api-guide.md (Snapshot Storage Layout, Best Practices), docs/guides/authorization.md (roles and limits), cmd/atecontroller/internal/workersync/syncer.go (worker labels are the labels of the WorkerPool object).
