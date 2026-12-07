# 消息与内容块

> 每次模型输入与输出都是由四种消息类型构成的列表，而 `content_blocks` 可以将任意提供商的内容统一读取为相同的带类型内容块。

你把一个智能体从一家提供商切到另一家，原本读取模型推理文本的代码立刻失效。一家把推理放在 `thinking` 块里，另一家放在 `reasoning` 块里。两者虽然都是 `AIMessage` 的 `content`，但形态截然不同。

读完本节后，你能构造每一种消息类型，并从 `AIMessage` 中读取工具调用。你也能通过跨提供商保持一致的标准内容块来读取消息内容。

## 四种消息类型 {#s-messages-and-content-blocks-the-four-message-types}

**消息（Message）：** 对话中的一条记录，包含类型、`content` 以及可选的 `id`。

`SystemMessage` 保存指令，`HumanMessage` 保存用户轮次，`AIMessage` 保存模型输出，`ToolMessage` 保存工具结果。下面是一段对话转为字典后的形态：

```listing
title: 以消息对象表示的一段对话
source: capture/out/02-messages.txt
lang: json
note: 该文件的第一部分，`SystemMessage` 已省略。
---
  {
    "type": "HumanMessage",
    "content": "What is 2 + 3?"
  },
  {
    "type": "AIMessage",
    "content": "",
    "tool_calls": [
      {
        "name": "add",
        "args": {
          "a": 2,
          "b": 3
        },
        "id": "call_1",
        "type": "tool_call"
      }
    ]
  },
  {
    "type": "ToolMessage",
    "content": "5",
    "name": "add",
    "tool_call_id": "call_1",
    "status": "success"
  },
  {
    "type": "AIMessage",
    "content": "The sum is 5.",
    "usage_metadata": {
      "input_tokens": 12,
      "output_tokens": 6,
      "total_tokens": 18
    }
  }
```

**工具调用（Tool call）：** `AIMessage.tool_calls` 中的一项，包含 `name`、已解析的 `args` 和 `id`。回应它的 `ToolMessage` 会在 `tool_call_id` 中携带同一个 ID。

