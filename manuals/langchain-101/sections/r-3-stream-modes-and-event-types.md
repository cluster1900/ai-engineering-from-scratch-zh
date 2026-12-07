# 流式模式与事件类型

> 一次 LangGraph 运行支持八种流式模式、两种流块版本以及一套测试版事件协议，在 `langgraph` 1.2.22 中每一种都有固定结构。

本页每一行都出自 `langgraph` 1.2.22 源码或同一智能体运行的采集结果。该运行包含两次模型调用和一次工具调用。[第 5.1 节](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)说明何时选用哪种模式。

## `stream` 的八种模式 {#s-ref-stream-modes-and-event-types-the-modes-of-stream}

类型定义 `StreamMode` 列出了七种模式 {{code libs/langgraph/langgraph/types.py:132-134}}。但运行时循环还接受 `tools`，只是类型定义里漏掉了它 {{code libs/langgraph/langgraph/pregel/main.py:2949-2950}}。[来源与冲突页](#s-ref-sources-and-conflicts)的登记表将这一差异记为 D4。

| 模式 | v1 下的单个流块 | 本次运行的块数 | 采集文件 |
|---|---|---|---|
| `values` | 每一步之后的完整状态 | 4 | `21-stream-updates-values.txt` |
| `updates` | 从节点名映射到该节点所返回更新的字典 | 3 | `21-stream-updates-values.txt` |
| `messages` | 由消息块和元数据字典组成的元组 | 13 | `22-stream-messages.txt` |
| `custom` | 节点或工具传给 `stream_writer` 的值 | 0（因为没有工具写入） | `23-stream-tasks-custom-debug.txt` |
| `tasks` | 含 `id`、`name`、`input` 和 `triggers` 的任务开始事件，或含 `error` 和 `result` 的任务结果事件 | 6 | `23-stream-tasks-custom-debug.txt` |
| `debug` | 含 `step`、`timestamp`、`type`（`checkpoint`、`task` 或 `task_result`）及 `payload` 的字典 | 6（无检查点器） | `23-stream-tasks-custom-debug.txt` |
| `checkpoints` | 结构与 `get_state` 一致的检查点 | 未纳入采集套件 | 无 |
| `tools` | 工具事件，详见下表 | 4（在 `slow_sum` 智能体上） | `26-stream-tools-mode.txt` |

不传模式时，`create_agent` 返回的图默认按 `updates` 流式输出 {{code libs/langgraph/langgraph/graph/state.py:1357}}。直接构建的 `Pregel` 对象默认按 `values` 输出 {{code libs/langgraph/langgraph/pregel/main.py:715}}。嵌套在另一张图内部且未指定模式时，子图同样按 `values` 输出 {{code libs/langgraph/langgraph/pregel/main.py:2850-2857}}。

`messages` 流块的元数据包含 `langgraph_node`、`langgraph_step`、`langgraph_triggers`、`ls_provider` 和 `ls_model_type` 等键。可以通过读取 `langgraph_node` 来区分智能体主模型与工具内部调用的模型。

## v1 流块的返回形态 {#s-ref-stream-modes-and-event-types-the-shape-of-a-chunk-in-v1}

| 调用方式 | `stream` 产出的形态 |
|---|---|
| 单个模式 | 流块本身 |
| 模式列表 | 二元组 `(mode, chunk)` |
| 单个模式且 `subgraphs=True` | 二元组 `(namespace, chunk)` |
| 模式列表且 `subgraphs=True` | 三元组 `(namespace, mode, chunk)` |

## v2 中的 `StreamPart` {#s-ref-stream-modes-and-event-types-streampart-in-v2}

指定 `version="v2"` 后，无论请求了哪些模式，每个流块都是包含 `type`、`ns` 和 `data` 三个键的 `TypedDict`。`v2` 引入于 `langgraph` 1.1.0。

| 类型 | `type` 取值 | `types.py` 行号 |
|---|---|---|
| `ValuesStreamPart` | `values` | 274 |
| `UpdatesStreamPart` | `updates` | 286 |
| `MessagesStreamPart` | `messages` | 298 |
| `CustomStreamPart` | `custom` | 311 |
| `CheckpointStreamPart` | `checkpoints` | 322 |
| `TasksStreamPart` | `tasks` | 330 |
| `DebugStreamPart` | `debug` | 345 |

{{code libs/langgraph/langgraph/types.py:274-379}}

`invoke(..., version="v2")` 返回带有 `value` 和 `interrupts` 属性的 `GraphOutput` {{code libs/langgraph/langgraph/types.py:381-421}}。把它当字典下标访问目前仍可行，但会触发 `LangGraphDeprecatedSinceV11` 警告，如采集文件 `24-stream-v2.txt` 所示。

## 工具事件 {#s-ref-stream-modes-and-event-types-tool-events}

`tools` 模式为每个工具事件产出一个字典，其 `event` 键标明事件类型：

| `event` | 其他键 | 本次运行中的数量 |
|---|---|---|
| `tool-started` | `tool_call_id`、`tool_name`、`input` | 1 |
| `tool-output-delta` | `tool_call_id`、`delta` | 2（来自 `runtime.emit_output_delta`） |
| `tool-finished` | `tool_call_id`、`output`（即 `ToolMessage`） | 1 |
| `tool-error` | 由协议定义 | 0 |

{{code libs/prebuilt/langgraph/prebuilt/tool_node.py:1766}} {{code langchain_protocol/protocol.py:518-534}}

## `stream_events` v3 {#s-ref-stream-modes-and-event-types-stream-events-v3}

`stream_events` 默认为 `version="v2"`，使用 v3 必须显式指定 `v3` {{code libs/langgraph/langgraph/pregel/main.py:3751-3758}}。v3 目前处于测试阶段，调用时会发出警告 `LangChainBetaWarning: The v3 streaming protocol on Pregel is experimental.` {{code libs/langgraph/langgraph/pregel/main.py:3617}}。它返回一个 `GraphRunStream`，在采集文件 `25-stream-events-v3.txt` 中看到的公开成员包括 `abort`、`extensions`、`interleave`、`interrupted`、`interrupts`、`lifecycle`、`messages`、`output`、`subagents`、`subgraphs`、`tool_calls` 和 `values`。

| 规则 | 位置 |
|---|---|
| 在 v3 下传入 `stream_mode` 或 `subgraphs` 会抛出 `TypeError`。 | {{code libs/langgraph/langgraph/pregel/main.py:395-400}} |
| 同步调用 `stream_events` 并使用 v1 或 v2 会抛出 `NotImplementedError`，这两个版本请改用 `astream_events`。 | {{code libs/core/langchain_core/runnables/base.py:1818}} |
| 采集套件通过 `langchain-protocol` 0.0.21 固定了事件结构。 | `capture/requirements.txt` |

每条原始事件都是一帧数据，包含 `type`（值为 `event`）、`method`、带 `namespace`/`timestamp`/`data` 的 `params` 以及序号 `seq`。我们的运行产生了 23 帧：4 帧 `values`、17 帧 `messages` 和 2 帧 `tools`。

| `method` | `data` 内容 | `protocol.py` 行号 |
|---|---|---|
| `lifecycle` | 图或子智能体的生命周期状态：`started`、`running`、`completed`、`failed` 或 `interrupted` | 269，462 |
| `messages` | 一条消息事件及其元数据 | 273 |
| `tools` | 一条工具事件 | 277 |
| `input.requested`、`input.answered` | 一次中断及其答复 | 281，285 |
| `values`、`updates`、`checkpoints`、`custom`、`tasks` | 与同名 v1 模式对应的数据 | 289 至 305 |

{{code langchain_protocol/protocol.py:269-306}}

一条 `messages` 帧针对单条模型消息携带以下事件之一：

| 事件 | 键 | 本次运行中的数量 |
|---|---|---|
| `message-start` | `role`、`id` | 2 |
| `content-block-start` | `index`、`content` | 2 |
| `content-block-delta` | `index`、`delta`，例如 `{"type": "text-delta", "text": "The"}` | 9（其中 8 个为 `text-delta`，1 个为 `tool-call-delta`） |
| `content-block-finish` | `index`、`content`（完整内容块） | 2 |
| `message-finish` | 本次运行中为空 | 2 |
| `error` | 由协议定义 | 0 |

{{code langchain_protocol/protocol.py:470-495}}

支持流式输出工具参数的提供商会分段发送 `tool-call-delta` {{code langchain_protocol/protocol.py:177}}。`ChatOllama` 则在倒数第二个流块中一次性发出完整调用。因此采集套件的 v3 运行只记录到 1 个承载完整工具调用的 `tool-call-delta`。

Sources: libs/langgraph/langgraph/types.py, libs/langgraph/langgraph/pregel/main.py, and libs/langgraph/langgraph/graph/state.py at langgraph 1.2.22; libs/prebuilt/langgraph/prebuilt/tool_node.py at langgraph-prebuilt 1.1.2; libs/core/langchain_core/runnables/base.py at langchain-core 1.8.0; langchain_protocol/protocol.py at langchain-protocol 0.0.21; capture/requirements.txt, capture/README.md, capture/out/21-stream-updates-values.txt, capture/out/22-stream-messages.txt, capture/out/23-stream-tasks-custom-debug.txt, capture/out/24-stream-v2.txt, capture/out/25-stream-events-v3.txt, capture/out/25-stream-events-v3.events.json, capture/out/26-stream-tools-mode.txt.
