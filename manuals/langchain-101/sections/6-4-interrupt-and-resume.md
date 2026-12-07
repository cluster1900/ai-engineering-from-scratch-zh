# `interrupt` 与 `resume`

> `interrupt` 会保存当前运行并把问题返回给调用方，而 `Command(resume=...)` 会带着答案从暂停节点的第一行重新执行。

你往图里加了一个审核步骤。节点先写一行日志，再请求人工批准，最后记录结论。人工回复后，那行日志却出现了两次。节点并没有从提问处接着往下走，而是从自己的第一行重新跑了一遍。

读完本节后，你能用 `interrupt` 暂停节点、用 `Command(resume=...)` 恢复它并指出哪些代码会执行两次，还能说出暂停或恢复行为出乎意料的四种情况。

## 发起提问的节点 {#s-interrupt-and-resume-a-node-that-asks-a-question}

**中断（Interrupt）：** 节点内对 `interrupt(value)` 的调用。它会停止当前运行、保存检查点，并将 `value` 作为问题交给调用方。

套件图包含两个节点：`write` 生成草稿，`review` 请求批准，`runs` 记录节点执行到的每一行：

```listing
title: `review` 节点
source: capture/s_persist.py
lang: python
---
    def review(state):
        runs.append("review before interrupt")
        answer = interrupt({"question": "Approve this draft?", "draft": state["draft"]})
        runs.append(f"review after interrupt: {answer}")
        return {"verdict": "approved" if answer == "yes" else f"rejected: {answer}"}
```

这张图使用 `InMemorySaver` 作为 checkpointer。首次带 `version="v2"` 调用 `invoke` 返回了一个中断，并且状态显示下一个要运行的节点是 `review`：

```listing
title: 运行等待时的中断与状态
source: capture/out/32-interrupt-resume.txt
lang: json
note: 状态块已精简为 `next` 键。
---
interrupts:
[
  {
    "value": {
      "question": "Approve this draft?",
      "draft": "Ship v2 on Friday."
    },
    "id": "<hex-1>",
    "response_schema": null
  }
]

state:
{
  "next": [
    "review"
  ],
```

中断的值必须可 JSON 序列化 {{docs oss/python/langgraph/interrupts}}。使用默认的 `invoke` 时，中断会在返回结果的 `__interrupt__` 键下返回 {{docs oss/python/langgraph/interrupts}}。

## 恢复会从节点顶部重新运行 {#s-interrupt-and-resume-the-resume-runs-the-node-from-its-top}

**恢复（Resume）：** 在与暂停相同的线程上，以 `Command(resume=value)` 作为输入调用 `invoke` 或 `stream`。此时节点里的 `interrupt` 调用会返回 `value`。

传入 `"yes"` 恢复后，运行以 `approved` 结论结束。节点执行行日志展示了实际运行过的代码：

```listing
title: 节点实际执行到的各行
source: capture/out/32-interrupt-resume.txt
lang: json
---
node runs:
[
  "write",
  "review before interrupt",
  "review before interrupt",
  "review after interrupt: yes"
]
```

