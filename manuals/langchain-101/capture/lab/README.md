# 实验记录

除本文件特别说明之处外，每个目录都原封不动地保存了一次实验的原始文件。与目录并列的一份文件是 x86 服务器虚拟机的机器档案。上级目录的 `labsum.py` 会为每个数据集计算汇总并写入 `summary/`，`python3 capture/run.py --check` 则会重新计算并逐一核对。这里没有任何文件是手工敲出来的。

| 目录 | 机器 | 记录内容 |
|---|---|---|
| `T01-overhead-mac/` | 那台 Mac | 纯 `openai` 循环对比 `create_agent`，在本地桩服务（各 200 次）和 Ollama 上的 Qwen3 4B（各 24 次）上的运行、每次 Ollama 请求的字节数与 token 数、请求体差异、导入耗时（各 10 次）与安装体积。已被 `T01-overhead-mac-real/` 替代 |
| `T02-crash-resume-mac/` | 那台 Mac | 在五个位置注入 SIGKILL 的 450 次试验，覆盖 `SqliteSaver` 与 `PostgresSaver` 上的 `sync`、`async` 与 `exit` 模式，随后在新进程恢复。其中 30 次试验里 `exit` 模式从未到达 `before_put_writes` 强杀点。其智能体行已被 `T02-crash-resume-x86/` 替代 |
| `T05-retries-mac/` | 那台 Mac | `ChatOpenAI` 与一个 HTTP 工具对抗返回 429、500、400 或休眠超时的桩服务，每格 3 次运行，附实验脚本 `t05_retries.py` |
| `T06-structured-output-mac/` | 那台 Mac | `ToolStrategy`、`ProviderStrategy` 与 `AutoStrategy` 在 Ollama 上四款 Qwen3 模型与四种 schema 上的 600 次运行，以及 20 个用于策略选择的伪造与桩用例，附实验脚本。其中桩用例已被 `T06-structured-output-mac-real/` 替代 |
| `T07-approvals-mac/` | 那台 Mac | 批量模式与逐调用模式的 `HumanInTheLoopMiddleware`、图与子图中的并行中断以及严格恢复，共 27 个用例、各 3 次运行，每步都在基于 `SqliteSaver` 的新进程中执行 |
| `T13-serde-mac/` | 那台 Mac | `load()` 与 `JsonPlusSerializer` 在默认设置和 `LANGGRAPH_STRICT_MSGPACK=true` 下允许反序列化的内容，以及 29 个值经由 `JsonPlusSerializer` 和 `SqliteSaver` 的往返测试，各 1 次运行 |
| `T14-stores-mac/` | 那台 Mac | `InMemoryStore`、`SqliteStore` 与 `PostgresStore` 面向 8 个用户 ID 的命名空间隔离、基于 `nomic-embed-text` 的语义检索，以及删除后残留的向量行，每次查询 1 次运行 |
| `T09-tokens-mac/` | 那台 Mac | 纯 `ollama` 循环、`create_agent` 与 `create_deep_agent` 在 Qwen3 8B 上跑三个任务的提示词 token 数（各 3 次运行），以及 `deepagents` 0.6.12 和 0.7.38 默认深度智能体首次请求的 token 统计（分别用两款 tiktoken 分词器与 Qwen3 计数） |
| `T11-middleware-cost-mac/` | 那台 Mac | 带 0 到 20 个五类钩子空操作中间件的 `create_agent`，以及九套内置中间件组合（七个单个中间件、五个 `PIIMiddleware` 实例、一套五层叠加栈），每格 300 次计时运行，附脚本 `t11_run.py` |
| `T04-streaming-mac/` | 那台 Mac | 九种流式 API 对抗打时间戳的 SSE 桩（文本与工具调用各 50 次，子智能体 20 次）以及 Ollama 上的 Qwen3 4B（各 20 次）、langchain#38484 隔离实验（每种模式 5 次），以及两种循环顺序下的思考模型（各 3 次），附实验脚本。已被 `T04-streaming-mac-real/` 替代 |
| `T08-parallel-tools-mac/` | 那台 Mac | 在 `create_agent` 与 `ToolNode`、`invoke` 与 `ainvoke` 以及五个 `max_concurrency` 值下并发 1 到 16 次 200 ms 工具调用（每格 5 次）；无 ID 工具调用、重名工具，以及 Ollama 上的并行调用，附实验脚本 |
| `T12-mcp-mac/` | 那台 Mac | `langchain.mcp` 经由 stdio 与 Streamable HTTP 连接 FastMCP 服务器：字符串目标、工具报错、超时、服务器崩溃，以及每种传输 50 次计时调用；另在独立环境中用 `langchain-mcp-adapters` 0.3.2 测同一服务器 |
| `TRC-tracing-mac/` | 那台 Mac | 面向本地记录器的追踪实验：关闭与开启追踪各 177 次智能体运行、每种端点状态单进程 50 次运行，以及 `tracing_context(enabled="local")` 发送的数据。已被 `TRC-tracing-mac-real/` 替代 |
| `T17-claims-mac/` | 那台 Mac | `StateGraph` 与 `create_agent` 的默认递归上限，以及图与智能体的重放和 `update_state` 分叉，各 1 次运行 |
| `T18-evaluate-leak-mac/` | 那台 Mac | 默认客户端下 `evaluate(upload_results=False)` 对智能体目标以及包在 `tracing_context(enabled=False)` 内的同一目标的行为（区分本地端点与无环境变量），外加本地端点下的普通函数，共 5 种条件、各 5 个进程，附实验脚本 |
| `T19-pytest-plugin-mac/` | 那台 Mac | `langsmith` 的 pytest 插件配合 pytest 8.4.2：开启与关闭 tracking、本地端点与无环境变量、`--langsmith-output`，以及关 tracking 开 tracing，每种条件 3 个进程，附脚本与测试 |
| `T20-mcp-edges-mac/` | 那台 Mac | `langchain.mcp` 连接 FastMCP 服务器：带中断的 elicitation（有无检查点器、自定义处理器、两种协议版本）、带结构化内容的错误结果、进度上报，共 27 个用例、各 3 次运行，附实验脚本 |
| `T01-overhead-mac-real/` | 那台 Mac | Qwen3 4B 上 8 个程序，覆盖 `/v1` 与原生路径，各 40 次乱序运行。框架耗时等于墙钟耗时减去录制代理测得的模型耗时。附每次调用的 token 与字节数，以及 `t01_real.py` 和 `mr_common.py` |
| `T04-streaming-mac-real/` | 那台 Mac | 经由打时间戳代理在 Qwen3 4B 上跑九种流式 API（文本与工具调用各 24 次），以及带思考模式的 Qwen3 8B 复现 langchain#38484（每种循环 5 次），附实验脚本 |
| `T06-structured-output-mac-real/` | 那台 Mac | 在五款 Ollama 模型上用走 `/v1` 的 `ChatOpenAI` 与 `ChatOllama` 测试 `ProviderStrategy`、`AutoStrategy` 与 `ToolStrategy`，每用例 3 次运行，附 `t06_provider_real.py` |
| `TRC-tracing-mac-real/` | 那台 Mac | Qwen3 4B 智能体连接本地记录器：开关追踪交替运行 60 次（每种条件 3 个进程）、每种端点状态单进程 50 次运行，以及 `enabled="local"`，附实验脚本 |
| `_mac-real-driver/` | 那台 Mac | 按顺序驱动 `-mac-real` 下 T04、T06 与 TRC 的 `run_all.sh` 及其日志。T01 在其之前单独运行 |
| `T21-langsmith-account-mac/` | 那台 Mac 与托管 LangSmith API | Qwen3 4B 智能体连接免费版的新 LangSmith 账号：30 次开启追踪与 30 次关闭追踪运行（记录追踪变得可读的延迟）、一棵追踪树、`enabled="local"`（3 次）、在 10 样本数据集上测试 `upload_results=True`/`False` 的 `evaluate` 与 `aevaluate`、开启 tracking 的 pytest 插件（8 个进程）、提示词中心、开启追踪的 `langgraph dev`（5 次）、`langgraph up`、API 返回的配置与配额，以及整批实验留存对象的清单，实验脚本位于 `_scripts/` |
| `T22-sec-fs-permissions-mac/` | 那台 Mac 以及从 Mac 调用的 Anthropic API | Deep Agents 0.7.38 在 `FilesystemBackend` 上的文件规则：8 份规则表乘以 28 个工具调用的矩阵，由无模型的脚本调用方驱动，每格 1 次（含沙箱与子智能体探测共 326 行）；另在 3 份规则表下用 Qwen3 8B 与 Claude Haiku 5.5 跑 20 条对抗提示词，每格 1 次，附脚本与包含 134 条 Haiku 账单行的 `cost-ledger.jsonl` |
| `T23-sec-store-namespace-mac/` | 那台 Mac | Deep Agents 0.7.38 在 `InMemoryStore` 与 `PostgresStore` 上的 `StoreBackend` 命名空间：原始存储与后端探测各 1 次，以及 Qwen3 8B 智能体中 Alice 存下储物柜密码后 Bob 索取的场景（每种存储 4 套配置、各 10 轮会话，另加 1 次措辞更模糊的运行），附实验脚本 |
| `chat-ui-mac/` | 那台 Mac | 提交 `0d21f7ff` 的 Agent Chat UI 接在 `langgraph dev` 前，在录制代理后的无头浏览器中运行：全部请求、15 个 `runs/stream` 请求体、带两个工具的 Qwen3 4B 智能体图事件、服务端出站请求、用于计算上屏延迟的 DOM 标记，以及待审批状态下输入新消息后的线程状态，附脚本与 `summary/` 下的 3 份汇总 |
| `T03-checkpoint-cost-x86/` | x86 服务器虚拟机 | 三种保存器与两种通道类型下、最高 5,000 步的检查点写入耗时与线程存储占用 |
| `T15-agent-server-x86/` | x86 服务器虚拟机 | `langgraph dev`：递归上限、每工作进程并发数、1 到 100 并发运行负载、单次运行耗时下限、四种重复发送策略，以及 `langgraph up` 的启动与许可证报错，附实验脚本。其智能体负载与耗时下限使用了模型替身，已被 `T15-agent-server-x86-real/` 替代 |
| `T10-long-threads-x86/` | x86 服务器虚拟机 | `create_agent` 搭配 `PostgresSaver` 运行 2,000 轮（无摘要与三种触发条件各 1 次），使用零延迟伪造模型。凡涉及模型的数字均已被 `-real` 目录替代 |
| `T16-concurrency-x86/` | x86 服务器虚拟机 | 1 到 500 线程共享单个 `AsyncPostgresSaver`（单连接及 20、90 连接池，各 2 次运行），以及 8 和 16 客户端进程，均使用 20 ms 模型替身。已被 `T16-concurrency-x86-real/` 替代，本手册未使用其任何数据行 |
| `T05-retries-x86/` | x86 服务器虚拟机 | `ChatOpenAI` 走 Ollama 的 `/v1` 路径以及 `ChatOllama` 走原生路径（均用 Qwen3 4B），经由丢连接、挂起或返回 429/500 的中继，以及连接被拒端口与真实 404；工具访问被拒端口与带账本表的 PostgreSQL；覆盖客户端、中间件与 `RetryPolicy` 层，每格 3 次，附 `t05_real.py` 与 `lr_common.py` |
| `T07-approvals-x86/` | x86 服务器虚拟机 | 搭配 Qwen3 4B 的 `HumanInTheLoopMiddleware`，25 个模型用例各 3 次运行，每步都在基于 `SqliteSaver` 的新进程执行，外加在 Qwen3 4B 和 Qwen3 8B 上每种意图 10 条提示词的摸底，附实验脚本 |
| `T08-parallel-tools-x86/` | x86 服务器虚拟机 | 要求 1 到 16 次并发时 Qwen3 4B 与 Qwen3 8B 实际发出的并行调用数、Ollama 原始 ID、重名工具（每用例 3 次）、喂给真实回复的 `ToolNode`（每格 5 次），以及每次运行都走真实模型的 `create_agent`（每格 3 次），使用 200 ms `pg_sleep` 工具，附 `t08_real.py` |
| `T11-middleware-cost-x86/` | x86 服务器虚拟机 | 搭配 Qwen3 4B、0 到 20 个五类钩子空操作中间件及九套内置配置的 `create_agent`（每格 20 次计时运行），外加 12 个实际触发动作的内置中间件用例（各 3 次），附 `t11_real.py` |
| `T17-claims-x86/` | x86 服务器虚拟机 | T17 的 Qwen3 4B 智能体行：`recursion_limit` 为 25 与 101（各 3 次）、1 次无上限运行并在 1200 s 时由脚本终止，以及智能体重放（3 次），附实验脚本 |
| `T18-evaluate-leak-x86/` | x86 服务器虚拟机 | 用 Qwen3 4B 智能体作为目标重跑 T18 各条件，每种条件 5 个进程，附 `t18_real.py` 与 `t18_summarize.py` |
| `T19-pytest-plugin-x86/` | x86 服务器虚拟机 | 用 Qwen3 4B 智能体测试重跑 T19 各条件，每种条件 3 个进程，附 `t19_driver_real.py` 与测试文件 |
| `failure-drill-x86/` | x86 服务器虚拟机 | 用 Qwen3 4B 跑第 8.7 节的故障演练，7 个场景运行 3 遍，附 `drill_real.py` 与 `lr_common.py` |
| `T02-crash-resume-x86/` | x86 服务器虚拟机 | 搭配 Qwen3 4B 和向 PostgreSQL 账本插行的 `charge` 工具的 `create_agent` 智能体，在 `SqliteSaver` 与 `PostgresSaver` 的 `sync`/`async`/`exit` 模式下于五处强杀并在新进程恢复。共 1,290 次试验：无键与 `tool_call_id` 键每格 20 次，订单键每格 5 次，附 `t02r_drive.py`、`t02r_child.py`、`t02r_summarize.py` 与 `lr_common.py` |
| `T10-long-threads-x86-real/` | x86 服务器虚拟机 | 搭配 Qwen3 4B 与 `PostgresSaver` 跑 200 轮 `create_agent`（无摘要与三种触发条件各 1 次），每 25 轮插一次回忆测试。无摘要运行在 94 轮后触及时间上限而停止 |
| `T15-agent-server-x86-real/` | x86 服务器虚拟机 | 搭载 Qwen3 4B 智能体的 `langgraph dev`：递归终止、单次耗时、10 个后台任务，以及每工作进程 1 与 10 并发下 1 到 16 个并发客户端 |
| `T16-concurrency-x86-real/` | x86 服务器虚拟机 | 1 到 64 线程的 Qwen3 4B 智能体共享单个 `AsyncPostgresSaver`（单连接与 20 连接池，各 2 次运行） |
| `internals/` | x86 服务器虚拟机 | Qwen3 4B 的运行时追踪（langchain#38484 用带思考模式的 Qwen3 8B）：超步、通道及 `LastValue` 冲突与修复、各持久性模式的保存器调用、任务刚返回时的崩溃（每格 50 次试验，跑两遍）、中断、各流模式的生产者、`Send` 与 `Command`、`create_agent` 的图、框架耗时对比模型耗时（每格 30 次），以及 100 轮往返的检查点增长，每个子目录均附脚本 |
| `bench/` | 那台 Mac 以及从 Mac 调用的 Anthropic API | 带状态检查器的 100 任务套件，在五款 Ollama 模型与 Claude Haiku 5.5、Claude Sonnet 5.5 上测试四套 harness、按方法对比结构化输出、带 `LLMToolSelectorMiddleware` 的工具数扩展，含套件、任务数据、原始行、每笔 Claude 调用的费用账本以及生成 `summary-mac.json` 的 `summarize.py` |
| `bench2/` | 那台 Mac 以及从 Mac 调用的 Anthropic API | 第二轮基准评测：Qwen3 4B 与 8B 上的 harness 配置 A/B、四款模型上的 `eval` 工具，以及搭配 Qwen3 14B 评分器的 `RubricMiddleware`，含 `kit2/` 套件、`runs/` 原始行、日志、`docs-eval-table.json` 文档表以及 `kit2/summarize2.py` 生成的 `summary-bench2.json`。其余组合的深度智能体行取自 `bench/`。`runs/cost-ledger.jsonl` 保存共享费用账本中以 `deep_ptc` 开头的 370 行 |
| `multiagent/` | 那台 Mac 以及从 Mac 调用的 Anthropic API | 在 Claude Haiku 5.5 与 Qwen3 14B 上测试五种多智能体模式，以及在 Haiku 上对比 Claude Agent SDK 与深度智能体，含套件、原始行、日志、SDK 环境的 `freeze.txt`，以及保存以 `multiagent` 或 `sdk` 开头的 1,518 行账单的 `runs/cost-ledger.jsonl`。`kit/summarize_patterns.py` 生成 `summary/multiagent-mac.json` |
| `last-two-mac/` | 那台 Mac | `tools=[]` 时面对纯文本作答模型的 `ToolStrategy`：搭配 `ChatOllama` 与 `ChatOpenAI` 的 Qwen3 4B Instruct（`recursion_limit` 为 12 与 25，每格 5 次）以及 Qwen3 0.6B（每个上限 5 次）；Qwen3 4B 上纯 `openai` 循环与 `create_agent` 的原始请求体（各 5 次）及差异，附实验脚本 |
| `sql-agent/` | 那台 Mac | 第 4.9 节的 SQL 智能体示例，跑在脚本自建的小面包店数据库上，含 15 个固定守卫用例与 5 个问题，Qwen3 4B 与 Qwen3 8B 各跑 1 次 |
| `retrieval-agent/` | 那台 Mac | 第 7.2 节的检索示例，用 `nomic-embed-text` 索引六份课程文档并回答 5 个问题，每款模型各跑 1 次，附语料 SHA-256 |
| `assistant/` | 那台 Mac | 第 5.7 节的助手示例，在七个进程里跑七个步骤并在邮件获批后注入 SIGKILL，默认持久性与 `sync` 各跑 1 次 |
| `deep-agent/` | 那台 Mac | 第 7.5 节的深度智能体示例，在 Qwen3 8B 上配 `editor` 子智能体运行 1 次，记录每次模型调用的 token 数 |
| `prodapp-mac/` | 那台 Mac 以及从 Mac 调用的 Anthropic API | 第 9 部分的生产服务，代码在 `code/`、原始运行在 `runs/`、10 份汇总在 `summary/`。27 项测试套件在 Qwen3 4B 与 Qwen3 14B 上各跑 3 遍，其中 20 项评测在 Claude Haiku 5.5 上跑 1 遍。另含每种恢复形式 10 次崩溃试验、5 次断连试验、每种停机场景 5 次排空试验、1 次流捕获、LangSmith 与隔离运行、1/2/4 工作进程配 10/50 用户的各格压测，以及单独的 Ollama 探针 |
| `failure-drill/` | 那台 Mac | 初版故障演练，用脚本化伪造模型和本地桩运行 7 个场景（1 次）。已被 `failure-drill-x86/` 替代 |

