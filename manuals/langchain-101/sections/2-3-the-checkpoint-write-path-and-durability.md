# 检查点写入路径：put、put_writes 与持久性

> 在节点刚返回就崩溃的场景下，100 次 sync 试验中有 97 次、100 次 async 试验中有 95 次重跑了该节点，因此必须用任务命名空间作为节点副作用的幂等键。

三个节点并行执行。一个向模型提问，一个调用天气工具，第三个还在干活时进程突然崩溃。你启用了 `durability="sync"`，因为文档称它是安全模式。你恢复该线程，结果模型节点又跑了一遍。它的回答明明早就返回了，如果它带有副作用，现在这个副作用就已经发生了两次。

读完本节后，你能说出 superstep 的每一部分由哪个保存器调用落盘，以及崩溃会重放哪些工作。你也能用任务命名空间构造出幂等键。

## 每个 superstep 对应两类写入 {#s-the-checkpoint-write-path-and-durability-two-writes-for-every-superstep}

**`put_writes`：** 保存单个已完成任务写入结果的保存器调用，写入 `writes` 表的多行记录。这些行挂载在该 superstep 启动时所基于的检查点之下。

**`put`：** 保存一个完整检查点（即某个 superstep 结束后的状态）的保存器调用，写入 `checkpoints` 表的一行记录。

当一个任务完成时，循环先把它的写入记在内存里，再把 `put_writes` 提交给后台执行器 {{code libs/langgraph/langgraph/pregel/_loop.py:523-551}}。默认情况下不会有任何代码等待这个 future 完成。唯一的例外是 `DeltaChannel` 的写入：`_checkpointer_put_after_previous` 会等待所有待定写入的 future 以及上一次 `put` 完成 {{code libs/langgraph/langgraph/pregel/_loop.py:1748-1760}}。更新阶段结束后，`_put_checkpoint` 构造检查点并提交 `put` {{code libs/langgraph/langgraph/pregel/_loop.py:1275-1420}}。开启 `durability="sync"` 时，循环会在规划下一个 superstep 之前等待这一个 `put` future 完成 {{code libs/langgraph/langgraph/pregel/main.py:3103-3105}}。这就是 `sync` 等待的全部内容。

在 `durability="exit"` 模式下，运行期间完全不会调用 `put_writes`，中间的 `_put_checkpoint` 调用也会跳过保存器 {{code libs/langgraph/langgraph/pregel/_loop.py:1325-1351}}。唯一的检查点只在运行退出时保存 {{code libs/langgraph/langgraph/pregel/_loop.py:1543-1553}}。

## 实测采集的调用顺序 {#s-the-checkpoint-write-path-and-durability-the-order-of-the-calls-captured}

我们在 x86 服务器虚拟机上用 Qwen3 4B 和 `SqliteSaver` 记录了一次 `create_agent` 运行中的每一次保存器调用。模型请求了两次工具调用，然后给出回答。下面是 `sync` 模式下从工具步骤到结束的日志：

```listing
title: `sync` 持久性模式下工具步骤与最后模型步骤的保存器调用
source: capture/lab/internals/03-checkpoint/trace.txt
lang: text
---
  [ 21] tick step=2 run=['tools', 'tools']
  [ 22]   task done  tools      -> loop.put_writes ['messages', 'branch:to:model']
  [ 23]   task done  tools      -> loop.put_writes ['messages', 'branch:to:model']
  [ 25]   loop._put_checkpoint source=loop exiting=False
  [ 27]     SAVER.put_writes ckpt=..3a2745cf3dd2 task=9360c94c channels=['messages', 'branch:to:model']
  [ 28]     SAVER.put_writes ckpt=..3a2745cf3dd2 task=b0bb9318 channels=['messages', 'branch:to:model']
  [ 29]     SAVER.put id=..0f5fddfed5a3 parent=..3a2745cf3dd2 step=2 source=loop
  [ 31] tick step=3 run=['model']
  [ 32]   task done  model      -> loop.put_writes ['messages']
  [ 34]   loop._put_checkpoint source=loop exiting=False
  [ 36]     SAVER.put id=..930ea1dbdfc0 parent=..0f5fddfed5a3 step=3 source=loop
  [ 39]     SAVER.put_writes ckpt=..0f5fddfed5a3 task=7f67758b channels=['messages']
```

看第 34 到第 39 行。第 3 步的检查点在第 36 行就已经存好，循环也继续往前走了。但该步骤模型任务 `7f67758b` 的写入直到第 39 行才到达保存器，反倒晚于已经包含这些结果的检查点。在这个位置上，这个顺序没有造成损害，因为检查点已经覆盖了这一步。但它清楚地证明：即便在 `sync` 模式下，循环也不会等待 `put_writes`。