`write` 只运行了一次，因为它在暂停前就已完成。`review` 运行了两次，`interrupt` 之前的那行代码在两次运行中都执行了。中断文档的说法一致：运行时会从头重新启动该节点 {{docs oss/python/langgraph/interrupts}}。[图](#fig-6-4)画出了这两次调用。

```figure
id: fig-6-4
kind: sequence
title: 一次中断与一次恢复
claim: 恢复会从 `review` 的第一行重新执行，所以 `interrupt` 之前的代码行运行了两次，而 `write` 不会再运行.
caption: 从上往下逐行阅读。青色箭头表示检查点，琥珀色行表示暂停，下半部分各行属于恢复阶段，右列是执行过的节点函数体日志。 From capture/out/32-interrupt-resume.txt.
```

因此 `interrupt` 之前的代码必须能够安全地重复执行。文档要求中断之前的副作用具备幂等性 {{docs oss/python/langgraph/interrupts}}。可以把副作用移到 `interrupt` 之后，或者拆到审核节点之前的单独节点中。

## 同一个节点里的两个问题 {#s-interrupt-and-resume-two-questions-in-one-node}

一个节点可以多次调用 `interrupt`。套件里的节点先询问标题，再询问正文。首次运行返回了标题问题；传入 `"Release"` 恢复时，节点从头运行，第一个 `interrupt` 返回 `"Release"`，接着第二个 `interrupt` 带着正文问题暂停了运行；再传入 `"Friday"` 恢复，最终完成并得到草稿 `Release: Friday`。

LangGraph 按 `interrupt` 在节点中的位置把每个答案对应到相应的调用。文档警告不要在两次运行之间跳过或重排 `interrupt` 调用，也不要把 `interrupt` 放进 `while True` 循环里 {{docs oss/python/langgraph/interrupts}}。自 `langgraph` 1.2.20 起，同一任务中的每个 `interrupt` 都有独立的 id（见 `langgraph` 1.2.20 发布说明，未在源码中核对）。套件为这两个问题记录到了两个不同的 id。

## 带 schema 校验的回答 {#s-interrupt-and-resume-an-answer-with-a-schema}

`interrupt` 支持传入 `response_schema`。配合 Pydantic 模型时，LangGraph 会在节点拿到答案之前先做校验。套件用 `Verdict` schema 发起提问，其中 `approve` 字段为布尔值。传入 `{'approve': 'maybe'}` 时抛出了异常：

```listing
title: 被 schema 拒绝的回答
source: capture/out/32-interrupt-resume.txt
lang: text
note: 已省略 Pydantic 的帮助链接行。
---
raised pydantic_core._pydantic_core.ValidationError: 1 validation error for Verdict
approve
  Input should be a valid boolean, unable to interpret input [type=bool_parsing, input_value='maybe', input_type=str]
```

抛错之后，运行仍然停留在 `typed` 节点等待，随后传入 `{'approve': True}` 便顺利完成。也就是说，无效答案不会破坏暂停状态，调用方可以重新提问。中断对象还会附带 `Verdict` 的 JSON schema，用户界面可以直接据此渲染表单。

## 需要了解的四种情况 {#s-interrupt-and-resume-four-cases-to-know}

**没有 checkpointer 时的中断。** `interrupt` 的文档字符串说明必须配置 checkpointer {{code libs/langgraph/langgraph/types.py}}。但套件在没有 checkpointer 的情况下编译双问题图并调用 `invoke` 时，并没有抛错，而是返回了输入状态和中断对象：

```listing
title: 没有 checkpointer 时的中断
source: capture/out/32-interrupt-resume.txt
lang: json
---
returned:
{
  "value": {
    "draft": "",
    "verdict": "",
    "edits": []
  },
  "interrupts": [
    {
      "value": "Title?",
      "id": "<hex-5>",
      "response_schema": null
    }
  ]
}
```

没有任何地方保存这次暂停，所以它无法恢复。在没有 checkpointer 时发送 `Command(resume=...)` 会抛出 `RuntimeError`，错误信息为 `Cannot use Command(resume=...) without checkpointer` {{code libs/langgraph/langgraph/pregel/_loop.py}}。套件目前尚未记录该错误，相关捕获会在下一版中连同[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)的其他待补项一起补充。

**恢复一个并未等待的线程。** 套件在审核线程已经结束后又向它发送了 `Command(resume='x')`。这次调用没有抛错，而是直接返回了已完成的状态且不含任何中断，也没有任何节点执行：

```listing
title: 对已结束线程发起恢复
source: capture/out/32-interrupt-resume.txt
lang: json
---
returned:
{
  "value": {
    "draft": "Ship v2 on Friday.",
    "verdict": "approved",
    "edits": []
  },
  "interrupts": []
}
```

答案 `x` 凭空消失了，调用方却得不到任何提示。在发起恢复之前，请先调用 `get_state`，确认 `next` 中有待运行节点且 `tasks` 中包含中断。

**过期答案。** 对已经被恢复消费过的中断再次提交答案，同样会被静默接受并忽略。LangGraph 可以用严格恢复模式拒绝这类重复答案，但在锁定版本中唯一的开关是内部配置键 `__pregel_strict_resume` {{code libs/langgraph/langgraph/_internal/_constants.py}}。它对过期答案的检查仅适用于以中断 id 为键的恢复映射 {{code libs/langgraph/langgraph/pregel/_loop.py:1037-1063}}。该键名以 `__pregel` 开头，应视作私有接口，不要依赖它。

**我们测量了**在 x86 服务器虚拟机上用 Qwen3 4B 运行这两种模式的结果，每种情况各跑 3 次。每一步都在基于 `SqliteSaver` 的新进程中执行。处于 `per_call` 模式的 agent 发起了两次需要审批的调用。第一次恢复按中断 id 批准了其中一次调用，第二次恢复又发送了完全相同的答案。开启 `__pregel_strict_resume` 时，3 次运行中有 3 次在第二次恢复时抛出了 `UnknownInterruptError: Unknown or already-consumed interrupt`。

未开启该开关时，3 次运行中有 3 次在第二次恢复时既没有抛错也没有执行任何操作。在每次运行中，`send_email` 和模型都各只执行了一次。

**`NodeInterrupt`。** 旧代码会在节点里抛出 `NodeInterrupt`。该类在锁定版本中已弃用，弃用警告指向 `interrupt` {{code libs/langgraph/langgraph/errors.py}}。

```takeaways
- 确保 `interrupt` 之前的代码能安全地运行两次，或者将其拆到前一个节点中。
- 在与暂停相同的 `thread_id` 上用 `Command(resume=...)` 恢复运行。
- 调用 `interrupt` 前务必先配置 checkpointer 编译图。
- 发送恢复指令前先检查 `get_state().next` 及其中的中断信息。
- 当答案来自用户界面时，为 `interrupt` 传入 `response_schema`。
- 保证节点内多次 `interrupt` 调用的顺序在每次运行中完全一致。
```

Sources: capture/s_persist.py, capture/out/32-interrupt-resume.txt; capture/lab/summary/approvals-x86.json, capture/lab/T07-approvals-x86/01-cases.jsonl; libs/langgraph/langgraph/types.py, libs/langgraph/langgraph/errors.py, libs/langgraph/langgraph/pregel/_loop.py, and libs/langgraph/langgraph/_internal/_constants.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/interrupts).
