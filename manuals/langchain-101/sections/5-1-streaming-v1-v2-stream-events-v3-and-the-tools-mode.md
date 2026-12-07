# 流式输出：v1、v2、`stream_events` v3 与 `tools` 模式

> 单次智能体运行可以按你的选项以形态随配置变化的 v1 分块流式输出，以统一形态的 v2 `StreamPart` 字典输出，或以仍处于 beta 阶段的 v3 事件流输出。

你用 `stream_mode="messages"` 把智能体接入聊天窗口，token 顺利到达。随后你加上 `"updates"` 来显示工具进度，循环却直接报错，因为现在每个分块都变成了元组。运行过程没有变，变的是流式 API 产出的分块形态。

读完本节后，你能选定合适的流式 API 和流模式，并预测单次运行中的每一个分块。你还能读取 `tools` 模式下的工具事件，而流模式类型定义中并未列出这一模式。

## v1 中的流模式 {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-stream-modes-in-v1}

**流模式：** 传入 `stream_mode` 的名称，决定 `stream` 在图的每一步产出什么内容。

**分块：** `stream` 产出的单个条目。它的形态取决于流模式、传入的模式数量以及流式版本。

采集套件在每种模式下运行了[第 1.3 节](#s-one-create-agent-run)中的智能体。在 `updates` 模式下，每个分块都包含一个节点及其写入的状态键：

```listing
title: `updates` 模式下的第一个分块
source: capture/out/21-stream-updates-values.txt
lang: json
note: 工具调用仅保留名称和 id。
---
chunk 0:
{
  "model": {
    "messages": [
      {
        "type": "AIMessage",
        "content": "",
        "id": "lc_run--<uuid-1>-0",
        "tool_calls": [
          {
            "name": "add",
…
            "id": "<uuid-2>",
```

在 `values` 模式下，每个分块都是完整状态。第一个分块只包含输入，所以同一次运行在 `values` 模式下产出 4 个分块，在 `updates` 模式下产出 3 个。

在 `messages` 模式下，每个分块是一个二元组：一个消息分块及其元数据。元数据标明了节点名称和步骤号。`ChatOllama` 在单个分块中发送了完整的工具调用，随后发送一个标记为 `last` 的空分块。tools 节点产生的 `ToolMessage` 也会作为一个分块输出：

```listing
title: `messages` 模式下的前三个分块
source: capture/out/22-stream-messages.txt
lang: json
note: 工具调用内容、回复元数据以及触发器已删节。
---
chunk 0:
{
  "message": {
    "type": "AIMessageChunk",
    "content": "",
    "id": "lc_run--<uuid-1>",
…
  "metadata": {
    "langgraph_node": "model",
    "langgraph_step": 1,
…
chunk 1:
{
  "message": {
    "type": "AIMessageChunk",
    "content": "",
    "id": "lc_run--<uuid-1>",
    "chunk_position": "last"
  },
…
chunk 2:
{
  "message": {
    "type": "ToolMessage",
    "content": "5",
…
  "metadata": {
    "langgraph_node": "tools",
    "langgraph_step": 2,
```

最终答案 `2 + 3 = 5.` 随后分 8 个文本分块到达，例如 `2`、` +` 和 ` `。紧接着是两个空分块，其中第二个标记为 `last`。这些切分由 Ollama 决定，因此换用其他模型或版本时，文本的切分方式会不同。

[图](#fig-5-1)将每种模式产生的分块对应到这次运行的三次节点执行上。

```figure
id: fig-5-1
kind: timeline
title: 同一次智能体运行在各流模式下的分块分布
claim: 同一次运行在 updates 模式下产出 3 个分块，values 模式下 4 个，messages 模式下 13 个，而 stream_events v3 产出 23 个事件.
caption: 每一行代表同一次智能体运行的一条流。每个标记代表一个分块，落在生成它的那次节点执行上。颜色表示分块承载的内容：靛蓝色为完整状态，梅红色为模型输出，绿色为工具输出，琥珀色为任务开始（空心描边）或结束。tools 一行来自 slow_sum 智能体，它发出两个增量。 From capture/out/21-stream-updates-values.txt, capture/out/22-stream-messages.txt, capture/out/23-stream-tasks-custom-debug.txt, capture/out/25-stream-events-v3.txt, and capture/out/26-stream-tools-mode.txt.
```

| 模式 | 单个分块的内容 | `add` 运行的分块数 |
|---|---|---|
| `updates` | `{node: what it wrote}`，即节点名及其写入内容 | 3 |
| `values` | 每一步之后的完整状态 | 4 |
| `messages` | 一条消息分块及其元数据 | 13 |
| `tasks` | 单次节点运行的开始或结果 | 6 |
| `debug` | 带步骤号和时间戳的任务或任务结果 | 6 |
| `custom` | 节点或工具通过流写入器写出的值 | 0，因为 `add` 没有写入任何值 |
| `tools` | 一条工具事件：已开始、输出增量或已完成 | 4，来自 `slow_sum` 智能体 |

LangGraph 的流式输出文档页称 `tasks` 模式需要检查点器 {{docs oss/python/langgraph/streaming}}。采集套件在没有检查点器的情况下运行了 `tasks` 和 `debug`，两者各产出 6 个分块。在无检查点器时，采集套件打印出的前 4 个 `debug` 分块是 `task` 和 `task_result` 分块。套件没有打印最后两个。本手册将这一出入记录为冲突 D124。`checkpoints` 模式不在采集套件中，将在下一版补充，见[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)。

## 同时使用多个流模式 {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-several-modes-at-once}

传入模式列表后，每个 v1 分块都会变成包含模式名和数据的二元组。只按单模式编写的代码在加上第二个模式后就会失效：

```listing
title: v1 中的双模式输出
source: capture/out/22-stream-messages.txt
lang: json
note: 采集套件打印了每个元组的模式、文本和节点。分块 3 至 14 已删节。
---
chunk 0:
{
  "mode": "messages",
  "chunk": "",
  "node": "model"
}

chunk 1:
{
  "mode": "messages",
  "chunk": "",
  "node": "model"
}

chunk 2:
{
  "mode": "updates",
  "nodes": [
    "model"
  ]
}
…
chunk 15:
{
  "mode": "updates",
  "nodes": [
    "model"
  ]
}
```

一次模型调用产生的 `messages` 分块会先于同一节点的 `updates` 分块到达。只有等节点执行完毕，LangGraph 才知道它写入了什么。

## v2 中的 `StreamPart` {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-streampart-in-v2}

**StreamPart：** `stream(..., version="v2")` 产出的字典，包含三个键：`type`、`ns` 和 `data`。`type` 标明流模式，`ns` 标明子图命名空间。

LangGraph 1.1 引入了 `version="v2"` {{docs oss/python/langgraph/streaming}}。无论传入一种模式还是多种模式，每个分块都具有相同的这三个键：

```listing
title: v2 中的单个 `StreamPart`
source: capture/out/24-stream-v2.txt
lang: json
note: 状态更新内容已删节。`keys` 列表由采集套件附加。
---
part 2:
{
  "type": "updates",
  "ns": [],
  "data": {
    "model": {
…
  "keys": [
    "data",
    "ns",
    "type"
  ]
}
```

`invoke(..., version="v2")` 返回带有 `value` 和 `interrupts` 的 `GraphOutput`。旧式的字典下标访问仍可使用，但会发出警告：

```listing
title: 对 `GraphOutput` 进行字典访问
source: capture/out/24-stream-v2.txt
lang: text
---
result['messages'] has 4 messages

warning LangGraphDeprecatedSinceV11: Accessing GraphOutput via `result[key]` is deprecated. Use `result.value` to access the output value directly, or `result.interrupts` for interrupts. Deprecated in LangGraph V1.1 to be removed in V3.0.
```

新代码请直接使用 v2。按 `part["type"]` 分支的循环在你新增模式或子图后依然能正常工作。[图](#fig-5-1b)并排对比了三种形态。

```figure
id: fig-5-1b
kind: comparison
title: 同一个工具结果在 v1、v2 和 v3 中的形态
claim: v1 的形态随模式数量变化，v2 始终产出 type、ns 和 data，而 v3 额外带有 method 和序号.
caption: 每一列对应一种流式 API。先看顶部的外层结构，再看其承载的工具结果。 From capture/out/22-stream-messages.txt, capture/out/24-stream-v2.txt, and capture/out/25-stream-events-v3.events.json.
```

## `stream_events` v3 {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-stream-events-v3}

**GraphRunStream：** `stream_events(..., version="v3")` 返回的对象。你可以直接迭代它获取原始事件，也可以读取它的类型化视图，例如 `messages`、`values` 和 `output`。

LangChain 流式输出文档页建议新应用采用事件流 {{docs oss/python/langchain/streaming}}。在固定版本下该协议仍处于 beta 阶段，调用时会发出警告：

```listing
title: `stream_events` v3 及其成员
source: capture/out/25-stream-events-v3.txt
lang: text
note: 成员列表仅保留五项。
---
warning LangChainBetaWarning: The v3 streaming protocol on Pregel is experimental.

public members of GraphRunStream:
[
  "abort",
…
  "messages",
  "output",
…
  "tool_calls",
  "values"
]

23 events
```

每个事件都包含 `method`、带有命名空间和时间戳的 `params` 对象，以及序号 `seq`。本次运行中的工具调用对应两条 `tools` 方法事件：

```listing
title: 一条 v3 事件
source: capture/out/25-stream-events-v3.events.json
lang: json
---
  {
    "type": "event",
    "method": "tools",
    "params": {
      "namespace": [],
      "timestamp": "<epoch-ms>",
      "data": {
        "event": "tool-started",
        "tool_call_id": "<uuid-2>",
        "tool_name": "add",
        "input": {
          "a": 2,
          "b": 3
        }
      }
    },
    "seq": 8
  },
```

一次模型调用是一组 `messages` 事件：`message-start`、`content-block-start`、若干增量、`content-block-finish` 和 `message-finish`。第一次调用产生了一条 `tool-call-delta` 类型的 `content-block-delta`，承载了完整调用。第二次调用产生了 8 条 `text-delta` 类型事件，每个文本片段对应一条。每一步之后会跟一条 `values` 事件。整次运行共产生 23 条事件，相比之下 `messages` 模式是 13 个分块。

迁移旧代码时，有三处与 v1 和 v2 不同的行为会导致报错：

- `stream_events(version="v3")` 传入 `stream_mode` 会抛出 `TypeError`，因为 v3 会自行构建所需的模式集合。
- 同步调用 `stream_events(version="v2")` 会抛出 `NotImplementedError`。如需 v1 和 v2 事件，请改用 `astream_events`。
- `run.output` 中 AI 消息的 content 是一个标准内容块列表，且 `response_metadata` 中的 `output_version` 为 `v1`。而在 v1 和 v2 中，同一条消息的 content 是字符串。

```listing
title: `run.output` 中的最后一条消息
source: capture/out/25-stream-events-v3.txt
lang: json
---
  {
    "type": "AIMessage",
    "content": [
      {
        "type": "text",
        "text": "2 + 3 = 5.",
        "index": 0
      }
    ],
    "id": "lc_run--<uuid-5>",
    "response_metadata": {
…
      "model_provider": "ollama",
      "output_version": "v1"
    },
```

读取这类消息的文本时请使用 `message.text`，两种格式都能兼容，见[第 3.3 节](#s-messages-and-content-blocks)。

## `tools` 模式 {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-the-tools-mode}

**工具事件：** `tools` 流模式产出的分块。它可以是 `tool-started`、`tool-output-delta` 或 `tool-finished`，并携带 `tool_call_id`。

类型定义 `StreamMode` 列出了 7 种模式，`stream` 的文档字符串也列出了同样的 7 种 {{code libs/langgraph/langgraph/types.py}}。主循环实际上还接受 `tools` {{code libs/langgraph/langgraph/pregel/main.py}}。LangGraph 的流式输出文档页同样没有列出它 {{docs oss/python/langgraph/streaming}}。本手册将这一遗漏记录为冲突 D4。工具通过 `runtime.emit_output_delta` 发送增量：

```listing
title: 上报进度的工具
source: capture/s_stream.py
lang: python
---
@tool
def slow_sum(a: int, b: int, runtime: ToolRuntime) -> int:
    """Add two integers and report progress."""
    runtime.emit_output_delta({"partial": a})
    runtime.emit_output_delta({"partial": a + b})
    return a + b
```

```listing
title: `tools` 模式输出
source: capture/out/26-stream-tools-mode.txt
lang: json
note: 完成事件仅保留前几行。
---
chunk 0:
{
  "event": "tool-started",
  "tool_call_id": "<uuid-1>",
  "tool_name": "slow_sum",
  "input": {
    "a": 2,
    "b": 3
  }
}

chunk 1:
{
  "event": "tool-output-delta",
  "tool_call_id": "<uuid-1>",
  "delta": {
    "partial": 2
  }
}
…
chunk 3:
{
  "event": "tool-finished",
  "tool_call_id": "<uuid-1>",
```

如果不开启 `tools` 模式，`emit_output_delta` 不会产生任何输出。采集套件在 `updates` 模式下流式运行了同一个智能体，只收到 3 个节点分块。在 v2 中，工具事件是 `type` 为 `tools` 的 `StreamPart`。

## 各流式 API 的投递延迟 {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-delivery-delay-of-each-stream-api}

**投递延迟：** 在同一个时钟下，从模型服务器发出某个 token 到你的消费循环看到该 token 之间的时间差。

**我们实测了** Mac（10 核、64 GiB 内存的 Apple M1 Max）上 9 种流式调用单个智能体方式的投递延迟。Ollama 上的 Qwen3 4B 通过 127.0.0.1 上的本地代理流式返回每条回复，代理在转发每一行时打上时间戳。每种 API 针对 80 个 token 的文本回复各运行 24 次，相邻 token 间隔约 32 ms。此外还针对一次工具调用加一句简短回答各运行 24 次。测量期间机器上同时运行着其他任务，平均负载在 1.4 到 6.2 之间。

9 种 API 中有 8 种按服务器发送的节奏逐个投递 token。文本回复的首 token 投递延迟中位数为 1.28 到 3.46 ms，最差 p95 为 7.63 ms。请求在调用后 3.8 到 10.5 ms 到达代理。网上有说法称 LangGraph 流式输出会给首 token 增加 100 到 300 ms 延迟。这一说法在我们的实测中不成立，本手册将其记录为冲突 D211。

这些封装层会消耗 CPU 时间，但不会带来可感知的延迟。由于机器上有其他工作负载，下列 CPU 时间仅供参考而非绝对开销。单次 80 token 运行在纯 `openai` 循环中消耗 63.4 ms CPU 时间，在 `ChatOpenAI.stream` 中消耗 80.3 ms。经过智能体封装后消耗 102.3 到 140.4 ms。带一次工具调用和简短回答的运行在纯循环中消耗 20.1 ms，经由智能体消耗 41.0 到 49.0 ms。

工具调用只给最终文本增加了工具本身往返的耗时。Ollama 在单个分块中发送每个工具调用，该分块在发出后 1.9 到 9.4 ms 到达循环。第二次模型请求的首个 token 在发出后 1.74 到 3.69 ms 到达循环。[图](#fig-5-1c)中的玫瑰红色一行是唯一的例外。

```figure
id: fig-5-1c
kind: chart
title: 按流式 API 划分的每次运行首 token 投递延迟
claim: 9 种流式 API 中有 8 种在发出后约 2 ms 投递首 token，而先读取 reasoning 的循环等待了 2,663 ms.
caption: 每一行代表一种流式 API，每个点代表 Qwen3 4B 一次 80 token 运行，每种 API 24 次，横轴为对数刻度。竖线标记中位数，同时标注在右侧。 From capture/lab/summary/streaming-mac-real.json.
```

## 单个 v3 消息的投影 {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-projections-of-one-v3-message}

**投影：** 单个 v3 消息的类型化视图，例如 `message.text`、`message.reasoning` 或 `message.tool_calls`，各自产出对应类型的增量。

Issue langchain#38484 报告称 v3 消费者会一次性突发收到整个最终答案 {{issue langchain#38484}}。我们的运行复现了这一现象。触发条件在于循环读取各投影的顺序，根源在投影实现代码里。[图](#fig-5-1c)的玫瑰红色一行像该 issue 一样先读 `message.reasoning`，再读 `message.text`：

```listing
title: 先读 `reasoning` 再读 `text` 的循环
source: capture/lab/T04-streaming-mac-real/t04_run.py
lang: python
---
    async def consume_messages(ms, label):
        async for message in ms:
            async for d in message.reasoning:
                pass
            async for d in message.text:
                rec.on_text(d, label)
```

Qwen3 4B Instruct 并不输出推理内容，但 reasoning 循环依然要等到整条消息结束才会终止。随后 80 个文本 token 一次性涌出，中位延迟高达 2,663 ms。

## 第二个投影为何会等待 {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-why-the-second-projection-waits}

v3 流没有后台线程，全靠读取方拉动。当 `message.text` 等投影的缓冲区里没有新增量时，它的迭代器会驱动图继续运行直到下一条事件到来 {{code libs/core/langchain_core/language_models/chat_model_stream.py:247-269}} {{code libs/langgraph/langgraph/stream/run_stream.py:136-160}}。拉到的每条事件都会分发给该消息的所有投影。即使当时没人读取 `message.text` 的列表，文本增量也会被放进它的列表里。

投影迭代器只有在自身被标记完成时才会停止。一条消息的三个投影都在同一处被标记完成，也就是整条消息结束之时 {{code libs/core/langchain_core/language_models/chat_model_stream.py:1092-1094}}。推理块结束时只会关闭该内容块，并不会结束 `message.reasoning` {{code libs/core/langchain_core/language_models/chat_model_stream.py:962-976}}。

因此，在最后一个文本 token 到达之前，reasoning 循环无法结束。它在等待期间把每个文本增量都拉进了 `message.text` 的列表。等到消息结束时，text 循环就会把攒下的所有增量一次性全读出来。[第 2.5 节](#s-where-each-stream-mode-comes-from)在源码层面追踪了这条路径。

**我们实测了**这一成因：在 x86 服务器虚拟机上开启 Qwen3 8B 的推理模式，通过 `create_agent` 运行。三个同步 v3 循环交替各运行 5 次。每条回复包含 211 个推理增量，紧接着 60 个文本增量。在 5 次运行中的全部 5 次里，先读 reasoning 的循环都在 0.1 ms 内一次性收齐了全部 60 个文本增量，而模型发出整条回复实际耗时 8.64 到 8.89 s。

这只是单台带负载机器上的数据，请将其视为量级参考。下文 Mac 上的数据显示延迟在 4.0 到 8.5 s 之间。

只遍历 `message.text` 的循环收到每个增量的中位延迟为 0.7 ms，最大 4.9 ms。遍历每条消息原始事件的循环中位延迟为 0.7 ms，最大 0.9 ms。

**我们实测了** Mac 上开启推理的 Qwen3 8B 产生的同样突发，测试了 5 种异步 v3 循环，每种 5 次。每条回复有 763 个推理增量和 62 个文本增量。按文档顺序编写的循环以及 issue 中的 `asyncio.gather` 循环都在 0.2 ms 内一次性收齐了全部 62 个文本增量。在 10 次运行中的全部 10 次里，这波突发都比首个文本增量发出晚了 4.0 到 8.5 s。只遍历 `message.text` 的循环和遍历原始事件的循环在每个文本增量发出后最多 15.3 ms 就看到了它。[图](#fig-5-1d)把 Qwen3 4B 的一次运行放到时间轴上对比了其中两个循环。

```figure
id: fig-5-1d
kind: timeline
title: 两种异步 v3 循环中每个 token 的发出与到达时刻
claim: 先读 reasoning 的 v3 循环在 4,052 ms 时一次性看到全部 80 个 token，而只读文本的循环随发随见.
caption: 上方一对是仅遍历 message.text 的循环，下方一对先读 message.reasoning。橄榄色竖线是 Ollama 上 Qwen3 4B 发出 token 的时刻，另一组竖线是循环看到 token 的时刻。 From capture/lab/summary/streaming-mac-real.json.
```

顺序对其他投影同样有影响。在工具阶段，文档循环先读 `message.text` 再读 `message.tool_calls`。Ollama 在单个分块里发出调用，因此在 Qwen3 4B 上文档循环在发出后中位 7.9 ms 看到调用。其异步版本在 9.4 ms 后看到，而纯循环在 1.9 ms 后看到。

**我们实测了** Mac 上真实推理模型的读取顺序：使用 `ChatOllama` 运行 Qwen3 4B 并设置 `reasoning=True`，每种顺序跑 3 次。先读 reasoning 时，484 个推理增量实时流式到达，随后全部 103 个文本增量在最后一条推理增量发出后 3,424 到 4,036 ms 瞬间涌出。先读 text 时，文本实时到达，推理内容则在末尾一次性突发。Qwen3 8B 在 5 次运行中表现相同。先读 text 时，其 763 个推理增量在末尾 2 ms 内一次性到达，滞后了 57 到 112 s。

LangChain 流式输出文档中的推理示例都是先读 `message.reasoning`，再读 `message.text` {{docs oss/python/langchain/streaming}} {{docs oss/python/langchain/event-streaming}}。接上推理模型后，这些示例要等到整条消息结束才会显示答案。LangGraph 文档页指出，如果需要按到达顺序获取每个增量，应读取原始事件 {{docs oss/python/langgraph/event-streaming}}。实验里的原始事件循环正是这样写的，它在[图](#fig-5-1c)中实时流式输出了每一个 token：

```listing
title: 遍历 v3 原始事件的循环
source: capture/lab/T04-streaming-mac-real/t04_run.py
lang: python
---
def run_v3_raw(ctx, model, scenario, tag, rec):
    run = ctx["agent"].stream_events(inp(scenario, tag), version="v3")
    for ev in run:
        if ev.get("method") != "messages":
            continue
        data = ev["params"]["data"]
        e = data[0] if isinstance(data, (list, tuple)) else data
        if e.get("event") != "content-block-delta":
            continue
        d = e.get("delta", {})
        if d.get("type") == "tool-call-delta":
            rec.on_tool(1, "raw")
        elif d.get("type") == "text-delta":
            rec.on_text(d.get("text", ""), "raw")
```

它的首个工具调用增量在发出后 4.4 ms 到达，文本则在发出后 2.4 ms 到达。

## 应当编写怎样的消费者 {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-the-consumer-to-write}

在两种写法之间二选一。只需展示最终答案时，单独读取 `message.text`。需要同时展示推理过程和答案时，直接迭代每条消息的原始事件并按增量类型分支。这样每个增量就会按模型发出的顺序到达你的界面。下面就是上文 x86 运行所使用的循环：

```listing
title: 按到达顺序同时展示推理与文本的消费者
source: capture/lab/internals/05-streaming/run.py
lang: python
note: 另外两个循环的分支已删节。
---
    stream = agent.stream_events({"messages": [{"role": "user", "content": PROMPT_38484}]}, version="v3")
    for message in stream.messages:
…
            for ev in message:
                if ev.get("event") == "content-block-delta":
                    delta = ev.get("delta", {})
                    kind = "reasoning" if delta.get("type") == "reasoning-delta" else "text"
                    got.append((now(), kind, delta.get("reasoning") or delta.get("text")))
```

不要在同一个循环里依次读取单条消息的两个投影。排在第二个读取的投影总会等到整条消息结束。正如上文工具阶段所展示的，这条规则同样适用于 `message.tool_calls`。为每个投影各起一个并发任务或许也能解决，但[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)将其列为尚未实测。

该 issue 有一份已关闭的 pull request #38533，它在 `create_agent` 中把运行配置传给了 `model_.invoke` {{code libs/langchain_v1/langchain/agents/factory.py:1509}}。那次改动并未触及投影代码。在同一个智能体里，只读文本和读取原始事件的循环本来就能实时收到每个增量。因此不要指望等 `create_agent` 来修复。

## 真实模型如何流式输出工具调用 {#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode-how-a-real-model-streams-a-tool-call}

`ChatOllama` 在单个分块里完整发送每个工具调用及其 id。其 `tool_call_chunks` 条目将完整参数作为单个字符串给出，`index` 为 `null`。回复以一个标记了 `chunk_position="last"` 的空分块收尾：

```listing
title: 携带工具调用的分块
source: capture/out/27-stream-tool-call-chunks.txt
lang: json
note: 用量统计与元数据已删节。
---
13 chunks, 1 with tool_call_chunks
…
      "tool_call_chunks": [
        {
          "name": "add",
          "args": "{\"a\": 2, \"b\": 3}",
          "id": "<uuid-2>",
          "index": null,
          "type": "tool_call_chunk"
        }
      ],
```

采集套件还让模型在调用工具前先输出 `Let me add.`。先到达了 4 个文本分块，接着是携带工具调用的分块，最后才是空的 `last` 分块。因此调用本身不会搭在标记为 `last` 的分块上，v3 也顺利收到了一条 `tool-call-delta`。如果某个模型或模拟实现把参数拆开并在最后一个带标记的分块上收尾，在 v3 下就会丢失最后一片参数，见[第 3.4 节](#s-tools-toolruntime-and-tool-errors)。

```takeaways
- 使用 `version="v2"` 并按 `part["type"]` 分支，这样新增流模式不会破坏分块形态。
- 使用 `messages` 模式时要预期除了模型 token 之外还会收到 `ToolMessage`。
- 只在确实需要检查点时才传入检查点器，因为 `tasks` 和 `debug` 模式不带检查点器也能运行。
- 在 `stream_mode` 中加入 `"tools"`，才能收到 `emit_output_delta` 发出的工具进度。
- 把 `stream_events` v3 视作 beta 特性，并用 `message.text` 兼容两种形态的内容。
- 务必对着真实模型测试流式输出，因为工具调用如何分块取决于具体模型而非模拟实现。
- 当 token 必须实时到达时，直接读取 v3 原始事件，或每条消息只读一个投影。
- 绝不要在同一个循环里先读 `message.reasoning` 再读 `message.text`，因为所有投影都在消息结束时才终止。
- 单机环境下，9 种流式 API 中有 8 种的投递延迟大约在 2 ms 左右。
```

Sources: capture/s_stream.py, capture/out/21-stream-updates-values.txt, capture/out/22-stream-messages.txt, capture/out/23-stream-tasks-custom-debug.txt, capture/out/24-stream-v2.txt, capture/out/25-stream-events-v3.txt, capture/out/25-stream-events-v3.events.json, capture/out/26-stream-tools-mode.txt, capture/out/27-stream-tool-call-chunks.txt; libs/langgraph/langgraph/types.py, libs/langgraph/langgraph/pregel/main.py, and libs/langgraph/langgraph/pregel/_tools.py at langgraph 1.2.22; libs/partners/ollama/langchain_ollama/chat_models.py at langchain-ollama 1.1.0; capture/lab/summary/streaming-mac-real.json, capture/lab/T04-streaming-mac-real/real_text-per-run.jsonl, capture/lab/T04-streaming-mac-real/real_tool-per-run.jsonl, capture/lab/T04-streaming-mac-real/03-iso38484-qwen3-8b.jsonl, capture/lab/T04-streaming-mac-real/real_text-runs-excerpt.jsonl, capture/lab/T04-streaming-mac-real/real_text-server-excerpt.jsonl, capture/lab/T04-streaming-mac-real/t04_run.py, capture/lab/T04-streaming-mac-real/t04_stream_server.py, capture/lab/T04-streaming-mac-real/t04_iso_real.py; capture/lab/summary/streaming-mac.json, capture/lab/T04-streaming-mac/reasoning-ollama-runs.jsonl; capture/lab/internals/05-streaming/run.py, capture/lab/internals/05-streaming/trace.txt, capture/lab/internals/05-streaming/v3_38484.json; libs/core/langchain_core/messages/ai.py, libs/core/langchain_core/language_models/_compat_bridge.py, and libs/core/langchain_core/language_models/chat_model_stream.py at langchain-core 1.8.0; libs/langgraph/langgraph/stream/run_stream.py at langgraph 1.2.22; libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0; issue langchain#38484 and pull request #38533; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/streaming, oss/python/langchain/streaming, oss/python/langchain/event-streaming, oss/python/langgraph/event-streaming).
