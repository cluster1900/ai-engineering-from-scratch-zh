# create_agent 及其构建的图

> `create_agent` 会编译出一张 LangGraph 图，其中包含 `model` 节点、存在工具时的 `tools` 节点以及每个中间件钩子对应的节点，默认递归上限为 9999。

你把一个模型、两个工具和一条提示词传给 `create_agent`，拿回一个带 `invoke` 和 `stream` 方法的对象。它看起来像个聊天辅助工具，实际却是一张已编译的 LangGraph 图，智能体的每次报错、每个流式数据块和每个检查点都会标出图中的某个节点名。

读完本节后，你能说出 `create_agent` 的每个参数会向图中添加哪个节点，以及节点间的循环何时停止。你还能读懂已编译图上的默认配置，并说出智能体层的开销。

## `create_agent` 接收的参数 {#s-create-agent-and-the-graph-it-builds-what-create-agent-takes}

**create_agent：** `langchain.agents` 中的函数，把模型、工具、提示词和中间件组装成一个 `CompiledStateGraph`。

在锁定版本中，它的签名包含两个位置参数和十三个关键字参数 {{code libs/langchain_v1/langchain/agents/factory.py}}。下表列出每个参数对图结构的改变：

| 参数 | 默认值 | 对图结构的改变 |
|---|---|---|
| `model` | 必填 | 传入字符串时会经过 `init_chat_model` 解析。模型在 `model` 节点中被调用。 |
| `tools` | `None` | 函数和 `BaseTool` 对象在 `tools` 节点中运行。`dict` 代表提供方工具，只会绑定到模型，图本身不会执行它。 |
| `system_prompt` | `None` | 字符串会被转为 `SystemMessage`，每次调用模型时放在消息最前面，且不会写入状态。 |
| `middleware` | `()` | 每个中间件的每个钩子都会变成一个节点或一个包装器。中间件还可以增加工具和状态键。 |
| `response_format` | `None` | 传入 schema 会添加一个结构化输出工具或提供方格式。[第 4.2 节](#s-structured-output-autostrategy-providerstrategy-toolstrategy)详细解释了这两种方式。 |
| `state_schema`、`context_schema` | `None` | 状态类型，以及每次运行传入的 `context` 类型。 |
| `checkpointer`、`store` | `None` | 按线程保存的状态持久化与长期记忆。第 5 部分会同时讲解这两者。 |
| `interrupt_before`、`interrupt_after` | `None` | 在指定节点之前或之后的静态暂停点。 |
| `name`、`debug`、`cache`、`transformers` | `None`、`False`、`None`、`None` | 图名称、调试输出、节点缓存与流式转换器。 |

[第 3.2 节](#s-init-chat-model-and-model-profiles)展示了模型字符串的解析方式。[第 3.5 节](#s-the-system-prompt)说明了提示词为何不会留在状态中。

## 节点 {#s-create-agent-and-the-graph-it-builds-the-nodes}

采集套件构建了[第 1.3 节](#s-one-create-agent-run)中那个带有一个工具且没有中间件的智能体。编译后的图共有四个节点：

```listing
title: 带有一个工具的智能体节点列表
source: capture/out/05-agent-graph.txt
lang: json
---
[
  "__start__",
  "model",
  "tools",
  "__end__"
]
```

只有当智能体拥有可执行工具，或配置了带 `wrap_tool_call` 钩子的中间件时，才会存在 `tools` 节点 {{code libs/langchain_v1/langchain/agents/factory.py}}。不带工具时，同样的调用只构建三个节点：

```listing
title: 不带工具的智能体节点列表
source: capture/out/05-agent-graph.txt
lang: json
---
[
  "__start__",
  "model",
  "__end__"
]
```

中间件会增加节点。每个 `before_agent`、`before_model`、`after_model` 和 `after_agent` 钩子都会变成一个以中间件名和钩子名命名的节点。采集套件添加了三个分别名为 `A`、`B` 和 `C` 且包含全部钩子的中间件：

```listing
title: 带有三个中间件时的节点列表
source: capture/out/09-middleware-order.txt
lang: json
note: B 和 C 的节点已省略，它们遵循相同的命名模式。
---
[
  "__start__",
  "model",
  "tools",
  "A.before_agent",
  "A.before_model",
  "A.after_model",
  "A.after_agent",
…
  "__end__"
]
```

`wrap_model_call` 和 `wrap_tool_call` 钩子不会新增节点，它们分别运行在 `model` 节点和 `tools` 节点内部。[第 4.5 节](#s-middleware-hooks-and-their-order)给出了全部六个钩子的执行顺序。[图](#fig-4-1)将每个参数映射到了它所构建的图组件。

```figure
id: fig-4-1
kind: structure
title: create_agent 各参数构建的图组件
claim: 工具会构建 tools 节点，中间件会构建钩子节点与包装器，而提示词和响应格式只在每次模型调用时生效，不会新增独立节点.
caption: 从上往下阅读这三张图，每张图依次向 create_agent 添加一个参数。实线边指向固定的下一个节点，琥珀色虚线边在运行时决定下一个节点。 From capture/out/05-agent-graph.txt and capture/out/09-middleware-order.txt.
```

## 状态 {#s-create-agent-and-the-graph-it-builds-the-state}

**AgentState：** 每个智能体的状态类型，包含 `messages`、`jump_to` 和 `structured_response` 三个键。

`messages` 使用 `add_messages` 归约器，因此每个节点会按 id 追加或替换消息。`jump_to` 是私有键，仅在单步内有效，中间件通过设置它把流程跳转到 `model`、`tools` 或结束位置。`structured_response` 只出现在输出中，从不出现在输入中 {{code libs/langchain_v1/langchain/agents/middleware/types.py}}。中间件可以添加自己的键，若发生冲突，由你传入的 `state_schema` 优先。

## 循环及其终止条件 {#s-create-agent-and-the-graph-it-builds-the-loop-and-when-it-stops}

`model` 之后的边都是条件边：

```listing
title: 智能体图的边列表
source: capture/out/05-agent-graph.txt
lang: json
---
[
  "__start__ -> model",
  "model -> __end__ (conditional)",
  "model -> tools (conditional)",
  "tools -> model (conditional)"
]
```

条件边函数在每次模型调用后按以下顺序读取状态 {{code libs/langchain_v1/langchain/agents/factory.py:1991-2042}}：

1. 若中间件设置了 `jump_to`，则该值优先。
2. 若状态中没有 AI 消息，则结束运行。
3. 若 AI 消息不包含工具调用，则结束运行。
4. 尚未产生结果的工具调用会路由到 `tools`，每个调用封装为一个独立的 `Send`，从而让并行调用作为并行任务执行。
5. 若产生了新的 `structured_response`，则结束运行。
6. 其余情况回到 `model`。

结构化输出工具调用不会被发往 `tools`，而是由 `model` 节点直接处理，详见[第 4.2 节](#s-structured-output-autostrategy-providerstrategy-toolstrategy)。不带普通工具、但配置了 `ToolStrategy` 或 `AutoStrategy` 的智能体会用一条 `model` 到 `model` 的边替代 `tools` 节点。这条边先检查 `jump_to`，再检查是否已有新的 `structured_response`，否则继续循环 {{code libs/langchain_v1/langchain/agents/factory.py:2045-2068}}。在不带工具且使用 `ProviderStrategy` 时，`model` 节点会直接走向结束 {{code libs/langchain_v1/langchain/agents/factory.py:1790-1803}}。

## 绘制你的图 {#s-create-agent-and-the-graph-it-builds-draw-your-graph}

构建好智能体后，你可能想在运行前先看看它的图结构。编译后的图无需调用模型，也无需执行，就能自我描述。

**get_graph()：** 编译后图对象的方法，返回来自 `langchain_core` 的 `Graph` 对象，内含所有节点和边 {{code libs/langgraph/langgraph/pregel/main.py}}。

```listing
title: `get_graph()` 返回的节点
source: capture/out/48-draw-agent.txt
lang: json
note: 仅节选 `tools` 节点，其余节点没有元数据。
---
graph.nodes:
{
…
  "tools": {
    "name": "tools",
    "data": "ToolNode",
    "metadata": {
      "__tools": [
        "add"
      ]
    }
  },
…
}
```

每个节点都保存着实际执行它的对象，例如 `tools` 节点对应的 `ToolNode`。每条边都带有 `conditional` 标志。`tools` 节点还把它的工具名称保存在元数据中。

**draw_mermaid()：** `Graph` 的方法，以 Mermaid 流程图文本的形式返回图结构，无需额外安装包，也无需联网 {{code libs/core/langchain_core/runnables/graph_mermaid.py}}。

```listing
title: 单工具智能体的 `draw_mermaid()` 输出
source: capture/out/48-draw-agent.txt
lang: text
---
graph TD;
	__start__([<p>__start__</p>]):::first
	model(model)
	tools(tools<hr/><small><em>__tools = add</em></small>)
	__end__([<p>__end__</p>]):::last
	__start__ --> model;
	model -.-> __end__;
	model -.-> tools;
	tools -.-> model;
	classDef default fill:#f2f0ff,line-height:1.2
	classDef first fill-opacity:0
	classDef last fill:#bfb6fc
```

节点行给出 id 和标签。`:::first` 标记 `__start__`，`:::last` 标记 `__end__`。边行中的 `-->` 表示普通边，`-.->` 表示条件边。[图](#fig-4-1b)把每一行文本对应到了图形元素。本手册中的每一张图结构示意图，都是根据从编译图中采集到的这类文本绘制的。

```figure
id: fig-4-1b
kind: structure
title: 从 draw_mermaid 文本行到图形
claim: draw_mermaid 的每行节点定义对应图中的一个节点，每行边定义对应一条箭头，其中 --> 为实线，-.-> 为虚线.
caption: 将左侧带编号的节点行与右侧同编号节点一一对应。每条边定义行也展示了它对应的箭头样式。 From capture/out/48-draw-agent.txt.
```

**xray：** `get_graph` 的参数，用来展开每个子图节点并将其内部节点画在方框内。传入 `True` 会展开全部层级，传入整数则展开指定层数 {{code libs/langgraph/langgraph/pregel/main.py}}。

一个包含单层子图的父图可以直观看出区别。`get_graph()` 把子图表示为单个节点 `inner`，而 `get_graph(xray=True)` 则用它内部的两个节点取而代之：

```listing
title: 开启 `xray=True` 时父图的节点列表
source: capture/out/52-draw-subgraph.txt
lang: json
---
[
  "__start__",
  "prepare",
  "finish",
  "__end__",
  "inner:shout",
  "inner:ask_ok"
]
```

[第 6.7 节](#s-subgraphs-and-multi-agent-patterns)用两种方式绘制了这个父图。`create_agent` 构建的智能体不包含子图节点，因此 `xray` 不会改变它的图。

**draw_ascii()：** `Graph` 的方法，以文本方式绘制图。它依赖 `grandalf` 包，而 `langchain-core` 默认不会安装它 {{code libs/core/langchain_core/runnables/graph_ascii.py:205}}。锁定环境的依赖中未包含该包，因此调用会报错：

```listing
title: 锁定版本下的 `draw_ascii()`
source: capture/out/48-draw-agent.txt
lang: text
---
draw_ascii():

raised builtins.ImportError: Install grandalf to draw graphs: `pip install grandalf`.
```

如果你需要在终端里画图，请在自己的环境中安装 `grandalf`。

**draw_mermaid_png()：** `Graph` 的方法，把 Mermaid 文本渲染为 PNG 图片。它的默认绘制方式是 API 方式：

```listing
title: 锁定版本下 `draw_mermaid_png()` 的默认参数
source: capture/out/48-draw-agent.txt
lang: json
---
keyword defaults:
{
  "draw_method": "api",
  "base_url": null,
  "max_retries": 1,
  "output_file_path": null
}
```

API 方式会把整段 Mermaid 文本进行 base64 编码，然后拼进 GET 请求的 URL，发往一个公共渲染服务 {{code libs/core/langchain_core/runnables/graph_mermaid.py:463-501}}。这意味着你的节点名、工具名和节点元数据会随该 URL 离开本机。如果图中的名称涉及机密信息，不要使用默认方式。

传入 `base_url` 会把相同的请求发往你自己部署的 Mermaid 服务 {{code libs/core/langchain_core/runnables/graph_mermaid.py:463}}。`PYPPETEER` 方式借助 `pyppeteer` 包在本地无头浏览器中渲染，但该页面仍会从公共 CDN 加载 Mermaid 脚本，同样需要联网 {{code libs/core/langchain_core/runnables/graph_mermaid.py:389-393}}。采集套件不调用这两种方法，它只采集 Mermaid 文本，本手册的配图全部基于该文本离线绘制。

## 并行工具调用与 `max_concurrency` {#s-create-agent-and-the-graph-it-builds-parallel-tool-calls-and-max-concurrency}

**max_concurrency：** 运行配置中的一个键，用来限制单步中同时执行的任务数量上限。

**我们实测了** x86 服务器虚拟机（32 vCPU）上的并行工具调用。要求 Qwen3 4B 发起 1 到 16 个并行调用，它实际发出了 2、2、4、8、16 个。`ToolNode` 各单元格直接回放模型的真实回复，每组跑 5 次。`create_agent` 每次运行都实际调用模型，要求 8 个并行调用，每组跑 3 次。工具在 PostgreSQL 上执行 200 ms 的 `pg_sleep`。

| `ToolNode` 与调用方式 | 16 次调用，上限 1 | 16 次调用，上限 8 | 16 次调用，无上限 |
|---|---|---|---|
| `invoke`，同步工具 | 3,331.0 ms，并发 1 个 | 460.0 ms，并发 8 个 | 264.2 ms，并发 16 个 |
| `ainvoke`，异步工具 | 233.7 ms，并发 16 个 | 233.1 ms，并发 16 个 | 233.7 ms，并发 16 个 |
| `ainvoke`，同步工具 | 267.1 ms，并发 16 个 | 266.5 ms，并发 16 个 | 269.2 ms，并发 16 个 |

| `create_agent` 与调用方式 | 8 次调用，上限 1 | 8 次调用，上限 4 | 8 次调用，无上限 |
|---|---|---|---|
| `invoke`，同步工具 | 1,674.0 ms，并发 1 个 | 437.2 ms，并发 4 个 | 229.2 ms，并发 8 个 |
| `ainvoke`，异步工具 | 1,668.7 ms，并发 1 个 | 421.9 ms，并发 4 个 | 210.5 ms，并发 8 个 |
| `ainvoke`，同步工具 | 1,669.7 ms，并发 1 个 | 431.0 ms，并发 4 个 | 231.2 ms，并发 8 个 |

`ToolNode` 表格中每个单元格记录挂钟时间中位数以及同时运行的最大调用数。`create_agent` 表格中每个单元格记录从首个工具开始到最后一个工具结束的中位耗时，算上模型后整次运行耗时 12 到 14 s。每次成功的运行都把每个调用精确执行了一次，并为其写入一条 `ToolMessage`。

`create_agent` 在所有模式下都生效了这个上限，因为每个工具调用都是独立的 `Send` 任务。不设上限时，同步工具在线程池中执行。Python 默认线程池大小是 `min(32, cpu+4)`，在 10 核 Mac 上是 14，在这台虚拟机上是 32，因此 16 个同步调用能同时在 264 ms 内跑完。

`max_concurrency` 键同时决定了该线程池的大小，因此设得比默认值更大时会扩充线程池 {{code libs/core/langchain_core/runnables/config.py:659-675}}。`ainvoke` 下的异步工具默认没有并发上限。只写了异步函数体的工具在 `invoke` 下抛出了 `NotImplementedError`，在 125 行 `ToolNode` 测试中出现了 125 次，在 9 次智能体运行中出现了 9 次。

单独使用 `ToolNode` 且通过 `ainvoke` 调用时，无论是异步工具还是同步工具，都会忽略这个上限。Issue `langgraph#8517` 报告了异步工具的情形 {{issue langgraph#8517}}，我们的运行不仅复现了它，还表明异步路径上的同步工具同样受影响。在 `invoke` 下，`ToolNode` 会遵守上限。当工具调用带有速率限制的外部服务时，请在运行配置中设置 `max_concurrency`；如果需要在 `ainvoke` 下让上限生效，请使用 `create_agent`。

## 已编译图上的默认值 {#s-create-agent-and-the-graph-it-builds-the-defaults-on-the-compiled-graph}

`create_agent` 在返回图之前，会先在图上挂好一份默认配置：

```listing
title: 每个智能体的配置与流式模式
source: capture/out/05-agent-graph.txt
lang: text
note: 仅节选配置、流式模式和类型。
---
agent.config:
{
  "recursion_limit": 9999,
  "metadata": {
    "ls_integration": "langchain_create_agent"
  },
  "configurable": {}
}

agent.stream_mode = 'updates'
type langgraph.graph.state.CompiledStateGraph
```

只要运行没有自行传入 `recursion_limit`，9999 步的上限就会生效。默认流式模式是 `updates`，因此不指定模式地流式运行，每个执行完的节点都会产出一个数据块。[第 1.3 节](#s-one-create-agent-run)让一个智能体撞上了该上限，并展示了这些数据块。传入 `name` 还会在元数据中加上 `lc_agent_name`。

## 智能体层的开销 {#s-create-agent-and-the-graph-it-builds-what-the-agent-layer-costs}

**我们实测了** Mac 上的一个任务：两个工具、三次模型调用，后端为 Ollama 上的 Qwen3 4B，每种方案乱序运行 40 次。纯 `openai` 循环与 `create_agent` 发送了完全相同的工具 schema，每次运行都得到了相同的答案。代理层分别统计每次模型调用耗时，其余时间即为模型之外的开销。

| 方案 | 模型之外耗时中位数 | 同轮次相对纯循环增量 |
|---|---|---|
| 纯 `openai` 循环 | 25.1 ms | 基线 |
| `ChatOpenAI.bind_tools` 循环 | 29.3 ms | 6.6 ms |
| `create_agent` | 37.6 ms | 15.6 ms |
| 带 `InMemorySaver` 的 `create_agent` | 37.6 ms | 12.2 ms |
| 手写 `StateGraph` | 36.7 ms | 11.5 ms |

智能体层平均每次模型调用增加约 5 ms。使用 `create_agent` 时，在 1.8 s 的整次运行中只有 2.3% 的时间花在模型之外。[第 8.3 节](#s-cost-the-framework-against-a-plain-sdk-loop)给出了完整的开销分析，涵盖 token 数、请求字节数与导入耗时。

```takeaways
- 只有当智能体带有工具或 `wrap_tool_call` 中间件时，图中才会出现 `tools` 节点。
- 通过查看 `A.before_model` 这样的节点名，可以定位实际运行的中间件钩子。
- 每次运行时都应显式传入 `recursion_limit`，因为智能体默认上限高达 9999 步。
- 不指定流式模式时，每个智能体默认以 `updates` 模式输出。
- 每次模型调用为智能体层预留约 5 ms 开销，这远小于模型本身耗时。
- 在运行配置中设置 `max_concurrency` 可限制 `create_agent` 的并行工具调用，但它对 `ainvoke` 下的独立 `ToolNode` 无效。
- 当智能体通过 `invoke` 运行时，请为每个工具提供同步实现。
- 绘图请使用 `draw_mermaid`，因为 `draw_mermaid_png` 会把图文本发送到公共服务。
```

Sources: capture/out/05-agent-graph.txt, capture/out/09-middleware-order.txt, capture/out/48-draw-agent.txt, capture/out/52-draw-subgraph.txt, capture/s_draw.py; capture/lab/summary/parallel-tools-x86.json, capture/lab/T08-parallel-tools-x86/01-counts.jsonl, capture/lab/T08-parallel-tools-x86/04-toolnode.jsonl, capture/lab/T08-parallel-tools-x86/05-agent.jsonl, capture/lab/T08-parallel-tools-x86/t08_real.py; issue langgraph#8517; capture/lab/summary/overhead-mac-real.json, capture/lab/T01-overhead-mac-real/01-runs.jsonl, capture/lab/T01-overhead-mac-real/t01_real.py; libs/langchain_v1/langchain/agents/factory.py and libs/langchain_v1/langchain/agents/middleware/types.py, libs/core/langchain_core/runnables/config.py at langchain==1.5.0; libs/langgraph/langgraph/graph/state.py and libs/langgraph/langgraph/pregel/main.py at langgraph 1.2.22; libs/core/langchain_core/runnables/graph.py, libs/core/langchain_core/runnables/graph_mermaid.py, and libs/core/langchain_core/runnables/graph_ascii.py at langchain-core 1.8.0.
