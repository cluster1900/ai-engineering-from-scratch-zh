# 一次 create_agent 运行：从 invoke 到最后一个检查点

> 对 `create_agent` 智能体执行一次 `invoke`，内部会走完 4 个图步骤，发起 2 次模型调用和 1 次工具调用，在配备检查点器时保存 5 个检查点。

你用一个问题调用 `agent.invoke`，拿回四条消息。表面看像与模型的一次往返，但背后是一张图走了四个步骤、模型跑了两次、工具跑了一次。以后运行失败时，报错会点名其中一个步骤，所以你必须清楚它们的先后顺序。

读完本节后，你能按顺序列出一次智能体运行的每一步以及每步之后的状态。你也能说出检查点器在每一步保存了什么，以及追踪记录了什么。

## 这次运行 {#s-one-create-agent-run-the-run}

[第一次运行](#s-front)里的智能体有一个工具 `add` 和系统提示词 `You add numbers.`，模型为运行在 Ollama 上的 Qwen3 4B。它传入 2 和 3 调用 `add`，随后给出答案。运行结束时的最终状态如下：

```listing
title: 一次运行的最终状态
source: capture/out/06-agent-run.txt
lang: json
note: 已截去键列表与每条回复的元数据，完整保留全部四条消息。
---
  {
    "type": "HumanMessage",
    "content": "What is 2 + 3?",
    "id": "<uuid-1>"
  },
  {
    "type": "AIMessage",
    "content": "",
    "id": "lc_run--<uuid-2>-0",
    "tool_calls": [
      {
        "name": "add",
        "args": {
          "a": 2,
          "b": 3
        },
        "id": "<uuid-3>",
        "type": "tool_call"
      }
    ],
…
  {
    "type": "ToolMessage",
    "content": "5",
    "name": "add",
    "id": "<uuid-4>",
    "tool_call_id": "<uuid-3>",
    "status": "success"
  },
  {
    "type": "AIMessage",
    "content": "2 + 3 = 5.",
    "id": "lc_run--<uuid-5>-0",
```

状态里只有一个键 `messages`，系统提示词不在其中。两条模型回复的 ID 都以 `lc_run--` 开头，因为 LangChain 会把对应运行的 ID 赋给模型输出。人类消息与工具消息则在写入图状态时获得普通 UUID。工具调用 ID 同样是一个 UUID，由 `ChatOllama` 为每次调用生成。每条模型回复还附带来自 Ollama 的 `response_metadata` 与 `usage_metadata`，里面记着本次调用的 token 计数。

## 模型实际收到了什么 {#s-one-create-agent-run-what-the-model-received}

捕获套件通过回调处理器记下了每次调用。模型总共运行了两次，两次都在最前面收到了系统提示词，并且绑定了同一个工具：

```listing
title: 两次模型调用的输入
source: capture/out/06-agent-run.txt
lang: json
note: 仅保留消息列表与绑定的工具，已截去模型标签。
---
    "call": 1,
    "messages": [
      "system: You add numbers.",
      "human: What is 2 + 3?"
    ],
    "tools": [
      "add"
    ]
…
    "call": 2,
    "messages": [
      "system: You add numbers.",
      "human: What is 2 + 3?",
      "ai: calls add",
      "tool: 5"
    ],
```

可见，智能体在每次调用时都会发送整段对话历史，并把系统提示词拼在每次请求最前面。[第 3.5 节](#s-the-system-prompt)解释了为什么系统提示词不存入状态。

## 逐步拆解 {#s-one-create-agent-run-step-by-step}

[图 1.3](#fig-1-3)画出了这次运行的全过程，下面列表的编号与图中各行一一对应。

```figure
id: fig-1-3
kind: sequence
title: 一次 create_agent 运行的逐步拆解
claim: model 节点运行两次、tools 节点运行一次，检查点器在接收输入后以及四个步骤各自结束后分别保存状态.
caption: 自上而下按行阅读。每个青绿色箭头代表一个检查点及其步号，检查点下方的琥珀色注释标明下一个要运行的节点。右侧色块表示各检查点保存的消息，加粗色块为该步新增的消息。 From capture/out/06-agent-run.txt, capture/out/05-agent-graph.txt, and capture/out/30-state-history-forks.txt.
```

1. `invoke` 将输入送入图。若配置了检查点器，LangGraph 会先保存输入检查点，步号为 `-1`。
2. `__start__` 节点将人类消息写入 `messages`。步骤 `0` 的检查点记录下一个节点是 `model`。
3. `model` 节点拼上系统提示词、绑定工具并调用模型。模型返回一次工具调用。步骤 `1` 的检查点记录下一个节点是 `tools`。
4. `tools` 节点执行 `add(a=2, b=3)`，并追加一条 `ToolMessage`，其 `tool_call_id` 对应刚才的调用 ID。步骤 `2` 的检查点记录下一个节点是 `model`。
5. `model` 节点带着全部三条消息再次调用模型。模型返回纯文本回答，不再请求工具。
6. `model` 之后的条件边发现没有工具调用，于是转向 `__end__`。步骤 `3` 的检查点没有下一节点，`invoke` 返回最终状态。

编译后图的边列表也印证了这一过程。从 `model` 出发的两条边都是条件边，由是否存在工具调用来决定走向：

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

不带工具的图里没有 `tools` 节点，只有 `__start__`、`model` 和 `__end__`，因此只执行一次模型调用。

[图 1.3c](#fig-1-3c)根据编译后的图返回的 Mermaid 文本画出了这个智能体的结构。[第 4.1 节](#s-create-agent-and-the-graph-it-builds)会展示如何绘制你自己的图。

```figure
id: fig-1-3c
kind: structure
title: 本次运行对应的智能体图结构
claim: 一条普通边连入 model，三条条件边从 model 与 tools 发出，因此运行在执行期动态决定路径.
caption: 从顶部的 __start__ 开始阅读。实线箭头是普通边，虚线琥珀色箭头是条件边。tools 节点列出了它包含的单个工具。 From capture/out/48-draw-agent.txt.
```

## 检查点 {#s-one-create-agent-run-the-checkpoints}

**检查点（checkpoint）：**某条线程在单步结束时保存的状态快照，包含步号、下一批待执行节点，以及上一个检查点的 ID。

上面那次运行没有配检查点器。捕获套件在另外两个场景里给同样结构的智能体配上了 `InMemorySaver`。其中一个场景在同一条线程上先问 `What is 2 + 3?`，再追问第二个问题。两轮结束后，该线程共留存 8 个检查点，最后一个步号为 6：

```listing
title: 两轮对话后的线程检查点
source: capture/out/28-checkpoint-memory.txt
lang: text
note: 仅保留最后一个检查点的步号与总数。
---
  "step": 6,
  "source": "loop",
…
8 checkpoints
```

第一轮保存了步骤 `-1` 到 `3`，共 5 个检查点。第二轮保存了步骤 `4` 到 `6`，因为模型未调用工具直接作答，所以只做了一次模型调用。

另一个场景让 `charge` 工具扣款 10，随后按时间倒序（最新在前）读取历史记录。其各个步骤与前文列表逐一对应：

```listing
title: 单轮对话的历史记录（最新在前）
source: capture/out/30-state-history-forks.txt
lang: json
note: 仅保留每个检查点的步号、来源与下一节点，已截去 ID 与消息内容。
---
  "step": 3,
  "source": "loop",
  "next": [],
…
  "step": 2,
  "source": "loop",
  "next": [
    "model"
  ],
…
  "step": 1,
  "source": "loop",
  "next": [
    "tools"
  ],
…
  "step": 0,
  "source": "loop",
  "next": [
    "model"
  ],
…
  "step": -1,
  "source": "input",
  "next": [
    "__start__"
  ],
```

凡是 `next` 中列有节点的检查点，都是运行可以暂停并恢复的位置。第 5 部分会说明每个检查点何时落盘，以及两次落盘之间发生崩溃时会重放哪些操作。

## 同一次运行的流式输出 {#s-one-create-agent-run-the-stream-of-the-same-run}

每个编译后的 `StateGraph` 默认流模式都是 `updates`，而智能体本身就是一张 `StateGraph` {{code libs/langgraph/langgraph/graph/state.py}}。因此不指定模式直接调用 `agent.stream(input)` 时，每走完一步就产出一个数据块，以刚刚运行的节点名为键：

```listing
title: 不指定模式时流式输出的数据块
source: capture/out/21-stream-updates-values.txt
lang: json
note: 取自文件最后一段，每个数据块仅保留顶层键。
---
chunk 0 keys:
[
  "model"
]

chunk 1 keys:
[
  "tools"
]

chunk 2 keys:
[
  "model"
]
```

三次节点运行产出三个数据块，`__start__` 这一步不产出数据块。第 5 部分会讲解其余流模式。

## 追踪记录 {#s-one-create-agent-run-the-trace}

开启追踪后，LangChain 会为每项工作向 LangSmith 发送一条运行记录。捕获套件将同一个智能体包进本地追踪中，并记录下客户端原本要发送的请求：

```listing
title: 一次开启追踪的智能体轮次产生的运行树
source: capture/out/42-langsmith.txt
lang: text
note: 截留请求计数与运行树，位于原文件第 82 至 99 行。
---
  "PATCH /runs/<run-id>": 7,
  "POST /runs": 7
}

chain agent_turn
  chain LangGraph
    chain model
      llm ChatOllama
    chain tools
      tool add
    chain model
      llm ChatOllama
```

整棵树包含 8 条运行记录。最外层的 `agent_turn` 是套件的 `traceable` 函数，仅留在内存中。其下的 7 条 LangChain 运行记录各在开始时发一次 `POST`，在结束时发一次 `PATCH`。[图 1.3b](#fig-1-3b)画出了这棵树。图的每个节点对应一条 `chain` 运行记录，而模型调用与工具调用则是叶节点。

```figure
id: fig-1-3b
kind: tree
title: 一次开启追踪的智能体轮次产生的运行树
claim: 一次开启追踪的轮次是一棵运行树，每个图节点对应一条 chain 运行，每次模型调用与工具调用对应一个叶节点.
caption: 从顶部的根节点向下阅读。每个方框代表一条运行，上方为名称、下方为运行类型。紫罗兰色根节点留在内存中，客户端收到了它下方的 7 条运行。梅红色叶节点是模型调用，绿色叶节点是工具调用。 From capture/out/42-langsmith.txt.
```

## 递归上限 {#s-one-create-agent-run-the-recursion-limit}

每执行一步都会计入本次运行的递归上限。`create_agent` 在编译后的图上将该上限设为 9999，略低于 LangGraph 为其他图设定的默认值 10007：

```listing
title: 编译后智能体自带的配置
source: capture/out/05-agent-graph.txt
lang: json
note: 同一文件中编译后图的默认配置。
---
{
  "recursion_limit": 9999,
  "metadata": {
    "ls_integration": "langchain_create_agent"
  },
  "configurable": {}
}
```

如果模型一直不断请求工具，运行会一直持续到触及上限为止。捕获套件让 Qwen3 4B 用 `add` 不断往上累加且不要停。配置中传入 `recursion_limit=6` 后，运行在 3 次模型调用和 2 次工具调用后停止，并抛出 `GraphRecursionError: Recursion limit of 6 reached without hitting a stop condition.`。

**我们实测**了死循环智能体，测试在 x86 服务器虚拟机上完成。Qwen3 4B 连续发起了 121 次模型调用直到脚本在 1200 s 时强行终止，毫无停下来的迹象。设置 `recursion_limit=25` 后，3 次运行全部在第 13 次模型调用后停止。请务必按任务需要设定上限，因为死循环里的每一次模型调用都要花钱和耗时。

```takeaways
- 预期模型在每次调用时都会收到系统提示词和整段对话历史。
- 查看检查点里的 `next` 字段，即可知道恢复时会从哪个节点继续运行。
- 需要保存执行步骤时，必须同时传入检查点器和 `thread_id`。
- 不指定模式直接流式调用，每次节点运行都会收到一个数据块。
- 每次运行都要设置 `recursion_limit`，因为默认 9999 步意味着允许约 5000 次模型调用（此为算术推算，非实测运行）。
```

Sources: capture/out/06-agent-run.txt, capture/out/05-agent-graph.txt, capture/out/48-draw-agent.txt, capture/out/28-checkpoint-memory.txt, capture/out/30-state-history-forks.txt, capture/out/21-stream-updates-values.txt, capture/out/46-recursion-agent.txt, capture/out/42-langsmith.txt; capture/lab/summary/recursion-x86.json, capture/lab/T17-claims-x86/01-claims.jsonl, capture/lab/T17-claims-x86/02-nolimit.jsonl, capture/lab/summary/recursion-mac.json, capture/lab/T17-claims-mac/01-recursion-limit.jsonl; libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0, libs/langgraph/langgraph/graph/state.py and libs/langgraph/langgraph/_internal/_config.py at langgraph 1.2.22.
