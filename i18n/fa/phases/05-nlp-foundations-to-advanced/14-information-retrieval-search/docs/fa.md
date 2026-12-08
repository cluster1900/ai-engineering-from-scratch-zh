# بازیافت اطلاعات و جستجو

> BM25 精确但脆弱──dens 覆盖面广,但会漏掉关键词──混合 是 2026 年的默认选择──其他都是调──

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 02 (BoW + TF-IDF), Phase 5 · 04 (GloVe, FastText, Subword)
**Time:** ~75 分钟

## 问题

user输入 "چه اتفاقی می افتد اگر کسی دروغ بگوید تا پول بگیرد"،期望找到真正覆盖该情形的法条:"قسمت 420 IPC." جستجوی کلمات کلیدی 会完全错过它(没有共享词汇) ⋅ اگر گنجاندن نه در آموزش در قانون文本, جستجو معنوی نیز خواهد اشتباه کرد.

IR هر سیستم RAG است٬ هر بار جستجو٬ هر ایستگاه اسناد جستجوی مبهم است٬ پایپلائن زیرین٬٬ ساختار ساختاری در تولید در سال ۲۰۲۶ یک روش نیست٬ یک زنجیره از طریق روش های متقابل تشکیل شده است٬ هر یک از آن ها در حال گرفتن شکست یک حلقه اول٬٬

این درس هر بخش را می سازد و توضیح می دهد که هر بخش چه شکست هایی را می گیرد.

## 概念

![Hybrid retrieval: BM25 + dense + RRF + cross-encoder rerank](../assets/retrieval.svg)

چهار طبقه:

1. **Sparse retrieval (BM25)。**快,对精确匹配 很精确,但对语义 很差──运行在逆索引上──在数百万文档上每次查询 低于10ms──能正确找到法规引用、产品代码、错误信息、命名实体──
2. **Dense retrieval。**将查询和文件编码为矢量――近邻搜索――捕捉对法和语义相似性――会漏掉只差差一个字符的精确关键字匹配――使用 FAISS 或矢量 DB 时,每次查询 约50-200ms――
3. **Fusion。**合并稀和密的排列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列列
4. **Cross-encoder rerank。**از نتیجه فیوژن  در میان 30  را به کار می بریم  در میان 30  را به کار می بریم  در میان 30  را به کار می بریم  در میان هر دو  را به کار می بریم  در میان 5  را به کار می بریم  در میان 30  را به کار می بریم  در میان 30  را به کار می بریم  در میان 5  را به کار می بریم  در میان 5  را به کار می بریم  در میان هر دو  در میان 30  را به کار می بریم  در میان 30  را به کار می بریم  در میان 30  در میان 30  را به کار می بریم  در میان 5  در میان 5  در میان 5  در میان 5  در میان 5  در میان 5  در میان هر دو  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان  در میان                                                               

بازیافت 三路 (BM25 + کثافت + یادگیری-سپر، مانند SPLADE) در شاخص های 2026 در میان میان بهترین روش های استفاده از دو راه است، اما به زیرساخت شاخص های یادگیری-سپر نیاز دارد.


```figure
gx-hybrid-retrieval
```

## ساختش

### مرحله ی اول: از صفر به اتمام رساندن BM25

