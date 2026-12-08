# 多语言 NLP

> یک مدل، 100+ زبان، که اکثر آنها هیچ آموزش داده ای ندارند.

**Type:** Learn
**Languages:** Python, TypeScript
**先修要求：**مرحله 5 · 04 (گلوو، متن سریع، زیرکلمه) ، مرحله 5 · 11 (ترجمات ماشین)
**Time:** ~45 分钟

## 问题

انگلیسی دارای میلیاردها نمونه با برچسب است. اردو دارای هزاران زبان است.

مدل چند زبانی با آموزش یک مدل برای حل این مشکل در چندین زبان به همراه است. اشتراک نشان می دهد که این مدل قادر به انتقال از توانایی یادگیری در میان زبان های با منابع بالا به زبان های با منابع پایین است. با استفاده از تحلیل عاطفی انگلیسی برای تنظیم دقیق مدل، می تواند با استفاده از جعبه باز، به زبان اردوگو یک پیش بینی عاطفی نسبتاً صحیح را ارائه دهد. این یک حرکت صفر بین زبان است که به شیوه انتقال جهانی NLP را دوباره شکل داده است.

این درس در مورد وزن و مدل های کلاسیک و همچنین تصمیم گیری گروهی که اغلب در حال شروع به کار چند زبانی هستند، توضیح می دهد: برای مهاجرت به زبان های انتخاب شده.

## 概念

![通过共享多语言 Embedding space 实现跨语言迁移](../assets/multilingual.svg)

**共享词表。**قالب چند زبان استفاده می شود در تمام متن زبان هدف آموزش شده SentencePiece یا WordPiece tokenizer.`anti-`ميخوام يه علامت هم داشته باشم

**共享表示。**در چند زبان با استفاده از زبان ماسک مدل سازی 预训的变化器,会学到不同语言中语义相似的句子会产生相似的隐藏状态. mBERT、XLM-R 和 NLLB 都表现出这一点.

**Zero-shot 迁移。**در یک زبان (معمولاً انگلیسی) با برچسب ها در داده های مدل ها تنظیم شده است. در حال انجام آن در هر زبان دیگری که از آن پشتیبانی می شود، نتایج بسیار قوی است. در زبان های نزدیک به نوع شناسی، نتایج بسیار ضعیف است.

**Few-shot fine-tuning。**در زبان های هدف اضافه کردن 100-500 نمونه با برچسبها. نرخ دقت وظایف به 95-98% از خط پایه انگلیسی افزایش می یابد. این بالاترین نرخ یک سترو در میان زبان های متعدد NLP است.

## مدل

| Model | Year | Coverage | Notes |
|-------|------|----------|-------|
| mBERT | 2018 | 104 languages | 在 Wikipedia 上训练。第一个实用的多语言 LM。低资源语言表现较弱。 |
| XLM-R | 2019 | 100 languages | 在 CommonCrawl 上训练（比 Wikipedia 大得多）。确立了跨语言 baseline。Base 270M，Large 550M。 |
| XLM-V | 2023 | 100 languages | 具有 1M-token 词表的 XLM-R（相比 250k）。低资源语言表现更好。 |
| mT5 | 2020 | 101 languages | 用于多语言生成的 T5 架构。 |
| NLLB-200 | 2022 | 200 languages | Meta 的翻译模型；包含 55 种低资源语言。 |
| BLOOM | 2022 | 46 languages + 13 programming | 以多语言方式训练的开放 176B LLM。 |
| Aya-23 | 2024 | 23 languages | Cohere 的多语言 LLM。在阿拉伯语、印地语、斯瓦希里语上表现强。 |

按用例选择──分类任务可以将XLM-R-base 作为稳定的默认值──生成任务需要根据翻译还是开放生成,在MT5或NLLB 之间选择──LLM 风格工作可以搭配 Aya-23或Claude,并使用明确的多语言提示──

## 源语言决策(2026 研究)

بسیاری از گروه ها به طور معمول از انگلیسی به عنوان یک زبان خوب استفاده می کنند.

语言相似性比原始语料规模更能预测迁移质量――对于斯拉夫语目标语言,德语或俄语往往优于英语――对于印度语族目标语言,印度语往往优于英语――**qWALS**مشابهی در سال 2026، بر اساس ویژگی های آتلاس جهانی ساختار زبان، بر این موضوع اندازه گیری انجام شد.**LANGRANK**(Lin et al., ACL 2019) یک روش دیگر است که با ترکیب شباهت زبان، حجم زبان و نسب ارتباط، برای ترتیب دادن به زبان های منبع کاندیدایی است.

قوانین عملی: اگر زبان هدف شما دارای یک نوع زبان با منابع بالا در ارتباط با زبان باشد، ابتدا سعی کنید آن را به خوبی تنظیم کنید، سپس با انگلیسی بهتر تنظیم کنید.


```figure
n5-crosslingual-bridge
```

## ساخت و ساز

### مرحله 1: صفر شوت 跨语言分类

