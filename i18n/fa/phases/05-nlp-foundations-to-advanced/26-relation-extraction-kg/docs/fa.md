# رابطه استخراج و نمودار دانش 构建

> NER 找到了实体――حائز مرتبط 定了它们―― استخراج رابطه 找到边间它们――علم نمودار 是节点、边和其来源的总和――

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 06 (NER), Phase 5 · 25 (Entity Linking)
**Time:** ~60 分钟

## 问题

分析师读到:"تيم کوک در سال 2011 به مدیرعامل اپل تبدیل شد". چهار واقعیت:

- `(Tim Cook, role, CEO)`
- `(Tim Cook, employer, Apple)`
- `(Tim Cook, start_date, 2011)`
- `(Apple, type, Organization)`

رابطه استخراج (RE) 将自由文本转成结构化三倍 `(subject, relation, object)` بعد از جمع آوری مواد، شما یک گراف دانش دارید دوباره جمع آوری و پرسیدن، شما یک پایه ی استدلال را برای استفاده از RAG، تجزیه و تحلیل یا بررسی مقررات دارید

سوال سال 2026: LLM ها به طور بسیار فعال رابطه را جذب می کنند. بسیار مثبت هستند. آنها به توهم می رسند.

## 概念

![Text → triples → knowledge graph](../assets/relation-extraction.svg)

**Triple 形式。** `(subject_entity, relation_type, object_entity)` روابط از نظر اونولوژی  خصوصیات ویکی داده  FIBO  UMLS) یا مجموعه باز  OpenIE 风格, هرچیزی که می تواند باشد)

**三种抽取方法。**

1. **Rule / pattern-based。**الگوهای Hearst:"X مثل Y" → `(Y, isA, X)`✿ 再加手写regex✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿
2. **Supervised classifier。**给定一个句子中的两个实体提到,从固定集合中预测关系──训练到 TACRED、ACE、KBP──2015-2022 年的标准方法──
3. **Generative LLM。**مدل سریع 输出三倍――开箱即用―― نیاز به منبع،否则会幻觉看似合理的垃圾内容――

**AEVS (Anchor-Extraction-Verification-Supplement, 2026)。**حال حاضر:

- **Anchor。**با استفاده از موقعیت دقیق شناسایی هر واحد و رابطه-جبارۀ مدت
- **Extract。**生成链接到 ancor spans 的三倍
- **Verify。**هر سه عنصر را با متن منبع مطابقت دهید؛ هر محتوای غیر پشتیبانی شده را رد کنید.
- **Supplement。**گذرنامه پوشش  اطمینان حاصل کنید که زمان لنگر گذاری نشده

توهم ها به شدت کاهش می یابد.

**open-vs-closed 取舍。**

- **Closed ontology。** لیست املاک ثابت (مثلاً 11,000+ املاک و مکان های ویکی پدیا) ✿ قابل پیش بینی٬ قابل بازرسی٬ دشوار برای ساخت و ساز
- **Open IE。**هر کلمه ای که می تواند به رابطه تبدیل شود.

生产级 KGs معمولا ترکیبی استفاده: با Open IE انجام کشف، سپس در ترکیب به نمودار اصلی 之前将关系 canonicalize到闭闭 ontology。


```figure
relation-triples
```

## ساخت و ساز

### مرحله 1: استخراج بر اساس الگوی

```python
PATTERNS = [
    (r"(?P<s>[A-Z]\w+) (?:is|was) (?:a|an|the) (?P<o>[A-Z]?\w+)", "isA"),
    (r"(?P<s>[A-Z]\w+) (?:is|was) born in (?P<o>\w+)", "bornIn"),
    (r"(?P<s>[A-Z]\w+) works? (?:at|for) (?P<o>[A-Z]\w+)", "worksAt"),
    (r"(?P<s>[A-Z]\w+) founded (?P<o>[A-Z]\w+)", "founded"),
]
```

查看 `code/main.py`در تولیدی کامل استراکتور.

