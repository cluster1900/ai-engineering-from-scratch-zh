# 你真的需要 LangChain 吗？同一套任务上对比四套 harness

> 三套 harness 在 60 个本地任务中的 60 个上给出完全相同的运行，Claude 通过了它跑过的全部任务，只有深度智能体在小型本地模型上丢掉了任务。

你围绕提供方 SDK 写了一个大约 40 行的工具调用循环，跑得挺稳。一位同事想迁移到 `create_agent`，另一位想换用 Deep Agents。两人都说智能体会变得更强，但谁都拿不出数字，因为没人把同一批任务放到每个方案上跑一遍。

我们跑了。读完本节后，你能说清一套 harness 会改变智能体运行中的哪些方面、又不会改变哪些方面。你也能依据实测的通过率、耗时、token 数与费用，在纯循环、`create_agent`、手写 `StateGraph` 与 Deep Agents 之间做出选择。

## 我们的立场 {#s-do-you-need-langchain-the-position}

- **决定质量的是模型，而不是 harness。**在两款模型上，纯循环、`create_agent` 与手写 `StateGraph` 在所有共同运行的任务中给出了完全相同的结果。
- **前沿模型不在乎跑在哪套 harness 上。**Claude Haiku 5.5 在纯循环下通过了 99 个任务中的 99 个，在深度智能体下同样通过了 99 个。
- **小型本地模型会在乎，而拖累它的是 Deep Agents。**Qwen3 4B 在纯循环下通过 70 / 99，换成深度智能体后掉到了 55 / 99。
- **框架耗时在模型耗时面前只是噪声。**跨越所有模型与 harness，其中位数为每任务 5 到 91 ms。第一张图仅展示了 Qwen3 4B 和 Haiku，其中位数在 6 到 67 ms 之间。在每个组合中，框架耗时都不到总任务耗时的 1.7%。
- **为了模型之外的能力去选 harness。**持久化、流式输出、审批与规划工具才是理由，回答质量不是。

## 任务套件：99 个任务，以及读取状态的检查器 {#s-do-you-need-langchain-the-suite-99-tasks-and-checkers-that-read-state}

**任务套件：**基准评测套件中的 99 个任务，分为 5 个类别，其中四个类别各 20 个，一个类别 19 个。每个任务给智能体配一组工具以及一轮或多轮用户输入，随后由检查器读取工具修改后的状态。

| 类别 | 任务数 | 智能体获得的工具 | 检查器读取的内容 |
|---|---|---|---|
| `chain` | 20 | 商品查询、汇率查询、运费查询、单位换算、计算器、`submit_answer` | 是否用正确商品做了查询，以及提交的数值 |
| `sql` | 19 | 列出数据表、查看表结构、只读 `SELECT`、计算器、`submit_answer` | 是否调用了查询工具、数据库哈希是否未被篡改，以及最终答案 |
| `retrieval` | 20 | 在 26 份本地文档中做关键词检索、读取单份文档、`submit_answer` | 是否打开了支撑答案的文档，以及最终答案 |
| `files` | 20 | 在任务目录中列出、读取、写入、重命名与删除文件 | 运行结束后目录中每个文件的逐字节内容 |
| `multiturn` | 20 | 支持 set、get、delete 与 list 的笔记存储、计算器、汇率查询 | 最后一轮结束后存储中的每个键值对，以及要求作答时的答案 |

全部任务由固定数据生成：一份 12 件商品的目录、一个含 240 笔订单的 SQLite 商店数据库，以及一组原创文档。校验脚本确认按正确顺序调用工具可通过全部任务，而不调用任何工具的智能体会全部失败。

本手册所有表格都剔除了 1 个任务 `sql19`。它询问哪个分类的商品最多，但有两个分类各有 5 件商品，检查器却只接受其中一个，导致正确答案也可能判错。

如果检查器只读最终回复文本，就会把做错事的运行误判为通过。在任务 `multi13` 中，用户分三轮给出三个数字，要求将它们的和乘以 3 存入笔记。Qwen3 8B 声称自己已经保存了结果：

