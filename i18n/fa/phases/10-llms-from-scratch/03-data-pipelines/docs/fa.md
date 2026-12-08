# خط های داده های پیش از آموزش

> مدل یک آینه است. آن هر داده ای را که به آن داده اید را منعکس می کند. به آن زباله می دهد.

**Type:** Build
**Languages:** Python, Rust
**Prerequisites:** Phase 10, Lessons 01-02 (Tokenizers, Building a Tokenizer)
**Time:** ~90 minutes

## هدف یادگیری

- ساخت یک لوله جریان داده، در صورت عدم بارگذاری تمام داده ها به حافظه، Tokenization 切块 shuffle و batch برای متن TB
- 实现真实预训管线 中使用的数据质量过器(دوبلیکیشن、检测语言、过内容)
- 创建 长度训练序列,并正确处理注意力面具 和文档边界
- تولید خط لوله پروفایل، اطمینان حاصل کنید که بارگذاری داده ها 能跟上 GPU 训练速度

## 问题

تو يه توکنيزر داري. حالا به اطلاعات نياز داري.

نه یک مجموعه داده است. نه یک CSV فایل. بلکه متن TB: از طریق تمیز کردن، تخفیف، کیفیت، توکنیزاسیون به یک سریال طولی ثابت، و به سرعت کافی به عنوان دسته ای به دست می آید، اطمینان حاصل کنید که گروه 8GPU شما هرگز منتظر دسته بعدی نیست.

اکثریت مردم فکر می کردند که آموزش یک LLM هسته ای از ساختار مدل است. نه. لاما 3 از 15.6 تریلیون توکن استفاده کرد. GPT-3 از 300 تریلیون استفاده کرد. DeepSeek-V2 از 8.1 تریلیون استفاده کرد. این سه ساختار در کل یکسان است.

مقاله Chinchilla در DeepMind این نکته را به وضوح توضیح داد. برای بودجه محاسبه، مدل و مقدار مشخصی از توکن ها و تعداد آموزش ها نسبت به تعداد خوب است. چینچilla نشان می دهد که در سال 2022 اکثر مدل ها به شدت زیرآموز هستند: در مقایسه با حجم داده ای که آنها می بینند، پارامترهای آنها بیش از حد زیاد است. یک مدل 70B در 1.4 تریلیون توکن بالا آموزش دیده شده است.

خط داده های شما تصمیم می گیرد که مدل شما زبان یا صدا را یاد گرفته است.

## 核心概念

### اطلاعات از کجا آمده

هر مدل زبان بزرگ بر روی داده های مخلوط از منابع مختلف آموزش می گیرد. برای اکثر آزمایشگاه ها، ترکیب دقیق داده ها کاملا محرمانه است، اما ما به اندازه کافی می دانیم که می توانیم این دسته ها را درک کنیم.

| Source | Size | Quality | Used By |
|--------|------|---------|---------|
| Common Crawl | ~250 TB raw | 低（需要大量过滤） | GPT-3, Llama, most open models |
| Wikipedia | ~20 GB | 高 | Every major LLM |
| GitHub code | ~1 TB+ | 中等（大量重复、废弃代码） | StarCoder, CodeLlama, DeepSeek-Coder |
| Books (BookCorpus, Pile) | ~100 GB | 高 | GPT-2, GPT-3, early models |
| Academic papers (arXiv, S2ORC) | ~100 GB | STEM 领域质量高 | Llama, Galactica |
| StackOverflow, Reddit | ~100 GB | 中等 | Llama, Falcon |
| Curated web (C4, RefinedWeb) | ~5 TB | 中高（已预过滤） | T5, Falcon |

لامای 3 نشان داد که نسبت داده های ترکیبی آن: حدود 50٪ داده های وب، 25٪ کد، 13٪ کتاب ها و مقالات علمی، 8٪ داده های ریاضی و همچنین 4٪ داده های وب چندزبانی است.

مثال و کل مقدار هم مهم است. داده های وب بسیار زیاد است، مدل به Reddit تبدیل می شود. کد بسیار کم است، آن را نمی توان برنامه ریزی کرد. ریاضیات بسیار کم است، آن را در استدلال شکست می دهد.

