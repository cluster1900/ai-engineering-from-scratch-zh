# init_chat_model 与模型配置档案

> `init_chat_model` 将 `provider:model` 字符串转换为对应提供商包里的聊天模型，而决定一次失败调用重试多少次的是该提供商包，而不是 LangChain。

你把 `"qwen3:4b"` 传给 `create_agent`，还没发第一个请求就收到 `ValueError`。或者你把客户端超时设成 15 s，结果一次必然超时的调用拖了 46.3 s 才返回。这两种现象都源于模型字符串的解析方式以及究竟哪一层在做重试。

读完本节后，你能写出可正确解析的模型字符串并读取模型配置档案。你也能算清一次失败的模型调用一共会发起多少次尝试。

## 模型字符串 {#s-init-chat-model-and-model-profiles-model-strings}

**模型字符串（Model string）：** 模型的文本写法，例如 `openai:gpt-4.1`，`init_chat_model` 和 `create_agent` 都接受用它来代替模型对象。

文档给出的格式是提供商名、冒号加模型名，例如 `openai:o1` {{docs oss/python/langchain/models}}。只有当第一个冒号之前的部分属于 30 个已知提供商之一时，`init_chat_model` 才会在第一个冒号处切分字符串 {{code libs/langchain_v1/langchain/chat_models/base.py}}。接着它会从对应的提供商包中导入模型类：

```listing
title: 三个模型字符串及各自构造出的模型类
source: capture/out/01-init-chat-model.txt
lang: text
note: 仅截取三行结果，中间的配置档案内容已省略。
---
openai:gpt-4.1 -> langchain_openai.chat_models.base.ChatOpenAI
…
anthropic:claude-sonnet-4-6 -> langchain_anthropic.chat_models.ChatAnthropic
…
ollama:qwen3:4b -> langchain_ollama.chat_models.ChatOllama
```

如果没有已知前缀，`init_chat_model` 会根据模型名的开头猜测提供商。`gpt-` 和 `o3` 会被猜成 OpenAI，`claude` 会被猜成 Anthropic。如果名称不匹配任何规则，就会立即报错：

```listing
title: 没有已知提供商前缀的名称
source: capture/out/01-init-chat-model.txt
lang: text
note: 提供商列表与帮助信息行已省略。
---
init_chat_model('qwen3:4b'):

raised builtins.ValueError: Unable to infer model provider for model='qwen3:4b'. Please specify 'model_provider' directly.
```

