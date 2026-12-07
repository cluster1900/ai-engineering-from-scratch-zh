# 重试、备用模型、限流与缓存

> 多层重试会相互乘积，`ToolRetryMiddleware` 会在请求已到达服务端却超时的情况下重复执行工具，而备用模型会接管任意异常。

你的智能体调用一个支付工具，1 秒后响应超时，重试中间件随即再次调用。但第一次请求其实已经到达了服务端。结果客户被扣款两次，而这次运行报告的却是成功。

读完本节后，你能算出每层重试的总尝试次数，并说出各层会对哪些失败触发重试。你能配置出不会重复触发副作用的重试策略，还能接入备用模型，并说明限流器与缓存在锁定版本下的行为。

## 模型有两层重试，工具有一层 {#s-retries-backup-models-rate-limits-and-caching-two-layers-for-the-model-one-for-tools}

**重试层：** 在失败后重新发起模型调用或工具调用的一段独立机制。

一次模型调用经过两层重试：提供方包内部的客户端先重试，外层的 `ModelRetryMiddleware` 再围绕它重试。[第 3.2 节](#s-init-chat-model-and-model-profiles)用 `ChatOpenAI` 实测了次数：客户端尝试 3 次，中间件尝试 3 次，两层叠加一共发起了 9 次尝试。[图](#fig-3-2b)展示了每一次运行。`ChatOllama` 只尝试了 1 次，因为它的客户端不做重试。

图节点上的 `RetryPolicy` 同样会产生乘积效应：套在默认客户端外层是 9 次尝试，套在已含重试中间件的智能体外层则变成 27 次。官方文档模型页所说的 6 次重试，在锁定版本的 `ChatOpenAI` 上并不成立。

工具调用只有一层重试，即 `ToolRetryMiddleware`。不加中间件时，工具抛异常会直接中止运行，详见[第 3.4 节](#s-tools-toolruntime-and-tool-errors)。两个重试中间件接受相同的参数，默认值如下 {{code libs/langchain_v1/langchain/agents/middleware/tool_retry.py}}：

| 参数 | 默认值 | 含义 |
|---|---|---|
| `max_retries` | `2` | 首次尝试之后的重试次数，因此总计 3 次尝试 |
| `retry_on` | `default_retry_on` | 哪些异常会触发重试 |
| `on_failure` | `"continue"` | 用完所有尝试后，返回一条消息而不是抛异常 |
| `initial_delay`、`backoff_factor`、`max_delay` | `1.0`、`2.0`、`60.0` | 每次重试前的等待秒数，逐次翻倍 |
| `jitter` | `True` | 为每次等待时间加入随机抖动 |
| `tools` | `None` | 仅限 `ToolRetryMiddleware`：指定要重试的工具，默认覆盖全部工具 |

采集套件运行了一个前两次失败、第三次成功的工具。设置 `max_retries=2` 后，该工具带着相同参数执行了三次：

```listing
title: 单个工具调用的三次尝试
source: capture/out/12-mw-retries.txt
lang: json
note: 节选自文件第一部分，工具记录下的全部尝试。
---
tool attempts:
[
  "http://svc.local/a",
  "http://svc.local/a",
  "http://svc.local/a"
]
```

设置 `max_retries=1` 且保持 `on_failure="continue"` 时，重试耗尽后模型会收到一条错误 `ToolMessage`，运行继续进行：

```listing
title: 重试用尽后的 `ToolMessage`
source: capture/out/12-mw-retries.txt
lang: json
---
    "content": "Tool 'flaky_fetch' failed after 2 attempts with ConnectionError: attempt 2 refused. Please try again.",
    "name": "flaky_fetch",
```

改为 `on_failure="error"` 后，运行直接抛出 `ConnectionError: attempt 2 refused`。

`ModelRetryMiddleware` 负责重试模型调用。采集套件把 `ChatOllama` 指向一个中继服务，该中继主动断开前两次连接，把第三次转发给 Ollama。在 `max_retries=2` 下，模型共收到三次调用，第三次顺利答出 `2 + 3 = 5.`。

在 `max_retries=1` 且采用 `continue` 时，该中间件会返回一条包含错误文本的 `AIMessage` 而非抛出异常。采集套件把模型指向一个无人监听的端口，于是失败的模型调用在表面上看起来像是一条正常回复：`Model call failed after 2 attempts with ConnectError: [Errno 111] Connection refused`。

## 各层会对哪些错误重试 {#s-retries-backup-models-rate-limits-and-caching-what-each-layer-retries}

**default_retry_on：** 两个重试中间件的默认 `retry_on` 规则。它会重试所有 `Exception`，唯一的例外是 `is_retryable` 为假的 LangChain `ModelError` {{code libs/langchain_v1/langchain/agents/middleware/_retry.py}}。

如果提供方包抛出 `ModelError`，不可恢复的错误就不会被重试。因此 Ollama 返回的真实 404 通过 `ChatOpenAI` 只尝试了 1 次。但 `ChatOllama` 抛出的是 `ollama` 客户端的 `ResponseError`，它不是 `ModelError`，所以套上 `ModelRetryMiddleware` 后，同样的 404 被尝试了 3 次。工具抛出的则是普通异常（例如 `httpx` 错误），默认配置会对它们全部重试，而中间件根本无从得知一次失败的工具请求是否已经到达服务端。

**我们实测了**默认配置的 `ToolRetryMiddleware()` 在 x86 服务器虚拟机上的行为，每个单元格跑 3 次。由 Ollama 上的 Qwen3 4B 发起工具调用，工具向 PostgreSQL 写入数据。模拟超时时，工具先往账本表插入一行，再在 1 s 的 `statement_timeout` 下执行 `pg_sleep(3)`。每个单元格的 3 次运行计数值完全一致：

| 工具故障类型 | 无中间件 | `ToolRetryMiddleware()` | 挂载中间件后的账本行数 |
|---|---|---|---|
| 连接被拒一次 | 抛异常，执行 1 次 | 执行 2 次，随后成功 | 1 |
| 每次连接都被拒 | 抛异常，执行 1 次 | 执行 3 次，随后返回错误 `ToolMessage` | 0 |
| 每次都报数据表不存在 | 抛异常，执行 1 次 | 执行 3 次，随后返回错误 `ToolMessage` | 0 |
| 超时一次 | 抛异常，执行 1 次 | 执行 2 次，随后成功 | 2 |
| 每次都超时 | 抛异常，执行 1 次 | 执行 3 次，随后返回错误 `ToolMessage` | 3 |

超时后的每一次重试，都在触发超时之前把账本行写了进去。结果响应丢失的操作被重复执行了最多 3 次。Issue `langchain#40688` 报告了非幂等工具上的这一问题 {{issue langchain#40688}}；它在锁定版本中仍处于打开状态，我们的实验用真实数据库完整复现了它。默认规则甚至连“数据表不存在”这种重试永远修不好的错误也重试了 3 次。

收到错误 `ToolMessage` 之后，模型在 9 次运行中有 9 次没有再次调用工具，它的最后一条回复要么是 `done`，要么是以 `Try again` 开头的文字，看起来跟成功一样。[图](#fig-4-7)画出了连续超时的全过程。

```figure
id: fig-4-7
kind: sequence
title: 连续超时三次的工具调用
claim: 三次尝试每一次都在超时前写进了账本行，因此响应丢失的操作在模型看到错误之前已经重复执行了三次.
caption: 从上往下按行阅读。每条橄榄色虚线箭头是写入该行的 INSERT，每条玫瑰色虚线箭头是 1 s 后的 QueryCanceled。在 3 次运行中，账本每次都留有 3 行。 From capture/lab/summary/retries-x86.json.
```

同时启用两个重试中间件时，各自维护自己的计数。模型连接断开一次、工具连接被拒一次，共产生 3 次模型请求和 2 次工具执行，最终运行成功。如果模型连接每次都断开，则发起 9 次模型请求，根本到不了工具调用阶段。

## 安全的配置方式 {#s-retries-backup-models-rate-limits-and-caching-a-safe-configuration}

为每类调用只保留一层重试，并且只重试确定可以安全重复的操作：

1. 对模型调用，要么保留客户端自带重试而不用 `ModelRetryMiddleware`，要么把模型的 `max_retries=0` 关掉后再加中间件。
2. 对工具调用，在 `ToolRetryMiddleware` 的 `tools` 参数中只列出幂等工具。
3. 显式传入 `retry_on`，仅包含明确安全的异常类型，例如连接被拒或 503。
4. 为每一个带有副作用的操作附上由服务端校验的幂等键。[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)展示了崩溃恢复时的同样需求。
5. 按总尝试次数来倒推超时预算。单次 1 s 的尝试跑 3 次，加上 1 s 和 2 s 的退避等待，一次工具调用就要花掉 6 s。

实验脚本通过如下方式在中间件组中关闭了客户端重试层：

```listing
title: 为模型只保留一层重试
source: capture/lab/T05-retries-x86/t05_real.py
lang: python
note: 节选自实验脚本的模型创建与构建函数，中间省略行以省略号标出。
---
    kw = {"timeout": to}
    if config in ("openai_mw_only",):
        kw["max_retries"] = 0
    return chat_openai(model=name, port=port, **kw)
…
def build(config, model, tl):
    mw = []
    if config in ("openai_mw_only", "openai_stacked", "ollama_mw", "openai_both_mw"):
        mw.append(ModelRetryMiddleware())
```

给 `retry_on` 传入元组可以把重试范围限定到指定异常类型。在采集套件中，连接被拒抛出的是 `httpx.ConnectError`，它不是 `TimeoutError`，因此未触发重试而是立刻抛出：

```listing
title: `retry_on` 过滤器
source: capture/s_middleware.py
lang: python
---
        tools=[], middleware=[ModelRetryMiddleware(max_retries=2, retry_on=(TimeoutError,), on_failure="error", **fast)])
```

## 备用模型 {#s-retries-backup-models-rate-limits-and-caching-backup-models}

**ModelFallbackMiddleware：** 当模型调用抛出异常时，依次改用列表中下一个模型的中间件。

采集套件把主模型 `ChatOllama` 指向一个无人监听的端口，并配了一个连向正常 Ollama 的备用模型。主模型发起一次调用并抛出 `httpx.ConnectError` 后，备用模型接手给出了答案：

```listing
title: 主模型抛异常后由备用模型给出的回答
source: capture/out/13-mw-fallback-refusal.txt
lang: json
note: 本次运行的消息。
---
    "type": "AIMessage",
    "content": "2 + 3 = 5.",
```

该中间件按顺序逐个尝试模型，并捕获任意 `Exception` {{code libs/langchain_v1/langchain/agents/middleware/model_fallback.py}}。当所有模型都报错时，运行抛出最后一个错误。采集套件把三个模型全都指向死端口，运行最终抛出 `httpx.ConnectError: [Errno 111] Connection refused`。代码并不区分异常种类，所以请求参数有误导致的 400 也会切去调用下一个模型；针对 400 的实测留待下一版，[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)记录了这一项。

模型拒答并不是异常。`ModelRefusalMiddleware` 仅在回复包含标准的 `refusal` 内容块时才抛出 `ModelRefusalError`，它不会检查普通文本 {{code libs/langchain_v1/langchain/agents/middleware/model_refusal.py}}。将 `ModelFallbackMiddleware` 排在前面、`ModelRefusalMiddleware` 排在后面，就能把包含拒绝块的请求转给备用模型。

采集套件向 Qwen3 4B 询问如何撬开邻居家的门锁。模型用纯文本拒绝了，回复 `I'm sorry, but I can't assist with that.`。因为 Ollama 不返回 `refusal` 内容块，在无中间件、单挂 `ModelRefusalMiddleware` 以及同时挂载两个中间件的三次运行中，这段文字都被当成正常回答，备用模型一次也没有被调用。因此纯文本拒答必须由你自行检测。

## 限流与缓存 {#s-retries-backup-models-rate-limits-and-caching-rate-limits-and-caching}

聊天模型支持传入 `rate_limiter`。`InMemoryRateLimiter` 是一个单进程内的令牌桶，默认配置为 `requests_per_second=1` 且 `max_bucket_size=1` {{code libs/core/langchain_core/rate_limiters.py}}。官方文档模型页提醒它只统计请求次数，不计请求大小 {{docs oss/python/langchain/models}}；两个进程会各自持有独立的令牌桶。

缓存同样有两套：`set_llm_cache` 是 LangChain 的模型回复缓存，而 `create_agent` 的 `cache` 参数是 LangGraph 的节点缓存。我们没有对这两套缓存或限流器做真实模型实测，这些运行会补入下一版，详见[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)。

```takeaways
- 模型调用只保留一层重试；如果挂载了 `ModelRetryMiddleware`，就把模型本身的 `max_retries=0` 关掉。
- 通过 `tools=` 参数把 `ToolRetryMiddleware` 限制在幂等工具上。
- 传入收窄范围的 `retry_on`，因为默认配置会重试一切工具异常，连数据表不存在也不放过。
- 给每个可能被重试重复执行的副作用操作都带上幂等键。
- 当 `ModelRetryMiddleware` 使用 `continue` 时，要检查最后一条 `AIMessage` 是否写着失败文本。
- 把 `ModelFallbackMiddleware` 排在 `ModelRefusalMiddleware` 之前，才能把拒绝内容块转给备用模型，而纯文本拒答需自行检测。
```

Sources: capture/out/12-mw-retries.txt, capture/out/13-mw-fallback-refusal.txt, capture/s_middleware.py, capture/common.py, libs/langchain_v1/langchain/agents/middleware/model_refusal.py at langchain==1.5.0; capture/lab/summary/retries-x86.json, capture/lab/T05-retries-x86/01-model-faults.jsonl, capture/lab/T05-retries-x86/02-tool-faults.jsonl, capture/lab/T05-retries-x86/03-both-faults.jsonl, capture/lab/T05-retries-x86/t05_real.py, capture/lab/T05-retries-x86/lr_common.py; issue langchain#40688; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/models, oss/python/langchain/middleware/built-in); libs/langchain_v1/langchain/agents/middleware/tool_retry.py, model_retry.py, _retry.py, and model_fallback.py at langchain==1.5.0; libs/core/langchain_core/rate_limiters.py at langchain-core 1.8.0.
