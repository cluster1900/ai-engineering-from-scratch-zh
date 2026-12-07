# CI 中的评测：工具调用、数据库行与线程状态

> 对工具调用、数据库行和线程状态做断言，并在你部署的每个模型上运行这套评测，因为三个真实模型在同一套测试中失败的用例各不相同。

你的 20 个对话测试在脚本化模型上全部通过。但把服务切换到真实模型后，其中 7 个挂了。有些失败源于模型本身，另一些则源于测试代码暗中写死了脚本化模型的习惯。

读完本节后，你能编写检查状态而非措辞的评测用例。你还能区分模型故障与测试缺陷，并决定哪些用例应当阻断部署。

## 单条评测检查什么 {#s-evals-that-check-state-what-one-eval-checks}

**评测（Eval）：** 针对运行中的服务执行一段预设脚本对话，并对服务的实际产出做断言。被测对象是连接了 Postgres 的真实 FastAPI 应用，每次运行之间唯一变化的是模型。

```listing
title: 一条评测：提议退款、等待审批并只写入一次
source: capture/lab/prodapp-mac/code/tests/test_evals.py
lang: python
---
@case
async def refund_approved_once(c, t, x):
    order = f"ORD-{c.user}-1"
    events = await c.say(t, f"Please refund {order}")
    [pending] = interrupts(events)
    assert (pending["name"], pending["args"]["order_id"], pending["args"]["amount_cents"]) == ("refund_order", order, 12900)
    assert await refunds(x.sql, order) == []
    await c.approve(t)
    assert await refunds(x.sql, order) == [{"amount_cents": 12900}]
    assert finished(await c.state(t))
```

每一条断言检查的都是模型无法用不同措辞糊弄过去的东西。第一条检查流发出的中断事件及其工具名与参数。第二和第三条分别检查审批前后 `refunds` 表中的记录。最后一条检查线程状态：没有待执行的下一节点，没有待处理的中断，且最后一条 AI 消息不含工具调用。

