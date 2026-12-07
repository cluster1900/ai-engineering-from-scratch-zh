---
slug: vllm-vs-ollama
type: comparison
title: "vLLM vs Ollama：并发能力与选型指南"
description: "Ollama 一条命令即可在本机运行开源模型，vLLM 擅长在 GPU 上为多用户并发提供模型服务。含对比表、选型时机与命令示例。"
phrase: "vllm vs ollama"
searches: 1300
difficulty: 5
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-23"
updated: 2026-12-04
lessons:
  - phases/17-infrastructure-and-production/04-vllm-serving-internals
  - phases/17-infrastructure-and-production/28-self-hosted-serving-selection
  - phases/17-infrastructure-and-production/09-production-quantization
  - phases/17-infrastructure-and-production/08-inference-metrics-goodput
  - phases/17-infrastructure-and-production/22-load-testing-llm-apis
sources:
  - https://docs.vllm.ai/en/latest/
  - https://docs.vllm.ai/en/latest/getting_started/quickstart/
  - https://docs.ollama.com/
  - https://docs.ollama.com/quickstart
  - https://docs.ollama.com/faq
  - https://docs.ollama.com/context-length
  - https://docs.ollama.com/api/openai-compatibility
  - https://docs.ollama.com/import
  - https://docs.ollama.com/gpu
faq:
  - q: "vLLM 比 Ollama 更快吗？"
    a: "取决于并发负载，没有唯一的标准答案。vLLM 专为高并发请求设计：它能持续合批（Continuous Batching）处理新到达的请求，并以分页方式管理注意力显存。如果只是单人在单机上使用，两者差距小得多。请务必在你自己的硬件和预期并发度下对两者做基准测试。"
  - q: "Ollama 能用于生产环境吗？"
    a: "Ollama 确实可以处理多条并发请求：2026 年 12 月 4 日查看其 FAQ 时，文档列出了单模型并行请求数、已加载模型数量和队列长度等配置项，以及队列满时返回 503 的行为。不过本课程的建议是：开发调试与单人场景选 Ollama，面向多用户共享的 GPU 推理服务选 vLLM。"
  - q: "vLLM 能在 Mac 上运行吗？"
    a: "在 2026 年 12 月 4 日的 vLLM 快速上手文档中，Linux 被列为必需操作系统，同时注明 vLLM 也可以通过 vLLM-Metal 在 macOS 上运行——它借助 Apple 的 Metal 框架在 Apple Silicon 上实现 GPU 加速。该路径使用 MLX 而非 PyTorch 作为计算后端，并且需要来自 Hugging Face 的 MLX 优化模型。"
  - q: "vLLM 和 Ollama 使用相同的 API 吗？"
    a: "两者都提供了 OpenAI 兼容的 Chat Completions 接口，因此按该格式编写的客户端只需修改 Base URL 和模型名称即可切换。Ollama 文档注明其支持 OpenAI API 的一个子集，同时拥有自己的原生 API；vLLM 服务器则直接实现 OpenAI 协议。"
  - q: "我可以开发时用 Ollama，部署上线时切到 vLLM 吗？"
    a: "可以，本课程也推荐这条工作流。让客户端统一对接 OpenAI 兼容接口，切换时只需改 Base URL。但要预期输出存在差异：两边往往运行着不同量化版本的模型权重，因此在信任笔记本上的效果之前，务必对着 vLLM 线上部署重跑一遍评测集。"
---

想在自己的电脑上快速运行开源模型，就用 Ollama：装一次、敲一条命令即可启动，而且在你切换模型时会自动按需加载和卸载。想在 GPU 上把一个模型稳定地提供给大量并发用户调用，就用 vLLM，此时它的 Continuous Batching 与分页式注意力显存管理（PagedAttention）优势才会充分体现。常见实践是：本地开发用 Ollama，线上生产用 vLLM。

## vLLM 与 Ollama 一览

