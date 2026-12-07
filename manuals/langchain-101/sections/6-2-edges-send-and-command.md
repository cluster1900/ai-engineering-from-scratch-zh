# 边、`Send` 与 `Command`

> 普通边总是执行，条件边根据状态选择去向，`Send` 为每个元素启动一个任务，`Command` 则在一次返回中同时完成状态更新与路由。

你有一个主题列表，长度要到运行时才知道，你希望为每个主题发起一次模型调用。这些调用完成后，还要由一个节点在两种终点之间做选择并记录原因。你需要在一张图里组合三种路由机制。

读完本节后，你能用普通边和条件边连接节点，也能用 `Send` 启动不定数量的任务，并用 `Command` 直接从节点内部完成路由。

## 这张图的结构 {#s-edges-send-and-command-the-graph}

[第 6.1 节](#s-stategraph-state-and-reducers)中的套件图包含五个节点，下面这段代码把它们连接起来：

```listing
title: 笑话图的节点与边
source: capture/s_graph.py
lang: python
---
    graph = StateGraph(Fanout)
    graph.add_node("plan", plan)
    graph.add_node("write_joke", write_joke)
    graph.add_node("pick", pick)
    graph.add_node("publish", publish)
    graph.add_node("retry", retry)
    graph.add_edge(START, "plan")
    graph.add_conditional_edges("plan", fan_out, ["write_joke"])
    graph.add_edge("write_joke", "pick")
    graph.add_edge("publish", END)
    graph.add_edge("retry", END)
    app = graph.compile()
```

`compile` 会校验图结构并返回可执行对象。Graph API 文档说明，必须在调用或流式运行图之前先编译它 {{docs oss/python/langgraph/graph-api}}。编译后图的 Mermaid 文本展示了每一条边：实线箭头 `-->` 表示普通边，虚线箭头 `-.->` 表示条件边：

```listing
title: 编译后图的边
source: capture/out/34-stategraph-reducers-send-command.txt
lang: text
note: 仅保留 Mermaid 文本中的边定义行，省略了节点行与样式。
---
	__start__ --> plan;
	pick -.-> publish;
	pick -.-> retry;
	plan -.-> write_joke;
	write_joke --> pick;
	publish --> __end__;
	retry --> __end__;
```

代码里没有任何从 `pick` 出发的 `add_edge` 调用，但图上却有两条边从它引出。下文会看到，这两条边来自 `pick` 的返回类型注解。

[图](#fig-6-2b)自上而下绘制了完整的 Mermaid 文本。

```figure
id: fig-6-2b
kind: structure
title: LangGraph 绘制的笑话图
claim: Mermaid 文本包含三条条件边，分别从 `plan` 和 `pick` 出发，而且它们都不是通过 `add_edge` 创建的.
caption: 从顶部的 `__start__` 往下读。实线箭头来自 `add_edge` 调用，琥珀色虚线箭头来自 `Send` 以及 `Command` 的返回类型。 From capture/out/50-draw-fanout.txt.
```

[图](#fig-6-2)绘制了这张图及其一次完整运行。

```figure
id: fig-6-2
kind: flow
title: 笑话图及其一次运行
claim: `Send` 在同一步里启动三个 `write_joke` 任务，而 `pick` 返回的 `Command` 更新了 `best` 并转向 `publish`，因此 `retry` 从未运行.
caption: 从左侧的 `__start__` 读到右侧的 `__end__`。实线箭头是普通边，琥珀色虚线箭头是运行时选择的路由，灰色的 `retry` 节点未执行。下方表格展示了每一步向状态写入的内容。 From capture/out/34-stategraph-reducers-send-command.txt.
```

## 普通边与条件边 {#s-edges-send-and-command-plain-and-conditional-edges}

**普通边：** 从一个节点指向另一个节点的边，每当前一个节点执行完毕，LangGraph 都会沿着它前进。

**条件边：** 带有路由函数的边。源节点执行完毕后，路由函数读取状态并返回下一个节点、节点列表或 `END`。

`add_conditional_edges` 的第三个参数列出了路由函数可能返回的节点，LangGraph 会用这个列表来绘制图结构。[第 1.3 节](#s-one-create-agent-run)展示过 agent 的条件边：在 `model` 之后，最后一条消息中是否包含工具调用决定了走向 `tools` 还是 `__end__`。

## `Send`：为每个元素启动一个任务 {#s-edges-send-and-command-send-one-task-for-each-item}

**`Send`：** 用来指定目标节点及其单次运行输入的值。路由函数返回一组 `Send` 列表时，会在同一步内为每个元素各启动一个任务。

`fan_out` 是 `plan` 之后的路由函数。它读取 `subjects` 并为每个主题返回一个 `Send`。每个 `write_joke` 任务只收到自己的小字典作为输入，看不到完整状态：

```listing
title: 路由函数与它启动的节点
source: capture/s_graph.py
lang: python
---
    def fan_out(state):
        return [Send("write_joke", {"subject": s}) for s in state["subjects"]]

    def write_joke(arg):
        return {"jokes": [f"a joke about {arg['subject']}"], "log": [f"write_joke({arg['subject']})"]}
```

`updates` 流会为每个任务产出一个分块。三个 `write_joke` 分块出现在 `plan` 和 `pick` 的分块之间：

```listing
title: 三个 `write_joke` 分块
source: capture/out/34-stategraph-reducers-send-command.txt
lang: json
note: `updates` 流六个分块中的三个，已精简为 `jokes` 键。
---
  "write_joke": {
    "jokes": [
      "a joke about cats"
    ],
…
  "write_joke": {
    "jokes": [
      "a joke about dogs"
    ],
…
  "write_joke": {
    "jokes": [
      "a joke about owls"
    ],
```

这三个任务在同一步内写入 `jokes`，因此该键需要第 6.1 节介绍的 reducer。`Send` 与 `Command` 文档把这种模式称为 map-reduce {{docs oss/python/langgraph/graph-api-send-command}}。

应当从 `langgraph.types` 导入 `Send`。在锁定版本中，从 `langgraph.constants` 导入仍然可用，但会发出该路径已弃用的警告 {{code libs/langgraph/langgraph/constants.py}}。

## `Command`：在一次返回中更新并路由 {#s-edges-send-and-command-command-update-and-route-in-one-return}

**`Command`：** 节点返回的值，用于在同一步内更新状态并指定下一个节点，包含 `update`、`goto`、`graph` 和 `resume` 四个字段。

`pick` 按排序顺序选出第一条笑话，并返回一个 `Command`，设置 `best`、向 `log` 追加一行，然后转到 `publish` 或 `retry`：

```listing
title: 返回 `Command` 的节点
source: capture/s_graph.py
lang: python
---
    def pick(state) -> Command[Literal["publish", "retry"]]:
        best = sorted(state["jokes"])[0]
        target = "publish" if "cats" in best else "retry"
        return Command(update={"best": best, "log": [f"pick -> {target}"]}, goto=target)
```

返回类型中的 `Literal` 列出了两个可能的目标节点。LangGraph 会读取这个注解来绘制从 `pick` 出发的两条虚线边，文档也明确指出绘图必须有这个注解 {{docs oss/python/langgraph/graph-api-send-command}}。本次运行走向了 `publish`，`retry` 没有执行，流的最后两个分块印证了这一点：

```listing
title: 运行的最后两个分块
source: capture/out/34-stategraph-reducers-send-command.txt
lang: json
---
{
  "pick": {
    "best": "a joke about cats",
    "log": [
      "pick -> publish"
    ]
  }
}

{
  "publish": {
    "log": [
      "publish"
    ]
  }
}
```

当路由只依赖状态时使用条件边；当计算更新的节点本身同时决定路由时（如 `pick`），则使用 `Command`。

`Command` 还有另外两种用法。传入 `resume` 时，它作为回答中断的输入，[第 6.4 节](#s-interrupt-and-resume)会展开演示。传入 `graph=Command.PARENT` 时，子图内部的节点可以路由到父图中的节点 {{docs oss/python/langgraph/graph-api-send-command}}。套件目前尚未运行 `Command.PARENT`，相关捕获会在下一版中连同[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)的其他待补项一起补充。

```takeaways
- 在 `add_conditional_edges` 的第三个参数中列出条件边的所有可能目标。
- 返回一组 `Send` 列表，为每个元素各运行一次目标节点。
- 为并发任务会写入的每一个键配置 reducer。
- 返回 `Command` 的节点要用 `Command[Literal[...]]` 标注每个目标节点。
- 从 `langgraph.types` 导入 `Send` 和 `Command`。
```

Sources: capture/s_graph.py, capture/out/34-stategraph-reducers-send-command.txt, capture/out/50-draw-fanout.txt; libs/langgraph/langgraph/types.py, libs/langgraph/langgraph/constants.py, and libs/langgraph/langgraph/graph/state.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/graph-api, oss/python/langgraph/graph-api-send-command).