因此 `ollama:qwen3:4b` 能正常工作，而 `qwen3:4b` 不行。Ollama 标签里的冒号会被保留为模型名的一部分，因为代码只按第一个冒号切分。[图](#fig-3-2)画出了这三条解析路径。

```figure
id: fig-3-2
kind: decision
title: init_chat_model 如何解析模型字符串
claim: 已知前缀会直接选定提供商，其次按已知名称前缀推断，其余任意字符串都会在发请求之前抛出 `ValueError`.
caption: 从上往下读。每一行都是代码按执行顺序做的一次判断，路径上附有本次采集中的示例字符串。 From capture/out/01-init-chat-model.txt.
```

调用 `init_chat_model` 时如果不传模型名并指定 `configurable_fields`，它会返回一个 `_ConfigurableModel`。具体模型会在运行时从配置中按你指定的前缀（例如 `llm_model`）选定。

## 模型配置档案 {#s-init-chat-model-and-model-profiles-model-profiles}

**模型配置档案（Model profile）：** 挂在 `model.profile` 上的字典，记录单个模型的容量限制与特性，例如上下文大小以及是否支持结构化输出。

提供商包从各自包内的数据文件读取配置档案。下面是 `gpt-4.1` 配置档案的一部分：

```listing
title: `openai:gpt-4.1` 配置档案节选
source: capture/out/01-init-chat-model.txt
lang: json
note: 仅保留长度上限与四项特性字段。
---
  "max_input_tokens": 1047576,
  "max_output_tokens": 32768,
…
  "tool_calling": true,
  "structured_output": true,
…
  "tool_call_streaming": true,
…
  "mid_conversation_tools": false
```

`ollama:qwen3:4b` 的配置档案为 `null`，采集套件里使用的 `ChatOllama` 模型同样如此。读取配置档案的代码必须容忍 `None`。`create_agent` 会读取其中的 `structured_output` 来挑选结构化输出策略，第 4 部分会详细展开。

## 重试 {#s-init-chat-model-and-model-profiles-retries}

**重试层（Retry layer）：** 在调用失败后重新向模型发起请求的那段代码。提供商包内部的客户端是一层，`ModelRetryMiddleware` 是另一层。

模型文档页说聊天模型默认会对网络错误、429 和 5xx 最多重试 6 次 {{docs oss/python/langchain/models}}。重试中间件文档页则说其默认配置总共发起 3 次尝试 {{docs oss/python/langchain/middleware/built-in}}。我们在锁定版本下对两层都做了计数。

**我们实测了**尝试次数：在 x86 服务器虚拟机上，每个单元格跑 3 次。来自 `langchain-openai` 1.8.0 的 `ChatOpenAI` 通过 Ollama 的 `/v1` 路径调用 Qwen3 4B。我们在 Ollama 前面放了一个中继，专门在每次调用时断开连接或把请求拖过超时时间。

对于连接被拒绝的场景，目标端口上没有监听进程。`ChatOllama` 则按同样方式访问 Ollama 的原生路径。全部 3 次运行测出的次数完全一致。[图](#fig-3-2b)展示了每一次运行。

| 中继处制造的故障 | 客户端默认配置 | 仅启用中间件 | 两层同时启用 |
|---|---|---|---|
| 每次调用断开连接 | 3 次尝试，随后抛出 `OpenAIConnectionError` | 3 次尝试，随后返回一条 `AIMessage` | 9 次尝试 |
| 每次调用拒绝连接 | 3 次尝试，随后抛出 `OpenAIConnectionError` | 3 次尝试，随后返回一条 `AIMessage` | 9 次尝试 |
| 每次调用超时 | 3 次尝试，随后抛出 `OpenAITimeoutError` | 3 次尝试，随后返回一条 `AIMessage` | 9 次尝试 |
| Ollama 针对未知模型返回的真实 404 | 1 次尝试，随后抛出 `OpenAIModelNotFoundError` | 1 次尝试 | 1 次尝试 |
| `ChatOllama` 遇到上述任意故障 | 1 次尝试，随后抛出 `ollama` 客户端的错误 | 3 次尝试，随后返回一条 `AIMessage`（404 同样如此） | 无客户端重试层 |

`ChatOpenAI` 的客户端默认发起了 3 次尝试，即重试 2 次。`ChatOpenAI` 把 `max_retries` 留给底层 `openai` 客户端决定，而它的默认值是 2 {{code libs/partners/openai/langchain_openai/chat_models/base.py}}。通过 `init_chat_model("openai:...")` 得到的同样是 3 次尝试。文档里写的 6 次在这个包上并不成立。`ChatOllama` 只尝试了 1 次，因为 `ollama` 客户端根本不重试。

两层同时开启时，重试次数会相乘。中间件的 3 次尝试里，每一次都会触发 3 次客户端尝试。客户端超时设为 15 s，中继每次把请求扣住 20 s。于是 9 次尝试的中位耗时达到 142 s，而仅靠客户端的 3 次尝试只花了 46.3 s。

只开中间件时，运行不会抛出异常。它以一条写着 `Model call failed after 3 attempts with OpenAIConnectionError` 的 `AIMessage` 收尾，因为 `on_failure` 的默认值是 `continue`。让中继代替模型返回 429 或 500 测出的次数完全相同。

```figure
id: fig-3-2b
kind: chart
title: 单次持续失败的模型调用在中继处触发的尝试次数
claim: 在每种持续故障的每次运行中，客户端默认配置与中间件各自发起 3 次尝试，而两层叠加后发起了 9 次.
caption: 每个圆点代表一次运行，每一列对应一种配置。三组分别对应每次调用断连、端口拒绝连接和每次调用超时。`ChatOpenAI` 遇到真实 404 时只尝试了 1 次，未在图中绘出。 From capture/lab/summary/retries-x86.json.
```

遇到单次断连、拒连或超时时，除未配中间件的 `ChatOllama`（直接抛错）外，其余所有配置都成功恢复。客户端默认配置与双层配置下由客户端完成了重试；仅开中间件时因关闭了客户端重试，由中间件完成了重试。成功恢复的运行一共发起了 3 次模型尝试，其中包含了工具步骤之后的那次模型调用。

只选一层重试。使用 `ModelRetryMiddleware` 时，在模型上设置 `max_retries=0`；或者干脆不用这个中间件。然后再按照所选那一层实际会发起的尝试次数来倒推你的超时预算。

```takeaways
- 按 `provider:model` 格式书写模型字符串，例如 `ollama:qwen3:4b`。
- 读取 `model.profile` 的字段前，先检查它是否为 `None`。
- 亲手数清你所用提供商包的重试次数，因为文档写的 6 次在 `ChatOpenAI` 上并不成立。
- 添加 `ModelRetryMiddleware` 时，用 `max_retries=0` 关闭客户端重试。
- `ChatOpenAI` 遇到 404 会立刻失败，而使用 `ChatOllama` 时需要加上 `retry_on` 过滤器。
```

Sources: capture/out/01-init-chat-model.txt; capture/lab/summary/retries-x86.json, capture/lab/T05-retries-x86/01-model-faults.jsonl, capture/lab/T05-retries-x86/t05_real.py, capture/lab/T05-retries-x86/lr_common.py; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/models, oss/python/langchain/middleware/built-in); libs/langchain_v1/langchain/chat_models/base.py at langchain==1.5.0; libs/partners/openai/langchain_openai/chat_models/base.py at langchain-openai==1.8.0.
