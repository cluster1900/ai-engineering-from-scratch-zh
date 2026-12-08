# RAG پیشرفته ((چانکینگ٬ رتبه بندی٬ جستجوی هیبریدی)

> RAG های پایه بررسی مشابه ترین بخش top-k است. این برای یک مشکل ساده موثر است. اما در مقابل استدلال چند رکورد، پرسش های مبهم و با استفاده از یک کورپوس بزرگ، این مشکل در نتیجه شکست می خورد. RAG های پیشرفته تفاوت بین سیستم های demo که در 10 فایل و سیستم های 1000 میلیون فایل اجرا می شوند.

**类型：**ساخت و ساز
**语言：**پایتون، تایپ اسکریپت
**前置要求：**مرحله 11، درس 06 (RAG)
**时间：**~ 90 دقیقه
**相关：**مرحله 5 · 23 (استراتژی های شکستن برای RAG) شامل تمام شش نوع شکستن است: تکرار، معنوی، جمله، سند والدین، تاخیر شکستن، بازیافت زمینه ای،并包含 Vectara/Anthropic benchmark.

## هدف یادگیری

- 实现能够保留文档结构和上下文的先进分化 策略
-  ساخت یک لوله جستجوی ترکیبی، BM25 کلمات کلیدی مطابقت با جستجو وکتور معنوی و رمزگذاری کراس ریرنکر 结合起来
- 应用 query transformation 技术 技术  HyDE、多-سوال、پیری عقب) ، بهبود模糊 یا پیچیدگی مشکلات
- 诊断并修复常见 RAG 失败:检索到错误块、答案不在语境中、多跳推理 崩

## 问题

شما در درس 06 یک لوله اصلی RAG ساخته اید.

**模糊 query**:"سرآمدی سه ماهه گذشته چه بود؟" جستجوی معنوی  بازگشت در مورد استراتژی درآمد٬ پیش بینی های درآمد، و همچنین CFO برای رشد درآمد نگاه کنید ٬ آنها با کلمه "سرآمدی" 语义相似。 اما都不包含实际数字──正确部分 写的是 "$47.2M in Q3 2025"，但使用的是 "earnings" 而不是 "revenue"。Embedding model 认为 "revenue strategy" 比 "Q3 earnings were $47.2 ميتر به سوال نزديکتر

**Multi-hop question**:"چگونه تیم بیشترین بهبود در نتیجه رضایت مشتری را داشته است؟" نیاز به پیدا کردن امتیاز رضایت هر تیم، مقایسه، و شناسایی حداکثر ارزش دارد.

**大规模 corpus 问题**شما دو میلیون قطعه دارید. پاسخ درست در قطعه #1,847,293 است. اولین پنج مورد شما را به قطعه #14٬ #89,201٬ #1,200,000٬ #44 و #901,333 است. آنها در فضای داخلی نزدیک هستند اما هیچ پاسخ شامل ندارند. در این مقیاس، نزدیک ترین همسایه جستجو به اندازه کافی اشتباهات ایجاد می کند و منجر به حذف نتایج مرتبط می شود.

RAG  شکست اصلی دلیل است که شباهت وکتور نیست برابر به ارتباط است. یک قطعه می تواند در معنای واقعی کلمه به یک سوال مشابه باشد، اما به پاسخ دادن به سوال کمک نمی کند. RAG پیشرفته با استفاده از چهار تکنیک برای حل این مشکل: جستجوی ترکیبی (با همبستگی کلمات کلیدی) ، رتبه بندی مجدد (به طور دقیق تر به کاندیدت داده شود) ، تغییر سوال (با تغییر در جستجوی قبل از اصلاح سوال) ، و همچنین یک قطعه بهتر (با استفاده از چهار روش پیشرفته) برای حل این مشکل.

## 核心概念

### جستجوی ترکیبی: سیمانی + کلمه کلیدی

