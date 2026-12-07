# LangSmith 追踪

> 在托管的 LangSmith API 上，开启追踪只为一次真实智能体运行增加了约 6 ms，但 `enabled="local"` 依然会把所有 LangChain 运行发往云端。

你打开追踪想排查智能体为什么调用了错误的工具。后来 LangSmith 端点宕机，你的夜间脚本就在退出时一直等待，而一旦端点挂起，脚本就永远不会退出。于是你切换到 `tracing_context(enabled="local")` 想把数据留在本地，结果客户端依然把智能体运行发到了你的云端账号。

读完本节后，你能正确开关追踪并读懂服务端存储的运行树。你还能预估追踪对单次运行的开销、追踪记录何时可读，以及究竟什么才能让追踪留在本地。

## 追踪如何开启 {#s-langsmith-tracing-how-tracing-turns-on}

**追踪（Trace）：** 一次顶层调用对应的运行树。每个运行节点包含名称、运行类型、输入、输出、错误以及子运行。

**运行树（Run tree）：** 单次运行在内存中的对象，即 `langsmith` 中的 `RunTree`。客户端将每棵运行树发送给 LangSmith API。

官方文档通过两个环境变量为 LangChain 开启追踪：`LANGSMITH_TRACING=true` 和 `LANGSMITH_API_KEY` {{docs langsmith/observability-quickstart}}。美国以外地区的账号还需要设置 `LANGSMITH_ENDPOINT`。SDK 在每次调用时按以下优先级通过 `tracing_is_enabled()` 做出判断 {{code src/langsmith/utils.py}}。每个环境变量在一个进程内只读取一次并缓存，因此必须在首次调用之前设置好：

1. 当前 `tracing_context` 的值（不为 `None` 时）。
2. 存在活跃的父运行树时，判定为开启（`True`）。
3. 通过 `langsmith.configure` 设置的全局值。
4. 环境变量 `LANGSMITH_TRACING_V2` 或 `LANGCHAIN_TRACING_V2`；两者都未设置时再读取 `LANGSMITH_TRACING` 或 `LANGCHAIN_TRACING`。只有精确等于字符串 `true` 才会开启追踪。

`langsmith` 是 `langchain-core` 的依赖，因此每个智能体默认都装有该 SDK。未设置任何变量时，带 `traceable` 装饰器的函数就是普通调用，不会创建任何运行树：

```listing
title: 关闭追踪时的 `traceable` 调用
source: capture/out/42-langsmith.txt
lang: json
---
{
  "tracing_is_enabled()": false,
  "result": {
    "answer": "value-for-alpha"
  }
}

get_current_run_tree() inside the call: None
```

在 `tracing_context(enabled="local")` 中，同一个函数会构建运行树。采集套件把该运行树交给 `on_end` 回调并记录下来。子运行 `lookup` 与父运行共享同一个 trace id，且它的 `dotted_order` 以父运行的排序号开头：

```listing
title: 本地追踪中的子运行
source: capture/out/42-langsmith.txt
lang: json
note: 子运行记录，仅保留标识字段。
---
      "name": "lookup",
      "run_type": "tool",
      "id": "<uuid-2>",
      "trace_id": "<uuid-1>",
      "parent_run_id": "<uuid-1>",
      "dotted_order": "<dotted-time><uuid-1>.<dotted-time><uuid-2>",
```

## 服务端存储的运行树 {#s-langsmith-tracing-the-tree-that-the-server-stores}

