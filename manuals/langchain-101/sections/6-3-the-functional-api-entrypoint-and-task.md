# 函数式 API：`@entrypoint` 与 `@task`

> 每次恢复运行时，`@entrypoint` 函数都会从头重新执行，而暂停前已经完成的每个 `@task` 会直接返回已保存的结果，不再重复执行。

你有一个普通的 Python 函数，依次调用三个服务。你希望它能停下来等待人工确认，并且在重启后继续运行。把它重写成节点和边会改动原本已经跑通的代码。函数式 API 保留这个函数本身，只在它的调用周围加上检查点。

读完本节后，你能把函数改造成带 `@task` 调用的 `@entrypoint`，也能预测恢复时会重新执行哪些调用，并在多次运行之间保留一个值。

## 入口函数与其任务 {#s-the-functional-api-entrypoint-and-task-the-entrypoint-and-its-tasks}

**入口（Entrypoint）：** 用 `@entrypoint` 装饰的函数。LangGraph 把它当作单节点图来运行，当你传入 checkpointer 时，它会在对应线程上保存检查点。

**任务（Task）：** 用 `@task` 装饰的函数。调用它会立即返回一个 future，任务完成后 LangGraph 会保存它的结果。

套件里的工作流用三个任务分别把三个数字翻倍，求和后再询问是否保留总和。这次提问通过任务内部的 `interrupt` 发起：

```listing
title: 包含三个任务与一次提问的入口函数
source: capture/s_graph.py
lang: python
---
    @task
    def double(x: int) -> int:
        runs.append(f"double({x})")
        return x * 2

    @task
    def ask_human(total: int) -> str:
        return interrupt({"total": total, "question": "Keep it?"})

    @entrypoint(checkpointer=InMemorySaver())
    def workflow(numbers: list[int]) -> dict:
        futures = [double(n) for n in numbers]
        total = sum(f.result() for f in futures)
        answer = ask_human(total).result()
        return {"total": total, "answer": answer}
```

三次 `double` 调用在第一个 `result()` 之前就同时启动了全部三个任务，随后每个 `result()` 分别等待其中一个任务完成。

函数式 API 文档为这类代码定了三条规则 {{docs oss/python/langgraph/functional-api}}。入口函数接收一个位置参数。配置了 checkpointer 时，入口函数的输入输出以及每个任务的输出都必须可 JSON 序列化。任务只能从入口函数、另一个任务或图的节点中调用。

## 首次运行在任务内部暂停 {#s-the-functional-api-entrypoint-and-task-the-first-run-stops-inside-a-task}

首次运行把 1、2 和 3 分别翻倍，求和得到 12，然后停在了提问处。带上 `version="v2"` 调用 `invoke` 时，返回值与中断会分开返回：

```listing
title: 工作流的首次运行
source: capture/out/35-functional-api.txt
lang: json
---
{
  "value": {},
  "interrupts": [
    {
      "value": {
        "total": 12,
        "question": "Keep it?"
      },
      "id": "<hex-1>",
      "response_schema": null
    }
  ]
}

task runs:
[
  "double(1)",
  "double(2)",
  "double(3)"
]
```

此时 `value` 为空，因为函数还没有返回。

## 恢复运行会复用已完成的任务 {#s-the-functional-api-entrypoint-and-task-the-resume-restores-finished-tasks}

在同一线程上发送 `Command(resume="yes")` 会让 `workflow` 从第一行重新运行。三次 `double` 调用直接返回已保存的结果，`double` 的函数体不会再执行。`ask_human` 从 `interrupt` 拿到 `"yes"`，随后函数返回：

```listing
title: 工作流的恢复运行
source: capture/out/35-functional-api.txt
lang: json
---
{
  "total": 12,
  "answer": "yes"
}

task runs:
[
  "double(1)",
  "double(2)",
  "double(3)"
]
```

