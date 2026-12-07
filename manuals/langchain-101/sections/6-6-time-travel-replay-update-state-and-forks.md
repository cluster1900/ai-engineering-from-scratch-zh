# 时间旅行：重放、`update_state` 与分叉

> 从过去检查点发起的重放会重新执行之后的每个节点，而 `update_state` 会在旧分支旁新建一条分支，因此两者都不会读取旧结果，也不会抹掉历史。

一个 agent 对银行卡扣了款，你想看看换一条指令它会怎么做。你从历史里挑出一个更早的检查点并从那里重新运行。结果银行卡被扣了第二次款，因为重放并不会读取之前的工具结果，而是会再次调用该工具。

读完本节后，你能列出线程的历史记录、从任意检查点重放并用 `update_state` 创建分叉，也能准确指出哪些节点会重新执行。

## 线程的历史记录 {#s-time-travel-replay-update-state-and-forks-the-history-of-a-thread}

**状态历史（State history）：** 由 `get_state_history(config)` 返回的单个线程的检查点列表，按从新到旧排序。

套件里的 agent 只有一个 `charge` 工具，用来记录每次扣款金额。输入 `Charge 10.` 跑完一轮后保存了五个检查点。每个检查点都记录了父检查点，而最新的那个没有下一个节点：

```listing
title: 一轮运行的历史记录
source: capture/out/30-state-history-forks.txt
lang: json
note: 仅保留前两个检查点的步数、来源、下一节点和 id，省略了消息内容。
---
  "step": 3,
  "source": "loop",
  "next": [],
  "checkpoint_id": "<uuid-1>",
  "parent_checkpoint_id": "<uuid-2>",
…
  "step": 2,
  "source": "loop",
  "next": [
    "model"
  ],
  "checkpoint_id": "<uuid-2>",
  "parent_checkpoint_id": "<uuid-3>",
```

每条记录的 `config` 都包含 `thread_id`、`checkpoint_ns` 和 `checkpoint_id`。下面所有调用都以这个 `config` 作为检查点地址。

## 重放 {#s-time-travel-replay-update-state-and-forks-replay}

**重放（Replay）：** 以指向过去检查点的 `config` 调用 `invoke(None, config)`。运行会从该检查点起步，重新执行其 `next` 中的节点。

套件从 `next` 为 `tools` 的那个检查点发起重放。工具又执行了一次，线程上的检查点数量从 5 个增加到了 8 个：

```listing
title: 从 `tools` 之前的检查点重放
source: capture/out/30-state-history-forks.txt
lang: text
---
charge calls so far (the tool ran again on replay):
[
  10,
  10
]

checkpoints on the thread now: 8
```

模型收到与首次运行相同的消息。在温度为 0 时，它给出了同样的回答 `The card has been successfully charged with 10 units.`，而银行卡上产生了两笔扣款。开启采样时，模型在重放中可能给出不同回答。时间旅行文档也做了同样说明：重放会重新执行节点，连同其中的模型调用、API 请求和中断一起重新执行 {{docs oss/python/langgraph/use-time-travel}}。

## `update_state` 创建分叉 {#s-time-travel-replay-update-state-and-forks-update-state-makes-a-fork}

**分叉（Fork）：** 以某个过去检查点为父节点的新检查点。从它继续执行会在旧分支旁形成一条新分支，旧检查点全部保留。

`update_state(config, values)` 会把 `values` 写入 `config` 所指检查点之后的一个新检查点。这次更新会经过 reducer 处理，就像某个节点返回的一样。套件往第一个 `model` 检查点追加了一条用户消息：

```listing
title: 追加一条用户消息的分叉
source: capture/s_persist.py
lang: python
---
    first_model = next(s for s in reversed(states) if s.next == ("model",))
    forked = agent.update_state(first_model.config, {"messages": [{"role": "user", "content": "Actually, charge 99."}]})
```

新检查点的来源是 `update`，步数为 1，父检查点是第 0 步检查点，其 `next` 仍是 `model`。从这个检查点运行后扣款 99，而第一条分支的扣款记录依然留在列表中：

```listing
title: 分叉检查点及从它发起的运行
source: capture/out/30-state-history-forks.txt
lang: json
note: 分叉检查点精简为步数、来源、下一节点和父检查点，随后是运行后的扣款记录。
---
  "step": 1,
  "source": "update",
  "next": [
    "model"
  ],
  "checkpoint_id": "<uuid-6>",
  "parent_checkpoint_id": "<uuid-4>",
…
charge calls:
[
  10,
  10,
  99
]
```

时间旅行文档提醒，`update_state` 并不会回滚线程 {{docs oss/python/langgraph/use-time-travel}}。此时这条线程上共有三条分支：首次运行、重放和分叉。

