# LangChain、LangGraph、LangSmith 与 Deep Agents

> LangChain 负责构建智能体，LangGraph 将其作为带检查点的图来运行，LangSmith 负责记录追踪，Deep Agents 在其上叠加一套 harness，它们分属版本号各自独立的依赖包。

当你搜索如何用 LangChain 构建智能体时，会看到四个产品名、三条安装命令，以及横跨四年的代码片段。一个回答导入 `AgentExecutor`，另一个用 `create_react_agent`，第三个用 `create_deep_agent`。在当前锁定版本下这三个名字都还存在：只有 `create_react_agent` 被标记弃用，而 `AgentExecutor` 继续保留在 `langchain-classic` 中 {{code libs/langchain/langchain_classic/agents/agent.py}}。

读完本节后，你能说出这四个项目各自做什么以及归属哪个包。你还能将官方的每条主打声明与我们的实测结果并列对照，并找到提供证据的对应章节。

## 四个项目，四套版本号 {#s-langchain-langgraph-langsmith-and-deep-agents-four-projects-four-version-numbers}

官方文档用四句话概括整个技术栈，每个项目一句 {{docs oss/python/langgraph/overview}}：

- Deep Agents 是一套构建在 LangGraph 之上的运行外壳（harness），补充了规划、子智能体、文件工具与上下文管理。
- LangChain 是框架，提供面向模型、工具与智能体循环的接口和集成。
- LangGraph 是运行时，提供持久执行、流式输出、人工审核与状态持久化。
- LangSmith 是面向追踪、评测、提示词与部署的平台，适用于任何框架。

**LangChain：**智能体框架，位于 `langchain` 和 `langchain-core` 两个包中。`langchain` 包含 `create_agent`、中间件与 `init_chat_model`；`langchain-core` 包含消息、工具、基础聊天模型与伪造模型。

**LangGraph：**将智能体作为节点图执行的运行时，位于 `langgraph` 包中。它包含 `StateGraph`、驱动它的执行循环、检查点、中断与流式输出。

**LangSmith：**提供追踪、评测、提示词管理与部署能力的托管平台，及其客户端包 `langsmith`。通过 HTTP API 运行图的 Agent Server 也归属 LangSmith。

**Deep Agents：**构建在 `create_agent` 之上的 harness，位于 `deepagents` 包中。它为智能体加上了文件工具、子智能体与摘要能力。

