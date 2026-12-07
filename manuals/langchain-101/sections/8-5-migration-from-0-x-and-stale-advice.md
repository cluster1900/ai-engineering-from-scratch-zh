# 从 0.x 迁移与识别过时建议

> 大多数 0.x 代码已迁至 `langchain-classic` 或更改了名称，而旧建议仍留在教程、notebook 和部分文档页中，因此每个导入都要对照固定版本核验。

你打开一个 2024 年的项目。它从 `langchain.agents` 导入 `AgentExecutor`，从 `langchain_community` 导入加载器，又从 `langchain_mcp_adapters` 导入 `MultiServerMCPClient`。到了 `langchain` 1.5.0 上，第一个导入直接报错，第二个来自已停止维护的包，第三个则会与 `langchain[mcp]` 冲突。

读完本节后，你能把 0.x 代码迁移到 1.x 名称，并能分辨过时的文档页或 notebook 与当前版本。

## 支持窗口 {#s-migration-from-0-x-and-stale-advice-the-support-window}

根据发布策略，LangChain 0.3 的维护期持续到 2026 年 12 月 {{docs oss/python/release-policy}}。这条分支仍在发版：按 PyPI 上的发布日期，`langchain` 0.3.30 和 `langchain-core` 0.3.86 发布于 2026-05-07。`langchain` 0.3.30 携带了 `loads` 和 `dumps` 的安全加固。`langchain-core` 0.3.86 修复了路径穿越漏洞 CVE-2026-34070。因此 0.3 代码目前仍可运行，但安全修复会在 2026 年之后停止。

