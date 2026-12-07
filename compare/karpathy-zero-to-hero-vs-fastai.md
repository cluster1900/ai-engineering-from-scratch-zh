---
slug: karpathy-zero-to-hero-vs-fastai
type: comparison
group: courses
title: "Karpathy Zero to Hero 与 fast.ai 对比：2026 年该如何选择"
description: "对比 Karpathy 的 Zero to Hero、fast.ai 与 AI Engineering from Scratch：教学形式、时长、费用、先修门槛以及各自适合哪类学习者。"
phrase: "karpathy zero to hero"
searches: 320
difficulty: 18
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04 via treg; data last updated 2026-11-22. The three-way comparison phrase returned no row, so this is the nearest measured phrase."
updated: 2026-12-04
lessons:
  - phases/01-math-foundations/05-chain-rule-and-autodiff
  - phases/03-deep-learning-core/03-backpropagation
  - phases/03-deep-learning-core/10-mini-framework
  - phases/03-deep-learning-core/11-intro-to-pytorch
  - phases/07-transformers-deep-dive/02-self-attention-from-scratch
  - phases/10-llms-from-scratch/02-building-a-tokenizer
  - phases/10-llms-from-scratch/04-pre-training-mini-gpt
  - phases/04-computer-vision/05-transfer-learning
  - phases/08-generative-ai/06-diffusion-ddpm-from-scratch
  - phases/11-llm-engineering/06-rag
  - phases/14-agent-engineering/01-the-agent-loop
sources:
  - https://karpathy.ai/zero-to-hero.html
  - https://github.com/karpathy/nn-zero-to-hero
  - https://course.fast.ai/
  - https://course.fast.ai/Lessons/part2.html
  - https://github.com/rohitg00/ai-engineering-from-scratch
faq:
  - q: "Neural Networks: Zero to Hero 是免费的吗？"
    a: "课程页面未标明价格。8 节讲座均为嵌入在页面中的 YouTube 公开视频，课上编写的 Notebook 托管在采用 MIT 协议的公开 GitHub 仓库中。页面没有任何注册或付费步骤，也未提及证书，但提供了一个供学习者交流的 Discord 频道链接。"
  - q: "应该先学 fast.ai 还是先学 Zero to Hero？"
    a: "取决于你的学习风格。fast.ai 从完整可运行的模型入手，之后再逐层拆解底层原理，因此你在前两节课就能做出并部署一个应用；Zero to Hero 则从单个导数起步，自底向上搭建。如果看到“暂未解释的黑箱代码”会让你难受，请先学 Zero to Hero；否则可以先从 fast.ai 开始。"
  - q: "Zero to Hero 大概需要学多久？"
    a: "课程页面列出的 8 个视频时长总计 14 小时 32 分钟，单集时长在 56 分钟到 2 小时 25 分钟之间。页面没有给出总学习时长估算。仓库说明每节讲座的视频简介里都附有练习题，因此实际花费时间取决于你亲手完成多少练习。"
  - q: "fast.ai 的 Practical Deep Learning for Coders 在 2026 年还不过时吗？"
    a: "Part 1 录制于 2022 年，Part 2 则从零实现了 Stable Diffusion。两部分的课程页面都没有列出检索增强生成（RAG）或 Agent 相关课程。但它所教授的训练循环、迁移学习、Embedding 和随机梯度下降，依然是当今前沿模型赖以运行的根基。"
  - q: "AI Engineering from Scratch 能替代 Zero to Hero 或 fast.ai 吗？"
    a: "不能。由我们发布的 AI Engineering from Scratch 是一套配备可运行代码的图文课程，而不是视频课。它在反向传播、PyTorch 和小型 GPT 上与两者有交集，随后继续延伸至检索、工具、Agent 与生产落地。对许多主题而言，先看一遍视频再配合图文教程消化会更轻松。"
---

如果你想通过逐行亲手敲代码来彻底理解神经网络和 GPT，请选择 Karpathy 的 Neural Networks: Zero to Hero。如果你希望先跑通实用模型、再回过头补齐理论，请选择 fast.ai 的 Practical Deep Learning for Coders。如果你想要继续延伸到检索、Agent 与生产工程的图文课程，则可以配合使用 AI Engineering from Scratch。

