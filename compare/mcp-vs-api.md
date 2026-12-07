---
slug: mcp-vs-api
type: comparison
title: "MCP vs API：Model Context Protocol 带来了什么"
description: "API 服务于开发者写死的代码；MCP 让 AI 应用在运行时自主发现并调用工具。含对比表、适用场景与可运行代码。"
phrase: "mcp vs api"
searches: 2400
difficulty: 8
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-21"
updated: 2026-12-04
lessons:
  - phases/13-tools-and-protocols/01-the-tool-interface
  - phases/13-tools-and-protocols/02-function-calling-deep-dive
  - phases/13-tools-and-protocols/06-mcp-fundamentals
  - phases/13-tools-and-protocols/07-building-an-mcp-server
  - phases/13-tools-and-protocols/05-tool-schema-design
sources:
  - https://modelcontextprotocol.io/docs/getting-started/intro
  - https://modelcontextprotocol.io/docs/learn/architecture
  - https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching
  - https://modelcontextprotocol.io/specification/2026-07-28/server/tools
faq:
  - q: "MCP 不就是另一种 API 吗？"
    a: "MCP 是一套拥有固定方法集的协议，从这个意义上讲它确实也是一种 API。但它额外带来了一份面向 AI 应用的通用契约：每个 Server 都响应同一套发现与调用方法，因此宿主应用无需开发者专门编写对接代码，就能使用一个从未见过的 Server。"
  - q: "MCP 会取代 REST API 吗？"
    a: "不会。MCP Server 通常架设在已有 API、数据库或文件系统前面，把其中一部分能力包装成工具（tools）、资源（resources）和提示词模板（prompts）暴露出来。你的 Web 应用、移动端和其他后端服务照常直接调用原有 API，MCP 只是为 AI 应用新开的一扇门。"
  - q: "MCP 和 Function Calling 有什么区别？"
    a: "Function Calling 是模型请求调用工具的方式：应用把工具定义发给模型，模型返回结构化的调用请求。MCP 则是应用获取工具定义并执行调用的方式——向 Server 查询工具列表并触发工具调用。如果只用原生 Function Calling，应用开发者就得自己描述并执行每一个工具。"
  - q: "什么情况下不该用 MCP？"
    a: "只要不是由模型决定调用什么，就可以跳过 MCP。定时任务、网页前端或支付服务每次都调固定接口，运行时发现毫无增益。另外，如果只是单个应用加上你自己维护的少数几个工具，用 Function Calling 加直接调 API 组件更少、更简单。"
  - q: "MCP 是有状态（stateful）还是无状态（stateless）的？"
    a: "从 2026-07-28 协议版本起，MCP 是无状态的。每个请求都会在 _meta 字段里携带协议版本和客户端能力，因此 Server 可以独立处理每一次请求，并通过 server/discover 方法对外声明支持的版本与能力。2025-11-25 及之前的版本使用 initialize 握手，市面上仍存在运行旧版本的 Server。"
---

当调用目标由你自己写的代码决定时（如 Web 应用、批处理任务、微服务），直接调用 API。当需要让 AI 应用在运行时自行发现并调用这些操作，且能跨多个宿主复用、无需为每个应用单独写对接代码时，在 API 前面架一层 MCP Server。MCP 不会取代 API，它通常只是包装 API。

## MCP vs API 一览

这里的“API”指最常见的情形：拥有自定义路径与数据结构、由开发者手写代码调用的 HTTP API。

