# `StateGraph`、状态与 reducer

> `StateGraph` 节点返回部分更新，每个状态键通过各自的 reducer 合并该更新，没有 reducer 时则替换旧值。

你写了一个图，其中三个节点在同一步里运行，每个节点都往列表里追加一条笑话。图的一个版本结束后列表里有三条笑话，另一个版本则在步骤结束前抛出错误。决定结果的，正是节点写入的那个键所对应的 reducer。

读完本节后，你能声明状态 schema 并为每个键选择合适的 reducer，也能预测同一步内对同一个键的两次写入会发生什么。

## 状态 schema {#s-stategraph-state-and-reducers-the-state-schema}

**状态（State）：** 单次图运行的共享数据，声明为一个 schema，其中的键就是节点读写的值。

**Reducer：** 接收旧值与更新、并返回单个状态键新值的函数。

在第 1 部分中，`create_agent` 为你构建了它的图。`StateGraph` 是同一个对象，只是由你手工构建。套件把状态声明为一个 `TypedDict`，其中两个键通过 `Annotated` 带有 reducer，另外三个键没有：

```listing
title: 带有两个 reducer 的状态 schema
source: capture/s_graph.py
lang: python
---
class Fanout(TypedDict):
    topic: str
    subjects: list[str]
    jokes: Annotated[list[str], operator.add]
    log: Annotated[list[str], operator.add]
    best: str
```

没有 reducer 的键会保留最后写入的值。Graph API 文档也说明了这一默认行为，并补充说节点只返回它修改过的键 {{docs oss/python/langgraph/graph-api}}。LangGraph 把这类键存放在 `LastValue` 通道里，而把带 reducer 的键存放在 `BinaryOperatorAggregate` 通道里 {{docs oss/python/langgraph/pregel}}。schema 也可以是 dataclass 或 Pydantic 模型，但 `create_agent` 要求使用 `TypedDict` {{docs oss/python/langgraph/graph-api}}。

## 节点返回部分更新 {#s-stategraph-state-and-reducers-a-node-returns-a-partial-update}

节点是一个以状态为参数的函数，它返回一个只包含所改键的字典。套件图的第一个节点写入了五个键中的两个：

```listing
title: `plan` 节点
source: capture/s_graph.py
lang: python
---
    def plan(state):
        return {"subjects": ["cats", "dogs", "owls"], "log": ["plan"]}
```

LangGraph 会用每个键对应的 reducer 应用更新。`subjects` 没有 reducer，所以新列表会替换输入里的空列表。`log` 配置了 `operator.add`，所以 `["plan"]` 会拼接到旧列表末尾。之后的每个节点都用同样的方式向 `log` 追加一条记录。

运行结束时 `log` 中共有六条记录，对应每一次节点执行：

```listing
title: 本次运行的最终状态
source: capture/out/34-stategraph-reducers-send-command.txt
lang: json
note: 最终状态，已省略 `topic` 和 `subjects` 键。
---
  "jokes": [
    "a joke about cats",
    "a joke about dogs",
    "a joke about owls"
  ],
  "log": [
    "plan",
    "write_joke(cats)",
    "write_joke(dogs)",
    "write_joke(owls)",
    "pick -> publish",
    "publish"
  ],
  "best": "a joke about cats"
```

## 同一步内对同一个键的两次写入 {#s-stategraph-state-and-reducers-two-writes-to-one-key-in-one-step}