本页面由 AI Engineering from Scratch 维护团队撰写。

## Zero to Hero、fast.ai 与 AI Engineering from Scratch 一览

| | Neural Networks: Zero to Hero | fast.ai Practical Deep Learning for Coders | AI Engineering from Scratch |
|---|---|---|---|
| 最适合 | 亲眼看到并亲手从零写出反向传播和 GPT | 尽早用多种数据类型跑通实用模型 | 通过阅读与运行代码，从数学一路贯通到 Agent 与生产部署 |
| 教学形式 | 8 节 YouTube 视频讲座配 Jupyter Notebook；每个视频简介中附有习题 | 配套免费在线图书的视频课程 | 图文课程搭配可运行代码；多数课程含小测验（截至 2026 年 12 月 4 日为 542 课中的 392 课）；无视频讲座 |
| 时长 | 8 个视频，单集 56 分钟至 2 小时 25 分钟，总计 14 小时 32 分钟 | Part 1：9 节课，每节约 90 分钟；Part 2：超过 30 小时视频 | 20 个阶段共 542 节课 |
| 价格 | 未标明；讲座为公开 YouTube 视频 | 免费 | 免费 |
| 先修要求 | 扎实的编程能力（Python）与入门级数学（如导数与高斯分布） | 会写代码（约一年经验即可），优先 Python；高中数学 | 会用任意语言写代码，熟悉 Python 更佳 |
| 教学顺序 | 自底向上：单个导数 → micrograd → 语言模型 → GPT | 自顶向下：先跑通完整可用模型，再逐层剖析底层机制 | 先亲手从零实现每个组件，再用生产级库完成同一操作 |
| 课程涵盖主题 | 反向传播、Bigram 与 MLP 语言模型、BatchNorm、手动反向传播、WaveNet 风格网络、GPT、GPT Tokenizer | 计算机视觉、NLP、表格数据、协同过滤、随机森林、模型部署；Part 2：扩散模型直至 Stable Diffusion | 数学、传统机器学习、深度学习、视觉、NLP、语音、Transformer、生成式模型、强化学习、LLM、LLM 工程、工具、Agent、生产部署、安全 |
| 主要依赖库 | PyTorch | PyTorch、fastai、Hugging Face Transformers、Gradio | Python（NumPy 与 PyTorch）；许多课程附带 TypeScript，部分附带 Rust、Julia 或 Go |
| 证书 | 未说明 | 未说明 | 无整门课程证书。每个评分项目在本地评分器通过全部阶段后可下载结业证书；属自证形式，未经监考或独立核验 |
| 提问渠道 | 课程页面链接的 Discord 频道 | forums.fast.ai | GitHub Issues；README 中未列出论坛或 Discord |

关于另外两门课程的表格数据均取自各自官网页面（列于本页参考来源，查阅日期为 2026-12-04）。14 小时 32 分钟的总时长是我们对 Zero to Hero 页面所示单集时长求和的结果。本页面由 AI Engineering from Scratch 维护团队撰写，阅读第三列时请将其视为发布方对自身作品的介绍。

## 如何选择

### 何时选择 Zero to Hero

- 你想亲眼见证反向传播从无到有诞生。第 1 讲从零构建 micrograd，据课程页面说明，只需基础 Python 和对高中微积分的模糊印象即可跟上。
- 你想沿着一条清晰主线一路推进。第 2 至第 7 讲循序构建语言模型并最终完成一个 GPT，第 8 讲则从零实现 GPT 系列所用的 Tokenizer。
- 你习惯看着高手现场写代码、再自己照着敲一遍。其中一讲甚至要求你不调用 `loss.backward()`，全靠手算完成两层网络的反向传播。
- 你的时间预算有限。不到 15 小时的视频体量很容易完整学完。

### 何时选择 fast.ai

- 你希望先看到成果再深究理论。课程页面表示，学完第 2 节课你就能在自己收集的数据上训练并部署一个模型。
- 你的业务场景不只局限于文本。课程覆盖图像、自然语言、表格数据与推荐系统，还包含随机森林和梯度提升树。
- 你没有大学数学背景。课程页面说明高中数学就足够，所需的微积分与线性代数会在课内随用随讲。
- 你想深入图像生成领域。Part 2 从零构建扩散模型一路做到 Stable Diffusion，并在过程中手写了一套自己的小型框架。
- 你希望有活跃的讨论论坛。课程将学习者引导至 forums.fast.ai 交流答疑。