جستجوی معنوی ((شبیه متری)擅长理解含义。"چگونه اشتراک خود را لغو کنم؟" حتی با "خطوات برای پایان دادن به برنامه شما" 没有共享单词,也能匹配。 اما آن را می漏掉精确匹配。" کد خطای E-4021" ممکن است نمی تواند متناسب باشد شامل "E-4021" قطعه, چون مدل ایمبیدن ممکن است آن را به عنوان صدای٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

جستجوی کلمات کلیدی ((BM25) درست است عکس عکس¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

جستجوی هیبریدی می تواند همزمان انجام شود و سپس نتایج را به هم می رساند.

**BM25**(بهترین تطابق 25) یک الگوریتم جستجوی کلمات کلیدی است. از دهه 1990، این در قلب موتور جستجو بوده است.

```
BM25(q, d) = sum over terms t in q:
    IDF(t) * (tf(t,d) * (k1 + 1)) / (tf(t,d) + k1 * (1 - b + b * |d| / avgdl))
```

در میان این موارد tf(t،d) اصطلاح t در سند d در میان این اصطلاح فرکانس،IDF(t) اصطلاح فرکانس متن معکوس،در حالی که در آن زمان طول سند،avgdl در میان طول سند،k1  کنترل اصطلاح فرکانس غلظت ((默认 1.2),b  کنترل طول عادی سازی ((默认 0.75)。

通俗地说: هنگامی که اسناد شامل اصطلاحات جستجو (به خصوص اصطلاحات نادر) می شود، BM25 به اسناد بیشتر تقسیم می شود، اما بازبینی از درآمدها کاهش می یابد.

### ادغام درجه متقابل ((RRF)

شما دو لیست رتبه بندی دارید: یکی از جستجوی ویکتور و یکی از BM25. چگونه آنها را جمع آوری کنیم؟

```
RRF_score(d) = sum over rankings R:
    1 / (k + rank_R(d))
```

از جمله k یک عدد ثابت است (معمولا 60) که برای جلوگیری از نتایج رتبه اول استفاده می شود.

یک در جستجوی متری در رتبه اول ٬ در رتبه دوم در BM25 ٬ در رتبه دوم در رتبه دوم در BM25 ٬ در رتبه دوم در رتبه دوم در رتبه دوم در رتبه دوم در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه دوم در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه دوم در BM25 ٬ در رتبه بندی در رتبه بندی در رتبه دوم در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه 1 / ٬ در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه 1 در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه 1 در رتبه بندی در رتبه بندی در رتبه 1 در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه 1 در رتبه بندی در رتبه بندی در رتبه بندی در رتبه 1 در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه 1 در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه 1 در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه

یک در جستجوی متری در رتبه بندی #3 ٬ در BM25 در رتبه بندی #2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            

RRF می تواند این دو نوع سیگنال را متعادل کند. یک سند که در دو لیست رتبه بندی بسیار بالا است بهترین امتیاز را می یابد. یک سند در یک لیست رتبه 1 را می گیرد، اما سند های از دست رفته در یک لیست دیگر امتیاز متوسط را می گیرند. این بسیار پایدار است، زیرا از رتبه بندی استفاده می کند، نه امتیاز اولیه، بنابراین تفاوت توزیع امتیاز بین دو سیستم تاثیر نخواهد گذاشت.

### رتبه بندی مجدد

بازیابی ((همچنین که ویکتور٬ کلمه کلیدی یا همبرید) سرعت سریع، اما به اندازه کافی دقیق نیست٬ استفاده از دو کدگر: query 和 هر سند  مستقل برای انجام ادغام، سپس مقایسه٬ ادغام می کند٬ این می تواند به چندین میلیون سند گسترش یابد٬

رتبه بندی با استفاده از کراس انکودر: query 和 candidate document 会一起输入模型,模型输出相关性分数――模型能同时看到两段文本,因此可以捕捉它们之间的细粒度交互―― کراس انکودر 能理解 "چه درآمد Q3 بود؟" با حاوی "$47.2M در Q3"

权衡是:Cross-encoder نسبت به bi-encoder 慢 100-1000 倍, چون نیاز به پردازش مشترک زوج سوال- سند.

```mermaid
graph LR
    Q["Query"] --> H["Hybrid Search"]
    H --> C50["Top 50 candidates"]
    C50 --> RR["Cross-Encoder Reranker"]
    RR --> C5["Top 5 final results"]
    C5 --> P["Build prompt"]
    P --> LLM["Generate answer"]
```

常见 تغییر رتبه بندی مدل ((2026 阵容):
- Cohere Rerank 3.5: API مدیریت شده,多语言,在混合 corpus 上
- رتبه بندی مجدد سفر-2.5:API مدیریت شده،تاخیری در موارد زیر
- Jina-Reranker-v2 چند زبانی: وزن باز,支持 100+ 语言
- bge-reanker-v2-m3: وزن باز، خط اصلی强
- کراس کدر/ms-marco-MiniLM-L-6-v2: وزن باز، قابل استفاده در CPU 上运行، مناسب برای نمونه سازی
- ColBERTv2 / Jina-ColBERT-v2: متقابل تعامل دیر متعدد متریر، در评分时时是 $O(\text{tokens})$نه$O(\text{docs})$

### سوال تغییر

بعضی اوقات مشکل پیدا کردن نیست، بلکه در جستجو در واقع. "این چیزی در مورد تغییر سیاست جدید چیست؟" یک جستجو بسیار بد است.

**Query rewriting**:把用户查询 改写成更好的搜索查询――LLM می تواند این کار را انجام دهد:

```
User: "What was that thing about the new policy change?"
Rewritten: "Recent policy changes and updates"
```

**HyDE（Hypothetical Document Embeddings）**نه با سوال جستجو، بلکه به عنوان یک پاسخ فرضی، برای آن کار کنید و سپس به دنبال مستندات واقعی باشید.

```
Query: "What is the refund policy for enterprise?"
Hypothetical answer: "Enterprise customers are eligible for a full refund
within 60 days of purchase. Refunds are pro-rated based on the remaining
subscription period and processed within 5-7 business days."
```

برای پاسخ فرضی انجام دهید ایمبدن،并 جستجو با مستندات واقعی مشابه آن.

HyDE 会在检索前增加一次LLM调用――这会增加500-2000ms تاخیر――当原始查询检索质量较差时,这是值得的――

### کُشیدن والدین و کودکان

标准 chunking 迫使你 برای گرفتن: ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️  ️ ️ ️    ️                                 

索引小块(128 توکن) برای بازیافت استفاده می شود. وقتی از آن به عنوان یک قسمت کوچک بازیافت می شود، آن را به عنوان یک قسمت اصلی خود برگردانید.

```mermaid
graph TD
    P["Parent chunk (512 tokens)<br/>Full section about refund policy"]
    C1["Child chunk (128 tokens)<br/>Standard plan: 30-day refund"]
    C2["Child chunk (128 tokens)<br/>Enterprise: 60-day pro-rated"]
    C3["Child chunk (128 tokens)<br/>Processing time: 5-7 days"]
    C4["Child chunk (128 tokens)<br/>How to submit a request"]

    P --> C1
    P --> C2
    P --> C3
    P --> C4

    Q["Query: enterprise refund?"] -.->|"matches child"| C2
    C2 -.->|"return parent"| P
```

سوال "بازپرداخت شرکت؟" خواهد شد دقیقا مطابق با بخش کودک C2―― اما فوری دریافت شده است کامل والدین بخش P، که شامل در مورد زمان پردازش و زمینه های اطراف تماس است――

### فیلتر کردن متاداتا

در حال اجرا جستجو متری 之前، بر اساس متاداتا 过 corpus:date、source、category、author、language。

"چه چیزی در سیاست امنیتی ماه گذشته تغییر کرد؟" باید فقط به دنبال آخرین 30 روز، اسناد در بخش امنیتی باشد. اگر فیلتر متاداتا وجود نداشته باشد، شما به دنبال کل مجموعه داده ها خواهید بود. ممکن است به دنبال یک سند امنیتی 2 سال پیش باشید، فقط به خاطر این که در معنای واقعی کلمه مشابه است.

تولید RAG 系统会把 متادتا با هر قطعه یک ذخیره سازی: سند منبع٬ تاریخ ایجاد٬ دستهٔ٬ نویسنده٬ نسخه٬ پایگاه داده های بردار  پشتیبانی در جستجوی شباهت  پیش از فیلتر کردن متادتا٬ این برای عملکرد در مقیاس بزرگ بسیار مهم است٬

### ارزیابی

شما یک سیستم RAG ساختید. چطور می دانید که آیا این کار می کند؟

**Retrieval relevance（Recall@k）**برای یک گروه از سوالات آزمون با اسناد مرتبط شناخته شده، مقادیر اسناد مرتبط در نتایج برتر K چقدر است؟ اگر پاسخ به یک سوال در بخش #47 باشد، آیا در 5 برتر ظاهر می شود؟

**Faithfulness**اگر بخش بازرسی نوشته شده است "در پنجره بازپرداخت 60 روز" و مدل پاسخ داده است "در پنجره بازپرداخت 90 روز"، این است وفاداری 失败。 مدل در شرایطی که دارای زمینه صحیح است هنوز هم توهم دارد。

**Answer correctness**: آیا پاسخ تولید با پاسخ انتظار می رود؟ این یک شاخص پایان تا پایان است.

یک سادات وفاداری  چک:取生成答案中的 هر ادعای،并验证 آیا آن (در اصل) در قسمت بازیافت شده ظاهر شده است.

```mermaid
graph TD
    subgraph "Evaluation Framework"
        Q["Test questions<br/>+ expected answers<br/>+ relevant doc IDs"]
        Q --> Ret["Retrieval evaluation<br/>Recall@k: are right<br/>docs retrieved?"]
        Q --> Faith["Faithfulness evaluation<br/>Is answer grounded<br/>in retrieved docs?"]
        Q --> Correct["Correctness evaluation<br/>Does answer match<br/>expected answer?"]
    end
```


```figure
agentic-rag-loop
```

## ساخت و ساز

### مرحله 1: BM25

```python
import math
from collections import Counter

class BM25:
    def __init__(self, k1=1.2, b=0.75):
        self.k1 = k1
        self.b = b
        self.docs = []
        self.doc_lengths = []
        self.avg_dl = 0
        self.doc_freqs = {}
        self.n_docs = 0

    def index(self, documents):
        self.docs = documents
        self.n_docs = len(documents)
        self.doc_lengths = []
        self.doc_freqs = {}

        for doc in documents:
            words = doc.lower().split()
            self.doc_lengths.append(len(words))
            unique_words = set(words)
            for word in unique_words:
                self.doc_freqs[word] = self.doc_freqs.get(word, 0) + 1

        self.avg_dl = sum(self.doc_lengths) / self.n_docs if self.n_docs else 1

    def score(self, query, doc_idx):
        query_words = query.lower().split()
        doc_words = self.docs[doc_idx].lower().split()
        doc_len = self.doc_lengths[doc_idx]
        word_counts = Counter(doc_words)
        score = 0.0

        for term in query_words:
            if term not in word_counts:
                continue
            tf = word_counts[term]
            df = self.doc_freqs.get(term, 0)
            idf = math.log((self.n_docs - df + 0.5) / (df + 0.5) + 1)
            numerator = tf * (self.k1 + 1)
            denominator = tf + self.k1 * (1 - self.b + self.b * doc_len / self.avg_dl)
            score += idf * numerator / denominator

        return score

    def search(self, query, top_k=10):
        scores = [(i, self.score(query, i)) for i in range(self.n_docs)]
        scores.sort(key=lambda x: x[1], reverse=True)
        return scores[:top_k]
```

### 步骤 2:آواز آمیزی درجه

```python
def reciprocal_rank_fusion(ranked_lists, k=60):
    scores = {}
    for ranked_list in ranked_lists:
        for rank, (doc_id, _) in enumerate(ranked_list):
            if doc_id not in scores:
                scores[doc_id] = 0.0
            scores[doc_id] += 1.0 / (k + rank + 1)
    fused = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    return fused
```

### 步骤 3: لوله جستجوی ترکیبی

```python
def hybrid_search(query, chunks, vector_embeddings, vocab, idf, bm25_index, top_k=5, fusion_k=60):
    query_emb = tfidf_embed(query, vocab, idf)
    vector_results = search(query_emb, vector_embeddings, top_k=top_k * 3)
    bm25_results = bm25_index.search(query, top_k=top_k * 3)
    fused = reciprocal_rank_fusion([vector_results, bm25_results], k=fusion_k)
    return fused[:top_k]
```

### مرحله 4: ساده تر رينکر

در تولید، شما از مدل کراس کودر استفاده می کنید. اینجا ما یک رینکر را ساختیم، با استفاده از واژه ها تعاونی، اهمیت اصطلاحات و مطابقت عبارت ها به ارتباط اسناد سوال داده می شود.

```python
def rerank(query, candidates, chunks):
    query_words = set(query.lower().split())
    stop_words = {"the", "a", "an", "is", "are", "was", "were", "what", "how",
                  "why", "when", "where", "do", "does", "for", "of", "in", "to",
                  "and", "or", "on", "at", "by", "it", "its", "this", "that",
                  "with", "from", "be", "has", "have", "had", "not", "but"}
    query_terms = query_words - stop_words

    scored = []
    for doc_id, initial_score in candidates:
        chunk = chunks[doc_id].lower()
        chunk_words = set(chunk.split())

        term_overlap = len(query_terms & chunk_words)

        query_bigrams = set()
        q_list = [w for w in query.lower().split() if w not in stop_words]
        for i in range(len(q_list) - 1):
            query_bigrams.add(q_list[i] + " " + q_list[i + 1])
        bigram_matches = sum(1 for bg in query_bigrams if bg in chunk)

        position_boost = 0
        for term in query_terms:
            pos = chunk.find(term)
            if pos != -1 and pos < len(chunk) // 3:
                position_boost += 0.5

        rerank_score = (
            term_overlap * 1.0
            + bigram_matches * 2.0
            + position_boost
            + initial_score * 5.0
        )
        scored.append((doc_id, rerank_score))

    scored.sort(key=lambda x: x[1], reverse=True)
    return scored
```

### 步骤 5:HyDE(پایز فرضیه ثبت اسناد)

```python
def hyde_generate_hypothesis(query):
    templates = {
        "what": "The answer to '{query}' is as follows: Based on our documentation, {topic} involves specific policies and procedures that define how the process works.",
        "how": "To address '{query}': The process involves several steps. First, you need to initiate the request. Then, the system processes it according to the defined rules.",
        "default": "Regarding '{query}': Our records indicate specific details and policies related to this topic that provide a comprehensive answer."
    }
    query_lower = query.lower()
    if query_lower.startswith("what"):
        template = templates["what"]
    elif query_lower.startswith("how"):
        template = templates["how"]
    else:
        template = templates["default"]

    topic_words = [w for w in query.lower().split()
                   if w not in {"what", "is", "the", "how", "do", "does", "a", "an",
                                "for", "of", "to", "in", "on", "at", "by", "and", "or"}]
    topic = " ".join(topic_words) if topic_words else "this topic"

    return template.format(query=query, topic=topic)


def hyde_search(query, chunks, vector_embeddings, vocab, idf, top_k=5):
    hypothesis = hyde_generate_hypothesis(query)
    hypothesis_emb = tfidf_embed(hypothesis, vocab, idf)
    results = search(hypothesis_emb, vector_embeddings, top_k)
    return results, hypothesis
```

### 步骤 6:پدر و فرزند

```python
def create_parent_child_chunks(text, parent_size=200, child_size=50):
    words = text.split()
    parents = []
    children = []
    child_to_parent = {}

    parent_idx = 0
    start = 0
    while start < len(words):
        parent_end = min(start + parent_size, len(words))
        parent_text = " ".join(words[start:parent_end])
        parents.append(parent_text)

        child_start = start
        while child_start < parent_end:
            child_end = min(child_start + child_size, parent_end)
            child_text = " ".join(words[child_start:child_end])
            child_idx = len(children)
            children.append(child_text)
            child_to_parent[child_idx] = parent_idx
            child_start += child_size

        parent_idx += 1
        start += parent_size

    return parents, children, child_to_parent
```

### 步骤 7: ارزیابی وفاداری

```python
def evaluate_faithfulness(answer, retrieved_chunks):
    answer_sentences = [s.strip() for s in answer.split(".") if len(s.strip()) > 10]
    if not answer_sentences:
        return 1.0, []

    grounded = 0
    ungrounded = []
    context = " ".join(retrieved_chunks).lower()

    for sentence in answer_sentences:
        words = set(sentence.lower().split())
        stop_words = {"the", "a", "an", "is", "are", "was", "were", "and", "or",
                      "to", "of", "in", "for", "on", "at", "by", "it", "this", "that"}
        content_words = words - stop_words
        if not content_words:
            grounded += 1
            continue

        matched = sum(1 for w in content_words if w in context)
        ratio = matched / len(content_words) if content_words else 0

        if ratio >= 0.5:
            grounded += 1
        else:
            ungrounded.append(sentence)

    score = grounded / len(answer_sentences) if answer_sentences else 1.0
    return score, ungrounded


def evaluate_retrieval_recall(queries_with_relevant, retrieval_fn, k=5):
    total_recall = 0.0
    results = []

    for query, relevant_indices in queries_with_relevant:
        retrieved = retrieval_fn(query, k)
        retrieved_indices = set(idx for idx, _ in retrieved)
        relevant_set = set(relevant_indices)
        hits = len(retrieved_indices & relevant_set)
        recall = hits / len(relevant_set) if relevant_set else 1.0
        total_recall += recall
        results.append({
            "query": query,
            "recall": recall,
            "hits": hits,
            "total_relevant": len(relevant_set)
        })

    avg_recall = total_recall / len(queries_with_relevant) if queries_with_relevant else 0
    return avg_recall, results
```

## استفاده

استفاده از کراس کودر واقعی  انجام رتبه بندی مجدد:

```python
from sentence_transformers import CrossEncoder

reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")

def rerank_with_cross_encoder(query, candidates, chunks, top_k=5):
    pairs = [(query, chunks[doc_id]) for doc_id, _ in candidates]
    scores = reranker.predict(pairs)
    scored = list(zip([doc_id for doc_id, _ in candidates], scores))
    scored.sort(key=lambda x: x[1], reverse=True)
    return scored[:top_k]
```

استفاده از Cohere's مدیریت شده Renanker:

```python
import cohere

co = cohere.Client()

def rerank_with_cohere(query, candidates, chunks, top_k=5):
    docs = [chunks[doc_id] for doc_id, _ in candidates]
    response = co.rerank(
        model="rerank-english-v3.0",
        query=query,
        documents=docs,
        top_n=top_k
    )
    return [(candidates[r.index][0], r.relevance_score) for r in response.results]
```

استفاده کنید برای LLM 实现 HyDE:

```python
import anthropic

client = anthropic.Anthropic()

def hyde_with_llm(query):
    response = client.messages.create(
        model="claude-sonnet-5",
        max_tokens=256,
        messages=[{
            "role": "user",
            "content": f"Write a short paragraph that would be a good answer to this question. Do not say you don't know. Just write what the answer would look like.\n\nQuestion: {query}"
        }]
    )
    return response.content[0].text
```

استفاده از Weaviate  برای جستجوی تولید هیبریدی:

```python
import weaviate

client = weaviate.connect_to_local()

collection = client.collections.get("Documents")
response = collection.query.hybrid(
    query="enterprise refund policy",
    alpha=0.5,
    limit=10
)
```

الفا 参数控制平衡:0.0 = 纯键词(BM25),1.0 = 纯向量,0.5 = 等权重── اکثر تولید 系统使用 0.3 تا 0.7 之间的 الفا──

## 交付

本课会产出:
- `outputs/prompt-advanced-rag-debugger.md`-- برای تشخیص و اصلاح مشکلات کیفیت RAG
- `outputs/skill-advanced-rag.md`-- برای ساخت مهارت های RAG در درجه تولید با جستجوی هیبریدی و رتبه بندی مجدد

## تمرین

1. در نمونه اسناد بالا مقایسه BM25、 جستجوی ویکتور و جستجوی هیبریدی٬ برای هر یک از 5 سوال آزمون در میان، ثبت کنید که چگونه به سمت #1 برگردیم٬ به مرتبط ترین بخش٬ برای جستجوی هیبریدی باید حداقل در میان 5 سوال 3 را برنده شوید٬

2. 实现 metadata filter──为每份文件 添加一个"类别"字段(安全、结账、api、产品)──在运行 矢量搜索 前,只过出相关类别的部分──用 "چگونه رمزگذاری استفاده می شود؟" 测试,并验证它只搜索安全类别的部分──

3. استفاده از درس 06 中的 ساده تولید تابع 构建 کامل HyDE لوله٬ در تمام 5 سوال آزمون 上比较 جستجوی جستجوی مستقیم با کیفیت بازیافت جستجوی HyDE  

4. در نمونه سند 上实现 والدین-بچه چکنگ 策略。 استفاده از child_size=30 和 parent_size=100。 استفاده از کودک چکنگ 搜索, اما در فوری در بازگشت به والدین چکنگ。 خواهد تولید پاسخ با استاندارد چکنگ 进行比较。

5. 创建评估数据集:10 个问题,带已知答案分别测量 (a) 仅 矢量搜索,(b) 仅 BM25,(c) 混合搜索,(d) 混合 + رتبه بندی مجدد 的 Recall@3、Recall@5 和 Recall@10──绘制结果,并识别重新排名 最有帮助的位置──

## 关键术语

| Term | 人们通常怎么说 | 实际含义 |
|------|----------------|----------------------|
| BM25 | "Keyword search" | 一种概率排序算法，根据 term frequency、inverse document frequency 和 document length normalization 给文档打分 |
| Hybrid search | "Best of both worlds" | 并行运行 semantic（Vector）search 和 keyword（BM25）search，然后用 rank fusion 合并结果 |
| Reciprocal Rank Fusion | "Merge ranked lists" | 对每个文档在所有列表中的 1/(k + rank) 求和，从而组合多个 ranked list |
| Reranking | "Second pass scoring" | 使用成本更高的 cross-encoder model，对 initial retrieval 得到的 candidate set 重新打分 |
| Cross-encoder | "Joint query-document model" | 将 query 和 document 作为单个输入并生成相关性分数的模型；比 bi-encoder 更准确，但对 full corpus search 来说太慢 |
| Bi-encoder | "Independent embedding model" | 独立对 query 和 document 做 Embedding 的模型；由于 Embedding 可预计算，因此速度快，但不如 cross-encoder 准确 |
| HyDE | "Search with a fake answer" | 为 query 生成 hypothetical answer，对其做 Embedding，并搜索与它相似的真实文档 |
| Parent-child chunking | "Small search, big context" | 为精确 retrieval 索引小 chunk，但返回更大的 parent chunk 以提供足够 context |
| Metadata filtering | "Narrow before searching" | 在运行 Vector search 前，根据属性（date、source、category）过滤文档以缩小搜索空间 |
| Faithfulness | "Did it stay grounded" | 生成答案是否由 retrieved document 支持，而不是来自模型训练数据的 hallucination |

## 延伸阅读

- رابرتسون و ساراگوزا، " چارچوب مرتبطی احتمالی: BM25 و فراتر از آن" (2009) -- BM25's authority reference, explain公式背后的概率基础
- کورمک و همکارانش، "آزاد ترکیب رتبه در حال پیشرفت از روش های یادگیری کاندرت و درجه فردی" (2009) -- RRF 原始论文,展示它优于更复杂的融合方法
- Gao et al., "حصول دقیق صفر شوت کثافت بدون برچسب های مرتبط" (2022) -- HyDE 论文, اثبات فرضیه سند ادغام می تواند بدون هیچ تمرین داده بهبود یافته است
- نوگوائرا و چوا، "پاسج ری ریکنگ با BERT" (2019) -- 展示在 BM25 之上进行 cross-encoder ریکنگ 能显著提升检索质量
- [Khattab et al., "DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines" (2023)](https://arxiv.org/abs/2310.03714)-- خواهد ساخت سریع و انتخاب وزن 视为 بازیافت لوله بالا از بهینه سازی مشکل؛ خواندن این مقاله برای درک "برنامه LLM"، نه "LLC فوری".
- [Edge et al., "From Local to Global: A Graph RAG Approach to Query-Focused Summarization" (Microsoft Research 2024)](https://arxiv.org/abs/2404.16130)-- GraphRAG 论文: استخراج رابطه ی موجودیت + تشخیص جامعه ی لیدن، برای خلاصه ی متمرکز بر جستجو استفاده می شود؛ و همچنین تفاوت های جهانی و محلی در بازیافت.
- [Asai et al., "Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection" (ICLR 2024)](https://arxiv.org/abs/2310.11511)-- 带反射代币 的自评估RAG;静态 بازیافت-پس تولید 后后的代理前沿──
- [LangChain Query Construction blog](https://blog.langchain.dev/query-construction/)-- 如何将自然语言查询 转换为结构化数据库查询(Text-to-SQL、Cypher) ، به عنوان مرحله پیش از بازیابی
