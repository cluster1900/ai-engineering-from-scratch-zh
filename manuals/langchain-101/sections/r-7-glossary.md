# 术语表

> 下文每个术语在本手册中都有唯一明确的定义，若某个术语在两节中用于两种语境，则会并列列出并标明各自语境。

所有释义均出自固定版本源码、文档提交 `04d4d4a` 以及各章节正文中的定义。代码字体中的术语是你在代码里输入或在输出里看到的字面名称。

| 术语 | 在本手册中的含义 | 详见章节 |
|---|---|---|
| 咨询锁（Advisory lock） | Postgres 中针对业务代码自定义数字的锁，由数据库会话持有，并在会话结束时释放。 | [9.7](#s-workers-the-advisory-lock-and-cost) |
| `add_messages` | 消息列表的归约器：追加带有新 id 的消息，替换同 id 消息，并删除 `RemoveMessage` 指定的消息。 | [6.1](#s-stategraph-state-and-reducers) |
| Agent Server | LangSmith 提供的服务器，通过包含助手、线程和运行的 HTTP API 来执行已编译图，对应包为 `langgraph-api`。 | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| `AgentState` | 每个智能体的状态类型，包含 `messages`、`jump_to` 和 `structured_response` 三个键。 | [4.1](#s-create-agent-and-the-graph-it-builds) |
| `AutoModeMiddleware` | 询问决策模型某次工具调用是否存在风险的中间件，风险概率达到 0.5 及以上时拦截调用。 | [4.8](#s-guardrails-pii-and-the-decision-middleware-beta) |
| 批量模式（Batched mode） | 默认的 `interrupt_mode`：单次中断汇总同一条模型消息中所有被暂停的调用，单次恢复按顺序统一答复。 | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| 内置中间件（Built-in middleware） | `langchain` 从 `langchain.agents.middleware` 导出的中间件类，在固定版本下共有 19 个。 | [4.6](#s-the-built-in-middleware) |
| 采集套件（Capture kit） | 位于 `capture/` 中的程序，在单个 Python 进程内离线驱动整个技术栈，并将观察结果写入 `capture/out/`。 | [如何阅读本手册](#s-front) |
| 通道版本（Channel version） | 运行时循环在检查点中为每个通道记录的版本号，在某个超级步中发生变化的通道会获得新版本号。 | [2.1](#s-the-superstep-loop-plan-execute-update) |
| 检查器（Checker） | 基准测试中根据工具实际改动来判定通过与否的函数，会检查执行的查询、数据库、文件和笔记存储。 | [基准测试方法](#s-ref-the-bench-method) |
| 检查点（Checkpoint） | 单个线程在某一步之后保存的状态快照，包含步号、下一批待执行节点以及上一个检查点的 id。 | [1.3](#s-one-create-agent-run) |
| 检查点元组（Checkpoint tuple） | 检查点器为单个检查点返回的结构，包含 `config`、`metadata`、检查点本体、父配置和待写入项。 | [5.2](#s-checkpointers-and-threads) |
| 检查点器（Checkpointer） | 在每一步结束后保存图状态，并在下次运行启动时加载最新检查点的对象。 | [5.2](#s-checkpointers-and-threads) |
| 消息块（Chunk，消息） | 模型流式返回的消息片段，例如 `AIMessageChunk`，可通过 `+` 拼接成完整消息。 | [3.3](#s-messages-and-content-blocks) |
| 流块（Chunk，流） | `stream` 产出的单个条目，其结构取决于流式模式、模式数量和流版本。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| `Command` | 节点返回的复合指令，用于在同一步中更新状态并指定下一跳节点，包含 `update`、`goto`、`graph` 和 `resume` 字段。 | [6.2](#s-edges-send-and-command) |
| 条件边（Conditional edge） | 带路由函数的边：在源节点执行完后读取状态，返回下一个节点、节点列表或 `END`。 | [6.2](#s-edges-send-and-command) |
| 内容块（Content block） | 消息中的一个类型化组成部分，是带有 `type`（如 `text`、`reasoning`、`image`、`file` 或 `tool_call`）的字典。 | [3.3](#s-messages-and-content-blocks) |
| 上下文工程（Context engineering） | 决定每次调用发给模型哪些内容的过程，涵盖消息历史、可用工具和指令文本。 | [5.5](#s-context-engineering-and-summarization) |
| 上下文窗口（Context window） | 模型在单次调用中能接受的最大 token 总数，输入和输出合计在内。 | [5.5](#s-context-engineering-and-summarization) |
| `create_agent` | `langchain.agents` 中的工厂函数，将模型、工具、提示词和中间件组装为 `CompiledStateGraph`。 | [4.1](#s-create-agent-and-the-graph-it-builds) |
| 决定（Decision） | 对单次被暂停工具调用的审批答复，其 `type` 可为 `approve`、`edit`、`reject` 或 `respond`。 | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| 决策模型（Decision model） | `langchain-core` 1.8.0 新增的 `langchain_core.decisions.BaseDecisionModel`，用于回答类型化决策问题。 | [4.8](#s-guardrails-pii-and-the-decision-middleware-beta) |
| 深度智能体（Deep agent） | 由 `deepagents` 中的 `create_deep_agent` 构建的智能体，本质是在你自己的中间件外层再包一层固定中间件栈的 `create_agent` 图。 | [7.4](#s-deep-agents-0-7) |
| Deep Agents | 位于 `deepagents` 包中的脚手架项目，为智能体补充文件工具、子智能体和摘要能力。 | [1.1](#s-langchain-langgraph-langsmith-and-deep-agents) |
| `default_retry_on` | 两个重试中间件的默认 `retry_on` 策略：重试除 `is_retryable` 为假的 `ModelError` 之外的所有 `Exception`。 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| 投递延迟（Delivery delay） | 在同一时钟下，从模型服务器发出一个 token 到你的循环收到该 token 之间的耗时。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| `DeltaChannel` | `langgraph.channels.delta` 中的测试版通道类型，每步仅保存新增写入，默认每 100 次更新（`snapshot_frequency`）或每 5,000 步保存一次完整快照。 | [5.5](#s-context-engineering-and-summarization) |
| 干扰工具（Distractor tool） | 任务并不需要、但拥有逼真名称和描述的工具，基准测试中共有 95 个干扰工具。 | [4.4](#s-many-tools-and-the-tool-selector) |
| 分发包（Distribution） | `pip` 使用的包名，例如 `langchain-core`；对应的 Python 导入名会将 `-` 替换为 `_`。 | [3.1](#s-install-and-the-package-map) |
| 双重输入（Double texting） | 当同一线程上的前一次运行尚未结束时，又向该线程发起第二次运行。 | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| 持久化模式（Durability mode） | `invoke` 和 `stream` 的 `durability` 参数，取值为 `sync`、`async` 或 `exit`，决定检查点何时落盘。 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| 嵌入模型（Embedding model） | 提供 `embed_query` 和 `embed_documents` 方法、可将文本转为数值向量的对象。 | [7.1](#s-embeddings-splitters-vector-stores-and-retrievers) |
| 入口点（Entrypoint） | 用 `@entrypoint` 装饰的函数，LangGraph 会将其作为单节点图运行。 | [6.3](#s-the-functional-api-entrypoint-and-task) |
| `entrypoint.final` | 入口点函数的专用返回值包装，用于把返回给调用方的结果与保存到线程状态的数据分开。 | [6.3](#s-the-functional-api-entrypoint-and-task) |
| 错误处理器（Error handler） | 节点最后一次重试仍失败后调用的函数，接收当前状态与 `NodeError`，返回状态更新或 `Command`。 | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |
| 评测（Eval） | 针对运行中的服务执行一段预设脚本对话，并对工具调用、数据库行和线程状态做断言。 | [9.6](#s-evals-that-check-state) |
| 评估器（Evaluator） | 为实验中单条样本打分的函数，返回包含 `key` 和 `score` 的字典。 | [7.7](#s-evaluation-with-langsmith) |
| 样本（Example） | 一组输入及其参考输出，类型为 `langsmith.schemas.Example`。 | [7.7](#s-evaluation-with-langsmith) |
| 实验（Experiment） | 在一组样本上执行的一次 `evaluate` 调用。 | [7.7](#s-evaluation-with-langsmith) |
| 提取调用（Extraction call） | 智能体运行结束后额外发起的一次 `with_structured_output` 调用，阅读原始问题和最终回复并返回目标 schema。 | [4.3](#s-structured-output-which-strategy-on-which-provider) |
| 失败类别（Failure category） | 基准测试任务失败时首个命中的归因标签，例如 `wrong_tool`、`wrong_args` 或 `wrong_final_state`。 | [基准测试方法](#s-ref-the-bench-method) |
| 故障演练（Failure drill） | 在可随时丢弃的机器上刻意触发各种已知故障并打印现场现象的脚本。 | [8.7](#s-a-failure-drill) |
| `FilesystemBackend` | 将深度智能体的文件工具映射到磁盘真实目录、而非保存在智能体状态中的后端。 | [7.4](#s-deep-agents-0-7) |
| 分叉（Fork） | 以某个历史检查点为父节点生成的新检查点，从它出发的运行会在旧历史旁形成新分支。 | [6.6](#s-time-travel-replay-update-state-and-forks) |
| 框架耗时（Framework time） | 任务总挂钟耗时减去模型调用耗时和工具函数执行耗时后剩余的时间。 | [1.2](#s-do-you-need-langchain)、[2.6](#s-checkpoint-growth-and-the-cost-of-a-superstep) |
| `GraphRunStream` | `stream_events(..., version="v3")` 返回的对象，同时提供原始事件流和 `messages` 等类型化视图。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| 护栏（Guardrail） | 位于智能体内部的检查逻辑，用于改写、拦截或中止请求、回复或工具调用。 | [4.8](#s-guardrails-pii-and-the-decision-middleware-beta) |
| `handle_errors` | `ToolStrategy` 的参数，用于控制解析出错后的重试行为；默认为 `True`，表示对所有解析错误都重试。 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) |
| `HumanInTheLoopMiddleware` | 当模型请求调用位于 `interrupt_on` 映射中的工具时暂停智能体并等待人工决定的中间件。 | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| 幂等键（Idempotency key） | 用于唯一标识某次副作用的值，使副作用在执行前能判断是否已发生并跳过重复执行。 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| 幂等工具（Idempotent tool） | 用相同参数调用两次时返回相同结果并产生相同副作用的工具。 | [9.5](#s-timeouts-retries-backup-model-and-shutdown) |
| 中断（Interrupt） | 在节点内部调用 `interrupt(value)`：暂停当前运行、保存检查点并将 `value` 交给调用方。 | [6.4](#s-interrupt-and-resume) |
| 条目（Item） | 存储中的单个值对象，带有命名空间、键、创建时间和更新时间。 | [5.4](#s-stores-and-long-term-memory) |
| 单工作进程并发作业数（Jobs per worker） | Agent Server 中单个队列工作进程同时执行的运行数量。 | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| `jump_to` | 节点钩子返回的状态键，用于将执行流跳转到 `model`、`tools` 或 `end`。 | [4.5](#s-middleware-hooks-and-their-order) |
| 实验记录（Lab recording） | 在我们的一台机器上针对真实模型或真实数据库执行的运行，原始文件保存在 `capture/lab/` 中。 | [本手册的编写方式](#s-ref-how-this-manual-was-made) |
| LangChain | 智能体框架，包含 `langchain` 和 `langchain-core` 两个核心包。 | [1.1](#s-langchain-langgraph-langsmith-and-deep-agents) |
| LangGraph | 将智能体作为节点图执行的运行时，位于 `langgraph` 包中。 | [1.1](#s-langchain-langgraph-langsmith-and-deep-agents) |
| LangSmith | 提供追踪、评测、提示词管理和部署的托管平台及其客户端包 `langsmith`。 | [1.1](#s-langchain-langgraph-langsmith-and-deep-agents) |
| `max_concurrency` | 运行配置中的键，用于限制单个步骤中同时并发执行的任务数量。 | [4.1](#s-create-agent-and-the-graph-it-builds) |
| MCP 适配器（MCP adapter） | `langchain.mcp` 中的 `MCPAdapter` 类，通过 FastMCP 连接 MCP 服务器并将其工具包装为 LangChain 工具。 | [7.3](#s-mcp-with-langchain-mcp) |
| MCP 工具错误（MCP tool error） | 将 `isError` 设为真的工具结果；当工具抛出异常时，FastMCP 服务器会返回该结果。 | [7.3](#s-mcp-with-langchain-mcp) |
| 消息（Message） | 对话中的一条记录，包含类型、`content` 和可选的 `id`。 | [3.3](#s-messages-and-content-blocks) |
| 中间件（Middleware） | `AgentMiddleware` 子类的实例，`create_agent` 会在智能体循环的固定节点上调用它。 | [4.5](#s-middleware-hooks-and-their-order) |
| 模型画像（Model profile） | 挂载在 `model.profile` 上的字典，记录单个模型的容量限制与特性支持。 | [3.2](#s-init-chat-model-and-model-profiles) |
| 模型字符串（Model string） | `init_chat_model` 和 `create_agent` 接受的文本形式模型标识，例如 `openai:gpt-4.1`。 | [3.2](#s-init-chat-model-and-model-profiles) |
| `ModelFallbackMiddleware` | 当模型调用抛出异常时，依次尝试列表中下一个模型的中间件。 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| 命名空间（Namespace，存储） | 对存储条目进行分组的字符串元组（例如 `("users", "ada", "memories")`），其中每个字符串称为一个标签。 | [5.4](#s-stores-and-long-term-memory) |
| 命名空间（Namespace，子图） | 子图运行在父图中的路径标识（例如 `inner:<task id>`），会随流块、检查点和状态一同传递。 | [6.7](#s-subgraphs-and-multi-agent-patterns) |
| 节点钩子（Node hook） | `create_agent` 会将其编译为独立图节点的中间件钩子，接收状态和运行时参数。 | [4.5](#s-middleware-hooks-and-their-order) |
| 节点超时（Node timeout） | `add_node` 的 `timeout` 参数（单位为秒），限定异步节点每次尝试的最长耗时。 | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |
| 待写入项（Pending write） | 任务在步骤执行期间产生、保存在该步起始检查点名下的写入值；它可能晚于本步检查点落盘，恢复时会直接应用而不重跑该任务。 | [5.2](#s-checkpointers-and-threads)、[2.3](#s-the-checkpoint-write-path-and-durability) |
| 逐调用模式（Per-call mode） | `interrupt_mode="per_call"`：每个被暂停的工具调用生成独立中断，恢复时按中断 id 逐个答复。 | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| `PIIMiddleware` | 在消息中识别某类个人敏感信息并对每个匹配项应用指定处理策略的中间件。 | [4.8](#s-guardrails-pii-and-the-decision-middleware-beta) |
| 普通边（Plain edge） | 只要源节点执行完成、LangGraph 必然沿着它进入下一节点的无条件边。 | [6.2](#s-edges-send-and-command) |
| 投影（Projection） | 单条 v3 消息的类型化视图（如 `message.text`），会产出属于自身的增量更新。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| Python 最低版本（Python floor） | 包在 `requires-python` 中声明支持的最旧 Python 版本。 | [3.1](#s-install-and-the-package-map) |
| 递归上限（Recursion limit） | 超过该步数后运行会抛出 `GraphRecursionError` 的步数上限；无论单步内并发跑了多少节点，每步只计 1 次。 | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |
| 归约器（Reducer） | 接收旧值与本次更新、返回某个状态键新值的合并函数。 | [6.1](#s-stategraph-state-and-reducers) |
| `RemainingSteps` | 图状态中的托管值，记录距离递归上限还剩余多少步。 | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |
| 重放（Replay） | 在 `config` 指定某个历史检查点时调用 `invoke(None, config)`，使该检查点 `next` 中的节点重新执行。 | [6.6](#s-time-travel-replay-update-state-and-forks) |
| 恢复（Resume） | 在暂停的线程上携带 `Command(resume=value)` 调用 `invoke` 或 `stream`，使原来的 `interrupt` 调用返回 `value`。 | [6.4](#s-interrupt-and-resume) |
| 恢复列表（Resume list） | 单个任务迄今收到的所有恢复答复列表，作为写入保存在 `__resume__` 通道上。 | [2.4](#s-interrupt-and-resume-in-the-code) |
| 检索器（Retriever） | 继承自 `BaseRetriever`、实现 `invoke(query)` 并返回 `Document` 列表的对象。 | [7.1](#s-embeddings-splitters-vector-stores-and-retrievers) |
| 恢复映射（Resume map） | 值是以中断 id 为键的字典的 `Command(resume=...)`；在固定版本下它只进入运行配置而不落盘。 | [9.3](#s-approvals-and-the-idempotency-key) |
| 重试层（Retry layer） | 某段在失败后重新发起模型或工具调用的代码层，例如提供商包内置客户端或 `ModelRetryMiddleware`。 | [3.2](#s-init-chat-model-and-model-profiles)、[4.7](#s-retries-backup-models-rate-limits-and-caching) |
| `RetryPolicy` | 节点失败重试的配置项，包含 `max_attempts`、重试间隔和 `retry_on`。 | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |
| 往返序列化（Round trip） | 将值写入检查点再读回的过程；读回对象的类型相同且值相等时，称为往返成功。 | [5.6](#s-serialization-of-state-and-what-does-not-round-trip) |
| 运行（Run） | 对 `invoke` 或 `stream` 的单次调用。 | [如何阅读本手册](#s-front) |
| 运行任务（Run task） | 针对单次运行迭代 `agent.astream` 并将事件写入队列供响应读取的 `asyncio` 任务。 | [9.1](#s-the-run-endpoint-and-its-stream) |
| 运行树（Run tree） | `langsmith` 中表示单次被追踪运行的内存对象 `RunTree`。 | [7.6](#s-langsmith-tracing) |
| `Send` | 指定目标节点及其单次执行输入的对象；路由函数返回 `Send` 列表时会为每项启动一个独立任务。 | [6.2](#s-edges-send-and-command) |
| 序列化器（Serializer） | 负责为检查点器在状态值与字节流之间相互转换的对象，默认为 `JsonPlusSerializer`。 | [5.6](#s-serialization-of-state-and-what-does-not-round-trip) |
| 副作用（Side effect） | 节点或工具在图状态之外产生的外部变更，例如扣款或发送邮件；检查点无法回滚副作用。 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| 状态（State） | 单次图运行中的共享数据，声明为一个 schema，由各节点共同读取和写入其键。 | [6.1](#s-stategraph-state-and-reducers) |
| 状态历史（State history） | `get_state_history(config)` 返回的某个线程的全部检查点列表，按从新到旧排序。 | [6.6](#s-time-travel-replay-update-state-and-forks) |
| 步骤（Step） | LangGraph 循环的一个超级步，所有就绪节点在其中各执行一次。 | [如何阅读本手册](#s-front) |
| Span | OpenTelemetry 中的单次计时操作，包含名称、属性、状态和父级引用。 | [9.4](#s-opentelemetry-spans-with-langsmith-off) |
| 超级步（Superstep） | LangGraph 循环的单个执行回合：规划所有就绪任务、并行执行它们，然后一次性应用全部写入。 | [2.1](#s-the-superstep-loop-plan-execute-update) |
| 存储（Store） | 按命名空间和键保存 JSON 条目、由同一张图的所有线程共享的对象。 | [5.4](#s-stores-and-long-term-memory) |
| 分层子集（Stratified subset） | 基准测试中每个任务族抽取编号为 01、04、07、10、13 和 16 的共 30 个任务，供未跑完整套件的模型使用。 | [基准测试方法](#s-ref-the-bench-method) |
| 流式模式（Stream mode） | 传给 `stream_mode` 的名称，决定 `stream` 在每一步产出什么内容。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| `StreamPart` | `stream(..., version="v2")` 产出的统一字典，包含 `type`、`ns` 和 `data` 三个键。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| 严格通过（Strict pass） | 基准测试中同时要求答案必须通过 `submit_answer` 工具提交的通过判定。 | [1.2](#s-do-you-need-langchain) |
| 结构化输出策略（Structured output strategy） | `create_agent` 从模型获取符合你 schema 的对象并填入 `structured_response` 所采用的方式。 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) |
| 子智能体（Subagent） | 被另一个智能体当作工具调用的智能体，调用方只能看到它的最后一条消息。 | [6.7](#s-subgraphs-and-multi-agent-patterns) |
| 子图（Subgraph） | 作为另一张图的节点嵌入的已编译图，两张图 schema 中的同名共享键会在彼此之间传递。 | [6.7](#s-subgraphs-and-multi-agent-patterns) |
| 汇总评估器（Summary evaluator） | 一次性对实验中所有样本行进行整体打分的函数，例如计算总体准确率。 | [7.7](#s-evaluation-with-langsmith) |
| 摘要消息（Summary message） | `SummarizationMiddleware` 用来替代历史旧消息写入对话的人类消息。 | [5.5](#s-context-engineering-and-summarization) |
| 系统提示词（System prompt） | 智能体每次向模型发起请求时排在最前面的指令。 | [3.5](#s-the-system-prompt) |
| 评估目标（Target，评估） | `evaluate` 针对每个样本的输入所调用的被测函数。 | [7.7](#s-evaluation-with-langsmith) |
| 连接目标（Target，MCP 适配器） | `MCPAdapter` 的第一个参数，可以是 `http`/`https` URL、`Path`、传输对象、服务器实例或配置字典。 | [7.3](#s-mcp-with-langchain-mcp) |
| 任务（Task） | 用 `@task` 装饰的函数：调用它返回 future，完成后 LangGraph 自动保存其结果。 | [6.3](#s-the-functional-api-entrypoint-and-task) |
| 任务套件（Task suite） | 基准套件中的 99 个任务，分为五个任务族，每个任务都根据工具产生的状态变化进行校验。 | [1.2](#s-do-you-need-langchain) |
| 文本切分器（Text splitter） | 将文档切分为最长 `chunk_size` 个字符、且相邻片段重叠 `chunk_overlap` 个字符的对象。 | [7.1](#s-embeddings-splitters-vector-stores-and-retrievers) |
| 线程（Thread） | 保存在同一个 `thread_id` 下的一连串检查点，对应一整段持续对话。 | [5.2](#s-checkpointers-and-threads) |
| 工具（Tool） | 用 `@tool` 包装的函数，带有名称、描述以及参数的 JSON schema。 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| 工具调用（Tool call） | `AIMessage.tool_calls` 中的一条记录，包含 `name`、已解析的 `args` 和 `id`。 | [3.3](#s-messages-and-content-blocks) |
| 工具调用 id（Tool call id） | 模型为每次工具调用分配的标识，对应的 `ToolMessage` 需通过 `tool_call_id` 原样带回。 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| 工具错误（Tool error） | 智能体执行工具调用时发生的异常，异常类型决定了运行是中止抛出还是继续执行。 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| 工具事件（Tool event） | `tools` 流式模式产出的事件块，类型为 `tool-started`、`tool-output-delta`、`tool-finished` 或 `tool-error`。 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| `ToolRuntime` | 工具的参数注入类型，向工具暴露当前状态、上下文、存储、流写入器以及当前工具调用 id。 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| 追踪链（Trace） | 单次顶层调用对应的运行树，每个节点包含名称、运行类型、输入、输出、错误及子运行。 | [7.6](#s-langsmith-tracing) |
| `trim_messages` | `langchain_core.messages` 中的函数，按 token 预算保留消息列表开头或末尾的消息。 | [5.5](#s-context-engineering-and-summarization) |
| 轮次（Turn） | 一条人类消息及其触发的直至最终回复为止的全部过程。 | [如何阅读本手册](#s-front) |
| 向量存储检索器（Vector store retriever） | `as_retriever()` 返回的检索器，使用你提供的 `search_kwargs` 在向量存储上执行单次检索。 | [7.1](#s-embeddings-splitters-vector-stores-and-retrievers) |
| 虚拟文件系统（Virtual filesystem） | 深度智能体状态中的 `files` 通道；使用默认后端时，文件工具完全不会触碰真实磁盘。 | [7.4](#s-deep-agents-0-7) |
| 包装钩子（Wrap hook） | 接收请求对象和 `handler`、并通过调用 `handler` 来执行模型或工具调用的中间件钩子。 | [4.5](#s-middleware-hooks-and-their-order) |

Sources: the definitions in front.md and in every file under sections/; libs/langchain_v1/langchain/agents/factory.py and libs/langchain_v1/langchain/agents/middleware/types.py at langchain==1.5.0; libs/langgraph/langgraph/types.py at langgraph 1.2.22.
