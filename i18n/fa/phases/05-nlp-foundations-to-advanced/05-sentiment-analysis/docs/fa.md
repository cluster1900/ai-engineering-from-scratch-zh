# تحلیل احساسات

> 经典的NLP 任务――关于传统文本分类你需要掌握的大部分内容,都会在这里出现――

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 02 (BoW + TF-IDF), Phase 2 · 14 (Naive Bayes)
**Time:** ~75 minutes

## 问题

"مهم غذا خوب نبود" راست یا منفی؟

احساسات ساده است. نظرسنجی ها می گویند که آنها چیزی را دوست دارند یا دوست ندارند. به این جمله ها برچسب می دهد. به همین دلیل این موضوع به عنوان یک وظیفه کلاسیک NLP تبدیل شده است. به این دلیل که هر مورد ساده به نظر می رسد، پشت سرش مشکلاتی است.`tight`با زمان در نظرسنجی`tight`含义不同)

احساس یک آزمایشگاه عملی سنتی NLP است. اگر درک کنید که چرا هر پایه ساده دارای الگوی ناکامی خاص است، شما درک می کنید که چرا هر مدل غنی تر ایجاد می شود. این کلاس از صفر به ساخت یک پایه ساده بیز می پردازد، به بازپسین لوژیستیک می پیوندد و اشاره می کند که آنچه باعث می شود احساسات در سطح تولید به مشکلاتی تبدیل شوند.

## 概念

احساسات سنتی یک دو مرحله ای است.

1. **表示。**把文本转成 ویژگی ویکتور──BoW、TF-IDF یا n-gram──
2. **Classification。**در带标签样本上拟合一个线性模型 ((نایو بیز、لوژیستیک رجریشن、SVM) ]]

بیز ساده ترین مدل کار است. فرض کنید که در شرایط مشخص، هر ویژگی از یکدیگر مستقل است.`P(word | positive)`و`P(word | negative)`◊ در نظر گرفتن، این احتمالات را ضرب کنید. این فرضیه "سخن" استقلال اشتباه است، اما نتایج آن بسیار شگفت انگیز است.

بازپسین لوژیستیکی 修正 کرد فرضیه استقلال. برای هر ویژگی یاد گرفتن یک وزن، شامل منفی وزن است.`not good`به عنوان یک ویژگی بیگرام به دست می آید. بیگرام های ناشناس قادر به انجام این کار نیستند.


```figure
sentiment-logits
```

## ساختش

### مرحله 1: یک مجموعه داده های واقعی

```python
POSITIVE = [
    "absolutely loved this movie",
    "beautiful cinematography and a great story",
    "one of the best films of the year",
    "brilliant acting from the lead",
    "heartwarming and funny",
]

NEGATIVE = [
    "boring and far too long",
    "not worth your time",
    "the plot made no sense",
    "terrible acting, awful script",
    "i want my two hours back",
]
```

اعداد و شمار مجموعه به خاطر خیلی کوچک بود. اصل کار با استفاده از هزاران نمونه است.

### مرحله 2: از صفر به تحقق بیزینس های بیگانه

```python
import math
from collections import Counter


def train_nb(docs_by_class, vocab, alpha=1.0):
    class_priors = {}
    class_word_probs = {}
    total_docs = sum(len(d) for d in docs_by_class.values())

    for cls, docs in docs_by_class.items():
        class_priors[cls] = len(docs) / total_docs
        counts = Counter()
        for doc in docs:
            for token in doc:
                counts[token] += 1
        total = sum(counts.values()) + alpha * len(vocab)
        class_word_probs[cls] = {
            w: (counts[w] + alpha) / total for w in vocab
        }
    return class_priors, class_word_probs


def predict_nb(doc, class_priors, class_word_probs):
    scores = {}
    for cls in class_priors:
        s = math.log(class_priors[cls])
        for token in doc:
            if token in class_word_probs[cls]:
                s += math.log(class_word_probs[cls][token])
        scores[cls] = s
    return max(scores, key=scores.get)
```

