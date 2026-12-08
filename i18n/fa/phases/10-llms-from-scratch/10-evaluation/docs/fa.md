# ارزیابی:مطابقات √مسافت ها √مصالحه

> قانون گودارت: وقتی یک شاخص به هدف تبدیل می شود، آن را یک شاخص خوب نیست. هر آزمایشگاه مرزی در حال انجام بهینه سازی برای معیارهای مرجع است.

**Type:** Build
**Languages:** Python
**前置要求:**مرحله 10،课程 01-05 (LLM از ابتدا)
**Time:** ~90 minutes

## هدف یادگیری
- 构建 یک هنیز ارزیابی خودکار، برای استفاده در مورد مدل زبان 运行 چند گزینه و مرجع های باز
- توضیح چرا معیار معیارها ((MMLU、HumanEval) می تواند و نمی تواند الگوهای مرزی را تشخیص دهد
- استفاده از متریک مناسب  تحقق ارزیابی های خاص به وظایف:مطابق دقیق 、F1、BLEU و امتیاز LLM به عنوان قاضی
- طراحی در جهت استفاده از یک مورد خاص خود تعریف ارزیابی مجموعه، نه تنها به سطح عمومی

## 问题
MMLU در سال 2020 منتشر شد، شامل 57 个学科的 15,908 道题──三年内, مرز مدل ها 就让它和了──GPT-4 得分 86.4%──Claude 3 Opus 得分 86.8%──Llama 3 405B 得分 88.6%──leaderboard فشرده شده است تا 3 分域, تفاوت تنها در ضوضای آماری, نه شکاف های واقعی توانایی──

در عین حال، این مدل ها در یک کودک 10 ساله که نیازی به فکر کردن در مورد توانایی انجام دادن آن نیست، در یک ماموریت شکست می خورند. کلاود 3.5 سونت در MMLU 88.7٪ امتیاز می دهد، اما در ابتدا نمی تواند تعداد حروف در "سراوبی" را محاسبه کند. این کار نیازی به هیچ دانش جهانی ندارد و به استدلال نیاز ندارد، فقط به تکرار سطح شخصیت نیاز دارد. HumanEval با استفاده از 164 مورد از تولید کد تست استفاده می کند. مدل ها در آن نمره بیش از 90٪ را کسب می کنند، اما هنوز هم در شرایط مرزی ایجاد می کنند که در شرایط مرزی سقوط کند، و هر توسعه دهنده اولیه می تواند این مرزی را کشف کند.

تفاوت بین عملکرد بنچ مارک و قابلیت اطمینان دنیای واقعی، یک مشکل اصلی ارزیابی LLM است. بنچ مارک ها فقط می توانند به شما بگویند که چگونه مدل در بنچ مارک بالا عملکرد می کند. آنها تقریباً نمی توانند به شما بگویند که این مدل در وظایف خاص شما، داده های خاص شما و یا حالت های شکست خاص شما چگونه عملکرد می کند. اگر شما در حال ساخت یک ربات پشتیبانی مشتری هستید، MMLU به هیچ وجه مهم نیست. اگر شما در حال ساخت یک دستیار کد هستید، HumanEval فقط شامل نسل سطح عملکرد است، این در مورد دیبگینگ، اصلاحات یا کدهای تفسیر فایل هیچ گونه توضیح ندارد.

شما به ارزیابی های سفارشی نیاز دارید. نه به این دلیل که معیارها غیرقابل استفاده هستند، بلکه به این دلیل که ارزیابی نهایی باید به شرایط پیاده سازی شما مطابقت داشته باشد.

## 概念
### منظره ایوال

ارزیابی به سه دسته تقسیم شده است، هر دسته از هزینه ها و کیفیت سیگنال ها متفاوت است.

**Benchmarks**این استانداردی آزمایشات است. MMLU、HumanEval、SWE-bench、MATH、ARC、HellaSwag。 شما اجازه دهید مدل اجرا معیار، سپس به یک分数.

**Custom evals**شما برای مورد استفاده خاص خود تست سوئیت ها را بسازید. شما ورودی ها و نتایج انتظار می رود را تعریف می کنید.

**Human evals**استفاده از شرح دهندگان پرداخت، بر اساس مفید بودن,درست بودن,سوارگی و ایمنی,سانداردهای ارزیابی مدل Output. برای امتیازات خودکار,نفیکشی از وظایف باز، این استاندارد طلا است.$0.10-$۲.۰۰) و سرعت (چند ساعت تا چند روز)