```python
import math
import re
from collections import Counter

TOKEN_RE = re.compile(r"[a-z0-9]+")


def tokenize(text):
    return TOKEN_RE.findall(text.lower())


class BM25:
    def __init__(self, corpus, k1=1.5, b=0.75):
        if not corpus:
            raise ValueError("corpus must not be empty")
        self.corpus = [tokenize(d) for d in corpus]
        self.k1 = k1
        self.b = b
        self.n_docs = len(self.corpus)
        self.avg_dl = sum(len(d) for d in self.corpus) / self.n_docs
        self.df = Counter()
        for doc in self.corpus:
            for term in set(doc):
                self.df[term] += 1

    def idf(self, term):
        n = self.df.get(term, 0)
        return math.log(1 + (self.n_docs - n + 0.5) / (n + 0.5))

    def score(self, query, doc_idx):
        q_tokens = tokenize(query)
        doc = self.corpus[doc_idx]
        dl = len(doc)
        freq = Counter(doc)
        score = 0.0
        for term in q_tokens:
            f = freq.get(term, 0)
            if f == 0:
                continue
            numerator = f * (self.k1 + 1)
            denominator = f + self.k1 * (1 - self.b + self.b * dl / self.avg_dl)
            score += self.idf(term) * numerator / denominator
        return score

    def rank(self, query, top_k=10):
        scored = [(self.score(query, i), i) for i in range(self.n_docs)]
        scored.sort(reverse=True)
        return scored[:top_k]
```

دو تا پارامتر هست که بايد فهميد`k1=1.5` کنترل شتاب فرکانس اصطلاح؛ ارزش越高، قدرت تکرار اصطلاح越大。`b=0.75` کنترل طول عادی سازی;0 表示忽略文档长度,1 表示完全正常化──这些默认值来自原始论文中罗伯茨顿的建议,很少需要调整──

### 步骤 2: با استفاده از دو کدگر، بازیافت کثافت

```python
from sentence_transformers import SentenceTransformer
import numpy as np


def build_dense_index(corpus, model_id="sentence-transformers/all-MiniLM-L6-v2"):
    encoder = SentenceTransformer(model_id)
    embeddings = encoder.encode(corpus, normalize_embeddings=True)
    return encoder, embeddings


def dense_search(encoder, embeddings, query, top_k=10):
    q_emb = encoder.encode([query], normalize_embeddings=True)
    sims = (embeddings @ q_emb.T).flatten()
    order = np.argsort(-sims)[:top_k]
    return [(float(sims[i]), int(i)) for i in order]
```

برای ادغام L2 عادی سازی، باعث شود محصول نقطه مانند cosine.`all-MiniLM-L6-v2`384dim، سرعت سریع، برای اکثر English بازیافت برای کافی قوی.`paraphrase-multilingual-MiniLM-L12-v2`اگر دنبال کردن بالاترین نرخ دقیق، استفاده `bge-large-en-v1.5`یا`e5-large-v2`

### 步骤 3: ادغام درجه متقابل

```python
def reciprocal_rank_fusion(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for rank, (_, doc_idx) in enumerate(ranking):
            scores[doc_idx] = scores.get(doc_idx, 0.0) + 1.0 / (k + rank + 1)
    fused = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    return [(score, doc_idx) for doc_idx, score in fused]
```

`k=60`常量来自原始RRF 论文──更高的 `k`会弱化 رتبه تفاوت ها`k` 60                                                                                                                                                                                                                                                              

### 步骤 4: جستجوی ترکیبی + رتبه بندی مجدد

```python
from sentence_transformers import CrossEncoder

reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")


def hybrid_search(query, bm25, encoder, dense_embeddings, corpus, top_k=5, pool_size=30, reranker=reranker):
    sparse_ranking = bm25.rank(query, top_k=pool_size)
    dense_ranking = dense_search(encoder, dense_embeddings, query, top_k=pool_size)
    fused = reciprocal_rank_fusion([sparse_ranking, dense_ranking])[:pool_size]

    pairs = [(query, corpus[doc_idx]) for _, doc_idx in fused]
    scores = reranker.predict(pairs)
    reranked = sorted(zip(scores, [doc_idx for _, doc_idx in fused]), reverse=True)
    return reranked[:top_k]
```

三个阶段组合在一起――BM25 找词典匹配――Dense 找语义匹配――RRF 合并两种排名,不需要分数校准――Cross-encoder 使用查询-文档对一起对 top-30 重新打分,从而捕捉双编码 错过的细粒度相关性――保留 top-5――

### مرحله 5: ارزیابی