三次 `write_joke` 执行发生在同一步中，每次都在 `jokes` 下返回一条笑话。reducer 把这三次更新拼在一起，所以状态里保存了三条笑话。[第 6.2 节](#s-edges-send-and-command)展示了图如何启动同一个节点的三次运行。

没有 reducer 的键在每一步只接受一次写入。套件构建了一个图，它的两个节点都在 `__start__` 之后同时启动，并且都写入 `value`：

```listing
title: 两个节点写入同一个无 reducer 的键
source: capture/s_graph.py
lang: python
---
    class Plain(TypedDict):
        value: str

    g = StateGraph(Plain)
    g.add_node("a", lambda s: {"value": "a"})
    g.add_node("b", lambda s: {"value": "b"})
    g.add_edge(START, "a")
    g.add_edge(START, "b")
```

这次运行在步骤结束时抛出异常，错误信息中直接指明了冲突的键：

```listing
title: 同一步写入同一个键时抛出的错误
source: capture/out/34-stategraph-reducers-send-command.txt
lang: text
---
raised langgraph.errors.InvalidUpdateError: At key 'value': Can receive only one value per step. Use an Annotated key to handle multiple values.
For troubleshooting, visit: https://docs.langchain.com/oss/python/langgraph/errors/INVALID_CONCURRENT_GRAPH_UPDATE
```

[图](#fig-6-1)将这两个键并排对比。

```figure
id: fig-6-1
kind: comparison
title: 同一步内对同一个键的多次写入
claim: 对带 `operator.add` 的键执行三次写入会合并为一个列表，而对无 reducer 的键执行两次写入会在步骤结束时抛出 `InvalidUpdateError`.
caption: 每列从顶部的写入读到底部的状态。左列是笑话图中的 `jokes`，右列是双节点图中的 `value`。 From capture/out/34-stategraph-reducers-send-command.txt.
```

合并后的列表保留了三个主题的顺序：cats、dogs、owls。套件检查在每次运行中都会再次记录这一顺序。

## 这个错误在已保存线程里留下了什么 {#s-stategraph-state-and-reducers-what-the-error-leaves-in-a-saved-thread}

在配置了 checkpointer 的图上，这个错误不只是让单次运行失败。两个节点函数体在更新阶段抛出异常之前都已经执行完毕，两条写入也被存成了待处理写入（pending writes）。此后每次读取该线程都会重新应用这些写入，并再次抛出异常。

运行时部分在 x86 服务器虚拟机上，用 `InMemorySaver` 作为 checkpointer 运行了这个双节点图。每个节点都向 Qwen3 4B 请求一个数字，并把它作为 `x` 返回：

```listing
title: 发生冲突后的线程状态
source: capture/lab/internals/02-channels/trace.txt
lang: text
note: 已省略帧列表和逐个检查点的转储信息。
---
raised InvalidUpdateError: At key 'x': Can receive only one value per step. Use an Annotated key to handle multiple values.
…
node bodies that ran before the raise: ['a', 'b']
…
get_state after the raise ALSO raises InvalidUpdateError via ['main.py:1496', 'main.py:1331', '_algo.py:319', 'last_value.py:64']
…
raw saver.get_tuple works: checkpoint step=0 pending_writes=[('26351ed0', 'x', 1), ('8f6a50fe', 'x', 2)]
…
invoke(None) resume raises again: InvalidUpdateError; node bodies re-run on resume: [] (empty means the saved writes were reapplied, not re-executed)
```

因此 `get_state` 会抛错，读取该线程的管理页面也会失败。`invoke(None)` 不执行任何节点就会直接抛错，同一线程上的新一轮调用同样如此。只有 `get_state_history` 和底层 saver 还能读取这个线程。我们已将其上报为 langgraph issue #9712 {{issue langgraph#9712}}。[第 2.2 节](#s-channels-and-colliding-writes)跟踪了更新阶段抛出这一异常的完整过程。

## 恢复受损线程 {#s-stategraph-state-and-reducers-recovering-the-thread}

**我们测量了**在 x86 服务器虚拟机上用 Qwen3 4B 脱离该状态的四种办法，都在同一个图上各运行一次：

```listing
title: 走出 `LastValue` 冲突的四种方法（前两种）
source: capture/lab/internals/02-channels/repair.txt
lang: text
note: 已省略 `update_state` 结果中的检查点 id，也省略了第 3 和第 4 部分。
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

- 加上 reducer 可以直接从已保存的写入中修复线程。同一个 saver 在换成 `x: Annotated[int, operator.add]` 的图后，立刻就能读取线程并完成运行。没有任何节点被重复执行，也没有为模型调用多付一次费用。最终值为 3，即输入 0 加上 1 再加上 2。
- `update_state` 也能恢复线程。它会用你传入的值写入一个新检查点，issue #9712 的复现脚本在这之后就能再次读取该线程。不过图本身依然有缺陷，下一次 `invoke(None)` 仍会再次执行两个节点和两次模型调用，然后再次抛错。
- 在同一张图下从输入检查点分叉，仍会执行两个节点并抛错。
- `delete_thread` 会清空该线程，同时丢掉它的历史记录。

因此应当先部署 reducer，这样每条受损线程都能从已保存的写入中顺利跑完。只有当你必须手动设定值时才使用 `update_state`，并且只能在已经加上 reducer 的图上操作。要根据键的业务语义来挑选 reducer，因为它决定了修复后线程的最终值。

## `add_messages` 与 `MessagesState` {#s-stategraph-state-and-reducers-add-messages-and-messagesstate}

**`add_messages`：** 用于消息列表的 reducer。它会追加带新 id 的消息，替换具有相同 id 的消息，并删除 `RemoveMessage` 所指定的消息。

套件对两条消息 `m1` 和 `m2` 调用了 `add_messages`。传入带有 `m2` 新文本和新消息 `m3` 的更新后，它替换了前者并追加了后者；传入 `RemoveMessage(id="m1")` 的更新后，列表中只剩下 `m2`：

```listing
title: `add_messages` 按 id 替换与删除消息
source: capture/out/34-stategraph-reducers-send-command.txt
lang: json
note: 第一个结果已精简为三条消息的 id 与文本内容。
---
replace m2, append m3:
…
    "content": "first",
    "id": "m1"
…
    "content": "second, edited",
    "id": "m2"
…
    "content": "third",
    "id": "m3"
…
remove m1:
[
  {
    "type": "HumanMessage",
    "content": "second",
    "id": "m2"
  }
]
```

因此 agent 的 `messages` 键可以原地修改。agents 文档称它是只追加的 {{docs oss/python/langchain/agents}}，而短期记忆文档则用 `RemoveMessage` 删除消息 {{docs oss/python/langchain/short-term-memory}}。实际行为以 `add_messages` 的代码为准，本手册将这一分歧记为冲突 D104。

`MessagesState` 是一个只包含 `messages` 键且带有 `add_messages` reducer 的 schema。节点可以返回诸如 `{"role": "assistant", "content": "..."}` 的字典，reducer 会把它转成一个带新 UUID 的 `AIMessage`。这样状态里的每条消息都有 id，后续更新就能按 id 替换或删除它。

## 清空带有 reducer 的键 {#s-stategraph-state-and-reducers-clearing-a-key-that-has-a-reducer}

节点为 `log` 返回空列表并不会清空它，因为 `operator.add` 只会把空列表拼在旧列表后面。状态文档指出，需要用 `Overwrite` 包装该值以跳过 reducer {{docs oss/python/langgraph/graph-api-state}}。套件目前尚未运行 `Overwrite`，相关捕获会在下一版中连同[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)的其他待补项一起补充。

```takeaways
- 节点只返回它修改过的键，交给各自的 reducer 去合并。
- 只要同一步内可能有两个节点写入同一个键，就为该键配置 reducer。
- 看到 `InvalidUpdateError` 时，应联想到同一步内对无 reducer 的键进行了多次写入。
- 已保存线程发生 `InvalidUpdateError` 后，先部署 reducer，再用 `invoke(None)` 恢复。
- 如果后续更新需要替换或删除消息，就给每条消息分配 id。
- 要清空带有合并类 reducer 的键，使用 `Overwrite`。
```

Sources: capture/s_graph.py, capture/out/34-stategraph-reducers-send-command.txt; capture/lab/internals/02-channels/trace.txt, capture/lab/internals/02-channels/run.py, capture/lab/internals/02-channels/repair.txt, capture/lab/internals/02-channels/repair.py; libs/langgraph/langgraph/graph/state.py, libs/langgraph/langgraph/graph/message.py, libs/langgraph/langgraph/channels/last_value.py, libs/langgraph/langgraph/pregel/_algo.py, and libs/langgraph/langgraph/pregel/main.py at langgraph 1.2.22; GitHub issue langchain-ai/langgraph#9712; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/graph-api, oss/python/langgraph/graph-api-state, oss/python/langgraph/pregel, oss/python/langchain/agents, oss/python/langchain/short-term-memory).
