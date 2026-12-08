# مدل سازی پاداش و RLHF

> مردم نمی توانند برای پاسخ دستیار خوب دست نوشته پاداش عملکرد، اما آنها می توانند دو پاسخ مقایسه، و انتخاب بهتر است.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 05 (Sentiment), Phase 9 · 08 (PPO)
**Time:** ~45 分钟

## 问题

شما با هدف پیش بینی بعدی نشان داده شده اید  آموزش یک مدل زبان است٬ می تواند از زبان انگلیسی درست بنویسد٬ همچنین دروغ می گوید٬ و از انکار انکار انکار می کند٬ شما نمی توانید از طریق آموزش بیشتر اصلاح کنید٬

شما می خواهید یک* نشان پاداش*، نشان می دهد به دستور X، پاسخ A نسبت به پاسخ B بهتر است🏼 دست نوشته این عملکرد پاداش غیرممکن است。 کمک کننده نیست نشان بالا عبارت بسته است。 اما انسان می تواند دو محصول را مقایسه کند و ترجیحات را نشان دهد。 این می تواند در هزینه های پایین جمع آوری در مقیاس بزرگ باشد。

RLHF(Christiano et al. 2017; Ouyang et al. 2022) ترجیحات را به مدل پاداش تبدیل کنید، سپس با PPO  به منظور این پاداش  بهینه سازی LM。分三步:SFT → RM → PPO。 این یک ترکیب 20232025 سال برای ChatGPT、Claude、Gemini و سایر تمام LLM های هموار است。

تا سال 2026،PPO 步骤大多 توسط DPO (Phase 10 · 08) جایگزین می شود، زیرا ارزان تر است، و برای تنظیم خط بندی به تقریبا همان خوبی است. اما * مدل پاداش* 部分 هنوز هم بر روی هر نمونه بهترین N٬ هر RL از طریق لوله پاداش قابل تأیید، و همچنین هر مدل استدلال مدل پاداش فرآیند استفاده شده است.

## 概念

![Three-stage RLHF: SFT, RM training on pairwise prefs, PPO with KL penalty](../assets/rlhf.svg)

**Stage 1：Supervised Fine-Tuning（SFT）。**از مدل پایه پیش از آموزش 开始──在目标行为的人类编写示范 上细调(تبعات دنبال کردن دستورالعمل、 پاسخ های مفید و غیره)$\pi_{\text{SFT}}$مدل، به سمت رفتار خوب، اما هنوز فضای اعمال نامحدود وجود دارد.

**Stage 2：Reward Model training。**

- جمع کردن پیام ها$x$$(y_+, y_-)$, توسط انسان ها نشان داده شده برای y_+ 优于 y_-。
- مدل پاداش آموزش$R_\phi(x, y)$، بذارش$y_+$分配更高分数――
- خسارت:**Bradley-Terry pairwise logistic**:

  $L(\phi) = -\mathbb{E}[ \log \sigma(R_\phi(x, y_+) - R_\phi(x, y_-)) ]$

  $\sigma$در این زمینه، این روش به عنوان یک روش استاندارد برای انتخاب و انتخاب در RLHF مدرن نیز شناخته شده است.

- $R_\phi$معمولا از مدل SFT ابتداء می شود و در بالای آن یک سر مقیاس اضافه می شود.

**Stage 3：带 KL penalty、针对 RM 的 PPO。**

- از$\pi_{\text{SFT}}$سیاست آموزش اولیه$\pi_\theta$ نگه داشتن یک 结的 * مرجع* $\pi_{\text{ref}} = \pi_{\text{SFT}}$
- پاسخ$y$结束时的 پاداش:

  $r_{\text{total}}(x, y) = R_\phi(x, y) - \beta \cdot \mathrm{KL}(\pi_\theta(\cdot \mid x) \Vert \pi_{\text{ref}}(\cdot \mid x))$

  مجازات KL 防止 $\pi_\theta$هرچه بخواي$\pi_{\text{SFT}}$ این یک * تنظیم کننده * است، نه منطقه اعتماد سخت است.$\beta$معمولاً 0.01 تا 0.05
- استفاده از این پاداش 运行 PPO(درس 08)。 مزایای در مسیر سطح توکن بالا محاسبه می شود، اما RM فقط پاسخ کامل را می دهد 打分。

**为什么需要 KL？**بدونش، پپاو خیلی خوشحال می شه که راهبرد هک کردن پاداش رو پیدا کنه$\pi_\theta$保持在RM 训练过的多样性 附近──它是RLHF مهم ترین تک旋──

**2026 状态：**

