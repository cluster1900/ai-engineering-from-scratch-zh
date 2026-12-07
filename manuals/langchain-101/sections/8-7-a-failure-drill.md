# 一次故障演练

> 一份脚本在本地 Ollama 的 Qwen3 4B 上复现七种故障，并在约 100 秒内打印出每种故障的症状、状态、修复方法与耗时。

你的 agent 在生产环境出错，但日志解释不了原因。一次模型调用花了六秒却没有抛异常。一位客户被扣了两次款。一封没人批准过的邮件被发了出去。这些故障在本手册里都有专门的章节，而只要亲眼见过一次，下次排查就会容易得多。

读完本节后，你能在自己机器上复现七种有文档记录的故障。你还能读懂每种故障的症状，并应用对应的修复办法。

## 演练脚本做什么 {#s-a-failure-drill-what-the-drill-does}

**故障演练（Failure drill）：** 在一台可随时丢弃的机器上刻意触发每一种已知故障，并打印出你会看到的现象的脚本。

模型由 Ollama 上的 Qwen3 4B 担任。针对重试用例，Ollama 前面放了一个会主动断开每条连接的中继。没有任何请求离开本机。有两个用例会拉起子进程，一个用来强杀，另一个用来观察退出行为。

```bash
cd capture/demos/failure-drill
./run.sh
```

针对每个用例，演练脚本会打印五行输出：症状、状态、修复方式、修复后的结果以及耗时。这七个用例分别对应以下章节：

