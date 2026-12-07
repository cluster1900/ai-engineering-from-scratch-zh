---
slug: langchain-vs-langgraph
type: comparison
title: "LangChain vs LangGraph：2026 年该如何选择"
description: "LangChain 是 Agent 框架，LangGraph 是其底层运行时。含对比表、选型建议、可运行代码与常见误区。"
phrase: "langchain vs langgraph"
searches: 3600
difficulty: 12
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-17"
updated: 2026-12-04
lessons:
  - phases/11-llm-engineering/16-langgraph-state-machines
  - phases/14-agent-engineering/13-langgraph-stateful-graphs
  - phases/11-llm-engineering/17-agent-framework-tradeoffs
  - phases/14-agent-engineering/01-the-agent-loop
sources:
  - https://docs.langchain.com/oss/python/concepts/products
  - https://docs.langchain.com/oss/python/langchain/overview
  - https://docs.langchain.com/oss/python/langchain/agents
  - https://docs.langchain.com/oss/python/langchain/install
  - https://docs.langchain.com/oss/python/langgraph/overview
  - https://docs.langchain.com/oss/python/langgraph/graph-api
  - https://docs.langchain.com/oss/python/langgraph/persistence
  - https://docs.langchain.com/oss/python/langgraph/interrupts
faq:
  - q: "LangGraph 会取代 LangChain 吗？"
    a: "不会。两者处于不同层级，并作为独立的包发布。LangChain 官方文档将 LangChain 定义为 Agent 框架，将 LangGraph 定义为编排运行时，并明确指出 LangChain 的 Agent 正是构建在 LangGraph 之上的。只要调用了 create_agent，底层其实已经在运行一个 LangGraph 图了。"
  - q: "可以不装 LangChain、单独使用 LangGraph 吗？"
    a: "可以。LangGraph 概览文档提到，虽然示例经常借助 LangChain 来对接模型和工具，但 LangGraph 并不依赖 LangChain。图里的节点就是一个普通的 Python 函数，接收 state 并返回更新字段，因此你可以在节点内部调用任何模型 SDK，甚至完全不调用模型。"
  - q: "初学者应该先学 LangChain 还是 LangGraph？"
    a: "建议先写一遍最朴素的 Agent 循环，再学 LangChain 的 create_agent，最后进入 LangGraph。基础循环能让你看清任何 Agent 的本质；create_agent 用几行代码就能提供带工具和中间件的循环；当你需要在代码中亲自编排控制流、保存检查点或暂停等待人工介入时，再转向 LangGraph。"
  - q: "LangChain 的 Agent 和 LangGraph 的图有什么区别？"
    a: "LangChain Agent 是一个开箱即用的循环：模型持续调用工具直到任务完成，其行为由提示词、工具和中间件塑造。LangGraph 的图则是你亲手定义的结构：带类型的状态、更新状态的节点，以及决定下一个节点的边。Agent 只是图的一种常见形态，而 LangGraph 让你能够构建任意其他形态。"
  - q: "在 LangGraph 中一定要配置 Checkpointer 吗？"
    a: "只要任务需要跨过暂停或故障继续执行，就必须配置。中断（interrupt）、故障恢复、对话连续性和时间旅行（time travel）都依赖按 thread ID 索引的检查点。内存版保存器在进程重启后会丢失全部数据，因此生产环境要换用基于 Postgres 或 SQLite 等数据库的 checkpointer。"
---

如果你想快速搭出一个能调用工具的 Agent，且标准循环就能满足需求，使用 LangChain 的 `create_agent`。如果你需要亲自掌控每一步流程——显式状态、条件分支、检查点、故障后恢复，或暂停等待人工审批——就用 LangGraph。两者是上下分层而非竞争关系：LangChain 的 Agent 本身就运行在 LangGraph 之上。

同一份文档还提到了第三层 Deep Agents，它是构建在 LangGraph 之上的 Agent 套件，内置了规划、子 Agent（subagents）和文件工具，本文暂不展开讨论。

