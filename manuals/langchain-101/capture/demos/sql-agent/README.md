# 基于本地 SQLite 数据库的 SQL 智能体

这是一个基于 `create_agent` 的智能体，用于回答关于一家小面包店订单簿的问题。查询经由只读连接执行，而修改数据只能通过一个需经人工事先批准的工具完成。

## 数据库

`sql_agent.py` 每次运行都会在临时目录中新建数据库，包含四张表：`customers`、`products`、`orders` 与 `order_items`。店名与商品名称均为原创编写，订单数据由 `random.Random(2026)` 生成，因此每次运行得到的数据行完全相同。脚本会打印 SQL 导出的 SHA-256 摘要前 16 位十六进制字符，便于比对两次运行。整个过程无需下载任何文件。

## 设计说明

- 工具通过 `ToolRuntime` 从由 `context_schema=Shop` 约束类型的 `context` 中获取数据库路径，模型永远看不到该路径。
- `describe_database` 在一次调用中返回每张表的行数、字段和外键信息。
- `run_select` 先用 `guard` 校验 SQL，再在以 `mode=ro` 打开、启用 `PRAGMA query_only = ON` 并配置了仅允许读操作授权器的连接上执行查询。它最多以 JSON 形式返回 25 行，并在发生截断时作出提示。
- `guard` 只放行单条 `SELECT` 或 `WITH` 语句，拒绝注释、第二条语句以及字符串字面量之外的写入关键字。除非是 `replace()` 函数，否则 `REPLACE` 会被视为写入操作。当查询末尾没有 `LIMIT n`、`LIMIT n, m` 或 `LIMIT n OFFSET m` 时，会自动补上 `LIMIT 26`。
- `request_change` 在 `per_call` 模式的 `HumanInTheLoopMiddleware` 控制下运行。脚本化的审核器仅批准对 `products` 表的 `INSERT` 操作，拒绝其他一切修改。
- 运行智能体之前，脚本会先把一组固定用例送过 `guard` 和只读连接，并打印每条用例的结果。

## 文件

- `sql_agent.py`：数据库构建、工具定义、守卫用例、审核器与五个问题。
- `run.sh`：用每个模型各运行一次该智能体，每次都使用全新的临时目录。

## 运行方式

```bash
./run.sh
```

`run.sh` 使用 `capture/.venv`（见 `capture/README.md`）以及监听在 `127.0.0.1:11434` 的 Ollama，默认模型为 `qwen3:4b-instruct-2507-q4_K_M` 和 `qwen3:8b`。设置 `MODELS` 环境变量可运行其他模型。

录制运行位于 `capture/lab/sql-agent/`：`run-4b.log` 与 `run-8b.log` 保存完整日志，对应的 `.jsonl` 文件记录守卫用例以及每个问题的一行 JSON。
