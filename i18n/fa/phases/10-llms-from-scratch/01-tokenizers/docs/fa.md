# توکن: BPE، WordPiece، SentencePiece

> 分词器(Tokenizer) متن را به مدل زبان در نظر گرفته شده تبدیل می کند، و این اعداد را تعیین می کند که آیا به معنای زبان می شود یا تلف می شود.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 05 (NLP Foundations)
**Time:** ~90 minutes

## هدف یادگیری
- از صفر به صفر بر اساس الگورتھمی BPE 分词، به صورت تمرین نوشتن WordPiece 合并规则، می توان آن ها را با یک Unigram 分词 که از طریق یک جدول کلمات کوتاه و نه از طریق یک ترکیب می شود مقایسه کرد.
-  توضیح حجم لغت  چگونه بر اثر مدل تاثیر می گذارد: 过小会产生长序列, 过大会浪费嵌入参数
- 分析不同语言和代码中的 توکن ها, شناسایی مشخص توکن ها 在哪里失效
- استفاده از tiktoken و phrasepiece کتابخانه ها برای نشان دادن متن, و بررسی تولید شده رمز شناسه

## 问题
شما در رشته ی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالیات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالی تحصیلات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالیات عالی.

از "سلام، جهان!" تا [15496, 11, 995, 0]، تفاوت بین توکنیزر است. هر کلمه، هر خالی، هر نماد علامت، باید اول به عدد کامل تبدیل شود، تا مدل بتواند آن را پردازش کند. این تغییر متوسط نیست.

اگر اینجا اشتباه کنید، مدل می تواند ظرفیت تلف شود، با استفاده از چندین توکن برای کدگذاری کلمات عادی. "به ندرت" تبدیل به چهار توکن می شود، نه یک. برای متن پرتوگرافی، پنجره زمینه 128K شما در واقع به طور مداوم 75 درصد کاهش یافته است.

شما در مورد GPT-4 یا کلاود هر تماس API را شروع می کنید، به عنوان یک توکن 定价.

## 概念
### 三种失败的方法 (و همچنین یک روش برای پیروزی)

برای تبدیل متن به اعداد، سه روش آشکار وجود دارد. دو روش از آن ها قابل مقیاس بندی نیستند.

**Word-level tokenization**按空格和标点切分──" گربه نشسته" 会变成 ["The", "cat", "sat"]──很简单──但是" توکنیزاسیون" 怎么办?"GPT-4o"`[UNK]`نماد -- این مدل در گفتار است  我完全不知道这是什么── تنها انگلیسی دارای بیش از یک میلیون نوع کلمات است٬ اضافه کردن کد،URLs٬ علوم حساب و حساب و همچنین 100 زبان دیگر، شما نیاز به یک لغت بزرگ بی حد٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

**Character-level tokenization**走向另一个方向──"سلام"会变成 ["h", "e", "l", "l", "l", "o"]──词汇 很小(几百个字符)──永远不会有未知代号──但序列会变得极长──一个本来是10个字级代号的句子,会变成50个字符级代号──模型必须学会"t"、"h"、"e" 放在一起表示"the" -- 放注意能力消耗在一个人类三岁就能学会的东西上──

**Subword tokenization**找到了平衡点──常见词保持完整:"the" 是一个代币──罕见词会分解成有意的片段:"不快乐" 变成 ["un", "happy", "ness"]──词典 保持可控(30K تا 128K توکن)──序列保持较短──未知 توکن 基本消失,因为任何词都可以由子词组成出来──

هر یک از LLM های مدرن از توکنزاسیون زیر کلمه استفاده می کنند.

```mermaid
graph TD
    A["Text: 'unhappiness'"] --> B{"Tokenization Strategy"}
    B -->|Word-level| C["['unhappiness']\n如果在 vocab 中则为 1 token\n否则为 [UNK]"]
    B -->|Character-level| D["['u','n','h','a','p','p','i','n','e','s','s']\n11 tokens"]
    B -->|Subword BPE| E["['un','happi','ness']\n3 tokens"]

    style C fill:#ff6b6b,color:#fff
    style D fill:#ffa500,color:#fff
    style E fill:#51cf66,color:#fff
```

### BPE: کدگذاری بایت های جفت

BPE یک الگوریتم فشرده سازی است که بعداً برای توکن سازی دوباره استفاده شد. این ایده ساده تا می تواند روی یک کارت شاخص نوشته شود.

