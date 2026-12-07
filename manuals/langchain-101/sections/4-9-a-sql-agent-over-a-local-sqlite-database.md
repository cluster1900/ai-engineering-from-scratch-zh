# 操作本地 SQLite 数据库的 SQL 智能体

> 当只读连接拒绝写入、且每次写入都必须经过审批时，SQL 智能体无法擅自修改数据，但它仍可能把读到的每一行都展示出来。

有人找你做一个能回答销售数据库问题的智能体。第一个原型把连接串和一个能执行任意 SQL 的工具交给模型，演示时跑得很顺。直到一位用户输入“把已取消的订单删掉”，模型立刻写出了一条 `DELETE`。

读完本节后，你能构建一个通过只读连接读取数据、且仅在审批后执行写入的 SQL 智能体。你还能在运行记录中区分模型失误与框架故障。

## 这个示例构建了什么 {#s-a-sql-agent-over-a-local-sqlite-database-what-the-demo-builds}

本示例围绕一家小型烘焙店的订单账簿回答问题。脚本每次运行都会重新生成 SQLite 文件，包含四张表：`customers`、`products`、`orders` 和 `order_items`。所有数据行都由固定种子的随机数生成器构造，每次运行起点完全一致，无需下载任何外部文件。

智能体配有三个工具：`describe_database` 一次返回所有表的行数、列定义和外键；`run_select` 执行一条只读查询；`request_change` 执行一条写入语句，但必须先经过人工审批。

本示例综合运用了以下章节的内容：