## LangChain vs LangGraph 一览

| | LangChain | LangGraph |
|---|---|---|
| 官方文档定位 | Agent 框架 | 底层编排框架与运行时 |
| 主入口 | `create_agent(model, tools, system_prompt)` | `StateGraph(State)`，再配合 `add_node`、`add_edge`、`compile` |
| 谁决定控制流 | 内置循环：由模型持续调用工具直到主动停止 | 由你决定：通过节点、静态边和条件边编排 |
| 状态（State） | `AgentState`，一个包含消息列表和自定义字段的类型化字典 | 你自定义的状态类型，可为每个字段指定 reducer |
| 定制方式 | `before_model`、`after_model` 等中间件钩子 | 任意 Python 函数作为节点；任意路由函数作为边 |
| 持久化 | 向 `create_agent` 传入 checkpointer | 编译图时传入 checkpointer；如需长期记忆则再配一个 store |
| 人工介入（Human in the loop） | 人工介入中间件 | 在节点内调用 `interrupt()`，并通过 `Command(resume=...)` 恢复 |
| 模型与工具集成 | 内置：通过独立厂商包提供跨模型提供商的统一接口 | 不自带集成；可搭配 LangChain 或任意 SDK |
| 两者关系 | 构建在 LangGraph 之上 | 可独立运行；不依赖 LangChain |
| 安装命令 | `pip install -U langchain` | `pip install -U langgraph` |

表中的每一行均取材于本页来源所列的 LangChain 与 LangGraph 官方文档（2026-12-04 查阅）。下方第一段代码示例中的模型名称，也是当天官方文档示例所使用的名称。

## 何时选择哪一种

### 选择 LangChain 的场景

- 任务本质上就是“模型在循环中不断调用工具直到完成”，没有更复杂的控制流需求。
- 希望在不重写调用点代码的前提下切换模型厂商。LangChain 为不同厂商的对话模型提供了统一接口。
- 想在团队内统一 Agent 的开发方式，用同一套框架和配置规范落地。
- 所需的定制能力（护栏、重试、路由、工具策略）都可以放进围绕循环的中间件里实现。

### 选择 LangGraph 的场景

- 执行流程混合了手写的确定性步骤和模型驱动步骤，需要明确规定哪一步何时运行。
- 运行链路很长。一个 40 步的任务如果卡在第 38 步，应该从第 38 步恢复，而不是从头重跑。
- 某个操作在执行前必须经人审批，且任务可能需要暂停等待数天。
- 需要可命名、可测试、可回放的分支。在 LangGraph 中，路由就是一个带命名分支的 Python 函数，检查点会记录实际走过的分支。
- 需要并行扇出（parallel fan-out），并用 reducer 合并各路结果。

### 两者结合的场景

这是最常见的用法：用 LangGraph 搭建状态图，在节点内部使用 LangChain 提供的模型和工具集成。或者先用 `create_agent` 起步，等遇到标准循环无法表达的局部流程时，再把那一部分下沉为手写状态图。

## 代码：双方各举一例

LangChain 示例，摘自 LangChain 概览文档。运行前需要执行 `pip install -U langchain "langchain[anthropic]"` 并在环境变量中配置 Anthropic API key。

```python
from langchain.agents import create_agent


def get_weather(city: str) -> str:
    """Get weather for a given city."""
    return f"It's always sunny in {city}!"


agent = create_agent(
    model="claude-sonnet-4-6",
    tools=[get_weather],
    system_prompt="You are a helpful assistant",
)

result = agent.invoke(
    {"messages": [{"role": "user", "content": "What's the weather in San Francisco?"}]}
)
print(result["messages"][-1].content_blocks)
```

LangGraph 示例：一个包含两个分支节点、条件边和 checkpointer 的状态图。其中的“模型”用普通函数模拟，因此只需 `pip install -U langgraph` 即可运行，无需 API key。

