# 嵌入、切分器、向量库与检索器

> 检索接口位于 `langchain-core`，切分器位于 `langchain-text-splitters`，各向量库位于各自合作方包中，而智能体通过工具访问检索器。

你从 2024 年复制了一段检索示例代码。它从 `langchain.chains` 导入 `RetrievalQA`，并从 `langchain_community.vectorstores` 导入向量库。第一个导入在当前固定版本下会报错，第二个来自一个已停止维护的包。

读完本节后，你能说出固定版本下检索流水线每个组件所在的包。你还能离线构建这条流水线，并将其作为工具交给智能体。

## 各组件所在的包 {#s-embeddings-splitters-vector-stores-and-retrievers-where-each-piece-lives}

**检索器（Retriever）：** 具备 `invoke(query)` 方法并返回 `Document` 对象列表的对象。它的基类是 `langchain-core` 中的 `BaseRetriever`。

0.x 命名空间曾把加载器、切分器、向量库和链塞在同一个包里。在固定版本下，它们分散在五个位置：

| 组件 | 固定版本所在包 | 包含内容 |
|---|---|---|
| `Embeddings`、`VectorStore`、`BaseRetriever`、`Document` | `langchain-core` 1.8.0 | 基类、`InMemoryVectorStore`、`DeterministicFakeEmbedding`、`create_retriever_tool` 以及索引 API |
| `init_embeddings` | `langchain` 1.5.0 | 将模型字符串（如 `openai:text-embedding-3-small`）转换为嵌入模型对象 |
| 文本切分器 | `langchain-text-splitters` 1.1.3 | `RecursiveCharacterTextSplitter`、`CharacterTextSplitter`，以及面向 Markdown、HTML、代码和 JSON 的切分器 |
| 真实向量库或嵌入模型 | 合作方包 | 例如 `langchain-chroma`、`langchain-qdrant`、`langchain-openai` 和 `langchain-ollama` |
| `MultiQueryRetriever`、`RetrievalQA`、`CacheBackedEmbeddings` | `langchain-classic` 1.0.8 {{code libs/langchain/pyproject.toml}} | 旧版链与检索器，保留用于迁移 |

这些基类位于核心包 {{code libs/core/langchain_core/retrievers.py}}。`InMemoryVectorStore` 用字典保存向量，并通过 NumPy 的余弦相似度计算得分 {{code libs/core/langchain_core/vectorstores/in_memory.py}}。`langchain.embeddings` 仅导出 `Embeddings` 和 `init_embeddings`，其文档字符串说明其余嵌入模块已迁入 `langchain-classic` {{code libs/langchain_v1/langchain/embeddings/__init__.py}}。v1 发布说明也把旧版检索器列在迁移清单中 {{docs oss/python/releases/langchain-v1}}。

PyPI 将 `langchain-community` 0.4.2 标注为最后一个版本，其仓库已归档 {{site pypi.org/project/langchain-community}}。0.x 时期的多数加载器和向量库都出自该包。Chroma 与 Qdrant 包位于主仓库的 `libs/partners` 目录下，各自独立维护版本号。对于其他任意向量库，在安装社区包之前，先查找对应的合作方包。

官方文档的 LangChain 标签页下没有检索专题页。导航栏的 Retrieval 入口打开的是一篇 Deep Agents 文档 {{docs oss/python/deepagents/retrieval}}。该页面点出两种风格：固定的先检索再回答步骤，以及由智能体自行决定何时搜索。语义搜索教程则一步步构建了本节的流水线 {{docs oss/python/langchain/knowledge-base}}。

## 采集套件中的检索流水线 {#s-embeddings-splitters-vector-stores-and-retrievers-the-pipeline-in-the-capture-kit}