请求调用工具的 `AIMessage` 其 `content` 为空。它的请求位于 `tool_calls` 中，且已从提供商的 JSON 文本解析为结构化对象。当提供商返回用量数据时，`usage_metadata` 会保存 token 计数。[图](#fig-3-3)展示了各个字段的位置。

```figure
id: fig-3-3
kind: structure
title: AIMessage 与其对应 ToolMessage 的字段结构
claim: 工具调用位于 `AIMessage.tool_calls` 而非 `content` 中，回应它的 `ToolMessage` 会在 `tool_call_id` 里重复它的 ID.
caption: 左侧卡片是请求调用 `add` 的 `AIMessage`，右侧卡片是回应它的 `ToolMessage`。连线连接两个保存 `call_1` 的字段。 From capture/out/02-messages.txt and capture/out/06-agent-run.txt.
```

你也可以直接传入普通字典和元组。`create_agent` 和所有聊天模型都会把 `{"role": "user", "content": "hi"}` 转成 `HumanMessage`，把 `("assistant", "hello")` 转成 `AIMessage`：

```listing
title: 经 `convert_to_messages` 转换后的字典与元组
source: capture/out/02-messages.txt
lang: json
---
  {
    "type": "HumanMessage",
    "content": "hi"
  },
  {
    "type": "AIMessage",
    "content": "hello"
  },
  {
    "type": "SystemMessage",
    "content": "be brief"
  }
```

## 内容块 {#s-messages-and-content-blocks-content-blocks}

**内容块（Content block）：** 消息中带有类型标识的组成部分，即包含 `type` 字段的字典，例如 `text`、`reasoning`、`image`、`file` 或 `tool_call`。

文档说明每条消息都提供 `content_blocks` 属性，在你读取它时把 `content` 解析成标准类型化内容块 {{docs oss/python/langchain/messages}}。同一页面还说明内容块是对 `content` 的补充而非替代 {{docs oss/python/langchain/messages}}。因此 `content` 保留提供商原始格式，而 `content_blocks` 提供统一的标准格式。

采集套件构造了一条 Anthropic 格式的 `AIMessage`：一个带签名的 `thinking` 块，后面跟一个文本块。`content_blocks` 将其读作标准块：

```listing
title: 将提供商内容读作标准内容块
source: capture/out/02-messages.txt
lang: json
---
  {
    "type": "reasoning",
    "reasoning": "Add the numbers.",
    "extras": {
      "signature": "sig"
    }
  },
  {
    "type": "text",
    "text": "The sum is 5."
  }
]

.text -> 'The sum is 5.'
```

`thinking` 块变成了 `reasoning`，没有标准名称的提供商专有字段则被放入 `extras`。`.text` 会把所有文本块拼接成一个字符串。在锁定版本下它是一个属性；写成 `.text()` 的旧代码虽然还能跑，但会发出警告。

对于包含工具调用且 `content` 为空的 `AIMessage`，`content_blocks` 会为每次调用提供一个 `tool_call` 块。因此只需遍历一次 `content_blocks`，就能按原顺序同时读出文本、推理和工具调用。

## 多模态输入 {#s-messages-and-content-blocks-multimodal-input}

`HumanMessage` 可以在 `content` 中放一个标准内容块列表。采集套件发送了一个文本块、一张通过 URL 引用的图片和一份 base64 编码的 PDF：

```listing
title: 一条多模态用户消息
source: capture/out/02-messages.txt
lang: json
note: 该消息的 `content` 列表。
---
      {
        "type": "text",
        "text": "Describe this image."
      },
      {
        "type": "image",
        "url": "https://example.com/cat.png"
      },
      {
        "type": "file",
        "base64": "JVBERi0=",
        "mime_type": "application/pdf"
      }
```

各个提供商包会把这些标准块转换成各自 API 要求的请求格式。模型支持哪些输入类型（如 `image_inputs` 和 `pdf_inputs`）记录在模型配置档案中，[第 3.2 节](#s-init-chat-model-and-model-profiles)展示过一份配置档案示例。

## 分块 {#s-messages-and-content-blocks-chunks}

**分块（Chunk）：** 模型流式返回的消息片段，例如 `AIMessageChunk`。多个分块可以用 `+` 拼成一条完整消息。

工具调用同样按分块流式传输。每个 `tool_call_chunk` 以文本形式保存一小段参数。把分块相加后，这些片段会拼接起来，解析完成的调用随之出现在 `tool_calls` 中：

```listing
title: 相加合并后的工具调用分块
source: capture/out/02-messages.txt
lang: json
---
{
  "tool_call_chunks": [
    {
      "name": "add",
      "args": "{\"a\": 2, \"b\": 3}",
      "id": "call_1",
      "index": 0,
      "type": "tool_call_chunk"
    }
  ],
  "tool_calls": [
    {
      "name": "add",
      "args": {
        "a": 2,
        "b": 3
      },
      "id": "call_1",
      "type": "tool_call"
    }
  ]
}
```

`langchain-core` 1.7.0 改动了流式输出在参数到达过程中报告工具调用参数的方式。第 5 部分会展示锁定版本下的流式事件。

## 裁剪 {#s-messages-and-content-blocks-trimming}

`trim_messages` 会保留末尾能塞进 token 预算的消息。当 `max_tokens=3` 且计数函数按每条消息计 1 时，它保留了系统消息和最后两条消息。加上 `start_on="human"` 后，它只留下了系统消息，因为没有任何保留下来的切片是以用户消息开头的：

```listing
title: 带 `start_on="human"` 的 `trim_messages` 结果
source: capture/out/02-messages.txt
lang: json
---
the same with start_on='human':
[
  {
    "type": "SystemMessage",
    "content": "You are terse."
  }
]
```

第一次裁剪的结果以一条 `ToolMessage` 开头，而对应的 `AIMessage` 已经被裁掉了。大多数提供商都会拒绝缺少对应调用的工具结果。因此请按轮次边界裁剪，并务必测试裁剪函数的实际输出。

```takeaways
- 从 `AIMessage.tool_calls` 读取工具调用，不要从 `content` 里读。
- 当代码需要兼容多家提供商时，统一通过 `content_blocks` 读取内容。
- 让每条 `ToolMessage` 始终与其回应的 `AIMessage` 工具调用成对保留。
- 把 `.text` 当作属性访问，不要加括号。
- 发送图片或文件之前，先检查模型配置档案。
```

Sources: capture/out/02-messages.txt, capture/out/06-agent-run.txt; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/messages, oss/python/releases/changelog); libs/core/langchain_core/messages at langchain==1.5.0.
