# 成本：框架与纯 SDK 循环对比

> 相比纯循环，`create_agent` 每次模型调用只增加约 5 ms 且不增加任何 token，而 Deep Agents、冗长的纯消息线程和故障的追踪端点代价要高得多。

你们团队手里已经有一套基于 `openai` 客户端、跑得很好的纯循环代码。有人在决定迁移之前问：换成 LangChain 要付出多少成本。答案拆成好几部分：单次调用耗时、token 数、请求字节数、导入耗时、磁盘占用、检查点和追踪。

读完本节后，你能说清技术栈每一层会给一次运行增加多少开销，并决定把预算花在哪里。

## 成本总表 {#s-cost-the-framework-against-a-plain-sdk-loop-the-cost-sheet}

**我们实测了**下表中的每一行，每行都在一台机器上完成，并注明了机器型号与次数。Mac 是一台 10 核、64 GiB 内存的 Apple M1 Max，与其它工作共享。x86 服务器虚拟机有 32 vCPU 和 48 GiB 内存。两台机器不同，因此只在同一行内部比较，切勿跨行对比。

| 成本项 | 纯循环 | LangChain | 机器与次数 | 所在章节 |
|---|---|---|---|---|
| 包含三次 Qwen3 4B 调用的单次运行中的模型外耗时 | 25.1 ms（占运行的 1.3%） | `create_agent` 为 37.6 ms（2.3%），同轮多 15.6 ms | Mac，各 40 次运行 | 本节 |
| 该次运行中三次 Qwen3 4B 调用的 prompt token | 261、300、340 | 相同 | Mac，各 40 次运行 | 本节 |
| 该次运行中三次 Qwen3 4B 调用的请求字节数 | 679、936、1,199 | 696、948、1,206 | Mac，各 40 次运行 | 本节 |
| Qwen3 8B 单词回答的 prompt token | 28 | `create_agent` 为 28，`create_deep_agent` 为 2,279 | Mac，各 3 次运行 | [7.4](#s-deep-agents-0-7) |
| 已有字节码时的导入耗时 | `openai` 为 0.329 s | `create_agent` 加 `ChatOpenAI` 为 0.831 s | Mac，各 10 次运行 | [3.1](#s-install-and-the-package-map) |
| 安装体积 | 14 个包，26,356 KiB | 44 个包，54,312 KiB | Mac，各安装一次 | [3.1](#s-install-and-the-package-map) |
| `PostgresSaver` 单次检查点写入，5,000 步中最后 10 步的中位数 | 无 | 普通列表 148.65 ms，`DeltaChannel` 为 1.13 ms | x86 服务器虚拟机，一次运行 | [5.5](#s-context-engineering-and-summarization) |
| 开启追踪对接本地记录器时，单次 Qwen3 4B agent 运行的模型外耗时 | 无 | 26.3 ms，对比关闭追踪时的 17.7 ms，占运行的 0.5% | Mac，各 60 次交替运行 | [7.6](#s-langsmith-tracing) |
| 单个中间件钩子每次执行的耗时 | 无 | 节点钩子 183 到 190 µs，包装钩子 45 到 50 µs，占真实 Qwen3 4B 运行的 0.2% 到 0.5% | 负载 14 到 25 的 x86 服务器虚拟机，每格 20 次运行 | 本节 |

本节其余部分给出前三行和最后一行的完整实验记录，这些数据没有在其他章节展开。[第 9.7 节](#s-workers-the-advisory-lock-and-cost)按实测 token 给整段客服对话算了账：在 Claude Haiku 5.5 上每 1,000 段对话花费 $0.61。

## 单次运行耗时 {#s-cost-the-framework-against-a-plain-sdk-loop-time-per-run}

这次记录的任务是一个需要先后调用 `add` 和 `multiply` 两个工具、经历三次模型调用的问题。八个程序在 Ollama 上的 Qwen3 4B 上跑了同一任务，五个走 `/v1` 路径，三个走原生路径。由代理记录每次模型调用的耗时。每次运行都得到了正确答案，而且每个程序都以相同参数调用了相同的工具。

**模型外耗时（Time outside the model）：** 一次运行的墙钟时间减去代理端测得的模型调用时间。它也包含 HTTP 客户端和代理转发的开销，因此纯循环同样有一部分模型外耗时。

- **纯 `openai` 循环**：使用 `openai` 客户端、一个消息列表，以及遍历工具调用的循环。
- **`ChatOpenAI.bind_tools` 循环**：同样的循环，只是把客户端换成了 `langchain-openai` 的模型。
- **`create_agent`**：搭配 `ChatOpenAI` 与两个工具的 agent。
- **带 `InMemorySaver` 的 `create_agent`**：同一个 agent，加上 checkpointer 和线程。
- **手写 `StateGraph`**：一个模型节点、一个 `ToolNode` 和 `tools_condition`，也就是手写出来的与 `create_agent` 等价的图。
- **原生程序**：纯 `ollama` 循环、搭配 `ChatOllama` 的 `create_agent`，以及搭配 `ChatOllama` 的手写 `StateGraph`，三者都走 `/api/chat`。

```figure
id: fig-8-3
kind: chart
title: 包含三次 Qwen3 4B 调用的单次运行中的模型外耗时
claim: 在一次耗时 1.8 s 的真实运行中，`create_agent` 的模型外耗时为 37.6 ms，纯 `openai` 循环为 25.1 ms，手写 `StateGraph` 为 36.7 ms.
caption: 每个点代表 Mac 上的一次运行，每个程序在打乱顺序的轮次中运行 40 次，黑线为中位数。 From capture/lab/summary/overhead-mac-real.json.
```

**我们实测了** Mac 上每个程序在 2 轮预热之后按 40 轮打乱顺序跑出的 40 次运行。[图](#fig-8-3)展示了每一次运行。每次运行都在 `add(2, 3)` 和 `multiply(5, 4)` 之后给出了 20。纯循环的模型外耗时中位数是 25.1 ms，`bind_tools` 循环是 29.3 ms。`create_agent` 是 37.6 ms，加 `InMemorySaver` 仍是 37.6 ms，手写 `StateGraph` 是 36.7 ms。在同一轮里与纯循环对比，它们分别多花了 6.6、15.6、12.2 和 11.5 ms。

在原生路径上，纯 `ollama` 循环的模型外耗时是 11.7 ms。搭配 `ChatOllama` 的 `create_agent` 是 29.0 ms（多 13.0 ms），手写 `StateGraph` 是 22.2 ms（多 7.8 ms）。

折合到每次模型调用，agent 层增加约 4 到 5 ms，其中 CPU 时间约 3 ms。在 `/v1` 路径上，一次 1.7 到 2.0 s 的运行中，模型外耗时占 1.3% 到 2.3%。受机器上其他负载影响，单次运行的模型耗时在 1.2 s 到 3.7 s 之间波动。所以应该比较模型外耗时，而不是墙钟时间。

## Token 与请求字节数 {#s-cost-the-framework-against-a-plain-sdk-loop-tokens-and-request-bytes}

框架可能会带来额外 token：自带系统提示词、额外的工具字段或者 schema。`create_agent` 一个也没加。**我们实测了** Mac 上每个程序跑 40 次时 Ollama 为每次调用返回的用量，同时用代理记下了每次请求。每个程序的每次运行都发出完全相同的三次调用：

| 调用次序 | 纯循环：字节数、prompt token、completion token | `create_agent`：字节数、prompt token、completion token |
|---|---|---|
| 1 | 679、261、25 | 696、261、25 |
| 2 | 936、300、25 | 948、300、25 |
| 3 | 1,199、340、3 | 1,206、340、3 |

逐次调用来看，两个程序的 token 数完全一致。`create_agent` 的请求体每次只长出 7 到 17 字节。

**我们捕获了**代理端两个程序的原始请求体，各 5 次运行，并逐次调用进行了比对。差异里的每一个字节都记在这份明细中：

```listing
title: `create_agent` 给每次请求增加的字节
source: capture/lab/last-two-mac/03-request-body-diff.txt
lang: text
note: 截断至每次请求的字节明细。其余字节只是顺序不同的相同键值对。
---
### request 1: a_plain_openai (679 B) vs c_create_agent (696 B), round 1, raw bodies as sent
…
  +15 B  "stream":false added
  +2 B  "temperature":0 -> "temperature":0.0
  ledger sum +17 B; measured +17 B
### request 2: a_plain_openai (936 B) vs c_create_agent (948 B), round 1, raw bodies as sent
…
  +15 B  "stream":false added
  +2 B  "temperature":0 -> "temperature":0.0
  +2 B  assistant turn 1: "content":"" -> "content":null
  +3 B  assistant turn 1: arguments {"a":2,"b":3} -> {"a": 2, "b": 3}
  -10 B  assistant turn 1: "index":0 dropped
  ledger sum +12 B; measured +12 B
### request 3: a_plain_openai (1199 B) vs c_create_agent (1206 B), round 1, raw bodies as sent
…
  +2 B  assistant turn 2: "content":"" -> "content":null
  +3 B  assistant turn 2: arguments {"a":5,"b":4} -> {"a": 5, "b": 4}
  -10 B  assistant turn 2: "index":0 dropped
  ledger sum +7 B; measured +7 B
```

`ChatOpenAI` 额外写入 `"stream": false` 并把温度写成浮点数，每次调用固定多 17 字节。对于历史里之前的每次工具调用，纯循环直接回传了 Ollama 的空字符串，而它发的是 `"content": null`。它还重新序列化了带空格的参数，并省去了纯循环从 `model_dump()` 复制来的 `"index": 0`。这样每轮反而少 5 字节。工具 schema 在 JSON 语义上等价，只是字节顺序不同：`create_agent` 把 `"type": "object"` 写在 `"required"` 后面，并在每条消息里把 `"content"` 写在 `"role"` 前面。

请求头只有两个字段不同。LangChain 程序会发送 `x-stainless-raw-response: true`，因为 `ChatOpenAI` 通过 `with_raw_response` 调用客户端 {{code libs/partners/openai/langchain_openai/chat_models/base.py}}。在记录的请求里它们也没有发送纯循环发送的 `x-stainless-read-timeout`。

Deep Agents 框架套壳是唯一的例外。在 Qwen3 8B 上，`create_deep_agent` 每次调用比纯循环多发 2,075 到 2,251 个 prompt token。这相当于单词回答的 81.4 倍、两次工具调用的 10.0 倍、文件任务的 9.1 倍。[第 7.4 节](#s-deep-agents-0-7)和[图](#fig-7-4)展示了每次调用的具体数字。只有真的需要它的规划、文件工具或子 agent 时，才值得支付这些 token。

[第 1.2 节](#s-do-you-need-langchain)的任务套件在更大规模上给出了相同的画面。深度 agent 发送的 prompt token 是纯循环的 3.6 到 4.3 倍。在 Claude Haiku 5.5 上，这意味着每次调用多出约 3,570 个 token。Prompt caching 会明显改变账单。在 Claude 上开启缓存后，深度 agent 的费用是纯循环的 1.16 到 1.24 倍，而按无缓存牌价计算则是 3.10 到 3.14 倍。

## 导入耗时与磁盘占用 {#s-cost-the-framework-against-a-plain-sdk-loop-imports-and-disk}

对于 CLI 工具、测试运行和无服务器处理函数，进程启动成本很关键。[第 3.1 节](#s-install-and-the-package-map)和[图](#fig-3-1b)给出了导入耗时。在字节码已经落盘的情况下，导入 `create_agent` 和 `ChatOpenAI` 的中位耗时是 0.831 s，而 `import openai` 是 0.329 s。没有字节码的首次启动分别是 2.64 s 对比 1.064 s。安装体积大约是两倍：54,312 KiB 对比 26,356 KiB。

## 检查点 {#s-cost-the-framework-against-a-plain-sdk-loop-checkpoints}

除非通道只保存变更量，否则 checkpointer 每一步都会写入完整状态。[第 5.5 节](#s-context-engineering-and-summarization)和[图](#fig-5-5b)给出了实测记录。在 `PostgresSaver` 上使用普通消息列表时，10 步时最后 10 次写入的中位数是 2.88 ms。到 5,000 步时涨到了 148.65 ms。

一条 5,000 步的线程占用了 7,289 MB。改用 `DeltaChannel` 且每 100 步做一次快照后，单次写入稳定在 1.1 ms 附近，整条线程只占 81 MB。要对长线程做摘要，并实测自己业务线程的步数。

## 追踪 {#s-cost-the-framework-against-a-plain-sdk-loop-tracing}

追踪既有单次运行开销，也有退出时的等待开销。[第 7.6 节](#s-langsmith-tracing)和[图](#fig-7-6)展示了两者。对接立刻响应的本地记录器时，追踪给一次 1.6 s 的 Qwen3 4B agent 运行增加了 7.4 ms。在七个进程里有六个，首次开启追踪的运行在模型外耗时 83 到 243 ms。故障的端点会把进程退出拖住 10 到 17 s，而挂起不回的端点会让进程一直不退出。

[第 9.4 节](#s-opentelemetry-spans-with-langsmith-off)展示了如何用自己的 OpenTelemetry span 追踪服务。只要 `LANGSMITH_TRACING` 为 false 或未设置，记录器就不会收到任何请求。

## 中间件钩子 {#s-cost-the-framework-against-a-plain-sdk-loop-middleware-hooks}

每个中间件钩子要么在图里多加一个节点，要么在调用外多套一层包装，如[第 4.5 节](#s-middleware-hooks-and-their-order)所示。节点钩子（如 `before_model`）每次触发都会在循环中多走一步。包装钩子（如 `wrap_model_call`）只多一次函数调用，不增加节点。

**我们实测了** x86 服务器虚拟机上搭配 Ollama Qwen3 4B 时的钩子开销。框架耗时定义为墙钟时间减去模型调用内部耗时。一次包含两次模型调用和一次工具调用的运行总耗时 2.61 s，其中框架占 5.88 ms。每个测试格配置 1、10 或 20 个空操作中间件，按打乱轮次各计测 20 次。每次运行都给出正确答案。单次钩子调用的成本取中位耗时随中间件数量变化的斜率，再除以单次运行中该钩子的调用次数。

| 钩子 | 单次运行调用次数 | 每次调用成本 | 20 个中间件时的框架耗时 | 20 个中间件时的图节点数 |
|---|---|---|---|---|
| `before_model` | 2 | 183 µs | 13.2 ms | 24 |
| `after_model` | 2 | 190 µs | 13.5 ms | 24 |
| `before_agent` | 1 | 187 µs | 9.6 ms | 24 |
| `wrap_model_call` | 2 | 45 µs | 7.7 ms | 4 |
| `wrap_tool_call` | 1 | 50 µs | 6.9 ms | 4 |

无中间件时框架耗时占比 0.2%，加到 20 个节点钩子后为 0.5%。由于 Ollama 吃满了所有核心，机器平均负载在 14 到 25 之间。因此应重点看占比以及节点钩子与包装钩子的比值，而不是纠结绝对微秒数。

**我们实测了**同一台 x86 服务器虚拟机上搭配 Qwen3 4B 的九种内置中间件配置，每格 20 次运行。其中七组各放一个中间件，一组放五个 `PIIMiddleware` 实例，还有一组放五个中间件组成的栈。它们在运行中都没有触发动作：无重试、未触达上限、无摘要、无中断。

| 配置的中间件 | 单次运行增加耗时 | 图节点数 |
|---|---|---|
| `ToolRetryMiddleware()` | 0.14 ms | 4 |
| `ModelRetryMiddleware()` | 0.15 ms | 4 |
| `SummarizationMiddleware`（带永不触发的阈值） | 0.36 ms | 5 |
| `ToolCallLimitMiddleware(run_limit=1000)` | 0.75 ms | 5 |
| `HumanInTheLoopMiddleware`（对本次执行的工具不触发中断） | 0.86 ms | 5 |
| `ModelCallLimitMiddleware(run_limit=1000)` | 1.30 ms | 6 |
| `PIIMiddleware("email", strategy="redact")` | 1.36 ms | 6 |
| 五个 `PIIMiddleware` 实例，每种类型一个 | 4.77 ms | 14 |
| 包含摘要、PII、模型调用上限、工具重试和审核的五层栈 | 3.39 ms | 10 |

耗时直接跟着节点数走。两类重试中间件只做调用包装，增量不到 0.2 ms；每个会新增节点的中间件增加 0.4 到 1.4 ms。五个 PII 实例给一次 2.64 s 的 Qwen3 4B 运行增加了 4.8 ms，占 0.4%。因此按功能需求选择中间件即可，但不要把节点钩子放进要执行数千次高速调用的循环里。

```takeaways
- 为 `create_agent` 的模型外开销按每次模型调用约 5 ms 估算预算，在本地模型运行中占比不到 3%。
- `create_agent` 产生的 prompt token 与纯循环完全相同。
- 仅在确实需要 Deep Agents 的内置工具时选用它，并开启 prompt caching，因为每次调用会多携带数千个 token。
- 当线程步数可能达到数千步时，使用 `DeltaChannel` 或摘要机制。
- 在 CLI 工具或短生命周期处理函数中，务必把导入耗时计入预算。
- 开启追踪的进程退出前，先调用 `wait_for_all_tracers()`。
- 如果中间件要在高频循环的每次调用上执行，优先使用包装钩子而非节点钩子。
```

Sources: capture/lab/summary/overhead-mac-real.json, capture/lab/T01-overhead-mac-real/01-runs.jsonl, capture/lab/T01-overhead-mac-real/t01_real.py, capture/lab/T01-overhead-mac-real/mr_common.py, capture/lab/last-two-mac/02-request-bodies.jsonl, capture/lab/last-two-mac/03-request-body-diff.txt, capture/lab/last-two-mac/lt2_body_diff.py, capture/lab/last-two-mac/lt2_diff.py, capture/lab/last-two-mac/lt_common.py; capture/lab/bench/summary-mac.json, capture/lab/bench/runs/main.jsonl, capture/lab/bench/runs/cost-ledger.jsonl; capture/lab/summary/import-times-mac.json, capture/lab/summary/install-size-mac.json, capture/lab/summary/tokens-mac.json, capture/lab/summary/checkpoint-cost-x86.json, capture/lab/summary/tracing-mac-real.json; capture/lab/summary/middleware-x86.json, capture/lab/T11-middleware-cost-x86/01-cost.jsonl, capture/lab/T11-middleware-cost-x86/t11_real.py; capture/lab/summary/middleware-mac.json; libs/partners/openai/langchain_openai/chat_models/base.py at langchain-openai 1.8.0.
