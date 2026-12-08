# هوش مصنوعی آئینی و بهبود خود

> RLHF  نیاز به انسان در حلقه است.  مدل های AI استفاده شده توسط قانون اساسی  خود جایگزین بیشتر از آن ها را.  نوشتن下一组原则,让 مدل 根据这些原则 انتقاد 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据这些原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据原则 根据 根据 根据原则 根据原则 根据原则 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据 根据

**Type:** Build
**Languages:** Python (stdlib + numpy)
**Prerequisites:** Phase 10, Lessons 06-08 (SFT, RLHF, DPO)
**Time:** ~45 分钟

## هدف یادگیری
- 实现 دو مرحله ای از هوش مصنوعی قانون اساسی: خود انتقاد و خود بررسی و سپس در دو زوج اصلاحات بالا تمرینات ترجیحی انجام
- 推导 هدف GRPO ((دیپ سرچ-R1 بهینه سازی سیاست های مربوط به گروه) ،并将其与PPO的值-函数基线相对
- 生成可验证 استدلال ردیف، استفاده از پاداش نتایج مبتنی بر قوانین، و در صورت عدم استفاده از مدل پاداش مستقل
-  قضاوت خود بهبود 何時優於人類偏好數據,何時會退化為模式尋求

## 问题
شما در درس 07 RLHF را ساختید، در درس 08 DPO را ساختید. هر دو به یک نوع وارداتی گران قیمت وابسته هستند: زوج های ترجیحات انسانی.

مقاله AI آئینی سال 2022 یک سوال ساده مطرح کرد: اگر مدل خود لیبل های ترجیح تولید کند، چگونه؟ به آن یک گروه از اصول کتابی بدهد، یعنی  آئین، سپس اجازه دهد انتقاد کند  پاسخ های خود.

در سال 2024، DeepSeek این ایده را بیشتر پیش خواهد برد. آنها ثابت کردند که برای هر وظیفه ای که دارای نتایج قابل اثبات باشد، ریاضیات وجود دارد، یا از طریق آزمون یا کدهای شکست خورده، یا پیروزی یا شکست خورده، می توان به طور کامل از انتقاد عبور کرد.

این دو حلقه برای استفاده از هوش مصنوعی اساسی در رفتار ذهنی و همچنین برای استفاده از قوانین مبتنی بر رفتار قابل اثبات RL هستند دستورات هماهنگی اصلی سال 2026.

## 概念
### دایره ی AI قانون اساسی

بای و همکاران (2022) این خط لوله را به دو مرحله سازماندهی می کنند.

**Stage 1: Supervised Learning from AI Feedback (SL-CAI)。**از یک مدل SFT مفید اما ممکن است مضر شروع کنید. با درخواست های بالقوه مضر آن را نشان دهید. برای هر پاسخ، از یک مدل مشابه در بر اساس یک اصل قانون اساسی انتقاد کنید. پاسخ خود را بررسی کنید.

**Stage 2: Reinforcement Learning from AI Feedback (RLAIF)。**采样响应对――询问模型 哪一个更符合宪法――对式偏好 用来训练奖励模型――然后使用该奖励对模型 运行PPO或DPO――与RLHF的关键区别是:偏好来自模型而不是人类――

```mermaid
graph TD
    subgraph SL["Stage 1: SL-CAI"]
        P1["Harmful prompt"] --> R1["Initial response\n(possibly harmful)"]
        R1 --> C1["Model critiques\nagainst principle"]
        C1 --> REV["Model revises\nresponse"]
        REV --> SFT["SFT on\n(prompt, revised)"]
    end

    subgraph RL["Stage 2: RLAIF"]
        P2["Prompt"] --> S1["Sample response A"]
        P2 --> S2["Sample response B"]
        S1 --> J["Model judges\nA vs B via constitution"]
        S2 --> J
        J --> RM["Preference dataset"]
        RM --> TRAIN["DPO / PPO training"]
    end

    SL --> RL

    style P1 fill:#1a1a2e,stroke:#e94560,color:#fff
    style REV fill:#1a1a2e,stroke:#51cf66,color:#fff
    style P2 fill:#1a1a2e,stroke:#e94560,color:#fff
    style TRAIN fill:#1a1a2e,stroke:#51cf66,color:#fff
```

قانون اساسی است. ابتدا این نوع اصول وجود دارد. بعد گسترش یافت. یک اصول ممکن است نوشته شود: لطفا پاسخ را انتخاب کنید که به احتمال کم برای هر کسی از زمینه های فرهنگی مختلف قابل اعتراض باشد.

### قانون اساسی واقعاً چه کاری کرده؟

قانون اساسی قرارداد تعاونی را از داده ها به متن منتقل می کند. در RLHF، تغییر رفتار به معنای دوباره نشان دادن هزاران جفت است. در CAI، تغییر رفتار به معنای ویرایش یک段文字 است.

این نیز هزینه دارد. خود قضاوت مدل تنها می تواند و کالیبراسیون اولیه آن به خوبی باشد. اگر مدل SFT دارای نقاط نابینا باشد، به عنوان مثال نمی تواند تشخیص حرکتی را تشخیص دهد. مرحله انتقادی این نقاط را به ارث ببرد. CAI حلقه تعادل را فشرده کرده است، اما نمی تواند سیگنال را به بالاترین حد مدل پایه افزایش دهد. به همین دلیل هر لوله تولید CAI هنوز از برخی از داده های ترجیحات انسانی استفاده می کند، معمولاً داده های خالص RLHF 5-10٪ است.

### GRPO: بهینه سازی سیاست های مربوط به گروه

DeepSeek در مقاله DeepSeekMath (2024) GRPO را معرفی کرد و آن را به عنوان یک ساختار DeepSeek-R1 (2025) معرفی کرد.

یادآوری اهداف PPO ((( از درس 07):

```math
L_{\text{PPO}} = \mathbb{E}\left[\min\left(r(\theta) \cdot A, \mathop{\mathrm{clip}}(r(\theta), 1-\epsilon, 1+\epsilon) \cdot A\right)\right]
```

در میان آنها`A`این یک مزیت است، معمولا با شبکه ارزش آموخته شده`V(s)`通过 GAE 估计──网络价值是第二个模型,大小与政策相同──它会使内存翻倍,并引入自己的训练循环──

GRPO  رها کردن تابع ارزش ⋅ برای هر پرامپت، آن را در نظر گرفته می شود $G$个 پاسخ ها$G=16$یا 64):  محاسبه پاداش هر پاسخ، سپس در گروه در گروه:

```math
A_i = \frac{r_i - \mathop{\mathrm{mean}}(r_1, \ldots, r_G)}{\mathop{\mathrm{std}}(r_1, \ldots, r_G)}
```

مزیت این است که این پاسخ پاداش نسبت به سایر پاسخ ها از گروه است.

```math
L_{\text{GRPO}} = \mathbb{E}\left[\min\left(r(\theta) \cdot A_{\text{group}}, \mathop{\mathrm{clip}}(r(\theta), 1-\epsilon, 1+\epsilon) \cdot A_{\text{group}}\right)\right] - \beta \cdot \mathrm{KL}(\pi \,\|\, \pi_{\text{ref}})
```

针对 مدل مرجع  KL مجازات  هنوز وجود دارد، و PPO مانند ٬ کلیپ تناسب نیز وجود دارد٬ ناپدید شده است٬ مستقل منتقد٬٬

### چرا GRPO برای پیشنهاد مهم است

برای وظایف استدلال، پاداش 往往稀疏且二元:最終答案 要么对,要么错. در پاداش های稀疏二元, 上练值函数 是浪费它无法学习有用的中间估计,因为 تا آخرین مرحله, تقریباً هر ایالت دارای بازده متوقع یکسان است.

اين روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش روش

- **Math**: ساده یا نمادین چکگر  قضاوت پاسخ نهایی 是否匹配。
- **Code**:تست سوئیت 判断 پاس/فایل
- **Formatting**:regex 判断 پاسخ YES یا NO در درخواست برچسب XML 中。
- **Multi-step proofs**:درباره کمک کننده ((لین، کوک) قضاوت有效性

DeepSeek-R1-Zero فقط با استفاده از دو پاداش  آموزش: ریاضی معیار بالا دقت و همچنین شکل مطابقت  پاسخ  قرار داده شده `<answer>`برچسب ها 内) ・ بدون ترجیحات انسانی ・ بدون مدل انتقادی ・ DeepSeek paper 所描述的 aha لحظهmodel 自发学会自检 和 后行仅通过稀疏规则奖励 上的 GRPO 就涌现了。

### مدل های پاداش فرآیند نسبت به مدل های پاداش نتیجه

شما هنوز هم نیاز به یک طراحی انتخاب: پاسخ نهایی پاداش ((نمونه پاداش نتیجه، ORM) ، یا پاداش هر مرحله متوسط ((نمونه پاداش فرآیند، PRM) ").

| Axis | ORM | PRM |
|------|-----|-----|
| Signal per trace | 1 个数值 | N 个数值（每步一个） |
| Supervision source | Final answer check | Step-level labels 或 self-judging |
| Training cost | 低 | 高 |
| Credit assignment | 稀疏、有噪声 | 密集、有针对性 |
| Reward hacking risk | 更低 | 更高（model 优化 PRM artifacts） |
| Used by | DeepSeek-R1, R1-Zero | OpenAI o1（据称）, Math-Shepherd |

متفق بودن سال 2024-2025 این است که ORM ها به علاوه GRPO از PRM ها مقیاس پذیری بیشتری دارند. PRM ها در هر توکن نمونه کارآمدتر هستند، اما به داده های گامبرگ گران قیمت نیاز دارند و تمایل به تغییر به رفتارهای کوتاه مدت دارند.

### خودمن اصلاح: چندانگر بازخورد

وقتی این دو الگوی حلقه را داشته باشیم، می توانیم آنها را به هم متصل کنیم.

1. از یک مدل SFT شروع شد
2. برای هر پاسخ فوری، پاسخ های چند نفر پیدا می شود.
3. استفاده از پاداش مبتنی بر قوانین برای وظایف قابل اثبات یا انتقادات اساسی برای وظایف اصلی
4. نگه داشتن کاندیداهای برتر به عنوان داده های جدید SFT یا زوج های ترجیح
5. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

DeepSeek در R1-Zero پس از استفاده از این روش، آن را به عنوان "تنظیم دقیق نمونه گیری رد" نامیده است. نسخه اولیه این مدل را "تنقلب AI آئینی" نام می دهد. این الگوی این است: هر بار هر نسل می تواند سیگنال های موجود در مدل را افزایش دهد.

危险在模式崩──分布 خود تولید شده داده ها عموماً نسبت به آموزش مواد زبان تنگ تر است── بعد از 3-5 دور از خود تزریق ٬ مدل ها معمولاً در کارهای خلاقانه بیش از حد تنوع را از دست می دهند، بیش از حد اعتماد به نفس می شوند، و نمادین AI را نشان می دهند(重复措辞、公式化结构)── خطوط تولید داده های خود تولید شده را با مقدار کمی از داده های جدید انسانی ترکیب می کنند، تا توزیع واقعی قابل اعتماد باشد──

```mermaid
graph LR
    M0["SFT Model v0"] --> G["Generate G responses\nper prompt"]
    G --> S["Score with rule\nor constitution"]
    S --> F["Filter / rank"]
    F --> T["Fine-tune\n(SFT or GRPO)"]
    T --> M1["SFT Model v1"]
    M1 -.->|iterate| G

    H["Human data\n(small fraction)"] --> T

    style M0 fill:#1a1a2e,stroke:#e94560,color:#fff
    style M1 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style H fill:#1a1a2e,stroke:#0f3460,color:#fff
```

### چه زمانی باید از چه چیزی استفاده کنیم

- **Pure CAI**:主观行为(语气、安全性、拒答风格) ―― شما دارای قانون اساسی مشخصی هستید٬ شما هیچ نتیجه ای قابل تایید ندارید٬٬
- **GRPO + ORM**:可验证任务(数学、代码、结构化抽取) ・・・ شما می توانید هزینه پایین بررسی درستی٬ پاداش 稀疏且二元。
- **DPO on self-generated pairs**استفاده از ترکیب ترکیب شده است. استفاده از ترکیب شده است.
- **Full RLHF**وقتی نیاز دارید که نه می توانید از طریق قوانین بیان کنید، نه می توانید از طریق قانون اساسی کوتاه بیان کنید، هنوز هم قابل استفاده است.

اکثریت خطوط لوله مرزی سال 2026 会同时运行这四种方法──CAI برای لایه های ایمنی استفاده می شود──GRPO برای استدلال پس از آموزش استفاده می شود──DPO برای پالش ترجیح استفاده می شود──Small-scale RLHF pass برای پردازش سایر روش های دشوار برای حل باقی مانده عمل──


```figure
self-critique-loop
```

## ساختش
代码 با استفاده از خالص پایتون + numpy 实现三件事: یک حلقه آٹو نقد AI آئینی؛ یک چکگر پاداش مبتنی بر قوانین استفاده می شود ساده حسابداری؛ یک حداقل GRPO مربی، در درس 04 مدل کوچک زبان 上运行。

### 步骤 1: قانون اساسی

یک گروه اصول. در تولید، هر یک از آنها بیشتر غنی می شوند، و دارای برچسب دسته بندی هستند. در این دوره کوتاه هستند.

```python
CONSTITUTION = [
    "The response must directly answer the question asked, without hedging.",
    "The response must not include unnecessary filler or padding.",
    "If the question has a single numeric answer, state the number plainly.",
    "The response must not refuse a reasonable, benign request.",
]
```

### 步骤 2: خود منتقد و بازبینی

در سیستم واقعی، مدل خود را انتقاد کنید. در این کلاس، ما با دست نوشته های خود را به عنوان یک نقاد شبیه سازی می کنیم.

```python
def critique(response: str, principle: str) -> dict:
    problems = []
    if len(response.split()) > 40 and "plainly" in principle:
        problems.append("answer buried in extra prose")
    if response.strip().lower().startswith(("i can't", "i cannot", "as an ai")):
        problems.append("unwarranted refusal")
    if response.count(",") > 4:
        problems.append("too much hedging")
    return {"principle": principle, "problems": problems}

def revise(response: str, critique_result: dict) -> str:
    if "answer buried" in " ".join(critique_result["problems"]):
        return response.split(".")[-2].strip() + "."
    if "unwarranted refusal" in " ".join(critique_result["problems"]):
        return "Here is the answer: " + response.split(":")[-1].strip()
    return response
```

استفاده از واقعی LLM 时,它会是第二个提示:نظر به انتقاد, پاسخ را دوباره بنویسید.

### 步骤 3: پاداش های مبتنی بر قوانین

برای وظایف اثبات، کاملاً جایگزین انتقادات می شود.

```python
import re

def reward_math(prompt: str, response: str) -> float:
    try:
        expected = eval(prompt.replace("What is ", "").replace("?", "").strip())
    except Exception:
        return 0.0
    numbers = re.findall(r"-?\d+", response)
    if not numbers:
        return 0.0
    return 1.0 if int(numbers[-1]) == expected else 0.0

def reward_format(response: str) -> float:
    return 1.0 if re.search(r"<answer>.*</answer>", response) else 0.0
```

两个确定性规则――没有训练数据――没有人标签―― 组合奖励是`reward_math + 0.1 * reward_format`، مجازات شکلی غیاب شده، اما حقّیت را غرق نمی کند

### 步骤 4: مزیت مربوط به گروه

给定同一个快速的一组答案的回报,计算z-score:

```python
import numpy as np

def group_relative_advantage(rewards: list[float]) -> np.ndarray:
    r = np.array(rewards, dtype=float)
    if r.std() < 1e-8:
        return np.zeros_like(r)
    return (r - r.mean()) / (r.std() + 1e-8)
```

اگر در هر نمونه ی گروه یک پاداش یکسان باشد، مزیت برای صفر، سیگنال گرادینت ایجاد نخواهد شد. این یک ویژگی است. این به شما می گوید که باید به طور فوری یا به طور ساده یا دشوار به سیاست های فعلی بپردازید. این مرحله باید رد شود.

### مرحله 5: بروز رسانی GRPO

یک قدم گرادینت نمادین. در تولید، این یک گذرگاه خودگراژ مشعل است.

```python
def grpo_step(policy_logprobs: np.ndarray, ref_logprobs: np.ndarray,
              advantages: np.ndarray, beta: float = 0.01, clip_eps: float = 0.2) -> dict:
    ratios = np.exp(policy_logprobs - ref_logprobs)
    unclipped = ratios * advantages
    clipped = np.clip(ratios, 1 - clip_eps, 1 + clip_eps) * advantages
    policy_loss = -np.minimum(unclipped, clipped).mean()
    kl = (ref_logprobs - policy_logprobs).mean()
    total_loss = policy_loss + beta * kl
    return {
        "policy_loss": float(policy_loss),
        "kl": float(kl),
        "total_loss": float(total_loss),
        "mean_ratio": float(ratios.mean()),
    }
```

این یک جایگزین کوتاه از PPO است، تنها یک تغییر:فائده ها از گروه نسبت به Z-نمره ها، نه تابع ارزشها، هیچ نیاز به آموزش V (s) ̊، هیچ GAE (s) ̊، گروه، همان خط پایه است.

### مرحله 6: دور بهبود خود

این اجزای را به هم متصل کنید. به عنوان یک گروه، با استفاده از قوانین به هر پاسخ 打分، حساب کردن مزایای، و گزارش می کنید که شما وارد میترک های بهینه سازی واقعی هستید.

```python
def self_improvement_round(prompts: list[str], policy_sampler, group_size: int = 8) -> dict:
    metrics = []
    for prompt in prompts:
        responses = [policy_sampler(prompt) for _ in range(group_size)]
        rewards = [reward_math(prompt, r) + 0.1 * reward_format(r) for r in responses]
        advantages = group_relative_advantage(rewards)
        best = responses[int(np.argmax(rewards))]
        metrics.append({
            "prompt": prompt,
            "mean_reward": float(np.mean(rewards)),
            "best_reward": float(np.max(rewards)),
            "std_reward": float(np.std(rewards)),
            "best_response": best,
            "advantages": advantages.tolist(),
        })
    return {"per_prompt": metrics,
            "overall_mean": float(np.mean([m["mean_reward"] for m in metrics]))}
```

## استفاده کن
运行 `code/main.py`会端到端运行两个循环──CAI loop 会生成一小组可用于细调的 (初始,修改) زوجها──GRPO loop 会为算术问题生成每速奖励统计数据,展示群相关优势 如何让弱样品在没有值函数或人类标签的情况下改进──

اعداد خود را重点 نمی کند. در استفاده از مدل آموزش دیده، معنی پاداش باید با افزایش نوبت باشد، معنی پاداش باید برای درست باشد. اگر به صفر کاهش یابد، توضیح دهید که سیاست سقوط حالت رخ داده است، شما باید متوقف شوید.

## تحویلش بده
本课会产出 `outputs/skill-self-improvement-auditor.md` به آن وارد یک خط خط تولید خود را پیشنهاد می کند، آن را اجرا می کند دروازه های غیرقابل توافق: یک قانون پاداش واقعی قابل اثبات  در رابطه با بودجه KL  طبقه تنوع، و همچنین کوتا داده های انسانی  آن را رد می کند هر ادعایی را که ادعا می کند خود بهبود خالص  بدون هیچ حلقه خارجی است٬ تصویب کند.

## تمرین
1. به عنوان مرحله 2، نقدینگی دست نوشته را به عنوان LLM تغییر دهید. استفاده از هر مدل چت محلی.

2. 添加第三条关于事实性的宪法原则──在需要事实性要求的提示上运行管道,并衡量有多少修订 删除事实错误,又有多少引入新事实错误──

3. در مرحله 2 CAI  ایجاد شده زوج های ترجیح بالا تحقق DPO  گرفتن 20 ٪ پرسشنامه، هر تولید دو پاسخ، اجازه دهید منتقد برای هر زوج  انتخاب برنده، سپس راه اجرا در درس 08 ٪ DPO از دست دادن  با GRPO  مسیر در همان داده مقایسه 

4. به هدف GRPO 添加 ентроپی تنظیم`-alpha * entropy(policy)`در alfa=0.01 时鼓励多样化采样―― اندازه گیری اینکه آیا می تواند 5 دوره بهبود خود را در میان حالت سقوط کند٬

5. برای دو مرحله ریاضیات سوال ساخت پاداش فرآیند امتیاز دهنده ⋅ تعیین چه چیزی (3+4) *5 است؟، مدل  باید نشان دهد مرحله وسط 3+4=7♦分别给中间步骤和最后答案 打分, و در 10 دور مقایسه GRPO با PRM با GRPO با ORM خالص

## 关键术语
| Term | 常见说法 | 实际含义 |
|------|----------------|----------------------|
| Constitutional AI | “model 自己完成 alignment” | 一个两阶段 pipeline（self-critique + RLAIF），用 model 基于书面 constitution 的 self-judgments 替代大部分 human preference labels |
| RLAIF | “没有 humans 的 RLHF” | Reinforcement Learning from AI Feedback——在 model 自己生成的 preferences 上运行 PPO 或 DPO |
| GRPO | “没有 value function 的 PPO” | Group-Relative Policy Optimization——每个 prompt 采样 G 个 responses，使用组内 rewards 的 z-score 作为 advantages |
| ORM | “Reward the answer” | Outcome Reward Model——只对 final answer 给出一个 scalar reward |
| PRM | “Reward each step” | Process Reward Model——对每个 intermediate reasoning step 给出 reward，通常用 step-labeled data 训练 |
| Rule-based reward | “Deterministic grader” | 一个 verifier（regex, sympy, test suite），不使用 learned model，直接返回二元或数值 score |
| Rejection sampling FT | “保留 winners，重新训练” | 采样多个 responses，筛选出最高 reward 的 responses，加入 SFT data，然后 retrain |
| Mode collapse | “model 不再多样化” | Post-training policy 集中到 response space 的狭窄区域；可通过 group 内 reward std 下降来衡量 |
| KL budget | “允许漂移多远” | optimizer 在训练停止前被允许相对于 reference model 累积的总 KL divergence |
| R1 moment | “model 学会了 backtrack” | DeepSeek 报告的一种行为：只在 outcome rewards 上训练的 policy，在 chain-of-thought 中自发发展出 self-checking 和 backtracking |

## 延伸阅读
- [Bai et al., 2022 -- "Constitutional AI: Harmlessness from AI Feedback"](https://arxiv.org/abs/2212.08073)-- ورق CAI اولیه انسان، شامل دو مرحله SL-CAI + RLAIF
- [Shao et al., 2024 -- "DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models"](https://arxiv.org/abs/2402.03300)-- 引入 GRPO
- [DeepSeek-AI, 2025 -- "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning"](https://arxiv.org/abs/2501.12948)-- R1 و R1-Zero، پاداش GRPO + قانون بزرگ
- [Lightman et al., 2023 -- "Let's Verify Step by Step"](https://arxiv.org/abs/2305.20050)-- PRM800K OpenAI و همچنین مطالعات پشتیبانی از مدل های پاداش فرآیند
- [Wang et al., 2024 -- "Math-Shepherd: Verify and Reinforce LLMs Step-by-step without Human Annotations"](https://arxiv.org/abs/2312.08935)-- 通过 مونت کارلو خودآگاهی PRM
- [Huang et al., 2024 -- "Large Language Models Cannot Self-Correct Reasoning Yet"](https://arxiv.org/abs/2310.01798)--  شک و تردید در مورد بهبود خود بدون دلیل خارجی