```mermaid
graph TD
    subgraph Eval["Evaluation Landscape"]
        direction LR
        B["Benchmarks\n(MMLU, HumanEval)\nCheap, standardized\nGameable, stale"]
        C["Custom Evals\nYour task, your data\nHighest signal\nExpensive to build"]
        H["Human Evals\n(Chatbot Arena)\nGold standard\nSlow, costly"]
    end

    B -->|"rough model selection"| C
    C -->|"ambiguous cases"| H

    style B fill:#1a1a2e,stroke:#ffa500,color:#fff
    style C fill:#1a1a2e,stroke:#51cf66,color:#fff
    style H fill:#1a1a2e,stroke:#e94560,color:#fff
```

### چرا معیارها شکسته می شوند

سه مکانیسم منجر به نشان دادن شاخص تقسیم بندی می شود که دیگر توانایی واقعی را منعکس نمی کند.

**Data contamination。**訓練语料会抓取互联网──Benchmark 问题也在互联网──模型在训练期间看到了答案──这是不是传统意义上的骗局,实验室并非有意含有基准数据──但在网页规模的抓取使它们几乎不可能──

**Teaching to the test。**آزمایشگاه ها به منظور عملکرد معیار  بهینه سازی آموزش داده های ترکیبی می پردازند. اگر از داده های ترکیبی آموزش 5٪ انتخاب چندگانه به سبک MMLU باشد، مدل می تواند به شکل و توزیع پاسخ بپردازد.

**Saturation。**وقتی هر مدل مرزی در یک معیار بالا 85 تا 90 درصد را بدست آورد، این معیار توانایی تشخیص را متوقف می کند. 10 تا 15 درصد مشکلات باقی مانده ممکن است مبهم باشند، یا به دانش حوزه سرد نیاز داشته باشند.

### حيران کننده: 快速健康检查

پیچیدگی مدل اندازه گیری یک سری توکن ها وجود دارد. به شکل متوسط منفی، این شاخص احتمال ثبت است:

```math
\text{PPL} = \exp\left(-\frac{1}{N} \sum_i \log P(\text{token}_i \mid \text{context})\right)
```

گیج و گیج بودن برای 10 نشان می دهد مدل در معنای متوسط، مثل در هر نماد  موقعیت از 10 个选项均选择一样不确定──越低越好──GPT-2 在 WikiText-103 上的 گیج بودن 约为 30──GPT-3 约为 20──Llama 3 8B 约为 7──

گیج کننده بودن برای یک مدل مقایسه در یک مجموعه آزمایش مفید است، اما دارای نقاط ناب است. مدل می تواند از طریق پیش بینی معمول به کم گیج کننده بودن برسد، اما به طور بسیار نادر اما به طور مهم به یک مدل مهم نیست. همچنین نمی تواند دستورالعمل را به دنبال استدلال یا دقت واقعی توضیح دهد. آن را به عنوان یک بررسی عقلانی، نه نتیجه نهایی، بررسی کند.

### مدرک لیسانس به عنوان قاضی

استفاده از مدل های قوی برای ارزیابی 弱模型的输出―― ایده بسیار ساده است: GPT-4o یا کلاود سونت 根据 1-5 分评价 پاسخ درستگی٬ مفید بودن و ایمنی٬ استفاده از GPT-4o-mini 时, هر قضاوت هزینه حدود 0.01 دلار است، و ارتباط با قضاوت انسانی بسیار بالا است, اکثر وظایف حدود 80٪ موافقت دارند.

