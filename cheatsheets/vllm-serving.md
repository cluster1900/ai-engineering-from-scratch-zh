---
id: vllm-serving
title: LLM Serving with vLLM
code: LV
subtitle: 安装、启动、定容、调优并调试一台 vLLM 0.31.0 服务器。包含旗标、默认值、指标与已知故障。
hue: 210
sources: manuals/vllm-101
source_hash: c5e8d324d6b0c26b
---

## 服务栈
type: architecture
from: manuals/vllm-101/sections/8-1-why-vllm-runs-three-kinds-of-process.md, manuals/vllm-101/sections/8-3-how-the-block-pool-manages-kv-memory.md, manuals/vllm-101/sections/1-1-install-vllm-and-serve-your-first-model.md, manuals/vllm-101/sections/1-2-check-that-the-server-is-healthy.md

```arch
node | client | 1,1 | Client | curl or OpenAI SDK | client
node | api | 2,1 | API server | HTTP and tokenizer | process
node | engine | 3,1 | Engine core | scheduler | process
node | gpu | 4,1 | GPU worker | weights and forward pass | gpu
node | kv | 3,2 | KV block pool | 16-token blocks | store
node | metrics | 2,2 | Metrics | /metrics endpoint | store
edge | client | api | HTTP
edge | api | engine | requests
edge | engine | gpu | one step
edge | engine | kv | allocate
edge | api | metrics | read
```

## 一次请求
type: flow
from: manuals/vllm-101/sections/8-2-why-one-token-budget-replaces-a-prefill-phase.md

1. **预算**：每一步的 token 预算由 `--max-num-batched-tokens` 决定。
2. **运行中的请求**：每条请求按需拿走 token，直到用完预算。
3. **等待中的请求**：只要预算和显存还有余量就会被准入，受 `--max-num-seqs` 限制。
4. **显存占满**：停掉一条运行中的请求，稍后再重新计算。

## 启动服务器
type: annotated-code
lang: bash
from: manuals/vllm-101/sections/1-1-install-vllm-and-serve-your-first-model.md, manuals/vllm-101/sections/1-2-check-that-the-server-is-healthy.md

```bash
uv venv --python 3.12 --seed                       # clean Python 3.12 environment
source .venv/bin/activate                          # use it in this shell
uv pip install vllm==0.31.0 --torch-backend=auto   # pinned install
vllm serve Qwen/Qwen3-0.6B --reasoning-parser qwen3 2>&1 | tee server.log  # start and keep a log
curl http://localhost:8000/v1/models               # run in a second terminal
```

## 常用任务
type: task-table
from: manuals/vllm-101/sections/1-1-install-vllm-and-serve-your-first-model.md, manuals/vllm-101/sections/1-2-check-that-the-server-is-healthy.md

| 任务 | 代码 |
|---|---|
| 安装 vLLM 0.31.0 | `uv pip install vllm==0.31.0 --torch-backend=auto` |
| 带推理文本解析器启动服务器 | `vllm serve Qwen/Qwen3-0.6B --reasoning-parser qwen3` |
| 检查健康路由 | `curl -i http://localhost:8000/health` |
| 列出模型名称 | `curl http://localhost:8000/v1/models` |
| 为单条请求关闭思考模式 | `"chat_template_kwargs": {"enable_thinking": false}` |

## 常用命令
type: command-table
from: manuals/vllm-101/sections/1-1-install-vllm-and-serve-your-first-model.md

| 命令 | 作用 |
|---|---|
| `vllm --version` | 打印已安装版本。必须显示 `0.31.0`。 |
| `docker logs` | 读取运行服务器的容器日志。 |
| `nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv` | 打印 GPU 型号、显存与驱动版本。 |

## 默认值
type: defaults
from: manuals/vllm-101/sections/r-1-flags-and-defaults.md

| 设置 | 默认值 | 说明 |
|---|---|---|
| `--host` | 所有网络接口 | 本地测试请设为 `127.0.0.1` |
| `--port` | 8000 | 服务器的 HTTP 端口 |
| `--gpu-memory-utilization` | 0.92 | 单个实例占用的 GPU 总显存比例 |
| `--max-num-batched-tokens` | 2048 | 显存小于 70 GiB 时为 2048；70 GiB 及以上为 8192 |
| `--max-num-seqs` | 256 | 显存小于 70 GiB 时为 256；70 GiB 及以上为 1024 |
| `--block-size` | 16 | 单个 KV block 中的 token 数 |
| `--kv-cache-dtype` | `auto` | 保持模型数据类型。`fp8` 可把每 token 字节数减半 |
| `-O0` 到 `-O3` | `-O2` | 编译与 CUDA graph 等级 |