[图](#fig-7-1) 展示了采集套件的这条流水线。它在索引阶段运行一次，智能体则在查询阶段每次调用工具时复用它。

```figure
id: fig-7-1
kind: flow
title: 检索采集的索引阶段与查询阶段
claim: 三个文件在索引时一次性切分为七个文本块和七条向量，之后每次 `search_docs` 调用都通过检索器查询同一个内存向量库.
caption: 从左到右读顶行看索引阶段，再读底行看单次工具调用。每个组件的包名标在方框下方。 From capture/out/39-retrieval.txt and capture/s_integrations.py.
```

### 切分器 {#s-embeddings-splitters-vector-stores-and-retrievers-the-splitter}

**文本切分器（Text splitter）：** 将文档切分成多个文本块的对象，每块最多 `chunk_size` 个字符，相邻两块之间重复 `chunk_overlap` 个字符。

`RecursiveCharacterTextSplitter` 优先按段落换行切分，其次按单行换行，最后按空格。采集套件以块大小 80、重叠 20 切分了三个短文件：

```listing
title: checkpoints.md 的前两个文本块
source: capture/out/39-retrieval.txt
lang: json
note: 七个文本块中的前两个。重叠部分为 `keeps it in a`。
---
  {
    "source": "checkpoints.md",
    "chars": 77,
    "text": "A checkpointer saves graph state after each step. InMemorySaver keeps it in a"
  },
  {
    "source": "checkpoints.md",
    "chars": 75,
    "text": "keeps it in a dict. SqliteSaver writes it to a file, so a thread survives a"
  },
```

切分器在空格处断开，因此文本块会在句子中间结束。第一块停在 `in a`，下一块重复了这几个词。由于采集套件把文件来源传给了 `create_documents`，每个文本块都保留了所属文件的 `source` 元数据。

### 嵌入模型 {#s-embeddings-splitters-vector-stores-and-retrievers-the-embedding-model}

**嵌入模型（Embedding model）：** 具备 `embed_query` 和 `embed_documents` 方法、可将文本转换为数值向量的对象。

采集套件使用来自 `langchain-ollama` 的 `OllamaEmbeddings(model="nomic-embed-text")`，运行在 x86 服务器客户机的 Ollama 服务上。嵌入模型是真实模型，因此用到它的输出属于录制文件，标题下方一行标明了所用模型。

```listing
title: 来自 nomic-embed-text 的一条向量
source: capture/out/39-retrieval.txt
lang: json
---
{
  "dims": 768,
  "first 4": [
    0.051004,
    -0.024986,
    -0.178736,
    0.040572
  ],
  "repeat equal": true,
  "other text equal": false
}
```

每条向量包含 768 个浮点数。同一次运行中，相同文本生成了完全一致的向量，不同文本则生成了不同的向量。因为这些数值由真实模型产出，`run.py --check` 不会逐位比对它们，而是校验文件中是否存在模型声明行以及 `expect.py` 列出的字符串。

### 向量库 {#s-embeddings-splitters-vector-stores-and-retrievers-the-vector-store}

带显式 id 调用 `add_documents`，把七个文本块存为 `doc-0` 到 `doc-6`。`similarity_search_with_score` 返回文档与分数的二元组。用第一个文本块的原文直接查询时，得分为 1.0：

```listing
title: 用第一个文本块的原文执行检索
source: capture/out/39-retrieval.txt
lang: json
note: 先是查询行，接着是第一条命中结果。第二条命中结果已略去。
---
query 'A checkpointer saves graph state after each step. InMemorySaver keeps it in a':
[
  {
    "id": "doc-0",
    "source": "checkpoints.md",
    "score": 1.0,
…
```

下一条命中结果 `doc-2` 得分为 0.556317，它是同一文件的最后一个文本块。换用别的措辞查询 `Where does long-term memory live?` 时，返回了 `stores.md` 的首个文本块 `doc-3`（得分 0.683653），以及 `checkpoints.md` 的 `doc-1`（得分 0.455558）。查询 `What does a checkpointer do?` 则返回了 `doc-0`（得分 0.68785）和 `doc-2`（得分 0.507239）。

`InMemoryVectorStore` 接受 Python 函数作为 `filter`。采集套件只保留 `stores.md` 的文本块，得到了 `doc-3` 和 `doc-4`。合作方向量库各自有专属的过滤语法，因此过滤器无法在不同向量库之间直接迁移。调用 `delete(["doc-0"])` 删掉第一个文本块后，`get_by_ids` 只返回了 `doc-1`。对 `memory` 执行 `max_marginal_relevance_search` 则返回了 `doc-3` 和 `doc-2`。

## 将检索器封装为工具 {#s-embeddings-splitters-vector-stores-and-retrievers-a-retriever-as-a-tool}

**向量库检索器（Vector store retriever）：** `as_retriever()` 返回的检索器对象。它按你传入的 `search_kwargs` 在向量库上执行单次检索。

`create_agent` 没有检索专用参数。你需要交给智能体一个工具，由该工具调用检索器。采集套件用一个普通的 `@tool` 包装检索器：

```listing
title: 检索器与工具封装
source: capture/s_integrations.py
lang: python
---
    retriever = store.as_retriever(search_kwargs={"k": 1})

    @tool
    def search_docs(query: str) -> str:
        """Search the local corpus."""
        return "\n".join(f"[{d.metadata['source']}] {d.page_content}" for d in retriever.invoke(query))
```

采集套件向 Qwen3 4B 提问 `What does a checkpointer do?`。模型带着这个问题调用了一次 `search_docs`，工具返回了一个在方括号中标注来源的文本块：

```listing
title: 工具调用及其返回结果
source: capture/out/47-retrieval-agent.txt
lang: json
note: 仅展示 ToolMessage。之前的模型调用和之后的回答已略去。
---
    "type": "ToolMessage",
    "content": "[checkpoints.md] A checkpointer saves graph state after each step. InMemorySaver keeps it in a",
    "name": "search_docs",
    "id": "<uuid-3>",
    "tool_call_id": "<uuid-2>",
    "status": "success"
```

检索器返回了 7 块中的第 0 块，即 `checkpoints.md` 的首个文本块，正好回答了这个问题。模型据此作答：`A checkpointer saves the graph state after each step. For example, the InMemorySaver keeps the state in memory.`。由于设置的是 `k=1`，模型只看到了这一个文本块。该文本块在 `keeps it in a` 处截断，而 `dict` 和 `SqliteSaver` 都在模型未拿到的 `doc-1` 中。所以这个回答本身没错，但完整度仅限于这一个文本块。

务必把来源写进结果文本里。模型只能看到 `ToolMessage` 的内容，因此只有工具把文件名写进这段文本，模型才可能正确引用文件。核心包还提供 `create_retriever_tool`，能根据检索器、名称和描述构建同类工具 {{code libs/core/langchain_core/tools/retriever.py}}。设置 `response_format="content_and_artifact"` 时，它还会把原始文档列表保留在消息的 artifact 中。

索引阶段与查询阶段承担的工作不同。采集套件在智能体运行前把每个文本块一次性嵌入完成。之后每次工具调用只需嵌入查询本身。支持持久化的向量库（例如带服务端的合作方向量库）能在进程重启后保留索引阶段的工作成果，而 `InMemoryVectorStore` 在进程结束时就会丢失它们。

```takeaways
- 从 `langchain_core` 导入检索基类，从 `langchain_text_splitters` 导入切分器。
- 安装 `langchain-community` 之前，先查找对应向量库的合作方包。
- 通过工具把检索器交给智能体，并将来源文件名写入返回文本中。
- 评判模型回答之前，先查看检索器实际返回了哪些文本块。
- 在索引阶段把语料库一次性嵌入完毕，不要放到智能体运行循环内部。
```

Sources: capture/s_integrations.py, capture/out/39-retrieval.txt, capture/out/47-retrieval-agent.txt; libs/core/langchain_core/retrievers.py, libs/core/langchain_core/vectorstores/in_memory.py, libs/core/langchain_core/vectorstores/base.py, libs/core/langchain_core/tools/retriever.py, libs/langchain_v1/langchain/embeddings/__init__.py, and libs/partners at langchain==1.5.0; libs/partners/ollama/langchain_ollama/embeddings.py at langchain-ollama 1.1.0; docs.langchain.com at docs commit 04d4d4a (oss/python/releases/langchain-v1, oss/python/deepagents/retrieval, oss/python/langchain/knowledge-base); the archived langchain-community repository, read 2026-11-14.