### اعداد و ارقام

داده های اصلی وب بسیار ساده است. یک نمونه ی رایج از کرافول شامل:

- برچسب های HTML و جاوا اسکریپت
- 模板化 سر و پا و منو های ناوبری
- 重复页面(完全重复和近似重复)
- اسپام تولید شده توسط دستگاه
- اطلاعات شناسایی شخصی (PII)
- 低质量文本(关键词列表、SEO اسپام)
- محتوای غیرمتنحی به شکل متن

تمیز کردن یک گزینه نیست. این تصمیم به تولید یک بخش مرتبط یا تولید برچسب های HTML از لیست محصولات می گیرد.

```mermaid
graph TD
    A[Raw Text] --> B[HTML Strip]
    B --> C[Language Detection]
    C --> D[Quality Filter]
    D --> E[Deduplication]
    E --> F[PII Removal]
    F --> G[Clean Text]

    style A fill:#1a1a2e,stroke:#e94560,color:#fff
    style B fill:#1a1a2e,stroke:#e94560,color:#fff
    style C fill:#1a1a2e,stroke:#e94560,color:#fff
    style D fill:#1a1a2e,stroke:#e94560,color:#fff
    style E fill:#1a1a2e,stroke:#e94560,color:#fff
    style F fill:#1a1a2e,stroke:#e94560,color:#fff
    style G fill:#1a1a2e,stroke:#e94560,color:#fff
```

هر قدم يه جورايي از شور رو از بين مي برد

**HTML stripping:**移除所有标记──只保留可见文本内容──像 `trafilatura`یا`readability`این کتابخانه ها محتوای مقاله را به دست می آورند و در عین حال، محتوای تبلیغاتی و قالب بندی را رها می کنند.

**Language detection:**استفاده از مدل شناسایی زبان FastText (lid.176.bin) برای هر سند طبقه بندی شود.

**Quality filtering:**اینجا شروع به تبدیل شدن به جالب است.

**Deduplication:**单个最有影响的清洗步骤――Common Crawl 包含海量重复页面:法律免责声明、cookie notifications、服务条款――在重复数据上训练会浪费计算,并可能导致模型记忆并逐字吐出特定段落――

**PII removal:**姓名、电子邮件地址、电话号码、社会安全号码──对结构化 PII 使用基于regex的检测,对上下文中的姓名使用NER模型──

### استفاده از MinHash انجام تخفیف

精确排版 很容易: برای هر مستند انجام هش، حذف重复项──但真正的问题是近似重复──两份相同新闻文章的复制,周围广告略有不同,就是近似重复──内容 95%相同,但按字节比较不一致──

MinHash + Hashing حساس به محل (LSH) می تواند به طور موثر این مشکل را حل کند.

```mermaid
graph LR
    A[Document] --> B[Shingling]
    B --> C[MinHash Signature]
    C --> D[LSH Buckets]
    D --> E[Candidate Pairs]
    E --> F[Jaccard Similarity]
    F --> G[Deduplicated Set]

    style A fill:#1a1a2e,stroke:#e94560,color:#fff
    style B fill:#1a1a2e,stroke:#e94560,color:#fff
    style C fill:#1a1a2e,stroke:#e94560,color:#fff
    style D fill:#1a1a2e,stroke:#e94560,color:#fff
    style E fill:#1a1a2e,stroke:#e94560,color:#fff
    style F fill:#1a1a2e,stroke:#e94560,color:#fff
    style G fill:#1a1a2e,stroke:#e94560,color:#fff
```

فکر کنم:

1. **Shingling:**将每个文档转换为 n-gram 集合(例如词或字符的 5gram) ・・・"快速棕狐" 使用3字 shingles 会变成 {"快速棕狐"}。

2. **MinHash:**برای هر مجموعه شینگل، محاسبه کنید k 个 hash 值. هر hash 值 در تابع hash متفاوت است. زیر حداقل hash تمام شینگل ها. به این ترتیب یک علامت  سایز ثابت ایجاد می شود. برای تخمین نزدیک، شباهت جکارد بین هر دو سند استفاده می شود.