```python
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from typing_extensions import TypedDict


class State(TypedDict):
    text: str
    route: str
    reply: str


def classify(state: State) -> dict:
    route = "refund" if "refund" in state["text"].lower() else "other"
    return {"route": route}


def refund(state: State) -> dict:
    return {"reply": "Refund request logged."}


def other(state: State) -> dict:
    return {"reply": "Sent to the general queue."}


builder = StateGraph(State)
builder.add_node("classify", classify)
builder.add_node("refund", refund)
builder.add_node("other", other)
builder.add_edge(START, "classify")
builder.add_conditional_edges("classify", lambda s: s["route"], {"refund": "refund", "other": "other"})
builder.add_edge("refund", END)
builder.add_edge("other", END)
graph = builder.compile(checkpointer=InMemorySaver())

config = {"configurable": {"thread_id": "ticket-1"}}
print(graph.invoke({"text": "I want a refund", "route": "", "reply": ""}, config)["reply"])
print(len(list(graph.get_state_history(config))), "checkpoints saved")
```

在 langgraph 1.2.25 下的输出（检查点数量在不同版本间可能略有差异）：

```text
Refund request logged.
4 checkpoints saved
```

本套课程在“LangGraph：Stateful Graphs 与 Durable Execution”一课的 `code/main.py` 中，用 Python 标准库从零实现了同款图运行时（节点、条件边、逐节点检查点、暂停与恢复），方便你逐行看懂 `compile` 和 checkpointer 背后的原理。

## 常见误区

- **混用新旧 API 名称。** 较老的教程（以及下方链接的两节课程）使用的是 `create_react_agent`、`MemorySaver` 和 `interrupt_before=[...]`。而在 2026-12-04 查阅的官方文档中，Agent 入口已变为 `langchain.agents.create_agent`，内存保存器写作 `InMemorySaver`，暂停也改为在节点内调用 `interrupt()`。
- **把两者当成非此即彼的选择。** `create_agent` 返回的对象本身就运行在 LangGraph 上。先选 LangChain 并不会妨碍以后切入 LangGraph。
- **上线状态图却不配 checkpointer。** 没有 checkpointer 就没有恢复执行、中断等待和时间旅行。设计图结构时就应敲定 checkpointer。
- **在生产环境保留内存版保存器。** 官方文档明确指出 `InMemorySaver` 只把检查点存在内存中，进程一重启就会全部丢失。
- **忘了给列表字段配置 reducer。** 状态更新默认是覆盖写入。像消息列表这类字段必须配置追加型 reducer（如 `add_messages`），否则后续更新会直接覆盖之前的消息。
- **把暂停点放在副作用之后。** 人工审批步骤必须放在发邮件或发起退款的节点之前，这样拒绝操作才能真正阻止副作用发生。
- **把每条边都做成条件边。** 如果每次跳转都是动态分支，整张图会极难推理。更稳妥的做法是以线性链路为主，只保留少量清晰命名的分支。
- **节点代码不具备可重复执行性。** 恢复执行会从被中断节点的第一行重新跑起，这意味着 `interrupt()` 之前的代码会再次执行。务必把随机种子、当前时间和外部 API 返回结果存入 state；对退款这类外部动作加上幂等键（idempotency key），避免重跑导致重复退款。

{{faq}}

## 通过动手构建来学习

以下免费课程会先带你亲手实现每个组件，再映射到生产库：

1. [Agent Loop：Observe、Think、Act](/learn/agent-engineering/the-agent-loop)：`create_agent` 所封装的底层循环。
2. [LangGraph — Agent 的 State Machines](/learn/llm-engineering/langgraph-state-machines)：将同一循环改写为带中断与时间旅行的显式 LangGraph 状态图。
3. [LangGraph：Stateful Graphs 与 Durable Execution](/learn/agent-engineering/langgraph-stateful-graphs)：用 Python 标准库从零实现带检查点与恢复机制的状态图。
4. [Agent Framework 取舍 — LangGraph vs CrewAI vs AutoGen vs Agno](/learn/llm-engineering/agent-framework-tradeoffs)：如何根据“由谁决定分支走向”来挑选编排风格。
