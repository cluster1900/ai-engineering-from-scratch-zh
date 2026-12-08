# سوال پاسخ دادن 系统

> 三类系统塑造了现代QA── استخراج 找到跨度── بازیافت افزایش یافته آنها را به اسناد در زمین در میان── تولید پاسخ های نسل── هر دستیار مدرن AI 都是混合 از این سه نفر──

**Type:** Build
**Languages:** Python, TypeScript
**先修要求：**مرحله 5 · 11 (ترجمه ماشینی) ، مرحله 5 · 10 (انتباه)
**Time:** ~75 minutes

## 问题

user输入 "اولین آیفون چه زمانی عرضه شد؟" انتظار می رود که "29 ژوئن 2007" را دریافت کنید. "نه "تاریخ اپل طولانی و متنوع است".

در دهه گذشته، معماری سه نوع به عنوان یک مرکز تخصصی در زمینه QA استفاده شده است.

- **Extractive QA。**给定一个问题 和一个已知包含答案的段落, 在段落中找到答案跨度的开始和结尾指数──SQuAD یک معیار قانونی است──
- **Open-domain QA。**ابتدا متن مربوطه را بازیافت کنید، سپس پاسخ را استخراج کنید یا تولید کنید.
- **Generative / Closed-book QA。**یک مدل زبان بزرگ از حافظه پارامتریش در پاسخ دادن.

روند سال 2026 ترکیبی است: چند قسمت بهترین را بازیافت کنید، سپس یک مدل تولید کننده را ایجاد کنید، اجازه دهید بر اساس این قسمت ها پاسخ دهید. این همان RAG، درس 14 خواهد بود که به طور عمیق به بازیافت بپردازد. این یک نیمه است.

## 概念

![QA architectures: extractive, retrieval-augmented, generative](../assets/qa.svg)

**Extractive。**استفاده از ترانسفارمر (BERT Family) با هم کد سوال و گذراندن را آموزش دهید، دو سر،分别预测 پاسخ از آغاز و پایان شاخص های نمادها است.

**Retrieval-augmented (RAG)。**دو مرحله اول، بازگري از بدن پيدا ميکنه`k`بخش های بعدی، خواننده ((استراکتوری یا تولید) استفاده از این بخش ها 生成 پاسخ٬ بازخوردنده- خواننده 拆分让两者可以独立训练和评估٬现代RAG معمولاً نیز بین دو نفر加入再排列──

**Generative。**یک LLM تنها از طریق دیکودر (GPT、Claude、Llama) از وزن های آموخته در پاسخ دادن٬ بدون گام بازیافت٬ به دانش مشترک ظاهر می شود٬ به واقعیت های نادر یا اخیر ممکن است فاجعه آمیز شکست٬ میزان توهم و فرکانس واقعیت در داده های قبل از تمرین 负相关。


```figure
qa-span
```

## ساختش

### 步骤 1: استفاده از مدل پیش آموزش انجام QA استخراج

```python
from transformers import pipeline

qa = pipeline("question-answering", model="deepset/roberta-base-squad2")

passage = (
    "Apple Inc. released the first iPhone on June 29, 2007. "
    "The device was announced by Steve Jobs at Macworld in January 2007."
)
question = "When was the first iPhone released?"

answer = qa(question=question, context=passage)
print(answer)
```

```python
{'score': 0.98, 'start': 57, 'end': 70, 'answer': 'June 29, 2007'}
```

`deepset/roberta-base-squad2`در آموزش SQuAD 2.0 بالا، که شامل سوالات غیرقابل پاسخ است`question-answering`حتی در نماد صفر نمره  برنده شدن، همچنین به بالاترین مدت نمره باز می گردد، آن* نمی*درد خود به空答案―― برای دریافت آشکار "هیچ پاسخ"  رفتاری، لطفا در تماس با پایپ لاین وارد 中传入 `handle_impossible_answer=True`وقتی نمره ی صفر از همه نمره های طول مدت بالاتر می رود، لوله ی برق به جواب خالی می رسد.`score`字段。

### مرحله 2: یک خط لوله افزایش یافته برای بازیافت (草图)

```python
from sentence_transformers import SentenceTransformer
import numpy as np

encoder = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

corpus = [
    "Apple Inc. released the first iPhone on June 29, 2007.",
    "Macworld 2007 featured the iPhone announcement by Steve Jobs.",
    "Android launched in 2008 as Google's mobile operating system.",
    "The first iPod was released in 2001.",
]
corpus_embeddings = encoder.encode(corpus, normalize_embeddings=True)


def retrieve(question, top_k=2):
    q_emb = encoder.encode([question], normalize_embeddings=True)
    sims = (corpus_embeddings @ q_emb.T).squeeze()
    order = np.argsort(-sims)[:top_k]
    return [corpus[i] for i in order]


def answer(question):
    passages = retrieve(question, top_k=2)
    combined = " ".join(passages)
    return qa(question=question, context=combined)


print(answer("When was the first iPhone released?"))
```

两阶段管道──Dense retriever(Sentence-BERT) از طریق شباهت معنوی 找到相关段落──RoberTa-SquAD) از قسمت های بالای قسمت های زیر زیر استفاده کنید٬ در عرض پاسخ ها استفاده کنید٬ برای ادغام های کوچک٬ برای میلیون ها طبقه بندی، با استفاده از پایگاه داده های FAISS یا متری٬

