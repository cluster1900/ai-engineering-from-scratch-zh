---
slug: roadmap-sh-ai-engineer-vs-course
type: comparison
group: courses
title: "roadmap.sh AI 工程师路线图 vs 完整课程对比（2026）"
description: "对比 roadmap.sh AI 工程师路线图与完整课程的差异，并列出每个路线图主题对应的免费课程。含对比表与选型建议。"
phrase: "roadmap.sh ai engineer"
searches: 30
difficulty: 5
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04 via treg; data last updated 2026-11-14"
updated: 2026-12-04
lessons:
  - phases/10-llms-from-scratch/01-tokenizers
  - phases/11-llm-engineering/01-prompt-engineering
  - phases/11-llm-engineering/05-context-engineering
  - phases/11-llm-engineering/03-structured-outputs
  - phases/11-llm-engineering/09-function-calling
  - phases/11-llm-engineering/15-prompt-caching
  - phases/11-llm-engineering/04-embeddings
  - phases/11-llm-engineering/06-rag
  - phases/11-llm-engineering/07-advanced-rag
  - phases/11-llm-engineering/08-fine-tuning-lora
  - phases/14-agent-engineering/01-the-agent-loop
  - phases/13-tools-and-protocols/06-mcp-fundamentals
  - phases/13-tools-and-protocols/07-building-an-mcp-server
  - phases/11-llm-engineering/10-evaluation
  - phases/17-infrastructure-and-production/13-llm-observability
  - phases/11-llm-engineering/12-guardrails
  - phases/14-agent-engineering/27-prompt-injection-defense
sources:
  - https://roadmap.sh/ai-engineer
  - https://github.com/DataTalksClub/llm-zoomcamp
  - https://github.com/rohitg00/ai-engineering-from-scratch
faq:
  - q: "roadmap.sh 的 AI Engineer 路线图是免费的吗？"
    a: "路线图页面本身未标注收费。在 2026 年 12 月 4 日访问时，无需登录即可打开路线图本体。页面同时包含“Track progress”按钮、Projects 标签页、AI Tutor 链接以及合作方付费课程的说明，因此路线图周边的一些功能可能需要账号或付费。"
  - q: "只看 roadmap.sh 的 AI Engineer 路线图就足以成为 AI 工程师吗？"
    a: "在我们看来，单靠它还不够。该页面是一张包含 200 多个主题节点的地图。2026 年 12 月 4 日查看时，点击其中的 Chunking 节点只展开了一段简介、AI Tutor 按钮和若干外部文章与课程链接，而 Projects 标签页下仅列出了 1 个项目。你仍然必须亲自动手构建。任何路线图或课程都无法保证就业。"
  - q: "roadmap.sh 要求学习者从零构建模型吗？"
    a: "不要求。其页面将 AI 工程师定义为“使用预训练模型和现有 AI 工具，而不从零构建模型”的人，并将其与 AI 研究员、ML 工程师区分开来。它涵盖的主题集中在 Prompt、上下文、Embeddings、检索、Agent、Model Context Protocol、多模态 API、评测与安全。"
  - q: "我应该跟着路线图学，还是上一门完整课程？"
    a: "两者都用，但精力要分配清楚。先花一点时间看一遍路线图，了解整个领域的版图并标出自己已经掌握的部分；然后把主要时间投入到一门课程或实际项目中，因为能力是在写代码时形成的；每隔几周再回到路线图查漏补缺。"
  - q: "哪门课程的范围和 roadmap.sh 最接近？"
    a: "如果只看应用层范围，DataTalks.Club 的 LLM Zoomcamp 非常贴近：这是一门免费的 10 周课程，覆盖检索、向量搜索、Agent、评测与监控。AI Engineering from Scratch 在 LLM 工程、工具协议和 Agent 等 Phase 中覆盖了同样的应用层主题，同时补上了路线图刻意省略的从零构建模型部分。"
---