نرم کردن افزودنی ((alpha=1.0) = نرم کردن Laplace. بدون آن، یک کلمه که در یک دستهٔ خاص ظاهر نشده است به احتمال زیاد صفر می رسد.`alpha=0.01``alpha=1.0`.درسته

### مرحله 3: از صفر به عقب نشینی لوژیستی

```python
import numpy as np


def sigmoid(x):
    return 1.0 / (1.0 + np.exp(-np.clip(x, -20, 20)))


def train_lr(X, y, epochs=500, lr=0.05, l2=0.01):
    n_features = X.shape[1]
    w = np.zeros(n_features)
    b = 0.0
    for _ in range(epochs):
        logits = X @ w + b
        preds = sigmoid(logits)
        err = preds - y
        grad_w = X.T @ err / len(y) + l2 * w
        grad_b = err.mean()
        w -= lr * grad_w
        b -= lr * grad_b
    return w, b


def predict_lr(X, w, b):
    return (sigmoid(X @ w + b) >= 0.5).astype(int)
```

L2 تنظیم در اینجا بسیار مهم است. ویژگی های متن نادر هستند. بدون L2، مدل می تواند یاد ماند.`0.01`شروع کن، بعدش تنظیم کن.

### 步骤 4: 处理否定(失效模式)

فکر کنم "خوب نیست" و "بد نیست"`{not, good}`و`{not, bad}`,并 از تمرین بیشتر در آن طرف به نظر می رسد یادگیری.`not_good`و`not_bad`، و آنها را به ویژگی های مختلف آموزش داده است.

وقتی که شما بیگرام ندارید، یک روش ساده تر و موثر تر از این است:**negation scoping**✿ بعد از رد کردن کلمه تا بعد از رد کردن علامت ها`NOT_`پیش از این

```python
NEGATION_WORDS = {"not", "no", "never", "nor", "none", "nothing", "neither"}
NEGATION_TERMINATORS = {".", "!", "?", ",", ";"}


def apply_negation(tokens):
    out = []
    negate = False
    for token in tokens:
        if token in NEGATION_TERMINATORS:
            negate = False
            out.append(token)
            continue
        if token in NEGATION_WORDS:
            negate = True
            out.append(token)
            continue
        out.append(f"NOT_{token}" if negate else token)
    return out
```

```python
>>> apply_negation(["not", "good", "at", "all", ".", "but", "funny"])
['not', 'NOT_good', 'NOT_at', 'NOT_all', '.', 'but', 'funny']
```

حالا`good`و`NOT_good`در حال حاضر، این ویژگی ها را می توان به آنها در برابر وزن آنها را داد.

### مرحله 5: شاخص ارزیابی واقعی مهم

اگر طبقه بندی بی تعادل باشد، فقط دقت را ببینید، اشتباهات ایجاد می شود.

- **Per-class precision and recall.**هر گروه کلاس ها، به آنها یک میانگین ماکرو انجام می دهند و یک مقدار واحد از تعادل کلاس ها را به دست می آورند.
- **Macro-F1（不平衡数据的主要指标）。**در هر دسته F1، ارزش متوسط، وزن برابر. در هر دسته عدم تعادل، با دقت جایگزین آن.
- **Weighted-F1（备选）。**با ماکرو مشابه، اما به طبقات فرکانس افزایش یافت.
- **Confusion matrix.**ابتدايي حسابها: هر شاخصي که در مورد آن صحبت مي کند بايد قبل از آن بررسی شود.
- **Per-class error samples.**هر دسته از 5 اشتباه پیش بینی می کند.

对于严重不平衡的数据 ((> 95-5 比例),报告 **AUROC**و**AUPRC**، دقت را گزارش ندهید. AUPRC نسبت به اقلیت حساس تر است، اما اقلیت معمولاً فقط موضوعی است که شما نگران آن هستید.

**需要避免的常见 bug。**در گزارش داده های بی توازن، مایکروF1 به جای ماکروF1، یک مقدار بسیار بالایی به نظر می رسد، زیرا توسط اکثر کلاس ها غالب است.

```python
def evaluate(y_true, y_pred):
    tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
    fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
    fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)
    tn = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 0)
    precision = tp / (tp + fp) if tp + fp else 0
    recall = tp / (tp + fn) if tp + fn else 0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "precision": precision, "recall": recall, "f1": f1}
```

## استفاده کن

فقط يه کم ياد بگيرم با استفاده از 6 خط به طور درست انجام ميده

```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

pipe = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True, stop_words=None)),
    ("clf", LogisticRegression(C=1.0, max_iter=1000)),
])
pipe.fit(X_train, y_train)
print(pipe.score(X_test, y_test))
```

توجه به سه تا چيز`stop_words=None`会保留否定词――`ngram_range=(1, 2)`ميخوام به "بيگرام" ها بيام`not good`成为一个特征(scikit-learn 用空格连接两个词)`sublinear_tf=True`تاثیرات این سه نشانه، معمولاً تفاوت بین SST-2 با 75 درصد دقت در خط پایه و 85 درصد دقت در خط پایه است.

### چه وقت بايد ترانسفورماتور رو استفاده کنم

- 刺检测──传统模型在这里会失败──就是这样──
- 情感在文档中发生变化长评论.
- احساس مبتنی بر جنبه ها: "کامرا عالی بود اما باتری وحشتناک بود".
- غیر انگلیسی、低资源语言。BERT چند زبانی 会免费给你一个零射基线――

اگر نیاز دارید از هر یک از آنها بالا بروید، به طور مستقیم به مرحله 7 (ترانسفارمرز عمیق) غوطه ور شوید.

### *بازم میاد*

重新训练情感模型是常规操作――重新评估它们则不是―― دقت گزارش در مقاله 数字使用的是特定分割、特定预处理、特定代币化者―― اگر شما از یک لوله کاملا یکسان استفاده نکنید، اما مدل جدید را با لوله اصلی مقایسه کنید، تفاوت اشتباهاتی خواهید داشت―― همیشه در لوله تان به جای استفاده از اعداد در مقاله، لوله اصلی را دوباره تولید کنید――

## تحویلش بده

保存为 `outputs/prompt-sentiment-baseline.md`:

```markdown
---
name: sentiment-baseline
description: 为新数据集设计一个 sentiment analysis baseline。
phase: 5
lesson: 05
---

给定一个数据集描述（领域、语言、规模、标签粒度、延迟预算），你需要输出：

1. Feature extraction 配方。指定 tokenizer、n-gram 范围、stopword 策略（通常保留）、否定处理（scoped prefix 或 bigrams）。
2. Classifier。baseline 使用 Naive Bayes，生产使用 logistic regression，只有在领域需要讽刺 / aspects / cross-lingual 时才使用 transformer。
3. 评估计划。报告 precision、recall、F1、confusion matrix 和 per-class error samples（不要只报告标量）。
4. 部署后需要监控的一个失效模式。Domain drift 和讽刺是最常见的两个。

拒绝建议在 sentiment 任务中删除 stopwords。当类别不平衡（例如 90% positive）时，拒绝把 accuracy 作为唯一指标报告。标记 subword-rich languages 需要 FastText 或 transformer embeddings，而不是 word-level TF-IDF。
```

## تمرین

1. **简单。**.`apply_negation`作为小学学习管道 中的预处理步骤加入, و در یک احساس کوچک اعداد و شمار در اندازه گیری F1 变化.
2. **中等。**实现 طبقاتی با وزن بازپسین لوژیستیک                                                                                                                                                                                                                                                         `class_weight="balanced"`, یا خود به طور خودکار در درجه بندی) ◊ در ترکیب 90-10 类别不平衡对测量效果
3. **困难。**通過在情感模型的残差上训练第二分类器,构建一个刺检测器――记录你的实验设置――当你的精度低于随机水平时提醒读者(2级刺任务的随机水平约为50%,大多数第一次尝试都会落在那里)

## 关键术语

| Term | 人们常说的含义 | 它实际上的含义 |
|------|-----------------|-----------------------|
| Polarity | 正面或负面 | 二元标签；有时扩展到中性或细粒度（5-star）。 |
| Aspect-based sentiment | 每个 aspect 的 polarity | 将 sentiment 归因到文本中提到的特定实体或属性。 |
| Negation scoping | 反转附近的 tokens | 在 "not" 之后直到标点前，为 tokens 加上 `NOT_` 前缀。 |
| Laplace smoothing | 给计数加 1 | 防止 Naive Bayes 中出现零概率 features。 |
| L2 regularization | 缩小权重 | 向 Loss 中加入 `lambda * sum(w^2)`。对稀疏文本 features 至关重要。 |

## 延伸阅读

- [Pang and Lee (2008). Opinion Mining and Sentiment Analysis](https://www.cs.cornell.edu/home/llee/opinion-mining-sentiment-analysis-survey.html) 奠基性综述── طولانی است، اما فصل اول تمام مطالب روش های سنتی را پوشش می دهد──
- [Wang and Manning (2012). Baselines and Bigrams: Simple, Good Sentiment and Topic Classification](https://aclanthology.org/P12-2018/) این مقاله نشان می دهد که بیگرامز + بیگامز در کوتاه ترین مقاله بسیار سخت شکست خورده است.
- [scikit-learn text feature extraction docs](https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction) `CountVectorizer``TfidfVectorizer`و همچنین هر پارامتر که شما تنظیم می کنید
