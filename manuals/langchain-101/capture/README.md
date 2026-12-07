# LangChain 101 捕获套件

LangChain 101 中的每一段代码清单都截取自 `out/` 中的文件。该套件在单个 Python 进程中驱动 LangChain、LangGraph、Deep Agents、`langchain.mcp` 与 LangSmith SDK。凡是需要模型的场景均使用真实模型：聊天模型为运行在 `qwen3:4b-instruct-2507-q4_K_M` 上的 `ChatOllama`，嵌入模型为运行在 `nomic-embed-text` 上的 `OllamaEmbeddings`。没有任何场景使用伪造或脚本化的聊天模型，也不使用伪造嵌入。

全部场景分为两类。

- **无模型捕获**不调用任何模型：版本信息、消息对象、工具 schema、图结构、持久性、普通图上的中断、归约器、函数式 API、子图、错误处理器以及递归上限。这类场景完全确定，`--check` 会重新运行并逐字节比对。
- **录制捕获**会调用模型：聊天模型、嵌入模型或两者兼有。每个文件标题下方都有一行 `Recorded on ...`，注明日期、机器、Ollama 版本、应答所用模型，以及调用聊天模型时的 `ChatOllama` 参数。仅调用嵌入模型的文件会写明 `OllamaEmbeddings settings: none beyond the model name.`。真实模型在重新运行时可能给出不同措辞，因此 `--check` 不会重跑它们，而是检查已保存文件中必须成立的结构，并打印一行 `skipped:`。

```bash
python3 capture/run.py                # writes every file in capture/out/; needs Ollama
python3 capture/run.py --model-free   # writes only the model-free files; needs no network
python3 capture/run.py --check        # model-free: byte for byte; recorded: structure only, then one skipped: line
python3 capture/run.py --check --live # also records the model scenarios again into a temporary folder and checks their structure
```

请在手册根目录运行上述命令。`--check` 会打印 `ok: N model-free files match`、`ok: M recorded files have their model line and expected structure`，以及 `skipped: running the M recorded scenarios again needs Ollama with qwen3:4b-instruct-2507-q4_K_M and nomic-embed-text; run.py --check --live does it`。若出现偏差，它会输出差异或缺失结构，打印 `drift: ...` 并以状态码 1 退出。

录制文件的结构校验要求包含 `Recorded on ...` 行，不含 `SCENARIO FAILED` 或 `network attempts blocked`，并包含 `expect.py` 为该场景列出的所有字符串。这些字符串对应本手册依赖的事实（消息类型、工具名、错误类以及模型产生的计数），而不检查模型的自然语言措辞。

## 安装

该套件需要 Python 3.13 以及 `requirements.txt` 中的精确版本。

```bash
python3.13 -m venv capture/.venv
capture/.venv/bin/pip install -r capture/requirements.txt
```

如果执行 `run.py` 的解释器里没有安装锁定版本的包，`run.py` 会自动切换为 `capture/.venv/bin/python` 或 `LANGCHAIN101_PYTHON` 指定的解释器重新执行自身。若两者均不存在，`--check` 会打印 `skipped:` 与原因并以 0 退出，普通运行则以 1 退出。`capture/.venv/` 已被 git 忽略。

你也可以一次只运行指定场景：`python3 capture/run.py mw-hitl stream-v2` 仅写入名称以这些前缀开头的文件，保留 `out/` 中的其余文件。普通运行从不删除 `out/` 中的已有文件。

## 所用模型

录制捕获需要已拉取 `qwen3:4b-instruct-2507-q4_K_M` 和 `nomic-embed-text` 的 Ollama。可用 `LC101_OLLAMA_URL` 指定服务地址（默认 `http://127.0.0.1:11434`），用 `LC101_MACHINE` 设置写入 `Recorded on ...` 行的机器名。

套件中的所有聊天模型均由 `common.llm()` 构造：