这四组包并不共用版本号。在锁定版本下，`langchain` 是 1.5.0，`langchain-core` 是 1.8.0，`langgraph` 是 1.2.22，`deepagents` 是 0.7.38，`langsmith` 是 0.14.17。只写「LangChain 1.5」而不写包名会产生歧义，因为按 PyPI 的发布历史，`langchain-core` 早在之前就有过自己的 1.5.0 版本。[图 1.1](#fig-1-1)展示了每一层分别位于哪个包里。

```figure
id: fig-1-1
kind: layers
title: 锁定版本下的四个项目及其依赖包
claim: create_agent 构建的智能体就是一张 LangGraph 图，因此每个 LangChain 智能体都依赖 LangGraph，而 LangSmith 位于技术栈一侧.
caption: 每条色带代表一个项目，标注了锁定版本下的包名与版本号。自上而下阅读：每一层都会导入其下一层。LangSmith 位于一侧，因为 langchain-core 导入了它的客户端，而追踪在显式开启之前一直保持关闭。带编号的箭头跟踪一次调用穿过各层的路径。 From capture/out/00-versions.txt, capture/out/05-agent-graph.txt, and capture/out/42-langsmith.txt.
```

这些分层在编译后的智能体中清晰可见。`create_agent` 返回的是来自 `langgraph.graph.state` 的 `CompiledStateGraph`，内部包含 `model` 与 `tools` 节点：

```listing
title: 一个智能体的类型与节点列表
source: capture/out/05-agent-graph.txt
lang: text
note: 仅保留节点列表与类型行，已截去边列表、Mermaid 文本与配置。
---
[
  "__start__",
  "model",
  "tools",
  "__end__"
]
…
type langgraph.graph.state.CompiledStateGraph
```

`langsmith` 是 `langchain-core` 的依赖，因此每个智能体都会一并安装它 {{code libs/core/pyproject.toml}}。但在环境变量开启追踪之前，智能体不会发送任何数据 {{code langsmith/utils.py}}。`langsmith` 中有两处例外会在没有该环境变量时仍然外发请求：`evaluate` 和 pytest 插件，详见[第 7.7 节](#s-evaluation-with-langsmith)。捕获套件设置了 `LANGSMITH_TRACING=false`，因此 LangSmith 运行树只在内存中构建。

## 这套技术栈统一了什么 {#s-langchain-langgraph-langsmith-and-deep-agents-what-the-stack-standardizes}

LangChain 为五件事提供了固定的名称与数据结构。

- **统一的消息格式。**`SystemMessage`、`HumanMessage`、`AIMessage` 与 `ToolMessage`，在各模型提供方之间保持标准化的内容块。[第 3.3 节](#s-messages-and-content-blocks)展示了它们的具体形态。
- **统一的工具接口。**带类型注解的 Python 函数会被转换成附带 JSON Schema 的工具。[第 3.4 节](#s-tools-toolruntime-and-tool-errors)展示了模型实际看到的 schema。
- **统一的智能体循环。**`create_agent` 构建的图会调用模型、执行模型请求的工具，并在模型不再请求工具时停止。[第 1.3 节](#s-one-create-agent-run)会跟完一次完整运行。
- **统一的检查点接口。**检查点器（checkpointer）在每一步之后保存图状态，可落在内存、SQLite 或 Postgres 中。
- **统一的流模式集合。**`updates`、`values`、`messages`、`custom` 以及另外四种模式，分别指明流在每一步产出什么数据。

## 它留给你自己处理的部分 {#s-langchain-langgraph-langsmith-and-deep-agents-what-it-leaves-to-you}

### 模型及其提供方包 {#s-langchain-langgraph-langsmith-and-deep-agents-the-model-and-its-package}

LangChain 本身并不调用任何模型。你需要安装提供方包（如 `langchain-openai` 或 `langchain-ollama`），并传入模型实例或模型字符串。每个提供方包都有各自的版本号和默认的重试策略。[第 3.2 节](#s-init-chat-model-and-model-profiles)实测了其中一个包的重试次数。

### 持久化 {#s-langchain-langgraph-langsmith-and-deep-agents-persistence}

除非你主动传入检查点器，否则智能体不会保留对话。v1 发布说明称对话会借助内置检查点自动跨会话持久化 {{docs oss/python/releases/langchain-v1}}。而智能体文档页则表示，线程只有在配备检查点器时才保留历史，本地运行时需要你自己传入 {{docs oss/python/langchain/agents}}。源码与文档页一致：`create_agent` 的 `checkpointer` 参数默认值为 `None` {{code langchain/agents/factory.py}}。只有在 Agent Server 上运行时，服务器才会自动提供检查点器。

### 会执行两次的副作用 {#s-langchain-langgraph-langsmith-and-deep-agents-side-effects-that-run-twice}

检查点器能让运行恢复继续，但不能保证工具调用只发生一次。崩溃前已经执行过的工具，在恢复时可能再次执行，工具本身必须能安全应对重复执行。

**我们实测**了这一行为：在那台 Mac 上运行一个三节点图，中间节点向文件追加一行内容。我们在五个位置注入强杀信号，覆盖三种持久性模式和两种保存器，每个组合测五次。在 150 次试验中有 10 次未触发强杀点，有 80 次把同一行写入了两遍。给节点加上幂等键后，150 次中重复写入降为 0 次。

**我们实测**了同样的五个强杀点：在 x86 服务器虚拟机上运行带 Qwen3 4B 的 `create_agent` 智能体，其工具向 PostgreSQL 插入一条扣款记录。没有幂等键时，560 次被强杀的试验中有 331 次对订单重复扣款。加上基于线程与订单 ID 的幂等键后，140 次中为 0 次。[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)展示了每个组合的结果，[第 2.3 节](#s-the-checkpoint-write-path-and-durability)给出了背后的代码路径。

### 重试 {#s-langchain-langgraph-langsmith-and-deep-agents-retries}

失败的模型调用会被两层机制重试：提供方包的客户端，以及 `ModelRetryMiddleware`。两者的次数会相乘。[第 3.2 节](#s-init-chat-model-and-model-profiles)展示，在两层都用默认配置时，经由 Ollama 前置中继发起的一次模型调用总共发起了 9 次尝试。相比之下，不加中间件的 `ChatOllama` 只尝试了 1 次。

### 服务器 {#s-langchain-langgraph-langsmith-and-deep-agents-the-server}

通过 HTTP API 和任务队列运行图的 Agent Server 归属 LangSmith。`langgraph dev` 可以在本机内存中无密钥运行。但在我们的测试中，包含 Postgres 和 Redis 的完整 `langgraph up` 栈在没有 LangSmith API key 或许可证密钥时拒绝启动：

```listing
title: 未配置密钥时 langgraph up 下的 API 容器报错
source: capture/lab/T15-agent-server-x86/10-up-license-excerpt.txt
lang: text
note: 报错信息的前两行。
---
ValueError: License verification failed. Please ensure proper configuration:
- For local development, set a valid LANGSMITH_API_KEY for an account with LangGraph Cloud access in the environment defined in your langgraph.json file.
```

## 项目怎么说，以及我们测到了什么 {#s-langchain-langgraph-langsmith-and-deep-agents-what-the-project-says-and-what-we-measured}

项目在文档和产品页上给出了不少简短声明，大多未附前提条件。下表将每条声明与我们的实测结果并列对照。

**我们实测**了表中每项结果，分别在那台 Mac 或 x86 服务器虚拟机上完成，或由捕获套件录制。每一行都标明了机器与运行次数。两台机器不同，请勿跨行比较不同机器上的数字。

| 项目声明 | 我们的实测结果 | 对应章节 |
|---|---|---|
| LangChain v1 是面向生产的精简智能体基石 {{docs oss/python/releases/langchain-v1}} | 我们测试的是行为而非措辞。它自己的一条发布策略没有守住：作为次版本发布的 `langchain` 1.5.0 将 Python 最低版本抬升到了 3.11。 | [3.1](#s-install-and-the-package-map) |
| 聊天模型遇到网络错误、429 和 5xx 时最多重试 6 次 {{docs oss/python/langchain/models}} | 锁定版本下的 `langchain-openai` 1.8.0 的 `ChatOpenAI` 并非如此：经由 Ollama 前置中继尝试 3 次后报错。`ChatOllama` 为 1 次。x86 服务器虚拟机，断开连接、拒绝端口与超时各测 3 次。 | [3.2](#s-init-chat-model-and-model-profiles) |
| `ModelRetryMiddleware` 默认总共尝试 3 次 {{docs oss/python/langchain/middleware/built-in}} | 证实：关闭客户端重试时确实为 3 次。若保留客户端默认重试，两层叠加共尝试 9 次。x86 服务器虚拟机，各测 3 次。 | [3.2](#s-init-chat-model-and-model-profiles) |
| 从 `langgraph` 1.1.4 起默认递归上限为 10,007 步 {{docs oss/python/langgraph/graph-api}} | 对 `StateGraph` 证实：捕获套件停在 10007 步。但 `create_agent` 自行设为 9999。在 x86 服务器虚拟机的一次运行中，Qwen3 4B 智能体连续调用模型 121 次仍未停止，直到脚本在 1200 s 时强行终止。 | [1.3](#s-one-create-agent-run) |
| Agent Server 的默认递归上限为 `10011` {{docs langsmith/env-var-cloud}} | 未复现。在 x86 服务器虚拟机的一次运行中，`langgraph dev` 下的循环图停在 10007 步。 | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| 对话会自动跨会话持久化 {{docs oss/python/releases/langchain-v1}} | 仅当你主动传入检查点器时才成立。正如智能体文档页所写，`create_agent` 默认不带检查点器。 | [1.3](#s-one-create-agent-run) |
| 设置 `durability="sync"` 时，LangGraph 会在继续执行前写完每个检查点 {{docs oss/python/langgraph/checkpointers}} | 仅在步骤边界成立。无幂等键时，在工具步骤结束后强杀，40 次智能体试验中重复扣款 0 次。而在工具已返回、但写入尚未保存时强杀，40 次中重复扣款 24 次。Qwen3 4B，x86 服务器虚拟机。 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| 设置 `durability="async"` 时，崩溃有小概率丢失检查点 {{docs oss/python/langgraph/checkpointers}} | 证实。无幂等键时，在工具步骤结束后强杀，40 次智能体试验中有 38 次重复扣款。Qwen3 4B，x86 服务器虚拟机。 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| 恢复执行时，调用 `interrupt()` 的节点会从第一行重新运行 {{docs oss/python/langgraph/interrupts}} | 在捕获套件中证实：`interrupt()` 之前的代码执行了两次。 | [6.4](#s-interrupt-and-resume) |
| 重放会重新执行节点，而不是从缓存读取结果 {{docs oss/python/langgraph/use-time-travel}} | 在捕获套件中证实：从工具之前的检查点重放时，该工具重新执行了一遍。 | [6.6](#s-time-travel-replay-update-state-and-forks) |
| 结构化输出直接由主循环产生，无需额外模型调用 {{docs oss/python/releases/langchain-v1}} | 在 Claude 上成立，但在带工具的 Ollama 上失效。Qwen3 4B 配合查询工具时，`ToolStrategy` 在 39 个任务中全部未返回对象，`ProviderStrategy` 在 10 个任务中全部抛错。增加一次提取调用在两家提供方上都成功了。那台 Mac 与 Anthropic API。 | [4.3](#s-structured-output-which-strategy-on-which-provider) |
| 队列工作进程同时最多运行 `N_JOBS_PER_WORKER` 个任务，默认值为 10 {{docs langsmith/agent-server-scale}} | 在 `langgraph dev` 下不成立，其默认值为 1。20 个耗时 2 s 的后台任务并发为 1 时耗时 41.0 s，改为 10 后耗时 5.1 s。但在 CPU 上运行 Qwen3 4B 时，10 个后台智能体任务设为 1 并发耗时 47.1 s，设为 10 耗时 44.4 s，因为模型一次只处理一个调用。x86 服务器虚拟机，各测 1 次。 | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| Agent Server 的 Postgres 任务队列确保每个任务精确执行一次 {{docs langsmith/deploy-standalone-server}} | 留待下一版验证，完整服务器需要许可证密钥。单独使用库时的实测并未呈现精确一次的副作用：150 次试验中有 80 次写入两遍，其中 10 次根本未触发强杀。 | [8.8](#s-limits-at-the-pin-and-what-comes-in-the-next-edition) |
| Agent Server 在两种部署形态下都能从短暂的 Redis 或 Postgres 中断中恢复 {{docs langsmith/cloud-platform-features}} | 同样因许可证密钥留待下一版验证。 | [8.8](#s-limits-at-the-pin-and-what-comes-in-the-next-edition) |
| 中断的工作进程上的运行会从最后一个检查点恢复 {{docs langsmith/agent-server}} | 同样留待下一版验证。 | [8.8](#s-limits-at-the-pin-and-what-comes-in-the-next-edition) |
| Redis 不保存任何用户或运行数据 {{docs langsmith/agent-server}} | 同样留待下一版验证。 | [8.8](#s-limits-at-the-pin-and-what-comes-in-the-next-edition) |
| LangChain 产品页宣称 LangChain 运行在自带持久化与检查点机制的持久运行时之上 {{site langchain.com/langchain}} | 如前所述，仅在你传入检查点器后才具备持久化。 | [1.3](#s-one-create-agent-run) |

有五条声明按字面与我们的实测一致。有四条仅在页面未写明的条件下成立，包括手动传入检查点器、崩溃发生的准确时机或特定模型提供方。有四条在锁定版本下与实测不符，分别是重试次数、服务器递归上限、并发任务默认值以及发布策略中的 Python 版本规则。另有四条需要完整的 Agent Server，[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)已将它们列入下一版测试计划。

其中三项结果会直接改变你的开发方式：数清所用提供方包的重试层数、让每个带副作用的操作可安全重复执行，并在绑定工具的前提下实测你的模型提供方的结构化输出。

## 何时不该用这套工具 {#s-langchain-langgraph-langsmith-and-deep-agents-when-this-is-the-wrong-tool}

LangChain 适合在循环中调用工具，且需要暂停、流式输出或恢复执行的智能体。它会为每次模型调用带来一点 Python 开销，并占用一些磁盘空间。

**我们实测**了这两项开销，测试在那台 Mac 上完成。在一次包含三次模型调用的真实 Qwen3 4B 运行中，`create_agent` 给 1.8 s 的总耗时增加了 15.6 ms，来自 40 次乱序运行，折合每次调用约 5 ms。全新安装 `langchain` 搭配 `langchain-openai` 共引入 44 个包，占用 54,312 KiB，而单独安装 `openai` 只有 14 个包，占用 26,356 KiB。[第 3.1 节](#s-install-and-the-package-map)列出了完整的安装体积与导入耗时。

如果你的程序只做一次模型调用，既无工具也无状态，直接使用提供方 SDK 就能用更少的代码完成同样的工作。

```takeaways
- 记录版本时务必写明包名，因为四个项目各自独立编号。
- 需要对话跨轮次留存时，必须显式传入检查点器。
- 让每个产生副作用的工具都能安全地执行两次。
- 设置超时之前，先数清所用模型涉及的所有重试层。
- 依赖上表中的任何声明前，先在自己的模型提供方上实测一遍。
```

Sources: docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/overview, oss/python/releases/langchain-v1, oss/python/langchain/agents, oss/python/langchain/models, oss/python/langchain/middleware/built-in, oss/python/langgraph/graph-api, oss/python/langgraph/checkpointers, oss/python/langgraph/interrupts, oss/python/langgraph/use-time-travel, langsmith/env-var-cloud, langsmith/agent-server-scale, langsmith/deploy-standalone-server, langsmith/cloud-platform-features, langsmith/agent-server); capture/out/00-versions.txt, capture/out/05-agent-graph.txt, capture/out/07-structured-output.txt, capture/out/30-state-history-forks.txt, capture/out/32-interrupt-resume.txt, capture/out/38-recursion-limit.txt, capture/out/42-langsmith.txt; capture/lab/summary/crash-resume-mac.json, capture/lab/summary/retries-x86.json, capture/lab/summary/recursion-mac.json, capture/lab/summary/recursion-x86.json, capture/lab/summary/overhead-mac-real.json, capture/lab/summary/agent-server-x86.json, capture/lab/summary/agent-server-x86-real.json, capture/lab/summary/install-size-mac.json, capture/lab/T15-agent-server-x86/10-up-license-excerpt.txt, capture/lab/summary/crash-resume-x86.json, capture/lab/T02-crash-resume-x86/10-summary.txt, capture/lab/bench/summary-mac.json, capture/lab/bench/runs/structured.jsonl; libs/langchain_v1/langchain/agents/factory.py, libs/core/pyproject.toml, libs/langchain/langchain_classic/agents/agent.py at langchain==1.5.0; libs/prebuilt/langgraph/prebuilt/chat_agent_executor.py at langgraph 1.2.22; src/langsmith/utils.py at langsmith v0.14.17; the product page www.langchain.com/langchain, read 2026-11-14.
