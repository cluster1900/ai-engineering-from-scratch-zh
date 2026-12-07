---
slug: how-to-build-an-ai-agent
type: guide
title: "如何用 Python 从零构建一个 AI Agent"
description: "10 步构建 AI Agent：核心循环、工具设计、接入真实模型、记忆、安全、评测与 Harness。每步均附免费课程与学习时长。"
phrase: "how to build an ai agent"
searches: 3600
difficulty: 36
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-21"
updated: 2026-12-04
lessons:
  - phases/14-agent-engineering/12-anthropic-workflow-patterns
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/13-tools-and-protocols/01-the-tool-interface
  - phases/13-tools-and-protocols/05-tool-schema-design
  - phases/14-agent-engineering/06-tool-use-and-function-calling
  - phases/13-tools-and-protocols/02-function-calling-deep-dive
  - phases/14-agent-engineering/07-memory-virtual-context-memgpt
  - phases/14-agent-engineering/26-failure-modes-agentic
  - phases/14-agent-engineering/27-prompt-injection-defense
  - phases/14-agent-engineering/30-eval-driven-agent-development
  - phases/14-agent-engineering/23-otel-genai-conventions
  - phases/14-agent-engineering/38-verification-gates
  - phases/19-capstone-projects/20-agent-harness-loop-contract
  - phases/19-capstone-projects/29-end-to-end-coding-task-demo
  - phases/14-agent-engineering/28-orchestration-patterns
  - phases/13-tools-and-protocols/07-building-an-mcp-server
  - phases/14-agent-engineering/13-langgraph-stateful-graphs
sources: []
faq:
  - q: "用一句话概括，什么是 AI Agent？"
    a: "AI Agent 就是一个让语言模型在循环里持续运行的程序：模型决定调用哪个工具，程序执行该工具并把结果返回给模型，如此往复，直到模型给出最终答案或预算耗尽。除此之外的一切，都是围绕这个循环搭建的脚手架。"
  - q: "构建 AI Agent 必须使用框架吗？"
    a: "不需要。核心循环用零依赖的 Python 只需要十几行代码，正如本页示例所示。框架是在循环外围补充检查点（Checkpointing）、链路追踪（Tracing）和角色模板等能力。先亲手写一遍循环，你才能清楚框架到底帮你做了什么。"
  - q: "应该用哪种编程语言来构建 AI Agent？"
    a: "Python 是最常见的选择，也是本指南使用的语言，因为模型 SDK 和示例生态最为丰富。TypeScript 同样非常合适，文中链接的多节课程也同时提供两种语言的实现。循环本身与语言无关：本质上只是一个消息列表、一张工具表和一个带上限的 for 循环。"
  - q: "构建一个 AI Agent 需要多长时间？"
    a: "本页的最小 Agent 示例只需几分钟就能跑通并动手修改。下面十个步骤提到的十四节课，按课程自身标注的学时总计约 15 小时（910 分钟）。真正耗时的其实是生产级 Agent——时间主要花在评测、安全和运维上，而不是那个核心循环。"
  - q: "构建 Agent 最难的部分是什么？"
    a: "多步骤下的端到端可靠性。错误会逐层累积：假设模型在每一步独立保持 99% 的正确率，执行一个 70 步的任务时，全程零失误的概率也只剩大约一半。真正下功夫的地方在于工具设计、把工具输出当成不可信数据对待、对完整执行链路进行评测，以及绝不让 Agent 自己宣布任务完成。"
---

构建 AI Agent 的核心，是写一个循环：把当前对话发给语言模型，执行模型请求的工具，将执行结果追加进对话，然后不断重复，直到模型给出最终答复或达到轮次上限。随后再按顺序补齐：描述清晰的工具、真实的模型接口、记忆机制、安全防线、评测体系与运行框架（Harness）。

下面每一步都列出了对应的免费课程。本指南由 AI Engineering from Scratch 的维护者撰写，文中链接的所有课程均来自本课程体系。标注时长直接取自各节课文件，本指南未做额外估算。

## 单文件完整 Agent 示例

下面这段代码只依赖 Python 标准库，可完全离线运行。其中模型由一个脚本化的替身函数模拟，方便你在不花任何 API 费用的前提下看清整个循环如何运转。

