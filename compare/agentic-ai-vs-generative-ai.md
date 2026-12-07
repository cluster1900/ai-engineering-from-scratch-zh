---
slug: agentic-ai-vs-generative-ai
type: comparison
title: "Agentic AI 与生成式 AI 对比：核心区别与代码示例"
description: "生成式 AI 根据提示词生成内容，Agentic AI 则将模型置于配备工具的循环中自主完成任务。本文提供两者对比表、适用场景与可运行代码示例。"
phrase: "agentic ai vs generative ai"
searches: 5400
difficulty: 24
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-13"
updated: 2026-12-04
lessons:
  - phases/08-generative-ai/01-generative-models-taxonomy-history
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/14-agent-engineering/06-tool-use-and-function-calling
  - phases/14-agent-engineering/12-anthropic-workflow-patterns
  - phases/15-autonomous-systems/01-long-horizon-agents
sources: []
faq:
  - q: "Agentic AI 是生成式 AI 的一种吗？"
    a: "Agentic AI（智能体 AI）构建在生成式 AI 之上，而不是另一种独立的模型类型。Agent 会把一个生成式模型（通常是大语言模型）作为决定下一步动作的核心部件，并在外层包裹一个循环机制，配备工具、消息历史、停止条件和步数预算。"
  - q: "ChatGPT 属于生成式 AI 还是 Agentic AI？"
    a: "这取决于它当前在做什么。普通的对话回复——模型输出一段文本然后结束——属于生成式 AI。当聊天产品接入搜索或代码执行等工具，并分多步调用这些工具来完成一项任务时，它就是在作为 Agent 运行。底层使用的是同一个模型。"
  - q: "Agentic AI 的典型例子是什么？"
    a: "编程 Agent（coding agent）是最直观的例子。拿到一份 bug 报告后，它会读取文件、运行测试、修改代码、再次运行测试，直到测试通过才停止。每一步都是一次工具调用，返回结果会输入给下一步决策。而只会给出修复建议的聊天机器人只是生成式 AI，并非智能体。"
  - q: "我需要 Agentic AI，还是生成式 AI 就够了？"
    a: "如果一次提示词输入加一次回复就能解决任务（如起草文稿、总结文档、工单分类、翻译），生成式 AI 就足够了。当任务需要获取外部信息或执行实际操作，且步骤无法预先列明时，再考虑使用 Agent。如果步骤是固定的，脚本化的固定工作流更便宜也更安全。"
  - q: "为什么 Agent 比聊天机器人更难做到可靠？"
    a: "因为错误会在多个步骤之间累积。假设每一步独立成功的概率高达 99%，一个 70 步的任务最终完全做对的概率仍然只有大约一半。长周期运行还会带来单次回复中不存在的故障模式：偏离目标、陷入循环，以及轻信不可信的工具输出并据此行动。"
---

生成式 AI（Generative AI）是指能够根据提示词生成文本、图像、音频或代码等新内容的模型。Agentic AI（智能体 AI）则是将这类模型放入配备工具的循环中所构成的系统，使模型能够执行操作、读取返回结果并持续推进，直到任务完成。Agentic AI 构建于生成式 AI 之上。

## Agentic AI 与生成式 AI 一览

| | 生成式 AI（Generative AI） | Agentic AI（智能体 AI） |
|---|---|---|
| 本质 | 一个根据训练数据分布采样生成新内容的模型 | 一个完整系统：模型、工具、循环与停止条件 |
| 工作单元 | 一次提示词，一次回复 | 一个目标，多个步骤 |
| 谁来决定下一步 | 人类用户，通过编写下一条提示词 | 模型本身，通过选择下一次工具调用 |
| 与外部世界的交互 | 本身无交互能力，只输出 token 或像素 | 读取文件、调用 API、运行代码、发送消息 |
| 状态 | 回复结束后即遗忘 | 持续增长的消息历史，通常会保存检查点（checkpoint） |
| 运行时长 | 数秒 | 数分钟至数小时 |
| 人工审查对象 | 最终答案 | 整个操作轨迹（trajectory） |
| 常见失败方式 | 给出错误或捏造的答案 | 除上述问题外，还包括偏离目标、陷入循环以及基于错误工具输出执行操作 |
| 成本 | 单次请求成本可预测 | 不同运行之间的成本差异很大 |
| 典型示例 | 起草文稿、生成图像、代码补全 | 自动修复 bug 的编程 Agent、产出带引用报告的研究 Agent |

## 如何选择

### 何时仅使用生成式 AI

- 整个任务一次请求就能完成：起草这封邮件、总结这份文档、给这张工单分类、翻译这个页面。
- 模型所需的全部信息都已包含在提示词里。
- 在产生任何实际影响前，会由人工先审核输出——模型提出建议，人来执行。
- 你需要对每次请求的成本和延迟保持可预测性。

### 何时选择 Agent

- 任务需要模型自身并不掌握的信息，例如某个代码仓库的内容或今天的实时数据。
- 任务需要执行实际操作：运行测试、查询数据库、发起 Pull Request。
- 你无法提前列明所有步骤，因为每一步都取决于上一步的返回结果。
- 任务链条足够长，如果让你一步一步手动发提示词，人本身就会成为瓶颈。

