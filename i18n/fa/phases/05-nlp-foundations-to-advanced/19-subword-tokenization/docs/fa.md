# نشانه گذاری زیر کلمه  BPE, WordPiece, Unigram, SentencePiece

> Tokenizer Word 会在未见的词上卡住。Character Tokenizer 会让序列长度暴──Subword Tokenizer میان دو تا تعادل پیدا میکند。هر یک از LLM های مدرن با یک نوع٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

**类型：**学习
**语言：**پیتون
**先修：**مرحله 5 · 01(معالجه متن) ، مرحله 5 · 04(گلوو / متن سریع / زیرکلمه)
**时间：**حدود 60 دقیقه

## 问题

لغت شما 50 هزار کلمه داره.`[UNK]`◊ مدل در حال حاضر هیچ سیگنال ای برای این کلمه ندارد. بدتر از این: در ۹۰ درصد پرونده های شما ۴۰ کلمه نادر وجود دارد، به این معنی که هر مقاله ۴۰ بیت اطلاعات را از دست می دهد.

زیرکلمه Tokenization  حل کرده این مشکل است.`untokenizable`→ `un`،`token`،`izable`◊ آموزش داده می تواند همه چیز را پوشش دهد، زیرا هر字符串 در نهایت یک بایت است.

در سال 2026 هر مرز LLM 都使用三种算法之一 (BPE、 یونیگرام、 ورد پیس) ،并由三种库之一封装 (tiktoken、SentencePiece、HF Tokenizers) ⋅ اگر یکی از آنها را انتخاب نکنی، نمی توانی یک مدل زبان منتشر کنی٬٬

## 概念

![BPE vs Unigram vs WordPiece, character-by-character](../assets/subword-tokenization.svg)

**BPE (Byte-Pair Encoding)。**از لغت سطح شخصیت 开始──统计每个相邻对──把最频繁的对 合并成一个新代号──重复直到达到目标词汇尺寸──主流算法:GPT-2/3/4、Llama、Gemma、Qwen2、Mistral──

