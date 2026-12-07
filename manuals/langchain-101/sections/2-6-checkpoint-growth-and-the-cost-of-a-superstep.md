# 检查点大小、DeltaChannel 与单个 superstep 的开销

> 在真实智能体运行中，框架本身耗时不到百分之零点五，而检查点在 100 次工具调用后会膨胀到 10 MB，因此请把精力花在字节占用上。

你的智能体在同一个线程里逐页阅读一份长文档，一共做了 100 次工具调用。整段对话的所有消息加起来大约只有 110 KB，但 SQLite 文件单单为了这一条线程就占了 10.1 MB。谁也没往里写过 10 MB 的新数据，是保存器在每个 superstep 都把整段对话重新写了一遍。

读完本节后，你能根据步骤数和保存器类型预测一个线程的存储大小。你也能在普通消息通道与 `DeltaChannel` 之间做出选择，并说出循环本身相对于模型的开销有多大。

## 每个检查点都存下了整份列表 {#s-checkpoint-growth-and-the-cost-of-a-superstep-every-checkpoint-holds-the-whole-list}

`SqliteSaver.put` 会把包含所有通道值在内的整个检查点序列化进单行记录 {{code libs/checkpoint-sqlite/langgraph/checkpoint/sqlite/__init__.py:433-449}}。它虽然接收了记录变更通道列表的 `new_versions` 参数，但根本没有使用。

`InMemorySaver.put` 倒是用了这个参数。它会为每个发生变化的通道单独存一份 blob，以通道名和版本号作为键 {{code libs/checkpoint/langgraph/checkpoint/memory/__init__.py:455-457}}。这确实省下了未变化通道的开销。但在智能体里，`messages` 通道几乎每个 superstep 都在变，所以每一份新 blob 依然是整份消息列表。

一个包含 n 个 superstep、每步新增一条消息的线程，会依次存下 1、2、3 直到 n 条消息。总和随 n 的平方增长。

**我们实测了**这一增长：在 x86 服务器虚拟机上，用 Qwen3 4B（上下文 16,384 token）为每种保存器各跑一次 `create_agent`。工具 `read_page` 返回一页内容并给出下一页的游标，迫使模型每轮调用一次工具。每次运行完成 100 次工具往返、101 次模型调用、203 个 superstep，最后输出 `DONE`。几乎全部时间都花在模型上。由于每种保存器在有负载的虚拟机上只跑了一次，我们不拿这些耗时做比较：

```listing
title: 100 次真实工具往返下的检查点大小
source: capture/lab/internals/09-growth/trace.txt
lang: text
note: 仅保留 `SqliteSaver` 和 `InMemorySaver` 的字节统计行。
---
   checkpoint rows=203 total bytes=10132489; row bytes at #1, #50, #100, #150, #200: [689, 25072, 49512, 74045, 98637]; largest 99390; mean 49914
   writes rows=403 bytes=111623 (messages channel 98824); checkpoints + writes = 10244112 bytes; checkpoints / writes = 90.8
…
   InMemorySaver: 203 checkpoints (118969 bytes without channel values); blobs 606 entries, 10002635 bytes, of which messages 9989570 bytes in 202 versions; messages blob at version #1, #50, #100: [861, 24630, 49074], last 98779; writes 111624 bytes
```

单行大小从 689 字节涨到了 98,637 字节。203 行检查点共占 10,132,489 字节，而每条消息只存一次的 `writes` 表仅占 111,623 字节。也就是说，检查点占用的字节数是写入表的 90.8 倍。`InMemorySaver` 的 blob 总计 10,002,635 字节，其中 `messages` 通道独占 9,989,570 字节。

## `DeltaChannel` 只存储写入 {#s-checkpoint-growth-and-the-cost-of-a-superstep-deltachannel-stores-the-writes}