同一份发布策略宣称 1.x 内的次版本升级不会引入破坏性变更。但有两个次版本实际上改变了升级方必须做的事。`langchain` 1.5.0 把 Python 最低版本抬升到了 3.11，如[第 3.1 节](#s-install-and-the-package-map)所示。按 `langchain-core` 1.7.0 的发布说明，`langchain-core` 1.7.0 把流式工具调用参数从快照改成了切片。务必用锁文件固定版本，每次抬升次版本号前先读变更日志。

| 包分支 | 最低 Python 版本 |
|---|---|
| 0.3 | 3.9 |
| `langchain` 1.0 至 1.4、`langchain-core` 1.0 至 1.7，依据 PyPI 元数据 {{site pypi.org/project/langchain}} | 3.10 |
| `langchain` 1.5.0、`langchain-core` 1.8.0、`langchain-openai` 1.8.0 与 `deepagents` 0.7.38 | 3.11 |
| `langchain-anthropic` 1.7.10 与 `langchain-ollama` 1.1.0 | 3.10 |
| `langgraph` 1.2.22、其各 checkpointer 与 `langsmith` 0.14.17 | 3.10 |

## 发生迁移的导入 {#s-migration-from-0-x-and-stale-advice-imports-that-moved}

| 0.x 导入 | 固定版本下的去向 | 所在章节 |
|---|---|---|
| `from langchain.chains import LLMChain` | `langchain_classic.chains`，自 0.1.17 起已弃用，计划在 2.0.0 移除 {{code libs/langchain/langchain_classic/chains/llm.py}} | [3.1](#s-install-and-the-package-map) |
| `from langchain.agents import AgentExecutor, initialize_agent` | `langchain_classic.agents`，其中 `initialize_agent` 已弃用。新建 agent 改用 `langchain.agents.create_agent` | [4.1](#s-create-agent-and-the-graph-it-builds) |
| `from langchain import hub` | `langchain_classic.hub`，其推送与拉取已弃用，改为使用 LangSmith SDK {{code libs/langchain/langchain_classic/hub.py}} | [3.5](#s-the-system-prompt) |
| `langchain.retrievers.MultiQueryRetriever`、`RetrievalQA` | `langchain-classic`。`BaseRetriever` 仍留在 `langchain_core.retrievers` | [7.1](#s-embeddings-splitters-vector-stores-and-retrievers) |
| `langchain_community.*` | 在 0.4.2 停止维护，仓库已归档。凡有对应提供商独立包的，一律改用提供商包 | [3.1](#s-install-and-the-package-map) |
| `from langchain_mcp_adapters.client import MultiServerMCPClient` | `langchain.mcp.MCPAdapter`，处于 beta 阶段，通过 `langchain[mcp]` 安装 | [7.3](#s-mcp-with-langchain-mcp) |
| `from langgraph.prebuilt import create_react_agent` | `langchain.agents.create_agent`。旧函数目前仍可导入，但会发出警告 | [4.1](#s-create-agent-and-the-graph-it-builds) |
| `from langgraph.checkpoint.memory import MemorySaver` | `InMemorySaver`。`MemorySaver` 作为别名保留 {{code libs/checkpoint/langgraph/checkpoint/memory/__init__.py}} | [5.2](#s-checkpointers-and-threads) |
| `from langgraph.errors import NodeInterrupt` | `langgraph.types.interrupt`，恢复时使用 `Command(resume=...)` | [6.4](#s-interrupt-and-resume) |
| `from langgraph.constants import Send` | `from langgraph.types import Send` | [6.2](#s-edges-send-and-command) |

LangSmith SDK 的仓库也迁移到了 `langchain-ai/langsmith-python`。包名 `langsmith` 没有变化。

## 从 `create_react_agent` 迁移到 `create_agent` {#s-migration-from-0-x-and-stale-advice-create-react-agent-to-create-agent}

v1 发布的迁移指南列出了每一个发生变动的参数 {{docs oss/python/migrate/langchain-v1}}。我们对照固定版本的源码逐行核验了每一项。

| `create_react_agent` | `create_agent` |
|---|---|
| `prompt=` | `system_prompt=`，接受字符串或 `SystemMessage` |
| 可调用对象形式的 `prompt` | `@dynamic_prompt` 中间件 |
| `pre_model_hook`、`post_model_hook` | `before_model` 和 `after_model` 中间件 |
| Pydantic 或 dataclass 状态 | 继承自 `AgentState` 的 `TypedDict`，通过 `state_schema` 传入 |
| 由可调用对象动态选择模型 | `wrap_model_call` 中间件配合 `request.override(model=...)` |
| 已经调用过 `bind_tools` 的模型 | 不在函数签名内（签名只收字符串或聊天模型），且不做校验。应传入普通模型与工具列表 |
| `ToolNode(handle_tool_errors=...)` | `ToolErrorMiddleware(on_error)` 或 `wrap_tool_call` 中间件 |
| 位于额外末尾节点的 `response_format` | 主循环内的结构化输出，通过 `ToolStrategy`、`ProviderStrategy` 或 `AutoStrategy` 实现 |
| 流中的节点名 `agent` | `model` |
| `config["configurable"]` 中的静态数据 | `invoke` 上的 `context=`，由 `context_schema` 约束类型 |
| LangGraph 的默认递归上限 | 9999 步，由 `create_agent` 设定 {{code libs/langchain_v1/langchain/agents/factory.py}} |

[第 4.1 节](#s-create-agent-and-the-graph-it-builds)展示了 `create_agent` 构建的图，[第 4.5 节](#s-middleware-hooks-and-their-order)展示了替代旧钩子的各类中间件钩子。

## 发生变动的 LangGraph 名称 {#s-migration-from-0-x-and-stale-advice-langgraph-names-that-changed}

有两处弃用在捕获套件中直接以警告形式出现。第一处来自带旧参数 `checkpoint_during` 的图运行：

```listing
title: 固定版本下的 `checkpoint_during`
source: capture/out/31-durability.txt
lang: text
---
warning LangGraphDeprecatedSinceV10: `checkpoint_during` is deprecated and will be removed. Please use `durability` instead. Deprecated in LangGraph V1.0 to be removed in V2.0.
```

第二处来自把 `invoke(version="v2")` 的输出当成字典读取：

```listing
title: 以字典方式读取 `GraphOutput`
source: capture/out/24-stream-v2.txt
lang: text
---
warning LangGraphDeprecatedSinceV11: Accessing GraphOutput via `result[key]` is deprecated. Use `result.value` to access the output value directly, or `result.interrupts` for interrupts. Deprecated in LangGraph V1.1 to be removed in V3.0.
```

另外三项变动不发任何警告，但旧代码会对它们产生误读：

- **递归上限。** 旧建议常说默认是 25。在当前固定版本下，`StateGraph` 停在 10007 步，而 `create_agent` 停在 9999 步。[第 6.8 节](#s-error-handlers-node-timeouts-and-the-recursion-limit)给出了这两者的记录。
- **`Interrupt`。** `ns`、`when` 和 `resumable` 字段已经移除，`interrupt_id` 在 0.6.0 中改成了 `id` {{code libs/langgraph/langgraph/types.py}}。
- **Deep Agents 0.7.0。** `create_deep_agent` 不再默认加入 `TodoListMiddleware`，因此 `write_todos` 不再是默认工具。[第 7.4 节](#s-deep-agents-0-7)列出了默认工具集。

## 文档中的过时页面 {#s-migration-from-0-x-and-stale-advice-stale-pages-in-the-docs}

文档站点直接部署其主分支，因此大多数页面描述的都是固定版本或更新的状态。我们在保存下来的全部文档页中搜索了 `AgentExecutor`、`initialize_agent`、`create_react_agent`、`MultiServerMCPClient` 和 `LangGraph Platform` 等旧名称。前两个以及旧平台名称没有出现。其余几个只出现在迁移页和发布说明页中，本就应当如此。

但在文档 commit `04d4d4a` 上，下面这些页面仍在教授旧状态。每一项都登记在本手册的冲突登记表中。

| 页面 | 过时内容 | 冲突编号 |
|---|---|---|
| `oss/python/langchain/install` 与 `oss/python/release-policy` | 仍把 Python 3.10 写为最低版本 | D101 |
| `oss/python/releases/langchain-v1` | 支持内容块的提供商列表，以及缺少 `langchain.mcp` 的命名空间表 | D117 |
| 两篇 v1 发布页 | 指向 `create_react_agent` 的链接实际跳到了 `langchain-classic` 中的同名函数 | D107 |
| `langsmith/faq` | 一张将 checkpointer 称为社区代码、称流式输出仅为基础能力的表格 | D108 |
| `langsmith/manage-prompts-programmatically` | 仍通过 `langchain_classic` 使用 hub 并把提示词用管道接到模型 | D113 |
| `langsmith/trace-with-langchain` | 把一条 LCEL 链作为第一个示例 | D114 |
| `oss/python/deepagents/overview` | 首段仍把规划能力称作默认内置 | D109 |
| `oss/python/langgraph/local-server` | 仍使用旧称 LangGraph Studio | D116 |

## 旧 notebook 与教程 {#s-migration-from-0-x-and-stale-advice-old-notebooks-and-tutorials}

一份 notebook 或教程只保证在作者锁定的版本上跑得通。像 `langchain>=0.3.9` 这样只设下限的写法会让 pip 直接装上 1.5.0，代码就落到了作者从未测过的大版本上。先读锁文件，再在显示全部警告的条件下运行代码。上面的导入迁移表给出了每个旧名称的修正方式。

其中有两个旧名称在固定版本下依然能导入并打印警告。`NodeInterrupt` 警告自己已弃用并指向 `interrupt` {{code libs/langgraph/langgraph/errors.py}}。从 `langgraph.constants` 导入 `Send` 也会发出警告并指向 `langgraph.types` {{code libs/langgraph/langgraph/constants.py}}。

`compile` 上的静态参数 `interrupt_before` 并不算过时，因为 `compile` 依然接受它 {{code libs/langgraph/langgraph/graph/state.py}}。应先教授 `interrupt()`，把 `interrupt_before` 留作调试手段。

```takeaways
- 迁移 0.x 代码之前，先在锁文件中固定所有包的版本。
- 只在逐步把旧链替换为 `create_agent` 的过渡期从 `langchain_classic` 导入旧组件。
- 把 `prompt` 改名为 `system_prompt`，并把旧钩子迁入中间件。
- 开启警告运行代码，逐一修复每条 `LangGraphDeprecatedSinceV10` 和 `V11` 警告。
- 复制任何 notebook 代码之前，先核对它锁定的依赖版本。
- 抬升次版本号之前，先阅读该次版本的变更日志。
```

Sources: capture/out/31-durability.txt, capture/out/24-stream-v2.txt; libs/langchain/langchain_classic/chains/llm.py, libs/langchain/langchain_classic/hub.py, libs/langchain/langchain_classic/agents/initialize.py, and libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0; libs/langgraph/langgraph/types.py, libs/langgraph/langgraph/errors.py, libs/langgraph/langgraph/constants.py, libs/langgraph/langgraph/graph/state.py, libs/prebuilt/langgraph/prebuilt/chat_agent_executor.py, and libs/checkpoint/langgraph/checkpoint/memory/__init__.py at langgraph 1.2.22; the GitHub releases langchain==0.3.30, langchain-core==0.3.86, langchain-core==1.7.0, langchain==1.5.0, and deepagents==0.7.0; docs.langchain.com at docs commit 04d4d4a (oss/python/migrate/langchain-v1, oss/python/migrate/langgraph-v1, oss/python/release-policy, oss/python/releases/changelog, and the pages in the stale table).