一次 LangChain 运行会生成更深的树：每个图节点对应一个 chain 运行，每次模型调用和工具调用对应一个叶子节点。[第 1.3 节](#s-one-create-agent-run)画出了单轮智能体对话的这棵树。

**我们实测了**从 Mac 向免费版新账号的托管 API 发送追踪后服务端存储的树结构。智能体使用 `create_agent` 搭配 Ollama 上的 Qwen3 4B 和单个工具 `add`。我们用客户端把一条已存储的 trace 读了回来，里面包含 7 个运行节点，名称与本地记录器收到的一模一样：

| 运行节点 | 类型 | 父节点 | 标签 | Token 数 |
|---|---|---|---|---|
| `LangGraph` | `chain` | 无 | 无 | 574 |
| `model` | `chain` | `LangGraph` | `graph:step:1` | 278 |
| `ChatOllama` | `llm` | `model` | `seq:step:1` | 278 |
| `tools` | `chain` | `LangGraph` | `graph:step:2` | 0 |
| `add` | `tool` | `tools` | `seq:step:1` | 0 |
| `model` | `chain` | `LangGraph` | `graph:step:3` | 296 |
| `ChatOllama` | `llm` | `model` | `seq:step:1` | 296 |

根节点保存着 token 总和：输入 545、输出 29。根节点、每个 `model` 节点和每个 `llm` 节点上都记录了 `first_token_time`。所有节点的 `total_cost` 均为 null，因为服务端没有 Ollama 模型的定价信息。

`llm` 运行的元数据里包含 `ls_provider`、`ls_model_name`、`ls_temperature` 以及所在节点的 `langgraph_*` 键。客户端还会把 `LANGSMITH_PROJECT` 和 `LANGSMITH_TRACING` 复制到每个运行的元数据中。`extra.runtime` 里则记录了 SDK 与依赖库的版本号，以及运行机器的平台字符串。

LangSmith 网页端的 trace 视图展示的就是同一棵树。[图](#fig-7-6d) 重绘了后文计时测试中发往托管 API 的 30 次追踪运行之一。智能体请求调用 `add(a=305, b=18)` 并在 6.13 s 内答出 323，其中两次模型调用分别耗时 3.33 s 和 2.79 s，工具调用不到 0.01 s。

```figure
id: fig-7-6d
kind: tree
title: LangSmith 追踪视图中的一次智能体运行
claim: Qwen3 4B 的一次 `create_agent` 运行形成一个带 6 个子运行的 `LangGraph` 根节点，总耗时 6.13 s 中两次模型调用占 3.33 s 和 2.79 s.
caption: 从上到下读左侧的运行树，右侧是根运行的消息。根据托管免费版 trace 视图的截图重绘。 From row 58 of capture/lab/T21-langsmith-account-mac/02-e1-timing.jsonl.
```

## `"local"` 依然会发送 LangChain 运行 {#s-langsmith-tracing-the-value-local-sends-langchain-runs}

`tracing_context` 的 `enabled` 参数接受 `True`、`False`、`None` 和字符串 `"local"` {{code src/langsmith/run_helpers.py}}。`langsmith.configure` 的文档字符串解释了这四个值 {{code src/langsmith/run_trees.py}}：`True` 追踪并上传，`False` 关闭追踪，`None` 读取环境变量，`"local"` 追踪但把数据留在本地。`langsmith` 自身的 `traceable` 代码兑现了这一承诺，它只在值为 `True` 时才发送运行 {{code src/langsmith/run_helpers.py}}。

但 LangChain 的代码没有遵守。`langchain-core` 的回调管理器调用 `tracing_is_enabled()` 后，会把任何真值都当成开启追踪 {{code libs/core/langchain_core/callbacks/manager.py}}。字符串 `"local"` 在 Python 里是真值，于是回调管理器挂上了 `LangChainTracer`，而该 tracer 会把每个运行发往服务端 {{code libs/core/langchain_core/tracers/context.py}}。[图](#fig-7-6c) 追踪了这两条路径。

```figure
id: fig-7-6c
kind: sequence
title: tracing_context(enabled="local") 保留了什么、发送了什么
claim: 在本地上下文中，`traceable` 函数把运行树留在本地，同一上下文里的智能体却发出了 14 个请求，而 `enabled=False` 搭配 `collect_runs` 零请求.
caption: 从上往下读每一行。第 1、2 行是 `traceable` 函数，第 3 到 5 行是同一上下文中的智能体，第 6、7 行是关闭追踪后的智能体。 From capture/out/42-langsmith.txt.
```

采集套件在本地追踪上下文中运行了一轮智能体，并传入了一个自定义客户端，它的 HTTP 会话只记录请求而不实际发出：

```listing
title: `tracing_context(enabled="local")` 内的一轮智能体运行
source: capture/out/42-langsmith.txt
lang: json
note: 先是 `traceable` 运行产生的请求，再是智能体运行产生的请求。
---
HTTP requests the client received for the traceable runs:
{}
…
HTTP requests the client received, by method and path:
{
  "PATCH /runs/<run-id>": 7,
  "POST /runs": 7
}
```

**我们实测了** Mac 上针对托管 API 的相同场景，使用 `langsmith` 0.14.17 和 `langchain-core` 1.8.0。进程配置了密钥和项目名，未设置 `LANGSMITH_TRACING`。在 `"local"` 上下文内执行的三次智能体运行各自还调用了一个 `traceable` 函数。全部 21 个 LangChain 运行通过 7 次 multipart POST 抵达了服务器，服务器还专门为此创建了项目 `aiefs-lc101-local`，而 `traceable` 函数什么也没发：

```listing
title: 服务端为 `enabled="local"` 内三次智能体运行保存的数据
source: capture/lab/summary/langsmith-account-mac.json
lang: json
---
  "agent_runs": 3,
  "env": [
   "LANGSMITH_API_KEY",
   "LANGSMITH_PROJECT"
  ],
  "multipart_posts": 7,
  "project": "aiefs-lc101-local",
  "project_created": true,
  "stored_runs": {
   "chain LangGraph": 3,
   "chain model": 6,
   "chain tools": 3,
   "llm ChatOllama": 6,
   "tool add": 3
  },
  "traceable_name": "t21_local_traceable",
  "traceable_stored": 0
```

因此，哪怕在真实账号上，`"local"` 对智能体也完全没有把数据留在本地。我们已在 `langchain-ai/langchain` 提交 issue #41870 报告此问题。

**我们实测了**此前在 Mac 上针对本地记录器的同类场景：不设端点、不设密钥，且显式设置 `LANGSMITH_TRACING=false`。智能体运行依然试图访问默认主机。由于我们替换了 HTTP 层，没有请求真正离开本机：

```listing
title: 无环境变量时本地智能体运行发出的请求
source: capture/lab/summary/tracing-mac-real.json
lang: json
---
   "case": "local:agent:patched-requests",
   "env": [
    "LANGSMITH_TRACING"
   ],
   "local_trees": 0,
   "request_count": 4,
   "requests": [
    "GET https://api.smith.langchain.com/info",
    "POST https://api.smith.langchain.com/runs/multipart",
    "POST https://api.smith.langchain.com/runs/multipart",
    "POST https://api.smith.langchain.com/runs/multipart"
   ],
   "tracing_is_enabled": "local"
```

也就是说，即便进程根本没有密钥，它仍会尝试上传。把智能体包进 `traceable` 也没有用，因为底层的 LangChain 运行照样会被发出去。

## 怎样才能让追踪真正留在本地 {#s-langsmith-tracing-what-keeps-a-trace-on-your-machine}

在当前固定版本下，没有任何环境变量或 `enabled` 取值能在开启追踪的同时把 LangChain 运行留在本地。请改用以下做法之一：

- **为 LangChain 代码关闭追踪。** 用 `tracing_context(enabled=False)` 包裹调用。上下文值在前述优先级中排第一，因此能压过外层的 `"local"` 上下文和所有环境变量。仅不设置 `LANGSMITH_TRACING` 是不够的，因为 `LANGSMITH_TRACING_V2`、`LANGCHAIN_TRACING_V2` 或外层上下文仍可能把追踪打开。
- **在内存中收集运行记录。** `langchain_core.tracers.context` 提供的 `collect_runs()` 会添加一个收集器，无论追踪开启还是关闭，都能保存每一次已完成的运行。
- **自建接收端点。** 把 `LANGSMITH_ENDPOINT` 指向本机或内网自托管的 LangSmith 服务。运行记录会离开进程，但仍留在你掌控的范围内。
- **仅对 `traceable` 代码使用 `"local"`。** 它只适用于不调用任何 LangChain 代码的纯函数，用来在本地保留其运行树。

采集套件在外层 `"local"` 上下文内关闭追踪运行智能体，并用收集器捕获运行记录：

```listing
title: `tracing_context(enabled=False)` 搭配 `collect_runs`
source: capture/out/42-langsmith.txt
lang: json
---
collect_runs().traced_runs:
[
  "llm ChatOllama",
  "tool add",
  "llm ChatOllama",
  "chain LangGraph"
]

HTTP requests the client received:
{}
```

`traced_runs` 按完成顺序保存了每棵回调树的顶层运行，`LangGraph` 运行内部则挂载着各个节点的子运行，客户端没有收到任何请求。

## 开启追踪的运行时开销 {#s-langsmith-tracing-what-tracing-costs-a-run}

LangSmith 产品页宣称 SDK 在后台发送追踪数据，应用性能永远不受影响 {{site langchain.com/langsmith/observability}}。

**我们实测了** Mac 上针对托管 API 的开销：同一进程内交替执行 30 次开启追踪和 30 次关闭追踪的智能体运行，每次运行都答对了问题。我们取模型之外的耗时，即总墙钟时间减去 Ollama 汇报的两次回复耗时，并剔除了模型外耗时 121 ms 的首次追踪运行。

- **关闭追踪。** 模型外中位耗时为 10.9 ms。
- **开启追踪。** 模型外中位耗时为 16.9 ms。
- **差值。** 两者中位数相差 5.9 ms。经 10,000 次自助法（bootstrap）重采样，95% 置信区间为 3.5 到 8.6 ms。

总墙钟时间中位数在关闭时为 11.66 s，开启时为 11.78 s。测试批次期间有另一个智能体在共用同一个 Ollama 模型，导致模型耗时波动达数秒，因此不要从总墙钟时间推导结论。

**我们实测了**此前针对 Mac 本地记录器的开销，该记录器会立即返回响应。同一进程连续运行 122 次，每隔一次切换追踪开关，剔除前两次后每种条件各有 60 次运行。[图](#fig-7-6) 展示了每次运行。

```figure
id: fig-7-6
kind: chart
title: 关闭与开启追踪时单次智能体运行的模型外耗时
claim: 开启追踪使模型外中位耗时从 17.7 ms 升至 26.3 ms，配对差值为 7.4 ms，平均到七个追踪运行节点约每个 1.1 ms.
caption: 每个圆点代表在 Mac 上的一次智能体运行，每种条件 60 次并在同一进程内交替执行，黑线为中位数。端点为立即响应的本地记录器。 From capture/lab/summary/tracing-mac-real.json.
```

搭配本地记录器时，开启追踪在配对运行中增加了 7.4 ms，与托管 API 上测得的 5.9 ms 很接近。相比一次模型调用，6 ms 很小，但并非零开销，而且短生命周期进程的首次调用代价要高得多。

搭配本地记录器时，七个开启追踪的进程中有六个的首次运行在模型外耗时 83 到 243 ms。因为客户端会在首次追踪运行时启动后台机制并向端点查询配置。

第三组实验在三个各跑 21 次的进程中设置了 `LANGCHAIN_CALLBACKS_BACKGROUND=false` 并指向本地记录器。文档说设为 `false` 会让回调同步等待 {{docs langsmith/trace-with-langchain}}，但 `langchain-core` 1.8.0 和 `langsmith` 0.14.17 中没有任何代码读取这个变量。只有两个包提到过它：`langgraph-cli` 在部署命令中将其列为保留变量 {{code libs/cli/langgraph_cli/deploy.py:76}}（在 0.4.43 wheel 中位于第 71 行），`langgraph-api` 0.18.0 为其 JS worker 将它设为 `true` {{code langgraph_api/js/remote.py:119}}。没有任何 Python 代码读取它。

因此该条件实际跑的是与开启追踪完全相同的代码。由于各组运行在系统负载 4.6 到 27.5 的独立进程中，我们不从其耗时读出任何差异。冲突登记表把文档与代码的这处分歧记为 D111。

## 追踪何时变得可读 {#s-langsmith-tracing-when-a-trace-becomes-readable}

`invoke` 返回时，服务端尚未收到追踪数据。客户端通过后台线程发送运行记录，服务端随后才完成入库。

**我们实测了**托管 API 上那 30 次追踪运行的可见延迟。每次 `invoke` 返回后，脚本每隔 0.25 s 对根运行调用一次 `read_run`（外加每次读取本身的网络耗时）。因此测量精度受轮询间隔和读取耗时制约，下表数字为估计值：

| 事件 | 中位数 | p90 | 最大值 |
|---|---|---|---|
| 根运行可读 | 1.46 s | 2.06 s | 3.57 s |
| 根运行包含结束时间与输出 | 5.63 s | 7.78 s | 10.49 s |

没有任何一次轮询超时。若测试代码要在运行结束后立即读取自己的追踪记录，必须等待：轮询直到出现结束时间，且至少预留 10 s 超时。

## 客户端实际发送了什么 {#s-langsmith-tracing-what-the-client-sends}

**我们实测了**发往托管 API 的 30 次追踪运行中的每一个请求。客户端只发送了 `POST /runs/multipart`，每次追踪运行发 3 次 POST，每次均收到 202 状态码；没有发送过 `PATCH`，也没有发送过 `POST /runs`。其余仅有的请求是两次 `GET /info`，进程中的两个客户端各发一次：

```listing
title: 30 次追踪运行发往托管 API 的请求
source: capture/lab/summary/langsmith-account-mac.json
lang: json
---
  "requests": {
   "GET /info 200": 2,
   "POST /runs/multipart 202": 90
  },
  "responses_with_rate_limit_headers": 0,
```

每次 POST 都携带 `Content-Encoding` 以及 `X-Pre-Compressed-Size` 和 `X-Post-Compressed-Size` 请求头。当服务端的 `/info` 声明启用压缩时，客户端会使用 zstd 压缩 {{code src/langsmith/_internal/_background_thread.py:572}} {{code src/langsmith/client.py:3599}}。托管端的 `/info` 将 `zstd_compression_enabled` 设为了 true。所有响应均未携带限流响应头。

文档的用量页称 SDK 会将同一会话的最多 100 个运行打包成一次 API 调用 {{docs langsmith/usage-and-billing}}。在本地记录器加真实模型的测试中，每次 POST 携带 1 到 4 个运行，多数为 3 或 4 个，因为客户端会在模型推理期间把已有数据先行发出。面对每次响应慢达 2 s 的记录器时，单次 POST 最多打包了 18 个运行。

采集套件通过 `auto_batch_tracing=False` 关闭了批处理，因此呈现出每个运行对应一次 `POST /runs` 加一次 `PATCH` 的形态。默认客户端并不会这样发请求。

## 当端点发生故障时 {#s-langsmith-tracing-when-the-endpoint-fails}

同一份产品页宣称 LangSmith 故障期间你的智能体仍能正常运行 {{site langchain.com/langsmith/observability}}。追踪文档则提醒，进程可能在全部追踪发出之前就退出 {{docs langsmith/trace-with-langchain}}。

**我们实测了** Mac 上本地记录器的各种故障状态，每种状态运行一个包含 50 次 Qwen3 4B 智能体调用（共 350 个追踪运行）的进程。本地记录器可以按需制造故障，而托管 API 做不到。[图](#fig-7-6b) 展示了最后一次运行结束到进程退出的间隔时间。

```figure
id: fig-7-6b
kind: chart
title: 不同端点状态下从最后一次运行到进程退出的秒数
claim: 所有场景下每次智能体运行都正常作答，故障端点拖住进程退出 9.9 到 17.1 秒，而挂起端点会让进程一直不退出.
caption: 每个圆点代表在 Mac 上运行 50 次 Qwen3 4B 智能体调用的一个进程，圆点上方分数表示抵达端点的追踪运行比例。挂起端点画成箭头，因为我们在 300 s 时强行终止了该进程。 From capture/lab/summary/tracing-mac-real.json.
```

- **智能体运行本身。** 在所有场景中，全部 50 次智能体运行都返回了正确答案且未抛异常。产品页的说法对运行本身成立。
- **端点不可达。** 进程退出前等待了 9.9 s，350 个运行无一送达。
- **端点返回 500。** 包含重试在内客户端共发出 132 次 POST，退出等待了 17.1 s。全部 350 个运行都到达了端点，但全被拒收。
- **端点建立连接但永不响应。** 进程不会自行退出。我们在第 300 s（最后一次运行结束 208 s 后）强行结束了它。到那时共有 50/350 个运行到达端点，分 6 次 POST 反复重发的是同一批 50 个运行。
- **慢端点。** 每次请求耗时 2 s 时，退出等待了 3.7 s，全部 350 个运行均成功送达。

在当前固定版本下，进程退出时会等待追踪发送完毕，因此文档里关于未发完就退出的警告对正常端点并不适用。代价转移到了退出阶段，脚本、测试运行或 serverless 处理函数都会为此买单。你可以在合适时机显式调用 `langchain_core.tracers.langchain` 中的 `wait_for_all_tracers()`；调用它之后，退出仅耗时 0.4 s。冲刷本身在正常记录器上耗时 68 ms，在慢记录器上耗时 4.0 s。

## 账号汇报的配额与限制 {#s-langsmith-tracing-the-limits-that-the-account-reports}

客户端从 `GET /info` 读取批处理配置，服务端也在此处汇报自身限制。**我们实测了**免费版新账号仅通过 GET 请求从托管 API 拿到的返回值：

```listing
title: 托管 API 的 `GET /info` 返回的批处理配置与限制
source: capture/lab/summary/langsmith-account-mac.json
lang: json
note: 先是批处理配置，接着是实例标志位。
---
  "batch_ingest_config": {
   "scale_down_nempty_trigger": 4,
   "scale_up_nthreads_limit": 16,
   "scale_up_qsize_trigger": 1000,
   "size_limit": 100,
   "size_limit_bytes": 20971520,
   "use_multipart_endpoint": true
  },
…
   "max_longlived_ttl_days": 180,
   "per_project_retention_enabled": false,
   "trace_tier_duration_days": {
    "longlived": 400,
    "shortlived": 14
   },
   "trace_tree_max_runs": 1000,
```

- **单批次上限。** 单次 POST 最多包含 100 个运行、20 MiB 数据，客户端默认走 multipart 端点。
- **单条 trace 上限。** 单条 trace 最多容纳 1,000 个运行。循环次数很多的深度智能体有可能触及这一上限。
- **保留期。** 新 trace 的默认等级由系统设为 `shortlived`。`/info` 给出的保留期为短期 14 天、长期（`longlived`）400 天。但标志位 `max_longlived_ttl_days` 写着 180，允许范围又是 30 到 400，我们未能确认究竟哪个生效。按项目单独设置保留期处于关闭状态。
- **限流。** 所有响应均不含限流响应头。`/usage-limits` 返回空列表，组织的限流字段均为 null。
- **套餐规格。** 该组织仅允许 1 个工作区和 1 个身份。

`GET /sessions` 在响应头中返回了 `deprecation` 和 `sunset`（日期为 2027 年 7 月 1 日），并指出继任接口为 `/api/v2/sessions`。SDK 警告 `list_runs` 将在 2027 年 1 月 31 日后弃用，源码中对 `read_run` 也做了同样标记 {{code src/langsmith/client.py:4063}}。读取或列举运行记录的代码需要在此之前迁移到新接口。我们的测试数据量未触及上述任何配额上限。

```takeaways
- 当 LangChain 运行记录必须留在本地时，用 `tracing_context(enabled=False)` 包裹相关代码。
- 想在没有 LangSmith 端点的情况下于内存中保留智能体运行记录，请使用 `collect_runs`。
- 在脚本或处理函数退出前显式调用 `wait_for_all_tracers()`。
- 在测试中读取追踪记录前，先轮询等待根运行出现结束时间。
- 要预期每个新进程的首次追踪运行在模型外额外耗时约 120 ms。
- 为运行带追踪脚本的作业设置超时，因为挂起的端点会无限阻塞进程退出。
```

Sources: capture/s_integrations.py, capture/out/42-langsmith.txt; capture/lab/summary/langsmith-account-mac.json, capture/lab/T21-langsmith-account-mac/02-e1-timing.jsonl, capture/lab/T21-langsmith-account-mac/02-e1-timing-requests.jsonl, capture/lab/T21-langsmith-account-mac/03-e1-tree.jsonl, capture/lab/T21-langsmith-account-mac/03b-e1-local.json, capture/lab/T21-langsmith-account-mac/01-account-probe.json, capture/lab/T21-langsmith-account-mac/_scripts/t21_e1_trace.py, capture/lab/T21-langsmith-account-mac/_scripts/t21_probe.py; capture/lab/summary/tracing-mac-real.json, capture/lab/TRC-tracing-mac-real/04-interleave-summary.jsonl, capture/lab/TRC-tracing-mac-real/03-latency-summary.jsonl, capture/lab/TRC-tracing-mac-real/01-failure-summary.jsonl, capture/lab/TRC-tracing-mac-real/02-tracing-context-local.jsonl, capture/lab/TRC-tracing-mac-real/trc_child_real.py, capture/lab/TRC-tracing-mac-real/trc_driver.py; src/langsmith/utils.py, src/langsmith/run_helpers.py, src/langsmith/run_trees.py, src/langsmith/client.py, and src/langsmith/_internal/_background_thread.py at langsmith v0.14.17; libs/core/langchain_core/callbacks/manager.py, libs/core/langchain_core/tracers/context.py, and libs/core/langchain_core/tracers/langchain.py at langchain==1.5.0; libs/cli/langgraph_cli/deploy.py at langgraph 1.2.22; langgraph_api/js/remote.py at langgraph-api 0.18.0; docs.langchain.com at docs commit 04d4d4a (langsmith/observability-quickstart, langsmith/trace-with-langchain, langsmith/usage-and-billing); the product page www.langchain.com/langsmith/observability, read 2026-11-14; issue langchain-ai/langchain#41870.
