# قطعنامه مربوط به کوریفرنس

>  او به او زنگ زد. او جواب نداد. 医生在吃午饭.  三条引用,指向两个人,而且没有人被点名.

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 06 (NER), Phase 5 · 07 (POS & Parsing)
**Time:** ~60 分钟

## 问题
از یک مقاله 300 کلمه در مقاله استخراج هر ذکر اپل شرکت است.

قرارداد کورفرنس می تواند همه اش را به یک کلستر نشان دهد. این یک ترکیب بین NLP سطح بالا (NER) و وظایف زیر (I.E. Q.A. ، خلاصه سازی ، KG) است.

چرا در سال 2026 مهم است:

- خلاصه: مدیرعامل اعلام کرد... vs Tim Cook اعلام کرد...  خلاصه 应该说出 CEO 的名字──
- جواب سوال:  به کي زنگ زد؟  需要解析 她──
- استخراج اطلاعات: یک نمودار دانش 里同时有 PER1 تاسیس اپل 和 Jobs تاسیس اپل 作为不同条目,这是错的──
- چندین سند IE:合并多篇关于同一事件文章中的 ذکر,就是 مستند های متقاطع.

## 概念
![Coreference clustering: mentions → entities](../assets/coref.svg)

**The task.**输入: یک سند。输出:mention(span) از دسته بندی، هر دسته از آنها به سمت یک نهاد باشد。

**Mention types.**

- **Named entity.**تيم کوک
- **Nominal.** مدیرعامل   شرکت 
- **Pronominal.**اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم اونم
- **Appositive.**تيم کوک، مدیرعامل اپل،

**Architectures.**

1. **Rule-based (Hobbs, 1978).**基于语法树的代词解析,使用语法规则──很好的基线──在代词上意外地难以超越──
2. **Mention-pair classifier.**برای هر بار اشاره$(m_i, m_j)$، پیش بینی می کند که آیا آنها اصلی تر هستند.
3. **Mention-ranking.**برای هر ذکر،排序候选前 (含无前) 选择最高分──
4. **Span-based end-to-end (Lee et al., 2017).**ترانسفورماتور کدرها٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
5. **Generative (2024+).**یک LLM سریع: لیست هر اسم در این متن و پیشگام آن. 在简单案例上效果不错,但在长文档和少见引用上会吃力。

