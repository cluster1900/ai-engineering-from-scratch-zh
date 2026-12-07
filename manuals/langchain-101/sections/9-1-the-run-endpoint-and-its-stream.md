# 运行端点：`StreamingResponse` 与每次运行一个任务

> 为每次运行启动独立的 `asyncio` 任务向队列写入事件，使 HTTP 响应只负责读取，从而避免客户端断开连接时取消运行。

你把 `agent.astream` 直接放进 FastAPI 路由，并将每个分块以服务端推送事件（SSE）返回。这套写法一直跑得很顺，直到某台手机在退款中途断了信号。客户端一断开，Starlette 就会取消该响应的任务组 {{code starlette/responses.py:247-285}}。由于 `astream` 就跑在那个任务组里，取消信号也会一路打断它。

读完本节后，你能搭出本部分采用的服务形态：路由负责启动运行，任务持有运行，流只做读取。你还能说出客户端会收到哪些事件，以及它们的到达顺序。

## 一页看懂整个服务 {#s-the-run-endpoint-and-its-stream-the-service-on-one-page}

参考服务是一个 FastAPI 应用，包含一个 `create_agent` 和一个 Postgres 数据库。它提供六个路由。

| 路由 | 职责 |
|---|---|
| `POST /threads` | 创建线程并记录其所有者 |
| `POST /threads/{id}/runs` | 用一条用户消息启动运行，并流式推送其事件 |
| `POST /threads/{id}/approve` | 答复待处理的审批，并流式推送该次运行的剩余部分 |
| `GET /threads/{id}/state` | 返回消息列表、下一批待执行节点与待处理中断 |
| `GET /memories` | 列出为调用方保存的笔记 |
| `GET /healthz` | 报告进程存活 |