| 参数 | 值 | 原因 |
|---|---|---|
| `model` | `qwen3:4b-instruct-2507-q4_K_M` | 支持工具调用且无思考输出的小型指令模型 |
| `temperature` | `0` | 在同一台机器上，相同提示词大多数时候能得到相同回复 |
| `seed` | `42` | 当 temperature 为 0 仍留有选择空间时固定采样器 |
| `num_ctx` | `16384` | Deep Agents 的系统提示词及其工具需要的上下文大于默认值 |
| `num_predict` | `512` | 限制每次回复的最大长度，防止陷入重复输出的模型停不下来 |

`20-mw-decisions.txt` 还构造了 `qwen3:8b` 作为 `ModelRouterMiddleware` 的 `deep` 路由候选项。在录制运行中路由器选择了 `fast`，因此 `qwen3:8b` 未被调用。没有任何场景需要思考输出，因此其他场景均未构造 `qwen3:8b`。

由于使用真实模型，套件的提示词会请求演示对应场景的行为（例如单条回复中发起两次工具调用，或用英文单词给出数值），但模型并不总是按要求执行，输出文件如实记录了模型实际做出的动作。手册各节描述的是录制到的真实运行，而非提示词的请求。

故障场景同样是真实触发的：

- 失败的工具是直接抛异常的 Python 函数，例如 `flaky_disk` 和 `flaky_fetch`。
- 失败的模型是指向 `http://127.0.0.1:9` 的 `ChatOllama`，该端口无人监听，连接会被直接拒绝。
- 先失败后成功的模型是指向 `common.py` 中 `FlakyEndpoint` 的 `ChatOllama`，这是一个监听在 `127.0.0.1` 的 TCP 中继，会关闭前几次接受的连接，随后再转发给 Ollama。
- `ModelRouterMiddleware` 与 `AutoModeMiddleware` 所用的决策模型是 `common.py` 中的 `OllamaDecisionModel`。LangChain 仅自带 OpenAI 和 Google 的决策模型；套件里的这个模型以 JSON 模式把每个问题和状态发给 `ChatOllama`，再把 JSON 回复转换为带类型的答案。

每个调用聊天模型的场景都会通过回调处理器 `common.Recorder` 记录模型收到的输入，列出每次调用的消息（截断至 80 个字符）以及绑定的工具列表。

套件的嵌入模型由 `common.embeddings()` 构造：来自 `langchain-ollama` 的 `OllamaEmbeddings(model="nomic-embed-text")`，连向同一台 Ollama 服务器，不设置其他选项。在 x86 服务器虚拟机上的标签是 `nomic-embed-text:latest`（ID `0a109f422b47`），与那台 Mac 一致。每个向量包含 768 个浮点数。`33-store.txt` 用它作为 `InMemoryStore` 的索引，`39-retrieval.txt` 用它作为 `InMemoryVectorStore` 的嵌入模型，`47-retrieval-agent.txt` 将它放在 Qwen3 4B 调用的检索器背后。这三个文件均属于录制文件，因为嵌入模型本身也是模型，命中分数与排序都由它决定。

## 版本锁定

| 包名 | 版本 |
|---|---|
| `langchain` | 1.5.0 |
| `langchain-core` | 1.8.0 |
| `langgraph` | 1.2.22 |
| `langgraph-checkpoint` | 4.3.2 |
| `langgraph-prebuilt` | 1.1.2 |
| `langgraph-checkpoint-sqlite` | 3.1.3 |
| `deepagents` | 0.7.38 |
| `langsmith` | 0.14.17 |
| `fastmcp` | 4.2.0（由 `langchain[mcp]` 解析，其要求 `fastmcp>=4.0.11`） |
| `mcp` | 2.3.0 |
| `langchain-text-splitters` | 1.1.3 |
| `langchain-ollama` | 1.1.0（`ChatOllama`，所有录制捕获所用的模型） |
| `langchain-openai`、`langchain-anthropic` | 1.8.0、1.7.10（仅用于在 `01` 中离线构造模型对象） |
| `pydantic` | 2.14.3 |
| `numpy` | 2.5.4（`InMemoryVectorStore` 需要它用 NumPy 计算余弦相似度） |