```python
import ast
import json
import operator

NOTES = {"q3-revenue": "Q3 revenue was 1200 thousand dollars.", "q2-revenue": "Q2 revenue was 1000 thousand dollars."}
OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}


def read_note(name):
    return NOTES[name]


def evaluate(node):
    if isinstance(node, ast.Constant) and type(node.value) in (int, float):
        value = node.value
    elif isinstance(node, ast.BinOp) and type(node.op) in OPS:
        value = OPS[type(node.op)](evaluate(node.left), evaluate(node.right))
    elif isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
        value = -evaluate(node.operand)
    else:
        raise ValueError("only numbers, + - * / and parentheses are allowed")
    if abs(value) > 1e12:
        raise ValueError("number is too large")
    return value


def calculator(expression):
    if len(expression) > 100:
        raise ValueError("expression is too long")
    return str(evaluate(ast.parse(expression, mode="eval").body))


TOOLS = {
    "read_note": {"run": read_note, "description": "Read a note by name", "parameters": {"name": "string"}},
    "calculator": {"run": calculator, "description": "Evaluate arithmetic", "parameters": {"expression": "string"}},
}


def scripted_model(messages):
    step = sum(1 for message in messages if message["role"] == "tool")
    plan = [
        {"tool": "read_note", "arguments": {"name": "q3-revenue"}},
        {"tool": "read_note", "arguments": {"name": "q2"}},
        {"tool": "read_note", "arguments": {"name": "q2-revenue"}},
        {"tool": "calculator", "arguments": {"expression": "(1200 - 1000) / 1000 * 100"}},
    ]
    if step < len(plan):
        return plan[step]
    return {"final": f"Revenue grew {messages[-1]['content']}% from Q2 to Q3."}


def run_agent(goal, model, max_turns=8):
    messages = [{"role": "user", "content": goal}]
    for turn in range(max_turns):
        reply = model(messages)
        if "final" in reply:
            return reply["final"], messages
        messages.append({"role": "assistant", "content": json.dumps(reply)})
        try:
            result = TOOLS[reply["tool"]]["run"](**reply["arguments"])
        except Exception as error:
            result = f"error: {type(error).__name__}: {error}"
        messages.append({"role": "tool", "content": result})
    return "stopped: turn budget used up", messages


answer, trace = run_agent("How much did revenue grow from Q2 to Q3?", scripted_model)
for message in trace:
    print(f"{message['role']:>9}: {message['content']}")
print(f"    final: {answer}")
```

```text
     user: How much did revenue grow from Q2 to Q3?
assistant: {"tool": "read_note", "arguments": {"name": "q3-revenue"}}
     tool: Q3 revenue was 1200 thousand dollars.
assistant: {"tool": "read_note", "arguments": {"name": "q2"}}
     tool: error: KeyError: 'q2'
assistant: {"tool": "read_note", "arguments": {"name": "q2-revenue"}}
     tool: Q2 revenue was 1000 thousand dollars.
assistant: {"tool": "calculator", "arguments": {"expression": "(1200 - 1000) / 1000 * 100"}}
     tool: 20.0
    final: Revenue grew 20.0% from Q2 to Q3.
```

留意追踪日志的第 5 行：第二次工具调用出错了，但程序并没有崩溃，而是把错误信息作为一条观察结果（Observation）喂回了模型。正是这一个 `try` 代码块，让 Agent 拥有了自我纠错与恢复的能力。

其中的计算器工具自行解析算术表达式，绝不调用危险的 `eval`：它只接受数字、`+ - * /` 和括号，拒绝幂运算 `**`，限制表达式不超过 100 个字符，并在数值超过 `1e12` 时中止。

要把它变成真正的 Agent，只需把 `scripted_model` 替换成一个真实函数——将 `messages` 和工具描述发给模型 API，并返回模型选出的工具调用即可。`run_agent` 本身一行都不用改。

## 十步构建指南

1. **先确认你真的需要 Agent。** 如果执行步骤可以提前列死，直接写工作流（Workflow，即固定串联的模型调用）即可。只有当下一步动作取决于上一步返回结果时，才值得引入 Agent。课程：[Anthropic 的 Workflow Patterns：简单优于复杂](/learn/agent-engineering/anthropic-workflow-patterns)（约 60 分钟）。

2. **写出核心循环。** 它由五个部分组成：不断增长的消息列表、工具注册表、停止条件、轮次预算，以及把每次工具结果（包括报错）转成模型可读文本的格式化器。课程：[Agent Loop：Observe、Think、Act](/learn/agent-engineering/the-agent-loop)（约 60 分钟）。

3. **精心设计工具。** 给每个工具起清晰的名字、写明适用场景的描述以及强类型参数。将工具拆分为“只读型”和“高影响型”（会改变状态、产生费用或触碰用户数据，必须加审批门控）。同时要注意，贴上“只读”标签并不意味着可以无条件放行：一次读取同样可能泄露敏感记录，或把查询文本外发给第三方系统，因此必须先校核权限和数据流向。课程：[The Tool Interface](/learn/tools-and-protocols/the-tool-interface)（约 45 分钟）、[Tool Schema Design](/learn/tools-and-protocols/tool-schema-design)（约 45 分钟）与[Tool Use 和 Function Calling](/learn/agent-engineering/tool-use-and-function-calling)（约 60 分钟）。

