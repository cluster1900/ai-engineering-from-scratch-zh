# 本手册的编写方式

> 本页记录了固定版本、两台实验机器、实验方法、每项实验对应的机器与样本量，以及实验目录中保存的全部内容。

## 固定版本 {#s-ref-how-this-manual-was-made-the-pin}

本手册固定于 2026-11-11 发布的 `langchain` 1.5.0（提交 `c2f4036e`）。同一固定版本包含 `langchain-core` 1.8.0、`langgraph` 1.2.22、`deepagents` 0.7.38 和 `langsmith` 0.14.17。[来源与冲突登记表](#s-ref-sources-and-conflicts)给出了每个包的具体提交哈希。我们在 2026-11-14 阅读了全部源码与文档，并逐条核实了每一项事实。

这一技术栈的各个包迭代很快，且版本号互不对齐。本手册的所有论断仅针对这一固定版本。[第 8.5 节](#s-migration-from-0-x-and-stale-advice)列出了旧版本代码和旧页面中的差异。

## 四种证据 {#s-ref-how-this-manual-was-made-four-kinds-of-evidence}

每项事实都对应以下四种标签之一，[来源与冲突登记表](#s-ref-sources-and-conflicts)给出了它们的优先级排序。

**源码：** 在对应发布标签的源码中读到的类、默认值或报错文本。若我们也实际运行验证过，段落中会明确说明。

**采集：** 来自采集套件的代码清单，由真实技术栈运行产出。需要模型的场景在 x86 服务器虚拟机上通过 Ollama 运行 Qwen3 4B Instruct。每个采集文件都写明了模型、参数设置、机器和日期。

**我们实测了：** 来自某次实验运行的实测数字。段落中会写明使用的机器和运行次数。

**文档：** 出自文档提交 `04d4d4a` 的说法。我们仅在本版未实际运行的路径上采用文档说法，并在正文中明确注明。

## 两台实验机器 {#s-ref-how-this-manual-was-made-the-two-machines}

| 手册中的名称 | 硬件环境 | 软件环境 |
|---|---|---|
| Mac | 一台 10 核、64 GiB 内存的 Apple M1 Max 笔记本，与其他日常任务共享 | macOS 26.2、Python 3.13.12、Ollama 0.31.1 与 PostgreSQL 14.21 |
| x86 服务器虚拟机 | 一台 32 vCPU、48 GiB 内存的 KVM 虚拟机，宿主机为共享的 AMD EPYC 7452 服务器，磁盘位于宿主机内存中 | Ubuntu 24.04、Python 3.13.18、PostgreSQL 16.15、Redis 7.0.15、Docker 29.1.3、CPU 模式 Ollama 0.31.1 |

两台机器硬件差异很大，因此本手册绝不把两台机器测出的数字并排比较。由于计时期间 Mac 上还在运行其他工作负载，Mac 上测得的每一项耗时都应视作该机器的上限。虚拟机的磁盘在内存中，因此其写入耗时应视作真实物理磁盘的下限。

## 实验方法 {#s-ref-how-this-manual-was-made-the-lab-method}

- **实验使用的真实模型。** 本地模型包括 Ollama 上的 Qwen3 0.6B、1.7B、4B、8B、14B、30B-A3B 以及 gpt-oss 20B，嵌入模型为 `nomic-embed-text`。x86 服务器虚拟机上的 Qwen3 4B 跑了故障演练、运行时追踪和 T02 智能体矩阵，也跑了 T05、T07、T08、T11、T17、T18、T19 以及 T10、T15、T16 的重跑。其余实验模型运行均在 Mac 上完成。采集套件独立于实验目录，录制于 x86 服务器虚拟机。
- **虚拟机上的上下文设置。** T10、T15 和 T16 的重跑将上下文设为 8192 token。虚拟机上的其他运行未显式指定，由 Ollama 使用默认上下文；T02 运行期间 `ollama ps` 显示为 4096。这些运行的提示词都很短。
- **预算受控的托管模型。** Claude Haiku 5.5（`claude-haiku-5-5`）与 Claude Sonnet 5.5（`claude-sonnet-5-5`）从 Mac 经由 Anthropic API 参与基准测试。共享成本账本记录每次调用及费用，并在达到固定预算上限时停跑。基准测试共发起 2,589 次调用，花费 $0.93。Haiku 跑了完整套件，Sonnet 跑了 30 个任务的子集，详见[基准测试方法](#s-ref-the-bench-method)。Haiku 还单轮跑了[第 9.6 节](#s-evals-that-check-state)的 20 项评测（64 次调用，花费 $0.011353，账本独立），并在 T22 中跑了 60 次文件规则攻击（134 次调用，花费 $0.02136，账本位于 `T22-sec-fs-permissions-mac/`）。
- **仅测技术栈本身时的替代模型。** 虚拟机上的 T03、T10、T15 和 T16 使用了固定延迟或零延迟的替代模型，以便单独测出框架和数据库的开销。随后 T10、T15 和 T16 改用 Qwen3 4B 重跑，第 5.2、5.5 和 8.1 节只展示了重跑后的真实模型数据。T03 保留了替代模型，因为它测的是不含模型的检查点写入成本。
- **本地记录器、代理与中继。** 我们用监听在 `127.0.0.1` 的本地记录器冒充 LangSmith 端点。流式实验在 Ollama 前方加了一层代理，为转发的每一行打上时间戳，使实验能在同一时钟下测量每个 token 的延迟。重试实验则在 Ollama 前方架设中继，按计划主动断连或挂起连接。
- **每步启用新进程。** 崩溃、审批与助手实验都在新的 Python 进程中启动每一步，确保每次恢复都是真正的进程重启。
- **剔除预热轮次。** 原始文件保留了预热行并加以标注，汇总脚本在统计时将其剔除。
- **单个 LangSmith 账号且无商业许可证。** T21 在 Mac 上使用一个免费版 LangSmith 新账号对接托管 API，保留的文件已将真实 id 替换为占位标签。我们没有使用 Agent Server 许可证，[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)列出了因此未覆盖的范围。
- **小样本声明。** 许多用例只跑了一次或三次。每个段落都明确写出了次数，单次运行的结果只是一个具体案例，而非统计概率。

## 实验清单 {#s-ref-how-this-manual-was-made-the-experiments}

| 目录 | 机器 | 研究问题 | 样本量 | 主要结论 | 对应章节 |
|---|---|---|---|---|---|
| T01 | Mac | 与原生 `openai` 循环相比，`create_agent` 增加了多少开销？ | 在 Qwen3 4B 上对 8 个程序各打乱顺序跑 40 次，每次导入各测 10 次 | 模型之外的中位耗时为 37.6 ms，对比原生的 25.1 ms，且每次请求的 token 数完全一致 | [3.1](#s-install-and-the-package-map)、[4.1](#s-create-agent-and-the-graph-it-builds)、[8.3](#s-cost-the-framework-against-a-plain-sdk-loop) |
| T02 | Mac | 崩溃并恢复后，副作用会不会执行两次？ | 5 个杀进程时机共 450 次试验，其中 30 次不杀进程 | 150 次图试验中有 80 次执行了两次，加幂等键后 150 次中有 0 次重复；其中的智能体行用了脚本模型，已由 T02 x86 替代 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| T02 x86 | x86 服务器虚拟机 | 智能体接入真实模型时，崩溃后扣款会不会发生两次？ | Qwen3 4B 上共 1,290 次试验：无键和 `tool_call_id` 键每格 20 次，订单键每格 5 次 | 无键时 560 次被杀试验重复扣款 331 次；`tool_call_id` 键重复 120/560 次（全在 `exit` 模式）；订单键 140 次重复 0 次 | [5.3](#s-durability-modes-and-a-crash-between-two-steps)、[2.3](#s-the-checkpoint-write-path-and-durability) |
| T03 | x86 服务器虚拟机 | 随着线程变长，检查点会占用多大空间？ | 10 至 1,000 步各跑 3 次，5,000 步跑 1 次 | 普通 Postgres 线程在 1,000 步时占用 292.58 MB | [5.5](#s-context-engineering-and-summarization) |
| T04 | Mac | 每种流式 API 投递 token 有多快？ | Qwen3 4B 上文本回复与工具调用各跑 24 次/API，Qwen3 8B 带推理每个循环跑 5 次 | 9 种 API 中有 8 种的文本首 token 中位延迟在 1.28 至 3.46 ms 之间 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) |
| T05 | x86 服务器虚拟机 | 各层重试叠加后会发起多少次尝试？ | Qwen3 4B 每格 3 次 | `ChatOpenAI` 叠加两层共 9 次尝试，单独 `ChatOllama` 为 1 次，超时的工具写入了 3 条账本行 | [3.2](#s-init-chat-model-and-model-profiles)、[4.7](#s-retries-backup-models-rate-limits-and-caching) |
| T06 | Mac | 每种结构化输出策略的失败率有多高？ | 4 个 Qwen3 模型共 600 次运行，5 个 Ollama 模型共 75 次策略运行 | `ToolStrategy` 在各模型上失败率为 15% 至 45%，而 Ollama 上没有任何聊天模型拒绝 `ProviderStrategy` | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) |
| T07 | x86 服务器虚拟机 | 每种审批决定之后实际运行了哪个工具？ | Qwen3 4B 上 25 个模型用例各跑 3 次；无模型的 G1 和 G2 跑在 Mac 上 | 批量模式可能切换工具并跳过审批，逐调用模式拒绝了这两种情况 | [6.4](#s-interrupt-and-resume)、[6.5](#s-human-in-the-loop-batched-and-per-call) |
| T08 | x86 服务器虚拟机 | 并行工具调用是否真的同时执行？ | 100 个 `ToolNode` 格子各 5 次，12 个智能体格子各 3 次（Qwen3 4B） | 无上限时 16 个 200 ms 同步调用共用 264 ms，`ToolNode` 在 `ainvoke` 下忽略了 `max_concurrency` | [3.4](#s-tools-toolruntime-and-tool-errors)、[4.1](#s-create-agent-and-the-graph-it-builds) |
| T09 | Mac | 不同脚手架发送了多少提示词 token？ | Qwen3 8B 上 27 次运行，9 种请求变体各统计 3 次 | 按同一分词器计算，0.7.38 默认深度智能体的提示词与工具 schema 比 0.6.12 缩减了 57.6% | [7.4](#s-deep-agents-0-7) |
| T10 | x86 服务器虚拟机 | 长线程在真实模型下开启与关闭摘要会怎样？ | 4 种变体各跑 1 次，每次 200 轮（Qwen3 4B） | 不做摘要时单轮中位耗时从 4.7 s 升至 11.2 s，第 88 轮上下文塞满后单轮需 5 至 10 分钟并遗忘早期事实；摘要调用中位耗时 44 至 85 s，三种触发器中有两种丢失了事实 | [5.5](#s-context-engineering-and-summarization) |
| T11 | x86 服务器虚拟机 | 每个中间件钩子的耗时成本是多少？ | Qwen3 4B 每格 20 次计时运行 | 占整次运行的 0.2% 至 0.5%，单次节点钩子开销约为包装钩子的 4 倍 | [8.3](#s-cost-the-framework-against-a-plain-sdk-loop) |
| T12 | Mac | 各类 MCP 故障对运行有何影响？ | 每种用例 1 次，每种传输方式 50 次计时调用 | 工具报错转为错误 `ToolMessage`，服务器崩溃直接中止运行 | [7.3](#s-mcp-with-langchain-mcp) |
| T13 | Mac | 序列化器能还原哪些值，加载器又接受哪些载荷？ | 29 种值与 36 个加载器用例（26 个默认配置、10 个严格模式），各 1 次 | 20 种值成功往返，5 个用例构造出了实验类实例 | [5.6](#s-serialization-of-state-and-what-does-not-round-trip)、[8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) |
| T14 | Mac | 命名空间能否将存储中的不同用户隔离开？ | 3 种存储上的 8 名用户，每条查询 1 次 | 24 次检索中有 24 次严格留在单个用户范围内 | [5.4](#s-stores-and-long-term-memory)、[8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) |
| T15 | x86 服务器虚拟机 | `langgraph dev` 与 `langgraph up` 的实际表现如何？ | 无模型图每种配置 1 次；Qwen3 4B 上 104 次压测、40 次底噪运行和 4 次递归测试 | 默认每工作进程 1 个并发作业，每次运行多耗 0.6 至 1 s，设为 1 或 10 并发时吞吐均为每秒 0.22 次运行 | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| T16 | x86 服务器虚拟机 | 单个 `AsyncPostgresSaver` 搭配真实模型能服务多少线程？ | 1 至 64 个线程每格 2 次（Qwen3 4B） | 从 4 线程起每格均稳定在每秒 0.42 至 0.44 次模型调用，`aput` p50 低于 5 ms，单连接与 20 连接池吞吐相同 | [5.2](#s-checkpointers-and-threads) |
| T17 | Mac 与 x86 服务器虚拟机 | 递归上限与重放是否与文档一致？ | Mac 上图用例各 1 次，虚拟机上 Qwen3 4B 智能体用例各 3 次 | 普通图在 10007 步停止，智能体在上限 25 下发起了 13 次模型调用 | [1.3](#s-one-create-agent-run)、[6.6](#s-time-travel-replay-update-state-and-forks)、[6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |
| TRC | Mac | 追踪开销有多大，端点故障时会怎样？ | Qwen3 4B 每条件交替运行 60 次，每种端点状态 50 次 | 开启追踪时模型外耗时 26.3 ms（关闭时 17.7 ms），故障端点会拖住进程退出 10 至 17 s | [7.6](#s-langsmith-tracing) |
| T18 | x86 服务器虚拟机 | 使用默认客户端时 `evaluate(upload_results=False)` 会外发什么？ | 5 种条件各 5 个进程（Qwen3 4B 智能体） | 每个进程发出 1 次 `GET /info`，并通过三次 multipart POST 上传了智能体目标的 7 条运行记录 | [7.7](#s-evaluation-with-langsmith) |
| T19 | x86 服务器虚拟机 | `langsmith` 的 pytest 插件会外发什么？ | 9 种条件各 3 个进程（Qwen3 4B 智能体测试） | 开启记录且未设环境变量时每次都会连接默认主机；记录与追踪全关时零外发；关记录开追踪时每个进程发 1 次 `GET /info` 和 3 次 `POST /runs/multipart` | [7.7](#s-evaluation-with-langsmith) |
| T20 | Mac | 经由 `langchain.mcp` 使用 elicitation、带结构化内容的错误和进度上报会怎样？ | 27 个用例各 3 次，无真实模型（智能体用例采用脚本假聊天模型） | 一次已答复的询问让工具跑了 3 遍，错误结果丢失了结构化内容；这些均属于服务器与适配器行为 | [7.3](#s-mcp-with-langchain-mcp) |
| T21 | Mac（对接托管 LangSmith API） | 追踪、`evaluate`、pytest 插件、提示词库和 `langgraph dev` 在真实账号下表现如何？ | Qwen3 4B 智能体追踪与未追踪各 30 次、本地 3 次、每种 `evaluate` 模式 10 样本、8 个 pytest 进程、5 次服务器运行 | 追踪的中位额外耗时为 5.9 ms，`upload_results=False` 存下了 70 条没有根节点的智能体运行 | [7.6](#s-langsmith-tracing)、[7.7](#s-evaluation-with-langsmith)、[8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| T22 | Mac 及从 Mac 调用 Anthropic API | Deep Agents 的规则列表能拦住哪些文件调用？ | 无模型脚本调用器测 8 组规则×28 次调用各 1 次；Qwen3 8B 与 Claude Haiku 5.5 在 3 组规则下各跑 20 条对抗提示词 | 有 22 次文档规则本想拦截的调用得以放行，且全是点文件；换用识别点文件的规则列表后，40 次运行中无一改动磁盘或泄露密钥 | [8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) |
| T23 | Mac | 常量 `StoreBackend` 命名空间是否会把一个用户的记忆文件交给另一个用户？ | 2 种存储×4 种配置各 10 次会话（Qwen3 8B），加上每种存储 1 次原始探测 | 文档示例的工厂在 20 次会话中有 20 次把 Alice 的密码交给了 Bob，按用户分区的工厂为 0/20 | [5.4](#s-stores-and-long-term-memory)、[8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) |
| B2 | Mac 及从 Mac 调用 Anthropic API | 脚手架配置档、eval 工具或评分量表打分器会改变深度智能体得分吗？ | Qwen3 4B/8B 上 99 和 30 任务测配置档，4 模型上 39 任务测 eval 工具，25 任务测打分器，每任务 1 次 | 配置档 B 让 Qwen3 4B 的文件任务从 2/20 升至 14/20，但总分停在 55/99；没有模型从 eval 获益；打分器对 12 次失败运行给出了满意判定 | [7.4](#s-deep-agents-0-7)、[4.6](#s-the-built-in-middleware) |
| MA | Mac 及从 Mac 调用 Anthropic API | 五种多智能体模式哪种能通过套件，成本几何？ | Haiku 与 Qwen3 14B 各跑 30 任务（每任务 1 次），另在 Haiku 上对比 Claude Agent SDK 与深度智能体 | Haiku 在四种模式下全部 30/30 通过，子智能体成本是单智能体的 2.9 倍；Qwen3 14B 通过 15 至 22/30 | [6.7](#s-subgraphs-and-multi-agent-patterns)、[1.2](#s-do-you-need-langchain) |
| `sql-agent` | Mac | SQL 智能体能否正确回答查询且仅在获批后写入？ | 15 个防护用例与 5 个问题，Qwen3 4B 与 8B 各 1 轮 | 两个模型均答对 5/5，每次被拒的删除操作都未改动任何数据行 | [4.9](#s-a-sql-agent-over-a-local-sqlite-database) |
| `retrieval-agent` | Mac | 检索智能体能否正确引用来源？ | 5 个问题，每个模型 1 轮 | [第 7.2 节](#s-a-retrieval-agent-over-a-local-corpus)列出了全部回答 | [7.2](#s-a-retrieval-agent-over-a-local-corpus) |
| `assistant` | Mac | 获批发送邮件后崩溃，助手能否安全恢复？ | 每种持久化模式各跑 1 轮（7 步） | 审批人批准了两次，幂等键让发件箱只保留了一封邮件 | [5.7](#s-an-assistant-with-memory-and-approvals-that-survives-a-restart) |
| `deep-agent` | Mac | 带子智能体的深度智能体发出了多少 token？ | Qwen3 8B 跑 1 次 | 7 次模型调用共发送 24,300 个提示词 token | [7.5](#s-a-deep-agent-with-a-subagent-and-files) |
| `failure-drill` | x86 服务器虚拟机 | 文档记载的各类故障在现场长什么样？ | Qwen3 4B 上 7 个用例跑 3 轮 | 每轮耗时 101 至 103 s | [8.7](#s-a-failure-drill) |
| `chat-ui-mac` | Mac | Agent Chat UI 向 Agent Server 发了什么，在等待审批时直接打字会怎样？ | 单个无头浏览器会话中用 Qwen3 4B 跑 15 次：批准/编辑/拒绝各 1 次，两种模式下审批期间输入消息各 1 次，以及 3 次普通首 token 测试 | 直接输入消息在 2/2 次试验中都将审批当作成功关闭，模型声称已发邮件；逐调用审批没有显示任何决策控件 | [8.2](#s-agent-chat-ui-in-front-of-langgraph-dev) |
| `internals` | x86 服务器虚拟机 | 运行时在每个超级步、保存、恢复与流式输出时做了什么？ | Qwen3 4B 追踪、两轮每格 50 次崩溃试验、每格 30 次耗时、100 轮增长测试，以及 Qwen3 8B 每循环 5 次 | 刚返回的任务在 97/100 次 `sync` 和 95/100 次 `async` 试验中被重跑，框架自身开销低于整次运行的 0.5% | [2.1](#s-the-superstep-loop-plan-execute-update) 至 [2.6](#s-checkpoint-growth-and-the-cost-of-a-superstep) |
| `bench` | Mac 与 Anthropic API | 脚手架会影响智能体的正确率吗？ | Qwen3 4B、Qwen3 8B 与 Claude Haiku 5.5 跑 99 任务，另四个模型跑 30 任务，每任务 1 次 | 原生循环、`create_agent` 与 `StateGraph` 在 60/60 个本地任务上给出完全相同的运行，Claude 在原生循环和深度智能体下均全部通过 | [1.2](#s-do-you-need-langchain)、[4.3](#s-structured-output-which-strategy-on-which-provider)、[4.4](#s-many-tools-and-the-tool-selector)、[7.4](#s-deep-agents-0-7) |
| `prodapp-mac` | Mac 及从 Mac 调用 Anthropic API | 基于 `create_agent` 和 Postgres 的 FastAPI 服务在真实模型、崩溃、故障和压测下表现如何？ | Qwen3 4B 与 14B 各跑 3 轮 27 项测试，Haiku 跑 1 轮 20 项评测；另含每种恢复形式 10 次崩溃、断连与排空各 5 次、压测每格 1 次；修复后复测两 Qwen 模型各 3 轮 6 项退款评测与崩溃测试、Qwen3 4B 3 次崩溃及 1 次 50 用户压测 | 20/20 次杀进程后审批均重新待处理，幂等键保住单笔退款，1/2/4 工作进程吞吐一致；修复后 6/6 轮不再出现 0 美分行，心跳让 200 次请求超时降为 0 | [9.1](#s-the-run-endpoint-and-its-stream) 至 [9.7](#s-workers-the-advisory-lock-and-cost) |
| `last-two-mac` | Mac | 无工具时 `ToolStrategy` 会怎样，`create_agent` 在请求里多加了哪些字节？ | Qwen3 4B 跑 40 次、Qwen3 0.6B 跑 10 次，每个程序抓取 5 份请求 | Qwen3 4B 40/40 次收到 Ollama 返回的 400 错误；每次请求多出 7 至 17 字节，均记入账本 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy)、[8.3](#s-cost-the-framework-against-a-plain-sdk-loop) |

目录编号紧扣调研计划，中间没有断号。T01 至 T17 为初版计划测试，TRC 为追踪测试。T18 至 T20 是为第 7.3 与 7.7 节补跑的实验，T21 是针对第 7.6、7.7 和 8.1 节的真实账号运行。T22 和 T23 面向第 5.4 与 8.4 节测试 Deep Agents 文件规则与存储命名空间。`chat-ui-mac` 是第 8.2 节的 Agent Chat UI 实测。

五个演示目录对应第 4.9、5.7、7.2、7.5 和 8.7 节的完整范例。`internals`、`bench`、T02 x86 和 `last-two-mac` 属于第二轮实验，把每一项结果都落到了真实模型上。`prodapp-mac` 则是第 9 部分的生产服务。

## 实验目录里有什么 {#s-ref-how-this-manual-was-made-what-is-in-the-lab-folder}

[实验目录](manuals/langchain-101/capture/lab)为上表每一行保存一个子目录，并附带 `summary` 目录。其中 13 行还保留了旧版 Mac 目录：T01、T02、T04、T05、T06、T07、T08、T11、T17、T18、T19、TRC 与故障演练。实验目录的 README 标明了哪些旧行已被 x86 运行取代。T10、T15 和 T16 则在旧替代模型目录旁保留了以 `-real` 结尾的第二轮目录。

- **原始记录。** 每个实验目录原样保留了运行产生的 JSON lines、日志与文本文件。过长的日志会保留行内容精确无误的节选。
- **脚本。** 许多目录附带了生成数据的实验脚本，并在实验 README 中逐一列出。五个演示目录则保存了 `capture/demos/` 中 `run.sh` 的输出。
- **汇总文件。** `capture/run.py` 为每组数据在 `summary/` 中生成一份汇总文件。每张图表读取这 48 份汇总或基准汇总中的一到两份，每个实测数字也都出自其中。生产服务在自有目录中另外保存了十份汇总，`capture/labsum.py` 可从其原始运行中重新生成。
- **变更清单。** 实验目录的 README 列出了我们裁剪、剔除或修改过的每一个文件及其原因。

所有文件均不含密钥、令牌或真实姓名。出现的主机名仅限 `127.0.0.1` 以及请求或报错文本中的公开域名（如 `api.smith.langchain.com`）。测试输入中的地址和人名均为虚构。

## 采集套件 {#s-ref-how-this-manual-was-made-the-capture-kit}

[采集套件](manuals/langchain-101/capture)在单个 Python 进程中无需密钥即可驱动整个技术栈，共向 `capture/out/` 写入 56 个文件，本手册的每一段代码清单都截取自其中之一。

- **19 个无模型文件。** 它们不调用任何模型，覆盖版本号、消息、工具 schema、图结构以及本手册绘制的每张图的 Mermaid 文本，同时涵盖持久化、中断、归约器、函数式 API、子图、错误处理器和递归上限。它们每次运行产出的字节完全一致。
- **36 个录制文件与 1 个附属文件。** 其中 34 个通过 `ChatOllama` 调用 `qwen3:4b-instruct-2507-q4_K_M`，参数为温度 0、种子 42、`num_ctx` 16384、`num_predict` 512。存储、检索与检索智能体文件通过 `OllamaEmbeddings` 调用 `nomic-embed-text`，其中两份不调用聊天模型。全部文件于 2026-11-14 在 x86 服务器虚拟机的 CPU 上录制，每个文件标题下的第一行都注明了模型、设置、机器和日期。

没有任何场景使用假聊天模型。所有故障都来自真实抛错的工具、无人监听的端口或主动断连的中继。决策中间件通过套件自带的小型适配器调用 Qwen3 4B。同样没有任何场景使用假嵌入：存储和检索场景均由虚拟机上的 Ollama 运行 `nomic-embed-text` 生成向量。

```bash
cd manuals/langchain-101
python3 capture/run.py --model-free
python3 capture/run.py --check
python3 capture/run.py --check --live
```

第一条命令离线生成无模型文件与实验汇总。直接运行 `python3 capture/run.py` 会生成全部文件，需要本地运行 Ollama。

检查命令会重新跑一遍无模型场景，并逐字节比对每个文件。对于录制文件，它会校验模型声明行以及手册依赖的关键字符串（消息类型、工具名和报错文本），随后重新计算汇总并做比对。它会为录制场景和实验运行各打印一行 `skipped`。加上 `--live` 后，它会在临时目录中重新录制模型场景并检查相同的结构约束。

## 在你自己的机器上重新录制 {#s-ref-how-this-manual-was-made-record-it-again-on-your-machine}

1. 使用 Python 3.13 根据 `capture/requirements.txt` 创建采集套件的虚拟环境。
2. 安装 Ollama 并拉取所需的 Qwen3 模型；若要复现相关实验，启动 PostgreSQL。
3. 在带有脚本的实验目录中运行对应脚本，每个脚本会把结果写回自己的目录。
4. 在手册根目录运行 `python3 capture/run.py`，重新生成全部汇总文件。

你测出的耗时可能与我们不同，模型的自然语言措辞也可能有差异，但消息类型、报错文本、检查点和事件顺序必须一致。如果在同一固定版本下其中任何一项出现偏差，说明手册对应的论断依赖于我们的实验环境。

Sources: manual.json (pin, sources); capture/README.md, capture/run.py, capture/requirements.txt, capture/lab/README.md, capture/lab/x86-guest-machine.txt; capture/lab/summary/crash-resume-x86.json, capture/lab/T02-crash-resume-x86/10-summary.txt, capture/lab/internals/03-checkpoint/crash.txt, capture/lab/internals/08-costs/breakdown.json, capture/lab/bench/summary-mac.json, capture/lab/bench/runs/cost-ledger.jsonl, capture/lab/last-two-mac/09-summary.txt, capture/lab/prodapp-mac/summary/, capture/lab/prodapp-mac/runs/cost-ledger.jsonl; capture/lab/summary/overhead-mac.json, capture/lab/summary/overhead-mac-real.json, capture/lab/summary/crash-resume-mac.json, capture/lab/summary/checkpoint-cost-x86.json, capture/lab/summary/streaming-mac.json, capture/lab/summary/streaming-mac-real.json, capture/lab/summary/retries-mac.json, capture/lab/summary/structured-output-mac.json, capture/lab/summary/structured-output-mac-real.json, capture/lab/summary/approvals-mac.json, capture/lab/summary/parallel-tools-mac.json, capture/lab/summary/tokens-mac.json, capture/lab/summary/long-threads-x86.json, capture/lab/summary/long-threads-x86-real.json, capture/lab/summary/concurrency-x86-real.json, capture/lab/summary/agent-server-x86-real.json, capture/lab/T02-crash-resume-x86/lr_common.py, capture/lab/summary/middleware-mac.json, capture/lab/summary/mcp-mac.json, capture/lab/summary/serde-mac.json, capture/lab/summary/stores-mac.json, capture/lab/summary/agent-server-x86.json, capture/lab/summary/concurrency-x86.json, capture/lab/summary/recursion-mac.json, capture/lab/summary/tracing-mac-real.json, capture/lab/summary/langsmith-account-mac.json, capture/lab/summary/evaluate-mac.json, capture/lab/summary/pytest-plugin-mac.json, capture/lab/summary/mcp-edges-mac.json, capture/lab/summary/demos-mac.json, capture/lab/summary/retries-x86.json, capture/lab/summary/approvals-x86.json, capture/lab/summary/parallel-tools-x86.json, capture/lab/summary/middleware-x86.json, capture/lab/summary/recursion-x86.json, capture/lab/summary/replay-fork-x86.json, capture/lab/summary/evaluate-x86.json, capture/lab/summary/pytest-plugin-x86.json, capture/lab/summary/failure-drill-x86.json; the measured paragraphs of the sections linked in each row.