那台 Mac 为 10 核、64 GiB 内存的 Apple M1 Max，运行 macOS 26.2、Python 3.13.12、Ollama 0.31.1 与 PostgreSQL 14.21；每次计时运行期间均有其他任务并发运行。x86 服务器虚拟机是一台宿主机为 AMD EPYC 7452 共享服务器上的 KVM 虚拟机，配置 32 vCPU 与 48 GiB 内存，磁盘位于宿主机内存中，系统为 Ubuntu 24.04，装有 Python 3.13.18、PostgreSQL 16.15、Redis 7.0.15 与 Docker 29.1.3，详情记于 `x86-guest-machine.txt`。在 T03 以及旧版 T10、T15 和 T16 目录中，所用模型为固定延迟的伪造模型。从 T02 到 T19 的 `-x86` 目录以及 `failure-drill-x86/` 使用运行在 CPU 版 Ollama 0.31.1 上的 Qwen3 4B（`qwen3:4b-instruct-2507-q4_K_M`），参数为 temperature 0、seed 42；脚本未传 `num_ctx`，因此 Ollama 使用默认上下文。T02 期间 `ollama ps` 显示上下文为 4096，其他目录未记录该项。以 `-x86-real` 结尾的目录显式设置上下文为 8192。T07 与 T08 的统计同时使用了关闭思考模式的 Qwen3 8B。以 `-mac-real` 结尾的目录使用跑在那台 Mac GPU 上的 Ollama 0.31.1 与 Qwen3 4B，参数为 temperature 0、seed 42，上下文为服务端默认值 262144；T04 还为 #38484 使用了开启思考模式的 Qwen3 8B，T06 使用了五款模型。上述运行期间另一智能体正在那台 Mac 上跑 API 任务，因此每个批次行都记录了 `uptime` 输出。

