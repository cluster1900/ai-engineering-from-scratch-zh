# 大量工具与工具选择器

> Claude Haiku 5.5 在 100 个工具下通过了 10/10 的任务，`LLMToolSelectorMiddleware` 让它的调用次数和费用翻倍，且该选择器把 Qwen3 4B 在每种规模下都拉低到了 1/10。

你的智能体已经膨胀到 60 个工具，每个内部 API 对应一个。有人听说工具列表太长会干扰模型，于是加上了 `LLMToolSelectorMiddleware`，想每次只送入相关的几个工具。这个主意听起来很稳妥：列表更短、token 更少、误调用更少。我们实测之后发现，它在两个提供方上都不稳妥。

读完本节后，你能预测增加工具数量时通过率、token 数、耗时和费用的变化趋势。你还能从源码解释为什么该选择器在 `langchain` 1.5.0 上会失效，并决定该如何处理超长工具列表。

## 我们的立场 {#s-many-tools-and-the-tool-selector-the-position}

- **对前沿模型直接绑定全部工具。** Claude Haiku 5.5 在 5、20、50 和 100 个工具下均通过了 10/10 的任务，在 40 次运行中只出现过 1 次干扰工具调用。
- **开启提示词缓存，因为工具列表本身才是成本大头。** 在 100 个工具下，单次运行中位数发送了 44,645 个提示词 token，开启缓存把账单降到了挂牌价的 36%。
- **在 `langchain` 1.5.0 上不要使用 `LLMToolSelectorMiddleware`。** 它的筛选请求消息里没有带上工具描述。在 Claude 上它让调用次数、耗时和费用全部翻倍且毫无收益；在 Qwen3 4B 上它把通过数在每种规模下都砍到了 1/10。
- **对本地小模型，尽量保持工具列表简短。** 工具数从 5 增至 50 时，Qwen3 8B 的通过数从 5/10 跌至 0/10。Qwen3 4B 在 100 个工具下保住了 5/10，但中位运行时间拉长到了 53 s。

## 实验设计 {#s-many-tools-and-the-tool-selector-the-experiment}

**干扰工具：** 任务并不需要、但名称和描述听起来很合理的工具，例如 `get_item_price_history`、`search_catalog` 或 `get_delivery_estimate`。基准套件准备了 95 个这类工具，其中还有一个已废弃的汇率转换工具，描述里明确写着不要使用它。

基准套件通过 `create_agent` 运行了 10 个链式任务（从 `chain01` 到 `chain19` 的奇数编号任务）。每个任务都需要调用 `get_item_info` 以及另外 2 到 4 个查询工具。智能体拿到这 5 个查询工具、`submit_answer`，再补足干扰工具，使不含 `submit_answer` 的工具总数分别达到 5、20、50 或 100 个。针对每个任务和每种规模，工具顺序都使用固定随机种子打乱。

每种工具规模下都测试了三种配置：

- **无选择器：** 每次调用都绑定全部工具。
- **选择器：** 使用 `LLMToolSelectorMiddleware`，复用智能体自身模型，设 `max_tools=6`、`always_include=["submit_answer"]`，沿用默认提示词。
- **带列表的选择器：** 配置相同，但传入自定义的 `system_prompt`，在其中列出每个工具的名称和描述。仅在 Qwen3 模型上运行了这一组。

**我们实测了** Mac 上的每一次运行。Ollama 上温度设为 0：Qwen3 4B 跑了全部四种规模，Qwen3 8B 跑了 5 个和 50 个工具两组。Claude Haiku 5.5 经由 API 跑了全部四种规模。每个单元格对应这 10 个任务各跑一次。