## 关键概念
type: concepts
from: manuals/vllm-101/sections/8-3-how-the-block-pool-manages-kv-memory.md, manuals/vllm-101/sections/8-2-why-one-token-budget-replaces-a-prefill-phase.md

- **Prefix hash（前缀哈希）**：对当前 block 与前一 block 联合做哈希，从而用一个哈希值唯一标识整段前缀。
- **Preemption（抢占）**：vLLM 暂停一条请求以释放其 block，并在稍后重新计算它。

## 故障排查
type: troubleshooting
from: manuals/vllm-101/sections/7-1-troubleshoot-by-symptom.md

| 症状 | 原因 | 修复 |
|---|---|---|
| 启动时因 KV cache 与最大长度报错停止 | 一条达到 `--max-model-len` 的请求所需 KV cache 超过剩余显存 | 将 `--max-model-len` 设为你的最长请求长度 |
| 启动时因缺少 `nvcc` 报错停止 | FlashInfer 首次启动需要编译，而主机未安装 CUDA toolkit | 安装 CUDA toolkit、设置 `CUDA_HOME` 后重启 |
| 启用 FP8 KV cache 后服务器崩溃 | FP8 缓存选择了 FlashInfer，但它在此环境无法编译 | 添加 `--attention-backend TRITON_ATTN` |
| 回答开头带有一大段思考文本 | 运行了推理模型但未配置解析器 | 启动时加上 `--reasoning-parser qwen3` |
| HTTP 400 提示超过最大上下文长度 | prompt token 数加上 `max_tokens` 超过了 `--max-model-len` | 发送更短的 prompt 或调小 `max_tokens` |
| 第二次基准测试明显更快 | 固定随机种子重复了 prompt，被 prefix cache 命中 | 重置 prefix cache 并更换新种子 |

## 术语
type: glossary
from: manuals/vllm-101/sections/8-1-why-vllm-runs-three-kinds-of-process.md, manuals/vllm-101/sections/8-3-how-the-block-pool-manages-kv-memory.md, manuals/vllm-101/sections/8-2-why-one-token-budget-replaces-a-prefill-phase.md

- **API server**：处理 HTTP、分词并流式返回回答的进程。
- **Engine core**：运行调度器与 KV cache 管理器的进程。
- **Block**：KV cache 中固定为 16 个 token 的分配单元。
- **Preemption**：停掉一条运行中的请求以释放其 block，随后再重新计算。

## 问题
type: qa
from: manuals/vllm-101/sections/1-2-check-that-the-server-is-healthy.md, manuals/vllm-101/sections/1-1-install-vllm-and-serve-your-first-model.md, manuals/vllm-101/sections/8-2-why-one-token-budget-replaces-a-prefill-phase.md, manuals/vllm-101/sections/8-3-how-the-block-pool-manages-kv-memory.md

- **`/health` 返回 200 能证明请求一定能跑通吗？** 不能。该路由不会生成任何 token。
- **为什么回答为空且 `finish_reason` 是 `length`？** 思考过程用光了全部 `max_tokens`。调大 `max_tokens` 或关闭思考模式。
- **为什么调度器优先服务 decode？** 每条运行中的请求先从预算里拿走所需 token，从而让流式输出保持顺畅。
- **为什么不按请求提前预留 block？** 这样不会把显存白白留给请求根本达不到的长度。

## 提示
type: tips
from: manuals/vllm-101/sections/1-1-install-vllm-and-serve-your-first-model.md, manuals/vllm-101/sections/1-2-check-that-the-server-is-healthy.md, manuals/vllm-101/sections/7-1-troubleshoot-by-symptom.md

- 用 `tee server.log` 留存日志，每次启动都查看启动输出行。
- 走 pip 安装路径时，首次启动前先装好 CUDA toolkit。
- 用 `/health` 路由做存活探针，用一条真实请求做就绪探针。
- 改动任何旗标之前，先对照症状排查一节。
