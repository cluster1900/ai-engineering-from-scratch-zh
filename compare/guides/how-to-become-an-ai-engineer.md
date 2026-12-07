---
slug: how-to-become-an-ai-engineer
type: guide
title: "2026 年如何成为 AI 工程师：免费学习路线图"
description: "10 步成为 AI 工程师：软件基础、数学、机器学习、深度学习、LLM 应用、Agent 与生产运维。每一步均附免费课程与耗时。"
phrase: "how to become an ai engineer"
searches: 1300
difficulty: 8
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-23"
updated: 2026-12-04
lessons:
  - phases/00-setup-and-tooling/13-python-for-ai-engineering
  - phases/00-setup-and-tooling/02-git-and-collaboration
  - phases/01-math-foundations/01-linear-algebra-intuition
  - phases/01-math-foundations/04-calculus-for-ml
  - phases/01-math-foundations/06-probability-and-distributions
  - phases/02-ml-fundamentals/01-what-is-machine-learning
  - phases/02-ml-fundamentals/02-linear-regression
  - phases/02-ml-fundamentals/09-model-evaluation
  - phases/03-deep-learning-core/03-backpropagation
  - phases/03-deep-learning-core/11-intro-to-pytorch
  - phases/07-transformers-deep-dive/02-self-attention-from-scratch
  - phases/10-llms-from-scratch/01-tokenizers
  - phases/10-llms-from-scratch/04-pre-training-mini-gpt
  - phases/11-llm-engineering/01-prompt-engineering
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/10-evaluation
  - phases/11-llm-engineering/13-production-app
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/13-tools-and-protocols/06-mcp-fundamentals
  - phases/17-infrastructure-and-production/13-llm-observability
  - phases/17-infrastructure-and-production/20-shadow-canary-progressive
sources: []
faq:
  - q: "AI 工程师日常做什么工作？"
    a: "AI 工程师把模型能力转化为经过评测、安全可靠且成本可控的产品功能。日常工作包括：用 Prompt、Schema、检索和工具塑造模型行为；建设评测集与安全护栏（Guardrails）；权衡质量、延迟与成本；以及通过灰度发布上线并随时具备回滚能力。"
  - q: "成为一名 AI 工程师需要多长时间？"
    a: "本页无法承诺具体天数。本课程只标注课程学习时长：软件基础约 12 小时，构建 AI 应用约 13 小时，每条职业方向路线约 12 至 15 小时；如果你再学习从零造模型的各个 Phase，则需要更多时间。动手做项目和反复练习的时间另计。"
  - q: "成为 AI 工程师必须有相关学位或深厚的数学功底吗？"
    a: "这条路径上的工作需要的是“能干活的实用知识”，而非一纸文凭：Python、能建立几何直觉的线性代数、足以看懂链式法则的微积分，以及基础概率论。数学 Phase 会用代码带你掌握这些内容。至于具体雇主是否要求学历，那是雇主的决定，本页无法代为表态。"
  - q: "AI 工程师和机器学习工程师（ML Engineer）有什么区别？"
    a: "不同公司的岗位头衔各有差异。按本课程的界定，AI 工程师主要是在现有模型之上构建产品：检索、工具集成、Agent、评测与生产运维；主导基础模型训练本身则被划在应用路线之外。机器学习工程师则更常亲手训练和调优模型。"
  - q: "软件工程师可以转型做 AI 工程师吗？"
    a: "完全可以，而且起点优势明显。你已经具备代码仓库管理、测试和部署发布的工程习惯。可以直接从第 6 步“构建 LLM 应用”入手，遇到解释不清的底层现象时，再回头补数学、机器学习和 Transformer 步骤。各条职业路线都是叠加在工程底座之上的，而不是用来替代它。"
---

要成为一名 AI 工程师，先打牢软件工程基本功，再通过亲手实现小型模型理解底层原理，然后把大部分时间投入到构建与评测真实的 LLM 应用和 Agent 上，最后打磨出一个能当面跑给别人看的完整项目。下面十个步骤按此顺序展开，每一步都附上了对应的免费课程。

