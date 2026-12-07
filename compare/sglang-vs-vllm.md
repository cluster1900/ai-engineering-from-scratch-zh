---
slug: sglang-vs-vllm
type: comparison
title: "SGLang vs vLLM：前缀缓存机制与选型指南"
description: "SGLang 与 vLLM 均提供 OpenAI 兼容 API 来部署开源模型。详解两者前缀缓存差异、选型时机、启动命令与精简演示代码。"
phrase: "sglang vs vllm"
searches: 1000
difficulty: 10
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-12"
updated: 2026-12-05
lessons:
  - phases/17-infrastructure-and-production/04-vllm-serving-internals
  - phases/17-infrastructure-and-production/06-sglang-radixattention
  - phases/17-infrastructure-and-production/28-self-hosted-serving-selection
  - phases/17-infrastructure-and-production/08-inference-metrics-goodput
  - phases/17-infrastructure-and-production/22-load-testing-llm-apis
sources:
  - https://docs.vllm.ai/en/latest/
  - https://docs.vllm.ai/en/latest/getting_started/quickstart/
  - https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/
  - https://docs.vllm.ai/en/latest/design/prefix_caching/
  - https://docs.vllm.ai/en/latest/cli/serve/
  - https://github.com/vllm-project/vllm/blob/v0.34.0/vllm/config/cache.py
  - https://github.com/vllm-project/vllm/blob/v0.34.0/vllm/engine/arg_utils.py
  - https://arxiv.org/abs/2312.07104
  - https://docs.sglang.io/
  - https://docs.sglang.io/docs/get-started/quickstart
  - https://docs.sglang.io/docs/get-started/install
  - https://docs.sglang.io/docs/advanced_features/radix_eviction_policy
  - https://docs.sglang.io/docs/advanced_features/session_radix_cache
  - https://docs.sglang.io/llms.txt
  - https://github.com/sgl-project/sglang/blob/v1.0.0/python/sglang/srt/arg_groups/fields/schedule.py
  - https://github.com/sgl-project/sglang/releases/tag/v1.0.0
faq:
  - q: "SGLang 比 vLLM 更快吗？"
    a: "这取决于每个 Prompt 的重复比例，没有放之四海而皆准的单一数字。SGLang 的核心设计围绕复用共享 Prompt 前缀的缓存，请求间共享的前缀越长，它能跳过的计算就越多。如果请求几乎都是互不相同的 Prompt，几乎没有可复用的缓存，本课程预期两者的性能会相当接近。"
  - q: "vLLM 支持前缀缓存吗？"
    a: "支持。vLLM 称之为 Automatic Prefix Caching（自动前缀缓存），在 vLLM v0.34.0（2026 年 11 月）中对支持的模型默认开启。vLLM 会把每个缓存块连同它前面的所有 Token 一起计算哈希；新请求到达时，会复用 Prompt 开头已经缓存的最长完整块序列。"
  - q: "什么是 RadixAttention？"
    a: "RadixAttention 是 SGLang 索引注意力缓存（KV Cache）的方式。Token 序列存放在一棵基数树（Radix Tree）中，每个节点持有其路径上对应 Token 的缓存。新请求沿着树向下匹配并复用所有命中的节点，只需计算 Prompt 中新增的部分。"
  - q: "在 SGLang 和 vLLM 之间切换需要重写客户端吗？"
    a: "大多数情况下不需要。两者都在文档中提供 OpenAI 兼容 API，因此调用 Chat Completions 的客户端通常只需更换 Base URL 和模型名称。2026 年 12 月 4 日的快速上手文档中，vLLM 默认使用 8000 端口，SGLang 使用 30000 端口。不过引擎专属参数（例如 SGLang 会话感知缓存所需的 Session ID）无法直接迁移。"
  - q: "如何在这两款引擎上获得高前缀缓存命中率？"
    a: "把 Prompt 模板当作缓存键来设计。把永远不变的部分放在最前面：System Prompt、工具定义、输出 Schema；接着放检索到的上下文，最后再放用户的问题。切忌把时间戳、请求 ID 或用户名放在靠前的位置，因为一旦出现第一个差异点，后面的所有内容都必须重新计算。"
---

如果你的请求共享很长的前缀（例如带有固定工具 Schema 的 Agent、多轮对话，或者带有公共前导说明的 RAG），优先选择 SGLang：它的基数树（Radix Tree）缓存正是围绕前缀复用设计的。如果你的流量是混合型或彼此独立的 Prompt，选择 vLLM 作为通用推理服务器。两者都提供 OpenAI 兼容 API，也都有前缀缓存，只是索引缓存的数据结构不同。

## SGLang 与 vLLM 一览

