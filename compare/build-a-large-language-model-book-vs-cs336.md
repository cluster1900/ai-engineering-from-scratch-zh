---
slug: build-a-large-language-model-book-vs-cs336
type: comparison
group: courses
title: "CS336 与《Build a Large Language Model》对比（2026）"
description: "全面对比 Stanford CS336、Raschka 所著《Build a Large Language Model (From Scratch)》与 AI Engineering from Scratch：费用、先修要求、涵盖范围与硬件需求。"
phrase: "cs336"
searches: 3600
difficulty: 39
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04 via treg; data last updated 2026-11-19. The book's title phrase (1,300 searches) is reserved for a separate guide, so this page targets the course name."
updated: 2026-12-04
lessons:
  - phases/07-transformers-deep-dive/02-self-attention-from-scratch
  - phases/07-transformers-deep-dive/07-gpt-causal-language-modeling
  - phases/07-transformers-deep-dive/12-kv-cache-flash-attention
  - phases/07-transformers-deep-dive/13-scaling-laws
  - phases/10-llms-from-scratch/02-building-a-tokenizer
  - phases/10-llms-from-scratch/03-data-pipelines
  - phases/10-llms-from-scratch/04-pre-training-mini-gpt
  - phases/10-llms-from-scratch/05-scaling-distributed
  - phases/10-llms-from-scratch/06-instruction-tuning-sft
  - phases/10-llms-from-scratch/08-dpo
  - phases/10-llms-from-scratch/10-evaluation
  - phases/11-llm-engineering/08-fine-tuning-lora
sources:
  - https://cs336.stanford.edu/
  - https://www.manning.com/books/build-a-large-language-model-from-scratch
  - https://github.com/rasbt/LLMs-from-scratch
  - https://github.com/rohitg00/ai-engineering-from-scratch
faq:
  - q: "Stanford CS336 可以免费自学吗？"
    a: "课程官网未标明价格。网站公开了讲义材料，链接了课程录像的 YouTube 播放列表以及作业代码，还专门为校外自学者列出了 GPU 算力指引。据官网说明，通过 Gradescope 提交作业评分、答疑时间（office hours）以及 5 个学分面向斯坦福在校注册学生。"
  - q: "《Build a Large Language Model (From Scratch)》这本书多少钱？"
    a: "2026 年 12 月 4 日 Manning 官网显示的定价为：电子书 54.99 美元，纸质书（含电子书）59.99 美元。当天页面还显示有 35% 的折扣，此外 Manning 订阅会员也包含本书。其在 GitHub 上的配套代码仓库完全公开。"
  - q: "学习 CS336 或这本书需要 GPU 吗？"
    a: "看这本书不需要：其官方仓库明确说明，主干章节的代码都设计为可在普通笔记本电脑上运行。学 CS336 则在部分环节需要 GPU。课程建议先在 CPU 上调试，再使用 GPU 完成作业 1、4、5 中的模型训练以及作业 2 中的性能基准测试。"
  - q: "CS336 和这本书哪个更难？"
    a: "CS336 的门槛高得多。它要求精通 Python、具备深度学习与系统优化经验，掌握大学微积分、线性代数与概率论，且修过机器学习先修课，并直言给学生的脚手架代码极少。相比之下，本书的 GitHub 仓库要求扎实的 Python 基础，Manning 页面补充了一定的机器学习常识，且附录中专门提供了 PyTorch 入门。"
  - q: "可以把这三套资源结合起来学吗？"
    a: "完全可以。一种行之有效的顺序是：先读完这本书，在笔记本上跑通一个完整的小型大模型；再挑战 CS336 的作业，以更高难度攻克系统优化、数据处理与 Scaling；同时把我们自己的课程当作单个知识点的图文参考手册，并在转向应用开发阶段时作为下一站。"
---

如果你想在普通笔记本上循序渐进地完成一个完整的引导式项目，请读 Sebastian Raschka 的《Build a Large Language Model (From Scratch)》。如果你已经掌握深度学习，想要挑战极少脚手架、包含系统与数据工程的研究生级大作业，请跟进 Stanford CS336。AI Engineering from Scratch 则以免费图文课覆盖同样的核心内容，并继续延伸至应用开发。

本页面由 AI Engineering from Scratch 维护团队撰写。

## CS336、Raschka 教材与 AI Engineering from Scratch 一览

