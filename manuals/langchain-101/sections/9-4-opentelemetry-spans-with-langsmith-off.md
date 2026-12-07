# 关闭 LangSmith 时的 OpenTelemetry Span

> 用你自己的 OpenTelemetry span 追踪模型调用和工具调用，根据模型提供商返回的用量统计 token，并确认除非开关设为真，否则 LangSmith 不会收到任何数据。

有客户反馈助手在 10:42 反应慢且答错了。你需要查出那次运行中的所有模型调用、它们的 token 数、发生超时的工具以及对应的日志行，并用同一个 id 将它们串联起来。由于数据不能离开你的内网，托管式追踪服务不在考虑范围内。

读完本节后，你能为智能体添加三种 span 并将其与日志关联起来。你还能找出这些 span 遗漏的模型调用，并验证没有任何追踪数据发往 LangSmith。

## 三种 span {#s-opentelemetry-spans-with-langsmith-off-three-spans}

**Span：** 一次带有名称、属性、状态和父级关系的计时操作。本服务创建了三种 span。`agent.run` 包裹[第 9.1 节](#s-the-run-endpoint-and-its-stream)所述运行任务中的单次运行。中间件则在每次模型调用外层创建 `model.call`，在每次工具尝试外层创建 `tool.<name>`。

```listing
title: 包裹每次模型调用的 span
source: capture/lab/prodapp-mac/code/app/middleware.py
lang: python
---
class Tracing(AgentMiddleware):
    async def awrap_model_call(self, request, handler):
        with tracer.start_as_current_span("model.call") as span:
            span.set_attribute("gen_ai.request.model", model_id(request.model))
            span.set_attribute("gen_ai.request.message_count", len(request.messages))
            response = await handler(request)
            message = response.result[-1]
            usage = message.usage_metadata or {}
            span.set_attribute("gen_ai.response.model", message.response_metadata.get("model_name", ""))
            span.set_attribute("gen_ai.usage.input_tokens", usage.get("input_tokens", 0))
            span.set_attribute("gen_ai.usage.output_tokens", usage.get("output_tokens", 0))
            span.set_attribute("gen_ai.response.tool_calls", len(message.tool_calls))
            return response
```

属性名遵循 OpenTelemetry 的生成式 AI 语义约定。token 数量直接取自模型提供商的返回值。对 Ollama 而言，它们是由模型分词器统计的 `prompt_eval_count` 和 `eval_count`。对 Anthropic 而言，它们来自响应中的 `usage` 字段。

**我们实测了**当提示词已命中 Ollama 缓存时，Ollama 是否仍会报告完整的提示词长度，测试环境为 Mac。对 Qwen3 4B 发起三次完全相同的调用，每次报告的 `prompt_eval_count` 都是 65。第一次提示词评估耗时 1401.9 ms（包含加载模型的时间），后两次分别降至 68.6 ms 和 28.7 ms。由此可见，该计数反映的是完整提示词长度，缓存命中只体现在耗时缩短上。

导出器按每个 span 一行 JSON 的格式写入文件。你可以直接将其替换为 collector 或任意 OTLP 导出器，无需修改中间件代码。

```listing
title: Qwen3 14B 运行中记录的一条 model.call span
source: capture/lab/prodapp-mac/runs/suite/qwen3-14b/rep-1/test-spans.jsonl
lang: json
note: 文件中的第一条 model.call span，占一整行。
---
{"name": "model.call", "context": {"trace_id": "0xc31ff4d300b6481cedfbf16e6295dbf5", "span_id": "0x2d0efd6deeee8df4", "trace_state": "[]"}, "kind": "SpanKind.INTERNAL", "parent_id": "0x37bcefff7e3ac78d", "start_time": "2026-11-15T10:28:39.576564Z", "end_time": "2026-11-15T10:28:42.578468Z", "status": {"status_code": "UNSET"}, "attributes": {"gen_ai.request.model": "qwen3:14b", "gen_ai.request.message_count": 1, "gen_ai.response.model": "qwen3:14b", "gen_ai.usage.input_tokens": 454, "gen_ai.usage.output_tokens": 22, "gen_ai.response.tool_calls": 1}, "events": [], "links": [], "resource": {"attributes": {"telemetry.sdk.language": "python", "telemetry.sdk.name": "opentelemetry", "telemetry.sdk.version": "1.45.2", "service.instance.id": "a07d9619-8c5e-4163-a075-4db5bf1372bf", "service.name": "support-assistant"}, "schema_url": ""}}
```

## span 里记录了什么 {#s-opentelemetry-spans-with-langsmith-off-what-the-spans-held}

**我们实测了** Mac 上第一轮 Qwen3 14B 套件运行生成的 span。文件共包含 234 条 span：34 条 `agent.run`、65 条 `model.call`、36 条工具 span 和 99 条 HTTP 请求 span。全部 65 条 `model.call` span 的父级都是 `agent.run`。有 7 条 span 的状态为 `ERROR`，且每一条都精确对应一次注入的故障。这 7 条分别是 1 次 `search_faq`、3 次 `read_order` 超时、1 次 `create_ticket` 和 2 次主模型调用。

FastAPI 0.162.7 会通过全局 tracer provider 自动为每个请求生成自己的 span。服务通过 `telemetry={"operation_spans": False}` 关闭了操作级 span，但保留了请求级 span。这些请求 span 很有用：缓慢的 `POST /threads/{thread_id}/runs` 与它触发的 `agent.run` 共享同一个 trace id。

## span 遗漏的模型调用 {#s-opentelemetry-spans-with-langsmith-off-the-model-calls-that-the-spans-miss}

`SummarizationMiddleware` 在自己的钩子中直接调用模型，绕过了 `awrap_model_call`。因此没有任何 `model.call` span 包裹它 {{code libs/langchain_v1/langchain/agents/middleware/summarization.py:520-557}}，仅凭 span 生成的成本报表会把这部分漏掉。

本服务还通过 LangChain 回调记录每一次模型调用，同时记下提供商返回的用量以及当前活跃的 span 名称。**我们实测了** Claude Haiku 5.5 的 20 项评测，并用这种方式与成本账本中的 Anthropic 计费用量做了核对。账本记录了 64 次调用和 76,076 个输入 token，回调日志同样记录了 64 次调用和完全一致的总数。剔除全部走备用模型的故障用例后，`model.call` span 只覆盖了其中 60,354 个 token。

其余 15,722 个 token 来自两个地方。摘要器在六轮对话线程和失控循环中发起了 3 次调用，消耗了 3,966 个输入 token。在失控循环用例中，测试中间件在模型调用完成后替换了每次模型回复。因此 span 对 8 次已计费调用记录的 token 数为 0，而它们实际消耗了 11,756 个输入 token。第二个缺口源于测试手段，但第一个缺口会在任何启用摘要的智能体运行中真实发生。

```figure
id: fig-9-4
kind: chart
title: 每次对话的输入 token：位于 model.call span 内部与外部的对比
claim: model.call span 记录了 76,076 个已计费输入 token 中的 60,354 个，其余部分来自摘要器调用和被替换的回复.
caption: 每根柱子按用例编号表示 Claude Haiku 5.5 的一次评测对话。梅红色表示落在 model.call span 内的输入 token，玫瑰色表示落在 span 外的已计费 token。用例 9 不调用模型，用例 16 仅使用了备用模型。 From capture/lab/prodapp-mac/summary/cost-mac.json.
```

## 携带 trace id 的日志 {#s-opentelemetry-spans-with-langsmith-off-logs-that-carry-the-trace-id}

每条日志都是 JSON 格式，格式化器会自动写入当前 span 的 trace id 和 span id。下面两行取自 Qwen3 14B 跑工具卡死用例的一次运行。可以看到 `tool.error` 那一行的 span id 属于 `agent.run`，而不是某个工具 span。这是因为 `ToolErrorMiddleware` 位于重试外层，在最后一条工具 span 结束之后才输出日志。请通过 trace id 将日志行与工具 span 关联起来。

```listing
title: 同一次运行的两条日志，通过 trace_id 关联到对应 span
source: capture/lab/prodapp-mac/runs/suite/qwen3-14b/rep-1/test-log.jsonl
lang: json
---
{"ts": 1794738671.926, "level": "INFO", "event": "run.start", "thread_id": "7d6ee462-aeeb-43be-bdc1-320a22f92ee8", "user_id": "e14", "trace_id": "f3619cebe3ac7755ec6e9392b2581a61", "span_id": "5226b37abac5ab4b"}
{"ts": 1794738678.029, "level": "INFO", "event": "tool.error", "tool": "read_order", "error": "TimeoutError", "trace_id": "f3619cebe3ac7755ec6e9392b2581a61", "span_id": "5226b37abac5ab4b"}
```

## 关闭 LangSmith {#s-opentelemetry-spans-with-langsmith-off-langsmith-off}

当 `LANGSMITH_TRACING` 为真时，LangChain 会把运行数据发往 LangSmith。我们将 `LANGSMITH_ENDPOINT` 指向一个本地记录器并填入占位密钥，以便捕获任何外发上传请求。随后我们在开关设为 `true`、设为 `false` 以及未设置三种情况下各跑了一次对话。每次对话都先问一个 FAQ 问题，再提供金额和原因申请退款，最后拒绝审批。

**我们实测了**这三种配置：在 Mac 上用 Qwen3 4B 对每种设置各跑一次。三次对话中模型都调用了 `search_faq` 和 `refund_order`。

| `LANGSMITH_TRACING` | 记录器收到的请求数 | 字节数 | 路径 |
|---|---|---|---|
| `true` | 10 | 337,363 | `/info`、`/runs/multipart` |
| `false` | 0 | 0 | 无 |
| 未设置 | 0 | 0 | 无 |

对照组证明记录器确实能捕获上传流量：短短一次对话就产生了 10 个请求、共 337,363 字节。另外两种配置没有发送任何数据。仅在环境中存在密钥并不会触发数据外发，真正起决定作用的是该开关。

```takeaways
- 用自己的 span 包裹模型调用和工具尝试，并记录 gen_ai token 属性。
- 直接从提供商的用量字段获取 token 数，同时也要统计落在 span 之外的调用。
- 在每条日志行中附带 trace id 和 span id。
- 在生产环境中保持 LANGSMITH_TRACING 未设置，并用本地记录器验证零数据外发。
```

Sources: capture/lab/prodapp-mac/code/app/middleware.py, capture/lab/prodapp-mac/code/app/telemetry.py, capture/lab/prodapp-mac/code/app/usage.py, capture/lab/prodapp-mac/code/app/server.py, capture/lab/prodapp-mac/code/scripts/service_real.py, capture/lab/prodapp-mac/code/tests/test_smith_off.py, capture/lab/prodapp-mac/runs/suite/qwen3-14b/rep-1/test-spans.jsonl, capture/lab/prodapp-mac/runs/suite/qwen3-14b/rep-1/test-log.jsonl, capture/lab/prodapp-mac/runs/suite/qwen3-14b/rep-1/usage.jsonl, capture/lab/prodapp-mac/runs/service/service-properties.json, capture/lab/prodapp-mac/runs/ollama-cache-probe.txt, capture/lab/prodapp-mac/runs/suite/haiku/rep-1/usage.jsonl, capture/lab/prodapp-mac/code/scripts/cost_real.py, capture/lab/prodapp-mac/summary/cost-mac.json, capture/lab/prodapp-mac/summary/service-mac.json; libs/langchain_v1/langchain/agents/middleware/summarization.py at langchain==1.5.0.
