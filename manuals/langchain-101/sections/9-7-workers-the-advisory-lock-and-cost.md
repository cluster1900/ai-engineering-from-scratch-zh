# 工作进程、咨询锁与单次对话成本

> 使用真实模型时吞吐瓶颈在模型服务器，因此增加工作进程是为了可用性，线程锁应放在 Postgres 中，而对话成本必须按实测 token 数计算。

流量翻倍，于是你启动了第二个 uvicorn 工作进程。此时发往同一线程的两个请求会落到两个不同进程上。进程内锁不再起作用，两次运行会同时写入同一条检查点链。紧接着的第二个问题是：多开的这个工作进程到底为你换来了什么，以及每次对话究竟要花多少钱。

读完本节后，你能运行多个工作进程并通过 Postgres 为每个线程加锁。你还能定位限制吞吐量的资源瓶颈，并根据实测 token 数估算 1,000 次对话的成本。

## 跨进程保证每个线程同时只有一次运行 {#s-workers-the-advisory-lock-and-cost-one-run-per-thread-across-processes}

**咨询锁（Advisory lock）：** Postgres 中针对业务代码自定义数字的锁，由数据库会话持有，并在会话结束时自动释放。本服务通过 `hashtextextended` 将线程 id 哈希为这个数字。

```listing
title: 线程锁：在单独专用连接上获取 Postgres 咨询锁
source: capture/lab/prodapp-mac/code/app/locks.py
lang: python
---
KEY = "select {fn}(hashtextextended(%s, 0))"
…
    async def acquire(self, thread_id):
        if thread_id in self.held:
            return False
        self.held.add(thread_id)
        if await self.call("pg_try_advisory_lock", thread_id):
            return True
        self.held.discard(thread_id)
        return False
```

这个类里的三个设计决策至关重要。

- 每个工作进程使用连接池之外的一条专用连接来持有自己的锁。如果把锁放在连接池的连接上，20 个并发运行就会占满全部 20 条连接，导致它们的检查点写入全都卡在等待第 21 条连接上。
- 咨询锁在同一个会话内是可重入的，因此同一工作进程里的第二个请求会再次拿到这把锁。`held` 集合会先一步把它挡在外面。
- 当某个工作进程崩溃时，Postgres 会终止其会话并自动释放它持有的全部锁，不需要租约或超时计时器。

**我们实测了** Mac 上六轮 Qwen 套件运行（每个模型三轮）中的并发竞态测试。该测试在同一个数据库上启动两个 uvicorn 进程 A 和 B。6 轮运行的结果完全一致。

- 同时向 A 和 B 发送同一线程的各一次运行：一个返回 200，一个返回 409，只写入一条人类消息。
- 向 A 发送同一线程的两次运行：一个返回 200，一个返回 409。
- 当 A 持有线程锁时向 B 发送运行请求：返回 409。
- 在 A 持有线程锁时用 SIGKILL 杀掉 A，随即向 B 发送运行请求：返回 200。进程一死，锁便立刻释放。

## 吞吐天花板在哪里 {#s-workers-the-advisory-lock-and-cost-where-the-ceiling-is}

**我们实测了** Mac 上搭配 Qwen3 4B 的服务压测表现，每个格子跑一次。每个用户持有一个线程，按顺序发送四个请求：一次订单查询、一个 FAQ 问题、一笔写明金额和原因的退款申请，以及对应的批准操作。所有用户同时启动。压测生成器运行在同一台 Mac 上，读取超时为 120 s，每个工作进程拥有 20 条连接的连接池。请求轮询发往各个工作进程。

作为基线，单个用户独自执行了 5 组、每组 4 个请求。单次运行中位耗时为 3.0 s，该用户每秒完成 0.269 次运行。基线测试期间泄漏的测试服务器占用了 66 条 Postgres 连接，因此这组基线数据仅作粗略参考。