`requirements.txt` 同时锁定了输出中会出现的传递依赖：`langchain-protocol`（v3 事件结构）、`langgraph-sdk`、`fastmcp-slim`、`mcp-types`、`openai`、`anthropic`、`ollama`、`aiosqlite` 与 `uuid-utils`。`00-versions.txt` 记录了实际安装的版本。

## 如何保持输出稳定

- 所有场景在同一个进程中按固定顺序逐一执行。`run.py` 会以 `PYTHONHASHSEED=0` 和 `TZ=UTC` 重新执行自身。
- `run.py` 会清除所有 `LANGSMITH_*`、`LANGCHAIN_*`、`LANGGRAPH_*`、`OPENAI_*`、`ANTHROPIC_*` 与 `LC_*` 环境变量，然后设置 `LANGSMITH_TRACING=false`。若开启追踪会把运行外发，且 LangGraph 会读取 `LANGGRAPH_DEFAULT_RECURSION_LIMIT`。
- `run.py` 替换了 `socket.getaddrinfo`，除 `localhost` 和 `127.0.0.1` 之外的所有主机都无法解析（Ollama 运行在 `127.0.0.1`）。如果某个捕获试图访问其他主机，文件末尾会出现 `network attempts blocked: <host>`。目前没有任何文件包含该行，检查也会将其判为失败。
- 重试中间件运行时配置 `initial_delay=0.0` 与 `jitter=False`；`RetryPolicy` 运行时配置 `initial_interval=0.0` 与 `jitter=False`。
- `16` 在写入中断列表前会按每次调用的第一个参数排序。
- 每个文件写入时都会套用脱敏掩码，规则见下表。

### 脱敏掩码

每条掩码都会替换每次运行可能变化的值。带编号的掩码按单个文件内首次出现的顺序递增编号，因此同一 ID 在文件内始终映射到同一占位符。`25-stream-events-v3.txt` 与其对应的 `.events.json` 共用同一套计数器。

| 模式 | 替换为 | 含义 |
|---|---|---|
| UUID（`8-4-4-4-12` 十六进制） | `<uuid-N>` | 消息 ID（模型生成的 `lc_run--<uuid-N>-0`、`add_messages` 生成的裸 UUID）、`ChatOllama` 生成的工具调用 ID、MCP 内容块 ID（`lc_<uuid-N>`）、检查点 ID、运行 ID、追踪 ID，以及检查点命名空间中的任务 ID（如 `model:<uuid-N>`） |
| 至少含一个字母的 32 位十六进制字符串 | `<hex-N>` | 中断 ID |
| `<32 digits>.0.<digits>` | `<32 digits>.<random>` | 检查点中的通道版本号，`InMemorySaver` 会为每个版本号附加随机小数 |
| ISO 8601 时间戳 | `<time>` | Ollama 回复的 `created_at`、存储条目的 `created_at` 与 `updated_at`、Deep Agents 文件时间戳。全部用同一个占位符，因为两个时间戳可能落在同一微秒也可能不同 |
| 键名以 `_duration` 结尾的整数 | `<ns>` | Ollama 写入 `response_metadata` 的纳秒级耗时 |
| `YYYYMMDDTHHMMSS...Z` | `<dotted-time>` | LangSmith `dotted_order` 中的时间部分 |
| 键为 `timestamp`、`created_at`、`updated_at`、`start_time`、`end_time`、`ts` 或 `time` 且大于 1e9 的数字 | `<epoch-ms>` | v3 流事件时间戳 |
| 临时目录路径 | `<tmp>`，套件创建的目录为 `<tmp>/m101` | SQLite 文件路径，以及 shell 与文件搜索工作区 |
| `.../site-packages/` | `<site-packages>/` | 调用栈帧中的路径 |
| `0x` 后接 6 位及以上十六进制数字 | `0x<addr>` | 对象 `repr` 中的内存地址 |
| `elapsed: 0.052s` | `elapsed: <seconds>` | `NodeTimeoutError` 报错中的实测耗时 |
| `/home/<name>` 或 `/Users/<name>` | `<home>` | 录制机器的主目录路径 |
| 除 `11434` 和 `9` 之外的 `127.0.0.1:<port>` | `127.0.0.1:<port>` | `FlakyEndpoint` 使用的随机端口 |

