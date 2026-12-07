# 模型上下文协议（Model Context Protocol, MCP）

> MCP 为 AI Host 提供了统一的协议，用于动态发现和调用工具（Tools）、资源（Resources）与提示模板（Prompts）。2026-07-28 修订版使该协议彻底无状态化：能力声明与版本上下文随每一个请求独立传递，不再依赖连接绑定的握手。

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 11 · 09 (函数调用), Phase 11 · 03 (结构化输出)
**Time:** ~75 分钟

## 学习目标

- 明确区分 MCP Host、Client、Server、传输层（Transport）与 Server 原语（Primitives）。
- 构建携带 MCP 2026-07-28 规范必填元数据的 JSON-RPC 请求。
- 使用 `server/discover` 检查版本、身份与能力声明。
- 从 Tools、Resources 和 Prompts 返回具备类型标识与缓存感知的合规结果。
- 解释现代无状态 MCP 如何与握手时代的 Legacy Server 实现双时代互操作。
- 为 Server 确立安全的状态边界、传输策略与人工审批通道。

## 问题背景

你的应用需要数据库查询、日历操作与文件读取功能。若没有统一的通信协议，每一个 AI Host 都必须为完全相同的能力编写专有的发现、调用、错误处理、传输与鉴权粘合代码。

MCP 折叠了这一庞大的 N×M 集成矩阵。Server 暴露出标准的 JSON-RPC 接口；任何合规的 Client 均可发现该接口、将其呈现给模型或用户、执行调用并解析结果，无需为具体 Server 定制适配器。

但有一个关键边界至关重要：MCP 负责标准化通信协议本身。它不负责决定模型应该调用哪个工具，不负责把不可信内容自动变安全，也不会将无状态请求自动转换为持久应用状态。你的 Host 和 Server 依然需要对这些核心决策负责。

## 核心概念

![MCP Host、无状态请求与 Server 原语](../assets/mcp-architecture.svg)

### 三大 Server 原语

1. **Tools（工具）**：可调用的动作。每个工具包含名称、描述、JSON Schema 输入约束及执行函数。
2. **Resources（资源）**：具名且按 URI 寻址的内容，供 Client 读取。
3. **Prompts（提示模板）**：可复用的结构化模板，供 Host 展现给用户。

Host 指 AI 应用程序。Host 内的一个 MCP Client 与一个 Server 通信。传输层负责在两者之间搬运 JSON-RPC 报文。

### 无状态请求取代传统握手

MCP 2026-07-28 彻底移除了 `initialize` 和 `notifications/initialized`，也移除了协议层面的 Session。每一个请求均在 `params._meta` 中携带解析它所需的完整上下文：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list",
  "params": {
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": {},
      "io.modelcontextprotocol/clientInfo": {
        "name": "lesson-client",
        "version": "1.0.0"
      }
    }
  }
}
```

协议版本与 Client 能力为强制必填项，Client 身份为推荐项。缺失 `_meta`、缺少必填字段或字段类型错误均属于参数畸形，返回 Invalid Params 错误码（`-32602`）。若版本字符串合法但 Server 无法支持，返回 `UnsupportedProtocolVersionError`（`-32022`）。Server 可以在完全没有历史协商记录的前提下独立处理任何有效请求。

无状态绝不意味着应用不能保持业务状态。它仅意味着状态不再隐蔽在底层 MCP 连接或 `Mcp-Session-Id` 之中。如果工作流需要跨调用连续性，由 Server 生成不透明的状态句柄（Opaque Handle），Client 在后续调用中将其作为普通的 Tool 参数传入。每个请求上仍必须检查授权。

### 服务发现与版本协商

所有现代 Server 均必须实现 `server/discover`。其返回结果广播支持的协议版本、能力集合与 Server 身份：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "resultType": "complete",
    "supportedVersions": ["2026-07-28"],
    "capabilities": {
      "tools": {},
      "resources": {},
      "prompts": {}
    },
    "ttlMs": 3600000,
    "cacheScope": "public",
    "_meta": {
      "io.modelcontextprotocol/serverInfo": {
        "name": "demo-server",
        "version": "1.0.0"
      }
    }
  }
}
```

