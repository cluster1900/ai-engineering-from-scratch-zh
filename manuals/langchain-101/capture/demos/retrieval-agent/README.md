# 基于本地语料库的检索智能体

这是一个基于 `create_agent` 的智能体，根据本仓库中的六份课程文档回答问题，并为每条结论标明出处文件。

## 语料库

来自 `phases/` 的六份 `docs/en.md` 课程文档，主题涵盖嵌入、RAG、LangGraph、智能体框架与持久执行。它们都属于本仓库，采用 MIT 许可证，因此无需另行复制语料。`run.sh` 会把每个文件的 SHA-256 记录在 `capture/lab/retrieval-agent/corpus.txt` 中。

## 处理流水线

- `RecursiveCharacterTextSplitter`，参数为 `chunk_size=1000`、`chunk_overlap=150` 和 `add_start_index=True`。
- 使用 `nomic-embed-text` 的 `OllamaEmbeddings`，外层封装自动加上该模型要求的 `search_document:` 和 `search_query:` 前缀。
- `InMemoryVectorStore`，每次运行时重新构建。
- `create_retriever_tool`，参数为 `k=4`，文档提示词在每段内容前附带源文件路径，并设置 `response_format="content_and_artifact"`。

每次运行智能体之前，脚本还会直接检索向量存储并打印排名前四的片段。这一行展示了检索器实际返回的内容，无论模型随后如何作答。

## 文件

- `retrieval_agent.py`：检索流水线、智能体以及五个问题（其中一个问题超出语料库范围）。
- `run.sh`：用每个模型各运行一次该智能体。

## 运行方式

```bash
./run.sh
```

`run.sh` 使用 `capture/.venv` 和监听在 `127.0.0.1:11434` 的 Ollama，所需模型为 `nomic-embed-text`、`qwen3:4b-instruct-2507-q4_K_M` 与 `qwen3:8b`。录制运行保存在 `capture/lab/retrieval-agent/` 中。