- **DPO**(Rafailov 2023): الجبر شکل بسته قرار دادن مرحله 2+3 折叠成一个优先数据 上的监督损失──没有RM,没有PPO──只需要一小部分计算,就能在对齐基准上达到相同质量──Phase 10 · 08 会讲──
- **GRPO**(DeepSeek 20242025): تغییرات PPO، با استفاده از پایه های مرتبط با گروه  جایگزین انتقاد، پاداش از *verifier*  راه اندازی کد / پاسخ ریاضی مطابقت دارد) ، نه RM آموزش انسان.
- **Process reward models（PRMs）：**给部分解决方案 () 打分,用于RLHF 和 استدلال GRPO 变体──
- **Constitutional AI / RLAIF：**استفاده از اولویت های LLM، نه استفاده از انسان.


```figure
reward-model
```

## ساختش

در این درس از استفاده از انواع کوچک ترکیب شده ازپرسش و پاسخ، نشان دهنده برای字符串.RM یک نشان دهنده خطی مبتنی بر کیف توکن است.`code/main.py`

### مرحله اول: اطلاعات ارجاع مصنوعی

```python
PROMPTS = ["help me", "answer me", "explain this"]
GOOD_WORDS = {"clear", "specific", "kind", "thorough"}
BAD_WORDS = {"vague", "rude", "wrong", "short"}

def make_pair(rng):
    x = rng.choice(PROMPTS)
    y_good = rng.choice(list(GOOD_WORDS)) + " " + rng.choice(list(GOOD_WORDS))
    y_bad = rng.choice(list(BAD_WORDS)) + " " + rng.choice(list(BAD_WORDS))
    return (x, y_good, y_bad)
```

در واقع RLHF، این توسط برچسب های انسانی جایگزین می شود.`(prompt, preferred_response, rejected_response)` 完全 یکسان

### مرحله دوم: مدل پاداش برادلی-ترری

نمره خطی:`R(x, y) = w · bag(y)`آموزش به حداقل رساندن BT دو برابر از دست دادن روزنامه:

```python
def rm_train_step(w, x, y_pos, y_neg, lr):
    r_pos = dot(w, bag(y_pos))
    r_neg = dot(w, bag(y_neg))
    p = sigmoid(r_pos - r_neg)
    for tok, cnt in bag(y_pos).items():
        w[tok] += lr * (1 - p) * cnt
    for tok, cnt in bag(y_neg).items():
        w[tok] -= lr * (1 - p) * cnt
```

بعد از چندصد بار تازه شدن`w`به توکن های خوب حرف می زنم، به توکن های بد حرف حرف می زنم، به توکن های خوب حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های بد حرف می زنم، به توکن های منفی حرف می زنم.

### مرحله سوم: سیاست مشابه PPO در RM 之

ما از فرهنگ لغات ما یک نماد تولید می کنیم. ما از RM استفاده می کنیم تا به این نماد بدهیم.$\log \pi_\theta(\text{token} \mid \text{prompt})$, اضافه کردن مجازات KL-to-reference,并应用 کپی شده PPO جایگزین

```python
def rlhf_step(theta, ref, w, prompt, rng, eps=0.2, beta=0.1, lr=0.05):
    logits_theta = policy_logits(theta, prompt)
    probs = softmax(logits_theta)
    token = sample(probs, rng)
    logits_ref = policy_logits(ref, prompt)
    probs_ref = softmax(logits_ref)
    reward = dot(w, bag([token])) - beta * kl(probs, probs_ref)
    # ppo-style update on theta, treating reward as the return
    ...
```

### مرحله 4: مانیتور KL

