# 结构化输出：AutoStrategy、ProviderStrategy 与 ToolStrategy

> `ToolStrategy` 要求模型发起工具调用并无限重试，`ProviderStrategy` 要求提供方返回 JSON 且绝不重试，`AutoStrategy` 则在每次模型调用前从中二选一。

你想从一封邮件里提取出订单对象，于是把一个 Pydantic 类传给了 `response_format`。在一个模型上它正常返回了对象，在更小的模型上它一直循环直到撞上递归上限，在第三个提供方上还没发出第一次请求就抛出了异常。最终拿到哪种结果，取决于实际执行的策略。

读完本节后，你能预测智能体会采用哪种策略、发给模型什么内容，以及它会以何种方式失败。你还能依据我们在四种模型规模上实测的失败率来挑选策略。

## 三种策略 {#s-structured-output-autostrategy-providerstrategy-toolstrategy-three-strategies}

**结构化输出策略：** `create_agent` 让模型按你的 schema 返回对象的方式，结果会写入输出状态的 `structured_response` 字段。

- **`ToolStrategy`：** 为每个 schema 绑定一个工具，强制设置 `tool_choice="any"`，并解析工具调用的参数。遇到解析错误时，把报错发回给模型再次请求。
- **`ProviderStrategy`：** 把 schema 作为 `response_format` 传给模型提供方，并将回复文本按 JSON 解析。只尝试一次。
- **`AutoStrategy`：** 持有 schema，并在每次模型调用前解析为上述两种策略之一。

直接传入普通 schema（例如 Pydantic 类）时，会被自动包装为 `AutoStrategy` {{code libs/langchain_v1/langchain/agents/factory.py}}。这些策略都定义在 `langchain.agents.structured_output` 中。

## `AutoStrategy` 如何选择 {#s-structured-output-autostrategy-providerstrategy-toolstrategy-how-autostrategy-chooses}

