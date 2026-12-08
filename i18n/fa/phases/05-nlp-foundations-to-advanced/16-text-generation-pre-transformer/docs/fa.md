# ترانسفارمر 之前的文本生成  N-gram 语言模型

> اگر یک کلمه شگفت انگیز باشد، مدل نیست.

**Type:** Build
**Languages:** Python, TypeScript
**先修要求：**مرحله 5 · 01 (文本处理) ، مرحله 2 · 14 (بایس های بیگانه)
**Time:** ~45 分钟

## 问题

در ترانسفارمر 之前, در RNN 之前, در کلمه ایمبدن 之前, زبان مدل通过统计一个词跟在前面 `n-1`个词后的频率来预测 下一个词――统计 "قط" → "نشسته" 47 بار،"قط" → "قفز" 12 بار،"قط" → "چسب" 0 بار٬归一化后得到一个概率分布٬

این مدل زبان است. از سال 1980 تا 2015، هر دستگاه تشخیص صدا، هر دستگاه چک کردن، هر سیستم ترجمه ماشین مبتنی بر عبارت، از آن استفاده می کرد. زمانی که شما نیاز به یک زبان ارزان داشتید، هنوز هم در حال اجرا است.

یک سوال واقعی این است که چگونه با نماد های n-gram قابل برخورد است. مدل های اولیه مبتنی بر حساب به هر چیزی که دیده نشده است احتمال تقسیم صفر را می دهند، که باعث فاجعه می شود، زیرا جمله ها طولانی هستند، و تقریباً هر جمله طولانی حداقل شامل یک سری از نمایان نشده است.

## 概念

![N-gram model: count, smooth, generate](../assets/ngram.svg)

### 预测 بازی

قبل از ظهور این مکانیسم، یک آزمایش تعریف کرد که چه چیزی مدل زبان است.

این حدس ها جزئیات بی اهمیت نیستند. آنها به متن بدون ضرر دوباره کدگذاری می شوند: به یک حدس دهنده کاملا یکسان، ترتیب تعداد را به یک حدس دهنده دیگر تحویل دهید، او می تواند هر حرف را بازگرداند، زیرا در هر موقعیت او دقیقا می داند که کدام حدس ها در پیش روی آن قرار دارند.

شانون در سال 1951 این آزمایش را انجام داد، تعداد بدست آمده تا امروز این زمینه را حاکم می کند. یک خط 27 علامت است که 26 حرف اضافه شده است.`log2(27) ≈ 4.75`بایت ها٬ دارای 100 حرف در زیر است. حدس زننده های انسانی در بین هر حرف 0.6 تا 1.3 بیت قرار دارند.

هر مدل زبان بعد از آن، بازیکن ماشین بازی است، هر عدد ارزیابی در این کلاس، حساب بازی است:

- **Cross-entropy loss**در واقع، در بازی حدس زدن، امتیاز را به حداقل می رساند.
- **Perplexity**آره`2^bits`(یا `e^nats`): بعد از مدل حدس زدن هنوز هم در مقابل تقسیم بندی است. در 27 علامت، معادل شکلی از حدس زدن 27 است.
- **Context length 就是玩家的记忆。**تریگرام مدل با دو توکن حافظه بازی بازی.

باید توجه داشته باشی که این بازی به هر حرف به بیت است`log2`) شمارش، و زیر n-گرام 公式 بر اساس هر کلمه نشان داده شده است 以 nats(طبيعی بر اساس تعداد) شمارش.`e^H`مثل اینکه به اندازه ی قطعات`2^H`، این دو نقطه نظر با واحد های مختلف انجام شده است همان اندازه گیری.

```figure
prediction-game
```

**N-gram probability:** `P(w_i | w_{i-n+1}, ..., w_{i-1})`❖ ثابت`n`(معمولاً تریگرام با استفاده از 3,4 گرم با استفاده از 4)

```math
P(w \mid \text{context}) = \frac{\mathop{\mathrm{count}}(\text{context}, w)}{\mathop{\mathrm{count}}(\text{context})}
```

**零计数问题。** هر تمرین که در آن ها ندیده شود، احتمال صفر را پیدا می کند  یک مطالعه در سال 2007 در مورد کورپوس براون نشان داد که حتی در مدل ۴ گرم نیز ۳۰ درصد از تمرین های ۴ گرم در تمرین دیده نشده است 

**Smoothing 方法，按复杂度递增：**

1. **Laplace (add-one)。**به هر شماره ي زيادي 1... ساده، ولي در موارد نادر خيلي بد...
2. **Good-Turing。**بر اساس فرکانس فرکانس، کیفیت احتمال را از رویدادهای زیاد به رویدادهای ناشناخته توزیع کنید.
3. **Interpolation。**استفاده می شود از تنظیمات وزن
4. **Backoff。**اگر n-گرام 计数为零،就回归到 (n-1) -گرام――Katz backoff 会对其归归化――
5. **Absolute discounting。**از تمام حساب ها یک تخفیف ثابت را از دست بده`D`، دوباره به اتفاقات ناشناخته تقسیم شد
6. **Kneser-Ney。**تخفیف مطلق 加上一个巧妙的低阶模型选择: استفاده از *احتمال ادامه*(一个词出现多少种背景中),而不是原始频率。

