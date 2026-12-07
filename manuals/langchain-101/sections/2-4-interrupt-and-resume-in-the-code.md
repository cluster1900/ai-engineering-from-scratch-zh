# interrupt() 与 Command(resume)：恢复索引与中断 ID

> 恢复会从第一行起重新执行节点（连同其中的模型调用），并按位置顺序匹配回答，因此不要把模型调用放在会中断的节点里，且恢复时始终使用 ID 映射。

你的图同时向两个人提问：一条分支问出行人，另一条分支问审批人。每个节点都先让模型写出自己的问题。两个问题都传到了前端界面。审批人先回复，你的服务端发出 `Command(resume="OK")`。LangGraph 抛出 `RuntimeError`，什么都没有恢复。等你改成用映射把两个回答一起发过去，图跑通了，但账单显示模型把刚才的问题又重新写了一遍。

读完本节后，你能逐行追踪一次恢复在 `interrupt()` 内部如何流转，并预测每次调用会拿到哪个回答。你也能在一次调用中恢复两个等待中的节点，并算清恢复操作会重复触发多少次模型调用。

## `interrupt()` 每次调用做什么 {#s-interrupt-and-resume-in-the-code-what-interrupt-does-on-each-call}

**恢复列表（Resume list）：** 单个任务迄今为止收到的所有回答组成的列表，作为写入保存在 `__resume__` 通道中。

`interrupt()` 在所属任务的暂存区（scratchpad）里维护一个计数器。每次调用时，它取下一个索引，并按顺序尝试三个来源 {{code libs/langgraph/langgraph/types.py:1029-1058}}：

1. 如果任务的恢复列表在该索引位置已有回答，就直接返回该回答。这是对先前问题的重放。
2. 否则，如果恢复命令携带了针对整张图的单个回答，就把它追加到恢复列表、保存列表并返回。
3. 否则，携带新的 `Interrupt` 抛出 `GraphInterrupt`，节点暂停。

**中断 ID（Interrupt id）：** 单个问题的标识符。它是任务命名空间的 `xxh3` 哈希值，对于该任务的第 n 个未回答问题，会在命名空间末尾拼上 `|n` 后再哈希 {{code libs/langgraph/langgraph/types.py:583-589}}。

当任务抛出 `GraphInterrupt` 时，运行器会把问题和恢复列表作为该任务的写入保存下来 {{code libs/langgraph/langgraph/pregel/_runner.py:594-600}}。中断 ID 本身无需存储，循环会根据命名空间和已有回答数重新计算。保存器会把问题作为索引 -3 的写入存到 `__interrupt__` 通道，把每个回答作为索引 -4 的写入存到 `__resume__` 通道 {{code libs/checkpoint/langgraph/checkpoint/base/__init__.py:824}}。

## 同一线程上的三次调用采集 {#s-interrupt-and-resume-in-the-code-three-calls-on-one-thread-captured}

采集所用的图在 `START` 之后并行运行 `ask`、`approve` 和 `other`，然后再进入 `after`。它在 x86 服务器虚拟机上使用 temperature 为 0 的 Qwen3 4B。`ask` 先让模型生成一个问题并调用 `interrupt()`，再让模型生成第二个问题并再次调用 `interrupt()`。`approve` 让模型生成一个问题并调用一次 `interrupt()`。`other` 调用天气工具和模型，从不中断。每个节点都在第一行记录自己的命名空间和恢复列表，并记录每次模型调用。

第一次 `invoke` 返回了两个中断。`other` 执行完毕，其写入也已保存：

