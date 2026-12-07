# 中间件：钩子及其执行顺序

> 一个中间件有六个钩子，其中四个节点钩子会变成图节点，并且 `before_*` 钩子按列表正序执行，而 `after_*` 钩子按列表逆序执行。

你给智能体同时加了日志中间件和脱敏中间件。结果日志在请求进入时记下的是脱敏后的文本，在响应返回时记下的却是原始文本。造成这种现象的正是 `middleware` 列表的顺序，因为它在进出两个方向上都会起作用。

读完本节后，你能写出自定义中间件并说出每个钩子的触发位置。你还能推算出多个中间件组合时的钩子顺序，并判断调换顺序会破坏哪些行为。

## 六个钩子 {#s-middleware-hooks-and-their-order-the-six-hooks}

**中间件：** `AgentMiddleware` 子类的实例，`create_agent` 会在智能体循环的固定节点上调用它。

**节点钩子：** 会被 `create_agent` 编译成独立图节点的钩子。它接收状态和运行时对象，返回一个状态更新或 `None`。

**包装钩子：** 接收请求和 `handler` 并调用 `handler` 来执行模型或工具的钩子。它可以修改请求、重试调用，也可以直接返回而不调用 `handler`。

| 钩子 | 类型 | 触发时机 | 返回值 |
|---|---|---|---|
| `before_agent` | 节点 | 每次运行开始时执行一次 | 状态更新或 `None` |
| `before_model` | 节点 | 每次模型调用之前 | 状态更新或 `None` |
| `wrap_model_call` | 包装 | 环绕每次模型调用，运行在 `model` 节点内部 | `ModelResponse`、`AIMessage` 或 `ExtendedModelResponse` |
| `after_model` | 节点 | 每次模型调用之后 | 状态更新或 `None` |
| `wrap_tool_call` | 包装 | 环绕每次工具调用，运行在 `tools` 节点内部 | `ToolMessage` 或 `Command` |
| `after_agent` | 节点 | 每次运行结束时执行一次 | 状态更新或 `None` |

每个钩子都有一个带 `a` 前缀的异步版本，例如 `abefore_model`。如果一个中间件只实现了同步的 `wrap_model_call`，智能体在 `ainvoke` 下运行时会抛出 `NotImplementedError` {{code libs/langchain_v1/langchain/agents/middleware/types.py}}。中间件还可以声明 `tools` 和 `state_schema`，`create_agent` 会把两者一并加入智能体。

采集套件中的 `Traced` 中间件会在每个钩子执行时记下一行日志。它的模型包装方法展示了所有包装钩子的典型写法：

```listing
title: 一个 `wrap_model_call` 钩子
source: capture/s_agents.py
lang: python
note: `Traced` 中间件中的一个方法，其余钩子各自追加一行日志。
---
    def wrap_model_call(self, request, handler):
        self.log.append(f"{self.label}.wrap_model_call enter")
        response = handler(request)
        self.log.append(f"{self.label}.wrap_model_call exit")
        return response
```

如果只需要一两个钩子，可以使用 `before_model`、`after_model`、`before_agent`、`after_agent`、`wrap_model_call`、`wrap_tool_call` 和 `dynamic_prompt` 装饰器，把单个函数直接转成中间件。

## 钩子如何变成图节点 {#s-middleware-hooks-and-their-order-hooks-become-nodes}

采集套件用 `middleware=[A, B, C]` 构建了一个智能体，三者均为 `Traced` 实例。每个节点钩子都会成为名为 `<middleware name>.<hook>` 的节点。进入方向上的边按列表正序把它们串联起来：

```listing
title: 通往 `model` 节点的边
source: capture/out/09-middleware-order.txt
lang: json
note: 仅节选从 `__start__` 到 `model` 的边。
---
  "A.before_agent -> B.before_agent",
  "A.before_model -> B.before_model",
…
  "B.before_agent -> C.before_agent",
  "B.before_model -> C.before_model",
…
  "C.before_agent -> A.before_model",
  "C.before_model -> model",
…
  "__start__ -> A.before_agent",
```

退出方向上，`model` 的出边会先连向列表末尾的中间件：

```listing
title: 从 `model` 节点离开的边
source: capture/out/09-middleware-order.txt
lang: json
note: 仅节选 `after_model` 相关边。
---
  "A.after_model -> A.before_model",
  "A.after_model -> C.after_agent",
  "A.after_model -> tools",
…
  "B.after_model -> A.after_model",
…
  "C.after_model -> B.after_model",
…
  "model -> C.after_model",
```

`A.after_model` 是模型之后的最后一个节点钩子。它的三条出边分别通向 `tools`、经由 `C.after_agent` 走向结束，或跳转回 `A.before_model`。`tools` 执行完后循环回到 `A.before_model`，因此 `before_agent` 钩子在每次运行中只会执行一次。

