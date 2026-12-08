# کوله کلمات ٬TF-IDF و نمایش متن

> پیششماری، بازبینی: تا سال 2026،TF-IDF در وظایف مشخصی همچنان بر این نقش نقش نقش دارد.

**Type:** Build
**Languages:** Python, TypeScript
**先修要求：**مرحله 5 · 01 (文本处理) ، مرحله 2 · 02 (بازگشت خطی از ابتدا)
**Time:** ~75 分钟

## 问题
نماد نیاز به اعداد دارد.

هر خط لوله NLP باید به یک سوال پاسخ دهد. چگونه یک مقدار قابل تغییر طول Token را به یک ویکتور کوچک تبدیل کنیم؟

این ویکتور در سطح تولید NLP، از هر مدل ادغام شده بیشتر است. فلترهای زباله ای، دسته بندی های مختلف، روزنامە های مختلف، بررسی های مختلف، ردیابی جستجو (BM25 پیش) ، اولین موج تحلیل احساسات، اولین دهه معیاد علمی NLP. تا سال 2026، متخصصان در وظایف طبقه بندی محدود هنوز هم از آن استفاده می کنند.

این درس از صفر ساخت کیف کلمات شروع می شود، سپس ساخت TF-IDF... سپس نشان دادن یادگیری کوچک با استفاده از سه کد انجام همان کار...

## 概念
**Bag of Words (BoW)**به ترتیب می رود. برای هر سند، آمار هر کلمه کلمه ظاهر شد چند بار.`i`کلمه ای`i`تعداد...

**TF-IDF**به طور کلی، یک کلمه در هر سند وجود دارد. مقدار اطلاعات در هر سند وجود ندارد، بنابراین وزن آن را کاهش دهید.

```math
\begin{aligned}
\text{TF-IDF}(w, d) &= \text{TF}(w, d) \cdot \text{IDF}(w) \\
&= \frac{\mathop{\mathrm{count}}(w \text{ in } d)}{|d|} \cdot \log\frac{N}{\mathop{\mathrm{df}}(w)}
\end{aligned}
```

در میان آنها`TF`در این سند، فرکانس اصطلاحی،`df`در این مقاله، تعداد اسناد موجود در این مقاله وجود دارد.`N`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`log`میخوام که قدرت داشتن کلمه ی بلند مدت را حفظ کنم.

关键性:二者都会产生具有解释的坐标轴的稀疏矢量──你可以查看训练后分类器的权重,读出哪些词会把文档推向到哪个类别──对于一个768 维的BERT嵌入,你做不到这一点──


```figure
bow-tfidf
```

## ساختش
### 步骤 1: ساختن لغت

```python
def build_vocab(docs):
    vocab = {}
    for doc in docs:
        for token in doc:
            if token not in vocab:
                vocab[token] = len(vocab)
    return vocab
```

