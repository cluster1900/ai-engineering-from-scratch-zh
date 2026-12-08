# خلاصه متن

> استخراجاتی 系统告诉你文档说了什么――抽象 系统告诉你作者想表达什么――任务不同,陷也不同――

**类型：**ساخت
**语言：**پایتون، تایپ اسکریپت
**先修：**مرحله 5 · 02 (BoW + TF-IDF) ، مرحله 5 · 11 (ترجمه ماشینی)
**时间：**~75 دقیقه

## 问题

یک مقاله 2,000 کلمه ای برای نوشتن در فید شما وارد می شود. شما باید با 120 کلمه ای برای درک هسته آن استفاده کنید. شما می توانید سه جمله مهم را از جمله انتخاب کنید. همچنین می توانید با استفاده از خود محتوای خود را دوباره بنویسید.

خلاصه استخراج یک سوال است. به هر جمله ای که از آن استفاده می شود، بازگردانید.`k`个──输出总是语法正确的,因为它是逐字从原文中提取的──风险在遗漏分散在全文各处的内容中──

خلاصه ی انتزاعی یک مسئله تولید است. یک ترانسفارمر در شرایط وارداتی متن جدید تولید می کند. اما ممکن است هالوسینت ها را به این واقعیت جلب کند که در متن موجود نیست.

این کلاس دو نوع را تشکیل می دهد و روش های شکست خود را نشان می دهد.

## 概念

![Extractive TextRank vs abstractive transformer](../assets/summarization.svg)

**Extractive。**将文章视为一个图,其中节点是句子,边缘是相似性.**TextRank**(Mihalcea و Tarau، 2004)