از یک تاژوی شروع شود. هر جفت همسایه در زبان. به یک جفت جدید تبدیل می شود. تکرار این فرآیند تا زمانی که به اندازه لغت هدف برسد.

```figure
tokenizer-bpe
```

در زیر یک BPE بسیار کوچک در کار است که شامل "کمترین" و "نویترین" می شود:

```
Corpus（带 word frequencies）:
  "lower"  x5
  "lowest" x2
  "newest" x6

Step 0 -- 从字符开始:
  l o w e r       (x5)
  l o w e s t     (x2)
  n e w e s t     (x6)

Step 1 -- 统计相邻 pairs:
  (e,s): 8    (s,t): 8    (l,o): 7    (o,w): 7
  (w,e): 13   (e,r): 5    (n,e): 6    ...

Step 2 -- Merge 最高频 pair (w,e) -> "we":
  l o we r        (x5)
  l o we s t      (x2)
  n e we s t      (x6)

Step 3 -- 重新统计并 merge (e,s) -> "es":
  l o we r        (x5)
  l o we s t      (x2)    <- 'es' 只由 'e'+'s' 形成，不是 'we'+'s'
  n e we s t      (x6)    <- 等等，'we' 前面有 'e'，'we' 后面有 's'

实际精确跟踪如下:
  在 "we" merge 之后，剩余 pairs:
  (l,o): 7   (o,we): 7   (we,r): 5   (we,s): 8
  (s,t): 8   (n,e): 6    (e,we): 6

Step 3 -- Merge (we,s) -> "wes" 或 (s,t) -> "st"（同为 8，选第一个）:
  Merge (we,s) -> "wes":
  l o we r        (x5)
  l o wes t       (x2)
  n e wes t       (x6)

Step 4 -- Merge (wes,t) -> "west":
  l o we r        (x5)
  l o west        (x2)
  n e west        (x6)

...继续，直到达到目标 vocab size。
```

جدول ادغام این است که Tokenizer است. باید در قالب جدید کدگذاری شود. به ترتیب استفاده از ادغام ها در قالب آموزش ها، انتخاب می شود که کدام ادغام ها وجود دارند.

```mermaid
graph LR
    subgraph Training["BPE Training Loop"]
        direction TB
        T1["Start: character vocabulary"] --> T2["Count all adjacent pairs"]
        T2 --> T3["Merge most frequent pair"]
        T3 --> T4["Add merged token to vocab"]
        T4 --> T5{"Reached target\nvocab size?"}
        T5 -->|No| T2
        T5 -->|Yes| T6["Done: save merge table"]
    end
```

### BPE باط (GPT-2، GPT-3, GPT-4)

