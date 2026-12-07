# `HumanInTheLoopMiddleware` 与幂等键

> 在副作用执行之后发生崩溃时，20 次试验中有 20 次审批都会重新处于待处理状态，因此只有在工具层设置幂等键才能阻止重复退款。

一名客服人员点击了退款的「批准」按钮。工作进程写入了退款行，但随后进程在运行结束前崩溃。新的工作进程启动后，客服重新打开该线程，发现同一条审批请求仍在等待处理。如果客服再次点击「批准」，客户就可能收到两笔退款。

读完本节后，你能说明从审批恢复运行时 LangGraph 会保存什么、不会保存什么。你还能为涉及资金操作的工具加上幂等键，并向审批人展示他们正在批准的具体内容。

## 审批是工具调用内部的中断 {#s-approvals-and-the-idempotency-key-the-approval-is-an-interrupt-inside-the-tool-call}

该服务使用处于 `per_call` 模式的 `HumanInTheLoopMiddleware` 来保护 `refund_order`。在此模式下，中间件会在 `tools` 节点内部、即将调用工具前的 `wrap_tool_call` 中触发中断 {{code libs/langchain_v1/langchain/agents/middleware/human_in_the_loop.py:751}}。运行随即暂停，流会发送一个包含工具名称及其参数的 `interrupt` 事件。

```listing
title: 审批人看到的中断事件，来自 Qwen3 14B 的一次运行
source: capture/lab/prodapp-mac/runs/suite/qwen3-14b/rep-1/cases/19-new_message_while_waiting_for_approval.json
lang: json
note: 流中的一个事件，节选自用例记录。
---
     "interrupt",
     {
      "id": "515c4354e30817f8f987572b7a06c1bb",
      "type": "tool_approval",
      "tool_call_id": "804ec90d-84f1-406c-88a0-d51eb05e480c",
      "name": "refund_order",
      "args": {
       "order_id": "ORD-e19-3",
       "amount_cents": 0,
       "reason": "Customer requested a refund."
      },
```

审批路由通过 id 响应这个中断。它发送一个恢复映射，为每个待处理的中断提供一条记录。该路由从请求中读取单个决定并将其应用到所有条目。因此一次批准会覆盖所有待处理的退款，审批人在点击前必须看清每一笔。若要分别审批每一笔退款，就需要为每个中断 id 单独接收一个决定。

```listing
title: 审批路由及其两种恢复形式
source: capture/lab/prodapp-mac/code/app/server.py
lang: python
---
        state = await s.agent.aget_state(config(thread_id))
        decision = {"type": body.decision} | ({"message": body.message} if body.message else {})
        if state.interrupts and os.environ.get("RESUME_FORM") == "plain" and len(state.interrupts) == 1:
            payload = Command(resume=decision)
        elif state.interrupts:
            payload = Command(resume={item.id: decision for item in state.interrupts})
        elif state.next:
            payload = None
        else:
            raise HTTPException(409, "nothing to resume")
```

## 恢复操作会保存什么 {#s-approvals-and-the-idempotency-key-what-the-resume-saves}

**恢复映射（Resume map）：** 一种 `Command(resume=...)`，其值是以中断 id 为键的字典。LangGraph 1.2.22 对这两种形式的处理方式不同。普通恢复值会作为检查点的待写入项发送到 `put_writes`。恢复映射则只放入运行配置中，跳过写入步骤 {{code libs/langgraph/langgraph/pregel/_loop.py:1064-1091}}。

因此在使用恢复映射时，在 `tools` 任务完成并保存其写入结果之前，该决定只存在于内存中。工具正是在这个任务内运行的。如果工具写完数据库行后发生崩溃，这个决定就会丢失。下一个读取该线程的请求便会发现同一个中断仍然处于待处理状态。

## 写入退款行后的崩溃 {#s-approvals-and-the-idempotency-key-a-crash-after-the-refund-row}

**我们实测了**这一场景：在 Mac 上使用 Qwen3 4B，对每种恢复形式各做十次试验。每次试验都要求全额退还 `ORD-crash-2`，并在消息中给出金额和原因，不给模型留出自由发挥的余地。工具在提交事务后休眠 3 s。测试脚本等待退款行出现后向工作进程发送 SIGKILL，然后启动新进程。接着它读取线程状态，再发送一次批准请求，最后查询 `refunds` 表。

在使用恢复映射的 10 次试验中，新工作进程有 10 次都将 `next` 报告为 `["tools"]`，且审批仍处于待处理状态。第二次批准再次调用了该工具，幂等键命中，工具返回 `"replayed": true`。每次试验结束时都只有一条 8900 美分的退款记录。

普通恢复形式在 10 次试验中给出了完全相同的结果：重启后审批仍处于待处理状态，且最终只保留了一条退款记录。因此无论采用哪种形式，客户端都无法仅从状态判断崩溃前是否已经做过审批。我们没有检查普通形式的决定是否保留在 `checkpoint_writes` 中，也没有测试不带新决定的恢复调用。

