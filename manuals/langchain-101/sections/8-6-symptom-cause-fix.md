# 症状、原因与修复

> 本手册里的每条报错信息，只要知道是哪一层抛出的就能直指原因，还有少数故障根本不报错，需要按症状查表。

凌晨两点，一次运行抛出一条你从未见过的报错而失败。报错里出现五个包中某一个的类名，堆栈一路穿过并非你写的 LangGraph 源码。你需要快速找到原因、修复办法，以及讲解它的章节。

读完本节后，你能查到技术栈任意一层抛出的报错信息。你能找到它的原因、修复办法以及对应的讲解章节。

## 如何查阅下表 {#s-symptom-cause-fix-how-to-read-the-tables}

下方每条消息都直接复制自捕获文件或实验记录，与固定版本下技术栈打印的原文一致。标注“不在捕获文件中”的行来自源码。较长的消息只保留到第一个句子或分句。按异常类名或消息开头的几个词检索表格即可。尖括号中的文本（如 `<seconds>`）是捕获套件做的脱敏掩码。

最后一张表列出完全不抛异常的故障。它们的表现形式是结果不对、退出缓慢，或某个不该执行的工具被执行了。

## 模型与工具 {#s-symptom-cause-fix-models-and-tools}

| 报错消息 | 原因 | 修复方法 | 所在章节 |
|---|---|---|---|
| `ValueError: Unable to infer model provider for model='qwen3:4b'. Please specify 'model_provider' directly.` | 模型字符串缺少 `init_chat_model` 能推断出的提供商前缀 | 写成 `ollama:qwen3:4b`，或显式传入 `model_provider` | [3.2](#s-init-chat-model-and-model-profiles) |
| `pydantic_core._pydantic_core.ValidationError: 1 validation error for lookup_order` | 在 agent 之外直接调用带有 `ToolRuntime` 参数的工具 | 通过 agent 调用它，或单独测试工具底层的普通函数 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| `Error: subtract is not a valid tool, try one of [add].` | 模型请求了一个 agent 并不具备的工具 | 无需处理。agent 会把这段文本作为 `ToolMessage` 发回给模型 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| `ValueError: ToolErrorMiddleware requires`，随后在代码标记中给出 `on_error` 与 `aon_error` | 构建 `ToolErrorMiddleware` 时没有提供处理函数 | 传入 `on_error`，异步工具传入 `aon_error` | [3.4](#s-tools-toolruntime-and-tool-errors) |

## Agent 与中间件 {#s-symptom-cause-fix-agents-and-middleware}

| 报错消息 | 原因 | 修复方法 | 所在章节 |
|---|---|---|---|
| `AssertionError: Please remove duplicate middleware instances.` | 中间件列表中放入了同一个中间件类的两个实例 | 只保留一个，或为各自的类设置独立的 `name` | [4.5](#s-middleware-hooks-and-their-order) |
| `StructuredOutputValidationError: Failed to parse structured output for tool 'Answer': Failed to parse data to Answer: 1 validation error for Answer` | `ToolStrategy` 设为 `handle_errors=False`，且模型回复未通过 schema 校验 | 保持 `handle_errors` 开启，或在自有代码中处理该异常 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) |
| `StructuredOutputValidationError: Failed to parse structured output for tool 'Answer': Native structured output expected valid JSON for Answer, but parsing failed` | 使用 `ProviderStrategy` 但模型回复了纯文本。该策略不会重试。在 Ollama 搭配工具时，首次调用就会这样失败 | 在 Ollama 搭配工具时，关闭 `response_format`，改在运行结束后单独做一次 `with_structured_output` 调用。在 Claude 上，`ProviderStrategy` 在 39 项任务中全部 39 次成功返回对象 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy)、[4.3](#s-structured-output-which-strategy-on-which-provider) |
| `Error: Model incorrectly returned multiple structured responses (Answer, Refusal) when only one is expected.` | 单次模型回复中包含两次结构化调用，该错误已发回给模型 | 无需处理。下一次模型调用通常就会只返回一次 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) |
| `ValueError: Unsupported schema type: <class 'typing._UnionGenericAlias'>.` | `ProviderStrategy` 传入了 `Union` schema，在构建 agent 时即抛出 | 联合类型改用 `ToolStrategy` | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) |
| `ModelCallLimitExceededError: Model call limits exceeded: run limit (1/1)` | `ModelCallLimitMiddleware` 设为 `exit_behavior="error"` | 提高上限，或改用 `exit_behavior="end"` 结束运行 | [4.6](#s-the-built-in-middleware) |
| `ToolCallLimitExceededError: Tool call limit reached: run limit exceeded (2/1 calls).` | `ToolCallLimitMiddleware` 设为 `exit_behavior="error"` | 提高上限，或改用 `continue` 或 `end` | [4.6](#s-the-built-in-middleware) |
| `ValueError: ProviderToolSearchMiddleware requires a provider with server-side tool search, but got 'ollama'; supported providers: anthropic, openai` | 所选模型来自不支持服务端工具搜索的提供商 | 换用 Anthropic 或 OpenAI 模型，或移除该中间件 | [4.6](#s-the-built-in-middleware) |
| `ConnectionError: third is down`，不在捕获文件中 | 使用了 `ModelFallbackMiddleware` 且备选链上每个模型都失败。运行抛出最后一个异常 | 在另一家提供商上增加备用模型，并查看日志中更早的报错 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| `ModelRefusalError: Model refused to produce the requested output: I can't help with that.`，不在捕获文件中 | 模型返回拒答块，且 `ModelRefusalMiddleware` 配置为抛出异常 | 修改请求，或让该中间件切换到备用模型 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| `PIIDetectionError: Detected 1 instance(s) of email in text content` | `PIIMiddleware` 使用了 `block` 策略 | 如果运行需要继续，改用 `redact`、`mask` 或 `hash` | [4.8](#s-guardrails-pii-and-the-decision-middleware-beta) |

## 流式输出与记忆 {#s-symptom-cause-fix-streaming-and-memory}

| 报错消息 | 原因 | 修复方法 | 所在章节 |
|---|---|---|---|
| `TypeError: stream_events(version='v3') / astream_events(version='v3') do not accept stream_mode;` | 向 v3 传入了 `stream_mode`，而 v3 会自行构建流模式 | 去掉 `stream_mode`，直接读取 v3 流的投影事件 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| `NotImplementedError: stream_events(version='v2') is not supported.` | 用同步版 `stream_events` 配合 v2 版本 | v1 和 v2 改用 `astream_events`，或升级到 v3 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| `ValueError: No generations found in stream.`，不在捕获文件中 | 在带流式输出的 `create_agent` 下使用了内置假聊天模型 | 改用真实模型测试，或使用实现了 `bind_tools` 且支持流式工具调用的自定义假模型 {{code libs/core/langchain_core/language_models/fake_chat_models.py}} | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| `ValueError: Checkpointer requires one or more of the following 'configurable' keys: thread_id, checkpoint_ns, checkpoint_id` | 在带 checkpointer 的图上运行却没有传 `thread_id` | 传入 `{"configurable": {"thread_id": ...}}` | [5.2](#s-checkpointers-and-threads) |
| `AttributeError: 'SyncPregelLoop' object has no attribute '_put_checkpoint_fut'` | 在没有 checkpointer 的图上设置 `durability="sync"`，对应 issue #9267 | 添加 checkpointer，或保持 `durability` 为默认值 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| `InvalidNamespaceError: Invalid namespace label 'bob.x' found in ('users', 'bob.x'). Namespace labels cannot contain periods ('.').` | 存储命名空间标签中含有点号 | 在将 id 用作标签前拒绝或替换点号 | [5.4](#s-stores-and-long-term-memory) |
| `TypeError: Type is not msgpack serializable: Plain` | 状态中放入了普通自定义类的实例 | 改用 dataclass、Pydantic 模型或字典 | [5.6](#s-serialization-of-state-and-what-does-not-round-trip) |
| `Deserializing unregistered type __main__.Color from checkpoint. This will be blocked in a future version.` | 检查点里存了自定义枚举或类，但没有登记在 `allowed_msgpack_modules` 中 | 把该模块与类名列入 `allowed_msgpack_modules` | [5.6](#s-serialization-of-state-and-what-does-not-round-trip) |

## 图、中断与上限 {#s-symptom-cause-fix-graphs-interrupts-and-limits}

| 报错消息 | 原因 | 修复方法 | 所在章节 |
|---|---|---|---|
| `InvalidUpdateError: At key 'value': Can receive only one value per step. Use an Annotated key to handle multiple values.` | 两个节点在同一步里写入同一个键，且该键没有 reducer。带有 checkpointer 时两条写入均已落盘，导致 `get_state`、`invoke(None)` 以及该线程后续每一轮都抛出同一错误，对应 issue #9712 | 用 `Annotated` 为该键加上 reducer 并部署，再用 `invoke(None)` 恢复。线程会直接基于已保存的写入跑完，不重跑任何节点。`update_state` 也能让线程恢复可读，但旧图在下次运行时仍会再次报错 | [6.1](#s-stategraph-state-and-reducers)、[2.2](#s-channels-and-colliding-writes) |
| `UnknownInterruptError: Unknown or already-consumed interrupt: <id>` | 通过内部键 `__pregel_strict_resume` 开启了严格恢复，并对同一中断重复给出了答复 | 用 `get_state` 读取待处理中断，仅答复这些中断 | [6.4](#s-interrupt-and-resume) |
| `RuntimeError: When there are multiple pending interrupts, you must specify the interrupt id when resuming.` | 存在多个待处理中断时传入了普通的单一恢复值 | 传入从每个中断 id 到其答复的映射来恢复 | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| `ValueError: Number of human decisions (1) does not match number of hanging tool calls (2).` | 批量审核模式下，给出的决策数少于挂起的工具调用数 | 按顺序为每一次调用发送一条决策 | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| `KeyError: 'checkpoint_ns'` | 调用 `update_state` 时传入的配置只包含 `thread_id` 和 `checkpoint_id` | 传入历史记录里 `StateSnapshot` 的完整配置 | [6.6](#s-time-travel-replay-update-state-and-forks) |
| `NodeTimeoutError: Node 'slow' exceeded its run timeout of 0.050s (elapsed: <seconds>).` | 异步节点运行超过了它的 `timeout` | 调高超时，或通过 `error_handler` 处理该错误 | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |
| `GraphRecursionError: Recursion limit of 10007 reached without hitting a stop condition.` | 存在没有退出条件的循环，或运行所需步数超过了上限 | 修复退出条件，或传入 `recursion_limit` | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |

## 集成组件与服务器 {#s-symptom-cause-fix-integrations-and-the-server}

| 报错消息 | 原因 | 修复方法 | 所在章节 |
|---|---|---|---|
| `ValueError: MCP target 'server.py' is not a valid URL.` | 传入的字符串目标不是合法的 `http` 或 `https` URL | 启动 stdio 服务器时显式传入 `Path('server.py')` | [7.3](#s-mcp-with-langchain-mcp) |
| `MCPError: Connection closed` | stdio 服务器在调用中途退出，运行抛出异常 | 只有当工具幂等时才重试运行，不幂等时先核对外部结果。下次调用会重新拉起服务器 | [7.3](#s-mcp-with-langchain-mcp) |
| `RemoteProtocolError: Server disconnected without sending a response.` | HTTP 服务器在调用中途退出 | 重启服务器，随后仅在工具幂等时重试运行。不幂等时先核对外部结果 | [7.3](#s-mcp-with-langchain-mcp) |
| `MCPError: Request 'tools/call' timed out` | `fastmcp.Client` 的超时时间短于工具执行时间 | 调高客户端的超时时间。适配器自身没有独立的超时配置 | [7.3](#s-mcp-with-langchain-mcp) |
| `Thread is already running a task. Wait for it to finish or choose a different multitask strategy.` | Agent Server 使用 `reject` 策略时，向正忙的线程发起了第二次运行，状态码为 HTTP 409 | 稍后重试，或改用 `enqueue` 创建运行 | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| `ValueError: License verification failed. Please ensure proper configuration:` | 运行 `langgraph up` 时既没有设置 `LANGSMITH_API_KEY` 也没有设置 `LANGGRAPH_CLOUD_LICENSE_KEY` | 设置二者之一，或改用 `langgraph dev` | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |

## 不报错的静默故障 {#s-symptom-cause-fix-failures-with-no-error}

| 症状 | 原因 | 修复方法 | 所在章节 |
|---|---|---|---|
| 经编辑或跳转后，执行了审核员并未批准的工具 | 批量审核模式下，编辑操作可以切换工具名，跳转中间件则会跳过审核 | 设置 `interrupt_mode="per_call"` | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| 崩溃并恢复后，同一副作用执行了两次 | 崩溃发生在工具执行完成之后、其写入或检查点落盘之前。`durability="sync"` 覆盖不到刚返回的任务 | 按业务语义（例如线程加订单 id）设定幂等键并先查记录。`tool_call_id` 和 `checkpoint_ns` 作为键仅在 `sync` 和 `async` 模式下有效 | [5.3](#s-durability-modes-and-a-crash-between-two-steps)、[2.3](#s-the-checkpoint-write-path-and-durability) |
| 未发生崩溃却单次请求扣款两次，或带键恢复后又多扣两次 | 模型在单次回复里发起了两次相同的工具调用 | 扣款前先在自有记录中核对订单，因为按 `tool_call_id` 做键会放行第二次调用 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| 收到警告称没有 checkpointer 时 `durability` 不生效 | 给未配 checkpointer 的图传了 `durability` 模式 | 添加 checkpointer，或去掉该参数 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| 针对 `context` 字段出现 `PydanticSerializationUnexpectedValue` 警告 | 向未声明 `context_schema` 的 agent 传入了 `context` 字典 | 为 agent 声明 `context_schema` | [5.4](#s-stores-and-long-term-memory) |
| 元组集合或时区信息从检查点读回后发生了变化 | 序列化器不会原样重建这些类型 | 改存列表、字典以及带时区名称的 UTC 时间 | [5.6](#s-serialization-of-state-and-what-does-not-round-trip) |
| `list_namespaces` 返回了所有用户的命名空间 | 使用了由用户 id `*` 拼出的前缀 | 拒绝用户 id 中出现 `*` | [5.4](#s-stores-and-long-term-memory) |
| 深度 agent 从不调用 `write_todos` 做规划 | Deep Agents 0.7 不再默认包含 `TodoListMiddleware` | 在 `middleware` 中显式传入 `TodoListMiddleware()` | [7.4](#s-deep-agents-0-7) |
| 开启追踪的脚本退出时长时间卡住，或一直不退出 | LangSmith 端点宕机或报错，进程在退出时等待追踪上传完成 | 调用 `wait_for_all_tracers()`，并为任务设置超时 | [7.6](#s-langsmith-tracing) |
| 包裹在 `tracing_context(enabled="local")` 里的 agent 运行依然发往了 LangSmith | LangChain 代码把 `"local"` 当作开启追踪处理 | 在 LangChain 代码外改用 `tracing_context(enabled=False)` | [7.6](#s-langsmith-tracing) |
| worker 崩溃后退款行已写入，但同一审批重新变成待处理 | 恢复映射只存在于运行配置中，在 `tools` 任务内崩溃会丢失本次决策 | 按检查点中保存的内容为工具做幂等键，使第二次批准变成重放 | [9.3](#s-approvals-and-the-idempotency-key) |
| 查询超时后，模型反而告诉客户订单不存在 | 模型没有遵守工具返回的错误提示 | 在评估集中测试模型对各类故障的回复，并选用能通过测试的模型 | [9.5](#s-timeouts-retries-backup-model-and-shutdown) |
| 高负载服务的客户端收到 `ReadTimeout`，而服务端运行仍在继续 | 运行在模型服务器排队期间，流没有发送任何字节 | 断流后读取线程状态，并增加模型端容量 | [9.7](#s-workers-the-advisory-lock-and-cost) |
| 虽然 deny 规则覆盖了 `/**`，agent 依然读取了 `.env` 或删掉了点文件 | Deep Agents 调用 `wcmatch` 时未开 `DOTGLOB`，`*` 和 `**` 会跳过点号开头的名称 | 在最前面拒绝 `/**/.*` 和 `/**/.*/**`，并同时允许 `/workspace` 与 `/workspace/**` | [8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) |
| 深度 agent 把另一名用户的文件内容告诉了当前用户 | `StoreBackend` 使用了常量命名空间工厂（如 `("memories",)`） | 从运行上下文读取用户 id 来构建命名空间 | [5.4](#s-stores-and-long-term-memory) |
| 模型声称已发邮件，但实际上没有发出任何邮件 | 在审批等待期间输入了新消息，Agent Chat UI 用占位工具结果关闭了该审批 | 让工具自身具备安全性，并在审批挂起时禁用输入框 | [8.2](#s-agent-chat-ui-in-front-of-langgraph-dev) |
| 20 个各耗时 2 s、不调用模型的图后台运行共花了 41.0 s | `langgraph dev` 默认每个 worker 只跑 1 个作业 | 启动时加上 `--n-jobs-per-worker 10`，同项测试只需 5.1 s | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |

```takeaways
- 按异常类名或报错开头的几个词检索这些表格。
- 动手改 agent 之前，先确认是哪一个包抛出的错误。
- 结果不对却没有任何报错时，直接查最后一张静默故障表。
- 运行对应章节的捕获套件场景，就能在自己机器上复现同样的报错消息。
```

Sources: capture/out/01-init-chat-model.txt, capture/out/03-tools.txt, capture/out/04-tool-errors.txt, capture/out/08-structured-errors.txt, capture/out/09-middleware-order.txt, capture/out/11-mw-call-limits.txt, capture/out/13-mw-fallback-refusal.txt, capture/out/14-mw-pii.txt, capture/out/18-mw-selection-emulation.txt, capture/out/25-stream-events-v3.txt, libs/core/langchain_core/language_models/fake_chat_models.py at langchain==1.5.0, capture/out/28-checkpoint-memory.txt, capture/out/31-durability.txt, capture/out/33-store.txt, capture/out/34-stategraph-reducers-send-command.txt, capture/lab/internals/02-channels/trace.txt, capture/lab/internals/02-channels/repair.txt, capture/lab/T02-crash-resume-x86/10-summary.txt, capture/lab/failure-drill-x86/drill-run1.log, capture/out/37-error-handler-timeout.txt, capture/out/38-recursion-limit.txt, capture/out/40-mcp.txt; capture/lab/summary/structured-output-mac.json, capture/lab/T06-structured-output-mac/03-ollama-seq-n10.jsonl, capture/lab/T14-stores-mac/01-memory-sqlite.jsonl, capture/lab/T13-serde-mac/03-round-trip.jsonl, capture/lab/T13-serde-mac/04-round-trip-log.txt, capture/lab/summary/approvals-x86.json, capture/lab/T17-claims-mac/02-replay-and-fork.jsonl, capture/lab/summary/mcp-mac.json, capture/lab/T15-agent-server-x86/04-double-texting.jsonl, capture/lab/T15-agent-server-x86/10-up-license-excerpt.txt, capture/lab/summary/tracing-mac-real.json, capture/lab/summary/agent-server-x86.json; the sections linked in each row; capture/lab/chat-ui-mac/summary/extracts.json, capture/lab/summary/permissions-mac.json, capture/lab/summary/store-namespace-mac.json.
