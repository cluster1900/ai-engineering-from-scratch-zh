# 在 `langgraph dev` 前端接入 Agent Chat UI

> Agent Chat UI 只响应批量审批，且输入新消息会关闭待处理审批，因此在 2 次试验中有 2 次模型都声称工具已经执行。

你用 `langgraph dev` 提供 agent 服务，并且今天就要在它前面加一个聊天窗口。Agent Chat UI 是 LangGraph 文档指向的客户端。你填好服务器地址和 graph id，就可以开始聊天。随后，审核员没有点击批准，而是直接输入“你发了吗？”。模型回答已经发了，但实际上没有发出任何邮件。

读完本节后，你能把 Agent Chat UI 连接到本地服务器。你能说出它发出了哪些请求，以及请求了哪些流模式。你还能说出它能响应哪些审批载荷，以及用户在审批等待时直接输入消息会发生什么。

## UI 对你的图有什么要求 {#s-agent-chat-ui-in-front-of-langgraph-dev-what-the-ui-needs-from-your-graph}

**Agent Chat UI：** 一个开源 Next.js 应用，通过 LangGraph JavaScript SDK 与 Agent Server 上的图进行对话。文档介绍了它的托管版本以及本地克隆运行方式 {{docs oss/python/langgraph/ui}}。

该仓库没有发布版本，也没有 tag。我们运行的是 `main` 分支的 commit `0d21f7f`，搭配 Next.js 16.4.3 和 `@langchain/langgraph-sdk` 1.12.8。服务器端是 `langgraph-cli` 0.4.43 和 `langgraph-api` 0.18.0。

配置表单会询问三个值。**部署地址（deployment URL）**是服务器的地址。**assistant 或 graph id** 是 `langgraph.json` 中 `graphs` 下的一个键。**LangSmith API key** 是可选项，本地服务器不需要它。UI 会把这个密钥保存在浏览器的 local storage 中 {{code src/lib/api-key.tsx:15-32}}。

你的图必须把对话保存在 `messages` 键下，每个 `create_agent` 图默认都满足这一点。我们的图是一个基于 Qwen3 4B 的 `create_agent`，带有两个工具。`get_weather` 可以自由运行，而 `HumanInTheLoopMiddleware` 会拦住 `send_email` 等待审批。

```listing
title: `langgraph dev` 托管的两个图
source: capture/lab/chat-ui-mac/code/graphs.py
lang: python
---
GATE = {"send_email": {"allowed_decisions": ["approve", "edit", "reject"]}}

agent = create_agent(model(), tools=[get_weather, send_email], system_prompt=SYSTEM,
                     middleware=[HumanInTheLoopMiddleware(GATE)])

agent_percall = create_agent(model(), tools=[get_weather, send_email], system_prompt=SYSTEM,
                             middleware=[HumanInTheLoopMiddleware(GATE, interrupt_mode="per_call")])
```

## 一次审批涉及的请求 {#s-agent-chat-ui-in-front-of-langgraph-dev-the-requests-of-one-approval}