输入:已 Tokenize 的文档列表(任意词级 Tokenizer 都可以;本课的 `code/main.py`استفاده از یک تغییر کوچک ساده شده (※输出:`{word: index}`                                                                                                                                                                                                                                                              

### 步骤 2: کوله کلمات

```python
def bag_of_words(docs, vocab):
    matrix = [[0] * len(vocab) for _ in docs]
    for i, doc in enumerate(docs):
        for token in doc:
            if token in vocab:
                matrix[i][vocab[token]] += 1
    return matrix
```

```python
>>> docs = [["cat", "sat", "on", "mat"], ["cat", "cat", "ran"]]
>>> vocab = build_vocab(docs)
>>> bag_of_words(docs, vocab)
[[1, 1, 1, 1, 0], [2, 0, 0, 0, 1]]
```

行是文档──列是词表索引──条目 `[i][j]`表示词 `j`در پرونده`i`چند بار در این زمینه ظاهر شد.`cat`دو بار ظاهر شد چون واقعا دو بار ظاهر شد`ran`از زماني که ظاهر نشده بود

### 步骤 3: فرکانس اصطلاح و فرکانس سند

```python
import math


def term_frequency(doc_bow, doc_length):
    return [c / doc_length if doc_length else 0 for c in doc_bow]


def document_frequency(bow_matrix):
    df = [0] * len(bow_matrix[0])
    for row in bow_matrix:
        for j, count in enumerate(row):
            if count > 0:
                df[j] += 1
    return df


def inverse_document_frequency(df, n_docs):
    return [math.log((n_docs + 1) / (d + 1)) + 1 for d in df]
```

دو تا مهارت ساده وجود داره`(n+1)/(d+1)`ازش اجتناب کرد`log(x/0)`✿ آخرين`+1`确保 در هر سند کلمه هنوز هم IDF 1 ((نه 0) وجود دارد، که با عادت یادگیری کوچک مطابقت دارد.`log(N/df)`✿ دوجو都能工作;平滑版本更友好✿

### مرحله 4: TF-IDF

```python
def tfidf(bow_matrix):
    n_docs = len(bow_matrix)
    df = document_frequency(bow_matrix)
    idf = inverse_document_frequency(df, n_docs)
    out = []
    for row in bow_matrix:
        length = sum(row)
        tf = term_frequency(row, length)
        out.append([tf_j * idf_j for tf_j, idf_j in zip(tf, idf)])
    return out
```

```python
>>> docs = [
...     ["the", "cat", "sat"],
...     ["the", "dog", "sat"],
...     ["the", "cat", "ran"],
... ]
>>> vocab = build_vocab(docs)
>>> bow = bag_of_words(docs, vocab)
>>> tfidf(bow)
```

三文档,五个词表词(`the``cat``sat``dog``ran`)`the`در حال حاضر در تمام سه سند وجود داره، پس ارتش اسرائيل اونها رو از دست داده`dog`در میان لغات واقعی هزاران کلمه، این متری ها نادر هستند. حتی در مثال این ابزار، کلمات تشخیصی نیز برجسته می شوند.

### 步骤 5: L2-درستهای عادی سازی

```python
def l2_normalize(matrix):
    out = []
    for row in matrix:
        norm = math.sqrt(sum(x * x for x in row))
        out.append([x / norm if norm else 0 for x in row])
    return out
```

اگر نه به یکپارچه سازی، بزرگتر از اسناد به بزرگتر ویکتور، و تسلط مشابهی از تقسیم بندی. L2 عادی سازی می کند هر مستند را به واحد فوق کره زمین قرار دهد.

## استفاده کن
سکیت-لرن نسخه تولید درجه ارائه شده است.

```python
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer

docs = ["the cat sat on the mat", "the dog sat on the mat", "the cat ran"]

bow_vectorizer = CountVectorizer()
bow = bow_vectorizer.fit_transform(docs)
print(bow_vectorizer.get_feature_names_out())
print(bow.toarray())

tfidf_vectorizer = TfidfVectorizer()
tfidf = tfidf_vectorizer.fit_transform(docs)
print(tfidf.toarray().round(3))
```

`CountVectorizer`در یک زمان调用中完成 توکنیزاسیون、词表构建和 BoW。`TfidfVectorizer`علاوه بر IDF 加权和 L2 عادی سازی──二者都回归稀疏矩阵── برای 100k 个文档,densse 版本无法存储;在分类器要求densse 之前保持稀疏──

می تونم همه چی رو عوض کنم

| Arg | Effect |
|-----|--------|
| `ngram_range=(1, 2)` | 包含 bigram。通常会提升 Classification。 |
| `min_df=2` | 丢弃出现在少于 2 个文档中的词。在噪声数据上裁剪词表。 |
| `max_df=0.95` | 丢弃出现在超过 95% 文档中的词。不使用硬编码列表也能近似移除 stopword。 |
| `stop_words="english"` | scikit-learn 内置的 stopword 列表。取决于任务——情感分析不应该丢弃否定词。 |
| `sublinear_tf=True` | 使用 `1 + log(tf)` 而不是原始 `tf`。当某个 term 在一个文档中重复很多次时有帮助。 |

### TF-IDF  هنوز هم برنده شدن (截至2026年)

- 垃垃邮检测、主题标注、日志异常标注──词是否出现才是关键;语义细微差不重要──
- 低数据场景 ((۰۰个带标签样本) ٬TF-IDF 加物流回归 没有预训成本٬
- 任何 محل حساس به تاخیر ◦ TF-IDF مدل های خطی می توانند در درجه مایکرو ثانیه پاسخ دهند ◦ از طریق ترانسفورمر برای ثبت اسناد نیاز به 10-100ms ◦
- 必須解释预测结果的系统──检查分类器的系数──排名靠前的正向词就是原因──

### وقتی TF-IDF شکست خورده است

语义盲区失败――考虑这两个文档:

- "فلم اصلاً خوب نبود"
- "فلم فوق العاده بود".

یکی نظرات منفی بود، یکی نظرات مثبت بود.`{the, movie, was}`✿ کوله کلمات 分类器 باید یاد بگیر`not`نزدیک`good`وقتی می شود به نظر می رسد که اطلاعات کافی است، اما همیشه نمی تواند از الگوی قانون زبان استفاده کند.

另一个失败:推理时遇到出发词典 词――一个在IMDb 评论上训练的BoW 模型,如果 `Zoomer-approved`این نماد از زمان آموزش به دست آمده است، کاملا نمی داند چگونه باید با آن کار کند.

### ترکیبی:TF-IDF 加权 ادغام

برنامه ی عمودی: با استفاده از TF-IDF 权重作为词嵌上的注意──

```python
def tfidf_weighted_embedding(doc, tfidf_scores, embedding_table, dim):
    vec = [0.0] * dim
    total_weight = 0.0
    for token in doc:
        if token not in embedding_table or token not in tfidf_scores:
            continue
        weight = tfidf_scores[token]
        emb = embedding_table[token]
        for i in range(dim):
            vec[i] += weight * emb[i]
        total_weight += weight
    if total_weight == 0:
        return vec
    return [v / total_weight for v in vec]
```

شما از ایمبیدن ها  حاصل توانایی معنایی، از TF-IDF  حاصل نادر وجود دارد کلمات تاکید.

## تحویلش بده
保存为 `outputs/prompt-vectorization-picker.md`:

```markdown
---
name: vectorization-picker
description: 给定一个文本 Classification 任务，推荐 BoW、TF-IDF、Embeddings 或 hybrid。
phase: 5
lesson: 02
---

你推荐一种文本 Vectorization 策略。给定任务描述，输出：

1. Representation（BoW、TF-IDF、Transformer Embeddings，或 hybrid）。用一句话解释原因。
2. 具体的 vectorizer 配置。写出库名。引用参数（`ngram_range`、`min_df`、`max_df`、`sublinear_tf`、`stop_words`）。
3. 发布前要测试的一个失败模式。

当用户少于 500 个带标签样本时，拒绝推荐 Embeddings，除非他们展示了 TF-IDF baseline 存在语义失败的证据。拒绝为情感分析移除 stopwords（否定词携带信号）。指出类别不平衡需要的不只是更改 vectorizer。

Example input: "Classifying 30k customer support tickets into 12 categories. Most tickets are 2-3 sentences. English only. Need explainability for audit logs."

Example output:

- Representation: TF-IDF。30k 个样本不算少；可解释性要求排除了 dense Embeddings。
- Config: `TfidfVectorizer(ngram_range=(1, 2), min_df=3, max_df=0.95, sublinear_tf=True, stop_words=None)`。保留 stopwords，因为类别关键词有时就是 stopwords（"not working" vs "working"）。
- Failure to test: 验证 `min_df=3` 不会丢弃稀有类别关键词。运行 `get_feature_names_out`，按类别筛选并人工检查。
```

## تمرین
1. **Easy.**در L2 استاندارد TF-IDF 输出实现 `cosine_similarity(doc_vec_a, doc_vec_b)` تجربیات مشابهی در اسناد 1.0, کلمات表不相交 در اسناد 0.0♦
2. **Medium.**بهشون بده`bag_of_words`添加 `n-gram`支持。参数 `n`会生成 `n`-گرام ها`n=2`作用于`["the", "cat", "sat"]`时,会为 `["the cat", "cat sat"]`تا به اندازه ي بيگرام
3. **Hard.**استفاده از GloVe 100d متری (((download一次并缓存) ساخت بالای TF-IDF وزن-بدن های هیبریدی.

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| BoW | 词频 Vector | 一个文档中词表词的计数。丢弃顺序。 |
| TF | Term frequency | 一个词在文档中的计数，可选地按文档长度归一化。 |
| DF | Document frequency | 至少包含该词一次的文档数量。 |
| IDF | Inverse document frequency | 平滑后的 `log(N / df)`。降低到处都出现的词的权重。 |
| Sparse vector | 大多为零 | 词表通常有 10k-100k 个词；对任意给定文档来说，大多数词都不存在。 |
| Cosine similarity | Vector 夹角 | L2-normalized vectors 的 dot product。1 表示相同，0 表示正交。 |

## 延伸阅读
- [scikit-learn — feature extraction from text](https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction) 权威 API 参考,并包含每个旋的说明──
- [Salton, G., & Buckley, C. (1988). Term-weighting approaches in automatic text retrieval](https://www.sciencedirect.com/science/article/pii/0306457388900210) 让TF-IDF 成为十年默认方法论文──
- ["Why TF-IDF Still Beats Embeddings" — Ashfaque Thonikkadavan (Medium)](https://medium.com/@cmtwskb/why-tf-idf-still-beats-embeddings-ad85c123e1b2) 2026 سال به روش های قدیمی چه وقت برنده شد و علت آن چیست