```python
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch

tok = AutoTokenizer.from_pretrained("joeddav/xlm-roberta-large-xnli")
model = AutoModelForSequenceClassification.from_pretrained("joeddav/xlm-roberta-large-xnli")


def classify(text, candidate_labels, hypothesis_template="This text is about {}."):
    scores = {}
    for label in candidate_labels:
        hypothesis = hypothesis_template.format(label)
        inputs = tok(text, hypothesis, return_tensors="pt", truncation=True)
        with torch.no_grad():
            logits = model(**inputs).logits[0]
        entail_score = torch.softmax(logits, dim=-1)[2].item()
        scores[label] = entail_score
    return dict(sorted(scores.items(), key=lambda x: -x[1]))


print(classify("I love this product!", ["positive", "negative", "neutral"]))
print(classify("मुझे यह उत्पाद पसंद है!", ["positive", "negative", "neutral"]))
print(classify("J'adore ce produit !", ["positive", "negative", "neutral"]))
```

یک مدل، سه زبان، یک API. XLM-R در NLI اعداد و شمار آموزش، از طریق ترفند شامل می تواند به خوبی به گروه وظایف منتقل شود.

### 步骤 2: 多语言 گنجاندن فضای

```python
from sentence_transformers import SentenceTransformer
import numpy as np

model = SentenceTransformer("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2")

pairs = [
    ("The cat is sleeping.", "Le chat dort."),
    ("The cat is sleeping.", "El gato está durmiendo."),
    ("The cat is sleeping.", "Die Katze schläft."),
    ("The cat is sleeping.", "The dog is barking."),
]

for eng, other in pairs:
    emb_eng = model.encode([eng], normalize_embeddings=True)[0]
    emb_other = model.encode([other], normalize_embeddings=True)[0]
    sim = float(np.dot(emb_eng, emb_other))
    print(f"  {eng!r} <-> {other!r}: cos={sim:.3f}")
```

译文会落在嵌入空间中相相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相近位置中相相相相相近位置中相相相近位置中相相相相相相近位置中相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相相

### 步骤 3: چند شوت تنظیم دقیق 策略

```python
from transformers import TrainingArguments, Trainer
from datasets import Dataset


def few_shot_finetune(base_model, base_tokenizer, examples):
    ds = Dataset.from_list(examples)

    def tokenize_fn(ex):
        out = base_tokenizer(ex["text"], truncation=True, max_length=128)
        out["labels"] = ex["label"]
        return out

    ds = ds.map(tokenize_fn)
    args = TrainingArguments(
        output_dir="out",
        per_device_train_batch_size=8,
        num_train_epochs=5,
        learning_rate=2e-5,
        save_strategy="no",
    )
    trainer = Trainer(model=base_model, args=args, train_dataset=ds)
    trainer.train()
    return base_model
```

 برای 100-500 个目标语言样本,`num_train_epochs=5`و`learning_rate=2e-5`نرخ یادگیری بالاتر منجر به سقوط چند زبان می شود و در نهایت یک مدل تنها به زبان انگلیسی می شود.

## ارزیابی واقعی موثر

- **在 held-out 集上按语言统计准确率。**نه جمع شدن.
- **与单语言 baseline 对比。**برای زبان های کافی داده، مدل یک زبان از آموزش های اولیه گاهی اوقات بهتر از مدل چند زبان است.
- **Entity-level 测试。**目标语言中的命名实体──多语言模型对远离拉丁文字的书写系统通常标记化较弱──
- **跨语言一致性。**两种语言表达相同意义时,应产生相同预测――衡量它们之间的差异――

## استفاده

2026 技术:

| Task | Recommended |
|-----|-------------|
| Classification, 100 languages | XLM-R-base (~270M) fine-tuned |
| Zero-shot text classification | `joeddav/xlm-roberta-large-xnli` |
| Multilingual sentence embeddings | `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` |
| Translation, 200 languages | `facebook/nllb-200-distilled-600M`（见 lesson 11） |
| Generative multilingual | Claude, GPT-4, Aya-23, mT5-XXL |
| Low-resource language NLP | XLM-V 或在相关高资源语言上做 domain-specific fine-tune |

اگر عملکرد مهم باشد، باید برای هدف زبان تنظیم دقیق شود 預留预算──ゼロ-shot است آغاز، نه پاسخ نهایی──

### توکنیزاسیون 成本(低资源语言会出什么问题)

مدل چند زبانی در میان همه زبان ها یک توکن مشترک است. این اصطلاحات توسط انگلیسی، فرانسوی، اسپانیایی، چینی، آلمانی آموزش دیده است. برای هر زبان خارج از مجموعه اصلی، سه نوع هزینه بر روی هم می افزاید:

- **Fertility 成本。**低资源语言文本会被代币化成比英语更多的代币―― یک جمله هندی ممکن است نیاز به ارزش مشابه انگلیسی 3-5x از代币―― این 3-5x خواهد吞吞你的上下文窗口、训练效率和延迟预算――
- **变体恢复成本。**هر اشتباه تلفظ ٬ تغییر نماد اضافه ٬ یونیکود  تنظیمات ناجائز یا تغییر کوچک در نوشتن، در فضای ادغام تبدیل به یک سری بدون ارتباط سرد آغاز می شود٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
- **容量外溢成本。**در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حال حاضر، در حال حاضر، در حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال حال

症状 واقعی این است: مدل شما در زبان هندی آموزش طبیعی، از دست دادن منحنی به نظر می رسد درست، حیرانی قدیمی به نظر می رسد منطقی، تولید و تولید با وجود اشتباهات کوچک.**Tokenizer 坏了，靠扩大数据规模救不回来。**

缓解方式: انتخاب یک توکنایزر خوب برای زبان هدف ((XLM-V) 1M-token 词表就是直接修复) ؛ آموزش پیش در انجام شده 目标文本上验证 توکنایزیشن باروری؛ برای واقعی长尾的书写系统 با استفاده از باایت سطح فال بیک ((SentencePiece `byte_fallback=True`,GPT-2 风格 بایت سطح BPE), اطمینان حاصل کنید که هرگز OOV وجود نخواهد داشت.

## 交付

保存为 `outputs/skill-multilingual-picker.md`:

```markdown
---
name: multilingual-picker
description: 为多语言 NLP 任务选择源语言、目标模型和评估计划。
version: 1.0.0
phase: 5
lesson: 18
tags: [nlp, multilingual, cross-lingual]
---

给定需求（目标语言、任务类型、每种语言可用的带标签数据），输出：

1. Fine-tuning 的源语言。默认英语；如果目标语言有类型学上接近的高资源语言，检查 LANGRANK 或 qWALS。
2. Base model。XLM-R（classification）、mT5（generation）、NLLB（translation）、Aya-23（generative LLM）。
3. Few-shot 预算。如果可用，从 100-500 个目标语言样本开始。只有在标注不可行时才使用 zero-shot。
4. 评估计划。按语言统计准确率（不是聚合）、跨语言一致性、非拉丁文字上的 entity-level F1。

拒绝交付没有按语言评估的多语言模型，因为聚合指标会掩盖长尾失败。将 tokenization 覆盖率低的书写系统（阿姆哈拉语、提格里尼亚语、许多非洲语言）标记为需要带 byte-fallback 的模型（带 byte_fallback=True 的 SentencePiece，或像 GPT-2 一样的 byte-level tokenizer）。
```

## تمرین

1. **Easy.**در انگلیسی، فرانسوی، هندی و عربی، هر زبان 10 جمله دارد، یک خط لوله طبقه بندی صفر استفاده می کند.
2. **Medium.**استفاده کنید`paraphrase-multilingual-MiniLM-L12-v2`در یک زبان مخلوط کوچک در یک زبان مختلف، یک دستگاه بررسی زبان های مختلف ساخته شده است.
3. **Hard.**در این گزارش، هر دو طرح از 500 نمونه زبان هدف برای انجام چند ضربه ای از تنظیم دقیق استفاده می کنند. گزارش که کدام زبان منبع به میزان دقیق تر زبان هندی تولید کرده و همچنین میزان بالایی از آن را به دست آورده است. این نسخه کوچک از نظریه LANGRANK است.

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Multilingual model | 一个模型，多种语言 | 跨语言共享词表和参数。 |
| Cross-lingual transfer | 在一种语言上训练，在另一种语言上运行 | 在源语言上 fine-tune，在没有目标语言标签的情况下在目标语言上评估。 |
| Zero-shot | 没有目标语言标签 | 不在目标语言上 fine-tune 的迁移。 |
| Few-shot | 少量目标标签 | 用于 fine-tuning 的 100-500 个目标语言样本。 |
| mBERT | 第一个多语言 LM | 在 Wikipedia 上预训练的 104 语言 BERT。 |
| XLM-R | 标准跨语言 baseline | 在 CommonCrawl 上预训练的 100 语言 RoBERTa。 |
| NLLB | Meta 的 200 语言 MT | No Language Left Behind。包含 55 种低资源语言。 |

## 延伸阅读

- [Conneau et al. (2019). Unsupervised Cross-lingual Representation Learning at Scale](https://arxiv.org/abs/1911.02116) XLM-R 论文。
- [Pires, Schlinger, Garrette (2019). How Multilingual is Multilingual BERT?](https://arxiv.org/abs/1906.01502) 开启跨语言迁移研究线的分析论文──
- [Costa-jussà et al. (2022). No Language Left Behind](https://arxiv.org/abs/2207.04672) NLLB-200 论文。
- [Üstün et al. (2024). Aya Model: An Instruction Finetuned Open-Access Multilingual Language Model](https://arxiv.org/abs/2402.07827) Aya,Cohere 的多语言 LLM。
- [Language Similarity Predicts Cross-Lingual Transfer Learning Performance (2026)](https://www.mdpi.com/2504-4990/8/3/65) QWALS / LANGRANK 源语言论文。