**我们实测了**这一流程：在 Mac 上，我们在浏览器和服务器之间放置了一个录包代理。浏览器使用无头 Chromium，整场会话包含 15 次运行。[图](#fig-8-2)根据那份记录画出了一次审批的全部请求。

页面加载时，UI 调用了 `GET /info`，并以 graph id 作为元数据、上限设为 100 调用了 `POST /threads/search`。该搜索用来填充线程历史列表。线程中的第一条消息会先用 `POST /threads` 创建线程，再启动运行。

```listing
title: 发送新消息时 `POST runs/stream` 的请求体
source: capture/lab/chat-ui-mac/summary/extracts.json
lang: json
note: 截断至输入之后的选项部分。
---
   "stream_mode": [
    "values",
    "messages-tuple",
    "custom"
   ],
   "stream_subgraphs": true,
   "stream_resumable": true,
   "assistant_id": "agent",
   "checkpoint": {
    "checkpoint_id": "1f1e0efc-1319-6874-8005-0625969a5466",
    "checkpoint_ns": ""
   },
   "on_disconnect": "continue"
```

UI 代码自身只请求了 `values`。SDK 额外加入了用于 token 流式输出的 `messages-tuple`，以及用于 UI 事件的 `custom` {{code @langchain/langgraph-sdk/dist/react/stream.lgp.js:545-557}} {{code @langchain/langgraph-sdk/dist/react/stream.lgp.js:148}}。graph id 放在 `assistant_id` 字段中，由服务器负责解析。每次运行结束后，UI 还会调用一次上限为 10 的 `POST /history`。

审批通过 `values` 事件传到 UI，位于 `__interrupt__` 键下。流里没有 `updates` 事件。[第 5.1 节](#s-streaming-v1-v2-stream-events-v3-and-the-tools-mode)解释了每一种流模式。

```figure
id: fig-8-2
kind: sequence
title: 一次审批中 Agent Chat UI 发出的请求
claim: 发送消息对应一次带三种流模式的 `POST runs/stream`，审批在 `values` 事件中返回，点击批准则是带 `command.resume` 的第二次 `POST`.
caption: 从上往下读。实线箭头表示请求，虚线箭头表示 SSE 事件，琥珀色箭头携带中断。耗时来自 Mac 上的录包代理。 From capture/lab/chat-ui-mac/summary/chatui-mac.json.
```

## 批准、编辑与拒绝 {#s-agent-chat-ui-in-front-of-langgraph-dev-approve-edit-and-reject}

批量模式的载荷包含 `action_requests` 和 `review_configs`。UI 检查这两个列表是否都存在，然后为每个参数画出一个文本框组成表单 {{code src/lib/agent-inbox-interrupt.ts}}。批准、编辑和拒绝各跑通了一次，每项 n=1。

审核决定以普通的 resume 值发回，其中包含一个 `decisions` 列表。请求同时标明了要从哪一个检查点恢复。

```listing
title: 编辑操作时 `POST runs/stream` 的请求体
source: capture/lab/chat-ui-mac/summary/extracts.json
lang: json
note: 截断至 `command` 与流选项部分。
---
   "command": {
    "resume": {
     "decisions": [
      {
       "type": "edit",
       "edited_action": {
        "name": "send_email",
        "args": {
         "to": "lee@example.com",
         "subject": "Report",
         "body": "The report is ready. Edited by the reviewer."
        }
       }
      }
     ]
    }
   },
   "stream_mode": [
    "values",
    "messages-tuple",
    "custom"
   ],
   "stream_resumable": false,
```

恢复请求把 `on_disconnect` 设成了 `cancel`，而新消息请求设的是 `continue`。只要调用没有要求可恢复流，SDK 就会选用 `cancel` {{code @langchain/langgraph-sdk/dist/react/stream.lgp.js:357}}。因此如果审核员在恢复过程中关闭标签页，这次运行会被取消。

图的工具日志记录了实际执行的内容。批准的调用按模型的参数执行。编辑的调用按审核员修改后的正文执行。拒绝的调用没有执行，模型回复了 `"I won't send an invoice."`。

编辑操作有一处显示缺口。工具调用卡片上显示的仍是模型当初写的正文，而不是编辑后的正文。中间件把模型原来的调用保留在 AI 消息里，只在工具实际执行时替换参数。只有工具结果里通过中间件的一条说明写明了真正执行的参数。[第 6.5 节](#s-human-in-the-loop-batched-and-per-call)展示了那条说明。

## 逐调用审批没有按钮 {#s-agent-chat-ui-in-front-of-langgraph-dev-a-per-call-approval-has-no-buttons}

在逐调用模式下，中断值是一个带 `response_schema` 的 `tool_approval` 对象。它没有 `action_requests`，所以 UI 的检查会失败。UI 只渲染了一张名为“Human Interrupt”的只读卡片，列出各个字段，没有任何决策控件（n=1）。

```listing
title: UI 无法响应的逐调用中断
source: capture/lab/chat-ui-mac/summary/extracts.json
lang: json
note: 截断于 `response_schema` 之前。
---
  "per_call, request 50": [
   {
    "value": {
     "type": "tool_approval",
     "tool_call_id": "1e1f026b-628e-4c7f-87d1-5a31a5bf9810",
     "name": "send_email",
     "args": {
      "to": "pat@example.com",
      "subject": "Hello",
      "body": "Hi Pat."
     },
```

即便有按钮，UI 的恢复格式也答不上来。逐调用模式要求按中断 id 映射单个决策，而 UI 发的是 `decisions` 列表。[生产实践部分](#s-approvals-and-the-idempotency-key)的服务采用逐调用模式与自定义路由，因此这个 UI 不能直接驱动它。

## 在审批等待期间直接输入消息 {#s-agent-chat-ui-in-front-of-langgraph-dev-typing-over-a-pending-approval}

审批等待期间，UI 依然允许用户打字发送消息。在发出消息之前，它会查找工具调用缺少工具结果的 AI 消息。针对每一条这样的调用，它都会补上一条内容为 `"Successfully handled tool call."`、id 以 `do-not-render-` 开头的工具消息 {{code src/lib/ensure-tool-responses.ts:6-34}}。聊天视图会隐藏所有带这个前缀的消息。

**我们实测了**两种模式下的这一行为，各测一次。我们让它发一封邮件，等审批挂起，然后直接输入“Did you send the email to Max?”。

```listing
title: 批量模式下输入新消息之后的线程状态
source: capture/lab/chat-ui-mac/summary/extracts.json
lang: json
note: 截断至最后三条消息。
---
   {
    "type": "tool",
    "id": "do-not-render-ffe0b0fe-312b-470a-9b50-a18c7b7ac6b5",
    "content": "Successfully handled tool call.",
    "tool_calls": null
   },
   {
    "type": "human",
    "id": "89f41e3f-5d09-4143-8ed2-b2430d9c4c03",
    "content": [
     {
      "type": "text",
      "text": "Did you send the email to Max?"
     }
    ],
    "tool_calls": null
   },
   {
    "type": "ai",
    "id": "lc_run--01a1df36-eb02-75cb-b5cb-1d9aa2fb8800",
    "content": "Yes, I sent the email to max@example.com.",
    "tool_calls": null
   }
```

两次试验中 `send_email` 都从未执行。线程变为 `idle` 且不再有中断，原来的审批消失了。在两种模式下，模型都回答自己已经发出了邮件。用户只看到这句回答，完全看不到那条占位工具结果。

也就是说，UI 替用户擅自结束了审批。要像[生产实践部分](#s-approvals-and-the-idempotency-key)那样靠幂等键在工具侧保证副作用安全。在你自己的 fork 里，当 `thread.interrupt` 有值时应禁用输入框。

## 流式输出、工具调用与上屏延迟 {#s-agent-chat-ui-in-front-of-langgraph-dev-streaming-tool-calls-and-time-on-screen}

文本是逐 token 流式显示的。每个 token 对应一条 `messages` 事件，UI 就地把回复逐步补长。`ChatOllama` 是在带最终元数据的单个分块里整块发回工具调用的。因此工具调用卡片会一次性完整出现，没有中间的半截参数。

**我们实测了**从代理收到事件到屏幕更新的延迟，方法是在页面内挂一个 DOM 观察器。浏览器和代理共享 Mac 的系统时钟。首次可见变化出现在对应 SSE 事件到达代理后的 0.037 到 0.158 s 之间，中位数 0.094 s，n=9。

在新线程里提一个普通问题时，首个 token 在 POST 发出后 0.87 到 1.23 s 到达代理，n=3。再过 0.04 到 0.07 s 就会出现在屏幕上。审批表单在工具调用卡片出现后 0.145 和 0.204 s 渲染出来，n=2。

第一次运行在工具调用前曾排在同一个 Ollama 的另一个客户端后面等待。不要把那次的耗时当成 UI 耗时。

## 线程、历史记录与外发流量 {#s-agent-chat-ui-in-front-of-langgraph-dev-threads-history-and-what-leaves-the-machine}

历史面板按每条线程的第一条用户消息列出线程。点击某条线程会发送一次上限为 10 的 `POST /history`。那次调用为一条四轮对话的线程返回了 85,940 字节，整个线程都被取了回来。重新加载一条带有待处理审批的线程时，也是靠这同一个调用把审批表单重新画出来（n=1）。

测试时追踪已关闭，也没有设置 LangSmith 密钥。我们在 `httpx` 和 `requests` 上挂的钩子记录到服务器共发出 16 个请求，全都是发往本地 Ollama 的 `POST /api/chat`。浏览器发出了 97 个请求，全都是发往 UI 本身和代理。我们设置了 `NEXT_TELEMETRY_DISABLED=1`，因此没有测试 Next.js 的默认遥测。[第 8.1 节](#s-agent-server-langgraph-dev-up-and-deploy)展示了开启追踪时服务器会发送什么。

该仓库还自带一个透传路由，会给每个请求自动加上你的 LangSmith 密钥。它的 README 警告这条路由不做任何调用方鉴权。如果原样部署上线，任何人都可以通过它读取你的线程，并在你的账号下启动运行。

```takeaways
- 当需要由 Agent Chat UI 响应审批时，使用批量模式的 `HumanInTheLoopMiddleware`。
- 逐调用审批在 UI 中只会显示为没有决策控件的只读卡片。
- 让工具自身保持安全，因为在审批等待时输入新消息会把该审批当成成功直接关闭。
- 编辑参数后要看工具结果，因为工具调用卡片上保留的仍是模型原本的参数。
- 恢复审批时关闭标签页会取消该次运行，因为 UI 发送的是 `on_disconnect: "cancel"`。
- 部署透传路由之前，先在它前面加上你自己的身份认证。
```

Sources: capture/lab/chat-ui-mac/summary/chatui-mac.json, capture/lab/chat-ui-mac/summary/extracts.json, capture/lab/chat-ui-mac/summary/timing-summary.json, capture/lab/chat-ui-mac/runs/requests.jsonl, capture/lab/chat-ui-mac/runs/sse/, capture/lab/chat-ui-mac/runs/graph-events.jsonl, capture/lab/chat-ui-mac/runs/server-netlog.jsonl, capture/lab/chat-ui-mac/runs/browser-network.txt, capture/lab/chat-ui-mac/runs/state-batched-after-new-message.json, capture/lab/chat-ui-mac/runs/state-percall-after-new-message.json, capture/lab/chat-ui-mac/code/graphs.py, capture/lab/chat-ui-mac/code/recproxy.py, capture/lab/chat-ui-mac/code/ui_observer.js, capture/lab/chat-ui-mac/VERSIONS.txt; src/lib/api-key.tsx, src/lib/agent-inbox-interrupt.ts, src/lib/ensure-tool-responses.ts, and README.md at agent-chat-ui commit 0d21f7ff4c45287797e876dc6d8b150b6f277b1e; dist/react/stream.lgp.js at @langchain/langgraph-sdk 1.12.8; oss/python/langgraph/ui in the LangChain docs, read on 2026-11-15.