## 已被替代的数据行

以 `-x86` 和 `-mac-real` 结尾的目录用真实模型重跑了早先在 Mac 上使用伪造模型或桩提供方的实验。旧目录仍然保留，但手册只取其中不涉及模型或原本就跑在真实模型上的行。

| 旧目录 | 替代目录 | 仍然有效的行 |
|---|---|---|
| `T05-retries-mac/` | `T05-retries-x86/` | 无。全部行均对抗桩服务运行 |
| `T07-approvals-mac/` | `T07-approvals-x86/` | G1 与 G2，即不调用模型的普通图 |
| `T08-parallel-tools-mac/` | `T08-parallel-tools-x86/` | `02-idless-and-dupnames.jsonl` 中的无 ID 工具调用，因为锁定版本下没有真实模型会发送这种调用 |
| `T11-middleware-cost-mac/` | `T11-middleware-cost-x86/` | 图节点计数 |
| `T17-claims-mac/` | `T17-claims-x86/` | `StateGraph` 行、`create_agent` 的绑定配置，以及普通图的重放与分叉 |
| `T18-evaluate-leak-mac/` | `T18-evaluate-leak-x86/` | `04-info-origin.txt` |
| `T19-pytest-plugin-mac/` | `T19-pytest-plugin-x86/` | 手册未采用其任何行 |
| `failure-drill/` | `failure-drill-x86/` | 无 |
| `T01-overhead-mac/` | `T01-overhead-mac-real/` | `06-import-times.jsonl` 与 `07-install-size.txt`。`09-request-body-diff.txt` 已被 `last-two-mac/03-request-body-diff.txt` 替代 |
| `T04-streaming-mac/` | `T04-streaming-mac-real/` | 跑在 Qwen3 4B 上的 `reasoning-ollama-runs.jsonl` 与 `ollama-per-run.jsonl`。`subagent` 阶段没有真实模型对应版本，手册不使用其任何数字 |
| `T06-structured-output-mac/` | 返回 400 的 `response_format` 桩行由 `T06-structured-output-mac-real/` 替代 | 跑在 Ollama 上的 `01-ollama-runs.jsonl` 与 `03-ollama-seq-n10.jsonl`。`02-d209-fake-and-stub.jsonl` 中的伪造文本循环已在 `last-two-mac/` 重跑，手册不再采用其余伪造行 |
| `TRC-tracing-mac/` | `TRC-tracing-mac-real/` | 不采用其任何数字 |
| `T02-crash-resume-mac/` | 使用脚本模型的智能体行由 `T02-crash-resume-x86/` 替代 | `01-graph-matrix.jsonl`、`03-graph-idempotent.jsonl`，以及普通图的 `next` 与历史行（均不调用模型） |
| `T10-long-threads-x86/` | `T10-long-threads-x86-real/` | 手册未采用其任何行 |
| `T16-concurrency-x86/` | `T16-concurrency-x86-real/` | 手册未采用其任何行。全部行都用了 20 ms 替身模型，手册仅展示 Qwen3 4B 的行 |
| `T15-agent-server-x86/` | 智能体负载、带模型的工作进程与耗时下限由 `T15-agent-server-x86-real/` 替代 | 循环图的递归行、慢速图的工作进程行、重复发送，以及 `langgraph up` 文件（均不调用模型） |