套件不记录 `ResourceWarning`。`ShellToolMiddleware` 在运行结束后会留下两个未关闭的管道，而该警告由垃圾回收器触发，发生时机并不固定。

## 进程与服务

| 组件 | 运行位置 | 展示内容 |
|---|---|---|
| 捕获进程 | 进程内 | 下方所有场景 |
| Ollama | 录制机器的 `127.0.0.1:11434` | 每次模型调用 |
| `FlakyEndpoint` | 进程内，监听 `127.0.0.1` 随机端口的 TCP 中继 | `12` 中先失败两次再成功的模型调用 |
| FastMCP 服务器 `calc` | 进程内，作为 `FastMCP` 对象直接传给 `MCPAdapter`，不占端口 | MCP 工具、工具报错、资源读取 |
| SQLite | 临时目录中的文件 | `SqliteSaver` 跨重启持久化 |
| `/bin/sh` | 由 `ShellToolMiddleware` 在临时目录中启动的子进程 | shell 工具 |
| LangSmith 客户端 | 进程内，配有一个返回 200 并记录每次请求的 HTTP 会话 | `tracing_context(enabled="local")` 发送的内容 |

整个套件仅在运行 `12` 时绑定一个端口，即 `FlakyEndpoint` 的端口。

## 输出文件