roadmap.sh 的 AI Engineer 路线图是一张知识地图：200 多个主题节点勾勒出一名应用型 AI 工程师应该掌握的技能全貌。完整课程则是学习材料本身，包含原理讲解、可运行代码以及掌握度检验。用路线图来规划方向和查漏补缺，用课程把每一个主题真正学透。

## roadmap.sh AI 工程师路线图与完整课程一览

下表的“完整课程”一列以 AI Engineering from Scratch 为例，因为它的细节是我们能够直接核实的；其他完整课程在篇幅和覆盖范围上会有所不同。

| | roadmap.sh AI Engineer 路线图 | 完整课程（以 AI Engineering from Scratch 为例） |
|---|---|---|
| 最适合 | 在一页之内看清整个领域全貌，并决定下一步学什么 | 把单个主题学深学透，直到能亲手写出来 |
| 它是什么 | 一份可视化路线图，标题为“Step by step guide to becoming an AI Engineer in 2026” | 按顺序编排的课程，每节配有讲解和可运行代码，绝大多数附带简短测验 |
| 覆盖范围 | 基于预训练模型的应用层开发，“不从零构建模型” | 同时涵盖模型底层构建（数学、神经网络、Transformer、预训练）与应用层工程 |
| 规模 | 页面数据中包含 200 多个带标签节点 | 542 节课，分为 20 个 Phase |
| 列举的工具 | 点名了大量具体产品，如 Pinecone、Chroma、Qdrant、Langfuse、LangSmith 和 Ollama | 先讲清底层机制，再说明生产级工具在何处承担相同职责 |
| 动手实践 | 设有 Projects 标签页（列出了 1 个项目）和 AI Tutor；每个主题展开为简短说明与外部资源链接 | 每节课都配代码，另有 79 个带本地评分器的项目与 Capstone 综合项目 |
| 进度追踪 | 提供 Track progress 按钮 | 站点路线图页面支持本地记录进度；可通过 Tutor Skill 进行定级测验 |
| 价格 | 路线图页面未标注价格 | 免费 |
| 页面显示的社区规模 | 53K 名 Discord 成员、超过 320 万注册用户 | 一个 GitHub 仓库；README 中未列出论坛或 Discord |
| 最近更新 | 页面标记给出的修改日期为 2026-11-30 | README 中未注明 |

roadmap.sh 一列的所有数据均来自其 AI Engineer 页面（阅读于 2026-12-04）。节点数量由我们根据该页面数据中的标签统计得出，其中包含分区标题。本页由 AI Engineering from Scratch 的维护者撰写，因此阅读课程一列时请将其视为发布方对自身作品的介绍。

## 如何选择

### 何时选择路线图

- 你刚进入这个领域，在挑选任何学习资料之前需要先了解全景。
- 你已有软件开发经验，只需要一份应用层技能清单。路线图自身对这个岗位的定义就是“善用预训练模型，而非从头造模型”。
- 你想快速熟悉市面上的产品名称。路线图列出了具体的向量数据库、可观测性工具、模型服务商和 Agent SDK，有助于读懂招聘 JD。
- 你现在只有二十分钟，而不是二十小时。一份路线图一次就能浏览完。
- 你希望和庞大的人群一起学习。该页面展示了规模可观的 Discord 社区与注册用户群。

### 何时选择完整课程

- 你已经知道要学什么，希望每个主题都有成体系的讲解和代码。2026 年 12 月 4 日查看时，路线图中的 Chunking 节点只展开了一段简介、AI Tutor 按钮和外部文章与课程链接。
- 你需要能跑起来的代码。课程会给你一个可运行的检索器、工具调用或 Agent Loop，方便你修改、破坏并观察现象。
- 你希望有一条经过编排的学习顺序，每节课都明确列出前置知识。
- 你希望通过测验或带评分器的项目检验自己是否真的掌握。

### 何时两者结合使用

这才是最常见的用法。打开路线图，勾掉你已经能讲清楚的节点，把剩下的节点带到课程里逐个攻克。本页末尾的对照表已经帮你把路线图主题和本课程一一对应好了。

