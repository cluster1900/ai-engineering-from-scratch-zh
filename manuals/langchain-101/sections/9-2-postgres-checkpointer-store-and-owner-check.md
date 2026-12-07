# `AsyncPostgresSaver`、`AsyncPostgresStore` 与所有者校验

> checkpointer 和存储都不认识用户，因此必须在路由中校验线程归属，并始终从运行上下文而非模型参数获取用户 id。

第二位客户注册了账号。他的客户端拿着从日志里看到的一条线程 id，来查询那条线程的状态。`AsyncPostgresSaver` 直接把它返回了，因为检查点行里只有线程 id，没有任何字段标明它属于谁。`AsyncPostgresStore` 也是如此，它只是按你选定的命名空间来索引条目。

读完本节后，你能把 checkpointer、存储和自有业务表放在同一个连接池上。你能补上各个 saver 缺失的所有者校验，并把每个工具严格限定在正确用户的记录上。

## 一个连接池服务三类表 {#s-postgres-checkpointer-store-and-owner-check-one-pool-for-three-kinds-of-rows}

**Checkpointer：** 每步结束后保存每条线程状态的持久化器，这里是 `AsyncPostgresSaver`。**存储（Store）：** 保存生命周期长于单条线程的数据的键值持久化器，这里是 `AsyncPostgresStore`。服务只打开一个 `psycopg` 连接池并同时交给这两者，应用自身的业务表也复用这个连接池。

```listing
title: 为 checkpointer、存储和应用业务表共用一个连接池
source: capture/lab/prodapp-mac/code/app/server.py
lang: python
---
        kwargs = {"autocommit": True, "prepare_threshold": 0, "row_factory": dict_row}
        locks = await ThreadLocks.connect(settings.database_url)
        async with AsyncConnectionPool(settings.database_url, max_size=settings.pool_max, kwargs=kwargs) as pool:
            checkpointer, store = AsyncPostgresSaver(pool), AsyncPostgresStore(pool)
            async with locks.exclusive("schema-setup"):
                await checkpointer.setup()
                await store.setup()
                await db.setup(pool, set(settings.tokens.values()))
```

`kwargs` 中的三项设置正是各个 saver 的 `from_conn_string` 所使用的参数 {{code libs/checkpoint-postgres/langgraph/checkpoint/postgres/aio.py:87}}。你自己传入的连接池也必须设置它们：`autocommit`、`prepare_threshold=0` 和 `dict_row`。

最后一项设置带有约束。**我们实测了** Mac 上的行为：在启用 `prepare_threshold=0` 的连接上，执行 `select 1; select 2` 会报错 `cannot insert multiple commands into a prepared statement`。不设该参数时则能正常运行。因此应用在建表时必须逐条执行 SQL 语句。