### مرحله 2: داشتن نظارت در رابطه

```python
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM

tok = AutoTokenizer.from_pretrained("Babelscape/rebel-large")
model = AutoModelForSeq2SeqLM.from_pretrained("Babelscape/rebel-large")

text = "Tim Cook was born in Alabama. He later became CEO of Apple."
encoded = tok(text, return_tensors="pt", truncation=True)
output = model.generate(**encoded, max_length=200)
decoded = tok.batch_decode(output, skip_special_tokens=False)
```

REBEL یک استخراج کننده رابطه ی دنباله دار مبتنی بر BART است: آن سهگانه ای تولید می کند، نه به جفت های موجودی انجام می دهد.`<triplet>``<subj>`و`<obj>`标记, بنابراین نیاز به این نشانها به ترتیب`(subject, relation, object)`记录──它在远程监督数据上细调──标准开放权重基线──

### مرحله 3: استخراج LLM-پرامپرت با لنگر

```python
prompt = f"""Extract (subject, relation, object) triples from the text.
For each triple, include the exact character span in the source text.

Text: {text}

Output JSON:
[{{"subject": {{"text": "...", "span": [start, end]}},
   "relation": "...",
   "object": {{"text": "...", "span": [start, end]}}}}, ...]

Only include triples fully supported by the text. No inference beyond what is stated.
"""
```

هر مدت بازگشت با منبع هسته ای`text[start:end] != triple_entity`نتیجه: این حداقل شکل AEVS "تحقق" مرحله است.

### مرحله 4: کانونکالیز کردن به اونتولوژی بسته

```python
RELATION_MAP = {
    "is the CEO of": "P169",       # "chief executive officer"
    "was born in":   "P19",         # "place of birth"
    "founded":        "P112",       # "founded by" (inverted subject/object)
    "works at":       "P108",       # "employer"
}


def canonicalize(relation):
    rel_low = relation.lower().strip()
    if rel_low in RELATION_MAP:
        return RELATION_MAP[rel_low]
    return None   # drop unmapped open relations or route to manual review
```

کانونیک سازی معمولاً ۶۰ تا ۸۰ درصد از کارهای ساختمانی را به دست می آورد.

### مرحله 5: ساخت یک نمودار کوچک و جستجو

```python
triples = extract(text)
graph = {}
for s, r, o in triples:
    graph.setdefault(s, []).append((r, o))


def neighbors(node, relation=None):
    return [(r, o) for r, o in graph.get(node, []) if relation is None or r == relation]


print(neighbors("Tim Cook", relation="P108"))    # -> [(P108, Apple)]
```

این هر واحد اتم سیستم RAG-over-KG است. با استفاده از فروشگاه های سهگانه RDF.

## 常见陷

- **RE 前先做 coreference。**"او اپل رو تاسیس کرد"  RE 需要知道 "او" 是谁──先运行核心f
- **Entity canonicalization。**"آپل انک" و "آپل" باید به یک گره حل شوند.
- **Hallucinated triples。**LLM 会输出文本不支持的三倍―― اجباری تایید مدت زمان――
- **Relation canonicalization drift。**روابط IE غیر متفق است، "در" متولد شده است، "از" آمده است، "در" "در اصل است")
- **Temporal errors。**"تیم کوک مدیرعامل اپل است"  现在为真,2005年为假。许多关系 有时间边界──使用资格(Wikidata 中的 `P580`زمان شروع`P582`زمان پایان) ✿
- **Domain mismatch。**در ویکی پدیا آموزش های بالا. قانون, پزشکی و علوم معمولا نیاز به دامنه-نویس RE مدل ها.

## استفاده

سال 2026:

| Situation | Pick |
|-----------|------|
| 快速生产、通用 domain | REBEL 或 LlamaPred，并进行 Wikidata canonicalization |
| Domain-specific（biomed、legal） | SciREX-style domain fine-tune + custom ontology |
| LLM-prompted、已审计输出 | AEVS pipeline：anchor → extract → verify → supplement |
| 高容量 news IE | Pattern-based + supervised hybrid |
| 从零构建 KG | Open IE + manual canonicalization pass |
| Temporal KG | 使用 qualifiers 抽取（start/end time、point in time） |

