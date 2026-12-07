# 面向本地语料库的检索智能体

> 检索智能体由两个会分别失效的部分组成：检索器是否找到正确段落，以及模型是否调用检索器，因此必须分开测试。

你的团队希望基于自有文档获得回答，并在每条结论后标出对应文件名。你搭建了一个向量库，还给智能体配了搜索工具。最初几条回答看起来不错。随后有人提了一个文档里逐字写明答案的问题，智能体却回答文档未涵盖该内容。

读完本节后，你能基于本地嵌入模型构建检索智能体，并记录每条回答的来源。你还能判断一条错误回答究竟出在检索器还是出在模型。

## 演示程序构建的内容 {#s-a-retrieval-agent-over-a-local-corpus-what-the-demo-builds}

语料库是本仓库中的六份课程文档，主题涵盖嵌入、RAG、LangGraph、智能体框架与持久执行，共约 89,600 个字符。本仓库采用 MIT 许可，因此演示程序直接就地读取这些文件，并记录它们的 SHA-256。

本演示应用了以下章节：

- [嵌入、切分器、向量库与检索器](#s-embeddings-splitters-vector-stores-and-retrievers)：切分器、向量库以及 `create_retriever_tool`。
- [工具、`ToolRuntime` 与工具错误](#s-tools-toolruntime-and-tool-errors)：模型只能看到 `ToolMessage` 的正文内容，因此必须把源文件路径写进该文本。
- [系统提示词](#s-the-system-prompt)：要求为每条结论标注引用来源，并在课程未涵盖问题时明确说明。

## 检索流水线 {#s-a-retrieval-agent-over-a-local-corpus-the-pipeline}

`nomic-embed-text` 要求每段文本前带任务前缀：文档段落用 `search_document:`，查询问题用 `search_query:`。`OllamaEmbeddings` 会原样发送传入文本 {{code langchain_ollama/embeddings.py}}，因此演示程序对它做了一层包装：

```listing
title: 嵌入模型包装类
source: capture/demos/retrieval-agent/retrieval_agent.py
lang: python
---
class NomicEmbeddings(Embeddings):
    def __init__(self, model="nomic-embed-text"):
        self.inner = OllamaEmbeddings(model=model)

    def embed_documents(self, texts):
        return self.inner.embed_documents([f"search_document: {t}" for t in texts])

    def embed_query(self, text):
        return self.inner.embed_query(f"search_query: {text}")
```

切分器将文件切为每块最多 1,000 个字符、重叠 150 个字符的文本块。`add_start_index=True` 会保留每个文本块的起始偏移量，让命中结果能定位到文件中的具体位置。向量库采用 `InMemoryVectorStore`，每次运行都会重新构建。

搜索工具通过 `create_retriever_tool` 创建。它的文档模板把路径写在方括号内，置于每段文本之前。启用 `content_and_artifact` 后，原始文档也会作为 artifact 留在消息上，脚本就能核对每条引用是否确实来自本次检索返回的内容：

```listing
title: 将检索器封装为工具
source: capture/demos/retrieval-agent/retrieval_agent.py
lang: python
---
    retriever = store.as_retriever(search_kwargs={"k": 4})
    search = create_retriever_tool(
        retriever,
        "search_lessons",
        "Search the engineering lessons. Returns the four best passages, each with its source path.",
        document_prompt=PromptTemplate.from_template("[{source}]\n{page_content}"),
        response_format="content_and_artifact",
    )
    agent = create_agent(model(), tools=[search], system_prompt=SYSTEM_PROMPT)
```

每次运行智能体之前，脚本都会先直接查询向量库并打印前四条命中结果。无论模型随后怎么做，这几行输出都能单独展示检索器自身的表现。

## 录制运行结果 {#s-a-retrieval-agent-over-a-local-corpus-the-recorded-run}

演示程序提出五个问题。其中四个在某一课程文件里有明确答案，第五个（关于该买哪块 GPU）在语料库中没有答案。程序分别使用 Qwen3 4B 和 Qwen3 8B 各运行一次。

切分得到 122 个文本块，嵌入耗时 2.2 s。对于关于 Matryoshka 嵌入的问题，排名第一的命中就是正确文件。Qwen3 8B 调用了搜索工具、给出了答案并引用了该文件：

```listing
title: 同一问题，Qwen3 8B
source: capture/lab/retrieval-agent/run-8b.log
lang: text
---
== matryoshka: How much storage does Matryoshka truncation from 1536 to 256 dimensions save, and what does it cost in accuracy?
  top-4      0.791  phases/11-llm-engineering/04-embeddings/docs/en.md @ 12305
  top-4      0.664  phases/11-llm-engineering/06-rag/docs/en.md @ 4675
  top-4      0.658  phases/11-llm-engineering/04-embeddings/docs/en.md @ 21476
  top-4      0.654  phases/11-llm-engineering/04-embeddings/docs/en.md @ 12982
  search     Matryoshka truncation from 1536 to 256 dimensions
  returned   11-llm-engineering/04-embeddings, 11-llm-engineering/06-rag, 11-llm-engineering/04-embeddings, 11-llm-engineering/04-embeddings
  answer     Requesting 256 dimensions instead of 1536 cuts storage by 6x with roughly 3-5% accuracy loss on MTEB benchmarks [phases/11-llm-engineering/04-embeddings/docs/en.md].
  cited      phases/11-llm-engineering/04-embeddings/docs/en.md
  check      cited an expected source: True; every citation was returned by a search: True
  model calls 2, prompt tokens 1802, 10.3 s
```

Qwen3 4B 拿到了完全相同的前四条命中结果，因为检索器不依赖对话模型。但它压根没有调用工具：

```listing
title: 同一问题，Qwen3 4B
source: capture/lab/retrieval-agent/run-4b.log
lang: text
note: 前四条命中结果已略去，与 Qwen3 8B 运行中完全相同。
---
== matryoshka: How much storage does Matryoshka truncation from 1536 to 256 dimensions save, and what does it cost in accuracy?
…
  answer     The lessons do not cover the topic of Matryoshka truncation, storage savings, or accuracy costs. Therefore, the lessons do not cover it [none].
  cited      nothing
  check      cited an expected source: False; every citation was returned by a search: True
  model calls 1, prompt tokens 291, 0.9 s
```

## 运行结果说明了什么 {#s-a-retrieval-agent-over-a-local-corpus-what-the-run-shows}

**我们实测了**两个模型在 Mac（Apple M1 Max，10 核，64 GiB，Ollama 0.31.1）上各运行一轮，每个模型回答五个问题。

| 问题 | 首条命中是否为正确文件 | Qwen3 4B | Qwen3 8B |
|---|---|---|---|
| 无 reducer 的字段 | 是 | 未搜索，回答未涵盖 | 未搜索，回答未涵盖 |
| Matryoshka 截断 | 是 | 未搜索，回答未涵盖 | 已搜索，引用正确文件 |
| 可靠性衰减 | 是 | 未搜索，回答未涵盖 | 已搜索，引用正确文件 |
| 检查点的键 | 是 | 未搜索，回答未涵盖 | 已搜索，引用正确文件 |
| 该买哪块 GPU | 不在语料库中 | 回答未涵盖 | 回答未涵盖 |

对语料库能够回答的全部四个问题，检索器都把正确文件排在了第一位。所有失败都是模型行为导致的。Qwen3 4B 每次都直接凭 prompt 自行作答，从未调用 `search_lessons`。Qwen3 8B 在 reducer 问题上跳过了一次搜索。两个模型写出的每一条引用，都确属该次运行中检索返回过的文件。

因此，当回答声称文档未涵盖某个问题时，先在 trace 里检查有没有工具调用，再去调优检索器。没有发起搜索的运行是模型问题，发起了搜索却拿到错误段落的运行才是检索器问题。

```takeaways
- 把源文件路径写进每段检索文本的正文，因为模型只能看到这部分文本。
- 将原始文档保留在消息 artifact 中，并据此逐条核对模型的引用。
- 在每条回答旁记录检索器的前几条命中结果，便于单独检验检索器。
- 在调整切分策略或嵌入模型之前，先确认模型是否调用了检索工具。
- 按所用嵌入模型的要求加上任务前缀。
```

Sources: capture/demos/retrieval-agent/retrieval_agent.py, capture/demos/retrieval-agent/run.sh, capture/demos/retrieval-agent/README.md; capture/lab/retrieval-agent/run-4b.log, capture/lab/retrieval-agent/run-8b.log, capture/lab/retrieval-agent/run-4b.jsonl, capture/lab/retrieval-agent/run-8b.jsonl, capture/lab/retrieval-agent/corpus.txt, capture/lab/summary/demos-mac.json; libs/core/langchain_core/tools/retriever.py at langchain-core 1.8.0; langchain_ollama/embeddings.py at langchain-ollama 1.1.0.
