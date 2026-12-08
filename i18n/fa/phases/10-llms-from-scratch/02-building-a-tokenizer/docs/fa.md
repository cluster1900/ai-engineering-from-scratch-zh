# ساخت یک توکن از ابتدا

> درس اول، يه اسباب بازي بهت داد

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 10, Lesson 01 (Tokenizers: BPE, WordPiece, SentencePiece)
**Time:** ~90 分钟

## اهداف یادگیری

-  ساخت یک توکن تولید BPE، قادر به پردازش یونیکود٬ نورمال سازی فضای سفید و توکن های ویژه
- 实现 fallback باط سطح، اجازه دهید توکنر می تواند هر نوع输入 را کدگذاری کند، از جمله emoji、CJK 和代码) و تولید توکن های ناشناخته را انجام دهد
- 添加 pre-tokenization regex patterns, 在应用 BPE ادغام 之前按字界限 拆分文本
- در corpus 上 آموزش خود تعریف tokenizer و در متن چند زبان بر روی نسبت به tiktoken  ارزیابی تناسب فشرده سازی آن

## 问题

تو در درس 01 نوشته شده BPE توکنایزر می توانید پردازش متن انگلیسی. حالا می توانید متن روز به آن انداختن. یا emoji. یا مخلوط با تب و فضای Python کد.

خراب ميشه

نه به این دلیل که BPE اشتباه کرده است، بلکه به این دلیل که به طور کامل انجام نشده است. تولید درجه توکنایزر باید باایت های خام کدگذاری را پردازش کند، قبل از تجزیه و تقسیم یونیکوڈ را عادی کند، کنترل توکن های ویژه که هرگز به هم پیوسته نخواهند شد، پیش توکن سازی و تقسیم زیرکلمه را به طور مرتب مرتب مرتب کند و همه اینها به اندازه کافی سریع و به سرعت قابل عمل است.

توکن های GPT-2 دارای 50257 توکن هستند. Llama 3 دارای 128256 توکن است. GPT-4 حدود 100،000 توکن است. این ها تعداد بازی نیست. این ها در پشت جدول های ادغام در 100 GB متن آموزش دیده اند. در حالی که مکانیسم های بیرونی، یعنی عادی سازی، پیش توکن سازی، تزریق توکن های ویژه، قالب قالب چت، فقط می تواند به شکل دهی توکن های Hello World و می تواند به شکل دهی تمام توکن های اینترنت دسترسی پیدا کند.

شما بايد اين دستگاه رو بسازيد

## 概念

### 完整 لوله

تولید درجه توکنيزر نیست یک الگوریتم است. این از پنج مرحله تشکیل شده است. هر مرحله حل مشکلات مختلف است.

```mermaid
graph LR
    A[Raw Text] --> B[Normalize]
    B --> C[Pre-Tokenize]
    C --> D[BPE Merge]
    D --> E[Special Tokens]
    E --> F[Token IDs]

    style A fill:#1a1a2e,stroke:#e94560,color:#fff
    style B fill:#1a1a2e,stroke:#e94560,color:#fff
    style C fill:#1a1a2e,stroke:#e94560,color:#fff
    style D fill:#1a1a2e,stroke:#e94560,color:#fff
    style E fill:#1a1a2e,stroke:#e94560,color:#fff
    style F fill:#1a1a2e,stroke:#e94560,color:#fff
```

هر مرحله دارای وظایف خاص است:

| Stage | What It Does | Why It Matters |
|-------|-------------|----------------|
| Normalize | NFKC Unicode，可选 lowercase，可选 strip accents | “fi” ligature (U+FB01) 会变成 “fi”（两个字符）。没有它，同一个词会得到不同 tokens。 |
| Pre-Tokenize | 在 BPE 之前把文本拆成 chunks | 防止 BPE 跨 word boundaries merge。“the cat”绝不应该产生 token “e c”。 |
| BPE Merge | 对 byte sequences 应用学到的 merge rules | 核心压缩步骤。把 raw bytes 转成 subword tokens。 |
| Special Tokens | 注入 [BOS]、[EOS]、[PAD]、chat template markers | 这些 tokens 有固定 ID。它们从不参与 BPE merges。模型需要它们来表示结构。 |
| ID Mapping | 把 token strings 转换为 integer IDs | 模型看到的是整数，不是字符串。 |

### BPE باطری