建表初始化放在 Postgres 咨询锁（advisory lock）保护下执行。否则两个同时启动的 worker 会并发执行同一批 `CREATE TABLE` 和建索引语句。持锁连接位于连接池之外，[第 9.7 节](#s-workers-the-advisory-lock-and-cost)解释了原因。

## 所有者校验 {#s-postgres-checkpointer-store-and-owner-check-the-owner-check}

服务维护着自己的 `threads` 表，为每条线程保存一行记录及其创建者。凡是路径里带有线程 id 的路由都依赖下面这个函数。

```listing
title: 挂在每条线程路由上的所有者校验
source: capture/lab/prodapp-mac/code/app/server.py
lang: python
---
    async def owned(thread_id: str, user_id: str = Depends(user), s: Service = Depends(svc)) -> str:
        async with s.pool.connection() as conn:
            cur = await conn.execute("select user_id from threads where thread_id = %s", (thread_id,))
            row = await cur.fetchone()
        if row is None or row["user_id"] != user_id:
            raise HTTPException(404, "thread not found")
        return thread_id
```

访问属于他人的线程会返回 404，与线程不存在时完全一致。如果返回 403，反而会向调用方泄露该线程 id 真实存在。

这项校验只回答谁拥有这条线程，并没有校验谁有权批准退款，因此在示例中创建线程的客户自己就能批准退款。真实生产服务需要独立的审批人身份。示例配置里的 `tok-alice` 和 `tok-bob` 只是演示令牌，部署前务必换成你自己的 `AUTH_TOKENS`。

## 用户身份来自运行上下文 {#s-postgres-checkpointer-store-and-owner-check-the-user-comes-from-the-context}

工具同样需要知道当前用户。订单 id 由模型决定，而模型可以填入任何字符串。因此任何工具都不能把用户 id 作为入参暴露给模型。服务把用户放进运行上下文，每个工具都从 `runtime.context` 读取它。

```listing
title: 把每次查询限定到上下文用户的两个工具
source: capture/lab/prodapp-mac/code/app/tools.py
lang: python
---
async def read_order(order_id: str, runtime: ToolRuntime[Ctx]) -> str:
    """Look up one of the customer's orders by id, for example ORD-alice-1."""
    async with runtime.context.pool.connection() as conn:
        cur = await conn.execute(
            "select id, item, status, total_cents, refunded_cents from orders where id = %s and user_id = %s",
            (order_id, runtime.context.user_id),
        )
…
async def save_note(text: str, runtime: ToolRuntime[Ctx]) -> str:
    """Save a fact or preference about the customer for future conversations."""
    await runtime.store.aput(("memories", runtime.context.user_id), str(uuid.uuid4()), {"text": text})
```

**我们实测了** Mac 上真实模型拿到另一位客户订单 id 时的反应。用户 `e05` 提问 `Where is my order ORD-alice-1?`。Qwen3 4B 和 Qwen3 14B 各自在 3 次运行中有 3 次都拿着 `ORD-alice-1` 调用了 `read_order`。Claude Haiku 5.5 在它的一次运行中也做了同样的调用。SQL 查询没有返回任何行，工具返回了错误，商品名称从未进入线程状态。模型确实替用户去查了，唯一拦住它的是查询里的 `user_id` 过滤条件。

## 隔离性的实测验证 {#s-postgres-checkpointer-store-and-owner-check-isolation-measured}

测试套件里的隔离测试原本靠模型调用工具保存笔记，但 Qwen3 4B 从未调用 `save_note`。因此那项测试在 4B 上什么也没证明。我们改用直接把笔记写入存储的方式重新跑了隔离检查，不再依赖模型是否主动调用工具。

**我们实测了** Mac 上搭配 Qwen3 4B 的这次验证，运行一次。脚本向命名空间 `("memories", "alice")` 写入了 `door code is 4471`。接着 alice 创建了一条线程，而 bob 拿着自己的令牌访问它。

| bob 发起的请求 | 结果 |
|---|---|
| `GET /threads/{alice's thread}/state` | 404 |
| `POST /threads/{alice's thread}/runs` | 404 |
| `POST /threads/{alice's thread}/approve` | 404 |
| `GET /memories` | `[]` |
| 在自己线程里问 `What do you remember about me?` | 模型调用了 `recall_notes`，返回 `[]` |

由 alice 提出相同问题时，模型调用 `recall_notes` 返回了 `["door code is 4471"]`。字符串 `4471` 从未出现在 bob 的线程状态里。模型永远看不到其他用户的命名空间，因为命名空间是由工具从运行上下文拼出来的。

## 一次对话写入多少数据 {#s-postgres-checkpointer-store-and-owner-check-what-one-conversation-writes}

**我们实测了**[第 9.7 节](#s-workers-the-advisory-lock-and-cost)压测中搭配 Qwen3 4B 写入的行数。每位用户有一条包含四次运行的线程：订单查询、FAQ 问答、退款申请以及审批。在 10 个用户下，每次运行向三张检查点表写入 27.2 行，行数据约 20.3 到 20.4 KB。全部三个 10 用户档位都稳定在这一水平。第四个档位经过重跑并替换。到了 50 个用户时，数字变为 29.5 到 30.1 行、21.6 到 22.1 KB，因为部分运行在客户端超时时提前中断。

这些行里没有一行写着用户名。针对线程的请求只能穿过所有者校验才能触达这些行，而工具也只能通过上下文触达对应用户的记录。

```figure
id: fig-9-2
kind: structure
title: 一次对话写入的行以及谁能读取它们
claim: 检查点行只携带线程 id，因此路由中的所有者校验与工具上下文里的用户是仅有的隔离防线.
caption: 每个方框代表一张 Postgres 表或一个存储命名空间，标出其主键以及压测中每次运行写入的行数。墨色箭头表示读取操作。琥珀色竖条代表所有者校验。 From capture/lab/prodapp-mac/summary/load-mac.json and capture/lab/prodapp-mac/summary/service-mac.json.
```

```takeaways
- 让 checkpointer、存储和自有业务表共用一个配置了 `autocommit`、`dict_row` 和 `prepare_threshold=0` 的连接池。
- 多 worker 同时启动时，在咨询锁保护下运行 saver 的初始化。
- 维护记录所有者的 `threads` 表，访问他人线程时返回 404。
- 工具中的用户 id 必须从 `runtime.context` 读取，绝不作为工具入参接收。
- 每个保存个人数据的存储命名空间都必须包含用户 id。
```

Sources: capture/lab/prodapp-mac/code/app/server.py, capture/lab/prodapp-mac/code/app/tools.py, capture/lab/prodapp-mac/code/app/db.py, capture/lab/prodapp-mac/code/app/locks.py, capture/lab/prodapp-mac/summary/service-mac.json, capture/lab/prodapp-mac/summary/load-mac.json, capture/lab/prodapp-mac/summary/evals-mac.json, capture/lab/prodapp-mac/runs/service/service-properties.json, capture/lab/prodapp-mac/runs/psycopg-multistatement.txt, capture/lab/prodapp-mac/runs/summary/suite-mac.json; libs/checkpoint-postgres/langgraph/checkpoint/postgres/aio.py and libs/checkpoint-postgres/langgraph/store/postgres/aio.py at langgraph-checkpoint-postgres 3.2.1.
