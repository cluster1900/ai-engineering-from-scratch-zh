# راهبرد چانکنگ RAG

> چانکنگ 配置 بر روی کیفیت چکش تاثیر مشابه انتخاب مدل ایمبدنگ است ((Vetara NAACL 2025) 👇

**类型：**ساخت
**语言：**پیتون
**先修要求：**مرحله 5 · 14(استفاده از اطلاعات) ، مرحله 5 · 22(نمادها گنجانده شده)
**时间：**حدود 60 دقیقه

## 问题

شما یک قرارداد 50 صفحه را وارد سیستم RAG می کنید. کاربران می پرسند: 终止条款是什么? retriever 返回封面页面.为什么? چون مدل در 512-Token chunks 上训练的, و终止条款位于第20页,跨越分页, و没有把它与查询 关联起来的局部关键词.

حل نیست  خرید یک مدل بهتر ادغام                                                                                                                                                                                                                                                          

شاخص فبروری 2026 نتایج شگفت انگیزی را نشان داد:

- مطالعه 2026 Vectara:تکنیک 512-تکنیک تکراری  شکست خورد ازتکنیک معنوی، نرخ دقیق 69٪ → 54٪
- اسپلاد + میسترال-8B در سوالات طبیعی 上:پوشش  هیچ سود قابل اندازه گیری ای را به ارمغان نمی آورد
- کلیف کنستکس: پاسخ 质量在约2,500 个语境代币 附近急剧下降。

 واضح مشاهده  پاسخ                                                                                                                                                                                                                                                            

## 概念

![在同一段落上可视化六种 chunking 策略](../assets/chunking.svg)

**Fixed chunking。**هر N 个字符或代币 切分一次――最简单的基线――会在句子中断――压缩性好,一致性差――

**Recursive。**          `RecursiveCharacterTextSplitter`✿اولاولاول`\n\n`تقسیم، دوباره`\n`، دوباره`.`,再按空格──能够干净地倒退──2026 سال

**Semantic。**هر جمله را دربرگیر کنید. محاسبه کنید. شبیه سازی بین جمله های همسایه. در شباهت پایین تر از حد تقسیم محلی. حفظ توافق موضوع.

**Sentence。**按句子边界分割──每个句子 一个句子,或 N个句子的窗口──以一小部分成本,在约5k टोकन以内接近语义分断──

**Parent-document。**存储小的儿童块 用于检索,同时存储更大的父母块 用于上下文──通过孩子 检索; 回归父母──优雅降级: حتی بچه های بد,仍然会回归合理的父母──

**Late chunking（2024）。**پیش در سطح توکن ایمبده 整个文档, سپس把 توکن ایمبده ها مجموعه 成 ٹک ٹک ایمبده ها.

**Contextual retrieval（Anthropic，2024）。**给每一段 前置一段由LLM 生成的摘要,说明它在文档中的位置(این بخش بخش بخش 3.2 از بند های پایان دادن است...)  在人类学 自己的基准中带来 35-50% 的检索提升──索引成本高──

### تمام قوانین متفق بودن

让 اندازه قطعه 匹配 نوع سوال:

| Query type | Chunk size |
|------------|-----------|
| Factoid（“CEO 的名字是什么？”） | 256-512 tokens |
| Analytical / multi-hop | 512-1024 tokens |
| Whole-section comprehension | 1024-2048 tokens |

نویڈیا 2026 معیار                                                                                                                                                                                                                                                            


```figure
n5-chunk-cuts
```

## ساختش

### مرحله ی اول: قطع کردن ثابت و تکراری

```python
def chunk_fixed(text, size=512, overlap=0):
    step = size - overlap
    return [text[i:i + size] for i in range(0, len(text), step)]


def chunk_recursive(text, size=512, seps=("\n\n", "\n", ". ", " ")):
    if len(text) <= size:
        return [text]
    for sep in seps:
        if sep not in text:
            continue
        parts = text.split(sep)
        chunks = []
        buf = ""
        for p in parts:
            if len(p) > size:
                if buf:
                    chunks.append(buf)
                    buf = ""
                chunks.extend(chunk_recursive(p, size=size, seps=seps[1:] or (" ",)))
                continue
            candidate = buf + sep + p if buf else p
            if len(candidate) <= size:
                buf = candidate
            else:
                if buf:
                    chunks.append(buf)
                buf = p
        if buf:
            chunks.append(buf)
        return [c for c in chunks if c.strip()]
    return chunk_fixed(text, size)
```

### 步骤 2: شکستن معنوی

```python
def chunk_semantic(text, encoder, threshold=0.6, min_chars=200, max_chars=2048):
    sentences = split_sentences(text)
    if not sentences:
        return []
    embs = encoder.encode(sentences, normalize_embeddings=True)
    chunks = [[sentences[0]]]
    for i in range(1, len(sentences)):
        sim = float(embs[i] @ embs[i - 1])
        current_len = sum(len(s) for s in chunks[-1])
        if sim < threshold and current_len >= min_chars:
            chunks.append([sentences[i]])
        else:
            chunks[-1].append(sentences[i])

    result = []
    for group in chunks:
        text_group = " ".join(group)
        if len(text_group) > max_chars:
            result.extend(chunk_recursive(text_group, size=max_chars))
        else:
            result.append(text_group)
    return result
```

در حوزه ي تو`threshold`خیلی بالا... خیلی پایین... یه قطعه بزرگ...

### 步骤 3: سند والدین

```python
def chunk_parent_child(text, parent_size=2048, child_size=256):
    parents = chunk_recursive(text, size=parent_size)
    mapping = []
    for p_idx, parent in enumerate(parents):
        children = chunk_recursive(parent, size=child_size)
        for child in children:
            mapping.append({"child": child, "parent_idx": p_idx, "parent": parent})
    return mapping


def retrieve_parent(child_query, mapping, encoder, top_k=3):
    child_embs = encoder.encode([m["child"] for m in mapping], normalize_embeddings=True)
    q_emb = encoder.encode([child_query], normalize_embeddings=True)[0]
    scores = child_embs @ q_emb
    top = np.argsort(-scores)[:top_k]
    seen, parents = set(), []
    for i in top:
        if mapping[i]["parent_idx"] not in seen:
            parents.append(mapping[i]["parent"])
            seen.add(mapping[i]["parent_idx"])
    return parents
```

关键洞察: به والدین 去重──多个孩子可能映射到同一个父母;全部回归会浪费上下文──

### 步骤 4: بازیافت زمینه ای (آنتروپک الگوی)

```python
def contextualize_chunks(document, chunks, llm):
    context_prompts = [
        f"""<document>{document}</document>
Here is the chunk to situate: <chunk>{c}</chunk>
Write 50-100 words placing this chunk in the document's context."""
        for c in chunks
    ]
    contexts = llm.batch(context_prompts)
    return [f"{ctx}\n\n{c}" for ctx, c in zip(contexts, chunks)]
```

索引                                                                                                                                                                                                                                                              

### مرحله 5: ارزیابی

```python
def recall_at_k(queries, corpus_chunks, encoder, k=5):
    chunk_embs = encoder.encode(corpus_chunks, normalize_embeddings=True)
    hits = 0
    for q_text, gold_idxs in queries:
        q_emb = encoder.encode([q_text], normalize_embeddings=True)[0]
        top = np.argsort(-(chunk_embs @ q_emb))[:k]
        if any(i in gold_idxs for i in top):
            hits += 1
    return hits / len(queries)
```

همیشه معیار است. بهترین استراتژی های بدن شما ممکن است با هر پست وبلاگ شما مطابقت نداشته باشد.

## 陷

- **只在 factoid queries 上评估 chunking。**سوالات چند تا 会揭示 بسیار متفاوت优胜者―― استفاده بر اساس نوع سوال 分层的 eval set――
- **没有最小尺寸的 semantic chunking。**۴۰ تاکن رو به وجود آورد`min_tokens`
- **把 overlap 当作 cargo cult。**در سال 2026، تحقیقات نشان می دهد که تعادل ها معمولاً سود کم را به همراه می آورد، اما باعث می شود هزینه های شاخص دو برابر شود.
- **没有 min/max 约束。**5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا تا 5 تا 5 تا تا 5 تا تا 5 تا تا 5 تا تا 5 تا تا 5 تا تا 5 تا تا 5 تا تا 5 تا تا 5 تا تا 5 تا تا 5 تا 5 تا تا 5 تا 5 تا 5 تا تا 5 تا تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا تا تا 5 تا 5 تا تا تا تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا 5 تا تا تا 5 تا 5 تا تا تا تا 5 تا 5 تا تا تا تا تا 5 تا 5 تا تا تا تا تا 5 تا 5 تا 5 تا تا تا تا تا 5 تا 5 تا تا تا تا 5 تا 5 تا تا تا 5 تا 5 تا تا تا تا 5 تا 5 تا تا تا تا تا تا تا تا تا تا 5 تا تا تا تا تا تا تا تا تا تا
- **跨 doc chunking。**永远不要让一个片 跨越两个文档――始终按doc chunking,然后再合并――

## استفاده کن

سال 2026:

| Situation | Strategy |
|-----------|----------|
| First build, unknown corpus | Recursive, 512 tokens, no overlap |
| Factoid QA | Recursive, 256-512 tokens |
| Analytical / multi-hop | Recursive, 512-1024 tokens + parent-document |
| Heavy cross-reference（contracts, papers） | Late chunking or contextual retrieval |
| Conversational / dialog corpus | Turn-level chunks + speaker metadata |
| Short utterances（tweets, reviews） | One document = one chunk |

از 512 تکرار شروع کنید. در 50 سوال ارزیابی تنظیم بالا اندازه گیری یادآوری.

## تحویلش بده

保存为 `outputs/skill-chunker.md`:

```markdown
---
name: chunker
description: Pick a chunking strategy, size, and overlap for a given corpus and query distribution.
version: 1.0.0
phase: 5
lesson: 23
tags: [nlp, rag, chunking]
---

Given a corpus (document types, avg length, domain) and query distribution (factoid / analytical / multi-hop), output:

1. Strategy. Recursive / sentence / semantic / parent-document / late / contextual. Reason.
2. Chunk size. Token count. Reason tied to query type.
3. Overlap. Default 0; justify if >0.
4. Min/max enforcement. `min_tokens`, `max_tokens` guards.
5. Evaluation plan. Recall@5 on 50-query stratified eval set (factoid, analytical, multi-hop).

Refuse any chunking strategy without min/max chunk size enforcement. Refuse overlap above 20% without an ablation showing it helps. Flag semantic chunking recommendations without a min-token floor.
```

## تمرین

1. **Easy。**استفاده از ثابت ((512, 0) 、 تکراری ((512, 0) 和 تکراری ((512, 100) برای یک مقاله 20 صفحه برای انجام بخش
2. **Medium。**基于 5 文档构建 یک مجموعه ارزیابی 30 سوال. 测 recursive、semantic 和 parent-document 的 recall@5。 کدام برنده است؟ آیا این نتیجه با پست های وبلاگ مطابقت دارد؟
3. **Hard。**实现 بازیافت زمینه ای٬ اندازه گیری نسبت به خط اصلی مکرر 提升 MRR٬ گزارش شاخص هزینه٬ تماس های LLM)

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Chunk | 文档的一块 | 被 Embedding、索引和检索的子文档单元。 |
| Overlap | 安全余量 | 相邻 chunks 之间共享的 N 个 tokens；在 2026 benchmarks 中通常没用。 |
| Semantic chunking | 智能 chunking | 在相邻句子的 Embedding similarity 下降处 split。 |
| Parent-document | 两级检索 | 检索小的 children，返回更大的 parents。 |
| Late chunking | Embedding 后再 chunk | 在 Token level embed 完整 doc，再 pool 成 chunk vectors。 |
| Contextual retrieval | Anthropic 的技巧 | 在索引前，把 LLM 生成的摘要前置到每个 chunk。 |
| Context cliff | 2500-Token 墙 | RAG 中在约 2.5k context tokens 附近观察到的质量下降（2026 年 1 月）。 |

## 延伸阅读

- [Yepes et al. / LangChain — Recursive Character Splitting docs](https://python.langchain.com/docs/how_to/recursive_text_splitter/)                                                                                                                                                                                                                                                              
- [Vectara (2024, NAACL 2025). Chunking configurations analysis](https://arxiv.org/abs/2410.13070) شکستن با ادغام  انتخاب هم همین طور مهم است.
- [Jina AI — Late Chunking in Long-Context Embedding Models (2024)](https://jina.ai/news/late-chunking-in-long-context-embedding-models/) دیر تر شکنگ 论文。
- [Anthropic — Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval) استفاده از LLM 生成的上下文前带来 35-50% از بررسی ارتقاء。
- [NVIDIA 2026 chunk-size benchmark — Premai summary](https://blog.premai.io/rag-chunking-strategies-the-2026-benchmark-guide/) 根据 نوع سوال 选择 块尺寸──