**Abstractive。**در دوتا خلاصه اسناد 上 fine-tune یک ترانسفارمر کدگر-decoder ((BART、T5、Pegasus)  در نتیجه 时,model 读取文档,并通过交叉注意 逐代币 生成摘要。Pegasus 尤其使用空白句预训目标,使它在不需要太多的细调的情况下非常适合总结。

استفاده کنید**ROUGE**(تغییر-مستند به مطالعه زیر برای ارزیابی غوطه) ارزیابی ✨ ROUGE-1 和 ROUGE-2 衡量 unigram 和 bigram overlap。ROUGE-L 衡量最长的常见次序──越高越好,但40 ROUGE-L 算好,50 算例外──每篇论文都会报告这三项──使用 `rouge-score`بسته بندی


```figure
summarize-collapse
```

## ساخت و ساز

### 步骤 1: TextRank(استراکت)

```python
import math
import re
from collections import Counter


def sentence_split(text):
    return re.split(r"(?<=[.!?])\s+", text.strip())


def similarity(s1, s2):
    w1 = Counter(s1.lower().split())
    w2 = Counter(s2.lower().split())
    intersection = sum((w1 & w2).values())
    denom = math.log(len(w1) + 1) + math.log(len(w2) + 1)
    if denom == 0:
        return 0.0
    return intersection / denom


def textrank(text, top_k=3, damping=0.85, iterations=50, epsilon=1e-4):
    sentences = sentence_split(text)
    n = len(sentences)
    if n <= top_k:
        return sentences

    sim = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if i != j:
                sim[i][j] = similarity(sentences[i], sentences[j])

    scores = [1.0] * n
    for _ in range(iterations):
        new_scores = [1 - damping] * n
        for i in range(n):
            total_out = sum(sim[i]) or 1e-9
            for j in range(n):
                if sim[i][j] > 0:
                    new_scores[j] += damping * sim[i][j] / total_out * scores[i]
        if max(abs(s - ns) for s, ns in zip(scores, new_scores)) < epsilon:
            scores = new_scores
            break
        scores = new_scores

    ranked = sorted(range(n), key=lambda k: scores[k], reverse=True)[:top_k]
    ranked.sort()
    return [sentences[i] for i in ranked]
```

There are two things worth a point name――کاربرد مشابهی با استفاده از لغت های عادی شده، این است که از متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن متن

### 步骤 2: استفاده از BART انجام انتزاعی

```python
from transformers import pipeline

summarizer = pipeline("summarization", model="facebook/bart-large-cnn")

article = """(long news article text)"""

summary = summarizer(article, max_length=120, min_length=60, do_sample=False)
print(summary[0]["summary_text"])
```

BART-بزرگ-CNN در CNN/DailyMail corpus 上 خوب تنظیم شده است.

### مرحله 3: ارزیابی ROUGE

```python
from rouge_score import rouge_scorer

scorer = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"], use_stemmer=True)
scores = scorer.score(reference_summary, generated_summary)
print({k: round(v.fmeasure, 3) for k, v in scores.items()})
```

始终使用 stemming──否则, "running" 和 "run" 会被算作不同词,ROUGE 会低估──

### ROUGE 之外(2026 ارزیابی خلاصه)

در دو دهه گذشته، ROUGE همیشه یک متریک خلاصه سازی غالب بوده است، اما در سال 2026 استفاده از آن به تنهایی کافی نیست.

- **BERTScore**(مثل بودن تعویض زمینه ای) در سال 2023 پیش و بعد به طور مداوم در اختیار گرفته شده است، در حال حاضر اکثر مقالات خلاصه شده 会与 ROUGE 一起报告――
- **BARTScore**ارزیابی 视为世代: بر اساس پیش از آموزش BART در یک منبع داده شده 时赋予概要的概率 来打分──
- **MoverScore**(در ورودی های زمینه بالا از فاصله حرکت کننده زمین) در سال 2025 در میان معیار های خلاصه سازی، اولین مقام را به دست آورد، زیرا آن را بهتر از قرمز به خوبی درک می کند.
- **FactCC**و**QA-based faithfulness**در سال های 2021-2023 سال بسیار معمول است.**G-Eval**替代(یک زنجیره پاسخ GPT-4، از طریق استدلال زنجیره ای به سمت پیوستگی، پیوستگی، روانی، ارتباط 打分)
- **G-Eval**و مانند LLM-قاضیان  روش در rubric  طراحی خوب زمانی که با قضاوت انسان حدود 80% یکسانی دارد.

توصیه های تولید: گزارش ROUGE-L برای مقایسه میراث، BERTScore برای تعادل معنوی، G-Eval برای همبستگی و واقعیت.

### مرحله 4: واقعیت

خلاصه های انتزاعی به راحتی توهم می شوند. توهم خلاصه های انتزاعی بسیار کم است، زیرا تولید از واژه های انتزاعی به صورت جداگانه گرفته شده است. اگر واژه های انتزاعی به زیر فرهنگ رفته باشند، یا اشتباهات ترتیب داده شده باشند، آنها هنوز هم ممکن است اشتباه باشد. این دلیل اصلی سیستم های تولید در محتوای سازگار با تعمیل هنوز روش های انتزاعی را ترجیح می دهند.

需要点名的幻觉 类型:

- **Entity swap。**منبع نوشته شده "جان اسمیت" خلاصه نوشته شده "جان براون"
- **Number drift。**منبع نوشته شده "25 هزار" خلاصه نوشته شده "25 میلیون"
- **Polarity flip。**منبع 写的是 " پیشنهاد را رد کرد. " خلاصه 写成 " پیشنهاد را پذیرفت. "
- **Fact invention。**منبع  هیچ اشاره ای به مدیرعامل ندارد  خلاصه گفت مدیرعامل تایید کرده است 

روش های ارزیابی موثر:

- **FactCC。**یک طبقه بندی کننده دوگانه، هدف آموزش عبارت اصلی و عبارت خلاصه  میان آن است.
- **QA-based factuality。**让QA مدل 提出答案在源中问题――如果总结 支持不同答案,则标记――
- **Entity-level F1。**مقایسه منبع با اجسام نامگذاری شده در میان خلاصه¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

对于任何面向用户和事实性 重要内容(خبرات、医学、法律、金融),抽取 是更安全的默认选择。抽象 需要加入在流程中事实性检查──

## استفاده

دسته ۲۰۲۶:

| Use case | Recommended |
|---------|-------------|
| News, 3-5 sentence summary, English | `facebook/bart-large-cnn` |
| Scientific papers | `google/pegasus-pubmed` or a tuned T5 |
| Multi-document, long-form | Any LLM with 32k+ context, prompted |
| Dialog summarization | `philschmid/bart-large-cnn-samsum` |
| Extractive, low hallucination risk by construction | TextRank or `sumy`'s LSA / LexRank |

در زمان محاسبه، LLM های طولانی مدت در سال 2026 معمولاً مدل های تخصصی را می توان شکست داد.

## 发布

保存为 `outputs/skill-summary-picker.md`:

```markdown
---
name: summary-picker
description: 选择 extractive 或 abstractive、指定 library、factuality check。
version: 1.0.0
phase: 5
lesson: 12
tags: [nlp, summarization]
---

给定一个任务（document type、compliance requirement、length、compute budget），输出：

1. Approach。Extractive 或 abstractive。用一句话解释原因。
2. Starting model / library。写出名称。`sumy.TextRankSummarizer`、`facebook/bart-large-cnn`、`google/pegasus-pubmed`，或一个 LLM prompt。
3. Evaluation plan。ROUGE-1、ROUGE-2、ROUGE-L（使用带 stemming 的 rouge-score）。如果是 abstractive，再加 factuality check。
4. 一个需要探查的 failure mode。Entity swap 是 abstractive news summarization 中最常见的问题；标记 source entities 未出现在 summary 中的 samples。

如果没有 factuality gate，则拒绝对 medical、legal、financial 或 regulated content 使用 abstractive summarization。将超过 model context window 的输入标记为需要 chunked map-reduce summarization（而不是简单 truncation）。
```

## تمرین

1. **Easy。**در 5 篇新闻文章上运行 TextRank. در 3 جمله برتر با خلاصه مرجع مقایسه کنید. در 5 篇新闻文章上运行 TextRank. در 3 جمله برتر با خلاصه مرجع مقایسه کنید. در 5 篇新闻文章上运行 TextRank. در 5 篇新闻文章上运行 TextRank. در 3 جمله برتر با خلاصه مرجع مقایسه کنید. در 5 篇新闻文章上运行 文章上将将将将将将上三句与参考摘要比较.
2. **Medium。**实现 واقعیت سطح نهاد: از منبع و خلاصه 中抽取命名 نهاد های ((spaCy) ، محاسبه منبع نهاد ها در خلاصه در بازپس گرفتن، و همچنین مجموعه نهاد ها در مقایسه با منبع دقت。 دقت بالا、 بازپس گرفتن پایین نشان دهنده ایمنی اما ساده؛ دقت پایین نشان دهنده هالوسین شده نهاد ها。
3. **Hard。**در 50 مقاله مقاله CNN/DailyMail 上比较 BART-Big-CNN با یک LLM ((Claude یا GPT-4) ―― گزارش ROUGE-L、واقعیت (((از طریق شرکت F1) و هزینه هر خلاصه¬¬¬ها را ثبت کنید

## 关键术语

| Term | 人们怎么说 | 实际含义 |
|------|------------|----------|
| Extractive | 选句子 | 从 source 中逐字返回句子。永不 hallucinate。 |
| Abstractive | 重写 | 在 source 条件下生成新文本。可能 hallucinate。 |
| ROUGE | Summary metric | system output 与 reference 之间的 N-gram / LCS overlap。 |
| TextRank | Graph-based extractive | sentence similarity graph 上的 PageRank。 |
| Factuality | 是否正确 | summary claims 是否由 source 支持。 |
| Hallucination | 编造内容 | summary 中 source 不支持的内容。 |

## 延伸阅读

- [Mihalcea and Tarau (2004). TextRank: Bringing Order into Texts](https://aclanthology.org/W04-3252/) استخراج 经典论文。
- [Lewis et al. (2019). BART: Denoising Sequence-to-Sequence Pre-training](https://arxiv.org/abs/1910.13461) BART 论文。
- [Zhang et al. (2019). PEGASUS: Pre-training with Extracted Gap-sentences](https://arxiv.org/abs/1912.08777) پیگاسوس و هدف جمله شکافی
- [Lin (2004). ROUGE: A Package for Automatic Evaluation of Summaries](https://aclanthology.org/W04-1013/) کاغذ قرمز
- [Maynez et al. (2020). On Faithfulness and Factuality in Abstractive Summarization](https://arxiv.org/abs/2005.00661) کاغذ واقعی منظره
