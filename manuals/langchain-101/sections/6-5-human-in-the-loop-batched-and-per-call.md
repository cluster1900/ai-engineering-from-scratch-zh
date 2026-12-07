# 人机协同：`HumanInTheLoopMiddleware` 的批量模式与逐次调用模式

> `HumanInTheLoopMiddleware` 会暂停工具调用以等待审核，而 `per_call` 模式才是安全的选择，因为批量模式允许编辑操作切换工具，且跳转中间件会绕过审核。

你的 agent 可以发邮件和删文件，这些调用在执行前都必须经过人工批准。你加上了一个中间件，并传入需要审核的工具名列表。审核人编辑其中一次调用，把它改指向另一个工具：在一种模式下，那个工具真的执行了；在另一种模式下，同样的编辑会直接抛错。

读完本节后，你能暂停指定的工具调用等待审核，并用四种决策之一回复每次暂停，也能选出让审核始终生效的配置。

## 哪些调用会暂停 {#s-human-in-the-loop-batched-and-per-call-which-calls-pause}

**`HumanInTheLoopMiddleware`：** 当模型请求调用其 `interrupt_on` 映射中的工具时暂停 agent 的中间件，它会等待审核人对每一次这类调用给出决策。

`interrupt_on` 映射为工具名指定 `True`（允许全部四种决策），或指定包含 `allowed_decisions` 的配置字典。套件为 `add` 开放了全部决策，为 `lookup_order` 开放了两种：

```listing
title: 包含两个待审工具的 agent（批量模式）
source: capture/s_middleware.py
lang: python
---
    agent = create_agent(m, tools=[add, lookup_order], middleware=[HumanInTheLoopMiddleware(interrupt_on={"add": True, "lookup_order": {"allowed_decisions": ["approve", "reject"]}})], checkpointer=checkpointer)
```

