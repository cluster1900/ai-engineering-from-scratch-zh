# مدل های گنجانده شدن  2026 深度解析

> Word2Vec برای هر کلمه یک ویکتور ارائه می دهد. مدل های مدرن برای هر بخش یک ویکتور ارائه می دهند.

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 03 (Word2Vec), Phase 5 · 14 (Information Retrieval)
**Time:** ~60 minutes

## 问题

سیستم RAG شما دارای 40٪ زمان بررسی شده است خطا بخش بندی شده است.

در سال 2026 انتخاب ادغام، به معنای باید در پنج ابعاد بر روی استفاده:

1. **Dense vs sparse vs multi-vector。**هر بخش یک ویکتور، یا هر نماد یک ویکتور، یا یک کیسه وزن کمی از کلمات
2. **语言覆盖。**单语 انگلیسی مدل ها 在纯英文 任务上仍然胜出──多语言模型 在 corpus 混合时胜出──
3. **Context length。**512 توکن در مقابل 8,192 در مقابل 32,768، و ظرفیت واقعی فعال معمولا تنها 60-70% از حداکثر ارزش مشخص می شود.
4. **Dimension budget。**3,072 个 کامل دقیق شناور = هر ویکتور 12 KB── تا 100M ویکتور 时, هزینه ذخیره سازی 1300 دلار / ماه── ماتریوشکا تراکم می تواند آن را کاهش 4×──
5. **Open vs hosted。**وزن باز به معنی کنترل شما استیک و داده ها است. میزبان به معنی کنترل شما با تغییر همیشه آخرین است.

این کلاس این روش ها را مشخص می کند، اجازه دهید شما بر اساس شواهد انتخاب کنید، نه بر اساس آنچه در فصل گذشته مورد استفاده قرار گرفته است.

## 概念

![Dense, sparse, and multi-vector embeddings](../assets/embedding-modes.svg)

**Dense embeddings。**هر段落 یک ویکتور (معمولا 384-3,072 ابعاد)`text-embedding-3-large`、BGE-M3 حالت کثافت٬ سفر-3٬默认选择٬

**Sparse embeddings。**SPLADE-style──a Transformer برای هر رمز لغت 预测权重, سپس آن را بیشتر از آن قرار دهید صفر──结果是大小为 ٬ لغت های لغت ٬٬ برای گرفتن تطابق لغت ٬ شبیه به BM25٬ اما با استفاده از وزن اصطلاحات آموخته٬ برای سوالات سنگین کلمات کلیدی ٬ بسیار قوی٬

**Multi-vector (late interaction)。**ColBERTv2、Jina-ColBERT── هر توکن یک ویکتور── استفاده از MaxSim 打分: برای هر توکن جستجو، پیدا کنید شبیه ترین توکن سند،并累加分数── ذخیره سازی و打分更昂贵,但在长期查询和域特定 corpora 上胜出──

**BGE-M3：三者合一。**单个模型 同时输出密度、sparse 和多向量表示―― هر نوع می تواند مستقل است؛分数通过 وزن شده مقدار 融合――当你希望从一个检查点 获得灵活性时,这是2026年的默认选择――

**Matryoshka Representation Learning。**訓練方式 باعث می شود که N 个 بعدی Vektor در حال حاضر به کار می آید.

### رتبه بندی MTEB فقط بخشی از داستان را می گوید

