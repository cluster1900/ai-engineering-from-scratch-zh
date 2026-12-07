---
slug: rag-vs-mcp
type: comparison
title: "RAG vs MCP：各自的作用以及何时结合使用"
description: "RAG 是将检索到的文本加入 Prompt 的技术；MCP 是连接 AI 应用与工具和数据的协议。详解两者如何配合，附可运行代码。"
phrase: "rag vs mcp"
searches: 880
difficulty: 6
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-12"
updated: 2026-12-04
lessons:
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/07-advanced-rag
  - phases/13-tools-and-protocols/06-mcp-fundamentals
  - phases/13-tools-and-protocols/10-mcp-resources-and-prompts
  - phases/13-tools-and-protocols/07-building-an-mcp-server
sources:
  - https://modelcontextprotocol.io/docs/getting-started/intro
  - https://modelcontextprotocol.io/docs/learn/architecture
faq:
  - q: "MCP 会取代 RAG 吗？"
    a: "不会。它们解决的是不同层面的问题。RAG 是一种技术：找到相关文本并将其放进 Prompt。MCP 是一种协议：为 AI 应用发现并调用服务器上的工具、读取数据提供统一标准。你完全可以把一套检索流水线封装成搜索工具，通过 MCP 对外提供。"
  - q: "RAG 和 MCP 可以一起使用吗？"
    a: "可以。把你的检索器封装到 MCP Server 后面，作为一个工具（例如 search_docs）对外暴露，或者将单篇文档暴露为 MCP Resource。这样，任何支持 MCP 的宿主应用都能接入你的知识库，而且由模型决定何时需要检索，而不必每次请求都强制检索。"
  - q: "MCP Resource 和 RAG 是一回事吗？"
    a: "不完全是。Resource 是位于稳定 URI 下的内容，由宿主、应用或用户主动选择读取；RAG 则是搜索步骤，用来判断哪些内容与当前问题相关。Resource 提供了“可获取的对象”，而检索告诉你“什么值得获取”。"
  - q: "要让 LLM 访问公司内部数据，选哪个更好？"
    a: "如果答案散落在大量文档的某些段落里，应该构建检索（RAG）。如果涉及实时系统（例如工单系统、数据库或日历），模型需要查询实时状态或执行修改操作，则应通过 MCP 暴露工具。大多数企业级助手最终都需要两者并用。"
  - q: "MCP 需要向量数据库吗？"
    a: "不需要。MCP 对服务器如何查找数据没有任何限制。MCP Server 背后的工具可以执行 SQL 查询、调用 API、读取文件，也可以检索向量索引。向量数据库只是实现检索的常见方式之一，并不属于 MCP 协议本身。"
---

RAG 与 MCP 并不是二选一的替代关系。RAG 是一种技术：检索相关文本并添加到 Prompt 中。MCP 是一种协议：为 AI 应用调用工具和读取服务器数据提供标准接口。需要基于文档提供有据可查的回答时用 RAG，需要将模型连接到外部系统时用 MCP。你也可以直接把检索器放在 MCP 工具的背后。

## RAG 与 MCP 一览

| | RAG | MCP |
|---|---|---|
| 它是什么 | 一种技术（检索增强生成，Retrieval-Augmented Generation） | 一种协议（模型上下文协议，Model Context Protocol） |
| 解决什么问题 | 模型不了解你的私有文档 | 每个 AI 应用对接每个外部系统都要写定制集成代码 |
| 传输什么内容 | 文本分块（Chunks），送入 Prompt | 客户端与服务器之间的 JSON-RPC 2.0 消息 |
| 为模型提供什么 | 可供阅读的知识 | 可调用的工具（Tools）、可读取的资源（Resources）、可起步的提示模板（Prompts） |
| 能否执行操作 | 不能，只负责读取 | 能，工具可以创建、更新或删除数据 |
| 何时获取上下文 | 通常在每次提问时由流水线自动触发 | 由模型或宿主决定何时调用工具或读取资源 |
| 你需要构建什么 | 分块策略、Embeddings、索引、检索器、Prompt 模板 | 一个能够列出并执行工具、资源和提示模板的服务器 |
| 谁可以复用它 | 仅限集成了该流水线的那个应用 | 任何支持 MCP 协议的宿主应用 |
| 典型故障 | 未能检索到正确的段落 | 模型选错了工具或填错了参数 |
| 是否标准化 | 否，它是一种有多种实现方式的架构模式 | 是，拥有公开规范的开放标准 |

上表中的 MCP 列参考了本页所列的 Model Context Protocol 官方文档（阅读于 2026-12-04），对应协议版本 `2026-07-28`，这也是下文代码示例中使用的版本字符串。

## 如何选择

### 何时选择 RAG

- 答案存在于可以预先建立索引的文本中：操作手册、规章制度、Wiki、代码库。
- 语料库太大，无法全部粘贴进 Prompt，而每个问题只需要其中几段内容。
- 你需要向用户展示答案的来源出处。
- 每次提问都应当触发检索，而不需要交给模型做决定。

### 何时选择 MCP

- 模型需要实时数据：工单的当前状态、数据库中的某一行记录、今天的日程。
- 模型需要执行动作：创建工单、发送消息、运行查询。
- 你希望一套集成能够跨多个 AI 应用复用，而不是为每个应用重复开发。
- 多个团队的 Agent 需要访问相同的内部系统，且你希望在一处集中控制权限。

### 何时两者结合使用

当你既有文档又有业务系统时，常见有三种组合方式：

