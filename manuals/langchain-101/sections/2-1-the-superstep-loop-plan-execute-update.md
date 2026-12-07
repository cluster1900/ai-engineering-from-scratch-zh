# Superstep 循环：规划、执行、更新

> 请将每个 superstep 视作一次事务：并行写入会按任务路径顺序一并生效，因此绝不要让状态依赖于哪个节点先执行完。

两个并行节点各自向模型请求一个答案，并将其追加到同一个列表中。你的日志显示，大多数运行里 `b` 都比 `a` 先返回，但状态里每次都是 `a` 排在前面。你在状态中看到的顺序是一个排序顺序，运行时在节点开始执行之前就已经把它固定下来了。

读完本节后，你能逐行读懂 superstep 跟踪日志，并根据通道版本预测下一个运行的节点。你也能预测并行写入的合并顺序，并设置计数准确的递归上限。

## 一个循环里的三个阶段 {#s-the-superstep-loop-plan-execute-update-three-phases-in-one-loop}

**Superstep（超步）：** LangGraph 循环的一轮执行。它会规划就绪的任务、执行它们，然后一次性应用所有写入。

这个循环很短。`loop.tick()` 负责规划，`runner.tick()` 运行所有尚无已保存写入的已规划任务，`loop.after_tick()` 则应用这些写入并保存检查点 {{code libs/langgraph/langgraph/pregel/main.py:3081-3105}}。节点永远看不到自己所在 superstep 产生的写入。它读到的都是上一个 superstep 结束时的值。

**规划（Plan）。** `prepare_next_tasks` 会构建两类任务 {{code libs/langgraph/langgraph/pregel/_algo.py:392}}。PULL 任务对应的是这样一种节点：其触发通道持有值，且版本号比该节点上次看到的更新 {{code libs/langgraph/langgraph/pregel/_algo.py:1260-1277}}。PUSH 任务则是 `__pregel_tasks` 通道中等待执行的一条 `Send` {{code libs/langgraph/langgraph/pregel/_algo.py:441-466}}。