| Metric | 含义 |
|--------|---------|
| Recall@k | 在正确 document 存在的 queries 中，它出现在 top-k 中的频率是多少？ |
| MRR (Mean Reciprocal Rank) | 第一个 relevant document 的 1/rank 的平均值。 |
| nDCG@k | 考虑 relevance 的等级差异，而不仅是 binary relevant/not。 |

براي "راگ" ، "ريتر"**Recall@k**اگر صحیح است، متن در مجموعه بازیافت نشده است، خواننده نمی تواند پاسخ دهد.

提示: برای سوالات شکست خورده، تفاوت کمیاب و رتبه بندی کثیف است. اگر یکی از آنها یک سند صحیح پیدا کرده و دیگری ندارد، پس شما با نامناسب لغت مواجه می شوید.

## استفاده کن

سال 2026:

| Scale | Stack |
|-------|-------|
| 1k-100k docs | In-memory BM25 + `all-MiniLM-L6-v2` embeddings + RRF。不需要单独 DB。 |
| 100k-10M docs | dense 使用 FAISS 或 pgvector + BM25 使用 Elasticsearch / OpenSearch。并行运行。 |
| 10M+ docs | Qdrant / Weaviate / Vespa / Milvus，带 hybrid support。在 top-30 上做 cross-encoder rerank。 |
| Best-quality frontier | 三路（BM25 + dense + SPLADE）+ ColBERT late-interaction reranking |

هرچه انتخاب کنید باید برای ارزیابی انجام شود 预留预算――先参照 بازیافت یادآوری،再参照 آخر به آخر دقت RAG―― خواننده 无法修复 بازیافت کننده 漏掉的内容――

### 2026 تولید RAG 中来之不易的经验

- **80% 的 RAG 失败可追溯到 ingestion 和 chunking，而不是 model。**团队花几周时间替换LLMs、调整提示,而检索 每三次查询 就返回错误背景──先修复 碎片──
- **Chunking strategy 比 chunk size 更重要。**تقسیم های اندازه ثابت 会破坏表、code 和 سرگوه های سرگوش شده。 احساس آگاه است یک انتخاب متذکر؛ برای اسناد فنی و دستورالعمل های محصول، بخش بندی از سیمانیک یا مبتنی بر LLM ارزش استفاده دارد。
- **Parent-doc pattern。**检索小的"چشم" برای دستیابی به دقت. وقتی چندین کودک از یک بخش والدین به صورت ظاهر، به بلاک والدین تبدیل می شوند و زمینه را حفظ می کنند.
- **k_rerank=3 通常是最优。** هر بخش اضافی از این مقدار باعث افزایش هزینه توکن و تاخیر تولید می شود، اما کیفیت پاسخ را بهبود نمی بخشد اگر برای شما k=8  هنوز بهتر از k=3 باشد، نشان دهید که رینکگر عملکرد کم است
- **HyDE / query expansion。**از سوال 生成 یک پاسخ فرضی، به آن ایمبده, دوباره بازیافت.
- **Context budget 低于 8K tokens。**اگه در اين حد بالا ادامه داشته باشه، نشان بده که حد بازيابي خيلي آسانه
- **Version everything。**قوانین پرامپ،چکنگ، مدل ادغام،ررنکر٬ هر گونه انحراف،تا به وجود می آید٬ کیفیت پاسخ را خراب می کند٬ بر اساس وفاداری٬ دقت زمینه و نرخ پاسخ داده نشده سوالات دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های CI٬ دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، و دروازه های داخلی، دروازه های داخلی، دروازه های داخلی، و دروازه های داخلی، دروازه های داخلی، و دروازه های داخلی، دروازه های داخلی، و دروازه های داخلی، دروازه های داخلی، و داخلی، و دروازه های داخلی، دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، که دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، که دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، و دروازه های داخلی، که
- **三路 retrieval（BM25 + dense + learned-sparse，如 SPLADE）优于两路方法**، این در سال 2026 استانداردهای بالا به خصوص در حال حاضر مخلوط اسم های مناسب با سوالات معنوی است. زیرساخت پشتیبانی SPLADE شاخص ها در حال حاضر آن را در حال حاضر است.