| | MCP | API（HTTP/REST） |
|---|---|---|
| 本质是什么 | 连接 AI 应用与外部系统的开放标准 | 一个程序暴露给另一个程序的任意接口 |
| 谁决定发起调用 | 宿主应用内部的模型 | 编写代码的开发者 |
| 接口发现方式 | 运行时发现：`tools/list`、`resources/list`、`prompts/list`、`server/discover` | 提前获知：开发者阅读文档或 Schema |
| 消息格式 | 基于固定方法集的 JSON-RPC 2.0 | 由各 API 自行规定：路径、HTTP 方法、请求体 |
| 暴露的内容 | 工具（操作）、资源（数据）、提示词（模板） | 接口端点（Endpoints） |
| 传输方式 | 本地 Server 用 Stdio；远程 Server 用 Streamable HTTP | HTTP |
| 返回结果结构 | `content` 数组（文本、图片、音频、资源链接），可选 `structuredContent` | 由 API 自行定义，通常为 JSON |
| 逐请求元数据 | 每次请求的 `_meta` 中均携带协议版本与客户端能力 | 由 API 自行定义 |
| 身份认证 | HTTP 传输下支持 Bearer Token、API Key 或自定义请求头；官方文档推荐 OAuth | 由 API 自行定义 |
| 集成成本 | 一个 Server 可接入所有支持 MCP 的宿主 | 每个消费端应用都需要单独开发对接 |

表中 MCP 一列的内容均来自本页来源所列的 Model Context Protocol 官方文档（2026-12-04 查阅），对应协议版本 2026-07-28；2025-11-25 及更早版本使用带连接级能力的 `initialize` 握手。下文提到的客户端列表与代码中的版本号同样出自该次查阅。

## 何时选择哪一种

### 选择 MCP 的场景

- 调用方是 AI 应用，需要由模型自行决定执行哪项操作。
- 希望同一套集成方案能直接在多个宿主里运行。MCP 官方文档列出的支持客户端包括 Claude、ChatGPT、Visual Studio Code 和 Cursor。
- 工具列表会动态变化。宿主只需重新调用 `tools/list` 即可发现新工具，无需修改客户端代码。
- 除了操作（tools）之外，还需要把数据和模板交给模型：在 MCP 中，资源（resources）和提示词（prompts）是与工具并列的独立原语。
- 公司内有多个 Agent 需要访问同一批内部系统，你想在统一入口处集中做权限管控。

### 选择直接调用 API 的场景

- 调用方是普通程序代码，没有模型参与决策，运行时发现不会带来任何好处。
- 只有一个应用、一个模型，以及你自己掌控的几个函数。直接用 Function Calling 配合 API 调用更简洁。
- 需要对请求细节做精确控制：自定义请求头、分页逻辑、重试策略或流式格式。
- 调用处于性能敏感的热路径上，不值得多增加一跳网络转发和一层序列化开销。

### 两者结合的场景

这是最标准的架构形态：保留原有 API 作为所有调用方的单一事实来源（source of truth），再在其上加一层轻量的 MCP Server，只挑出适合交给 AI 应用的少数操作，并以面向模型的方式写好描述。

## 代码：双方各举一例

两段脚本都只使用 Python 标准库，可以直接运行。

直接调用 API。调用方代码事先就已经知道接口路径和参数名。

```python
import json
import threading
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer


class WeatherAPI(BaseHTTPRequestHandler):
    def do_GET(self):
        body = json.dumps({"city": "Pune", "temp_c": 31}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


server = HTTPServer(("127.0.0.1", 0), WeatherAPI)
threading.Thread(target=server.handle_request).start()

url = f"http://127.0.0.1:{server.server_port}/v1/weather?city=Pune"
with urllib.request.urlopen(url) as response:
    print(json.load(response))
server.server_close()
```

```text
{'city': 'Pune', 'temp_c': 31}
```

通过 MCP 风格消息完成同一操作。客户端事先对 Server 一无所知：先列出可用工具，再按拿到的名字发起调用。这里展示的是进程内的消息结构示意，而非完整 Server；在“构建 MCP Server”一课中会加入真正的传输层。

