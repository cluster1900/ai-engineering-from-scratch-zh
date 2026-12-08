# زبان های طبیعی

> "t entails h" به معنای این است که فرد در خواندن t 后会得出 h 为真结论――NLI 是 پیش بینی شامل شدن / تضاد / وظیفه خنثی―― ظاهرا خشک است، اما در تولید نقش کلیدی دارد――

**类型：**学习
**语言：**پایتون، تایپ اسکریپت
**先修：**مرحله 5 · 05 (تحليل احساسات) ، مرحله 5 · 13 (جواب دادن به سوال)
**时间：**~ 60 دقیقه

## 问题

شما يه خلاصه ساختيد... يه خلاصه ساختيد... چطور ميدوني اين خلاصه هلوسينيشن نداره؟

شما یک چت روت ساختید. جوابش "بله" بود.

شما نیاز به موضوع به عنوان 10 هزار مقاله خبری دارید؟ شما هیچ برچسب آموزشی ندارید؟

این سه مسئله را می توان به نتیجه گیری زبان طبیعی اختصاص داد.`t`و یک فرضیه`h`،`h`از طرف`t`در این باره بحث می شود؟

- **Hallucination check:** `t`= سند منبع،`h`= ادعای خلاصه¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- **Grounded QA:** `t`= عبور بازیافت شده`h`= پاسخ تولید شده¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- **Zero-shot classification:** `t`= سند`h`= برچسب لفظی ("این در مورد ورزش است")。تضمين = برچسب پیش بینی شده。

یک وظیفه، سه کاربرد تولید است. به همین دلیل هر چارچوب ارزیابی RAG در طبقه پایین با یک مدل NLI همراه است.

## 概念

![NLI: three-way classification, premise vs hypothesis](../assets/nli.svg)

**三个 labels。**

- **Entailment.** `t`→ `h`" گربه روی فرش است " یعنی " گربه ای وجود دارد "
- **Contradiction.** `t`→`h`" گربه روی فرش است " متناقض با " گربه ای نیست "
- **Neutral.**دو طرفه نمیتونن حدس بزنند: گربه روی فرش است یا گربه گرسنه؟

**不是逻辑 entailment。**این عبارت عبارت از عبارت "جان سگ خود را راه انداخت" در این عبارت عبارت است، اما یک عبارت از عبارت "جان سگ دارد" در این عبارت تنها در مورد شما می باشد.

**Datasets。**

- **SNLI**(2015) ◊570k 人工标注 زوج,以 تصویر زیرنویس 作为前提──领域较窄──
- **MultiNLI**(2017)──跨 10 个类的 433k زوجها──2026 سال的标准培训 korpusu──
- **ANLI**(2019) ――NLI های مخالف٬ انسان های به ویژه برای ضرب مدل های موجود نوشته شده است٬٬
- **DocNLI, ConTRoL**(202021) ・ پیش فرض های طول مستند。测试 چند رک و نتیجه گیری طولانی مدت。

**架构。**يه ترانسفورماتور کدر شده`[CLS] premise [SEP] hypothesis [SEP]``[CLS]`نمایش 输入到3way softmax──在 MNLI 上训练,在持久的基准上评估,在在分发对上获得90%+ دقت──

**通过 NLI 做 zero-shot。**给定一个文件 和候选标签,把每个标签 转成一个假设("این متن در مورد ورزش است")`zero-shot-classification`دستگاه پشت خط لوله


```figure
nli-router
```

## ساختش

### 步骤 1: 运行 یک مدل NLI پیش از آموزش

```python
from transformers import pipeline

nli = pipeline("text-classification",
               model="facebook/bart-large-mnli",
               top_k=None)  # return all labels; replaces deprecated return_all_scores=True

premise = "The cat is sleeping on the couch."
hypothesis = "There is a cat in the room."

result = nli({"text": premise, "text_pair": hypothesis})[0]
print(result)
# [{'label': 'entailment', 'score': 0.97},
#  {'label': 'neutral', 'score': 0.02},
#  {'label': 'contradiction', 'score': 0.01}]
```

برای تولید درجه NLI،`facebook/bart-large-mnli`و`microsoft/deberta-v3-large-mnli`در این باره میگم:

### 步骤 2: طبقه بندی صفر

```python
zs = pipeline("zero-shot-classification", model="facebook/bart-large-mnli")

text = "The stock market rallied after the central bank cut interest rates."
labels = ["finance", "sports", "politics", "technology"]

result = zs(text, candidate_labels=labels)
print(result)
# {'labels': ['finance', 'politics', 'technology', 'sports'],
#  'scores': [0.92, 0.05, 0.02, 0.01]}
```

默认 قالب 是 "این مثال در مورد {تابل}."―可用 `hypothesis_template`خود تعریف. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

### مرحله 3: بررسی وفاداری RAG

```python
def is_faithful(answer, context, threshold=0.5):
    result = nli({"text": context, "text_pair": answer})[0]
    entail = next(s for s in result if s["label"] == "entailment")
    return entail["score"] > threshold
```

این در قلب وفاداری RAGAS است. پاسخ تولید شده را به ادعاهای اتمی تقسیم می کند. هر ادعایی نسبت به زمینه های باز یافت شده نسبت به نسبت گزارش شده است.

### 步骤 4: 手写 NLI طبقه بندی کننده (概念版)