Kneser-Ney's洞见很深──"سان فرانسيسکو"是常见大gram──"فرانسیسکو" 主要出现在"San" 之后──朴素的绝对折扣会给"فرانسیسکو" 很高的 unigram 概率(因为计数很高)──Kneser-Ney注意到"فرانسیسکو" تنها در یک زمینه ظاهر می شود، بنابراین相应降低 احتمال ادامه آن──结果:

**评估：perplexity。**در مجموعه آزمون های انجام شده، هر کلمه شاخص احتمال متوسط منفی log-احتمالات است.

```math
\text{perplexity} = \exp\left(-\frac{1}{N} \sum_i \log P(w_i \mid \text{context}_i)\right)
```


```figure
ngram-backoff
```


## ساختش

### مرحله 1: تراژدی

```python
from collections import Counter, defaultdict


def train_ngram(corpus_tokens, n=3):
    ngrams = Counter()
    contexts = Counter()
    for sentence in corpus_tokens:
        padded = ["<s>"] * (n - 1) + sentence + ["</s>"]
        for i in range(len(padded) - n + 1):
            ctx = tuple(padded[i:i + n - 1])
            word = padded[i + n - 1]
            ngrams[ctx + (word,)] += 1
            contexts[ctx] += 1
    return ngrams, contexts


def raw_probability(ngrams, contexts, context, word):
    ctx = tuple(context)
    if contexts.get(ctx, 0) == 0:
        return 0.0
    return ngrams.get(ctx + (word,), 0) / contexts[ctx]
```

输入是标记式句子的列表──输出是 n-gram 计数和文本 计数──`<s>`و`</s>`. " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " " و " " " " " " " " " " " " " " " " " " " " " " " " " " " "

### 步骤 2: صاف کردن لپلائز

```python
def laplace_probability(ngrams, contexts, vocab_size, context, word):
    ctx = tuple(context)
    numerator = ngrams.get(ctx + (word,), 0) + 1
    denominator = contexts.get(ctx, 0) + vocab_size
    return numerator / denominator
```

به هر شمارش اضافه 1... می تواند صاف کند، اما احتمال زیاد را به رویدادهای ناشناخته تقسیم می کند، و همچنین به رویدادهای نادر شناخته شده آسیب می رساند.

### 步骤 3: Kneser-Ney ((بگرام، متمایز)

```python
def kneser_ney_bigram_model(corpus_tokens, discount=0.75):
    unigrams = Counter()
    bigrams = Counter()
    unigram_contexts = defaultdict(set)

    for sentence in corpus_tokens:
        padded = ["<s>"] + sentence + ["</s>"]
        for i, w in enumerate(padded):
            unigrams[w] += 1
            if i > 0:
                prev = padded[i - 1]
                bigrams[(prev, w)] += 1
                unigram_contexts[w].add(prev)

    total_unique_bigrams = sum(len(ctx_set) for ctx_set in unigram_contexts.values())
    continuation_prob = {
        w: len(ctx_set) / total_unique_bigrams for w, ctx_set in unigram_contexts.items()
    }

    context_totals = Counter()
    for (prev, w), count in bigrams.items():
        context_totals[prev] += count

    unique_follow = defaultdict(set)
    for (prev, w) in bigrams:
        unique_follow[prev].add(w)

    def prob(prev, w):
        count = bigrams.get((prev, w), 0)
        denom = context_totals.get(prev, 0)
        if denom == 0:
            return continuation_prob.get(w, 1e-9)
        first_term = max(count - discount, 0) / denom
        lambda_prev = discount * len(unique_follow[prev]) / denom
        return first_term + lambda_prev * continuation_prob.get(w, 1e-9)

    return prob
```

سه قسمت فعاليت`continuation_prob`捕捉这个词现在出现了多少种不同的背景中?`lambda_prev`️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ 

### مرحله 4: با نمونه گیری

```python
import random


def generate(prob_fn, vocab, prefix, max_len=30, seed=0):
    rng = random.Random(seed)
    tokens = list(prefix)
    for _ in range(max_len):
        candidates = [(w, prob_fn(tokens[-1], w)) for w in vocab]
        total = sum(p for _, p in candidates)
        r = rng.random() * total
        acc = 0.0
        for w, p in candidates:
            acc += p
            if r <= acc:
                tokens.append(w)
                break
        if tokens[-1] == "</s>":
            break
    return tokens
```

根据概率比例样本化――每个种子 总会给出不同的输出――对于类似光束搜索的输出,在每一步选择 argmax(贪),并加入一个小的随机旋(温度)

