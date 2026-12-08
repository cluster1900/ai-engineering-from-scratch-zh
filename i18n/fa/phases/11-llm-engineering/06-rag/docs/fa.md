# RAG (پدران بهبود یافته)

> LLM شما همه چیز را قبل از پایان زمان آموزش می داند. این اسناد شرکت شما را نمی داند. کتابخانه کد شما را نمی داند. همچنین اسناد جلسه هفته گذشته را نمی داند.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 10 (LLMs from Scratch), Phase 11 Lessons 01-05
**Time:** ~90 minutes
**Related:**مرحله 5 · 23 (استراتژی های شکستن برای RAG) 讲解六种 chunking 算法 و همچنین منظر مناسب خود.

## هدف یادگیری
- ساخت خط خط خط راگ کامل: بارگذاری اسناد، بخشیدن به اسناد، ادغام، ذخیره سازی وکتور، بازیابی و تولید
- استفاده از پایگاه داده متری ((ChromaDB、FAISS یا Pinecone)并配合合适的索引,实现语义 جستجو
- توضیح اینکه چرا در برنامه های کاربردی مبتنی بر دانش RAG بهتر از تنظیم دقیق است
- استفاده از متریک بازیافت (استفاده از متریک های درستگی یادآوری) و متریک تولید (استفاده از متریک های درست گیری)

## 问题
شما برای شرکت یک چت روت ساخته اید. مشتری پرسید: سیاست بازگشت پول در برنامه های تجاری چیست؟ LLM یک پاسخ عمومی در مورد سیاست برگشت پول در SaaS ارائه داد. در حالی که سیاست عملی در ویکی داخلی 200 صفحه ای قرار دارد که می گوید مشتری های تجاری دارای 60 پنجره هستند و می توانند به طور متناسب پول را باز کنند. LLM از قبل این سند را ندیده است.

تنظیم دقیق یک راه حل است. این LLM را بگیرید، با اسناد داخلی خود آن را آموزش دهید، سپس مدل های جدید را پیاده سازی کنید. این قابل اجرا است، اما مشکلات جدی وجود دارد.

RAG یک راه حل دیگر است. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

## 概念
### مدل RAG

整个模式可以概括为四步:

```mermaid
graph LR
    Q["User Query"] --> R["Retrieve"]
    R --> A["Augment Prompt"]
    A --> G["Generate"]
    G --> Ans["Answer"]

    subgraph "Retrieve"
        R --> Embed["Embed query"]
        Embed --> Search["Search vector store"]
        Search --> TopK["Return top-k chunks"]
    end

    subgraph "Augment"
        TopK --> Format["Format chunks into prompt"]
        Format --> Combine["Combine with user question"]
    end

    subgraph "Generate"
        Combine --> LLM["LLM generates answer"]
        LLM --> Cite["Answer grounded in retrieved docs"]
    end
```

سوال -> بازیافت -> افزونه پرامپت -> تولید. هر سیستم RAG ٬ همه از این مدل پیروی می کنند. تفاوت بین سیستم های RAG در حال حاضر در هر مرحله از جزئیات: چگونه از آن استفاده می شود.

### چرا RAG بهتر از تنظیم خوب است

| Concern | Fine-tuning | RAG |
|---------|------------|-----|
| 成本 | 每次 training run 需要 $1,000-$100,000+ | 每次 query 约 $0.01-$0.10（embedding + LLM） |
| 新鲜度 | 重新训练前一直过时 | 通过重新 indexing docs，可在几分钟内更新 |
| 可审计性 | 无法追踪 answer 到 source | 可以展示准确检索到的 passages |
| Hallucination | 仍然会自由 hallucinate | 基于检索到的 documents |
| 数据隐私 | training data 被烘焙进 weights | documents 留在你的 vector store 中 |

تنظیم دقیق 会永久改变模型的重量――RAG 会临时改变模型的背景―― برای اکثر کاربردهای، کنتکس موقت 才是你想要――

تنها موقعیتی که به خوبی تنظیم می شود: شما نیاز به مدل با استفاده از یک سبک خاص، زبان یا الگوی استدلال دارید، اما این موارد نمی توانند به سادگی از طریق تحریک به تحقق برسند.

### درگیری مدل ها

مدل ادغام 会把文本转换成密集向量──相似文本会在这个高维空间中产生彼此接近的向量── چگونه رمز عبور را تنظیم کنم؟ 和 من باید رمز عبور را تغییر دهم 尽管共享词很少,却会产生几乎相同的向量── گربه روی چادر نشسته 则会产生 بسیار متفاوت ──

常见嵌入型(2026 阵容  完整分析见 مرحله 5 · 22):

| Model | Dimensions | Provider | Notes |
|-------|-----------|----------|-------|
| text-embedding-3-small | 1536 (Matryoshka) | OpenAI | 适合大多数用例的最佳性价比 |
| text-embedding-3-large | 3072 (Matryoshka) | OpenAI | 更高准确率，可截断到 256/512/1024 |
| Gemini Embedding 2 | 3072 (Matryoshka) | Google | 顶级 MTEB retrieval；8K context |
| voyage-4 | 1024/2048 (Matryoshka) | Voyage AI | 领域变体（code、finance、law） |
| Cohere embed-v4 | 1024 (Matryoshka) | Cohere | 强 multilingual，128K context |
| BGE-M3 | 1024 (dense + sparse + ColBERT) | BAAI (open-weight) | 一个模型提供三种视图 |
| Qwen3-Embedding | 4096 (Matryoshka) | Alibaba (open-weight) | 顶级 open-weight retrieval score |
| all-MiniLM-L6-v2 | 384 | Open-weight (Sentence Transformers) | prototyping baseline |

در این درس، ما از TF-IDF استفاده می کنیم تا یک ایمبدن ساده خود را بسازیم. نه به این دلیل که TF-IDF یک برنامه تولید سیستم است، بلکه به این دلیل که آن مفهوم را مشخص می کند: ورودی متن، ویکتور 输出، شبیه به متن تولید ویکتورهای مشابه.

### شباهت متری

به دو متری مشخص کنید، چگونه شباهت را اندازه گیری کنید؟

**Cosine similarity**: دو متری 之间角的余弦值── محدوده از -1(相反) تا 1( کاملا یکسان)──忽略 بزرگی، فقط توجه به جهت── این یک انتخاب默认 RAG است──

```math
\mathop{\mathrm{cosine\_sim}}(a, b) = \frac{\mathop{\mathrm{dot}}(a, b)}{\lVert a \rVert \cdot \lVert b \rVert}
```

**Dot product**: محصول داخلی اولیه. متری بزرگتر می شود. تعداد بیشتری می شود.

```math
\mathop{\mathrm{dot}}(a, b) = \sum_i a_i b_i
```

**L2 (Euclidean) distance**: فضای ویکتورى در میان فاصله مستقیم٬ فاصله越小 = 越相似٬ نسبت به شدت 差异敏感٬

```math
\mathop{\mathrm{L2}}(a, b) = \sqrt{\sum_i (a_i - b_i)^2}
```

شباهت کوسین استاندارد انتخاب است. آن را از طریق اندازه، می توان با دقت و دقت با اسناد با طول مختلف پردازش کرد. وقتی کسی می گوید که در جستجوی ویکتور، تقریبا همیشه به شباهت کوسین اشاره می کند.

### استراتژی های شکستن

اسناد خیلی طولانی هستند، نمی توانند به عنوان یک ویکتور تک تک تک قرار گیرند. یک 50 صفحه PDF ممکن است یک پیوند بسیار بد ایجاد کند، زیرا شامل چند ده موضوع است.

**Fixed-size chunking**: هر N 个代币 拆分一次──简单且可预测── یک قطعه 512-代币 配合50-代币重叠, به این معنی که قطعه 1 هم نماد 0-511, قطعه 2 هم نماد 462-973,以此类推──overlap 确保你不会在不走运的边界处切断句子──

**Semantic chunking**در مرز طبیعی در قسمت های جدا شده، بخش ها و یا سرنخ های نشان داده شده، هر بخش یک واحد مرتبط با زبان است، اما بازیافت بهتر است.

**Recursive chunking**:先尝试在最大边界处拆分 (→ سرپرستی بخش) 👇👇 اگر یک بخش هنوز خیلی بزرگ باشد، بر اساس مرزهای پاراگراف 拆分 (→ حد بندی بخش) 👇 اگر یک پاراگراف هنوز خیلی بزرگ باشد، بر اساس مرزهای جمله 拆分 (→ حد بندی بخش) 👇👇 این روش تقسیم متن تکرار پذیر لانگ چین است، در عمل بسیار خوب است👇

اندازه قطعه مهم تر از آنچه مردم تصور می کنند:

- 太小(64-128 توکن): هر قطعه 缺乏 زمینه。این 15 درصد افزایش یافته است سه ماهه گذشته
- 太大(2048+ توکن): هر بخش 覆盖多个主题,稀释相关性── وقتی شما داده های درآمد را جستجو می کنید، یک بخش 10٪ 关于收入、90% 关于人数 ٬ دریافت می کنید.
- 理想范围 ((256-512 توکن):توکست 足够自包含,同时足够聚焦以保持相关性──

大多数生产级 RAG 系统 با استفاده از 256-512 قطعه توکن،并配50 توکن همپوشانی.

### پایگاه داده های ویکتور

وقتی که شما یک بار به آنها اضافه شده اید، به جایی برای ذخیره و جستجو نیاز دارید.

| Database | Type | Best for |
|----------|------|----------|
| FAISS | Library (in-process) | Prototyping，中小型 datasets |
| Chroma | Lightweight DB | 本地开发，小型部署 |
| Pinecone | Managed service | 无需运维负担的生产环境 |
| Weaviate | Open source DB | 自托管生产环境 |
| pgvector | Postgres extension | 已经在使用 Postgres |
| Qdrant | Open source DB | 高性能自托管 |

در این درس، ما یک فروشگاه ساده متری در حافظه را ایجاد خواهیم کرد. این متری را در لیست موجود قرار می دهد و جستجوی شباهت کوسین با نیروی خام را انجام می دهد. این به اندازه استفاده از FAISS شاخص فلیت است.

### خط لوله کامل

```mermaid
graph TD
    subgraph "Indexing (offline)"
        D["Documents"] --> C["Chunk"]
        C --> E["Embed each chunk"]
        E --> S["Store vectors + text"]
    end

    subgraph "Querying (online)"
        Q["User query"] --> QE["Embed query"]
        QE --> VS["Vector search (top-k)"]
        VS --> P["Build prompt with chunks"]
        P --> LLM["LLM generates answer"]
    end

    S -.->|"same vector space"| VS
```

در محیط تولید، شاخص سازی ممکن است نیاز به پردازش میلیون ها سند در چند ساعت باشد. در یک ثانیه پاسخ دادن به آن نیاز است.

### اعداد واقعی

اکثر تولید درجه RAG سیستم استفاده از این پارامتر:

- **k = 5 to 10**: هر بار جستجو  چکش از قطعات تعداد
- **Chunk size = 256 to 512 tokens**,并配 50 توکن همپوشن
- **Context budget**: هر بار جستجو استفاده از 2,500 تا 5,000 توکن از محتوای بازیافت شده
- **Total prompt**: حدود 8000-16,000 توکن ((سیستم فوری + قطعات بازیافت شده + تاریخچه مکالمه + سوال کاربر)
- **Embedding dimension**:384-3072، بستگی به مدل داره
- **Indexing throughput**: استفاده از API های داخلی 时每秒 100-1,000 اسناد
- **Query latency**: بازیافت 50-200ms، نسل 500-3000ms


```figure
rag-chunking
```

## ساختش
### 步骤 1: کج کردن اسناد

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
```

### 步骤 2: ورودی های TF-IDF

ما یک تابع ادغام ساده ساختیم. TF-IDF (Term Frequency-Inverse Document Frequency) ادغام عصبی نیست، اما می تواند به شیوه ای که اهمیت کلمات را به شکل ویکتور ها تبدیل کند، متن را به ویکتور ها تبدیل کند. کلمات که اغلب در یک سند ظاهر می شوند، TF بالاتر را دریافت می کنند.

```python
import math
from collections import Counter

def build_vocabulary(documents):
    vocab = set()
    for doc in documents:
        vocab.update(doc.lower().split())
    return sorted(vocab)

def compute_tf(text, vocab):
    words = text.lower().split()
    count = Counter(words)
    total = len(words)
    return [count.get(word, 0) / total for word in vocab]

def compute_idf(documents, vocab):
    n = len(documents)
    idf = []
    for word in vocab:
        doc_count = sum(1 for doc in documents if word in doc.lower().split())
        idf.append(math.log((n + 1) / (doc_count + 1)) + 1)
    return idf

def tfidf_embed(text, vocab, idf):
    tf = compute_tf(text, vocab)
    return [t * i for t, i in zip(tf, idf)]
```

### 步骤 3: جستجو برای شباهت های کوزین

```python
def cosine_similarity(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(x * x for x in b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)

def search(query_embedding, stored_embeddings, top_k=5):
    scores = []
    for i, emb in enumerate(stored_embeddings):
        sim = cosine_similarity(query_embedding, emb)
        scores.append((i, sim))
    scores.sort(key=lambda x: x[1], reverse=True)
    return scores[:top_k]
```

### مرحله 4: ساخت سریع

این جایی است که در RAG  افزایش  اتفاق می افتد                                                                                                                                                                                                                                                        

```python
def build_rag_prompt(query, retrieved_chunks):
    context = "\n\n---\n\n".join(
        f"[Source {i+1}]\n{chunk}"
        for i, chunk in enumerate(retrieved_chunks)
    )
    return f"""Answer the question based ONLY on the following context.
If the context doesn't contain enough information, say "I don't have enough information to answer that."

Context:
{context}

Question: {query}

Answer:"""
```

### 步骤 5: خط لوله RAG کامل

```python
class RAGPipeline:
    def __init__(self):
        self.chunks = []
        self.embeddings = []
        self.vocab = []
        self.idf = []

    def index(self, documents):
        all_chunks = []
        for doc in documents:
            all_chunks.extend(chunk_text(doc))
        self.chunks = all_chunks
        self.vocab = build_vocabulary(all_chunks)
        self.idf = compute_idf(all_chunks, self.vocab)
        self.embeddings = [
            tfidf_embed(chunk, self.vocab, self.idf)
            for chunk in all_chunks
        ]

    def query(self, question, top_k=5):
        query_emb = tfidf_embed(question, self.vocab, self.idf)
        results = search(query_emb, self.embeddings, top_k)
        retrieved = [(self.chunks[i], score) for i, score in results]
        prompt = build_rag_prompt(
            question, [chunk for chunk, _ in retrieved]
        )
        return prompt, retrieved
```

### 步骤 6: نسل (تخونی)

در محیط تولید، در اینجا API LLM را استفاده می کنیم. در این کلاس، ما از زمینه های مورد بررسی تا استفاده از جمله های مرتبط برای تولید شبیه سازی می کنیم.

```python
def simple_generate(prompt, retrieved_chunks):
    query_words = set(prompt.lower().split("question:")[-1].split())
    best_sentence = ""
    best_score = 0
    for chunk in retrieved_chunks:
        for sentence in chunk.split("."):
            sentence = sentence.strip()
            if not sentence:
                continue
            words = set(sentence.lower().split())
            overlap = len(query_words & words)
            if overlap > best_score:
                best_score = overlap
                best_sentence = sentence
    return best_sentence if best_sentence else "I don't have enough information."
```

## استفاده کن
استفاده از مدل واقعی ادغام و LLM 时,代码 تقریباً不变:

```python
from openai import OpenAI

client = OpenAI()

def embed(text):
    response = client.embeddings.create(
        model="text-embedding-3-small",
        input=text
    )
    return response.data[0].embedding

def generate(prompt):
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        temperature=0
    )
    return response.choices[0].message.content
```

یا استفاده از Anthropic:

```python
import anthropic

client = anthropic.Anthropic()

def generate(prompt):
    response = client.messages.create(
        model="claude-sonnet-5",
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}]
    )
    return response.content[0].text
```

لوله ی لوله ی همگی است. جایگزین کردن تابع ادغام. جایگزین کردن تابع نسل. بازیافت منطق. چکنگ. ساخت سریع. هر چه از مدل هایی که استفاده می کنید، همه یکسان است.

برای ذخیره سازی ویکتور در مقیاس بزرگ، با استفاده از پایگاه داده ویکتور مناسب  جایگزین جستجوی نیروی خام:

```python
import chromadb

client = chromadb.Client()
collection = client.create_collection("my_docs")

collection.add(
    documents=chunks,
    ids=[f"chunk_{i}" for i in range(len(chunks))]
)

results = collection.query(
    query_texts=["What is the refund policy?"],
    n_results=5
)
```

Chroma 会在内部处理嵌入式 (默认使用全-MiniLM-L6-v2) ،并把向量 存储在本地数据库中.

## تحویلش بده
本课会产出:
- `outputs/prompt-rag-architect.md` یک پرامپت برای طراحی RAG 系统 برای مثال های خاص
- `outputs/skill-rag-pipeline.md` یک عامل آموزش  چگونه ساخت و تنظیم لوله های RAG مهارت

## تمرین
1. استفاده ساده از کیف کلمات 方法 جایگزین ایمبده TF-IDF 二值:词存在则为 1,不存在则为 0) ⋅ در نمونه اسناد 上比较检索质量――TF-IDF 应该表现更好,因为它会给罕见词更高权重――

2. 试验不同分量: در یک مجموعه اسناد 上尝试 50、100、200 和 500 کلمه¬ برای هر اندازه، 5 سوال مشابه را اجرا کنید،并统计有多少能在前3中返回相关分量――找到检索质量 达到顶值的甜点――

3. برای هر بخش 添加元数据 ((اسم سند منبع٬ موقعیت بخش)  Modify prompt template 以包含 منبع انتساب،让 LLM 引用其来源──

4. 实现 یک ارزیابی ساده: به 10 زوج سوال و پاسخ، اجازه دهید هر سوال از طریق لوله RAG، و اندازه گیری از قطعات مورد بررسی تا شامل پاسخ است.

5. 构建 گفتگویی آگاهانه RAG:维护最近3轮交易所的历史,并将其与检索的块 一起包含在快速中――使用后续问题 测试,例如在询价 后再问    关于企业?──

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| RAG | “能阅读你文档的 AI” | 检索相关 documents，把它们粘贴到 prompt 中，并生成一个基于这些 documents 的 answer |
| Embedding | “把文本转换成数字” | 文本的 dense vector representation，其中相似含义会产生相似 vectors |
| Vector database | “面向 AI 的搜索引擎” | 为存储 vectors 并按 similarity 找到 nearest neighbors 而优化的数据存储 |
| Chunking | “把 docs 拆成片段” | 将 documents 拆成更小的 segments（通常 256-512 tokens），以便每个 segment 可以独立 embed 和 retrieve |
| Cosine similarity | “两个 vectors 有多相似” | 两个 vectors 之间夹角的余弦值；1 = 方向相同，0 = 正交，-1 = 相反 |
| Top-k retrieval | “取 k 个最佳匹配” | 从 vector store 中返回与 query 最相似的 k 个 chunks |
| Context window | “LLM 能看到多少文本” | LLM 在单次请求中可以处理的最大 tokens 数；retrieved chunks 必须放入这个范围内 |
| Augmented generation | “使用给定 context 回答” | 使用检索到的 documents 作为 context 来生成响应，而不是仅依赖训练得到的知识 |
| TF-IDF | “词语重要性评分” | Term Frequency 乘以 Inverse Document Frequency；根据词语在 corpus 中的区分度为其加权 |
| Indexing | “为搜索准备 docs” | 离线执行 chunking、embedding 和 storing documents 的过程，使它们能在 query time 被搜索 |

## 延伸阅读
- لوئیس و همکاران، تولید بازیافت-به طور فزاینده برای وظایف NLP دانش فشرده (2020)  تحقیقات هوش مصنوعی فیس بوک 提出的原始 RAG 论文,形式化了 بازیافت- سپس تولید 模式
- مستندات RAG آنترپک (docs.anthropic.com)                                                                                                                                                                                                                                                      
- مرکز یادگیری Pinecone، RAG چیست؟   用清晰可视化解释 RAG لوله،并包含生产环境考量
- جمله-BERT: Reimers & Gurevych (2019)  مدل های گنجانده شده تمام MiniLM 背后的论文,展示如何为语义相似性 训练双码器
- [Karpukhin et al., “Dense Passage Retrieval for Open-Domain Question Answering” (EMNLP 2020)](https://arxiv.org/abs/2004.04906) مقاله DPR, اثبات کثافت بازیافت دو کد در QA دامنه باز 上优于 BM25,并确立了现代RAG بازیافت کنندگان مدل:.
- [LlamaIndex High-Level Concepts](https://docs.llamaindex.ai/en/stable/getting_started/concepts.html) ساخت لوله های RAG 时需要了解的主要概念:data loaders、node parsers、indices、retrievers、response synthesizers。
- [LangChain RAG tutorial](https://python.langchain.com/docs/tutorials/rag/)  另一种风格的管弦乐器;以 زنجیر از اجرا کنندگان 视角理解同一个恢复-然后生成模式──