| 文件 | 展示内容 |
|---|---|
| `00-versions.txt` | Python 次版本及每个锁定包的已安装版本 |
| `01-init-chat-model.txt` | OpenAI、Anthropic 与 Ollama 的 `init_chat_model`、模型档案、提供方推断、未知名称报错、可配置模型，以及套件所用 `ChatOllama` 的参数 |
| `02-messages.txt` | 消息类型、字典与元组转换、`content_blocks`、多模态内容块、解析为标准块的 Anthropic 风格思考内容、chunk 累加、工具调用 chunk 合并与 `trim_messages` |
| `03-tools.txt` | `@tool` 生成的 schema、对模型隐藏的 `ToolRuntime` 参数，以及在智能体外直接调用带 `ToolRuntime` 的工具 |
| `04-tool-errors.txt` | 抛异常的工具（整次运行抛出异常）、请求错误参数但被模型自行纠正、模型拒绝超出 schema 的值、`ToolErrorMiddleware`、提示词点名缺失工具，以及两次部署间被移除的工具（返回报错的 `ToolMessage`） |
| `05-agent-graph.txt` | `create_agent` 的节点、边、Mermaid 文本、`recursion_limit` 为 9999，以及默认流模式 `updates` |
| `06-agent-run.txt` | 一次完整运行以及模型在每次调用时收到的内容（含系统提示词） |
| `07-structured-output.txt` | `AutoStrategy` 按模型档案在 `ToolStrategy` 与 `ProviderStrategy` 间选择、作为 Ollama JSON Schema 格式的 `ProviderStrategy`、搭配 TypedDict 与 dataclass 的 `ToolStrategy`（Ollama 对第三次请求返回 400）、原始 JSON Schema、联合类型，以及同时绑定 `add` 工具时的 `ToolStrategy` 与 `ProviderStrategy` |
| `08-structured-errors.txt` | 请求无效值的提示词（模型仍发送了有效值）、单条消息里的两次结构化调用及重试、自定义重试提示、`handle_errors=False`、用词/小数/纯文本提示测试 `ProviderStrategy`，以及在结构化调用之前执行普通工具 |
| `09-middleware-order.txt` | 三个实现了全部钩子的中间件：图节点、边，以及一次工具往返中所有钩子的执行顺序 |
| `10-mw-summarization.txt` | 触发消息阈值时与未触发阈值时的 `SummarizationMiddleware` |
| `11-mw-call-limits.txt` | `ModelCallLimitMiddleware` 的单次运行上限与线程上限，以及 `ToolCallLimitMiddleware` 的 `continue`、`end` 与 `error` 模式 |
| `12-mw-retries.txt` | `ToolRetryMiddleware` 与 `ModelRetryMiddleware`：先失败后成功（模型侧经由 `FlakyEndpoint`）、重试耗尽、`on_failure="error"` 以及 `retry_on` 过滤器 |
| `13-mw-fallback-refusal.txt` | 主模型指向死端口的 `ModelFallbackMiddleware`、全链路失败、带与不带 `ModelRefusalMiddleware` 时的纯文本拒答，以及在它之前叠加备用模型 |
| `14-mw-pii.txt` | `PIIMiddleware` 的 `redact`、`mask`、`hash`、`block`、输出检测，以及自定义正则检测器 |
| `15-mw-hitl-batched.txt` | 批量模式的 `HumanInTheLoopMiddleware`：中断、编辑与拒绝、决定数量不匹配报错、回复（respond） |
| `16-mw-hitl-per-call.txt` | 逐调用模式：每次调用对应一个带 `response_schema` 的中断、按中断 ID 映射恢复、被 schema 拒绝的回复 |
| `17-mw-todo-context-editing.txt` | `TodoListMiddleware` 与 `state["todos"]`，以及搭配 `ClearToolUsesEdit` 的 `ContextEditingMiddleware` |
| `18-mw-selection-emulation.txt` | `LLMToolSelectorMiddleware`、`LLMToolEmulator`、`ProviderToolSearchMiddleware`（在 `ChatOllama` 上报错，无延迟工具时透传）与 `dynamic_prompt` |
| `19-mw-shell-files.txt` | 无 ripgrep 时的 `FilesystemFileSearchMiddleware`、两次运行中带 `HostExecutionPolicy` 的 `ShellToolMiddleware`；模型把每条 shell 命令和每个 `include` 都传成了对象，导致这些调用校验失败 |
| `20-mw-decisions.txt` | 搭配 `OllamaDecisionModel` 的 `ModelRouterMiddleware`（beta）与 `AutoModeMiddleware`，以及每次调用中决策模型的回答 |
| `21-stream-updates-values.txt` | `stream_mode` 的 `updates`、`values` 与默认模式 |
| `22-stream-messages.txt` | `stream_mode="messages"` 下附带元数据的 token chunk，以及 `["updates", "messages"]` 元组 |
| `23-stream-tasks-custom-debug.txt` | `tasks`、`custom` 与 `debug`（各取前四个 chunk） |
| `24-stream-v2.txt` | `version="v2"` 的 `StreamPart` 字典、`invoke(version="v2")` 与 `GraphOutput`，以及 `result[key]` 的弃用警告 |
| `25-stream-events-v3.txt` | `stream_events(version="v3")`：beta 警告、`GraphRunStream` 成员、事件序列、被拒绝的 `stream_mode`，以及同步 `stream_events` v2 未实现报错 |
| `25-stream-events-v3.events.json` | 该次运行的全部 v3 事件帧 |
| `26-stream-tools-mode.txt` | `tools` 流模式、`emit_output_delta`，以及 v2 中与 `updates` 组合的 `tools` |
| `27-stream-tool-call-chunks.txt` | `ChatOllama` 在 `messages` 模式下如何流式输出工具调用（单独调用以及文本之后的调用） |
| `28-checkpoint-memory.txt` | `InMemorySaver` 跨两轮对话、`get_state`、原始检查点元组、线程隔离、`delete_thread`，以及缺少 `thread_id` 报错 |
| `29-checkpoint-sqlite.txt` | `SqliteSaver` 跨两轮对话并重新打开数据库文件、内部数据表与行 |
| `30-state-history-forks.txt` | `get_state_history`、从检查点重放（工具会重新执行）、`update_state` 分叉，以及 `update_state(as_node="tools")` |
| `31-durability.txt` | 带检查点器时 `sync`、`async`、`exit` 各自保存的检查点；不带检查点器时的所有模式；issue #9267 的 `sync` 崩溃；`checkpoint_during` 弃用 |
| `32-interrupt-resume.txt` | `interrupt()` 与 `Command(resume=...)`、节点从头重新运行、单节点内的两个中断、`response_schema`、无检查点器时中断，以及恢复已完成线程 |
| `33-store.txt` | `InMemoryStore` 的 put、get、`list_namespaces`、前缀检索、过滤、删除，以及用 `nomic-embed-text` 建索引后的两次查询 |
| `34-stategraph-reducers-send-command.txt` | `operator.add` 归约器、`Send` 扇出、`Command(goto=...)`、无归约器时的并发写入冲突、`add_messages` 与 `MessagesState` |
| `35-functional-api.txt` | `@entrypoint` 与 `@task`、任务内部中断与恢复，以及带 `previous` 的 `entrypoint.final` |
| `36-subgraphs.txt` | 将编译后的子图作为节点、`xray` Mermaid、`subgraphs=True` 命名空间，以及子图内部中断 |
| `37-error-handler-timeout.txt` | `RetryPolicy` 之后接节点 `error_handler`、`set_node_defaults(error_handler=...)`、节点 `timeout`，以及被处理器捕获的超时 |
| `38-recursion-limit.txt` | `recursion_limit=5`、默认上限（10007）与 `RemainingSteps` |
| `39-retrieval.txt` | `RecursiveCharacterTextSplitter`、搭配 `nomic-embed-text` 的 `OllamaEmbeddings`、`InMemoryVectorStore` 三次查询、过滤、删除与 MMR |
| `40-mcp.txt` | `langchain.mcp` 的 beta 警告、针对进程内 FastMCP 服务器的 `MCPAdapter.list_tools()`、工具结果与 artifact、MCP 工具报错、通过 `adapter.client` 读取资源，以及裸字符串目标报错 |
| `41-deep-agent.txt` | `create_deep_agent` 节点、包含 `add`/`write_file`/`ls` 与 `task` 子智能体的运行、状态中的 `files`、每次调用绑定的工具，以及两份系统提示词 |
| `42-langsmith.txt` | 关闭追踪时的 `traceable`、经由 `on_end` 捕获的 `tracing_context(enabled="local")` 运行树、错误运行、包裹 `create_agent` 运行时本地追踪发送的请求、`enabled=False` 下的 `collect_runs`，以及针对函数、智能体与关闭追踪智能体的 `evaluate(upload_results=False)` |
| `43-tool-runtime-agent.txt` | 智能体内部 `ToolRuntime` 工具的 `context` 与自定义流输出 |
| `44-store-agent.txt` | 面向两名用户通过 `ToolRuntime` 读取存储的工具 |
| `45-subgraph-agent.txt` | 作为子图节点的智能体及其命名空间 |
| `46-recursion-agent.txt` | 让模型无限循环调用工具并设置 `recursion_limit=6` |
| `47-retrieval-agent.txt` | 封装为工具、底层使用 `nomic-embed-text` 并由模型调用的检索器 |
| `48-draw-agent.txt` | `create_agent` 图的 `get_graph()`（含节点数据与元数据）、`draw_mermaid()`、`draw_ascii()`（锁定版本无 `grandalf` 导致 `ImportError`），以及未调用的 `draw_mermaid_png()` 默认参数 |
| `49-draw-middleware.txt` | 带 `middleware=[A, B, C]` 智能体的节点、边、Mermaid 与 `draw_ascii()` |
| `50-draw-fanout.txt` | 使用 `Send` 与 `Command` 的笑话生成图的同样输出 |
| `51-draw-functional.txt` | `@entrypoint` 图的同样输出 |
| `52-draw-subgraph.txt` | `36` 中父图的 `get_graph()` 与 `get_graph(xray=True)` |
| `53-draw-deep-agent.txt` | `create_deep_agent` 的同样输出，以及 `xray=True` 下的节点列表 |
| `54-draw-service-agent.txt` | `lab/prodapp-mac/code` 生产服务中 `build_agent` 的同样输出（OpenTelemetry 模块使用替身） |

