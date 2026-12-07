# CRASHED 与 RevertActor

> 崩溃后的 actor 会一直停留在崩溃状态，直到你调用 RevertActor，该调用会把它退回最后一份已完成的快照，并丢弃此后所有调用产生的结果。

集群里的一台节点半夜重启了。第二天早上，一些会话返回 503，报错里提到了 `AssignWorker`。另一个会话同样返回 503，但报错说的是上游连接异常。`kubectl get pods` 显示所有 pod 都是 Running。Substrate 不会自己修复这些会话，发去新请求也无济于事。

读完本节后，你能从报错文本判断 actor 当前处于什么状态。你还能用 `RevertActor` 把 actor 拉回来，并说清哪些调用被丢弃了。

## 我们触发 CRASHED 的所有途径 {#s-crashed-and-revertactor-every-way-we-reached-crashed}

**ACTOR_STATE_CRASHED：** actor 在沙箱、worker 或恢复过程丢失后进入的状态。此时 actor 没有绑定 worker，其 `status.crash` 字段记录了崩溃时间和错误消息。

| 我们的操作 | 调用方收到的首次响应 | `status.crash.message` |
|---|---|---|
| 删除运行中 actor 所在的 worker pod | 503，`AssignWorker prerequisite not met` | `worker pod went away while hosting the actor` |
| 上传前删掉节点上的快照，再发请求 | 500，`error resuming actor lab-c/x1` | `resume failed: atelet Restore: snapshot` … `has no usable local copy and no uploaded copy` |
| 上传前重启节点，再发请求 | 500，`error resuming actor lab-c/r1` | `resume failed: atelet Restore: worker restore failed with a retryable error 3 times in a row, giving up` |
| 让 actor 分配超过上限的内存 | 503，`upstream connect error`，随后 503，`AssignWorker prerequisite not met` | `killed for exceeding its memory limit` |
| 在 actor 运行时重启节点 | 503，`AssignWorker prerequisite not met` | 我们未记录该字段 |

第一行是最直接的情况。查看 actor 对象就能知道发生了什么。

```listing
title: 删掉 worker pod 之后 my-counter-1 的状态
source: capture/lab/B-lifecycle/25-actor-crashed.yaml
lang: yaml
note: 两部分之间的快照列表已删节。
---
status:
  assignedNode: kind-control-plane
  crash:
    crashTime: "2026-11-12T10:30:11.170436971Z"
    message: worker pod went away while hosting the actor
  lastAssignedGeneration: 3
  …
  state: ACTOR_STATE_CRASHED
```

第二行和第三行则是异步挂起的代价。这两种情况下，最新快照都处于 `SNAPSHOT_STORAGE_STATE_PENDING`，唯一副本只在单个节点上。此时 actor 表面上依然健康，状态还是 `ACTOR_STATE_SUSPENDED`。直到有请求试图恢复它，才发现快照丢了，并把 actor 推进崩溃态。

```listing
title: 待上传快照丢失，下一次请求让 actor 崩溃
source: capture/lab/D-durability/30-local-loss.tsv
lang: text
note: actor x1 的六行记录。两行状态记录中的快照列已删节。
---
2026-11-12T11:30:18.606Z	x1	removed-node-local-snapshot	uid 085b45fb-edb9-4523-ad30-3da55b3f34f0
2026-11-12T11:30:18.708Z	x1	call-after-loss	500	0.082402	error resuming actor lab-c/x1
2026-11-12T11:30:18.911Z	x1	state	ACTOR_STATE_CRASHED	kind-control-plane	…
2026-11-12T11:30:23.997Z	x1	call-again	503	0.063957	actor lab-c/x1 unavailable: AssignWorker prerequisite not met for Actor: lab-c/x1 (got: ACTOR_STATE_CRASHED, want ACTOR_STATE_SUSPENDED)
…
2026-11-12T11:30:25.241Z	x1	call-after-revert	200	0.416152	count=4 mb=50 fill=random sum=6296 process_age_s=0.8
2026-11-12T11:30:25.434Z	x1	state	ACTOR_STATE_RUNNING	kind-control-plane	…
```

Substrate 不会自动退回使用更早那份已完成的快照。尽管对象存储里还有一份旧快照，请求依然失败。