这里的通过率采用检查器的宽松通过标准。若采用同时要求调用 `submit_answer` 的严格通过标准，Qwen3 各单元格仅有 0 到 2 个通过。[图](#fig-4-4)展示了每一次运行的结果。

```figure
id: fig-4-4
kind: chart
title: 四种工具规模下十个链式任务启用与不启用选择器的表现
claim: 不启用选择器时 Claude 通过了 40/40 次运行，而启用默认选择器后 Qwen3 在任何单元格中最多只通过了 2/10.
caption: 每个方格代表一个任务的一次运行。蓝色和梅红色表示通过，实心玫瑰色表示调用了干扰工具或漏查商品，浅玫瑰色表示其他失败，黑色表示抛出异常。每组后面的数字是 10 次中的通过数。 From capture/lab/bench/summary-mac.json.
```

| 模型与配置 | 5 个工具 | 20 个工具 | 50 个工具 | 100 个工具 |
|---|---|---|---|---|
| Claude Haiku 5.5，无选择器 | 10 | 10 | 10 | 10 |
| Claude Haiku 5.5，选择器 | 10 | 10 | 10 | 9 |
| Qwen3 4B，无选择器 | 5 | 6 | 5 | 5 |
| Qwen3 4B，选择器 | 1 | 1 | 1 | 1 |
| Qwen3 4B，带列表的选择器 | 3 | 2 | 4 | 2 |
| Qwen3 8B，无选择器 | 5 | 未运行 | 0 | 未运行 |
| Qwen3 8B，选择器 | 2 | 未运行 | 2 | 未运行 |
| Qwen3 8B，带列表的选择器 | 3 | 未运行 | 3 | 未运行 |

每个单元格只有 10 次运行，95% 威尔逊置信区间很宽：5/10 对应 0.24 至 0.76，1/10 对应 0.02 至 0.40。因此应当把四种规模合并来看。跨四种规模汇总，Qwen3 4B 不用选择器通过了 21/40，用选择器只通过了 4/40，对应置信区间分别是 0.37 至 0.67 与 0.04 至 0.23。

只有一个单元格方向相反：50 个工具下，Qwen3 8B 不用选择器通过了 0/10，用选择器通过了 2/10。不用选择器时，模型在这 10 次运行里发起了 31 次干扰工具调用。

即便在只有 5 个工具、根本没什么可剔除的场景下，选择器依然帮了倒忙。启用选择器后，Qwen3 8B 在 10 次运行中有 7 次从未调用 `get_item_info`；不启用时它每次都会调用，说明选择器大概率把它筛掉了。

## 选择器实际发送了什么 {#s-many-tools-and-the-tool-selector-what-the-selector-sends}

`LLMToolSelectorMiddleware` 在 `wrap_model_call` 中运行，执行在智能体每次模型调用之前。它构造一个仅含两条消息的请求：自带系统提示词（附带关于 `max_tools` 的说明），以及最后一条用户消息 {{code libs/langchain_v1/langchain/agents/middleware/tool_selection.py:402-405}}。随后它向模型请求结构化输出，其 schema 把每个工具名列为字面量取值，把工具描述放进字段描述中 {{code libs/langchain_v1/langchain/agents/middleware/tool_selection.py:63-94}}。

也就是说，消息正文里根本没有工具列表。这个模块里确实写了一个渲染工具名和描述的函数，但在 1.5.0 中没有任何地方调用它 {{code libs/langchain_v1/langchain/agents/middleware/tool_selection.py:109-118}}。只有当提供方把 schema 的字段描述暴露给模型时，模型才能看到工具描述。

两个提供方的处理方式截然不同。`ChatAnthropic` 默认会把 schema 转成一个工具 {{code libs/partners/anthropic/langchain_anthropic/chat_models.py:2880-2890}}，因此 Claude 能作为工具定义的一部分读到这些描述。`ChatOllama` 则把 schema 作为请求的 `format` 字段发出 {{code libs/partners/ollama/langchain_ollama/chat_models.py}}。在 Qwen3 上，筛选过程看起来完全像是盲猜名字：

- 在 20 个工具下，Qwen3 4B 在 10 次运行中有 8 次从未调用 `get_item_info`，反而去调用 `search_catalog` 和 `get_item_price_history` 这类干扰工具。
- 在系统提示词里加上我们自己的工具列表后，它在 20 个工具的 10 次运行中彻底不再误调干扰工具。尽管如此，它仍只通过了 2 次：5 次答案算错，3 次把工具调用写成了纯文本。

此外，选择器只能看到最后一条用户消息，看不到任何工具返回结果，因此无法在首次查询之后动态补充后续才需要的工具。

## 一次选错直接终止运行 {#s-many-tools-and-the-tool-selector-a-selection-that-ends-the-run}

只要筛选结果里出现不存在的工具名，中间件就会抛出 `ValueError` {{code libs/langchain_v1/langchain/agents/middleware/tool_selection.py:311-328}}。`on_parsing_failure` 参数在这里不起作用，它只处理回复不是名称列表的情形，而包含未知名称的列表本身依然是合法列表 {{code libs/langchain_v1/langchain/agents/middleware/tool_selection.py:346-372}}。

在 100 个工具下，Claude Haiku 5.5 已经提交了正确答案，结果下一轮筛选说出了一个智能体里不存在的工具名：

```listing
title: 已经找到答案却在选择器里报错的运行
source: capture/lab/bench/runs/toolscale.jsonl
lang: json
note: 单条记录，仅节选检查项、错误、答案与工具调用序列。
---
{"run_id": "e08495cc", "tag": "toolscale", "ts": "2026-11-15T12:04:50", "task_id": "chain17", …"n_tools": 101, "passed": false, …"checks": {"get_item_info(trail lantern)": true, "get_item_info(camp stove)": true, "answer_submitted": true, "answer_correct": true}, "category": "harness_error", "detail": "ValueError: Model selected invalid tools: ['get_item_weight']", "answer": "camp stove", …"tool_seq": ["get_item_info", "get_item_info", "get_exchange_rate", "submit_answer"], …}
```

这个异常直接打断了整次运行，调用方拿到的不是已完成的任务，而是一个报错。Qwen3 4B 在 50 个和 100 个工具下也以同样方式报错两次，两次都是返回了空字符串作为工具名。

## Token、耗时与费用 {#s-many-tools-and-the-tool-selector-tokens-time-and-dollars}

**我们实测了**每次运行（计入选择器自身调用）消耗的提示词 token 数。[图](#fig-4-4b)展示了每一次运行的数据。

```figure
id: fig-4-4b
kind: chart
title: 每次运行的提示词 token 数随工具数量的变化
claim: 在 Claude 上从 5 个增至 100 个工具时提示词 token 增长六倍，而选择器虽压低了 token 却让调用次数翻倍，在开启缓存时连带让账单翻倍.
caption: 每个圆点是一次运行（对数坐标），折线连接各组中位数。蓝色为无选择器，梅红色为启用选择器。附表列出 10 次 Claude 运行的实际账单费用以及 Qwen3 4B 运行的中位耗时。 From capture/lab/bench/summary-mac.json.
```

在 Claude Haiku 5.5 上不启用选择器时，5 个工具的中位提示词 token 为 7,380，到 100 个工具时涨到 44,645，因为每个工具 schema 都会附加到每一次调用里。启用选择器后，100 个工具的中位数降到了 33,277，但在 5 个工具下反而更高。与此同时，启用选择器的每次运行要发起 9 到 10 次模型调用，而不用选择器只需 4.5 到 5 次。

选择器让单次运行耗时翻倍：中位数从 5.0 到 5.9 s 涨至 10.2 到 12.6 s。它也让费用翻了倍：100 个工具的 10 次运行不用选择器花 $0.016，用了选择器花 $0.033。

缓存解释了这笔账单差异。不用选择器时，100 个工具的 10 次运行实际按挂牌价的 36% 计费；启用选择器后，实付比例飙升到 87%。我们的判断是，选择器在每次请求中都在变动工具列表，而工具定义恰好位于缓存匹配前缀的最前面。如果完全没有缓存而按挂牌价计费，选择器在 100 个工具下本可以省 15%，但在 5 个和 20 个工具下依然更贵。

在 Qwen3 4B 上，选择器确实省了时间。不用选择器时，100 个工具的单次中位耗时高达 53 s（5 个工具时仅 8 s），因为 Ollama 要先读入 29,000 个提示词 token。启用选择器后耗时降到 6 到 18 s，但同时在 10 次里失败了 9 次。

## 如何应对超长工具列表 {#s-many-tools-and-the-tool-selector-what-to-do-with-a-long-tool-list}

| 场景 | 建议做法 | 支撑数据 |
|---|---|---|
| Claude Haiku 5.5，最多 100 个工具 | 全部绑定，并开启提示词缓存 | 40/40 通过，100 工具 10 次运行仅需 $0.016 |
| 本地小模型 | 把工具列表精简到接近当前任务所需 | Qwen3 8B 在 5 工具下 5/10，50 工具下 0/10 |
| 仍决定使用 `LLMToolSelectorMiddleware` | 传入列出所有工具名与描述的 `system_prompt`，并在运行外层捕获 `ValueError` | 带列表为 2/10 至 4/10，不带列表仅 1/10 |
| 运行前已明确任务类型 | 在你自己的代码里先筛出工具，只绑定这一子集 | 我们未实测，但零额外模型调用 |

```takeaways
- 对前沿模型直接绑定全部工具，并开启提示词缓存来分摊工具 schema 开销。
- 在 `langchain` 1.5.0 上不要把 `LLMToolSelectorMiddleware` 放进生产环境。
- 如果坚持使用该选择器，请在其 `system_prompt` 中附带完整的工具名称与描述列表。
- 使用选择器时必须在运行外层处理 `ValueError`，因为选出未知工具名会直接中止运行。
- 在本地模型上增加工具前先实测单次耗时，因为提示词读取时间会成为主要瓶颈。
```

Sources: capture/lab/bench/summary-mac.json, capture/lab/bench/summarize.py, capture/lab/bench/runs/toolscale.jsonl, capture/lab/bench/runs/cost-ledger.jsonl, capture/lab/bench/kit/toolscale.py, capture/lab/bench/kit/run.py, capture/lab/bench/kit/harnesses.py; libs/langchain_v1/langchain/agents/middleware/tool_selection.py at langchain==1.5.0; libs/partners/ollama/langchain_ollama/chat_models.py at langchain-ollama 1.1.0; libs/partners/anthropic/langchain_anthropic/chat_models.py at langchain-anthropic 1.7.10.