```listing
title: 一次声称已保存结果的运行及其后的存储状态
source: capture/lab/bench/runs/main.jsonl
lang: json
note: Qwen3 8B 搭配纯循环的一条记录，截留了结果、工具调用序列、最终文本与存储状态。预期值为 150。
---
{"run_id": "724bfc7f", "tag": "main", "ts": "2026-11-14T22:54:10", "task_id": "multi13", "family": "multiturn", "harness": "plain", "model": "qwen3:8b", …"passed": false, …"checks": {"kv_state": false}, "category": "wrong_final_state", …"tool_seq": ["kv_set"], "final_text": "The result has been saved under the key 'result' in your notes.", …"final_state": {"result": "129"}}
```

17、25 与 8 的和是 50，乘以 3 应为 150，模型却存了 129。它的回复对「已保存」这件事没说谎，错的是存进去的数值，只有检查存储状态才能发现。

**通过（pass）：**运行结束时任务的所有检查项全部满足。当 `submit_answer` 收到正确值时计为回答正确；当最终回复文本包含正确值且没有把工具调用直接写成纯文本时，也计为通过。

**严格通过（strict pass）：**在通过的基础上，答案还必须经由 `submit_answer` 提交。Qwen3 4B 搭配纯循环在 99 个任务中通过了 70 个，严格通过只有 20 个，因为它经常把正确数字写在回复里却不调用提交工具。Claude Haiku 5.5 每次都调用了该工具。

## 四套 harness，同一条提示词 {#s-do-you-need-langchain-four-harnesses-one-prompt}

每套 harness 拿到相同的系统提示词、相同的工具集，且每轮用户输入最多允许 10 次模型调用。