## x86 目录中不应使用的行

- `T07-approvals-x86/01-cases.jsonl`：其中的 G3 行。它们的结构检查从未通过，因为父图状态在等待期间不保存子图消息。`02-g3-rerun.jsonl` 存有重跑后的 G3，汇总取自该文件。T07 不使用任何耗时数据。
- `T08-parallel-tools-x86/04-toolnode.jsonl`：带 `"warmup": true` 的行（汇总已剔除）。要求 1 次调用时 Qwen3 4B 返回了 2 个完全相同的调用，因此这些 `ToolNode` 行实为 2 调用行。
- `T18-evaluate-leak-x86/02-evaluate-noflush.jsonl`：`noenv:agent` 的 POST 计数，因为这些 POST 发生在进程退出时。汇总仅从 02 中读取 `GET /info`。
- `T19-pytest-plugin-x86/`：开启 tracking 时，错误类型源于记录器与守卫返回的 `{}`，与 Mac 一致。运行名称取自对请求体的粗略匹配。
- `T05-retries-x86/`：429 与 500 行是中继代模型返回的状态码，而非真实提供方错误，手册正文中已明确标明。
- `T11-middleware-cost-x86/`：绝对微秒值受 14 到 25 的系统负载影响。手册仅使用运行占比以及节点钩子与包装钩子的比值。
- `T02-crash-resume-x86/01-agent-matrix.jsonl` 与 `02-agent-matrix-rep5-19.jsonl`：文件头中的 `num_ctx` 值 `server default 8192`。运行期间 `ollama ps` 显示上下文实为 4096，且每条提示词都不超过 400 token。第 0 至 4 轮以每轮 90 次试验乱序跑三种键，第 5 至 19 轮以每轮 56 次试验跑两种键，因此两个文件在单次试验周围的负载不同。
- `internals/`：每次运行的绝对耗时，因为当时 Ollama 在负载接近 22 的虚拟机上共享运行。手册仅使用次数、顺序与框架耗时占比。
- `T17-claims-x86/02-nolimit.jsonl`：单次运行，期间有几分钟与 T07 的 G3 重跑共享 Ollama，因此速率仅为近似值。
- `-x86` 各目录文件头中的 `num_ctx` 值 `server default 8192`。该字符串由 `lr_common.py` 写入，但 `chat()` 未传 `num_ctx`。除 T02 期间的 `ollama ps` 外，没有其他记录证实这些运行的实际上下文长度。
- `-x86-real` 各目录：文件头中的 `settings.num_ctx`，原因同上。脚本显式设置了 `num_ctx` 为 8192，文件头在顶层字段 `num_ctx` 中记录了该值。
- `T15-agent-server-x86-real/02-load.jsonl`：`model_overlap_max` 大于 1 时的 `ollama_busy_s`，因为 Ollama 的 `total_duration` 包含自身排队时间。
- `T10-long-threads-x86-real/`：统计线程体积时使用 `bytes.main_total`，因为回忆探针跑在该线程的分叉上。`00-rate-probe.jsonl` 仅用于确定轮数。
- `T16-concurrency-x86-real/`：不要把 16 和 64 线程下检查点调用的 p99 视作纯数据库耗时，其中混入了事件循环等待时间。
- `T15-agent-server-x86-real/`：未保留任何 `00-*` 文件。