```python
import json

META = {
    "io.modelcontextprotocol/protocolVersion": "2026-07-28",
    "io.modelcontextprotocol/clientCapabilities": {},
}
TOOLS = [{
    "name": "weather_current",
    "description": "Current temperature for a city",
    "inputSchema": {
        "type": "object",
        "properties": {"city": {"type": "string"}},
        "required": ["city"],
    },
}]


def server(request):
    params = request["params"]
    if request["method"] == "tools/list":
        result = {"resultType": "complete", "tools": TOOLS, "ttlMs": 0, "cacheScope": "private"}
    elif request["method"] == "tools/call" and params["name"] == "weather_current":
        text = f"{params['arguments']['city']}: 31 C"
        result = {"resultType": "complete", "content": [{"type": "text", "text": text}]}
    elif request["method"] == "tools/call":
        error = {"code": -32602, "message": f"Unknown tool: {params['name']}"}
        return {"jsonrpc": "2.0", "id": request["id"], "error": error}
    else:
        error = {"code": -32601, "message": "Method not found"}
        return {"jsonrpc": "2.0", "id": request["id"], "error": error}
    return {"jsonrpc": "2.0", "id": request["id"], "result": result}


def call(request_id, method, **params):
    request = {"jsonrpc": "2.0", "id": request_id, "method": method, "params": {**params, "_meta": META}}
    return server(json.loads(json.dumps(request)))


tools = call(1, "tools/list")["result"]["tools"]
print([tool["name"] for tool in tools])
answer = call(2, "tools/call", name=tools[0]["name"], arguments={"city": "Pune"})
print(answer["result"]["content"][0]["text"])
```

```text
['weather_current']
Pune: 31 C
```

在真实的宿主应用里，模型就坐在最后两步之间：它读取 `tools/list` 返回的工具描述，再决定要不要调用 `weather_current` 以及传入什么参数。

## 常见误区

- **以为 MCP 会取代 API。** MCP Server 底层依然得调用具体系统。先把 API 建好，再用 MCP 包装。
- **把所有接口原封不动映射成工具。** 模型需要阅读每一个工具的描述。应当围绕具体任务提炼出少量命名清晰、参数类型明确的工具，而不是把整张路由表一股脑塞进去。
- **把客户端标识当成凭据。** `_meta` 中的客户端名称是自报信息，只适合展示与调试。必须在每个处理函数执行前做好真正的认证与鉴权。
- **依赖连接级状态。** 在 2026-07-28 协议版本中，不要假设之前的请求已经告知过协议版本或客户端能力，务必直接从当前请求读取。
- **把指令混在返回数据里。** 工具返回结果和资源内容都属于来自外部系统的数据，宿主绝不能把其中的文本当成可执行指令。
- **对有实质后果的工具省去审批门控。** 会发消息、删数据或花钱的工具必须设置人工确认或更严格的权限范围。即便是标了“只读”的工具也不能随意做投机调用：一次读取同样可能泄露隐私记录，或把查询文本发往外部系统，因此务必先检查授权与数据流向。
- **把 MCP 和 Function Calling 混为一谈。** Function Calling 负责“模型到应用”这一半，MCP 负责“应用到 Server”这一半。大多数 Agent 会同时用到两者。

{{faq}}

## 通过动手构建来学习

以下免费课程会从模型内部向外逐层搭起整套协议栈：

1. [The Tool Interface — 为什么 Agents 需要结构化 I/O](/learn/tools-and-protocols/the-tool-interface)：所有工具协议底层的“描述—决策—执行—观察”循环。
2. [Function Calling 深入解析 — OpenAI, Anthropic, Gemini](/learn/tools-and-protocols/function-calling-deep-dive)：模型如何向应用请求调用工具。
3. [Tool Schema Design — 命名、描述、参数约束](/learn/tools-and-protocols/tool-schema-design)：如何为工具命名和定义类型，让模型准确选中目标。
4. [MCP 基础：无状态请求与 JSON-RPC](/learn/tools-and-protocols/mcp-fundamentals)：消息封装格式、逐请求元数据与能力发现机制。
5. [构建 MCP Server：无状态 Python 与 TypeScript](/learn/tools-and-protocols/building-an-mcp-server)：分别用 Python 和 TypeScript 动手实现可运行的 Server。
