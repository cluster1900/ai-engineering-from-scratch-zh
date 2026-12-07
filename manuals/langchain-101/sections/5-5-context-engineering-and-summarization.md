# 上下文工程与摘要压缩

> 线程在每一轮都会增长，导致每次模型调用越来越长、每个检查点越来越大，直到你对消息进行裁剪或摘要并以增量方式存储它们。

你的助手在第一个小时里响应飞快。在同一个线程上聊过几十轮之后，每次回复越来越慢，模型供应商的账单不断攀升，数据库的增长速度比账单还要快。程序并没有报错。只是智能体每次调用都把整条线程发给模型，检查点器每一步都把整条线程完整存下来。

读完本节后，你能决定模型收到哪些上下文、设置摘要触发条件，并预测长线程的增长趋势。

## 模型收到什么 {#s-context-engineering-and-summarization-what-the-model-receives}

**上下文工程：** 决定模型在每次调用中收到哪些内容，包括哪些消息、哪些工具和哪些指令。

**上下文窗口：** 模型在单次调用中能接受的最大 token 总数，包含输入和输出。

[第 5.2 节](#s-checkpointers-and-threads)展示了每次调用都会拿到线程里的全部消息。短期记忆文档页列出了控制消息列表长度的三种做法：裁剪列表、删除消息和生成摘要 {{docs oss/python/langchain/short-term-memory}}。每一种都必须遵守[第 3.4 节](#s-tools-toolruntime-and-tool-errors)的规则：每个工具调用必须有一条对应的 `ToolMessage`，且不能出现孤立的 `ToolMessage`。

## `trim_messages` {#s-context-engineering-and-summarization-trim-messages}

**trim_messages：** 位于 `langchain_core.messages` 中的函数，在给定 token 预算内保留列表开头或末尾的消息。它只修改传给模型的列表，不改变图状态本身。

采集套件将[第 3.3 节](#s-messages-and-content-blocks)的 5 条消息裁剪到预算为 3。这里使用 `len` 作为 token 计数器，因此每条消息计作 1 个 token：

```listing
title: `trim_messages` 保留最后三条消息
source: capture/out/02-messages.txt
lang: json
note: 用量数字已删节。
---
max_tokens=3, token_counter=len:
[
  {
    "type": "SystemMessage",
    "content": "You are terse."
  },
  {
    "type": "ToolMessage",
    "content": "5",
    "name": "add",
    "tool_call_id": "call_1",
    "status": "success"
  },
  {
    "type": "AIMessage",
    "content": "The sum is 5.",
…
]
```

结果保留了 `call_1` 的 `ToolMessage`，却丢掉了发起该调用的 AI 消息。大多数模型供应商会直接拒绝这样的请求。加上 `start_on="human"` 后，裁剪会持续丢弃消息直到遇到人类消息。由于最后两条消息里没有人类消息，最终只剩下了系统消息。裁剪时务必按完整轮次切分，并检查系统消息之后的第一条消息。

## `SummarizationMiddleware` {#s-context-engineering-and-summarization-summarizationmiddleware}

**摘要消息：** `SummarizationMiddleware` 用来替代旧消息的人类消息。它以 `Here is a summary of the conversation to date:` 开头，并带有 `lc_source` 值 `summarization`。

`SummarizationMiddleware` 在触发条件满足时调用第二个模型对旧消息生成摘要，同时保留最新的几条消息。采集套件设置 `trigger=("messages", 6)` 和 `keep=("messages", 2)`，然后发送了 7 条消息：

```listing
title: 摘要之后的状态
source: capture/out/10-mw-summarization.txt
lang: json
note: 摘要在第一节之后截断。最后两条消息的 id 已删节。
---
  {
    "type": "HumanMessage",
    "content": "Here is a summary of the conversation to date:\n\n## SESSION INTENT  \nCalculate the sum of two numbers provided by the user.…",
    "id": "<uuid-1>",
    "additional_kwargs": {
      "lc_source": "summarization"
    }
  },
  {
    "type": "AIMessage",
    "content": "The sum is 9.",
…
  {
    "type": "HumanMessage",
    "content": "Now 1 + 1?",
```

随后智能体模型收到了三条消息：摘要、上一次回答以及新问题。它以 1 和 1 调用了 `add`，并回答了 `The sum is 2.`。

摘要本身也是模型输出，因此可能出错。摘要模型只看到了前 5 条旧消息，便写下 4 + 5 没有得到回答，还编造了一个从未执行过的 `add` 调用。答案 `The sum is 9.` 其实在被保留的那两条消息里，摘要模型看不到。由于该中间件直接替换了状态中的消息，后续轮次都会从这份摘要继续。

如果不设置 `trigger`，该中间件永远不会执行摘要。内置中间件文档页也说明了这一点 {{docs oss/python/langchain/middleware/built-in}}。采集套件测试中模型收到了全部 7 条消息。务必设置触发条件。`keep` 默认为 `("messages", 20)`。第 4 部分介绍了 `ContextEditingMiddleware`，它通过清除旧工具结果而非生成摘要来缩减上下文。

## 真实模型上的长线程 {#s-context-engineering-and-summarization-a-long-thread-on-a-real-model}

**我们实测了**长线程场景：在 32 vCPU、48 GiB 内存的 x86 服务器虚拟机上，使用 `create_agent`、PostgreSQL 16.15 上的 `PostgresSaver` 和默认持久性模式。模型是 CPU 上通过 Ollama 运行的 Qwen3 4B，temperature 0，seed 42，上下文长度为 8192 token。摘要模型使用同一个模型。

每种方案在单条线程上运行一轮 200 轮对话。第 1 到第 5 轮给出五个事实，其余轮次循环执行纯文本回答、单次加法调用和两次并行加法调用。每隔 25 轮，在线程的一个分叉上运行五个针对这些事实的回忆问题，以免探针进入主线程历史。脚本为每种方案分配约 70 分钟时长。

| 方案 | 摘要次数 | 无摘要 / 含摘要调用的单轮 p50 | 最大提示词 | 加法轮次正确数 | 5 个事实的回忆结果 | 线程存储体积 |
|---|---|---|---|---|---|---|
| 无摘要 | 0 | 7.4 s，第 88 轮起升至 308 到 621 s | 8,191 token，填满整个上下文 | 59 次中 59 次 | 到第 75 轮为 5/5，第 94 轮后 4 题中 0 题答对，第 5 题返回 HTTP 400 | 第 90 轮时为 20.52 MB |
| `("messages", 60)`，保留 7 条 | 13 | 5.5 s / 55.2 s | 2,146 token | 130 次中 126 次 | 全部 8 次探针均为 5/5 | 第 200 轮时为 12.42 MB |
| `("tokens", 6000)`，保留 1,500 token | 4 | 7.5 s / 108.4 s | 5,985 token | 130 次中 130 次 | 到第 50 轮为 5/5，第 75 轮起为 0/5 | 第 200 轮时为 38.00 MB |
| `("messages", 20)`，保留 1 条 | 39 | 5.4 s / 57.3 s | 1,219 token | 130 次中 103 次：129 次算对了和，但有 26 次跳过了工具调用 | 到第 75 轮为 5/5，之后丢失暗号，稳定在 4/5 | 第 200 轮时为 6.40 MB |

[图](#fig-5-5)展示了每 25 轮区间的中位数。不启用摘要时，单轮中位耗时从第 1 到 25 轮的 4.7 s 增长到第 51 到 75 轮的 11.2 s。第 88 轮时提示词触及 8,192 token 上限。此后在这台 CPU 上每次模型调用都要耗费约 300 s，几乎全部花在读取提示词上。单轮耗时升至 308 到 621 s，运行在第 94 轮后达到时间上限而停止。

Ollama 在不报错的情况下直接截断了提示词中最老的部分。常规回答依然正确。但针对最后一个检查点的四道回忆题中，模型全部表示不知道。第五道题则以 HTTP 400 失败，报错为 `request (8192 tokens) exceeds the available context size (8192 tokens)`。

设置触发条件后，单轮中位耗时稳定在 5.4 到 7.5 s。触发摘要的那一轮中位耗时为 55 到 108 s，因为摘要本身需要对旧消息额外执行一次模型调用。仅摘要调用的中位耗时就占了 44 到 85 s。LangChain、LangGraph 和 Postgres 在每轮中位耗时中只占 18.9 到 24.7 ms。

摘要可能会丢失事实。6,000 token 触发条件在第 65 轮首次触发摘要。从第 75 轮起，模型在全部 6 次探针中对五个事实一无所知。20 条消息触发条件从第 100 轮起丢掉了暗号。60 条消息触发条件则在全部 8 次探针中保留了全部五个事实。在信任某个触发条件之前，务必检查摘要究竟保留了什么。

所有方案下的工具消息都保持了成对关系。在 1,143 次模型请求中，0 次出现没有对应工具调用的 `ToolMessage`（Qwen3 4B，x86 服务器虚拟机）。Issue #38352 报告称摘要后会出现此类孤立消息，但我们的实测中并未发生。

```figure
id: fig-5-5
kind: chart
title: Qwen3 4B 上 200 轮对话在开启与关闭摘要时的单轮耗时
claim: 不启用摘要时上下文在第 88 轮填满后单轮耗时飙升至 5 到 10 分钟，而启用触发条件后各区间中位数保持在 4.4 到 9.2 s.
caption: 每个点代表同一次运行中 25 轮区间的中位耗时，每种方案运行一次。每个空心圆环代表无摘要方案在提示词填满上下文后的单个轮次。阴影带覆盖同一 25 轮的第 10 至第 90 百分位。纵轴为对数刻度。 From capture/lab/summary/long-threads-x86-real.json.
```

即使启用了摘要，线程体积依然在增长。每个旧检查点都留在 Postgres 中，因此存储空间呈线性增长。使用 60 条消息触发条件时，线程从第 100 轮的 5.98 MB 增长到第 200 轮的 12.42 MB。使用 6,000 token 触发条件时，从 17.58 MB 增长到 38.00 MB。摘要限制的是发给模型的内容，它不会限制检查点器保存的数据量。

## 检查点增长与 `DeltaChannel` {#s-context-engineering-and-summarization-checkpoint-growth-and-deltachannel}

普通消息通道会在每个检查点中保存整个列表。一条运行了 n 步的线程大约要存储 n 平方除以 2 条消息。

**DeltaChannel：** 位于 `langgraph.channels.delta` 中的通道类型，每步只保存新增写入，并定期写入一次完整快照。快照会在通道经历 `snapshot_frequency` 次更新（默认 100 次）或 5,000 步后生成，以先到者为准 {{code libs/langgraph/langgraph/channels/delta.py:50-64}}。它在固定版本下仍处于 beta 阶段。

实验图以三种方式声明其消息通道：

```listing
title: 普通通道与两种 `DeltaChannel` 配置
source: capture/lab/T03-checkpoint-cost-x86/t03_ckpt.py
lang: python
---
    if mode == "plain":
        ann = add_messages
    elif mode == "delta100":
        ann = DeltaChannel(_messages_delta_reducer, snapshot_frequency=100)
    else:
        ann = DeltaChannel(_messages_delta_reducer, snapshot_frequency=1000)

    class S(TypedDict):
        messages: Annotated[list, ann]
        n: int
```

`_messages_delta_reducer` 是 `langgraph.graph.message` 中 `add_messages` 的增量版本。它的名称以 `_` 开头，说明在固定版本下仍属私有接口。

**我们实测了**检查点开销：在 x86 服务器虚拟机上开启 `durability="sync"`，每步写入一条 400 字符的消息，每次运行一条独立线程。我们在 `InMemorySaver`、`SqliteSaver` 和 `PostgresSaver` 上，于 10、100 和 1,000 步各测 3 次，于 5,000 步测 1 次。在 Postgres 上，普通线程在 10 步时占 0.05 MB，100 步时占 3.08 MB，1,000 步时占 292.58 MB，到 5,000 步时达到 7,289.37 MB。

换用每 100 步快照一次的 `DeltaChannel` 后，5,000 步线程仅占 81.2 MB。每 1,000 步快照一次时仅占 15.7 MB。从 1,000 步起，普通线程在三种保存器上的体积相差不超过 0.05%。[图](#fig-5-5b)绘出了每一次运行。

```figure
id: fig-5-5b
kind: chart
title: 按步数对比普通通道与 DeltaChannel 的单线程存储占用
claim: 普通消息通道在 5,000 步后占用 7,289 MB，而每 100 步快照一次的 DeltaChannel 仅占 81 MB，每 1,000 步快照一次仅占 16 MB.
caption: 双轴均为对数刻度。每个点代表 PostgresSaver 上的一次运行，10 到 1,000 步各测三次，5,000 步测一次。 From capture/lab/summary/checkpoint-cost-x86.json.
```

普通线程的写入耗时也随步数攀升。Postgres 上最后 10 步的 `put` 中位耗时从 10 步时的 2.88 ms 涨到 5,000 步时的 148.65 ms。无论哪种 `DeltaChannel` 配置，该值都保持在 1.02 到 1.18 ms 之间。

读取耗时则呈相反趋势。在 Postgres 上 1,000 步时，普通线程的 `get_state` 耗时 29.28 到 31.8 ms。换用 `DeltaChannel` 后耗时 43.24 到 65.61 ms（每次运行取三次读取中的最快值）。增量通道需要从上一次快照起重新汇总写入来重建列表。[第 2.6 节](#s-checkpoint-growth-and-the-cost-of-a-superstep)在 `SqliteSaver` 上的真实智能体中也测到了较小规模下的同一方向：经过 100 次往返后，`DeltaChannel` 的一次读取耗时 2.76 ms，普通通道为 2.59 ms。

Pregel 文档页列出了使用 `DeltaChannel` 的两条规则 {{docs oss/python/langgraph/pregel}}。不要在已持久化的通道上切换增量与普通模式，因为两者的检查点编码格式不同。也不要把用过 `DeltaChannel` 的线程迁回 1.2 之前的 LangGraph 版本，旧版本无法读取增量格式。Issue #7714 曾测量检查点的 token 成本，但维护者将其关闭，因为检查点并不会直接发给模型 {{issue 7714}}。我们的数据与此一致：检查点消耗的是存储与时间，上下文消耗的才是 token。

```takeaways
- 务必为 `SummarizationMiddleware` 设置 `trigger`，因为默认配置永远不会触发摘要。
- 裁剪消息时按完整轮次切分，并确保列表开头不是 `ToolMessage`。
- 如果没有任何手段限制上下文，要预期单轮耗时会随线程拉长而持续上升。
- 把触发阈值设在模型上下文上限以下，因为填满的上下文会先被静默截断，随后遭到拒绝。
- 用回忆问题测试摘要保留了什么，因为摘要可能会丢掉关键事实。
- 面对长消息通道时使用 `DeltaChannel`，并在线程整个生命周期内保持通道类型不变。
- 自行清理旧检查点，因为摘要不会缩减检查点器体积。使用 `DeltaChannel` 时，要么保留最新快照及之后的写入，要么先保存一份完整快照。
```

Sources: capture/s_start.py, capture/s_middleware.py, capture/out/02-messages.txt, capture/out/10-mw-summarization.txt; capture/lab/summary/long-threads-x86-real.json, capture/lab/summary/checkpoint-cost-x86.json, capture/lab/summary/checkpoint-reads-x86.json, capture/lab/T10-long-threads-x86-real/01-turns-none.jsonl, capture/lab/T10-long-threads-x86-real/01-turns-msgs60_keep7.jsonl, capture/lab/T10-long-threads-x86-real/01-turns-tok6000_keep1500.jsonl, capture/lab/T10-long-threads-x86-real/01-turns-msgs20_keep1.jsonl, capture/lab/T10-long-threads-x86-real/02-none-probe-after-deadline.log, capture/lab/T10-long-threads-x86-real/t10r_long.py, capture/lab/T03-checkpoint-cost-x86/01-steps.jsonl, capture/lab/T03-checkpoint-cost-x86/02-steps-5000.jsonl, capture/lab/T03-checkpoint-cost-x86/t03_ckpt.py; libs/langchain_v1/langchain/agents/middleware/summarization.py and libs/core/langchain_core/messages/utils.py at langchain==1.5.0; libs/langgraph/langgraph/channels/delta.py and libs/langgraph/langgraph/graph/message.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/short-term-memory, oss/python/langchain/middleware/built-in, oss/python/langgraph/pregel); GitHub issues langchain-ai/langchain#38352 and langchain-ai/langgraph#7714.
