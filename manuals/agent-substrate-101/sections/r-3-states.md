# 状态

> 一个 actor 有七种状态，一个快照有两种存储状态，一个 worker 有三种状态，每一种都会改变请求的返回结果。

下方的名称和编号均来自 v1.0.0 的 proto 文件。存储和比较时应使用状态名称。状态编号在 1.0.0 之前发生过变动，详见[第 8.4 节](#s-upgrade-and-stale-advice)。

“我们实验中请求的返回结果”一列来自经由 `kubectl ate proxy` 发起的实验。大多数行来自 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）。节点停止和数据库中断对应的行来自第二台 x86 服务器虚拟机（16 vCPU、23 GB），即第一张表中的 `ACTOR_STATE_RESUMING` 和 `ACTOR_STATE_REVERTING`，以及第二张表中与节点停止相关的行。

## Actor 状态 {#s-ref-states-actor-states}

| 编号 | 状态 | 含义 | 我们实验中请求的返回结果 |
|---|---|---|---|
| 1 | `ACTOR_STATE_RESUMING` | 已绑定 worker，正在恢复沙箱。 | 对于所在节点已停止的 actor，先在客户端超时处返回 504，随后返回 503 `actor lab-n/u1 unavailable`。另一个 actor 在数据库中断后也停留在该状态。 |
| 2 | `ACTOR_STATE_RUNNING` | actor 持有 worker，API 将其计为运行中。该状态并不证明其内部进程仍在应答。 | 0.06 至 0.09 s 返回 200。内部进程已退出的 actor 仍保持该状态，但返回 503。 |
| 3 | `ACTOR_STATE_SUSPENDING` | worker 正在写入检查点。 | 挂起开始时已经打开的请求收到了 503。我们没有测试在此状态下发起的新请求。 |
| 4 | `ACTOR_STATE_SUSPENDED` | actor 未持有 worker。它拥有快照，或者从未运行过。 | 经过恢复后在 0.36 s 内返回 200。 |
| 5 | `ACTOR_STATE_CRASHED` | 沙箱或其 worker 丢失，或者恢复失败。 | 0.06 s 内返回 503，`AssignWorker prerequisite not met`。 |
| 6 | `ACTOR_STATE_DELETING` | 正在停止工作负载，随后删除记录。 | 0.06 至 0.08 s 内返回 503，`AssignWorker prerequisite not met`。 |
| 7 | `ACTOR_STATE_REVERTING` | actor 正在回退到其持久快照。 | 回退无法触达节点后，0.06 s 内返回 503，`AssignWorker prerequisite not met`。 |

编号 0 是 `ACTOR_STATE_UNSPECIFIED`，不会出现在任何已存储的 actor 上。不存在表示空闲、暂停或刚创建的状态。新创建的 actor 直接处于已挂起状态。

```figure
id: fig-r-3
kind: state
title: 七种 actor 状态、每一次状态转换以及请求的返回结果
claim: 崩溃的 actor 只能通过 RevertActor 恢复服务，而进入 RUNNING 的每条路径都要经过 ResumeActor.
caption: 从左侧的 SUSPENDED 开始读。每个框里的数字是枚举值。每条箭头标出触发它的调用或事件。玫瑰色箭头表示故障。灰色虚线箭头仅来自源码。 From the ActorState enum and the lifecycle workflows at v1.0.0, capture/lab/B-lifecycle/20-trace-ops.tsv, and capture/lab/J-container-death/10-trace.tsv.
```

## 状态转换 {#s-ref-states-transitions}

| 起始状态 | 目标状态 | 触发条件 | 我们的实验是否观察到 |
|---|---|---|---|
| 无 | SUSPENDED | `CreateActor` | 是，不到 1 s |
| SUSPENDED | RESUMING，然后 RUNNING | `ResumeActor`，路由器会对每个请求调用它 | 是 |
| RESUMING | CRASHED | 恢复失败。在我们的实验中，原因包括节点本地快照缺失，或节点重启后 worker 尚未注册。文档还补充了唤醒探针超时的情况。 | 是，返回 500 `error resuming actor` |
| RUNNING | SUSPENDING，然后 SUSPENDED | `SuspendActor` | 是 |
| SUSPENDED | SUSPENDED | 对已挂起的 actor 调用 `SuspendActor` 会原样返回。 | 来自源码 |
| SUSPENDING | CRASHED | 挂起过程无法记录其快照。 | 来自源码 |
| RUNNING | CRASHED | worker pod 被删除。 | 是，0.6 s 内 |
| RUNNING | CRASHED | 内核因内存耗尽终止了 actor。 | 是，2 s 至 4 s 之间 |
| RUNNING | CRASHED | 节点重启。 | 是 |
| RUNNING | RUNNING | 进程退出但沙箱仍在。不会发生状态转换。 | 是，持续至少 20 分钟 |
| RUNNING | RUNNING | actor 所在节点停止。不会发生状态转换。 | 是，持续至少 10 分钟 |
| RESUMING | CRASHED | actor 所在节点在恢复前或恢复中停止。 | 是，停止命令发出 5 分 44 秒后发生，此前在持续请求下于 RESUMING 停留了 5 分 33 秒 |
| RUNNING 或 CRASHED | REVERTING，然后 SUSPENDED | `RevertActor` | 是，从 CRASHED 回退耗时 0.22 s |
| 持有节点本地快照的 SUSPENDED | REVERTING，然后 SUSPENDED | `RevertActor`，丢弃节点上的副本。只有在该快照尚未上传完成时，快照本身才会丢失。 | 是，在 actor 所在节点恢复后发生：下一次应答的计数为 4，之后的两次调用丢失。节点离线期间，actor 一直停留在 REVERTING |
| REVERTING | REVERTING，然后 SUSPENDED | 第二次调用 `RevertActor`，继续执行中途停住的回退 | 是，在节点及其 `atelet` 恢复后 0.2 s 内完成。节点离线期间，4 次回退全部失败，状态停留在 REVERTING |
| REVERTING | CRASHED | actor 所在节点恢复，且我们未发送任何命令。 | 是，在一次实验中于节点启动 15 s 后发生。另有四次实验在 216 至 223 s 后仍停留在 REVERTING |
| RUNNING | RUNNING | 对运行中的 actor 调用 `ResumeActor` 会原样返回，且 `resumed=false`。路由器对每个请求都依赖这一行为。 | 是，出现在发往运行中 actor 的每一次请求中 |
| 任意 | DELETING，然后移除 | `DeleteActor` | 是 |

由上表可得出四条规则。

- `ResumeActor` 接受已挂起、正在恢复和运行中的 actor，其中对运行中的 actor 原样返回。对已崩溃的 actor 调用时返回 `FAILED_PRECONDITION`。
- `RevertActor` 接受已经处于回退中的 actor，因此再次调用回退可以解开中途卡住的回退。
- 已崩溃的 actor 永远不会自行离开该状态。必须有外部调用发起 `RevertActor` 或 `DeleteActor`。
- 回退会让 actor 回到最近一次已完成的持久快照。该快照之后的调用都会丢失。

## 快照存储状态 {#s-ref-states-snapshot-storage-states}

| 状态 | 含义 | 我们实验中的持续时间 |
|---|---|---|
| `SNAPSHOT_STORAGE_STATE_PENDING` | 快照位于单个节点上，尚未进入存储桶。 | 使用默认计时器时，四个 actor 在异步挂起后耗时 5 分 1 秒至 5 分 11 秒 |
| `SNAPSHOT_STORAGE_STATE_COMPLETED` | 快照已存入存储桶。 | 在同步挂起返回之前即已达成 |

快照的 `locality` 字段标明仍持有本地副本的节点。在我们的实验中，挂起后 30 分钟内该字段有值，之后消失。`owner` 字段在快照属于 actor 自身时为 `SNAPSHOT_OWNER_ACTOR`，在属于黄金快照或标签快照时为 `SNAPSHOT_OWNER_TAG`。

## 快照保真度 {#s-ref-states-snapshot-fidelity}

| 取值 | 恢复时带回的内容 |
|---|---|
| `SNAPSHOT_FIDELITY_VOLUMES` | 持久目录。进程重新启动。 |
| `SNAPSHOT_FIDELITY_ROOTFS` | 持久目录以及对根文件系统的改动。进程重新启动。 |
| `SNAPSHOT_FIDELITY_MEMORY` | 上述全部内容，外加进程内存，进程直接继续执行。 |

## Worker 状态 {#s-ref-states-worker-states}

| 状态 | 含义 |
|---|---|
| `WORKER_STATE_UNAVAILABLE` | 已注册，但调度器不会向其放置 actor。新注册的 worker 从此状态开始。 |
| `WORKER_STATE_ACTIVE` | 只要还有容量余量，调度器就会向其放置 actor。 |
| `WORKER_STATE_DRAINING` | 终止中。不再放置新 actor，已绑定的 actor 会保留至挂起为止。该转换不可逆。 |

`kubectl ate get worker` 会同时打印 worker 的状态，以及已预留的 actor 数、CPU、内存和总容量。

## 挂起的持久性模式 {#s-ref-states-durability-modes-of-a-suspend}

| 取值 | CLI | 何时返回 |
|---|---|---|
| `DURABILITY_MODE_ASYNCHRONOUS` | `--mode async`（默认） | 快照落到节点本地后即返回 |
| `DURABILITY_MODE_SYNCHRONOUS` | `--mode sync` | 新快照进入存储桶后返回。已经处于挂起状态的 actor 会原样返回，此时其快照仍可能处于节点待上传状态。 |

Sources: capture/lab/P-node-loss/74-second-revert.tsv, capture/lab/P-node-loss/88-pending-snapshot-node-returns.tsv, capture/lab/P-node-loss/return-b60.tsv, capture/lab/summary/node-loss-x86.json, capture/lab/V-validation/11-process-exit-long-watch/10-watch.tsv, api/ateapi/v1/ateapi.proto (enums ActorState, SnapshotStorageState, SnapshotOwner, SnapshotFidelity, WorkerState, DurabilityMode, and the comments on RevertActor and SuspendActor), cmd/ateapi/internal/controlapi/workflow_resume.go, workflow_suspend.go and workflow_revert.go, and docs/reference/api-guide.md at v1.0.0; capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/90-stop-while-running.tsv, capture/lab/L-gaps/multinode/93-after-node-return.tsv, capture/lab/B-lifecycle/10-trace.tsv, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/D-durability/10-watch-part1.tsv, capture/lab/D-durability/10-watch-part2.tsv, capture/lab/D-durability/30-local-loss.tsv, capture/lab/D-durability/46-after-reboot-followup.txt, capture/lab/J-container-death/10-trace.tsv, capture/lab/E-dependency-loss/21-nonsteady-actors-after.txt, capture/lab/summary/failures-x86.json.