该 agent 拥有六个工具、一套在[第 9.5 节](#s-timeouts-retries-backup-model-and-shutdown)详细讲解的中间件栈，以及[第 9.2 节](#s-postgres-checkpointer-store-and-owner-check)介绍的 Postgres checkpointer 与存储。模型通过配置指定：`ollama:<name>` 或 `anthropic:<name>`。

中间件栈共有八个中间件，其中三个会新增图节点。[图](#fig-9-1b)根据 `build_agent` 输出的 Mermaid 文本画出了编译后的图。捕获套件构建该图时使用了不会被调用的模型，以及 OpenTelemetry 模块的替身。`Tracing` 和 `ToolTimeout` 只有包装钩子，因此使用替身不会改变任何节点。

```figure
id: fig-9-1b
kind: structure
title: 服务端 agent 的图结构
claim: 来自三个中间件的四个钩子节点环绕在 `model` 周围，而 `ModelCallLimitMiddleware` 可以在模型调用前或调用后结束运行.
caption: 从顶部的 `__start__` 往下读。蓝色方框是钩子节点。其余五个中间件包裹模型调用或工具调用，不新增节点。 From capture/out/54-draw-service-agent.txt.
```

## 由任务持有运行 {#s-the-run-endpoint-and-its-stream-a-task-owns-the-run}

**运行任务（Run task）：** 负责为单次运行迭代 `agent.astream` 并将每个事件推入队列的 `asyncio` 任务。路由启动它后立刻返回，由响应端读取队列。

```listing
title: 路由启动任务，响应端读取其队列
source: capture/lab/prodapp-mac/code/app/server.py
lang: python
---
    async def start(self, user_id, thread_id, payload):
        if not await self.locks.acquire(thread_id):
            raise HTTPException(409, "a run is already active on this thread")
        queue = asyncio.Queue()
        task = asyncio.create_task(self.run(user_id, thread_id, payload, queue))
        self.active[thread_id] = task
        task.add_done_callback(lambda _: self.active.pop(thread_id, None))
        return queue
```

这种拆分带来三个好处。首先，客户端断开只会结束响应本身，运行任务完全不受影响。其次，服务维护着活跃任务清单，停机时可以等待它们全部跑完，如[第 9.5 节](#s-timeouts-retries-backup-model-and-shutdown)所示。最后，线程锁在任务启动前获取，在任务的 `finally` 中释放，因此向同一线程发起的第二次运行会立即收到 409。

```listing
title: 运行任务先释放锁，再发送 `done`
source: capture/lab/prodapp-mac/code/app/server.py
lang: python
---
    async def run(self, user_id, thread_id, payload, queue):
        status, started = "cancelled", time.perf_counter()
        try:
            status = await self.traced(user_id, thread_id, payload, queue)
        finally:
            seconds = round(time.perf_counter() - started, 4)
            event("run.end", thread_id=thread_id, status=status, seconds=seconds)
            await self.locks.release(thread_id)
            queue.put_nowait(("done", {"status": status, "seconds": seconds}))
            queue.put_nowait(None)
```

`finally` 里的顺序至关重要。必须先释放锁，再发送 `done`。否则客户端一读到 `done` 就发起下一次运行时，可能与锁释放产生竞态并收到 409。

**我们实测了**客户端中途断开对运行的影响：在 Mac 上使用 Qwen3 4B，共做五次试验。每次试验提出一个 FAQ 问题，在收到第一条 SSE 事件（请求发出后 245 到 1910 ms）后立刻关闭连接。接着立刻向该线程发送第二条消息，并轮询线程状态直到第一次运行结束。

- 在 5 次试验中，第二条请求 5 次都收到 409，因为第一次运行仍持有该线程。
- 在 5 次试验中，第一次运行 5 次都顺利完成，在 3.56 到 4.71 s 后以 `done` 状态结束。每条线程最终都包含用户消息、一次 `search_faq` 调用、其返回结果以及最终回答。

## 流上的事件 {#s-the-run-endpoint-and-its-stream-the-events-on-the-stream}

运行任务以 `version="v2"` 同时向 `astream` 请求 `messages` 和 `updates` 两种流模式。它把每个分片转换成 `token`、`tool_call`、`tool_result` 或 `interrupt`。运行任务还在末尾追加 `done`，在运行抛出异常时追加 `error`。

```listing
title: 流分片如何转换为 SSE 事件
source: capture/lab/prodapp-mac/code/app/server.py
lang: python
---
def to_events(part):
    if part["type"] == "messages":
        chunk, meta = part["data"]
        if chunk.type == "AIMessageChunk" and chunk.text and meta.get("langgraph_node") == "model":
            yield "token", {"text": chunk.text}
        return
    for node, update in part["data"].items():
        if node == "__interrupt__":
            for item in update:
                yield "interrupt", {"id": item.id, **item.value}
            continue
        if node not in ("model", "tools") or not isinstance(update, dict):
            continue
```

按节点名过滤是有明确原因的。摘要中间件作为独立节点运行，它的更新会先移除全部消息，再把摘要和保留下来的消息写回去 {{code libs/langchain_v1/langchain/agents/middleware/summarization.py:551-557}}。因此它会重发客户端早已见过的 AI 消息。如果不做过滤，客户端就会重复收到那些 `tool_call` 事件。同样，token 只取自 `model` 节点，确保摘要文本不会泄漏给客户端。

**我们实测了** Mac 上搭配 Qwen3 4B 的一段包含三次请求的对话，记录每条事件到达客户端的时刻。测试前模型已加载就绪。

| 请求 | 首个事件 | 事件顺序 | `done` |
|---|---|---|---|
| 订单查询 | 682 ms 时收到 `tool_call` | `tool_call`、698 ms 时 `tool_result`、1016 ms 起 30 个 token | 1527 ms |
| 8900 美分退款 | 2090 ms 时收到 `tool_call` | `tool_call`、2122 ms 时 `interrupt` | 2125 ms，状态 `interrupted` |
| 批准退款 | 32 ms 时收到 `tool_result` | `tool_result`、765 ms 起 38 个 token | 2158 ms |

每次 `tool_call` 事件都在对应模型调用结束后 30 ms 内到达客户端。审批请求对应单个 `interrupt` 事件，3 ms 后流以 `done` 和 `interrupted` 状态结束。批准请求跳过了模型调用：请求发出仅 32 ms 后，客户端收到的第一个事件就是退款结果。

在更早一次捕获中，首条请求紧跟在使用 Qwen3 14B 的排空试验之后发出，耗时 15.42 s。其中首次模型调用花了 13.4 s 等待 Qwen3 4B 重新加载。在共享服务器上要让模型保持常驻，否则切换模型后的第一位客户就得干等加载。

```figure
id: fig-9-1
kind: timeline
title: 三次请求、每次运行的跨度以及客户端读到的事件
claim: 每次模型调用一结束，客户端就读到对应的工具调用，而审批请求作为单个 `interrupt` 事件到达并结束该流.
caption: 每个面板对应一次 HTTP 请求，横轴为发出请求后的毫秒数。上一行是运行任务中的模型与工具跨度。下一行是客户端在到达时刻收到的每个 SSE 事件。 From capture/lab/prodapp-mac/summary/stream-mac.json.
```

## 运行排队等待时的心跳 {#s-the-run-endpoint-and-its-stream-a-heartbeat-while-a-run-waits}

一次运行在首个事件到来前可能等待很久，例如在模型服务器端排在其他运行后面。在此期间流不发送任何字节，HTTP 客户端就会把连接判死。服务在连续 15 s 无事件时会写出一条 SSE 注释行。按协议客户端必须忽略冒号开头的行，因此注释行不携带业务数据。

```listing
title: 静默每满 15 s 写入一条注释行的流读取器
source: capture/lab/prodapp-mac/code/app/server.py
lang: python
---
HEARTBEAT = float(os.environ.get("HEARTBEAT_SECONDS", "15"))


async def sse(queue):
    while True:
        try:
            item = await asyncio.wait_for(queue.get(), HEARTBEAT) if HEARTBEAT > 0 else await queue.get()
        except TimeoutError:
            yield ": waiting\n\n"
            continue
        if item is None:
            return
        name, data = item
        yield f"event: {name}\ndata: {json.dumps(data, default=str)}\n\n"
```

**我们实测了**[第 9.7 节](#s-workers-the-advisory-lock-and-cost)中的 50 用户负载档位：在 Mac 上使用单个 worker 和 Qwen3 4B 重新运行一次。客户端保持 120 s 的读取超时。

| | 请求数 | 客户端读取超时数 | 客户端看到结束的运行数 | 服务端结束的运行数 | 单次运行耗时中位数与最大值（秒） |
|---|---|---|---|---|---|
| 无心跳 | 157 | 48 | 107 | 155，其中 19 次在停机时为 `cancelled` | 164.7 与 193.8 |
| 有心跳 | 200 | 0 | 192 | 192，无一次取消 | 194.8 与 286.7 |

加上心跳后，每个会话都发完了全部四次请求，最慢的一次运行跑了 286.7 s 也没有超时。另外 8 个请求是收到 409 的批准调用，因为模型当时并未提出退款。单次运行变慢是因为更多请求顺利进入了模型队列，而服务端的吞吐仍稳定在每秒完成 0.231 次运行。

这次运行期间 Mac 处于高负载，平均负载为 32.78。因此请把秒数视为上界，重点关注请求计数结果。心跳能保住客户端连接不断，但并不会让模型变快。

```figure
id: fig-9-1c
kind: comparison
title: 流上无心跳与有心跳时 50 个客户端看到的结果
claim: 每 15 s 发送一条注释行后，200 个请求中有 0 个超时，而没有心跳时有 48 个会话因读取超时中断.
caption: 每根柱子代表 50 个用户、单个 worker 负载档位的一次运行。各分段分别为以 `done` 结束、因审批中断、返回 409 拒绝以及因客户端读取超时丢失的请求。 From capture/lab/prodapp-mac/summary/fix-mac.json.
```

```takeaways
- 让每次 agent 运行在独立的 `asyncio` 任务中执行，再由响应端从该任务填充的队列中流式读取。
- 维护活跃运行任务的注册表，以便停机时等待它们完成。
- 在发送 `done` 事件之前先释放线程锁。
- 只转发来自 `model` 和 `tools` 节点的工具事件，避免摘要节点重复推送。
- 当线程已有待处理审批或正在执行的运行时，返回 409。
- 运行静默达到 15 s 时，发送一条 SSE 注释行保活。
```

Sources: capture/lab/prodapp-mac/code/app/server.py, capture/lab/prodapp-mac/code/app/agent.py, capture/out/54-draw-service-agent.txt, capture/s_draw.py, capture/lab/prodapp-mac/code/scripts/capture_stream.py, capture/lab/prodapp-mac/code/scripts/disconnect_real.py, capture/lab/prodapp-mac/summary/stream-mac.json, capture/lab/prodapp-mac/summary/disconnect-mac.json, capture/lab/prodapp-mac/runs/stream/stream-events.jsonl, capture/lab/prodapp-mac/runs/stream/stream.spans.jsonl, capture/lab/prodapp-mac/runs/disconnect/disconnect-trials.json, capture/lab/prodapp-mac/summary/fix-mac.json, capture/lab/prodapp-mac/runs/fix/load/load-summary.json, capture/lab/prodapp-mac/runs/load/load-summary.json; libs/langgraph/langgraph/pregel/main.py at langgraph 1.2.22; starlette/responses.py at starlette 1.10.0.
