# 如何阅读本手册

> 本手册基于锁定版本讲解 LangChain Python 技术栈，其中的每段代码清单都来自一份你可以亲自核验的真实运行捕获。

## 本手册写给谁 {#s-front-who-this-manual-is-for}

你会写 Python，也调用过聊天模型 API。你可能见过 LangChain 0.x 时期的代码，里面到处是 chain、`AgentExecutor` 和 `langchain_community` 导入。如今在 Python 3.11 上执行 `pip install langchain` 安装的是 1.5.0 版本，那些旧代码大多已经无法导入。

本手册写给需要决定 1.x 技术栈是否合适、并在此之上动手构建的工程师。它从这个选型决策出发，在带本地模型与 Claude 模型的任务套件上用实测数据作答。随后每个部分以一条有运行数据支撑的立场开篇，多数部分以一个落地该立场的小程序收尾。

有四个项目共用 LangChain 品牌：LangChain、LangGraph、LangSmith 和 Deep Agents。它们的依赖包各自维护独立版本号，因此本手册在提及版本时都会写出包名，例如 `langchain` 1.5.0 和 `langchain-core` 1.8.0。[第 1.1 节](#s-langchain-langgraph-langsmith-and-deep-agents)说明每个项目分别做什么。

## 读完本手册后你能做什么 {#s-front-what-you-can-do-after-this-manual}

- 在 Python 3.11 或更高版本上通过锁文件安装整个技术栈，并说清每个导入符号来自哪个包。
- 用 `create_agent` 构建智能体，并预测一次运行中的每次模型调用、工具调用与检查点。
- 选择合适的结构化输出策略与一组中间件，并预测它们各个钩子的执行顺序。
- 按需选择流模式输出运行过程，并借助检查点器在多轮对话与进程重启间保留会话。
- 暂停一次运行等待人工审批，随后恢复执行，并说清恢复时哪些代码会再次运行。
- 计算每一层重试的实际尝试次数，并确保崩溃重放时副作用依然安全。
- 接入 MCP 工具、检索器、Deep Agents 与 LangSmith 追踪，并能根据报错信息定位故障根因。
- 用 FastAPI、Postgres、审批流、跨度追踪与评测上线一个智能体服务，并依据模型服务器能力做容量规划。

## 本手册是如何写成的 {#s-front-how-this-manual-was-made}

我们将技术栈锁定在 2026-11-11 发布的 `langchain` 1.5.0，并于 2026-11-14 逐一复核了所有事实。我们阅读了每个包在对应标签下的源码，阅读了官方文档仓库在单一提交下的内容，并实际运行验证了两者的说法。

| 包名 | 版本 | 提交 |
|---|---|---|
| `langchain` | 1.5.0 | `c2f4036e` |
| `langchain-core` | 1.8.0 | `a4b4a7b9`，与 `c2f4036e` 相同的 `libs/core` 代码树 |
| `langgraph` | 1.2.22 | `08a20169` |
| `langgraph-checkpoint`、`langgraph-prebuilt` | 4.3.2、1.1.2 | `08a20169` |
| `langgraph-checkpoint-sqlite` | 3.1.3 | `5bd231cb` |
| `deepagents` | 0.7.38 | `c858b364` |
| `langsmith` | 0.14.17 | `15dd2a78` |
| `langchain-openai`、`langchain-anthropic`、`langchain-ollama` | 1.8.0、1.7.10、1.1.0 | 各自仓库标签 |

各个来源按权威度分级。当两个来源不一致时，以等级更高者为准，对应章节也会明确指出。

| 等级 | 来源 | 本手册从中取用什么 | 引用键 |
|---|---|---|---|
| 1 | 上述标签处的源码 | 每个类、参数、默认值与错误文本 | `code` |
| 2 | docs.langchain.com 官方文档，构建自文档仓库提交 `04d4d4a`（MIT 许可证） | 文档声明的行为，用我们自己的话转述 | `docs` |
| 3 | 变更日志与各包发布说明 | 某项变更何时引入以及归属哪个包 | 变更日志页标为 `docs`，包发布说明标为 `code` |
| 4 | 位于 `capture/` 的捕获套件 | 每段代码清单 | 文件名 |
| 5 | 位于 `capture/lab/` 的实验记录 | 每个实测数字 | 文件名 |

GitHub issue 与 pull request 用作锁定版本下特定行为的佐证，正文会直接标明编号。www.langchain.com 的产品页没有开源许可证，第 1.1 节用我们自己的话转述其声明，并将每条声明与我们的实测结果并列对照。

文档站点实时发布自 main 分支，没有与包版本一一对应的文档标签，因此某个页面可能描述了比锁定版本更新或更旧的行为。凡是文档页面与源码不一致的地方，一律以源码为准，正文中也会把两者同时列出。

## 捕获套件与实验记录 {#s-front-the-capture-kit-and-the-lab}

**捕获套件：**位于 `capture/` 的程序，在单个 Python 进程中驱动整个技术栈，并将观察结果写入 `capture/out/`。它覆盖 LangChain、LangGraph、Deep Agents、`langchain.mcp` 与 LangSmith SDK。

套件不使用任何伪造聊天模型。需要模型的场景通过 `ChatOllama` 调用 Qwen3 4B Instruct（`qwen3:4b-instruct-2507-q4_K_M`），参数固定为 temperature 0、seed 42、`num_ctx` 16384、`num_predict` 512。这些捕获于 2026-11-14 在 x86 服务器虚拟机的 CPU 上录制，每个文件都会注明所用模型、参数、机器与日期。

其余捕获完全不调用模型，例如版本列表、消息对象、图结构与存储操作。它们离线运行、无需密钥，且每次运行产出的字节完全一致。套件会对每次运行都会变化的字段做脱敏掩码，例如消息 ID 和每条回复的耗时。真实模型会按自己的措辞作答，因此代码清单展示的是模型在本次运行中实际做出的行为，即使提示词要求了更多内容。

**实验记录：**在我们的一台机器上针对真实模型或真实数据库执行的运行，原始文件保存在 `capture/lab/` 中。`capture/run.py` 为每个数据集计算汇总并写入 `capture/lab/summary/`，每张图表都直接读取对应的汇总文件。

我们在两台机器上完成录制。那台 Mac 是一台 10 核、64 GiB 内存的 Apple M1 Max，运行 Ollama 与 PostgreSQL 14。x86 服务器虚拟机配置为 32 vCPU 与 48 GiB 内存，运行 PostgreSQL 16、Redis 7 与 CPU 版 Ollama 0.31.1。两台机器硬件不同，因此本手册绝不把来自两台机器的数字并列对比。

那台 Mac 是一台共享笔记本，每次计时运行期间都有其他任务在运行，请将 Mac 上的耗时视为该机器上的上界。实验室使用的本地模型是运行在 Ollama 上的 Qwen3 0.6B、1.7B、4B、8B、14B、30B-A3B 和 gpt-oss 20B，嵌入模型为 `nomic-embed-text`。捕获套件在 x86 服务器虚拟机上使用 Qwen3 4B Instruct，[第 8.7 节](#s-a-failure-drill)的故障演练与[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)的崩溃矩阵也是如此，实验 T05、T07、T08、T11、T17、T18 和 T19 同样如此。

**任务套件基准评测：**即[第 1.2 节](#s-do-you-need-langchain)的 99 个任务，每个任务都通过工具留下的最终状态验收。Claude Haiku 5.5（`claude-haiku-5-5`）与 Claude Sonnet 5.5（`claude-sonnet-5-5`）从那台 Mac 经由 Anthropic API 运行。实验设有预算上限，每次调用都记入费用账本。[基准评测方法](#s-ref-the-bench-method)详细列出了任务构成、参数设置以及不应使用的行。

Claude Haiku 5.5 还运行了[第 9.6 节](#s-evals-that-check-state)生产服务的 20 项评测，每次调用同样记入费用账本。它还针对[第 8.4 节](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses)的文件规则执行了 60 次攻击测试，花费 $0.021。该节的规则矩阵不调用模型，而是由脚本化的调用方直接驱动权限层，正文也会写明这一点。本手册其余所有模型耗时均来自本地模型。

## 约定 {#s-front-conventions}

- 诸如 `{{docs oss/python/langchain/models}}` 这样的引用标记保留在章节源文件中，渲染时不显示，读者视图不出现文件路径。
- 所有来源均用我们自己的话转述。引号仅用于字面量字符串，例如输出内容和报错文本。
- 带 `docs` 键的引用指向 docs.langchain.com 的对应页面路径，阅读自文档提交 `04d4d4a`。
- 每段代码清单均截自单个捕获文件。单独占一行的 `…` 表示此处有删节，标题下的注释会说明删去了什么。
- 清单中的 `<uuid-1>`、`<hex-1>` 和 `<time>` 是脱敏掩码。同一个文件内，相同的占位符代表同一个原值。
- 以**我们实测**开头的段落会点明来源机器与运行次数，其数字均来自同一份汇总文件。
- 一次运行（run）指单次 `invoke` 或 `stream` 调用。一步（step）指 LangGraph 循环中的一个超步。一轮（turn）指一条人类消息以及直至最终回复之间的全部过程。

## 第一次离线运行 {#s-front-a-first-run-offline}

捕获套件需要 Python 3.13，因为全部捕获都是在该版本下生成的。技术栈本身只需要 Python 3.11 或更高版本。在手册目录中创建虚拟环境并运行检查：

```bash
python3.13 -m venv capture/.venv
capture/.venv/bin/pip install -r capture/requirements.txt
python3 capture/run.py --check
```

该检查会把 19 个无模型场景重新运行到临时目录，并与 `capture/out/` 中的文件逐字节比对。它会核验 36 个录制文件是否都标注了所用模型，并校验本手册依赖的关键结构（如消息类型和工具名）。接着它会依据原始实验记录重新计算所有汇总并逐一核对。因为检查不调用模型，它会为录制场景打印一行 `skipped:`。如果你本机运行着 Ollama，可以执行 `python3 capture/run.py --check --live` 重新录制并验证。

[第 1.3 节](#s-one-create-agent-run)背后的场景如下所示。它构造了一个带单个工具和系统提示词的智能体，并提出一个问题：

```listing
title: 第一次运行使用的智能体
source: capture/s_start.py
lang: python
note: 来自捕获套件的场景函数。llm()、add 工具与 ASK 均定义在 capture/common.py 中。
---
def agent_run(cap):
    m = llm()
    agent = create_agent(m, tools=[add], system_prompt="You add numbers.")
    out = agent.invoke(ASK)
```

`llm()` 会按前文参数在 Qwen3 4B 上构造 `ChatOllama`。模型传入 2 和 3 调用了 `add`，随后说出求和结果。运行结束时状态里有四条消息：

```listing
title: 第一次运行结束时的消息列表
source: capture/out/06-agent-run.txt
lang: json
note: 每条消息仅保留 type 与 content 字段，已截去 ID 与工具调用详情。
---
    "type": "HumanMessage",
    "content": "What is 2 + 3?",
…
    "type": "AIMessage",
    "content": "",
…
    "type": "ToolMessage",
    "content": "5",
…
    "type": "AIMessage",
    "content": "2 + 3 = 5.",
```

若要换用其他模型，把 `m` 替换成模型字符串（例如 `"openai:gpt-4.1"`）并安装对应的提供方包即可。[第 3.2 节](#s-init-chat-model-and-model-profiles)会展示该字符串如何解析。

## 各部分的顺序 {#s-front-how-the-parts-are-ordered}

第 1 部分讲选型决策：将各个项目及其声明与我们的实测并列，在任务套件上横向对比四套 harness，并跟完一次智能体运行直到最后一个检查点。第 2 部分借助真实运行的追踪深入运行时内部：超步、通道、检查点写入路径、中断、流式输出与检查点增长。第 3 部分安装技术栈，并讲解模型、消息、工具与系统提示词。

第 4 部分剖析 `create_agent` 构建的智能体：它的图结构、各提供方的结构化输出、大量工具与中间件。第 5 部分讲状态、记忆与持久性：流模式、检查点器、崩溃恢复、存储、长对话线程与序列化。第 6 部分讲 LangGraph 控制流：状态与归约器、`Send` 与 `Command`、函数式 API、中断、审批、时间旅行、子图与错误处理器。

第 7 部分连接检索、MCP、Deep Agents 与 LangSmith。第 8 部分讲运维与排障：Agent Server、Agent Chat UI、成本、安全、从 0.x 迁移、症状排查、故障演练与锁定版本的局限。第 9 部分端到端构建一个生产服务，集成 FastAPI、Postgres、审批流、OpenTelemetry 跨度、故障处理、评测与多工作进程，并在 Qwen3 4B、Qwen3 14B 与 Claude Haiku 5.5 上运行。下表列出全部部分：

```parts
```

每一节都以一小段行动清单收尾。今天就要答案时可以先读行动清单，想弄清背后原因再读正文。

有四门课程会更深入地剖析本手册用到的核心理念。[LangGraph 状态机一课](phases/11-llm-engineering/16-langgraph-state-machines)与[有状态图一课](phases/14-agent-engineering/13-langgraph-stateful-graphs)从第一性原理搭建图结构。[智能体框架权衡一课](phases/11-llm-engineering/17-agent-framework-tradeoffs)对比不同框架。[持久执行一课](phases/15-autonomous-systems/12-durable-execution)讲解检查点与重放。本手册则专注在 LangChain 栈本身。

## 图里的颜色 {#s-front-colour-in-figures}

每种色相在每张图里都保持唯一含义：

```palette
```

[图 0.1](#fig-0-1)用捕获套件里的真实交互教你识别箭头样式。实线箭头表示一次调用，同色虚线箭头表示它的返回。其余六种样式各自标记一类事件，箭头颜色与上表一一对应。

```figure
id: fig-0-1
kind: sequence
title: 如何阅读本手册中的时序图
claim: 每种箭头样式标明一类交互，每个标签都是捕获套件记录下的真实名称、消息或计数.
caption: 按编号逐行从箭头尾部读向头部。每个标签下方的注释标明了样式。 From capture/out/06-agent-run.txt, capture/out/03-tools.txt, capture/out/04-tool-errors.txt, capture/out/30-state-history-forks.txt, and capture/out/42-langsmith.txt.
```

Sources: manual.json; capture/README.md, capture/run.py, capture/s_start.py, capture/common.py, capture/out/06-agent-run.txt, capture/out/03-tools.txt, capture/out/04-tool-errors.txt, capture/out/30-state-history-forks.txt, capture/out/42-langsmith.txt; capture/lab/, capture/lab/bench/summary-mac.json, capture/lab/bench/runs/cost-ledger.jsonl, capture/lab/prodapp-mac/runs/cost-ledger.jsonl; docs.langchain.com at docs commit 04d4d4a.
