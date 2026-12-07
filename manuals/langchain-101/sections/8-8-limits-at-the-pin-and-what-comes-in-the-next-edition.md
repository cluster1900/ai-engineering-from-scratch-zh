# 当前固定版本的覆盖边界与下一版计划

> 本版在两台机器和一个免费 LangSmith 账号上离线测试了技术栈，没有 Agent Server 许可证，因此下方所列项目尚无实测记录。

你读完某一节，却发现自己关心的一个场景并没有实测。本节把所有这类尚未覆盖的场景汇集到一处，按各自所需条件分组，并给出回到对应章节的链接。

读完本节后，你能分辨本手册哪些结论建立在实测记录之上。你也能针对尚未覆盖的场景规划自己的测试。

其中有一项在实战示例里跑过一次试验，对应条目会如实说明。在下一版发布之前，本手册对其他条目均不给出实测数字。

## 为何缺少这些运行 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-why-these-runs-are-missing}

三个现实约束决定了本版能跑哪些测试。首先是搭配 Postgres 和 Redis 的完整 Agent Server：没有 LangSmith API key 或许可证密钥根本无法启动，如[第 8.1 节](#s-agent-server-langgraph-dev-up-and-deploy)所示。

其次，我们的 LangSmith 账号是一个新建的免费套餐账号。它完成了追踪、`evaluate`、pytest 插件和 prompt hub 的测试，而下方清单记录了它无法覆盖的部分。本地模型方面，我们在 Ollama 上运行了 Qwen3 0.6B 到 30B-A3B 以及 gpt-oss 20B。Claude Haiku 5.5 和 Claude Sonnet 5.5 在固定预算内跑完了[第 1.2 节](#s-do-you-need-langchain)的任务套件。Claude Haiku 5.5 还跑了[第 9.6 节](#s-evals-that-check-state)的 20 项评估。下方其余托管模型场景目前尚无实测。

下方每个条目都标出了场景名称以及原文止步的章节。大多数图相关场景不需要任何账号，只需在捕获套件里新增一个场景即可。

## 生产服务 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-the-production-service}

以下几项只需要在 Mac 上对[第 9 部分](#p-9)的服务再跑一次实验。

- 使用 Qwen3 14B 的显式崩溃试验：在请求中带上金额和原因，三次杀死 worker。由于另一项任务占着内存，Ollama 等了 9.5 分钟仍未加载该模型，我们因此中止了试验。[第 9.3 节](#s-approvals-and-the-idempotency-key)
- 以普通 resume 形式发出的审批决定在崩溃后是否能留在 `checkpoint_writes` 中，以及不提供新决定直接恢复的表现。[第 9.3 节](#s-approvals-and-the-idempotency-key)
- 4 个或 8 个并发请求下 Ollama 产出下降的原因。[第 9.7 节](#s-workers-the-advisory-lock-and-cost)
- 在 GitHub Actions 上对接真实模型运行服务的 CI 工作流。[第 9.6 节](#s-evals-that-check-state)

## 搭配 Postgres 与 Redis 的 Agent Server {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-agent-server-with-postgres-and-redis}

以下各项需要带密钥的 `langgraph up` 或正式部署环境。

- 运行中途杀死 worker 时，Postgres 任务队列的恰好一次执行语义。[第 1.1 节](#s-langchain-langgraph-langsmith-and-deep-agents)
- 短暂的 Redis 中断与短暂的 Postgres 中断之后的恢复表现。[第 1.1 节](#s-langchain-langgraph-langsmith-and-deep-agents)
- 被中断的 worker 上的运行，以及它恢复时所依赖的检查点。[第 1.1 节](#s-langchain-langgraph-langsmith-and-deep-agents)
- 运行期间 Redis 中保存了什么数据，以及保存多久。[第 1.1 节](#s-langchain-langgraph-langsmith-and-deep-agents)
- Agent Server 在库崩溃矩阵各断点位置崩溃时的表现。[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)
- `langgraph up` 下单次运行的耗时下限、单 worker 并发作业数与递归上限。[第 8.1 节](#s-agent-server-langgraph-dev-up-and-deploy)
- 自定义鉴权的存储权限，以及经由服务器的跨用户读取。[第 5.4 节](#s-stores-and-long-term-memory)和[第 8.4 节](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses)
- `langgraph deploy` 及其 serverless 与 dedicated 两种类型，以及冷启动耗时。[第 8.1 节](#s-agent-server-langgraph-dev-up-and-deploy)
- 使用免费账号密钥运行 `langgraph up`，以及必须在 Docker 内的服务器镜像里执行的许可证校验。[第 8.1 节](#s-agent-server-langgraph-dev-up-and-deploy)

## 需要账号的 LangSmith 功能 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-langsmith-with-an-account}

- 按名称传给 `evaluate` 的数据集版本与切分（split）。[第 7.7 节](#s-evaluation-with-langsmith)
- 两次实验的对比功能。[第 7.7 节](#s-evaluation-with-langsmith)
- 生产追踪上的在线评估器（online evaluator）与标注队列。[第 7.7 节](#s-evaluation-with-langsmith)
- 裁判型评估器（judge evaluator）面对错误答案时的表现，因为我们运行中的所有答案都正确。[第 7.7 节](#s-evaluation-with-langsmith)
- 触达账号报告限额的流量：单次上报 100 条 run、单条 trace 1,000 条 run，以及不同数据保留档位。[第 7.6 节](#s-langsmith-tracing)

## 无需账号的 LangSmith 功能 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-langsmith-without-an-account}

以下各项不需要账号，只需补跑一次实验。

- 向 `evaluate` 传入自定义客户端时，验证 agent 运行是否遵循传入的客户端而非默认客户端。[第 7.7 节](#s-evaluation-with-langsmith)
- pytest 插件配合 `LANGSMITH_TEST_CACHE` 和 `vcrpy`，在 pytest 7 与 9、`pytest-xdist` 以及异步测试下的表现。[第 7.7 节](#s-evaluation-with-langsmith)

## MCP {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-mcp}

- OAuth、URL 模式的信息征询（elicitation），以及单轮内发起多次输入请求。[第 7.3 节](#s-mcp-with-langchain-mcp)
- 在 agent 运行内部触发两个会抛出 `MCPError` 的信息征询用例，以及基于 stdio 的信息征询用例。[第 7.3 节](#s-mcp-with-langchain-mcp)

## 托管提供商与真实模型 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-hosted-providers-and-real-models}

- 一套更难、足以拉开 Claude Haiku 5.5 与 Claude Sonnet 5.5 差距的任务套件，因为当前两者跑过的任务全部通过。[第 1.2 节](#s-do-you-need-langchain)
- 在 Anthropic 或 OpenAI 上开启真实延迟加载时的 `ProviderToolSearchMiddleware`。[第 4.6 节](#s-the-built-in-middleware)
- 面对无效请求返回 400 时的 `ModelFallbackMiddleware`。[第 4.7 节](#s-retries-backup-models-rate-limits-and-caching)
- `set_llm_cache`、`create_agent` 的节点缓存，以及对接真实模型时的速率限制器。[第 4.7 节](#s-retries-backup-models-rate-limits-and-caching)

## 中间件 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-middleware}

- 开启 `apply_to_output=True` 时流式输出中的 `PIIMiddleware`，以及它 128 个字符的缓冲滞留。[第 4.8 节](#s-guardrails-pii-and-the-decision-middleware-beta)
- 异步钩子、`after_agent` 与 `dynamic_prompt` 的耗时，以及内置中间件实际触发动作（例如重试或摘要）时的耗时。[第 8.3 节](#s-cost-the-framework-against-a-plain-sdk-loop)
- 同时提交多个审批答复时其中混入一条无效答复的情形，文档警告这可能导致某个工具执行两次。[第 6.5 节](#s-human-in-the-loop-batched-and-per-call)

## 持久化 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-persistence}

- `AsyncSqliteSaver` 在崩溃时的表现及其写入开销。[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)
- `AsyncPostgresSaver` 在库崩溃矩阵各断点位置的表现。[第 9.3 节](#s-approvals-and-the-idempotency-key)只在一个断点上杀死过 worker。
- `checkpoints` 流模式。[第 5.1 节](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)
- 在 pgvector 上建立索引后的 `PostgresStore` 与 `AsyncPostgresStore`。[第 5.4 节](#s-stores-and-long-term-memory)和[第 9.2 节](#s-postgres-checkpointer-store-and-owner-check)都是在无索引状态下运行的。
- 序列化器经由 `PostgresSaver`、`EncryptedSerializer` 的表现，以及 issue #8938 涉及的明文行问题。[第 5.6 节](#s-serialization-of-state-and-what-does-not-round-trip)

## 尚无捕获记录的图特性 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-graph-features-with-no-capture-yet}

以下各项只需在捕获套件中新增一个场景。

- 使用 `Overwrite` 跳过 reducer。[第 6.1 节](#s-stategraph-state-and-reducers)
- 从子图内部节点发出 `Command(graph=Command.PARENT)`。[第 6.2 节](#s-edges-send-and-command)
- `@task` 上的 `retry_policy`、`cache_policy` 与 `timeout`。[第 6.3 节](#s-the-functional-api-entrypoint-and-task)
- 没有 checkpointer 时调用 `Command(resume=...)` 抛出的 `RuntimeError`。[第 6.4 节](#s-interrupt-and-resume)
- 时间旅行回溯到子图内部的某个检查点。[第 6.6 节](#s-time-travel-replay-update-state-and-forks)
- 在节点内部调用子图、不含共享键的子图 schema，以及使用 `add_messages` 的子图。[第 6.7 节](#s-subgraphs-and-multi-agent-patterns)
- 分别以 `checkpointer=True` 和 `checkpointer=False` 编译的子图。[第 6.7 节](#s-subgraphs-and-multi-agent-patterns)
- 对同步节点设置 `timeout` 时的拒绝行为。[第 6.8 节](#s-error-handlers-node-timeouts-and-the-recursion-limit)

## 流式输出与并行工具调用 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-streaming-and-parallel-tool-calls}

- 为每个 v3 投影创建独立任务，以规避 issue langchain#38484 的批处理问题。[第 5.1 节](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)
- 内层 agent token 的精确时序：实验在原始 v3 事件中观察到了这些 token，但未测量其时序。[第 5.1 节](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)
- 经由 `ChatOllama` 传输 2,000 token 的单个工具调用参数，以及 Ollama 的工具调用流式输出（Ollama 会整块发送每次调用）。[第 5.1 节](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)
- Qwen3 8B 的并行工具调用，以及 `messages` 模式下并行调用的时序。[第 4.1 节](#s-create-agent-and-the-graph-it-builds)
- 线程池大于默认值时的运行。代码允许通过 `max_concurrency` 设置线程池大小，而我们的实测最多用到 8。[第 4.1 节](#s-create-agent-and-the-graph-it-builds)

## 聊天 UI、文件规则与存储命名空间 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-chat-ui-file-rules-and-store-namespaces}

- 开启默认遥测、以生产构建方式以及以官方托管版本运行的 Agent Chat UI。[第 8.2 节](#s-agent-chat-ui-in-front-of-langgraph-dev)运行的是关闭遥测的开发构建。
- Agent Chat UI 对接 `langgraph up`、已部署的图，以及在其透传路由前加上自有鉴权后的表现。[第 8.2 节](#s-agent-chat-ui-in-front-of-langgraph-dev)
- 对每种审批答复以及在审批等待期间输入新消息进行多次重复试验。目前批准、编辑和拒绝各测了一次，输入新消息在两种模式下也各测了一次。[第 8.2 节](#s-agent-chat-ui-in-front-of-langgraph-dev)
- 文件规则攻击的统计发生率。20 条提示词在每套规则列表下各运行了一次，因此表格统计的是提示词数而非多次重复试验。[第 8.4 节](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses)
- 使用 `interrupt` 模式、搭配人工审批以及在不含 `execute` 路由的沙箱后端上运行的文件规则。[第 8.4 节](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses)
- `StoreBackend` 命名空间工厂在其他模型上，以及在不显式提及 `/memories/` 的提示词下的表现。我们在一次较模糊的提示词测试中观察到模型没有调用任何工具。[第 5.4 节](#s-stores-and-long-term-memory)

## 没有这些运行依然成立的内容 {#s-limits-at-the-pin-and-what-comes-in-the-next-edition-what-holds-without-these-runs}

上面这些条目是对本手册的后续增补，不会推翻任何已记录的结果。第 1 至第 9 部分中的每一个实测数字，都来自 Mac 或 x86 服务器虚拟机上的真实运行。默认值、上限与版本号全部出自源码或文档，且正文均标明了出处。每段代码清单都来自固定版本下的捕获套件。如果你的方案依赖上述未覆盖项目中的某一项，请先在自己的技术栈上实测，再决定是否信赖文档。

```takeaways
- 在依赖本手册未曾实测的结论之前，先对照这份清单核查。
- 只要设计依赖某个未覆盖项，就在自己的技术栈上先跑一遍实测。
- 在你亲自测过之前，把 Agent Server 关于恰好一次和故障恢复的说法视作未经验证。
```

Sources: sections 1.1, 3.1, 3.4, 3.5, 3.6, 4.1, 4.3, 4.4, 4.5, 4.6, 5.1 to 5.8, 6.2, 6.4, 6.5, 7.1, 7.2, 7.3, 7.6, 7.7, 8.1, 8.2, 8.4, and 9.1 to 9.7 of this manual; capture/lab/T15-agent-server-x86/10-up-license-excerpt.txt; capture/lab/T21-langsmith-account-mac/07-e5-up.txt; capture/lab/README.md.