| 用例 | 故障 | 所在章节 |
|---|---|---|
| 1 | 重试层在单次模型调用上叠加 | [4.7](#s-retries-backup-models-rate-limits-and-caching) |
| 2 | 副作用执行后与检查点落盘之间发生崩溃 | [5.3](#s-durability-modes-and-a-crash-between-two-steps) |
| 3 | 跳转到工具节点的中间件绕过了审批 | [6.5](#s-human-in-the-loop-batched-and-per-call) |
| 4 | 运行结束却没有返回结构化响应 | [4.2](#s-structured-output-autostrategy-providerstrategy-toolstrategy) |
| 5 | 追踪端点不可用 | [7.6](#s-langsmith-tracing) |
| 6 | 两个工具同名 | [3.4](#s-tools-toolruntime-and-tool-errors) |
| 7 | 模型无休止地调用工具 | [6.8](#s-error-handlers-node-timeouts-and-the-recursion-limit) |

每个用例都是一段简短的函数。下面是用例 3 的中间件，只要模型消息里带有工具调用，它就会返回 `jump_to="tools"`：

```listing
title: 绕过审核的跳转中间件
source: capture/demos/failure-drill/drill.py
lang: python
---
class JumpToTools(AgentMiddleware):
    @hook_config(can_jump_to=["tools"])
    def after_model(self, state, runtime):
        if getattr(state["messages"][-1], "tool_calls", None):
            return {"jump_to": "tools"}
        return None
```

用例 2 在搭配 `SqliteSaver` 的子进程中运行下面这个工具。第一个进程写入扣款记录、把文件刷盘，然后杀掉自己。第二个进程用 `invoke(None)` 恢复线程。开启 `keyed` 后，工具会先检查自己的 `tool_call_id`：

```listing
title: 用例 2 的扣款工具
source: capture/demos/failure-drill/drill.py
lang: python
---
    def charge_card(amount: int, runtime: ToolRuntime) -> str:
        """Charge the card of the customer."""
        key = runtime.tool_call_id
        lines = Path(sink).read_text().splitlines() if Path(sink).exists() else []
        if keyed and any(line.startswith(f"{key}\t") for line in lines):
            return f"already charged under key {key}"
        with open(sink, "a") as handle:
            handle.write(f"{key}\t{amount}\t{phase}\n")
            handle.flush()
            os.fsync(handle.fileno())
        if phase == "start":
            os.kill(os.getpid(), signal.SIGKILL)
        return f"charged {amount}"
```

## 实测运行记录 {#s-a-failure-drill-the-recorded-run}

**我们实测了** x86 服务器虚拟机上的三次完整演练，每个用例 n=3。每次耗时 101 到 103 s。绝大部分时间花在 CPU 上的模型调用。追踪用例耗时最长，约 27 s，因为它在等进程退出。

演练脚本打印的是本手册旧版布局的章节号。输出里的 3.5、4.3、5.5、3.2、6.4、2.4 和 5.8 节，请分别对应阅读现在的 4.7、5.3、6.5、4.2、7.6、3.4 和 6.8 节。

前两个用例都是静默故障。什么异常也没抛，破坏全藏在计数里：

```listing
title: 重试层叠加与副作用后的崩溃
source: capture/lab/failure-drill-x86/drill-run1.log
lang: text
note: 三次运行中的第一次。
---
== 1 retry layers stack on one model call (section 3.5)
  symptom   one model call sent 9 requests to a relay in front of Ollama that drops every connection, in 6.8 s
  state     the run ended without an exception, last AIMessage: Model call failed after 3 attempts with OpenAIConnectionError: Connection error.
  fix       ChatOpenAI(max_retries=0), so ModelRetryMiddleware is the only retry layer
  after     3 requests in 2.3 s
  time      9.59 s

== 2 a crash between a side effect and its checkpoint (section 4.3)
  symptom   the first process exited with -9 inside charge_card, the resume ran charge_card again: 4 charges
  state     after the resume: next [], 5 messages, charges ['start', 'start', 'resume', 'resume'], last 'Charged'
  fix       check runtime.tool_call_id against the charges before the charge, with durability sync
  after     exit -9, then the resume: 2 charge, next [], last 'Charged'
  time      14.32 s
```

在用例 1 中，`ModelRetryMiddleware` 的 3 次尝试里每次都嵌套了 `ChatOpenAI` 自己的 3 次尝试。随后这次运行把错误信息当成一条 `AIMessage` 的文本返回并正常结束，所以只读最后一条消息的调用方会把它当成回答。在用例 2 中，退出码 `-9` 就是 SIGKILL。模型在同一次回复里请求了两次扣款，仅靠调用 id 幂等键挡不住第二次调用。必须在扣款前核对业务订单。

不加幂等键时，三次运行分别留下了 4、4 和 3 笔扣款。加上幂等键后，每次运行留下 2 笔：每个调用 id 各一笔。已保存的 AI 消息保留了原有的调用 id，因此恢复时幂等键准确命中了每一次调用。

接下来的两个用例同样不抛错，但会悄悄改变运行结果：

```listing
title: 被跳过的审批与缺失的结构化响应
source: capture/lab/failure-drill-x86/drill-run1.log
lang: text
note: 三次运行中的第一次。三次返回 `None` 的运行的最后一条消息在标记处截断。
---
== 3 an approval skipped by a middleware that jumps to tools (section 5.5)
  symptom   send_email ran 1 time before any decision, with 0 interrupts, to ['all-staff@example.org']
  state     batched mode, middleware=[HumanInTheLoopMiddleware, JumpToTools], next []
  fix       interrupt_mode="per_call", which pauses inside the tool call
  after     send_email ran 0 times, 1 interrupt waits, next ['tools']
  time      7.06 s

== 4 a run that ends with no structured response (section 3.2)
  symptom   3 of 5 prompts ended with no exception and structured_response None: ['Hello! How are you today?', 'Tell me a one-line joke.', 'What is the total of an empty order?']
  state     bound tools ['add', 'Answer']; last messages of the None runs: …
  fix       check structured_response for None after each run, and treat None as a failure
  after     the check raised on 3 of 5 runs
  time      15.56 s
```

在用例 4 中，两条算术提示词给出了结构化响应。另外三条在 3 次运行中有 3 次都以纯文本结束且不抛异常。面对空订单问题，模型直接输出了文本 `Answer(total=0)`，而不是调用 `Answer` 工具。

最后三个用例分别是退出缓慢、工具被覆盖丢失和死循环：

```listing
title: 追踪端点不可用、工具重名与递归上限
source: capture/lab/failure-drill-x86/drill-run1.log
lang: text
note: 三次运行中的第一次。`GraphRecursionError` 消息的其余部分在标记处截断。
---
== 5 a tracing endpoint that is down (section 6.4)
  symptom   the agent run took 4436.9 ms, and the process exited 16.9 s after it (22.0 s in all)
  state     LANGSMITH_TRACING=true, nothing listens on the endpoint port, 3 lines of upload errors on stderr
  fix       probe GET /info with a 1 s timeout at start, and run inside tracing_context(enabled=False) when it fails
  after     tracing False, exit 0.3 s after the run (5.0 s in all), 0 lines of upload errors
  time      26.97 s

== 6 two tools with the same name (section 2.4)
  symptom   create_agent raised nothing, the model saw 1 tool named ['lookup']
  state     the call to lookup ran: ['from the refunds table']; final answer "I'm sorry, but I couldn't find any information about order 7 in the refunds tabl"
  fix       check that tool names are unique before create_agent
  after     the check found duplicate names ['lookup']
  time      5.92 s

== 7 a model that calls a tool forever (section 5.8)
  symptom   GraphRecursionError: Recursion limit of 10 reached without hitting a stop condition. …
  state     the model was called 5 times before the limit
  fix       ModelCallLimitMiddleware(run_limit=3, exit_behavior="end"), first with the same recursion_limit of 10
  after     recursion_limit 10: 3 model calls, GraphRecursionError: Recursion limit of 10 reached without hi …
  after     recursion_limit 25: 3 model calls, no exception, last message 'Model call limits exceeded: run limit (3/3)'
  time      23.61 s
```

用例 6 是前面章节没有展示过的故障。`create_agent` 的工具节点把工具保存在一个按名称做键的字典里，因此第二个 `lookup` 直接覆盖了第一个 {{code libs/prebuilt/langgraph/prebuilt/tool_node.py}}。模型只看到一个工具，agent 也不报错，结果所有调用都进了退款查询函数。于是模型回答在退款表里找不到订单 7。放入同一个中间件的两个实例会抛出 `AssertionError`（见[第 4.5 节](#s-middleware-hooks-and-their-order)），但放入两个同名工具却一声不吭。

用例 7 展示了一种需要配套第二处改动的修复。`ModelCallLimitMiddleware` 会在 agent 的每一轮循环里加上自己的节点，因此三次模型调用消耗的步数超过了 10 步。`recursion_limit` 为 10 时运行依然抛错；抬高到 25 后，它才在第三次调用后自行正常结束。[图](#fig-8-7)把每种故障的症状与修复后的结果并排呈现。

```figure
id: fig-8-7
kind: comparison
title: 演练中的七种故障：修复前与修复后
claim: 七种故障中有六种不抛出任何异常，右列的每一项修复都来自记录该故障的章节.
caption: 逐行从左侧症状读到右侧修复后的结果。玫红色单元格表示故障，青绿色单元格表示修复后的结果。 From capture/lab/summary/failure-drill-x86.json.
```

## 演练相比前面章节的补充 {#s-a-failure-drill-what-the-drill-adds-to-the-earlier-sections}

有三个用例以更小规模复现了前面部分的实测结果。由于运行规模和机器不同，只比较次数，不要比较秒数。

| 用例 | 前文实测结果 | 本次演练 |
|---|---|---|
| 重试层叠加 | 每次连接被断开时发起 9 次模型请求，3 次运行，第 3.2 节 | 9 次请求，3 次运行 |
| 副作用后崩溃 | 150 次图试验中有 80 次副作用执行两次，第 5.3 节 | 无键时 3 或 4 笔扣款，有键时 2 笔，3 次试验 |
| 追踪端点不可用 | 50 次运行后退出等待 9.9 s，第 7.6 节 | 1 次运行后退出等待 16.9 到 17.3 s |

两边的追踪秒数来自不同规模的进程（350 条追踪运行对比 7 条），因此不要直接对比秒数。两者展现的症状完全相同：开启追踪的进程在退出时会卡住等待无响应的端点。用例 5 中的启动探测是我们自己的修复方式。第 7.6 节还给出了另外两种办法：在自选时机调用 `wait_for_all_tracers()`，以及给任务设置超时。

## 演练的局限 {#s-a-failure-drill-limits-of-the-drill}

- 已保存的 AI 消息会保留调用 id，因此恢复时幂等键能命中。但真实模型仍可能在单次回复里请求两次相同扣款。
- 重试用例通过会断开连接的中继调用 `ChatOpenAI`。其他提供商包有各自的客户端重试策略，例如 `ChatOllama` 只尝试 1 次。
- 本演练只覆盖仅依赖 Ollama 的故障。第 7 和第 8 部分涉及的 MCP、Postgres 和 Agent Server 故障需要各自的服务。[第 9 部分](#p-9)在完整服务中实测了 Postgres 故障：退款后崩溃、SIGTERM 信号以及挂起的工具。
- 三次运行能证明这些故障可稳定复现，但不能说明它们在其他模型上的发生频率。

```takeaways
- 每次升级技术栈后都跑一遍故障演练，并把日志与已记录版本做对比。
- 务必统计请求数、扣款数和工具执行次数，因为七种故障中有六种不抛任何异常。
- 调用 `create_agent` 之前先检查工具名是否重复。
- 加上调用次数上限中间件时同步调高 `recursion_limit`，因为中间件会增加步数。
- 启动时探测追踪端点，无响应时直接关闭追踪。
```

Sources: capture/demos/failure-drill/drill.py, capture/demos/failure-drill/real.py, capture/demos/failure-drill/run.sh, capture/demos/failure-drill/README.md; capture/lab/failure-drill-x86/drill-run1.log, capture/lab/failure-drill-x86/drill-run1.jsonl, capture/lab/failure-drill-x86/drill-run2.jsonl, capture/lab/failure-drill-x86/drill-run3.jsonl, capture/lab/summary/failure-drill-x86.json, capture/lab/summary/retries-x86.json, capture/lab/summary/crash-resume-mac.json, capture/lab/summary/tracing-mac-real.json; libs/prebuilt/langgraph/prebuilt/tool_node.py at langgraph 1.2.22; libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0.
