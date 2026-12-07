# 来源与冲突登记表

> 本手册将发布标签处的源码排在文档之前，以自有录制的运行记录支撑每一段代码清单与实测数字，并登记了各来源之间的 32 处冲突。

来源分级与[如何阅读本手册](#s-front)一致。当两个来源说法不一致时，等级更高者胜出，对应章节也会如实说明。我们在 2026-11-14 核对了全部来源与每一项事实。[本手册的编写方式](#s-ref-how-this-manual-was-made)详细介绍了实验机器与方法。

## 分级来源 {#s-ref-sources-and-conflicts-the-ranked-sources}

| 等级 | 来源 | 本手册从中取用的内容 |
|---|---|---|
| 1 | 各包在发布标签处的源码 | 每个类、参数、默认值、报错文本以及所有参考表 |
| 2 | 基于单一文档仓库提交构建的 LangChain 文档 | 文档记载的行为（经我们改写，并对照源码与运行结果核实） |
| 3 | 各包的变更日志与发行说明 | 某项改动何时引入，以及归属哪个包版本 |
| 4 | 采集套件（需要模型的场景在 Ollama 上运行 Qwen3 4B） | 每一段代码清单 |
| 5 | 两台机器上的实验记录、针对 LangSmith 托管 API 的实测账号运行、任务套件基准测试，以及第 9 部分的生产服务（其中的 Claude 行均经由 Anthropic API 运行） | 每个以「我们实测了」开头的段落中的所有数字 |

GitHub issue、pull request 和安全公告用作固定版本下某行为的佐证。正文会逐一标明编号，且绝不把某个 issue 的说法当成我们自己的实测结果。项目官网的产品宣传页没有开源许可证。[第 1.1 节](#s-langchain-langgraph-langsmith-and-deep-agents)用我们自己的话概述这些宣传主张，并将其与我们的实测结果并排对比。

## 第 1 级：源码 {#s-ref-sources-and-conflicts-rank-1-the-code}

| 包 | 版本 | 提交 | 使用范围 |
|---|---|---|---|
| `langchain` | 1.5.0（2026-11-11 发布） | `c2f4036e` | 所有部分 |
| `langchain-core` | 1.8.0 | `a4b4a7b9`（与 `c2f4036e` 共享同一 core 源码树） | 所有部分 |
| `langgraph`（含 `langgraph-checkpoint` 4.3.2 与 `langgraph-prebuilt` 1.1.2） | 1.2.22 | `08a20169` | 第 2 部分、第 4 至 6 部分、第 8 部分 |
| `langgraph-checkpoint-sqlite` | 3.1.3 | 发行记录为 `5bd231cb`；我们在包含 3.1.3 的 `08a20169` 处阅读源码 | 第 2 部分、第 5 部分 |
| `langgraph-checkpoint-postgres` | 3.2.1（来自实验环境） | `08a20169` 处的 `langgraph` 仓库 | 第 5 部分、第 9 部分 |
| `deepagents` | 0.7.38 | `c858b364` | [7.4](#s-deep-agents-0-7)、[7.5](#s-a-deep-agent-with-a-subagent-and-files) |
| `langsmith` | 0.14.17 | `15dd2a78` | [7.6](#s-langsmith-tracing)、[7.7](#s-evaluation-with-langsmith) |
| `langgraph-api`、`langgraph-cli` | 0.18.0、0.4.43 | 已发布包 | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| `langchain-openai`、`langchain-anthropic`、`langchain-ollama` | 1.8.0、1.7.10、1.1.0 | 各自标签 | 第 3 部分、[1.2](#s-do-you-need-langchain)、[4.3](#s-structured-output-which-strategy-on-which-provider) |
| `fastmcp`、`mcp` | 4.2.0、2.3.0 | 已发布包 | [7.3](#s-mcp-with-langchain-mcp) |
| `fastapi`、`starlette`、`uvicorn`、`psycopg`、`opentelemetry-sdk` | 0.162.7、1.10.0、0.54.0、3.3.9、1.45.2 | 已发布包（见服务锁文件） | 第 9 部分 |
| `agent-chat-ui` | 无正式发布与标签，固定于 `main` | `0d21f7ff`（提交于 2026-11-03，搭配 `@langchain/langgraph-sdk` 1.12.8） | [8.2](#s-agent-chat-ui-in-front-of-langgraph-dev) |
| `wcmatch` | 12.0.1（来自实验环境） | 已发布包 | [8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) |
| `langchain-mcp-adapters` | 0.3.2（已归档） | 最后一个标签 | [7.3](#s-mcp-with-langchain-mcp)、[8.5](#s-migration-from-0-x-and-stale-advice) |

## 第 2 级：文档 {#s-ref-sources-and-conflicts-rank-2-the-documentation}

官方文档站点始终发布其 main 分支，没有任何文档标签与包版本一一对应。我们统一阅读了 2026-11-13 提交 `04d4d4a` 处的全部页面。各节按页面路径引用文档，最常引用的页面分组如下：

| 页面分组 | 使用范围 |
|---|---|
| LangChain 的智能体、模型、消息、工具与安装页面 | 第 1 部分、第 3 部分、第 4 部分 |
| 结构化输出、内置中间件、自定义中间件、护栏与人工介入审批 | 第 4 部分、第 6 部分 |
| LangChain 与 LangGraph 的流式传输和事件流页面 | 第 2 部分、第 5 部分 |
| 检查点器、持久化、存储、短期与长期记忆及容错页面 | 第 2 部分、第 5 部分、第 6 部分 |
| 图 API、`Send` 与 `Command`、函数式 API、中断、时间旅行、子图与 Pregel | 第 2 部分、第 6 部分 |
| MCP 页面、Deep Agents 概览与检索页面 | 第 7 部分 |
| LangSmith 的追踪、可观测性快速入门、评测、pytest 与用量计费页面 | 第 7 部分 |
| Agent Server、扩容指南、CLI、双重输入、环境变量与独立服务器页面 | 第 1 部分、第 8 部分 |
| 发布策略、变更日志、v1 发布说明与迁移指南 | 第 3 部分、第 8 部分 |

## 第 3 级：发行说明 {#s-ref-sources-and-conflicts-rank-3-releases}

变更日志页面与各包的 GitHub release 标明了每次变动的版本号。[第 8.5 节](#s-migration-from-0-x-and-stale-advice)据此梳理了自 0.x 以来各项变化的时间线。

图示中出现的 LangChain、LangGraph 和 Python 标识归各自权利人所有，我们仅用于标示对应项目。

## 第 4 级与第 5 级：采集套件与实验记录 {#s-ref-sources-and-conflicts-ranks-4-and-5-the-kit-and-the-lab}

采集套件共输出 56 个文件：19 个无模型文件、36 个录制文件和 1 个附属元数据文件。实验目录包含 51 个实验文件夹、48 份汇总文件以及带独立汇总的基准测试。第 9 部分的生产服务将源码、原始运行记录和十份汇总保存在同一个目录中。基准测试与生产服务均按 2026-11-14 读取的 Anthropic 官方目录价核算每次 Claude 调用的费用。[本手册的编写方式](#s-ref-how-this-manual-was-made)列出了每个实验的运行机器与样本量。

## Issue 与安全公告 {#s-ref-sources-and-conflicts-issues-and-advisories}

| Issue | 报告内容 | 使用章节 |
|---|---|---|
| langgraph #9267 | 未配置检查点器时设置 `durability="sync"` 会抛出 `AttributeError` | [5.3](#s-durability-modes-and-a-crash-between-two-steps)、[8.6](#s-symptom-cause-fix) |
| langgraph #8039 | `sync` 模式并未固定 `put_writes` 与 `put` 的先后顺序 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| langgraph #9185、#9240 | 抛出异常的节点在恢复后会重新运行，并请求在文档中写明持久化不是精确一次语义 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| langgraph #8757 | `SqliteStore` 删除条目后仍残留向量行 | [5.4](#s-stores-and-long-term-memory)、[8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) |
| langgraph #7714 | 报告检查点带来 token 成本，后因检查点不会发给模型而关闭 | [5.5](#s-context-engineering-and-summarization) |
| langchain #38352 | 摘要后出现孤立工具消息，我们的运行未能复现 | [5.5](#s-context-engineering-and-summarization) |
| langgraph #8388、#8184、#8826、#8938 | 序列化器无法还原的对象类型，以及启用加密后仍存有明文行 | [5.6](#s-serialization-of-state-and-what-does-not-round-trip) |
| langchain #38484、#38533 | v3 消费者一次性收到整段最终回答，以及一个只改了 `create_agent` 而未改投影逻辑、最终关闭的 PR | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)、[2.5](#s-where-each-stream-mode-comes-from) |
| langgraph #9712 | 发生 `InvalidUpdateError` 后，已保存的线程在每次读取时都会持续报错直到部署归约器（由我们上报） | [6.1](#s-stategraph-state-and-reducers)、[2.2](#s-channels-and-colliding-writes)、[8.6](#s-symptom-cause-fix) |
| langchain #40492 | 中间件跳转可能绕过批量模式的人工审批 | [4.5](#s-middleware-hooks-and-their-order)、[6.5](#s-human-in-the-loop-batched-and-per-call)、[8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) |
| langchain #33787、langgraph #9106 | 编辑调用后仍运行旧调用，以及恢复时重跑已完成分支，两者均未复现 | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| langchain #40531、langgraph #7988 | 缺少 id 的工具调用，以及两个同名工具 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| langchain #40688 | 工具重试会重复执行非幂等工具 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| langgraph #8517 | `ToolNode` 在 `ainvoke` 下忽略 `max_concurrency` | [4.1](#s-create-agent-and-the-graph-it-builds) |
| langchain #40471 | MCP 错误结果丢失 `structuredContent` | [7.3](#s-mcp-with-langchain-mcp) |
| langchain #41870 | `tracing_context(enabled="local")` 仍会外发 LangChain 代码的运行数据（由我们上报） | [7.6](#s-langsmith-tracing)、[7.7](#s-evaluation-with-langsmith) |
| langsmith-python #106 | `evaluate(upload_results=False)` 打印未格式化的 `%s` 并给同一次调用起了三个名字（由我们上报） | [7.7](#s-evaluation-with-langsmith) |
| langsmith-python #107 | 开启记录时，除非设置 `LANGSMITH_TRACING=true`，否则 pytest 插件的每次 `log_*` 调用都会抛错（由我们上报） | [7.7](#s-evaluation-with-langsmith) |

[第 8.4 节](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses)给出了安全公告汇总表，列出每条公告的影响版本范围及我们在固定版本下的验证结果。

## 冲突登记表 {#s-ref-sources-and-conflicts-the-conflict-register}

每一行记录两个来源之间的一处分歧。第三列是本手册给出的采信裁定，最后一列标明截至 2026-11-14 上游项目的处理状态。

| 编号 | 来源分歧 | 本手册采信 | 涉及章节 | 上游状态 |
|---|---|---|---|---|
| D2 | `GenericFakeChatModel` 文档字符串称其不支持流式，单元测试文档却称支持；源码会流式输出文本但丢弃工具调用。 | 以源码为准：用真实模型或支持流式工具调用的假模型测试流式输出 | [8.6](#s-symptom-cause-fix) | 未找到相关 issue |
| D3 | `ToolRuntime` 文档字符串示例调用 `stream_writer.write`，实际类型是普通可调用对象。 | 以源码为准：直接调用 `runtime.stream_writer(value)` | [3.4](#s-tools-toolruntime-and-tool-errors) | 未核查 |
| D4 | `StreamMode` 与流式文档列出七种模式，运行时循环还接受 `tools`。 | 以源码与采集为准：`tools` 是有效模式 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)、[R.3](#s-ref-stream-modes-and-event-types) | 未核查 |
| D6 | `durability="sync"` 是文档记载的模式，但无检查点器时会抛出 `AttributeError`。 | 以实测为准：仅在配置了检查点器时使用 `sync` | [5.3](#s-durability-modes-and-a-crash-between-two-steps) | 固定版本时 issue #9267 仍开放，修复 PR #9268 未合并即关闭 |
| D8 | `create_deep_agent` 文档字符串提到 `execute` 却未提 `delete`，默认后端实际绑定 `delete` 而无 `execute`。 | 以采集为准：`delete` 是默认工具 | [7.4](#s-deep-agents-0-7) | 未核查 |
| D101 | 安装页与发布策略写着 Python 3.10，且策略称仅在主版本提高最低要求；`langchain` 1.5.0 实际需要 3.11。 | 以包元数据为准：需要 Python 3.11 及以上 | [3.1](#s-install-and-the-package-map)、[8.5](#s-migration-from-0-x-and-stale-advice) | 在文档 `04d4d4a` 处仍未修复 |
| D102 | 批量模式示例将调用编辑为新工具名；逐调用模式正文与 1.4.6 变更日志称编辑不能更改工具名。 | 以实验为准：批量模式允许切换工具，逐调用模式拒绝切换 | [6.5](#s-human-in-the-loop-batched-and-per-call) | 开放 |
| D104 | 智能体页面称 `messages` 为只追加列表；记忆页面则使用 `RemoveMessage` 删除消息。 | 以 `add_messages` 源码为准：支持追加、按 id 替换和删除 | [6.1](#s-stategraph-state-and-reducers) | 开放 |
| D105 | 图 API 页面写 10,007（旧版为 10,000），服务器文档写 10011，旧资料写 25。 | 以源码与运行为准：普通图 10007，`create_agent` 9999，`langgraph dev` 下 10007 | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit)、[8.1](#s-agent-server-langgraph-dev-up-and-deploy)、[R.5](#s-ref-environment-variables) | 开放 |
| D106 | 存储页面将 `InMemoryStore` 链接到 `langchain_core.stores` 的类，但示例代码导入的是 `langgraph.store.memory`。 | 以源码为准：从 `langgraph.store.memory` 导入 | [5.4](#s-stores-and-long-term-memory)、[R.4](#s-ref-checkpointer-and-store-api) | 开放 |
| D107 | 两篇 v1 发布说明都将 `create_react_agent` 链接到了 `langchain-classic` 中的同名函数。 | 以源码为准：存在两个同名函数 | [8.5](#s-migration-from-0-x-and-stale-advice) | 开放 |
| D108 | 一张 LangSmith FAQ 表格将检查点器称作社区代码，并把流式能力称作基础功能。 | 以当前文档页面与源码为准 | [8.5](#s-migration-from-0-x-and-stale-advice) | 开放 |
| D109 | Deep Agents 概览将规划列为默认启用，但 0.7.0 变更日志将其改为按需开启。 | 以变更日志与采集为准：需显式添加 `TodoListMiddleware` | [7.4](#s-deep-agents-0-7)、[8.5](#s-migration-from-0-x-and-stale-advice) | 开放 |
| D111 | 产品页宣称追踪绝不影响应用；追踪文档称 `LANGCHAIN_CALLBACKS_BACKGROUND=false` 会让回调等待；固定版本源码根本不读该变量。 | 以实验与源码为准：Qwen3 4B 对接托管 API 时每次智能体运行增加约 6 ms，且该变量在固定版本下无效果 | [7.6](#s-langsmith-tracing) | 在文档 `04d4d4a` 处仍未修复 |
| D113 | 提示词库页面仍通过 `langchain_classic` 讲解提示词库用法。 | 采信同一页面推荐的 LangSmith 客户端方法 | [7.7](#s-evaluation-with-langsmith)、[8.5](#s-migration-from-0-x-and-stale-advice) | 开放 |
| D114 | 一篇追踪教程开篇仍使用 LCEL 链。 | 改用追踪 `create_agent` 智能体 | [8.5](#s-migration-from-0-x-and-stale-advice) | 开放 |
| D116 | 本地服务器文档仍印着旧名 LangGraph Studio。 | 使用现行名称：LangSmith Studio 与 Agent Server | [8.5](#s-migration-from-0-x-and-stale-advice) | 开放 |
| D117 | v1 发布页仍保留冻结版的内容块提供商列表，且未提及 `langchain.mcp`。 | 以变更日志与最新文档为准 | [8.5](#s-migration-from-0-x-and-stale-advice) | 开放 |
| D118 | 检查点器文档称必须在运行前先创建线程，其实这是 Agent Server 的规则。 | 以源码为准：首个检查点会自动创建线程 | [5.2](#s-checkpointers-and-threads) | 开放 |
| D119 | 检查点器文档未说明默认持久化模式，Agent Server 页面写着 `async`。 | 以源码为准：`async` | [5.3](#s-durability-modes-and-a-crash-between-two-steps) | 开放 |
| D121 | 结构化输出文档称当模型不支持原生结构化输出时，智能体会自动改用工具调用，连 `ProviderStrategy` 也是如此。 | 以源码为准：显式指定的策略保持不变，不会自动切换 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) | 开放 |
| D123 | `langgraph dev` 帮助文本写每工作进程 10 个并发作业，源码为 1；文档写 Python 为 1、JS 为 10。 | 以源码与运行为准：1 | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) | 开放 |
| D124 | 流式文档称 `tasks` 模式需要检查点器，但采集套件在无检查点器时拿到了 `tasks` 和 `debug` 的流块。 | 以采集为准 | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) | 未核查 |
| D130 | 内置中间件页面列出 22 个类；实际 `langchain` 只有 19 个，另外 3 个来自 `deepagents`。 | 以源码为准：`langchain` 中为 19 个 | [4.6](#s-the-built-in-middleware) | 开放 |
| D131 | 后端页面称 `virtual_mode` 默认为 `False`，源码实际设为 `True`。 | 以源码与运行为准：不传 `virtual_mode` 构建的后端给出了与 `virtual_mode=True` 完全相同的 28 项结果 | [8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) | 未核查 |
| D132 | 权限页面称排在前面的 `/workspace/**` 允许规则会匹配 `.env`，导致后续拒绝规则永不触发。 | 以运行为准：`/workspace/**` 不匹配点开头文件，两种顺序都拒绝了 `/workspace/.env`，且都放行了 `/.env` | [8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) | 未核查 |
| D133 | 权限示例「Deny all access」、「Read-only」和「Isolate to a workspace directory」均使用 `/**`。 | 以运行为准：`/**` 会跳过点文件，导致 `.env`、`.git` 和 `.bashrc` 仍可读可写，且工作区隔离列表还会误拦对 `/workspace` 的 `ls` | [8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) | 未核查 |
| D134 | 后端页面提到读取 `assistant_id` 的旧默认行为，同时又称自 v0.5.0 起命名空间为必填。 | 以源码与运行为准：在 0.7.38 中命名空间必填，`StoreBackend(store=s)` 抛出 `TypeError` | [5.4](#s-stores-and-long-term-memory) | 未核查 |
| D135 | 复合后端示例传入了 `namespace=lambda _rt: ("memories",)`。 | 以运行为准：该工厂让所有用户共用同一命名空间，必须按用户 id 构造命名空间 | [5.4](#s-stores-and-long-term-memory)、[8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) | 未核查 |
| D136 | 后端页面允许命名空间标签中出现句点，并建议拿用户身份作标签；但存储层遇到句点会抛出 `InvalidNamespaceError`。 | 以运行为准：用邮箱地址作标签会在写入时失败，应映射为不含句点的标签 | [5.4](#s-stores-and-long-term-memory) | 未核查 |
| D137 | Deep Agents 模型页给 `openai:gpt-5.4` 标的总分是 0.18，给 `anthropic:claude-opus-4-6` 标的是 0.26。 | 以该页面本身数据为准：每个总分其实直接等于该行的工具使用得分，而文件操作、检索和摘要分数都在 0.92 至 1.00 之间，且同一行混拼了 3 次不同 CI 运行的数据 | [1.2](#s-do-you-need-langchain) | 无上游条目 |
| D209 | 用户反馈在 Bedrock 和 Ollama 上显式使用 `ProviderStrategy` 会直接报错而不切到工具调用，而文档称会自动切换。 | 以源码与实验为准：不会切换 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) | issue langchain #35119 |
| D211 | 某网页声称 LangGraph 流式会给首 token 增加 100 至 300 ms 延迟，但未给测试方法。 | 以实验为准：Qwen3 4B 上中位延迟低于 3.5 ms | [5.1](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode) | 无上游条目 |

编号并不连续。调研阶段为每类来源预留了各自号段：D1 至 D17 对应源码，D101 至 D137 对应文档，D201 至 D211 对应社区帖子与 issue。本登记表收录了正文中引用的全部编号。

Sources: front.md; manual.json (pin, sources); the Sources line and the citations of every file under sections/; capture/README.md, capture/lab/README.md.