**`DeltaChannel`：** 一种 beta 阶段的通道类型，每个 superstep 只保存增量写入，每隔固定次数的更新才存一次全量快照。[第 5.5 节](#s-context-engineering-and-summarization)在 5,000 步规模下对它做了实测。

在两次快照之间，`DeltaChannel` 的检查点里不存通道值 {{code libs/langgraph/langgraph/channels/delta.py:193-202}}。默认每隔 `snapshot_frequency`（值为 100）次更新生成一次快照 {{code libs/langgraph/langgraph/channels/delta.py:74}}，或者在 5,000 个 superstep 后生成 {{code libs/langgraph/langgraph/_internal/_config.py:45-47}}。读取时则从最近一次快照及其后的增量写入重建出完整列表 {{code libs/langgraph/langgraph/pregel/_checkpoint.py:458-499}}。

`create_agent` 默认把 `messages` 放在 `BinaryOperatorAggregate` 中。它的 `state_schema` 参数接收 `AgentState` 的子类，第三次运行正是用子类把通道换掉了：

```listing
title: 为 `create_agent` 配置 `DeltaChannel` 消息列表
source: capture/lab/internals/09-growth/run.py
lang: python
---
class DState(AgentState):
    messages: Annotated[list, DeltaChannel(_messages_delta_reducer)]
…
    kw = {"state_schema": DState} if label == "sqlite-delta" else {}
```

```listing
title: 使用 `DeltaChannel` 跑同样的 100 次往返
source: capture/lab/internals/09-growth/trace.txt
lang: text
note: 仅保留 `sqlite-delta` 的字节统计与读取耗时行。
---
   checkpoint rows=203 total bytes=286606; row bytes at #1, #50, #100, #150, #200: [470, 747, 49515, 750, 98638]; largest 98638; mean 1412
   writes rows=403 bytes=111777 (messages channel 98978); checkpoints + writes = 398383 bytes; checkpoints / writes = 2.6
   get_state at the end, 30 reads after 3 warmups: median 2.76 ms (p10 2.75, p90 2.8); 202 messages
```

这次运行做了完全相同的工作：100 次往返、101 次模型调用，得到一样的最终答案。但整个线程只占了 398,383 字节，对比此前的 10,244,112 字节，降到了大约二十六分之一。除了第 100 行和第 200 行这两次快照外，其余各行都维持在 750 字节上下。我们在每次运行结束后都读取了该线程 30 次，不过同样不拿那些耗时做结论。[图](#fig-2-6)画出了两次运行中每一行的大小。

```figure
id: fig-2-6
kind: chart
title: 普通消息通道与 DeltaChannel 逐行检查点字节数对比
claim: 普通检查点行保存整份列表并膨胀到 99 KB，而 `DeltaChannel` 行除每 100 次更新一次的快照外均维持在 750 字节附近.
caption: 每个圆点是 100 次真实工具往返的 `create_agent` 运行在 `checkpoints` 表中的一行，按顺序排列，每次运行 203 行。青绿色为普通通道，靛蓝色为 `DeltaChannel`，两个空心圆环是它的快照行。 From capture/lab/internals/09-growth/growth.json.
```

归约器 `_messages_delta_reducer` 带私有前缀，该通道本身也处于 beta 阶段。第 5.5 节列出了为已有线程更换通道时必须遵守的规则。

## 单个 superstep 的时间开销 {#s-checkpoint-growth-and-the-cost-of-a-superstep-what-one-superstep-costs}

**我们实测了**运行中各部分的耗时：在 x86 服务器虚拟机上用 Qwen3 4B 执行。每次运行是 10 次工具往返、22 个 superstep 的 `create_agent`，2 次预热后每个单元格跑 30 次。框架耗时等于总墙钟时间减去 Ollama 调用和工具函数内部消耗的时间：

| 保存器与模式 | 占总墙钟时间比例 |
|---|---|
| 无保存器，`async` | 0.144 % |
| `InMemorySaver`，`async` | 0.197 % |
| `InMemorySaver`，`sync` | 0.213 % |
| `InMemorySaver`，`exit` | 0.153 % |
| `SqliteSaver`，`async` | 0.245 % |
| `SqliteSaver`，`sync` | 0.449 % |
| `SqliteSaver`，`exit` | 0.190 % |

虚拟机处于有负载状态，因此只看占比和各行排序，不要看具体毫秒数。

模型调用占掉了每次运行超过 99.5% 的时间。循环函数本身（规划、应用写入、生成检查点）只占框架耗时中的一小部分。[图](#fig-2-6b)堆叠展示了各部分耗时。

```figure
id: fig-2-6b
kind: chart
title: 按保存器与持久性模式划分的每 superstep 框架耗时
claim: LangGraph 与 LangChain 合计只占墙钟时间的 0.14% 到 0.45%，其中 `sync` 模式下的 `SqliteSaver` 开销最高.
caption: 每条柱状图代表一种保存器与模式组合，单位为每 superstep 毫秒数，取 30 次 22-superstep 运行的中位数。靛蓝色是循环函数耗时，灰色是其余框架耗时：节点包装器以及循环上的保存器等待。右列为占总墙钟时间的比例。虚拟机有负载，因此请看占比与排序而非具体毫秒数。 From capture/lab/internals/08-costs/breakdown.json.
```

可见智能体的时间并不花在循环上。真正随规模增长的成本是检查点的字节数，在拥有大量线程的数据库里，这些字节直接转化为存储空间、I/O 和备份压力。

## 实践建议 {#s-checkpoint-growth-and-the-cost-of-a-superstep-what-to-do}

按公式估算单线程字节数：单条消息字节数乘以 superstep 数的平方，再除以 2。对上面的运行，这个公式算出来是 9.98 MB，与实测的 10.13 MB 非常接近。一旦估算值超过你愿意为单线程分配的数据库空间，就按照第 5.5 节的做法裁剪或摘要消息；或者给 `create_agent` 传入使用 `DeltaChannel` 消息列表的 `state_schema`，同时接受它的 beta 状态。

不要先去优化循环速度。请按照[第 2.3 节](#s-the-checkpoint-write-path-and-durability)的论证，从正确性出发选择 `durability`。我们测过最昂贵的组合（SQLite 配 `sync`）也只占总墙钟时间的 0.449 %。

```takeaways
- 在 `SqliteSaver` 和 `InMemorySaver` 上，检查点字节数会随线程长度的平方增长。
- 监控 `checkpoints` 表的单行大小，并为它配置告警。
- 针对长线程，为 `create_agent` 传入带 `DeltaChannel` 消息列表的 `state_schema`，或者主动裁剪消息。
- 按正确性需求选择 `durability`，因为框架总耗时不到墙钟时间的百分之零点五。
```

Sources: capture/lab/internals/09-growth/trace.txt, capture/lab/internals/09-growth/growth.json, capture/lab/internals/09-growth/run.py, capture/lab/internals/08-costs/trace.txt, capture/lab/internals/08-costs/breakdown.json, capture/lab/internals/08-costs/runs.json, capture/lab/internals/08-costs/run.py, capture/lab/internals/common/real.py, capture/lab/internals/common/pager.py; libs/checkpoint-sqlite/langgraph/checkpoint/sqlite/__init__.py at langgraph-checkpoint-sqlite 3.1.3; libs/checkpoint/langgraph/checkpoint/memory/__init__.py at langgraph-checkpoint 4.3.2; libs/langgraph/langgraph/channels/delta.py, libs/langgraph/langgraph/_internal/_config.py, and libs/langgraph/langgraph/pregel/_checkpoint.py at langgraph 1.2.22; libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0.