本指南由 AI Engineering from Scratch 的维护者撰写，文中链接的所有课程均来自本课程体系。各项时长均直接取自课程文件标注的预估时间：单节课程页上的学时以及[学习路径](/learning-paths)页面上的路径总时长；各 Phase 的总小时数是我们在 2026 年 12 月 4 日对该 Phase 内所有课程标注时长的加总。这些数字仅包含学习课程本身的时间。学完某条路径证明的是你的构建能力，并不保证就业。

## 这份工作具体做什么

用本课程的话来说，应用型 AI 工程师的使命是：交付有据可查、具备清晰契约、评测体系、安全护栏、成本控制与发布机制的 LLM 功能。这一岗位的常见头衔包括 Applied AI Engineer、LLM Engineer 和 AI Product Engineer。工作中反复出现四件事：

- 通过 Prompt、结构化 Schema、上下文管理、检索和工具来塑造模型行为。
- 围绕产品需求定义评测集与安全护栏（Guardrails）。
- 在质量、延迟、成本与运维风险之间做出权衡。
- 通过生产级接口和受控的渐进发布阶段完成上线。

## 十步学习路线

1. **打牢软件工程基本功。** 版本控制、环境管理、调试、测试、安全与发布。AI 系统首先会以普通软件的方式出故障。路径：[软件工程基础](/learning-paths#software-fundamentals)（13 节课，730 分钟）。建议从[面向 AI 工程的 Python](/learn/setup-and-tooling/python-for-ai-engineering)（约 120 分钟）和[Git & Collaboration](/learn/setup-and-tooling/git-and-collaboration)开始。

2. **学习真正用得上的数学。** 向量与矩阵、导数与链式法则、概率论。目标是用代码把每个概念实现一遍，而不是为了应试。阶段：[Math Foundations](/phase/math-foundations)（约 32 小时）。建议从[Linear Algebra 直觉](/learn/math-foundations/linear-algebra-intuition)（约 60 分钟）、[Machine Learning 微积分](/learn/math-foundations/calculus-for-ml)（约 60 分钟）和[概率与分布](/learn/math-foundations/probability-and-distributions)（约 75 分钟）入手。

3. **掌握经典机器学习。** 训练模型、正确切分数据集并诚实地评估效果，这些习惯将贯穿后续所有工作。阶段：[ML Fundamentals](/phase/ml-fundamentals)（约 32 小时）。建议从[什么是 Machine Learning](/learn/ml-fundamentals/what-is-machine-learning)、[Linear Regression](/learn/ml-fundamentals/linear-regression)（约 90 分钟）和[Model Evaluation](/learn/ml-fundamentals/model-evaluation)开始。

4. **先手写神经网络，再使用框架。** 亲手实现一次反向传播（Backpropagation）之后，PyTorch 就不再是黑箱。阶段：[Deep Learning Core](/phase/deep-learning-core)（约 19 小时）。核心课程：[从零实现 Backpropagation](/learn/deep-learning-core/backpropagation)（约 120 分钟）与[PyTorch 入门](/learn/deep-learning-core/intro-to-pytorch)（约 75 分钟）。

5. **从内部理解 Transformer 与大语言模型。** 亲手实现 Attention、Tokenizer 和一个小型 GPT。工作中你可能不需要从头训练大模型，但你一定需要排查它们的异常行为，而这一步正是排障能力的基础。课程：[从零实现 Self-Attention](/learn/transformers-deep-dive/self-attention-from-scratch)（约 90 分钟）、[Tokenizers: BPE, WordPiece, SentencePiece](/learn/llms-from-scratch/tokenizers)（约 90 分钟）以及[从零 Pre-Training 一个 Mini GPT](/learn/llms-from-scratch/pre-training-mini-gpt)（约 120 分钟）。

6. **构建 LLM 应用。** 这是日常工作的核心：Prompt、结构化输出、Embeddings、检索、评测、安全护栏与成本控制。路径：[构建与部署 AI 应用](/learning-paths#building-and-deploying)（12 节课，780 分钟）。核心课程：[Prompt Engineering](/learn/llm-engineering/prompt-engineering)、[RAG](/learn/llm-engineering/rag)、[LLM 应用的评估与测试](/learn/llm-engineering/evaluation)以及[构建生产级 LLM 应用](/learn/llm-engineering/production-app)（约 120 分钟）。

7. **构建 Agent 与工具生态。** 让模型带着工具在循环中工作，并用标准协议将其接入其他系统。路线：[智能体系统工程](/learning-paths#career-route-agentic-ai-engineer)（14 节课，865 分钟）。建议从[Agent Loop：Observe、Think、Act](/learn/agent-engineering/the-agent-loop)（约 60 分钟）和[MCP 基础](/learn/tools-and-protocols/mcp-fundamentals)（约 55 分钟）起步。

8. **学会上线发布与生产运维。** 链路追踪（Tracing）、渐进发布、故障响应与成本治理。一个只能在笔记本上跑通的功能只是起点，远不是终点。阶段：[Infrastructure and Production](/phase/infrastructure-and-production)（约 31 小时）。建议从[LLM 可观测性 Stack 选择](/learn/infrastructure-and-production/llm-observability)（约 60 分钟）和[LLMs 的 Shadow Traffic、Canary Rollout 和 Progressive Deployment](/learn/infrastructure-and-production/shadow-canary-progressive)开始。

9. **选定一个细分方向深入钻研。** 本课程在公共底座之上提供了六条[职业路线](/learning-paths#career-routes)：大模型产品工程（885 分钟）、智能体系统工程（865 分钟）、AI 评测与系统可靠性（750 分钟）、AI 数据与检索系统（915 分钟）、面向客户的 AI 交付与部署（865 分钟）以及开发者体验与技术布道（905 分钟）。按你每天真正想做的工作来选。

10. **选一个真实项目，一路做到交付闭环。** 围绕单个真实用户问题走完所有阶段：观察工作流、做出最小可用版本、编写评测、部署上线、收集反馈并完成至少一轮迭代优化。一个带评测数据和回滚方案的完整系统，胜过五个粗糙 Demo。完成后，结合[面试题库](/interviews)练习如何清晰阐述你的系统，并挑战一个[Capstone 综合项目](/phase/capstone-projects)。

## 两条通关路径

- **如果你是编程新手：** 请严格按顺序推进，千万不要跳过第 1 步。
- **如果你已经有软件交付经验：** 先走第 1 步和第 6 至 8 步，尽快做出一个实际应用，遇到疑问再回头补第 2 至 5 步。动手前先诚实地自检一遍：你能否配出干净的开发运行环境、用测试稳定复现故障、保证密钥不进代码库，并讲清楚一个面向模型的功能该如何做评测、兜底降级、延迟控制与成本核算？

## 常见误区

- **只囤课程不动手写代码。** 从头到尾做完一个项目，比开了十个头都更有收获。
- **跳过评测环节。** 没有评测集，你根本无法判断一次改动是变好了还是变差了。务必在调优前先建评测集。
- **一上来就套重型框架。** 先亲手写一遍 Loop、检索器和工具调用，之后再看框架，一切才会豁然开朗。
- **完全回避数学。** 你不需要研究岗那样深的数学，但至少要能读懂误差曲线、明白训练为什么发散。
- **轻视传统软件工程。** 绝大多数 AI 功能的故障都是普通软件故障：脏输入、缺测试、没回滚。
- **只晒 Demo 不给数据。** 为你做的每个系统记录质量、延迟与成本——这三组数字才是工程工作的核心。
- **把拿到证书或刷完课程当终点。** 真正有说服力的证明，是一个运行中的系统，以及你能讲透它每一条边界的能力。

{{faq}}

## 从这里开始

- 编程新手：[面向 AI 工程的 Python](/learn/setup-and-tooling/python-for-ai-engineering)。
- 已有工程经验：[Prompt Engineering](/learn/llm-engineering/prompt-engineering)，接着学 [RAG](/learn/llm-engineering/rag)。
- 想看完整版图：[路线图](/roadmap)列出了全部 20 个 Phase。
