# Word Embeddings  از صفر实现 Word2Vec

> یک کلمه توسط کلمات اطرافش تعریف شده است. بر اساس این ایده، یک شبکه سطح پایین، ساختار هندسی به طور واضح ظاهر می شود.

**Type:** Build
**Languages:** Python
**先修要求：**مرحله 5 · 02 (BoW + TF-IDF) ، مرحله 3 · 03 (توسعه مجدد از ابتدا)
**Time:** ~75 minutes

## 问题

TF-IDF 知道 `dog`و`puppy`. کلمه ی مختلف است . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`dog`طبقه بندی آموزش بالا، نمی تواند به عنوان یک دسته بندی`puppy`شما می توانید از طریق لیست کردن معانی برای به سختی اصلاح، اما این در اصطلاحات نادر، زمینه های صحبت و همچنین تمام زبان های شما را پیش بینی نمی کند.

تو میخوای یه روش بیان کنی،让 `dog`و`puppy`در فضا خيلي نزديک بود.`king - man + woman`. در حال سقوط`queen`نزدیک بود`dog`مدل آموزش بالا می تواند بخشی از سیگنال را به صورت رایگان منتقل کند`puppy`

Word2Vec به ما این فضا را داد. دو سطح شبکه عصبی، یک تریلیون توکن، آموزش و پرورش، منتشر شده در سال 2013 . این ساختار ساده تا تقریبا غیر قابل قبول است.

## 核心概念

**Distributional hypothesis**(اولین,1957): شما باید یک کلمه را از طرف شرکت که آن را نگه می دارد بدانید. اگر دو کلمه در متن بالا و پایین مشابه ظاهر شوند، آنها به احتمال زیاد معنی مشابه را نشان می دهند.

کلمه 2Vec دو شکل داره، همه از این ایده استفاده می کنن

- **Skip-gram。**给定中心词,预测周围的词──窗户大小为2时,`cat -> (the, sat, on)`
- **CBOW (continuous bag of words)。**给定周围的词,预测中心词――`(the, sat, on) -> cat`

تمرین اسکیپ گرام کندتر است، اما برای کلمات نادر بهتر است.

این شبکه یک لایه پنهان دارد، بدون غیر线性 ندارد. واردات یک ویکتور داغ در جدول کلمات است. خارج کردن یک نرمترین لایه در جدول کلمات است. پس از اتمام تمرین، شما از سطح خارج شدن خارج می شوید.

```
one-hot(center) ── W ──▶ hidden (d-dim) ── W' ──▶ softmax(vocab)
                          ^
                          this is the embedding
```

技巧在于: برای 100k 个词做软max 价格高不可接受──Word2Vec 使用 **negative sampling**,把它变成一个二进制分类任务――预测这个上下文词是否出现这个中心词附近,是或否──每个训练对只采样少量负面未共现)词,而不是对整个词表计算软max──


```figure
word-vector-arithmetic
```

## ساختش

### 步骤 1: از语料 تولید تمرین زوج

```python
def skipgram_pairs(docs, window=2):
    pairs = []
    for doc in docs:
        for i, center in enumerate(doc):
            for j in range(max(0, i - window), min(len(doc), i + window + 1)):
                if i == j:
                    continue
                pairs.append((center, doc[j]))
    return pairs
```

```python
>>> skipgram_pairs([["the", "cat", "sat", "on", "mat"]], window=2)
[('the', 'cat'), ('the', 'sat'),
 ('cat', 'the'), ('cat', 'sat'), ('cat', 'on'),
 ('sat', 'the'), ('sat', 'cat'), ('sat', 'on'), ('sat', 'mat'),
 ...]
```

هرکدوم از پنجره ها`(center, context)`دو تا مثبتی مثبت است.

### 步骤 2: جداول ادغام

دو ماتریکس`W`"ای مرکز کلمه میز گنجاندن"`W'`معمولاً از دست میاد، گاهی اوقات میاد و`W`取平均) ⋅

```python
import numpy as np


def init_embeddings(vocab_size, dim, seed=0):
    rng = np.random.default_rng(seed)
    W = rng.normal(0, 0.1, size=(vocab_size, dim))
    W_prime = rng.normal(0, 0.1, size=(vocab_size, dim))
    return W, W_prime
```

字表大小 10k、维度 100比现实; برای تدریس,50 字表 x 16 维已经足够看几何结构──

### 步骤 3: هدف نمونه گیری منفی

برای هر جفت مثبت`(center, context)`, از کلمه表中随机采样`k`个词作为负面――训练模型,使积极 上的点积 `W[center] · W'[context]`                                                                                                                                                                                                                                                              