1. **将检索封装为 MCP 工具。** 服务器暴露 `search_docs` 工具，由模型在问题需要时主动调用。这种模式常被称为 Agentic RAG。
2. **将文档暴露为 MCP 资源。** 每篇文档对应一个 URI，由宿主或用户按需附加到上下文中。
3. **并行使用。** 应用每次都从知识库自动检索文档，同时额外通过 MCP 工具对接实时业务系统。

## 代码对比：各自一个示例

下面两段脚本均只使用 Python 标准库。

RAG：找到最相关的文档并拼接进 Prompt。这里用词集合重叠度代替向量检索。

```python
docs = {
    "refunds.md": "Refunds are issued within 14 days of purchase with a receipt.",
    "shipping.md": "Standard shipping takes 3 to 5 business days.",
    "hours.md": "Support is open Monday to Friday, 9am to 6pm.",
}


def words(text):
    return set(text.lower().replace(".", "").replace(",", "").replace("?", "").split())


def retrieve(question):
    return max(docs, key=lambda name: len(words(question) & words(docs[name])))


question = "How many days do refunds take?"
source = retrieve(question)
print(f"Context ({source}): {docs[source]}\nQuestion: {question}")
```

```text
Context (refunds.md): Refunds are issued within 14 days of purchase with a receipt.
Question: How many days do refunds take?
```

MCP：同样的检索逻辑，但改为通过符合 MCP 结构的工具消息来调用。这只是一个进程内的请求与响应结构示意，而非完整的服务器。

```python
import json

docs = {
    "refunds.md": "Refunds are issued within 14 days of purchase with a receipt.",
    "shipping.md": "Standard shipping takes 3 to 5 business days.",
    "hours.md": "Support is open Monday to Friday, 9am to 6pm.",
}
META = {
    "io.modelcontextprotocol/protocolVersion": "2026-07-28",
    "io.modelcontextprotocol/clientCapabilities": {},
}


def words(text):
    return set(text.lower().replace(".", "").replace(",", "").replace("?", "").split())


def search_docs(query):
    name = max(docs, key=lambda doc: len(words(query) & words(docs[doc])))
    return f"{name}: {docs[name]}"


def server(request):
    params = request["params"]
    if request["method"] == "tools/call" and params["name"] == "search_docs":
        text = search_docs(params["arguments"]["query"])
        result = {"resultType": "complete", "content": [{"type": "text", "text": text}]}
        return {"jsonrpc": "2.0", "id": request["id"], "result": result}
    error = {"code": -32601, "message": "Method not found"}
    return {"jsonrpc": "2.0", "id": request["id"], "error": error}


request = {
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {"name": "search_docs", "arguments": {"query": "How many days do refunds take?"}, "_meta": META},
}
print(json.dumps(server(request)["result"]["content"], indent=2))
```

```text
[
  {
    "type": "text",
    "text": "refunds.md: Refunds are issued within 14 days of purchase with a receipt."
  }
]
```

检索逻辑本身没有任何变化。变化的只是接口：第一段脚本是单个程序内的直接函数调用；第二段脚本响应的是一条 `tools/call` 消息。它依然只是消息格式的最小示意，在外部 MCP 客户端能够接入之前，你还需要为 `server` 套上真正的 MCP Server 框架和传输层（Transport）。

## 常见误区

- **纠结两者二选一。** 一个是技术，一个是协议。真正该问的问题是“我需要检索吗？”以及“我需要一套标准接口来连接工具和数据吗？”。
- **通过工具直接返回整篇大文档。** 如果一个 MCP 工具直接吐出 50 页的文件，会瞬间撑爆上下文窗口。应当只返回相关段落，也就是在工具背后依然要做检索。
- **以为上了 MCP 就能改善检索质量。** 如果工具背后的搜索本身不准，协议只会把糟糕的结果稳定地传递回来。
- **明明工具调用更合适，却每轮对话都强制检索。** 像打招呼或简单追问这类回合根本不需要搜索，让模型自主决定调用搜索工具可以省下大量无效上下文。
- **用离线检索去查实时数据。** 索引只是某个时间点的快照。要查订单的实时状态，应该直接调用拥有该数据的业务系统。
- **把检索或工具返回的文本当成指令执行。** 文档内容和工具返回值都属于外部数据，宿主应用绝不应听从其中夹带的指令。
- **把同一个东西同时暴露为 Tool、Resource 和 Prompt。** 应按意图区分：Tool 用于执行操作，Resource 是某个 URI 下的内容，Prompt 是供用户选择的模板。

{{faq}}

## 通过动手构建来学习

下面这些免费课程将带你从零实现这两套机制：

1. [RAG（检索增强生成）](/learn/llm-engineering/rag)：分块、Embeddings、相似度搜索与 Prompt 构造。
2. [Advanced RAG：Chunking、Reranking 与混合检索](/learn/llm-engineering/advanced-rag)：当基础检索不够用时该叠加哪些手段。
3. [MCP 基础：无状态请求与 JSON-RPC](/learn/tools-and-protocols/mcp-fundamentals)：消息格式与能力发现机制。
4. [构建 MCP Server：无状态 Python 与 TypeScript](/learn/tools-and-protocols/building-an-mcp-server)：动手写出一个带工具的可运行服务器。
5. [MCP Resource 与 Prompt：无状态 Server 的可寻址上下文](/learn/tools-and-protocols/mcp-resources-and-prompts)：什么时候该把内容设计为 Resource 而不是 Tool。
