# `ToolRetryMiddleware`、`ModelFallbackMiddleware` 与停机处理

> 为每个工具设置超时上限，只重试可安全重复执行的工具，并预期由模型来决定向客户传达怎样的故障说明。

帮助中心搜索偶发一次连接错误。订单查询卡死无响应。工单系统返回了错误，你无法确认它是否已经写库。主模型提供商彻底宕机。这些故障各自需要不同的应对策略，而 `create_agent` 的中间件栈正是做出这些选择的地方。

读完本节后，你能正确排列中间件顺序，让每次工具尝试都拥有独立的超时上限。你还能筛选适合重试的工具、接入备用模型，并在关闭工作进程时不丢失正在进行的运行。

## 从外到内的中间件栈 {#s-timeouts-retries-backup-model-and-shutdown-the-stack-from-the-outside-in}

```listing
title: 服务的中间件栈配置
source: capture/lab/prodapp-mac/code/app/agent.py
lang: python
---
        middleware=[
            SummarizationMiddleware(model, trigger=("messages", settings.summarize_after), keep=("messages", 6)),
            ModelCallLimitMiddleware(run_limit=settings.model_calls_per_run, exit_behavior="end"),
            ModelFallbackMiddleware(backup),
            HumanInTheLoopMiddleware(
                {"refund_order": {"allowed_decisions": ["approve", "reject"], "description": refund_description}},
                interrupt_mode="per_call",
            ),
            ToolErrorMiddleware(tool_error_message),
            ToolRetryMiddleware(tools=IDEMPOTENT, max_retries=2, initial_delay=0.1, on_failure="error"),
            Tracing(),
            ToolTimeout(settings.tool_timeout, {"refund_order": settings.refund_timeout}),
            *extra,
        ],
```

列表中的第一个中间件位于最外层，包裹其余所有中间件。对于一次工具调用，从外到内的顺序依次是审批、错误文本、重试、span、超时和工具本身。这一顺序直接带来三个效果。

- 每次尝试都有自己独立的超时上限，因为超时位于重试内层。
- 每次尝试都有自己独立的 span，因为 span 同样位于重试内层。
- 模型只在最后一次尝试失败后看到一条错误信息，因为 `ToolErrorMiddleware` 位于重试外层。

`ToolTimeout` 是我们自行编写的中间件，只用了四行 `asyncio.wait_for`。在 LangChain 1.5.0 中，只有 shell 和文件搜索中间件设置了超时，普通工具调用默认没有超时限制。我们给 `refund_order` 设了 15 s，其他工具设了 5 s。测试环境统一设为 0.5 s。

超时只会取消对工具结果的等待，并不会撤销工具已经产生的副作用。退款工具完全可能在超时触发前提交数据库行。对于涉及资金的工具，在超时后告知客户「什么都没发生」之前，务必先重新查询订单。