درس 01 作用 Tokenizer در UTF-8 بایت ها 上―这是正确选择―但我们跳过了一个重要问题: هنگامی که این بایت ها معتبر نیستند UTF-8 时会发生什么?

BPE باط سطح باط 通过把每一个可能的字节值 ((0-255) 都视为有效代币来解决这个问题――你的基础词汇正好有 256 项―― هر فایل، چه متن باشد٬ چه دو进制 باشد یا مواد خراب شده، می تواند در شرایطی که نماد ناشناخته تولید نشود، به عنوان یک توکن شناخته شود――

GPT-2  اضافه کردن یک تکنیک:把每字节 映射到一个打印的 یونیکود 字符,这样词汇 保持人类可读的──Byte 0x20 空间) در میان映射它们变成字符 G──这是只是外观处理──算法本身不关乎──

توانایی واقعی در این است:BPE در سطح باایت 能处理每一种语言在地球上──中文字符每一个是3个 UTF-8字节──日文可以是3-4个字节──阿拉伯文、德瓦纳gari、emoji,全都是字节序列──BPE 算法在这些字节序列中寻找模式,方式和它在英语 ASCII字节中寻找模式完全相同──

### پیش از توکنیزاسیون

در BPE 处理文本, شما باید ابتدا آن را به قطعات تقسیم کنید. این می تواند از ترکیب الگوریتم ها جلوگیری کند تا از ایجاد نشانه های عبور از مرز کلمات استفاده شود.

GPT-2 با استفاده از یک الگوی regex برای جدا کردن متن:

```
'(?:[sdmt]|ll|ve|re)| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+
```