当模型 profile 标明 `structured_output` 为真时，`AutoStrategy` 选择 `ProviderStrategy`。唯一例外是带工具的智能体使用 3 系列之前的 Gemini 模型。在其余所有情况下，它会对照一份固定名单检查模型名称，例如 `gpt-4o`、`gpt-4.1` 和部分 Claude 模型。若名字均未命中，就选用 `ToolStrategy` {{code libs/langchain_v1/langchain/agents/factory.py:581-626}}。[图](#fig-4-2)画出了这个选择过程。

```figure
id: fig-4-2
kind: decision
title: 实际运行哪种策略以及它如何失败
claim: 显式指定的策略绝不会被改换，而 AutoStrategy 只在每次调用前依据模型 profile 或名称做决定，因此任何失败都不会把运行切到另一种策略.
caption: 从上往下阅读。琥珀色方框表示 create_agent 在发请求前做的选择，玫瑰色方框表示各策略最终落入的失败状态。 From capture/out/07-structured-output.txt, capture/out/08-structured-errors.txt, capture/lab/summary/structured-output-mac.json, and capture/lab/T06-structured-output-mac-real/01-provider-paths.jsonl.
```

采集套件用两个不带自定义工具的 `ChatOllama` 模型跑了同一个 schema。第一个模型没有 profile，智能体为其绑定了一个以 schema 命名的工具：

```listing
title: 无 profile 模型上的普通 schema
source: capture/out/07-structured-output.txt
lang: json
note: 首次模型调用，仅节选消息与已绑定的工具。
---
    "messages": [
      "human: What is 2 + 3?"
    ],
    "tools": [
      "Answer"
    ]
```

智能体同时请求了 `tool_choice="any"`，但 `ChatOllama.bind_tools` 会丢弃这个参数，因为 Ollama 没有该选项 {{code libs/partners/ollama/langchain_ollama/chat_models.py}}。所以在 Ollama 上没有任何机制能强制调用 schema 工具。这一次模型依然调用了 `Answer`，传回的 `value` 为 5。

第二个模型配置了 `{"structured_output": True}` 的 profile。智能体没有绑定 schema 工具，而是传入了 `response_format`，`ChatOllama` 将其作为 JSON schema 格式发给了 Ollama：

```listing
title: profile 标明 `structured_output` 的模型上的普通 schema
source: capture/out/07-structured-output.txt
lang: json
note: 首次模型调用，仅节选消息与格式字段。
---
    "messages": [
      "human: What is 2 + 3?"
    ],
    "format": "json schema"
```

回复文本是 `{"value": 5}`，智能体则用默认值补全了 `unit`。

`ChatOllama` 默认没有 profile，Ollama 的模型名也不在固定名单里。因此在 Ollama 上，普通 schema 和 `AutoStrategy` 始终按 `ToolStrategy` 运行。在锁定版本中，`AutoStrategy` 在 `claude-haiku-5-5` 上同样解析为 `ToolStrategy`，因为它的 profile 中 `structured_output` 为假，且模型名不在选用 `ProviderStrategy` 的名单中。

## `ToolStrategy` {#s-structured-output-autostrategy-providerstrategy-toolstrategy-toolstrategy}

`ToolStrategy` 接受 Pydantic 类、dataclass、`TypedDict`、JSON schema `dict` 或多个类的联合类型。遇到联合类型时，它会为每个成员各绑定一个工具，让模型通过选择工具来选择返回类型：

```listing
title: `ToolStrategy` 为联合类型的每个 schema 各绑定一个工具
source: capture/out/07-structured-output.txt
lang: json
note: 联合类型运行中绑定的工具列表。
---
    "tools": [
      "Answer",
      "Refusal"
    ]
```

`TypedDict` 返回一个 `dict`，dataclass 返回该类实例，而 JSON schema `dict` 会直接返回参数且不做校验 {{code libs/langchain_v1/langchain/agents/structured_output.py}}。采集套件要求模型用英文单词填写数值，借此向整数字段传入字符串，但 Qwen3 4B 依然传回了数字：

```listing
title: JSON schema 的运行结果
source: capture/out/07-structured-output.txt
lang: text
note: JSON schema 运行得到的 `structured_response`。
---
structured_response:
{
  "value": 5
}
```

当参数未通过校验时，`ToolStrategy` 会把错误写进一条 `ToolMessage` 并再次调用模型。这条消息以 `Please fix your mistakes.` 结尾，来自模板 `STRUCTURED_OUTPUT_ERROR_TEMPLATE` {{code libs/langchain_v1/langchain/agents/factory.py:128}}。我们的模型没有传出非法值。要求把 3.5 填入整数字段 `value` 时，它传了 `value` 为 3、`unit` 为 `"5"`，通过了校验。

如果一条 AI 消息里同时出现两个结构化工具调用，同样会触发重试。采集套件要求模型在一次回复中同时调用 `Answer` 和 `Refusal`，模型照做了：

```listing
title: 出现两次结构化调用后的重试消息
source: capture/out/08-structured-errors.txt
lang: json
note: 两条 `ToolMessage` 中的第一条，第二条文本相同。
---
    "content": "Error: Model incorrectly returned multiple structured responses (Answer, Refusal) when only one is expected.\n Please fix your mistakes.",
    "name": "Answer",
…
    "status": "success"
```

随后模型单独发起了 `Answer` 调用，运行以 `value` 为 5 结束。请注意，每条重试消息的 `status` 都是 `success`，尽管正文里写着错误。只统计报错状态 `ToolMessage` 的代码会把这类重试漏掉。

**handle_errors：** `ToolStrategy` 用来控制重试行为的参数。默认值为 `True`，遇到任意解析错误都会重试。传入字符串会替换重试提示文本。传入异常类型或异常类型元组时，只对这些错误重试。传入可调用对象则会接收错误并返回重试文本。设为 `False` 时，首次错误调用就会直接抛出 `StructuredOutputValidationError`。

重试逻辑位于 `_handle_structured_output_error` {{code libs/langchain_v1/langchain/agents/factory.py:649-671}}，两处抛异常的位置分别在 {{code libs/langchain_v1/langchain/agents/factory.py:1271}} 和 {{code libs/langchain_v1/langchain/agents/factory.py:1333}}。该参数的类型与默认值 `True` 定义在 {{code libs/langchain_v1/langchain/agents/structured_output.py:212-253}}。其文档字符串注明 `dict` schema 不会经过校验，因此 `handle_errors` 对它们不起作用。

## `ProviderStrategy` {#s-structured-output-autostrategy-providerstrategy-toolstrategy-providerstrategy}

`ProviderStrategy` 把 schema 发给提供方，并把回复文本解析为 JSON。只要文本不是合法 JSON 或校验失败，运行就会在第一次调用时直接报错。

在 Ollama 上，schema 会成为请求的 `format` 字段，回复必须符合该格式。采集套件先后要求模型输出单词、3.5 以及一句纯英文句子，每次模型都返回了合法 JSON，例如 `{ "value": 5 }`。报错来自绑定普通工具的场景。绑定 `add` 工具后，回复中没有文本内容，智能体试图把空内容当成 JSON 解析：

```listing
title: 绑定 `add` 工具时的 `ProviderStrategy`
source: capture/out/07-structured-output.txt
lang: text
---
raised langchain.agents.structured_output.StructuredOutputValidationError: Failed to parse structured output for tool 'Answer': Native structured output expected valid JSON for Answer, but parsing failed: Expecting value: line 1 column 1 (char 0)..
```

联合类型甚至走不到这一步。在我们所有的测试中，`ProviderStrategy(Union[Refund, Exchange])` 在构建策略对象时、还没运行 `create_agent` 就抛出了 `ValueError: Unsupported schema type` {{code libs/langchain_v1/langchain/agents/structured_output.py:180-194}}。

## 运行时不会切换策略 {#s-structured-output-autostrategy-providerstrategy-toolstrategy-no-change-of-strategy-at-run-time}

官方文档的结构化输出页面称，当模型不支持原生结构化输出时，智能体会改用工具调用，且对普通 schema 和 `ProviderStrategy` 都如此描述 {{docs oss/python/langchain/structured-output}}。但源码会原样保留显式传入的策略，且 `AutoStrategy` 只根据模型 profile 和名称做解析 {{code libs/langchain_v1/langchain/agents/factory.py}}。本手册以源码为准，并将这两处分歧记录为冲突 D121 和 D209。

我们通过 `ChatOpenAI` 和 `ChatOllama` 在 Ollama 上测了五个模型，每种组合跑 3 次。没有任何聊天模型拒绝该格式。`ProviderStrategy` 在 `/v1` 上发送 `response_format` 为 `json_schema`，在 `/api/chat` 上发送 `format`，24 次运行全部拿到合法的 `Contact` 对象。`AutoStrategy` 对所有 Ollama 模型都选了 `ToolStrategy`，因为没有任何 profile 把它们标成支持结构化输出。唯一一次真正被拒绝的是嵌入模型 `nomic-embed-text`：

```listing
title: 对不支持聊天的模型显式使用 `ProviderStrategy`
source: capture/lab/T06-structured-output-mac-real/01-provider-paths.jsonl
lang: json
note: 仅节选客户端、策略、模型、结果、错误以及这唯一一次请求。
---
{"kind": "run", "client": "ChatOpenAI", "strategy": "ProviderStrategy", "model": "nomic-embed-text:latest", …"outcome": "raised", "error_type": "OpenAIInvalidRequestError", "error": "Error code: 400 - \"nomic-embed-text:latest\" does not support chat", …"requests": [{"path": "/v1/chat/completions", "status": 400, "req_keys": ["messages", "model", "response_format", "seed", "stream", "temperature", "tools"], "response_format_type": "json_schema", …}], "n_requests": 1, …}
```

一次请求，一次报错，没有第二次带工具的请求。代码不会在出错时切换策略，所以文档里的说法只适用于代码事先认识的模型。

两条路径在耗时上也有差异。在 Mac 上用 Qwen3 4B 时，`ProviderStrategy` 每次运行耗时 18 到 27 s，而工具调用只需 2.3 到 3.9 s，因为格式约束下模型输出了 239 个 token，工具调用只输出了 35 个。使用 `gpt-oss:20b` 和 `qwen3:8b` 时，格式约束耗时 35 到 46 s，尽管模型输出的 token 比工具调用更少。`qwen3:0.6b` 在两条路径上均为 2.3 到 3.9 s。

## 两种空手而归的运行 {#s-structured-output-autostrategy-providerstrategy-toolstrategy-two-runs-that-end-with-nothing}

`handle_errors=True` 没有重试次数限制。当 `tools=[]` 时，智能体图存在一条 `model` 指向 `model` 的边，会一直循环直到产出结构化响应。能叫停它的只有递归上限，而智能体默认值是 9999 步。在实验中，Ollama 上的 Qwen3 0.6B 从未调用该工具，每次都回复纯文本或空消息，智能体则把每次回复连同之前的消息一并发回。在 `recursion_limit=12` 下它发起了 12 次模型调用，在上限 25 下发起了 25 次，随后抛出 `GraphRecursionError`，10 次运行无一例外。

Qwen3 4B Instruct 的循环停得更早，是由提供方截断的。面对 `TypedDict` 和 dataclass，模型连续两次用纯文本回答 `2 + 3 = 5.`。智能体发出第三次请求时，消息末尾连续出现了两条 AI 消息，Ollama 直接返回 400 拒绝。

在 Mac 上，无论使用 `ChatOllama` 还是走 `/v1` 的 `ChatOpenAI`，无论 `recursion_limit` 设为 12 还是 25，40 次运行中有 40 次都触发了这个错误。`ChatOpenAI` 明明发送了 `tool_choice: "required"`，模型仍然用文本作答。同一台服务器上的 Qwen3 0.6B 没有遇到 400，可见这项检查取决于模型模板。x86 服务器虚拟机上的采集记录展示了第三次请求：

```listing
title: `TypedDict` 运行中的第三次请求
source: capture/out/07-structured-output.txt
lang: text
note: 先是报错，随后是第三次模型调用的消息列表。
---
raised ollama._types.ResponseError: {"error":{"code":400,"message":"Cannot have 2 or more assistant messages at the end of the list.","type":"invalid_request_error"}} (status code: 400)
…
    "call": 3,
    "messages": [
      "human: What is 2 + 3?",
      "ai: 2 + 3 = 5.",
      "ai: 2 + 3 = 5."
    ],
```

只要智能体带有至少一个你自己的工具，纯文本回复就会直接结束运行。绑定 `add` 工具后，模型先调用 `add`，接着用文本作答。两次模型调用之后，运行无异常结束，而 `structured_response` 为 `None`。每次运行结束后都应检查 `structured_response` 是否为 `None`。

## 四种模型规模的失败率 {#s-structured-output-autostrategy-providerstrategy-toolstrategy-failure-rates-on-four-model-sizes}

**我们实测了** Mac 上 Ollama 的四个 Qwen3 模型在不同策略下的表现，关闭思考模式并将温度设为 0。智能体不带自定义工具，每次运行最多允许 10 次模型调用。测试覆盖四种 schema：扁平结构、嵌套结构、联合类型以及双枚举结构。每个模型与 schema 组合在 0.6B 模型上跑 20 条输入，其余模型各跑 10 条，共计 600 次运行。这些运行不含查询工具；绑定查询工具后两种策略在 Ollama 上都会失效，[第 4.3 节](#s-structured-output-which-strategy-on-which-provider)专门实测了那种场景。

在 Ollama 上 `AutoStrategy` 与 `ToolStrategy` 的配置完全一致，跑出的结果也完全相同。只要运行抛异常或没有返回 `structured_response`，就计为失败：

| 模型 | `ToolStrategy` 失败数 | `ProviderStrategy` 失败数 | 排除联合类型后的 `ProviderStrategy` |
|---|---|---|---|
| `qwen3:0.6b` | 36 / 80，45% | 20 / 80，25% | 0 / 60 |
| `qwen3:1.7b` | 6 / 40，15% | 10 / 40，25% | 0 / 30 |
| `qwen3:4b-instruct` | 11 / 40，27.5% | 13 / 40，32.5% | 3 / 30 |
| `qwen3:8b` | 10 / 40，25% | 10 / 40，25% | 0 / 30 |

在 0.6B、1.7B 和 8B 模型上，`ProviderStrategy` 的全部失败都发生在构建联合类型时。去掉联合类型后，`ToolStrategy` 分别失败了 36/60、6/30、11/30 和 10/30。[图](#fig-4-2b)展示了每一次运行的结果。

```figure
id: fig-4-2b
kind: chart
title: 每次结构化输出运行的结果
claim: ProviderStrategy 仅在联合类型和 3 次枚举运行中失败，而 ToolStrategy 除 2 次外，其余全部失败都集中在嵌套和枚举 schema 上.
caption: 每个圆点代表 Mac 上的一次运行，每一行对应一种 schema 与策略组合，每一列对应一个模型。蓝色表示首次调用即合法，琥珀色表示重试后合法，玫瑰色表示抛异常。 From capture/lab/summary/structured-output-mac.json.
```

在 8B 模型上，嵌套 schema 让 `ToolStrategy` 在 10 次运行中全部撞上 10 次调用上限，在 0.6B 模型上则是 20 次中撞上 19 次。模型把 schema 定义本身当成数据传了回来，每次重试都在重复同样的错。在 4B 模型上，3 次嵌套运行因 Ollama 报工具调用 JSON 被截断而结束，3 次枚举运行因重试留下连续两条 AI 消息而触发 Ollama 400。

结构化输出文档页称 `ProviderStrategy` 在可用时是最可靠的方法 {{docs oss/python/langchain/structured-output}}。在嵌套 schema 上，它在三个模型上产出的合法对象都多于 `ToolStrategy`，在 1.7B 模型上打平。在枚举 schema 上，它在 0.6B 和 1.7B 上领先，在 4B 和 8B 上打平。但它不支持联合类型，也从不重试。

## 合法不等于正确 {#s-structured-output-autostrategy-providerstrategy-toolstrategy-valid-is-not-correct}

一个合法对象只是符合 schema，字段里依然可能填着错的值。在枚举 schema 测试里，模型要为一张工单选择优先级和分类。查看拿到 `structured_response` 的 `ProviderStrategy` 运行，从最小模型到最大模型，字段值与我们标注一致的比例分别是 4/20、3/10、4/7 和 4/10。由于人工标注带有主观判断，请把它理解为与单名标注者的一致率。

```takeaways
- 按提供方自行指定策略，因为 `AutoStrategy` 只看模型 profile 和名称。
- 需要联合类型时使用 `ToolStrategy`，因为 `ProviderStrategy` 在构建阶段就会拒绝它。
- 使用 `ToolStrategy` 时务必设置 `recursion_limit`，因为 `handle_errors=True` 没有重试次数限制。
- 只要智能体带有工具，每次运行后都要检查 `structured_response` 是否为 `None`。
- 使用 `ProviderStrategy` 时要预期首次回复出错即抛异常，在带工具的 Ollama 上更会在首次调用直接失败。
- 用标注数据检验结构化输出的字段值，因为通过 schema 校验的对象依然可能填错内容。
```

Sources: capture/out/07-structured-output.txt, capture/out/08-structured-errors.txt, capture/s_agents.py; libs/partners/ollama/langchain_ollama/chat_models.py at langchain-ollama 1.1.0; capture/lab/summary/structured-output-mac.json, capture/lab/T06-structured-output-mac/01-ollama-runs.jsonl, capture/lab/T06-structured-output-mac/03-ollama-seq-n10.jsonl, capture/lab/T06-structured-output-mac/t06_run.py, capture/lab/T06-structured-output-mac/t06_schemas.py; capture/lab/last-two-mac/01-toolstrategy-text.jsonl, capture/lab/last-two-mac/04-small-model-probe.jsonl, capture/lab/last-two-mac/lt1_toolstrategy_text.py, capture/lab/last-two-mac/lt1b_small_model_probe.py, capture/lab/last-two-mac/lt_common.py; capture/lab/summary/structured-output-mac-real.json, capture/lab/T06-structured-output-mac-real/01-provider-paths.jsonl, capture/lab/T06-structured-output-mac-real/t06_provider_real.py; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/structured-output); libs/langchain_v1/langchain/agents/factory.py and libs/langchain_v1/langchain/agents/structured_output.py at langchain==1.5.0.