节点重启那一行的背后还藏着一个细节。

**我们实测了** x86 服务器虚拟机上的一次节点重启。Kubernetes API 在 8 秒后恢复响应，所有 pod 在 147 秒后全部运行。我们在不到两秒后就发去了请求。崩溃消息里并没有说快照丢失，而是说由于 worker 尚未完成注册，恢复连续失败了三次。也就是说，节点重启后太早发去请求也可能把已挂起的 actor 撞崩，而我们尚未测试稍晚发送请求的情形。

有一次破坏操作则没有引起任何崩溃。我们在快照处于 pending 时删掉了 atelet pod，随后的请求照样返回 200，计数完好无损。因为快照写在节点磁盘上，并不在 atelet 进程里。

## 调用方看到什么 {#s-crashed-and-revertactor-what-the-caller-sees}

两段报错文本会告诉你 actor 已经崩溃。

- 状态码 500，内容为 `error resuming actor <atespace>/<name>`。只有最先发现故障的那一次请求会收到这段文本。
- 状态码 503，内容为 `actor <atespace>/<name> unavailable: AssignWorker prerequisite not met for Actor: <atespace>/<name> (got: ACTOR_STATE_CRASHED, want ACTOR_STATE_SUSPENDED)`。此后每一个请求都会立即收到这段文本。

执行 `kubectl ate resume actor` 同样会被拒绝，报错文本相同，gRPC 状态码为 `FailedPrecondition`。

```listing
title: 对已崩溃 actor 执行恢复会被拒绝
source: capture/lab/B-lifecycle/20-trace-ops.tsv
lang: text
note: 单行记录。我们的追踪只保留输出的前 200 个字符，所以末尾的状态名被截断了。
---
2026-11-12T10:30:17.301Z	resume-while-crashed	0.207s	Error: failed to resume actor: rpc error: code = FailedPrecondition desc = AssignWorker prerequisite not met for Actor: ate-demo-counter/my-counter-1 (got: ACTOR_STATE_CRASHED, want ACTOR_STATE_SUSPEN
```

重试多少次都没用。切勿把这种 503 和池满产生的 503 放进同一个重试循环。

## 状态显示运行中，沙箱里进程已死 {#s-crashed-and-revertactor-running-in-the-state-dead-in-the-sandbox}

有一种故障根本不会触发 `ACTOR_STATE_CRASHED`。我们让一个 actor 主动调用了 `os.Exit(3)`。

```listing
title: 进程已经退出，actor 却一直保持 RUNNING
source: capture/lab/J-container-death/10-trace.tsv
lang: text
note: actor j1 的五行记录。原文件中后面还有五组类似第二、三行的记录。快照列和错误末尾已删节。
---
2026-11-12T11:30:45.229Z	j1	exit-request	200	0.065314	exiting with code 3
2026-11-12T11:30:47.441Z	j1	state	ACTOR_STATE_RUNNING	kind-control-plane	…
2026-11-12T11:30:47.518Z	j1	call	503	0.058459	upstream connect error or disconnect/reset before headers. reset reason: connection termination
…
2026-11-12T11:31:00.122Z	j1	suspend-attempt	Error: failed to suspend actor: rpc error: code = Internal desc = internal server error: workflow failed at step CallAteletSuspend: actor lab-c/j1 crashed…
2026-11-12T11:31:00.333Z	j1	state	ACTOR_STATE_CRASHED	kind-control-plane	…
```

**我们实测了** x86 服务器虚拟机上两种进程死亡方式，每种一个 actor。进程主动退出后的 14 秒内，6 次采样全部显示 `ACTOR_STATE_RUNNING`，6 次请求都收到 Envoy 返回的 503。超内存被杀则不同：触发内存分配的请求发出 2.3 秒后，Substrate 就记录了崩溃。只有这个短暂窗口内发出的一次请求收到了 Envoy 报错。

14 秒还不够有说服力，于是我们重跑了进程退出实验并持续观察了 20 分钟。一个 actor 期间不发请求，另一个 actor 每 60 秒发一次请求。