Client 也可以直接调用业务方法并处理版本错误，但调用 discover 能使能力展示与版本协商更加显式透明。不受支持的版本返回 `UnsupportedProtocolVersionError`，错误码 `-32022`。其 data 包含 `supported`（Server 支持的修订版数组）与 `requested`（被拒绝的修订版）。

在 stdio 模式下，双时代（dual-era）Client 使用 `server/discover` 发起探测。发现成功或收到 `UnsupportedProtocolVersionError` 等已被识别的现代错误，均证明对方为现代 Server；唯有非现代错误或超时才允许回退到 2025-11-25 的旧版 `initialize` 握手。Legacy 行为仅作为兼容补偿，绝不是现代默认。

### 显式的结果结构

2026-07-28 核心规范中的每个成功结果都携带 `resultType`：

- `complete`：表示操作已彻底完成。
- `input_required`：表示 Server 需要通过多轮请求模式（MRTR）发起补充交互。核心规范中仅允许从 `tools/call`、`resources/read` 或 `prompts/get` 返回此类型。

Client 必须将缺少 `resultType` 的旧版响应当作 complete 处理。

Server 应在每个结果的 `_meta` 中包含 `io.modelcontextprotocol/serverInfo`。该身份由 Server 自行声明，仅用于展示、日志与调试，不能作为安全决策依据。

列表和读取操作的结果还附带 `ttlMs`（毫秒生存时间）和 `cacheScope`（缓存范围）。确定性的 `tools/list` 排序加上新鲜度提示，使 Client 能够安全缓存服务发现结果，并提升模型 Prompt Cache 的稳定性。`cacheScope: public` 允许跨上下文共享缓存，`private` 则严格限制在发起请求的私有上下文内。

### 线缆格式与传输层

MCP 在 stdio 或 Streamable HTTP 上运行 JSON-RPC 2.0：

- 请求（Request）：包含 `jsonrpc`、`id`、`method` 和 `params`。
- 响应（Response）：包含相匹配的 `id` 以及 `result` 或 `error`。
- 通知（Notification）：无 `id`，不需要任何响应。

现代 Streamable HTTP 暴露单个仅接受 POST 的端点。每个 JSON-RPC 消息对应一次独立的 POST。请求 POST 接收单个 JSON 对象，或接收以最终响应结尾的请求作用域 SSE 流。被接受的通知 POST 返回无响应体的 HTTP 202。本核心修订版未定义任何通过 Streamable HTTP 从 Client 发往 Server 的通知。

2026-07-28 规范中**不存在**独立的 MCP GET 订阅流、DELETE 注销端点、`Mcp-Session-Id` 或基于 `Last-Event-ID` 的断点重放。长周期的变更通知推送统一使用 `subscriptions/listen` POST 请求，其响应保持长连接 SSE 流开启。

### 无需 Server 发起请求的 Client 输入

旧修订版允许 Server 通过流发送 `sampling/createMessage`、`roots/list` 或 `elicitation/create` 之类的请求。当前协议改用多轮往返请求（MRTR）。符合条件的 tool 调用、资源读取或 prompt 获取会返回 `resultType: input_required`，并至少携带 `inputRequests` 或 `requestState` 之一。Client 收集所需输入，使用新的 JSON-RPC ID 和对应的 `inputResponses` 重试原始方法；若提供了 `requestState`，则原样回传。若没有 `inputRequests`，重试时省略 `inputResponses`。

Roots、Sampling 与 Logging 仍可使用但已被弃用，新实现不应采用它们。现有的 Roots 或 Sampling 请求放在 MRTR 的 `inputRequests` 中传递，绝不作为独立的 Server 到 Client JSON-RPC 请求。优先使用显式的文件或目录参数、资源 URI、Server 配置以及与模型提供商的直接集成。stdio 下的诊断信息写入 stderr，生产遥测使用 OpenTelemetry。

