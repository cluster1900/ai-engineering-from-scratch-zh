# 使用 `langchain.mcp` 接入 MCP

> `MCPAdapter` 将 MCP 服务器的工具转换为 LangChain 工具，拒绝非 URL 的字符串目标，并在服务器崩溃时直接终止运行。

你找到了一个面向问题追踪系统的 MCP 服务器，想把它的工具接入智能体。网上找到的示例几乎都从 `langchain_mcp_adapters` 导入 `MultiServerMCPClient`。你把这个包与 `langchain[mcp]` 装在同一个环境里，结果 pip 把新适配器依赖的 `mcp` 降级了。

读完本节后，你能用 `langchain.mcp` 把 MCP 工具加载到智能体中。你还能预测工具报错、慢工具和服务器崩溃对运行的影响，并为适配器补上它缺失的超时设置，以及响应请求用户输入的服务器。

## 新模块与其 Beta 警告 {#s-mcp-with-langchain-mcp-the-package-and-its-beta-warning}

**MCP 适配器（MCP adapter）：** `langchain.mcp` 中的 `MCPAdapter` 类。它通过 FastMCP 连接 MCP 服务器，并将该服务器的工具转换为 LangChain 工具返回。

`langchain` 1.4.0 新增了 `langchain.mcp`，用以取代已归档的 `langchain-mcp-adapters` 包 {{docs oss/python/releases/changelog}}。你可以通过额外依赖 `langchain[mcp]` 安装它，它会要求 `fastmcp` 4.0.11 或更高版本。采集套件解析得到 `fastmcp` 4.2.0 与 `mcp` 2.3.0。首次导入时每个进程会发出一次警告：

```listing
title: 导入 `langchain.mcp`
source: capture/out/40-mcp.txt
lang: text
---
warning LangChainBetaWarning: `langchain.mcp` is in beta. It is actively being worked on, so the API may change.
```

该包导出三个名称：`MCPAdapter`、`MCPToolArtifact` 和 `as_langchain_tool`。切勿在同一环境中安装旧版适配器。`langchain-mcp-adapters` 0.3.2 要求 `mcp` 版本低于 2.0 {{code langchain-mcp-adapters pyproject.toml}}，而 `fastmcp` 4.2.0 需要 `mcp` 2.3.0。在旧版适配器的环境中，依赖解析器选中了 `mcp` 1.30.0。

## 从服务器到智能体 {#s-mcp-with-langchain-mcp-from-a-server-to-an-agent}

采集套件在同一进程内构建了一个名为 `calc` 的 FastMCP 服务器，并直接把服务器对象传给 `MCPAdapter`。进程内服务器不需要监听端口，也无需启动子进程。`list_tools()` 会为每个 MCP 工具返回一个对应的 LangChain 工具：

```listing
title: `list_tools` 返回的三个工具之一
source: capture/out/40-mcp.txt
lang: json
note: 第一个工具。`divide` 与 `stats` 已略去。
---
  {
    "name": "multiply",
    "description": "Multiply two integers.",
    "args": {
      "a": {
        "type": "integer"
      },
      "b": {
        "type": "integer"
      }
    },
    "response_format": "content_and_artifact"
  },
```

每个工具的 `response_format` 都设为 `content_and_artifact`。模型看到的是正文内容（一个文本块列表）。调用成功时，服务器返回的结构化结果保存在 artifact 中，你的代码可以读取它，模型则看不到：

```listing
title: `multiply` 的 `ToolMessage`
source: capture/out/40-mcp.txt
lang: json
---
    "type": "ToolMessage",
    "content": [
      {
        "type": "text",
        "text": "42",
        "id": "lc_<uuid-5>"
      }
    ],
    "name": "multiply",
    "id": "<uuid-6>",
    "tool_call_id": "<uuid-2>",
    "status": "success",
    "artifact": {
      "structured_content": {
        "result": 42
      }
    }
```

`langchain.mcp` 没有提供用于访问 MCP 资源或提示词的 API。迁移指南把这两项都列为不支持 {{docs oss/python/migrate/langchain-mcp-adapters}}。采集套件通过底层的 FastMCP 客户端 `adapter.client` 读取了一项资源，拿到了 `calc server: multiply, divide, stats`。

## 字符串目标必须是 URL {#s-mcp-with-langchain-mcp-a-string-target-must-be-a-url}