| | Build a Large Language Model (From Scratch) | Stanford CS336: Language Modeling from Scratch | AI Engineering from Scratch |
|---|---|---|---|
| 最适合 | 想在笔记本上独自从零跑通首个完整 LLM 项目的学习者 | 有深度学习基础、想做高难度开放式大作业的工程师 | 希望既掌握 LLM 底层核心，又继续学习后续应用工程的读者 |
| 形式 | Sebastian Raschka 撰写的 368 页图书（Manning，2024 年 9 月出版），附公开代码仓库 | 斯坦福 5 学分课程；2026 年春季学期含 19 节讲座与 5 次作业 | 图文课程体系：20 个阶段共 542 节课，其中 LLMs from Scratch 阶段占 24 课 |
| 价格 | 定价：电子书 54.99 美元，纸质书含电子书 59.99 美元；代码仓库公开 | 未标明；讲义、录像与作业代码均公开链接 | 免费 |
| 先修要求 | 扎实的 Python 基础（仓库说明）；Manning 页面补充需有一定机器学习了解；懂 PyTorch 更佳但非必需 | 精通 Python、具备深度学习与系统经验、微积分、线性代数、概率论以及先修 ML 课程 | 会写代码即可，熟悉 Python 更佳 |
| 涵盖范围 | 文本数据、注意力机制、GPT 模型、预训练、分类微调与指令微调；附录含 LoRA | Tokenizer、模型与优化器；性能分析与 Triton FlashAttention2；Scaling Laws；Common Crawl 数据清洗；微调与面向推理的强化学习 | Tokenizer、数据流水线、小型 GPT 预训练、分布式训练、指令微调、RLHF、DPO、评估、量化、推理 |
| 硬件要求 | 主干章节代码可在普通笔记本电脑上运行 | 部分作业需要 GPU；官网列出的单卡 B200 云端租用参考价为每小时 4.99 至 7.49 美元 | 无统一硬性要求，因具体课程而异 |
| 视频 | 配套 17 小时 15 分钟视频课程 | YouTube 播放列表提供课堂录像 | 无 |
| 练习与作业 | 每章附带习题与参考解答；提供免费 170 页《Test Yourself》自测 PDF | 5 次极少脚手架代码的作业 | 每课都有可运行代码，多数课程带小测验（截至 2026 年 12 月 4 日为 542 课中的 392 课） |
| 学分或证书 | 未说明 | 5 学分；据官网说明面向斯坦福在校注册学生 | 无整门课程证书。每个评分项目在本地评分器通过全部阶段后可下载结业证书；属自证形式，未经监考或独立核验 |
| 语言与库 | Python 与 PyTorch，不依赖外部 LLM 框架库 | 主要为 Python 与 PyTorch | Python（NumPy 与 PyTorch）；许多课程附带 TypeScript，部分附带 Rust、Julia 或 Go |

关于该书和 CS336 的表格内容均来自各自的官方页面（列于本页参考来源，查阅日期为 2026-12-04）。Manning 当天页面显示 35% 折扣，因此你实际看到的价格可能更低。GPU 租用价格引自 CS336 官网标注的 2026 年 3 月 28 日公开报价。本页面由 AI Engineering from Scratch 维护团队撰写，阅读第三列时请将其视为发布方对自身作品的介绍。

## 如何选择

### 何时选择 Raschka 教材

- 你想从头到尾专注做一个贯通全书的项目。Manning 的介绍将其概括为：编写一个基础模型，将其改造为文本分类器，再进一步做成能遵循指令的聊天机器人。
- 你手头只有一台普通笔记本。官方仓库说明主干章节的代码都设计为可在常规笔记本上于合理时间内跑完。
- 你偏爱单一作者的清晰叙事和定稿教材。仓库同时承诺主干代码与印刷版图书保持同步。
- 你想边学边检验掌握程度。每章都配有带答案的练习题，Manning 还免费提供每章约 30 道题的测验 PDF。
- 你刚接触 PyTorch。本书附录 A 专门讲解 PyTorch 入门。

### 何时选择 CS336