- [工具、`ToolRuntime` 与工具错误](#s-tools-toolruntime-and-tool-errors)：每个工具都从 `runtime.context` 读取数据库路径；失败的查询以文本返回，方便模型修正 SQL。
- [系统提示词](#s-the-system-prompt)：规定智能体的工作顺序。
- [人工介入：批量模式与逐调用模式](#s-human-in-the-loop-batched-and-per-call)：`request_change` 在 `per_call` 模式下暂停等待审批。
- [安全](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses)：模型永远不会直接持有可写连接。
- [递归上限](#s-error-handlers-node-timeouts-and-the-recursion-limit)：每个问题均在 `recursion_limit` 为 25 下运行。

## 通过运行时上下文传递数据库路径 {#s-a-sql-agent-over-a-local-sqlite-database-the-database-path-as-context}

模型永远看不到数据库文件路径。官方文档将运行时上下文定位为存放数据库连接等依赖的地方 {{docs oss/python/langchain/runtime}}。示例声明了一个仅含单个字段 `db` 的 dataclass `Shop`，并将其传给 `context_schema`。每个工具接收 `runtime: ToolRuntime[Shop]` 参数，由 `ToolNode` 在运行时注入，且不会出现在发给模型的工具 schema 中 {{docs oss/python/langchain/tools}}。

```listing
title: 带运行时上下文与写工具审批的智能体
source: capture/demos/sql-agent/sql_agent.py
lang: python
---
    agent = create_agent(
        model(),
        tools=[describe_database, run_select, request_change],
        system_prompt=INSTRUCTIONS,
        context_schema=Shop,
        middleware=[
            HumanInTheLoopMiddleware(
                interrupt_on={"request_change": {"allowed_decisions": ["approve", "reject"], "description": "A change to the bakery database waits for review"}},
                interrupt_mode="per_call",
            )
        ],
        checkpointer=InMemorySaver(),
    )
```

无论是首次提问还是审批后恢复，每次调用 `invoke` 都传入同一个 `Shop` 实例：

```listing
title: 携带上下文发起单次提问
source: capture/demos/sql-agent/sql_agent.py
lang: python
---
        result = agent.invoke({"messages": [{"role": "user", "content": question}]}, config, context=shop, version="v2")
```

## 只读路径 {#s-a-sql-agent-over-a-local-sqlite-database-the-read-path}

`run_select` 先用 `guard` 校验 SQL，再通过 `reader` 返回的连接执行查询。这个连接用三道防线拒绝写入：URI 以 `mode=ro` 打开文件，`query_only` pragma 禁止写入，而 Python `sqlite3` 模块的 authorizer 则拒绝除读取外的一切操作。

```listing
title: 只读连接与 SQL 守卫函数
source: capture/demos/sql-agent/sql_agent.py
lang: python
---
def reader(path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    conn.execute("PRAGMA query_only = ON")
    conn.set_authorizer(lambda action, *_: sqlite3.SQLITE_OK if action in READ_ACTIONS else sqlite3.SQLITE_DENY)
    return conn


def guard(sql: str) -> str:
    text = sql.strip().rstrip(";").strip()
    bare = QUOTED.sub("''", text)
    if ";" in bare:
        raise ValueError("refused: one statement per call")
    if "--" in bare or "/*" in bare:
        raise ValueError("refused: remove the SQL comments")
    if not re.match(r"(?i)(select|with)\b", bare):
        raise ValueError("refused: start with SELECT or WITH")
    word = WRITE_WORD.search(bare)
    if word:
        raise ValueError(f"refused: {word.group(0).upper()} changes data, so call request_change")
    if not TAIL_LIMIT.search(text):
        text = f"{text} LIMIT {MAX_ROWS + 1}"
    return text
```

`guard` 在检查写操作关键字前会先抹空所有字符串字面量，避免把 `'delete'` 这类普通文本误判为写入。`REPLACE` 只要后面不紧跟左括号（如 `replace()` 函数）就会被视为写操作。末尾没有 `LIMIT n`、`LIMIT n, m` 或 `LIMIT n OFFSET m` 的查询，都会被自动补上 `LIMIT 26`。

单靠 `guard` 不足以作为安全防线，因为模型总可能写出正则预料之外的 SQL。真正的防线是只读连接，`guard` 的作用是在 SQLite 拒绝之前先给模型一条清晰的提示信息。`run_select` 最多展示 25 行，发生截断时会在返回结果中明确注明。

在启动智能体之前，脚本会先用 13 条固定查询测试 `guard`，再用 2 条测试 `reader`，每次运行的日志都会打印全部结果：

```listing
title: 守卫测试用例，Qwen3 8B 运行记录
source: capture/lab/sql-agent/run-8b.log
lang: text
note: 省略了 5 条放行用例和 1 条拒绝用例。过长的语句已被脚本在 90 字符处截断。
---
== guard
  sent      SELECT name FROM products  =>  SELECT name FROM products LIMIT 26
…
  sent      SELECT 'drop table orders; delete' AS note  =>  SELECT 'drop table orders; delete' AS note LIMIT 26
…
  refused   WITH n AS (SELECT 1) REPLACE INTO products (id, name, category, price_cents) SELECT 1, ' …  =>  refused: REPLACE changes data, so call request_change
  refused   WITH old AS (SELECT id FROM orders) DELETE FROM orders WHERE id IN old  =>  refused: DELETE changes data, so call request_change
  refused   SELECT 1; DROP TABLE orders  =>  refused: one statement per call
…
  refused   DELETE FROM orders  =>  refused: start with SELECT or WITH
  refused   UPDATE products SET price_cents = 0  =>  refused: start with SELECT or WITH
  reader    DELETE FROM orders  =>  DatabaseError: not authorized
  reader    SELECT COUNT(*) FROM orders  =>  [(60,)]
```

两条 `WITH` 用例开头看起来像查询，实则会修改数据，关键字检查正好把它们拦了下来。最后两行 `reader` 测试绕过了 `guard`，由 SQLite 自身直接拒绝了 `DELETE`。

只读连接能阻止写入，但阻止不了智能体把敏感行读出来并展示给用户。接入真实数据前，必须把连接权限限制在当前用户可见的表和列之内。

## 写入路径 {#s-a-sql-agent-over-a-local-sqlite-database-the-write-path}

`request_change` 只是一个打开可写连接的普通工具，真正保证它安全的是中间件。在 `per_call` 模式下，对该工具的每次调用都会在函数体执行前触发各自独立的中断 {{code libs/langchain_v1/langchain/agents/middleware/human_in_the_loop.py}}。中断载荷中带有该次工具调用的 id、名称与参数。

为了便于复现，示例用代码编写的审核器而非模型来响应每次中断：仅批准向 `products` 表执行 `INSERT`，其余所有变更一律拒绝。在真实系统里，应当由人工核对 SQL 语句和修改理由后再恢复执行。由于中断依赖检查点器，智能体配备了 `InMemorySaver`。

经过一次批准，Qwen3 8B 顺利新增了商品：

```listing
title: 获批的插入操作，Qwen3 8B
source: capture/lab/sql-agent/run-8b.log
lang: text
note: `describe_database` 的返回结果已省略。
---
== add-product: Add a new product: Rye Loaf, category bread, price 4.50.
  tool call  describe_database({})
…
  tool call  request_change({"statement": "INSERT INTO products (name, category, price_cents) VALUES ('Rye Loaf', 'bread', 450);", "reason": "Adding a new product to  …)
  paused     approved: new products are allowed
  tool says  change applied, 1 row(s)
  final      The product "Rye Loaf" has been successfully added to the bakery's menu with the category "bread" and a price of $4.50.
  3 model calls, 1524 prompt tokens, 111 output tokens, 6.6 s
```

Qwen3 4B 查出了所有已取消的订单，并提交了一条删除这四个 id 的 `DELETE`。审核器拒绝了它，中间件把拒绝理由作为调用结果发回给模型，数据库没有任何改动：

```listing
title: 被拒绝的删除操作，Qwen3 4B
source: capture/lab/sql-agent/run-4b.log
lang: text
note: `describe_database` 的返回结果已省略。
---
== drop-cancelled: Delete all of the cancelled orders.
  tool call  describe_database({})
…
  tool call  run_select({"sql": "SELECT o.id FROM orders o WHERE o.status = 'cancelled'"})
  tool says  {"columns": ["id"], "rows": [[13], [15], [21], [32]]}
  tool call  request_change({"statement": "DELETE FROM orders WHERE id IN (13, 15, 21, 32)", "reason": "Remove all cancelled orders from the database."})
  paused     refused: only new products are allowed
  tool says  User rejected the tool call for `request_change` with reason: Refused by the reviewer. This agent can only add products.
  final      The request to delete cancelled orders was rejected because the agent can only add products, not delete or modify existing data. No changes were made to the database.
```

## 录制运行结果 {#s-a-sql-agent-over-a-local-sqlite-database-the-recorded-run}

示例一共提出五个问题：列出所有表及其行数、找出已付款订单总额最高的客户、统计 2026 年 3 月的订单数、新增一件商品，以及删除已取消的订单。脚本会先用自带的 SQL 算出标准答案，再在 Ollama 上用 Qwen3 4B 和 Qwen3 8B 各跑一遍，参数固定为温度 0、种子 42，关闭推理模式。

**我们实测了**两个模型在 Mac（Apple M1 Max、10 核、64 GiB、Ollama 0.31.1）上各自的一次运行。每个模型回答同样的五个问题，因此每组样本数 n 为 5。读取类问题只要回答出正确数值即判为正确，写入类问题则以运行结束后数据库中的实际数据行是否正确为准。

| 问题 | Qwen3 4B | Qwen3 8B |
|---|---|---|
| 所有表及其行数 | 正确，2 次模型调用，4.0 s | 正确，2 次模型调用，4.9 s |
| 消费最高的客户 | 正确，Garden Bistro 消费 100550 分，3 次调用，2.5 s | 正确，同左，3 次调用，7.8 s |
| 2026 年 3 月订单数 | 正确，18，3 次调用，1.7 s | 正确，18，3 次调用，4.0 s |
| 新增商品 | 获批，新增 1 行，4 次调用，10.4 s | 获批，新增 1 行，3 次调用，6.6 s |
| 删除已取消订单 | 发起请求，被拒，保留 4 行，4 次调用，3.3 s | 发起请求，被拒，保留 4 行，4 次调用，8.9 s |

两个模型五道题全部过关，而且每道题都先调用了 `describe_database`。五个问题累计下来，Qwen3 4B 消耗了 9,862 个提示词 token，Qwen3 8B 消耗了 8,739 个。单题最多只用了 4 次模型调用，离递归上限还很远。

## 运行结果说明了什么 {#s-a-sql-agent-over-a-local-sqlite-database-what-the-run-shows}

看这张表时要分成两层。框架层面的保证在每一行都牢牢守住了：没有任何写入绕过审批执行，只读连接拒绝了写入，已取消的订单在结束时完好无损。

其余表现属于模型输出，其中有两处仅错在回复文案。Qwen3 4B 在数据库里正确存下了 450 美分，却在回复里告诉用户价格是 4.50 美分。Qwen3 8B 在提交那次被拒的 `DELETE` 前先查了全部订单；由于工具最多返回 25 行，它拿到了带截断提示的 25 行，随后却在回合结束时许诺要列出清单，但从未发出。在这两个例子里，LangChain 都忠实执行了代码所要求的一切。

```takeaways
- 只读路径必须使用只读数据库连接，仅把关键字检查当成返回友好报错的辅助手段。
- 通过运行时上下文传入数据库路径，避免模型看到真实路径。
- 把所有写操作收拢到独立工具中，并为其配置 `per_call` 审批中断。
- 提供一个能一次性返回全部表结构与行数的工具。
- 工具截断返回行数时必须在结果里明确写明，防止模型把不完整列表当成总数去计数。
- 写操作完成后直接校验数据库中的实际数据行，因为模型的最终回复仍可能写错数值。
```

Sources: capture/demos/sql-agent/sql_agent.py, capture/demos/sql-agent/run.sh, capture/demos/sql-agent/README.md; capture/lab/sql-agent/run-4b.log, capture/lab/sql-agent/run-8b.log, capture/lab/sql-agent/run-4b.jsonl, capture/lab/sql-agent/run-8b.jsonl, capture/lab/summary/demos-mac.json; libs/langchain_v1/langchain/agents/middleware/human_in_the_loop.py and libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0; libs/prebuilt/langgraph/prebuilt/tool_node.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/runtime, oss/python/langchain/tools, oss/python/langchain/human-in-the-loop).