| | vLLM | Ollama |
|---|---|---|
| 官方文档定位 | 快速且易用的 LLM 推理与服务库 | 在桌面应用、Coding Agent 或自有应用中便捷使用开源模型的方式 |
| 安装方式 | 在 Python 环境中执行 `uv pip install vllm`；快速上手将 Linux 列为前置操作系统 | 直接下载 macOS、Windows 或 Linux 安装包 |
| 启动模型 | `vllm serve <Hugging Face model ID>` | `ollama pull <model>`，随后调用本地服务或执行 `ollama run <model>` |
| 默认地址 | `http://localhost:8000` | `http://localhost:11434` |
| API 接口 | OpenAI 兼容服务器，外加 Anthropic Messages API 与 gRPC | 自有原生 API，外加 OpenAI API 子集与 Anthropic 兼容 API |
| 单服务承载模型数 | 1 个：服务器“当前一次只托管一个模型” | 显存/内存允许时可同时托管多个；默认空闲 5 分钟后自动卸载 |
| 并发请求处理 | 对新请求进行 Continuous Batching、PagedAttention、Chunked Prefill、前缀缓存 | 单模型并行请求数由 `OLLAMA_NUM_PARALLEL` 控制（除 Apple 硬件上的 MLX 后端外默认值为 1）；超出部分进入队列，默认队列上限 512 |
| 模型来源 | 默认从 Hugging Face 拉取 | Ollama 官方模型库；也支持通过 Modelfile 导入 GGUF 或 Safetensors 权重 |
| 文档列出的硬件支持 | NVIDIA 与 AMD GPU、x86/ARM/PowerPC CPU 及硬件插件（含 Apple Silicon） | NVIDIA 与 AMD Radeon GPU、基于 Metal 的 Apple GPU 以及 Vulkan；支持将单个模型拆分到 CPU 内存与 GPU 显存中运行 |

上表每一行均来源于本页所列的 vLLM 与 Ollama 官方文档（阅读于 2026-12-04）。Ollama 也提供云端模型，但本页仅讨论本地部署场景。本页不给出吞吐量或延迟数据：这些数字取决于具体模型、硬件与流量形态，请务必亲自实测。

## 如何选择

### 何时选择 Ollama

- 你是单名开发者，在笔记本或工作站上希望几分钟内就能让模型跑起来回答问题。
- 你一天内会频繁在多个模型间切换。Ollama 会按需加载并自动卸载空闲模型。
- 模型放不进单张显卡的显存。Ollama 可以把一部分权重放到系统内存中运行（代价是推理变慢）。
- 你想在桌面应用或 Coding Agent 里接入开源模型，而不想折腾服务器配置。
- 你还在做原型验证，在任何基础设施就位前就需要一个 OpenAI 风格的本地端点。

### 何时选择 vLLM

- 大量用户或多个 Agent 将同时调用同一个模型。Continuous Batching 允许新请求在解码步之间动态加入或离开正在运行的批次，而不用死等前一个请求结束。
- 你拥有专用 GPU，关心单卡每秒生成的 Token 数（Tokens/s）以及尾延迟。
- 你习惯按 Hugging Face 模型 ID 加载权重，希望推理服务紧密贴合该生态。
- 你需要生产级服务特性，如结构化输出、Tool-Calling 解析器，或在单个基座模型上同时挂载多个 LoRA 适配器——这些都在 vLLM 文档中有原生支持。
- 你准备部署在集群上，本来就会采用“每个服务进程托管一个模型”的标准架构。

### 何时两者结合使用

开发期对接 Ollama，生产期部署在 vLLM 上。两者都支持 OpenAI Chat Completions 格式，客户端代码无需重写。不过迁移之后一定要重新评估效果：两边往往加载了同一模型的不同量化版本。

## 代码对比：各自一个示例

下列命令和模型名均取自各自项目的快速上手文档。

模型名、端口和默认值均为 2026-12-04 对应链接文档中的内容。

Ollama：拉取模型，然后调用本地 OpenAI 兼容接口。

```bash
ollama pull gemma4:e2b
curl http://localhost:11434/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "gemma4:e2b", "messages": [{"role": "user", "content": "Say hello in one sentence."}]}'
```

vLLM：启动服务，然后在其端口上调用同款接口。