```listing
title: 第 1 次运行：两个中断与重新算出的 ID
source: capture/lab/internals/04-interrupt/trace.txt
lang: text
---
  returned interrupt id=462dc352bc169ed50a32e43c579712fb value={'q': 'Which city would you like to visit?'}
  returned interrupt id=11314d20c136a4a3ec3a8a26c24243c9 value={'q': 'Could you please approve a travel budget of 900 EUR for the upcoming business trip to Berlin?'}
…
  recompute id for ask: xxh3_128(task_checkpoint_ns='ask:db8df5fb-7f77-0ac1-61de-e4a38b97c8a0') = 462dc352bc16... matches=True
  recompute id for approve: xxh3_128(task_checkpoint_ns='approve:56f9f439-6fe7-44ef-ec89-762fd2b36cf4') = 11314d20c136... matches=True
```

只传一个裸值来恢复时直接报错，没有任何节点或模型调用运行。循环会统计待处理的中断数量，一旦超过一个，就强制要求传入从 ID 到回答的映射 {{code libs/langgraph/langgraph/pregel/_loop.py:1066-1075}}：

```listing
title: 第 2a 次运行：用单个回答去恢复两个问题
source: capture/lab/internals/04-interrupt/trace.txt
lang: text
---
## run 2a: Command(resume='yes') without an id while 2 interrupts are pending
  raises RuntimeError: When there are multiple pending interrupts, you must specify the interrupt id when resuming. Docs: https://docs.langchain.com/oss/python/lan
```

映射形式成功运行。两个等待节点都从第一行重新执行，并在抵达 `interrupt()` 之前再次调用了模型。`approve` 拿到 `OK` 后结束。`ask` 拿到第一个问题的回答 `A1`，随后向模型请求第二个问题，并带着新 ID 停在那里。`other` 没有重跑，循环直接重新应用了它已保存的写入：

```listing
title: 第 2b 次运行：按 ID 映射传入回答
source: capture/lab/internals/04-interrupt/trace.txt
lang: text
---
## run 2b: Command(resume={ask_id: 'A1', approve_id: 'OK'})
…
    {"node": "ask", "event": "enter (first line)", "ns": "ask:db8df5fb-7f77-0ac1-61de-e4a38b97c8a0", "scratchpad.resume": ["A1"], "null_resume": null}
    {"node": "ask", "event": "model call -> 'Which city would you like to visit?'", "model_s": 1.16}
    {"node": "ask", "event": "interrupt #0 returned 'A1'"}
…
  tick step=1 returns=True to_run=['approve', 'ask'] reapplied(no rerun)=['other']
  returned interrupt id=177b6fc6979f90e1a13103fec68d96fb value={'q': 'How many nights will the traveller stay at A1?'}
  second interrupt id expected = xxh3_128(ns + '|1') = 177b6fc6979f... matches=True
```