```listing
title: 进程退出 20 分钟后再尝试挂起
source: capture/lab/V-validation/11-process-exit-long-watch/10-watch.tsv
lang: text
note: 未收请求的 actor e1 的六行记录。中间删节了 e1 的 80 行状态记录，全部都是 ACTOR_STATE_RUNNING。快照列和错误末尾已删节。
---
2026-11-12T12:45:20.264Z	e1	exit-request	200	0.068987	exiting with code 3
2026-11-12T12:45:36.467Z	e1	state	ACTOR_STATE_RUNNING	kind-control-plane	…
…
2026-11-12T13:05:57.588Z	e1	call-after-watch	503	0.070948	upstream connect error or disconnect/reset before headers. reset reason: connection termination
2026-11-12T13:05:57.886Z	e1	suspend-attempt	Error: failed to suspend actor: rpc error: code = Internal desc = internal server error: workflow failed at step CallAteletSuspend: actor lab-v/e1 crashed…
2026-11-12T13:05:58.168Z	e1	state	ACTOR_STATE_CRASHED	kind-control-plane	…
2026-11-12T13:05:58.604Z	e1	after-revert	ACTOR_STATE_SUSPENDED	-	…
```

**我们实测了**两个 actor，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），在进程退出后连续观察了 20 分 36 秒。按 15 秒间隔分别采样 81 次和 80 次，两个 actor 每次都显示 `ACTOR_STATE_RUNNING`。发往第二个 actor 的全部 20 次请求都返回了 Envoy 的 503。观察结束后的第一次挂起调用失败，这才把 actor 标为崩溃。随后回退让它回到 `ACTOR_STATE_SUSPENDED`，下一次请求返回 200，计数从最后一份持久化快照继续。