استاندارد BPE در کاراکترهای یونیکوڈ 上运行。BPE در سطح بائیت ها در بائیت های اولیه ((0-255)  上运行。 این به شما یک لغت اساسی واقعی برای 256 را می دهد، قادر به پردازش هر زبان یا کدگذاری است، و هرگز نمایه ناشناخته تولید نمی کند。

GPT-2 این روش را معرفی کرد. لغت اساسی را پوشش می دهد. BPE در این زمینه ترکیب می شود. کتابخانه تکیک های OpenAI از BPE سطح بایت را به دست آورد و از این اندازه های لغت استفاده می کند:

- GPT-2: 50257 توکن
- GPT-3.5/GPT-4: ~100،256 توکن (تخفیق cl100k_base)
- GPT-4o: 200،019 توکن (o200k_base encoding)

### ورد پیس (BERT)

WordPiece به نظر می رسد شبیه BPE، اما روش انتخاب ادغام متفاوت است.

```
BPE merge criterion:      count(A, B)
WordPiece merge criterion: count(AB) / (count(A) * count(B))
```

BPE سوال این است که: کدام جفت بیشتر اتفاق می افتد؟WordPiece سوال این است که: کدام جفت بیشتر از پیش بینی های تصادفی اتفاق می افتد؟ این تفاوت کوچک باعث ایجاد لغات های مختلف می شود.

WordPiece همچنین از پیشگویی "##" برای نشان دادن زیرکلمات ادامه استفاده می کند:

```
"unhappiness" -> ["un", "##happi", "##ness"]
"embedding"   -> ["em", "##bed", "##ding"]
```

پیشگویی "##" 告诉你 این قطعه 延续前一个 Token──BERT استفاده از WordPiece, لغت برای 30,522 توکنها── هر ویرانت BERT -- DistilBERT, ROBERTA's Tokenizer  در واقع BPE است, اما BERT در واقع WordPiece──

### جمله (لاما، T5)

SentencePiece 把输入视为原始 یونیکوڈ کاراکتر 流,其中包括空白符. بدون مرحله پیش از توکن شدن. بدون هیچ قواعد خاصی در مورد کلمات. این امر باعث می شود که آن را واقعاً زبان ناپسند کنند.

جملات پیس  حمایت از دو نوع الگوریتم:
- **BPE mode**: منطق ادغام مشابه با استاندارد BPE، برای استفاده از یک سری از اسطوره های اولیه استفاده می شود
- **Unigram mode**از یک لغت بزرگ شروع کنید، سپس از کل احتمال حذف کنید تا حداقل تاثیر بر توکن ها بگذارد. این فرآیند برعکس BPE است. نه ادغام، بلکه برش دادن.

Llama 2 استفاده از SentencePiece BPE, لغت برای 32,000 توکنها。T5 استفاده از SentencePiece Unigram, لغت برای 32,000 توکنها。 توجه: Llama 3 切换到了 مبتنی بر تکهکن باایت سطح BPE Tokenizer, حاوی 128,256 توکنها。

### حجم لغات

این یک تصمیم واقعی مهندسی است و نتایج قابل اندازه گیری دارد.

```mermaid
graph LR
    subgraph Small["Small Vocab (32K)\ne.g., BERT, T5"]
        S1["每段文本更多 tokens"]
        S2["更长的序列"]
        S3["更小的 embedding matrix"]
        S4["更好的 rare-word handling"]
    end
    subgraph Large["Large Vocab (128K+)\ne.g., Llama 3, GPT-4o"]
        L1["每段文本更少 tokens"]
        L2["更短的序列"]
        L3["更大的 embedding matrix"]
        L4["更快的 inference"]
    end
```

具体数字── برای یک لغت 128K 和 4,096 维 ایمبدن، تنها یک ماتریس ایمبدن این است 128,000 x 4,096 = 5.24 میلیارد پارامترها── برای لغت 32K،则 1.31 میلیارد پارامترها── فقط به خاطر اینکه Tokenizer 选择不同،就会产生 400 میلیون پارامتر تفاوتها──

اما لغات های بزرگتر می توانند به طور فزاینده ای متن را فشرده کنند. به عنوان یک بخش انگلیسی، با لغات 32K ممکن است 100 توکن نیاز داشته باشد، با لغت 128K ممکن است فقط 70 توکن نیاز داشته باشد. به این معنی که در طول نسل، گذراندن به جلو 30 درصد کاهش می یابد.

趋势很明确: حجم لغات 正在增长──GPT-2 使用 50,257──GPT-4 使用 ~100K──Llama 3 使用 128K──GPT-4o 使用 200K──

| Model | Vocab Size | Tokenizer Type | Avg Tokens per English Word |
|-------|-----------|----------------|---------------------------|
| BERT | 30,522 | WordPiece | ~1.4 |
| GPT-2 | 50,257 | Byte-level BPE | ~1.3 |
| Llama 2 | 32,000 | SentencePiece BPE | ~1.4 |
| GPT-4 | ~100,256 | Byte-level BPE | ~1.2 |
| Llama 3 | 128,256 | Byte-level BPE (tiktoken) | ~1.1 |
| GPT-4o | 200,019 | Byte-level BPE | ~1.0 |

### مالیات چند زبانی

Tokenizers مبتنی بر آموزش انگلیسی برای زبان های دیگر بسیار بد است. در Tokenizer GPT-2 به طور متوسط هر کلمه نیاز به 2-3 توکن دارد.

این دلیل است که Llama 3 لغت را از 32K به 128K گسترش می دهد.


```figure
tokenizer-tradeoff
```

## ساختش
### 步骤 1: نشان دهنده سطح شخصیت

از پایه شروع کنید. توکنزرهای سطح شخصیت هر یک از این کاراکترها را به نقطه کد یونیکوید خود نمایش می دهند.

```python
class CharTokenizer:
    def encode(self, text):
        return [ord(c) for c in text]

    def decode(self, tokens):
        return "".join(chr(t) for t in tokens)
```

"سلام" می شود [104, 101, 108, 108, 111]. هر حرف نماد خودش است.

### 步骤 2: BPE Tokenizer از ابتدا

واقعا از اجراها استفاده می شود. ما در بائتهای اولیه هستیم. مثل GPT-2 یکچنان) ، جفت های آمار، ترکیب ترین جفت ها،并按顺序记录 هر بار ترکیب می شوند. جدول ترکیب ها، Tokenizer است.