بر اساس اندازه گیری صنعت سال 2026، طراحی بازیافت منطقی می تواند هالوسیون ها را 70 تا 90 درصد کاهش دهد. بیشتر RAG ها از بازیافت بهتر بهره می برند و نه از تنظیم دقیق مدل.

## تحویلش بده

保存为 `outputs/skill-retrieval-picker.md`:

```markdown
---
name: retrieval-picker
description: 为给定 corpus 和 query pattern 选择 retrieval stack。
version: 1.0.0
phase: 5
lesson: 14
tags: [nlp, retrieval, rag, search]
---

给定 requirements（corpus size、query pattern、latency budget、quality bar、infra constraints），输出：

1. Stack。BM25 only、dense only、hybrid (BM25 + dense + RRF)、hybrid + cross-encoder rerank，或三路 (BM25 + dense + learned-sparse)。
2. Dense encoder。命名具体 model。匹配 language(s)、domain 和 context length。
3. Reranker。如果使用，命名具体 cross-encoder model。标明 rerank 会在 top-30 上额外增加 30-100ms latency。
4. Evaluation plan。Recall@10 是主要 retriever metric。MRR 用于 multi-answer。先建立 baseline，再用 incremental improvements 与它对比。

除非用户有证据证明 dense 能处理 exact matches，否则拒绝为包含 named entities、error codes 或 product SKUs 的 corpora 推荐 dense-only。对于 final top-5 决定用户答案的 high-stakes retrieval（legal、medical），拒绝跳过 reranking。
```

## تمرین

1. **Easy.**در یک 500 سند موجود بالا انجام بالا`hybrid_search`△测试 20 سوال △ مقایسه BM25 فقط٬ صرف کثافت و همبراه در 5 بالا یادآوری
2. **Medium.**添加MDR محاسبه── برای هر مورد تست مستند معتبر شناخته شده، پیدا کردن مستند صحیح در رتبه بندی BM25٬ کثافت و ترکیبی── گزارش هر نوع روش MRR──
3. **Hard.**استفاده کنید MultipleNegativesRankingLoss (Sentence Transformers) در دامنه شما بالا تنظیم دقیق یک کدگر چگال。 از 500 زوج اسناد سوال  ساخت مجموعه آموزشی。 مقایسه تنظیم دقیق پیش از پس از بازنگری。

## 关键术语
| Term | 人们通常怎么说 | 它实际是什么意思 |
|------|-----------------|-----------------------|
| BM25 | Keyword search | Okapi BM25。按 term frequency、IDF 和 length 为 documents 打分。 |
| Dense retrieval | Vector search | 将 query + doc 编码为 vectors，寻找 nearest neighbors。 |
| Bi-encoder | Embedding model | 独立编码 query 和 doc。query time 很快。 |
| Cross-encoder | Reranker model | 将 query + doc 一起编码。慢但准确。 |
| RRF | Rank fusion | 通过求和 `1/(k + rank)` 合并两个 rankings。 |
| Recall@k | Retrieval metric | relevant doc 位于 top-k 中的 queries 占比。 |

## 延伸阅读
- [Robertson and Zaragoza (2009). The Probabilistic Relevance Framework: BM25 and Beyond](https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf) BM25 的权威论述──
- [Karpukhin et al. (2020). Dense Passage Retrieval for Open-Domain QA](https://arxiv.org/abs/2004.04906) DPR، کلاسیکی دو کدگذاری
- [Formal et al. (2021). SPLADE: Sparse Lexical and Expansion Model](https://arxiv.org/abs/2107.05720) 弥合与密集差距的学会-sparse ریتر
- [Cormack, Clarke, Büttcher (2009). Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf) RRF 论文。
- [Khattab and Zaharia (2020). ColBERT: Efficient and Effective Passage Search](https://arxiv.org/abs/2004.12832) تعامل دیر 检索。