هر بار تازه ترين مطلب دنباله دار$\mathrm{KL}(\pi_\theta \Vert \pi_{\text{ref}})$اگه اون بالا رفته باشه`~5-10`(به صورت ناتو 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 计 $\pi_{\text{SFT}}$خیلی دور$\beta$خیلی کم است، یا اینکه هک کردن پاداش داره شروع میشه، این مهم ترین تشخیص در RLHF واقعی است.

### مرحله 5: استفاده از ترکیب تولید TRL

درک کردن لوله اسباب بازی 后,下面是同一循环作为真实图书馆用户的写法──Hugging Face 的 [TRL](https://huggingface.co/docs/trl) مرحله 2 استفاده`RewardTrainer`مرحله 3`PPOTrainer`(内置 KL- به مرجع)

```python
# Stage 2: reward model from pairwise preferences
from trl import RewardTrainer, RewardConfig
from transformers import AutoModelForSequenceClassification, AutoTokenizer

tok = AutoTokenizer.from_pretrained("meta-llama/Llama-3.1-8B-Instruct")
rm = AutoModelForSequenceClassification.from_pretrained(
    "meta-llama/Llama-3.1-8B-Instruct", num_labels=1
)

# dataset rows: {"prompt", "chosen", "rejected"} — Bradley-Terry format
trainer = RewardTrainer(
    model=rm,
    tokenizer=tok,
    train_dataset=preference_data,
    args=RewardConfig(output_dir="./rm", num_train_epochs=1, learning_rate=1e-5),
)
trainer.train()
```

```python
# Stage 3: PPO against the RM with KL penalty to the SFT reference
from trl import PPOTrainer, PPOConfig, AutoModelForCausalLMWithValueHead

policy = AutoModelForCausalLMWithValueHead.from_pretrained("./sft-checkpoint")
ref    = AutoModelForCausalLMWithValueHead.from_pretrained("./sft-checkpoint")  # frozen

ppo = PPOTrainer(
    config=PPOConfig(learning_rate=1.41e-5, batch_size=64, init_kl_coef=0.05,
                     target_kl=6.0, adap_kl_ctrl=True),
    model=policy, ref_model=ref, tokenizer=tok,
)

for batch in dataloader:
    responses = ppo.generate(batch["query_ids"], max_new_tokens=128)
    rewards   = rm(torch.cat([batch["query_ids"], responses], dim=-1)).logits[:, 0]
    stats     = ppo.step(batch["query_ids"], responses, rewards)
    # stats includes: mean_kl, clip_frac, value_loss — the three PPO diagnostics
```

کتابخانه ميتونه براي تو سه کاري کنه`adap_kl_ctrl=True`实现 برنامه ایتافتیβ: اگر مشاهده شود KL 超过 `target_kl`,β 翻倍; اگر کمتر از نصف,β 减半.`policy`اشتراک گذاری پارامترها٬ سر ارزش با سیاست 位于同一个脊椎上`AutoModelForCausalLMWithValueHead`به عنوان یک سر MLP مقیاس اضافه کنید، به همین دلیل TRL می تواند گزارش های مختلف را ارائه دهد.`policy/kl`و`value/loss`

## 陷

- **Over-optimization / reward hacking。**RM نیست کامل$\pi_\theta$نتایج معادله ای با نمره بالا اما کیفیت پایین خواهد یافت. علائم: پاداش: افزایش بی نهایت و نمره ارزیابی انسانی: کاهش یا کاهش.$\beta$、 گسترش داده های آموزش RM
- **Length hacking。**در پاسخ های مفید 上训练的RMs 往往隐式 پاداش 长度――Politics 学会填充答案──补救:در پاسخ های مفید، یا استفاده از RLAIF RMs آگاه از طول――
- **RM 太小。**حداقل نیاز به سیاست ها و سیاست ها یکچنان بزرگ است.
- **KL tuning。**β 太低 → drift 和 پاداش هک کردن。β 太高 → سیاست 几乎不变。 استاندارد تکنیک استفاده از یک برای ثابت کردن در هر مرحله KL به منظور هدف * سازگار* β。
- **Preference-data noise。**حدود ۳۰ درصد از برچسب های انسانی دارای صدا یا مبهم هستند. از طریق داده های فیلتر شده توسط توافق،
- **Off-policy problems。**داده های PPO در اولین دوره 后会略略 خارج از سیاست ⋅ مانند درس 08 那样监控片分数

## استفاده کن

سال 2026 RLHF در بخش های زیر قرار دارد:

| Layer | Target | Method |
|-------|--------|--------|
| Instruction following, helpfulness, harmlessness | Alignment | DPO（Phase 10 · 08）优于 RLHF-PPO。 |
| Reasoning correctness（math, code） | Capability | 使用 verifier reward 的 GRPO（Phase 9 · 12）。 |
| Long-horizon multi-step tasks | Agentic | 在 steps 上使用 process reward models 的 PPO / GRPO。 |
| Safety / refusal behavior | Safety | RLHF-PPO with separate safety RM，或 Constitutional AI。 |
| Best-of-N at inference | Fast alignment | 在 decode time 使用 RM；不需要 policy training。 |
| Reward distillation | Inference compute | 在 frozen LM 顶部训练一个小的 “reward head”。 |

RLHF یک روش*** برای سال 2022-2024 است. تا سال 2026، تولید لوله های خط خطی به عنوان DPO-اولین هدف، PPO فقط برای مراحل شدید RM یا ایمنی مورد استفاده قرار می گیرد.

## تحویلش بده

保存为 `outputs/skill-rlhf-architect.md`:

```markdown
---
name: rlhf-architect
description: 为 language model 设计 RLHF / DPO / GRPO alignment pipeline，包括 RM、KL 和 data strategy。
version: 1.0.0
phase: 9
lesson: 9
tags: [rl, rlhf, alignment, llm]
---

给定一个 base LM、一个目标行为（alignment / reasoning / refusal / agent），以及 preference 或 verifier budget，输出：

1. Stage。SFT？RM？DPO？GRPO？并给出理由。
2. Preference or verifier source。Humans、AI feedback、rule-based、unit-test-pass 或 reward distillation。
3. KL strategy。Fixed β、adaptive β 或 DPO（implicit KL）。
4. Diagnostics。Mean KL、reward stability、over-optimization guard（holdout human eval）。
5. Safety gate。Red-team set、refusal rate、与 helpfulness RM 分开的 safety RM。

拒绝在没有 KL monitor 的情况下交付 RLHF-PPO。拒绝使用小于 target policy 的 RM。拒绝 length-only rewards。把任何没有留出 blind human-eval set 的 pipeline 标记为缺少 over-optimization protection。
```

## تمرین

1. **简单。**در`code/main.py`中用500 个合成优先对 训练 برادلی-ترری پاداش مدل──在 hold-out 的100 个对 上测量对准度──应该超过90%──
2. **中等。**استفاده کنید$\beta \in \lbrace 0.0, 0.1, 1.0 \rbrace$运行玩具PPO-RLHF循环──对每个值,绘制 RM سکور مقابل KL-to-reference over updates── کدام اجرا 发生奖励-hack?
3. **困难。**در همان بخش داده های ترجیحات 上实现 DPO ((پایز احتمال کاهش ترجیحات فرم بسته) ،并 با RLHF-PPO لوله در محاسبه استفاده و رسیدن به نمره نهایی RM 上对比。

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------|----------|
| RLHF | "Alignment RL" | 三阶段 SFT + RM + PPO pipeline（Christiano 2017, Ouyang 2022）。 |
| Reward Model (RM) | "The scoring net" | 通过 Bradley-Terry 拟合 pairwise preferences 学到的 scalar function。 |
| Bradley-Terry | "Pairwise logistic loss" | $P(y_+ \succ y_-) = \sigma(R(y_+) - R(y_-))$；标准 RM objective。 |
| KL penalty | "Stay near the reference" | reward 中的 $\beta \cdot \mathrm{KL}(\pi_\theta \Vert \pi_{\text{ref}})$；anti-reward-hacking regularizer。 |
| Reward hacking | "Goodhart's law" | Policy 利用 RM 缺陷；症状：reward 上升，human eval 持平。 |
| RLAIF | "AI-labeled preferences" | 标签来自另一个 LM 而非人类的 RLHF。 |
| PRM | "Process Reward Model" | 给 partial reasoning steps 打分；用于 reasoning pipelines。 |
| Constitutional AI | "Anthropic's method" | 由显式规则引导的 AI-generated preferences。 |

## 延伸阅读

- [Christiano et al. (2017). Deep Reinforcement Learning from Human Preferences](https://arxiv.org/abs/1706.03741) 开创 RLHF 的论文──
- [Ouyang et al. (2022). InstructGPT — Training language models to follow instructions with human feedback](https://arxiv.org/abs/2203.02155) ChatGPT 背后配方──
- [Stiennon et al. (2020). Learning to summarize with human feedback](https://arxiv.org/abs/2009.01325) بیشتر زود برای خلاصه استفاده شده RLHF。
- [Rafailov et al. (2023). Direct Preference Optimization](https://arxiv.org/abs/2305.18290) DPO;2026 سال پس از RLHF
- [Bai et al. (2022). Constitutional AI: Harmlessness from AI Feedback](https://arxiv.org/abs/2212.08073) RLAIF 和 خود انتقاد حلقه
- [Anthropic RLHF paper (Bai et al. 2022). Training a Helpful and Harmless Assistant](https://arxiv.org/abs/2204.05862) HH 论文。
- [Hugging Face TRL library](https://huggingface.co/docs/trl) درجه تولید `RewardTrainer`و`PPOTrainer`❖阅读 منبع مربی,理解 سازگار-KL 和 ارزش سر 细节──
- [Hugging Face — Illustrating Reinforcement Learning from Human Feedback](https://huggingface.co/blog/rlhf)توسط لامبرت، کاستریکاتو، فون وررا، هاوریلا  带图解的三阶段管道 经典 walkthrough。
- [von Werra et al. (2020). TRL: Transformer Reinforcement Learning](https://github.com/huggingface/trl) کتابخانه`examples/`有面向 Llama、Mistral 和 Qwen از آخر به آخر اسکریپت RLHF
- [Sutton & Barto (2018). Ch. 17.4 — Designing Reward Signals](http://incompleteideas.net/book/RLbook2020.pdf) فرضیه پاداش 视角;思考 پاداش هک کردن ⇒