## 用 `as_node` 以节点身份写入 {#s-time-travel-replay-update-state-and-forks-write-as-a-node-with-as-node}

`update_state` 支持传入 `as_node`，用来声明这次更新算作哪个节点的输出。随后 LangGraph 会像该节点刚执行完一样选择下一个节点。套件里的 agent 通过 `interrupt_before=["tools"]` 在 `tools` 之前暂停，接着以 `tools` 节点的身份手动写入工具结果，运行便继续流向 `model`：

```listing
title: 手动写入的工具结果
source: capture/out/30-state-history-forks.txt
lang: json
---
[
  "human: Charge 5.",
  "ai: ",
  "tool: charged 5 by hand",
  "ai: It seems there was a misunderstanding. I cannot perform actions like charging a card manually. If you'd like, I can assist you with other tasks or help guide you through the correct process. Let me know how I can assist!"
]

charge calls (unchanged):
[
  10,
  10,
  99
]
```

工具本身并没有执行。模型随后回复称自己无法手动扣款，显然误解了手动写入的结果文本。这类手动结果应尽量沿用工具原本的措辞，例如 `charged 5`。当人工在 agent 外部完成了工具的工作时，就可以用这种做法，但写入的 `ToolMessage` 必须带上等待中调用的 `tool_call_id`。

## 检查点地址必须完整 {#s-time-travel-replay-update-state-and-forks-the-address-must-be-complete}

`update_state` 需要完整的检查点地址。实验里只传包含 `thread_id` 和 `checkpoint_id` 的配置调用它，结果抛出了 `KeyError: 'checkpoint_ns'`。请直接传入 `get_state_history` 条目自带的 `config`，或在不含子图的图上显式补上 `"checkpoint_ns": ""`。

## 实验统计的计数 {#s-time-travel-replay-update-state-and-forks-what-the-lab-counted}

**我们测量了** Mac 上配合 `InMemorySaver` 的重放与分叉行为，每种情况各跑一次。一张图顺序执行 `a`、`b`、`c` 三个节点，每个节点给 `x` 加 1。首次运行保存了 5 个检查点。从 `b` 之前的检查点重放时，`b` 和 `c` 各运行一次，`a` 运行 0 次，并新增了 3 个检查点，其中有一个的来源为 `fork`。

对同一个检查点调用 `update_state` 把 `x` 设为 100 时，没有任何节点运行，新增了一个来源为 `update` 的检查点，并且保留了所有旧检查点。随后从它继续运行，`b` 和 `c` 各执行一次，结束时 `x` 为 102。此时线程在三条分支上共保存了 11 个检查点。[图](#fig-6-6)绘制了它们的结构。

```figure
id: fig-6-6
kind: tree
title: 一条线程上的三条分支
claim: 从 `b` 之前的检查点发起的重放和 `update_state` 各自在首次运行旁开启新分支，所有旧检查点都会保留.
caption: 从顶部的输入检查点往下读。每个方框代表一个检查点，标注了步数与 `x` 的值。琥珀色方框是重放产生的分叉，紫色方框是 `update_state` 写入的更新。 From capture/lab/summary/replay-fork-mac.json.
```

在 x86 服务器虚拟机上用 Qwen3 4B 和单个工具跑了 3 次，每次计数完全一致。从第 0 步（`next` 为 `model`）重放，发起了 2 次模型调用和 1 次工具调用；从第 1 步（`next` 为 `tools`）重放，发起了 1 次模型调用和 1 次工具调用。也就是说，重放的开销等同于原始运行从该点往后的全部开销。发起重放前，请确认该检查点之后的每个节点都能安全地重复执行。

文档说明，无法时间旅行到默认子图内部节点之间的位置 {{docs oss/python/langgraph/use-time-travel}}。实验尚未在子图内测试时间旅行，这项内容会在下一版中连同[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)的其他待补项一起补充。

```takeaways
- `get_state_history` 按从新到旧排序，直接使用每条记录的 `config` 作为检查点地址。
- 重放会重新运行之后的每个节点，包括其中的模型调用和工具调用。
- 用 `update_state` 为线程创建分叉，并记住所有旧检查点都会保留。
- 传入 `as_node="tools"` 来写入人工在外部完成的工具结果。
- 调用 `update_state` 时传入历史记录中的完整 `config`，不要漏掉 `checkpoint_ns`。
```

Sources: capture/s_persist.py, capture/out/30-state-history-forks.txt; capture/lab/summary/replay-fork-mac.json, capture/lab/T17-claims-mac/02-replay-and-fork.jsonl, capture/lab/summary/replay-fork-x86.json, capture/lab/T17-claims-x86/01-claims.jsonl; libs/langgraph/langgraph/pregel/main.py and libs/checkpoint/langgraph/checkpoint/memory/__init__.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/use-time-travel).
