# 实体链接与消歧

> NER 找到了 "پاریس"٬ نهاد مرتبط باید تصمیم بگیرد:پاریس، فرانسه؟پاریس هیلتون؟پاریس، تگزاس؟پاریس ((پرنس تروجان)) ؟ اگر ارتباط نباشد، گراف دانش شما هنوز هم مبهم است٬

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 06 (NER), Phase 5 · 24 (Coreference Resolution)
**Time:** ~60 分钟

## 问题

"جوردن" به عنوان شخصي قرار داد. خيلي خوب بود. ولي اون "جوردن" چيست؟

- مایکل جردن؟
- مایکل بی جردن؟
- مایکل آی جردن ((برکلی ML پروفیسر  بله، این جور مخلوط در مقالات ML 里真的存在) ؟
- اردن ((国家)) ؟
- اردن ((اسم اول عبراني)) ؟

پیوند نهاد (EL) 会把每个提到解析到知识库 中中唯一条目:ویکی پدیا, وکیپیڈیا, DBpedia, یا دامنه KB.

1. **Candidate generation。**به "اردن" ، کدام نوشته های KB ممکن است؟
2. **Disambiguation。**به عنوان مثال، کدام کاندید درست است؟

دو مرحله می تواند یاد گرفته شود. دو مرحله دارای معیار است.

## 概念

![Entity linking pipeline: mention → candidates → disambiguated entity](../assets/entity-linking.svg)

**Candidate generation。**给定 ذکر سطح فرم (("اردن")),在 مستعار شاخص 中查找候选人──维基百科 مستعار فرهنگ لغات 覆盖大多数名称实体:"JFK" → جان F. کندی、Jacqueline Kennedy、JFK فرودگاه、JFK(فلم)──典型 index 会为每个提名 返回 10-30 个候选人──

**Disambiguation：三种方法。**

1. **Prior + context (Milne & Witten, 2008)。** `P(entity | mention) × context-similarity(entity, text)`✿ تاثیر خوب٬ سرعت سریع٬ نیازی به تمرین نیست٬
2. **Embedding-based (ESS / REL / Blink)。**ذکر کد + زمینه٬Encode هر نامزد٬ توصیف٬ انتخاب cosine 最大的٬2020-2024 سال的默认方法٬
3. **Generative (GENRE, 2021; LLM-based, 2023+)。**逐 Token decode entity's canonical name── محدود به یک نام معتبر موجودی است، بنابراین输出保证是有效 KB id──

**End-to-end vs pipeline。**مدل های مدرن (ELQ、BLINK、ExtEnD、GENRE) در یک بار در حال اجرا در NER + نسل کاندید + عدم تشبیہات。 سیستم های لوله کشی در تولید هنوز غالب هستند، زیرا می توانید اجزای را جایگزین کنید。

### دو شاخص

- **Mention recall (candidate gen)。**در میان، درست است. تعداد نامزد های موجود در لیست نامزدها.
- **Disambiguation accuracy / F1。**به نامزدها که درست هستن، اولين نفر هم درست هستن

始终同时报告两者──一个在80%候选人回忆 上有99%歧义的系统,本质上是80%管道──


```figure
gx-entity-linking
```

## ساختش

### 步骤 1: از ویکی پدیا هدایت مجدد 构建 alias index

```python
alias_to_entities = {
    "jordan": ["Q41421 (Michael Jordan)", "Q810 (Jordan, country)", "Q254110 (Michael B. Jordan)"],
    "paris":  ["Q90 (Paris, France)", "Q663094 (Paris, Texas)", "Q55411 (Paris Hilton)"],
    "apple":  ["Q312 (Apple Inc.)", "Q89 (apple, fruit)"],
}
```

داده های ویکی پدیا: حدود 18 میلیون جفت (جفت، نهاد) ⋅ از Wikidata dumps 下载──存为 انڈیکس معکوس──

### 步骤 2: عدم تشبیهه بر اساس زمینه

```python
def disambiguate(mention, context, alias_index, entity_desc):
    candidates = alias_index.get(mention.lower(), [])
    if not candidates:
        return None, 0.0
    context_words = set(tokenize(context))
    best, best_score = None, -1
    for entity_id in candidates:
        desc_words = set(tokenize(entity_desc[entity_id]))
        union = len(context_words | desc_words)
        score = len(context_words & desc_words) / union if union else 0.0
        if score > best_score:
            best, best_score = entity_id, score
    return best, best_score
```

جکارد همپوشن یک اسباب بازی است. با استفاده از ادغام ها.`code/main.py`مرحله 2 ():

### 步骤 3:بنیاد به اندروید

```python
from sentence_transformers import SentenceTransformer
encoder = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

def embed_mention(text, mention_span):
    start, end = mention_span
    marked = f"{text[:start]} [MENTION] {text[start:end]} [/MENTION] {text[end:]}"
    return encoder.encode([marked], normalize_embeddings=True)[0]

def embed_entity(entity_id, description):
    return encoder.encode([f"{entity_id}: {description}"], normalize_embeddings=True)[0]
```

در زمان شاخص، برای هر موجود KB گنجانده یک بار. در زمان جستجو، برای ذکر + گنجانده زمینه یک بار. برای مجموعه کاندیداها انجام نقطه محصول، انتخاب حداکثر ارزش.

### 步骤 4: ادغام ادغام

GENRE 会逐字符解码实体的维基百科标题──限制解码──见课 20) 确保只能输出有效标题──它与 KB پشتیبانی شده TRie 紧密集成──现代后继是 REL-GEN,以及带结构化输出的 LLM-prompted EL──