- 你已经满足它的先修门槛：深度学习、PyTorch 以及内存层级（memory hierarchy）等系统概念。
- 你想补齐小型项目通常会跳过的内容：性能剖析（profiling）、手写自定义注意力算子核（kernel）、分布式训练、拟合 Scaling Law，以及把原始 Common Crawl 网页转储清洗为训练数据。
- 你追求高强度挑战。课程官网坦言，学生需要编写的代码量至少比其他课程高出一个数量级。
- 你想听斯坦福教授亲授的讲座。2026 年春季学期的授课教师为 Tatsunori Hashimoto 与 Percy Liang。
- 你是斯坦福在校生并需要修读学分。

### 何时选择 AI Engineering from Scratch

- 你希望直接在浏览器中免费学习，无需付费购买。
- 你只想按需查阅某一个具体专题（例如 BPE 分词或 DPO），而不想投入一整本书或整个学期的精力。
- 除了模型本身，你还需要模型之后的整套工程链路：检索、工具调用、Agent、评估与模型部署在本课程中都有独立阶段讲解。
- 你希望在部分内容中看到 Python 之外的编程语言实现。

## 本课程的不足之处

- **单一项目的贯通深度不如专著。** 教材用 368 页深耕同一个模型，从头到尾维护一套连贯代码库；而本课程把相同主题拆分在了多节独立课程里。
- **大规模系统工程作业量不如 CS336。** CS336 的作业要求手写 Triton FlashAttention2、搭建分布式训练并处理 Common Crawl 数据；本课程虽然有对应主题的讲解课，但没有同等体量的工程作业。
- **没有视频讲座。** 教材有配套视频课，CS336 有课堂录像，本课程均不提供。
- **没有学分，也没有纸质版。** 没有高校学分、没有整门课程证书、也没有实体书。评分项目只提供自证型结业证书，未经监考或独立核验。
- **没有人工批改。** CS336 会为在校注册学生批改作业；在这里你只能自行运行代码并做小测验，没有人给你打分。
- **作者背景差异。** 教材由单一知名作者执笔，CS336 由高校教学团队打造，而本课程由一位维护者和社区贡献者共同编写。

## 三者如何衔接

这本书与 CS336 的起点高度一致：Tokenizer、注意力机制、Transformer 语言模型与训练循环。两者的分水岭在于之后的延伸方向：教材转向针对两类任务微调一个小模型，而 CS336 深入系统优化、Scaling、数据工程与对齐。本课程的“LLMs from Scratch”阶段以单课粒度覆盖了类似的知识清单，随后顺利过渡到上层应用开发阶段。如果你想看覆盖相近内容的视频课程，可参考 [Karpathy Zero to Hero 与 fast.ai 对比](/compare/karpathy-zero-to-hero-vs-fastai)。

{{faq}}

## 动手构建，从零学起

本课程中以下章节与该书章节及 CS336 作业一一对应：

1. [从零构建 Tokenizer](/learn/llms-from-scratch/building-a-tokenizer)：对应教材第 2 章；CS336 作业 1。
2. [从零实现 Self-Attention](/learn/transformers-deep-dive/self-attention-from-scratch)：对应教材第 3 章。
3. [GPT — Causal Language Modeling](/learn/transformers-deep-dive/gpt-causal-language-modeling)：对应教材第 4 章。
4. [从零 Pre-Training 一个 Mini GPT（124M 参数）](/learn/llms-from-scratch/pre-training-mini-gpt)：对应教材第 5 章；CS336 作业 1。
5. [KV Cache, Flash Attention 与推理优化](/learn/transformers-deep-dive/kv-cache-flash-attention) 与 [Scaling：Distributed Training、FSDP、DeepSpeed](/learn/llms-from-scratch/scaling-distributed)：对应 CS336 作业 2 的主题。
6. [Scaling Laws](/learn/transformers-deep-dive/scaling-laws)：对应 CS336 作业 3。
7. [Pre-Training 的 Data Pipelines](/learn/llms-from-scratch/data-pipelines)：对应 CS336 作业 4。
8. [Instruction Tuning (SFT)](/learn/llms-from-scratch/instruction-tuning-sft) 与 [DPO: Direct Preference Optimization](/learn/llms-from-scratch/dpo)：对应教材第 7 章；CS336 作业 5。
9. [使用 LoRA & QLoRA 进行 Fine-Tuning](/learn/llm-engineering/fine-tuning-lora)：对应教材附录 E。
10. [Evaluation：Benchmarks、Evals、LM Harness](/learn/llms-from-scratch/evaluation)：对应 CS336 中的专题讲座。