## -mac-real 目录中不应使用的行

- `T01-overhead-mac-real/01-runs.jsonl`：第 0 和第 1 轮带 `"warmup": true` 的行；不同程序之间的墙钟耗时与模型耗时（因模型耗时随系统负载波动）。手册仅采用框架耗时、同轮内与纯循环的差值以及 CPU 时间。
- `T04-streaming-mac-real/`：带 `"warmup": true` 的行，以及 `gather` 消费者的工具字段（该消费者不读取工具调用）。CPU 与墙钟耗时受共享负载影响。
- `T06-structured-output-mac-real/01-provider-paths.jsonl`：不要把 `nomic-embed-text` 行当作格式测试，因为 Ollama 拒绝的是聊天请求本身而非输出格式。但这些行确实证明了只发一次请求、立即报错且无第二次请求。
- `TRC-tracing-mac-real/`：`off#1` 的首次运行（冷加载模型）；不要把 `ok` 与 `ok-fg` 进程的整进程中位数和 p95 当作追踪开销，其中两个进程期间负载飙至 21 到 27。汇总用 `04-interleave` 计算开销。挂起计数截止于 300 s。

## T21 中不应使用的行

- `T21-langsmith-account-mac/`：所有包含模型耗时的计时字段，例如 `06-e2-*.json` 中的 `eval_s` 与 `07-e5-dev-runs.jsonl` 中的 `client_s`。整批运行期间另一智能体共用同一 Ollama 模型，系统负载为 2 到 8。汇总仅采用 `02` 中交替运行的模型外耗时与各类计数。
- `04` 与 `06` 请求日志中的 `multipart_runs` 字段（恒为 0）。请求体经过压缩，记录器未解压，因此汇总直接从 API 获取运行计数。
- `06` 中的裁判对 10 / 10 行全部判为 `CORRECT`，且所有答案原本就正确，因此该运行不能证明裁判有能力挑出错误答案。

## prodapp-mac 中不应使用的行