```python
prompt = f"""Text: {text}
Mention: {mention}
List the best Wikipedia title for this mention.
Respond with JSON: {{"title": "..."}}"""
```

结合 فهرست سفید `choice`، این آسان ترین خط لوله ایل در سال 2026 است.

### مرحله 5: ارزیابی بالا AIDA-CoNLL

AIDA-CoNLL یک استاندارد است که بر اساس معیار EL مشخص می شود: 1,393篇 مقالات رویترز٬ 34k ذکر٬ شرکت های ویکی پدیا٬ گزارش در KB دقت`P@1`) و نرخ تشخیص NIL خارج از KB。

## 陷

- **NIL handling。**برخی از ذکر شده ها در KB در میان وجود دارد.
- **Mention boundary errors。**上游 NER 漏掉部分 spans (("بانک آمریکا" فقط به عنوان "بانک")
- **Popularity bias。**سیستم های آموزش دیده، فرایندی ها را بیش از حد پیش بینی می کنند.
- **Cross-lingual EL。**把中文文本中的 ذکر ها 映射到英语维基百科实体──需要多语言编码或翻译步骤──
- **KB staleness。**شرکت جدید، رویداد جدید، شخصیت جدید در سال گذشته در ویکی پدیا نبود.

## استفاده کن

سال 2026:

| Situation | Pick |
|-----------|------|
| 通用 English + Wikipedia | BLINK or REL |
| Cross-lingual, KB = Wikipedia | mGENRE |
| LLM-friendly, 少量 mentions/day | Prompt Claude/GPT-4 with candidate list + constrained JSON |
| Domain-specific KB（medical, legal） | Custom BERT with KB-aware retrieval + fine-tune on domain AIDA-style set |
| 极低 latency | Exact-match prior only (Milne-Witten baseline) |
| Research SOTA | GENRE / ExtEnD / generative LLM-EL |

2026 سال قابل دسترسی به خط تولید:NER → coref → برای هر ذکر انجام EL → خواهد کرد کلستر ها  پیچید به هر کلستر یک نهاد کانونیک。输出:document در هر نهاد یک KB id، نه هر ذکر یک。

## تحویلش بده
保存为 `outputs/skill-entity-linker.md`:

```markdown
---
name: entity-linker
description: Design an entity linking pipeline — KB, candidate generator, disambiguator, evaluation.
version: 1.0.0
phase: 5
lesson: 25
tags: [nlp, entity-linking, knowledge-graph]
---

Given a use case (domain KB, language, volume, latency budget), output:

1. Knowledge base. Wikidata / Wikipedia / custom KB. Version date. Refresh cadence.
2. Candidate generator. Alias-index, embedding, or hybrid. Target mention recall @ K.
3. Disambiguator. Prior + context, embedding-based, generative, or LLM-prompted.
4. NIL strategy. Threshold on top score, classifier, or explicit NIL candidate.
5. Evaluation. Mention recall @ 30, top-1 accuracy, NIL-detection F1 on held-out set.

Refuse any EL pipeline without a mention-recall baseline (you cannot evaluate a disambiguator without knowing candidate gen surfaced the right entity). Refuse any pipeline using LLM-prompted EL without constrained output to valid KB ids. Flag systems where popularity bias affects minority entities (e.g. name-clashes) without domain fine-tuning.
```

## تمرین

1. **Easy。**در`code/main.py`در میان، بر اساس 10 ذکر مبهم (پاریس، اردن، اپل) تحقق قبل از + متن مبهم کننده.
2. **Medium。**استفاده از ترانسفورماتور جملات کد 50 ذکر مبهمها است.
3. **Hard。**构建 یک دامنه 1k-entity KB ((مثلاً کارکنان شرکت شما + محصولات) 实现端到端 NER + EL──在 100 条 条 句子 上测量精度 和召回──

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Entity linking (EL) | Link 到 Wikipedia | 将 mention 映射到唯一 KB entry。 |
| Candidate generation | 它可能是谁？ | 为 mention 返回一个 plausible KB entries 的 shortlist。 |
| Disambiguation | 选对的那个 | 使用 context 为 candidates 打分，选择 winner。 |
| Alias index | Lookup table | 从 surface form → candidate entities 的映射。 |
| NIL | 不在 KB 中 | 明确预测没有匹配的 KB entry。 |
| KB | Knowledge base | Wikidata、Wikipedia、DBpedia，或你的 domain KB。 |
| AIDA-CoNLL | Benchmark | 带 gold entity links 的 1,393 篇 Reuters articles。 |

## 延伸阅读
- [Milne, Witten (2008). Learning to Link with Wikipedia](https://www.cs.waikato.ac.nz/~ihw/papers/08-DM-IHW-LearningToLinkWithWikipedia.pdf) پیش از این + زمینه 方法。
- [Wu et al. (2020). Zero-shot Entity Linking with Dense Entity Retrieval (BLINK)](https://arxiv.org/abs/1911.03814) 基于 ایمبیدن 的主力方法。
- [De Cao et al. (2021). Autoregressive Entity Retrieval (GENRE)](https://arxiv.org/abs/2010.00904) 带 محدود کردن کدگذاری تولید کننده EL。
- [Hoffart et al. (2011). Robust Disambiguation of Named Entities in Text (AIDA)](https://www.aclweb.org/anthology/D11-1072.pdf) معیار 论文。
- [REL: An Entity Linker Standing on the Shoulders of Giants (2020)](https://arxiv.org/abs/2006.01969)                                                                                                                                                                                                                                                              
