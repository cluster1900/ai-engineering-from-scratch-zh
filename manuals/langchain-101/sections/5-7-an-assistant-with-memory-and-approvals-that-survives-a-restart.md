# 能跨越重启的记忆与审批助手

> 一个必须跨越重启的助手需要持久化检查点器、存储、逐次调用审批、摘要触发条件和幂等键，即便如此，崩溃后仍会再次向审批人发起确认。

你的助手在发送邮件前请求人工审批。审批人点了同意，片刻后服务器重启。邮件发出去了吗？助手会再次请求审批，还是会重发一遍？用户还希望下周在新对话里，助手依然记得他们的经理是谁。

读完本节后，你能构建一个跨进程保留线程、长期记忆与待定审批的助手。你还能预测已获批副作用之后发生崩溃的后果，并把该副作用严格限制为只执行一次。

## 示例构建的内容 {#s-an-assistant-with-memory-and-approvals-that-survives-a-restart-what-the-demo-builds}

该示例是一个配有三个工具的 `create_agent` 助手：用于存取用户事实的 `remember` 与 `recall`，以及 `send_email`。运行中的每一步都由一个新的 Python 进程执行，因此每次恢复都等同于一次重启。模型使用 Ollama 上的 Qwen3 4B。

该示例综合应用了以下各节：