```python
def sigmoid(x):
    return 1.0 / (1.0 + np.exp(-np.clip(x, -20, 20)))


def train_pair(W, W_prime, center_idx, context_idx, negative_indices, lr):
    v_c = W[center_idx]
    u_pos = W_prime[context_idx]
    u_negs = W_prime[negative_indices]

    pos_score = sigmoid(v_c @ u_pos)
    neg_scores = sigmoid(u_negs @ v_c)

    grad_center = (pos_score - 1) * u_pos
    for i, u in enumerate(u_negs):
        grad_center += neg_scores[i] * u

    W[context_idx] = W[context_idx]
    W_prime[context_idx] -= lr * (pos_score - 1) * v_c
    for i, neg_idx in enumerate(negative_indices):
        W_prime[neg_idx] -= lr * neg_scores[i] * v_c
    W[center_idx] -= lr * grad_center
```

关键公式: زوج مثبت 上的物流损失(希望 sigmoid 接近 1)加上 منفی زوج 上的物流损失(希望 sigmoid 接近 0) ・・・Gradients 流向两个表中──完整推导在原论文中; اگر واقعاً به یاد داشته باشید، به کاغذ قلم بزنید

### مرحله 4: در بدن اسباب بازی بالا تمرین

```python
def train(docs, dim=16, window=2, k_neg=5, epochs=100, lr=0.05, seed=0):
    vocab = build_vocab(docs)
    vocab_size = len(vocab)
    rng = np.random.default_rng(seed)
    W, W_prime = init_embeddings(vocab_size, dim, seed=seed)
    pairs = skipgram_pairs(docs, window=window)

    for epoch in range(epochs):
        rng.shuffle(pairs)
        for center, context in pairs:
            c_idx = vocab[center]
            ctx_idx = vocab[context]
            negs = rng.integers(0, vocab_size, size=k_neg)
            negs = [n for n in negs if n != ctx_idx and n != c_idx]
            train_pair(W, W_prime, c_idx, ctx_idx, negs, lr)
    return vocab, W
```

در زمان طولانی تر آموزش در مواد بزرگ، کلمات زیر به طور مشابه در مرکز ادغام می شوند. در بدن بازی، شما تقریباً این اثر را خواهید دید. در میلیاردها توکن، شما به طور واضح آن را خواهید دید.

### 步骤 5: انالوگ 技巧

```python
def nearest(vocab, W, target_vec, topk=5, exclude=None):
    exclude = exclude or set()
    inv_vocab = {i: w for w, i in vocab.items()}
    norms = np.linalg.norm(W, axis=1, keepdims=True) + 1e-9
    W_norm = W / norms
    target = target_vec / (np.linalg.norm(target_vec) + 1e-9)
    sims = W_norm @ target
    order = np.argsort(-sims)
    out = []
    for i in order:
        if i in exclude:
            continue
        out.append((inv_vocab[i], float(sims[i])))
        if len(out) == topk:
            break
    return out


def analogy(vocab, W, a, b, c, topk=5):
    v = W[vocab[b]] - W[vocab[a]] + W[vocab[c]]
    return nearest(vocab, W, v, topk=topk, exclude={vocab[a], vocab[b], vocab[c]})
```

در آموزش پیش 300d Google News ویکتور بالا:

```python
>>> analogy(vocab, W, "man", "king", "woman")
[('queen', 0.71), ('monarch', 0.62), ('princess', 0.59), ...]
```

`king - man + woman = queen`✿ نه چون مدل ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿`(king - man)`يه چيزي رو که شبیه شاهزاده باشه بگيرش`woman`بالا، میرم به منطقه ی بانوان سلطنتی نزدیک

## استفاده کن

از صفر نوشتن Word2Vec برای آموزش است.`gensim`

```python
from gensim.models import Word2Vec

sentences = [
    ["the", "cat", "sat", "on", "the", "mat"],
    ["the", "dog", "ran", "across", "the", "room"],
]

model = Word2Vec(
    sentences,
    vector_size=100,
    window=5,
    min_count=1,
    sg=1,
    negative=5,
    workers=4,
    epochs=30,
)

print(model.wv["cat"])
print(model.wv.most_similar("cat", topn=3))
```

در کار واقعی، شما تقریباً از خود آموزش Word2Vec نمی کنید.

- **GloVe** روش فاکتورسازی ماتریس هم وقوع استنفورد 50d、100d、200d、300d نقاط بازرسی٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
- **fastText** فیس بوک برای گسترش Word2Vec، می تواند با استفاده از کلمات زیر برای پردازش کلمات خارج از ذخایر لغات، کلمات زیر را شامل کند.
- **Pretrained Word2Vec on Google News** 300d,3M 词表,2013 سال منتشر شده。 تا امروز هنوز هم روزانه زیرنویس شده。

### در سال 2026 هنوز صحنه ی برنده شدن

