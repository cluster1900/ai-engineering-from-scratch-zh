# 通道与写入冲突

> 在部署前，请为每个会被两个节点在同一 superstep 中写入的键配置归约器：一次冲突会破坏该线程此后的每一次读取，只有加上归约器才能修复。

你给一个原本正常运行的图加了第二条分支。两条分支都向模型请求一个值并设置 `x`。第一次运行就抛出 `InvalidUpdateError`。你打开管理后台查看这个线程，结果这次读取抛出了同样的错误，重试运行也会抛出同样的错误，发起新一轮对话同样报错。

读完本节后，你能说出每种通道类型在单个 superstep 中收到零次、一次或两次写入时的行为。你也能修复因冲突而损坏的线程，并判断消息 ID 何时会在恢复过程中发生变化。

## 七种通道，三种情况 {#s-channels-and-colliding-writes-seven-channels-three-cases}

**通道（Channel）：** 保存图状态中某一个键，或保存循环内部某一个值的对象。`apply_writes` 在每个 superstep 中只调用一次它的 `update`，把该通道本步收到的全部写入一并传入。

本次采集直接用 `apply_writes` 会传入的同一套写入列表驱动各个通道类。这部分不调用模型，因为测试对象只是通道类本身。下表记录了 `langgraph` 1.2.22 下的结果：

| 通道 | 用途 | 无写入 | 单次写入 | 同一 superstep 两次写入 |
|---|---|---|---|---|
| `LastValue` | 未配归约器的状态键 | 保持原值 | 替换原值 | 抛出 `InvalidUpdateError` |
| `BinaryOperatorAggregate` | 配有归约器的键，例如 `add_messages` | 保持原值 | 折叠合并 | 按任务路径顺序依次折叠 |
| `Topic(accumulate=False)` | `__pregel_tasks`，即 `Send` 队列 | 清空队列 | 保留该值 | 同时保留两个值 |
| `EphemeralValue(guard=True)` | `__start__`，即输入通道 | 清空并更新版本 | 保留该值 | 抛出异常 |
| `EphemeralValue(guard=False)` | `branch:to:<node>`、`jump_to` | 清空并更新版本 | 保留该值 | 保留最后一个值 |
| `NamedBarrierValue` | `join:a+b:c`，等待多个节点的汇聚边 | 保持已见名称 | 添加该名称 | 同时添加两个名称 |
| `DeltaChannel`（beta） | 存写入而非全量值的消息列表 | 保持原值 | 调用一次归约器 | 一次归约器调用处理全部两次写入 |

表中各行均来自通道源码：`LastValue` 收到超过一个值就会抛出异常 {{code libs/langgraph/langgraph/channels/last_value.py:56-64}}。`BinaryOperatorAggregate` 依次折叠每个值，且拒绝同时出现两个 `Overwrite` 值 {{code libs/langgraph/langgraph/channels/binop.py:127-148}}。两种临时通道在收到空更新时都会清空自身 {{code libs/langgraph/langgraph/channels/ephemeral_value.py:55-68}}。未开启 `accumulate` 的 `Topic` 在每次更新时都会先清空自己 {{code libs/langgraph/langgraph/channels/topic.py:77-85}}。屏障通道会逐个加入它认识的名称 {{code libs/langgraph/langgraph/channels/named_barrier_value.py:56-67}}。`DeltaChannel` 则把整份写入列表一次性交给归约器处理 {{code libs/langgraph/langgraph/channels/delta.py:159-183}}。

```listing
title: 一个通道，三次更新
source: capture/lab/internals/02-channels/trace.txt
lang: text
---
## LastValue
  update([1]) -> returns True; available=True get=1 checkpoint()=1
  update([]) -> returns False; available=True get=1 checkpoint()=1
  update([2, 3]) -> RAISES InvalidUpdateError: At key 'x': Can receive only one value per step. Use an Annotated key to handle multiple values.; available=True get=1 checkpoint()=1
```

## 一次冲突如何损坏整个线程 {#s-channels-and-colliding-writes-the-conflict-that-breaks-a-thread}

