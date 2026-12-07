# 故障演练

一个脚本用真实模型复现第 2 至第 7 部分中的七类故障，并为每个故障打印症状、状态、修复方法、修复后的结果以及耗时。

模型采用本地 Ollama 上的 Qwen3 4B（`qwen3:4b-instruct-2507-q4_K_M`），参数为 temperature 0、seed 42。重试场景会在 Ollama 前面启动一个位于 `127.0.0.1` 的中继服务，丢弃所有连接。有两个场景会启动子进程：崩溃场景用 SIGKILL 杀死子进程，追踪场景则把 `LANGSMITH_ENDPOINT` 指向一个无人监听的端口。没有任何请求会离开本机。

## 七个故障场景

1. 重试层叠加：`ChatOpenAI` 访问 Ollama 的 `/v1` 路径并叠加 `ModelRetryMiddleware`，经过一个丢弃所有连接的中继。
2. 副作用执行与检查点写入之间发生崩溃：使用 `SqliteSaver`，随后在新进程中恢复。
3. 批量审批模式下的审批被跳过：一个中间件直接跳转到 `tools` 节点。
4. 同时带工具和 `ToolStrategy` 的运行结束时未返回结构化响应。
5. 追踪端点宕机不可达。
6. 两个工具重名。
7. 模型无限循环调用工具，直至触发递归上限。

## 文件

- `drill.py`：七个演练场景。`crash-child` 和 `trace-child` 是它启动的子进程入口。
- `real.py`：面向 Ollama 的 `ChatOllama` 和 `ChatOpenAI` 模型工厂、中继服务，以及空闲端口辅助函数。
- `run.sh`：连续运行三次。

## 运行方式

```bash
./run.sh
```

`run.sh` 使用 `capture/.venv`，需要本地 `127.0.0.1:11434` 运行着已拉取该模型的 Ollama。录制运行位于 `capture/lab/failure-drill-x86/drill-run1.log` 至 `drill-run3.log`，每个 `drill-run<n>.jsonl` 中每个场景占一行 JSON。这些运行录制在 x86 服务器虚拟机的 CPU 上。
