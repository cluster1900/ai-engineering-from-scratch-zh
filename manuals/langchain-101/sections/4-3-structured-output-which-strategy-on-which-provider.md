# 结构化输出：不同提供方该选哪种策略

> 在 Qwen3 4B 上，`ToolStrategy` 在 39 个任务中全部没有返回对象，`ProviderStrategy` 在 10 次运行中全部报错，而追加一次提取调用则在每个模型上都追平了最高分。

你的智能体要查询价格、换算汇率，然后把一个数字交回给业务代码。你照着文档把一个 Pydantic 类传给 `response_format`。在 Claude 上数字顺利到手；换到通过 Ollama 运行的本地模型，同一个智能体跑完了全部查询，却返回 `structured_response=None`，或者在调用任何工具前就直接报错。

读完本节后，你能根据实测通过率给每个提供方选定结构化输出方法。你还能从源码解释 Ollama 上的两种失败原因，并加上那次在两个提供方上都管用的额外调用。

## 我们的立场 {#s-structured-output-which-strategy-on-which-provider-the-position}

- **在 Ollama 上，不要给带工具的智能体传 `response_format`。** 先让智能体跑出最终回复，再对该回复做一次 `with_structured_output` 调用。
- **在 Claude 上，使用 `ProviderStrategy` 或 `ToolStrategy`。** 它们分别在 39 个任务中答对了 39 个和 38 个。
- **永远不要用正则或模式去解析自由文本。** Claude Haiku 5.5 在 39 个任务中有 37 次在回复里写出了正确数值，但提取回复中最后一个数字只对上了 15 次。