| | SGLang | vLLM |
|---|---|---|
| 官方文档定位 | 面向生产级部署的推理框架 | 快速且易用的 LLM 推理与服务库 |
| 启动服务器 | `sglang serve MODEL_PATH --host 0.0.0.0 --port 30000` | `vllm serve <Hugging Face model ID>`（默认端口 8000） |
| API 接口 | OpenAI 兼容 API，外加 Anthropic 兼容的 `/v1/messages` | OpenAI 兼容服务器，外加 Anthropic Messages API 与 gRPC |
| 核心主打技术 | RadixAttention、前缀缓存、多 GPU 并行 | PagedAttention、Continuous Batching、Chunked Prefill、前缀缓存 |
| 前缀缓存索引方式 | 基数缓存（Radix Cache）：一棵存储已缓存前缀的树 | 链式块哈希：每个缓存块结合前一个块的哈希值计算哈希 |
| 文档中的缓存控制项 | 淘汰策略（`--radix-eviction-policy`：默认 `lru`，另支持 `lfu`、`slru`、`priority`、`tlru`、`state_cost`、`joint_lru`）；会话感知模式（`--enable-session-radix-cache`） | 用于多租户隔离的 Cache Salts；可选哈希算法（`--prefix-caching-hash-algo`）；仅缓存完整块 |
| 请求调度策略 | v1.0.0 中 `--schedule-policy` 默认为 `fcfs`；论文中的缓存感知排序（最长匹配前缀优先）需开启 `--schedule-policy lpm` | `--scheduling-policy` 默认为 `fcfs`（先来先服务）；另一选项为 `priority` |
| 文档列出的硬件支持 | NVIDIA、AMD、Intel Xeon、Google TPU、昇腾 NPU（Ascend NPU）、摩尔线程（Moore Threads） | NVIDIA 与 AMD GPU、x86/ARM/PowerPC CPU 以及硬件插件 |
| 安装说明 | 快速上手面向带 NVIDIA GPU 的 Linux；pip 安装还需 CUDA 13 Toolkit 与 C/C++ 编译器，或直接使用 Docker 镜像 | `uv pip install vllm`；快速上手将 Linux 列为前置操作系统 |

上表每一行均来源于本页所列的 SGLang 与 vLLM 官方文档（阅读于 2026-12-04），唯独 SGLang 的调度策略取自 SGLang 论文（arXiv:2312.07104）及 v1.0.0 源码（核验于 2026-12-05）。两个项目在文档中也都支持结构化输出与 LoRA 服务。本页不给出具体吞吐量数字：前缀缓存带来的加速完全取决于你自身流量的命中率。

## 如何选择

### 何时选择 SGLang

- 大多数请求都以同一段较长文本开头：System Prompt、工具 Schema、Few-shot 示例或检索前导说明。
- 你在运行 Agent 或多轮对话，每一轮都会重复之前完整的对话历史。
- 你希望在显存紧张时精细控制缓存保留策略。SGLang 在文档中提供了多种淘汰策略以及会话感知模式。
- 你可以在所有客户端中强制统一 Prompt 拼接顺序。没有一致的顺序，就不存在可复用的共享前缀。

### 何时选择 vLLM

- 绝大多数 Prompt 彼此独立：单轮生成、代码补全、System Prompt 很短的开放式聊天。
- 你需要一个通吃混合流量的通用推理服务器。本课程将 vLLM 视为面最广的生产默认选项。
- 你需要服务多个租户，并希望在租户之间隔离缓存。vLLM 文档提供了 Cache Salts 机制来实现这一点。
- 你的团队已经在运行 vLLM。在当前版本（核验于 2026 年 11 月的 v0.34.0 源码）中，它对支持的模型已默认开启前缀缓存。请先通过对比 `vllm:prefix_cache_hits` 与 `vllm:prefix_cache_queries` 确认其已生效，并实测数据后再考虑是否切换引擎。

### 先实测再做决定

两者并非你死我活的对立关系，且都在快速演进。最诚实的检验方式是拿你自己的真实流量说话：按预期并发度把一批真实 Prompt 回放到两款引擎上，对比首字延迟（TTFT）、Token 间延迟（ITL/TPOT）以及缓存命中率。

## 代码对比：各自一个示例

下列启动命令来自各项目的快速上手文档。模型名称、端口与默认值均为 2026-12-04 文档所示。

```bash
sglang serve Qwen/Qwen3-0.6B --host 0.0.0.0 --port 30000
curl http://localhost:30000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "Qwen/Qwen3-0.6B", "messages": [{"role": "user", "content": "What is the capital of France?"}]}'
```

```bash
vllm serve Qwen/Qwen2.5-1.5B-Instruct
curl http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "Qwen/Qwen2.5-1.5B-Instruct", "messages": [{"role": "user", "content": "What is the capital of France?"}]}'
```

下面用纯 Python 标准库实现两个玩具级示例，演示两种缓存索引设计。每段代码都会先缓存一条请求（40 个 Token 的 System Prompt 加一个问题），再统计第二条请求能复用多少个 Token。它们仅用于演示数据结构差异，并非 SGLang 或 vLLM 的实测数据，每行输出中也专门注明了这一点。第二个示例的结果取决于块大小，这里设为 16 个 Token。

