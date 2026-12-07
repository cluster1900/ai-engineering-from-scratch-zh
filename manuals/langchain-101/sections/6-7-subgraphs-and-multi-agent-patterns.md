# 子图与多 agent 模式

> 子图与父图共享状态键并在独立命名空间中运行，它的完整输出会经过父图的 reducer，从而可能把旧条目重复加入。

你构建了一个检查草稿的图，并把它作为节点加进更大的图中。运行正常结束，但父图的步骤日志里第一条记录却出现了两次。子图里没有任何代码写了两次，而是父图的 reducer 把子图的完整输出拼回了父图自己的列表里。

读完本节后，你能把图或 agent 作为节点接入父图并读取其分块的命名空间，也能在子图内部暂停，并为多 agent 场景选择合适的架构模式。

## 把图用作节点 {#s-subgraphs-and-multi-agent-patterns-a-graph-as-a-node}

**子图（Subgraph）：** 用作另一张图节点的已编译图。当两张图的状态 schema 共享键时，子图会直接读写父图的对应键。

套件中的内层图把文本转成大写，并询问结果是否满意；外层图先加上 `!`，再运行内层图，最后收尾。两者共用 schema `Inner`，其中的 `steps` 键使用 `operator.add` 作为 reducer：

```listing
title: 内层图与外层图
source: capture/s_graph.py
lang: python
note: 已省略内层图的 schema 和节点函数。
---
    inner = StateGraph(Inner)
    inner.add_node("shout", shout)
    inner.add_node("ask_ok", ask_ok)
    inner.add_edge(START, "shout")
    inner.add_edge("shout", "ask_ok")
    inner_app = inner.compile()

    outer = StateGraph(Inner)
    outer.add_node("prepare", lambda s: {"text": s["text"] + "!", "steps": ["outer.prepare"]})
    outer.add_node("inner", inner_app)
    outer.add_node("finish", lambda s: {"steps": ["outer.finish"]})
    outer.add_edge(START, "prepare")
    outer.add_edge("prepare", "inner")
    outer.add_edge("inner", "finish")
    app = outer.compile(checkpointer=InMemorySaver())
```

内层图没有自己的 checkpointer，只有外层图配置了 `InMemorySaver`。`get_graph(xray=True)` 会把内层节点画在名为 `inner` 的方框内，节点 id 形如 `inner:shout`。

