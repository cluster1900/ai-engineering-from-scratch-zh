# ارزیابی طولانی مدت  NIAH, RULER, LongBench, MRCR

> جیمنی 3 پرو 宣称拥有10M توکن های زمینه ای. در 1M توکن ها 下,8 سوزن MRCR 降至 26.3%──宣称 ≠可用── ارزیابی طولانی مدت خواهد گفت شما در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال است.

**类型：**学习
**语言：**پایتون، تایپ اسکریپت
**先修要求：**مرحله 5 · 13(رسال پاسخ دادن)
**时间：**حدود 60 دقیقه

## 问题

شما یک قرارداد 200 صفحه ای دارید. مدل ادعا می کند که یک میلیون توکن وجود دارد. شما یک قرارداد را وارد می کنید و می پرسید:  پایان نامه چیست؟ مدل پاسخ داده است، اما بر اساس پاسخ صفحه، زیرا پایان نامه در عمق 120 هزار توکن قرار دارد، بیش از موقعیت مورد توجه مدل است.

این شکاف ظرفیت و زمینه در سال 2026 است.

- **Retrieval（haystack 中的 single needle）：**در مدل های مرز بالا تا حداکثر ارزش اعلامی به کمال نزدیک می شود.
- **Multi-hop / aggregation：**بیشتر مدل ها در حدود 128K  بعد به شدت کاهش یافته است.
- **对分散 facts 的 reasoning：**اولین شکست مهم

ارزیابی طولانی مدت در زمینه  اندازه گیری این ابعاد.

## 概念

![NIAH baseline, RULER multi-task, LongBench holistic](../assets/long-context-eval.svg)

**Needle-in-a-Haystack（NIAH，2023）。**به عنوان یک واقعیت (( کلمه جادویی آنناس است) در موقعیت طولانی قرار دهید 中可控深度位置──让模型 找回它──扫描深度 ×长度──它是最初的长文本基准──边界模型 现在已经在这个任务上和;它是必要的但不充分的基线──

**RULER（Nvidia，2024）。**覆盖 4 个类别的 13 种任务类型: بازیابی(یک / چند کلید / چند ارزش) ]] چند هپ ردیابی(متغیر ردیابی) ]] جمع آوری (→ فرکانس کلیه) ]] QA―طول زمینه قابل تنظیم(4K تا 128K+) ]]

**LongBench v2（2024）。**503 راه سوالات چند گزینه,8k-2M زمینه های کلمه,六个任务类别:QA یک مستند、QA چند مستند、طول یادگیری در زمینه、دالوگ طولانی、کد ریپو、طول داده های ساختاری──این برای استفاده در دنیای واقعی است معیار درجه تولید رفتار در زمینه طولانی──

**MRCR（Multi-Round Coreference Resolution）。**مدل نمایشگرهای متعدد در مقیاس بزرگ٬ شامل 8 سوزن٬ 24 سوزن٬ 100 سوزن 变体٬ نمايش در توجه 退化前能同时处理多少事实٬

**NoLiMa。**نژد غیرکالیکی──نژد با سوال 没有字面重叠;استفاده 需要一步语义 استدلال──比 NIAH 更难──

**HELMET。**拼接许多文件,并从任意一个中提问――测试 انتخابی توجه――

**BABILong。**به عنوان یک زنجیره استدلال بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک های خیش بیابین استاک

###  واقعا باید گزارش چی

- **Advertised context window。**规格表上的数字──
- **Effective retrieval length。**NIAH در یک 值 پایین از طریق  مثلا 90٪
- **Effective reasoning length。**چند رکاب یا جمع بندی در 該值下通过
- **Degradation curve。**دقت در مقابل طول زمینه، بر اساس نوع نقشه برداری

شما نیاز به دو عدد دارید: بازیافت موثر و استدلال موثر. معمولا استدلال موثر 25-50 درصد از پنجره است.


```figure
gx-niah-decay
```

## ساختش

### مرحله 1: برای حوزه خود خود تعریف NIAH