**The evaluation metrics.**وجود دارد پنج شاخص استاندارد ((MUC、B3、CEAF、BLANC、LEA) ، زیرا هیچ یک از شاخص های قابل به طور کامل برای ضبط خوشه بندی کیفیت وجود ندارد.

**Known hard cases.**

- توضیحات مشخصی: 指向数页前引入的实体──
- پلنگ آنافورا (( چرخ ها → 之前提到一辆车) 
- چین文、日文等语言中零 ана포라──
- کاتافورا ((نام استبدال 出现在 مرجع 之前):When **she**رفتم داخل، مری لبخند زد.


```figure
coref-links
```

## ساختش
### 步骤 1: کورفرنس عصبی پیش از آموزش (AllenNLP / spaCy- تجربی)

```python
import spacy
nlp = spacy.load("en_coreference_web_trf")   # experimental model
doc = nlp("Apple announced new products. The company said it would ship them soon.")
for cluster in doc._.coref_clusters:
    print(cluster, "->", [m.text for m in cluster])
```

در سند طولانی تر، شما نتیجه مشابهی خواهید داشت:
- کلستر اول: [آپل، شرکت، آن]
- گروه دوم: [پروژه های جدید، آنها]

### 步骤 2: حل کننده اسم استناد به قوانین (تدريس)

查看 `code/main.py`در میان تنها استفاده از stdlib:

1. 抽取 ذکر:نام نهاد ها (((大写 span) 、نام استناد ها ((قطعی جستجو) 、وصف های مشخص ((the X) ✿
2. برای هر اسم، به عنوان مثال، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک اسم، به عنوان یک عنصر، به عنوان یک عنصر، به عنوان یک عنصر، به عنوان یک عنصر، به عنوان یک عنصر، به عنوان یک شکل، به عنوان یک عنصر، به عنوان یک عنصر، به عنوان یک عنصر، به عنوان یک عنصر، به عنوان یک عنصر، به عنوان یک عنصر، به طور قابل توجه به عنوان یک مثال، به عنوان یک عنصر، به عنوان یک عنصر،
   - توافق جنسیت/عدد ((هوریستیک)
   - تازه ((越近越优)
   - نقش نحوی (→ موضوع اول)
3. 链接最高分前史──

این نمی تواند با مدل های عصبی رقابت کند اما فضای جستجو و همچنین مدل های انتهای تا انتهای را نشان می دهد که باید تصمیم گیری شود.

### مرحله 3: استفاده از LLM

```python
prompt = f"""Text: {text}

List every pronoun and noun phrase that refers to a person or company.
Cluster them by what they refer to. Output JSON:
[{{"entity": "Apple", "mentions": ["Apple", "the company", "it"]}}, ...]
"""
```

需要注意两种失败模式――第一,LLMs 会过度合并(把指向两个不同人的him和her合并)――第二,LLMs 会在长文档中漏掉提到――始终使用跨度抵消检查验――

### مرحله 4: ارزیابی

标准 conll-2012 اسکریپت 会计算 MUC、B3、CEAF-φ4,并报告平均值── برای ارزیابی داخلی,先在带标注的测试集 上做跨度级精度和回忆,再加入引用链接 F1──

## 陷
- **Singleton explosion.**برخی سیستم ها هر ذکر را به مجموعه خود گزارش می کنند.
- **Pronouns in long context.**超过2000 توکن سند 上性能会下降约15 F1――谨慎 piece――
- **Gender assumptions.**硬编码 جنسیت قوانین 会在非二进制参考,组织,动物 上失效;; استفاده از مدل های آموخته یا نمره خنثی
- **LLM drift on long docs.**单次 API 调用不可靠地对50+ 段落中的提到 聚类──使用滑窗+ merge──

## استفاده کن
سال 2026:

| Situation | Pick |
|-----------|------|
| English, single document | `en_coreference_web_trf` (spaCy-experimental) 或 AllenNLP neural coref |
| Multilingual | 在 OntoNotes 或 Multilingual CoNLL 上训练的 SpanBERT / XLM-R |
| Cross-document event coref | 专门的 end-to-end models（2025–26 SOTA） |
| Quick LLM baseline | 带 structured-output coref prompt 的 GPT-4o / Claude |
| Production dialog systems | Rule-based fallback + neural primary + critical slots 的 manual review |

2026 سال توان بر روی خط یکپارچه سازی:先运行 NER,再运行 coref,把 coref clusters 合并进 NER ادارات.

## تحویلش بده
保存为 `outputs/skill-coref-picker.md`:

```markdown
---
name: coref-picker
description: Pick a coreference approach, evaluation plan, and integration strategy.
version: 1.0.0
phase: 5
lesson: 24
tags: [nlp, coref, information-extraction]
---

Given a use case (single-doc / multi-doc, domain, language), output:

1. Approach. Rule-based / neural span-based / LLM-prompted / hybrid. One-sentence reason.
2. Model. Named checkpoint if neural.
3. Integration. Order of operations: tokenize → NER → coref → downstream task.
4. Evaluation. CoNLL F1 (MUC + B³ + CEAF-φ4 average) on held-out set + manual cluster review on 20 documents.

Refuse LLM-only coref for documents over 2,000 tokens without sliding-window merge. Refuse any pipeline that runs coref without a mention-level precision-recall report. Flag gender-heuristic systems deployed in demographically diverse text.
```

## تمرین
1. **Easy.**در`code/main.py`中对 5 个手写段落运行 قاعده مبتنی بر حل کننده―― با استفاده از حقیقت پایه  اندازه گیری دقت ذکر- لینک――
2. **Medium.**در یک مقاله خبری در مورد استفاده از مدل هسته عصبی پیش از آموزش... این دسته ها با یادداشت های دستی خود را مقایسه می کنند...
3. **Hard.**构建 یک لوله NER هسته ای بهبود یافته: اول NER، دوباره از طریق کلسترهای هسته ای 合并──衡量 100 篇文章上 نسبت به بهبود پوشش واحد تنها NER──

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Mention | 一个 reference | 一段指向某个 entity 的文本（name、pronoun、noun phrase）。 |
| Antecedent | “it” 指向什么 | 后续 mention 与之 corefer 的更早 mention。 |
| Cluster | entity 的 mentions | 全部指向同一个真实世界 entity 的 mention 集合。 |
| Anaphora | 后向 reference | 后续 mention 指向更早内容（“he” → “John”）。 |
| Cataphora | 前向 reference | 更早 mention 指向后续内容（“When he arrived, John...”）。 |
| Bridging | 隐式 reference | “I bought a car. The wheels were bad.”（那辆 car 的 wheels。） |
| CoNLL F1 | leaderboard 上的数字 | MUC、B³、CEAF-φ4 F1 scores 的平均值。 |

## 延伸阅读
- [Jurafsky & Martin, SLP3 Ch. 26 — Coreference Resolution and Entity Linking](https://web.stanford.edu/~jurafsky/slp3/26.pdf) 经典教材章节。
- [Lee et al. (2017). End-to-end Neural Coreference Resolution](https://arxiv.org/abs/1707.07045) 基于 span 的端到端──
- [Joshi et al. (2020). SpanBERT](https://arxiv.org/abs/1907.10529) 改进 کورف 
- [Pradhan et al. (2012). CoNLL-2012 Shared Task](https://aclanthology.org/W12-4501/) معیارها
- [Hobbs (1978). Resolving Pronoun References](https://www.sciencedirect.com/science/article/pii/0024384178900064) روش های کلاسیک مبتنی بر قوانین