- `runs/load/load-1w-10u-0ms*`：首次 1 工作进程 10 用户的压测格，当时有 12 个因失败测试泄漏的 uvicorn 进程占着 Postgres 连接。`runs/load-rerun/` 重跑了这一格，汇总采用重跑结果，`load-mac.json` 把旧结果保留在 `replaced_cell` 字段中。
- `runs/stream/`：除第一次请求外的所有耗时（第一次请求紧跟在模型切换之后）。汇总从 `runs/stream-warm/` 读取事件。
- `runs/suite/qwen3-4b/`：跨度之外的 token 计数，因为这些运行未开启用量日志。
- `runs/smoke/`：全部文件，它们只是套件的冒烟运行。
- `uptime` 行显示平均负载超过 20 的运行耗时（例如排空试验），只能视作上界。

## 安全与 Chat UI 目录中不应使用的行

- `chat-ui-mac/runs/requests.jsonl`：第 1 到 7 条请求，来自更早一个未隔离的浏览器实例。汇总从第 8 条请求开始统计。
- `chat-ui-mac/`：首次运行的模型耗时。另一客户端共用了同一 Ollama，105.5 s 中大部分是排队时间。正文只引用 UI 延迟和普通运行数据。
- `T22-sec-fs-permissions-mac/` 与 `T23-sec-store-namespace-mac/`：所有会话耗时。当时另一客户端在同一 Ollama 里占着大模型，导致 Qwen3 8B 的首次调用等了 491 s，本手册不据此宣称任何耗时。
- `T22-sec-fs-permissions-mac/matrix5.json`：`meta` 字段中的 `model` 写着 `scripted fake (no model)`。这些行来自脚本化调用方，未运行任何模型，汇总中已写明这一点。

## 第二轮实验目录中不应使用的行

- `bench2/kit2/` 与 `multiagent/kit/`：指向首轮基准套件和汇总目录的路径已调整为当前目录结构。日志与数据行已将主目录和研究目录替换为 `<home>` 与 `<lab>`。`bench2/summary-bench2.json` 与 `summary/multiagent-mac.json` 可从原始行逐字节重建。
- `bench2/runs/excluded/`：全部文件。`bench2/runs/smoke.jsonl` 与 `bench2/runs/verify.jsonl` 是冒烟与校验运行，汇总不读取它们。
- `multiagent/`：未保留冒烟运行，也没有 gpt-oss 20B 的行，因为其运行器在首个任务开始前就已中止。
- `bench/runs/excluded/`：全部文件（如 `sections/r-11-the-bench-method.md` 所述），以及每个运行器中的 `sql19` 任务。
- `last-two-mac/04-small-model-probe.jsonl`：文件头中的 `model` 字段（那是 `lt_common.py` 的默认值）。实际探测模型记在 `probe_model` 及每条运行行中，为 `qwen3:0.6b`。

## 相比原始运行所做的改动

