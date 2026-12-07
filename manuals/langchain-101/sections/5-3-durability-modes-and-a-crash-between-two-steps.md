# 持久性模式与两步之间的崩溃

> 没有任何持久性模式能保护刚刚返回的任务，而且模型还可能两次请求同一笔扣款，因此请为每个副作用设置幂等键并先检查你自己的记录。

你的智能体在工具里刷卡扣款，片刻后进程崩溃。你重启进程并恢复线程。因为文档把 `durability="sync"` 列为最持久的模式，你特地开启了它。但账本里依然留下了两笔针对同一订单的扣款。

读完本节后，你能说出每种持久性模式保存了什么以及等待了什么。你还能预测崩溃后恢复会重新运行哪些代码，并确保副作用只执行一次。

## 三种模式 {#s-durability-modes-and-a-crash-between-two-steps-three-modes}

**持久性模式：** `invoke` 和 `stream` 的 `durability` 参数，决定运行期间何时写入检查点，可选值为 `sync`、`async` 或 `exit`。

检查点器文档页按持久性从低到高排列了这三种模式 {{docs oss/python/langgraph/checkpointers}}。代码里只给 `sync` 多加了一次等待，而且只有这一处。[第 2.3 节](#s-the-checkpoint-write-path-and-durability)追踪了单次运行中对保存器的全部调用。在所有模式下，主循环都会在后台通过 `put_writes` 保存每个已完成任务的输出。`sync` 只是额外在每一步末尾等待检查点的 `put` 完成，然后再规划下一步。

| 模式 | 运行期间循环保存的内容 | 循环等待的操作 | 在我们的实测中崩溃后重复执行的部分 |
|---|---|---|---|
| `exit` | 在运行结束、失败或停在中断之前什么都不保存 | 不等待任何写入 | 从输入开始的整次运行 |
| `async` | 在后台保存每个检查点以及每个任务的写入 | 不等待任何写入 | 刚刚返回的任务，以及最后一个已保存检查点之后的步骤 |
| `sync` | 与 `async` 相同 | 在下一步开始前等待每个检查点的 `put` | 刚刚返回的任务 |

代码中的默认值是 `async` {{code libs/langgraph/langgraph/pregel/main.py}}。检查点器文档页没有说明默认值是哪一种，而 Agent Server 文档页写的是 `async` {{docs langsmith/agent-server}}。本手册将这一遗漏记录为冲突 D119。

采集套件在 `InMemorySaver` 上用每种模式运行了一个双节点图，并统计检查点数量：

```listing
title: 各模式下保存的检查点
source: capture/out/31-durability.txt
lang: text
---
durability=sync: result {'n': 2}, 4 checkpoints, steps [2, 1, 0, -1]

durability=async: result {'n': 2}, 4 checkpoints, steps [2, 1, 0, -1]

durability=exit: result {'n': 2}, 1 checkpoints, steps [2]
```

`exit` 只保存最后一个检查点，因此用 `exit` 模式跑过的线程没有可供回溯的历史记录。

## 无检查点器时的 `sync` 模式 {#s-durability-modes-and-a-crash-between-two-steps-sync-with-no-checkpointer}

没有检查点器时，每种模式都会发出警告称该参数无效。随后 `async` 和 `exit` 会继续运行。而 `sync` 无论在 `invoke` 还是 `stream` 中都会抛出异常：

```listing
title: 无检查点器时使用 `durability="sync"`
source: capture/out/31-durability.txt
lang: text
---
durability=sync invoke: raised AttributeError: 'SyncPregelLoop' object has no attribute '_put_checkpoint_fut'
  warning: `durability` has no effect when no checkpointer is present.
```

主循环试图等待一个它从未发起过的检查点写入 {{code libs/langgraph/langgraph/pregel/main.py}}。这对应在固定版本下仍处于开启状态的 issue #9267，本手册将其记录为冲突 D6。请只在配有检查点器的图上传递 `durability="sync"`。旧参数 `checkpoint_during` 依然可用，但会触发 `LangGraphDeprecatedSinceV10` 警告。

## 刚刚返回的任务 {#s-durability-modes-and-a-crash-between-two-steps-a-task-that-just-returned}

**副作用：** 节点或工具在图状态之外造成的变更，例如扣款或发送邮件。检查点无法撤回这些变更。

运行时部分测试了 `sync` 本应覆盖的场景。三个节点在 `SqliteSaver` 上并行运行。`a` 让 Qwen3 4B 说出一种水果，`b` 调用天气工具。`c` 等两者都返回后，再等待设定时长并退出进程。随后新进程通过 `invoke(None)` 恢复该线程。

**我们实测了**这一场景：在 x86 服务器虚拟机上，每个组合测试 50 次试验，共跑两轮。区间为 Wilson 95% 置信区间：

| 模式 | 崩溃前等待时长 | `a` 再次运行的次数（第 1 轮与第 2 轮） | 合并统计 |
|---|---|---|---|
| `sync` | 0 s | 50 次中 49 次，50 次中 48 次 | 100 次中 97 次，0.915 到 0.990 |
| `async` | 0 s | 50 次中 45 次，50 次中 50 次 | 100 次中 95 次，0.888 到 0.978 |
| `sync` 与 `async` | 0.2 s | 每轮 50 次中均为 0 次 | 200 次中 0 次 |
| `exit` | 0 s 与 0.2 s | 无检查点，100 次中 100 次 | |

置信区间相互重叠，说明 `sync` 在这里并没有提供比 `async` 更多的保护。`a` 在崩溃前几毫秒才返回，它的 `put_writes` 调用尚未完成。两种模式都只在步骤末尾等待，而崩溃发生在这之前。等待 0.2 s 后，所有试验的写入都已完成落盘。每一次 `exit` 试验都没有留下检查点，导致 `invoke(None)` 抛出 `EmptyInputError`。

## 智能体在五个终止点崩溃 {#s-durability-modes-and-a-crash-between-two-steps-a-crash-at-five-points-in-an-agent}

实验智能体是由 `create_agent` 搭配 Ollama 上的 Qwen3 4B 和单个工具 `charge(order_id, amount_usd)` 构成的。该工具以自动提交方式向 PostgreSQL 账本表插入一行记录。驱动脚本在新进程中启动智能体，并在五个终止点之一用 SIGKILL 杀掉进程。另一个新进程随后用 `invoke(None)` 恢复线程，或者在没有检查点时重新运行原始输入。[图](#fig-5-3b)展示了单步内的这五个终止点。

```figure
id: fig-5-3b
kind: sequence
title: 工具步骤中的五个终止点
claim: 从第二个终止点起扣款已经写入账本，而该步骤直到 put 返回后才真正持久化.
caption: 从上到下逐行阅读。每条玫瑰红色横线代表测试中的一个终止点，标出步骤中进程被杀掉的位置。 From capture/lab/T02-crash-resume-x86/t02r_child.py.
```

1. `before_tool`：工具已启动，扣款尚未执行。
2. `inside_tool`：扣款已提交，工具尚未返回。
3. `before_put_writes`：工具已返回，但其写入尚未保存。
4. `before_put`：写入已交给保存器，但该步骤的检查点尚未保存。
5. `after_tool`：下一次模型调用即将开始。

**我们实测了**这一矩阵：在 x86 服务器虚拟机上，分别使用 `SqliteSaver` 和 PostgreSQL 16.15 上的 `PostgresSaver`。模式、保存器与终止点的每个组合在无幂等键下各跑 20 次试验。在 560 次被杀掉的试验中，有 331 次对订单扣了两次款。所有试验的最终状态都是正确的。按模式汇总（两个保存器合并计数）：

| 终止点 | `sync` | `async` | `exit` |
|---|---|---|---|
| `before_tool` | 40 次中 0 次 | 40 次中 0 次 | 40 次中 0 次 |
| `inside_tool` | 40 次中 40 次 | 40 次中 40 次 | 40 次中 40 次 |
| `before_put_writes` | 40 次中 24 次 | 40 次中 38 次 | 未触发，10 次试验 |
| `before_put` | 40 次中 20 次 | 40 次中 11 次 | 40 次中 40 次 |
| `after_tool` | 40 次中 0 次 | 40 次中 38 次 | 40 次中 40 次 |

```figure
id: fig-5-3
kind: chart
title: 导致订单被重复扣款的崩溃试验
claim: 没有幂等键时，在工具内被杀掉会在所有模式下重复扣款，而工具返回后只有 sync 在下一步边界是安全的.
caption: 左面板是 Mac 上不带模型的图测试，每个点代表一次试验。玫瑰红点写入了两次，青色点写入了一次，空心点未被杀掉。右面板是 x86 服务器虚拟机上不带幂等键的 Qwen3 4B 智能体。每根柱子代表 20 次试验并沿用相同配色，数字标出重复扣款的试验次数。 From capture/lab/summary/crash-resume-mac.json and capture/lab/summary/crash-resume-x86.json.
```

按终止点解读上表：

- `inside_tool` 在全部 120 次试验中都重复扣了款。工具没有已保存的结果，所以恢复时会重新执行。任何持久性模式都改变不了这一点。
- `before_put_writes` 就是任务刚刚返回的瞬间。`sync` 在 40 次中重复了 24 次，其中 SQLite 为 20 次中 8 次，Postgres 为 20 次中 16 次。`async` 在 40 次中重复了 38 次。
- `sync` 下的 `before_put` 在两个保存器上都发生了重复，SQLite 为 20 次中 12 次，Postgres 为 20 次中 8 次。工具的 `put_writes` 在后台执行，`put` 开始时它可能仍未完成（见[第 2.3 节](#s-the-checkpoint-write-path-and-durability)）。
- `after_tool` 才是 `sync` 发挥作用的地方：40 次中 0 次，而 `async` 是 40 次中 38 次。工具步骤的检查点在下一步开始前就已经落盘。
- `exit` 在运行期间不写任何待定写入，因此 `before_put_writes` 从未触发。扣款之后的其他所有终止点都没有留下检查点，重新运行就会再次扣款。

Issue #8039 报告称 `sync` 并未固定 `put_writes` 与 `put` 的顺序，因此不同主机上的恢复行为存在差异 {{issue 8039}}。该 issue 在固定版本下仍处于开启状态。文档对 `sync` 的承诺在步骤边界处成立，我们的 `after_tool` 数据也印证了这一点。但它并未对步骤内部的崩溃做出保证。

在 Mac 上，我们对一个节点向文件追加一行的无模型图测试了相同的五个终止点。在 150 次试验中有 80 次写入了两行，按终止点分布的规律一致。这些数据依然有效。当时该矩阵里的智能体部分用的是脚本模拟模型，上面的 x86 实测结果已经将其替换。

恢复执行同样会重复调用模型。一次完整运行需要两次模型调用。在 `sync` 下，每次试验总共只调用了 2 次模型。在 `async` 下，450 次试验中有 77 次调用了 3 次，因为在 `before_tool` 被杀掉后第一次模型调用被重跑了。在 `exit` 下，390 次试验中有 270 次调用了 3 次，90 次调用了 4 次。

## `next` 为空但运行并未结束 {#s-durability-modes-and-a-crash-between-two-steps-next-is-empty-and-the-run-is-not-done}

崩溃之后，你需要读取线程状态来判断是否需要恢复。一个自然的做法是检查 `get_state(config).next`：空元组意味着运行已结束。但在固定版本下，崩溃后这样判断是错的。

**我们实测了** x86 服务器虚拟机上同一组智能体矩阵的这一行为。进程被杀掉后，1,260 次崩溃试验中有 217 次的 `next` 是 `()`，但这些运行全都没有结束。在这 217 次中，调用 `invoke(None, config)` 都继续跑完了剩余流程并得到正确的最终状态。其中 177 次发生在 `async` 模式下，另外 40 次发生在 `sync` 模式的 `before_put` 点。Mac 上无模型的图矩阵也在 140 次崩溃试验中出现了 31 次同样情况。

不要仅凭 `next` 做判断。请在你自己的存储中记录一次运行的开始和结束，并恢复每一个已开始但未结束的线程。没有检查点的线程无从恢复，因此要在自己的存储中保留原始输入，必要时从头重新运行。

在 `before_tool` 被杀掉后，各模式留下的历史记录也不同。`sync` 在 90 次中有 90 次保留了 3 个检查点，`async` 在 90 次中有 90 次保留了 2 个。`exit` 则一个也没有，驱动只能拿原始输入重跑。检查点器文档页也提醒过，没有任何持久化检查点的线程看上去就像从未运行过一样 {{docs oss/python/langgraph/checkpointers}}。

## 修复方案：给副作用加键并先查记录 {#s-durability-modes-and-a-crash-between-two-steps-the-fix-a-key-on-the-effect-and-a-check-of-your-records}

**幂等键：** 用于标识单个副作用的值，使副作用在执行前能够检查自身是否已经发生并在已发生时直接跳过。

容错文档页指出，幂等键必须在副作用执行前完成持久化 {{docs oss/python/langgraph/fault-tolerance}}。实验工具构造了两种键之一，并与扣款放在同一条语句中写入。该键列上的唯一约束会拒绝第二次插入：

```listing
title: 带幂等键的扣款工具
source: capture/lab/T02-crash-resume-x86/t02r_child.py
lang: python
note: 写入 `attempts` 表的插入语句以及无键分支已删节。
---
    @tool
    def charge(order_id: str, amount_usd: int, runtime: ToolRuntime) -> str:
        """Charge an order. Returns a receipt."""
        signal("before_tool")
        call_id = runtime.tool_call_id
        if A.key == "call_id":
            key = f"{A.thread}:{call_id}"
        elif A.key == "order":
            key = f"{A.thread}:{order_id}"
        else:
            key = None
…
            conn.execute("insert into t02r_ledger(trial, phase, call_id, order_id, amount, t, idem_key) values (%s,%s,%s,%s,%s,%s,%s) on conflict (idem_key) do nothing",
                         (A.trial, A.phase, call_id, str(order_id), amount_usd, time.time(), key))
```

**我们实测了** x86 服务器虚拟机上同一矩阵下的两种键：

| 幂等键 | 崩溃试验中重复扣款的次数 | 发生位置 |
|---|---|---|
| 无 | 560 次中 331 次 | 所有模式，见上表 |
| 线程与 `tool_call_id` | 560 次中 120 次 | 全部 120 次都在 `exit` 中，`sync` 和 `async` 下 400 次中 0 次 |
| 线程与订单 id | 140 次中 0 次 | 无，每个组合 5 次试验 |

`tool_call_id` 键只在 `exit` 模式下失效。因为没有检查点，重跑时再次调用了模型，而 `ChatOllama` 给新生成的调用分配了新的 id。一位维护者在 issue #9185 中建议使用 `tool_call_id` 作为键 {{issue 9185}}。只要包含该 id 的 AI 消息已经落盘到检查点中，这个键就能起作用，而 `sync` 和 `async` 在这里的每一次试验都满足该条件。在 Mac 的无模型图上，基于线程和节点名构造的键在 150 次试验中实现了 0 次重复。

对于图中的普通节点，任务命名空间扮演着相同角色。节点通过 `checkpoint_ns` 读取它，格式为 `<node>:<task id>`：

```listing
title: 在节点中读取任务命名空间
source: capture/lab/internals/03-checkpoint/crash.py
lang: python
---
        rec["ns"] = get_config()["configurable"]["checkpoint_ns"]
```

在运行时部分的崩溃测试里，每个被重跑的节点在 `sync` 和 `async` 下都拿到了与首次运行相同的命名空间。基于它构造的键原本可以跳过 `a` 的全部 98 次重复执行。在 `exit` 下，崩溃后没有可恢复的状态，因此这些 id 也会全部重新生成。

## 模型发出两次相同请求 {#s-durability-modes-and-a-crash-between-two-steps-a-model-that-asks-twice}

绑定到单次调用的键可以阻止已保存调用的重放，但挡不住模型主动发起第二次调用。[第 8.7 节](#s-a-failure-drill)的故障演练在 `SqliteSaver` 和 `durability="sync"` 下让 Qwen3 4B 对卡片扣款一次，并在工具内部杀掉进程：

```listing
title: 故障演练的崩溃用例，三次运行中的第一次
source: capture/lab/failure-drill-x86/drill-run1.log
lang: text
---
  symptom   the first process exited with -9 inside charge_card, the resume ran charge_card again: 4 charges
  state     after the resume: next [], 5 messages, charges ['start', 'start', 'resume', 'resume'], last 'Charged'
  fix       check runtime.tool_call_id against the charges before the charge, with durability sync
  after     exit -9, then the resume: 2 charge, next [], last 'Charged'
```

**我们实测了**三次（在 x86 服务器虚拟机上）。在 3 次运行中的全部 3 次里，模型都在第一条回复中就针对这一笔扣款发出了两次 `charge_card` 调用。没有键时，三次运行分别扣款 4 次、4 次和 3 次。加上 `tool_call_id` 键后，三次运行分别扣款 2 次、2 次和 2 次。该键拦住了已保存调用的每一次重放，却放行了模型自己发起的第二次调用。

在前面的智能体矩阵中，系统提示词明确要求只调用一次工具。那里模型在 1,290 次试验中的全部 1,290 次里都恰好只请求了一次调用。提示词可以降低重复率，但副作用本身仍然必须做检查。

因此，请按副作用的业务含义来构造键。使用订单 id 或副作用所修改业务记录的 id，并把线程 id 排除在键之外。同一个订单即使出现在第二个线程里，也必须生成同一个键。在执行副作用前先按该键查询自己的记录，若已存在则直接返回已保存的结果。调用外部服务时，把该键随请求一起发出，由服务端拒绝带有相同键的重复请求。

崩溃场景下的 `AsyncSqliteSaver`、`AsyncPostgresSaver` 以及 Agent Server 将在下一版补充，见[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)。

```takeaways
- 无论使用 `sync` 还是 `async`，都要预期崩溃前刚刚返回的节点或工具会重新执行。
- `sync` 只保护步骤边界，且只能在配有检查点器时传入。
- 按业务记录（例如订单 id）为每个副作用构造幂等键，并排除线程 id。
- 仅用 `checkpoint_ns` 或 `tool_call_id` 识别被重放的调用，切勿指望它们拦住重复请求。
- 执行副作用前先查自己的记录，因为模型可能对同一笔扣款发起两次请求。
- 崩溃后不要把空的 `next` 当成运行已完成。
- 在自己的存储里记录每次运行的开始和结束，并恢复所有尚未结束的运行。
```

Sources: capture/s_persist.py, capture/out/31-durability.txt; capture/lab/internals/03-checkpoint/crash.py, capture/lab/internals/03-checkpoint/crash.txt, capture/lab/internals/03-checkpoint/crash.json, capture/lab/internals/03-checkpoint/taskns.txt, capture/lab/internals/03-checkpoint/taskns.json; capture/lab/summary/crash-resume-x86.json, capture/lab/T02-crash-resume-x86/01-agent-matrix.jsonl, capture/lab/T02-crash-resume-x86/02-agent-matrix-rep5-19.jsonl, capture/lab/T02-crash-resume-x86/09-summary-table.txt, capture/lab/T02-crash-resume-x86/10-summary.txt, capture/lab/T02-crash-resume-x86/t02r_child.py, capture/lab/T02-crash-resume-x86/t02r_drive.py; capture/lab/summary/failure-drill-x86.json, capture/lab/failure-drill-x86/drill-run1.log, capture/lab/failure-drill-x86/drill-run2.log, capture/lab/failure-drill-x86/drill-run3.log, capture/lab/failure-drill-x86/drill_real.py; capture/lab/summary/crash-resume-mac.json, capture/lab/summary/crash-next-mac.json, capture/lab/T02-crash-resume-mac/01-graph-matrix.jsonl, capture/lab/T02-crash-resume-mac/03-graph-idempotent.jsonl, capture/lab/T02-crash-resume-mac/t02_child.py; libs/langgraph/langgraph/pregel/main.py, libs/langgraph/langgraph/pregel/_loop.py, and libs/langgraph/langgraph/types.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/checkpointers, oss/python/langgraph/fault-tolerance, langsmith/agent-server); GitHub issues langchain-ai/langgraph#9267, #8039, #9185.