```python
from collections import Counter

class BPETokenizer:
    def __init__(self):
        self.merges = {}
        self.vocab = {}

    def _get_pairs(self, tokens):
        pairs = Counter()
        for i in range(len(tokens) - 1):
            pairs[(tokens[i], tokens[i + 1])] += 1
        return pairs

    def _merge_pair(self, tokens, pair, new_token):
        merged = []
        i = 0
        while i < len(tokens):
            if i < len(tokens) - 1 and tokens[i] == pair[0] and tokens[i + 1] == pair[1]:
                merged.append(new_token)
                i += 2
            else:
                merged.append(tokens[i])
                i += 1
        return merged

    def train(self, text, num_merges):
        tokens = list(text.encode("utf-8"))
        self.vocab = {i: bytes([i]) for i in range(256)}

        for i in range(num_merges):
            pairs = self._get_pairs(tokens)
            if not pairs:
                break
            best_pair = max(pairs, key=pairs.get)
            new_token = 256 + i
            tokens = self._merge_pair(tokens, best_pair, new_token)
            self.merges[best_pair] = new_token
            self.vocab[new_token] = self.vocab[best_pair[0]] + self.vocab[best_pair[1]]

        return self

    def encode(self, text):
        tokens = list(text.encode("utf-8"))
        for pair, new_token in self.merges.items():
            tokens = self._merge_pair(tokens, pair, new_token)
        return tokens

    def decode(self, tokens):
        byte_sequence = b"".join(self.vocab[t] for t in tokens)
        return byte_sequence.decode("utf-8", errors="replace")
```

حلقه آموزشی در مرکز BPE است: اعداد زوج، ترکیب زوج برنده،重复── هر بار ترکیب می کند تا تعداد توکن های عمومی را کاهش دهد──经过`num_merges`بعد از آن، لغت از 256 بایت پایه به 256 بایت اضافه می شود.

کدگذاری خواهد شد مطابق به یادگیری تا دقیق ترتیب کاربرد ادغام. این نکته مهم است. اگر ادغام 1 ایجاد کند "th"، ادغام 5 ایجاد کند "the"، پس کدگذاری باید ابتدا از ادغام 1 استفاده کند تا "the" در ادغام 5 توسط "th" + "e" تشکیل شود.

رمزگذاری یک فرآیند برعکس است: در لغات 中查找每个代币 ID,连接字节,然后解码为 UTF-8──

### 步骤 3: رمزگذاری و رمزگذاری سفر دور

```python
corpus = (
    "The cat sat on the mat. The cat ate the rat. "
    "The dog sat on the log. The dog ate the frog. "
    "Natural language processing is the study of how computers "
    "understand and generate human language. "
    "Tokenization is the first step in any NLP pipeline."
)

tokenizer = BPETokenizer()
tokenizer.train(corpus, num_merges=40)

test_sentences = [
    "The cat sat on the mat.",
    "Natural language processing",
    "tokenization pipeline",
    "unhappiness",
]

for sentence in test_sentences:
    encoded = tokenizer.encode(sentence)
    decoded = tokenizer.decode(encoded)
    raw_bytes = len(sentence.encode("utf-8"))
    ratio = len(encoded) / raw_bytes
    print(f"'{sentence}'")
    print(f"  Tokens: {len(encoded)} (from {raw_bytes} bytes) -- ratio: {ratio:.2f}")
    print(f"  Roundtrip: {'PASS' if decoded == sentence else 'FAIL'}")
```

نسبت فشرده سازی 告诉你 Tokenizer 有多有效──ratio 为 0.50 表示 Tokenizer 将文本缩小到原始字节 一半数量的Token──越低越好──在训练 corpus 上,ratio 会很好──在"不快乐"这种外分布文本上,ratio 会更差 -- Tokenizer 会对未见的模式回归到字符级编码──

### 步骤 4: با تيكتون مقایسه کنید