**Byte-level BPE。**همان الگوریتم، اما بر اساس بائتهای اولیه ((256 个基础 token) ، نه یونکوید 字符――保证零 `[UNK]`توکن، یعنی هر بائتی 序列都可编码──GPT-2 使用 50,257 个 توکن(256 بائتی + 50,000 ادغام + 1 ویژه)──

**Unigram。**از یک لغت بزرگ شروع کنید. برای هر توکن تقسیم احتمال انیگرام. برای هر توکن، احتمال انیگرام. برای هر توکن، احتمال انیگرام. برای هر توکن که حداقل احتمال افزایش تراشه ها را افزایش دهد.

**WordPiece。**合并那些最大化训练 corpus احتمال زوج, نه بر اساس فرکانس اولیه.

**SentencePiece vs tiktoken。**SentencePiece is directly in original Unicode 文本上训练词汇(BPE یا Unigram) در کتابخانه,并把空白编码为`▁`✿tiktoken ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿

经验法则:

- **训练新的 vocabulary：**جملاتPiece ((多语言,无需预标签化) یا HF Tokenizers。
- **面向 GPT vocabulary 的快速推理：**تاکن ((cl100k_base、o200k_base)
- **两者都要：**"توکنيزرز" ، يک كشور تکمیل آموزش + خدمت


```figure
bpe-merge
```

## ساختش

### مرحله ی اول: از صفر تحقق BPE

见 `code/main.py`❖ چرخه:

```python
def train_bpe(corpus, num_merges):
    vocab = {tuple(word) + ("</w>",): count for word, count in corpus.items()}
    merges = []
    for _ in range(num_merges):
        pairs = Counter()
        for symbols, freq in vocab.items():
            for a, b in zip(symbols, symbols[1:]):
                pairs[(a, b)] += freq
        if not pairs:
            break
        best = pairs.most_common(1)[0][0]
        merges.append(best)
        vocab = apply_merge(vocab, best)
    return merges
```

این الگوریتم سه واقعیت را در نظر گرفته است.`</w>`标记词尾,因此 "低" (后) و "低" (前) خواهد بود区分──频率加权会让高频对 更早胜出──结合列表是有序的,推理会按训练顺序应用结合──

### مرحله 2: استفاده از یادگیری ادغام ها  کدگذاری

```python
def encode_bpe(word, merges):
    symbols = list(word) + ["</w>"]
    for a, b in merges:
        i = 0
        while i < len(symbols) - 1:
            if symbols[i] == a and symbols[i + 1] == b:
                symbols = symbols[:i] + [a + b] + symbols[i + 2:]
            else:
                i += 1
    return symbols
```

ساده تر انجامش بده$O(n \cdot \lvert \text{merges} \rvert)$△ تولید实现 ((تیکن های HF Tokenizers) با استفاده از جستجوی رتبه های ادغام و صف های اولویت، زمان运行接近线性。

### 步骤 3: 实践中的 SentencePiece

```python
import sentencepiece as spm

spm.SentencePieceTrainer.train(
    input="corpus.txt",
    model_prefix="my_tokenizer",
    vocab_size=8000,
    model_type="bpe",          # or "unigram"
    character_coverage=0.9995, # lower for CJK (e.g. 0.9995 for English, 0.995 for Japanese)
    normalization_rule_name="nmt_nfkc",
)

sp = spm.SentencePieceProcessor(model_file="my_tokenizer.model")
print(sp.encode("untokenizable", out_type=str))
# ['▁un', 'token', 'izable']
```

توجه: نیازی به پیش از توکن شدن نیست,空格编码为 `▁`،`character_coverage`کنترل نادر حروف نگهدارد یا نقشه برداری شده`<unk>`.در درجه ارتقاء

### مرحله 4: با استفاده از یک تاکتیک با لغت OpenAI سازگار

```python
import tiktoken
enc = tiktoken.get_encoding("o200k_base")
print(enc.encode("untokenizable"))        # [127340, 101028]
print(len(enc.encode("Hello, world!")))   # 4
```

仅编码――速度快(خراب پشت سر) ――在字节 计数、成本估算、文本窗口 预算方面,与GPT-4/5 توکنیزاسیون 精确匹配──

## سال 2026 هنوز هم در خط خط

- **Tokenizer drift。**در لغت A 上 آموزش، با لغت B 部署 ٬ توکن ID متفاوت است؛ مدل输遇变成垃圾٬ در CI 中检查 ٬`tokenizer.json`...هاش
- **Whitespace ambiguity。**در BPE "سلام" و "سلام" 会产生不同 Token──始终显式指定 `add_special_tokens`و`add_prefix_space`
- **Multilingual undertraining。**در زبان انگلیسی- سنگین corpora 生成 لغات 会把非 لاتین رسم الخط 切成多 5-10 倍的 Token。 همان طور پر در GPT-3.5 上 استفاده می شود ژاپنی / عربی 时成本高 5-10 倍。 o200k_base 部分修复这一点。
- **Emoji splits。**单个emoji 可能占 5个代币――在做文text 预算时检查检查点 的emoji 处理――

## استفاده کن

سال 2026:

| 情况 | 选择 |
|-----------|------|
| 从零训练 monolingual model | HF Tokenizers (BPE) |
| 训练 multilingual model | SentencePiece (Unigram, `character_coverage=0.9995`) |
| Serving 一个 OpenAI-compatible API | tiktoken (`o200k_base` for GPT-4+) |
| Domain-specific vocab（code、math、protein） | 在 domain corpus 上训练 custom BPE，并与 base vocab 合并 |
| Edge inference，小模型 | Unigram（较小的 vocabulary 效果更好） |

اندازه لغت یک تصمیم گیری است، نه یک عدد معمول.

##  منتشرش کن

保存为 `outputs/skill-bpe-vs-wordpiece.md`:

```markdown
---
name: tokenizer-picker
description: Pick tokenizer algorithm, vocab size, library for a given corpus and deployment target.
version: 1.0.0
phase: 5
lesson: 19
tags: [nlp, tokenization]
---

Given a corpus (size, languages, domain) and deployment target (training from scratch / fine-tuning / API-compatible inference), output:

1. Algorithm. BPE, Unigram, or WordPiece. One-sentence reason.
2. Library. SentencePiece, HF Tokenizers, or tiktoken. Reason.
3. Vocab size. Rounded to nearest 1k. Reason tied to model size and language coverage.
4. Coverage settings. `character_coverage`, `byte_fallback`, special-token list.
5. Validation plan. Average tokens-per-word on held-out set, OOV rate, compression ratio, round-trip decode equality.

Refuse to train a character-coverage <0.995 tokenizer on corpora with rare-script content. Refuse to ship a vocab without a frozen `tokenizer.json` hash check in CI. Flag any monolingual tokenizer under 16k vocab as likely under-spec.
```

## تمرین

1. **简单。**در`code/main.py`                                                                                                                                                                                                                                                              
2. **中等。**در 100 جمله ویکی پدیا انگلیسی 上比较 `cl100k_base``o200k_base`و یک تا شما با لغت=32k  آموزش جملاتPiece BPE نمره نمره.
3. **困难。**با استفاده از BPE、Unigram 和 WordPiece در یک کورپوس بالا آموزش. آنها را به طور جداگانه برای یک طبقه بندی کننده کوچک احساس، و اندازه گیری دقیق زیر جریان. این انتخاب می تواند F1  تغییر بیش از 1 نقطه؟

## 关键术语

| Term | 人们怎么说 | 它实际是什么意思 |
|------|-----------------|-----------------------|
| BPE | Byte-Pair Encoding | 贪心合并最频繁的 character pairs，直到达到目标 vocab size。 |
| Byte-level BPE | 永远没有 unknown tokens | 基于原始 256 bytes 的 BPE；GPT-2 / Llama 使用它。 |
| Unigram | 概率式 Tokenizer | 使用 log-likelihood 从大型候选集中剪枝；T5、Gemma 使用它。 |
| SentencePiece | 处理 whitespace 的那个 | 在原始文本上训练 BPE/Unigram 的库；空格编码为 `▁`。 |
| tiktoken | 速度快的那个 | OpenAI 的 Rust-backed BPE encoder，用于预构建 vocab。不训练。 |
| Merge list | 那些魔法数字 | 有序的 `(a, b) → ab` merges 列表；推理时按顺序应用。 |
| Character coverage | 多罕见才算太罕见？ | Tokenizer 必须覆盖的训练 corpus 中字符比例；典型值约为 0.9995。 |

## 延伸阅读

- [Sennrich, Haddow, Birch (2015). Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909) BPE 论文。
- [Kudo (2018). Subword Regularization with Unigram Language Model](https://arxiv.org/abs/1804.10959) Unigram 论文。
- [Kudo, Richardson (2018). SentencePiece: A simple and language independent subword tokenizer](https://arxiv.org/abs/1808.06226) این کتاب
- [Hugging Face — Summary of the tokenizers](https://huggingface.co/docs/transformers/tokenizer_summary) 简明参考。
- [OpenAI tiktoken repo](https://github.com/openai/tiktoken) کتاب آشپزی + لیست کدگذاری