**目标（Target）：** `MCPAdapter` 的第一个参数。它可以是 `http` 或 `https` URL、指向脚本的 `Path` 对象，或 FastMCP 传输层对象；也可以是进程内 `FastMCP` 服务器、`MCPConfig` 字典或 `fastmcp.Client`。

目标的类型决定了传输方式。`Path` 会通过 stdio 将脚本启动为子进程。`str` 必须是 `http` 或 `https` URL。其他任何字符串在构建适配器时都会直接抛出异常：

```listing
title: 指向文件名的字符串
source: capture/out/40-mcp.txt
lang: text
---
MCPAdapter('server.py'):

raised builtins.ValueError: MCP target 'server.py' is not a valid URL. To run a local MCP server over stdio, ask for it explicitly with `Path('server.py')`, a `fastmcp` transport, or an `MCPConfig` — a bare string is read as a URL so that it cannot silently become a subprocess.
```

这项检查由 `_validate_url_target` 执行，它在适配器构建 FastMCP 客户端之前运行 {{code libs/langchain_v1/langchain/mcp/adapter.py}}。它同样拒绝 `file://` URL，因为其协议方案不是 `http` 或 `https`。

官方文档的 MCP 页面警告称，指向已存在 `.py` 或 `.js` 文件的字符串会把该文件作为子进程启动 {{docs oss/python/langchain/mcp}}。这句话说的是 `fastmcp.Client`，而同一段也指出 `MCPAdapter` 会拒绝这类字符串。我们的实测结果与这两点完全一致。

在 Mac 上，我们向 `MCPAdapter` 传入了指向同一已存在服务器脚本的三种字符串：相对路径、绝对路径和 `file://` URL。三者全都抛出了 `ValueError`，未启动任何进程。而把同一个相对路径传给 `fastmcp.Client` 时，它启动了该脚本。实验脚本过滤了警告，因此未记录到警告信息。可见，只有当你自己用字符串构造 `fastmcp.Client` 再传给适配器时，这个风险才会真正出现。

来自配置或模型的目标通常是字符串。保持它为字符串类型，适配器就只会通过 HTTP 访问它。若确实需要启动本地服务器，请在你自己的代码中显式写出 `Path("server.py")`。

## 错误、超时与崩溃 {#s-mcp-with-langchain-mcp-errors-timeouts-and-crashes}

**MCP 工具错误（MCP tool error）：** `isError` 设为 true 的工具返回结果。当工具抛出 `ToolError` 或其他任意异常时，FastMCP 服务器就会返回它。

适配器会把工具错误转换成 `status` 为 `error` 的 `ToolMessage` {{code libs/langchain_v1/langchain/mcp/tools.py}}。模型读到服务器返回的文本后，运行会继续。在这里，模型汇报了每项结果，并说明除法返回了 `division by zero`。在采集套件中，Qwen3 4B 在一次回复里同时调用了 `multiply`、`divide` 和 `stats`，而除数为零的 `divide` 抛出了 `ToolError`：

```listing
title: 工具错误会变成错误状态的 `ToolMessage`
source: capture/out/40-mcp.txt
lang: json
---
    "type": "ToolMessage",
    "content": [
      {
        "type": "text",
        "text": "division by zero",
        "id": "lc_<uuid-7>"
      }
    ],
    "name": "divide",
    "id": "<uuid-8>",
    "tool_call_id": "<uuid-3>",
    "status": "error"
```

传输层故障则截然不同。它不属于 `ToolException`，因此会绕过错误处理逻辑，直接向上抛出并中断运行。官方文档的说法一致：服务器返回的工具错误会送回模型，而传输层或会话故障会抛出异常 {{docs oss/python/langchain/mcp/tools}}。采集套件无法让进程内服务器崩溃，因此我们在 Mac 上用真实服务器测试了其余场景。