```figure
mcp-nxm-collapse
```

## 动手构建

### 步骤 1：注册 Server 表面

尽管请求契约已经改变，注册方式依然简单：

```python
server = MCPServer("demo-server")

@server.tool(
    "add",
    "Add two integers.",
    {
        "type": "object",
        "properties": {
            "a": {"type": "integer"},
            "b": {"type": "integer"}
        },
        "required": ["a", "b"]
    }
)
def add(a: int, b: int) -> dict:
    return {"sum": a + b}
```

`code/main.py` 中的完整实现还注册了一个资源和一个 prompt。它刻意只使用标准库，让你能看清每个信封结构，而不是把协议细节交给 SDK。

### 步骤 2：为每个请求附加元数据

```python
def request(method, params=None):
    body_params = dict(params or {})
    body_params["_meta"] = {
        "io.modelcontextprotocol/protocolVersion": "2026-07-28",
        "io.modelcontextprotocol/clientCapabilities": {},
        "io.modelcontextprotocol/clientInfo": {
            "name": "demo-client",
            "version": "1.0.0"
        }
    }
    return {
        "jsonrpc": "2.0",
        "id": 1,
        "method": method,
        "params": body_params
    }
```

不要只把这些元数据缓存在连接对象中。Server 会在每个请求上校验它。

### 步骤 3：（可选）先发现再列出

调用 `server/discover`，选择一个受支持的版本，然后调用 `tools/list`。如果你已经知道版本并能处理 `-32022`，直接调用 `tools/list` 同样合法。

演示按名称顺序返回工具列表，并附带 `ttlMs`、`cacheScope`、`resultType` 与 Server 身份。tool 调用返回完整但不可缓存的结果，因为其输出可能依赖当前状态。

### 步骤 4：把同一请求映射到 HTTP

远程 `tools/call` POST 携带镜像 JSON-RPC 请求体的请求头：

```http
POST /mcp HTTP/1.1
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: add
```

`MCP-Protocol-Version` 请求头必须与 `_meta` 中的版本一致。`Mcp-Method` 在每个 JSON-RPC 请求上都是必填项，且必须与 `method` 一致。`Mcp-Name` 仅在 `tools/call`、`resources/read` 与 `prompts/get` 时必填，且必须与工具名、资源 URI 或 prompt 名一致。缺失必填请求头或不一致时，返回 HTTP 400 与 `HeaderMismatch` 错误码 `-32020`。

### 步骤 5：在协议状态之外落实安全

- 在每个 HTTP 请求上校验授权与受众（audience）。
- 本地 Server 绑定到 localhost，并在 Streamable HTTP 上校验 `Origin`。
- 用 `destructiveHint: true` 标记会修改状态的工具，并要求 Host 审批。
- 显式传递目录与文件范围，而不是依赖已弃用的 Roots。
- 将资源与工具输出视为不可信数据。
- stdio 下 stdout 专用于 JSON-RPC；诊断信息写入 stderr。

## 动手实践

在课程目录下运行：

```bash
python3 code/main.py
cd code
python3 -m unittest discover tests -v
```

第一行输出应报告在协议 `2026-07-28` 下发现了 `demo-server`。然后查看 `MCPClient.request`：它为每次调用重新构建 `_meta`。从某个请求中移除元数据，观察 Server 拒绝它。

## 交付物

本课交付 `outputs/skill-mcp-server-designer.md`。它能将一个业务领域转化为无状态 MCP 设计方案。其验收门槛要求：发现结果、逐请求元数据、确定性缓存列表、显式状态句柄、传输头校验、授权及审批策略。

## 继续深入 MCP 生产级体系

本课为你建立协议模型。Phase 13 将四个生产边界拆成各自独立的“构建并验证”课程：