| 工作进程数 | 并发用户数 | 请求数 | 客户端超时数 | 审批返回 409 数 | 每秒完成运行数 | 单次运行中位耗时（s） | 95 分位耗时（s） | Postgres 最大连接数 |
|---|---|---|---|---|---|---|---|---|
| 1 | 10 | 40 | 0 | 2 | 0.259 | 36.0 | 51.1 | 11 |
| 2 | 10 | 40 | 0 | 2 | 0.242 | 38.3 | 48.6 | 15 |
| 4 | 10 | 40 | 0 | 2 | 0.258 | 35.6 | 46.7 | 26 |
| 1 | 50 | 157 | 48 | 2 | 0.208 | 164.7 | 192.5 | 22 |
| 2 | 50 | 163 | 46 | 4 | 0.216 | 152.5 | 188.7 | 35 |
| 4 | 50 | 159 | 49 | 1 | 0.220 | 145.6 | 181.4 | 48 |

[图 9.7](#fig-9-7) 将这三组测量结果并排展示。

```figure
id: fig-9-7
kind: chart
title: 工作进程数与模型服务器对比（Mac 上的 Qwen3 4B）
claim: 增加 uvicorn 工作进程并没有提升吞吐量，因为每次运行都在排队等待同一台 Ollama 服务器.
caption: 左图按工作进程数显示每秒完成的运行数。中图显示每次运行的耗时秒数，圆点为中位数，横条延伸至 95 分位。右图显示单独压测 Ollama 在 1 至 8 个并发请求下的表现。 From capture/lab/prodapp-mac/summary/load-mac.json.
```

吞吐量纹丝不动。无论配置 1、2 还是 4 个工作进程，10 个用户的吞吐都在每秒 0.242 至 0.259 次运行，50 个用户则为 0.208 至 0.220 次。单用户独自运行时就已经达到 0.269 次。每多来一个用户，只是大家一起等得更久。单次运行中位耗时从单用户的 3.0 s 涨到 10 用户的 36 至 38 s，再到 50 用户的 146 至 165 s。

等待全部发生在模型前面。在单独探测 Ollama 的实验中，同时发出 8 个请求，结果几乎是隔约一秒逐个返回的。单个请求独自运行时每秒生成 45 至 50 个输出 token。当 4 个或 8 个请求并发时，所有请求合起来每秒只生成 17 至 20 个 token。这些并发请求每次都报告了 0.45 至 1.34 s 的 `load_duration`，而单请求时只有 0.13 s。我们没有查明这一下降的具体原因。

Postgres 则远未触及上限。最繁忙的 4 进程格子也只用了 48 条连接，每次运行写入的检查点行约 20 KB。

50 个并发用户首先压垮的是客户端。在每个 50 用户的格子中，50 个会话里有 46 至 49 个因 `ReadTimeout` 终止。在运行排队等待模型期间，流连续 120 s 没有发出任何字节。

但服务端的运行并未随之停止。在 1 进程格子中，服务端最终有 107 次运行以 `done` 结束，29 次处于 `interrupted`，19 次在停机时 `cancelled`。客户端却只看到 102 次 `done` 和 5 次 `interrupted`。改为每 15 s 发送一行 SSE 注释后，同一个 1 进程格子没有丢失任何会话：200 个请求出现 0 次读取超时，吞吐为每秒 0.231 次运行。[第 9.1 节](#s-the-run-endpoint-and-its-stream)给出了这次运行及实现代码。

**我们的立场：** 在单台模型服务器前端，额外的 uvicorn 工作进程只带来可用性，不带来任何吞吐提升。在为服务做容量规划前，先单独压测模型服务器，要提升吞吐就必须增加模型算力。至于表中的 409 列，问题同样出在模型：每个格子里都有 1 至 4 名用户没有收到退款提议，因此他们发来的批准请求无从恢复。

## 单次对话的成本 {#s-workers-the-advisory-lock-and-cost-the-cost-of-a-conversation}

计算单次对话的价格需要三个数字：一次对话中的模型调用次数、输入 token 数和输出 token 数。如[第 9.4 节](#s-opentelemetry-spans-with-langsmith-off)所示，这些数字必须取自每次调用中提供商返回的用量，因为 span 漏掉了那里五分之一的输入 token。

**我们实测了** Mac 上的 20 项评测，通过回调收集每次模型调用的 token 数。Claude Haiku 5.5 跑了一轮。两个 Qwen 模型取各自第一轮的数据。Qwen3 4B 那一行只统计了 span 内的调用，因为跑它时用量日志尚未开启。用例 9 不调用模型，因此每行统计 19 次对话。

| 模型 | 每次对话的模型调用数（中位数、最大值） | 输入 token 数（中位数、均值） | 输出 token 数（中位数、均值） | 每次对话的模型耗时中位数（s） |
|---|---|---|---|---|
| Claude Haiku 5.5 | 2，14 | 1,989，4,004 | 214，394 | 4.01 |
| Qwen3 14B | 2，12 | 992，1,799 | 60，113 | 12.97 |
| Qwen3 4B（仅 span） | 2，8 | 1,166，1,344 | 50，66 | 1.26 |

计数差异既来自模型行为，也来自不同分词器。同一个 FAQ 问题的首次模型调用，在 Claude Haiku 5.5 上是 912 个输入 token，在 Qwen3 4B 上是 557 个，在 Qwen3 14B 上是 454 个。两个 Qwen 模型共用同一套分词器，它们之间的差距来自各自的聊天模板。

整套 Haiku 评测共发起 64 次调用，消耗 76,076 个输入 token 和 7,493 个输出 token。按官方目录价计算，实际花费 $0.011353。下面依据每次对话的实测用量，按 2026-11-14 标准档位、无缓存的目录价推算 1,000 次同类对话的费用。

| 模型 | 每百万 token 价格（输入、输出，美元） | 每 1,000 次对话费用（美元） | 最贵单次对话费用 |
|---|---|---|---|
| Claude Haiku 5.5 | 0.10，0.50 | 0.61 | $0.0028 |
| Claude Haiku 4.5 | 1.00，5.00 | 6.06 | $0.0276 |
| Claude Sonnet 5.5 | 2.00，10.00 | 12.11 | $0.0552 |
| Claude Sonnet 4.6 | 3.00，15.00 | 18.17 | $0.0829 |
| Claude Opus 5.5 | 4.00，20.00 | 24.22 | $0.1105 |

只有第一行来自真实测量，其余各行只是把 Haiku 5.5 的 token 数套用到其他模型的价格上。不同模型的调用次数不同，且定价页说明 Sonnet 4.6 及更早版本使用旧分词器，token 数大约少 30%。请将后几行仅视作估算。均值中包含了失控循环和六轮线程这两个开销最大的用例，实际费用取决于你的真实流量结构。

对本地模型而言，成本就是机器算力。Qwen3 14B 每次对话的中位模型耗时为 12.97 s，Qwen3 4B 为 1.26 s。上面的压测表已经展示了这台 Mac 能同时支撑多少并发。

```takeaways
- 为每个工作进程分配一条专用连接，用 pg_try_advisory_lock 获取线程锁。
- 增加工作进程是为了可用性，扩容前先单独测量模型服务器的吞吐。
- 规划 Postgres 连接池与 max_connections 时，按每个工作进程「1 条锁连接加整个连接池」来计算。
- 在流上定期发送心跳，防止排队等待的客户端触发读取超时。
- 从提供商返回的用量中统计每次调用的 token 数，包括摘要器调用。
- 根据实测用量计算对话成本，跨分词器套算出来的单次价格只能当作估算。
```

Sources: capture/lab/prodapp-mac/code/app/locks.py, capture/lab/prodapp-mac/code/app/server.py, capture/lab/prodapp-mac/code/load/loadtest.py, capture/lab/prodapp-mac/code/scripts/ollama_parallel.py, capture/lab/prodapp-mac/code/scripts/cost_real.py, capture/lab/prodapp-mac/code/cost/prices.json, capture/lab/prodapp-mac/code/tests/test_workers.py, capture/lab/prodapp-mac/summary/load-mac.json, capture/lab/prodapp-mac/summary/cost-mac.json, capture/lab/prodapp-mac/summary/evals-mac.json, capture/lab/prodapp-mac/runs/load/load-summary.json, capture/lab/prodapp-mac/runs/load/ollama-parallel.json, capture/lab/prodapp-mac/summary/fix-mac.json, capture/lab/prodapp-mac/runs/fix/load/load-summary.json; the Anthropic pricing page, fetched 2026-11-14.