امتیاز دادن سریعتر از مدل خود مهمتر است. "درآمدی این پاسخ") باعث ایجاد تعداد صدای است. "درآمدی ساختاری را با عنوانات ایجاد می کند. "اگر پاسخ واقعی درست باشد و منبع آن به 5 درصد داده شود، اگر درست باشد اما منبع آن به 4 درصد داده شود، اگر بخشی درست باشد به 3 درصد داده شود"...

حالت شکست: مدل های قضاوت خواهد شد به نظر می رسد تعصب موقعیت (((در مقایسه های جفتی در میان اولین پاسخ) ✓ تعصب کلامی ((تصاویر طولانی تر) و خود ترجیح (((GPT-4 نسبت به GPT-4 نتایج با امتیاز بالاتر از نتایج کلاود برابر) ✓ روش缓解:随机化顺序、按长度归归归化、使用不同于被评估 模型的判断者──

### 基于成对比的ELO رتبه بندی

این روش Chatbot Arena است. به یک دستور مشابه دو پاسخ از مدل های مختلف را نشان می دهد. انسان ها یا قاضی LLM بهتر را انتخاب می کنند. از طریق هزاران بار مقایسه مانند، برای هر مدل رتبه بندی ELO محاسبه می شود.

امتیاز ELO: رتبه بندی نسبی نسبت به امتیاز مطلق قابل اعتماد تر، توان خوب برای پردازش روابط، و نسبت به مستقل به هر خروجی打分 نیاز به مقایسه کمتر است 就能收── تا اوایل سال 2026، Chatbot Arena رتبه بندی نشان می دهد GPT-4o、Claude 3.5 Sonnet 和 Gemini 1.5 Pro در لیست یکدیگر را به اندازه 20 امتیاز ELO.

```mermaid
graph LR
    subgraph ELO["ELO Rating Pipeline"]
        direction TB
        P["Prompt"] --> MA["Model A Output"]
        P --> MB["Model B Output"]
        MA --> J["Judge\n(Human or LLM)"]
        MB --> J
        J --> W["A Wins / B Wins / Tie"]
        W --> E["ELO Update\nK=32"]
    end

    style P fill:#1a1a2e,stroke:#0f3460,color:#fff
    style J fill:#1a1a2e,stroke:#e94560,color:#fff
    style E fill:#1a1a2e,stroke:#51cf66,color:#fff
```

### چارچوب های برابر

**lm-evaluation-harness**(EleutherAI): استاندارد با منبع باز چارچوب ارزیابی ٬ پشتیبانی از 200+ معیار ٬ با یک条命令即可让任意 Hugging Face 模型跑 MMLU、HellaSwag、ARC 等٬ با استفاده از آن

**RAGAS**: اختصاصی برای چارچوب ارزیابی لوله های RAG است.

**promptfoo**برای استفاده از تست های کنفیگری شده در مهندسی فوری، ارزیابی مبتنی بر کنفیگریشن انجام می شود. در YAML، موارد تست تعریف شده، برای چندین مدل اجرا، گزارش عبور/شکست حاصل می شود.

### ساخت مساوات سفارشی

این تنها ارزیابی مهم برای تولید است.

1. **Define the task。**模型到底应该做什么?要精确──"پاسخ به سوالات" 太模糊──"به توجه به ایمیل شکایت مشتری، نام محصول، دسته بندی مسئله و احساسات را استخراج کنید" 才是一个可以评估的任务──

2. **Create test cases。**نمونه اولیه حداقل 50 个, تولید حداقل 200 个. هر مورد آزمایش یک مورد است (دخول، انتظارات_خروجی) 对──包含边缘案例:空输入、adversarial inputs、ambiguous inputs、其他语言的 inputs──

3. **Define scoring。**نتایج ساختاری استفاده از تطابق دقیق。文本相似度 استفاده از BLEU/ROUGE。کوالتی باز استفاده از LLM به عنوان قاضی。کار های استخراج استفاده از F1。用权重组合多个指标。

4. **Automate。**هر ارزیابی می تواند با یک دستور اجرا شود. بدون مراحل دستی. برای پشتیبانی از نتایج ذخیره سازی با زمان مقایسه شده.

5. **Track over time。**单独一个评分分 没有意义――你需要趋势线――最后一次提示变化 后分数是否提升? 切换模型后是否回归?把评与提示 一起版本――

| Eval Type | 每次 judgment 成本 | 与人类的一致性 | 最适合 |
|-----------|------------------|----------------------|----------|
| Exact match | ~$0 | 100%（适用时） | Structured output、classification |
| BLEU/ROUGE | ~$0 | ~60% | Translation、summarization |
| LLM-as-judge | ~$0.01 | ~80% | Open-ended generation |
| Human eval | $0.10-$2.00 | N/A（即 ground truth） | Ambiguous、high-stakes tasks |


```figure
perplexity-loss
```

## ساختش
### 步骤 1: حداقل Eval 框架

定义核心抽象── یک مورد ارزیابی دارای ورودی٬ انتظارات خروجی و میتادادهای قابل انتخاب dict── یک امتیاز دهنده  دریافت پیش بینی و مرجع،并返回 0 تا 1 之间的分数──

```python
import json
from collections import Counter

class EvalCase:
    def __init__(self, input_text, expected, metadata=None):
        self.input_text = input_text
        self.expected = expected
        self.metadata = metadata or {}

class EvalSuite:
    def __init__(self, name, cases, scorers):
        self.name = name
        self.cases = cases
        self.scorers = scorers

    def run(self, model_fn):
        results = []
        for case in self.cases:
            prediction = model_fn(case.input_text)
            scores = {}
            for scorer_name, scorer_fn in self.scorers.items():
                scores[scorer_name] = scorer_fn(prediction, case.expected)
            results.append({
                "input": case.input_text,
                "expected": case.expected,
                "prediction": prediction,
                "scores": scores,
            })
        return results
```

### 步骤 2: امتیاز دادن به عملکردها

构建 دقیق مطابقت کن F1 و یک شبیه LLM- به عنوان قاضی امتیاز دهنده

```python
def exact_match(prediction, expected):
    return 1.0 if prediction.strip().lower() == expected.strip().lower() else 0.0

def token_f1(prediction, expected):
    pred_tokens = set(prediction.lower().split())
    exp_tokens = set(expected.lower().split())
    if not pred_tokens or not exp_tokens:
        return 0.0
    common = pred_tokens & exp_tokens
    precision = len(common) / len(pred_tokens)
    recall = len(common) / len(exp_tokens)
    if precision + recall == 0:
        return 0.0
    return 2 * (precision * recall) / (precision + recall)

def llm_judge_simulated(prediction, expected):
    pred_words = set(prediction.lower().split())
    exp_words = set(expected.lower().split())
    if not exp_words:
        return 0.0
    overlap = len(pred_words & exp_words) / len(exp_words)
    length_penalty = min(1.0, len(prediction) / max(len(expected), 1))
    return round(overlap * 0.7 + length_penalty * 0.3, 3)
```

### مرحله 3: سیستم رتبه بندی ELO

استفاده از بروزرسانی های ELO 实现 مقایسه های جفت بندی ٬ این دقیقاً سیستم Chatbot Arena برای مدل های رتبه بندی استفاده می شود٬

```python
class ELOTracker:
    def __init__(self, k=32, initial_rating=1500):
        self.ratings = {}
        self.k = k
        self.initial_rating = initial_rating
        self.history = []

    def _ensure_player(self, name):
        if name not in self.ratings:
            self.ratings[name] = self.initial_rating

    def expected_score(self, rating_a, rating_b):
        return 1 / (1 + 10 ** ((rating_b - rating_a) / 400))

    def record_match(self, player_a, player_b, outcome):
        self._ensure_player(player_a)
        self._ensure_player(player_b)

        ea = self.expected_score(self.ratings[player_a], self.ratings[player_b])
        eb = 1 - ea

        if outcome == "a":
            sa, sb = 1.0, 0.0
        elif outcome == "b":
            sa, sb = 0.0, 1.0
        else:
            sa, sb = 0.5, 0.5

        self.ratings[player_a] += self.k * (sa - ea)
        self.ratings[player_b] += self.k * (sb - eb)

        self.history.append({
            "a": player_a, "b": player_b,
            "outcome": outcome,
            "rating_a": round(self.ratings[player_a], 1),
            "rating_b": round(self.ratings[player_b], 1),
        })

    def leaderboard(self):
        return sorted(self.ratings.items(), key=lambda x: -x[1])
```

### 步骤 4: محاسبه پیچیدگی

استفاده از احتمالات نماد  محاسبه پیچیدگی¬¬ در عمل، شما از منطق های مدل در میان این ارزش ها را بدست خواهید آورد¬ در اینجا ما با توزیع احتمال شبیه سازی¬ می کنیم.

```python
import numpy as np

def perplexity(log_probs):
    if not log_probs:
        return float("inf")
    avg_neg_log_prob = -np.mean(log_probs)
    return float(np.exp(avg_neg_log_prob))

def token_log_probs_simulated(text, model_quality=0.8):
    np.random.seed(hash(text) % 2**31)
    tokens = text.split()
    log_probs = []
    for i, token in enumerate(tokens):
        base_prob = model_quality
        if len(token) > 8:
            base_prob *= 0.6
        if i == 0:
            base_prob *= 0.7
        prob = np.clip(base_prob + np.random.normal(0, 0.1), 0.01, 0.99)
        log_probs.append(float(np.log(prob)))
    return log_probs
```

### مرحله 5: نتایج جمع آوری شده

计算一次评估运行: متوسط 平均 门                                                                                                                                                                                                                                                         

```python
def summarize_results(results, threshold=0.8):
    all_scores = {}
    for r in results:
        for metric, score in r["scores"].items():
            all_scores.setdefault(metric, []).append(score)

    summary = {}
    for metric, scores in all_scores.items():
        arr = np.array(scores)
        summary[metric] = {
            "mean": round(float(np.mean(arr)), 3),
            "median": round(float(np.median(arr)), 3),
            "std": round(float(np.std(arr)), 3),
            "min": round(float(np.min(arr)), 3),
            "max": round(float(np.max(arr)), 3),
            "pass_rate": round(float(np.mean(arr >= threshold)), 3),
            "n": len(scores),
        }
    return summary

def print_summary(summary, suite_name="Eval"):
    print(f"\n{'=' * 60}")
    print(f"  {suite_name} Summary")
    print(f"{'=' * 60}")
    for metric, stats in summary.items():
        print(f"\n  {metric}:")
        print(f"    Mean:      {stats['mean']:.3f}")
        print(f"    Median:    {stats['median']:.3f}")
        print(f"    Std:       {stats['std']:.3f}")
        print(f"    Range:     [{stats['min']:.3f}, {stats['max']:.3f}]")
        print(f"    Pass rate: {stats['pass_rate']:.1%} (threshold >= 0.8)")
        print(f"    N:         {stats['n']}")
```

### مرحله 6: کامل خط لوله را اجرا کنید

همه چیز را به هم متصل کنید. یک وظیفه تعریف کنید، پرونده های تست ایجاد کنید، دو مدل را شبیه سازی کنید، ارزیابی ها را اجرا کنید، از مقایسه های جفتی محاسبه کنید.

```python
def demo_model_good(prompt):
    responses = {
        "What is the capital of France?": "Paris",
        "What is 2 + 2?": "4",
        "Who wrote Hamlet?": "William Shakespeare",
        "What language is PyTorch written in?": "Python and C++",
        "What is the boiling point of water?": "100 degrees Celsius",
    }
    return responses.get(prompt, "I don't know")

def demo_model_bad(prompt):
    responses = {
        "What is the capital of France?": "Paris is the capital city of France",
        "What is 2 + 2?": "The answer is four",
        "Who wrote Hamlet?": "Shakespeare",
        "What language is PyTorch written in?": "Python",
        "What is the boiling point of water?": "212 Fahrenheit",
    }
    return responses.get(prompt, "Unknown")

cases = [
    EvalCase("What is the capital of France?", "Paris"),
    EvalCase("What is 2 + 2?", "4"),
    EvalCase("Who wrote Hamlet?", "William Shakespeare"),
    EvalCase("What language is PyTorch written in?", "Python and C++"),
    EvalCase("What is the boiling point of water?", "100 degrees Celsius"),
]

suite = EvalSuite(
    name="General Knowledge",
    cases=cases,
    scorers={
        "exact_match": exact_match,
        "token_f1": token_f1,
        "llm_judge": llm_judge_simulated,
    },
)

results_good = suite.run(demo_model_good)
results_bad = suite.run(demo_model_bad)

print_summary(summarize_results(results_good), "Model A (concise)")
print_summary(summarize_results(results_bad), "Model B (verbose)")
```

مدل "خوب" پاسخ دقیق را می دهد. مدل "بد" فرضیات طولانی را می دهد. دقیقاً مطابق با آن می شود که شما چگونه نمره می گیرید.

### مرحله 7: تورنمنت ELO

در چند دور در مقایسه های جفت بین مدل های کار

```python
elo = ELOTracker(k=32)

for case in cases:
    pred_a = demo_model_good(case.input_text)
    pred_b = demo_model_bad(case.input_text)

    score_a = token_f1(pred_a, case.expected)
    score_b = token_f1(pred_b, case.expected)

    if score_a > score_b:
        outcome = "a"
    elif score_b > score_a:
        outcome = "b"
    else:
        outcome = "tie"

    elo.record_match("model_a_concise", "model_b_verbose", outcome)

print("\nELO Leaderboard:")
for name, rating in elo.leaderboard():
    print(f"  {name}: {rating:.0f}")
```

### مرحله 8: مقایسه گیج کننده

در مقایسه با سطح مختلف کیفیت

```python
test_text = "The quick brown fox jumps over the lazy dog in the garden"

for quality, label in [(0.9, "Strong model"), (0.7, "Medium model"), (0.4, "Weak model")]:
    log_probs = token_log_probs_simulated(test_text, model_quality=quality)
    ppl = perplexity(log_probs)
    print(f"  {label} (quality={quality}): perplexity = {ppl:.2f}")
```

## استفاده کن
### استفاده از ابزار ارزیابی (EleutherAI)

ابزار استاندارد برای اجرای معیارها در هر مدل

```python
# pip install lm-eval
# Command line:
# lm_eval --model hf --model_args pretrained=meta-llama/Llama-3.1-8B --tasks mmlu --batch_size 8

# Python API:
# import lm_eval
# results = lm_eval.simple_evaluate(
#     model="hf",
#     model_args="pretrained=meta-llama/Llama-3.1-8B",
#     tasks=["mmlu", "hellaswag", "arc_easy"],
#     batch_size=8,
# )
# print(results["results"])
```

### فوریfoo

استفاده از تست های مبتنی بر پیکربندی در مهندسی سریع.

```yaml
# promptfoo.yaml
providers:
  - openai:gpt-4o-mini
  - anthropic:claude-3-haiku

prompts:
  - "Answer in one word: {{question}}"

tests:
  - vars:
      question: "What is the capital of France?"
    assert:
      - type: contains
        value: "Paris"
  - vars:
      question: "What is 2 + 2?"
    assert:
      - type: equals
        value: "4"
```

### RAGAS برای ارزیابی RAG

```python
# pip install ragas
# from ragas import evaluate
# from ragas.metrics import faithfulness, answer_relevancy, context_precision
#
# result = evaluate(
#     dataset,
#     metrics=[faithfulness, answer_relevancy, context_precision],
# )
# print(result)
```

RAGAS 衡量通用 evals 会遗漏的内容: آیا پاسخ مدل بر اساس زمینه باز یافت شده است، نه فقط در معنای انتزاعی که آیا درست──

## تحویلش بده
本课会产出 `outputs/prompt-eval-designer.md`, این یک پرامپت قابل تکرار است که برای طراحی سوئیتهای ارزیابی سفارشی برای هر وظیفه ای استفاده می شود. به آن یک توصیف کار بدهید. این موارد تست را تولید می کند.

دوباره مياد بيرون`outputs/skill-llm-evaluation.md`، این یک چارچوب تصمیم گیری است که با توجه به نوع کار شما٬ بودجه و الزامات تاخیر٬ استراتژی ارزیابی مناسب را انتخاب می کند٬

## تمرین
1.  اضافه کردن یک امتیاز دهنده "تبصدی": با استفاده از همان ورودی  اجازه دهید مدل 5 بار اجرا شود، و میزان خروجی                                                                                                                                                                                                                                               

2.  گسترش ELO ردیابی، به آن پشتیبانی از چندین قاضی عملکردهای (تکمیل دقیق  F1 LLM- به عنوان قاضی) و برای آنها اضافه شده است.

3. برای یک وظیفه خاص ساخت مجموعه ارزیابی: طبقه بندی ایمیل ها را به 5 دسته بندی کنید. ایجاد 100 مورد آزمایش، شامل نمونه های مختلف و موارد کناری است.

4. 实现 تشخیص آلودگی: given determined one set of evalu questions 和 a training corpus, check has how much proportion of evalu questions (که تعداد سوالات ارزیابی را بررسی می کند) یا پارافراسی نزدیک) در میان داده های آموزشی وجود دارد.

5.  ساخت یک ابزار "مودل تفاوت" برای تعیین نتایج ارزیابی دو نسخه مدل، مشخص کنید که چه موارد خاصی از آزمایش  بهبود یافته، چه موارد برگشت، چه موارد باقی مانده است برای درک یک تغییر مفید یا مضر بسیار مهم است

## 关键术语
| Term | 人们的说法 | 它实际上的含义 |
|------|----------------|----------------------|
| MMLU | "The benchmark" | Massive Multitask Language Understanding，包含 57 个学科的 15,908 道 multiple choice questions，到 2025 年已在 88% 以上饱和 |
| HumanEval | "Code eval" | OpenAI 的 164 个 Python function-completion problems，只测试 isolated function generation |
| SWE-bench | "Real coding eval" | 来自 12 个 Python repos 的 2,294 个 GitHub issues，衡量包括 test generation 在内的 end-to-end bug fixing |
| Perplexity | "How confused the model is" | $\exp(-\mathop{\mathrm{avg}}(\log P(\text{token}_i \text{ given context})))$，越低表示模型给实际 tokens 分配的概率越高 |
| ELO rating | "Chess ranking for models" | 根据 pairwise win/loss records 计算的 relative skill rating，Chatbot Arena 用它对 100+ models 排名 |
| LLM-as-judge | "Using AI to grade AI" | 强模型按照 rubric 评价弱模型 outputs，与人类 judges 约 80% agreement，成本约 $0.01/judgment |
| Data contamination | "The model saw the test" | Training data 包含 benchmark questions，在不提升真实 capability 的情况下抬高分数 |
| Eval suite | "A bunch of tests" | 一个 versioned collection，由 (input, expected_output, scorer) triples 组成，用于衡量特定 capability |
| Pass rate | "What percentage it gets right" | Eval cases 中得分超过阈值的比例，比 mean score 更可操作，因为它衡量 reliability |
| Chatbot Arena | "Model ranking website" | LMSYS 平台，拥有 2M+ human preference votes，并通过 ELO ratings 生成最可信的 LLM leaderboard |

## 延伸阅读
- [Hendrycks et al., 2021 -- "Measuring Massive Multitask Language Understanding"](https://arxiv.org/abs/2009.03300)-- مقاله MMLU، با وجود این که هنوز هم بیشترین شاخص LLM را ذکر می کند
- [Chen et al., 2021 -- "Evaluating Large Language Models Trained on Code"](https://arxiv.org/abs/2107.03374)-- مقاله HumanEval OpenAI، روش ارزیابی تولید کد را تعیین کرد
- [Zheng et al., 2023 -- "Judging LLM-as-a-Judge"](https://arxiv.org/abs/2306.05685)-- برای استفاده از ارزیابی LLM ها تحلیل سیستماتیک LLM ها، از جمله تعصب موقعیت و تعصب کلامی
- [LMSYS Chatbot Arena](https://chat.lmsys.org/)-- پلتفرم مقایسه مدل های جمع آوری شده، دارای 2 میلیون رای، معتبر ترین رتبه بندی در واقع جهان LLM