**我们实测了** Mac（Apple M1 Max，10 核，64 GiB，`langchain` 1.5.0 与 `fastmcp` 4.2.0）上的每一种故障场景。FastMCP 服务器分别通过 stdio 和 Streamable HTTP 运行，每种场景各运行一次。[图](#fig-7-3) 展示了每种场景的结果。

```figure
id: fig-7-3
kind: decision
title: 各类 MCP 故障对运行的影响
claim: 工具错误会转为错误状态的 `ToolMessage` 且运行继续，但慢工具没有默认超时，而服务器崩溃会直接中止运行.
caption: 每行从左到右阅读，左侧为故障场景，右侧为运行结果。绿色行会继续下一次模型调用，灰色行持续等待，玫瑰色行抛出异常。 From capture/lab/summary/mcp-mac.json.
```

- **抛出异常的工具。** 工具内部抛出的 `ToolError` 和普通 `RuntimeError` 都会转为 `status` 为 `error` 的 `ToolMessage`。在 `create_agent` 内部，运行会继续进入下一次模型调用。
- **慢工具。** `MCPAdapter` 只接收目标参数，没有超时配置项 {{code libs/langchain_v1/langchain/mcp/adapter.py}}。休眠 2 s 的工具在 2.0 s 后正常返回。若要设置超时上限，需要自行构造 `fastmcp.Client(target, timeout=1)` 再传给适配器。此时休眠 5 s 的工具在 1.0 s 后抛出 `MCPError: Request 'tools/call' timed out`，且同一客户端上的后续调用仍可正常工作。
- **stdio 上的崩溃。** 服务器在调用中途执行了 `os._exit(3)`。该次调用在 0.01 s 内抛出 `MCPError: Connection closed`，智能体运行也随该异常结束。下一次调用重新拉起了服务器，耗时 1.66 s。
- **HTTP 上的崩溃。** 直接调用抛出 `RemoteProtocolError`。随后的智能体运行以及之后每次调用都抛出 `RuntimeError: Client failed to connect`，因为没有任何机制会自动替你重启 HTTP 服务器。

服务器崩溃会直接终止整次运行，模型永远看不到错误消息。正如[第 3.4 节](#s-tools-toolruntime-and-tool-errors)所示，抛出异常的本地工具也会以同样方式中止运行。当服务器可能宕机时，请在自己的代码外层为智能体调用包裹重试逻辑，并从检查点恢复执行。服务器有可能在完成写入后、返回响应前崩溃。因此只应对幂等工具执行重试，或传入持久化的幂等键。

## 单次调用的开销 {#s-mcp-with-langchain-mcp-the-cost-of-a-call}

**我们实测了** Mac 上使用 `langchain` 1.5.0 在每种传输方式下调用 50 次 `add` 工具的耗时。原始文件记录了每组 50 次调用的中位数与第 95 百分位，未保存单次调用明细。测试期间笔记本同时运行着其他任务，因此请把这些时间视为上界。

| 传输方式 | 未打开适配器时的中位数 | 第 95 百分位 | `async with adapter` 内的中位数 | 第 95 百分位 |
|---|---|---|---|---|
| stdio | 9.5 ms | 27.3 ms | 5.9 ms | 15.0 ms |
| Streamable HTTP | 24.7 ms | 52.5 ms | 10.7 ms | 19.6 ms |

stdio 服务器只在 `list_tools` 时启动了一次，耗时 1.54 s，之后所有调用均复用同一个进程。当智能体需要发起多次工具调用时，用 `async with` 包裹整个智能体运行过程，让会话在多次调用间保持开启。

已归档的旧版适配器表现截然不同。我们在独立环境中用 `langchain-mcp-adapters` 0.3.2 和 `mcp` 1.30.0 对同一服务器做了对比测试：

```listing
title: `langchain-mcp-adapters` 0.3.2 下的服务器启动次数
source: capture/lab/T12-mcp-mac/03-adapters-launch-count.txt
lang: text
note: 计数输出的第一、第三和第四行。
---
Server launch markers in T12/_marks after the langchain-mcp-adapters 0.3.2 run: 57.
02 stdio: 1 (get_tools) + 3 single calls + 50 timed calls + crash + call after crash = 56 stdio launches, plus 1 HTTP server process = 57.
So langchain-mcp-adapters 0.3.2 starts one stdio subprocess per tool call (MultiServerMCPClient without an explicit session).
```

每次 stdio 调用都会拉起一个新服务器，50 次调用的中位耗时达到 1,887 ms。在 HTTP 上，调用中途发生服务器崩溃后请求再未返回，我们的脚本在 40 s 后强制终止了它。使用旧版适配器的存量代码同时背负这两种行为，应尽快迁移至 `langchain.mcp`。

## 信息征询、结构化错误与进度上报 {#s-mcp-with-langchain-mcp-elicitation-structured-errors-and-progress}

**信息征询（Elicitation）：** MCP 服务器在工具调用期间向用户发出的输入请求，例如包含单个字段的表单。

`MCPAdapter` 会为它自己构建的每个客户端开启信息征询支持。若你传入已有客户端，它会用 `client.new()` 创建副本并开启支持；如果该客户端本身已配置 `elicitation_handler`，适配器则保持原样不作修改 {{code libs/langchain_v1/langchain/mcp/adapter.py:173-187}}。当服务器以 `InputRequiredResult` 返回问题时，适配器会通过 LangGraph 的 `interrupt()` 发起提问 {{code libs/langchain_v1/langchain/mcp/elicitation.py:311-364}}。因此，MCP 工具可以像[第 6.4 节](#s-interrupt-and-resume)中的人工审批一样暂停智能体运行。

**我们实测了** Mac 上无模型参与的这些场景，版本为 `langchain` 1.5.0、`fastmcp` 4.2.0、`mcp` 2.3.0 和 `langgraph` 1.2.22。每种场景在独立新进程中各跑 3 次，3 次结果完全一致。服务器运行在同一进程内，其中五个场景还通过 Streamable HTTP 复测了一遍。服务器工具 `ask_name` 请求填写单个表单字段 `name`，默认适配器协商的协议版本为 `2026-07-28`。

在配备 `InMemorySaver` 的 `create_agent` 中，运行会停在 `__interrupt__`，此时状态的 `next` 指向 `tools`。中断值里标明了工具名和每条输入请求：

```listing
title: MCP 信息征询的中断值
source: capture/lab/summary/mcp-edges-mac.json
lang: json
note: 字段的 schema 已略去。
---
       "value": {
        "requests": [
         {
          "key": "name",
          "message": "What is your name?",
          "mode": "form",
          "requested_schema": {
…
        "tool_name": "ask_name",
        "type": "mcp_elicitation"
       }
```

恢复运行时需要传入一个 `Command`，其 `responses` 将每条请求的 key 映射到对应回答：

```listing
title: 对请求的三种回应及恢复调用
source: capture/lab/T20-mcp-edges-mac/t20_mcp.py
lang: python
---
                    action = {"accept": {"action": "accept", "content": {"name": "Ada"}}, "decline": {"action": "decline"}, "cancel": {"action": "cancel"}}
…
                    out = await agent.ainvoke(Command(resume={"responses": {"name": action[which]}}), cfg)
```

- **接受（Accept）。** 工具返回携带问候语的成功 `ToolMessage`，进程内与 HTTP 下运行均正常结束。
- **拒绝（Decline）与取消（Cancel）。** 服务器收到该动作后自行决定返回内容，分别是 `no name (decline)` 或 `no name (cancel)`。收到 cancel 时，适配器并不会中止此次调用。
- **恢复运行的代价。** 一次问答中，服务器一共运行了 3 次 `ask_name`。恢复时，适配器会从第一轮起重新调用该工具 {{code libs/langchain_v1/langchain/mcp/elicitation.py:318-320}}。因此，需要征询用户输入的工具应先提问，再执行实际工作。
- **未配置检查点器。** 流产出 `__interrupt__` 后运行结束，不抛异常，但也没有可恢复的检查点。
- **在图外直接调用。** 直接对工具调用 `ainvoke` 会抛出 `KeyError: '__pregel_scratchpad'`，因为 `interrupt()` 会读取运行中图的配置 {{code libs/langgraph/langgraph/types.py:1030}}。它不是 `ToolException`，因此不会转为错误 `ToolMessage`。
- **自定义处理器。** 将带有 `elicitation_handler` 的 `fastmcp.Client` 传给 `MCPAdapter` 时，处理器会自行应答问题。处理器只执行一次，工具成功返回且不触发中断，在两个协议版本及 HTTP 下均如此。
- **旧版协议服务器。** 在 `2025-11-25` 协议下，调用 `ctx.elicit` 的服务器从默认适配器处得不到回应。工具返回错误状态的 `ToolMessage`，智能体继续进入下一次模型调用。具体报错文本见[错误参考](#s-ref-errors)。

还有两种场景直接从工具抛出 `MCPError`，而非返回错误 `ToolMessage`。在 `2026-07-28` 协议下，将没有处理器的 `fastmcp.Client` 传给 `as_langchain_tool` 会抛出 `Elicitation not supported`。而无处理器的旧版客户端经 `ctx.elicit` 提问时，则会返回包含该文本的错误 `ToolMessage`。用旧版协议连接返回 `InputRequiredResult` 的工具同样会抛异常，因为该结果类型仅在 `2026-07-28` 中存在。这两种抛异常的场景我们只在智能体外部做了测试。正如上面的崩溃案例所示，任何非 `ToolException` 的异常都会终止智能体运行。

**错误结果中的结构化内容。** Issue langchain#40471 报告错误结果会丢失其 `structuredContent` {{issue langchain#40471}}。我们的服务器工具返回了带 `is_error`、文本 `quota exceeded, retry in 30 s` 和结构化载荷的结果。原始 `fastmcp` 结果两者都保留了，而适配器产出的 `ToolMessage` 只保留了文本：

```listing
title: 同一条错误结果经由适配器与经由 `fastmcp` 的对比
source: capture/lab/summary/mcp-edges-mac.json
lang: json
note: 第一条事件是 `ToolMessage`，第二条是 `fastmcp.Client.call_tool` 的原始结果。
---
      {
       "artifact": null,
       "status": "error",
       "step": "direct",
       "text": [
        "quota exceeded, retry in 30 s"
       ],
       "type": "ToolMessage"
      },
      {
       "is_error": true,
       "step": "raw-fastmcp",
       "structured_content": {
        "code": 429,
        "retry_after": 30
       },
```

根因在 `_convert_call_tool_result`：它在构造 artifact 之前就先对错误结果抛出了异常 {{code libs/langchain_v1/langchain/mcp/tools.py:168-179}}。随后错误处理程序仅返回内容块 {{code libs/langchain_v1/langchain/mcp/tools.py:104-117}}。同一结果如果不带 `is_error`，artifact 就能完整保留。该丢失现象在两个协议版本和 HTTP 上完全一致。因此，如果服务器只把 `retry_after` 放在结构化内容里，你的代码什么也读不到。需要让服务器在错误文本中一并写出它。

**进度上报（Progress）。** 服务器工具上报了三次进度。使用默认适配器时，调用方收不到任何进度信息。在智能体内部，`stream_mode="custom"` 产出 0 个数据块，说明进度不会自动变成流事件。把 `fastmcp.Client(target, progress_handler=...)` 传给适配器后，进程内、HTTP 和智能体内部都能收到全部 3 次进度上报。和超时一样，进度上报也必须依赖你自行构造的客户端。

本版未录制 OAuth、URL 模式信息征询以及单轮多次输入请求。[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)列出了这些范围边界。

```takeaways
- 安装 `langchain[mcp]`，并从同一环境中卸载 `langchain-mcp-adapters`。
- 远程服务器传 URL 字符串，本地脚本传 `Path` 对象。
- 传入带超时的 `fastmcp.Client`，因为 `MCPAdapter` 本身没有超时设置。
- 要预期服务器崩溃会直接抛出异常并中止运行，在自己的外层代码中实现重试。
- 从成功 `ToolMessage` 的 artifact 读取结构化 MCP 结果，因为错误结果会丢弃它。
- 为使用 MCP 工具的智能体配置检查点器，以便请求用户输入的服务器能暂停并恢复。
- 需要获取服务器进度时，传入带有 `progress_handler` 的 `fastmcp.Client`。
- 用 `async with` 在整个智能体运行期间保持适配器打开。
```

Sources: capture/s_integrations.py, capture/out/40-mcp.txt; capture/lab/summary/mcp-mac.json, capture/lab/T12-mcp-mac/01-langchain-mcp.jsonl, capture/lab/T12-mcp-mac/02-langchain-mcp-adapters-0.3.2.jsonl, capture/lab/T12-mcp-mac/03-adapters-launch-count.txt, capture/lab/T12-mcp-mac/00-venv-adapters-freeze.txt; capture/lab/summary/mcp-edges-mac.json, capture/lab/T20-mcp-edges-mac/01-mcp-edges.jsonl, capture/lab/T20-mcp-edges-mac/t20_mcp.py, capture/lab/T20-mcp-edges-mac/t20_server.py; libs/langchain_v1/langchain/mcp/adapter.py, libs/langchain_v1/langchain/mcp/elicitation.py, libs/langchain_v1/langchain/mcp/tools.py, and libs/langchain_v1/pyproject.toml at langchain==1.5.0; libs/langgraph/langgraph/types.py at langgraph 1.2.22; issue langchain#40471; pyproject.toml of langchain-mcp-adapters 0.3.2 (cc0f2843); docs.langchain.com at docs commit 04d4d4a (oss/python/releases/changelog, oss/python/langchain/mcp, oss/python/langchain/mcp/tools, oss/python/migrate/langchain-mcp-adapters).