### مرحله 3: استفاده از RAG برای تولید

```python
def rag_generate(question, llm):
    passages = retrieve(question, top_k=3)
    prompt = f"""Context:
{chr(10).join('- ' + p for p in passages)}

Question: {question}

Answer using only the context above. If the context does not contain the answer, say "I don't know."
"""
    return llm(prompt)
```

الگوی فوری  بسیار مهم است. واضح به مدل بگویید  مبتنی بر زمینه 作答, و در زمینه 不足时回复 "من نمی دانم",相比 ساده تر است که تحریک, می تواند نرخ توهم را کاهش دهد 40-60%── بیشتر پیچیده الگوهای 会加入引用、 اعتماد به نفس امتیازات 和 ساختاری استخراج──

### مرحله 4: بازتاب ارزیابی دنیای واقعی

SQUAD استفاده **Exact Match (EM)**و**token-level F1** EM است استاندارد کردن 后的严格匹配(لایت های کوچک、خط بندی٬ حذف مقالات) ، یا پیش بینی 完全匹配، یا 0 分。F1 基于 پیش بینی و اشاره 之间的 टोकن ها 计算,并给予部分分数。两者都会低估 پارافراسی:"29 ژوئن 2007" در مقابل "29 ژوئن 2007" معمولاً 0 EM ordinal 打破了正常化) ، اما هنوز هم به دلیل تعاونی توکن ها 获得可观的 F1 

برای تولید QA:

- **Answer accuracy**(در مورد LLM یا انسان، به خاطر اینکه متریکها نمی توانند معادلات معنوی را درک کنند)
- **Citation accuracy。**引用的 passage 是否真的支持答案? می توان از طریق نقل قول های تولید شده و نقل قول های باز یافت شده  میان رشته ها مطابقت داشت خودآگاهی بررسی، دشواری بسیار پایین است.
- **Refusal calibration。**وقتی پاسخ در متن های باز یافت شده در 中时,系统是否正确说出"من نمی دانم"
- **Retrieval recall。**قبل از اینکه خواننده را ارزیابی کنید، اول ارزیابی کنید که آیا متن صحیح را وارد...`k`✿ خواننده 无法修复缺失的段落✿

### RAGAS:2026 چارچوب ارزیابی تولید

`RAGAS`این برای سیستم های RAG طراحی شده است و در سال 2026 پیش فرض حمل و نقل است.

- **Faithfulness。**پاسخ در میان هر ادعای آیا از زمینه بازیافت شده است؟ از طریق نتیجه گیری مبتنی بر NLI 衡量── این یک متریک هالوسیناسیون اصلی است.
- **Answer relevance。**پاسخ آیا آیا پاسخ داده است؟ از طریق پاسخ سوالات فرضی ایجاد می شود،并 با سوال واقعی مقایسه برای اندازه گیری.
- **Context precision。**در قطعات بازیافت شده، نسبت واقعی مربوط به آن چقدر است؟ دقت پایین = صدا در میان سریع.
- **Context recall。**مجموعه بازیافت شده آیا شامل تمام اطلاعات مورد نیاز است؟ یادآوری کم = خواننده 无法成功。

امتیاز بدون مرجع 让你可以在没有策划黄金答案的情况下评估现场生产流量──对于精确匹配的指标 无用的开放式问题,在其上叠加LLM-as-judge──