1. [MCP Tool Contracts 与内容](../../../13-tools-and-protocols/28-mcp-tool-contracts-and-content/docs/en.md)：涵盖封闭的输入 Schema、结构化内容、路由元数据、不透明分页、补全授权以及协议与业务错误的区分。
2. [MCP 可靠性、取消与流控](../../../13-tools-and-protocols/29-mcp-reliability-cancellation-and-flow-control/docs/en.md)：涵盖请求取消、持久任务取消、截止期限、幂等性、背压、代理缓冲及重连机制。
3. [MCP Registry 供应链、准入、漂移与回滚](../../../13-tools-and-protocols/30-mcp-registry-supply-chain-and-drift/docs/en.md)：涵盖命名空间证明、产物可信来源、不可变锁定、实时漂移、Registry 状态、准入证据与回滚策略。
4. [MCP 一致性工程](../../../13-tools-and-protocols/31-mcp-conformance-versioning-and-operations/docs/en.md)：涵盖黄金与反例线上报文记录（golden and negative wire transcripts）、严格版本时代、SDK 差异对比、代理网络证据、脱敏、健康门禁以及发布回滚。

当 Server 将跨越团队或信任边界时，请按顺序学习它们。它们共同把你从“方法能用”带到“契约在整个部署过程中保持安全且可诊断”。

## 练习与思考

1. 添加一个 `subtract` 工具，确认 `tools/list` 仍按字母序排列。
2. 移除 protocol-version 键，验证返回 Invalid Params（`-32602`）。然后发送格式正确但不受支持的版本 `2025-11-25`，验证返回 `-32022`，确认 `requested` 回显了该修订版，并从 `supported` 中选择版本。
3. 为创建操作添加由 Server 生成的 `draftId`，并要求更新操作把它作为参数传入。解释为什么这是应用状态而不是协议 Session。
4. 让一个需要用户确认的工具返回 `input_required`。使用新的 ID、一条 `inputResponses` 条目和原样的 `requestState` 重试原始调用，而不是臆造一个 Server 到 Client 的 JSON-RPC 请求。
5. 设计一个双时代 stdio Client 草图：把结果或已识别的现代错误视为现代对端，仅在遇到无法识别的错误或超时时才允许回退到 `initialize`。

## 核心专业术语

| 术语 | 通俗说法 | 实际含义 |
|------|-----------------|------------------------|
| MCP | “LLM 的工具协议” | 用于服务发现、工具、资源、提示模板与扩展的 JSON-RPC 协议 |
| Host | “AI 应用” | 拥有大模型与用户交互界面、挂载一个或多个 MCP Client 的 AI 应用程序 |
| Client | “连接器” | 代表 Host 与单个具体 Server 执行 MCP 通信的连接器组件 |
| 无状态 MCP (Stateless MCP) | “没有 Session” | 每个请求携带版本与能力元数据，不存在与底层物理连接绑定的协议状态 |
| `server/discover` | “能力探测” | 强制实现的 Server 方法，用于公布支持版本、能力集与身份标识 |
| `resultType` | “结果状态” | 把结果标记为 `complete` 或 `input_required` |
| 显式状态句柄 (State handle) | “工作流 ID” | 由 Server 签发、作为普通业务参数传递的应用层唯一标识符 |
| Streamable HTTP | “远程传输” | 单一 POST 端点架构，返回常规 JSON 或请求作用域的 SSE 响应 |
| MRTR (多轮请求模式) | “请求输入再重试” | 嵌入在响应结果中的输入请求，完成后由客户端重新发起原始操作重试 |

## 延伸阅读

- [MCP 2026-07-28 核心变更](https://modelcontextprotocol.io/specification/2026-07-28/changelog)
- [MCP 服务发现规范](https://modelcontextprotocol.io/specification/2026-07-28/server/discover)
- [MCP Streamable HTTP 传输规范](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)
- [MCP 多轮请求模式 (MRTR)](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr)
- [MCP 已弃用特性](https://modelcontextprotocol.io/specification/2026-07-28/deprecated)
