# مدل سازی موضوع  LDA و BERTopic

> LDA:دستنامه ها هم ترکیبی از موضوعات هستند، موضوعات هم کلمات هستند 上的分布――BERTopic:documents 在嵌入空间 中聚类, clusters هم موضوعات هستند―― هدف یکسان، تجزیه به شیوه متفاوت――

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 02 (BoW + TF-IDF), Phase 5 · 03 (Word2Vec)
**Time:** ~45 分钟

## مشکل

شما 10 هزار تا تیتینگ پشتیبانی مشتری دارید 50 هزار تا مقاله خبری یا 200 هزار تا توییتر دارید. شما باید بدون خواندن آنها بدانید که این مجموعه در مورد چه چیزی صحبت می کند. شما هیچ دسته بندی ای ندارید. حتی نمی دانید که چند دسته وجود دارد.

مدل سازی موضوع در حالت بدون نظارت به این سوال پاسخ دهد. به آن یک کورپوس بدهید، یک گروه از موضوعات را به هم متصل کنید و برای هر سند یک موضوع را به اشتراک بگذارید.

两类算法家族占主导──LDA (2003) هر سند را به عنوان ترکیبی از موضوعات پنهان، به عنوان کلمات بالا و توزیع، تقسیم بندی کنید.

BERTopic (2020) با استفاده از اسناد BERT 编码, با استفاده از UMAP 降维, با استفاده از HDBSCAN 聚类,并通过 کلاس مبتنی بر TF-IDF 提取话题词――它在短文本、社交媒体,以及任何语义 مشابهی نسبت به کلمات بیش از حد مهم hơn场景中胜出―― یک سند 得到一个话题,这对长形式内容是限制――

این درس برای هر دو ایجاد استعدادی و توضیح می دهد که کدام یک را انتخاب کنید.

## مفهوم

![LDA mixture model vs BERTopic clustering](../assets/topic-modeling.svg)

**LDA generative story。**هر موضوع یک کلمه است. هر سند یک ترکیب موضوعات است. باید در سند یک کلمه تولید کند، ابتدا از ترکیب یک موضوع، سپس از توزیع این موضوع یک کلمه را انتخاب کند.

关键 LDA output:

- `doc_topic`: ماتریکس`(n_docs, n_topics)`,每行和为 1(دوست های مخلوط شده)
- `topic_word`: ماتریکس`(n_topics, vocab_size)`,每行和为 1 ((توزيع کلمات موضوع)

**BERTopic pipeline。**

1. 用 محول جمله ((مثلاً`all-MiniLM-L6-v2`)编码 هر سند ٬384 متری ابعاد٬
2. استفاده از UMAP 降维到大约 5维度.
3. استفاده از HDBSCAN 聚类──基于密度,产生可变大小集群和一个"outlier"标签──
4. برای هر کلستر، در اسناد این کلستر، TF-IDF مبتنی بر کلاس را محاسبه کنید، کلمات برتر را انتخاب کنید.

输出是每个文件 一个主题 (外加 -1 异形标签) 也可以通过 HDBSCAN 变速成员国 获得软成员国


```figure
topic-drift
```

## آن را بسازید

### مرحله ی اول: 通过 سکیت-لرن 实现 LDA

```python
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.decomposition import LatentDirichletAllocation
import numpy as np


def fit_lda(documents, n_topics=5, max_features=1000):
    cv = CountVectorizer(
        max_features=max_features,
        stop_words="english",
        min_df=2,
        max_df=0.9,
    )
    X = cv.fit_transform(documents)
    lda = LatentDirichletAllocation(
        n_components=n_topics,
        random_state=42,
        max_iter=50,
        learning_method="online",
    )
    doc_topic = lda.fit_transform(X)
    feature_names = cv.get_feature_names_out()
    return lda, cv, doc_topic, feature_names


def print_top_words(lda, feature_names, n_top=10):
    for idx, topic in enumerate(lda.components_):
        top_idx = np.argsort(-topic)[:n_top]
        words = [feature_names[i] for i in top_idx]
        print(f"topic {idx}: {' '.join(words)}")
```

توجه: حذف کلمات توقف,min_df 和 max_df 过罕见和无处不在的术语, استفاده از CountVectorizer(نه TfidfVectorizer), چون LDA 期望 شمارش خام。

### مرحله دوم: BERTopic ( تولید)

```python
from bertopic import BERTopic

topic_model = BERTopic(
    embedding_model="sentence-transformers/all-MiniLM-L6-v2",
    min_topic_size=15,
    verbose=True,
)

topics, probs = topic_model.fit_transform(documents)
info = topic_model.get_topic_info()
print(info.head(20))
valid_topics = info[info["Topic"] != -1]["Topic"].tolist()
for topic_id in valid_topics[:5]:
    print(f"topic {topic_id}: {topic_model.get_topic(topic_id)[:10]}")
```

`Topic != -1`بالا 过会丢弃 BERTopic HDBSCAN 无法集集文件)`min_topic_size` کنترل کوچکترین اندازه کلستر HDBSCAN؛ ارزش پیش فرض کتابخانه BERTopic 10 است.

### مرحله سوم: ارزیابی

دو روش می توانند کلمات موضوعی را صادر کنند.

- **Topic coherence (c_v)。**در زمینه های پنجره پرتاب بالا، NPMI (NPMI) از جفت های کلمات بالا، اطلاعات متقابل با توجه به نقطه ای عادی شده،把分数聚合成 موضوع ویکتورها،并通过 شبیه سازی کوسین مقایسه با این ویکتورها──越高越好── استفاده `gensim.models.CoherenceModel`و تنظیم شده`coherence="c_v"`
- **Topic diversity。**همه کلمات برتر از موضوعات در میان کلمات منحصر به فرد.
- **Qualitative inspection。**阅读每个话题的顶尖词――它们是否命名为真实事物?

## چه وقت انتخاب کن

| Situation | Pick |
|-----------|------|
| 短文本（tweets、reviews、headlines） | BERTopic |
| 带 topic mixtures 的长 documents | LDA |
| 无 GPU / compute 受限 | LDA 或 NMF |
| 需要 document-level multi-topic distributions | LDA |
| 用于 topic labeling 的 LLM integration | BERTopic（直接支持） |
| 资源受限的 edge deployment | LDA |
| 最大 semantic coherence | BERTopic |

بزرگترین وزن واقعی طول سند است.درخت های BERT 会截断; شمارش های LDA می توان هر طولی را پردازش کرد.در مورد اسناد که از چارچوب مدل های ادغام فراتر می روند، یا از قطعه + جمع بندی، یا از LDA استفاده می شود.

## ازش استفاده کن

دسته ۲۰۲۶:

- **BERTopic。**短文本和任何语义 重要场景的默认选择──
- **`gensim.models.LdaModel`。**经典 LDA, برای تولید, بالغ و از طریق آزمایش های واقعی
- **`sklearn.decomposition.LatentDirichletAllocation`。**استفاده از تجربیات ساده LDA
- **NMF。**فاکتورهای ماتریکس غیر منفی: LDA's rapid substitute scheme, в短文本上质量相当:
- **Top2Vec。**طراحی مشابه برترین ها.
- **FASTopic。**تازه، در فوق بزرگ ها بالا از BERTopic بیشتر سریع
- **LLM-based labeling。**运行任意集群, سپس یک مدل برای هر مجموعه نام گذاری کنید

## -باده

保存为 `outputs/skill-topic-picker.md`:

```markdown
---
name: topic-picker
description: Pick LDA or BERTopic for a corpus. Specify library, knobs, evaluation.
version: 1.0.0
phase: 5
lesson: 15
tags: [nlp, topic-modeling]
---

Given a corpus description (document count, avg length, domain, language, compute budget), output:

1. Algorithm. LDA / NMF / BERTopic / Top2Vec / FASTopic. One-sentence reason.
2. Configuration. Number of topics: `recommended = max(5, round(sqrt(n_docs)))`, clamped to 200 for corpora under 40,000 docs; permit >200 only when the corpus is genuinely large (>40k) and note the increased compute cost. `min_df` / `max_df` filters and embedding model for neural approaches also belong here.
3. Evaluation. Topic coherence (c_v) via `gensim.models.CoherenceModel`, topic diversity, and a 20-sample human read.
4. Failure mode to probe. For LDA, "junk topics" absorbing stopwords and frequent terms. For BERTopic, the -1 outlier cluster swallowing ambiguous documents.

Refuse BERTopic on documents longer than the embedding model's context window without a chunking strategy. Refuse LDA on very short text (tweets, reviews under 10 tokens) as coherence collapses. Flag any n_topics choice below 5 as likely wrong; flag >200 on corpora under 40k docs as likely over-splitting.
```

## تمرینات

1. **Easy.**در 20 گروه خبری مجموعه داده بالا با استفاده از 5 موضوع 拟合 LDA―― چاپ هر موضوع 10 کلمه برتر٬ دستکاری برچسب هر موضوع٬ الگوریتم تا حالا به عنوان یک نوع واقعی شناخته شده است؟
2. **Medium.**در همان 20 گروه خبری زیر مجموعه بالا مناسب BERTopic. خواهد یافت موضوعات تعداد کلمات بالا و همبستگی کوالیتی با LDA مقایسه. کدام یک واضح تر در حال حاضر واقعی طبقه بندی؟
3. **Hard.**در corpus شما 上为 LDA 和 BERTopic 都计算 c_v همبستگی──分别用 5、10、20、50 话题运行──绘制 همبستگی در مقابل شمار موضوعات──报告哪种方法在不同话题 counts 下更稳定──

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Topic | corpus 在讲的一件事 | words 上的 probability distribution（LDA），或相似 documents 的 cluster（BERTopic）。 |
| Mixed membership | Doc 是多个 topics | LDA 为每个 document 分配一个覆盖所有 topics 的分布。 |
| UMAP | Dimensionality reduction | 保留局部结构的 manifold learning；用于 BERTopic。 |
| HDBSCAN | Density clustering | 查找可变大小 clusters；为 outliers 产生 "noise" label (-1)。 |
| c_v coherence | Topic quality metric | 在 sliding windows 上计算 top topic words 的 NPMI，转换为 context vectors，再用 cosine similarity 比较。 |

## خواندن بیشتر

- [Blei, Ng, Jordan (2003). Latent Dirichlet Allocation](https://www.jmlr.org/papers/volume3/blei03a/blei03a.pdf) LDA 论文。
- [Grootendorst (2022). BERTopic: Neural topic modeling with a class-based TF-IDF procedure](https://arxiv.org/abs/2203.05794) BERTopic 论文。
- [Röder, Both, Hinneburg (2015). Exploring the Space of Topic Coherence Measures](https://svn.aksw.org/papers/2015/WSDM_Topic_Evaluation/public.pdf) 引入 c_v 等指标的论文──
- [BERTopic documentation](https://maartengr.github.io/BERTopic/) 生产参考―― نمونه بسیار خوب――