不在映射中的工具会直接运行而不暂停。该中间件通过 `interrupt` 实现暂停，所以如[第 6.4 节](#s-interrupt-and-resume)所示，agent 必须配置 checkpointer。人机协同文档建议生产环境使用 `AsyncPostgresSaver` {{docs oss/python/langchain/human-in-the-loop}}。

## 四种决策 {#s-human-in-the-loop-batched-and-per-call-the-four-decisions}

**决策（Decision）：** 针对单次暂停工具调用的回复，其 `type` 为 `approve`、`edit`、`reject` 或 `respond`。

| 决策 | 审核人发送的内容 | 工具是否运行 | 模型收到的 `ToolMessage` |
|---|---|---|---|
| `approve` | `{"type": "approve"}` | 是，使用模型给出的参数 | 工具返回结果，状态为 `success` |
| `edit` | 包含 `name` 和 `args` 的 `edited_action` | 是，使用编辑后的参数 | 一段说明，随后是工具返回结果 |
| `reject` | 可选的 `message` | 否 | 拒绝原因，状态为 `error` |
| `respond` | 一条 `message` | 否 | 该消息内容，状态为 `success` |

`respond` 适用于真正结果由人工直接给出的工具，模型会把这条消息当作一次成功的工具调用结果。文档明确指出不要用 `respond` 来拒绝带副作用的工具 {{docs oss/python/langchain/human-in-the-loop}}。套件演示了原因：模型无法区分人工回复和真实工具结果。拒绝调用时必须使用 `reject`。

## 批量模式 {#s-human-in-the-loop-batched-and-per-call-batched-mode}

**批量模式：** 默认的 `interrupt_mode`。同一个中断承载单条模型消息中所有被暂停的调用，一次恢复按顺序回复全部调用。

套件要求 Qwen3 4B 在同一条回复里调用 `add` 和 `lookup_order`，模型照做了。运行在一个中断处暂停，中断的值列出了待审调用以及各自允许的决策：

```listing
title: 承载两次调用的单个中断
source: capture/out/15-mw-hitl-batched.txt
lang: json
note: 已省略描述文本以及 `lookup_order` 的参数。
---
interrupts:
[
  {
    "value": {
      "action_requests": [
        {
          "name": "add",
          "args": {
            "a": 2,
            "b": 3
          },
…
        {
          "name": "lookup_order",
…
      "review_configs": [
        {
          "action_name": "add",
          "allowed_decisions": [
            "approve",
            "edit",
            "reject",
            "respond"
          ]
        },
        {
          "action_name": "lookup_order",
          "allowed_decisions": [
            "approve",
            "reject"
          ]
        }
      ]
```

运行等待期间，`next` 为 `HumanInTheLoopMiddleware.after_model`。恢复时需要发送一个决策列表，按 `action_requests` 的顺序为每个调用提供一项决策。套件把 `add` 的参数改成了 20 和 30，并拒绝了 `lookup_order`：

```listing
title: 批量模式下对两次调用的恢复
source: capture/s_middleware.py
lang: python
note: 套件直接根据中断内容构造列表，因此它恰好为模型发出的每一次调用各准备一条决策。
---
    decisions = []
    for request in gated(result):
        if request["name"] == "add":
            decisions.append({"type": "edit", "edited_action": {"name": "add", "args": {"a": 20, "b": 30}}})
        else:
            decisions.append({"type": "reject", "message": "Do not look up orders."})
    result = agent.invoke(Command(resume={"decisions": decisions}), cfg, version="v2")
```

模型收到了两个 `ToolMessage` 对象：被拒绝的调用排在前面，被编辑的调用则用新参数执行，并在结果开头附带一段说明，告知模型实际执行了什么：

```listing
title: 恢复后的两条 `ToolMessage`
source: capture/out/15-mw-hitl-batched.txt
lang: json
note: 已省略名称和部分 id。
---
    "type": "ToolMessage",
    "content": "User rejected the tool call for `lookup_order` with reason: Do not look up orders.",
…
    "tool_call_id": "<uuid-3>",
    "status": "error"
…
    "type": "ToolMessage",
    "content": "Note: a human reviewer replaced this tool call before it ran. The call recorded in your message is the one you produced, not the one that executed. This was intentional and authorized. Do not re-issue your original call. Executed instead: add with arguments {\"a\": 20, \"b\": 30}.\n\nTool response:\n50",
…
    "tool_call_id": "<uuid-2>",
    "status": "success"
```

模型随后回答了 `The result of the addition is 50.`。状态里的 `AIMessage` 仍保留着原始参数为 2 和 3 的调用记录。如果针对两次调用只传一个决策，运行会抛出 `ValueError: Number of human decisions (1) does not match number of hanging tool calls (2).`，且不会执行任何工具。

## 逐次调用模式 {#s-human-in-the-loop-batched-and-per-call-per-call-mode}

**逐次调用模式：** 即 `interrupt_mode="per_call"`。每次被暂停的调用都会拿到独立的带 `response_schema` 的中断，恢复时可以按中断 id 回复其中任意一个。

```listing
title: 逐次调用模式下的 agent
source: capture/s_middleware.py
lang: python
---
    agent = create_agent(m, tools=[add], middleware=[HumanInTheLoopMiddleware(interrupt_on={"add": True}, interrupt_mode="per_call")], checkpointer=InMemorySaver())
```

模型在一条回复里两次请求 `add`，参数分别是 2、3 和 4、5。运行暂停并产生了两个中断，`next` 为 `["tools", "tools"]`，每个中断对应其中一次调用：

```listing
title: 第一次调用对应的中断
source: capture/out/16-mw-hitl-per-call.txt
lang: json
note: 已省略描述文本。
---
interrupt for add(2, 3):
{
  "id": "<hex-1>",
  "value": {
    "type": "tool_approval",
    "tool_call_id": "<uuid-1>",
    "name": "add",
    "args": {
      "a": 2,
      "b": 3
    },
```

每个中断的 `response_schema` 都允许四种决策。在其中的 `EditedAction` 定义里，工具名被固定为常量，因此编辑时无法改成其他工具：

```listing
title: 响应 schema 中的编辑动作定义
source: capture/out/16-mw-hitl-per-call.txt
lang: json
note: 摘自第一个中断 schema 中的一项定义。
---
    "EditedAction": {
      "properties": {
        "name": {
          "const": "add",
          "title": "Name",
          "type": "string"
        },
```

套件传入了从每个中断 id 到对应决策的映射：批准第一次调用，拒绝第二次调用。第一次 `add` 返回了 `5`，第二次收到了带 `error` 状态的拒绝原因。模型没有报告这个 5，而是回复 `I see that the tool call was rejected.` 并提出重试。被 schema 拒绝的答案会抛错，且运行保持等待状态。套件在某个工具上只允许 `approve`，却发送了 `reject`：

```listing
title: 超出允许范围的决策
source: capture/out/16-mw-hitl-per-call.txt
lang: text
note: 已省略 Pydantic 的帮助链接行。
---
raised pydantic_core._pydantic_core.ValidationError: 1 validation error for ApproveDecision
type
  Input should be 'approve' [type=literal_error, input_value='reject', input_type=str]
```

抛错之后，`next` 仍然是 `["tools"]`。逐次调用模式要求 `langchain` 1.4.6 或更高版本。文档建议新 agent 使用该模式，并计划在下一个主版本中将其设为默认值 {{docs oss/python/langchain/human-in-the-loop}}。[图](#fig-6-5)将这两种模式并排对比。

```figure
id: fig-6-5
kind: comparison
title: 批量模式与逐次调用模式
claim: 批量模式用一个列表回复一条消息中的全部调用，而逐次调用模式按中断 id 逐个对照 schema 回复每次调用.
caption: 逐行横向对比两列。各行依次对应暂停方式、恢复方式、将调用编辑为其他工具，以及会跳转到 `tools` 的中间件。玫瑰红单元格表示审核未能生效的位置。 From capture/out/15-mw-hitl-batched.txt, capture/out/16-mw-hitl-per-call.txt, and capture/lab/summary/approvals-x86.json.
```

## 实验测得的结果 {#s-human-in-the-loop-batched-and-per-call-what-the-lab-found}

**我们测量了**该中间件在 x86 服务器虚拟机上的 25 个含模型用例，每个用例运行 3 次，所用模型为 Ollama 上的 Qwen3 4B（温度 0，随机种子 42）。纯图用例 G1 和 G2 不含模型，来自 Mac。测试工具为 `send_email` 和 `delete_file`，两者均处于审核之下。

每次启动和每次恢复都在对接 `SqliteSaver` 的新进程中执行，因此每次恢复都相当于一次重启。每个用例的 3 次运行都产生了完全一致的工具执行结果。[图](#fig-6-5b)展示了每一次运行。

```figure
id: fig-6-5b
kind: chart
title: 各个审批用例中的工具执行次数
claim: 每个用例在 3 次运行中都给出相同的工具执行次数，且只有批量模式用例执行了未经批准的工具.
caption: 22 个中间件用例各占一列，纯图用例和严格恢复用例 G1 到 G3、S1 与 S2 未绘制。每个点代表 x86 服务器虚拟机上的一次运行：落在线上的点表示工具执行与决策一致，玫瑰红点表示执行了未经批准的工具。 From capture/lab/summary/approvals-x86.json.
```

图中的灰线表示审核人在每个用例中允许的工具执行次数。绘图代码将这些计数作为常量保存，来源是下表中的决策以及 `capture/lab/T07-approvals-x86/` 中的用例脚本。用例使用简短代号：`B` 表示批量模式，`P` 表示逐次调用模式，`J` 表示额外加入一个会跳转到 `tools` 的中间件，`G` 表示普通图。

| 用例 | 审核人的操作 | 结果（3 次运行中 3 次均如此） |
|---|---|---|
| B2, P2 | 编辑 `send_email` 的参数 | 仅执行了编辑后的调用 |
| B3 | 将 `send_email` 编辑为调用 `delete_file` | `delete_file` 被执行 |
| P3 | 在逐次调用模式下做同样编辑 | 抛出 `ValidationError`，没有任何工具执行 |
| B4, P4 | 拒绝（`reject`） | 没有任何工具执行，状态为 `error` |
| B5, P5 | 直接回复（`respond`） | 没有任何工具执行，状态为 `success` |
| P7 | 逐个回复两次调用 | 每次调用各执行一次 |
| P8 | 对两个等待中的调用传入单个普通值 | 抛出 `RuntimeError`，没有任何工具执行 |
| J1, J3 | 批量模式，跳转中间件排在审核中间件之后 | 在做出任何决策前 `send_email` 就于启动时执行 |
| J2 | 批量模式，跳转中间件排在前面，审核拒绝 | `send_email` 仍然执行，且状态中同一调用有两条 `ToolMessage` |
| J4, J5 | 逐次调用模式，任意顺序，审核拒绝 | 没有任何工具执行 |
| G1, G2 | 图和子图中的两个并发中断，逐个回复 | 每条分支的副作用各执行一次 |

在 10 个双动作请求中，Qwen3 4B 和 Qwen3 8B 各自有 9 次发起了两次或更多工具调用。因此一次批量审核多个调用是常态。

B3 这一行解开了冲突 D102。文档中有一个批量模式示例把调用编辑成了另一个工具名，而逐次调用模式的说明则保留原工具名，1.4.6 的更新日志又宣称编辑不能切换工具 {{docs oss/python/releases/changelog}}。在锁定版本中，批量模式仍然允许切换工具，只有逐次调用模式会拒绝。

J 系列用例在批量模式下复现了 issue langchain#40492 {{issue langchain#40492}}。跳转中间件从 `after_model` 返回 `jump_to="tools"`。由于 `after_model` 钩子按中间件列表的逆序执行，在 J1 和 J3 中跳转钩子先于审核钩子运行，直接跳过了审核。

在 J2 中，审核确实运行了且拒绝了调用，但随后的跳转依然执行了工具。J2 中一次调用对应两条 `ToolMessage`，打破了[第 3.4 节](#s-tools-toolruntime-and-tool-errors)“每次工具调用对应一条回答”的规则。逐次调用模式把暂停放在工具调用本身之内，因此跳转无法绕过它。

两个较早的 issue 没有复现。Issue langchain#33787 称编辑后仍可能执行原始调用 {{issue langchain#33787}}，而在 B2 和 P2 中只有编辑后的调用执行了。Issue langgraph#9106 称恢复会重新执行已经完成的并发分支 {{issue langgraph#9106}}，而在 G1 和 G2 中已完成分支没有再次执行。仍在等待的分支在每次恢复时只把节点运行到 `interrupt` 为止，这符合第 6.4 节的规则。

## 安全配置 {#s-human-in-the-loop-batched-and-per-call-the-safe-configuration}

在实验运行中，下面这套配置让每一次审核都切实生效：

1. 设置 `interrupt_mode="per_call"`，这样编辑只能保留原工具，跳转到 `tools` 也不会绕过审核。
2. 使用能跨重启持久化的 checkpointer，例如 `SqliteSaver` 或 `PostgresSaver`。
3. 为每个工具只开放必需的决策类型。对有副作用的工具去掉 `respond` 和 `edit`，统一用 `reject` 拒绝。
4. 按中断 id 逐个回复中断，并在恢复前用 `get_state` 检查 `next`。
5. 不要在带审核的 agent 中加入会跳转到 `tools` 的中间件，除非你在目标模式下实际测过。
6. 按文档要求，把 `HumanInTheLoopMiddleware` 排在工具重试和错误处理中间件之前 {{docs oss/python/langchain/human-in-the-loop}}。

Agent Chat UI 目前只支持回复批量模式审批，而且手动输入的消息会把待审批项当作成功关闭，详见[聊天界面一节](#s-agent-chat-ui-in-front-of-langgraph-dev)。

文档还提醒了一种风险：当同时提交多个回复而其中一个无效时，有效回复对应的工具可能已经执行，但它们的中断看起来仍处于等待状态，再次提交回复会导致工具被执行两次 {{docs oss/python/langchain/human-in-the-loop}}。因此应当一次只回复一个中断，并把副作用做成幂等的。合并恢复失败后，在重新提交前先核查工具已经做了什么。实验尚未覆盖这一用例，也未运行任何基于 `PostgresSaver` 的用例，这两项会在下一版中连同[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)的其他待补项一起补充。

```takeaways
- 为每个带审核的新 agent 设置 `interrupt_mode="per_call"`。
- 拒绝调用一律用 `reject`，绝不要用 `respond`。
- 如果不允许审核人改动调用内容，就把 `edit` 从 `allowed_decisions` 中移除。
- 检查 `get_state().next` 之后，再按中断 id 回复每个逐次调用中断。
- 不要在带审核的 agent 中混入会跳转到 `tools` 的中间件。
- 使用支持跨重启持久化的 checkpointer，因为审核人可能在数小时后才回复。
```

Sources: capture/s_middleware.py, capture/out/15-mw-hitl-batched.txt, capture/out/16-mw-hitl-per-call.txt; capture/lab/summary/approvals-x86.json, capture/lab/T07-approvals-x86/00-survey.jsonl, capture/lab/T07-approvals-x86/01-cases.jsonl, capture/lab/T07-approvals-x86/02-g3-rerun.jsonl, capture/lab/T07-approvals-x86/t07_child_real.py; capture/lab/summary/approvals-mac.json, capture/lab/T07-approvals-mac/01-cases.jsonl; libs/langchain_v1/langchain/agents/middleware/human_in_the_loop.py at langchain==1.5.0; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/human-in-the-loop, oss/python/releases/changelog); issues langchain-ai/langchain#40492, #33787, and langchain-ai/langgraph#9106, read 2026-11-14.
