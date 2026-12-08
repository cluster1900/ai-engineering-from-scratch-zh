# ارزیابی LLM  RAGAS، DeepEval، G-Eval

> دقیقا مطابقت و F1 会漏掉语义等价―― بررسی مصنوعی قابل مقیاس نیست――LLM- به عنوان قاضی پاسخ محیط تولید است  پیش پیش بینی کافی برای تنظیم، اجازه دهید شما بتوانید به این عدد اعتماد کنید―

**类型：**ساخت و ساز
**语言：**پایتون، تایپ اسکریپت
**前置要求：**مرحله 5 · 13 (پاسخ دادن به سوال) ، مرحله 5 · 14 (بازیافت اطلاعات)
**时间：**~75 دقیقه

## 问题

شما راگ 系统 پاسخ: "29 ژوئن 2007".
اشاره طلا: "29 ژوئن 2007".
دقیقاً مسابقه میدی...

现在乘以10,000 测试用例――再乘以检索器, 断, 速或模型的每一次变化――你需要一个评估员:它理解意义,能低成本规模化运行,不会在回归上撒谎,并能暴露正确的失败模式――

در سال 2026 سه چارچوب وجود دارد که این مسئله را هدایت می کند.

- **RAGAS.**بازیافت-تقييم نسل افزوده شده. چهار متریک RAG: وفاداری, پاسخ-مطابق, دقت و دقت در زمینه, بازیافت زمینه, با وجود NLI + LLM-قضاة پس زمینه, مطالعه,
- **DeepEval.**面向 LLMs 的 Pytest──G-Eval、任务完成、幻觉、偏见测量──CI/CD-native──
- **G-Eval.**یک روش (((همچنین متریک DeepEval):带 زنجیره تفکر٬ خود تعریف معیار٬ 0 امتیاز LLM به عنوان قاضی٬

سه نفر هم وابسته به LLM به عنوان قاضی هستند. این کلاس شما را به این روش و سطح اعتماد اطراف آن می سازد.

## 概念

![四个 evaluation dimensions，LLM-as-judge 架构](../assets/llm-evaluation.svg)

**LLM-as-judge.**با استفاده از یک LLM بر اساس عنوان 给输出打分, جایگزین حالت میتریک 给定`(query, context, answer)`،سرعاني يک قاضي LLM:" نمره 0-1 در وفاداري".

چرا این کار می کند: LLM ها می توانند با هزینه بسیار کم به قضاوت مصنوعی نزدیک شوند.$0.003 的成本，让 1000-sample regression eval run 成本低于 $۵:

چرا اون به طور خاموشي شکست ميده؟

1. **Judge bias.**قاضیان  پاسخ های ترجیح داده شده بیشتر  پاسخ های خانواده مدل خود و همچنین پاسخ های سبک مناسب
2. **JSON parsing failures.**错误 JSON → NaN score → 被静默排除在集体之外──RAGAS 用户很熟悉这种痛点──用试/except + 显式失败模式做门──
3. **Drift over model versions.**升级法官 会改变每个指标──结法官模型 +版本──

**RAG 四件套。**

| Metric | 问题 | Backend |
|--------|----------|---------|
| Faithfulness | 答案中的每个 claim 是否来自 retrieved context？ | 基于 NLI 的 entailment |
| Answer relevance | 答案是否回应了问题？ | 从答案生成 hypothetical questions；与真实问题比较 |
| Context precision | 在 retrieved chunks 中，有多少比例相关？ | LLM-judge |
| Context recall | retrieval 是否返回了所需的一切？ | LLM-judge 对照 gold answer |

**G-Eval.**定义一个自定义标准:" آیا پاسخ منبع صحیح را ذکر می کند؟" چارچوب 会自动扩展为链思想评估步骤,然后给出0-1 امتیاز――适合RAGAS未覆盖的域特定质量维度――

**Calibration.**در حال حاضر، هرگز به نمره قاضی اصلی اعتماد نکنید.


```figure
n5-judge-gauge
```

## ساختش

### 步骤 1: استفاده از NLI انجام وفاداری ((رازگاس)

```python
from typing import Callable
from transformers import pipeline

nli = pipeline("text-classification",
               model="MoritzLaurer/DeBERTa-v3-large-mnli-fever-anli-ling-wanli",
               top_k=None)

# `llm` is any callable: prompt str -> generated str.
# Example: llm = lambda p: client.messages.create(model="claude-haiku-4-5", ...).content[0].text
LLM = Callable[[str], str]


def atomic_claims(answer: str, llm: LLM) -> list[str]:
    prompt = f"""Break this answer into simple factual claims (one per line):
{answer}
"""
    return llm(prompt).splitlines()


def faithfulness(answer: str, context: str, llm: LLM) -> float:
    claims = atomic_claims(answer, llm)
    if not claims:
        return 0.0
    supported = 0
    for claim in claims:
        result = nli({"text": context, "text_pair": claim})[0]
        entail = next((s for s in result if s["label"] == "entailment"), None)
        if entail and entail["score"] > 0.5:
            supported += 1
    return supported / len(claims)
```

به عنوان مثال، این در نظر گرفته شده است که آیا این ادعا در یک مورد مورد مورد نیاز است.

### 步骤 2: پاسخ دادن به ارتباط

```python
import numpy as np
from sentence_transformers import SentenceTransformer

# encoder: any model implementing .encode(texts, normalize_embeddings=True) -> ndarray
# e.g., encoder = SentenceTransformer("BAAI/bge-small-en-v1.5")

def answer_relevance(question: str, answer: str, encoder, llm: LLM, n: int = 3) -> float:
    prompt = f"Write {n} questions this answer could be the answer to:\n{answer}"
    generated = [line for line in llm(prompt).splitlines() if line.strip()][:n]
    if not generated:
        return 0.0
    q_emb = np.asarray(encoder.encode([question], normalize_embeddings=True)[0])
    g_embs = np.asarray(encoder.encode(generated, normalize_embeddings=True))
    sims = [float(q_emb @ g_emb) for g_emb in g_embs]
    return sum(sims) / len(sims)
```

اگر پاسخ به پرسش ها با پرسش های واقعی متفاوت باشد، اهمیت آن کاهش می یابد.

### 步骤 3: G-Eval خود تعریف متریک

```python
from deepeval.metrics import GEval
from deepeval.test_case import LLMTestCaseParams, LLMTestCase

metric = GEval(
    name="Correctness",
    criteria="The answer should be factually accurate and match the expected output.",
    evaluation_steps=[
        "Read the expected output.",
        "Read the actual output.",
        "List factual claims in the actual output.",
        "For each claim, mark supported or unsupported by the expected output.",
        "Return score = fraction supported.",
    ],
    evaluation_params=[LLMTestCaseParams.INPUT, LLMTestCaseParams.ACTUAL_OUTPUT, LLMTestCaseParams.EXPECTED_OUTPUT],
)

test = LLMTestCase(input="When was the first iPhone released?",
                   actual_output="June 29th, 2007.",
                   expected_output="June 29, 2007.")
metric.measure(test)
print(metric.score, metric.reason)
```

مراحل ارزیابی هم همین است.

### مرحله 4: دروازه CI

```python
import deepeval
from deepeval.metrics import FaithfulnessMetric, ContextualRelevancyMetric


def test_rag_system():
    cases = load_regression_cases()
    faith = FaithfulnessMetric(threshold=0.85)
    rel = ContextualRelevancyMetric(threshold=0.7)
    for case in cases:
        faith.measure(case)
        assert faith.score >= 0.85, f"faithfulness regression on {case.id}"
        rel.measure(case)
        assert rel.score >= 0.7, f"relevancy regression on {case.id}"
```

作为 pytest file 发布──每个 PR 都运行──出现回归──时阻止合并──

### مرحله 5: ارزیابی بازی از صفر

见 `code/main.py`◊ صرف استفاده از استدلب وفاداری (استفاده از ادعاهای پاسخ با همپوشانی زمینه) و ارتباط (استفاده از همپوشانی نماد پاسخ با نماد پرسش)

## 陷

- **No calibration.**با برچسب های انسانی 相关性 فقط 0.3 评判 کننده 就是噪声――上线前要求校准运行――
- **Self-evaluation.**استفاده از یک رشته تحصیلی و قضاوت، می تواند نمره ها را افزایش دهد 10-20%
- **Positional bias in pairwise judging.**قاضیان  ترجیح می دهند اولین نمایش انتخابها٬ همیشه به ترتیب ترتیب دو ترتیب اجرا می شود٬
- **Raw aggregate hides failures.**نمره متوسط 0.85 往往会隐藏 5% از شکست های فاجعه بار──始终检查底量──
- **Golden dataset rot.**مجموعه های ارزیابی غیر نسخه ای اگر با گذشت زمان، به طور مداوم به مقایسه ها آسیب برساند.
- **LLM cost.**در صحنه مقیاس بندی، قاضی می گوید 主导成本――使用能满足 کالیبراسیون حد پایین ترین مدل―GPT-4o-mini、Claude Haiku、Mistral-small―

## استفاده کن

دسته ۲۰۲۶:

| Use case | Framework |
|---------|-----------|
| RAG quality monitoring | RAGAS（4 metrics） |
| CI/CD regression gates | DeepEval + pytest |
| Custom domain criteria | DeepEval 内的 G-Eval |
| Online live-traffic monitoring | reference-free mode 的 RAGAS |
| Human-in-the-loop spot checks | LangSmith 或 Phoenix，带 annotation UI |
| Red-teaming / safety eval | Promptfoo + DeepEval |

典型堆:RAGAS انجام نظارت،DeepEval انجام CI،G-Eval انجام new dimension──三者都跑;分歧它们很有用──

##  منتشرش کن

保存为 `outputs/skill-eval-architect.md`:

```markdown
---
name: eval-architect
description: 设计一个带 calibrated judge 和 CI gates 的 LLM evaluation plan。
version: 1.0.0
phase: 5
lesson: 27
tags: [nlp, evaluation, rag]
---

给定一个 use case（RAG / agent / generative task），输出：

1. Metrics。Faithfulness / relevance / context-precision / context-recall + 任何带 criteria 的自定义 G-Eval metrics。
2. Judge model。命名 model + version，并说明 cost vs accuracy 的理由。
3. Calibration。手工标注集大小，目标 Spearman rho vs human > 0.7。
4. Dataset versioning。Tag 策略、change log、stratification。
5. CI gate。每个 metric 的 thresholds、regression-window logic、bottom-quantile alert。

拒绝依赖未在 ≥50 个人工标注示例上测试过的 judge。拒绝 self-evaluation（同一 model 生成 + 判断）。拒绝没有 bottom-10% surfacing 的 aggregate-only reporting。标记任何 judge upgrade 未经过 parallel baseline eval 就落地的 pipeline。
```

## تمرین

1. **Easy.**در 10 نمونه RAG از توهم های شناخته شده استفاده کنید RAGAS---تثبیت متریک وفاداری 能抓到每一个---
2. **Medium.**手工将 50 پاسخ QA 按正確性 标注为 0-1──用 G-Eval 打分──测量评官与人类 间Spearman rho──
3. **Hard.**استفاده از DeepEval 构建 pytest CI gate──故意让retriever regress──验证 gate 会失败──通过对最低10%做门检查 添加底量子式警报──

## 关键术语

| Term | 人们通常说 | 实际含义 |
|------|-----------------|-----------------------|
| LLM-as-judge | 用 LLM 打分 | Prompt 一个 judge model，根据 rubric 给 outputs 打 0-1 分。 |
| RAGAS | RAG metric library | 开源 eval framework，包含 4 个 reference-free RAG metrics。 |
| Faithfulness | 答案是否有依据？ | answer claims 中被 retrieved context entail 的比例。 |
| Context precision | retrieved chunks 是否相关？ | top-K chunks 中真正有用的比例。 |
| Context recall | retrieval 是否找全了？ | gold-answer claims 中被 retrieved chunks 支持的比例。 |
| G-Eval | 自定义 LLM judge | Rubric + chain-of-thought eval steps + 0-1 score。 |
| Calibration | 信任但要验证 | judge score 与 human score 之间的 Spearman correlation。 |

## 延伸阅读

- [Es et al. (2023). RAGAS: Automated Evaluation of Retrieval Augmented Generation](https://arxiv.org/abs/2309.15217)RAGAS 论文。
- [Liu et al. (2023). G-Eval: NLG Evaluation using GPT-4 with Better Human Alignment](https://arxiv.org/abs/2303.16634) G-Eval 论文。
- [DeepEval docs](https://deepeval.com/docs/metrics-introduction) 开放 تولید ستک
- [Zheng et al. (2023). Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) تعصب٬ کالیبر٬ محدودیت٬
- [MLflow GenAI Scorer](https://mlflow.org/blog/third-party-scorers) 集成 RAGAS、DeepEval、Phoenix 