查看 `code/main.py`中 فقط با استفاده از اس تی دی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی بی`{entail, contradict, neutral}`... اون بالا

## 陷

- **Hypothesis-only shortcuts.**مدل ها فقط فرضیه را می بینند که می تواند در SNLI با حدود 60٪ از نرخ دقت پیش بینی برچسب، چون "نه""",هیچ کس""",هیچ وقت" با تضاد مرتبط است.
- **Lexical overlap heuristic.**هر فرعی که در آن قرار دارد می تواند از SNLI عبور کند، اما می تواند در HANS/ANLI 上失败 باشد.
- **Document-length degradation.**مدل های NLI یک جمله در مکان های طولانی مستند 上会下降 20+ F1。长上下文应使用 DocNLI-تدرب مدل。
- **Zero-shot template sensitivity.**"این مثال در مورد {تعارف}"、"{تعارف}"、"تعارف {تعارف}" 之间可能导致 دقت 波动 10+ نقاط。需要调优模板。
- **Domain mismatch.**MNLI در آموزش عمومی انگلیسی. قانون, پزشکی و علوم در زمینه های مورد نیاز مدل های تخصصی NLI است.

## استفاده کن

دسته ۲۰۲۶:

| Use case | Model |
|---------|-------|
| 通用 NLI | `microsoft/deberta-v3-large-mnli` |
| 快速 / edge | `cross-encoder/nli-deberta-v3-base` |
| Zero-shot classification（轻量） | `facebook/bart-large-mnli` |
| Document-level NLI | `MoritzLaurer/DeBERTa-v3-large-mnli-fever-anli-ling-wanli` |
| Multilingual | `MoritzLaurer/multilingual-MiniLMv2-L6-mnli-xnli` |
| RAG 中的 hallucination detection | RAGAS / DeepEval 内部的 NLI layer |

مدل متا سال 2026: NLI is textbook understanding of万能──只要 شما نیاز به قضاوت A آیا حمایت از B یا A آیا با B متناقض است  قبل از شروع تماس LLM دیگر ، اول به NLI

## تحویلش بده

保存为 `outputs/skill-nli-picker.md`:

```markdown
---
name: nli-picker
description: Pick an NLI model, label template, and evaluation setup for a classification / faithfulness / zero-shot task.
version: 1.0.0
phase: 5
lesson: 21
tags: [nlp, nli, zero-shot]
---

Given a use case (faithfulness check, zero-shot classification, document-level inference), output:

1. Model. Named NLI checkpoint. Reason tied to domain, length, language.
2. Template (if zero-shot). Verbalization pattern. Example.
3. Threshold. Entailment cutoff for the decision rule. Reason based on calibration.
4. Evaluation. Accuracy on held-out labeled set, hypothesis-only baseline, adversarial subset.

Refuse to ship zero-shot classification without a 100-example labeled sanity check. Refuse to use a sentence-level NLI model on document-length premises. Flag any claim that NLI solves hallucination — it reduces it; it does not eliminate it.
```

## تمرین

1. **Easy.**در 20 个手写的 (پیش فرض، فرضیه، برچسب)`facebook/bart-large-mnli`,覆盖所有三类──测量精度──加入对抗性的 "بعد از ترتیب" تله های ((("من کیک نخوردم" مقابل "من کیک خوردم") ، ببینید آیا این کار نخواهد کرد٬
2. **Medium.**در 100 条 AG اخبار عنوان بالا مقایسه صفر شوت قالب `"This text is about {label}"``"The topic is {label}"`و`"{label}"`❖ گزارش دقت سوئیچ
3. **Hard.**构建一个RAG وفاداری چک:atomic-claim decomposition + هر ادعا انجام NLI──在 50 个带金背景的RAG-生成答案上评估──测量对人工标签的错正和错负率──

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| NLI | Natural Language Inference | premise-hypothesis 关系的 3-way classification。 |
| RTE | Recognizing Textual Entailment | NLI 的旧名称；同一任务。 |
| Entailment | "t implies h" | 给定 t，典型读者会得出 h 为真的结论。 |
| Contradiction | "t rules out h" | 给定 t，典型读者会得出 h 为假的结论。 |
| Neutral | "undecided" | 从 t 到 h 双向都无法推断。 |
| Zero-shot classification | NLI as classifier | 把 labels verbalize 成 hypotheses，选择最大 entailment。 |
| Faithfulness | 答案是否有支持？ | 在（retrieved context, generated answer）上做 NLI。 |

## 延伸阅读
- [Bowman et al. (2015). A large annotated corpus for learning natural language inference](https://arxiv.org/abs/1508.05326) SNLI。
- [Williams, Nangia, Bowman (2017). A Broad-Coverage Challenge Corpus for Sentence Understanding through Inference](https://arxiv.org/abs/1704.05426) چندگانه
- [Nie et al. (2019). Adversarial NLI](https://arxiv.org/abs/1910.14599) شاخص آنلی
- [Yin, Hay, Roth (2019). Benchmarking Zero-shot Text Classification](https://arxiv.org/abs/1909.00161) NLI- به عنوان طبقه بندی کننده
- [He et al. (2021). DeBERTa: Decoding-enhanced BERT with Disentangled Attention](https://arxiv.org/abs/2006.03654)                                                                                                                                                                                                                                                              