### مرحله 5: حيرانگي

```python
import math


def perplexity(prob_fn, sentences):
    total_log_prob = 0.0
    total_tokens = 0
    for sentence in sentences:
        padded = ["<s>"] + sentence + ["</s>"]
        for i in range(1, len(padded)):
            p = prob_fn(padded[i - 1], padded[i])
            total_log_prob += math.log(max(p, 1e-12))
            total_tokens += 1
    return math.exp(-total_log_prob / total_tokens)
```

越低越好──对于 Brown corpus, یک مدل KN 4 گرام خوب را تنظیم کنید.                                                                                                                                                                                                                                                    

## استفاده کن

- **经典 NLP 教学。**شما می توانید در مورد نرم کردن MLE و سردرگمی پیدا کنید
- **KenLM。**生产级 n-gram 库──在语音和MT 系统中作为回得器 使用,适合低延迟场景──
- **端侧 autocomplete。**مثلث در صفحه کلید هنوز هم همینطور است
- **Baselines。**در حال اعلام اينكه اين نيروال شما خيلي خوب است، بايد اول اين نيروال شما را به اندازه n گرم پيچيده کند.

## تحویلش بده
保存为 `outputs/prompt-lm-baseline.md`:

```markdown
---
name: lm-baseline
description: 在训练 Neural LM 之前，构建一个可复现的 n-gram 语言模型 baseline。
phase: 5
lesson: 16
---

给定一个 corpus 和目标用途（next-word prediction、rescoring、perplexity baseline），输出：

1. N-gram order。通用英语使用 trigram；如果 corpus 很大，使用 4-gram；语音 rescoring 使用 5-gram。
2. Smoothing。Modified Kneser-Ney 是默认选择；Laplace 只用于教学。
3. Library。生产使用 `kenlm`，教学使用 `nltk.lm`，只有为了学习才自己实现。
4. Evaluation。在训练集和测试集之间使用一致 Tokenization 的 held-out perplexity。

拒绝报告在被比较系统之间使用不同 Tokenization 计算出的 perplexity —— perplexity 数字只有在完全相同的 Tokenization 下才可比较。标记测试集中的 OOV rate；除非在训练期间预留特殊的 <UNK> Token，否则 KN 对 OOV 处理很差。
```

## تمرین

1. **Easy.**در یک 1000 جمله شیکسپیر corpus 上 تمرین trigram LM                                                                                                                                                                                                                                                       
2. **Medium.**برای نماد شما در شکستن شکسپیر در حال انجام شکسته شدن، کمال شکسته شدن را تحقق بخشید.
3. **Hard.**构建一个三重文字拼写纠错器:给定一个拼错的词及其背景,生成修正候选,并按 LM 下的背景概率 排序──在伯克贝克拼写 corpus(公开) 上评估──

## 关键术语
| Term | 人们通常怎么说 | 它实际是什么意思 |
|------|-----------------|-----------------------|
| N-gram | 词序列 | `n` 个连续 Token 的序列。 |
| Smoothing | 避免零 | 重新分配概率质量，使未见事件获得非零概率。 |
| Perplexity | LM 质量指标 | held-out 数据上的 `exp(-average log-prob)`。越低越好。 |
| Backoff | 回退到更短 context | 如果 trigram 计数为零，就使用 bigram。Katz backoff 将其形式化。 |
| Kneser-Ney | n-gram 的最佳 smoothing | Absolute discounting + 低阶模型的 continuation probability。 |
| Continuation probability | KN 专用 | `P(w)` 按 `w` 出现的 context 数量加权，而不是按原始计数加权。 |
| Entropy of text | 每个符号的信息量 | 在给定 context 的条件下，编码下一个符号平均需要的 bits。Shannon 在 1951 年对印刷英语（最多 100 个字母的 context）的估计：0.6-1.3 bits/letter，这是在任何模型出现之前测得的。 |

## 延伸阅读
- [Shannon (1951). Prediction and Entropy of Printed English](https://www.princeton.edu/~wbialek/rome/refs/shannon_51.pdf)  تعریف هر مدل زبان تا به امروز هنوز در حال بهینه سازی هدف تجربیات حدس زدن
- [Jurafsky and Martin — Speech and Language Processing, Chapter 3 (2026 draft)](https://web.stanford.edu/~jurafsky/slp3/3.pdf) n-گرام LM 和 سولینگ 
- [Chen and Goodman (1998). An Empirical Study of Smoothing Techniques for Language Modeling](https://dash.harvard.edu/handle/1/25104739) 确立 Kneser-Ney 作为最佳n-gram smoother 的论文──
- [Kneser and Ney (1995). Improved Backing-off for M-gram Language Modeling](https://ieeexplore.ieee.org/document/479394) 原始 KN 论文。
- [KenLM](https://kheafield.com/code/kenlm/) 快速的生产级 n-gram LM,2026 سال هنوز در استفاده دیر حساس است.