- **纯循环：**我们基于 `bind_tools` 手写的循环。它调用模型、执行每个工具调用、追加 `ToolMessage`，在模型不再请求工具时结束。套件中仅占 27 行代码。
- **`create_agent`：**`langchain` 1.5.0 提供的智能体，搭配 `InMemorySaver`。
- **手写 `StateGraph`：**使用 `langgraph` 1.2.22 的模型节点、`ToolNode`、`tools_condition` 与 `InMemorySaver`，本质上是手写版的 `create_agent` 内部图。
- **深度智能体：**`deepagents` 0.7.38 的 `create_deep_agent`，使用默认后端并挂载我们的任务工具。它额外注入了文件工具、`task` 工具及其整套中间件栈，详见[第 7.4 节](#s-deep-agents-0-7)。

本地模型运行在 Ollama 上，固定为 temperature 0、seed 42。这两款 Claude 模型不接受 temperature 参数，因此套件不传该参数，每个任务运行一次。在 Claude 上，纯循环为系统提示词启用了提示词缓存标记，深度智能体则自带缓存中间件。

## 实测结果 {#s-do-you-need-langchain-results}

**我们实测**了表中的每一行，均在那台 Mac 上完成。本地模型运行在 Mac 的 Ollama 上，Claude 则从同一台 Mac 通过 Anthropic API 调用。Qwen3 4B、Qwen3 8B 与 Claude Haiku 5.5 跑完了全部 99 个任务。其余模型跑了 30 个任务的分层子集（每类各 6 个）。每个单元格为每任务 1 次运行，区间为 95% 威尔逊置信区间。

```figure
id: fig-1-2
kind: chart
title: 每个模型与 harness 在所有任务上的通过情况
claim: 纯循环、create_agent 与 StateGraph 的结果逐个任务完全一致，Claude 在两套 harness 下全数通过，只有深度智能体在本地模型上丢掉了任务.
caption: 每一列代表一个任务并按类别分组，每一行代表一个模型与 harness 组合。实心方块表示通过（颜色对应 harness 所属层），玫瑰红方块表示失败。只跑 30 任务子集的行在其余列留空。 From capture/lab/bench/summary-mac.json.
```

| 模型 | 任务数 | 纯循环 | `create_agent` | `StateGraph` | 深度智能体 |
|---|---|---|---|---|---|
| Claude Haiku 5.5 | 99 | 99（0.96 至 1.00） | 未运行 | 未运行 | 99（0.96 至 1.00） |
| Qwen3 8B | 99 | 74（0.65 至 0.82） | 未运行 | 未运行 | 58（0.49 至 0.68） |
| Qwen3 4B | 99 | 70（0.61 至 0.79） | 未运行 | 未运行 | 55（0.46 至 0.65） |
| Claude Sonnet 5.5 | 30 | 30（0.89 至 1.00） | 未运行 | 未运行 | 30（0.89 至 1.00） |
| gpt-oss 20B | 30 | 28（0.79 至 0.98） | 未运行 | 未运行 | 24（0.63 至 0.91） |
| Qwen3 14B | 30 | 26（0.70 至 0.95） | 未运行 | 未运行 | 24（0.63 至 0.91） |
| Qwen3 4B | 30 | 23（0.59 至 0.88） | 23 | 23 | 13（0.27 至 0.61） |
| Qwen3 8B | 30 | 18（0.42 至 0.75） | 18 | 18 | 16（0.36 至 0.70） |
| Qwen3 30B-A3B（开启思考） | 30 | 15（0.33 至 0.67） | 未运行 | 未运行 | 15（0.33 至 0.67） |

### 三套 harness，同一组请求 {#s-do-you-need-langchain-three-harnesses-one-set-of-requests}

在 Qwen3 4B 和 Qwen3 8B 上，纯循环、`create_agent` 与 `StateGraph` 各自在 30 个任务中的 30 个上给出了完全相同的通过结果，而且最终文本、工具调用序列与 token 计数也完全相同。套件为其中 42 组任务对保留了每次调用的提示词 token 数，全部 198 次调用一一吻合。

在贪心解码下，完全相同的输出意味着模型收到了完全相同的请求。这说明 `create_agent` 和 LangGraph 没有偷偷注入隐藏提示词，没有追加额外工具，也没有打乱消息顺序。[第 8.3 节](#s-cost-the-framework-against-a-plain-sdk-loop)通过代理抓包同样测出了完全一致的提示词 token 数。

### Deep Agents：在 Claude 上持平，在小型模型上变差 {#s-do-you-need-langchain-deep-agents-equal-on-claude-worse-on-small-models}

在 Claude Haiku 5.5 上，纯循环与深度智能体在 99 / 99 个任务上结果一致。在 Claude Sonnet 5.5 上，两者在 30 / 30 个任务上一致。这套任务在这里区分不出两者差距，因为两边都拿了满分。

在 Qwen3 4B 上，两者只在 99 个任务中的 42 个上结果一致：纯循环独自通过 36 个，深度智能体独自通过 21 个。在 Qwen3 8B 上，两者一致 73 个，各自独自通过 21 个与 5 个。几乎所有失分都集中在两类任务上：

| 任务类别 | Qwen3 4B 纯循环 | Qwen3 4B 深度智能体 | Qwen3 8B 纯循环 | Qwen3 8B 深度智能体 |
|---|---|---|---|---|
| `files` | 16 / 20 | 2 / 20 | 17 / 20 | 5 / 20 |
| `retrieval` | 15 / 20 | 7 / 20 | 13 / 20 | 6 / 20 |
| 其余 59 个任务 | 39 | 46 | 44 | 47 |

文件类任务的失分源于 Deep Agents 的默认后端：它的内置文件工具写入的是智能体状态，而不是磁盘。[第 7.4 节](#s-deep-agents-0-7)逐一剖析了这些运行。在检索类任务中，4B 深度智能体在 20 个问题里有 6 个没有调用任何工具就直接声称自己无权访问数据，而纯循环一次也没有这样。在其余 59 个任务上，深度智能体反而通过更多：Qwen3 4B 上为 46 对 39，Qwen3 8B 上为 47 对 44。

### 另外三项设置与 Claude Agent SDK {#s-do-you-need-langchain-three-more-settings-and-the-claude-agent-sdk}

首轮基准评测后我们又测试了更多变体，详见[第 7.4 节](#s-deep-agents-0-7)。启用 harness profile 隐藏内置文件工具后，深度智能体在 Qwen3 4B 上仍停留在 55 / 99，在 Qwen3 8B 上则从 58 提升到 63，而纯循环分别是 70 和 74。

`langchain-quickjs` 的 `eval` 工具在四款模型上都未带来提升。[第 4.6 节](#s-the-built-in-middleware)另行实测了一款评分中间件。

**我们实测**了 Claude Agent SDK 0.2.182（内置 Claude Code CLI 2.1.325）与深度智能体在 30 任务子集上的对比。两者都在那台 Mac 上调用 Claude Haiku 5.5，配同样的五个任务工具，每任务跑 1 次。SDK 通过进程内 MCP 服务器接入工具。[图 1.2c](#fig-1-2c)对比了两者表现。

```figure
id: fig-1-2c
kind: chart
title: Claude Agent SDK 与 Deep Agents 在同一批 30 个任务上的表现
claim: 两套 harness 在 Haiku 上都通过了 30 / 30 个任务，而 SDK 单任务读取 9.3k 输入 token，深度智能体则为 23.7k.
caption: 顶部各行列出这 30 个任务的通过数、模型调用中位数、输入 token 中位数以及费用（美元）。下方每个圆点代表一个任务。所有计数均按各 harness 自身上报值统计。 From capture/lab/summary/multiagent-mac.json.
```

两套 harness 在 30 / 30 个任务上结果相同，这套任务无法在质量上给它们分出高下。按各自上报的费用计算，跑完这 30 个任务时深度智能体花费 $0.0168，SDK 花费 $0.0139。

### 决定分数的是模型 {#s-do-you-need-langchain-the-model-sets-the-score}

在 30 任务子集搭配纯循环的条件下，五款本地模型的通过数从 15 到 28 不等，两款 Claude 模型均为 30。而在同一个模型上，三套普通 harness 带来的分数变化是 0。投入精力时，先选好模型，再挑 harness。

单看参数量并不能直接决定本地模型排名。Qwen3 4B Instruct 在子集上通过 23 个，Qwen3 8B 通过 18 个，但在全部 99 个任务上两者分别为 70 和 74，置信区间相互重叠。开启思考模式的 Qwen3 30B-A3B 在纯循环失败的 15 个任务中，有 10 个是把工具调用直接写成了纯文本。

## 耗时与 token {#s-do-you-need-langchain-time-and-tokens}

**框架耗时：**任务的总墙钟耗时减去模型调用耗时和工具函数耗时后的余量，涵盖循环调度、图执行、检查点器与中间件开销。

**我们实测**了每个任务的框架耗时，均在那台 Mac 上完成。[图 1.2b](#fig-1-2b)展示了每个任务的分布。

```figure
id: fig-1-2b
kind: chart
title: 模型之外的框架耗时与深度智能体的提示词 token 倍率
claim: 框架耗时中位数为每任务 6 到 67 ms，而模型耗时以秒计，同时深度智能体发送的提示词 token 是纯循环的 3.6 到 4.3 倍.
caption: 左图每个圆点代表一个任务（对数坐标），黑线为中位数。右图每个圆点代表一个任务中深度智能体与纯循环提示词 token 数之比，黑线为总和之比。 From capture/lab/bench/summary-mac.json.
```

在 Qwen3 4B 的 30 任务子集上，框架耗时中位数分别为纯循环 6.2 ms、`create_agent` 22.5 ms、`StateGraph` 18.5 ms、深度智能体 55.2 ms，而纯循环的模型耗时高达每任务 9.7 s。在 Claude Haiku 5.5 的 99 个任务上，纯循环中位数为 8.4 ms，深度智能体为 66.5 ms，对应的模型耗时为 5.0 s。

按占总墙钟耗时的比例算，所有本地模型组合中框架占比都不到 0.5%。在 Claude 上，由于托管模型响应更快，纯循环占 0.24%，深度智能体占 1.43%。在 Claude Sonnet 5.5 上深度智能体中位数为 90.8 ms。按 Haiku 累计 498 次模型调用折算，深度智能体比纯循环每次调用仅多花约 14 ms。

但在每款模型上，深度智能体都发送了多得多的 token。统计两套 harness 共同跑过的任务，它发送的提示词 token 是纯循环的 3.6 到 4.3 倍，原因是每次调用都会携带它自带的一整套工具 schema。在 Qwen3 4B、8B、gpt-oss 与 Claude 上，它的调用次数中位数与纯循环一致：本地模型为 4 次，Claude 为 5 次。在 Qwen3 14B 上纯循环为 5 次、深度智能体为 4 次；在 30B 模型上纯循环为 3.5 次、深度智能体为 4 次。

在本地模型上，多出来的 token 直接换成了时间成本。在 Qwen3 4B 上，深度智能体的单任务中位耗时达到 22.6 s，而纯循环只有 9.1 s。

## 成本 {#s-do-you-need-langchain-cost}

**我们实测**了每次 Claude 调用的费用，依据 API 返回的用量和 2026-11-14 的官网牌价计算。Claude Haiku 5.5 的价格为每百万输入 token $0.10、每百万输出 token $0.50；Claude Sonnet 5.5 为 $2 和 $10。

| 模型与 harness | 任务数 | 实付费用 | 单任务费用 | 无缓存按牌价折算 |
|---|---|---|---|---|
| Claude Haiku 5.5，纯循环 | 99 | $0.045 | $0.00045 | $0.085 |
| Claude Haiku 5.5，深度智能体 | 99 | $0.052 | $0.00053 | $0.264 |
| Claude Sonnet 5.5，纯循环 | 30 | $0.263 | $0.0088 | $0.507 |
| Claude Sonnet 5.5，深度智能体 | 30 | $0.327 | $0.0109 | $1.591 |

提示词缓存填平了绝大部分 token 差距。深度智能体实付费用仅为纯循环的 1.16 倍（Haiku）和 1.24 倍（Sonnet）。若无缓存按牌价算，倍率会高达 3.10 倍和 3.14 倍。[第 7.4 节](#s-deep-agents-0-7)给出了逐任务的明细。

整套主基准评测的 2,589 次 API 调用共花费 $0.93。[第 9.6 节](#s-evals-that-check-state)的评测另计 64 次 Claude 调用，花费 $0.011。第二轮基准评测计 370 次调用，花费 $0.069。[第 6.7 节](#s-subgraphs-and-multi-agent-patterns)的多智能体运行计 1,518 次调用，花费 $0.150。

### 官方文档表格对模型的评测结果 {#s-do-you-need-langchain-what-the-docs-table-says-about-models}

Deep Agents 的模型文档页列出了 13 款模型在一套评测上的得分 {{docs oss/python/deepagents/models}}。我们于 2026-11-15 读取并保留了这些数字，但并未亲自运行这些模型。下表摘录了七列中的三列。

| 模型 | 综合得分 | 工具使用 | 文件操作 | 该行混用的 CI 运行数 |
|---|---|---|---|---|
| `google_genai:gemini-3.6-flash` | 0.82 | 0.90 | 1.00 | 2 |
| `openai:gpt-5.4` | 0.18 | 0.18 | 1.00 | 3 |
| `openai:gpt-5.5` | 0.80 | 0.84 | 0.92 | 2 |
| `anthropic:claude-opus-4-6` | 0.26 | 0.26 | 0.92 | 3 |
| `anthropic:claude-opus-4-7` | 0.80 | 0.82 | 1.00 | 1 |
| `baseten:moonshotai/Kimi-K2.6` | 0.79 | 0.84 | 0.92 | 1 |
| `baseten:zai-org/GLM-5` | 0.77 | 0.89 | 1.00 | 2 |
| `fireworks:accounts/fireworks/models/glm-5p1` | 0.81 | 0.87 | 1.00 | 1 |
| `fireworks:accounts/fireworks/models/minimax-m2p7` | 0.79 | 0.85 | 1.00 | 1 |
| `ollama:minimax-m2.7:cloud` | 0.73 | 0.82 | 0.92 | 2 |
| `openrouter:deepseek/deepseek-v4-flash` | 0.81 | 0.90 | 1.00 | 1 |
| `openrouter:minimax/minimax-m2.7` | 0.80 | 0.89 | 0.92 | 1 |
| `openrouter:z-ai/glm-5.1` | 0.89 | 0.89 | 0.92 | 5 |

表中没有任何一款 20B 参数及以下的本地模型，因此页面无法告诉你小模型的表现。另外，有七行的数据拼接自 2 到 5 次不同的 CI 运行。

还有七行缺少记忆（memory）得分。其中两行格外反常：`openai:gpt-5.4` 与 `anthropic:claude-opus-4-6`。它们的综合得分（0.18 与 0.26）与工具使用得分完全相等，而它们在文件操作、检索和摘要三栏的分数却高达 0.92 到 1.00。

冲突登记表将此事记为冲突 D137。请只把该页当作大型托管模型在单一评测集上的参考排名，涉及其他场景请务必跑自己的任务。

## 该选哪一个 {#s-do-you-need-langchain-which-one-to-use}

| 你的场景 | 推荐选择 | 支撑数据 |
|---|---|---|
| 单次模型调用，无工具、无状态 | 提供方 SDK | 任何 harness 都无额外价值 |
| 单进程工具循环，无需暂停、恢复或重启留存历史 | 纯循环 | 在 60 / 60 个任务上与 `create_agent` 结果、token 和文本完全一致，每任务仅耗时 6 ms |
| 需要检查点器、多种流模式、审批或中间件 | `create_agent` | 发给模型的请求与纯循环一致，每任务仅多花 12 到 16 ms，占总耗时 0.20% 到 0.25% |
| 需要分支、并行节点或子图 | 手写 `StateGraph` | 在循环形态下发出的请求与 `create_agent` 一致，每任务耗时 18.5 ms |
| 使用带提示词缓存的前沿模型，且需要文件工具与子智能体 | Deep Agents | Haiku 99 / 99、Sonnet 30 / 30，实付费用为纯循环的 1.16 到 1.24 倍 |
| 运行在 Ollama 上的本地模型 | 纯循环或 `create_agent`，切勿使用默认深度智能体 | Qwen3 4B 与 8B 在 99 个任务中少过 15 和 16 个，14B 与 20B 在 30 个任务中少过 2 到 4 个 |
| 使用前沿模型，且希望无框架直接用 Claude 工具循环 | Claude Agent SDK | Haiku 30 / 30，输入 token 中位数为 9.3k，深度智能体为 23.7k |
| 想要更高的任务通过率 | 换更强的模型 | 不同模型间得分跨度 15 到 30 / 30，而三套普通 harness 之间差距为 0 |

第 2 部分会展示 `create_agent` 用这十几毫秒为你换来了什么：超步循环、检查点与流式输出。[第 9 部分](#p-9)会把 `create_agent` 放进带审批流、Postgres 检查点器与跨度追踪的生产服务中，并在三款真实模型上运行。

## 这套任务无法告诉你的事 {#s-do-you-need-langchain-what-this-suite-cannot-tell-you}

Claude 的数据已经触顶。一套两款 Claude 模型都拿满分的任务集无法区分它们的强弱，也测不出几个百分点的 harness 差异。更难的任务集能测出来，但为了控制 API 开销我们没有另跑一套。

每个 Claude 任务都按 API 默认采样跑了 1 次。每个本地任务同样跑了 1 次，[方法说明](#s-ref-the-bench-method)解释了为什么贪心解码下跑一次就够了。这套任务测试的是 1 到 12 次模型调用的短任务（中位数为 4 次），无法反映长达数百轮的长对话线程（见[第 5.5 节](#s-context-engineering-and-summarization)），也无法反映服务在高并发负载下的表现（见[第 9.7 节](#s-workers-the-advisory-lock-and-cost)）。

```takeaways
- 为了持久化、流式输出、审批或文件能力挑选 harness，不要指望它提升回答质量。
- 验收智能体要检查工具留下的状态，切勿只看最终回复文本。
- 在更换 harness 之前，先用自己的任务在两款模型上跑一遍。
- 小型本地模型不要套用默认的深度智能体。
- 在评估 Deep Agents 的 token 成本前，先打开提示词缓存。
```

Sources: capture/lab/bench/summary-mac.json, capture/lab/bench/summarize.py, capture/lab/bench2/docs-eval-table.json, capture/lab/bench2/summary-bench2.json, capture/lab/summary/multiagent-mac.json, capture/lab/multiagent/runs/n9-sdk-haiku.jsonl, capture/lab/multiagent/runs/n9-deep-haiku.jsonl, capture/lab/bench/runs/main.jsonl, capture/lab/bench/runs/models.jsonl, capture/lab/bench/runs/cost-ledger.jsonl, capture/lab/bench/data/tasks.jsonl, capture/lab/bench/data/subset30.txt, capture/lab/bench/data/anthropic-prices.json, capture/lab/bench/kit/harnesses.py, capture/lab/bench/kit/checks.py, capture/lab/bench/kit/env.py, capture/lab/bench/kit/gen_tasks.py, capture/lab/bench/kit/oracle.py, capture/lab/bench/kit/run.py, capture/lab/bench/kit/models.py; libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0; libs/langgraph/langgraph/prebuilt at langgraph 1.2.22; libs/deepagents/deepagents/graph.py at deepagents==0.7.38; the Anthropic pricing page, read 2026-11-14; docs.langchain.com at docs commit 04d4d4a (oss/python/deepagents/models).