[图](#fig-6-7b)根据两次调用的 Mermaid 文本，用两种方式绘制了父图。

```figure
id: fig-6-7b
kind: comparison
title: 同一张父图：不开启与开启 xray
claim: `get_graph()` 将子图显示为单个名为 `inner` 的节点，而 `get_graph(xray=True)` 会把它展开为方框内的 `shout` 和 `ask_ok`.
caption: 每列从上往下读。右侧的虚线框就是子图，父图的边连向它的第一个节点，并从它的最后一个节点离开。 From capture/out/52-draw-subgraph.txt.
```

## 命名空间 {#s-subgraphs-and-multi-agent-patterns-namespaces}

**命名空间（Namespace）：** 子图运行在父图中的路径，例如 `inner:<task id>`。流分块、检查点和状态都会携带它。

`stream(..., subgraphs=True)` 会产出由命名空间和分块组成的二元组，根图的命名空间为空列表。`ask_ok` 的中断出现了两次，一次来自子图，一次来自根图：

```listing
title: 携带命名空间的分块
source: capture/out/36-subgraphs.txt
lang: json
note: 首次运行的四个分块，已精简为命名空间与第一个键。
---
  "namespace": [],
  "chunk": {
    "prepare": {
…
  "namespace": [
    "inner:<uuid-1>"
  ],
  "chunk": {
    "shout": {
…
  "namespace": [
    "inner:<uuid-1>"
  ],
  "chunk": {
    "__interrupt__": [
…
  "namespace": [],
  "chunk": {
    "__interrupt__": [
```

运行等待期间，`get_state(config, subgraphs=True)` 会同时展示两层状态：父图等待在 `inner` 节点，子图等待在 `ask_ok` 节点，任务的 `state` 中保存着子图内部的值。在父线程上发送 `"yes"` 恢复运行，答案送达 `ask_ok`，两张图随之一起完成。

## 子图输出会经过父图 reducer {#s-subgraphs-and-multi-agent-patterns-the-output-passes-through-the-parent-reducer}

以下是恢复运行后的最终状态：

```listing
title: 外层图的最终状态
source: capture/out/36-subgraphs.txt
lang: json
---
{
  "text": "HELLO!",
  "steps": [
    "outer.prepare",
    "outer.prepare",
    "inner.shout",
    "inner.ask_ok=yes",
    "outer.finish"
  ]
}
```

`outer.prepare` 出现了两次，尽管没有任何节点写过它两次。子图启动时收到的 `steps` 为 `["outer.prepare"]`，随后追加了自己的两条记录，最后把全部三条作为输出返回。父图把这份输出当作一次更新来应用，`operator.add` 便将它拼在了原本已经包含 `outer.prepare` 的列表之后。[图](#fig-6-7)跟踪了这个列表在整次运行中的变化。

```figure
id: fig-6-7
kind: flow
title: 穿过子图的 steps 列表
claim: 子图返回了它收到的完整 `steps` 列表，父图中的 `operator.add` 将其再次拼接，导致 `outer.prepare` 出现两次.
caption: 从左往右读。每个方框显示对应节点执行后的 `steps`，虚线框表示子图命名空间，玫瑰红条目就是父图 reducer 重复加入的副本。 From capture/out/36-subgraphs.txt.
```

凡是只做追加的 reducer 都会产生这份重复副本。而如[第 6.1 节](#s-stategraph-state-and-reducers)所示，`add_messages` 会按相同 id 替换消息，因此副本只会覆盖原消息。

有两种改法可以避免重复：在普通节点函数里调用子图并只返回新增条目，或者为子图定义不包含该共享键的 schema。子图文档将第一种做法列为两个 schema 没有共享键时的用法 {{docs oss/python/langgraph/use-subgraphs}}。套件目前尚未运行这两种改法，也没有运行带 `add_messages` 的子图，相关捕获会在下一版中连同[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)的其他待补项一起补充。

## 子图的持久化 {#s-subgraphs-and-multi-agent-patterns-persistence-of-a-subgraph}

编译子图时可传入 `checkpointer=None`、`True` 或 `False`。默认值 `None` 会为每次子图调用提供全新状态，并借用父图的 checkpointer 支持中断。`True` 会在同一线程的多次调用之间保留子图状态，`False` 则关闭检查点 {{docs oss/python/langgraph/use-subgraphs}}。套件使用的是 `None`，子图内的中断通过父图完成暂停与恢复。`True` 和 `False` 尚未在套件中运行，会在下一版中连同[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)的其他待补项一起补充。

## 把 agent 用作节点 {#s-subgraphs-and-multi-agent-patterns-an-agent-as-a-node}

`create_agent` 返回的图本身就是已编译图，因此可以直接用作节点。套件把名为 `adder` 的 agent 加进使用 `MessagesState` 的父图中。开启 `subgraphs=True` 流式运行时，先在 `adder` 自己的命名空间里产出三次节点执行，最后在根图中产出一条 `adder` 分块：

```listing
title: 父图中的 agent
source: capture/out/45-subgraph-agent.txt
lang: json
note: 四个分块中的第一个与最后一个。
---
{
  "namespace": [
    "adder:<uuid-1>"
  ],
  "nodes": [
    "model"
  ]
}
…
{
  "namespace": [],
  "nodes": [
    "adder"
  ]
}
```

[第 6.5 节](#s-human-in-the-loop-batched-and-per-call)的审批实验也把处于逐次调用模式的 Qwen3 4B agent 作为子图运行了 3 次。两次需要审批的调用被逐个回复，每个工具都只执行了一次。

## 多 agent 协作模式 {#s-subgraphs-and-multi-agent-patterns-patterns-for-several-agents}

多 agent 文档列出了五种模式：子 agent、`handoffs`、技能（skills）、路由器（router）以及自定义工作流 {{docs oss/python/langchain/multi-agent/index}}。文档同时指出，配备合适工具与提示词的单个 agent 往往表现得和多个 agent 一样好。子 agent 文档也说明 `langgraph-supervisor` 包已不再维护 {{docs oss/python/langchain/multi-agent/subagents}}。

**子 agent（Subagent）：** 被另一个 agent 当作工具来调用的 agent。调用方只能看到子 agent 的最后一条消息。

Deep Agents 为每个 agent 配备了一个 `task` 工具用来启动子 agent。在套件运行中，主 agent 写好描述并调用 `task`，子 agent 用一句话作答：

```listing
title: `task` 调用及其回复
source: capture/out/41-deep-agent.txt
lang: json
note: 主 agent 的第四次模型调用以及回复它的 `ToolMessage`。
---
        "name": "task",
        "args": {
          "description": "Verify that 2 + 3 equals 5 by performing a mathematical calculation and confirming the result.",
          "subagent_type": "general-purpose"
        },
        "id": "<uuid-11>",
        "type": "tool_call"
…
    "type": "ToolMessage",
    "content": "2 + 3 equals 5. This is a basic arithmetic fact and can be verified through direct calculation: 2 plus 3 is indeed 5.",
    "name": "task",
```

子 agent 的模型调用是全部六次调用中的第五次。它只收到两条消息，即自身的系统提示词和任务描述，而且它的工具列表里没有 `task`。主 agent 只看到一条包含子 agent 回答的 `ToolMessage`。这样子 agent 就能把自己的中间过程隔离在调用方上下文之外。第 7 部分会详细介绍 Deep Agents。

## 在同一套任务上对比五种模式 {#s-subgraphs-and-multi-agent-patterns-five-patterns-on-one-task-suite}

**我们测量了**五种模式在[第 1.2 节](#s-do-you-need-langchain)的 30 任务子集上的表现，所用版本为 `langchain` 1.5.0 和 `deepagents` 0.7.38。五个领域 agent 分担测试套件的工具：`shop`、`orders_db`、`docs`、`files` 和 `notes`。五种模式分别是：

- **`single`：** 单个 agent，持有全部工具，提示词中包含全部五个领域的指南。
- **`subagents`：** 一个 Deep Agents 协调器，通过 `task` 调用各个领域 agent。
- **`handoffs`：** 各领域 agent 作为图节点存在，配备返回 `Command(goto=..., graph=Command.PARENT)` 的 `transfer_to_<agent>` 工具。
- **`skills`：** 单个 agent，配备 `load_skill` 工具，按需将领域指南加载进提示词。
- **`router`：** 先由分类器向各领域 agent 并发派发请求，再交由汇总 agent 整合结果。

Claude Haiku 5.5 从 Mac 通过 API 调用，Qwen3 14B 运行在同一台 Mac 的 Ollama 0.31.1 上（温度 0，随机种子 42）。表中每个单元格对应 30 个任务各运行一次。

这台 Mac 为共享机器，我们记录的六次采样中平均负载介于 2.7 到 9.1 之间，Ollama 服务器同时还承担着其他作业。我们在第一个任务开始前中止了 gpt-oss 20B 的测试，因此表中没有它的行。

| 模式 | Haiku 通过数 | Haiku 调用次数 | Haiku 提示词 token | Haiku 费用 | 14B 通过数 | 14B 调用次数 | 14B 提示词 token |
|---|---|---|---|---|---|---|---|
| `single` | 30 | 160 | 521,013 | $0.0130 | 22 | 140 | 251,620 |
| `subagents` | 30 | 271 | 1,247,292 | $0.0380 | 17 | 164 | 425,288 |
| `handoffs` | 30 | 187 | 373,993 | $0.0134 | 19 | 151 | 163,200 |
| `skills` | 30 | 194 | 314,352 | $0.0129 | 15 | 159 | 151,631 |
| `router` | 25 | 226 | 317,648 | $0.0237 | 18 | 187 | 105,174 |

在 Haiku 上，有四种模式达到了 30/30 全通过，而 `router` 通过了 25 个。`router` 失败了 3 个链式任务，以及 SQL 和检索任务各 1 个，失败类别全都是 `wrong_final_state`。成本差异远大于得分差异：`subagents` 模式的提示词 token 用量是单 agent 的 2.4 倍，费用是 2.9 倍；`handoffs` 和 `skills` 模式的费用则与单 agent 持平。[图](#fig-6-7c)展示了同一个链式任务在五种模式下的执行过程。

```figure
id: fig-6-7c
kind: timeline
title: Haiku 上五种模式运行同一个链式任务
claim: 在同一个链式任务上，五种模式发起了 5 到 7 次模型调用，而 `subagents` 模式先后运行了两个 agent.
caption: 每个方框代表一次按序号排列的模型调用，画在发起该调用的 agent 泳道内，三角形标记工具调用。 From capture/lab/summary/multiagent-mac.json.
```

包含三轮用户对话的任务更能放大模式之间的开销差距。在 `multi07` 上五种模式全部通过：单 agent 发起 9 次模型调用，消耗 30.2k 提示词 token；`subagents` 模式发起 16 次调用，消耗 72.6k；`router` 则发起了 18 次调用。[图](#fig-6-7d)画出了这五次运行，并标出了每轮用户对话的起点。

```figure
id: fig-6-7d
kind: timeline
title: Haiku 上五种模式运行三轮对话任务
claim: 在三轮对话任务上，单 agent 发起了 9 次模型调用，而其余四种模式发起了 12 到 18 次.
caption: 每个方框代表一次按序号排列的模型调用，画在发起该调用的 agent 泳道内，虚线标出每轮用户对话的开始位置。 From capture/lab/summary/multiagent-mac.json.
```

在 Qwen3 14B 上呈现了另一番景象。单 agent 通过了 22/30，没有任何多 agent 模式表现更好。`subagents` 通过 17 个，`skills` 通过 15 个，两者在 6 个文件任务和 6 个多轮任务中都是 0 通过。`subagents` 失败 13 个，`skills` 失败 15 个，绝大多数归为 `wrong_final_state`。五个单元格的置信区间相互重叠，因此只有那几组 0 通过是明确差异。

14B 的每个单元格只是高负载共享 Mac 上每任务单次运行的结果，再次运行可能导致个别任务结果波动。

14B 单任务的挂钟时间从 91 s 到 315 s 不等，这更多反映机器负载而非模式本身的差异。

```takeaways
- 如果子图与父图共享带追加型 reducer 的键，要有预期：输入条目会被重复加入。
- 当父图键使用追加型 reducer 时，子图只应返回新增条目。
- 使用 `stream(subgraphs=True)` 读取每个分块的命名空间。
- 子图内部的中断需要在父图线程上恢复。
- 从单个 agent 起步，只有当任务需要隔离上下文时再引入子 agent。
- 务必在目标模型上实测模式，因为在 Qwen3 14B 上 `subagents` 和 `skills` 的 6 个多轮任务全部失败。
```

Sources: capture/s_graph.py, capture/out/36-subgraphs.txt, capture/out/52-draw-subgraph.txt, capture/out/45-subgraph-agent.txt, capture/out/41-deep-agent.txt; capture/lab/summary/approvals-x86.json, capture/lab/summary/multiagent-mac.json, capture/lab/multiagent/runs/patterns-haiku.jsonl, capture/lab/multiagent/runs/patterns-qwen3-14b.jsonl, capture/lab/multiagent/kit/patterns.py, capture/lab/multiagent/logs/uptime.log; libs/langgraph/langgraph/pregel/main.py and libs/langgraph/langgraph/types.py at langgraph 1.2.22; libs/deepagents/deepagents/graph.py at deepagents==0.7.38; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/use-subgraphs, oss/python/langchain/multi-agent/index, oss/python/langchain/multi-agent/subagents).