- [检查点器与线程](#s-checkpointers-and-threads)：用 `SqliteSaver` 将每个线程持久化到文件。
- [持久性模式与两步之间的崩溃](#s-durability-modes-and-a-crash-between-two-steps)：崩溃模拟与幂等键。
- [存储与长期记忆](#s-stores-and-long-term-memory)：`SqliteStore`，用户 id 取自 `context`。
- [上下文工程与摘要压缩](#s-context-engineering-and-summarization)：带触发条件的 `SummarizationMiddleware`。
- [人工介入：批量审批与逐次审批](#s-human-in-the-loop-batched-and-per-call)：在 `send_email` 上启用 `per_call` 审批。

## 代码实现 {#s-an-assistant-with-memory-and-approvals-that-survives-a-restart-the-code}

智能体同时接入了两个持久化对象和两个中间件。摘要触发条件设为 10 条消息，摘要后保留最近 4 条：

```listing
title: 助手定义
source: capture/demos/assistant/assistant.py
lang: python
---
def build(saver, store):
    return create_agent(
        model(),
        tools=[remember, recall, send_email],
        system_prompt=SYSTEM_PROMPT,
        middleware=[
            SummarizationMiddleware(model(), trigger=("messages", 10), keep=("messages", 4)),
            HumanInTheLoopMiddleware(interrupt_on={"send_email": {"allowed_decisions": ["approve", "reject"]}}, interrupt_mode="per_call"),
        ],
        checkpointer=saver,
        store=store,
        context_schema=Context,
    )
```

各工具从你代码设置的 `runtime.context` 读取用户 id。模型无法指定其他用户，而 `context_schema` 将上下文约束为一个 dataclass。

`send_email` 使用自身的 `tool_call_id` 作为幂等键。该键是 `sent` 表的主键，因此使用同一个键发起第二次插入不会产生任何改动。工具每次运行还会往 `attempts` 表写入一行记录，方便统计工具实际执行了多少次：

```listing
title: 带幂等键的副作用工具
source: capture/demos/assistant/assistant.py
lang: python
note: 示例中的打印语句和崩溃开关已删节。
---
@tool
def send_email(to: str, subject: str, body: str, runtime: ToolRuntime[Context]) -> str:
    """Send an email. A person approves each email before it is sent."""
    key = runtime.tool_call_id
    conn = outbox()
    cur = conn.execute("INSERT OR IGNORE INTO sent VALUES (?, ?, ?, ?)", (key, to, subject, body))
    outcome = "sent" if cur.rowcount == 1 else "skipped, key already sent"
    conn.execute("INSERT INTO attempts (idempotency_key, pid, outcome) VALUES (?, ?, ?)", (key, os.getpid(), outcome))
    conn.commit()
    conn.close()
…
    return f"email {outcome}: to {to}, subject {subject!r}"
```

真实的邮件服务必须在服务端执行同样的检查。请随请求发送幂等键，由服务端拒绝带有已见键的重复请求。

## 录制运行过程 {#s-an-assistant-with-memory-and-approvals-that-survives-a-restart-the-recorded-run}

`run.sh` 依次执行 7 个步骤。第 1 步用户输入两条事实，助手将它们保存起来。第 2 步用户要求发送邮件。助手先调用 `recall`，再调用 `send_email`，随后运行停在审批中断处：

```listing
title: 第 2 步，审批请求停在检查点中等待
source: capture/lab/assistant/run.log
lang: text
---
== 2-ask-to-send: process 88002, thread t1, durability default, say: Email my manager that the quarterly report is ready.
  call       recall({})
  result     - my manager's email address is lead@example.org - I prefer short replies
  call       send_email({"to": "lead@example.org", "subject": "Quarterly Report Ready", "body": "The quarterly report is ready for review."})
  interrupt  send_email({"to": "lead@example.org", "subject": "Quarterly Report Ready", "body": "The quarterly report is ready for review."}), tool_call_id 3c72b9ba-6b66-47cc-af7a-d11e3338822c
  state      next ['tools'], 9 messages, 18 checkpoints, 1 pending interrupts
  store      2 memories for reader-1
  outbox     0 sent, 0 attempts of send_email
  exit       0
```

第 3 步是一个全新进程。它从文件中读取待定中断、批准该操作并发送邮件，随后在 LangGraph 保存这一步之前杀死自己。第 4 步在又一个全新进程中恢复该线程：

```listing
title: 第 3 步与第 4 步，发送后崩溃以及恢复
source: capture/lab/assistant/run.log
lang: text
---
== 3-approve-then-crash: process 88024, thread t1, durability default, approve
  reviewer   approve send_email({"to": "lead@example.org", "subject": "Quarterly Report Ready", "body": "The quarterly report is ready for review."})
  tool       send_email ran in this process: sent (key 3c72b9ba-6b66-47cc-af7a-d11e3338822c)
  crash      SIGKILL after the email and before the checkpoint of the tools step
  exit       137

== 4-resume-after-crash: process 88029, thread t1, durability default, resume
  resume     invoke(None) on the thread, next was ['tools']
  interrupt  send_email({"to": "lead@example.org", "subject": "Quarterly Report Ready", "body": "The quarterly report is ready for review."}), tool_call_id 3c72b9ba-6b66-47cc-af7a-d11e3338822c
  state      next ['tools'], 9 messages, 18 checkpoints, 1 pending interrupts
  store      2 memories for reader-1
  outbox     1 sent, 1 attempts of send_email
  exit       0
```

刚才的审批丢失了。第 3 步之前线程有 18 个检查点，之后仍然是 18 个，同一个中断带着相同的 `tool_call_id` 再次出现。审批人会看到一封其实已经在发件箱里的邮件的审批请求。第 5 步再次批准。工具第二次运行，查到键已存在，直接跳过了发送：

```listing
title: 第 5 步，第二次审批
source: capture/lab/assistant/run.log
lang: text
note: 摘要行在省略号处截断。
---
== 5-approve-again: process 88037, thread t1, durability default, approve
  reviewer   approve send_email({"to": "lead@example.org", "subject": "Quarterly Report Ready", "body": "The quarterly report is ready for review."})
  tool       send_email ran in this process: skipped, key already sent (key 3c72b9ba-6b66-47cc-af7a-d11e3338822c)
  result     email skipped, key already sent: to lead@example.org, subject 'Quarterly Report Ready'
  answer     The email was already sent. Let me know if you'd like to take any further action.
  state      next [], 6 messages, 22 checkpoints, 0 pending interrupts
  summary    Here is a summary of the conversation to date: ## SESSION INTENT Send an email to the manager to notify them that the quarterly report is ready. ## SUMMARY - The user’s primary request is to email their manager about the readiness of the quarterly report. - The user has specified a preference for  …
  store      2 memories for reader-1
  outbox     1 sent, 2 attempts of send_email
  exit       0
```

同一步也展示了摘要机制。此时线程已超过 10 条消息，因此 `SummarizationMiddleware` 在模型调用前把旧消息替换成了一条摘要消息。该步骤结束后状态里只剩 6 条消息。第 6 步中，助手没有调用工具，直接依据摘要答出了经理的邮箱地址。第 7 步中，新线程 `t2` 调用 `recall` 从存储里查出了两条事实。[图](#fig-5-7)展示了全部 7 个进程。

```figure
id: fig-5-7
kind: timeline
title: 助手的七个进程及其各自留下的状态
claim: 崩溃丢失了已获批的步骤，导致审批人批准了两次且 send_email 执行了两次，而幂等键让发件箱只保留了一封邮件.
caption: 从上到下每行读一个进程。各项计数在进程结束时采集。玫瑰红色一行是被杀掉且未留下新状态的进程。 From capture/lab/summary/demos-mac.json.
```

运行结束后，三个文件中留存着以下记录：

```listing
title: 运行结束后的发件箱、检查点与存储
source: capture/lab/assistant/run.log
lang: text
---
== files after the run
sent|3c72b9ba-6b66-47cc-af7a-d11e3338822c|lead@example.org|Quarterly Report Ready
attempt|1|3c72b9ba-6b66-47cc-af7a-d11e3338822c|sent
attempt|2|3c72b9ba-6b66-47cc-af7a-d11e3338822c|skipped, key already sent
checkpoints|t1|27
checkpoints|t2|9
```

## 运行结果说明了什么 {#s-an-assistant-with-memory-and-approvals-that-survives-a-restart-what-the-run-shows}

**我们实测了** Mac（10 核、64 GiB 内存的 Apple M1 Max）上这 7 个步骤的两次完整运行。一次使用默认持久性模式，另一次使用 `durability="sync"`。每次运行都是一次单独试验，请把计数当作单个实例而非统计比率来看。

两次运行在每一步都给出了完全相同的计数。在两次运行中，审批都没能在崩溃后留存。第 3 步里检查点数量没有变化，恢复时再次抛出了同一个中断。在两次运行中，`send_email` 都执行了两次，而发件箱里只有一封邮件。[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)的智能体矩阵是在没有幂等键的情况下运行的，这两次运行则是带幂等键智能体的首次演练。

默认模式下，触发摘要的那一步耗时 10.2 s，而第 2 步只用了 1.4 s。`SummarizationMiddleware` 会单独发起一次模型调用来生成摘要，本次运行并未将其单独计时。待定审批、长期存储和摘要全都落在两个 SQLite 文件里，因此每个新进程都能找到它们。

有两项结果取决于模型行为。Qwen3 4B 遵守了写邮件前先调用 `recall` 的规则，并在第 6 步直接依据摘要作答。如果某个模型跳过 `recall`，它就只能瞎猜收件人地址，而人工审批正是拦住这种错误的关口。

## 面向生产环境的改动 {#s-an-assistant-with-memory-and-approvals-that-survives-a-restart-what-to-change-for-production}

- 向审批人展示发件箱中该调用键对应的状态，让崩溃后出现的第二次审批请求一目了然。
- 把幂等键校验放进实际发送邮件的服务端，而不仅仅留在你的工具代码里。
- 将存储和检查点器放在其他进程也能访问的数据库中，例如 Postgres。
- 预期触发摘要的那一轮会因为额外的摘要模型调用而变慢。

```takeaways
- 使用 `tool_call_id` 阻止同一次调用被重放。
- 再加上一层基于业务动作的幂等键，因为模型可能在两次不同调用里发送同一封邮件。
- 预期已获批的副作用之后若发生崩溃，系统会再次要求审批人确认。
- 在每一个访问存储的工具里，都从 `context` 读取用户 id。
- 为 `SummarizationMiddleware` 设置触发条件，并预期触发那一轮响应较慢。
- 测试时把每一步都放在新进程里运行，让每一次恢复都是一次真正的重启。
```

Sources: capture/demos/assistant/assistant.py, capture/demos/assistant/run.sh, capture/demos/assistant/README.md; capture/lab/assistant/run.log, capture/lab/assistant/run-sync.log, capture/lab/assistant/run.jsonl, capture/lab/assistant/run-sync.jsonl, capture/lab/summary/demos-mac.json; libs/langchain_v1/langchain/agents/middleware/human_in_the_loop.py and summarization.py at langchain==1.5.0; libs/checkpoint-sqlite/langgraph/checkpoint/sqlite/__init__.py and libs/checkpoint-sqlite/langgraph/store/sqlite/base.py at langgraph 1.2.22.