[第 4.2 节](#s-structured-output-autostrategy-providerstrategy-toolstrategy)解释了各策略的工作原理以及 `AutoStrategy` 如何选择。本节则在带真实查询的真实任务上实测它们。

## 实验设计 {#s-structured-output-which-strategy-on-which-provider-the-experiment}

基准套件通过 `create_agent` 运行了[任务套件](#s-do-you-need-langchain)中的 20 个链式任务和 19 个 SQL 任务。每个任务在给出答案前都需要 2 到 6 次查询。schema 只有一个字段：

```listing
title: 每次结构化输出运行共用的 schema
source: capture/lab/bench/kit/structured.py
lang: python
---
class FinalAnswer(BaseModel):
    answer: str = Field(description="Only the final answer value: a number or a name, with no units and no explanation.")
```

智能体配备了对应任务族的查询工具，不含 `submit_answer`。系统提示词要求它在最后给出最终答案数值。我们在相同任务上测试了四种方法：

- **自由文本：** 不设 `response_format`。套件提取最终回复里的最后一个数字，若答案是名称则取整段回复。
- **`ToolStrategy`：** 设置 `response_format=ToolStrategy(FinalAnswer)`。
- **`ProviderStrategy`：** 设置 `response_format=ProviderStrategy(FinalAnswer)`。
- **提取调用：** 不设 `response_format`。智能体跑完后，再用同一个模型通过 `with_structured_output(FinalAnswer)` 调用一次，输入问题与最终回复。

只有当所有查询都以正确参数执行、且结构化数值与真值一致时，该次运行才记为正确。

**我们实测了** Mac 上的每一行数据：Ollama 上温度为 0 的 Qwen3 4B 与 Qwen3 8B，以及经由 API 调用的 Claude Haiku 5.5。每个单元格对 39 个任务各跑一次，唯一例外是 Qwen3 4B 上的 `ProviderStrategy` 只跑了 10 个任务。Qwen3 8B 未运行 `ProviderStrategy`。[图](#fig-4-3)展示了每个任务的结果。

```figure
id: fig-4-3
kind: chart
title: 按方法与模型划分的各任务结构化输出结果
claim: 在 Qwen3 4B 上两种内置策略都未返回对象，提取调用保留了回复里的每一个正确答案，而在 Claude 上除自由文本外全部有效.
caption: 每一列是一个任务，每一行是一种模型与方法组合。蓝色为正确值，浅玫瑰色为错误值，空方框表示无结构化答案，实心玫瑰色表示抛出异常。 From capture/lab/bench/summary-mac.json.
```

| 模型 | 自由文本 | `ToolStrategy` | `ProviderStrategy` | 提取调用 |
|---|---|---|---|---|
| Qwen3 4B | 25 / 39，0.48 至 0.77 | 0 / 39，0.00 至 0.09 | 0 / 10，0.00 至 0.28 | 30 / 39，0.62 至 0.87 |
| Qwen3 8B | 18 / 39，0.32 至 0.61 | 14 / 39，0.23 至 0.52 | 未运行 | 26 / 39，0.51 至 0.79 |
| Claude Haiku 5.5 | 15 / 39，0.25 至 0.54 | 38 / 39，0.87 至 1.00 | 39 / 39，0.91 至 1.00 | 39 / 39，0.91 至 1.00 |

表中区间均为 95% 威尔逊置信区间。

## 为什么 `ToolStrategy` 在 Ollama 上什么也不返回 {#s-structured-output-which-strategy-on-which-provider-why-toolstrategy-returns-nothing-on-ollama}

`ToolStrategy` 会绑定一个与 schema 同名的工具并请求 `tool_choice="any"`，以迫使模型必须调用某个工具。但 `ChatOllama.bind_tools` 接收后会直接丢弃这个参数，因为 Ollama 不支持该选项 {{code libs/partners/ollama/langchain_ollama/chat_models.py:1410-1431}}。于是没有任何约束能强制模型调用 `FinalAnswer`。

结果模型表现得和没传 schema 一样：做完查询，然后用纯文本作答。不带工具调用的文本回复会直接结束智能体循环，`structured_response` 保持为 `None`，而且没有任何报错提醒你。

Qwen3 4B 在 39 个任务里全部完成了必要查询，却一次也没调用 `FinalAnswer`。Qwen3 8B 在 39 个任务中调用了 14 次，且这 14 个值全部正确。如[第 4.2 节](#s-structured-output-autostrategy-providerstrategy-toolstrategy)所示，在 Ollama 上 `AutoStrategy` 会解析为 `ToolStrategy`，因此直接写 `response_format=FinalAnswer` 会得到完全一样的结果。在锁定版本下，`AutoStrategy` 对 `claude-haiku-5-5` 同样解析为 `ToolStrategy`，详见第 4.2 节。

## 为什么 `ProviderStrategy` 在 Ollama 上直接报错 {#s-structured-output-which-strategy-on-which-provider-why-providerstrategy-raises-on-ollama}

`ProviderStrategy` 会把 schema 作为 `format` 字段放进 Ollama 请求，与工具列表并列。只有当回复里没有工具调用时，智能体才会尝试把回复解析为 JSON {{code libs/langchain_v1/langchain/agents/factory.py:1260-1275}}。在 Qwen3 4B 的全部 10 次运行中，第一次回复既没有工具调用，也没有文本：

```listing
title: Qwen3 4B 上 `ProviderStrategy` 运行的首次且唯一一次模型调用
source: capture/lab/bench/runs/structured.jsonl
lang: json
note: 单条记录，仅节选方法、调用次数、token 数、耗时与错误信息。
---
{"run_id": "bd6e197e", "ts": "2026-11-14T20:21:06", "task_id": "chain01", "family": "chain", "model": "qwen3:4b-instruct-2507-q4_K_M", "variant": "provider", "answer_present": false, …"lookups_ok": false, "model_calls": 1, "tool_calls": 0, "in_tokens": 682, "out_tokens": 1024, "wall_s": 38.814, …"final_text": "", "error": "StructuredOutputValidationError: Failed to parse structured output for tool 'FinalAnswer': Native structured output expected valid JSON for FinalAnswer, but parsing failed: Expecting value: line 1 column 1 (char 0).."}
```

这 10 次回复每一次都在 18 到 43 s 内吃光了套件允许的全部 1,024 个输出 token，却留下空内容。智能体去解析空文本，于是在第一次调用、尚未做任何查询时就抛出异常。把 schema 放进 `format` 后，模型在我们的运行中从未发出过工具调用，任务根本无法启动。

第 4.2 节在只绑定一个 `add` 工具时就遇见过同样的报错，这里则是在每个需要查询的任务上全军覆没。

## 提取调用 {#s-structured-output-which-strategy-on-which-provider-the-extraction-call}

**提取调用：** 智能体运行结束后追加的一次 `with_structured_output` 调用，它读取问题与最终回复，按 schema 返回对象。

```listing
title: 基准套件中的提取调用
source: capture/lab/bench/kit/structured.py
lang: python
note: 展示该调用及其两条消息，外层错误处理已省略。
---
                            ex = model.with_structured_output(FinalAnswer).invoke(
                                [{"role": "system", "content": "Extract the final answer value from the assistant reply. Return only the value."},
                                 {"role": "user", "content": f"Question: {t['turns'][0]}\n\nAssistant reply: {ft}"}], config={"callbacks": [meter]})
```

智能体循环在不带 schema 的情况下运行，模型就能像平时一样正常调用工具。第二次调用不带任何工具，因此 `ChatOllama` 可以放心使用请求里的 `format` 字段，不再产生冲突。

在 Qwen3 4B 上，提取调用答对了 39 个任务中的 30 个，而最终回复中确实包含正确数值的也恰好就是这 30 个。在 Qwen3 8B 上这两个数字分别是 26 和 26。也就是说，在两个模型上，提取调用都没有丢掉智能体已经算出的任何一个正确答案。其余失败都源于智能体循环里的错误查询或算术失误，任何输出策略都无法补救。

在 Claude Haiku 5.5 上，提取调用拿到 39/39 的满分，与 `ProviderStrategy` 持平。

## 自由文本解析在 Claude 上同样会失效 {#s-structured-output-which-strategy-on-which-provider-free-text-fails-on-claude-too}

Claude Haiku 5.5 在 39 个任务中有 37 次把正确数值写进了最终回复，但取回复中的最后一个数字只对上了 15 次。原因是它习惯先把答案说出来，再补充解释：

```listing
title: 答案正确但最后一个数字并非答案的回复
source: capture/lab/bench/runs/structured.jsonl
lang: json
note: 自由文本方法的一条记录，仅节选套件读出的值、真值与回复文本。
---
{"run_id": "d2c25350", "ts": "2026-11-15T11:40:49", …"value": "1.086957", "truth": 138.587, "correct": false, "correct_any_number_in_text": true, …"final_text": "The total for 3 trail lanterns is **$138.59 USD**. The unit price is \u20ac42.50, converted at 1 EUR = 1.086957 USD.", "error": null}
```

回复里最后一个数字是汇率。在 Qwen3 4B 上，同样的提取模式只对上了 39 个里的 25 个，而实际包含正确答案的回复有 30 条。在我们跑过的每一个模型上，靠文本模式匹配都会白白丢掉正确答案。

## 成本与耗时 {#s-structured-output-which-strategy-on-which-provider-cost-and-time}

**我们实测了**四种方法在 Claude Haiku 5.5 上跑完 39 个任务的费用，按官方挂牌价计算。套件的结构化输出运行器没有启用提示词缓存，因此这些数字不含缓存折扣。

| Claude Haiku 5.5 上的方法 | 正确数 | 模型调用中位数 | 39 个任务总费用 | 单任务耗时中位数 |
|---|---|---|---|---|
| 自由文本 | 15 | 4 | $0.0267 | 4.5 s |
| `ToolStrategy` | 38 | 4 | $0.0287 | 4.4 s |
| `ProviderStrategy` | 39 | 4 | $0.0284 | 5.0 s |
| 提取调用 | 39 | 5 | $0.0307 | 4.3 s |

提取调用只比 `ProviderStrategy` 多花 8% 的费用，换来的是一次短提示词的额外模型调用。在 Qwen3 4B 上，它的单任务中位耗时是 9.3 s，甚至略快于自由文本的 9.8 s，因为短提示词的提取调用非常快。

## 不同提供方该用哪种方法 {#s-structured-output-which-strategy-on-which-provider-which-method-on-which-provider}

| 提供方 | 智能体是否带工具 | 推荐做法 | 支撑数据 |
|---|---|---|---|
| 通过 `ChatOllama` 使用 Ollama | 是 | 使用提取调用 | Qwen3 4B 上 30/39 对比 0/39 和 0/10 |
| 通过 `ChatOllama` 使用 Ollama | 否 | `ToolStrategy` 或 `ProviderStrategy`，并限制调用次数 | [第 4.2 节](#s-structured-output-autostrategy-providerstrategy-toolstrategy)给出了各 schema 的失败率 |
| 通过 `ChatAnthropic` 使用 Anthropic | 是 | `ProviderStrategy` 或 `ToolStrategy` | Claude Haiku 5.5 上分别达到 39/39 和 38/39 |
| 任意提供方 | 任意 | 绝不对自由文本做模式解析 | Claude Haiku 5.5 上仅 15/39 |

务必在你的生产提供方上实测。以上结论适用于 `langchain` 1.5.0、`langchain-ollama` 1.1.0 和 `langchain-anthropic` 1.7.10。

```takeaways
- 在 `ChatOllama` 上运行带工具的智能体时不要传 `response_format`，改为在运行结束后追加一次提取调用。
- 每次运行后都要检查 `structured_response` 是否为 `None`，因为 `ToolStrategy` 在 Ollama 上会静默失败。
- 在 Claude 上可使用 `ProviderStrategy` 或 `ToolStrategy`，两者在 39 个任务中均至少答对 38 个。
- 始终用带 schema 的模型调用来提取答案，绝不要对回复文本做模式匹配。
```

Sources: capture/lab/bench/summary-mac.json, capture/lab/bench/summarize.py, capture/lab/bench/runs/structured.jsonl, capture/lab/bench/runs/cost-ledger.jsonl, capture/lab/bench/kit/structured.py, capture/lab/bench/kit/harnesses.py, capture/lab/bench/data/tasks.jsonl; libs/partners/ollama/langchain_ollama/chat_models.py at langchain-ollama 1.1.0; libs/langchain_v1/langchain/agents/factory.py and libs/langchain_v1/langchain/agents/structured_output.py at langchain==1.5.0; libs/partners/anthropic/langchain_anthropic/chat_models.py at langchain-anthropic 1.7.10.