见 `code/main.py`✿: ✿:

```python
def build_haystack(filler_text, needle, depth_ratio, total_tokens):
    if not (0.0 <= depth_ratio <= 1.0):
        raise ValueError(f"depth_ratio must be in [0, 1], got {depth_ratio}")
    if total_tokens <= 0:
        raise ValueError(f"total_tokens must be positive, got {total_tokens}")

    filler_tokens = tokenize(filler_text)
    needle_tokens = tokenize(needle)
    if not filler_tokens:
        raise ValueError("filler_text produced no tokens")

    # Repeat filler until long enough to fill the haystack body.
    body_len = max(total_tokens - len(needle_tokens), 0)
    while len(filler_tokens) < body_len:
        filler_tokens = filler_tokens + filler_tokens
    filler_tokens = filler_tokens[:body_len]

    insert_at = min(int(body_len * depth_ratio), body_len)
    haystack = filler_tokens[:insert_at] + needle_tokens + filler_tokens[insert_at:]
    return " ".join(haystack)


def score_niah(model, haystack, question, expected):
    answer = model.complete(f"Context: {haystack}\nQ: {question}\nA:", max_tokens=50)
    return 1 if expected.lower() in answer.lower() else 0
```

扫描 `depth_ratio`∈ {0, 0.25, 0.5, 0.75, 1.0} × `total_tokens`∈ {1k, 4k, 16k, 64k}── نقشه گرما طراحی کنید──这是目标模型的NIAH کارت──

### مرحله دوم: چند سوزن 变体

```python
def build_multi_needle(filler, needles, total_tokens):
    depths = [0.1, 0.4, 0.7]
    chunks = [filler[:int(total_tokens * 0.1)]]
    for depth, needle in zip(depths, needles):
        chunks.append(needle)
        next_chunk = filler[int(total_tokens * depth): int(total_tokens * (depth + 0.3))]
        chunks.append(next_chunk)
    return " ".join(chunks)
```

مثل این سه کلمه جادویی چیست؟ این سوال نیاز به یافتن تمام سه تا دارد.

### مرحله 3: ردیابی متغیر چند hop (طریقه RULER)

```python
haystack = """X1 = 42. ... (filler) ... X2 = X1 + 10. ... (filler) ... X3 = X2 * 2."""
question = "What is X3?"
```

答案 نیاز به串联三次赋值――حدود مدل ها در 128k، دقت این 经常会 به 50-70% کاهش یابد―

### مرحله 4: در دسته شما بالا راه اندازی LongBench v2

```python
from datasets import load_dataset
longbench = load_dataset("THUDM/LongBench-v2")

def eval_model_on_longbench(model, subset="single-doc-qa"):
    tasks = [x for x in longbench["test"] if x["task"] == subset]
    correct = 0
    for x in tasks:
        answer = model.complete(x["context"] + "\n\nQ: " + x["question"], max_tokens=20)
        if normalize(answer) == normalize(x["answer"]):
            correct += 1
    return correct / len(tasks)
```

按类别报告准确性── امتیازات مجموعی                                                                                                                                                                                                                                                         

## 陷

- **仅 NIAH evaluation。**در توکن های 1M 下通过 NIAH,并不能说明多跳表现──始终运行 RULER 或自定义多跳测──
- **Uniform depth sampling。**很多实现只测试深度=0.5──测试深度=0、0.25、0.5、0.75、1.0,失落 در وسط效应是真实存在的──
- **与 filler 的 lexical overlap。**اگر سوزن با پرکننده اشتراک گذاری کلمات کلیدی، بازیافت خواهد شد بسیار ساده شده.
- **忽略 latency。**پر کردن پیام های 1M-token نیاز به 30-120 ثانیه دارد.
- **Vendor-self-reported numbers。**OpenAI、گوگل、انترپک شهر ها نمرات خود را منتشر می کنند٬ همیشه در مورد استفاده شما بالا به طور مستقل اجرا می شوند٬