真正的隐患出现在 superstep 更早的时刻。如果一个任务已经返回，而它的同级任务还在运行，此时只有 `put_writes` 能保住它的输出。在有负载的虚拟机上的一次运行里，全部五个任务各自等待了 3.0 到 4.4 ms 该调用才完成。[图](#fig-2-3)放大了每个 superstep 末尾的时间段。

```figure
id: fig-2-3
kind: timeline
title: 一次 sync 运行中，每个已完成任务等待 put_writes 落盘的耗时
claim: 在一次有负载的运行中，已完成任务有 3.0 到 4.4 ms 尚未持久化，而 `sync` 只等待检查点的 `put`.
caption: 每个面板都是一个 superstep 的末尾，放大到最后一个任务返回后的毫秒级区间。上方泳道是循环，下方泳道是后台保存器。实心青绿色块是 `put`，空心框是 `put_writes` 调用，玫瑰色色带则是任务尚未持久化的时间窗口。面板之间的标签标出了下一个任务及其耗时。 From capture/lab/internals/03-checkpoint/a_sync.trace.jsonl.
```

同一份跟踪日志还暴露了开头的一个空隙。输入检查点（第 -1 步）在第 9 行才到达保存器，而 `__start__` 任务早在第 5 行就已返回。也就是说，`sync` 在第一个任务启动前并不等待输入检查点，它是在你的图的第一个节点运行前才开始等待的。

## 任务完成与检查点落盘之间的崩溃 {#s-the-checkpoint-write-path-and-durability-a-crash-between-finished-tasks-and-the-checkpoint}

测试图在 `SqliteSaver` 上并行运行 `a`、`b`、`c`，随后运行 `d`。`a` 让 Qwen3 4B 说出一种水果，`b` 调用 `get_weather` 工具。`c` 等待两者都返回，再等待一段设定时长，然后调用 `os._exit(17)`。接着由一个新进程调用 `invoke(None)` 恢复该线程，并记录重新运行了哪些节点。

**我们实测了**这一场景：在 x86 服务器虚拟机上，每个单元格跑 50 次试验，共进行两轮。第 1 轮跑完整崩溃矩阵，第 2 轮重复 0 s 和 0.2 s 两组并同时记录任务命名空间。下表中的区间为 95% Wilson 置信区间：

| 模式 | 崩溃前等待时长 | 第 1 轮：重跑 `a` | 第 2 轮：重跑 `a` | 合并结果，95% Wilson 区间 |
|---|---|---|---|---|
| `sync` | 0 s | 50 次中 49 次 | 50 次中 48 次 | 100 次中 97 次，0.915 至 0.990 |
| `async` | 0 s | 50 次中 45 次 | 50 次中 50 次 | 100 次中 95 次，0.888 至 0.978 |
| `sync` | 0.2 s | 50 次中 0 次 | 50 次中 0 次 | 100 次中 0 次 |
| `async` | 0.2 s | 50 次中 0 次 | 50 次中 0 次 | 100 次中 0 次 |
| `exit` | 0 s 与 0.2 s | 100 次均无检查点 | 未运行 | |

在所有试验中，`b` 从未重跑过。工具几毫秒就返回了，所以它的 `put_writes` 早在崩溃之前就已完成。`a` 返回最晚，只比 `c` 退出早几毫秒，因此它的写入还在路上。所有 `exit` 试验都没有留下检查点，恢复时抛出 `EmptyInputError: Received no input for __start__`。[图](#fig-2-3b)绘制了每一次试验的结果。

```figure
id: fig-2-3b
kind: chart
title: superstep 中途崩溃后，恢复操作重跑了哪些节点
claim: 无等待时，最后返回的模型节点在 100 次 `sync` 试验中重跑了 97 次、在 100 次 `async` 试验中重跑了 95 次，而等待 0.2 s 后一次也没有重跑.
caption: 每个圆点代表一次试验，每个单元格 50 次，共两轮。玫瑰色点表示重跑了模型节点 `a` 和崩溃节点 `c`，青绿色点表示只重跑了 `c`，灰色点表示没有任何可恢复的状态。 From capture/lab/internals/03-checkpoint/crash.json and capture/lab/internals/03-checkpoint/taskns.json.
```

在零等待条件下，持久性模式没有任何差别。两者的置信区间高度重叠，第 2 轮中 `async` 下的重跑次数甚至还更高。两种模式都是在步骤末尾等待，而崩溃发生在步骤结束之前。风险就在于每个任务完成之后那一次 `put_writes` 的时间窗口。在有负载的虚拟机上，`SqliteSaver` 的单次 `put_writes` 调用在 `sync` 下平均耗时 4.6 ms，在 `async` 下平均耗时 4.2 ms（见[第 2.6 节](#s-checkpoint-growth-and-the-cost-of-a-superstep)）。在真实智能体里，模型节点常常在较慢的同级任务仍在执行时返回，这正是风险窗口所在。

## 为什么恢复能找到正确的任务 {#s-the-checkpoint-write-path-and-durability-why-a-resume-finds-the-right-tasks}

**任务 ID（Task id）：** 某个 superstep 中单个任务的标识符。循环通过 `xxh3` 哈希计算它 {{code libs/langgraph/langgraph/pregel/_algo.py:616-623}} {{code libs/langgraph/langgraph/pregel/_algo.py:990-997}}。PUSH 任务哈希六个值，PULL 任务哈希五个固定值加上其触发器。这些值包括检查点 ID、命名空间、步骤号、节点名、PULL 或 PUSH 类型，以及触发器或 `Send` 索引。

任务的写入连同任务 ID 一起，保存在该 superstep 启动所依赖的检查点下 {{code libs/langgraph/langgraph/pregel/_loop.py:523-531}}。恢复时加载同一检查点、规划同一批任务，就会算出完全相同的任务 ID。已有已保存写入的任务会直接取回这些写入 {{code libs/langgraph/langgraph/pregel/_loop.py:841-854}}，运行器只执行没有已保存写入的任务 {{code libs/langgraph/langgraph/pregel/main.py:3085}}。失败或停在中断处的任务没有已保存输出，因此会重新运行 {{code libs/langgraph/langgraph/pregel/_task_status.py:99-129}}。

检查点 ID 本身每次都是新生成的 `uuid6` {{code libs/langgraph/langgraph/pregel/_checkpoint.py:334}}。因此，只有当起始检查点已经保存下来时，任务 ID 才会复现。如果起始检查点丢了，恢复就会从更早的检查点起步并生成新的任务 ID。在第 2 轮的全部 200 次试验中，这种情况一次都没有发生，因为在那些试验里，`a` 的模型调用耗时远大于前一个检查点 `put` 的耗时。

## 把任务命名空间用作幂等键 {#s-the-checkpoint-write-path-and-durability-the-task-namespace-as-an-idempotency-key}

节点可以从配置中读取自己的任务命名空间，格式为 `<node>:<task id>`。崩溃矩阵的第 2 轮在每个节点的第一行记录了它：

```listing
title: 在节点中读取任务命名空间
source: capture/lab/internals/03-checkpoint/crash.py
lang: python
---
        rec["ns"] = get_config()["configurable"]["checkpoint_ns"]
```

```listing
title: 崩溃运行与恢复运行中的命名空间对比
source: capture/lab/internals/03-checkpoint/taskns.txt
lang: text
note: 仅截取各单元格的命名空间统计结果。
---
  durability=sync  wait=0.0s: {"n": 50, "categories": {"a and c": 48, "only c": 2}, … "ns": {"c ns same": 50, "a ns same when a rerun": 48, "a rerun": 48, "b ns same when b rerun": 0, "b rerun": 0}}
  durability=async wait=0.0s: {"n": 50, "categories": {"a and c": 50}, … "ns": {"c ns same": 50, "a ns same when a rerun": 50, "a rerun": 50, "b ns same when b rerun": 0, "b rerun": 0}}
```

每一个重跑的节点拿到的命名空间都与首次运行时完全一致：200 次试验中的 `c` 全部一致，98 次重跑的 `a` 也全部一致。如果副作用以任务命名空间为键，就能跳过全部 98 次 `a` 的重复执行。这一结论在 `sync` 和 `async` 下都成立。

因此，请用节点的任务命名空间为它的副作用加幂等键。按照[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)的做法，把这个键与副作用一起存下来，再次执行时如果键已存在就直接跳过。新一轮对话会规划出带新 ID 的新任务，所以在新一轮中发出同样请求仍会正常执行新副作用。而在 `exit` 模式下，崩溃后没有任何检查点可恢复，此时必须基于你自己的业务数据来构造幂等键。

任务命名空间的稳定性依赖起始检查点已落盘。如果起始检查点丢失，重放时会生成全新的任务 ID。到那时，只有你自行保存的业务键（例如订单号）才能拦住重复的副作用。

```takeaways
- 无论使用 `sync` 还是 `async`，崩溃前刚返回的节点在恢复时都可能重新运行。
- 用 `get_config` 中的 `checkpoint_ns` 为每个节点副作用设置幂等键，并将该键与副作用一并持久化。
- 选择 `sync` 还是 `async` 应出于其他考量，因为两者都保护不了最后几毫秒内刚返回的任务。
- `exit` 模式下的线程崩溃后必须用原始输入重新启动，因为 `invoke(None)` 会抛出 `EmptyInputError`。
```

Sources: capture/lab/internals/03-checkpoint/trace.txt, capture/lab/internals/03-checkpoint/run.py, capture/lab/internals/03-checkpoint/a_sync.trace.jsonl, capture/lab/internals/03-checkpoint/a_async.trace.jsonl, capture/lab/internals/03-checkpoint/a_exit.trace.jsonl, capture/lab/internals/03-checkpoint/crash.py, capture/lab/internals/03-checkpoint/crash.txt, capture/lab/internals/03-checkpoint/crash.json, capture/lab/internals/03-checkpoint/taskns.txt, capture/lab/internals/03-checkpoint/taskns.json, capture/lab/internals/08-costs/trace.txt; libs/langgraph/langgraph/pregel/_loop.py, libs/langgraph/langgraph/pregel/main.py, libs/langgraph/langgraph/pregel/_algo.py, libs/langgraph/langgraph/pregel/_task_status.py, and libs/langgraph/langgraph/pregel/_checkpoint.py at langgraph 1.2.22.
