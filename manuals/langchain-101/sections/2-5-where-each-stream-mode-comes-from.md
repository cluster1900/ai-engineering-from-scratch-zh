# 流式模式的来源与 v3 投影缓冲区

> 每条消息只读取一个 v3 投影，或者直接读取原始事件，因为先读推理再读正文的循环会让推理模型的回答延迟 8.8 到 9.0 s 才显示。

你把一个聊天界面切到了推理模型和 `stream_events(version="v3")`。思考过程实时流式输出了半分钟。接着停顿了差不多和回答本身一样长的时间，整段回答才一整块突然蹦出来。服务端日志显示模型明明是逐 token 发出的回答。这些 token 其实一直都在进程里，只是躺在了一个你并不知道它存在的缓冲区中。

读完本节后，你能说出每种流式模式由哪个函数产生，以及它在 superstep 的哪个时刻发出。你也能从源码解释 `langchain#38484`，并写出一个让每个 token 到来即显示的 v3 消费端。

## 一个队列、七种模式、六个生产者 {#s-where-each-stream-mode-comes-from-one-queue-seven-modes-six-producers}

`stream()` 的每种流式模式都写入同一个队列。循环会在各个任务完成的间隙排空该队列，v2 格式则把每条元素包装成带有 `type`、`ns` 和 `data` 的 `StreamPart` {{code libs/langgraph/langgraph/pregel/main.py:4436-4449}}。我们在每条元素入队的瞬间记录了调用栈：

| 模式 | 生产者 | 触发时机 |
|---|---|---|
| `checkpoints`、`debug` | `_prepare_tasks_and_emit_checkpoint` {{code libs/langgraph/langgraph/pregel/_loop.py:806-809}} | 下一个 superstep 开始时 |
| `tasks` | `tick` {{code libs/langgraph/langgraph/pregel/_loop.py:697-699}} | 任务规划完成时，以及每个结果返回时再次触发 |
| `updates` | `put_writes`，随后 `output_writes` {{code libs/langgraph/langgraph/pregel/_loop.py:563-565}} | 每个任务完成时 |
| `values` | `after_tick` {{code libs/langgraph/langgraph/pregel/_loop.py:743-745}} | 更新阶段结束后 |
| `messages` | `StreamMessagesHandler.on_llm_new_token` {{code libs/langgraph/langgraph/pregel/_messages.py:175-188}} | 每个模型 token 到达时，通过回调触发 |
| `custom` | `stream_writer` 闭包 {{code libs/langgraph/langgraph/pregel/main.py:2954-2967}} | 你的代码调用该写入器时 |

实践中最关键的是其中两行。`updates` 按任务到达，因此较慢的并行任务不会拖住较快任务的更新。`values` 则要等到整个 superstep 完成。在 x86 服务器虚拟机上用 Qwen3 4B 开启全部模式跑一次 `create_agent`，就能看到它们的顺序：

```listing
title: 一次智能体运行中各模式按时间排列的事件
source: capture/lab/internals/05-streaming/trace.txt
lang: text
note: 仅展示第一次模型步骤末尾、工具步骤及回答开头，其余部分已省略。
---
     1894.5 ms  messages    AIMessageChunk chunk text='' node=model step=1
     1894.6 ms  messages    AIMessageChunk chunk text='' node=model step=1
     1894.6 ms  updates     keys=['model']
     1894.6 ms  tasks       result model
     1894.6 ms  debug       type=task_result step=1
     1895.5 ms  values      2 messages
     1895.5 ms  checkpoints step=1 next=['tools']
     1895.5 ms  debug       type=checkpoint step=1
     1895.5 ms  tasks       start tools
     1895.5 ms  debug       type=task step=2
     1899.6 ms  custom      {'progress': 'looking up Paris'}
     1899.6 ms  messages    ToolMessage chunk text='Paris: sunny' node=tools step=2
…
     2658.7 ms  messages    AIMessageChunk chunk text='The' node=model step=3
     2726.1 ms  messages    AIMessageChunk chunk text=' weather' node=model step=3
```