3. **LSH:**根据 بیند امضا مین هاش،把文档分组到桶中──同一个桶中文档就是候选近似重复项──这样可以避免对对对文档进行比较:你只需要比较候选项──

4. **Verify:**برای هر جفت کاندید، محاسبه دقیق شباهت جکارد کنید. اگر شباهت بیش از  ارزش باشد، معمولاً 0.8 است، یک نسخه از آن را حذف کنید.

Llama 团队 گزارش می دهد که آنها از طریق تخفیف                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                

### بسته بندی ترتیب

مدل شما انتظار دارد که طول واردات سری ثابت باشد. طول اسناد شما قابل تغییر است. برخی از آنها 50 توکن هستند. برخی از آنها 50 هزار توکن هستند.

简单做法:把每个文档pad到最大序列长度――这将在学习无贡献的填充标记上浪费大量计算――

بهترین روش:把多个文档包到一个序列中,并使用末序符号 分隔──一个2048-Token的序列可能包含三个短文档,中间使用 [EOS] Token 拼接──

```mermaid
graph TD
    subgraph Naive Packing
        A1["Doc A (200 tokens)"] --> P1["[PAD] x 1848"]
        A2["Doc B (500 tokens)"] --> P2["[PAD] x 1548"]
        A3["Doc C (100 tokens)"] --> P3["[PAD] x 1948"]
    end

    subgraph Efficient Packing
        B1["Doc A (200) | Doc B (500) | Doc C (100) | Doc D (400) | Doc E (848)"]
    end

    style A1 fill:#1a1a2e,stroke:#e94560,color:#fff
    style A2 fill:#1a1a2e,stroke:#e94560,color:#fff
    style A3 fill:#1a1a2e,stroke:#e94560,color:#fff
    style P1 fill:#333,stroke:#666,color:#999
    style P2 fill:#333,stroke:#666,color:#999
    style P3 fill:#333,stroke:#666,color:#999
    style B1 fill:#1a1a2e,stroke:#16c784,color:#fff
```

ماسک توجه 必须正确设置──同一个包装序 中,Document A 的标记 不应关注文件 B 的标记──这需要一个块角形注意面具──

长文档会在序列边界处被切断或拆分分块―― 分断点很重要:在句子中分断会迫使模型看到不完整的思路――有些管道会尽可能把分断分断到齐到段落或句子边界――

### قانون مقیاس بندی چینچیلا

 برای بودجه ی ثابت$C$(以 FLOPs 衡量) ، بهترین مدل$N$و مجموعه داده ها$D$ پیروی کنید:

```math
\begin{aligned}
N_{\text{opt}} &\sim C^{0.5} \\
D_{\text{opt}} &\sim C^{0.5}
\end{aligned}
```

در عمل، این بدان معنی است که شما باید تقریباً برابر نسبت مدل بزرگ و مجموعه داده های بزرگ باشد. یک مدل با مقدار 10 برابر، نیاز به تمرین 10 برابر دارد تا به همان ضرر برسید.

| Model | Parameters | Training Tokens | Chinchilla-Optimal? |
|-------|-----------|----------------|-------------------|
| GPT-3 | 175B | 300B | 否（undertrained 3-4x） |
| Chinchilla | 70B | 1.4T | 是（按设计） |
| Llama 2 | 70B | 2T | Overtrained（有意为之） |
| Llama 3 | 70B | 15T | 严重 overtrained |

Llama 3 به طور عمدی قانون چینچیلا را نقض کرد. میتا دریافت که در بیشتر داده ها بیش از حد آموزش، نسبت کامپیوتری-افزونی، مدل های مناسبتر برای نتیجه گیری ایجاد می کند. هزینه های اضافی آموزش تنها یک بار پرداخت می شود، اما هزینه های کوچکتر در خدمات طولانی مدت کمتر است. این گاهی به عنوان رویکرد مقیاس بندی انفرنس-افزونی نامیده می شود و از سال 2024 به عنوان استاندارد صنعت تبدیل شده است.


```figure
l5-data-pipeline
```

## ساختش

### 步骤 1: پاکسازی متن

剥离 HTML、规范化 white space、移除文本内容──我们将使用公共领域文本(Project Gutenberg)作为小型 corpus──

