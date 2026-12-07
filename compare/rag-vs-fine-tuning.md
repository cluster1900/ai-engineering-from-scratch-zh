---
slug: rag-vs-fine-tuning
type: comparison
title: "RAG vs Fine-Tuning：何时用哪一种（含对比表）"
description: "RAG 改变模型读到的内容，Fine-tuning 改变模型的行为方式。含对比表、单用与联用场景及双版本可运行代码。"
phrase: "rag vs fine tuning"
searches: 480
difficulty: 28
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-22"
updated: 2026-12-04
lessons:
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/07-advanced-rag
  - phases/11-llm-engineering/08-fine-tuning-lora
  - phases/11-llm-engineering/01-prompt-engineering
  - phases/11-llm-engineering/10-evaluation
sources: []
faq:
  - q: "RAG 比 Fine-tuning 更好吗？"
    a: "两者没有绝对的优劣之分，而是解决不同问题。RAG 在提问时把模型缺少的事实补充进去，只需重建索引就能更新知识；Fine-tuning（微调）则改变模型的写作风格和推理方式。缺知识用 RAG，缺风格、格式或特定窄域技能用 Fine-tuning。"
  - q: "RAG 和 Fine-tuning 可以同时使用吗？"
    a: "可以。两者改变的是不同层面，因此配合得很自然。微调后的模型负责语气、输出格式以及“只依据给定上下文作答”的习惯，检索环节则负责提供最新事实。建议先搭建并评估检索流水线，只有在模型行为仍不达标时再做微调。"
  - q: "Fine-tuning 能杜绝模型产生幻觉吗？"
    a: "不能。微调后的模型本质上依然是在预测概率最高的下一个 token，哪怕面对微调时学过的数据，也会流利地说出错误内容。检索能通过把原文放进提示词并展示引用来源来降低幻觉，但两者都无法彻底消除幻觉。"
  - q: "在考虑 RAG 或 Fine-tuning 之前应该先试什么？"
    a: "先做 Prompt Engineering（提示工程）。把系统提示词写清楚，附上几个示例，并明确写出期望的输出格式。这只需几分钟，且无需额外基础设施。如果这样已经解决大部分问题，到此为止即可；如果模型缺知识再上检索，缺行为再做微调。"
  - q: "什么是 LoRA？为什么在这里很关键？"
    a: "LoRA 是一种微调方法：冻结原模型权重，只在选定网络层旁边训练两个小矩阵。在一个 4096×4096 的层上取秩 rank=16 时，可训练参数只有 131,072 个，而不是 1680 万个，占比不到 1%。正是它让 Fine-tuning 的成本低到值得纳入考虑。"
---

当模型缺少知识时——比如你的内部文档、产品数据，或任何会持续变化的信息——使用 RAG。当模型缺少特定行为时——比如固定语气、严格输出格式，或单靠提示词稳不住的窄域技能——使用 Fine-tuning（微调）。RAG 改变模型读到的内容，Fine-tuning 改变模型自身的权重。许多生产系统会同时使用两者。

## RAG vs Fine-tuning 一览

| | RAG | Fine-tuning（微调） |
|---|---|---|
| 改变了什么 | 提示词：每次提问时动态拼入检索到的文本 | 模型权重，或挂在权重旁的小型适配器（Adapter） |
| 最擅长 | 补充模型训练时从未见过的事实知识 | 风格、语气、输出格式、特定窄域任务 |
| 更新知识的方式 | 重新索引文档 | 重新训练 |
| 回答能否溯源 | 可以：能够展示检索出的原文片段 | 不能 |
| 需要搭建什么 | 分块（Chunking）、嵌入（Embeddings）、索引、检索器、提示词模板 | 训练样本集、训练流程、评估集 |
| 成本分布 | 每次查询都要花钱：检索开销加更长的提示词 | 前期集中投入：数据准备与训练成本 |
| 推理时的提示词长度 | 更长 | 可以更短，因为示例已经内化进权重 |
| 你的数据存在哪里 | 留在你自己的存储中，仅在查询时读取 | 被吸收进模型权重内部 |
| 典型失败模式 | 没召回正确片段，导致答错或答不出 | 遗忘通用能力，或在小型数据集上过拟合 |
| 尝试顺序 | 在 Prompt Engineering 之后 | 在 Prompt Engineering 和 RAG 之后 |

## 何时选择哪一种

### 选择 RAG 的场景

- 答案存在于模型没见过的文档中：内部资料、代码库或上周的会议纪要。
- 信息会持续更新。重建索引只需几分钟，而重新训练远不止于此。
- 必须向用户或审计方说明答案的出处。
- 不同用户对文档的访问权限不同。在检索阶段按权限过滤，远比按每套权限单独训一个模型容易得多。
- 这周就需要交出可用成果。一个基础 RAG 流水线只有四步：检索、拼入提示词、生成、附上引用。

### 选择 Fine-tuning 的场景

- 模型已经掌握足够知识，但行为不符合要求：比如企业的品牌语气、严格的输出结构，或某个专业领域的推理方式。
- 已经试过在提示词里放示例（few-shot），但模型表现依然容易跑偏。
- 手里已有、或能够构造出一批“输入 + 理想输出”配对的训练数据集。
- 希望把一个更小、更便宜的模型在单一任务上调教到媲美大模型的水平。
- 对提示词长度敏感。把行为固化进权重后，就不需要每次请求都塞入大量 few-shot 示例。

