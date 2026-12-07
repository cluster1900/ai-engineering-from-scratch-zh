# 安装与包映射表

> 请在 Python 3.11 或更高版本上通过锁文件安装 `langchain` 1.5.0，因为整个技术栈由多个各自发版的包组成，一次次版本升级就可能改变行为。

你从旧回答里复制了一行 `from langchain.chains import LLMChain`，Python 直接抛出 `ModuleNotFoundError`。你为了拿一个加载器安装了 `langchain-community`，回头却看到文档写着这个包已经停更。你在 Python 3.10 和 3.12 上跑了同一条 `pip install`，结果装出来两个不同版本的 `langchain`。

读完本节后，你能说出每个导入路径归属于哪个包，并按锁定版本安装整套技术栈。你也能说明为什么必须使用锁文件。

## 包映射表 {#s-install-and-the-package-map-the-package-map}

**分发包（Distribution）：** `pip` 所使用的包名，例如 `langchain-core`。它的 Python 导入名把 `-` 换成 `_`，即 `langchain_core`。

在锁定版本下，整套技术栈拆分在以下这些分发包中：

| 分发包 | 版本 | 导入路径 | 包含内容 |
|---|---|---|---|
| `langchain` | 1.5.0 | `langchain` | `create_agent`、中间件、`init_chat_model`、`langchain.mcp`，以及消息和工具的简短导入路径 |
| `langchain-core` | 1.8.0 | `langchain_core` | 消息与内容块、`BaseChatModel`、工具、回调、文档、检索器、向量嵌入以及模拟模型 |
| `langgraph` | 1.2.22 | `langgraph` | `StateGraph`、Pregel 循环、`Command`、`Send`、`interrupt`、函数式 API 与流式输出 |
| `langgraph-prebuilt` | 1.1.2 | `langgraph.prebuilt` | `ToolNode`、`ToolRuntime`、`InjectedState`，以及已弃用的 `create_react_agent` |
| `langgraph-checkpoint` | 4.3.2 | `langgraph.checkpoint`、`langgraph.store` | 保存器接口、`InMemorySaver`、序列化器以及 `InMemoryStore` |
| `langgraph-checkpoint-sqlite` | 3.1.3 | `langgraph.checkpoint.sqlite` | `SqliteSaver` 与 `SqliteStore` |
| `langgraph-checkpoint-postgres` | 3.2.1 | `langgraph.checkpoint.postgres` | `PostgresSaver` 与 `PostgresStore` |
| `langsmith` | 0.14.17 | `langsmith` | 追踪客户端、`traceable` 与 `evaluate` |
| `deepagents` | 0.7.38 | `deepagents` | `create_deep_agent`、它的后端以及它的中间件 |
| `langchain-text-splitters` | 1.1.3 | `langchain_text_splitters` | 文本切分器 |
| `langchain-classic` | 1.0.8 | `langchain_classic` | 0.3 时代的命名空间：chains、旧版智能体、提示词 hub 模块与旧记忆类 |

每个模型提供商都有自己的独立包，例如 `langchain-openai` 1.8.0、`langchain-anthropic` 1.7.10 和 `langchain-ollama` 1.1.0。它们与 `langchain` 同在一个仓库里，但各自按独立标签发布。在 `langchain` 1.5.0 的标签对应的代码树中，OpenAI 包的版本甚至还是 1.7.4 {{code libs/partners/openai/pyproject.toml}}。`langchain-classic` 1.0.8 和 `langchain-community` 0.4.2 的版本号来自 PyPI，而不是本套件的版本采集输出。