```python
import re

def clean_text(text):
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"http\S+", "", text)
    text = re.sub(r"[^\x20-\x7E\n]", "", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r" {2,}", " ", text)
    return text.strip()

def quality_filter(text, min_words=50, max_ratio_caps=0.3, max_ratio_special=0.1):
    words = text.split()
    if len(words) < min_words:
        return False
    caps_ratio = sum(1 for w in words if w.isupper()) / len(words)
    if caps_ratio > max_ratio_caps:
        return False
    special_chars = sum(1 for c in text if not c.isalnum() and not c.isspace())
    if special_chars / max(len(text), 1) > max_ratio_special:
        return False
    return True
```

این فیلتر کیفیت خواهد گرفت spam SEO (((تمام CAPS) ✓ دستگاه تولید صدا (((%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%

### 步骤 2: کاهش تعداد MinHash

از零实现 MinHash.`hashlib`

```python
import hashlib
from collections import defaultdict

def get_shingles(text, k=5):
    words = text.lower().split()
    if len(words) < k:
        return set()
    return {" ".join(words[i:i+k]) for i in range(len(words) - k + 1)}

def minhash_signature(shingles, num_hashes=128):
    signature = []
    for i in range(num_hashes):
        min_hash = float("inf")
        for shingle in shingles:
            h = int(hashlib.sha256(f"{i}:{shingle}".encode()).hexdigest(), 16)
            min_hash = min(min_hash, h)
        signature.append(min_hash)
    return signature

def lsh_buckets(signature, bands=16):
    rows_per_band = len(signature) // bands
    buckets = []
    for b in range(bands):
        start = b * rows_per_band
        band_data = tuple(signature[start:start + rows_per_band])
        bucket_hash = hashlib.md5(str(band_data).encode()).hexdigest()
        buckets.append((b, bucket_hash))
    return buckets

def deduplicate(documents, threshold=0.8, num_hashes=128, bands=16):
    signatures = []
    shingle_sets = []
    for doc in documents:
        shingles = get_shingles(doc)
        shingle_sets.append(shingles)
        signatures.append(minhash_signature(shingles, num_hashes))

    bucket_map = defaultdict(list)
    for doc_idx, sig in enumerate(signatures):
        for band_id, bucket_hash in lsh_buckets(sig, bands):
            bucket_map[(band_id, bucket_hash)].append(doc_idx)

    duplicate_pairs = set()
    for bucket_docs in bucket_map.values():
        if len(bucket_docs) < 2:
            continue
        for i in range(len(bucket_docs)):
            for j in range(i + 1, len(bucket_docs)):
                duplicate_pairs.add((bucket_docs[i], bucket_docs[j]))

    removed = set()
    for i, j in duplicate_pairs:
        if i in removed or j in removed:
            continue
        s1, s2 = shingle_sets[i], shingle_sets[j]
        if not s1 or not s2:
            continue
        jaccard = len(s1 & s2) / len(s1 | s2)
        if jaccard >= threshold:
            removed.add(j)

    return [doc for idx, doc in enumerate(documents) if idx not in removed], len(removed)
```

`num_hashes=128`و`bands=16`参数 کنترل دقیق-بازگیره معامله¬ها بیشتر هاش ها بیشتر شبیه سازی دقیق را می دهد  تخمین بندی¬ها بیشتر باند ها بهبود بازگیره¬ها را می بخشد (درگیری بیشتر重复项) ، قیمت مثبت های نادرست بیشتری است¬ها برای متن وب معمولی بسیار خوب است¬ها

### مرحله 3: نشان دادن و تنظیم ترتیب

️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️  ️ ️ ️                                                                                   

```python
def tokenize_corpus(documents, tokenizer):
    all_tokens = []
    for doc in documents:
        tokens = tokenizer.encode(doc)
        all_tokens.extend(tokens)
        all_tokens.append(tokenizer.eos_id)
    return all_tokens

def pack_sequences(token_ids, seq_length, pad_id=0):
    sequences = []
    attention_masks = []
    for i in range(0, len(token_ids), seq_length):
        seq = token_ids[i:i + seq_length]
        mask = [1] * len(seq)
        if len(seq) < seq_length:
            pad_count = seq_length - len(seq)
            seq = seq + [pad_id] * pad_count
            mask = mask + [0] * pad_count
        sequences.append(seq)
        attention_masks.append(mask)
    return sequences, attention_masks
```

### مرحله 4: با استفاده از DataLoader آموزش

产出 بسته بندی شده سریال های هر وقت.

```python
import random

class PreTrainingDataLoader:
    def __init__(self, sequences, attention_masks, batch_size, shuffle=True):
        self.sequences = sequences
        self.attention_masks = attention_masks
        self.batch_size = batch_size
        self.shuffle = shuffle

    def __len__(self):
        return (len(self.sequences) + self.batch_size - 1) // self.batch_size

    def __iter__(self):
        indices = list(range(len(self.sequences)))
        if self.shuffle:
            random.shuffle(indices)
        for start in range(0, len(indices), self.batch_size):
            batch_idx = indices[start:start + self.batch_size]
            batch_seqs = [self.sequences[i] for i in batch_idx]
            batch_masks = [self.attention_masks[i] for i in batch_idx]
            yield batch_seqs, batch_masks
```

### مرحله 5: آمار مجموعه داده ها

计算重要数字:总代码数、唯一代码数、压缩比例、文档长度分布──

```python
from collections import Counter

def compute_statistics(documents, token_ids, sequences, tokenizer_vocab_size):
    total_chars = sum(len(d) for d in documents)
    total_tokens = len(token_ids)
    unique_tokens = len(set(token_ids))
    compression_ratio = total_chars / total_tokens

    doc_lengths = [len(d.split()) for d in documents]
    avg_doc_length = sum(doc_lengths) / max(len(doc_lengths), 1)
    max_doc_length = max(doc_lengths) if doc_lengths else 0
    min_doc_length = min(doc_lengths) if doc_lengths else 0

    token_counts = Counter(token_ids)
    top_tokens = token_counts.most_common(10)

    non_pad_tokens = sum(sum(1 for t in seq if t != 0) for seq in sequences)
    total_positions = sum(len(seq) for seq in sequences)
    utilization = non_pad_tokens / max(total_positions, 1)

    stats = {
        "total_documents": len(documents),
        "total_characters": total_chars,
        "total_tokens": total_tokens,
        "unique_tokens": unique_tokens,
        "vocab_utilization": unique_tokens / tokenizer_vocab_size,
        "compression_ratio": compression_ratio,
        "avg_doc_length_words": avg_doc_length,
        "max_doc_length_words": max_doc_length,
        "min_doc_length_words": min_doc_length,
        "num_sequences": len(sequences),
        "sequence_utilization": utilization,
        "top_10_tokens": top_tokens,
    }
    return stats
```

نسبت فشرده سازی  به شما نشان دهنده در این کورپوس دارای عملکرد بالا است ٬ English text معمولا به هر نشان حدود ۳ تا ۴ حرف فشرده می شود٬ اگر هر نشان 1.5 حرف را ببینید، نشان دهید که نشان دهنده شما خیلی فعال است٬ اگر 8 + را ببینید، نشان می دهد که آن را به یک حوزه بسیار خاص آموخته است٬

استفاده از دنباله  به شما بگوید که تعداد زیادی از دنباله های بسته شده داده های واقعی هستند، نه پوشاندن. ◦ کمتر از 90٪ به معنای بسته بندی شما  بهره وری پایین: شما در حال محاسبه تلفات در پوشاندن Token 上。

## استفاده کن

### نسبت به مجموعه داده های HuggingFace

通过 HuggingFace مجموعه داده های کتابخانه  加载同一个体,并比较管道 速度──

```python
from datasets import load_dataset
from transformers import AutoTokenizer

ds = load_dataset("wikitext", "wikitext-2-raw-v1", split="train")
tokenizer = AutoTokenizer.from_pretrained("meta-llama/Meta-Llama-3-8B")

import time

start = time.time()
tokenized = ds.map(
    lambda x: tokenizer(x["text"], truncation=True, max_length=2048),
    batched=True,
    num_proc=4,
)
hf_time = time.time() - start
total_tokens = sum(len(t) for t in tokenized["input_ids"])
print(f"HuggingFace: {total_tokens:,} tokens in {hf_time:.2f}s ({total_tokens/hf_time:,.0f} tokens/sec)")
```

HuggingFace پایپلائن در طبقه پایین از توکن های زنگ استفاده می کند و در 4 هسته بالا به صورت یکپارچه پردازش می شود.

## تحویلش بده

این دوره یک برنامه سریع برای تایید و بررسی آموزش و پرورش LLM در میان داده ها تولید می شود.`outputs/prompt-data-quality-checker.md`

## تمرین

1. **Easy:**استفاده از یک روش ساده شروع ({{lang-on}}) به سمت پاکسازی ({{lang-on}}) 添加语言检测──只保留英文文档,并测量有多少文档被移除──
2. **Medium:**در خارج از نزديک تخريب MinHash ، با استفاده از هش های SHA-256  تحقق تخريب دقیق ٬ در یک کورپوس وب-سکراپ 上比较两种方法捕捉到重复数量٬
3. **Hard:**构建 یک فیلتر کیفیت مبتنی بر پیچیدگی  در ویکی پدیا 文本上训练一个小型bigram语言模型,根据 پیچیدگی 给每个文档打分,并移除底部20%── در مقایسه با فیلتر شده و بدون فیلتر داده ها در آموزش 模型输出质量──

## 关键术语

| Term | 人们通常怎么说 | 它真正的含义 |
|------|----------------|----------------------|
| Common Crawl | “互联网” | 一个每月抓取 web 的非营利组织：约 250TB 原始数据，是大多数 LLM 训练数据的起点 |
| MinHash | “某种 hashing trick” | 一种使用固定大小 signature 来估计集合间 Jaccard similarity 的技术：支持大规模 near-duplicate detection |
| LSH | “Locality-Sensitive Hashing” | 一种把相似项分到同一 bucket 的方法：将 pairwise comparisons 从 $O(n^2)$ 降到接近线性 |
| Sequence packing | “拼接文档” | 用正确的 attention masks 把多个文档放入固定长度序列：消除 padding 浪费 |
| Chinchilla scaling | “在更多数据上训练” | 对于固定计算预算，最优性能要求模型大小和训练 Token 数大致等比例扩展 |
| Fertility | “Tokens per word” | 每个词平均对应的 Token 数：GPT-4 中英文约为 1.3，非拉丁文字系统更高 |
| Data mixing | “选择训练数据” | code、text、math、multilingual data 之间的比例：没有公式，需要实验 |
| Perplexity filter | “质量打分” | 使用小型语言模型给文档打分：高 perplexity 意味着文本不像干净的 reference data |
| Deduplication | “移除副本” | 消除完全重复和近似重复文档：通常会移除 30-40% 的原始 web data |
| Attention mask | “要看哪些 Token” | 一种 binary mask，用于阻止 packed sequences 中跨文档边界的 Attention |

## 延伸阅读

- [Hoffmann et al., 2022 -- Training Compute-Optimal Large Language Models (Chinchilla)](https://arxiv.org/abs/2203.15556)--  تغییر درک ما از نحوه اندازه گیری داده
- [Penedo et al., 2023 -- The RefinedWeb Dataset for Falcon LLM](https://arxiv.org/abs/2306.01116)-- 如何将普通爬虫 过成高质量数据
- [Touvron et al., 2023 -- Llama 2: Open Foundation and Fine-Tuned Chat Models](https://arxiv.org/abs/2307.09288)-- لاما 2 细节
- [Lee et al., 2022 -- Deduplicating Training Data Makes Language Models Better](https://arxiv.org/abs/2107.06499)- چرا تخفیف مهم تر از آنچه تصور می کنید
- [Broder, 1997 -- On the Resemblance and Containment of Documents](https://ieeexplore.ieee.org/document/666900)- کاغذ اصلی مین هاش
- [Meta, 2024 -- Llama 3 Technical Report](https://arxiv.org/abs/2407.21783)-- 15.6T توکن٬ نسبت مخلوط داده٬ لوله فیلتر
