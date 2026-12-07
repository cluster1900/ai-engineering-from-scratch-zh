# Actor 及其七种状态

> actor 始终处于七种状态之一，而当前状态决定了请求、恢复和挂起操作各自会发生什么。

发往 actor 的请求返回了 503。`kubectl get pods` 显示所有 pod 都是 Running，worker pod 日志里也搜不到你的 actor 名字。Kubernetes 给不出更多线索，因为 actor 并不是 pod。它的状态是 Postgres 里的一行记录，`kubectl ate get actors` 读取的正是这一行。

读完本节后，你能看懂 actor 的状态并说出驱动状态转换的调用。你还能预测请求在每种状态下会触发什么行为。

## Actor 对象 {#s-actor-states-the-actor-object}

**Actor：** ActorTemplate 的一个实例，在其所属 atespace 内拥有唯一名称。actor 是 Substrate 执行挂起和恢复的基本单元。每次恢复后，它都可能运行在不同的 worker 上。

下面是快速入门示例中的计数器 actor 在运行时的对象内容。

```listing
title: 处于 ACTOR_STATE_RUNNING 状态的 actor my-counter-1
source: capture/lab/B-lifecycle/26-actor-after-revert.yaml
lang: yaml
note: 快照列表和运行时属性已删节。
---
actorTemplate:
  atespace: ate-demo-counter
  name: counter
metadata:
  atespace: ate-demo-counter
  createTime: "2026-11-12T10:13:40.987568669Z"
  name: my-counter-1
  uid: 6f80f612-7547-4f5b-b3ab-831595621806
  updateTime: "2026-11-12T10:30:18.103768100Z"
  version: "16"
status:
  assignedNode: kind-control-plane
  lastAssignedGeneration: 3
  snapshots:
  …
  state: ACTOR_STATE_RUNNING
  workerAssignment:
    nodeName: kind-control-plane
    …
    workerPod: counter-7cc7dcd596-fps97
    …
    workerPodUid: c572e96d-dd9b-4500-b0e3-880a98d9f61d
    workerPool: counter
```

| 字段 | 含义 |
|---|---|
| `metadata.version` | actor 每次发生变化都会递增的计数器。这个 actor 在 17 分钟内涨到了 16。 |
| `status.state` | 七种状态之一。 |
| `status.workerAssignment` | 承载沙箱的 worker pod，仅在有 worker 持有该 actor 时才有值。 |
| `status.assignedNode` | actor 运行时记录 worker 所在节点，挂起后记录磁盘上保存着最新快照的节点。 |
| `status.snapshots` | actor 可用来恢复的快照列表，最多 16 份 {{code}}。 |
| `status.crash` | 包含时间和错误消息。actor 进入 `ACTOR_STATE_CRASHED` 时写入，回退操作会将其清空 {{code}}。 |

`workerAssignment` 和 `assignedNode` 回答的是两个不同的问题。前者说明 actor 此刻跑在哪里。后者在挂起后还会指明最新快照留在哪个节点上，[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)会说明这份本地快照会保留多久。

## 七种状态 {#s-actor-states-the-seven-states}

在 v1.0.0 中，枚举 `ActorState` 定义了七个值 {{code}}。项目架构页上的状态图只画了其中四种，请以枚举定义为准。

| 状态 | actor 当前拥有什么 | 请求到达时会怎样 |
|---|---|---|
| `ACTOR_STATE_SUSPENDED` | 没有沙箱，有零份或多份快照 | 路由器先恢复 actor，然后由 actor 响应 |
| `ACTOR_STATE_RESUMING` | 已分配 worker，恢复尚未完成 | 等待这一次恢复完成 {{code}} |
| `ACTOR_STATE_RUNNING` | 在某个 worker 上运行着沙箱 | actor 直接响应 |
| `ACTOR_STATE_SUSPENDING` | 持有 worker，检查点尚未写完 | 挂起开始时仍未结束的请求会收到 503。我们未测试在此状态期间新到达的请求 |
| `ACTOR_STATE_CRASHED` | 没有沙箱，带有一条 `crash` 记录 | 立即返回 503，响应文本包含当前状态 |
| `ACTOR_STATE_REVERTING` | 回退操作尚未完成 | 立即返回 503，响应文本包含当前状态 |
| `ACTOR_STATE_DELETING` | 删除操作尚未完成 | 立即返回 503，响应文本包含当前状态 |