`langgraph`、`langgraph-prebuilt`、`langgraph-checkpoint` 与 `langgraph-checkpoint-postgres` 在锁定版本下出自同一次提交，却有着四个不同的版本号。[图](#fig-3-1)展示了每个包的依赖关系。

```figure
id: fig-3-1
kind: tree
title: 锁定版本下各个包的依赖关系
claim: 安装 `deepagents` 会拉入 `langchain`、两个提供商包和 `langsmith`，而安装 `langchain` 会拉入 `langgraph`，后者又依赖 `langchain-core`.
caption: 每条箭头都读作“依赖”，旁边标注包声明的版本范围。灰色框表示 LangChain 之外的依赖，虚线框表示可选扩展。 From the requires_dist lists on PyPI for each version, and capture/out/00-versions.txt.
```

## 哪些内容搬了家 {#s-install-and-the-package-map-what-moved}

旧导入在 1.0 时就已移出 `langchain`，而且有三个仓库在 2026 年被归档。

- **Chains 与旧版智能体。** `LLMChain`、`AgentExecutor`、索引 API 和 hub 模块如今都在 `langchain-classic` 里，导入前缀为 `langchain_classic` {{code libs/langchain/langchain_classic}}。
- **社区集成。** `langchain-community` 0.4.2 是最后一个版本，其仓库已归档。它的 README 明确表示该包已停止维护 {{issue langchain-community README}}。目前仍能安装，但依然依赖 `langchain-classic`。
- **MCP 适配器。** `langchain-mcp-adapters` 已归档。更新日志说明 `langchain` 1.4.0 新增了 `langchain.mcp` 来替代它 {{docs oss/python/releases/changelog}}。在锁定版本下，通过可选扩展 `langchain[mcp]` 即可安装。不要把新旧两者装进同一个环境，因为旧适配器要求 `mcp` 低于 2。
- **LangSmith SDK 仓库。** `langsmith-sdk` 已归档，Python 客户端现在位于 `langsmith-python`。包名 `langsmith` 没有变化。

`langgraph.prebuilt` 中的 `create_react_agent` 仍可导入，但会发出警告提示它已迁移为 `create_agent`。[第 1.3 节](#s-one-create-agent-run)展示了取代它的新智能体。

## Python 3.11 {#s-install-and-the-package-map-python-3-11}

**Python 最低版本（Python floor）：** 分发包在 `requires-python` 中声明支持的最旧 Python 版本。

文档和包元数据在最低版本上并不一致。安装页展示 `pip install -U langchain` 时注释称需要 Python 3.10 或更高版本 {{docs oss/python/langchain/install}}。`langchain` 1.5 的更新日志条目则称需要 Python 3.11 或更高版本 {{docs oss/python/releases/changelog}}。包元数据与更新日志一致：`langchain` 1.5.0 和 `langchain-core` 1.8.0 都声明要求 Python 3.11 或更高版本 {{code libs/langchain_v1/pyproject.toml}}，而 `langgraph` 1.2.22 仍声明支持 3.10。

本手册以优先级高于两份文档的包元数据为准。在 Python 3.10 上执行 `pip install langchain` 会解析出 `langchain` 1.4.x，而且不会有任何提示告诉你拿到的是旧版本线。请使用 Python 3.11 或更高版本。采集套件使用的是 3.13。

这一变更同时打破了发布策略页的一条规则。该页面声明只有在主版本发布时才会提高 Python 最低版本要求 {{docs oss/python/release-policy}}，而 `langchain` 1.5.0 是一个次版本。本手册的冲突登记表把这处分歧记录为冲突 D101。

## 锁文件 {#s-install-and-the-package-map-a-lockfile}

哪怕只有一个包发布了次版本，你的代码看到的行为也可能变化。`langchain-core` 1.7.0 改动了流中的工具调用事件形态，其更新日志直接建议锁定在 1.7 以下以保留旧结构 {{docs oss/python/releases/changelog}}。按 PyPI 的发布日期，`langgraph` 在九天之内接连发布了 1.2.20、1.2.21 和 1.2.22。

因此，请把技术栈中的每个包都精确锁定到单一版本。采集套件在 `capture/requirements.txt` 里锁定了 25 个包，并记录了实际安装的版本：

```listing
title: 采集套件实际安装的版本
source: capture/out/00-versions.txt
lang: text
note: 仅展示 Python 版本之后的头十四行，传递依赖的锁定项已省略。
---
python 3.13

langchain==1.5.0
langchain-core==1.8.0
langgraph==1.2.22
langgraph-checkpoint==4.3.2
langgraph-prebuilt==1.1.2
langgraph-checkpoint-sqlite==3.1.3
deepagents==0.7.38
langsmith==0.14.17
fastmcp==4.2.0
mcp==2.3.0
langchain-text-splitters==1.1.3
langchain-openai==1.8.0
langchain-anthropic==1.7.10
langchain-ollama==1.1.0
…
```

`deepagents` 0.7.38 依赖 `langchain-anthropic` 和 `langchain-google-genai`。它已弃用的默认模型是 Claude {{code libs/deepagents/deepagents/graph.py}}。只有真正用到它时才安装它。

如果要构建只用单个 OpenAI 模型的智能体，在锁定版本下的安装步骤如下：

```bash
python3.13 -m venv .venv
.venv/bin/pip install "langchain==1.5.0" "langchain-core==1.8.0" "langgraph==1.2.22" "langchain-openai==1.8.0"
.venv/bin/pip freeze > requirements.lock
```

之后在其他所有机器上都从 `requirements.lock` 安装，确保每台机器解析出的版本完全相同。

## 安装体积与导入耗时 {#s-install-and-the-package-map-install-size-and-import-time}

**我们实测了** Mac 上两次全新安装的体积：使用同一份锁文件作为约束，且在任何导入生成字节码之前测量。单独安装 `openai` 装了 14 个包，占用 26,356 KiB。安装 `langchain` 加 `langchain-openai` 装了 44 个包，占用 54,312 KiB。

**我们实测了** Mac 上的导入耗时：每种导入都在全新进程中跑 10 次。[图](#fig-3-1b)展示了每一次运行。在已有字节码的情况下，`import openai` 的中位耗时为 0.329 s，而导入 `create_agent` 与 `ChatOpenAI` 需要 0.831 s。没有字节码时，两者分别为 1.064 s 和 2.64 s。这台 Mac 是日常共用的笔记本，因此请把这些数字视为上界。

```figure
id: fig-3-1b
kind: chart
title: 四组导入的耗时，每组各跑 10 次
claim: 导入 `create_agent` 与 `ChatOpenAI` 在预热时约需 0.8 s、无字节码时约需 2.6 s，大约是单独 `import openai` 的两倍半.
caption: 每个圆点是在 Mac 的全新 Python 进程中的一次运行，每条短线是十次运行的中位数。左侧一组磁盘上已有字节码，右侧一组没有。 From capture/lab/summary/import-times-mac.json.
```

对于每次请求都要冷启动的 Serverless 函数或 CLI 工具来说，2.6 s 的导入耗时不可忽视。请在进程启动时一次性完成导入，并在部署镜像里保留编译好的字节码。

```takeaways
- 使用 Python 3.11 或更高版本，因为 `langchain` 1.5.0 无法在 3.10 上安装。
- 在锁文件中把技术栈里的每个包都精确锁定到具体版本。
- 仅在迁移旧代码期间从 `langchain_classic` 导入 chains 和 hub。
- 安装 `langchain[mcp]`，并从同一环境中移除 `langchain-mcp-adapters`。
- 当启动耗时很关键时，把字节码保留在部署镜像中。
```

Sources: capture/out/00-versions.txt, capture/requirements.txt; capture/lab/summary/install-size-mac.json, capture/lab/summary/import-times-mac.json, capture/lab/T01-overhead-mac/07-install-size.txt, capture/lab/T01-overhead-mac/06-import-times.jsonl; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/install, oss/python/releases/changelog, oss/python/release-policy); libs/langchain_v1/pyproject.toml, libs/partners/openai/pyproject.toml, and libs/langchain/langchain_classic at langchain==1.5.0; libs/deepagents/deepagents/graph.py at deepagents==0.7.38; the PyPI JSON of each package and the archived READMEs of langchain-community, langchain-mcp-adapters, and langsmith-sdk, read 2026-11-14.