可见，无论有没有流量进入，Substrate 在 20 分钟内都不会主动发现进程退出。这期间每个死掉的 actor 还白白占着 worker 的一颗 CPU，[第 4.5 节](#s-sizing-a-pool)会算这笔容量账。更长时间的观察以及 worker 重启留待下一版测试。

两次实验里都是靠挂起调用才发现进程已经退出。做检查点失败后，失败的挂起流程顺带把 actor 标记成了崩溃。

你的 harness 必须兜住进程退出的场景。一旦请求返回 `upstream connect error` 而状态仍是 `ACTOR_STATE_RUNNING`，就去调用 `SuspendActor`，并预期它会报错。每轮结束后都会自动挂起的 harness 不用写额外代码就能顺带处理这一情况。

## 停机节点上的 actor {#s-crashed-and-revertactor-an-actor-on-a-node-that-stops}

如果一台节点停机且没有马上恢复，还会冒出另外三种情况，而且一开始都不是 `ACTOR_STATE_CRASHED`。我们在带两个 worker 节点的集群上停掉了其中一台，跑出了这三种情况。[放置](#s-placement)一节给出了完整时间线和调度器侧的视角。

| 节点停机时 actor 的状态 | 你看到的状态 | 请求或调用返回的文本 |
|---|---|---|
| 已挂起，随后有请求到达 | 持续数分钟 `ACTOR_STATE_RESUMING`，之后变为 `ACTOR_STATE_CRASHED` | 客户端超时得到 504，随后每次等 5 到 8 s 得到 503 `actor lab-n/u1 unavailable` |
| 运行中 | `ACTOR_STATE_RUNNING` | 503 `upstream connect error or disconnect/reset before headers. reset reason: connection termination` |
| 以上任一情况调用 `revert` | `ACTOR_STATE_RESUMING` 或 `ACTOR_STATE_REVERTING` | `another operation is in progress for this actor`，或 `is not in a revertable state (got: ACTOR_STATE_RESUMING`，或 `while calling atelet Terminate` |

**我们实测了**这些情况，环境为第二台 x86 服务器虚拟机（16 vCPU、23 GB），使用 gVisor，每种情况一个 actor。拥有已完成快照的已挂起 actor 从首次请求起停在 `ACTOR_STATE_RESUMING` 长达 5 分 33 秒，在停机命令发出 5 分 44 秒后才变为崩溃。带有 pending 快照的已挂起 actor 在停机 10 分 42 秒后依然停在 `ACTOR_STATE_RESUMING`，尽管最后 8 分 43 秒里没有任何请求。运行中的 actor 在整个 10 分钟和 150 次探测请求里一直维持 `ACTOR_STATE_RUNNING`。

```listing
title: 节点停机期间两次回退都被拒绝
source: capture/lab/L-gaps/multinode/80-stop-before-upload.tsv
lang: text
note: actor p3 的五行记录。两次回退之间的请求以及 10 分钟等待已删节。追踪只保留每条 CLI 报错的前 200 个字符。
---
2026-11-12T12:22:55.258Z	node-stop	docker stop multi-worker2
2026-11-12T12:23:15.930Z	first-request	504	10.054853		|	ACTOR_STATE_RESUMING	multi-worker2	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:-,SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_PENDING:gen3:multi-worker2
2026-11-12T12:23:16.115Z	revert-attempt-1	Error: failed to revert actor: rpc error: code = Aborted desc = another operation is in progress for this actor 
…
2026-11-12T12:33:37.802Z	revert-attempt-2	Error: failed to revert actor: rpc error: code = FailedPrecondition desc = Actor lab-n/p3 is not in a revertable state (got: ACTOR_STATE_RESUMING, want one of [ACTOR_STATE_RUNNING ACTOR_STATE_CRASHED], or ACTOR_STATE_SUS
2026-11-12T12:33:38.407Z	probe-after-revert	503	0.193436	actor lab-n/p3 unavailable: AssignWorker prerequisite not met for Actor: lab-n/p3 (got: ACTOR_STATE_CRASHED, want ACTOR_STATE_SUSPENDED)	|	ACTOR_STATE_CRASHED	multi-worker2	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:-,SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_PENDING:gen3:multi-worker2
```

从这些实验可以总结出三条规律。

- **长时间停留在 `ACTOR_STATE_RESUMING` 本身就是故障信号。** 小型 actor 正常恢复不到一秒，而这里卡了好几分钟。在第一次实验里，崩溃发生在节点 `NotReady` 5 分钟后 Kubernetes 驱逐 worker pod 的那一秒之后。如果没有请求触发，没有任何机制会自动把 actor 移出这个状态。
- **停机节点上正在运行的 actor 不会被自动标记为崩溃。** 调用方看到的报错和容器进程主动退出时一模一样。要区分这两者，运行 `kubectl ate get workers`：停机节点上的 worker 要么显示 `WORKER_STATE_UNAVAILABLE`，要么已经不在列表里。
- **节点停机期间调用回退帮不上忙。** 对三个 actor 发起的 4 次尝试全部失败或没有持久效果。对运行中的 actor 执行回退，只会把它留在 `ACTOR_STATE_REVERTING`。之后每个请求都会收到带着 `(got: ACTOR_STATE_REVERTING, want ACTOR_STATE_SUSPENDED)` 的 503。

走出 `ACTOR_STATE_REVERTING` 的办法是再次执行回退，而且必须等节点恢复之后。`RevertActor` 接受已经处于该状态的 actor，并从上一次中断的步骤继续执行 {{code}}。随后的一组节点停机测试验证了这一点。

**我们实测了**一个以 `--mode sync` 挂起的 actor，环境为第二台 x86 服务器虚拟机（16 vCPU、23 GB），在一轮运行里连续做了五次回退。第一次回退在停机后 10 s 发起，20.2 s 后失败，actor 留在 `ACTOR_STATE_REVERTING`。之后在 50 s、71 s 和 371 s 发起的三次回退各自在 0.2 s 内失败。随后我们重新启动节点。15 s 后节点上的 `atelet` 运行起来，此时 actor 已经变为 `ACTOR_STATE_CRASHED`。第五次回退在 0.2 s 内成功返回，下一次请求在另一台节点上 0.47 s 返回 200。

```listing
title: 节点停机期间四次回退失败，节点恢复后第五次成功
source: capture/lab/P-node-loss/74-second-revert.tsv
lang: text
note: actor i9 的六行记录。各列依次为时间、距停机命令的秒数、事件和详情。每条报错在失败调用名后截断，第五次回退打印的 actor 行末尾已删节。
---
2026-11-12T14:51:05.501Z	t=30.6	revert-1-right-after-stop	20.2 s | Error: failed to revert actor: rpc error: code = Unavailable desc = while calling atelet Terminate: …
2026-11-12T14:51:24.853Z	t=50.0	revert-2-after-workers-unavailable	0.2 s | Error: failed to revert actor: rpc error: code = Unavailable desc = while calling atelet Terminate: …
…
2026-11-12T14:56:45.527Z	t=370.7	revert-4-after-eviction	0.2 s | Error: failed to revert actor: rpc error: code = Unavailable desc = while calling atelet Terminate: …
…
2026-11-12T14:57:00.955Z	t=386.1	atelet-on-node-running	atelet-gsmxg:Running atelet-tfq5g:Running 
2026-11-12T14:57:01.180Z	t=386.3	state-before-revert-5	ACTOR_STATE_CRASHED	multi-worker2	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:multi-worker2
2026-11-12T14:57:01.440Z	t=386.6	revert-5-after-node-return	0.2 s | ATESPACE   NAME   TEMPLATE      STATE                   WORKER POD   WORKER IPS   VERSION   AGE lab-n      i9     lab-n/nb-50   ACTOR_STATE_SUSPENDED   <none> …
```

所以节点宕机期间反复重试回退毫无意义。在其他几组实验里，对处于 `ACTOR_STATE_REVERTING` 的 actor 重复 3 到 28 次回退无一成功。每次失败的回退不过是再去调一遍已经失联的 `atelet`。

节点恢复后的表现还有一个前提需要注意。在更早的四个案例里，节点重启后 216 到 223 s 时 actor 依然停在 `ACTOR_STATE_REVERTING`，期间我们没有发过任何命令。那几个案例里池 pod 已经被驱逐，节点回来时上面没有池 pod。清理脚本随后删掉了这些 actor，我们没能逐一记录结果。也就是说，节点回归后，有一次状态自己清掉了，有四次没有。节点恢复后先查状态，如果还停在 `ACTOR_STATE_REVERTING`，就再发一次回退。

早期实验留下的唯一可行路径我们也实测过了。等 worker 都变成 `WORKER_STATE_UNAVAILABLE` 再发回退，可以救出唯一一类 actor：以 `--mode sync` 挂起，且节点停机后没收到过任何请求。这次回退花了 7.1 s，随后的请求成功落在了另一台节点上。[第 8.2 节](#s-when-a-dependency-is-down)给出了每种情况的完整操作手册。

**千万不要回退用默认异步模式挂起的 actor。** 它最新的快照还以 `PENDING` 状态留在停机节点的磁盘上，节点回来时数据也会一起回来。在一次测试中，节点停机 81 s 后恢复，我们没做回退直接发请求，0.36 s 就返回 200，计数从 5 接着涨到了 6。处于相同状态的第二个 actor 先挨了一次回退，结果下一次响应的计数退回到了 4，最后一份持久化快照之后的两次调用全部白丢。

## RevertActor {#s-crashed-and-revertactor-revertactor}

**RevertActor：** 丢弃 actor 当前的执行现场，并把它退回到最后一份已完成持久化快照处的 `ACTOR_STATE_SUSPENDED` 状态。它接受崩溃中的 actor、运行中的 actor，以及最新快照留在节点上的已挂起 actor {{docs}}。它也接受处于 `ACTOR_STATE_REVERTING` 的 actor，方便你重新发起回退 {{code}}。按我们的实测，这第二次回退只有在原节点恢复后才会成功。

回退操作会停掉任何仍在跑的沙箱、清掉节点上的快照文件，并删去尚未完成的上传 {{docs}}。回退后的 actor 不再绑定节点，下一次请求会直接从对象存储恢复它。

| 实验场景 | 最后一份已完成快照 | 此后执行过的调用 | 回退后的首次响应 |
|---|---|---|---|
| 删除 worker pod | 计数 8 | 9、10、11 | 计数 9 |
| 删掉节点本地快照 | 计数 3 | 4、5 | 计数 4 |
| 重启节点 | 计数 3 | 4、5 | 计数 4 |

第三列里的调用全部消失了。actor 的表现就好像这些调用从未发生过。

**我们实测了** x86 服务器虚拟机上对计数器 actor 的一次回退：`kubectl ate revert actor` 在 0.22 秒内返回。三次运行中，回退后的首次请求耗时 0.38 到 0.42 秒。但节点重启后，那次首次请求等了 5 秒并报错 `no worker has room for the actor`，尽管所有 pod 都已运行。78 秒后再发请求才返回 200。[放置](#s-placement)一节解释了这个 503：控制平面恢复后的头几十秒里，池里还没有任何处于活跃状态的 worker。

回退只会倒回 actor 自身的状态。快照之后 actor 发起过的外部工具调用不会撤销，外部数据卷里的内容也会原样保留 {{docs}}。外部数据卷留待下一版测试。

```figure
id: fig-3-5
kind: decision
title: 我的 actor 返回了 503 或 500
claim: 报错文本会告诉你 actor 所处的状态，而状态决定了唯一有效的处理调用.
caption: 每行从左到右阅读。玫红色框表示错误与故障状态，最后一行对应健康 actor 遇到池满的情形。秒数取自 x86 服务器虚拟机上的实验。 From capture/lab/D-durability/30-local-loss.tsv, capture/lab/J-container-death/10-trace.tsv, and capture/lab/D-durability/10-watch-part1.tsv.
```

我们的立场：必须在你自己的 harness 里定义崩溃意味着什么，因为 Substrate 不会替你做决定。节点重启之后，`my-counter-1` 一直保持崩溃状态，直到我们手动执行回退。只有当最近几次调用重新执行也不会带来重复副作用时，才适合自动触发回退。已经执行过的工具调用无法撤回，所以工具本身必须支持幂等。对其他类型的 actor，请在每一个不能丢失的检查点上使用 `--mode sync` 挂起。

```takeaways
- 先读报错文本：AssignWorker 的 got 后写着状态，upstream connect error 说明进程或节点已死。
- 对已崩溃的 actor 执行 kubectl ate revert actor，因为恢复调用会被直接拒绝。
- 运行中的 actor 若返回 503，先调用 SuspendActor，让 Substrate 把它标为崩溃。
- 记住回退之后，最后一份 COMPLETED 快照以来的所有调用都会丢失。
- 节点重启后，先等 worker 完成注册再发请求。
- 把崩溃返回的 503 从池满重试循环里单独摘出来。
- 长期卡在 RESUMING 的 actor 视为所在节点已宕机，立刻检查它的 worker。
- 只有节点停机前已 sync 挂起、停机后无新请求、且 worker 已显示不可用时，才在停机期间执行回退。
- 节点恢复后，如果 actor 仍停在 REVERTING，再补发一次回退。
- 节点停机期间，绝不要回退用默认异步模式挂起的 actor。
```

Sources: capture/lab/summary/failures-x86.json, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/B-lifecycle/25-actor-crashed.yaml, capture/lab/B-lifecycle/26-actor-after-revert.yaml, capture/lab/D-durability/30-local-loss.tsv, capture/lab/D-durability/32-x1-after-loss.yaml, capture/lab/D-durability/34-x2-atelet-restart.log, capture/lab/D-durability/40-node-reboot.tsv, capture/lab/D-durability/44-r1-after-reboot.yaml, capture/lab/D-durability/46-after-reboot-followup.txt, capture/lab/D-durability/10-watch-part1.tsv, capture/lab/J-container-death/10-trace.tsv, capture/lab/J-container-death/14-j2-after-oom.yaml, capture/lab/V-validation/11-process-exit-long-watch/10-watch.tsv, capture/lab/V-validation/11-process-exit-long-watch/11-workers-end.txt, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/75-stop-after-upload-revert.tsv, capture/lab/L-gaps/multinode/80-stop-before-upload.tsv, capture/lab/L-gaps/multinode/90-stop-while-running.tsv, capture/lab/L-gaps/multinode/98-worker-state-rpcs.log, capture/lab/P-node-loss/74-second-revert.tsv, capture/lab/P-node-loss/10-a-quiet-revert.tsv, capture/lab/P-node-loss/88-pending-snapshot-node-returns.tsv, capture/lab/P-node-loss/return-b60.tsv, capture/lab/P-node-loss/return-bevict.tsv, capture/lab/P-node-loss/return-cquiet.tsv, capture/lab/P-node-loss/return-creq.tsv, capture/lab/summary/node-loss-x86.json. Agent Substrate v1.0.0: api/ateapi/v1/ateapi.proto (ActorStatus.crash, RevertActorRequest, ReportActorCrashed), cmd/ateapi/internal/controlapi/workflow_revert.go, docs/reference/api-guide.md (ResumeActor, RevertActor, Eviction).