## 本课程体系相对薄弱的地方

- **体量庞大。** 路线图一页就能看完，而本课程有 542 节课；只想学应用层的读者必须自己挑选子集。
- **大量内容超出了路线图的范围。** 路线图明确表示 AI 工程师不需要从零造模型。本课程中关于数学、经典机器学习和预训练的 Phase 对应用岗位属于选修，你可以直接跳过。
- **提到的商业产品更少。** 要了解当下有哪些向量数据库或 Tracing 工具，路线图的信息更全。本课程更侧重讲清机制，点名的厂商工具较少。
- **社区更小。** 路线图页面有庞大的 Discord 和用户社区；本课程只有一个 GitHub 仓库，没有专门论坛。
- **地图颗粒度更粗。** 本站的[路线图页面](/roadmap)展示的是 20 个 Phase 的关系图，而 roadmap.sh 细化到了单个技能点和工具。
- **其他课程可能更契合你的节奏。** 如果你想要严格对标应用层、带有截止日期和结业证书的同期班课程，LLM Zoomcamp 这类课程与路线图更加直接匹配。可参考[免费课程列表](/compare/best-free-ai-engineering-courses)。

## 路线图留给你自己完成的部分

路线图只负责列出主题并指向外部链接。在 2026 年 12 月 4 日我们查看的页面上，每个主题点开后只有简短描述、外部资源链接和 AI Tutor 按钮，而实战练习被单独放在仅含 1 个项目的 Projects 标签页中。判断自己有没有真懂的唯一办法，是把每个主题亲手实现一遍。跟着一门课程做是一种方法，对照着路线图做自己的项目则是另一种方法。

{{faq}}

## 通过动手构建来学习

下面每一行都将 roadmap.sh AI Engineer 路线图上的主题对应到本课程中的相应章节：

- **How LLMs Work、Tokens：** [Tokenizers: BPE, WordPiece, SentencePiece](/learn/llms-from-scratch/tokenizers)。
- **Prompt Engineering：** [Prompt Engineering：技术与模式](/learn/llm-engineering/prompt-engineering)。
- **Context Engineering：** [Context Engineering：窗口、预算、Memory 与 Retrieval](/learn/llm-engineering/context-engineering)。
- **Structured Output、Function Calling：** [结构化输出](/learn/llm-engineering/structured-outputs) 与 [Function Calling 与 Tool Use](/learn/llm-engineering/function-calling)。
- **Prompt Caching：** [Prompt Caching 和 Context Caching](/learn/llm-engineering/prompt-caching)。
- **Embeddings & Vector Databases：** [Embeddings 与 Vector 表示](/learn/llm-engineering/embeddings)。
- **RAGs、Chunking、Retrieval Process：** [RAG（检索增强生成）](/learn/llm-engineering/rag) 与 [Advanced RAG](/learn/llm-engineering/advanced-rag)。
- **Fine-tuning：** [使用 LoRA & QLoRA 进行 Fine-Tuning](/learn/llm-engineering/fine-tuning-lora)。
- **Building AI Agents、ReAct Prompting：** [Agent Loop：Observe、Think、Act](/learn/agent-engineering/the-agent-loop)。
- **Model Context Protocol (MCP)、Building an MCP Server：** [MCP 基础](/learn/tools-and-protocols/mcp-fundamentals) 与 [构建 MCP Server](/learn/tools-and-protocols/building-an-mcp-server)。
- **LLM Evaluations、LLM Observability：** [LLM 应用的评估与测试](/learn/llm-engineering/evaluation) 与 [LLM 可观测性 Stack 选择](/learn/infrastructure-and-production/llm-observability)。
- **AI Safety and Ethics、Prompt Injection Attacks：** [Guardrails、安全与内容过滤](/learn/llm-engineering/guardrails) 与 [Prompt Injection 与 PVE 防御](/learn/agent-engineering/prompt-injection-defense)。
- **Multimodal AI：** [多模态 AI 阶段](/phase/multimodal-ai)。