### 两者结合的场景

当模型既要以特定口吻和格式表达，又要回答不断变化的最新事实时，就把两者结合起来：微调管“怎么说”，检索管“说什么”。建议先把检索做好，因为它更容易量化评估，也更容易迭代修改。

### 推荐的尝试顺序

1. Prompt Engineering（提示工程）。
2. 如果短板在知识，上 RAG。
3. 如果短板在行为，用 LoRA 或 QLoRA 做 Fine-tuning。

## 代码：双方各举一例

RAG 示例（Python 标准库）。把问题和每篇文档转成词频向量，按余弦相似度挑出最接近的文档，再塞进提示词。真实系统会把词频换成嵌入模型、把列表换成向量索引，但核心步骤完全一致。

```python
import math
from collections import Counter

docs = [
    "Refunds are issued within 14 days of purchase with a receipt.",
    "Standard shipping takes 3 to 5 business days.",
    "Support is open Monday to Friday, 9am to 6pm.",
]


def vector(text):
    return Counter(text.lower().replace(".", "").replace(",", "").replace("?", "").split())


def cosine(a, b):
    dot = sum(a[word] * b[word] for word in a)
    norm = math.sqrt(sum(v * v for v in a.values())) * math.sqrt(sum(v * v for v in b.values()))
    return dot / norm if norm else 0.0


question = "How many days do refunds take?"
best = max(docs, key=lambda doc: cosine(vector(question), vector(doc)))
prompt = f"Answer using only this context.\nContext: {best}\nQuestion: {question}"
print(prompt)
```

```text
Answer using only this context.
Context: Refunds are issued within 14 days of purchase with a receipt.
Question: How many days do refunds take?
```

用 LoRA 做 Fine-tuning（NumPy）。权重矩阵 `W` 保持冻结，只训练两个小矩阵 `A` 和 `B`，前向传播计算 `Wx + BAx`。

```python
import numpy as np

rng = np.random.default_rng(0)
d, r, n = 64, 4, 512

W = rng.normal(size=(d, d))
A = rng.normal(size=(r, d)) * 0.1
B = np.zeros((d, r))

x = rng.normal(size=(n, d))
shift = rng.normal(size=(d, r)) @ rng.normal(size=(r, d)) * 0.1
target = x @ (W + shift).T


def loss():
    return float(np.mean((x @ W.T + x @ A.T @ B.T - target) ** 2))


before = loss()
for step in range(2000):
    error = x @ W.T + x @ A.T @ B.T - target
    grad_B = error.T @ (x @ A.T) / n
    grad_A = B.T @ error.T @ x / n
    B -= 0.05 * grad_B
    A -= 0.05 * grad_A

print(f"frozen: {W.size}  trainable: {A.size + B.size}  share: {(A.size + B.size) / W.size:.1%}")
print(f"loss before: {before:.3f}  after: {loss():.3f}")
```

```text
frozen: 4096  trainable: 512  share: 12.5%
loss before: 2.706  after: 0.000
```

这里可训练参数占比高达 12.5%，仅仅是因为演示用的玩具网络层非常小。把同样的秩（rank）放到宽度达数千维的真实网络层上，占比还不到百分之一。

## 常见误区

- **靠微调给模型灌输事实知识。** 写进权重的事实不仅会过时，还无法给出引用来源。事实应交给检索。
- **想用 RAG 纠正模型语气。** 检索进来的片段改变的是模型“知道什么”，而不是它“怎么写”。
- **直接跳过 Prompt Engineering。** 优化提示词只需几分钟，往往就能解决大部分差距。
- **不假思索地随便切分文档块（Chunking）。** 块太大容易把答案淹没，块太小又会丢掉上下文。先从几百个 token 加适度重叠（overlap）起步，再靠指标调优。
- **从不单独评估检索效果。** 如果正确答案根本没进召回结果的前几条，再强的模型也答不好。务必把检索质量与回答质量分开评测。
- **在过少或过窄的数据上做微调。** 结果往往是模型在你的样例上表现变好，但在其他所有任务上全面退化。
- **指望其中任何一种彻底消除幻觉。** 两者各自只能缓解对应类型的问题。务必保留评估集，并持续检查忠实度（faithfulness）。
- **忽略 RAG 的持续运行成本。** 每一次查询都要承担检索开销以及更长提示词带来的 token 消耗。

{{faq}}

## 通过动手构建来学习

以下免费课程会带你从零手写 RAG 与微调流程：

1. [Prompt Engineering：技术与模式](/learn/llm-engineering/prompt-engineering)：在考虑 RAG 或微调之前应先尝试的第一步。
2. [RAG (Retrieval-Augmented Generation)](/learn/llm-engineering/rag)：分块、嵌入、相似度搜索与提示词构建。
3. [Advanced RAG（Chunking、Reranking、Hybrid Search）](/learn/llm-engineering/advanced-rag)：关键词加语义混合检索、重排与忠实度检查。
4. [使用 LoRA & QLoRA 进行 Fine-Tuning](/learn/llm-engineering/fine-tuning-lora)：LoRA 网络层、参数量计算、权重合并与训练循环。
5. [LLM 应用的评估与测试](/learn/llm-engineering/evaluation)：如何判断改动是否真正带来了提升。