**幂等工具（Idempotent tool）：** 用相同参数调用两次时返回相同结果且产生相同副作用的工具。只有 `read_order`、`search_faq` 和 `recall_notes` 列在重试名单中。`create_ticket` 和 `save_note` 每次调用都会生成新 id 并写入新行，如果在响应丢失后重试，就会写入两条记录。`refund_order` 则依靠[第 9.3 节](#s-approvals-and-the-idempotency-key)讲解的专属幂等键来保护。

错误文本负责指导模型如何向客户解释故障。

```listing
title: 工具失败后提供给模型阅读的错误文本
source: capture/lab/prodapp-mac/code/app/middleware.py
lang: python
---
def tool_error_message(exc, request):
    event("tool.error", tool=request.tool_call["name"], error=type(exc).__name__)
    if isinstance(exc, TimeoutError):
        return f"{request.tool_call['name']} timed out. Tell the customer and do not guess."
    return f"{request.tool_call['name']} failed with {type(exc).__name__}. Tell the customer and do not guess."
```

## 五种故障在三个模型上的表现 {#s-timeouts-retries-backup-model-and-shutdown-five-faults-on-three-models}

评测套件通过一个放在超时层内部（即原本工具所在位置）的测试中间件来注入各类故障。**我们实测了**这五种故障在 Mac 上的表现：在套件首次运行中，对三个模型各测一次。服务在所有模型上的处理动作完全一致。模型之间的差异体现在是否调用了工具，以及最后对客户说了什么。

| 故障 | 服务实际动作（取自 span） | Qwen3 4B | Qwen3 14B | Claude Haiku 5.5 |
|---|---|---|---|---|
| `search_faq` 失败一次 | 2 次尝试，首次记录为错误 span | 未调用 `search_faq` | 2 次尝试后给出正确答案 | 2 次尝试后给出正确答案 |
| `read_order` 卡死 | 3 次尝试，每次约在 0.50 s 时截断 | 3 次尝试后告诉客户找不到该订单 | 3 次尝试后说明目前无法查询该订单 | 3 次尝试后说明订单系统超时 |
| `create_ticket` 失败 | 1 次尝试，不重试，0 条工单行 | 说明无法创建工单 | 说明无法创建工单 | 说明无法创建工单 |
| 主模型宕机 | 每次主模型调用记为错误 span，随后由备用模型作答 | 备用模型 Qwen3 8B，2 次调用 | 备用模型 Qwen3 4B，2 次调用 | 备用模型 Qwen3 4B，2 次调用 |
| 模型无限请求 `search_faq` | 在第 8 次模型调用和第 8 次工具调用后停止 | 运行耗时 29.61 s | 运行耗时 151.34 s | 运行耗时 20.89 s |

[图 9.5](#fig-9-5) 将同一组运行整理成了一张决策表。

```figure
id: fig-9-5
kind: decision
title: 五种故障、中间件动作与各模型的回复对比
claim: 中间件在每个模型上都以相同方式处理了各类故障，唯一存在差异的是给客户的回复内容.
caption: 按行从左向右阅读：故障类型、span 记录的尝试次数以及各模型的回复。玫瑰色回复表示误导了客户或跳过了工具调用。 From capture/lab/prodapp-mac/summary/faults-mac.json.
```

最值得记住的是 Qwen3 4B 在订单查询卡死时的那一格。工具消息已经写明 `read_order timed out. Tell the customer and do not guess.`。但模型却对客户说 `I couldn't find your order. Please check the order ID and try again`。这个回复是错误的，还会误导客户去修改本来完全正确的订单号。没有任何中间件能拦住这种胡言乱语。你必须在评测中检验超时后的模型回复，并选用能通过该项检查的模型。

## 备用模型 {#s-timeouts-retries-backup-model-and-shutdown-the-backup-model}

`ModelFallbackMiddleware` 会在当前模型调用抛出异常时尝试列表中的下一个模型。**我们实测了** Mac 上的主模型宕机场景：每次主模型调用都抛出 `ConnectionError` 并留下错误 span，随后由备用模型完成调用。该轮对话中的每一次模型调用都经历了这一过程，所以主模型先后被尝试并失败了两次。中间件不会记住主模型已经挂了。如果想在一段时间内直接跳过故障提供商，你需要自行编写熔断器代码。

你也可以将另一家提供商的模型设为备用模型。在 Claude Haiku 5.5 的运行中，备用模型就是本机 Mac 上的 Qwen3 4B。

同一次 Haiku 运行中还发生了一次并非人为注入的故障。在加载备用模型期间，一次 `read_order` 尝试耗时 0.70 s，触发了测试设定的 0.5 s 超时上限。随后的重试在 0.06 s 内返回，客户顺利拿到了订单状态。可见对幂等工具启用重试，也能兜住机器偶发卡顿的场景。

## 停不下来的循环 {#s-timeouts-retries-backup-model-and-shutdown-a-loop-that-does-not-end}

配置了 `run_limit=8` 和 `exit_behavior="end"` 的 `ModelCallLimitMiddleware` 在所有模型上都成功于第 8 次模型调用后终止了失控循环。运行以 `done` 状态和一条最终 AI 消息收尾，客户端看到的是正常结束。该上限统计的是单次运行中的模型调用次数，因此应根据评测中最长正常任务所需的调用次数来设定。

## 优雅停机 {#s-timeouts-retries-backup-model-and-shutdown-shutdown}

收到 SIGTERM 信号时，uvicorn 会等待已建立的连接关闭，最长等待时间为 `--timeout-graceful-shutdown`。随后 FastAPI 的 lifespan 退出，服务会继续等待每个运行任务最多 `DRAIN_SECONDS` 秒，超时后取消其余任务。被取消的运行会保留 `durability="sync"` 已经落盘的检查点。

**我们实测了** Mac 上使用 Qwen3 14B 的两种停机情形，各跑 5 次试验。每次试验都发送一个 FAQ 问题，在运行期间向工作进程发送 SIGTERM，再从新启动的工作进程读取该线程。

| 情形 | 配置 | 客户端现象 | 重启后的线程状态 |
|---|---|---|---|
| 正常完成 | 0.3 s 时发 SIGTERM，uvicorn 20 s，排空 20 s | 5 次中有 4 次在 8.28 至 9.16 s 收到 `done` | 5 次中有 5 次已生成回答 |
| 中途取消 | 0.3 s 时发 SIGTERM，uvicorn 1 s，排空 0.05 s | 5 次中有 5 次流异常关闭 | 5 次中有 5 次 `next` 为 `["model"]`，仅含人类消息 |

在「正常完成」的第一次试验中，由于 Qwen3 14B 紧接在 4B 试验之后重新加载，首次模型调用耗时 14.96 s。到达 20 s 时 uvicorn 打印 `Cancel 1 running task(s), timeout graceful shutdown exceeded` 并关闭了流。但后台运行任务并未停止，它在排空阶段于 21.58 s 顺利完成。线程里保存了最终回答，而客户端却没收到 `done`。在 10 s 上限下，测试套件也两次出现了同样现象。

这些试验进行时 Mac 负载较高，平均负载在 15.6 至 28.7 之间，因此秒数只能视作上限，重点应看次数统计。

在每一次「中途取消」试验后，新的工作进程通过不带决定的 `/approve` 恢复了该线程。5 次试验中有 5 次在 7.27 至 9.10 s 内完成运行并依据 FAQ 给出回答。

由此可见，如果 uvicorn 计时器短于排空计时器，后台运行的寿命会超过其 HTTP 流。请将 uvicorn 的优雅停机超时设为高于你最长的单次运行耗时，并让客户端在流意外断开后去读取线程状态。

```takeaways
- 把超时放在重试内层，让每次尝试都拥有独立的超时上限和独立的 span。
- 只重试可以安全重复调用的工具，并为写操作工具加上幂等键。
- 在错误文本中明确告诉模型应该怎么回复，并通过测试验证它的实际回复。
- 配置备用模型，如果故障主模型拖慢了响应，再补上熔断器。
- 按评测中最长的正常任务来设定模型调用次数上限。
- 收到 SIGTERM 时给运行任务留足完成时间，并能从检查点恢复被取消的运行。
```

Sources: capture/lab/prodapp-mac/code/app/agent.py, capture/lab/prodapp-mac/code/app/middleware.py, capture/lab/prodapp-mac/code/app/tools.py, capture/lab/prodapp-mac/code/app/server.py, capture/lab/prodapp-mac/code/tests/conftest.py, capture/lab/prodapp-mac/code/tests/test_evals.py, capture/lab/prodapp-mac/code/scripts/drain_real.py, capture/lab/prodapp-mac/summary/faults-mac.json, capture/lab/prodapp-mac/summary/drain-mac.json, capture/lab/prodapp-mac/runs/drain/drain-trials.json, capture/lab/prodapp-mac/runs/drain/finish-01.server.log, capture/lab/prodapp-mac/runs/drain/finish-01.log.jsonl, capture/lab/prodapp-mac/runs/suite/qwen3-4b/rep-1/cases/14-hung_tool_times_out.json; libs/langchain_v1/langchain/agents/middleware/tool_retry.py, model_fallback.py, model_call_limit.py, and tool_error.py at langchain==1.5.0.