**执行（Execute）。** 运行器并行启动这些任务。每当一个任务完成，循环就记录它的写入，并在后台将其交给检查点器。[第 2.3 节](#s-the-checkpoint-write-path-and-durability)会追踪这条写入路径。

**更新（Update）。** 最后一个任务结束后，`apply_writes` 对任务排序、按通道对写入分组，然后以整组写入为参数对每个通道各调用一次 {{code libs/langgraph/langgraph/pregel/_loop.py:732-738}}。随后 `_put_checkpoint` 保存结果 {{code libs/langgraph/langgraph/pregel/_loop.py:774}}。

## 一次完整的智能体运行采集 {#s-the-superstep-loop-plan-execute-update-one-agent-run-captured}

我们对 `langgraph` 1.2.22 的循环函数打了补丁，以记录每次调用。随后我们在 x86 服务器虚拟机上，用 Ollama 运行 temperature 为 0 的 Qwen3 4B 来执行 `create_agent`。提示词是 `Weather in Paris and Oslo?`。模型在第一轮回复中请求了两次 `get_weather` 调用（耗时 3.64 s），并在第二轮回复中给出了答案（耗时 1.59 s）。这些耗时来自有负载的虚拟机上的单次运行，因此只看顺序和计数，不要看秒数。下面是跟踪日志中的第 1 步和第 2 步：

```listing
title: `model` 步骤与 `tools` 步骤的规划、执行与更新
source: capture/lab/internals/01-superstep/trace.txt
lang: text
note: 此次运行的第 1 步和第 2 步。模型写入以及各阶段之间的保存器日志行已省略。
---
[ 12] PLAN step=1 stop=9999 updated_channels=['branch:to:model', 'messages']
        task __pregel_pull model  id=c716c241 path=('__pregel_pull', 'model') triggers=['branch:to:model']
        versions_seen(before)={'__input__': {}, '__start__': {'__start__': 1}}
[ 13] TICK step=1 returns=True status=pending run=['model']
        channel_versions={'__start__': 2, 'branch:to:model': 2, 'messages': 2}
…
[ 15] UPDATE order=["model@('__pregel_pull', 'model')"]
…
        versions_changed={'__pregel_tasks': [None, 3], 'branch:to:model': [2, 3], 'messages': [2, 3]}
        versions_seen_updated={'model': {'branch:to:model': 2}}
        updated_channels=['__pregel_tasks', 'messages']
…
[ 18] PLAN step=2 stop=9999 updated_channels=['__pregel_tasks', 'messages']
        task __pregel_push tools  id=7bd87c87 path=('__pregel_push', 0, False) triggers=['__pregel_push']
        task __pregel_push tools  id=81e79e5c path=('__pregel_push', 1, False) triggers=['__pregel_push']
…
[ 25] UPDATE order=["tools@('__pregel_push', 0, False)", "tools@('__pregel_push', 1, False)"]
```

`create_agent` 会把每个工具调用转换成各自独立的 `Send`，因此两次工具调用变成了 `tools` 节点的两个 PUSH 任务 {{code libs/langchain_v1/langchain/agents/factory.py:2031-2032}}。每个任务都有自己的任务 ID，以及在路径中的专属索引。[图](#fig-2-1)绘出了此次运行全部六个 superstep 及各通道的版本号。

```figure
id: fig-2-1
kind: timeline
title: 一次 create_agent 运行的六个 superstep 与通道版本
claim: 同一 superstep 中的所有写入都会获得相同的新版本号，且节点仅在其触发通道的版本新于上次所见版本时才会运行.
caption: 每一列是一个 superstep，从输入步骤一直到找不到新任务的步骤。琥珀色标签是规划出的任务。在通道行中，实心单元格表示带有新版本号的写入，虚线单元格表示已读取并清空。琥珀色箭头从版本号指向它所触发的任务。 From capture/lab/internals/01-superstep/trace.jsonl.
```

## 版本号决定下一步运行什么 {#s-the-superstep-loop-plan-execute-update-versions-decide-what-runs-next}

**通道版本（Channel version）：** 循环在检查点中为每个通道保存的编号。某个通道在 superstep 中发生变化时，就会获得新的版本号。

规则简单且全局统一。`apply_writes` 找出所有通道中的最高版本号并加 1 {{code libs/langgraph/langgraph/pregel/_algo.py:271-282}}。该 superstep 中发生变化的每个通道都会获得这个相同的编号。在上面的第 1 步中，`messages`、`__pregel_tasks` 和 `branch:to:model` 全部升至版本 3。

**`versions_seen`：** 保存在检查点中的一张映射表，记录每个节点上次运行时看到的各个触发通道的版本号。

`apply_writes` 只会更新触发了该任务的那些通道对应的 `versions_seen` {{code libs/langgraph/langgraph/pregel/_algo.py:262-269}}。第 1 步之后，`model` 已经看过版本为 2 的 `branch:to:model`。到第 3 步时该通道升至版本 4，于是 `model` 再次运行。PUSH 任务的触发器是 `__pregel_push`，它并不是通道，因此跟踪日志中 `tools` 的 `versions_seen` 始终为 `{}`。

有一个细节解释了运行为何会结束。`branch:to:model` 是一个 `EphemeralValue`。当 `model` 读取它时，循环会清空该通道，但仍会赋予它一个新的版本号 {{code libs/langgraph/langgraph/pregel/_algo.py:284-292}}。到了第 4 步，它的版本是 5，而 `model` 只看过版本 4，但通道已经空了。规划阶段要求触发通道同时满足版本号更新且非空，因此没有任务运行，循环随之停止。

## 写入按任务路径顺序合并 {#s-the-superstep-loop-plan-execute-update-writes-merge-in-task-path-order}

`apply_writes` 在应用任何更新之前，会先按任务路径对任务排序 {{code libs/langgraph/langgraph/pregel/_algo.py:256}}。无论任务实际以什么顺序完成，归约器拿到的写入都严格遵循这个顺序。

**我们实测了**这一行为：在 x86 服务器虚拟机上用 Qwen3 4B 对每种情况各跑 3 次。两个并行节点 `a` 和 `b` 各自向模型请求一个回答，并用 `operator.add` 追加到同一个列表。其中一个节点要求生成 60 个词，另一个要求生成 1 个词：

```listing
title: 六次运行、两种完成顺序、一种合并顺序
source: capture/lab/internals/02-channels/trace.txt
lang: text
note: 每对元组是节点名及其模型调用耗时（秒），按节点返回的先后顺序排列。
---
slow node=a: finish order (node, model seconds)=[('a', 5.58), ('b', 5.75)]  merged list=['a', 'b']
slow node=a: finish order (node, model seconds)=[('b', 0.6), ('a', 5.93)]  merged list=['a', 'b']
slow node=a: finish order (node, model seconds)=[('b', 0.6), ('a', 5.85)]  merged list=['a', 'b']
slow node=b: finish order (node, model seconds)=[('b', 5.48), ('a', 5.62)]  merged list=['a', 'b']
slow node=b: finish order (node, model seconds)=[('b', 5.7), ('a', 5.83)]  merged list=['a', 'b']
slow node=b: finish order (node, model seconds)=[('b', 5.67), ('a', 5.8)]  merged list=['a', 'b']
```

模型调用并没有按我们设想的时长返回。单台 CPU Ollama 服务器同时响应两个节点，因此短回答有时会排在长回答后面。6 次运行中有 5 次是 `b` 先返回，但 6 次运行得到的列表全都是 `['a', 'b']`。

PULL 路径排在 PUSH 路径之前。由 `Command(goto=...)` 按名称启动的节点，其写入会先于同一 superstep 中的 `Send` 任务生效。在本次采集中，节点 `a` 让模型说出一个城市并派发 `c` 去查当地天气。规划器把 `c` 列在前面，而更新阶段先应用了 `b`：

```listing
title: 同一 superstep 中的一个 PULL 任务和一个 PUSH 任务
source: capture/lab/internals/06-send-command/trace.txt
lang: text
---
  PLAN step=2: push c path=('__pregel_push', 0, False) triggers=['__pregel_push'] id=5f91e09b; pull b path=('__pregel_pull', 'b') triggers=['branch:to:b'] id=5bbd9a1a
  UPDATE order=["b@('__pregel_pull', 'b')", "c@('__pregel_push', 0, False)"] -> updated=['results'] versions={'__pregel_tasks': [3, 4], 'branch:to:b': [3, 4], 'results': [3, 4]}
```

[图](#fig-2-1b)并排展示了这两种顺序。因此，合并列表的顺序在多次运行之间是稳定的，你可以放心地为它编写测试。这也意味着，只保留最后一个值的归约器最终留下的，是路径排序最靠后的那个任务的值。最慢的那个任务说了不算。

```figure
id: fig-2-1b
kind: comparison
title: 任务完成顺序与写入应用顺序对比
claim: 节点在六次运行中以两种不同顺序返回，但由于 `apply_writes` 按路径排序，六次运行里写入都按先 `a` 后 `b` 的顺序生效.
caption: 每一行是一次运行。左侧是按返回顺序排列的节点及其模型调用耗时（秒）。右侧是 `apply_writes` 采用的顺序。最后一行是包含一个 PULL 任务和一个 PUSH 任务的单个 superstep，虚线框代表 PUSH 任务。 From capture/lab/internals/02-channels/trace.txt and capture/lab/internals/06-send-command/trace.txt.
```

## 递归上限统计的是什么 {#s-the-superstep-loop-plan-execute-update-what-the-recursion-limit-counts}

循环把 `stop` 设为当前步骤加上限再加 1，当步骤超过 `stop` 时就会报错 {{code libs/langgraph/langgraph/pregel/_loop.py:1923}} {{code libs/langgraph/langgraph/pregel/_loop.py:666}}。因此递归上限计数的是 superstep，隐藏的 `__start__` 步骤也算在内。

**我们实测了**这一计数：在 x86 服务器虚拟机上用 Qwen3 4B 对每个上限值各跑一次。提示词要求模型每轮都调用工具：

| `recursion_limit` | 实际运行的 superstep 数 | 报错前的模型调用次数 |
|---|---|---|
| 1 | 2 | 1 |
| 4 | 5 | 2 |
| 5 | 6 | 3 |
| 10 | 11 | 5 |
| 25 | 26 | 13 |

面对新输入时，上限为 k 会运行 k 加 1 个 superstep，模型大约运行 k 除以 2 次。对一个被中断的线程使用上限 4 进行恢复时，共运行了 6 个 superstep，即第 2 步到第 7 步。`create_agent` 在它的图上将默认上限设为 9,999 {{code libs/langchain_v1/langchain/agents/factory.py:1902}}，而原生 `StateGraph` 的默认上限是 10,007 {{code libs/langgraph/langgraph/_internal/_config.py:42-44}}。

## 实践建议 {#s-the-superstep-loop-plan-execute-update-what-to-do-with-this}

当顺序无关紧要时，编写结果不依赖顺序的归约器，例如求和或集合并集。当顺序有意义时，请依赖任务路径顺序并为其编写测试，因为它是稳定的。绝不要把日志里的完成时间顺序当成状态的顺序。

只要有两个并行节点可能写入同一个键，即使你预期每次只有一个写入方，也要给该键配一个归约器。[第 2.2 节](#s-channels-and-colliding-writes)会展示漏掉一个归约器会对线程造成什么后果。

给智能体设置上限时，请按模型调用次数而非步骤数来算。如果预算是 n 次模型调用，就把 `recursion_limit` 设为 2n。每个 `before_model` 或 `after_model` 钩子节点在每次模型调用时都会多占一个 superstep，因此也要一并加上。

```takeaways
- 用版本号读跟踪日志：只要节点的触发通道新于其 `versions_seen` 记录，该节点就会运行。
- 并行写入总是按任务路径顺序合并，且 PULL 先于 PUSH，与任务完成顺序无关。
- 为每个可能被并行节点写入的状态键配置归约器。
- 将 `recursion_limit` 设为允许的模型调用次数的两倍，再为每次调用经过的每个钩子节点各加一个 superstep。
```

Sources: capture/lab/internals/01-superstep/trace.txt, capture/lab/internals/01-superstep/trace.jsonl, capture/lab/internals/01-superstep/run.py, capture/lab/internals/02-channels/trace.txt, capture/lab/internals/06-send-command/trace.txt, capture/lab/internals/07-create-agent/trace.txt, capture/lab/internals/common/instrument.py, capture/lab/internals/common/real.py; libs/langgraph/langgraph/pregel/main.py, libs/langgraph/langgraph/pregel/_loop.py, libs/langgraph/langgraph/pregel/_algo.py, and libs/langgraph/langgraph/_internal/_config.py at langgraph 1.2.22; libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0.
