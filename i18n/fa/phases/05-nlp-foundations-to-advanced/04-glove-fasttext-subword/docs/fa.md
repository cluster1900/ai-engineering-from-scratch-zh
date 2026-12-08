# GloVe、FastText و ادغام زیرکلمه

> Word2Vec 为每个词训练一个嵌入──GloVe对共现矩阵做因子化──FastText Embedding 词的组成片段──BPE 连接到了变体──

**类型:**ساخت
**语言:**پایتون، تایپ اسکریپت
**先修要求:**مرحله 5 · 03 (Word2Vec از ابتدا)
**时间:**45 دقیقه

## 问题

Word2Vec  left left left دو سوال باز

اول، یک روش مطالعه هم وجود دارد که به طور مستقیم به عامل سازی ماتریکس مشترک (LSA ≠ HAL) می پردازد، نه به عنوان یک روش حذف نمودار آنلاین (Skip-gram 更新)). آیا روش تولید Word2Vec از نظر اساسی بهتر است یا این تفاوت فقط به دلیل دو روش پردازش شمارش شده است؟**GloVe** پاسخ به این سوال:配合精心选择的损失, ماتریکس فاکتورسازی می تواند متناسب باشد حتی فراتر از Word2Vec, و هزینه آموزش کمتر باشد.

دوم، هر دو روش هیچ گونه راه حل برای کلمات که هرگز دیده نشده است را حل نکرده اند.`Zoomer-approved``dogecoin`、上周刚被创造出来的任何专名词、罕见词根的每种折曲形式──**FastText**通过 ادغام 字符 n-grams  حل این مشکل شد: یک کلمه مجموعی از اجزای آن است، شامل مورفیم ها، بنابراین حتی از خارج از ذخایر لغات 词也能得到合理的矢量──

سوم، وقتی ترانسفورماتورها ظاهر شدند، مشکل دوباره تغییر کرد.**Byte-pair encoding (BPE)** و روش های مرتبط با آن از طریق یادگیری پوشش همه چیز از زیرکلمه های زیرکلمه های بلندکدد  حل این مشکل بود.

در اين درس به بعد اين سه تا رو ميگي و بعدش ميگه چه وقت بايد يکي رو انتخاب کني.

## 概念

**GloVe (Global Vectors)。**构建词-词共现 ماتریس `X`، از جمله`X[i][j]`表示词 `j`出现在词 `i`上下文中的频率──训练 ویکتور، تا `v_i · v_j + b_i + b_j ≈ log(X[i][j])`△ نسبت به خسارت اضافه حق، اجتناب高频词 نسبت به占据主导──完成──

**FastText。**یک کلمه است که از آن حرف n-گرام اضافه شده کلمه خود را مجموع.`where`تبدیل شد`<wh, whe, her, ere, re>, <where>`△词 ویکتور 是这些组成 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △词 △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △    △ △     △ △                       `whereupon`) می تواند از n-گرام شناخته شده 组合出来──

