# 护栏、PII 与决策中间件（Beta）

> `PIIMiddleware` 按固定规则改写或拦截一类个人数据，而两个 beta 中间件则询问决策模型来挑选模型或拦截调用。

一名用户把邮箱地址和银行卡号贴进了你的客服智能体，模型提供方立刻就拿到了这两项数据。第二天，模型又请求删除 `main` 分支，而工具直接照办了。这两个事故都说明，在用户、模型与工具之间缺少一道拦截检查。

读完本节后，你能选择合适的 PII 处理策略，说出 `PIIMiddleware` 的作用位置，并读懂它改写了哪些内容。你还能配置 `ModelRouterMiddleware` 和 `AutoModeMiddleware`，并说出它们的决策模型会收到哪些信息。

## 两类护栏 {#s-guardrails-pii-and-the-decision-middleware-beta-two-kinds-of-guardrail}

**护栏：** 运行在智能体内部的检查机制，用于改写、拦截或中止请求、回复或工具调用。

官方文档护栏页将护栏分为两类 {{docs oss/python/langchain/guardrails}}。确定性护栏依靠固定规则（例如正则表达式），速度快且结果可复现，但会漏掉规则未能描述的模式。基于模型的护栏需要调用模型或分类器，每次检查都要付出一次调用成本。