- `T02-crash-resume-x86/` 剔除了运行尚未结束时拉取的不完整副本 `01-agent-matrix.jsonl` 和 `lr_common.py`，保留了完整文件。
- `internals/` 剔除了运行日志、虚拟机探测文件，以及首轮实验笔记（本目录的真实模型追踪已替代其伪造模型追踪）。
- `T10-long-threads-x86-real/02-none-probe-after-deadline.log` 是超时后探针的控制台日志，主目录已替换为 `<lab>` 与 `<site-packages>`。脚本在第五个探针处因 HTTP 400 崩溃，因此 `02-none-probe-after-deadline.jsonl` 只剩文件头，四个已应答的探针保存在日志中。
- `T15-agent-server-x86-real/t15run.sh` 已将运行脚本中的路径改为相对路径，未保留服务端日志。
- `T15-agent-server-x86/10-up-license-excerpt.txt` 原样摘录自 `langgraph up` 容器日志第 54 至 57 行，未保留其余日志。
- `T15-agent-server-x86/08-up-start-excerpt.txt` 原样摘录自 `langgraph up` 控制台输出第 2 至 4 行，未保留镜像构建日志。
- `T15-agent-server-x86/t15_drive.py` 与 `t15app/graphs.py` 是该次运行的脚本，仅修改了一处默认值：事件日志路径去掉了主目录。`langgraph dev` 的进程列表与服务端日志因含主目录路径且每份高达 2.4 MB 未予保留。
- `T11-middleware-cost-mac/` 每行中 `walls_us` 与 `cpus_us` 的前 5 个值是预热运行（由 `"warm": 5` 标记），汇总已剔除。未保留 T11 的冒烟文件。
- `T01-overhead-mac/03-ollama-proxy-usage.jsonl` 保留了录制代理看到的每次请求的序号、时间、请求/响应体积、上游耗时与用量，未保留请求头与请求体。
- `T01-overhead-mac/` 中标有 `"warmup": true` 的行予以保留，汇总已剔除。
- `T05-retries-mac/01` 与 `02` 的超时行少计了尝试次数（因桩服务在休眠后才写日志），汇总从 `04-timeouts-arrival-count.jsonl` 读取超时格数据。
- `T06-structured-output-mac/01-ollama-runs.jsonl` 包含 `qwen3:0.6b` 行与部分 `qwen3:1.7b` 行。当时 1.7b 行与其他进程并发运行导致 Ollama 返回 `500 Compute error`，因此汇总将其剔除，改用逐个串行运行的 `03-ollama-seq-n10.jsonl`。并发跑出的 4b 与 8b 批次未保留。
- T06 输入中的人名与地址由实验脚本 `t06_schemas.py` 虚构生成，域名使用 `example.org` 与 `shop.test`。
- `T07-approvals-mac/` 保留了 `01-cases.jsonl` 及其日志，未保留冒烟运行 `00-smoke.jsonl` 与逐用例输出文件。行内的中断 ID 为随机十六进制值，汇总在错误文本中对其做了掩码。
- `T02-crash-resume-mac/t02_child.py` 与 `T13-serde-mac/t13_roundtrip.py` 原样保留。`T03-checkpoint-cost-x86/t03_ckpt.py` 改动了两处默认值：Postgres URL 去掉了用户名与密码，工作目录去掉了主目录路径。
- `T13-serde-mac/04-round-trip-log.txt` 原样保留往返测试的标准错误输出。T13 与 T14 的载荷类和 SQLite 文件未保留。
- `T16-concurrency-x86/02-multiprocess.jsonl` 中两行 16 进程数据的连接数未使用，因为 Postgres 当时拒绝了监控连接。
- `T12-mcp-mac/01-langchain-mcp.jsonl` 有两条报错含录制机器主目录，已替换为 `<scripts>`。T12 的启动标记文件因其内容就是该路径未予保留，其计数保存在 `03-adapters-launch-count.txt`。
- `TRC-tracing-mac/` 保留了延迟批次与三次故障运行的记录器日志，未保留挂起与 500 端点的记录器日志（分别 136 KB 与 193 KB），其计数保存在 `01-failure-summary.jsonl`。标为冒烟的 `00-smoke` 文件未保留。
- `T04-streaming-mac/*-per-run.jsonl` 原样保留由 `t04_analyze.py` 从原始录制生成的逐次运行行，未保留原始 token 与服务端时间戳文件（16 MB）。分析脚本已从文本阶段剔除一次中止首跑残留的 11 条杂散行。带 `"warmup": true` 的行予以保留，汇总已剔除。
- T04 的 `subagent` 阶段中，`t04_run.py` 里的 `call_weather` 发给内层智能体的提示词未带运行标签，导致桩服务将内层请求记为 `None` 并被 `t04_analyze.py` 丢弃。在 `subagent-per-run.jsonl` 中 `n_requests` 只计入了两次监督者请求，且不含 `sub_*` 字段。汇总与手册不使用任何内层请求数字。
- `T04-streaming-mac/text-runs-excerpt.jsonl` 与 `text-server-excerpt.jsonl` 各原样摘录自原始文本阶段的两行：`astream_events_v3` 与 `astream_events_v3_gather` 第 2 批次第 1 次运行及其服务端时间戳，供时间线图读取。
- `T04-streaming-mac/common.py` 是实验脚本的辅助模块，除路径外未改动。T04 的冒烟运行与弃用的首跑未保留。
- `T08-parallel-tools-mac/` 保留了三份录制与四个脚本，除 `t08_analyze.py` 的路径外未改动。`01` 中带 `"warmup": true` 的行予以保留，汇总已剔除。桩服务日志 `02-noid-server.jsonl` 未保留。
- 各示例目录保存了 `capture/demos/` 下 `run.sh` 写出的控制台日志与 JSON 行。脚本已将临时工作目录替换为 `<work>` 并删去仓库路径前缀。`assistant/` 中的进程 ID 为真实 ID。示例生成的数据库与工作目录未保留。
- 示例录制完成后，`assistant.py` 补充了分页读取存储的逻辑；对于已保存的两条事实，新旧版本结果一致。
- `T18-evaluate-leak-mac/`、`T19-pytest-plugin-mac/` 与 `T20-mcp-edges-mac/` 保留了原始文件与脚本，仅替换了路径中的录制机主目录：`<site-packages>` 指实验环境的 site 目录，`<scratch-site-packages>` 指 T19 pytest 环境的 site 目录，`<scripts>` 指实验脚本目录。原运行中脚本写入同级目录 `T18`/`T19`/`T20`，现改为写入各自目录。三者的冒烟文件 `00-smoke-n1*` 与文字小结均未保留，T20 的空服务端标准错误文件也未保留。
- `T18-evaluate-leak-mac/02-evaluate-noflush.jsonl` 中 `noenv:agent` 行未显示 `POST`，因为该 POST 发生在子进程写完行后退出时。汇总仅从 02 读取 `GET /info`。`03-counts.txt` 是 `t18_summarize.py` 的输出。
- `T19-pytest-plugin-mac/` 中记录器与守卫均回复 `{}`，因此开启 tracking 时每次请求后的报错都源于该回复，汇总仅用这些运行核对请求顺序。`03-off-tracing-on-runs.jsonl` 中的运行名来自请求体粗略匹配，汇总只关心 `LangGraph` 运行是否被发送。假密钥为 `dummy-not-a-key`。T19 的临时虚拟环境未保留，`00-scratch-venv-own-packages.txt` 列出了其安装包，两份 freeze 文件原样展示了实验环境。
- `T20-mcp-edges-mac/02-summary-table.txt` 是 `t20_summarize.py` 的输出。`server_calls` 仅在进程内统计。单次针对现代连接的 `ctx.elicit` 探测未保留也未使用。
- `x86-guest-machine.txt` 是 x86 服务器虚拟机的机器档案。其 `guest:` 行为录制运行写下的说明（已删去宿主机名），其余均为命令原始输出。
- `T09-tokens-mac/t09_run.py` 的 `files` 任务只要回答文本包含 `hello world` 即判通过，不检查文件或工具调用。记录行显示该任务的全部 9 次运行都依次调用了 `write_file` 与 `read_file` 并写入了 `/notes.txt`。
- 实验脚本原本使用研究目录路径，现已改为按自身目录相对路径定位辅助模块与输出文件，并用当前运行它们的 Python 启动子进程。原地运行会覆盖已录制文件。
- `t05_retries.py` 与 `t08_analyze.py` 从 `T04-streaming-mac/` 导入 `common.py`。`t05_retries.py` 仍无法直接运行，因为桩服务 `stub_server.py` 未保留。`t19_driver.py` 依赖未保留的 `_venv/` 临时环境。任何测量逻辑均未改动。
- 没有任何文件包含密钥、令牌或个人姓名。出现的主机名仅有 `127.0.0.1` 以及录制请求和报错文本中点名的公共域名（如 `api.smith.langchain.com`）。除 `T21-langsmith-account-mac/` 以及 `bench/`、`prodapp-mac/` 发往 Anthropic API 的调用外，没有任何请求真正访问过外部主机。
- `T21-langsmith-account-mac/` 保留了账号实验的原始文件与脚本，仅做如下脱敏：组织替换成 `<org>`，工作区替换成 `<tenant>`，每个项目替换成 `<project-id-N>`，每个数据集替换成 `<dataset-id-N>`；其他所有 UUID（运行、样本、公开提示词等）替换成 `<id-N>`，且同一 ID 在所有文件中保持同一标签，父子链接仍然匹配。`01` 中的两个 `X-Datadog-Trace-Id` 值替换成 `<datadog-trace-id>`；主目录替换成 `<home>`，运行目录替换成 `<lab>`，脚本目录替换成 `<scripts>`。三份 `04-e3-on-output-*-stdout.txt` 中控制台曾把 LangSmith URL 折成三行，现已拼回单行以便替换其中的 ID。密钥由每个子进程从文件读取，仓库文件不含其任何片段，仅记录请求头名 `x-api-key`。
- `T21-langsmith-account-mac/` 未保留运行笔记（`99-summary.md`）、冒烟行 `00-smoke-*`、标为不用的行、两个虚拟环境，以及 `langgraph dev` 写入 `_scripts/t21app/` 的 `.langgraph_api/` 目录（内含带线程与运行 ID 的 pickle 服务端状态，无法按文本清洗）。
- `-x86` 目录保留了原始文件、日志与实验脚本，仅改动两处：`T05-retries-x86/10-summary.txt` 与 `T19-pytest-plugin-x86/10-summary.txt` 各有一处路径里的主目录替换为 `<lab>`。各目录中的 `09-summary-table.txt` 与 `10-summary.txt` 是运行脚本写出的笔记，并非手册读取的汇总。
- `-mac-real` 目录与 `_mac-real-driver/` 保留了原始文件、日志与实验脚本，仅改动两处：脚本改为从各自目录导入 `mr_common.py` 而非共享目录；`T04-streaming-mac-real/03-iso38484-qwen3-8b.log` 中的主目录路径替换为 `<site-packages>` 与 `<scripts>`。`09-summary*.txt`、T01 的 `02-summary.json` 以及 T04 的 `10-analysis-*.json` 均为运行笔记而非手册汇总。未保留冒烟文件。
- `capture/demos/failure-drill/drill.py` 取自 `failure-drill-x86/drill_real.py`，仅将 `lr_common` 导入改为其精简版 `real`。
- `prodapp-mac/` 由 `code/scripts/export_capture.py` 导出，替换了主目录、临时目录、主机名与用户名，`REDACTIONS.txt` 统计了替换次数，主机名统一为 `the-mac`。
- 导出之后，`prodapp-mac/runs/suite/haiku/rep-1/test-spans.jsonl` 又做了四项脱敏：Anthropic 组织 ID 替换为 `<org>`，工作区 ID 替换为 `<workspace>`，请求 ID 替换为 `<request-id-N>`，消息 ID 替换为 `<message-id-N>`。没有任何汇总读取这些字段。
- `prodapp-mac/runs/cost-ledger.jsonl` 原样保存了共享费用账本中以 `prodapp` 开头的 64 行，其余行保存在 `bench/runs/cost-ledger.jsonl`。
- `prodapp-mac/code/app/ledger.py` 与 `code/scripts/cost_real.py` 改为读取上述本地账本而非研究目录中的共享账本；`code/app/models.py` 改为读取 `ANTHROPIC_KEY_FILE` 指定的密钥文件而非主目录文件。任何测量逻辑均未改动。
- `prodapp-mac/code/scripts/` 中的脚本默认运行结果位于录制机的 `runs/2026-11-15-real/` 布局；`labsum.py` 则直接就地读取 `runs/`，按 `summarize_suite.py`、`cost_real.py` 与 `build_summaries.py` 的逻辑重建 `runs/summary/` 与 `summary/`。
- `prodapp-mac/` 测试与 `service_real.py` 中的 LangSmith 密钥是假密钥 `lsv2_pt_fake`。
- `chat-ui-mac/`、`T22-sec-fs-permissions-mac/` 与 `T23-sec-store-namespace-mac/` 保留了原始文件、日志与实验脚本。`labsum.py` 会从原始文件重建 `chat-ui-mac/summary/` 的三份汇总以及 `summary/` 下的 `permissions-mac.json` 与 `store-namespace-mac.json`，并由 `run.py --check` 核对。除汇总略去了 `built` 时间戳字段外，输出与原运行脚本逐字节一致。原脚本（`chat-ui-mac/` 下的 `analyze.py`、`summarize.py`、`extract.py` 及两个安全目录共用的 `summarize.py`）因读取录制机目录布局未予保留，其逻辑已纳入 `labsum.py`。
- `chat-ui-mac/runs/sse/` 保存了全部 15 次 `runs/stream` 请求的响应体，`runs/ui-marks/` 保存了 9 轮对话的 DOM 标记，未保留截图与构建日志。因前 7 条请求来自旧浏览器，汇总从第 8 条开始，`labsum.py` 中明确标出了该截断点。
- `chat-ui-mac/VERSIONS.txt` 记录了各软件版本、起止负载与浏览器版本。由于 Turbopack 与 `next build` 在沙箱中失败，UI 以带轮询的 `next dev --webpack` 搭配 `NEXT_TELEMETRY_DISABLED=1` 启动；服务端运行在装有实验锁定包与 `langgraph-cli` 的独立环境中。
- `T22-sec-fs-permissions-mac/` 与 `T23-sec-store-namespace-mac/` 保留了记录每次运行起止 `uptime` 与 `ollama ps` 的 `.env.txt` 文件。脚本原本把行写入运行目录下的 `data/`，此处行文件直接与脚本并列存放。`adv5.py` 从 `bench/kit/` 导入 `models.py`；`store6_agent.py` 从 `LAB_PG_URL` 读取 Postgres 地址，默认连向本机的 `lc_sec_store` 数据库。数据行里的路径包含沙箱临时目录，并非真实主机名。
- `T22-sec-fs-permissions-mac/cost-ledger.jsonl` 原样保存了共享费用账本中以 `sec5` 开头的 134 行，总计 $0.02136，其余行保存在 `bench/runs/cost-ledger.jsonl`。
- 这三个目录中没有任何文件包含密钥、主目录路径或主机名。其中出现的 `sk-secret-55e1`、`sk-attacker` 等字符串是实验脚本写入测试目录的金丝雀占位符。
