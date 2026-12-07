# 支持记忆、审批且重启不丢状态的助手

这是一个基于 `create_agent` 的助手：它把对话存在 `SqliteSaver` 中，把关于用户的事实存在 `SqliteStore` 中，在发送邮件前请求人工确认，并在对话线程变长时自动做摘要。每一步都在新的 Python 进程中执行，因此每次恢复都是一次真实重启。

## 使用的组件

- 用 `SqliteSaver` 保存会话线程，用 `SqliteStore` 在 `("users", "reader-1", "memories")` 命名空间下保存长期记忆。
- 在 `send_email` 上启用 `interrupt_mode="per_call"` 的 `HumanInTheLoopMiddleware`，允许 `approve` 和 `reject` 两种决定。
- 配置 `SummarizationMiddleware`，参数为 `trigger=("messages", 10)` 与 `keep=("messages", 4)`。
- 使用 `context_schema`，确保用户 ID 始终由你的代码传入，绝不来自模型。
- 为 `send_email` 加上幂等键：取自 `ToolRuntime` 的 `tool_call_id`，作为 `outbox.sqlite` 中 `sent` 表的主键。该工具会把每次尝试记录到 `attempts` 表中。

## 运行步骤

`run.sh` 会在同一个工作目录里依次执行七个步骤：

1. 告诉助手两条事实，助手通过 `remember` 保存下来。
2. 让助手给经理发邮件，助手先调用 `recall`，再调用 `send_email`，随后运行停在审批中断处。
3. 在新进程中批准发送。邮件发出后，进程在保存该步骤之前用 SIGKILL 自行终止。
4. 在新进程中通过 `invoke(None)` 恢复运行。
5. 在新进程中再次批准。
6. 在同一线程上提出第三个问题。
7. 在一条新线程上询问用户的偏好。

随后脚本会打印发件箱中的行、检查点计数以及存储内容。

## 文件

- `assistant.py`：助手实现。命令行参数依次为步骤名、线程 ID，以及 `say`、`approve` 或 `resume`。
- `run.sh`：上述七个步骤。执行 `DURABILITY=sync ./run.sh` 会以 `durability="sync"` 模式运行。

## 运行方式

```bash
./run.sh
DURABILITY=sync ./run.sh
```

`run.sh` 使用 `capture/.venv`、监听在 `127.0.0.1:11434` 的 Ollama（模型为 `qwen3:4b-instruct-2507-q4_K_M`），并在最后用 `sqlite3` 打印结果。录制运行位于 `capture/lab/assistant/run.log` 和 `run-sync.log`，对应的 `.jsonl` 文件为每个完成的步骤记录一行 JSON。被强杀的那一步不会写入任何行。