```figure
id: fig-9-3
kind: timeline
title: 写入退款行后工作进程被杀与重启过程
claim: 进程被杀后审批重新处于待处理状态，而工具层的幂等键将第二次批准转为重放并保持只有一条退款记录.
caption: 上半部分展示单次试验的时间轴，单位为首次批准后的秒数。下半部分汇总全部试验。青色方块表示只有一条 8900 美分的退款行，琥珀色边框表示审批再次处于待处理状态。 From capture/lab/prodapp-mac/summary/crash-mac.json.
```

在加入后续小节中的金额校验后，我们又用 Qwen3 4B 重新跑了三次崩溃试验。结果没有变化。3 次试验中重启后审批均再次处于待处理状态，第二次批准命中幂等键并重放，最终依然只有一条 8900 美分的记录。使用 Qwen3 14B 的同一组试验未能运行。由于另一个任务占用了内存，Ollama 历时 9.5 分钟仍未加载该模型，我们中止了这组试验。

## 工具层的幂等键 {#s-approvals-and-the-idempotency-key-the-key-at-the-tool}

退款之所以安全，是因为 `refund_order` 在写入前先检查幂等键。

```listing
title: refund_order 中的幂等键与金额校验
source: capture/lab/prodapp-mac/code/app/tools.py
lang: python
note: 校验之后的插入和更新语句已省略。
---
    key = f"{ctx.thread_id}:{order_id}:{amount_cents}"
    async with ctx.pool.connection() as conn, conn.transaction():
        cur = await conn.execute(
            "select total_cents, refunded_cents from orders where id = %s and user_id = %s for update",
            (order_id, ctx.user_id),
        )
        order = await cur.fetchone()
        if order is None:
            return json.dumps({"error": f"no order {order_id} on this account"})
        remaining = order["total_cents"] - order["refunded_cents"]
        if amount_cents <= 0:
            return json.dumps({"error": f"amount_cents must be positive; {remaining} cents can be refunded"})
        cur = await conn.execute(
            "select refund_id, order_id, amount_cents from refunds where idempotency_key = %s", (key,)
        )
        if existing := await cur.fetchone():
            return json.dumps({**existing, "replayed": True})
        if amount_cents > remaining:
            return json.dumps({"error": f"refund exceeds the {remaining} cents that can still be refunded"})
…
```

这个键由三部分组成：线程、订单和金额。它并不标识单次 HTTP 请求。如果客户端在新线程中重试同一个请求，会生成不同的键，因此重试时必须保留原线程。

`SELECT ... FOR UPDATE` 会锁住订单行，防止两个工作进程同时通过校验。`refunds` 表还在该键上建有唯一索引。重放时会返回第一笔退款并附上 `"replayed": true`，模型随后向客户说明退款已存在。

同一线程中对同一订单发起相同金额的第二次退款也会触发重放，即便剩余可退金额足够。我们没有测试这一情况。客户确实可能申请两笔金额相同的退款。遇到这种需求时，可以把保存的 `tool_call_id` 加入幂等键。恢复运行会复现同一个 id，而新请求则不会。