文件 `00` 至 `03`、`05`、`31`、`32`、`34` 至 `38` 与 `48` 至 `54` 均为无模型捕获，其余均为录制捕获。`33` 和 `39` 只调用嵌入模型。`43` 至 `47` 承接了前面场景中需调用模型的部分（其前半部分保持无模型），因此排在主列表之后。`48` 至 `54` 构建手册中的每张图并输出 Mermaid 文本，排在最后；它们只构造模型对象而不实际调用，也从不调用会联网的 `draw_mermaid_png()`。

## 实验记录

`capture/lab/` 保存了在 Mac 和 x86 服务器虚拟机上针对真实模型或真实数据库跑出的原始记录。`labsum.py` 为每个数据集算出汇总写入 `capture/lab/summary/`，手册中的图表与实测数字均读取这些汇总。普通 `run.py` 会生成它们，`run.py --check` 会重新计算并比对，随后打印一行 `skipped:`，因为重新录制需要 Ollama 和 Postgres。`capture/lab/README.md` 列出了所有实验目录。`chat-ui-mac/`、`T22-sec-fs-permissions-mac/` 与 `T23-sec-store-namespace-mac/` 保存了 Agent Chat UI 以及 Deep Agents 文件规则与存储命名空间的运行记录。

## 本套件不捕获的内容