### 优先考虑固定工作流（Workflow）

介于两者之间的是工作流（workflow）：由你的代码按既定顺序编排多次模型调用。如果你能事先把步骤写下来，固定工作流会比 Agent 更便宜、更容易测试，也更值得信赖。只有当必须由模型自行决定执行路径时，才使用 Agent。

## 代码示例：双方各举一例

以下两段脚本都只使用 Python 标准库，可完全离线运行。

生成式 AI：一个极简的生成式模型。它从一小段语料中统计每个词后面可能跟着哪些词，然后采样生成一句新话。一次调用，一次输出，不执行任何外部操作。

```python
import random

corpus = "the cat sat on the mat . the dog sat on the rug . the cat saw the dog .".split()

follows = {}
for word, nxt in zip(corpus, corpus[1:]):
    follows.setdefault(word, []).append(nxt)

random.seed(10)
word, out = "the", ["the"]
while word != "." and len(out) < 12:
    word = random.choice(follows[word])
    out.append(word)

print(" ".join(out))
```

```text
the cat sat on the cat sat on the rug .
```

Agentic AI：同样的模型思路，但这次被放进了配备工具的循环中。这里的 `model` 函数是一个脚本化的替身，以便示例离线运行；把它替换成真实的模型 API 调用，循环结构完全不需要改变。计算器工具自己解析算术表达式，因此模型输出的文本永远不会被当作 Python 代码直接执行。

```python
import ast
import operator

OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}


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


def calculator(expr):
    if len(expr) > 100:
        raise ValueError("expression is too long")
    return str(evaluate(ast.parse(expr, mode="eval").body))


TOOLS = {"calculator": calculator}


def model(history):
    observations = [turn[1] for turn in history if turn[0] == "observation"]
    if observations and observations[-1].startswith("error:"):
        return ("finish", f"I could not work out the price. The calculator said {observations[-1]}")
    if not observations:
        return ("action", "calculator", "1200 * 0.15")
    if len(observations) == 1:
        return ("action", "calculator", f"1200 - {observations[0]}")
    return ("finish", f"The discounted price is {observations[-1]}")


history = [("user", "What is 1200 with a 15% discount?")]
for turn in range(5):
    step = model(history)
    if step[0] == "finish":
        print(step[1])
        break
    _, tool, argument = step
    try:
        result = TOOLS[tool](argument)
    except Exception as error:
        result = f"error: {type(error).__name__}: {error}"
    print(f"{tool}({argument}) -> {result}")
    history.append(("observation", result))
```

```text
calculator(1200 * 0.15) -> 180.0
calculator(1200 - 180.0) -> 1020.0
The discounted price is 1020.0
```

这个循环具备每个 Agent 必需的五个组件：不断增长的消息历史、工具注册表、停止条件、轮次预算（`range(5)`），以及作为观察结果（observation）回传给模型的工具输出。工具报错也会作为观察结果回传，这样模型就可以尝试重试，或者像这里的脚本化模型一样停止运行并报告失败原因。

## 常见误区

- **把两者当成互相竞争的产品。** Agent 内部包含生成式模型，模型能力越强，Agent 的表现也会随之提升。
- **把任何带长提示词的聊天机器人都叫做 Agent。** 如果没有循环，也没有实际调用工具，它就只是一次生成式调用。
- **为了单次就能完成的任务去构建 Agent。** 如果一次请求就能搞定，加上循环只会徒增成本、延迟和新的故障点。
- **省掉轮次预算。** 没有步数上限的循环可能会一直跑下去并持续烧钱，直到有人发现为止。
- **把工具输出当成指令来信任。** Agent 读取的网页或文件内容都只是数据，只有用户本人的指令才能赋予行动权限。
- **只审查最终答案。** Agent 可能在某个步骤已经失败的情况下依然宣称任务成功。要审查完整执行轨迹，而不只是最后一条消息。
- **误以为单步准确率可以直接代表整体成功率。** 当每步独立成功率为 99% 时，一个 70 步的运行最终成功概率仅约一半。
- **放任有重大后果的操作无人值守执行。** 发送消息、删除数据、发起支付这类操作都应当等待人工审批。

{{faq}}

## 动手构建，从零学起

以下免费课程会带你从零手写这两类系统：

1. [Generative Models — 分类法与历史](/learn/generative-ai/generative-models-taxonomy-history)：生成式模型的五大家族以及各自的权衡取舍。
2. [Agent Loop：Observe、Think、Act](/learn/agent-engineering/the-agent-loop)：用 Python 标准库实现上述循环，并加入工具注册表与轨迹追踪。
3. [Tool Use 和 Function Calling](/learn/agent-engineering/tool-use-and-function-calling)：模型如何发起工具调用并接收返回结果。
4. [Anthropic 的 Workflow Patterns：简单优于复杂](/learn/agent-engineering/anthropic-workflow-patterns)：何时固定工作流比 Agent 更合适。
5. [从 Chatbot 到 Long-Horizon Agents 的转变](/learn/autonomous-systems/long-horizon-agents)：当运行时间从几秒拉长到数小时，系统设计会发生哪些变化。