**BPE (Byte-Pair Encoding)。**از单个字符 (单个字节) 开始――统计 corpus 中每个相邻对――把最高频的对 合并成新代币――重复`k`بعدی: نتیجه: از طریق علامت پایه اضافه شده`k`次合并组成的词汇(( از بایت ها 开始时为 `k + 256`个标记),其中高频序列(`ing``tion``the`) یک توکن است، یک کلمه نادر به صورت یک قطعه از آن جدا می شود.


```figure
n5-subword-merge
```

## ساخت و ساز

### گلوو: فاکتور کردن 共现 ماتریکس

```python
import numpy as np
from collections import Counter


def build_cooccurrence(docs, window=5):
    pair_counts = Counter()
    vocab = {}
    for doc in docs:
        for token in doc:
            if token not in vocab:
                vocab[token] = len(vocab)
    for doc in docs:
        indexed = [vocab[t] for t in doc]
        for i, center in enumerate(indexed):
            for j in range(max(0, i - window), min(len(indexed), i + window + 1)):
                if i != j:
                    distance = abs(i - j)
                    pair_counts[(center, indexed[j])] += 1.0 / distance
    return vocab, pair_counts


def glove_train(vocab, pair_counts, dim=16, epochs=100, lr=0.05, x_max=100, alpha=0.75, seed=0):
    n = len(vocab)
    rng = np.random.default_rng(seed)
    W = rng.normal(0, 0.1, size=(n, dim))
    W_tilde = rng.normal(0, 0.1, size=(n, dim))
    b = np.zeros(n)
    b_tilde = np.zeros(n)

    for epoch in range(epochs):
        for (i, j), x_ij in pair_counts.items():
            weight = (x_ij / x_max) ** alpha if x_ij < x_max else 1.0
            diff = W[i] @ W_tilde[j] + b[i] + b_tilde[j] - np.log(x_ij)
            coef = weight * diff

            grad_W_i = coef * W_tilde[j]
            grad_W_tilde_j = coef * W[i]
            W[i] -= lr * grad_W_i
            W_tilde[j] -= lr * grad_W_tilde_j
            b[i] -= lr * coef
            b_tilde[j] -= lr * coef

    return W + W_tilde
```

دو قسمت فعاليت وجود داره.`f(x) = (x/x_max)^alpha`会降低非常高频词对(مثلاً`(the, and)`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`W`(در مرکز) و `W_tilde`(تاریخ) مجموع دو جدول: (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (تاریخ) (ت) (تاریخ) (تاریخ) (ت) (تاریخ) (تاریخ) (ن) (ن) (ن) (ن) (ن) (ن) (ن) (ن) (ن) (ن) (ن) (ن) (ن) (ن) (ن)

### FastText:شامل سازی های آگاه از زیرکلمه

```python
def char_ngrams(word, n_min=3, n_max=6):
    wrapped = f"<{word}>"
    grams = {wrapped}
    for n in range(n_min, n_max + 1):
        for i in range(len(wrapped) - n + 1):
            grams.add(wrapped[i:i + n])
    return grams
```

```python
>>> char_ngrams("where")
{'<where>', '<wh', 'whe', 'her', 'ere', 're>', '<whe', 'wher', 'here', 'ere>', '<wher', 'where', 'here>'}
```

هر کلمه از این n-گرام 集合表示 (معمولا 3 تا 6 个字符) ⋅词 ایمبدن هم مجموع ایمبدن های این n-گرام است. برای تمرین های skip-gram، آن را به Word2Vec متصل کنید.

```python
def fasttext_vector(word, ngram_table):
    grams = char_ngrams(word)
    vecs = [ngram_table[g] for g in grams if g in ngram_table]
    if not vecs:
        return None
    return np.sum(vecs, axis=0)
```

برای کلمات ناشناخته، تا زمانی که چند تا از این n-گرام ها شناخته شده، شما هنوز هم می توانید یک ویکتور به دست آورید.`whereupon`با`where`共享 `<wh``her``ere`و`<where`پس هر دو جايون هم نزديک هم ميشن

### BPE: یادگیری حاصل از لغات زیر کلمه

```python
def learn_bpe(corpus, k_merges):
    vocab = Counter()
    for word, freq in corpus.items():
        tokens = tuple(word) + ("</w>",)
        vocab[tokens] = freq

    merges = []
    for _ in range(k_merges):
        pair_freq = Counter()
        for tokens, freq in vocab.items():
            for a, b in zip(tokens, tokens[1:]):
                pair_freq[(a, b)] += freq
        if not pair_freq:
            break
        best = pair_freq.most_common(1)[0][0]
        merges.append(best)

        new_vocab = Counter()
        for tokens, freq in vocab.items():
            new_tokens = []
            i = 0
            while i < len(tokens):
                if i + 1 < len(tokens) and (tokens[i], tokens[i + 1]) == best:
                    new_tokens.append(tokens[i] + tokens[i + 1])
                    i += 2
                else:
                    new_tokens.append(tokens[i])
                    i += 1
            new_vocab[tuple(new_tokens)] = freq
        vocab = new_vocab
    return merges


def apply_bpe(word, merges):
    tokens = list(word) + ["</w>"]
    for a, b in merges:
        new_tokens = []
        i = 0
        while i < len(tokens):
            if i + 1 < len(tokens) and tokens[i] == a and tokens[i + 1] == b:
                new_tokens.append(a + b)
                i += 2
            else:
                new_tokens.append(tokens[i])
                i += 1
        tokens = new_tokens
    return tokens
```

```python
>>> corpus = Counter({"low": 5, "lower": 2, "newest": 6, "widest": 3})
>>> merges = learn_bpe(corpus, k_merges=10)
>>> apply_bpe("lowest", merges)
['low', 'est</w>']
```

اولین بار هم ملاقات می شود و معمولاً هم همسایه می شود.`low``est``tion`) به یک توکن تبدیل می شود، نادر کلمه ها به صورت خالص جدا می شوند.

واقعا GPT / BERT / T5 Tokenizers 会学习 30k-100k 个合并──结果是: هر文本都能 टोकانیز 成一段长度受限已知IDs 序列,永远不会有OOV──

## استفاده

در عمل، تو خيلي کم خودت اين چيزها رو آموزش ميدي.

```python
import fasttext.util
fasttext.util.download_model("en", if_exists="ignore")
ft = fasttext.load_model("cc.en.300.bin")
print(ft.get_word_vector("whereupon").shape)
print(ft.get_word_vector("zoomerapproved").shape)
```

در ترانسفارمر 时代 با استفاده از BPE 风格 زیرکلمه نشان دادن:

```python
from transformers import AutoTokenizer

tok = AutoTokenizer.from_pretrained("gpt2")
print(tok.tokenize("unbelievably tokenized"))
```

```
['un', 'bel', 'iev', 'ably', 'Ġtoken', 'ized']
```

`Ġ`پیش标记词边界(GPT-2 约定) ・・・每个现代 Tokenizer 都是 BPE 变体、WordPiece(BERT) یا جملاتیPiece(T5、LLaMA) ・・・

### چی وقت انتخاب کنی

| 情况 | 选择 |
|-----------|------|
| 预训练通用词 Vector，不需要 OOV 容忍度 | GloVe 300d |
| 预训练通用词 Vector，必须处理拼写错误 / 新词 / 形态丰富的语言 | FastText |
| 任何输入 transformer 的内容（训练或 inference） | 模型随附的 Tokenizer。永远不要替换。 |
| 从零训练自己的语言模型 | 先在你的 corpus 上训练 BPE 或 SentencePiece Tokenizer |
| 使用 linear model 做生产级文本 Classification | 仍然是 TF-IDF。Lesson 02。 |

## 交付

保存为 `outputs/skill-embeddings-picker.md`:

```markdown
---
name: tokenizer-picker
description: Pick a tokenization approach for a new language model or text pipeline.
version: 1.0.0
phase: 5
lesson: 04
tags: [nlp, tokenization, embeddings]
---

Given a task and dataset description, you output:

1. Tokenization strategy (word-level, BPE, WordPiece, SentencePiece, byte-level). One-sentence reason.
2. Vocabulary size target (e.g., 32k for an English-only LM, 64k-100k for multilingual).
3. Library call with the exact training command. Name the library. Quote the arguments.
4. One reproducibility pitfall. Tokenizer-model mismatch is the single most common silent production bug; call out which pair must be used together.

Refuse to recommend training a custom tokenizer when the user is fine-tuning a pretrained LLM. Refuse to recommend word-level tokenization for any model targeting production inference. Flag non-English / multi-script corpora as needing SentencePiece with byte fallback.
```

## تمرین

1. **Easy。**运行 `char_ngrams("playing")`و`char_ngrams("played")`△ محاسبه دو n-گرام 集合 Jaccard همپوشانی.`pla``lay``play`), به همین دلیل است که FastText می تواند به خوبی به شکل تغییر تغییر.
2. **Medium。**扩展 `learn_bpe`برای پیگیری لغت 增长── رسم توکن ها در هر کارپوس-کاراکتر 随着 ادغام عملکردهای تغییر اعداد── شما باید ببینید یک شروع سریع فشرده شدن، سپس به حدود ~2-3 کاراکتر در هر توکن نزدیک شوید──
3. **Hard。**در شیکسپیئر  کامل آثار آموزش یک BPE یک هزار ادغام                                                                                                                                                                                                                                                       

## 关键术语

| 术语 | 人们的说法 | 它实际上的含义 |
|------|-----------------|-----------------------|
| Co-occurrence matrix | 词-词频率表 | `X[i][j]` = 词 `j` 出现在词 `i` 周围窗口中的频率。 |
| Subword | 词的一部分 | 字符 n-gram（FastText）或学习得到的 Token（BPE/WordPiece/SentencePiece）。 |
| BPE | Byte-pair encoding | 迭代合并最高频相邻 pairs，直到 vocabulary 达到目标大小。 |
| OOV | Out of vocabulary | 模型从未见过的词。Word2Vec/GloVe 会失败。FastText 和 BPE 能处理。 |
| Byte-level BPE | 原始 bytes 上的 BPE | GPT-2 的方案。Vocabulary 从 256 个 bytes 开始，所以任何东西都不会 OOV。 |

## 延伸阅读

- [Pennington, Socher, Manning (2014). GloVe: Global Vectors for Word Representation](https://nlp.stanford.edu/pubs/glove.pdf) گلوی 论文,七页, تا امروز هنوز هم بهترین توصیه در مورد از دست دادن است.
- [Bojanowski et al. (2017). Enriching Word Vectors with Subword Information](https://arxiv.org/abs/1607.04606) فاست متکس
- [Sennrich, Haddow, Birch (2016). Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909) 将 BPE 引入现代 NLP 的论文──
- [Hugging Face tokenizer summary](https://huggingface.co/docs/transformers/tokenizer_summary) BPE、WordPiece 和 SentencePiece در عمل تا چه حد متفاوت است.