## استفاده کن

سال 2026:

| 场景 | Benchmark |
|-----------|-----------|
| 快速 sanity check | 3 个 depths × 3 个 lengths 的自定义 NIAH |
| 生产级 model selection | 目标 length 下的 RULER（13 tasks） |
| 真实世界 QA quality | LongBench v2 single-doc-QA subset |
| Multi-hop reasoning | BABILong 或自定义 variable-tracing |
| Conversational / dialogue | 目标 length 下的 MRCR 8-needle |
| Model upgrade regression | 固定的内部 NIAH + RULER harness，在每个新 model 上运行 |

 生产环境经验法则: در طول هدف تکمیل NIAH + 1 个 استدلال وظیفه 之前,永远不要信任文本窗口──

## تحویلش بده

保存为 `outputs/skill-long-context-eval.md`:

```markdown
---
name: long-context-eval
description: Design a long-context evaluation battery for a given model and use case.
version: 1.0.0
phase: 5
lesson: 28
tags: [nlp, long-context, evaluation]
---

Given a target model, target context length, and use case, output:

1. Tests. NIAH depth × length grid; RULER multi-hop; custom domain task.
2. Sampling. Depths 0, 0.25, 0.5, 0.75, 1.0 at each length.
3. Metrics. Retrieval pass rate; reasoning pass rate; time-to-first-token; cost-per-query.
4. Cutoff. Effective retrieval length (90% pass) and effective reasoning length (70% pass). Report both.
5. Regression. Fixed harness, rerun on every model upgrade, surface deltas.

Refuse to trust a context window from the model card alone. Refuse NIAH-only evaluation for any multi-hop workload. Refuse vendor self-reported long-context scores as independent evidence.
```

## تمرین

1. **Easy。**构建一个3 个深度(0.25、0.5、0.75) × 3 个长度(1k、4k、16k) NIAH──在任意模型上运行──将通过率 绘制成3×3热图──
2. **Medium。**添加一个3针变体――测量每长 下是否能找到回全部3个――与同一长度的单针通过率对比――
3. **Hard。**构构建一个变量追踪任务(X1 → X2 → X3,3 hops),Embedding 64k filler 中──测量 3 个边界模型的精度──报告每个模型的有效推理长度──

## 关键术语

| 术语 | 人们的说法 | 实际含义 |
|------|-----------------|-----------------------|
| NIAH | Needle in haystack | 在 filler 中植入一个 fact，让 model 找回它。 |
| RULER | 加强版 NIAH | 覆盖 retrieval / multi-hop / aggregation / QA 的 13 种任务类型。 |
| Effective context | 真实容量 | accuracy 仍高于阈值的长度。 |
| Lost in the middle | Depth bias | Models 对长输入中间部分的内容关注不足。 |
| Multi-needle | 一次多个 facts | 多个植入项；测试 Attention 的同时处理能力，而不只是 retrieval。 |
| MRCR | Multi-round coref | 8、24 或 100-needle coreference；暴露 Attention 饱和。 |
| NoLiMa | Non-lexical needle | Needle 和 query 没有字面 tokens 重叠；需要 reasoning。 |

## 延伸阅读

- [Kamradt (2023). Needle in a Haystack analysis](https://github.com/gkamradt/LLMTest_NeedleInAHaystack) 原始 NIAH repo。
- [Hsieh et al. (2024). RULER: What's the Real Context Size of Your Long-Context LMs?](https://arxiv.org/abs/2404.06654) معیار چند وظیفه ای
- [Bai et al. (2024). LongBench v2](https://arxiv.org/abs/2412.15204) واقعا دنیا در طول زمینه ارزیابی
- [Modarressi et al. (2024). NoLiMa: Non-lexical needles](https://arxiv.org/abs/2404.06666) بيشتر سخته
- [Kuratov et al. (2024). BABILong](https://arxiv.org/abs/2406.10149) استدلال در چمن
- [Liu et al. (2024). Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) تعصب عمق 论文。
