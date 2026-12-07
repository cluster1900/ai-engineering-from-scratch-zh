# 检查点器与线程：短期记忆

> 检查点器在每一步之后保存线程状态，从而让同一个 `thread_id` 上的下一轮对话从最新的检查点继续，即使经历重启也不例外。

你用 `create_agent` 搭了一个对话助手，用户问「我刚才问了你什么？」。智能体一无所知，因为每次 `invoke` 都从空状态开始。原因不在模型。只要没有组件负责保存状态，智能体在两次运行之间就不会保留任何信息。

读完本节后，你能为智能体配置短期记忆、读取检查点，并为多线程并发场景规划 Postgres 保存器的连接规模。

## 跨两轮对话的线程 {#s-checkpointers-and-threads-a-thread-across-two-turns}

**检查点器：** 在每一步之后保存图状态、并在下一次运行开始时加载最新检查点的对象。`InMemorySaver`、`SqliteSaver` 和 `PostgresSaver` 都是检查点器。

**线程：** 保存在同一个 `thread_id` 下的一系列检查点。一个线程就是一段对话，对它的每次 `invoke` 就是一轮对话。

采集套件在线程 `memory-thread` 上运行了两轮对话：

```listing
title: 同一线程上的两轮对话
source: capture/s_persist.py
lang: python
---
def two_turns(cap, checkpointer, name):
    m = llm(name)
    agent = create_agent(m, tools=[add], checkpointer=checkpointer)
    cfg = thread(name)
    agent.invoke(ask("What is 2 + 3?"), cfg)
    out = agent.invoke(ask("What did I ask you?"), cfg)
```

第二轮只传入了一条新消息，模型收到的却是第一轮的完整对话加上这条新消息：

```listing
title: 模型在第 2 轮收到的消息
source: capture/out/28-checkpoint-memory.txt
lang: json
---
what the model received on turn 2:
[
  "human: What is 2 + 3?",
  "ai: calls add",
  "tool: 5",
  "ai: 2 + 3 = 5.",
  "human: What did I ask you?"
]
```

Qwen3 4B 回答了 `You asked what 2 + 3 is, and I calculated that it equals 5.`。