4. **接入真实模型。** 各大模型服务商共享同一套循环逻辑，但在字段命名以及工具调用与返回结果的匹配方式上各有差异。一次性摸清这些区别，避免你的 Agent 被单个厂商锁定。课程：[Function Calling 深入解析 — OpenAI、Anthropic、Gemini](/learn/tools-and-protocols/function-calling-deep-dive)（约 75 分钟）。

5. **加入记忆机制。** 上下文窗口长度有限，而长任务却可能不断延伸。保持工作上下文精简，将早期资料按需换入和换出外部存储。课程：[Memory：Virtual Context 和 MemGPT](/learn/agent-engineering/memory-virtual-context-memgpt)（约 75 分钟）。

6. **为失败与攻击做好预案。** Agent 可能会捏造不存在的动作、偏离既定目标、把一个小错滚成连锁雪崩，或者误用工具。此外，Agent 检索到的外部文本中可能暗藏他人植入的恶意指令，所有检索内容都必须视为不可信输入。课程：[Failure Modes：Agents 为什么会失败](/learn/agent-engineering/failure-modes-agentic)（约 60 分钟）与[Prompt Injection 与 PVE 防御](/learn/agent-engineering/prompt-injection-defense)（约 75 分钟）。

7. **建立评测与链路追踪。** 在动手调优之前，先准备一小组有明确预期结果的评测任务，每次改动后都重跑一遍。同时把每一次模型调用与工具调用记录为 Trace，这样出错时就能精确定位是哪一步出了问题。课程：[Eval 驱动的 Agent 开发](/learn/agent-engineering/eval-driven-agent-development)（约 60 分钟）与[OpenTelemetry GenAI 语义约定](/learn/agent-engineering/otel-genai-conventions)（约 60 分钟）。

8. **加上外部验证闸门（Verification Gate）。** 任务算不算完成，不能由 Agent 自己说了算，而应交由独立检查机制（例如自动化测试全部通过、规则扫描无报错）来裁决。课程：[Verification Gates](/learn/agent-engineering/verification-gates)（约 55 分钟）。

9. **封装进运行框架（Harness）。** 把简单循环升级为带具名状态的状态机，在每次工具调用前后挂接钩子（Hooks），并对轮次、工具调用次数和墙钟时间施以硬预算。完成这一步后，更换模型或策略只需注册配置，而无需重写核心代码。课程：[Agent Harness Loop Contract](/learn/capstone-projects/agent-harness-loop-contract)（约 90 分钟）。

10. **放到真实任务里实战跑通。** 把 Harness、沙箱、验证闸门、评测集与链路追踪整合到一起，让 Agent 在一个多文件项目中定位并修复真实 Bug。课程：[Harness 上的端到端 Coding Agent](/learn/capstone-projects/end-to-end-coding-task-demo)（约 90 分钟）。

上述十四节课的标注学习时长合计 910 分钟，约 15 小时。第 1 至 4 步能让你做出一个能跑的 Agent，而第 5 至 10 步才让它真正变得可靠。

## 常见误区

- **一上来就上重型框架。** 那样你根本分不清哪些问题是自己代码导致的，哪些是框架带来的。先手写核心循环。
- **不设轮次预算。** 没有上限的循环会一直空转并疯狂烧费，直到有人发现为止。
- **工具报错直接让程序崩溃。** 应该把错误作为观察结果返还给模型，它往往能自行修正下一次调用。
- **工具描述含糊不清。** 模型全靠阅读工具名和描述来选工具，描述只要有歧义，立刻表现为乱调工具。
- **一口气塞进太多工具。** 每个工具描述都在吃上下文窗口，也多了一分选错的风险。只提供当前任务必需的少数工具起步。
- **盲目听从检索到的文本。** 网页和文件都是外部数据，只有用户的指令才是指令。
- **凭一次漂亮的 Demo 就下结论。** 一定要跑评测集。在一个错误会逐步放大的系统里，单次成功说明不了什么。
- **让 Agent 给自己打分验收。** “完成”的判定必须来自模型之外的独立检查。

{{faq}}

## 接下来学什么

- 想编排多个协作 Agent，请参阅[编排模式：Supervisor、Swarm、Hierarchical](/learn/agent-engineering/orchestration-patterns)。
- 想通过标准协议为 Agent 接入外部工具，请参阅[构建 MCP Server](/learn/tools-and-protocols/building-an-mcp-server)。
- 当你已经吃透核心循环、想横向比较基于状态图的框架时，请参阅[LangGraph：Stateful Graphs 与 Durable Execution](/learn/agent-engineering/langgraph-stateful-graphs)。