- 轻量级领域特定检索――在笔记本电脑上使用一小时训练医学摘要,得到通用模型 捕捉不到的专用向量――
- انالوژی 风格的 ویژگی های مهندسی`gender_vector = mean(man - woman pairs)` از دیگر کلمات حذف آن، یک محور خنثی جنسیت بدست آورد
- 可解释性──100d 足够小, می توان از طریق PCA یا t-SNE 绘图,并实际看到集群 形成──
- هرچیزی که باید در دستگاه باشد٬ بدون GPU  شرایط زیر اجرا باشد٬ در جایی که باید انجام شود٬ Word2Vec جستجو فقط یک بار یک خط است٬

### شکست های Word2Vec

"پلیسمی" "این دیوار"`bank`فقط يه متور هست`river bank`و`financial bank`با هم استفاده کن`table`(برنامه بر اساس مبلمان) 也共用它──下游分类器 无法仅凭这个矢量 区分不同词义──

ورودی های زمینه ای (ELMo、BERT و هر ترانسفارمر بعدی) با استفاده از هر بار ظهور وکتور مختلف کلمات را بر اساس محور زیر زیر به وجود آوردند، این مشکل را حل کرد. این همان حرکت از Word2Vec به BERT است: از جامد به زمینه ای.

مشکل خارج از ذخيره لغات است نقطه شکست دیگری.`Zoomer-approved`در داده های آموزش، Word2Vec تا به حال آن را ندیده است. هیچ بازگشت نیست.

## تحویلش بده

保存为 `outputs/skill-embedding-probe.md`:

```markdown
---
name: embedding-probe
description: 检查 word2vec model。运行 analogies，查找 neighbors，诊断质量。
version: 1.0.0
phase: 5
lesson: 03
tags: [nlp, embeddings, debugging]
---

你会探查训练好的 word embeddings，以验证它们是否正常工作。给定一个 `gensim.models.KeyedVectors` 对象和一个词表，你会运行：

1. 三个标准 analogy 测试。`king : man :: queen : woman`。`paris : france :: tokyo : japan`。`walking : walked :: swimming : ?`。报告 top-1 结果及其 cosine。
2. 对用户提供的领域特定词运行五个 nearest-neighbor 测试。打印 top-5 neighbors 及其 cosines。
3. 一个对称性检查。`similarity(a, b) == similarity(b, a)`，误差在 float precision 范围内。
4. 一个退化检查。如果任何 embedding 的 norm 低于 0.01 或高于 100，则 model 存在训练 bug。标记出来。

拒绝仅凭 analogy accuracy 就宣布 model 很好。Analogy benchmarks 可以被投机优化，并且不会迁移到下游任务。建议同时进行 intrinsic + downstream evaluation。
```

## تمرین

1. **Easy.**در یک مجموعه کوچک ((20 جمله درباره گربه ها و سگ ها)`nearest(vocab, W, W[vocab["cat"]])`返回结果 `dog`اگر نبود، افزایش دوره ها یا کلمات
2. **Medium.**添加高频词 زیر نمونه گیری──频率高于 `10^-5`احتمال انتشار کلمات به نسبت فرکانس آن از زوج های تمرین رها می شود.
3. **Hard.**در 20 گروه خبری corpus 上 آموزش یک مدل ⋅ محاسبه دو محور تعصب:`he - she`و`doctor - nurse`◊把 حرف های حرفه ای 投影到这两个轴上――报告哪些职业的偏差最大――这是公平性研究人员会使用的那类调查――

## 关键术语

| Term | 人们通常怎么说 | 它实际是什么意思 |
|------|-----------------|-----------------------|
| Word embedding | Word as a Vector | 一种从上下文中学习到的 dense、low-dim（通常 100-300）表示。 |
| Skip-gram | Word2Vec 技巧 | 从中心词预测上下文词。比 CBOW 慢，但对罕见词更好。 |
| Negative sampling | 训练捷径 | 用针对 `k` 个随机词的 binary Classification，替代对完整词表的 softmax。 |
| Static embedding | 每个词一个 Vector | 无论上下文如何都是同一个 Vector。会在 polysemy 上失效。 |
| Contextual embedding | 对上下文敏感的 Vector | 基于周围词，为每次出现生成不同 Vector。这是 transformers 产生的东西。 |
| OOV | Out of vocabulary | 训练中没见过的词。Word2Vec 无法为这些词产生 Vector。 |

## 延伸阅读

- [Mikolov et al. (2013). Distributed Representations of Words and Phrases and their Compositionality](https://arxiv.org/abs/1310.4546) نمونه گیری منفی 论文。短且易读。
- [Rong, X. (2014). word2vec Parameter Learning Explained](https://arxiv.org/abs/1411.2738)اگر ریاضیات مقالات اصلی باعث می شود شما احساس فشرده، این بهترین راهنمایی برای Gradients است.
- [gensim Word2Vec tutorial](https://radimrehurek.com/gensim/models/word2vec.html) 实际有效的生产训练设置──