基数树（Radix Tree）：沿树逐个 Token 向下匹配。

```python
class Node:
    def __init__(self):
        self.children = {}


root = Node()


def insert(tokens):
    node = root
    for token in tokens:
        node = node.children.setdefault(token, Node())


def match(tokens):
    node, depth = root, 0
    for token in tokens:
        if token not in node.children:
            break
        node, depth = node.children[token], depth + 1
    return depth


system = [f"sys{i}" for i in range(40)]
insert(system + ["question", "one"])

request = system + ["question", "two", "please"]
print(f"toy radix index: matched {match(request)} of {len(request)} prompt tokens (not an engine measurement)")
```

玩具示例输出（并非 SGLang 实测）：

```text
toy radix index: matched 41 of 43 prompt tokens (not an engine measurement)
```

链式块哈希：只复用哈希值（连同之前所有前缀一起计算）已存在于缓存中的完整 16-Token 块。

```python
BLOCK = 16


def block_hashes(tokens):
    hashes, parent = [], None
    for start in range(0, len(tokens) - len(tokens) % BLOCK, BLOCK):
        parent = hash((parent, tuple(tokens[start:start + BLOCK])))
        hashes.append(parent)
    return hashes


system = [f"sys{i}" for i in range(40)]
cached = set(block_hashes(system + ["question", "one"]))

reused = 0
for block_hash in block_hashes(system + ["question", "two", "please"]):
    if block_hash not in cached:
        break
    reused += BLOCK

print(f"toy block-hash index, {BLOCK}-token blocks: matched {reused} of 43 prompt tokens (not an engine measurement)")
```

玩具示例输出（并非 vLLM 实测）：

```text
toy block-hash index, 16-token blocks: matched 32 of 43 prompt tokens (not an engine measurement)
```

这里的 41 与 32 之差源于示例中刻意选用的 43-Token 短 Prompt 和 16-Token 块大小，并非真实引擎表现。在 v0.34.0 源码中，vLLM 默认块大小是 64 个 Token；如果把 `BLOCK = 64` 代入上面的示例，它甚至只会输出 0 / 43。而在动辄数千 Token 的真实 Prompt 里，末尾那个不完整的残块占比微乎其微。真正决定生产表现的，是当下一条匹配请求到达时，缓存的前缀是否还留在显存里——这本质上是一个调度与淘汰问题。

## 常见误区

- **Prompt 拼接顺序不统一。** 如果一部分请求按“系统提示 → 工具 → 上下文”发送，另一部分按“系统提示 → 上下文 → 工具”发送，缓存就会把它们当成两条完全不同的序列。务必固定拼接顺序。
- **把动态内容放在靠前的位置。** 在开头几行插入时间戳或用户 ID，会让每条 Prompt 从该位置起都变成独一无二的。
- **拿互不相同的 Prompt 做压测。** 这种测试根本测不出任何前缀缓存的效果。必须使用具备真实前缀共享特征的流量样本。
- **以为 vLLM 没有前缀缓存。** 它有，而且在当前版本中对支持的模型默认开启，官方文档称之为 Automatic Prefix Caching。
- **把公开基准的加速比当成自己的收益。** 前缀缓存的收益完全取决于你自己的命中率，必须亲自测量。
- **一口气把所有优化开关全打开。** 不同特性之间会相互影响，而且哪些特性可以组合使用会随版本变化，请查阅你所用具体版本的文档。
- **拿不同的模型权重做横向对比。** 两边必须使用完全相同的模型和相同的量化方式。
- **只看平均吞吐量。** 在并发负载下，更要盯紧首字延迟（TTFT）以及 Token 间延迟的尾延迟。

{{faq}}

## 通过动手构建来学习

以下免费课程会用可运行的玩具实现带你拆解底层机制：

1. [vLLM Serving Internals：PagedAttention、Continuous Batching、Chunked Prefill](/learn/infrastructure-and-production/vllm-serving-internals)：解析 vLLM 的内存分配器与调度器，附带一个玩具级 Continuous Batcher。
2. [面向 Prefix-Heavy Workloads 的 SGLang 与 RadixAttention](/learn/infrastructure-and-production/sglang-radixattention)：动手实现玩具级基数树缓存与缓存感知调度器。
3. [Self-Hosted Serving 选择：按硬件与规模匹配推理引擎](/learn/infrastructure-and-production/self-hosted-serving-selection)：按硬件、并发规模和负载特征做出引擎选型。
4. [Inference Metrics：TTFT、TPOT、ITL、Goodput、P99](/learn/infrastructure-and-production/inference-metrics-goodput)：横向对比引擎时该看哪些核心指标。
5. [Load Testing LLM APIs](/learn/infrastructure-and-production/load-testing-llm-apis)：如何科学地跑一次压测。