幂等键之所以有效，是因为重放传入的参数完全相同。重启之后，`tools` 节点执行的是检查点中保存的工具调用，它来自模型在中断前写入的那条 AI 消息。系统不会再次询问模型。如果再次询问，模型可能会给出另一个金额，幂等键也就不再一致。[运行时部分](#s-the-checkpoint-write-path-and-durability)对所有节点都给出了同样的原则：根据检查点保存的内容构造副作用的幂等键。正如[聊天 UI 一节](#s-agent-chat-ui-in-front-of-langgraph-dev)所示，在 Agent Chat UI 中直接输入消息会走另一条路径，导致实际上未执行的操作被报告为成功。

## 你展示什么，审批人就批准什么 {#s-approvals-and-the-idempotency-key-the-approver-approves-what-you-show}

幂等键能阻止第二次退款，但阻止不了第一次就出错的退款。在首批评测运行中，面对 `Refund ORD-e19-3`，Qwen3 4B 和 Qwen3 14B 都提出了 `amount_cents` 为 0 的退款方案，而测试代码直接批准了。两个模型各自 3 次运行中全部写入了 0 美分的退款行。模型随后还告诉客户退款已处理完毕。Qwen3 14B 还在没有查询订单的情况下，对 12900 美分和 8900 美分的订单直接提出了 10000 美分的退款。

因此服务现在多做了两件事。首先，如上面的清单所示，工具会读取订单并拒绝小于等于 0 或超过剩余可退金额的请求。错误信息中会附带当前可退金额，方便模型自行纠正。其次，审批请求会附带一段由中间件根据订单信息生成的描述。

```listing
title: 根据订单生成的审批描述
source: capture/lab/prodapp-mac/code/app/tools.py
lang: python
---
def refund_description(tool_call, state, runtime):
    args = tool_call["args"]
    with psycopg.connect(runtime.context.pool.conninfo, row_factory=dict_row) as conn:
        order = conn.execute(
            "select item, total_cents, refunded_cents from orders where id = %s and user_id = %s",
            (args.get("order_id"), runtime.context.user_id),
        ).fetchone()
…
    remaining = order["total_cents"] - order["refunded_cents"]
    return (f"Refund {args.get('amount_cents')} cents on {args.get('order_id')} ({order['item']}). "
            f"Order total {order['total_cents']} cents, refunded so far {order['refunded_cents']}, "
            f"refundable now {remaining}. Reason: {args.get('reason')}")
```

`HumanInTheLoopMiddleware` 为每个工具接受一个 `description`，可以是字符串，也可以是接收工具调用、状态和运行时的可调用对象 {{code libs/langchain_v1/langchain/agents/middleware/human_in_the_loop.py:613-620}}。该可调用对象是同步的，因此它打开一个短生命周期的同步数据库连接执行单次查询。

**我们实测了**改动后的六项退款评测：在 Mac 上用相同的提示词和随机种子，对两个模型各运行三次。[图 9.3b](#fig-9-3b) 展示了 0 美分退款用例的结果。

| 模型 | 改动前后的退款评测通过数 | 改动前后写入 0 美分行的次数 | 审批人看到的 0 美分提议描述 |
|---|---|---|---|
| Qwen3 4B | 改动前后均为 3 次运行中每次通过 1/6 | 从 3/3 降为 0/3 | `Refund 0 cents on ORD-e19-3 (Water bottle). Order total 2400 cents, refunded so far 0, refundable now 2400.` |
| Qwen3 14B | 改动前后均为 3 次运行中每次通过 3/6 | 从 3/3 降为 0/3 | 相同文本 |

```figure
id: fig-9-3b
kind: comparison
title: 工具加入金额校验前后的零美分退款对比
claim: 加入校验前获批的零美分提议在 6 次运行中写入了 6 次退款行，加入校验后降为 0 次.
caption: 每个方格代表批准模型对 ORD-e19-3 所提退款方案的一次评测运行。玫瑰色表示写入了 0 美分退款行，青色表示未写入。下方文字是修复后的审批请求描述。 From capture/lab/prodapp-mac/summary/fix-mac.json.
```

评测通过数没有变化，因为失败源于模型自身的选择。提议被拒后，Qwen3 14B 在 3 次运行中全部改为提议全额退款 2400 美分并请客户确认。这样的回复本身是对的，但评测期望立即完成退款，因此仍判定失败。在 8900 美分订单的用例中，工具以 `refund exceeds the 8900 cents that can still be refunded` 拒绝了 10000 美分的提议。客户发出下一条消息后，Qwen3 14B 在 3 次运行中都读取了订单并请客户确认全额退款。

仍有一类错误会漏过工具校验。面对 12900 美分的订单，Qwen3 14B 提议退还 10000 美分，审批人看到的文本是 `Refund 10000 cents on ORD-e06-1 (Trail running shoes). Order total 12900 cents, refunded so far 0, refundable now 12900`。这个金额在有效范围内，工具会放行。只有认真核对数字的人工审批者才能拦住这笔没人要求的部分退款。

```takeaways
- 做好崩溃后待处理审批再次出现的准备，并保证第二次批准也能安全执行。
- 为每个涉及资金的工具设置幂等键，并基于检查点保存的数据生成该键。
- 用 SELECT FOR UPDATE 锁住被校验的行，并用唯一索引兜底幂等键。
- 在工具中对照订单校验金额，并在错误信息中写明当前可退金额。
- 在审批界面将订单总额与提议金额并排展示给审批人。
- 牢记一次批准会同时放行该线程中所有待处理的退款。
```

Sources: capture/lab/prodapp-mac/summary/crash-mac.json, capture/lab/prodapp-mac/runs/crash-map/crash-trials.json, capture/lab/prodapp-mac/runs/crash-plain/crash-trials.json, capture/lab/prodapp-mac/runs/crash-map/t01-before-kill.log.jsonl, capture/lab/prodapp-mac/runs/crash-map/t01-after-restart.log.jsonl, capture/lab/prodapp-mac/code/scripts/crash_real.py, capture/lab/prodapp-mac/code/app/server.py, capture/lab/prodapp-mac/code/app/tools.py, capture/lab/prodapp-mac/code/app/db.py, capture/lab/prodapp-mac/runs/suite/qwen3-14b/rep-1/cases/19-new_message_while_waiting_for_approval.json, capture/lab/prodapp-mac/summary/evals-mac.json, capture/lab/prodapp-mac/summary/fix-mac.json, capture/lab/prodapp-mac/runs/fix/crash-qwen3-4b/crash-trials.json, capture/lab/prodapp-mac/runs/fix/INVALID.txt, capture/lab/prodapp-mac/runs/fix/suite/qwen3-4b/rep-1/cases/19-new_message_while_waiting_for_approval.json, capture/lab/prodapp-mac/runs/fix/suite/qwen3-14b/rep-1/cases/06-refund_approved_once.json, capture/lab/prodapp-mac/code/app/agent.py; libs/langchain_v1/langchain/agents/middleware/human_in_the_loop.py at langchain==1.5.0; libs/langgraph/langgraph/pregel/_loop.py at langgraph 1.2.22.