任务执行记录列表仍然只有三条。文档的说法一致：恢复会从入口函数顶部重新开始，而 checkpointer 会直接交回已完成任务的结果 {{docs oss/python/langgraph/functional-api}}。[图](#fig-6-3)画出了这两次运行。

```figure
id: fig-6-3
kind: sequence
title: 一个入口函数的两次运行
claim: 恢复会从顶部重新运行 `workflow`，三个 `double` 任务不执行函数体而直接返回已保存结果，只有 `ask_human` 会再次运行.
caption: 上半部分是第 1 次运行，下半部分是第 2 次运行。青色箭头表示已保存的结果，琥珀色行表示中断，右列是实际执行过的任务函数体日志。 From capture/out/35-functional-api.txt.
```

正如文档所说，直接写在入口函数里的代码不是任务，所以每次恢复都会重新执行。套件里的求和就属于这类代码，而套件只记录了任务的执行。请把每个副作用放进任务中，这样恢复时就能直接沿用已保存的结果。不过，如果在副作用发生之后、结果保存之前发生崩溃，任务仍可能再次执行，因此副作用本身也要做成幂等的，正如[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)所示。

新运行的 `updates` 流会为每个完成的任务产出一个分块，以任务名为键。输入 `[5]` 的运行先产出 `{"double": 10}`，随后产出 `__interrupt__` 分块。

## 在线程上跨次保留的值 {#s-the-functional-api-entrypoint-and-task-a-value-that-stays-on-the-thread}

**`entrypoint.final`：** 入口函数的一种返回值，用来把返回给调用方的值与保存在线程上的值分开。保存下来的值会在下一次运行时作为 `previous` 参数传回。

套件里的计数器把每次输入累加到已保存的总和上，返回一句话，但只保存数字：

```listing
title: 保留累计值的计数器
source: capture/s_graph.py
lang: python
---
    @entrypoint(checkpointer=InMemorySaver())
    def counter(n: int, *, previous: int | None = None) -> entrypoint.final[int, int]:
        total = (previous or 0) + n
        return entrypoint.final(value=f"added {n} to {previous}, saved {total}", save=total)
```

在同一线程上依次传入 3、4、5 调用三次，返回了如下值：

```listing
title: 计数器的三次调用
source: capture/out/35-functional-api.txt
lang: json
---
three calls:
[
  "added 3 to None, saved 3",
  "added 4 to 3, saved 7",
  "added 5 to 7, saved 12"
]
```

第一次调用收到的 `previous` 是 `None`，之后的每次调用都收到上一次保存的数字。套件里的返回类型标注 `entrypoint.final[int, int]` 与实际返回的字符串并不匹配，但运行依然成功，因为 LangGraph 不会检查该类型标注。

## 单个节点，而非多节点图 {#s-the-functional-api-entrypoint-and-task-one-node-not-a-graph-of-nodes}

这个工作流的图只有三个节点：`__start__`、`workflow` 和 `__end__`。各个任务不是图节点，因此绘图时完全看不到它们。函数式 API 文档建议新建 agent 和工作流时优先使用 Graph API，而将函数式 API 用于把已有代码中的 agent 包装后运行到 Agent Server 上 {{docs oss/python/langgraph/functional-api}}。

[图](#fig-6-3b)根据 Mermaid 文本绘制了这张图。

```figure
id: fig-6-3b
kind: structure
title: 入口函数对应的图
claim: 入口函数会编译为位于 `__start__` 与 `__end__` 之间的单个节点，各个任务都在该节点内部运行，没有各自的图节点.
caption: 从上往下读。`workflow` 节点运行整个函数，每次任务调用都在它内部发生。 From capture/out/51-draw-functional.txt.
```

任务还可以接收 `retry_policy`、`cache_policy` 和 `timeout` 参数 {{code libs/langgraph/langgraph/func/__init__.py}}。其中 `timeout` 仅对异步任务生效，用在同步任务上会抛出 `ValueError`。套件目前尚未在任务上运行这些参数，相关捕获会在下一版中连同[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)的其他待补项一起补充。

```takeaways
- 把每个副作用放进 `@task` 中，因为入口函数本身的代码在每次恢复时都会重新执行。
- 要有预期：入口函数编译出的图只显示一个节点，不会显示其中的各个任务。
- 配置了 checkpointer 时，保持入口函数和任务的值可 JSON 序列化。
- 用 `entrypoint.final` 和 `previous` 在同一线程的多次运行之间保留状态值。
- 新建 agent 选择 Graph API，包装现有代码时选择函数式 API。
```

Sources: capture/s_graph.py, capture/out/35-functional-api.txt, capture/out/51-draw-functional.txt; libs/langgraph/langgraph/func/__init__.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/functional-api).