### 何时选择 AI Engineering from Scratch

- 相比看视频，你更偏爱阅读图文并直接运行代码。
- 你需要模型之外的后续工程能力。上述两门视频课程的页面均未列出检索增强生成（RAG）、工具调用或 Agent 相关章节，而本课程为这些主题设立了完整阶段。
- 你想按需单点查阅某个主题。每节课都写明了先修要求，因此你可以直接打开自注意力或 Tokenizer 课程，而无需从头刷完前置内容。
- 你希望在部分实践中使用 Python 以外的编程语言。

## 本课程的不足之处

- **没有视频。** 另外两门课程都能让你直观看到专家现场编写与调试代码；本课程仅提供图文和代码。
- **没有单一明星主讲。** Zero to Hero 由 Andrej Karpathy 亲授，fast.ai 由 Jeremy Howard 主讲；本课程由一位维护者与社区贡献者共同完成。
- **没有专属论坛。** fast.ai 拥有官方论坛，Zero to Hero 设有 Discord 频道；在这里提问主要通过 GitHub 进行。
- **体量过于庞大。** 如果你的目标只是弄懂神经网络，542 节课远远超出了必需范围；Zero to Hero 用 7 个视频就能带你从导数走到 GPT，再加上第 8 个视频讲透 Tokenizer。
- **沉淀年限较短。** fast.ai 官网提到其早期版本课程已被数十万名学生学习过，而本仓库的开源许可证签署年份为 2026 年。

## 组合学习的建议

三套资源并不互斥。一种行之有效的组合顺序是：先看 Zero to Hero 第 1 讲，同时打开本课程的反向传播图文课作为对照参考；再学 fast.ai Part 1 拓展多种数据模态的视野；最后通过本课程的 LLM 工程与 Agent 阶段，补齐两门视频课均未涵盖的应用开发内容。若想比较更偏向 LLM 的课程平台，请查看 [fast.ai、DeepLearning.AI 与 Hugging Face 课程对比](/compare/fastai-vs-deeplearning-ai-vs-hugging-face-course)。

{{faq}}

## 动手构建，从零学起

本课程中以下章节覆盖了上述两门视频课的核心内容，并大致按照两门课的推进顺序排列：

1. [Chain Rule 与 Automatic Differentiation](/learn/math-foundations/chain-rule-and-autodiff)：micrograd 背后的核心数学思想。
2. [从零实现 Backpropagation](/learn/deep-learning-core/backpropagation)：Zero to Hero 第 1 讲的图文版实现。
3. [构建你自己的 Mini Framework](/learn/deep-learning-core/mini-framework)：亲手编写网络层、损失函数与优化器，可对标 fast.ai Part 2 搭建的小型框架。
4. [PyTorch 入门](/learn/deep-learning-core/intro-to-pytorch)：两门课程共同使用的核心框架。
5. [从零实现 Self-Attention](/learn/transformers-deep-dive/self-attention-from-scratch)：“Let's build GPT” 讲座的核心机制。
6. [从零构建 Tokenizer](/learn/llms-from-scratch/building-a-tokenizer)：字节对编码（BPE），对应 Tokenizer 专题讲座。
7. [从零 Pre-Training 一个 Mini GPT（124M 参数）](/learn/llms-from-scratch/pre-training-mini-gpt)：完整的预训练流程。
8. [Transfer Learning 与 Fine-Tuning](/learn/computer-vision/transfer-learning)：fast.ai 开篇讲授的核心技术。
9. [Diffusion Models — DDPM from Scratch](/learn/generative-ai/diffusion-ddpm-from-scratch)：fast.ai Part 2 所实现的扩散方法之一。
10. [RAG (Retrieval-Augmented Generation)](/learn/llm-engineering/rag) 与 [Agent Loop：Observe、Think、Act](/learn/agent-engineering/the-agent-loop)：学完两门视频课之后的进阶应用方向。