`pip install ragas`△ متصل به بازتابگر + خواننده شما △ هر سوال △ چهار مقیاس دریافت می کند △ به بازگشت ها هشدار می دهد △

## استفاده کن

سال 2026

| Use case | Recommended |
|---------|-------------|
| 给定 passage，找到 answer span | `deepset/roberta-base-squad2` |
| 在固定 corpus 上，closed-book 不可接受 | RAG: dense retriever + LLM reader |
| 对 document store 做 real-time QA | RAG with hybrid (BM25 + dense) retriever + reranker (lesson 14) |
| Conversational QA（follow-up questions） | LLM with conversation history + RAG on each turn |
| 高度事实性、regulated domains | 对 authoritative corpus 做 Extractive；绝不单独使用 generative |

QA استخراج شده در سال 2026 محبوب نیست، زیرا RAG LLM می تواند بیشتر موارد را پردازش کند. اما در شرایطی که به نقل قول واقعی نیاز دارد، هنوز هم به طور آنلاین: تحقیقات حقوقی, موافقت نظارتی, ابزار حسابرسی.

## تحویلش بده

保存为 `outputs/skill-qa-architect.md`:

```markdown
---
name: qa-architect
description: Choose QA architecture, retrieval strategy, and evaluation plan.
version: 1.0.0
phase: 5
lesson: 13
tags: [nlp, qa, rag]
---

Given requirements (corpus size, question type, factuality constraint, latency budget), output:

1. Architecture. Extractive, RAG with extractive reader, RAG with generative reader, or closed-book LLM. One-sentence reason.
2. Retriever. None, BM25, dense (name the encoder), or hybrid.
3. Reader. SQuAD-tuned model, LLM by name, or "domain-fine-tuned DistilBERT."
4. Evaluation. EM + F1 for extractive benchmarks; answer accuracy + citation accuracy + refusal calibration for production. Name what you are measuring and how you are measuring it.

Refuse closed-book LLM answers for regulatory or compliance-sensitive questions. Refuse any QA system without a retrieval-recall baseline (you cannot evaluate the reader without knowing the retriever surfaced the right passage). Flag questions that require multi-hop reasoning as needing specialized multi-hop retrievers like HotpotQA-trained systems.
```

## تمرین

1. **Easy。**در بالا 10 متن ویکی پدیا بالا تنظیم SQuAD استخراج لوله٬ دستکاری ساخت 10 سوال٬ اندازه گیری پاسخ درست در فرکانس٬ اگر متن ها و سوالات درست در نظر گرفته شود، شما باید 7-9 سوال درست را ببینید٬
2. **Medium。**添加一个拒绝分类器──当最高检索分 低于值(比如0.3 cosine)时,返回"من نمی دانم",而不是调用读者──在保持设置上调整门──
3. **Hard。**در مجموعه 10،000 سندی که شما انتخاب می کنید، یک لوله ROG بسازید. برای دستیابی به بازیافت ترکیبی (BM25 + کثافت) و ترکیب RRF (RRF) ، مطالعه کنید.

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Extractive QA | 找到 answer span | 在给定 passage 中预测 answer 的 start 和 end indices。 |
| Open-domain QA | 对 corpus 做 QA | 没有给定 passage；必须先 retrieve，再 answer。 |
| RAG | Retrieve then generate | Retrieval-augmented generation。Retriever + reader pipeline。 |
| SQuAD | Canonical benchmark | Stanford Question Answering Dataset。EM + F1 metrics。 |
| Hallucination | 编造出来的 answer | Reader output 不受 retrieved context 支持。 |
| Refusal calibration | 知道什么时候闭嘴 | 系统在无法回答时正确说出 "I don't know"。 |

## 延伸阅读
- [Rajpurkar et al. (2016). SQuAD: 100,000+ Questions for Machine Comprehension of Text](https://arxiv.org/abs/1606.05250) معیار 论文。
- [Karpukhin et al. (2020). Dense Passage Retrieval for Open-Domain QA](https://arxiv.org/abs/2004.04906) DPR,QA 
- [Lewis et al. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) 命名 RAG 的论文──
- [Gao et al. (2023). Retrieval-Augmented Generation for Large Language Models: A Survey](https://arxiv.org/abs/2312.10997) بررسی کامل RAG