این الگوی به صورت انقباضات خواهد بود ((don تبدیل به don + 't) 、带可选前导空格的 کلمات、数字、点点 和白空格 进行拆分;;

Llama با استفاده از SentencePiece، آن را به طور کامل از regex پرتاب کرد. آن را به عنوان یک سریال طولانی، اجازه دهید BPE الگوریتم خود را به دنبال مرزها.

این انتخاب بسیار مهم است. GPT-2 را به طور منظم متوقف می کند تا نشان دهنده یاد بگیرد تا یک کلمه آخر از the 和下一个词开头 از the 应该合并.

### توکن های ویژه

هر تولید کننده در سطح توکنینگ برای ساختار نشان دادن و حفظ توکن های شناسایی:

| Token | Purpose | Used By |
|-------|---------|---------|
| `[BOS]` / `<s>` | sequence 开始 | Llama 3, GPT |
| `[EOS]` / `</s>` | sequence 结束 | All models |
| `[PAD]` | batch alignment 用 padding | BERT, T5 |
| `[UNK]` | Unknown token（byte-level BPE 会消除它） | BERT, WordPiece |
| `<\|im_start\|>` | Chat message boundary start | ChatGPT, Qwen |
| `<\|im_end\|>` | Chat message boundary end | ChatGPT, Qwen |
| `<\|user\|>` | User turn marker | Llama 3 |
| `<\|assistant\|>` | Assistant turn marker | Llama 3 |

توکن های ویژه 永远不会被 BPE 拆分──它们会在合并 算法运行前被精确匹配,替换为固定ID,周围文本则正常托کن化──

### قالب های چت

این جایی است که اکثر مردم دچار مشکل می شوند و به راحتی می توانند اشتباهات خود را انجام دهند.

وقتی به مدل چت می روید پیام ارسال می کنید،API یک لیست پیام دریافت می کند:

```
[
  {"role": "system", "content": "You are helpful."},
  {"role": "user", "content": "Hello"},
  {"role": "assistant", "content": "Hi there!"}
]
```

模型看到的不是 JSON──它看到的是一个平的代币序列──聊天模板 使用特殊代币 把消息转换为这个平序列──每个模型的做法都不同:

```
Llama 3:
<|begin_of_text|><|start_header_id|>system<|end_header_id|>

You are helpful.<|eot_id|><|start_header_id|>user<|end_header_id|>

Hello<|eot_id|><|start_header_id|>assistant<|end_header_id|>

Hi there!<|eot_id|>

ChatGPT:
<|im_start|>system
You are helpful.<|im_end|>
<|im_start|>user
Hello<|im_end|>
<|im_start|>assistant
Hi there!<|im_end|>
```

قالب یک بار که اشتباه نوشته شود، مدل به تولید کثافات می رسد. آن را در یک شکل دقیق آموزش داده شده است. هر گونه انحراف، مانند کمبود تغییر خط، توکن، تغییر، بیشتر یک خالی، واردات را به خارج از توزیع آموزش می کند.

### سرعت

پایتون برای توکن سازی سطح تولید خیلی کند است.

tiktoken (OpenAI) با استفاده از Rust 写的,并提供 Python bindings──HuggingFace tokenizers 也是 Rust──SentencePiece C++──这些相比纯 Python می تواند به سرعت 10-100x برسد──

به عنوان مرجع: اگر سرعت Llama 3 برای هر ثانیه 1 میلیون توکن باشد، به سرعت Llama 3 برای 15 تریلیون توکن نیاز است.

شما با استفاده از پایتون 构建, برای درک الگوریتم. در محیط تولید, شما با استفاده از编译实现, فقط با بسته بندی پایتون تماس بگیرید.


```figure
weight-tying
```

## ساختش

### مرحله اول: کد بندی باط

基础──把任意字符串转换为字节序列,把每个字节 映射为用于显示可打印字符,并反向恢复──

```python
def bytes_to_tokens(text):
    return list(text.encode("utf-8"))

def tokens_to_text(token_bytes):
    return bytes(token_bytes).decode("utf-8", errors="replace")
```

در چند زبان متن بر روی آزمون بایت شمارش:

```python
texts = [
    ("English", "hello"),
    ("Chinese", "你好"),
    ("Emoji", "🔥"),
    ("Mixed", "hello你好🔥"),
]

for label, text in texts:
    b = bytes_to_tokens(text)
    print(f"{label}: {len(text)} chars -> {len(b)} bytes -> {b}")
```

سلام 是 5 بایتس。你好 是 6 بایتس。 هر بایتس 3 个)。火焰 ایموجی 是 4 بایتس。 بایتس سطح توکنساز 不关心它是什么语言。 بایتس 就是 بایتس。

### مرحله 2: Pre- Tokenizer با Regex

استفاده از الگوی GPT-2 regex 把文本拆成片──每块都会被BPE 独立代币化──

```python
import re

try:
    import regex
    GPT2_PATTERN = regex.compile(
        r"""'(?:[sdmt]|ll|ve|re)| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+"""
    )
except ImportError:
    GPT2_PATTERN = re.compile(
        r"""'(?:[sdmt]|ll|ve|re)| ?[a-zA-Z]+| ?[0-9]+| ?[^\s\w]+|\s+(?!\S)|\s+"""
    )

def pre_tokenize(text):
    return [match.group() for match in GPT2_PATTERN.finditer(text)]
```

`regex`ماژول 支持 ویژگی یونیکوید فرار می کند(`\p{L}`حرف ها را نشان می دهد`\p{N}`نشان دادن اعداد) ・ کتابخانه استاندارد `re`ماژول پشتیبانی نمی کند، بنابراین ما به کلاس های ASCII برگشته ایم. برای تولید یک توکنایزر چند زبان، لطفاً نصب کنید.`regex`

试一下:

```python
print(pre_tokenize("Hello, world! Don't stop."))
# ['Hello', ',', ' world', '!', ' Don', "'t", ' stop', '.']
```

پیشوگرد空格会附在紧随后的词上――第一词前面没有空格,因此它的部分是`Hello`✿ قراردادها در یک خط به صورت جداگانه می شوند٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

### مرحله 3: BPE در بایت های ترتیب

درس 01 中 中的核心算法, اما در حال حاضر در قطعات پیش از توکن بالا مستقل اجرا شده است.

```python
from collections import Counter

def get_byte_pairs(chunks):
    pairs = Counter()
    for chunk in chunks:
        byte_seq = list(chunk.encode("utf-8"))
        for i in range(len(byte_seq) - 1):
            pairs[(byte_seq[i], byte_seq[i + 1])] += 1
    return pairs

def apply_merge(byte_seq, pair, new_id):
    merged = []
    i = 0
    while i < len(byte_seq):
        if i < len(byte_seq) - 1 and byte_seq[i] == pair[0] and byte_seq[i + 1] == pair[1]:
            merged.append(new_id)
            i += 2
        else:
            merged.append(byte_seq[i])
            i += 1
    return merged
```

### مرحله چهارم: استفاده از نشانه های ویژه

توکن های ویژه نیاز به تطابق دقیق و شناسایی ثابت دارند.

```python
class SpecialTokenHandler:
    def __init__(self):
        self.special_tokens = {}
        self.pattern = None

    def add_token(self, token_str, token_id):
        self.special_tokens[token_str] = token_id
        escaped = [re.escape(t) for t in sorted(self.special_tokens.keys(), key=len, reverse=True)]
        self.pattern = re.compile("|".join(escaped))

    def split_with_specials(self, text):
        if not self.pattern:
            return [(text, False)]
        parts = []
        last_end = 0
        for match in self.pattern.finditer(text):
            if match.start() > last_end:
                parts.append((text[last_end:match.start()], False))
            parts.append((match.group(), True))
            last_end = match.end()
        if last_end < len(text):
            parts.append((text[last_end:], False))
        return parts
```

### مرحله 5: کلاس Tokenizer کامل

همه بخش ها را به هم وصل کنید: عادی سازی کنید، بر اساس توکن های خاص، جداسازی، پیش از توکن سازی، ادغام BPE، نقشه برداری به ID ها

```python
import unicodedata

class ProductionTokenizer:
    def __init__(self):
        self.merges = {}
        self.vocab = {i: bytes([i]) for i in range(256)}
        self.special_handler = SpecialTokenHandler()
        self.next_id = 256

    def normalize(self, text):
        return unicodedata.normalize("NFKC", text)

    def train(self, text, num_merges):
        text = self.normalize(text)
        chunks = pre_tokenize(text)
        chunk_bytes = [list(chunk.encode("utf-8")) for chunk in chunks]

        for i in range(num_merges):
            pairs = Counter()
            for seq in chunk_bytes:
                for j in range(len(seq) - 1):
                    pairs[(seq[j], seq[j + 1])] += 1
            if not pairs:
                break
            best = max(pairs, key=pairs.get)
            new_id = self.next_id
            self.next_id += 1
            self.merges[best] = new_id
            self.vocab[new_id] = self.vocab[best[0]] + self.vocab[best[1]]
            chunk_bytes = [apply_merge(seq, best, new_id) for seq in chunk_bytes]

    def add_special_token(self, token_str):
        token_id = self.next_id
        self.next_id += 1
        self.special_handler.add_token(token_str, token_id)
        self.vocab[token_id] = token_str.encode("utf-8")
        return token_id

    def encode(self, text):
        text = self.normalize(text)
        parts = self.special_handler.split_with_specials(text)
        all_ids = []
        for part_text, is_special in parts:
            if is_special:
                all_ids.append(self.special_handler.special_tokens[part_text])
            else:
                for chunk in pre_tokenize(part_text):
                    byte_seq = list(chunk.encode("utf-8"))
                    for pair, new_id in self.merges.items():
                        byte_seq = apply_merge(byte_seq, pair, new_id)
                    all_ids.extend(byte_seq)
        return all_ids

    def decode(self, ids):
        byte_parts = []
        for token_id in ids:
            if token_id in self.vocab:
                byte_parts.append(self.vocab[token_id])
        return b"".join(byte_parts).decode("utf-8", errors="replace")

    def vocab_size(self):
        return len(self.vocab)
```

### مرحله ۶: آزمون چند زبان

واقعاً تست می کنم. به آن می رسیم.

```python
corpus = (
    "The quick brown fox jumps over the lazy dog. "
    "The quick brown fox runs through the forest. "
    "Machine learning models process natural language. "
    "Deep learning transforms how we build software. "
    "def train(model, data): return model.fit(data) "
    "def predict(model, x): return model(x) "
)

tok = ProductionTokenizer()
tok.train(corpus, num_merges=50)

bos = tok.add_special_token("<|begin|>")
eos = tok.add_special_token("<|end|>")

test_texts = [
    "The quick brown fox.",
    "你好世界",
    "Hello 🌍 World",
    "def foo(x): return x + 1",
    f"<|begin|>Hello<|end|>",
]

for text in test_texts:
    ids = tok.encode(text)
    decoded = tok.decode(ids)
    print(f"Input:   {text}")
    print(f"Tokens:  {len(ids)} ids")
    print(f"Decoded: {decoded}")
    print()
```

中文字符 هر یک 3 بایت تولید می کند. ایموجی 4 بایت تولید می کند. آنها نمی توانند توکن های ناشناخته را تولید کنند.

## استفاده کن

### مقایسه توکن های واقعی

加载 Llama 3、GPT-4 和 Mistral 的真实代号符号化器──观察它们如何处理同一个多语言段落──

```python
import tiktoken

gpt4_enc = tiktoken.get_encoding("cl100k_base")

test_paragraph = "Machine learning is powerful. 机器学习很强大。 L'apprentissage automatique est puissant. 🤖💪"

tokens = gpt4_enc.encode(test_paragraph)
pieces = [gpt4_enc.decode([t]) for t in tokens]
print(f"GPT-4 ({len(tokens)} tokens): {pieces}")
```

```python
from transformers import AutoTokenizer

llama_tok = AutoTokenizer.from_pretrained("meta-llama/Meta-Llama-3-8B")
mistral_tok = AutoTokenizer.from_pretrained("mistralai/Mistral-7B-v0.1")

for name, tok in [("Llama 3", llama_tok), ("Mistral", mistral_tok)]:
    tokens = tok.encode(test_paragraph)
    pieces = tok.convert_ids_to_tokens(tokens)
    print(f"{name} ({len(tokens)} tokens): {pieces[:20]}...")
```

شما می بینید که در همان بخش از متن تعداد توکن های مختلف وجود دارد. لغت لاما 3 به 128K، برای مدل های معمول ادغام بیشتر است.

tradeoff 总是一样的: لغت بزرگتر به معنای دنباله کوتاه تر است، اما همچنین به معنای参数 بیشتری است.

## تحویلش بده

در این دوره یک برنامه برای ساخت و ساز و آزمایش تولید تولید تولید شده است.`outputs/prompt-tokenizer-builder.md`

## تمرین

1. **Easy:**添加一个 `get_token_bytes(id)`روش، برای نشان دادن بایت های خام ID هر توکن استفاده می شود.
2. **Medium:**实现 Llama-style pre-tokenizer:按 white space 和 digit 拆分, اما حفظ مساحات پیشرو.
3. **Hard:**添加一个聊天模板方法,接收 `{"role": ..., "content": ...}`لیست پیام ها،并为 Llama 3 چت قالب 生成正确的令牌序列──将它与 HuggingFace实现对照测试──

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Byte-level BPE | “作用在 bytes 上的 Tokenizer” | 基础 vocabulary 为 256 个 byte values 的 BPE，可以处理任何输入而不产生 unknown tokens |
| Pre-tokenization | “BPE 前的拆分” | 基于 regex 或 rules 的拆分，防止 BPE 跨 word boundaries merge |
| NFKC normalization | “Unicode 清理” | canonical decomposition 后接 compatibility composition，“fi” ligature 变成 “fi”，fullwidth “A” 变成 “A” |
| Chat template | “messages 如何变成 tokens” | 把 role/content messages list 转换成扁平 token sequence 的精确格式，model-specific，必须匹配训练格式 |
| Special tokens | “Control tokens” | 绕过 BPE 的保留 token IDs，[BOS]、[EOS]、[PAD]、chat markers，在 merge 前被精确匹配 |
| Fertility | “每个词对应多少 tokens” | output tokens 与 input words 的比例，GPT-4 英文约 1.3，韩文为 2-3，越高表示 context 浪费越多 |
| tiktoken | “OpenAI tokenizer” | 带 Python bindings 的 Rust BPE implementation，比纯 Python 快 10-100x |
| Merge table | “The vocabulary” | 训练过程中学到的有序 byte-pair merges list，这就是 tokenizer 学到的知识 |

## خواندن بیشتر

- [OpenAI tiktoken source](https://github.com/openai/tiktoken)-- GPT-3.5/4 استفاده از اجرای Rust BPE
- [HuggingFace tokenizers](https://github.com/huggingface/tokenizers)-- 支持 BPE、WordPiece、Unigram  Rust Tokenizer کتابخانه
- [Llama 3 paper (Meta, 2024)](https://arxiv.org/abs/2407.21783)-- 128K لغت و آموزش توکنيزر
- [SentencePiece (Kudo & Richardson, 2018)](https://arxiv.org/abs/1808.06226)-- نشان دادن زبان-آگست
- [GPT-2 tokenizer source](https://github.com/openai/gpt-2/blob/master/src/encoder.py)-- اصل بائیت تا یونیکود نقشه برداری
