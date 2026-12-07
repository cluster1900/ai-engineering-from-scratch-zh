# 环境变量

> 本页列出技术栈或其文档在固定版本下提到的 23 个环境变量，并标明读取它们的文件与行号。

请在进程启动前设置这些变量。`LANGGRAPH_DEFAULT_RECURSION_LIMIT`、增量快照设置以及 `LANGGRAPH_STRICT_MSGPACK` 都在各自模块导入时读取。LangSmith SDK 会在首次读取后缓存每个变量的值 {{code src/langsmith/utils.py:394}}，并优先查找 `LANGSMITH_` 前缀，找不到时再查 `LANGCHAIN_` 前缀 {{code src/langsmith/utils.py:377-381}}。追踪开关是个例外：无论带哪种前缀，只要设置了 `TRACING_V2` 变量，它的优先级都高于 `LANGSMITH_TRACING`。若某一行仅以文档为依据，表中会明确说明。

## LangGraph {#s-ref-environment-variables-langgraph}

| 变量 | 默认值 | 作用 | 读取位置 | 章节 |
|---|---|---|---|---|
| `LANGGRAPH_DEFAULT_RECURSION_LIMIT` | `10007` | 运行配置未指定 `recursion_limit` 时采用的递归上限 | {{code libs/langgraph/langgraph/_internal/_config.py:42-43}} | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |
| `LANGGRAPH_DELTA_MAX_SUPERSTEPS_SINCE_SNAPSHOT` | `5000` | `DeltaChannel` 在不写入完整快照的情况下允许经历的最大步数 | {{code libs/langgraph/langgraph/_internal/_config.py:45-46}} | [5.5](#s-context-engineering-and-summarization) |
| `LANGGRAPH_STRICT_MSGPACK` | `false` | 设为 `1`、`true` 或 `yes` 时拦截所有不在白名单中的 msgpack 类型 | {{code libs/checkpoint/langgraph/checkpoint/serde/_msgpack.py:12-16}} | [5.6](#s-serialization-of-state-and-what-does-not-round-trip)、[8.4](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses) |
| `LANGGRAPH_AES_KEY` | 无 | `EncryptedSerializer` 使用的 16、24 或 32 字节密钥；既未设置此变量又未传 `key` 参数时抛出 `ValueError` | {{code libs/checkpoint/langgraph/checkpoint/serde/encrypted.py:54-59}} | [R.4](#s-ref-checkpointer-and-store-api) |

`create_agent` 构建的图通过自身配置把递归上限固定为 9999，因此上述变量不会影响它。[第 6.8 节](#s-error-handlers-node-timeouts-and-the-recursion-limit)实测了该变量：设为 25 时普通图循环会在第 25 步停止。智能体保持 9999 这一结论来自源码阅读，未单独跑测试。

## LangChain {#s-ref-environment-variables-langchain}

| 变量 | 默认值 | 作用 | 读取位置 | 章节 |
|---|---|---|---|---|
| `LC_OUTPUT_VERSION` | 无 | 聊天模型的默认 `output_version`，可设为 `v0` 或 `v1` | {{code libs/core/langchain_core/language_models/chat_models.py:396-397}} | [3.3](#s-messages-and-content-blocks) |
| `LANGSMITH_GATEWAY` | 无 | 设为 `true` 或具体 URL 时，将 `ChatOpenAI` 和 `ChatAnthropic` 等提供商集成路由至 LangSmith 模型网关；`init_chat_model` 的 `langsmith` 提供商无需此变量也会走网关 {{code libs/langchain_v1/langchain/chat_models/base.py:24-37}} | {{code libs/core/langchain_core/utils/_gateway.py:35}} {{code libs/core/langchain_core/utils/_gateway.py:95}} | [3.2](#s-init-chat-model-and-model-profiles) |
| `LANGSMITH_GATEWAY_API_KEY` | 无 | 上述网关的密钥；未设置时回退读取 `LANGSMITH_API_KEY` | {{code libs/core/langchain_core/utils/_gateway.py:36-37}} {{code libs/core/langchain_core/utils/_gateway.py:165}} | [3.2](#s-init-chat-model-and-model-profiles) |

## LangSmith 追踪与测试 {#s-ref-environment-variables-langsmith-tracing-and-tests}

| 变量 | 默认值 | 作用 | 读取位置 | 章节 |
|---|---|---|---|---|
| `LANGSMITH_TRACING_V2`、`LANGCHAIN_TRACING_V2` | 无 | 值严格为 `true` 时开启追踪 | {{code src/langsmith/utils.py:138-140}} | [7.6](#s-langsmith-tracing) |
| `LANGSMITH_TRACING`、`LANGCHAIN_TRACING` | 无 | 同样的开关，仅在两个 `TRACING_V2` 变量均未设置时读取 | {{code src/langsmith/utils.py:138-140}} | [7.6](#s-langsmith-tracing) |
| `LANGSMITH_API_KEY` | 无 | LangSmith 客户端密钥 | {{code src/langsmith/utils.py:803-805}} | [7.6](#s-langsmith-tracing) |
| `LANGSMITH_ENDPOINT` | LangSmith 云端 API | 客户端发送运行数据的目标地址；指向内网服务可让数据留在本地 | {{code src/langsmith/utils.py:789-797}} | [7.6](#s-langsmith-tracing) |
| `LANGSMITH_PROJECT` | `default` | 追踪数据归属的项目名，服务端会在首次运行时创建；pytest 插件仅在未设置 `LANGSMITH_EXPERIMENT` 时用它作为实验前缀 | {{code src/langsmith/utils.py:420-436}} {{code src/langsmith/testing/_internal.py:428-431}} | [7.6](#s-langsmith-tracing)、[7.7](#s-evaluation-with-langsmith) |
| `LANGSMITH_TEST_SUITE` | 仓库名加测试模块名 | pytest 插件创建的数据集名称 | {{code src/langsmith/testing/_internal.py:437-448}} | [7.7](#s-evaluation-with-langsmith) |
| `LANGSMITH_EXPERIMENT` | 无 | pytest 插件生成实验名的前缀，后接冒号与 8 位随机十六进制字符 | {{code src/langsmith/testing/_internal.py:428-432}} | [7.7](#s-evaluation-with-langsmith) |
| `LANGSMITH_TEST_TRACKING` | 无（即默认开启记录） | 设为 `false` 时运行带 LangSmith 标记的测试但不记录实验；它不会关闭 `LANGSMITH_TRACING`，测试内部的运行仍会被上传；记录开启时，除非 `LANGSMITH_TRACING` 为 `true`，否则每次 `log_*` 调用都会报错 | {{code src/langsmith/utils.py:143-145}} | [7.7](#s-evaluation-with-langsmith) |
| `LANGSMITH_TEST_CACHE` | 无 | 测试插件缓存 API 调用结果的目录 | {{code src/langsmith/utils.py:513}} | [7.7](#s-evaluation-with-langsmith) |
| `LANGCHAIN_CALLBACKS_BACKGROUND` | 无 | 文档称设为 `false` 会让回调同步等待；我们在 `langchain-core` 1.8.0 和 `langsmith` 0.14.17 中未找到任何读取它的代码；`langgraph-cli` 在 deploy 命令中将其列为保留名，`langgraph-api` 则为 JS 工作进程将其设为 `true` | 仅见于文档，以及 {{code libs/cli/langgraph_cli/deploy.py:76}}（源码树第 76 行，0.4.43 wheel 第 71 行） {{code langgraph_api/js/remote.py:119}} | [7.6](#s-langsmith-tracing) |

追踪还有三个优先级高于环境变量的开关：依次为 `tracing_context`、当前活跃的运行树和全局设置 {{code src/langsmith/utils.py:119-140}}。[第 7.6 节](#s-langsmith-tracing)列出了完整顺序。

## Agent Server 及其 CLI {#s-ref-environment-variables-agent-server-and-its-cli}

| 变量 | 默认值 | 作用 | 读取位置 | 章节 |
|---|---|---|---|---|
| `N_JOBS_PER_WORKER` | 文档写 10，`langgraph dev` 下为 1 | 单个队列工作进程同时执行的运行数量 | 文档，以及 `langgraph dev` 的默认值 {{code langgraph_api/cli.py:273}} | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| `LANGGRAPH_CLOUD_LICENSE_KEY` | 无 | 用于生产环境 `langgraph up` 的服务许可证 | 采集文件 `T15-agent-server-x86/08-up-start-excerpt.txt` | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| `LANGSMITH_API_KEY` | 无 | 本地开发模式下启动 `langgraph up` 的另一种凭据 | 采集文件 `T15-agent-server-x86/10-up-license-excerpt.txt` | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| `DISABLE_TRUSTSTORE` | 无 | 设为 `true` 会阻止 `langgraph-api` 将 `truststore` 注入 SSL 层，使服务端绕过操作系统信任库校验 TLS 证书 | {{code langgraph_api/server.py:11-17}} | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |
| `LANGGRAPH_HOST_API_KEY` | 无 | `langgraph deploy` 使用的密钥，读取优先级高于 `LANGSMITH_API_KEY` 和 `LANGCHAIN_API_KEY` | {{code libs/cli/langgraph_cli/deploy.py:96-100}}（源码树第 96 至 100 行，0.4.43 wheel 第 91 至 95 行） | [8.1](#s-agent-server-langgraph-dev-up-and-deploy) |

文档声称服务端的递归上限是 10011，`langgraph-api` 0.18.0 源码也确实设置了这个值 {{code langgraph_api/utils/config.py:44}}。但我们在 `langgraph dev` 下的实测仍在 10007 步停止，如[第 8.1 节](#s-agent-server-langgraph-dev-up-and-deploy)所示。冲突登记表将这些数字记为 D105。

## 采集套件 {#s-ref-environment-variables-the-capture-kit}

`capture/run.py` 会在执行任何场景前设定一份干净固定的环境变量。

| 变量 | 采集套件的处理方式 |
|---|---|
| 所有以 `LANGSMITH_`、`LANGCHAIN_`、`LANGGRAPH_`、`OPENAI_`、`ANTHROPIC_`、`LC_` 开头的变量以及 `OLLAMA_HOST` | 全部清除 |
| `LANGSMITH_TRACING` | 设为 `false` |
| `TZ` | 设为 `UTC` |
| `PYTHONHASHSEED` | 以 `0` 重新启动自身 |
| `LANGCHAIN101_PYTHON` | 作为安装了固定版本依赖包的 Python 解释器路径读取 |

套件之所以清除所有 `LANGGRAPH_` 变量，是因为 shell 中残留的递归上限设置会改变采集结果。

Sources: libs/langgraph/langgraph/_internal/_config.py, libs/checkpoint/langgraph/checkpoint/serde/_msgpack.py, libs/checkpoint/langgraph/checkpoint/serde/encrypted.py, and libs/cli/langgraph_cli/deploy.py at langgraph 1.2.22; libs/core/langchain_core/language_models/chat_models.py and libs/core/langchain_core/utils/_gateway.py at langchain-core 1.8.0; libs/langchain_v1/langchain/chat_models/base.py at langchain==1.5.0; src/langsmith/utils.py and src/langsmith/testing/_internal.py at langsmith 0.14.17; langgraph_api/cli.py, langgraph_api/utils/config.py, langgraph_api/server.py, and langgraph_api/js/remote.py at langgraph-api 0.18.0; capture/run.py, capture/README.md; capture/lab/summary/pytest-plugin-x86.json, capture/lab/summary/langsmith-account-mac.json; capture/lab/T15-agent-server-x86/08-up-start-excerpt.txt, capture/lab/T15-agent-server-x86/10-up-license-excerpt.txt; docs.langchain.com at docs commit 04d4d4a (langsmith/trace-with-langchain, langsmith/agent-server-scale, langsmith/env-var-cloud).