```python
import tiktoken

enc = tiktoken.get_encoding("cl100k_base")

texts = [
    "The cat sat on the mat.",
    "unhappiness",
    "Hello, world!",
    "def fibonacci(n): return n if n < 2 else fibonacci(n-1) + fibonacci(n-2)",
    "Geschwindigkeitsbegrenzung",
]

for text in texts:
    our_tokens = tokenizer.encode(text)
    tiktoken_tokens = enc.encode(text)
    tiktoken_pieces = [enc.decode([t]) for t in tiktoken_tokens]
    print(f"'{text}'")
    print(f"  Our BPE:   {len(our_tokens)} tokens")
    print(f"  tiktoken:  {len(tiktoken_tokens)} tokens -> {tiktoken_pieces}")
```

tiktoken استفاده از الگوریتم کاملا مشابه، اما آن را در صدها GB 文本 آموزش داده شده است،并包含 100,000 合并.

### مرحله 5: تحلیل لغت

```python
def analyze_vocabulary(tokenizer, test_texts):
    total_tokens = 0
    total_chars = 0
    token_usage = Counter()

    for text in test_texts:
        encoded = tokenizer.encode(text)
        total_tokens += len(encoded)
        total_chars += len(text)
        for t in encoded:
            token_usage[t] += 1

    print(f"Vocabulary size: {len(tokenizer.vocab)}")
    print(f"Total tokens across all texts: {total_tokens}")
    print(f"Total characters: {total_chars}")
    print(f"Avg tokens per character: {total_tokens / total_chars:.2f}")

    print(f"\nMost used tokens:")
    for token_id, count in token_usage.most_common(10):
        token_bytes = tokenizer.vocab[token_id]
        display = token_bytes.decode("utf-8", errors="replace")
        print(f"  Token {token_id:4d}: '{display}' (used {count} times)")

    unused = [t for t in tokenizer.vocab if t not in token_usage]
    print(f"\nUnused tokens: {len(unused)} out of {len(tokenizer.vocab)}")
```

این نشان می دهد توزیع زپف در لغت شما. تعداد کمی از توکن ها. تعداد زیادی از توکن ها. تعداد کمی از توکن ها. تعداد کمی از توکن ها استفاده می شود.

## استفاده کن
.بپيه هاي شما ميتونن کار کنن . حالا ببينينين ابزار درجه توليد چطوره

### تیتوکین (OpenAI)

```python
import tiktoken

enc = tiktoken.get_encoding("cl100k_base")

text = "Tokenizers convert text to integers"
tokens = enc.encode(text)
print(f"Tokens: {tokens}")
print(f"Pieces: {[enc.decode([t]) for t in tokens]}")
print(f"Roundtrip: {enc.decode(tokens)}")
```

tiktoken استفاده Rust 编写,并提供 Python باندیگها.

### تعاشق کننده های چهره

```python
from tokenizers import Tokenizer
from tokenizers.models import BPE
from tokenizers.trainers import BpeTrainer
from tokenizers.pre_tokenizers import ByteLevel

tokenizer = Tokenizer(BPE())
tokenizer.pre_tokenizer = ByteLevel()

trainer = BpeTrainer(vocab_size=1000, special_tokens=["<pad>", "<eos>", "<unk>"])
tokenizer.train(["corpus.txt"], trainer)

output = tokenizer.encode("The cat sat on the mat.")
print(f"Tokens: {output.tokens}")
print(f"IDs: {output.ids}")
```

بوسیدن کتابچه توکن های چهره  طبقه پایین هم مانند زنگ است٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

### بارگذاری توکنز لاما

```python
from transformers import AutoTokenizer

tokenizer = AutoTokenizer.from_pretrained("meta-llama/Llama-3.1-8B")

text = "Tokenizers are the unsung heroes of LLMs"
tokens = tokenizer.encode(text)
print(f"Token IDs: {tokens}")
print(f"Tokens: {tokenizer.convert_ids_to_tokens(tokens)}")
print(f"Vocab size: {tokenizer.vocab_size}")

multilingual = ["Hello world", "Hola mundo", "Bonjour le monde"]
for text in multilingual:
    ids = tokenizer.encode(text)
    print(f"'{text}' -> {len(ids)} tokens")
```

لغت 128K Llama 3 نسبت به فشرده سازی متن غیر انگلیسی به طور واضح بهتر از لغت 50K GPT-2 است. شما می توانید این را خودتان تایید کنید.