集成模式:NER → coref → ارتباط یک نهاد → استخراج رابطه → نقشه برداری اونتولوژی → بار گرافها── هر مرحله هم هستند بالقوه质量门──

## 交付

保存为 `outputs/skill-re-designer.md`:

```markdown
---
name: re-designer
description: Design a relation extraction pipeline with provenance and canonicalization.
version: 1.0.0
phase: 5
lesson: 26
tags: [nlp, relation-extraction, knowledge-graph]
---

Given a corpus (domain, language, volume) and downstream use (KG-RAG, analytics, compliance), output:

1. Extractor. Pattern-based / supervised / LLM / AEVS hybrid. Reason tied to precision vs recall target.
2. Ontology. Closed property list (Wikidata / domain) or open IE with canonicalization pass.
3. Provenance. Every triple carries source char-span + doc id. Non-negotiable for audit.
4. Merge strategy. Canonical entity id + relation id + temporal qualifiers; dedup policy.
5. Evaluation. Precision / recall on 200 hand-labelled triples + hallucination-rate on LLM-extracted sample.

Refuse any LLM-based RE pipeline without span verification (source provenance). Refuse open-IE output flowing into a production graph without canonicalization. Flag pipelines with no temporal qualifier on time-bounded relations (employer, spouse, position).
```

## تمرین

1. **Easy。**در 5 条 اخبار- مقالات 上运行 `code/main.py`در میان نمونه استخراج کننده٬ دقت چک دستکاری٬
2. **Medium。**در همان جمله استفاده از REBEL (یا LLM کوچک) ✿ مقایسه سه برابر✿ کدام استخراج کننده دقت بالاتر دارد؟
3. **Hard。**构建 AEVS لوله: با استفاده از استخراج LLM + 对照 منبع بررسی مدتها。 در 50 条 جمله های سبک ویکی پدیا 上测量 بررسی مرحله 前后的幻觉率。

## 关键术语

| Term | 人们的说法 | 实际含义 |
|------|------------|----------|
| Triple | Subject-relation-object | `(s, r, o)` tuple，是 KG 的原子单元。 |
| Open IE | Extract anything | 开放词汇 relation phrases；高 recall，低 precision。 |
| Closed ontology | Fixed schema | 有边界的 relation types 集合（Wikidata、UMLS、FIBO）。 |
| Canonicalization | Normalize everything | 将表层名称 / relations 映射到 canonical ids。 |
| AEVS | Grounded extraction | Anchor-Extraction-Verification-Supplement pipeline (2026)。 |
| Provenance | Source-of-truth link | 每个 triple 都携带指向其 source 的 doc id + char-span。 |
| Distant supervision | Cheap labels | 将 text 与现有 KG 对齐，以创建 training data。 |

## 延伸阅读

- [Mintz et al. (2009). Distant supervision for relation extraction without labeled data](https://www.aclweb.org/anthology/P09-1113.pdf) نظارت از راه دور 论文。
- [Huguet Cabot, Navigli (2021). REBEL: Relation Extraction By End-to-end Language generation](https://aclanthology.org/2021.findings-emnlp.204.pdf) دنباله دار RE 主力方案
- [Wadden et al. (2019). Entity, Relation, and Event Extraction with Contextualized Span Representations (DyGIE++)](https://arxiv.org/abs/1909.03546) 联合 IE。
- [AEVS — Anchor-Extraction-Verification-Supplement framework](https://www.mdpi.com/2073-431X/15/3/178) 2026 توهم ها و کاهش آنها طراحی شده است
- [Wikidata SPARQL tutorial](https://www.wikidata.org/wiki/Wikidata:SPARQL_tutorial) پرسش های نمودار کاینونیک¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