第三次调用 `Command(resume='A2')` 不需要传 ID，因为此时只剩一个待回答的问题。`ask` 第三次从头运行：再次让模型生成第一个问题，从恢复列表中重放 `A1`，再让模型生成第二个问题，并从命令中拿到 `A2`。[图](#fig-2-4)绘出了这三次调用。

```figure
id: fig-2-4
kind: timeline
title: 三次调用回答两个并行节点中的三个问题
claim: 每次调用都会从第一行重跑等待中的节点及其模型调用，按索引重放已保存的回答，且绝不会重跑已完成的 `other` 节点.
caption: 每一列按顺序代表一次调用，每一行对应四个节点之一。琥珀色单元格表示停在带 ID 的中断处，青绿色单元格表示完成，虚线单元格表示直接重用已保存的写入。每个单元格中的列表是节点在第一行看到的恢复列表。底部两行统计模型调用次数并列出每次调用保存的检查点。 From capture/lab/internals/04-interrupt/trace.txt.
```

## 重放的代价 {#s-interrupt-and-resume-in-the-code-what-the-replay-costs}

这张图本身只有五处模型提示词：`ask` 里有两处，`approve`、`other` 和 `after` 各一处。但这三次调用一共发起了 9 次模型调用：

```listing
title: 每次图调用触发的模型调用次数
source: capture/lab/internals/04-interrupt/trace.txt
lang: text
---
## model calls per invocation: {'run 1': 3, 'run 2a': 0, 'run 2b': 3, 'run 3': 3}
```

`ask` 的第一个问题被发给模型三次，它的第二个问题和 `approve` 的问题各自被发了两次。在 temperature 为 0 时，重放生成的问题一字不差。但如果模型开启了采样，重放时就可能写出不同的问题。可回答依然是按索引对号入座的，于是用户明明回答的是一个问题，节点看到的却可能是另一个问题。

## superstep 内部不会产生新检查点 {#s-interrupt-and-resume-in-the-code-no-new-checkpoint-inside-a-superstep}

在同一线程上调用了三次，总共却只生成了四个检查点，而不是六个：

```listing
title: 三次调用后的检查点历史
source: capture/lab/internals/04-interrupt/trace.txt
lang: text
---
## checkpoint history (newest first)
  step=2 source=loop next=() id=..bc1c0b7b902f
  step=1 source=loop next=('after',) id=..9a14716dbcea
  step=0 source=loop next=('ask', 'approve', 'other') id=..1ca1bd022200
  step=-1 source=input next=('__start__',) id=..88027e62558c
```

第 2b 次运行结束时 `ask` 仍在等待，因此第 1 步这个 superstep 还没有结束。那些回答和新问题都是作为写入保存在检查点 `1ca1bd022200` 上，紧挨着 `other` 的写入。只有当 superstep 中的全部任务都完成时，才会生成新的检查点。因此，按检查点列出时间点的时间旅行工具不会在同一个节点的两次回答之间显示任何停靠点。

## 实践建议 {#s-interrupt-and-resume-in-the-code-what-to-do}

从 `get_state(config).tasks` 中读取待处理的中断，并用 `Command(resume={id: value})` 回复。只要字典里的每个键都是 `xxh3` 十六进制 ID，不管待处理中断有几个，循环都会把它当作 ID 映射处理 {{code libs/langgraph/langgraph/pregel/_loop.py:1045-1064}}。我们没有对单个中断单独实测映射形式，但请始终使用映射形式，这样日后新增一条带提问的分支时，服务端也不会突然崩溃。

把每个负责生成问题的模型调用挪到它自己的前置节点里，放在调用 `interrupt()` 的节点之前。前置节点执行完后，其写入就会保存下来，恢复时不会重跑它，就像上面的 `other` 一样。这样一来，每次重放看到的问题都完全一致，而且你只需为它付一次费。

让节点里的 `interrupt()` 调用在每次运行时保持相同顺序，不要因为可能变化的条件跳过某一次调用。回答匹配的是索引位置，而不是问题内容。

中断 ID 是问题的稳定标识。它只依赖于任务命名空间，而[第 2.3 节](#s-the-checkpoint-write-path-and-durability)已经实测过，该命名空间在崩溃重启与跨进程后依然不变。请用这个 ID 作为前端界面和数据库中每条问题的主键。

```takeaways
- 即使只有一个问题，也用 `Command(resume={interrupt_id: value})` 来恢复。
- 把生成问题的模型调用放进前置节点，不要留在调用 `interrupt()` 的节点里。
- 保持 `interrupt()` 的调用顺序固定，因为回答是按索引匹配的。
- 把中断 ID 存作你自有数据库中每条问题的主键。
```

Sources: capture/lab/internals/04-interrupt/trace.txt, capture/lab/internals/04-interrupt/run.py, capture/lab/internals/04-interrupt/run1.trace.jsonl, capture/lab/internals/04-interrupt/run2b.trace.jsonl, capture/lab/internals/common/real.py; libs/langgraph/langgraph/types.py, libs/langgraph/langgraph/pregel/_loop.py, libs/langgraph/langgraph/pregel/_algo.py, and libs/langgraph/langgraph/pregel/_runner.py at langgraph 1.2.22; libs/checkpoint/langgraph/checkpoint/base/__init__.py at langgraph-checkpoint 4.3.2.
