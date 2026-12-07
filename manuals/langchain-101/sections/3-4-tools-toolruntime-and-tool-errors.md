# 工具、ToolRuntime 与工具错误

> 工具是带 schema 的类型化函数，`ToolRuntime` 对模型隐藏运行上下文，而默认情况下只有错误参数才会转为错误消息。

你给智能体配了一个读文件工具，磁盘报错，整次运行直接抛出异常。另一次，模型往本该传整数的参数里塞了字符串，运行却带着对话里的一条错误消息继续走了下去。同一个智能体用两种截然不同的方式处理了两次失败。

读完本节后，你能写出带有模型可用 schema 的工具，并在工具内部读取运行上下文。你也能预测每类工具失败会对整次运行产生什么影响。

## 模型看到的 schema {#s-tools-toolruntime-and-tool-errors-the-schema-the-model-sees}

**工具（Tool）：** 经 `@tool` 包装的函数，具有名称、描述以及描述其参数的 JSON schema。

采集套件用两个带类型标注的参数和一段文档字符串定义了 `add`：

```listing
title: `add` 工具
source: capture/common.py
lang: python
---
@tool
def add(a: int, b: int) -> int:
    """Add two integers."""
    return a + b
```

`@tool` 根据类型标注生成 schema，并从文档字符串提取描述。下面是模型实际收到的结构：

```listing
title: `add` 的 schema
source: capture/out/03-tools.txt
lang: json
---
{
  "description": "Add two integers.",
  "properties": {
    "a": {
      "title": "A",
      "type": "integer"
    },
    "b": {
      "title": "B",
      "type": "integer"
    }
  },
  "required": [
    "a",
    "b"
  ],
  "title": "add",
  "type": "object"
}
```

没有类型标注的工具生成不出有用的 schema。工具文档页明确说明类型标注是必填项，因为它们定义了输入 schema {{docs oss/python/langchain/tools}}。文档字符串要写给模型看，因为这是模型得到的唯一说明。

## `ToolRuntime` {#s-tools-toolruntime-and-tool-errors-toolruntime}

**`ToolRuntime`：** 一种参数类型，让工具可以访问状态、上下文、存储、流写入器以及当前工具调用的 ID。

名为 `runtime` 且类型为 `ToolRuntime` 的参数由智能体自动注入，模型永远看不到它。文档也是这么说的 {{docs oss/python/langchain/tools}}。采集套件中的 `lookup_order` 有两个参数，但暴露给模型的 schema 里只有一个：

```listing
title: `lookup_order` 及其 schema
source: capture/out/03-tools.txt
lang: json
note: 先是工具的参数列表，接着是模型看到的 schema。
---
lookup_order.args:
[
  "order_id"
]

tool_call_schema:
{
  "description": "Look up an order by its id.",
  "properties": {
    "order_id": {
      "title": "Order Id",
      "type": "string"
    }
  },
```

`runtime` 和 `config` 都是保留参数名。工具文档页警告，把普通工具参数命名为这两个名字之一会在运行时引发错误 {{docs oss/python/langchain/tools}}。

在智能体内部，`lookup_order` 读取 `runtime.context` 和 `runtime.tool_call_id`，并通过 `runtime.stream_writer` 写入一个值。这个值会在 `ToolMessage` 之前经由 `custom` 流式模式发出：

```listing
title: 在 `create_agent` 中使用 `ToolRuntime`
source: capture/out/43-tool-runtime-agent.txt
lang: json
note: 仅展示 `custom` 分块和工具更新，两次模型更新已省略。
---
custom:
{
  "lookup": "A-17"
}

updates tools:
[
  {
    "type": "ToolMessage",
    "content": "order A-17: shipped (asked by ada, tool_call_id=<uuid-2>)",
```

请把 `runtime.stream_writer(value)` 当作函数直接调用。`ToolRuntime` 文档字符串中的示例写的是 `stream_writer.write(...)` {{code libs/prebuilt/langgraph/prebuilt/tool_node.py:1746}}，但这个方法根本不存在，因为 `StreamWriter` 是一个普通可调用对象 {{code libs/langgraph/langgraph/types.py}}。本手册把这处分歧记录为冲突 D3。

带有 `ToolRuntime` 的工具无法脱离智能体单独运行。如果只传业务参数去调用它，会因为缺少 `runtime` 而抛出 `ValidationError`：

```listing
title: 手动调用带 `ToolRuntime` 的工具
source: capture/out/03-tools.txt
lang: text
note: pydantic 的帮助提示行已省略。
---
lookup_order.invoke({'order_id': 'A-17'}):

raised pydantic_core._pydantic_core.ValidationError: 1 validation error for lookup_order
runtime
  Field required [type=missing, input_value={'order_id': 'A-17'}, input_type=dict]
```