第一次模型步骤耗时 1.89 s，没有流式输出任何文本，因为它的回复是一次工具调用。工具步骤耗时 4.5 ms。随后回答大约每 67 ms 流式输出一个 token。这些时间来自有负载的虚拟机上的单次运行，因此只看各模式的顺序，不要看具体毫秒数。[图](#fig-2-5)把每种模式标注在运行的各个阶段上。

```figure
id: fig-2-5
kind: timeline
title: 一次智能体运行中每种流式模式的产生位置
claim: `updates`、`messages` 和 `custom` 在任务执行期间产生，`values` 在更新阶段之后产生，而 `checkpoints` 直到下一个 superstep 开始时才产生.
caption: 横轴是单次 `create_agent` 运行自启动起的毫秒数，分成三段放大区间并在中间断开。每一行对应一种流式模式，每一条短竖线代表一条事件。阴影色带是工具 superstep，上方标签标出模型步骤，编号对应坐标轴下方的注释。 From capture/lab/internals/05-streaming/trace.txt.
```

## v3 流由读取方拉取驱动 {#s-where-each-stream-mode-comes-from-the-v3-stream-is-pulled-by-the-reader}

`stream_events(version="v3")` 不起后台线程。只有当读取方请求更多数据时，它才推进图的运行。诸如 `message.text` 这样的投影（projection）内部维护一个增量列表和一个游标。当游标走到列表末尾时，迭代器调用 `_request_more`，驱动图继续运行直到产生新事件 {{code libs/core/langchain_core/language_models/chat_model_stream.py:247-269}} {{code libs/langgraph/langgraph/stream/run_stream.py:136-160}}。当投影被标记为完成时，迭代器停止。

每拉取到一条事件，都会分发给所属消息的每一个投影。文本增量会被放进 `message.text` 的列表里，即便此时还没有人开始读取这个列表。

## `langchain#38484` 的成因 {#s-where-each-stream-mode-comes-from-the-cause-of-langchain-38484}

Issue `langchain#38484` 报告 v3 消费端会一整批突然收到最终回答 {{issue langchain#38484}}，[第 5.1 节](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)已复现该问题。源码揭示了原因。

一条消息的三个投影都是在同一个地方（整条消息结束时）才被标记为完成 {{code libs/core/langchain_core/language_models/chat_model_stream.py:1092-1094}}。推理块结束时只会完结该内容块，并不会结束 `message.reasoning` {{code libs/core/langchain_core/language_models/chat_model_stream.py:962-976}}。因此下面这段代码在最后一个文本 token 到达之前，根本跳不出第一个 `for` 循环：

```listing
title: 本次采集测试的三种消费端循环
source: capture/lab/internals/05-streaming/run.py
lang: python
---
    for message in stream.messages:
        if pattern == "reasoning_then_text":
            for d in message.reasoning:
                got.append((now(), "reasoning", d))
            for d in message.text:
                got.append((now(), "text", d))
        elif pattern == "text_only":
            for d in message.text:
                got.append((now(), "text", d))
        elif pattern == "raw_events":
            for ev in message:
                if ev.get("event") == "content-block-delta":
                    delta = ev.get("delta", {})
                    kind = "reasoning" if delta.get("type") == "reasoning-delta" else "text"
                    got.append((now(), kind, delta.get("reasoning") or delta.get("text")))
```

在推理循环干等的时候，它不断拉取事件，把所有文本增量都塞进了 `message.text` 的列表。等整条消息结束，第二个循环进去一看，所有增量早已全部堆在里面了。

**我们实测了**这三种循环：在 x86 服务器虚拟机上，用开启推理的 Qwen3 8B 通过 `create_agent` 执行，每种循环跑 5 次且交替运行。发出时间指 Ollama HTTP 流将片段交给 LangChain 的时刻。每次运行先产生 211 条推理增量，再产生 60 条文本增量：

```listing
title: 每种循环的第 0 次运行
source: capture/lab/internals/05-streaming/trace.txt
lang: text
---
  run 0 reasoning_then_text  emitted r/t=211/60 received r/t=211/60 text emit [31688.1, 40330.7] spread 8642.6 ms; text receive [40474.7, 40474.8] spread 0.1 ms; text lag median/max [4635.1, 8786.6]; reasoning lag median/max [0.7, 7.0]
  run 0 text_only            emitted r/t=211/60 received r/t=0/60 text emit [32307.5, 41001.4] spread 8693.9 ms; text receive [32308.2, 41002.2] spread 8694.0 ms; text lag median/max [0.7, 4.6]; reasoning lag median/max None
  run 0 raw_events           emitted r/t=211/60 received r/t=211/60 text emit [32819.0, 42027.1] spread 9208.1 ms; text receive [32819.8, 42027.8] spread 9208.0 ms; text lag median/max [0.7, 0.9]; reasoning lag median/max [0.7, 4.0]
```

全部 5 次运行中，先读推理的循环都是在 0.1 ms 之内一次性收齐全部 60 条文本增量，而模型实际发送它们花了 8.6 到 8.9 s。这是在有负载的虚拟机上测得的结果，请重点关注先后顺序。第 5.1 节的 Mac 数据给出的延迟为 4.0 到 8.5 s。

该循环的推理增量是实时到达的。只读文本的循环拿到文本的中位延迟为 0.7 ms，300 条增量的最大延迟为 4.9 ms。原始事件循环的中位延迟为 0.7 ms，最大延迟为 0.9 ms。[图](#fig-2-5b)把三种循环的第 0 次运行画在同一条时间轴上。

```figure
id: fig-2-5b
kind: timeline
title: 三种 v3 消费端循环下文本增量的发送与接收时刻
claim: 先读推理的循环在首条文本发出 8.8 s 后才一次性收到全部 60 条文本增量，而另外两种循环在 5 ms 内就收到每一条.
caption: 每两行对应一种循环，取五次中的第 0 次运行。橄榄色短竖线是模型发出的时刻，下方短竖线是循环收到增量的时刻。玫瑰色色带是文本被迫等待的时段。推理部分发生在图示时段之前。 From capture/lab/internals/05-streaming/v3_38484.json and capture/lab/internals/05-streaming/trace.txt.
```

针对该问题曾有一个已关闭的 PR #38533，它在 `create_agent` 中把运行配置传给了 `model_.invoke` {{code libs/langchain_v1/langchain/agents/factory.py:1509}}。那项改动并没有触及上述机制。在同一个智能体里，只读文本循环和原始事件循环本来就已经实时收到了每一条增量，说明模型回调无需那项改动就能直达流。

## 应该怎样写消费端 {#s-where-each-stream-mode-comes-from-the-consumer-to-write}

从两种写法里二选一。如果只展示回答，就只读 `message.text`。如果同时展示推理过程和回答，就直接遍历每条消息的原始事件并按增量类型分支处理，就像上面 `raw_events` 分支那样。这样每条增量就会按模型发出的顺序实时到达你的界面。

不要对同一条消息依次读取两个投影。这条规则同样适用于 `message.tool_calls`（见[第 5.1 节](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)的实测）。排在第二个读取的投影永远会等到整条消息结束。

```takeaways
- 需要在每个任务结果刚出炉时就拿到它，用 `updates`；需要完整状态，用 `values`。
- 每条消息只读一个 v3 投影，或者直接迭代原始事件并按增量类型分发。
- 绝不要在同一个循环里先读 `message.reasoning` 再读 `message.text`。
- 不要指望修改 `create_agent` 来解决 `langchain#38484`，根因在投影机制里。
```

Sources: capture/lab/internals/05-streaming/trace.txt, capture/lab/internals/05-streaming/run.py, capture/lab/internals/05-streaming/v3_38484.json, capture/lab/internals/common/real.py; libs/langgraph/langgraph/pregel/main.py, libs/langgraph/langgraph/pregel/_loop.py, libs/langgraph/langgraph/pregel/_messages.py, and libs/langgraph/langgraph/stream/run_stream.py at langgraph 1.2.22; libs/core/langchain_core/language_models/chat_model_stream.py at langchain-core 1.8.0; libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0; issue langchain-ai/langchain#38484 and pull request #38533.