可见短期记忆就是保存在检查点里的消息列表。`add_messages` 归约器会把新的人类消息追加进去，每次模型调用都会拿到整个列表。长线程带来的成本见[第 5.5 节](#s-context-engineering-and-summarization)。

启用检查点器后，运行必须提供 `thread_id`。如果不传，智能体在开始运行前就会报错：

```listing
title: 启用检查点器但未提供 `thread_id`
source: capture/out/28-checkpoint-memory.txt
lang: text
---
raised builtins.ValueError: Checkpointer requires one or more of the following 'configurable' keys: thread_id, checkpoint_ns, checkpoint_id
```

新的 `thread_id` 从空状态开始。采集套件在同一个保存器上用 `other-thread` 运行了第二个智能体，它只看到了自己的问题。被问到 `What did I ask you?` 时，模型回答这是双方的第一次交流。调用 `delete_thread("memory-thread")` 删除了第一个线程的全部 8 个检查点。

你不需要预先创建线程，第一个检查点会自动创建它。检查点器文档页称运行前必须先创建线程，那条规则其实属于 Agent Server API {{docs oss/python/langgraph/checkpointers}}。本手册将其记录为冲突 D118。

## 检查点里存了什么 {#s-checkpointers-and-threads-what-a-checkpoint-holds}

**检查点元组：** 检查点器针对单个检查点返回的结构，包含它的 `config`、`metadata`、`checkpoint` 本体、父检查点的配置以及待定写入。

```listing
title: 该线程的最新检查点
source: capture/out/28-checkpoint-memory.txt
lang: json
note: 通道版本号已删节。
---
{
  "config": {
    "configurable": {
      "thread_id": "memory-thread",
      "checkpoint_ns": "",
      "checkpoint_id": "<uuid-1>"
    }
  },
  "metadata": {
    "source": "loop",
    "step": 6,
    "parents": {},
    "ls_integration": "langchain_create_agent"
  },
  "checkpoint keys": [
    "channel_values",
    "channel_versions",
    "id",
    "ts",
    "updated_channels",
    "v",
    "versions_seen"
  ],
  "channel_values keys": [
    "__pregel_tasks",
    "messages"
  ],
…
  "v": 4
}
```

`channel_values` 保存状态本身，这里就是 `messages` 列表。`channel_versions` 和 `versions_seen` 告诉循环哪些节点有新输入，因此恢复执行时能准确运行下一个节点。`checkpoint_ns` 在顶层图中为空，在子图中则标明父节点名称。

## 跨重启的 `SqliteSaver` {#s-checkpointers-and-threads-sqlitesaver-across-a-restart}

`InMemorySaver` 把检查点保存在进程内存中。持久化文档页说明，进程一旦重启这些检查点就会丢失 {{docs oss/python/langgraph/persistence}}。它只适用于测试。要让线程跨越重启，必须使用文件或数据库。采集套件在 `SqliteSaver` 上运行了两轮，关闭连接，再用一个新的智能体重新打开同一个文件：

```listing
title: 重新打开文件并继续该线程
source: capture/s_persist.py
lang: python
---
    with SqliteSaver.from_conn_string(path) as saver:
        agent = create_agent(llm("after-restart"), tools=[add], checkpointer=saver)
        out = agent.invoke(ask("Remind me what my first question was."), thread("sqlite-thread"))
```

第三轮拿到了之前全部 6 条消息，模型回答了 `Your first question was, "What is 2 + 3?"`。该 SQLite 文件包含两张表：`checkpoints` 和 `writes`：

```listing
title: 三轮对话后的两张表
source: capture/out/29-checkpoint-sqlite.txt
lang: text
---
checkpoints: 11 rows, columns ['thread_id', 'checkpoint_ns', 'checkpoint_id', 'parent_checkpoint_id', 'type', 'checkpoint', 'metadata']

writes: 13 rows, columns ['thread_id', 'checkpoint_ns', 'checkpoint_id', 'task_id', 'task_path', 'idx', 'channel', 'type', 'value']
```

**待定写入：** 任务在某一步中写出的值，保存在 `writes` 表中，归属于该步骤起始时的检查点。恢复执行时，LangGraph 会应用最后一个检查点的待定写入，而不会重新执行那些任务。

主循环会在每个任务完成时于后台保存其待定写入，且不会等待该调用返回 {{code libs/langgraph/langgraph/pregel/_loop.py:523-551}}。因此，一条待定写入可能比它所属步骤的检查点更晚到达保存器。[第 2.3 节](#s-the-checkpoint-write-path-and-durability)的追踪记录展示了在 `SqliteSaver` 配合 `durability="sync"` 时，模型写入在检查点之后才落盘。这个顺序本身无害，因为检查点里已经包含了该值。真正有风险的时间窗口出现在步骤更早阶段，[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)对此做了实测。

每一轮都以一个 `source` 为 `input` 的检查点开场，步骤编号在轮次之间连续递增。[图](#fig-5-2)绘制了这 11 行记录。

```figure
id: fig-5-2
kind: timeline
title: SQLite 文件中同一线程的三轮对话
claim: 每一轮先新增一个 input 检查点，随后每步新增一个 loop 检查点，步骤编号跨越轮次与重启持续递增.
caption: 沿步骤轴从左向右阅读。每个标记对应 checkpoints 表中的一行。琥珀色标记是 input 检查点，青色标记是 loop 检查点。 From capture/out/29-checkpoint-sqlite.txt.
```

每一行的 `type` 都是 `msgpack`。这是检查点使用的序列化器，[第 5.6 节](#s-serialization-of-state-and-what-does-not-round-trip)展示了它能完整保留哪些类型。

## 单个 Postgres 保存器上的多线程并发 {#s-checkpointers-and-threads-many-threads-on-one-postgres-saver}

服务器会在同一个检查点器上同时运行许多线程。关键问题是它需要多少数据库连接。

**我们实测了**这一场景：在 32 vCPU、48 GiB 内存的 x86 服务器虚拟机上，使用 PostgreSQL 16.15 上的 `AsyncPostgresSaver`，搭配 CPU 上由 Ollama 运行的 Qwen3 4B。单个 asyncio 进程分别并发运行 1、4、16 和 64 个线程，每个组合测两次，分别使用单连接和容量 20 的连接池。每个线程执行两次智能体运行，每次运行包含两次模型调用和一次工具调用。全部 680 次运行都给出了正确答案，0 次出错。从 4 个线程起，每个组合都由模型决定整体速率，维持在每秒 0.42 到 0.44 次模型调用。因此，64 个线程各跑两轮无论使用单连接还是连接池都耗时 587 到 589 s。

保存器的中位延迟一直很快。在每个组合中，`aput` 耗时 2.8 到 4.5 ms，`aput_writes` 耗时 3.7 到 5.8 ms。在 64 线程下，`aput` 的 p99 在单连接下为 318 和 450 ms，在连接池下为 254 和 273 ms。这些耗时在客户端测得，包含事件循环的等待时间。请把它们当作客户端 p99 来看，不要把两组配置间的差异解读为连接池带来的效果。连接池最多打开了 21 条连接，每次采样时活跃连接最多 3 条。

```figure
id: fig-5-2b
kind: chart
title: 按并发线程数统计单个 AsyncPostgresSaver 的每秒运行数与检查点写入 p99
claim: 在 Qwen3 4B 和 64 线程下，单连接与 20 连接池均达到每秒 0.22 次运行，aput p99 也未能将两者区分开.
caption: 每个点代表一次运行，每个刻度测两次。每条折线连接同一种连接配置的均值。左图给出每秒运行数，右图在对数刻度上给出 aput 的 p99 延迟（ms）。横轴为并发线程数，同样采用对数刻度。 From capture/lab/summary/concurrency-x86-real.json.
```

当模型跑在 CPU 上时，远在保存器成为瓶颈之前，模型就已经限制住了吞吐量。按实际并发线程数配置连接池大小即可。我们的 p99 数据并未表明连接池降低了检查点写入的尾部延迟。在同一个线程仍在运行时发起第二次运行则属于另一类问题，即并发重复输入（double texting），[第 8.1 节](#s-agent-server-langgraph-dev-up-and-deploy)在 Agent Server 语境下对此展开讨论。

```takeaways
- 对同一段对话的每一轮，都传入检查点器和相同的 `thread_id`。
- 仅在测试中使用 `InMemorySaver`，因为进程重启会丢失其全部线程。
- 用新的 `thread_id` 开启新线程，用 `delete_thread` 删除已有线程。
- 通过 `channel_values` 读取状态，通过 `metadata` 中的 `step` 和 `source` 查看当前在线程中的位置。
- 为 `AsyncPostgresSaver` 配置连接池，并预期吞吐瓶颈通常在模型而非保存器。
```

Sources: capture/s_persist.py, capture/common.py, capture/out/28-checkpoint-memory.txt, capture/out/29-checkpoint-sqlite.txt; capture/lab/summary/concurrency-x86-real.json, capture/lab/T16-concurrency-x86-real/01-levels.jsonl, capture/lab/T16-concurrency-x86-real/t16r_conc.py, capture/lab/internals/03-checkpoint/trace.txt; libs/langgraph/langgraph/pregel/_loop.py at langgraph 1.2.22; libs/checkpoint/langgraph/checkpoint/base/__init__.py, libs/checkpoint/langgraph/checkpoint/memory/__init__.py, and libs/checkpoint-sqlite/langgraph/checkpoint/sqlite/__init__.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/persistence, oss/python/langgraph/checkpointers, oss/python/langchain/short-term-memory).