- 除 Ollama 之外的其他提供方：OpenAI 或 Anthropic 的请求字节与流式 chunk（实验记录覆盖了其中一部分）。
- 真正触发延迟加载的 `ProviderToolSearchMiddleware`：它需要 Anthropic 或 OpenAI 模型，在 `ChatOllama` 上直接抛出 `ValueError`。
- 触发异常的 `ModelRefusalMiddleware`：它仅作用于 `refusal` 内容块，而 Ollama 从不发送该块，Qwen3 4B 只会用纯文本拒答，不会被拦截。
- 来自真实模型的参数校验错误：即使提示词要求在整数字段填小数、用英文单词代替数字或填入越界值，Qwen3 4B 也会发送合法参数或直接用文本拒绝。套件中出现的错误参数来自 `19` 里的 shell 工具。
- 发往服务器的 LangSmith 追踪、数据集、上传结果的实验以及提示词中心（Prompt Hub）。套件只把追踪发给带录制 HTTP 会话的客户端，以 `upload_results=False` 运行 `evaluate`，并记下客户端原本会发出的请求。
- 基于 stdio 与 HTTP 传输的 `langchain.mcp`、elicitation 以及 OAuth。套件只使用进程内传输。
- `PostgresSaver` 与 `PostgresStore`，它们需要运行中的 Postgres。
- Agent Server 服务端（`langgraph dev`、`up`、`deploy`）。
- 任何形式的耗时。套件对每条回复的耗时都做了掩码，`out/` 中没有任何数字用作性能测量。

## 本套件与参考行为的差异

- 所用模型是跑在 CPU 上的 4B 模型。更大的模型或托管模型会做出不同选择：它可能调用 Qwen3 4B 跳过的工具，或者跳过 Qwen3 4B 调用的工具。
- 即使固定 temperature 0 与随机种子，同一场景的两次录制仍可能略有差异。在 `20` 的某次录制中，决策模型还拦截了 `add`。`out/` 中保留的是其中一次运行，而结构校验对每次运行都成立。
- `ChatOllama.bind_tools` 会丢弃 `tool_choice`，因此 `ToolStrategy` 的 `tool_choice="any"` 在 Ollama 上不起作用。
- `42` 中的 LangSmith 客户端使用的是录制 HTTP 会话，真实客户端会把同样的请求发往 `api.smith.langchain.com`。
- shell 工具在 `PATH=/usr/bin:/bin` 和 `LC_ALL=C` 环境下运行。
- `ChatOllama` 会把每个完整的工具调用连同 ID 放在单个 chunk 里发送，然后再发一个带 `chunk_position="last"` 的空 chunk。因此 `25` 的 v3 运行里这次调用只产生了一个 `tool-call-delta`。v3 桥接层会丢弃附着在末位 chunk 上的工具调用片段（见实验 T08 与第 3.4 节），但没有录制运行丢失过片段：`25` 中的工具正常以 `{"a": 2, "b": 3}` 执行。