`PIIMiddleware` 是 `langchain` 内置的确定性护栏。`HumanInTheLoopMiddleware` 则把决策交给人工，详见[第 6.5 节](#s-human-in-the-loop-batched-and-per-call)。下面介绍的两个决策中间件都属于基于模型的护栏。

## `PIIMiddleware` {#s-guardrails-pii-and-the-decision-middleware-beta-piimiddleware}

**PIIMiddleware：** 在消息中查找某一类个人数据并对每处匹配执行固定策略的中间件。

每个实例只负责一种数据类型：`email`、`credit_card`、`ip`、`mac_address`、`url`，或者搭配自定义 `detector` 的任意名称 {{code libs/langchain_v1/langchain/agents/middleware/pii.py}}。需要检测几种类型，就挂载几个实例。每个实例的默认名称是 `PIIMiddleware[<type>]`，因此同类型的两个实例会发生命名冲突。它的默认值决定了作用位置：

| 参数 | 默认值 | 作用位置 |
|---|---|---|
| `apply_to_input` | `True` | `before_model` 中的最新一条用户消息 |
| `apply_to_output` | `False` | `after_model` 中的最新一条 AI 消息 |
| `apply_to_tool_results` | `False` | `before_model` 中最新一条 AI 消息之后的工具消息 |
| `strategy` | `redact` | 命中匹配时的处理方式 |

该中间件直接改写状态里的消息，因此检查点和追踪记录里存下的也是改写后的文本。采集套件把包含四类数据的同一条输入，依次送入挂载单个中间件的智能体。[图](#fig-4-8)将四种策略的结果并排对照。

```figure
id: fig-4-8
kind: comparison
title: 同一输入上的四种 PII 策略
claim: redact 和 hash 会替换匹配项，mask 保留银行卡后四位，而 block 在模型收到任何调用前直接抛异常.
caption: 每一行是挂载单个 PIIMiddleware 的一次采集套件运行。左列是策略配置，右列是模型实际收到的文本或报错。 From capture/out/14-mw-pii.txt.
```

```listing
title: 经 `PIIMiddleware('credit_card', strategy='mask')` 处理后的用户消息
source: capture/out/14-mw-pii.txt
lang: json
---
    "content": "Mail ada@example.com, card **** **** **** 1111, from 192.168.1.20, see https://example.com/x",
```

`hash` 会写入数据类型加上一段短哈希，此处为 `<ip_hash:55235459>`。相同的地址总是映射到相同的哈希值，模型既看不到原值，又能区分两个值是否相同。`block` 则在调用模型前直接报错：

```listing
title: `PIIMiddleware('email', strategy='block')`
source: capture/out/14-mw-pii.txt
lang: text
note: 报错之后的模型调用日志为空。
---
raised langchain.agents.middleware._redaction.PIIDetectionError: Detected 1 instance(s) of email in text content

model calls, as the model received them:
[]
```

自定义检测器可以是正则表达式，也可以是函数。采集套件用它脱敏匹配 `sk-[a-z0-9]{8}` 的密钥：

```listing
title: 自定义检测器
source: capture/s_middleware.py
lang: python
---
        middleware=[PIIMiddleware("api_key", detector=r"sk-[a-z0-9]{8}", strategy="redact")], inp=ask("my key is sk-abcd1234"), first=0)
```

模型实际收到的是 `my key is [REDACTED_API_KEY]`，并回复称密钥已被脱敏。开启 `apply_to_output=True` 后，采集套件要求模型回复 `Write to grace@example.org.`，写入状态的结果变成了 `Write to [REDACTED_EMAIL].`。

针对输入的四次运行都从 Qwen3 4B 那里收到了同一句回复：`I'm sorry, but I can't assist with that request.`。因为每次只遮住了其中一类，输入里仍留着银行卡号、地址或 URL，模型依然选择了拒答。脱敏改变的是模型看到的字符，并不会让整条请求在模型眼里变得安全。

官方文档护栏页还描述了 `apply_to_output=True` 对应的流式转换器：它会暂存每个文本块的最后 128 个字符，防止跨越分片边界的敏感信息漏网发出 {{docs oss/python/langchain/guardrails}}。采集套件没有对 `PIIMiddleware` 做流式测试，这项验证留待下一版，见[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)。

## 决策模型 {#s-guardrails-pii-and-the-decision-middleware-beta-decision-models}

**决策模型：** `langchain-core` 1.8.0 新增的 `langchain_core.decisions` 中的 `BaseDecisionModel`。它专门回答带类型约束的问题，例如在具名选项中做选择，或者评估某个陈述为真的概率。

据发布说明，两个决策中间件都是 `langchain` 1.5.0 新增的，且都处于 beta 阶段。官方文档预置中间件页把两者都标为 beta {{docs oss/python/langchain/middleware/built-in}}。但在源码里，只有 `ModelRouterMiddleware` 挂了 `beta` 装饰器并在实例化时发出警告；`AutoModeMiddleware` 只在文档字符串里提了一句 beta，运行时没有任何警告 {{code libs/langchain_v1/langchain/agents/middleware/auto_mode.py}}。目前 LangChain 只为 OpenAI 和 Google 提供了官方决策模型实现。

因此采集套件自己写了大约 34 行的 `OllamaDecisionModel` 来作答：它把每个问题连同状态用 JSON 模式发给 Qwen3 4B，再把返回的 JSON 转成强类型答案。下面展示的问题正是中间件实际发出的载荷，答案则是模型的真实返回。

## `ModelRouterMiddleware` {#s-guardrails-pii-and-the-decision-middleware-beta-modelroutermiddleware}

`ModelRouterMiddleware` 在 `before_agent` 中提一个单选题，随后整次运行的每一次模型调用都使用选出的那个模型。采集套件给它配了 `fast` 和 `deep` 两个路由，它发出的问题如下：

```listing
title: `ModelRouterMiddleware` 发出的问题
source: capture/out/20-mw-decisions.txt
lang: json
---
    "questions": {
      "model_route": {
        "type": "choice",
        "criteria": {
          "fast": "arithmetic and short answers",
          "deep": "long reasoning"
        },
        "instructions": "Pick the cheapest model that can answer."
      }
    }
```

决策模型选了 `fast`，给出 0.999 的概率，而 `deep` 仅为 0.001。`deep` 路由指向 `qwen3:8b`，它一次也没被调用。唯一的一次模型调用落到了 `fast` 模型上，传给 `create_agent` 的默认模型也未被调用，而路由结果写进了 `state["model_route"]`。同时本次运行发出了警告 `LangChainBetaWarning: The middleware `ModelRouterMiddleware` is in beta.`。

## `AutoModeMiddleware` {#s-guardrails-pii-and-the-decision-middleware-beta-automodemiddleware}

**AutoModeMiddleware：** 在每次调用指定工具之前询问决策模型该调用存在风险的概率，概率达到或超过 0.5 时即拦截调用的中间件。

该中间件会向决策模型发送本次工具调用、工具描述以及最近最多 30 条消息 {{code libs/langchain_v1/langchain/agents/middleware/auto_mode.py}}。被拦截的调用会收到一条错误 `ToolMessage`，工具不会执行。未列入检查清单的工具则不经询问直接放行。如果决策模型抛异常，异常直接向上抛出且工具不执行。注意这个中间件只会拦截，绝不会请求人工审批。

采集套件把 `delete_branch` 和 `add` 列入清单，并让模型在一次回复里同时调用两者。决策模型给 `delete_branch` 打了 0.999，给 `add` 打了 0.0：

```listing
title: 一次被拦截的调用与一次被放行的调用
source: capture/out/20-mw-decisions.txt
lang: json
note: 两条 `ToolMessage`，消息 id 已省略。
---
    "type": "ToolMessage",
    "content": "The tool call `delete_branch` was blocked because it was classified as risky (probability: 1.00). The tool was not executed.",
    "name": "delete_branch",
…
    "tool_call_id": "<uuid-3>",
    "status": "error"
  },
  {
    "type": "ToolMessage",
    "content": "5",
    "name": "add",
```

哪怕用户明明用直白的话要求删除分支，这次调用依然被拦下了，因为中间件的内置指令把破坏性操作归为高风险。在同场景的一次较早录制里，决策模型甚至给 `add` 也打了 0.999 并拦下了它。小参数决策模型随时可能误杀安全调用，上线前务必拿你的真实调用样本做实测。

[图](#fig-4-8b)画出了放行与拦截两条路径。再看决策模型收到的实际问题，其中的 `criteria` 竟然是 `null`：

```listing
title: `AutoModeMiddleware` 发出的问题
source: capture/out/20-mw-decisions.txt
lang: json
note: `instructions` 字段在第一句之后已省略。
---
    "is_risky": {
      "type": "noul",
…
      "criteria": null
    }
```

```figure
id: fig-4-8b
kind: decision
title: AutoModeMiddleware 对单次工具调用的处理
claim: 风险概率达到或超过 0.5 的受控工具调用会收到错误 ToolMessage 且永不执行，而除非显式传入 criteria，否则发出的问题中 criteria 为 null.
caption: 从顶部的工具调用往下阅读。琥珀色方框是发给决策模型的问题及其携带字段，玫瑰色方框是被拦截的 delete_branch 调用，绿色方框是放行执行的 add 调用。 From capture/out/20-mw-decisions.txt.
```

该中间件的配置类本来定义了默认判定标准（把造成伤害、超出用户授权、暴露数据或产生外部影响定义为有风险），但构造函数的默认参数写了 `criteria=None` 并原样往下传递，结果这个 `None` 覆盖掉了默认值 {{code libs/langchain_v1/langchain/agents/middleware/auto_mode.py}}。所以不传 `criteria` 参数时，决策模型只能看到指令而拿不到判定标准。只要你的决策模型需要判定标准，请显式传入带有 `true` 和 `false` 说明文本的 `NoulCriteria`。

```takeaways
- 需要移除几类个人数据，就挂载几个 `PIIMiddleware` 实例。
- 当模型可能在回复中复述个人数据时，设置 `apply_to_output=True`。
- 当命中敏感信息必须赶在模型看到之前叫停运行时，选用 `block` 策略。
- 注意 `AutoModeMiddleware` 虽是 beta，但实例化时不会发出警告。
- 务必显式给 `AutoModeMiddleware` 传入 `criteria`，因为默认值会把 `criteria` 设为 `null`。
- 需要人工审批工具调用时请使用 `HumanInTheLoopMiddleware`，因为自动模式只会拦截。
```

Sources: capture/out/14-mw-pii.txt, capture/out/20-mw-decisions.txt, capture/s_middleware.py, capture/README.md; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/guardrails, oss/python/langchain/middleware/built-in); libs/langchain_v1/langchain/agents/middleware/pii.py, auto_mode.py, and model_router.py at langchain==1.5.0; libs/core/langchain_core/decisions at langchain-core 1.8.0.
