# `create_agent` 参数

> `langchain` 1.5.0 中的 `create_agent` 接受模型、工具及 13 个关键字参数，返回一个递归上限为 9999 的已编译 LangGraph 图。

下面几张表列出每个参数在固定版本下的类型、默认值以及源码对它的处理方式。每一行的引用都标明了 `langchain==1.5.0` 中 `libs/langchain_v1/langchain/agents/factory.py` 的对应行号。[第 4.1 节](#s-create-agent-and-the-graph-it-builds)讲解它构建的图，最后一列则链接到实际运行该参数的章节。

## 函数签名 {#s-ref-create-agent-parameters-the-signature}

通过 `from langchain.agents import create_agent` 导入。函数实现从第 895 行开始，前面第 827、849 和 873 行定义了三个类型重载 {{code libs/langchain_v1/langchain/agents/factory.py:827-914}}。前两个参数可按位置传入，其余均为仅限关键字参数。

| 参数 | 类型 | 默认值 | 源码处理方式 | 章节 |
|---|---|---|---|---|
| `model` | `str` 或 `BaseChatModel` | 必填 | 字符串会在构建智能体时经由 `init_chat_model` 解析一次 {{code libs/langchain_v1/langchain/agents/factory.py:1050-1051}}。 | [3.2](#s-init-chat-model-and-model-profiles) |
| `tools` | 由 `BaseTool`、可调用对象和字典组成的序列 | `None` | 字典表示提供商内置工具，仅绑定给模型，不会在 `tools` 节点中执行 {{code libs/langchain_v1/langchain/agents/factory.py:1135-1139}}。 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| `system_prompt` | `str` 或 `SystemMessage` | `None` | 字符串会被转为 `SystemMessage` {{code libs/langchain_v1/langchain/agents/factory.py:1054-1059}}，每次请求都排在最前，且不存入图状态 {{code libs/langchain_v1/langchain/agents/factory.py:1506-1507}}。 | [3.5](#s-the-system-prompt) |
| `middleware` | `AgentMiddleware` 序列 | `()` | 两个实例拥有相同 `name` 时会抛出 `AssertionError` {{code libs/langchain_v1/langchain/agents/factory.py:1163-1165}}；中间件自带的工具会并入你的工具列表 {{code libs/langchain_v1/langchain/agents/factory.py:1092}}。 | [4.5](#s-middleware-hooks-and-their-order) |
| `response_format` | `ToolStrategy`、`ProviderStrategy`、`AutoStrategy`、类型或字典 | `None` | 普通 schema 会被包装成 `AutoStrategy`，在每次模型调用时自动选择策略 {{code libs/langchain_v1/langchain/agents/factory.py:1412-1422}}。 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) |
| `state_schema` | `AgentState` 子类 | `None` | 中间件的 schema 先合并，此参数最后合并，因此它的字段优先生效 {{code libs/langchain_v1/langchain/agents/factory.py:1229-1235}}。 | [4.1](#s-create-agent-and-the-graph-it-builds) |
| `context_schema` | 任意类型 | `None` | 为运行时传入的 `context` 参数声明类型；不指定时传入 `context` 字典会在我们的运行中触发 pydantic 警告。 | [5.4](#s-stores-and-long-term-memory) |
| `checkpointer` | `Checkpointer` | `None` | 透传给 `compile`；未设置时，两次调用之间不会保存状态 {{code libs/langchain_v1/langchain/agents/factory.py:1909-1916}}。 | [5.2](#s-checkpointers-and-threads) |
| `store` | `BaseStore` | `None` | 透传给 `compile`，并以 `runtime.store` 暴露给工具。 | [5.4](#s-stores-and-long-term-memory) |
| `interrupt_before` | 节点名列表 | `None` | 位于指定节点之前的静态断点，透传给 `compile`。 | [6.4](#s-interrupt-and-resume) |
| `interrupt_after` | 节点名列表 | `None` | 位于指定节点之后的静态断点，透传给 `compile`。 | [6.4](#s-interrupt-and-resume) |
| `debug` | `bool` | `False` | 透传给 `compile`。 | [4.1](#s-create-agent-and-the-graph-it-builds) |
| `name` | `str` | `None` | 同时设置图名称、每条模型回复的 `name` 以及运行元数据中的 `lc_agent_name` {{code libs/langchain_v1/langchain/agents/factory.py:1510-1511}} {{code libs/langchain_v1/langchain/agents/factory.py:1904-1905}}。 | [6.7](#s-subgraphs-and-multi-agent-patterns) |
| `cache` | LangGraph `BaseCache` | `None` | 节点级缓存，透传给 `compile`；它不是 `set_llm_cache` 设置的模型缓存。 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| `transformers` | 流转换器工厂序列 | `None` | 追加在 `ToolCallTransformer`、`SubagentTransformer` 和各中间件转换器之后 {{code libs/langchain_v1/langchain/agents/factory.py:1917-1924}}。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |

文档字符串只提到 `response_format` 接受 `ToolStrategy`、`ProviderStrategy` 或 Pydantic 类。实际签名还接受 `AutoStrategy`、dataclass、`TypedDict` 和 JSON schema 字典，采集文件 `07-structured-output.txt` 逐一验证了这些类型 {{code libs/langchain_v1/langchain/agents/factory.py:901}}。

## 返回的图对象 {#s-ref-create-agent-parameters-the-graph-it-returns}

返回值类型为 `CompiledStateGraph`。源码在编译图后会为它附加一份运行配置 {{code libs/langchain_v1/langchain/agents/factory.py:1902-1925}}。

| 属性 | 固定版本下的值 | 来源 |
|---|---|---|
| 模型节点 | `model` | `graph.add_node("model", ...)` {{code libs/langchain_v1/langchain/agents/factory.py:1614}} |
| 工具节点 | `tools`（一个 `ToolNode`），仅在存在客户端工具或 `wrap_tool_call` 中间件时创建 | {{code libs/langchain_v1/langchain/agents/factory.py:1142-1151}} |
| 中间件节点 | `<name>.before_agent`、`<name>.before_model`、`<name>.after_model`、`<name>.after_agent` | 采集文件 `09-middleware-order.txt` |
| `recursion_limit` | 9999 | {{code libs/langchain_v1/langchain/agents/factory.py:1902}} |
| 运行元数据 | `{"ls_integration": "langchain_create_agent"}` | {{code libs/langchain_v1/langchain/agents/factory.py:1903}} |
| 默认 `stream_mode` | `updates` | `StateGraph.compile` {{code libs/langgraph/langgraph/graph/state.py:1357}} |
| 并行工具调用 | 在同一个步骤中为每个待执行调用发出一条 `Send("tools", [tool_call])` | {{code libs/langchain_v1/langchain/agents/factory.py:2031-2032}} |
| 循环退出条件 | 没有待执行工具调用，或产生了新的 `structured_response` | {{code libs/langchain_v1/langchain/agents/factory.py:2015-2036}} |

`tools` 节点使用 `ToolNode` 的默认错误处理机制：遇到参数校验错误时返回一条错误消息，遇到其他任何异常则直接向上抛出 {{code libs/prebuilt/langgraph/prebuilt/tool_node.py:391-399}}。[第 3.4 节](#s-tools-toolruntime-and-tool-errors)展示了这两种情况。

## 图状态 {#s-ref-create-agent-parameters-the-state}

`AgentState` 是一个包含三个键的 `TypedDict` {{code libs/langchain_v1/langchain/agents/middleware/types.py:351-372}}。

| 键 | 类型 | 说明 |
|---|---|---|
| `messages` | 使用 `add_messages` 归约器的消息列表 | 必填 |
| `jump_to` | `"tools"`、`"model"` 或 `"end"` | 私有且临时，节点钩子通过设置它来路由执行流 {{code libs/langchain_v1/langchain/agents/middleware/types.py:70}} |
| `structured_response` | 你的输出 schema | 不包含在输入 schema 中 |

`InputAgentState` 仅包含 `messages`。`OutputAgentState` 包含 `messages` 和 `structured_response`。

## 运行时的调用参数 {#s-ref-create-agent-parameters-arguments-of-a-run}

运行方法来自 `langgraph` 1.2.22 的已编译图对象。`invoke` 和 `stream` 接受相同的关键字参数，`stream` 额外接受 `subgraphs` {{code libs/langgraph/langgraph/pregel/main.py:2767-2783}} {{code libs/langgraph/langgraph/pregel/main.py:3948-3962}}。

| 参数 | 默认值 | 说明 | 章节 |
|---|---|---|---|
| `input` | 必填 | 包含 `messages` 的字典；传 `None` 表示从检查点继续；传 `Command` 表示恢复中断。 | [6.4](#s-interrupt-and-resume) |
| `config` | `None` | 包含 `recursion_limit`、`max_concurrency`、`callbacks` 和 `configurable`，其中 `thread_id` 位于 `configurable` 内。 | [5.2](#s-checkpointers-and-threads) |
| `context` | `None` | 本次运行的静态上下文数据，在工具和钩子中通过 `runtime.context` 读取。 | [5.4](#s-stores-and-long-term-memory) |
| `stream_mode` | `invoke` 默认为 `values`，`stream` 使用图的默认值 | [流式参考](#s-ref-stream-modes-and-event-types)列出了全部模式。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| `durability` | `async` | 可选 `sync`、`async` 或 `exit` {{code libs/langgraph/langgraph/pregel/main.py:2715}}。 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| `interrupt_before`、`interrupt_after` | `None` | 仅对本次运行生效的动态断点。 | [6.4](#s-interrupt-and-resume) |
| `subgraphs` | `False` | 仅限 `stream`；启用后每个流块都会携带所属子图的命名空间。 | [6.7](#s-subgraphs-and-multi-agent-patterns) |
| `version` | `v1` | 设为 `v2` 时 `stream` 产出 `StreamPart` 字典，`invoke` 返回 `GraphOutput`。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |

Sources: libs/langchain_v1/langchain/agents/factory.py, libs/langchain_v1/langchain/agents/middleware/types.py, and libs/langchain_v1/langchain/agents/structured_output.py at langchain==1.5.0; libs/langgraph/langgraph/pregel/main.py, libs/langgraph/langgraph/graph/state.py, and libs/prebuilt/langgraph/prebuilt/tool_node.py at langgraph 1.2.22; capture/out/05-agent-graph.txt, capture/out/06-agent-run.txt, capture/out/07-structured-output.txt, capture/out/09-middleware-order.txt.
