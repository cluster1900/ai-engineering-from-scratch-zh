# 带子智能体与文件工具的深度智能体

这是一个运行在本地模型上的 `create_deep_agent` 智能体。它用待办清单做规划，在虚拟文件系统中写入文件，把文件交给 `editor` 子智能体审校，最后汇报定稿文本。回调处理器会记录主智能体和子智能体每次模型调用的 token 数。

这段代码为我们原创编写。Deep Agents 课程仓库没有开源许可证，因此这里没有复制其中的任何内容。

## 使用的组件

- `deepagents` 0.7.38，搭配 `ChatOllama` 与 `qwen3:8b`，参数为 temperature 0、seed 42、关闭思考模式（reasoning off）、`num_ctx=16384`。
- 一个名为 `editor` 的子智能体，以 `SubAgent` 字典传入，自带独立系统提示词并使用同一模型。
- `TodoListMiddleware`，0.7 版本的 `create_deep_agent` 默认不包含它。
- 默认后端（因此文件保存在状态的 `files` 通道中）与 `InMemorySaver`。
- 一个回调处理器，读取每次模型调用的 `usage_metadata` 与 `lc_agent_name` 元数据。

## 文件

- `deep_agent.py`：智能体定义、任务内容与 token 统计回调。
- `run.sh`：执行一次完整运行。

## 运行方式

```bash
./run.sh
```

`run.sh` 使用 `capture/.venv` 和监听在 `127.0.0.1:11434` 上运行 `qwen3:8b` 的 Ollama。录制运行保存在 `capture/lab/deep-agent/` 中：`run.log` 记录日志，`run.jsonl` 为整次运行记录一行，并为每次模型调用各记录一行。