[图](#fig-4-5b)直接根据这份 Mermaid 文本画出了整张图。前置钩子向下汇入 `model`，后置钩子再按逆序向下走向结束。

```figure
id: fig-4-5b
kind: structure
title: 中间件 A、B 和 C 构成的图
claim: 前置钩子按列表正序串联进 model，after_model 钩子按逆序串联，再由 A.after_model 决定走向 tools、结束还是回到 A.before_model.
caption: 从顶部的 __start__ 往下读。蓝色方框是钩子节点，两侧的琥珀色虚线通道会回跳到 A.before_model。 From capture/out/49-draw-middleware.txt.
```

## 单次工具往返的完整顺序 {#s-middleware-hooks-and-their-order-the-order-of-one-tool-round-trip}

采集套件跑了一个带单次工具调用的问题，并记录下触发过的每一个钩子：

```listing
title: 单次工具往返时的钩子执行顺序
source: capture/out/09-middleware-order.txt
lang: json
note: 仅节选首次模型调用和工具调用。第二次模型调用重复模型部分，最后由三个 `after_agent` 钩子收尾。
---
  "A.before_agent",
  "B.before_agent",
  "C.before_agent",
  "A.before_model",
  "B.before_model",
  "C.before_model",
  "A.wrap_model_call enter",
  "B.wrap_model_call enter",
  "C.wrap_model_call enter",
  "  model called",
  "C.wrap_model_call exit",
  "B.wrap_model_call exit",
  "A.wrap_model_call exit",
  "C.after_model",
  "B.after_model",
  "A.after_model",
  "A.wrap_tool_call enter add",
  "B.wrap_tool_call enter add",
  "C.wrap_tool_call enter add",
  "C.wrap_tool_call exit",
  "B.wrap_tool_call exit",
  "A.wrap_tool_call exit",
…
  "C.after_agent",
  "B.after_agent",
  "A.after_agent"
```

三条规则决定了这个顺序，[图](#fig-4-5)直观呈现了它们：

1. `before_agent` 和 `before_model` 钩子按列表正序执行，即 A、B、C。
2. `after_model` 和 `after_agent` 钩子按列表逆序执行，即 C、B、A。
3. 包装钩子呈洋葱式嵌套：排在列表最前面的中间件在最外层，因此 A 最先进入、最后退出。

```figure
id: fig-4-5
kind: flow
title: 三个中间件的钩子执行顺序
claim: 节点钩子在模型之前按 A、B、C 顺序运行、在模型之后按 C、B、A 运行，而包装钩子以 A 为最外层嵌套执行.
caption: 从左到右阅读时间轴。每个圆点是通道 A、B 或 C 中的一个节点钩子，每条色带是一个包装钩子从进入到退出的跨度。编号阶段在图下方列出，最底行给出 model 节点周围的边。 From capture/out/09-middleware-order.txt.
```

官方文档的自定义中间件页面陈述了相同的三条规则 {{docs oss/python/langchain/middleware/custom}}，我们在锁定版本上的采集结果与之完全一致。

## 顺序会改变什么 {#s-middleware-hooks-and-their-order-what-the-order-changes}

如果某个中间件必须看到最原始的请求和最终的响应，就把它排在第一位。靠前的包装钩子能观察到后面所有包装钩子的动作；靠前的节点钩子则在模型前最先跑、模型后最后跑。

`after_model` 的逆序执行会带来一个隐患。在 `after_model` 里设置 `jump_to` 的中间件，会比排在它前面的所有中间件的 `after_model` 更早执行。如果前面排着 `HumanInTheLoopMiddleware`，这次跳转就可能绕过人工审批。反过来排在批量模式下同样会出问题：被拒绝的调用依然被执行了。[第 6.5 节](#s-human-in-the-loop-batched-and-per-call)展示了这两种情况（见 Issue `langchain#40492`），而逐调用模式在两种顺序下都是安全的 {{issue langchain#40492}}。人工介入文档页建议把 `HumanInTheLoopMiddleware` 放在重试和错误处理中间件之前 {{docs oss/python/langchain/human-in-the-loop}}。

**jump_to：** 节点钩子可以返回的一个键，用来把流程跳转到 `model`、`tools` 或 `end`。钩子必须先通过 `hook_config(can_jump_to=...)` 或装饰器的 `can_jump_to` 选项声明允许跳转的目标，才能使用该键。

## 名称必须唯一 {#s-middleware-hooks-and-their-order-names-must-be-unique}

`create_agent` 使用中间件的 `name` 属性来命名它，默认值为类名。同一个类的两个实例会撞名，智能体直接拒绝：

```listing
title: 两个同名的中间件
source: capture/out/09-middleware-order.txt
lang: text
---
create_agent(middleware=[A, A]):

raised builtins.AssertionError: Please remove duplicate middleware instances.
```

要想同时挂载同一类的两个实例，必须给每个实例不同的 `name`。采集套件的 `Traced` 中间件就把自身标签作为名称返回：

```listing
title: 自定义 `name` 属性
source: capture/s_agents.py
lang: python
---
    @property
    def name(self):
        return self.label
```

[第 8.3 节](#s-cost-the-framework-against-a-plain-sdk-loop)给出了每个钩子的实测开销。

```takeaways
- 需要看到最原始请求和最终响应的中间件，应放在列表最前面。
- 记住 `after_model` 钩子按列表逆序运行。
- 当其他中间件会在 `after_model` 中设置 `jump_to` 时，人工审批请改用 `per_call` 模式。
- 为每个中间件实例提供唯一的 `name`。
- 如果智能体通过 `ainvoke` 运行，务必为每个包装钩子补上对应的异步方法。
```

Sources: capture/s_agents.py, capture/out/09-middleware-order.txt, capture/out/49-draw-middleware.txt; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/middleware/custom, oss/python/langchain/human-in-the-loop); issue langchain#40492; libs/langchain_v1/langchain/agents/middleware/types.py and libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0.