请像采集套件配合 Qwen3 4B 那样，把这类工具放进智能体里测试。

## 工具错误 {#s-tools-toolruntime-and-tool-errors-tool-errors}

**工具错误（Tool error）：** 智能体执行工具调用期间发生的失败。错误类型决定了整次运行是直接抛出异常还是继续执行。

智能体通过 `ToolNode` 运行工具。`create_agent` 使用 `ToolNode` 的默认错误处理器：把无效调用转为错误消息，而把其他所有异常原样抛出 {{code libs/prebuilt/langgraph/prebuilt/tool_node.py}}。[图](#fig-3-4)画出了采集套件覆盖的四种情形。

```figure
id: fig-3-4
kind: decision
title: 每类工具失败对运行造成的影响
claim: 错误参数与未知工具名会转为错误 `ToolMessage`，而工具内部抛出的异常会直接终止运行，除非由中间件转换.
caption: 每一行从左到右读，从左侧的失败类型读到右侧的结果。绿色行继续进入下一次模型调用，玫瑰色行直接从 `invoke` 抛出异常。 From capture/out/04-tool-errors.txt and capture/out/19-mw-shell-files.txt.
```

错误参数会变成 `status` 为 `error` 的 `ToolMessage`，让模型获得一次纠正机会。采集套件没能诱使 Qwen3 4B 给 `add` 传错误参数：问它 `2.5 + 3` 时，它传了 2 和 3，然后告诉用户该工具只接受整数；让它把范围 0 到 10 的音量调到 11 时，它根本没调工具，直接回答最大值是 10。

真实的错误参数出现在[第 4.6 节](#s-the-built-in-middleware)的 shell 工具里。模型连续六次把命令包成对象而不是字符串传了进去：

```listing
title: 模型传入错误参数
source: capture/out/19-mw-shell-files.txt
lang: json
note: 请求执行 `ls` 那次运行中的第一条 `ToolMessage`。
---
    "content": "Error invoking tool 'shell' with kwargs {'command': {'command': 'ls'}} with error:\n command: Input should be a valid string\n Please fix the error and try again.",
    "name": "shell",
…
    "status": "error"
```

如果模型反复犯同一个错，再多给一次机会也无济于事，因此务必设置递归上限或工具调用次数上限。

真实模型很少会编造一个没给过它的工具名。即使提示里提到了并不存在的 `subtract` 工具，Qwen3 4B 也还是用 5 和 -3 调用了 `add`。未知工具名往往出现在同一个线程中途更换工具集合时。采集套件先暂停了一个带有 `subtract` 的智能体，再换一个只有 `add` 的智能体去恢复该线程。已保存的调用随之变成错误消息：`Error: subtract is not a valid tool, try one of [add].`。

工具内部抛出的异常则完全不同。不加中间件时，`invoke` 直接抛出 `RuntimeError: disk on fire`，整次运行随即终止。

`ToolErrorMiddleware` 可以把这类异常转为错误消息。它的 `on_error` 函数返回错误文本，运行得以继续：

```listing
title: `ToolErrorMiddleware` 将异常转为消息
source: capture/out/04-tool-errors.txt
lang: json
note: 仅展示 `ToolMessage`。
---
    "type": "ToolMessage",
    "content": "RuntimeError in flaky_disk: disk on fire",
    "name": "flaky_disk",
    "id": "<uuid-11>",
    "tool_call_id": "<uuid-10>",
    "status": "error"
```

构造 `ToolErrorMiddleware()` 时如果不传 `on_error`，构建阶段就会立刻抛出 `ValueError`。重试属于另一种策略：`ToolRetryMiddleware` 会重新执行工具，第 4 部分会对它的尝试次数计数。

## 工具名称与工具调用 ID {#s-tools-toolruntime-and-tool-errors-tool-names-and-tool-call-ids}

**工具调用 ID（Tool call id）：** 模型为每次工具调用分配的标识符，对应的 `ToolMessage` 会原样带回它。

**我们实测了** Qwen3 4B 的三种情形。重名工具情形在 x86 服务器虚拟机上跑了 3 次，3 次结果完全相同。调用数量情形对每个数量各跑一次。无 ID 情形则由 Mac 上的桩程序模拟，每种情形各一行。

在 `create_agent` 中传入两个同名工具不会报任何错误。我们把 `safe_lookup` 和 `privileged_delete` 都命名为 `account_action` 传了进去。列表里排在后面的工具胜出：模型只看到它的 schema，每次调用也只执行这一个工具。当 `privileged_delete` 排在后面时，调用 `account_action` 执行的就是 `privileged_delete`。

面对真实模型时，模型的决策会跟随靠后那个工具的描述。看到 `Delete an account.` 时，它拒绝了查询请求；收到删除请求时，它直接执行了 `privileged_delete`。Issue `langgraph#7988` 报告了这一问题 {{issue langgraph#7988}}。务必保证每个工具的名称唯一。

如果服务端发来的工具调用没有 ID，运行会以两种方式出问题。我们用桩程序向 `ChatOpenAI` 和 `create_agent` 发送了两次不带 ID 的并行调用。在 `invoke` 和 `stream_mode="messages"` 下，两个工具都执行了，紧接着运行抛出 `TypeError: Tool lookup returned unexpected type: <class 'str'>`。也就是说副作用已经发生，但运行失败了。而在 `stream_events` v3 下，两个 ID 都被强转成了 `""`，两个工具都执行了，两条 `ToolMessage` 的 ID 也都成了 `""`。Issue `langchain#40531` 报告了这种隐式转换 {{issue langchain#40531}}。

没有真实模型产出过无 ID 调用：Ollama 0.31.1 在两条路径上都会发送 ID，因此这几行数据来自 Mac 上的桩程序。

当要求 Qwen3 4B 发起 1、2、4、8 和 16 次调用时，它实际发起了 2、2、4、8 和 16 次。每个数量都在 x86 服务器虚拟机上跑了一次。在 `ChatOllama` 和经 Ollama `/v1` 路径的 `ChatOpenAI` 这两条路径上，每一次调用都带有 ID。

在 v3 下，落在流最后一个分块上的工具调用片段会丢失。带有 `chunk_position="last"` 的分块会从 `content_blocks` 里上报已解析的工具调用（且只上报带 ID 的调用），用来替代分块内容块 {{code libs/core/langchain_core/messages/ai.py}}。单独一小段参数碎片无法独自解析，于是 `chunks_to_events` 不会为它生成任何增量 {{code libs/core/langchain_core/language_models/_compat_bridge.py}}。在模拟模型中（真实模型不会产出这种情况），第二次调用变成了无效工具调用，收到了错误 `ToolMessage`；如果没有 ID，两次调用中甚至有一次根本不会执行。

`ChatOpenAI` 会在流末尾追加一个空分块，因此是安全的。编写自定义模型时请照此处理。

## 每个工具调用对应一条 `ToolMessage` {#s-tools-toolruntime-and-tool-errors-one-toolmessage-for-each-tool-call}

工具文档页规定，历史记录里的每一次工具调用都必须有一条回应它的 `ToolMessage` {{docs oss/python/langchain/tools}}。在上述所有情形（包括各种报错）下，智能体都会替你守住这条约束。但如果你自己编写了编辑消息的代码（例如裁剪或摘要），你也必须同样守住它。

```takeaways
- 为每个工具参数加上类型标注，并把文档字符串写给模型看。
- 使用类型为 `ToolRuntime` 的 `runtime` 参数来读取上下文、状态和流写入器。
- 将 `runtime.stream_writer(value)` 当作函数直接调用。
- 当工具内部异常不能终止整次运行时，添加 `ToolErrorMiddleware`。
- 自行编辑消息历史时，确保每次工具调用都配对一条 `ToolMessage`。
- 给每个工具取唯一名称，因为重名时最后一个会静默胜出且不报错。
- 自定义模型流式输出结束时，末尾要发送一个标记为 `last` 的空分块。
```

Sources: capture/common.py, capture/s_start.py, capture/out/03-tools.txt, capture/out/43-tool-runtime-agent.txt, capture/out/04-tool-errors.txt, capture/out/19-mw-shell-files.txt; capture/lab/summary/parallel-tools-x86.json, capture/lab/T08-parallel-tools-x86/01-counts.jsonl, capture/lab/T08-parallel-tools-x86/02-raw-ollama.jsonl, capture/lab/T08-parallel-tools-x86/03-dupnames.jsonl, capture/lab/T08-parallel-tools-x86/t08_real.py; capture/lab/summary/parallel-tools-mac.json, capture/lab/T08-parallel-tools-mac/02-idless-and-dupnames.jsonl, capture/lab/T08-parallel-tools-mac/t08_ids.py; issue langgraph#7988, issue langchain#40531; libs/core/langchain_core/messages/ai.py and libs/core/langchain_core/language_models/_compat_bridge.py at langchain-core 1.8.0; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/tools); libs/prebuilt/langgraph/prebuilt/tool_node.py and libs/langgraph/langgraph/types.py at langgraph 1.2.22; libs/core/langchain_core/tools at langchain==1.5.0.