错误本身在[第 6.1 节](#s-stategraph-state-and-reducers)已有介绍，但冲突之后线程会发生什么，文档并未说明。

本次采集在 x86 服务器虚拟机上用 Qwen3 4B 和 `InMemorySaver` 运行 `START -> a` 与 `START -> b`。`a` 让模型输出数字 1 并作为 `x` 返回，`b` 同理输出 2。`x` 没有归约器。异常是在更新阶段抛出的，此时两个节点体和两次模型调用都已经执行完毕 {{code libs/langgraph/langgraph/pregel/_loop.py:732}} {{code libs/langgraph/langgraph/pregel/_algo.py:319}}：

```listing
title: 抛出的异常，以及此前已保存的写入
source: capture/lab/internals/02-channels/trace.txt
lang: text
note: 栈帧列表与逐个检查点转储已省略。
---
raised InvalidUpdateError: At key 'x': Can receive only one value per step. Use an Annotated key to handle multiple values.
…
node bodies that ran before the raise: ['a', 'b']
loop.put_writes calls before the raise (writes already persisted as pending): [('__start__', [('x', 0), ('branch:to:a', None), ('branch:to:b', None)]), ('b', [('x', 2)]), ('a', [('x', 1)])]
get_state after the raise ALSO raises InvalidUpdateError via ['main.py:1496', 'main.py:1331', '_algo.py:319', 'last_value.py:64']
get_state_history: 2 snapshots
raw saver.get_tuple works: checkpoint step=0 pending_writes=[('26351ed0', 'x', 1), ('8f6a50fe', 'x', 2)]
…
invoke(None) resume raises again: InvalidUpdateError; node bodies re-run on resume: [] (empty means the saved writes were reapplied, not re-executed)
```

两次写入都已作为第 0 步检查点的待定写入保存下来。`get_state` 为了构造返回状态会重新应用待定写入 {{code libs/langgraph/langgraph/pregel/main.py:1326-1333}}，因此它带着同样的两个值再次调用同一个 `LastValue.update`，并抛出同样的错误。`invoke(None)` 也会重新应用相同的写入并直接报错，根本不会运行节点或模型。只有底层保存器本身还能读取这个线程。

## 修复损坏的线程 {#s-channels-and-colliding-writes-repairing-a-broken-thread}

**我们实测了**四种修复办法：在 x86 服务器虚拟机上用 Qwen3 4B、同一个图和 `InMemorySaver` 各跑一次。整个脚本共进行了 14 次模型调用：

```listing
title: 修复 `LastValue` 冲突线程的四种方式
source: capture/lab/internals/02-channels/repair.txt
lang: text
note: `update_state` 结果中的检查点 ID 以及第 3、第 4 部分已省略。
---
## 1. same graph, after the raise
get_state: raises InvalidUpdateError: At key 'x': Can receive only one value per step. Use an Annotated key to handle multiple v
update_state(cfg, {'x': 9}): ok -> {'configurable': {'thread_id': 't1', 'checkpoint_ns': '', …
invoke(None): raises InvalidUpdateError: At key 'x': Can receive only one value per step. Use an Annotated key to handle multiple v
node bodies run by invoke(None): ['a', 'b']; model calls so far 4
invoke({'x': 5}) as a new turn: raises InvalidUpdateError: At key 'x': Can receive only one value per step. Use an Annotated key to handle multiple v

## 2. same saver, graph recompiled with x: Annotated[int, operator.add]
get_state: ok -> {'x': 3}
invoke(None): ok -> {'x': 3}
node bodies run by invoke(None): []; model calls so far 8
```

`update_state` 写出了一个新的检查点，但随后的 `invoke(None)` 重新执行了两个节点和两次模型调用，接着又报错。发起新一轮对话同样报错，因为图本身还是错的。从输入检查点分叉再跑，还是会执行两个节点然后报错。只有修复 schema 真正有效。用同一个保存器加载带有 `x: Annotated[int, operator.add]` 的新图后，线程立刻可读并顺利结束。没有任何节点重新运行，因此也不必为模型调用再付一次费。

[图](#fig-2-2)绘出了出错过程和修复路径。

```figure
id: fig-2-2
kind: sequence
title: 一次 LastValue 冲突、随后的读取失败以及修复过程
claim: 两条写入在更新阶段抛错前就已保存，因此每次读取都会重放冲突，直到带归约器的 schema 重新应用同一批已保存写入.
caption: 从上往下读。青绿色箭头是保存到 `InMemorySaver` 的待定写入，玫瑰色箭头是抛出的异常，下方区块则是修复后的图在同一个线程上的执行。 From capture/lab/internals/02-channels/trace.txt and capture/lab/internals/02-channels/repair.txt.
```

因此，冲突不需要手动修数据。只需部署带归约器的代码，所有受损线程都会基于已保存的写入直接跑完。最终结果取决于你选用的归约器：这里 `operator.add` 算出了 3，即输入 0 加 1 加 2。请根据键的语义选择归约器，并记住它会按任务路径顺序收到写入。

## `add_messages` 的 ID 竞态 {#s-channels-and-colliding-writes-the-add-messages-id-race}

**`add_messages`：** 消息列表的归约器。它会替换同 ID 的消息、移除 `RemoveMessage` 指定的消息，并追加其余消息。

没有 ID 的消息会在 `add_messages` 内部获得一个新的 `uuid4`。归约器会直接把这个 ID 写回消息对象本身 {{code libs/langgraph/langgraph/graph/message.py:199-205}}。这一步发生在更新阶段，而在这之前，循环已经把同一个对象交给了检查点器的后台 `put_writes`。因此，只有当序列化发生在归约器之后，保存下来的待定写入才会带有这个 ID。

聊天模型返回的回复本身就带有 LangChain 根据运行 ID 赋予的 ID，因此不会受此竞态影响。测试节点会返回模型回复以及一条自己根据回复文本构造、且不带 ID 的消息：

```listing
title: 竞态测试所用的节点
source: capture/lab/internals/02-channels/race.py
lang: python
---
    def node(s):
        r = MODEL.invoke("Say OK.")
…
        return {"messages": [r, AIMessage(content="copied: " + r.text)]}
```

**我们实测了**这一竞态：在 x86 服务器虚拟机上用 Qwen3 4B、在 `InMemorySaver` 和 `durability="async"` 下跑了两轮、每轮 200 次。全部 400 条模型回复在节点返回时都带有 ID。两轮中，手动构造的消息在 200 次运行里有 200 次保存时带上了 ID。在无模型的对照组中，节点立即返回手动构造的消息，两轮同样是 200 次全部带上 ID。但在同一对照组里给节点加上 0.6 s 休眠后，200 次中有 4 次保存下来的写入没有 ID：

```listing
title: 丢失 ID 的对照组运行结果
source: capture/lab/internals/02-channels/race_control_sleep06.txt
lang: text
---
  {"with id": 196, "without id": 4}
```

可见这种竞态很少发生，且只影响你自己的代码构造的消息。一旦已保存的写入缺少 ID，恢复时会重新应用它，于是 `add_messages` 会赋予该消息第二个、完全不同的 ID。客户端如果之前流式收到了第一个 ID，之后按该 ID 编辑或删除消息就会找不到目标。循环只对 `DeltaChannel` 中的消息提供稳定 ID {{code libs/langgraph/langgraph/pregel/_messages.py:516-547}}。为你自己构造的每条消息都显式设置 `id=str(uuid4())`，不要留给归约器去补。

```takeaways
- 为每个可能被两个节点在同一 superstep 中写入的状态键配置归约器。
- 发生 `LastValue` 冲突后，部署带归约器的图并用 `invoke(None)` 恢复，已保存的写入会被重新应用。
- `update_state` 只能让线程暂时可读，只有加上归约器才能避免下次运行继续报错。
- 为你的代码构造的每条消息都显式设置 ID，因为模型回复自带 ID，而手动构造的消息没有。
```

Sources: capture/lab/internals/02-channels/trace.txt, capture/lab/internals/02-channels/run.py, capture/lab/internals/02-channels/repair.txt, capture/lab/internals/02-channels/repair.py, capture/lab/internals/02-channels/race.py, capture/lab/internals/02-channels/race_run1.txt, capture/lab/internals/02-channels/race_run2.txt, capture/lab/internals/02-channels/race_control.py, capture/lab/internals/02-channels/race_control_nodelay_run1.txt, capture/lab/internals/02-channels/race_control_nodelay_run2.txt, capture/lab/internals/02-channels/race_control_sleep06.txt, capture/lab/internals/common/instrument.py, capture/lab/internals/common/real.py; libs/langgraph/langgraph/channels/last_value.py, libs/langgraph/langgraph/channels/binop.py, libs/langgraph/langgraph/channels/ephemeral_value.py, libs/langgraph/langgraph/channels/topic.py, libs/langgraph/langgraph/channels/named_barrier_value.py, libs/langgraph/langgraph/channels/delta.py, libs/langgraph/langgraph/graph/message.py, libs/langgraph/langgraph/pregel/_messages.py, libs/langgraph/langgraph/pregel/_loop.py, libs/langgraph/langgraph/pregel/_algo.py, and libs/langgraph/langgraph/pregel/main.py at langgraph 1.2.22.
