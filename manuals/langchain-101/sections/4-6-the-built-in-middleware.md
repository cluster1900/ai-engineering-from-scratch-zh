# 内置中间件

> `langchain` 1.5.0 提供 19 个中间件类，每个都基于六个钩子中的一两个构建，而官方文档还多列出了三个来自 Deep Agents 的类。

你需要限制模型调用次数、给不稳定的工具加上重试，并在发邮件前加入审批步骤。这些需求都对应 `langchain.agents.middleware` 中的类，但其中一部分类的默认行为比它们名字听起来做得少得多。

读完本节后，你能按需求挑选合适的内置中间件，说出它使用的钩子和必须留意的默认值，并快速找到本手册中测试它的对应章节。

## 锁定版本中的 19 个类 {#s-the-built-in-middleware-the-19-classes-at-the-pin}

**内置中间件：** `langchain` 包从 `langchain.agents.middleware` 导出的中间件类。

该模块一共导出了 50 个名称，其中 19 个是中间件类 {{code libs/langchain_v1/langchain/agents/middleware/__init__.py}}。下表列出每个类的钩子以及你必须了解的关键默认值：

| 类 | 钩子 | 作用与关键默认值 | 对应章节 |
|---|---|---|---|
| `SummarizationMiddleware` | `before_model` | 调用第二个模型生成摘要来替换旧消息。默认 `trigger=None`，此时永不触发。 | [5.5](#s-context-engineering-and-summarization) |
| `ContextEditingMiddleware` | `wrap_model_call` | 用 `ClearToolUsesEdit` 清除请求中的旧工具结果，状态里仍保留原结果。 | 本节 |
| `HumanInTheLoopMiddleware` | `after_model`、`wrap_tool_call` | 对指定工具暂停并等待人工决策，默认模式为 `batched`。 | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| `ModelCallLimitMiddleware` | `before_model`、`after_model` | 按单次运行或单条线程限制模型调用次数，默认 `exit_behavior` 为 `end`。 | 本节 |
| `ToolCallLimitMiddleware` | `after_model` | 限制单个工具或全部工具的调用次数，默认 `exit_behavior` 为 `continue`。 | 本节 |
| `ToolRetryMiddleware` | `wrap_tool_call` | 重试失败的工具调用，默认共尝试 3 次，且对任意异常都重试。 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| `ModelRetryMiddleware` | `wrap_model_call` | 模型出错后重试调用，默认共尝试 3 次。 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| `ModelFallbackMiddleware` | `wrap_model_call` | 当模型抛异常时依次切换调用列表中的下一个模型。 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| `ModelRefusalMiddleware` | `wrap_model_call` | 当回复包含拒绝内容块时抛出 `ModelRefusalError`。 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| `ToolErrorMiddleware` | `wrap_tool_call` | 把工具内部异常转换成错误 `ToolMessage`，必须配置 `on_error`。 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| `PIIMiddleware` | `before_model`、`after_model` | 检测一类个人数据并执行脱敏、掩码、哈希或拦截，默认仅作用于输入。 | [4.8](#s-guardrails-pii-and-the-decision-middleware-beta) |
| `ModelRouterMiddleware` | `before_agent`、`wrap_model_call` | 询问决策模型本次运行应选用哪个模型。据发布说明为 1.5.0 新增的 beta 功能。 | [4.8](#s-guardrails-pii-and-the-decision-middleware-beta) |
| `AutoModeMiddleware` | `wrap_tool_call` | 询问决策模型某次工具调用是否有风险并予以拦截。据发布说明为 1.5.0 新增的 beta 功能。 | [4.8](#s-guardrails-pii-and-the-decision-middleware-beta) |
| `TodoListMiddleware` | `wrap_model_call`、`after_model` | 添加 `write_todos` 工具和相应提示词，并将清单保存在 `state["todos"]`。 | 本节 |
| `LLMToolSelectorMiddleware` | `wrap_model_call` | 在每次模型调用前询问一个模型（默认即智能体自身模型）应绑定哪些工具。 | 本节、[4.4](#s-many-tools-and-the-tool-selector) |
| `LLMToolEmulator` | `wrap_tool_call` | 让模型虚构工具返回结果用于测试，真实工具从不执行。 | 本节 |
| `ProviderToolSearchMiddleware` | `wrap_model_call` | 将工具交由 Anthropic 或 OpenAI 的服务端工具搜索按需加载。 | 本节 |
| `ShellToolMiddleware` | `before_agent`、`after_agent` | 添加 `shell` 工具，每次运行维护一个 shell 会话，默认直接在宿主机运行。 | 本节 |
| `FilesystemFileSearchMiddleware` | 无，仅添加工具 | 在指定根目录下添加 `glob_search` 和 `grep_search` 工具。 | 本节 |

[图](#fig-4-6)按所使用的钩子对这些类进行了归类。看钩子就能知道一个类在哪一环发挥作用：改写请求、改写结果，还是在步骤之间修改状态。

```figure
id: fig-4-6
kind: tree
title: 按钩子分类的 19 个内置中间件类
claim: 有十个内置类只包装模型或工具调用，八个类会增加自己的图节点，还有一个类只提供工具.
caption: 从根节点向下阅读。每个分支对应一类钩子，每个叶子是一个中间件类。节点钩子下方列出该类用到的全部钩子。 From libs/langchain_v1/langchain/agents/middleware at langchain==1.5.0 and capture/out/09-middleware-order.txt.
```

## 文档列出了 22 个 {#s-the-built-in-middleware-the-documentation-lists-22}

官方文档的预置中间件页面列出了 22 个与提供方无关的中间件 {{docs oss/python/langchain/middleware/built-in}}。其中 19 个正是上表中的类，另外 3 个是 `FilesystemMiddleware`、`SubAgentMiddleware` 和 `RubricMiddleware`，需要从 `deepagents` 导入。文档正文示例里给出了导入语句，但总表并未标明各自所属的包。本手册按 `langchain` 包实际包含的数量计为 19 个，并将这一差异记录为冲突 D130。第 7.4 节介绍 Deep Agents 的中间件，本节最后也会实测 `RubricMiddleware`。

## 调用次数上限 {#s-the-built-in-middleware-call-limits}

`ModelCallLimitMiddleware` 用 `run_limit` 统计单次运行的模型调用数，用 `thread_limit` 统计整条线程的调用数。在默认 `exit_behavior="end"` 下，超限后会用一条 AI 消息替代下一次模型调用并结束运行：

```listing
title: 一次模型调用后的 `ModelCallLimitMiddleware(run_limit=1)`
source: capture/out/11-mw-call-limits.txt
lang: json
note: 本次运行的最后一条消息，前面的工具调用和工具结果已省略。
---
    "type": "AIMessage",
    "content": "Model call limits exceeded: run limit (1/1)",
```

设为 `exit_behavior="error"` 时，运行会抛出带相同文本的 `ModelCallLimitExceededError`。线程计数保存在检查点中，因此 `thread_limit` 必须配合检查点器使用。在 `thread_limit=2` 的线程进入第三轮对话时，返回的内容是 `Model call limits exceeded: thread limit (2/2)`。

`ToolCallLimitMiddleware` 统计工具调用次数。在默认 `exit_behavior="continue"` 下，超限的那次调用会收到错误 `ToolMessage`，而其他调用照常执行：

```listing
title: 单条消息包含两次调用时的 `ToolCallLimitMiddleware(tool_name='add', run_limit=1)`
source: capture/out/11-mw-call-limits.txt
lang: json
note: 两条 `ToolMessage`，消息 id 已省略。
---
    "type": "ToolMessage",
    "content": "Tool call limit exceeded. Do not call 'add' again.",
    "name": "add",
…
    "tool_call_id": "<uuid-10>",
    "status": "error"
  },
  {
    "type": "ToolMessage",
    "content": "2",
    "name": "add",
…
    "tool_call_id": "<uuid-9>",
    "status": "success"
```

模型在同一条回复里同时请求了 `add(1, 1)`（`<uuid-9>`）和 `add(2, 2)`（`<uuid-10>`）。第二次调用被拦截，且错误消息在状态中排在前面。模型最后靠自己心算依然答出了 2 + 2 等于 4。

设为 `exit_behavior="end"` 时，运行会在该批次结束后停止，并返回 `Tool call limit reached: run limit exceeded (2/1 calls).`。设为 `error` 则抛出 `ToolCallLimitExceededError`。由于 `continue` 模式下模型仍可能再次发起请求或不靠工具继续回答，只要在意成本，就应当同时配上模型调用次数上限。

## 规划与上下文编辑 {#s-the-built-in-middleware-planning-and-context}

`TodoListMiddleware` 会添加 `write_todos` 工具及一段说明它的系统提示词，每次调用都会覆盖 `state["todos"]` 中的清单。采集套件让 Qwen3 4B 先做计划、再做加法、最后把计划标为完成。它依次调用了 `write_todos`、`add` 和 `write_todos`，自己拟了两项任务。运行结束后，状态中保存着最终清单：

```listing
title: 运行结束后的 `state["todos"]`
source: capture/out/17-mw-todo-context-editing.txt
lang: text
note: 输出状态中的 `todos` 键。
---
todos:
[
  {
    "content": "Understand the task: calculate 2 + 3",
    "status": "completed"
  },
  {
    "content": "Perform the addition: 2 + 3",
    "status": "completed"
  }
]
```

配合 `ClearToolUsesEdit` 的 `ContextEditingMiddleware` 会把发给模型的请求里的旧工具结果替换成 `[cleared]`。采集套件在 `trigger=10`、`keep=1` 下送入三条工具结果，模型收到了最新的一条结果和两个占位符：

```listing
title: 经 `ClearToolUsesEdit(trigger=10, keep=1)` 处理后模型实际收到的消息
source: capture/out/17-mw-todo-context-editing.txt
lang: json
---
[
  "Add three pairs: 1 + 1, 2 + 2, and 3 + 3.",
  "",
  "[cleared]",
  "",
  "[cleared]",
  "",
  "result 6 result 6 result 6 result 6 result 6 "
]
```

模型依然答出了 2、4 和 6，因为用户问题本身写出了这三组数字。这项编辑运行在 `wrap_model_call` 钩子中，所以只改变发出的请求，状态本身仍然留着每一条工具结果，检查点体积也会照常增长。[第 5.5 节](#s-context-engineering-and-summarization)将它与摘要压缩做了对比。

## 工具选择、模拟与工具搜索 {#s-the-built-in-middleware-tool-selection-emulation-and-tool-search}

`LLMToolSelectorMiddleware` 会询问模型应绑定哪些工具；如果不传 `model` 参数，它直接询问智能体自身的模型 {{code libs/langchain_v1/langchain/agents/middleware/tool_selection.py:278}}。[第 4.4 节](#s-many-tools-and-the-tool-selector)实测了它对准确率和成本的影响。设 `max_tools=1` 后，智能体模型在三个工具中只看到了一个。由于选择器在智能体每次调用模型前都要先跑一次，原本只需两次模型调用的运行一共发出了四次模型调用：

```listing
title: 配置 `LLMToolSelectorMiddleware(max_tools=1)` 时的智能体模型调用
source: capture/out/18-mw-selection-emulation.txt
lang: json
note: 智能体的首次模型调用。智能体原本配有 `add`、`get_weather` 和 `send_email`。
---
    "model": "agent",
    "call": 1,
    "messages": [
      "human: Weather in Pune?"
    ],
    "tools": [
      "get_weather"
    ]
```

`LLMToolEmulator` 会把指定工具的调用转发给一个模型，将其生成的文本作为工具结果返回，真实的工具函数从不执行。模拟模型写出了返回结果，`ToolMessage` 里的内容为 `Email sent successfully to ops@example.com. 📩`。使用时务必显式传入 `model`，因为默认值指向一个写死的 Anthropic 模型，且会发出已弃用警告 {{code libs/langchain_v1/langchain/agents/middleware/tool_emulator.py}}。

`ProviderToolSearchMiddleware` 要求提供方支持服务端工具搜索。在 `ChatOllama` 上它会抛出 `ValueError`，提示 `but got 'ollama'; supported providers: anthropic, openai`。如果没有需要延迟加载的工具，它会直接放行请求。我们没有在支持该功能的云端提供方上跑它，这项测试留到下一版，[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)记录了这一空缺。

## Shell 与文件搜索 {#s-the-built-in-middleware-shell-and-file-search}

`ShellToolMiddleware` 会添加 `shell` 工具，在 `before_agent` 中启动一个 shell 会话并在 `after_agent` 中关闭。采集套件在两次运行中要求 Qwen3 4B 在工作区执行命令，模型一次也没跑成功：它总共 13 次把命令传成了对象而非字符串，每次都触发参数校验失败：

```listing
title: 校验失败的 `shell` 工具调用
source: capture/out/19-mw-shell-files.txt
lang: json
note: 要求执行 `ls` 那次运行中的第一条 `ToolMessage` 内容。
---
    "content": "Error invoking tool 'shell' with kwargs {'command': {'command': 'ls'}} with error:\n command: Input should be a valid string\n Please fix the error and try again.",
```

随后模型反倒声称工具本身出了故障。因此在依赖任何中间件自带的工具前，务必先用你打算上线的模型实测一遍。

不传 `execution_policy` 时，该中间件默认采用 `HostExecutionPolicy`，以你当前用户的权限直接在宿主机执行命令 {{code libs/langchain_v1/langchain/agents/middleware/shell_tool.py}}。需要隔离时请改用 `DockerExecutionPolicy` 或 `CodexSandboxExecutionPolicy`，[第 8.4 节](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses)详述了其中的安全风险。

`FilesystemFileSearchMiddleware` 在 `root_path` 下添加 `glob_search` 和 `grep_search` 工具，返回路径都从该根目录起算。设为 `use_ripgrep=False` 时改用纯 Python 搜索。在采集运行中，`glob_search` 传入 `**/*.py` 返回了 `/src/app.py`，而全部 8 次 `grep_search` 调用都失败了，因为模型把 `include` 传成了对象（例如 `{'pattern': '*.py'}`）。10 次模型调用后，模型放弃并把责任归咎于工具。

## `RubricMiddleware`：来自 Deep Agents 的评分器 {#s-the-built-in-middleware-rubricmiddleware-a-grader-from-deep-agents}

**RubricMiddleware：** `deepagents` 提供的中间件，用于按评分标准评审智能体的回答。调用方通过状态键 `rubric` 传入评分标准；未传时中间件什么也不做 {{code libs/deepagents/deepagents/middleware/rubric.py}}。当智能体准备结束时，评分模型会通读对话记录并逐条给出判定。只要出现 `needs_revision`，智能体就会被打回重做一轮；达到 `max_iterations` 轮后，运行以 `max_iterations_reached` 结束。

**我们实测了**它在第一轮基准测试中纯循环 Qwen3 8B 失败的那 25 个任务上的表现。工作智能体是带该中间件的 `create_agent`（模型为 Qwen3 8B，`max_iterations=3`），评分模型是在 Mac 上另一个 Ollama 0.31.1 实例中运行的 Qwen3 14B。

评分标准包含四项：所有事实均来自工具返回结果；答案只提交一次且数值正确；所有请求的修改均已完成；请求的每一部分都已处理完毕。

每个任务跑一次。25 个任务的样本规模偏小，且它们本身就是从纯循环失败的任务里挑出来的。[图](#fig-4-6b)展示了每一次运行的情况。

```figure
id: fig-4-6b
kind: chart
title: RubricMiddleware 在 Qwen3 8B 纯循环失败的 25 个任务上的表现
claim: Qwen3 14B 评分器在 14 次运行中判了 satisfied，但其中 12 次依然没通过状态检查.
caption: 每一行是一个任务。方格按顺序显示评分器的历次判定，右侧一列是状态检查结果，Calls 统计工作模型的调用次数。 From capture/lab/bench2/summary-bench2.json.
```

最终只有 3 个任务通过：`r06`、`sql03` 和 `sql09`。有 12 次运行在首轮评审就拿到 `satisfied`，但其中 11 次未能通过状态检查。有 11 次运行耗尽了轮次上限，`r06` 就在其中。

引入评分标准后，工作模型的调用次数从 108 涨到 173，提示词 token 从 75,987 涨到 174,192；评分器自身又增加了 56 次调用和 113,851 个提示词 token。三轮对话任务 `multi13` 在每一轮都触发了评分循环，累计发起 9 次评分器调用和 22 次工作模型调用。全部 25 次运行总耗时 16,841 s（纯循环仅 446 s），其中 11,379 s 花在评分器上。由于这台 Mac 当时共享了其他负载，这些时间应视为上限参考。

可见评分器的质量受限于它所用的模型。14B 评分器放行了 12 次明明没通过状态检查的运行。在信任任何评分器结论之前，先拿它和你的状态检查器对照检验。

```takeaways
- 使用 `SummarizationMiddleware` 时必须配置 `trigger`，否则默认永不触发摘要。
- 需要确保循环必定停止时，把 `ToolCallLimitMiddleware` 与 `ModelCallLimitMiddleware` 配合使用。
- 给 `ModelCallLimitMiddleware` 开启 `thread_limit` 时，必须同时传入检查点器。
- 在非沙箱环境中挂载 `ShellToolMiddleware` 时，务必传入 `HostExecutionPolicy` 之外的 `execution_policy`。
- `FilesystemMiddleware`、`SubAgentMiddleware` 和 `RubricMiddleware` 需要从 `deepagents` 导入，而非 `langchain`。
- 先用状态检查器校验 `RubricMiddleware` 评分器的准确度，因为 14B 评分器放过了 12 次失败运行。
```

Sources: capture/out/09-middleware-order.txt, capture/out/11-mw-call-limits.txt, capture/out/17-mw-todo-context-editing.txt, capture/out/18-mw-selection-emulation.txt, capture/out/19-mw-shell-files.txt, capture/s_middleware.py; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/middleware/built-in); libs/langchain_v1/langchain/agents/middleware at langchain==1.5.0; capture/lab/bench2/summary-bench2.json, capture/lab/bench2/runs/rubric.jsonl, capture/lab/bench2/logs/q-rubric.log, capture/lab/bench2/kit2/run2.py; libs/deepagents/deepagents/middleware/rubric.py at deepagents==0.7.38.