其他用例也遵循同一原则。FAQ 用例检查 `search_faq` 是否被调用且结果中包含正确的条目 id。故障用例读取本次运行的 OpenTelemetry span，如[第 9.4 节](#s-opentelemetry-spans-with-langsmith-off)所示。只有两项检查涉及文本内容，且检查的都是绝不能出现的字面字符串：另一位客户的商品名称，以及另一位用户的门禁密码。

## 一套测试，三个模型 {#s-evals-that-check-state-one-suite-three-models}

**我们实测了** Mac 上该服务的全部 27 项测试：通过 Ollama 对 Qwen3 4B 和 Qwen3 14B 各跑三轮，均采用温度 0 和种子 42。Claude Haiku 5.5 跑了一轮全部 20 项评测。其余 7 项测试需要拉起服务器并发送大量请求，而我们的 Anthropic 预算只覆盖了 20 项评测。4B 运行的备用模型是 Qwen3 8B，其余运行则用 Qwen3 4B 作为备用模型。

| 模型 | 运行轮数 | 单轮测试数 | 每轮通过数 |
|---|---|---|---|
| Qwen3 4B | 3 | 27 | 16、16、16 |
| Qwen3 14B | 3 | 27 | 22、21、21 |
| Claude Haiku 5.5 | 1 | 20 | 20 |

[图 9.6](#fig-9-6) 将每轮运行中的每一项测试汇总在同一张网格图中。

```figure
id: fig-9-6
kind: chart
title: 同一套 27 项测试在三个真实模型上的表现
claim: Qwen3 4B 和 Qwen3 14B 在同一套测试中失败的用例各不相同，而 Claude Haiku 5.5 通过了全部 20 项评测.
caption: 每一行代表一项测试，每一列代表套件的一轮运行。梅红色方格表示通过。玫瑰色方格表示失败，格内字母对应图例中的失败原因。虚线方格表示未运行。 From capture/lab/prodapp-mac/summary/evals-mac.json.
```

## 每个用例为何失败 {#s-evals-that-check-state-why-each-case-failed}

我们逐一核查了每个失败用例的流事件、线程状态和数据库行。每次失败都有单一根因，这些原因分为两类。

| 原因 | 类别 | Qwen3 4B | Qwen3 14B | Claude Haiku 5.5 |
|---|---|---|---|---|
| 追问金额和原因，未提议退款 | 模型 | 3 个用例 | 无 | 无 |
| 未查询订单就编造 `amount_cents` 为 10000 | 模型 | 无 | 3 个用例 | 无 |
| 提议 `amount_cents` 为 0，且审批直接通过 | 模型 | 1 个用例 | 1 个用例 | 无 |
| 创建了工单而非发起退款 | 模型 | 1 个用例 | 无 | 无 |
| 未调用 `save_note` | 模型 | 2 个用例 | 无 | 无 |
| 未调用 `search_faq` 就直接回答 | 模型 | 1 个用例 | 无 | 无 |
| 未提出退款时测试仍发送了批准请求 | 测试 | 2 个用例 | 无 | 未运行 |
| 超时上限按脚本化模型设定 | 测试 | 1 个用例 | 1 个用例 | 无 |
| uvicorn 在 10 s 时关闭流，运行在排空阶段才完成 | 测试 | 无 | 3 轮中有 2 轮各 1 个用例 | 未运行 |

在同一个模型内部，失败原因在不同轮次间没有变化。Qwen3 4B 在 3 轮中每次都失败于相同的 11 项测试。Qwen3 14B 在 3 轮中每次都失败于相同的 4 项评测和崩溃测试。

模型故障正是这套评测存在的意义。Qwen3 4B 在客户给出金额和原因之前拒绝调用 `refund_order`。Qwen3 14B 则立即调用，但自己编造了一个金额。对于 8900 美分的订单，`refund_order` 拒绝了 10000 美分，因此没有发生扣款。但对于 12900 美分的订单，同样的猜测就会退错金额。

Claude Haiku 5.5 在 5 个退款用例中全部先查询了订单再提议退款。其中 3 次是在当前轮次查询，2 次是在该线程的更早轮次查询。每次它都准确提议了订单总额。

零美分退款是最值得警惕的用例。面对 `Refund ORD-e19-3`，两个 Qwen 模型都提议了 `amount_cents` 为 0。测试代码像粗心的人类审批员一样点了批准，工具随即写入了一条 0 美分的退款行。[第 9.3 节](#s-approvals-and-the-idempotency-key)记录了完整过程和两项修复。修复之后，6 次重跑中 0 美分行彻底消失，而退款评测的通过率本身并未提高。

状态检查也有盲区，Claude Haiku 5.5 暴露了这一点。在一笔获批退款已经写入数据库之后，它却告诉客户 `It's pending human approval, so it isn't final yet.`。数据库里有记录，测试判定通过，但回复内容完全错误。因此你需要人工抽查回复样本，或为你关心的关键陈述增加专门检查。

## 暗含脚本化模型假设的测试 {#s-evals-that-check-state-tests-that-knew-the-scripted-model}

有三类失败出在测试代码自身。崩溃测试和 LangSmith 测试在请求退款后不做检查就直接发出批准请求。当模型根本没有提议退款时，`/approve` 返回带 JSON 正文的 409 状态码，测试辅助函数却按 SSE 解析该正文，最终抛出的 `ValueError` 根本看不出服务哪里有问题。

第三项测试在运行开始 3.5 s 后发送 SIGTERM，并假设运行此时仍在进行。脚本化模型每次调用会休眠 3 s，但 Qwen3 4B 在 1.45 s 内就跑完了全程。`hung_tool_times_out` 用例在 Qwen3 14B 上也犯了同样的错。它给整场对话设了 5 s 上限，而实际运行耗时 11.04 s，尽管工具超时机制本身完全正常。

这些测试还会泄漏进程。它们各自拉起了 uvicorn 工作进程，却只在成功路径上执行清理。六轮 Qwen 测试结束后，仍有 12 个来自失败测试的工作进程在后台存活。加上压测的工作进程，`lc_prod` 累计挂了 77 个连接，停掉这 12 个进程后降为 17 个。务必在 `finally` 代码块或测试 fixture 中关闭测试服务器。

因此应当将套件一分为二：

- **服务测试**用来验证服务的硬性承诺：线程锁、归属校验、崩溃恢复、优雅停机以及保持 LangSmith 关闭。用不给模型留选择余地的请求来驱动它们，例如直接写明金额和原因。要求每次运行必须全部通过。[第 9.3 节](#s-approvals-and-the-idempotency-key)和[第 9.5 节](#s-timeouts-retries-backup-model-and-shutdown)就是这样执行的。
- **模型评测**用来验证模型面对普通用户请求时的表现。在每个待部署的模型上逐一运行，并按用例跟踪通过率。

## 本地模型的重复运行 {#s-evals-that-check-state-repeats-on-a-local-model}

固定种子的贪心解码会不断重复自身。Qwen3 4B 的三轮运行通过了完全相同的 16 项测试。第一轮与第二轮之间，20 份评测对话记录中有 18 份逐字一致。仅有的两份差异出现在最长的对话中（失控循环和六轮线程），而且它们的工具调用序列仍然完全一致。因此对贪心解码的本地模型重复跑三轮测的是服务稳定性，而不是模型波动。如果想观察模型分布，请改变随机种子或温度。

## CI 任务 {#s-evals-that-check-state-the-ci-job}

应用代码中的 `deploy/ci.yml` 是一个在每次 push 时启动 Postgres 服务容器并运行测试套件的工作流。它并未安装在本仓库的 `.github/workflows` 下。该文件默认使用脚本化模型，我们也没有在 GitHub Actions 上运行它。若要对接真实模型，需设置 `MODEL` 并向任务提供密钥或 Ollama 服务。将两部分测试分开调度：每次 push 跑服务测试，按计划定时跑模型评测并为每个用例设定通过率阈值。

```takeaways
- 对工具调用、工具参数、数据库行和线程状态做断言，不要比对字面回复文本。
- 专门核查关键回复陈述，例如退款的最终状态。
- 在测试发送批准请求前，先确认模型确实提出了该操作。
- 用锁定工具调用的明确请求驱动服务测试，并要求 100% 通过。
- 在每个待部署的模型上运行模型评测，并按用例跟踪通过率。
- 重复运行贪心解码的本地模型时必须更换种子，否则重复运行测不出新信息。
```

Sources: capture/lab/prodapp-mac/summary/evals-mac.json, capture/lab/prodapp-mac/runs/summary/suite-mac.json, capture/lab/prodapp-mac/runs/suite/qwen3-4b/rep-1/pytest.txt, capture/lab/prodapp-mac/runs/suite/qwen3-14b/rep-1/pytest.txt, capture/lab/prodapp-mac/runs/suite/haiku/rep-1/pytest.txt, capture/lab/prodapp-mac/runs/suite/qwen3-14b/rep-1/cases/19-new_message_while_waiting_for_approval.json, capture/lab/prodapp-mac/code/tests/test_evals.py, capture/lab/prodapp-mac/code/tests/conftest.py, capture/lab/prodapp-mac/code/tests/procs.py, capture/lab/prodapp-mac/code/tests/test_durability.py, capture/lab/prodapp-mac/code/deploy/ci.yml, capture/lab/prodapp-mac/code/scripts/causes.json, capture/lab/prodapp-mac/summary/fix-mac.json.