متنی های بزرگ در حال انتشار است. در سال 2022) پوشش 56 وظیفه از 8 类任务, در MTEB v2 گسترش یافته تا 100 任务. در اوایل سال 2026, Gemini Embedding 2 در بازیافت 上排名第一(67.71 MTEB-R) ―― در اینجا ایمبید-v4 领先 عمومی(65.2 MTEB) ―― BGE-M3 领先 دامنه آزاد با وزن چند زبانه ((63.0) ―― لدر بورد ضروری است، اما به اندازه کافی نیست، همیشه در برنج مارک شما است.

### مدل سه طبقه

| Use case | Pattern |
|----------|---------|
| 快速 first-pass | Dense bi-encoder (BGE-M3, text-3-small) |
| Recall boost | Sparse (SPLADE, BGE-M3 sparse) + RRF fuse |
| top-50 上的 Precision | Multi-vector (ColBERTv2) 或 cross-encoder reranker |

اکثر دسته های تولید 会同时使用三者──


```figure
gx-matryoshka
```

## ساختش

### 步骤 1: خط اصلی  استفاده از جمله-BERT از گنجانده های کثیف

```python
from sentence_transformers import SentenceTransformer
import numpy as np

encoder = SentenceTransformer("BAAI/bge-small-en-v1.5")
corpus = [
    "The first iPhone launched in 2007.",
    "Apple released the iPod in 2001.",
    "Android is an operating system from Google.",
]
emb = encoder.encode(corpus, normalize_embeddings=True)

query = "When was the iPhone released?"
q_emb = encoder.encode([query], normalize_embeddings=True)[0]
scores = emb @ q_emb
print(sorted(enumerate(scores), key=lambda x: -x[1]))
```

`normalize_embeddings=True`让点产品等于 شبیه سازی کوسین.

### 步骤 2: تراکم ماتریوشکا

```python
def truncate(vectors, dim):
    out = vectors[:, :dim]
    return out / np.linalg.norm(out, axis=1, keepdims=True)

emb_256 = truncate(emb, 256)
emb_128 = truncate(emb, 128)
```

截断后重新正常化──Nomic v1.5、OpenAI text-3 和 Voyage-4 都经过训练,因此前几层级基本无损──非马特里奥斯卡模型(原始句子-BERT) 在被截断时会急剧退化──

### مرحله 3: BGE-M3 多功能性

```python
from FlagEmbedding import BGEM3FlagModel

model = BGEM3FlagModel("BAAI/bge-m3", use_fp16=True)

output = model.encode(
    corpus,
    return_dense=True,
    return_sparse=True,
    return_colbert_vecs=True,
)
# output["dense_vecs"]:    (n_docs, 1024)
# output["lexical_weights"]: list of dict {token_id: weight}
# output["colbert_vecs"]:  list of (n_tokens, 1024) arrays
```

سه شاخص، یک تماس نتیجه گیری...

```python
dense_score = ... # cosine over dense_vecs
sparse_score = model.compute_lexical_matching_score(q_lex, d_lex)
colbert_score = model.colbert_score(q_col, d_col)
final = 0.4 * dense_score + 0.2 * sparse_score + 0.4 * colbert_score
```

در حوزه تو بالا وزنها را تنظیم کنی

### مرحله 4: در کار سفارشی 上 انجام MTEB ارزیابی

```python
from mteb import MTEB

tasks = ["ArguAna", "SciFact", "NFCorpus"]
evaluation = MTEB(tasks=tasks)
results = evaluation.run(encoder, output_folder="./mteb-results")
```

در یک مجموعه دارای نمادیت* در مورد مدل های کاندیدایی اجرا کنید.

### مرحله 5: از دست صفر نوشتن cosine

见 `code/main.py`◊ متوسط هاشینگ ترک ادغامات (( فقط stdlib) ・ نمی توان با ادغامات ترانسفورماتور 竞争,但展示了形状:tokenize → vector → normalize → dot product。

## 常见陷

- **query 和 doc 使用同一个 model。**برخی مدل ها ((سفر、جینا-کولبرت) از کد بندی غیرمتماسی استفاده می کنند، پرسش و اسناد 会经过不同路径──始终检查模型卡──
- **缺少 prefix。** `bge-*`مدل ها  نیاز در سوالات 前加上 `"Represent this sentence for searching relevant passages: "`❖ فراموشش کنم یادت باشه 会差 3-5 个点――
- **过度裁剪 Matryoshka。**1,536 → 256 معمولا امن¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- **Context truncation。**بیشتر مدل ها می توانند از حداکثر طول واردات عبور کنند.
- **忽略 latency tail。**نمره MTEB  پنهان شده است p99 تاخیر. یک مدل 600M ممکن است نسبت به مدل 335M بالا 2 分، اما هر بار جستجو 成本高3×──

## استفاده کن

دسته ۲۰۲۶:

| Situation | Pick |
|-----------|------|
| 仅 English、快速、API | `text-embedding-3-large` 或 `voyage-3-large` |
| Open-weight、English | `BAAI/bge-large-en-v1.5` |
| Open-weight、multilingual | `BAAI/bge-m3` 或 `Qwen3-Embedding-8B` |
| Long context (32k+) | Voyage-3-large, Cohere embed-v4, Qwen3-Embedding-8B |
| CPU-only deployment | Nomic Embed v2 (137M params, MoE) |
| Storage-constrained | Matryoshka-truncated + int8 quantization |
| Keyword-heavy queries | 添加 SPLADE sparse，并与 dense 做 RRF-fuse |

مدل 2026: از BGE-M3 یا متن-3-بزرگ شروع کنید، با استفاده از MTEB در دامنه شما بالا ارزیابی کنید؛ اگر یک مدل خاص دامنه  پیشرو بیش از 3 分، دوباره تغییر کنید.

##  منتشرش کن

保存为 `outputs/skill-embedding-picker.md`:

```markdown
---
name: embedding-picker
description: 为给定 corpus 和 deployment 选择 embedding model、dimension 和 retrieval mode。
version: 1.0.0
phase: 5
lesson: 22
tags: [nlp, embeddings, retrieval]
---

给定一个 corpus（size、languages、domain、avg length）、deployment target（cloud / edge / on-prem）、latency budget 和 storage budget，输出：

1. Model。命名的 checkpoint 或 API。一句话说明理由。
2. Dimension。Full / Matryoshka-truncated / int8-quantized。给出与 storage budget 相关的理由。
3. Mode。Dense / sparse / multi-vector / hybrid。说明理由。
4. 如果 model card 要求，给出 query prefix / template。
5. Evaluation plan。与 domain 相关的 MTEB tasks + 使用 nDCG@10 的 held-out domain eval。

拒绝在没有 domain validation 的情况下建议将 Matryoshka 截断到 <64 dims。拒绝为 10k passages 以下的 corpora 推荐 ColBERTv2（overhead 不合理）。标记被路由到 512-token windows models 的 long-document corpora（>8k tokens）。
```

## تمرین

1. **Easy。**استفاده کنید`bge-small-en-v1.5`编码 100 个句子,然后以 ماتریوشکا 128 编码──在 10 个查询上测量MRR drop──
2. **Medium。**در 500 قسمت از دامنه شما بالا مقایسه BGE-M3 کثافت٬ اسپرس و کولبرت٬ کدام یک در یادآوری@10 بالا برنده می شود؟
3. **Hard。**در دو وظیفه برتر دامنه شما  上对三候选模型 运行 MTEB―― گزارش MTEB امتیاز٬ 100-سوال دسته بالا p99 تاخیر، و همچنین $/1M سوالات٬ انتخاب Pareto- بهینه 

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Dense embedding | 这个 Vector | 每段文本一个 fixed-size Vector。用 Cosine similarity 排序。 |
| Sparse embedding | Learned BM25 | 每个 vocab token 一个权重；大多为零；end-to-end 训练。 |
| Multi-vector | ColBERT-style | 每个 Token 一个 Vector；MaxSim scoring；更大的 index，更好的 recall。 |
| Matryoshka | Russian doll trick | 前 N dims 本身就是有效的更小 embedding。 |
| MTEB | 这个 benchmark | Massive Text Embedding Benchmark，发布时 56 个任务，v2 中 100+。 |
| BEIR | 这个 retrieval benchmark | 18 个 zero-shot retrieval tasks；常被引用来衡量 cross-domain robustness。 |
| Asymmetric encoding | Query ≠ doc path | Model 对 queries 和 documents 使用不同 projections。 |

##  ادامه مطلب

- [Reimers, Gurevych (2019). Sentence-BERT](https://arxiv.org/abs/1908.10084) دو کدر 论文。
- [Muennighoff et al. (2022). MTEB: Massive Text Embedding Benchmark](https://arxiv.org/abs/2210.07316) رتبه بندی 论文。
- [Chen et al. (2024). BGE-M3: Multi-lingual, Multi-functionality, Multi-granularity](https://arxiv.org/abs/2402.03216) 统一三种模式的模型──
- [Kusupati et al. (2022). Matryoshka Representation Learning](https://arxiv.org/abs/2205.13147) ابعاد پله 訓練目標。
- [Santhanam et al. (2022). ColBERTv2: Effective and Efficient Retrieval via Lightweight Late Interaction](https://arxiv.org/abs/2112.01488) تعامل دیرین در تولید
- [MTEB leaderboard on Hugging Face](https://huggingface.co/spaces/mteb/leaderboard) 实时排名──