```bash
uv pip install vllm --torch-backend=auto
vllm serve Qwen/Qwen2.5-1.5B-Instruct
curl http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "Qwen/Qwen2.5-1.5B-Instruct", "messages": [{"role": "user", "content": "Say hello in one sentence."}]}'
```

一套通用的纯 Python 标准库客户端，只需切换 Base URL 和模型名即可同时适配两边（需先启动其中任意一个服务）。

```python
import json
import sys
import urllib.request

SERVERS = {
    "ollama": ("http://localhost:11434/v1", "gemma4:e2b"),
    "vllm": ("http://localhost:8000/v1", "Qwen/Qwen2.5-1.5B-Instruct"),
}

base_url, model = SERVERS[sys.argv[1] if len(sys.argv) > 1 else "ollama"]
payload = {"model": model, "messages": [{"role": "user", "content": "Say hello in one sentence."}]}
request = urllib.request.Request(
    f"{base_url}/chat/completions",
    data=json.dumps(payload).encode(),
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(request) as response:
    print(json.load(response)["choices"][0]["message"]["content"])
```

## 常见误区

- **一次只发一条请求来做基准测试。** 这样会掩盖两者最核心的差异。请按预期并发度测试，并同时记录首字延迟（TTFT）和 Token 间延迟，而不仅仅是平均值。
- **拿不同精度/量化的权重横向对比。** 一边跑 4-bit GGUF、另一边跑全精度权重，测出来的是量化差异，而不是推理引擎差异。
- **忽略 Ollama 的默认上下文长度。** 2026-12-04 阅读 Ollama 文档时，其 FAQ 写明默认为 4096 Token，而 context-length 页面给出的是按显存容量自动设定的默认值（24 GiB 以下为 4k，24 至 48 GiB 为 32k，48 GiB 及以上为 256k）。对比输出之前，请先用 `ollama ps` 确认本机实际值，并通过 `OLLAMA_CONTEXT_LENGTH` 或 `num_ctx` 设为你的 Prompt 所需长度。
- **调高 `OLLAMA_NUM_PARALLEL` 却不核算显存。** Ollama 文档提醒，并行请求会成倍放大上下文显存分配：2K 上下文开 4 路并行就会占用 8K 上下文的显存。
- **指望单个 vLLM 进程按请求动态切换模型。** 一个 vLLM 服务器只托管一个模型。需要多模型时，应为每个模型起一个服务进程，并在前面架设路由层。
- **估算 GPU 显存时漏算 KV Cache。** 量化后的模型权重只是显存开销的一部分，每条活跃请求的注意力缓存（KV Cache）同样需要预留空间。
- **把任意一个推理服务直接裸奔暴露在公网上。** 必须加上鉴权和网关。虽然 vLLM 服务器支持 `--api-key` 参数，但只应视其为底线防护，而非完整的安全设计。
- **照搬别人的跑分来做选型。** 性能高度依赖具体模型、硬件、量化方式和流量形态，一定要用自己的场景实测。

{{faq}}

## 通过动手构建来学习

以下免费课程将带你深入推理引擎内部原理并掌握选型方法：

1. [vLLM Serving Internals：PagedAttention、Continuous Batching、Chunked Prefill](/learn/infrastructure-and-production/vllm-serving-internals)：拆解 vLLM 调度器的工作原理，并用 Python 标准库写出玩具级 Continuous Batcher。
2. [Self-Hosted Serving 选择：按硬件与规模匹配推理引擎](/learn/infrastructure-and-production/self-hosted-serving-selection)：横跨 llama.cpp、Ollama、vLLM 与 SGLang 的决策树。
3. [Production Quantization：AWQ、GPTQ、GGUF K-quants、FP8](/learn/infrastructure-and-production/production-quantization)：不同权重格式分别适配哪款引擎和哪类硬件。
4. [Inference Metrics：TTFT、TPOT、ITL、Goodput、P99](/learn/infrastructure-and-production/inference-metrics-goodput)：对比推理引擎时应该度量哪些指标。
5. [Load Testing LLM APIs](/learn/infrastructure-and-production/load-testing-llm-apis)：如何亲手跑通完整的压测对比。