这七种状态中有三种是稳定态。`ACTOR_STATE_SUSPENDED` 会一直维持到有请求或恢复调用到达。`ACTOR_STATE_CRASHED` 会一直维持到你执行回退或删除，普通请求不会让它离开这个状态。`ACTOR_STATE_RUNNING` 会一直维持到调用方挂起它，或者 Substrate 将它标记为崩溃。[第 3.3 节](#s-suspendactor-and-resumeactor)证明 Substrate 不会主动挂起它。其余四种都是单个操作的中间过渡态。

处于 `ACTOR_STATE_RUNNING` 并不代表里面的进程还活着。在我们长达 20 分钟的观察中，两个进程已经退出的 actor 一直显示 `ACTOR_STATE_RUNNING`。[第 3.5 节](#s-crashed-and-revertactor)记录了那次实验。

旧教程里还提过 `ACTOR_STATE_PAUSED` 状态和 `kubectl ate pause actor` 命令。这两者在 v1.0.0 中都已移除 {{code}}。

```figure
id: fig-3-2
kind: state
title: actor 的七种状态
claim: actor 只能通过 RevertActor 或 DeleteActor 离开 ACTOR_STATE_CRASHED，任何请求都无法将其恢复.
caption: 恢复流程看上排从左到右，挂起流程沿右侧向下看。粗箭头是离开玫红色崩溃态的唯一路径。琥珀色和玫红色箭头来自我们的实测追踪，灰色虚线箭头仅来自源码。两个耗时数字是 kagent 虚拟机上的中位数。 From capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/D-durability/30-local-loss.tsv, capture/lab/J-container-death/10-trace.tsv, capture/lab/K-kagent/logs/actor-state-changes.tsv, and capture/lab/summary/kagent-turns-x86.json.
```

## 我们观察到的状态流转 {#s-actor-states-the-transitions-we-saw}

我们在 13 秒内驱动 `my-counter-1` 依次经历了挂起、恢复、崩溃和回退。脚本在每一步结束后读取一次状态。

```listing
title: 一个 actor 从挂起到崩溃再恢复的全过程
source: capture/lab/B-lifecycle/20-trace-ops.tsv
lang: text
note: 追踪日志中的五行。各列依次为时间、事件、状态、分配节点、版本号和快照列表。
---
2026-11-12T10:30:09.378Z	state	ACTOR_STATE_SUSPENDED	kind-control-plane	9	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen3
2026-11-12T10:30:10.310Z	state	ACTOR_STATE_RUNNING	kind-control-plane	11	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen3
…
2026-11-12T10:30:11.590Z	state-after-crash	ACTOR_STATE_CRASHED	kind-control-plane	12	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen3
…
2026-11-12T10:30:17.724Z	state	ACTOR_STATE_SUSPENDED	-	14	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen3
…
2026-11-12T10:30:18.333Z	state	ACTOR_STATE_RUNNING	kind-control-plane	16	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen3
```

注意版本号那一列。一次恢复把版本号从 9 推到了 11，一次回退把版本号从 12 推到了 14。每个操作都会写 actor 记录两次：一次写过渡态，一次写稳定态。我们的脚本总是在命令返回后才查询状态，所以看不到中间的过渡态。

但 `ate-api-server` 的日志里能看到这些过渡态。[第 3.1 节](#s-actortemplate-and-the-golden-snapshot)的代码清单中就出现了 `running` 之前的 `resuming`、`suspended` 之前的 `suspending`，以及 `deleted` 之前的 `deleting`。

**我们实测了** kagent 运行中的过渡态耗时，环境是第二台 x86 服务器虚拟机（16 vCPU、31 GB）。在那里，harness 会在每轮对话前后恢复和挂起 actor。98 轮对话中，actor 停留在 `ACTOR_STATE_RESUMING` 的中位时间是 0.38 秒。99 次挂起中，停留在 `ACTOR_STATE_SUSPENDING` 的中位时间是 0.14 秒。这些 actor 只保存文件，所以耗时很短。

过渡态也可能卡住很久。在依赖故障测试里，Postgres 恢复五分钟后，仍有一个 actor 停留在 `ACTOR_STATE_RESUMING`。[第 8.2 节](#s-when-a-dependency-is-down)分析了这个案例。

## 谁来驱动 actor 状态变化 {#s-actor-states-who-moves-an-actor}

| 调用 | 允许的起始状态 | 结果 | 调用方 |
|---|---|---|---|
| `CreateActor` | actor 尚不存在 | `SUSPENDED` | 你或你的 harness |
| `ResumeActor` | `SUSPENDED`、`RESUMING`（继续未完成的恢复）和 `RUNNING`（无变化） | 先 `RESUMING`，再 `RUNNING` | 路由器（对每个请求调用），或 `kubectl ate resume actor` |
| `SuspendActor` | `RUNNING` | 先 `SUSPENDING`，再 `SUSPENDED` | 你或你的 harness |
| `RevertActor` | `CRASHED`、`RUNNING`、带节点快照的 `SUSPENDED`，以及 `REVERTING`（继续未完成的回退） | 先 `REVERTING`，再 `SUSPENDED` | 你或你的 harness |
| `DeleteActor` | 任意状态 | 先 `DELETING`，随后删除 | 你或你的 harness |

Substrate 自己只做一种状态转换：当沙箱、worker 或恢复过程丢失时，将 actor 标记为 `ACTOR_STATE_CRASHED`。[第 3.5 节](#s-crashed-and-revertactor)列出了我们触发该状态的所有途径。

在错误状态下发起调用不会阻塞等待。对已崩溃的 actor 调用 `ResumeActor` 会立即返回 `FailedPrecondition`，HTTP 请求则会收到带相同错误文本的 503。对已挂起的 actor 调用 `SuspendActor` 会原样返回该 actor，不做修改 {{docs}}。

路由器会对每个请求都调用 `ResumeActor`，即便 actor 已经在运行也是如此。对运行中的 actor 调用它会直接成功、不做改动，并返回 `resumed=false` {{code}}。正因如此，一条普通的 HTTP 请求就足以拉起处于挂起状态的 actor。[第 1.2 节](#s-one-request-from-client-to-actor)追踪了这样一次完整请求。

我们的立场：排查网络问题前，先查 actor 状态。`kubectl ate get actors -a <atespace>` 只需一次调用。它能立刻区分 actor 崩溃、worker pool 满载和容器进程死亡这三种情况，而它们各自的修法截然不同。

```takeaways
- 看 pod 日志之前，先用 kubectl ate get actors 检查状态。
- 以 proto 文件里的枚举为准，不要轻信文档里的状态图。
- 通过观察 metadata.version 判断 actor 在两次读取之间是否发生过变化。
- 直接发业务请求就能拉起已挂起的 actor，因为路由器会自动调用 ResumeActor。
- 记住只有你的显式调用才能结束 CRASHED，也只有显式调用或崩溃才会结束 RUNNING。
```

Sources: capture/lab/V-validation/11-process-exit-long-watch/10-watch.tsv, capture/lab/V-validation/12-suspend-during-request/10-inflight.tsv, capture/lab/L-gaps/multinode/90-stop-while-running.tsv, capture/lab/L-gaps/multinode/93-after-node-return.tsv, capture/lab/summary/kagent-turns-x86.json, capture/lab/B-lifecycle/26-actor-after-revert.yaml, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/B-lifecycle/00-actor-before.json, capture/lab/B-lifecycle/25-actor-crashed.yaml, capture/lab/D-durability/30-local-loss.tsv, capture/lab/J-container-death/10-trace.tsv, capture/lab/K-kagent/logs/actor-state-changes.tsv, capture/lab/E-dependency-loss/21-nonsteady-actors-after.txt, capture/lab/summary/failures-x86.json. Agent Substrate v1.0.0: api/ateapi/v1/ateapi.proto (ActorState, ActorStatus, Actor), cmd/ateapi/internal/controlapi/workflow_resume.go, workflow_suspend.go, workflow_revert.go, docs/reference/api-guide.md (ResumeActor, SuspendActor, RevertActor, DeleteActor), docs/concepts/architecture.md (the state diagram).
