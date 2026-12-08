# ادغامات و ویکتور نشان دادن

> 文本是离散的──数学是连续的── 每当你要求LLM 查找相似文档、比较含义,或超越关键词进行搜索时,你都依赖于连接这两个世界的一个桥──这座桥就是嵌入──如果你不理解嵌入──你就不理解现代AI──你只是会使用它──

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 11, Lesson 01 (Prompt Engineering)
**Time:** ~75 minutes
**Related:**مرحله 5 · 22 (مودل های گنجانده شدن عمیق) 涵盖 چگال vs نادر vs چند ویکتور、ماتریوشکا 截断,以及按轴选择模型。本课聚焦生产管eline(وکتور DBs、HNSW、相似度数学)。在选择模型之前,请先阅读Phase 5 · 22。

## هدف یادگیری
- استفاده از ارائه دهندگان API و مدل های منبع باز 生成文本 ایمبده ها و并计算 بین آنها شباهت های cosine
- توضیح اینکه چرا گنجانده شدن ها می توانند مشکل عدم مطابقت لغات را حل کنند
- 构建 یک شاخص جستجوی معنوی، بر اساس معنی نه دقیق keyword匹配 برای بررسی اسناد
- استفاده از معیار بازیافت ((precision@k、recall) ارزیابی ادغام 质量,并为您的任务选择合适的 ادغام مدل

## 问题
شما 10،000张支持工单――一位客户写道:我的支付没有通过. 你需要找到相似的历史工单―― کلید واژه جستجو 会找到包含 支付 和 没有通过 的工单――它会漏掉 交易失败, 收费被拒绝, 和 结账错误. 这些工单用完全不同的词描述完全相同的问题――

این مشکل عدم مطابقت لغات است. زبان های انسانی روش های مختلفی برای بیان یک چیز دارند. جستجوی کلمات کلیدی. هر کلمه را به عنوان یک علامت مستقل بدون معنی قرار دهید. نمی توان گفت:

شما نیاز به یک متن نشان می دهد، بگذارید شباهت توسط معنی تصمیم گرفته شود، نه توسط تصمیم نوشته شده. شما نیاز به یک روش دارید، می پرداخت به  و  معامله رد شد   به یک مکان نزدیک در فضای ریاضی، در عین حال می پرداخت به زمان رسید  推得很远, حتی اگر آن را به اشتراک گذاشته  پرداخت  این کلمه.

این نوع نشان دادن این است که "بند کردن"

## 概念
### پیوند کاری چیست؟

ادغام یک ویکتور کثیف تشکیل شده از浮点数 است که برای نشان دادن معنی متن استفاده می شود.

گربه روی فرش نشسته بود`[0.023, -0.041, 0.087, ..., 0.012]`چیزی که بر اساس مدل متفاوت است، یک لیست شامل 768 تا 3072 عدد است. این اعداد به معنای آن ها را کدگذاری کرده اند. شما به طور مستقیم آنها را بررسی نمی کنید. شما آنها را مقایسه می کنید.

### پیشرفت Word2Vec

در سال 2013، توماس میکولوف و همکارانش در Google منتشر کردند Word2Vec──核心洞见是: آموزش یک شبکه عصبی، براساس یک کلمه (یعنی یک کلمه یا یک کلمه) ، نفوذ در لایه های پنهان به یک ویکتور قابل توجهی تبدیل می شود.

著名结果:

```
king - man + woman = queen
```

برای گنجاندن کلمات  انجام ریاضیات ویکتور می توان ارتباط های معنوی را گرفت ٬ از مرد تا زن جهت، تقریبا برابر با مرد تا ملك جهت است ٬٬ این زمان است که در این زمینه متوجه می شود که چه چیزی می تواند معنی را کدگذاری کند٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

Word2Vec به 300 ویکتور تولید می کند. هر کلمه هر چه در متن زیر باشد، تنها یک ویکتور وجود دارد. بانک ها و حساب های بانکی در بانک های رودخانه دارای یک نوع ادغام هستند. این محدودیت باعث افزایش تحقیقات دهه بعد شد.

### از کلمات به جملات

ادغام کلمه نشان دهنده Tokens واحد است. سیستم تولید نیاز به انجام ادغام برای کل جمله است. چهار روش وجود دارد:

**Averaging**:取句中所有字向量的平均值──成本低、有损,但对短文出奇地还不错──它完全失去了词序序狗咬人 和 人咬狗 会得到相同的嵌入式──

**CLS token**:ترانسفارمر مدل ها ((BERT، 2018)输出一个特殊的 [CLS] token embedding,表示整个输入──比平均更好,但[CLS] token 是为下一句预测 训练的,不是为相似度训练的──

**Contrastive learning**: ظاهرا آموزش مدل,把相似配对拉近,把不相似配对推远.Sentence-BERT(Reimers & Gurevych, 2019) از این روش استفاده کرد و به پایه مدل های مدرن ایمبدن تبدیل شد.

**Instruction-tuned embeddings**: آخرین روش: ――E5 和 GTE 等模型接受任务前(search_query:、 search_document:), به مدل بگو چه نوع ایمبدنینگ تولید کنید。 این اجازه می دهد یک مدل بتواند چندین وظیفه را انجام دهد。

```mermaid
graph LR
    subgraph "2013: Word2Vec"
        W1["king"] --> V1["[0.2, -0.1, ...]"]
        W2["queen"] --> V2["[0.3, -0.2, ...]"]
    end

    subgraph "2019: Sentence-BERT"
        S1["How do I reset my password?"] --> E1["[0.04, 0.12, ...]"]
        S2["I need to change my password"] --> E2["[0.05, 0.11, ...]"]
    end

    subgraph "2024: Instruction-Tuned"
        I1["search_query: password reset"] --> T1["[0.08, 0.09, ...]"]
        I2["search_document: To reset your password, click..."] --> T2["[0.07, 0.10, ...]"]
    end
```

### مدل های مدرن پیوند

بازار به تعداد کمی از گزینه های درجه تولید رسیده است تا سال 2026 نمرات MTEB، MTEB v2):

| Model | Provider | Dimensions | MTEB | Context | Cost / 1M tokens |
|-------|----------|-----------|------|---------|------------------|
| Gemini Embedding 2 | Google | 3072 (Matryoshka) | 67.7 (retrieval) | 8192 | $0.15 |
| embed-v4 | Cohere | 1024 (Matryoshka) | 65.2 | 128K | $0.12 |
| voyage-4 | Voyage AI | 1024/2048 (Matryoshka) | 66.8 | 32K | $0.12 |
| text-embedding-3-large | OpenAI | 3072 (Matryoshka) | 64.6 | 8192 | $0.13 |
| text-embedding-3-small | OpenAI | 1536 (Matryoshka) | 62.3 | 8192 | $0.02 |
| BGE-M3 | BAAI | 1024 (dense+sparse+ColBERT) | 63.0 multilingual | 8192 | Open-weight |
| Qwen3-Embedding | Alibaba | 4096 (Matryoshka) | 66.9 | 32K | Open-weight |
| Nomic-embed-v2 | Nomic | 768 (Matryoshka) | 63.1 | 8192 | Open-weight |

MTEB(Massive Text Embedding Benchmark) v2  پوشش 100+ 个任务، شامل بازیافت، طبقه بندی، دسته بندی، رتبه بندی مجدد و خلاصه سازی.

### متریک های مشابه

به دو متری که در آن ها قرار دارد، سه روش برای اندازه گیری آنها وجود دارد:

**Cosine similarity**: دو متری 之间角的余弦值──范围 از -1(相反) تا 1(方向相同) 忽略大小 اگر یک 10 词句和一个 500 词文档 به سمت یکسانی اشاره کنند، آنها می توانند 1.0― بدست آورند.

```math
\mathop{\mathrm{cosine\_sim}}(a, b) = \frac{\mathop{\mathrm{dot}}(a, b)}{\lVert a \rVert \cdot \lVert b \rVert}
```

**Dot product**: دو ویکتور: وقتی ویکتور ها به یک شکل تبدیل شده اند، با شبیه سازی کوسین ها مشابه است.

```math
\mathop{\mathrm{dot}}(a, b) = \sum_i a_i b_i
```

**Euclidean (L2) distance**: فاصله مستقیم در فضا: 越小 = 越相似―― نسبت به تفاوت های بزرگ حساس٬ موقعیت مطلق در فضا مهم است، نه تنها جهت مهم است

```math
\mathop{\mathrm{L2}}(a, b) = \sqrt{\sum_i (a_i - b_i)^2}
```

何時使用哪一种:

| Metric | Use when | Avoid when |
|--------|----------|------------|
| Cosine similarity | 比较长度不同的文本；大多数 retrieval 任务 | 大小携带信息 |
| Dot product | Embeddings 已经归一化；需要最高速度 | Vectors 大小不同 |
| Euclidean distance | Clustering；空间 nearest-neighbor 问题 | 比较长度差异巨大的文档 |

### پایگاه داده های ویکتور و HNSW

暴力相似度搜索会 با هر ویکتور ذخیره شده یکبار مقایسه کند. وقتی یک میلیون و 1536 ویکتور وجود دارد، هر جستجو نیاز به 15 میلیارد بار ضرب و شتم دارد.

پایگاه داده های ویکتور با استفاده از نزدیکترین همسایه (ANN) الگوریتم حل این مشکل.

1.  ساخت یک نمودار متری چند لایه
2. سطح بالا بسیار کم است و بین گروه های فاصله ای طولانی ارتباط برقرار می کند.
3. طبقه پایین بسیار فشرده است. بین متری های نزدیک، ارتباط جزئی ایجاد می شود.
4.  جستجوی از طبقه بالا شروع شد، غرور پایین آمد و به تدریج به دست آمد
5. 以$O(\log n)$时间返回近似 top-k نتایج، و نه $O(n)$

HNSW با کاهش میزان دقت بسیار کوچک (معمولا 95-99٪ یادآوری) به سرعت بزرگ افزایش می یابد. در 1000 میلیون ویکتور، جستجوی خشونت آمیز چند ثانیه طول می کشد. HNSW فقط چند ثانیه طول می کشد.

```mermaid
graph TD
    subgraph "HNSW Layers"
        L2["Layer 2 (sparse)"] -->|"long jumps"| L1["Layer 1 (medium)"]
        L1 -->|"shorter jumps"| L0["Layer 0 (dense, all vectors)"]
    end

    Q["Query vector"] -->|"enter at top"| L2
    L0 -->|"nearest neighbors"| R["Top-k results"]
```

生产选项:

| Database | Type | Best for | Max scale |
|----------|------|----------|-----------|
| Pinecone | Managed SaaS | 零运维生产环境 | Billions |
| Weaviate | Open source | 自托管、hybrid search | 100M+ |
| Qdrant | Open source | 高性能、过滤 | 100M+ |
| ChromaDB | Embedded | 原型开发、本地开发 | 1M |
| pgvector | Postgres extension | 已经使用 Postgres | 10M |
| FAISS | Library | 进程内、研究 | 1B+ |

### استراتژی های شکستن

文档太长,不能作为单个矢量 进行嵌入──一个50页 PDF 覆盖几十主题它的嵌入会变成所有内容的平均值,结果不像任何具体内容──你要把文档切成块,并对每块做嵌入──

**Fixed-size chunking**: هر N 个 توکن 切分一次,并带 M-token重叠──简单且可预测──当文档没有清晰结构时效果很好──一个 512-token 带 50-token overlap:chunk 1 是代币0-511,chunk 2 是代币462-973──

**Sentence-based chunking**در جملات مرز قطع، به جملات تقسیم تا حد مشخصه برسد. هر قطعه حداقل یک جمله کامل است. بهتر از اندازه ثابت، چون شما یک ایده را به دو قسمت قطع نمی کنید.

**Recursive chunking**:اولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاولاول`RecursiveCharacterTextSplitter`، برای بدن های شکل مخلوط خیلی خوب است

**Semantic chunking**: برای هر جمله ادغام، سپس ادغام ها را به طور مشابه به یک جمله ادغام کنید. وقتی ادغام شباهت کمتر از یک ارزش باشد، شروع به یک قطعه جدید کنید. هزینه ها بالا است. نیاز به ادغام به طور جداگانه برای هر جمله است. اما می تواند قطعات مرتبط را تولید کند.

| Strategy | Complexity | Quality | Best for |
|----------|-----------|---------|----------|
| Fixed-size | Low | Decent | 非结构化文本、logs |
| Sentence-based | Low | Good | 文章、emails |
| Recursive | Medium | Good | Markdown、HTML、mixed docs |
| Semantic | High | Best | 对 retrieval 质量要求关键的场景 |

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%

### مقایسه با دو کدگر و چند کدگر

دو کدگر会独立对查询 和文档做嵌入,然后比较向量――速度快你只需要对查询做一次嵌入,然后与预先计算好的文档嵌入比较――这是检索使用方式――

کراس کودر می تواند یک سوال و یک سند را به عنوان یک واردات واحد، یا به طور قابل توجه به خارج کند. سرعت کندی می کند تا هر جفت سوال و سند را از طریق یک مدل کامل استفاده کند. اما دقیق تر است زیرا می تواند همزمان به سوال و نشانه های سند توجه کند.

مدل تولید این است: دو کدگر  بررسی 100 نامزد برتر، کراس کدگر رتبه بندی را به 10 درجه بالا می رساند.

```mermaid
graph LR
    Q["Query"] --> BE["Bi-Encoder: embed query"]
    BE --> VS["Vector search: top 100"]
    VS --> CE["Cross-Encoder: rerank"]
    CE --> R["Top 10 results"]
```

مدل های رتبه بندی:Cohere Rerank 3.5( प्रति 1000 بار سوال $2)

### متریوشکا

传统嵌入式是全有或全无──一个1536维矢量 使用1536 浮动──你不能在不重新训练的情况下截断到256维──

آموزش نمایندگی ماتریوشکا ((Kusupati et al., 2022) این مشکل را اصلاح کرد. مدل به عنوان اولین N 个维度 گرفتن مهم ترین اطلاعات آموزش دیده است، مثل روس套娃── یک 1536-d ماتریوشکا شامل کردن را به 256 维会损失 برخی دقت نرخ، اما هنوز هم قابل استفاده است.

OpenAI's متن-بند-۳- کوچک 和 متن-بند-۳- بزرگ 通过 `dimensions`参数支持 ماتریوشکا 截断―― درخواست 256维 به جای 1536维، ذخیره سازی کاهش یافته 6 برابر، در شاخص های MTEB بالا دقت نرخ حدود 3-5% کاهش یافته است――

### کوانتزیزاسیون دوگانه

یک 1536 维 ادغام به float32  ذخیره سازی نیاز به 6,144 字节── ضرب به 1000،000 文档: فقط متری نیاز به 61 GB──

کوانتزیزاسیون دوگانه قرار دادن هر شناور 转成单个位:正值变成1,负值变成0―― ذخیره از 6,144 字节降至192 字节减少32 倍――相似度使用 هامینگ فاصله(统计不同位数)计算,CPU می تواند با یک条命令完成──

نرخ دقت به بازیابی به یاد آوردن تاثیر می گذارد حدود 5-10٪. الگوی معمول این است که: ابتدا با استفاده از کوانتاسیون دوگانه در چند میلیون متری، اولین بار جستجو کنید، سپس با استفاده از متری کامل دقیق برای top-1000 重新打分.


```figure
cosine-similarity
```

## ساختش
ما از صفر شروع به ساخت یک موتور جستجو معنوی کردیم. استفاده از پایگاه داده متری نکردیم. استفاده از API های داخلی نداشتیم. فقط با استفاده از پایتون و numpy ریاضیات را انجام دادیم.

### 步骤 1: متن شکستن

```python
def chunk_text(text, chunk_size=200, overlap=50):
    words = text.split()
    chunks = []
    start = 0
    while start < len(words):
        end = start + chunk_size
        chunk = " ".join(words[start:end])
        chunks.append(chunk)
        start += chunk_size - overlap
    return chunks


def chunk_by_sentences(text, max_chunk_tokens=200):
    sentences = text.replace("\n", " ").split(".")
    sentences = [s.strip() + "." for s in sentences if s.strip()]
    chunks = []
    current_chunk = []
    current_length = 0
    for sentence in sentences:
        sentence_length = len(sentence.split())
        if current_length + sentence_length > max_chunk_tokens and current_chunk:
            chunks.append(" ".join(current_chunk))
            current_chunk = []
            current_length = 0
        current_chunk.append(sentence)
        current_length += sentence_length
    if current_chunk:
        chunks.append(" ".join(current_chunk))
    return chunks
```

### 步骤 2: ساخت ادغام از ابتدا

ما با استفاده از TF-IDF و L2 عادی سازی یک ساده ی فشرده ی گنجانده شده را به دست می آوریم. این یک گنجانده ی عصبی نیست، اما به همان ترتیب عمل می کند: وارد کردن متن، وارد کردن وکتور اندازه ی ثابت، شبیه به متن به شکل ویکتورها.

```python
import math
import numpy as np
from collections import Counter

class SimpleEmbedder:
    def __init__(self):
        self.vocab = []
        self.idf = []
        self.word_to_idx = {}

    def fit(self, documents):
        vocab_set = set()
        for doc in documents:
            vocab_set.update(doc.lower().split())
        self.vocab = sorted(vocab_set)
        self.word_to_idx = {w: i for i, w in enumerate(self.vocab)}
        n = len(documents)
        self.idf = np.zeros(len(self.vocab))
        for i, word in enumerate(self.vocab):
            doc_count = sum(1 for doc in documents if word in doc.lower().split())
            self.idf[i] = math.log((n + 1) / (doc_count + 1)) + 1

    def embed(self, text):
        words = text.lower().split()
        count = Counter(words)
        total = len(words) if words else 1
        vec = np.zeros(len(self.vocab))
        for word, freq in count.items():
            if word in self.word_to_idx:
                tf = freq / total
                vec[self.word_to_idx[word]] = tf * self.idf[self.word_to_idx[word]]
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm
        return vec
```

### 步骤 3: عملکردهای مشابه

```python
def cosine_similarity(a, b):
    dot = np.dot(a, b)
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(dot / (norm_a * norm_b))


def dot_product(a, b):
    return float(np.dot(a, b))


def euclidean_distance(a, b):
    return float(np.linalg.norm(a - b))
```

### 步骤 4: شاخص متری با جستجوی نیروی خفیف

```python
class VectorIndex:
    def __init__(self):
        self.vectors = []
        self.texts = []
        self.metadata = []

    def add(self, vector, text, meta=None):
        self.vectors.append(vector)
        self.texts.append(text)
        self.metadata.append(meta or {})

    def search(self, query_vector, top_k=5, metric="cosine"):
        scores = []
        for i, vec in enumerate(self.vectors):
            if metric == "cosine":
                score = cosine_similarity(query_vector, vec)
            elif metric == "dot":
                score = dot_product(query_vector, vec)
            elif metric == "euclidean":
                score = -euclidean_distance(query_vector, vec)
            else:
                raise ValueError(f"Unknown metric: {metric}")
            scores.append((i, score))
        scores.sort(key=lambda x: x[1], reverse=True)
        results = []
        for idx, score in scores[:top_k]:
            results.append({
                "text": self.texts[idx],
                "score": score,
                "metadata": self.metadata[idx],
                "index": idx
            })
        return results

    def size(self):
        return len(self.vectors)
```

### 步骤 5: موتور جستجو سیمانیک

```python
class SemanticSearchEngine:
    def __init__(self, chunk_size=200, overlap=50):
        self.embedder = SimpleEmbedder()
        self.index = VectorIndex()
        self.chunk_size = chunk_size
        self.overlap = overlap

    def index_documents(self, documents, source_names=None):
        all_chunks = []
        all_sources = []
        for i, doc in enumerate(documents):
            chunks = chunk_text(doc, self.chunk_size, self.overlap)
            all_chunks.extend(chunks)
            name = source_names[i] if source_names else f"doc_{i}"
            all_sources.extend([name] * len(chunks))
        self.embedder.fit(all_chunks)
        for chunk, source in zip(all_chunks, all_sources):
            vec = self.embedder.embed(chunk)
            self.index.add(vec, chunk, {"source": source})
        return len(all_chunks)

    def search(self, query, top_k=5, metric="cosine"):
        query_vec = self.embedder.embed(query)
        return self.index.search(query_vec, top_k, metric)

    def search_with_scores(self, query, top_k=5):
        results = self.search(query, top_k)
        return [
            {
                "text": r["text"][:200],
                "source": r["metadata"].get("source", "unknown"),
                "score": round(r["score"], 4)
            }
            for r in results
        ]
```

### 步骤 6: مقایسه متریک های شباهت

```python
def compare_metrics(engine, query, top_k=3):
    results = {}
    for metric in ["cosine", "dot", "euclidean"]:
        hits = engine.search(query, top_k=top_k, metric=metric)
        results[metric] = [
            {"score": round(h["score"], 4), "preview": h["text"][:80]}
            for h in hits
        ]
    return results
```

## استفاده کن
استفاده از تولید ادغام API 时,架构保持一致.

```python
from openai import OpenAI

client = OpenAI()

def openai_embed(texts, model="text-embedding-3-small", dimensions=None):
    kwargs = {"model": model, "input": texts}
    if dimensions:
        kwargs["dimensions"] = dimensions
    response = client.embeddings.create(**kwargs)
    return [item.embedding for item in response.data]
```

با استفاده از OpenAI Matryoshka 截断同一个模型,更少维度,更低存储:

```python
full = openai_embed(["semantic search query"], dimensions=1536)
compact = openai_embed(["semantic search query"], dimensions=256)
```

256-d ویکتور استفاده از ذخیره سازی کاهش یافته 6 倍 ⋅ برای 1000 میلیون فایل، این 10 GB در مقابل 61 GB ⋅ استدرست نرخ از دست دادن در معیار معیار بالا حدود 3-5% ⋅ است.

استفاده از Cohere  انجام رتبه بندی مجدد:

```python
import cohere

co = cohere.ClientV2()

results = co.rerank(
    model="rerank-v3.5",
    query="What is the refund policy?",
    documents=["Full refund within 30 days...", "No refunds after 90 days..."],
    top_n=3
)
```

استفاده از داخلی، غیر وابسته به API:

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("BAAI/bge-small-en-v1.5")
embeddings = model.encode(["semantic search query", "another document"])
```

کلاس ویکتور انڈیکس که ما ساخته ایم می تواند با این برنامه های هر کدام همراه باشد.

## تحویلش بده
本课产 出:
- `outputs/prompt-embedding-advisor.md` یک مورد برای انتخاب نمونه های خاص استفاده شده است مدل ها و استراتژی ها را در اختیار قرار دهید
- `outputs/skill-embedding-patterns.md` یک استاد مامورین  چگونه در تولید به طور موثر استفاده از ایمبدن مهارت

## تمرین
1. **Metric comparison**: با استفاده از مشابهت کوسین، محصول نقطه و فاصله ی اوکلید، برای اسناد نمونه 5 سوال مشابه انجام دهید.

2. **Chunk size experiment**: با استفاده از 50、100、200 و 500 کلمه اندازه قطعه  شاخص نمونه اسناد٬ برای هر تنظیمات 5 سوال انجام دهید٬并记录 top-1 مشابهی امتیاز٬ نقشه شکسته اندازه و کیفیت بازیافت 之间的关系٬ پیدا کردن قطعات بزرگتر 开始产生负面影响点٬

3. **Matryoshka simulation**: ساخت یک مدل ساده که تولید 500d ویکتورها باشد٬ به 50٬100٬200٬500 ویمونها قطع شود٬ به اندازه گیری هر نوع قطع شده به یادآوری بازیافت چگونه کاهش یابد٬ این می تواند در شرایطی که بدون نیاز به مهارت های آموزشی واقعی شبیه به رفتار ماتریوشکا باشد٬

4. **Binary quantization**: از موتور جستجو استفاده کنید، آنها را به دوگانه تبدیل کنید، و سپس به جستجوی فاصله هامینگ دست یابید.

5. **Sentence-based chunking**:用 `chunk_by_sentences`替换定量分化――运行相同的查询并比较检索分――尊重句子边界 آیا نتایج بهبود یافته است؟

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Embedding | “文本到数字” | 一种 dense Vector，其中几何接近性编码语义相似性 |
| Word2Vec | “最早的经典 Embedding” | 2013 年通过预测上下文词学习 word vectors 的模型；证明 Vector arithmetic 可以编码含义 |
| Cosine similarity | “两个 Vectors 有多相似” | Vectors 夹角的余弦值；1 = 方向相同，0 = 正交，-1 = 相反 |
| HNSW | “快速 Vector search” | Hierarchical Navigable Small World graph——一种多层结构，可实现 $O(\log n)$ 的 approximate nearest neighbor search |
| Bi-encoder | “分开 Embedding，快速比较” | 将 query 和 document 独立编码为 Vectors；支持预计算和快速 retrieval |
| Cross-encoder | “慢但准确的 reranker” | 让 query-document pair 联合通过完整模型处理；准确率更高，但无法预计算 |
| Matryoshka embeddings | “可截断的 Vectors” | 经过训练的 Embeddings，使前 N 个维度捕捉最重要的信息，从而支持可变大小存储 |
| Binary quantization | “1-bit embeddings” | 将 float vectors 转换为 binary（仅保留 sign bit），通过 Hamming distance search 实现 32 倍存储减少 |
| Chunking | “为 Embedding 拆分文档” | 将文档拆成 256-512 token 片段，使每个片段都可以独立 Embedding 和检索 |
| Vector database | “Embeddings 的搜索引擎” | 为存储 Vectors 并在规模化场景下执行 approximate nearest neighbor search 而优化的数据存储 |
| Contrastive learning | “通过比较训练” | 一种训练方法，把相似配对的 Embeddings 拉近，把不相似配对的 Embeddings 推远 |
| MTEB | “Embedding benchmark” | Massive Text Embedding Benchmark——覆盖 8 类任务的 56 个数据集；用于比较 Embedding models 的标准 |

## 延伸阅读
- مایکولوف و همکارانش، "تقدیر موثر نمایش داده های کلمه در فضای ویکتور" (2013) Word2Vec 论文,通过 king-queen 类比开启了 ایمبدن 革命
- ریمرز و گوروویچ، "Sentence-BERT: Embeddings Sentence using Siamese BERT-Networks" (2019)
- کوسوپاتی و همکارانش، "مدرسه سازی تعارفی ماتریوشکا" (2022) 可变维度 ایمبدنگ 背后的技术,OpenAI در متن ایمبدنگ-3 استفاده کرد
- مالکوف و یاسونین، "کارآمد و قوی نزدیکترین همسایه با استفاده از گراف های جهان کوچک شناور سلسله مراتبی" (2018) HNSW 论文,多数生产 متری جستجو 背后的算法
- راهنمای ادغام OpenAI (platform.openai.com/docs/guides/embeddings) text-embedding-3 مدل ها
- MTEB Leaderboard (Huggingface.co/spaces/mteb/leaderboard)  واقعی زمان معیار، برای مقایسه تمام مدل های ادغام در وظایف مختلف و زبان های نمایش
- [Muennighoff et al., "MTEB: Massive Text Embedding Benchmark" (EACL 2023)](https://arxiv.org/abs/2210.07316) تعریف 8 类任务 ((صنف بندی، دسته بندی، طبقه بندی جفت، رتبه بندی مجدد، بازیافت، STS، خلاصه سازی، استخراج بیتکس)
- [Sentence Transformers documentation](https://www.sbert.net/)بی-کودر در مقابل کراس کودر٬ استراتژی های جمع آوری، و همچنین بر اساس این آموزش، توان برای تحقق این فرآیند مصرفی-شکسته-مربوط شده-خازن-راگ را بدست آورد.