## تحویلش بده
本课会产出 `outputs/prompt-tokenizer-analyzer.md`-- یک پرامپت قابل تکرار برای تجزیه و تحلیل عملکرد توکنینگ هر ترکیب متن و مدل٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

## تمرین
1. 修改 BPE Tokenizer,让它在每个 merge step 打印词汇――观察 "t" + "h" 如何变成 "th",然后 "th" + "e" 如何变成 "the"――跟踪常见英文词如何一步组装出来──

2. به BPE Tokenizer 添加 خصوصی توکن ها(`<pad>``<eos>``<unk>`)¬ به آنها تفویض شناسه 0、1、2,并相应地移动所有其他 Tokens¬实现 یک مرحله پیش از توکن شدن، در جریان BPE 之前 بر اساس فضای سفید 切分¬

3. 实现 WordPiece merge معیار ((استفاده از احتمال نسبت نه فرکانس) ◦ در همان کورپوس، با استفاده از همان ترکیب اعداد آموزش BPE و WordPiece。 مقایسه تولید لغات --  کدام یک از زیرکلمات در زبان شناسی معنی بیشتری دارد؟

4. 构建 یک معیار کارایی Tokenizer چندزبانی. 选择英语、西班牙语、中文、韩语和阿拉伯语各 10 个句子.

5. در یک متن بزرگتر بالا آموزش خود را BPE Tokenizer(download a Wikipedia 文章) ◦ تنظیم ترکیب اعداد، به طوری که آن را در همان متن  تناسب فشرده سازی   رسیدن به 10٪ از tiktoken از درون ◦ این شما را مجبور به درک رابطه بین اندازه بدن ◦ تعداد ترکیب و کیفیت فشرده سازی ◦

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Token | “一个词” | 模型 vocabulary 中的一个单元 -- 可以是字符、subword、word，或 multi-word chunk |
| BPE | “某种压缩东西” | Byte Pair Encoding -- 迭代 merge 出现最频繁的相邻 token pair，直到达到目标 vocabulary size |
| WordPiece | “BERT 的 Tokenizer” | 类似 BPE，但 merges 最大化 likelihood ratio count(AB)/(count(A)*count(B))，而不是原始 frequency |
| SentencePiece | “一个 Tokenizer library” | 一种 language-agnostic Tokenizer，在没有 pre-tokenization 的情况下直接处理原始 Unicode，并支持 BPE 和 Unigram algorithms |
| Vocabulary size | “它知道多少词” | 唯一 Tokens 的总数：GPT-2 有 50,257，BERT 有 30,522，Llama 3 有 128,256 |
| Fertility | “不是 Tokenizer 术语” | 每个词的平均 Tokens 数 -- 衡量 Tokenizer 在不同语言上的效率（1.0 是理想值，3.0 表示模型要多工作三倍） |
| Byte-level BPE | “GPT 的 Tokenizer” | 在原始 bytes（0-255）而不是 Unicode characters 上运行的 BPE，保证任何输入都不会产生 unknown tokens |
| Merge table | “Tokenizer 文件” | 训练期间学习到的有序 pair merges 列表 -- 这就是 Tokenizer 本身，而且顺序很重要 |
| Pre-tokenization | “按空格切分” | 在 subword tokenization 之前应用的规则：whitespace splitting、digit separation、punctuation handling |
| Compression ratio | “Tokenizer 有多高效” | 生成的 Tokens 数除以输入 bytes 数 -- 越低表示压缩越好，inference 越快 |

## 延伸阅读
- [Sennrich et al., 2016 -- "Neural Machine Translation of Rare Words with Subword Units"](https://arxiv.org/abs/1508.07909)-- اين مقاله به BPE در اين پليس نيرويژيک وارد ميشه، و يه الگوریتم فشرده سازي سال 1994 را به پايه هاي توکنيزيشن مدرن تبديل ميکنه
- [Kudo & Richardson, 2018 -- "SentencePiece: A simple and language independent subword tokenizer"](https://arxiv.org/abs/1808.06226)-- نشان دادن زبان-آگنوستیک، ایجاد مدل های چند زبانی
- [OpenAI tiktoken repository](https://github.com/openai/tiktoken)-- 用 Rust 编写并带有Python绑定的生产级 BPE 实现, توسط GPT-3.5/4/4o استفاده
- [Hugging Face Tokenizers documentation](https://huggingface.co/docs/tokenizers)--  دارای آموزش Tokenizer در سطح تولید Rust جنسی
