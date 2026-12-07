# 错误与警告参考

> 本手册中的每一条错误和警告都对应一个异常类、一个抛出它的包以及固定版本中的一行源码，下文消息文本均直接复制自采集结果。

本页按异常类索引。[症状、原因与修复](#s-symptom-cause-fix)则按现象索引，并给出每条报错的修复方案。每条消息都直接抄自采集文件或实验记录，标有「未在采集中出现」的条目抄自源码。尖括号内的文本（如 `<seconds>`）是采集套件的脱敏占位符。过长的消息在第一句后截断，截断处即为原文续接位置。

## `langchain` {#s-ref-errors-langchain}

| 异常类 | 消息文本 | 抛出位置 |
|---|---|---|
| `AssertionError` | `Please remove duplicate middleware instances.` | {{code libs/langchain_v1/langchain/agents/factory.py:1164}} |
| `ValueError` | `Unable to infer model provider for model='qwen3:4b'. Please specify 'model_provider' directly.` | {{code libs/langchain_v1/langchain/chat_models/base.py:641}} |
| `StructuredOutputValidationError`（未在采集中出现） | `Failed to parse structured output for tool 'Answer': Failed to parse data to Answer: 1 validation error for Answer` | {{code libs/langchain_v1/langchain/agents/structured_output.py:62-104}} |
| `StructuredOutputValidationError` | `Failed to parse structured output for tool 'Answer': Native structured output expected valid JSON for Answer, but parsing failed` | {{code libs/langchain_v1/langchain/agents/structured_output.py:426}} |
| `MultipleStructuredOutputsError`（作为文本发给模型） | `Error: Model incorrectly returned multiple structured responses (Answer, Refusal) when only one is expected.` | {{code libs/langchain_v1/langchain/agents/structured_output.py:43-57}} |
| `ValueError` | `Unsupported schema type: <class 'typing._UnionGenericAlias'>.` | {{code libs/langchain_v1/langchain/agents/structured_output.py:191}} |
| `ModelCallLimitExceededError` | `Model call limits exceeded: run limit (1/1)` | {{code libs/langchain_v1/langchain/agents/middleware/model_call_limit.py:60-63}} |
| `ToolCallLimitExceededError` | `Tool call limit reached: run limit exceeded (2/1 calls).` | {{code libs/langchain_v1/langchain/agents/middleware/tool_call_limit.py:97-105}} |
| `ValueError` | `ToolErrorMiddleware requires `，后接两个处理函数的名称 | {{code libs/langchain_v1/langchain/agents/middleware/tool_error.py:112}} |
| `ValueError` | `ProviderToolSearchMiddleware requires a provider with server-side tool search, but got 'ollama'; supported providers: anthropic, openai` | {{code libs/langchain_v1/langchain/agents/middleware/provider_tool_search.py:146-151}} |
| `PIIDetectionError` | `Detected 1 instance(s) of email in text content` | {{code libs/langchain_v1/langchain/agents/middleware/_redaction.py:29-42}} |
| `ValueError` | `Number of human decisions (1) does not match number of hanging tool calls (2).` | {{code libs/langchain_v1/langchain/agents/middleware/human_in_the_loop.py:822}} |
| `ValueError` | `MCP target 'server.py' is not a valid URL.` | {{code libs/langchain_v1/langchain/mcp/adapter.py:108}} |
| `NotImplementedError`（在 `Error calling tool 'ask_legacy': ` 后作为错误 `ToolMessage` 发给模型） | `This MCP server asked for input over the legacy server-initiated elicitation path, which interrupt-based elicitation cannot answer.` | {{code libs/langchain_v1/langchain/mcp/elicitation.py:236-242}} |

`ToolStrategy` 的重试提示模板为 `Error: {error}\n Please fix your mistakes.` {{code libs/langchain_v1/langchain/agents/factory.py:128}}。智能体将其作为 `ToolMessage` 发给模型，运行随后继续。

## `langchain-core` {#s-ref-errors-langchain-core}

| 异常类 | 消息文本 | 抛出位置 |
|---|---|---|
| `ModelRefusalError`（未在采集中出现） | `Model refused to produce the requested output: I can't help with that.` | {{code libs/core/langchain_core/exceptions.py:137-154}} |
| `ValueError`（未在采集中出现） | `No generations found in stream.` | {{code libs/core/langchain_core/language_models/chat_models.py:276}} |
| `NotImplementedError` | `stream_events(version='v2') is not supported.` | {{code libs/core/langchain_core/runnables/base.py:1818}} |
| `NotImplementedError`（空文本） | 在内置假聊天模型上调用 `bind_tools` 时抛出 | {{code libs/core/langchain_core/language_models/chat_models.py:2409-2426}} |

`ModelRefusalError` 是 `ModelError` 的子类 {{code libs/core/langchain_core/exceptions.py:73}}。`ModelRefusalMiddleware` 在收到拒绝内容块时抛出它 {{code libs/langchain_v1/langchain/agents/middleware/model_refusal.py:27-30}}。

## `langgraph` {#s-ref-errors-langgraph}

| 异常类 | 消息文本 | 抛出位置 |
|---|---|---|
| `GraphRecursionError` | `Recursion limit of 10007 reached without hitting a stop condition. You can increase the limit by setting the `，后接 `recursion_limit` 和 `config key.` | {{code libs/langgraph/langgraph/pregel/main.py:3119-3126}} |
| `InvalidUpdateError` | `At key 'value': Can receive only one value per step. Use an Annotated key to handle multiple values.` | {{code libs/langgraph/langgraph/channels/last_value.py:61}} |
| `ValueError` | `Checkpointer requires one or more of the following 'configurable' keys: thread_id, checkpoint_ns, checkpoint_id` | {{code libs/langgraph/langgraph/pregel/main.py:2701-2705}} |
| `AttributeError` | `'SyncPregelLoop' object has no attribute '_put_checkpoint_fut'` | {{code libs/langgraph/langgraph/pregel/main.py:3105}} |
| `NodeTimeoutError` | `Node 'slow' exceeded its run timeout of 0.050s (elapsed: <seconds>).` | {{code libs/langgraph/langgraph/errors.py:232-275}} |
| `TypeError` | `stream_events(version='v3') / astream_events(version='v3') do not accept stream_mode;` | {{code libs/langgraph/langgraph/pregel/main.py:395-400}} |
| `UnknownInterruptError` | `Unknown or already-consumed interrupt: <id>` | {{code libs/langgraph/langgraph/pregel/_loop.py:1059}} |
| `RuntimeError` | `When there are multiple pending interrupts, you must specify the interrupt id when resuming.` | {{code libs/langgraph/langgraph/pregel/_loop.py:1068}} |
| `RuntimeError`（未在采集中出现） | `Cannot use Command(resume=...) without checkpointer` | {{code libs/langgraph/langgraph/pregel/_loop.py:1034}} |
| `KeyError` | `'checkpoint_ns'` | 实验 `T17-claims-mac` |
| `KeyError` | `'__pregel_scratchpad'`，在图外部调用 `interrupt()` 时触发（例如请求用户输入的 MCP 工具） | {{code libs/langgraph/langgraph/types.py:1030}} |
| `TypeError` | `Tool lookup returned unexpected type: <class 'str'>`（针对名为 `lookup` 的工具） | {{code libs/prebuilt/langgraph/prebuilt/tool_node.py:1486}} |

`langgraph.errors` 中的其余异常类包括 `GraphBubbleUp`、`GraphInterrupt`、`NodeInterrupt`、`ParentCommand`、`EmptyInputError`、`TaskNotFound`、`NodeCancelledError` 和 `GraphDrained` {{code libs/langgraph/langgraph/errors.py:52-210}}。`GraphBubbleUp` 是 `GraphInterrupt`、`ParentCommand` 和 `GraphDrained` 的基类。这些异常用于传递控制流并由运行时循环截获，只有当你在图外部直接调用节点函数时才会看到它们。

## 检查点与存储包 {#s-ref-errors-the-checkpoint-and-store-packages}

| 异常类 | 消息文本 | 抛出位置 |
|---|---|---|
| `InvalidNamespaceError` | `Invalid namespace label 'bob.x' found in ('users', 'bob.x'). Namespace labels cannot contain periods ('.').` | {{code libs/checkpoint/langgraph/store/base/__init__.py:1333-1334}} |
| `TypeError` | `Type is not msgpack serializable: Plain` | `ormsgpack` 编码器，见实验 `T13-serde-mac` |
| `ValueError` | `LANGGRAPH_AES_KEY environment variable is not set.` | {{code libs/checkpoint/langgraph/checkpoint/serde/encrypted.py:54-56}} |

## 来自实验的其他依赖包 {#s-ref-errors-other-packages-from-the-lab}

| 异常类 | 消息文本 | 抛出方 | 实验目录 |
|---|---|---|---|
| `MCPError` | `Connection closed` | `mcp`，当 stdio 服务器在调用中途退出时 | `T12-mcp-mac` |
| `MCPError` | `Request 'tools/call' timed out` | `mcp`，达到 `fastmcp.Client` 超时上限时 | `T12-mcp-mac` |
| `RemoteProtocolError` | `Server disconnected without sending a response.` | `httpx`，当 HTTP 服务器在调用中途退出时 | `T12-mcp-mac` |
| `MCPError` | `Elicitation not supported` | `mcp`，在协议 `2026-07-28` 下客户端未配置 elicitation 处理程序时 | `T20-mcp-edges-mac` |
| `MCPError` | `Tool 'ask_name' returned an InputRequiredResult to request client input, but the multi-round-trip result type (SEP-2322) only exists at MCP 2026-07-28; this connection negotiated '2025-11-25'.` | FastMCP 服务器，处于旧协议连接上时 | `T20-mcp-edges-mac` |
| `LangSmithConnectionError` | `Connection error caused failure to GET /datasets in LangSmith API. Please confirm your internet connection.` | `langsmith`，pytest 插件开启记录且无网络连接时 | `T19-pytest-plugin-x86` |
| `ValueError` | `log_outputs should only be called within a pytest test decorated with @pytest.mark.langsmith, and with tracing enabled (by setting the LANGSMITH_TRACING environment variable to 'true').` | `langsmith`，开启记录但测试未加标记时 | `T19-pytest-plugin-x86` |
| `ValueError`（表现为退出码 3 的 pytest `INTERNALERROR`） | `--langsmith-output not supported when env varLANGSMITH_TEST_TRACKING='false'. Please remove the'--langsmith-output' option or enable test tracking.`（这两处缺失的空格原本就在源码里） | `langsmith`，位于 {{code src/langsmith/pytest_plugin.py:311-317}} | `T19-pytest-plugin-x86` |
| `ValueError` | `log_inputs should only be called within a pytest test decorated with @pytest.mark.langsmith, and with tracing enabled (by setting the LANGSMITH_TRACING environment variable to 'true').` | `langsmith`，测试已加标记、记录已开启但 `LANGSMITH_TRACING` 未设置，位于 {{code src/langsmith/testing/_internal.py:1166-1168}} | `T21-langsmith-account-mac` |
| `LangSmithConflictError`（来自 HTTP 409） | `Nothing to commit: prompt has not changed since latest commit` | 托管 API，调用 `push_prompt` 提交未改动的提示词时 | `T21-langsmith-account-mac` |
| `LangSmithNotFoundError`（来自 HTTP 404） | `Commit not found` | 托管 API，调用 `pull_prompt` 拉取不存在的标签时 | `T21-langsmith-account-mac` |
| `LangSmithNotFoundError` | `Project healthy-coast-30 not found` | `langsmith`，读取 `evaluate(upload_results=False)` 返回的 `experiment_name` 时 | `T21-langsmith-account-mac` |
| CLI 错误（退出码 2） | `Error: Docker not installed or not running` | `langgraph-cli` 0.4.43，在没有 Docker 守护进程时执行 `langgraph up`，发生于任何密钥检查之前 | `T21-langsmith-account-mac` |
| HTTP 409 | `Thread is already running a task. Wait for it to finish or choose a different multitask strategy.` | `langgraph-api` 0.18.0，并发策略为 `reject` 时 | `T15-agent-server-x86` |
| `ValueError` | `License verification failed. Please ensure proper configuration:` | `langgraph-api` 0.18.0，执行 `langgraph up` 时 | `T15-agent-server-x86` |

## 警告 {#s-ref-errors-warnings}

| 类别 | 消息文本 | 发出位置 |
|---|---|---|
| `LangChainBetaWarning` | 模块名 `langchain.mcp`，后接 `is in beta. It is actively being worked on, so the API may change.` | {{code libs/langchain_v1/langchain/mcp/__init__.py:25-29}} |
| `LangChainBetaWarning` | `The middleware `，后接 `ModelRouterMiddleware` 和 `is in beta.` | {{code libs/core/langchain_core/_api/beta_decorator.py:252}} |
| `LangChainBetaWarning` | `The v3 streaming protocol on Pregel is experimental.` | {{code libs/langgraph/langgraph/pregel/main.py:3617}} |
| `LangGraphDeprecatedSinceV10` | 参数名 `checkpoint_during`，后接 `is deprecated and will be removed. Please use`、参数名 `durability` 和 `instead.` | {{code libs/langgraph/langgraph/pregel/main.py:2837-2840}} |
| `LangGraphDeprecatedSinceV10` | `NodeInterrupt is deprecated. Please use `，后接 `langgraph.types.interrupt` 和 `instead.` | {{code libs/langgraph/langgraph/errors.py:113-121}} |
| `LangGraphDeprecatedSinceV10` | `Importing Send from langgraph.constants is deprecated.` | {{code libs/langgraph/langgraph/constants.py:37}} |
| `LangGraphDeprecatedSinceV11` | `Accessing GraphOutput via`，后接 `result[key]` 和 `is deprecated.` | 采集文件 `24-stream-v2.txt` |
| `UserWarning`（来自 `warnings.warn`） | 参数名 `durability`，后接 `has no effect when no checkpointer is present.` | {{code libs/langgraph/langgraph/pregel/main.py:2929-2932}} |
| 日志警告 | `Deserializing unregistered type __main__.Color from checkpoint. This will be blocked in a future version.` | {{code libs/checkpoint/langgraph/checkpoint/serde/jsonplus.py:600}} |
| `LangSmithBetaWarning` | `'upload_results' parameter is in beta.` | {{code src/langsmith/evaluation/_runner.py:402}} |
| `LangSmithDeprecationWarning` | `list_runs() is deprecated and will be removed after Jan 31, 2027.`，后接新调用方法的名称 | {{code src/langsmith/client.py:4219}} |
| `UserWarning` | `Pydantic serializer warnings:`，后接针对 `context` 字段的 `PydanticSerializationUnexpectedValue` | `pydantic`，向未设置 `context_schema` 的智能体传入 `context` 字典时 |

Sources: capture/out/01-init-chat-model.txt, capture/out/04-tool-errors.txt, capture/out/08-structured-errors.txt, capture/out/09-middleware-order.txt, capture/out/11-mw-call-limits.txt, capture/out/13-mw-fallback-refusal.txt, capture/out/14-mw-pii.txt, capture/out/15-mw-hitl-batched.txt, capture/out/18-mw-selection-emulation.txt, capture/out/20-mw-decisions.txt, capture/out/24-stream-v2.txt, capture/out/25-stream-events-v3.txt, libs/core/langchain_core/language_models/fake_chat_models.py at langchain==1.5.0, capture/out/28-checkpoint-memory.txt, capture/out/31-durability.txt, capture/out/33-store.txt, capture/out/34-stategraph-reducers-send-command.txt, capture/out/37-error-handler-timeout.txt, capture/out/38-recursion-limit.txt, capture/out/40-mcp.txt, capture/out/42-langsmith.txt; capture/lab/T06-structured-output-mac/03-ollama-seq-n10.jsonl, capture/lab/T07-approvals-x86/01-cases.jsonl, capture/lab/T08-parallel-tools-mac/02-idless-and-dupnames.jsonl, capture/lab/T12-mcp-mac/01-langchain-mcp.jsonl, capture/lab/T13-serde-mac/03-round-trip.jsonl, capture/lab/T13-serde-mac/04-round-trip-log.txt, capture/lab/T14-stores-mac/01-memory-sqlite.jsonl, capture/lab/T15-agent-server-x86/04-double-texting.jsonl, capture/lab/T15-agent-server-x86/10-up-license-excerpt.txt, capture/lab/T17-claims-mac/02-replay-and-fork.jsonl, capture/lab/T19-pytest-plugin-x86/02-off-noenv-output-rep1-stdout.txt, capture/lab/T19-pytest-plugin-x86/02-on-noenv-refuse-rep1-stdout.txt, capture/lab/T20-mcp-edges-mac/01-mcp-edges.jsonl, capture/lab/T21-langsmith-account-mac/04-e3-on-rep1-stdout.txt, capture/lab/T21-langsmith-account-mac/04-e3-inspect-stdout.txt, capture/lab/T21-langsmith-account-mac/05-e4-hub.json, capture/lab/T21-langsmith-account-mac/06-e2-false.json, capture/lab/T21-langsmith-account-mac/07-e5-up.txt; the code files named in each row, at langchain==1.5.0, langchain-core 1.8.0, langgraph 1.2.22, and langsmith 0.14.17.
