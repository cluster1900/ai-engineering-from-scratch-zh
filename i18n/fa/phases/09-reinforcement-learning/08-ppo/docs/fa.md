# بهینه سازی سیاست های نزدیک (PPO)

> A2C در یک بار در حال بروز رسانی است و هر انتشار را رها می کند. با استفاده از نسبت اهمیت کاهش یافته، gradient سیاست را در بر می گیرد، بنابراین می توانید در یک دسته داده ها 10+ دوره انجام دهید، و اجازه ندهید سیاست ها منفجر شوند. Schulman et al. (2017)، تا سال 2026، هنوز هم الگوی استاندارد سیاست-گریادینت است.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 9 · 06 (REINFORCE), Phase 9 · 07 (Actor-Critic)
**Time:** ~75 分钟

## 问题

A2C ((درسی 07) در سیاست است$\mathbb E_{\pi_\theta}[A \cdot \nabla \log \pi_\theta]$需要从*当前* $\pi_\theta$بعد از يه بار تازه شدن،$\pi_\theta$.در حال حاضر داده های شما که قبلا استفاده کرده اید غیر از سیاست است

پخش کردن بسیار گران است. در Atari بالا، از طریق 8 envs × 128 مرحله یک بار پخش کردن = 1024 مرحله انتقال و همچنین زمان محیط 10 ثانیه.

بهینه سازی سیاست های منطقه اعتماد (TRPO, Schulman 2015) اولین اصلاحات است:约束每次更新,使旧政策和新政策 之间的 KL تفاوت 保持在 $\delta$در نظرش خیلی خوب است، اما هر بار تازه شدن به یک راه حل کنجوجت گراژینتی نیاز دارد.

PPO(Schulman et al. 2017) با یک هدف ساده کوتاه  جایگزین منطقه اعتماد سخت است 约束──只多一行代码── هر بار انتشار 十个时代──不需要结合梯度──理论保证足够好──九年后,它仍然是从 MuJoCo到RLHF的默认政策-gradent 算法──

## 概念

![PPO clipped surrogate objective: ratio clipping at 1 ± ε](../assets/ppo.svg)

**Importance ratio。**

```math
r_t(\theta) = \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\text{old}}}(a_t \mid s_t)}
```

این نسبت احتمال بین سیاست جدید و سیاست های جمع آوری داده است.$r_t = 1$نشان دادن هیچ تغییراتی نیست$r_t = 2$اظهار نظر جدید 选择 $a_t$احتمال دو برابر سیاست های قدیمی است.

**Clipped surrogate。**

```math
L^{\text{CLIP}}(\theta) = \mathbb{E}_t \left[ \min\left( r_t(\theta) A_t, \mathop{\mathrm{clip}}(r_t(\theta), 1-\epsilon, 1+\epsilon) A_t \right) \right]
```

دو موضوع:

- اگر مزیت$A_t > 0$, و نسبت 试图 رشد تا بیش از $1 + \epsilon$، کلپ می کنه درجه بندی فشار را ثابت کنه .$+\epsilon$.بعد از اون
- اگر مزیت$A_t < 0$، و نسبت 试图降到 $1 - \epsilon$زیر: یعنی ما یک عمل بد را نسبت به سیاست های قبلی کمتر انجام می دهیم، کلپ را به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور کلی به طور قابل توجهی به طور قابل توجهی به طور قابل توجهی به طور قابل توجهی به طور قابل توجهی به طور قابل توجهی به طور قابل توجهی به طور قابل توجهی به طور قابل قابل قابل قابل قابل به طور قابل به طور قابل به طور قابل به طور قابل به طور قابل به طور قابل به طور قابل به طور به طور به طور قابل به طور به طور قابل قابل به طور به طور به طور قابل به طور به طور به طور به طور به طور به طور قابل قابل قابل قابل قابل قابل به طور به طور به طور به طور به طور به طور به طور به طور به طور قابل قابل به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور قابل قابل قابل به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور قابل قابل به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور به طور قابل به طور به طور به طور قابل به طور به طور به طور به طور به طور به طور به طور قابل قابل به طور به طور به طور به.$-\epsilon$.بعد از اون

`min`处理另一个方向: اگر نسبت 已经朝*有益*方向移动, شما هنوز هم دریافت Gradient( نخواهد در یک طرف منفی برای شما) 

典型值是 $\epsilon = 0.2$✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿$r_t$تابع: یک تابع قطعه ای خطی، در یک طرف خوب، در یک طرف بد، در یک طرف بد، در یک طرف پایین.

**完整的 PPO loss。**

```math
L(\theta, \phi) = L^{\text{CLIP}}(\theta) - c_v \cdot (V_\phi(s_t) - V_t^{\text{target}})^2 + c_e \cdot H(\pi_\theta(\cdot \mid s_t))
```

ساختار بازیگر-انتقادگر مشابه A2C:$c_v = 0.5$$c_e = 0.01$$\epsilon = 0.2$

**训练循环。**

1. 跨 $N$个 موازی محیط، هر运行 $T$قدم ها جمع$N \times T$个过渡――
2. 计算优点 (GAE) ،并把它们结为常量――
3. .$\pi_{\theta_{\text{old}}}$结为当前 $\pi_\theta$عکس فوری
4. برای$K$个时代,对每个 `(s, a, A, V_target, log π_old(a|s))`از دسته کوچکی:
   - 计算 $r_t(\theta) = \exp(\log \pi_\theta(a \mid s) - \log \pi_{\text{old}}(a \mid s))$
   -  اپلیکیشن $L^{\text{CLIP}}$+ از دست دادن ارزش + انتروپیا
   - مرحله درجه ای...
5. 抛弃 اجرا. 返回 مرحله 1.

$K = 10$و 64 از مجموعه های کوچک یک گروه از استاندارد هایپرمتر است.

**KL-penalty 变体。**در اصل مقالات پیشگوئی شده است که یک راه حل جایگزین با استفاده از مجازات KL سازگار:$L = L^{\text{PG}} - \beta \cdot \mathrm{KL}(\pi_\theta \Vert \pi_{\text{old}})$، از جمله$\beta$طبق مشاهده KL 调整──Clipping 版本成为主流; KL 变体在RLHF保留下来(((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((


```figure
ppo-clip
```

## ساختش

### مرحله اول: در زمان پخش`log π_old(a | s)`

```python
for step in range(T):
    probs = softmax(logits(theta, state_features(s)))
    a = sample(probs, rng)
    s_next, r, done = env.step(s, a)
    buffer.append({
        "s": s, "a": a, "r": r, "done": done,
        "v_old": value(w, state_features(s)),
        "log_pi_old": log(probs[a] + 1e-12),
    })
    s = s_next
```

عکس عکس تنها در زمان انتشار یک بار دریافت می شود.

### مرحله دوم: محاسبه مزایای GAE (درسی 07)

با A2C 相同──跨批 归一化──

### مرحله 3: بروز رسانی جایگزین حذف شده

```python
for _ in range(K_EPOCHS):
    for mb in minibatches(buffer, size=64):
        for rec in mb:
            x = state_features(rec["s"])
            probs = softmax(logits(theta, x))
            logp = log(probs[rec["a"]] + 1e-12)
            ratio = exp(logp - rec["log_pi_old"])
            adv = rec["advantage"]
            surrogate = min(
                ratio * adv,
                clamp(ratio, 1 - EPS, 1 + EPS) * adv,
            )
            # backprop -surrogate, add value loss, subtract entropy
            grad_logpi = onehot(rec["a"]) - probs
            if (adv > 0 and ratio >= 1 + EPS) or (adv < 0 and ratio <= 1 - EPS):
                pg_grad = 0.0  # clipped
            else:
                pg_grad = ratio * adv
            for i in range(N_ACTIONS):
                for j in range(N_FEAT):
                    theta[i][j] += LR * pg_grad * grad_logpi[i] * x[j]
```

کست  صفر گرادینت  模式 در قلب PPO است.

### مرحله 4: ارزش و انترپی

给评论家目标 添加标准 MSE,并给演员 添加 ентропия پاداش,与A2C 相同──

### مرحله 5: تشخیص

هر بار تازه ترين بايد سه چيز رو ببينيم:

- **Mean KL** $\mathbb{E}[\log \pi_{\text{old}} - \log \pi_\theta]$باید در این جا بمون`[0, 0.02]`اگر بیش از `0.1`,降低 `K_EPOCHS`یا`LR`
- **Clip fraction** نسبت 落在 $[1-\epsilon, 1+\epsilon]$نمونه های خارج از آن به عنوان مثال باید باشد`~0.1-0.3`✿ اگه باشه`~0`, کلیپ از未触发 → 提高 `LR`یا`K_EPOCHS`✿ اگه باشه`~0.5+`، تو داري اين رو از حد زيادي ترتيب ميدي
- **Explained variance** $1 - \text{Var}(V_{\text{target}} - V_{\text{pred}}) / \text{Var}(V_{\text{target}})$✿ شاخص کیفیت انتقادی٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

## 陷

- **Clip coefficient 调错。** $\epsilon = 0.2$.در واقع استاندارد هست`0.1`会让更新过于保守;`0.3+`‫موقع عدم ثبات رو ایجاد می کنم
- **Epochs 太多。** $K > 20$اغلب میخوام آموزش ها بی ثبات باشه چون سیاست ها بی ثبات$\pi_{\text{old}}$                                                                                                                                                                                                                                                              
- **没有 reward normalization。**در مقیاس پاداش ها، میزان کلپ ها را از بین می برد.
- **忘记 advantage normalization。**نرمال سازی صفر متوسط/وحدی std در هر دسته یک شیوه استاندارد است.
- **Learning rate 没有衰减。**PPO 受益于线性 LR 衰减到零―― ثابت LR 往往更差――
- **Importance ratio 数学错误。**始终使用 `exp(log_new - log_old)`، بجاي اين`new / old`
- **Gradient sign 错误。**حداکثر شدن جایگزین = * حداقل شدن* $-L^{\text{CLIP}}$◊ 符号翻转是最常见的PPO Bug

## استفاده کن

PPO یک الگوریتم RL متفق در سال 2026 در زمینه های قابل توجهی است:

| Use case | PPO variant |
|----------|-------------|
| MuJoCo / robotics control | PPO with Gaussian policy, GAE(0.95) |
| Atari / discrete games | PPO with categorical policy, rolling 128-step rollouts |
| RLHF for LLMs | PPO with KL penalty to reference model, reward from RM at end of response |
| Large-scale game agents | IMPALA + PPO (AlphaStar, OpenAI Five) |
| Reasoning LLMs | GRPO (Lesson 12) — PPO variant without critic |
| Preference-only data | DPO — closed-form collapsing of PPO+KL, no online sampling |

شکل *خسارت* PPO  جایگزین + ارزش + انترپی  DPO、GRPO و تقریبا تمام RLHF پایپ لاین 脚手架。

## تحویلش بده

保存为 `outputs/skill-ppo-trainer.md`:

```markdown
---
name: ppo-trainer
description: 为给定环境生成 PPO training config 和 diagnostic plan。
version: 1.0.0
phase: 9
lesson: 8
tags: [rl, ppo, policy-gradient]
---

给定一个 environment 和 training budget，输出：

1. Rollout size。`N` envs × `T` steps。
2. Update schedule。`K` epochs、minibatch size、LR schedule。
3. Surrogate params。`ε`（clip）、`c_v`、`c_e`，开启 advantage normalization。
4. Advantage。GAE(`λ`)，显式给出 `γ` 和 `λ`。
5. Diagnostics plan。KL、clip fraction、explained variance thresholds 与 alerts。

拒绝 `K > 30` 或 `ε > 0.3`（unsafe trust region）。拒绝任何没有 advantage normalization 或 KL/clip monitoring 的 PPO run。把 clip fraction 持续高于 0.4 标记为 drift。
```

## تمرین

1. **简单。**در 4×4 GridWorld 上运行 PPO, استفاده $\epsilon=0.2, K=4$◊ در شرایط تطابق محیط در مقایسه با A2C (در هر زمان اجرا)
2. **中等。**پاک کردن$K \in \lbrace 1, 4, 10, 30 \rbrace$ نقشه بازگشت به مرحله های env،并跟踪 هر بار بروز رسانی متوسط KL── در این وظیفه،$K$تا چه وقت KL منفجر ميشه؟
3. **困难。**استفاده از مجازات سازگار KL  جایگزین برش شده است$\mathrm{KL} > 2 \cdot \text{target}$،$\beta$翻倍 اگر $\mathrm{KL} < \text{target}/2$،$\beta$减半) ・比较 بازگشت نهایی 稳定 和 clip-freeness

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------|----------|
| Importance ratio | "r_t(θ)" | $\pi_\theta(a \mid s) / \pi_{\text{old}}(a \mid s)$；相对于采集数据的 policy 的偏离程度。 |
| Clipped surrogate | "PPO's main trick" | $\min(r \cdot A, \mathop{\mathrm{clip}}(r, 1-\epsilon, 1+\epsilon) \cdot A)$；在有益侧超过 clip 后 Gradient 变平。 |
| Trust region | "TRPO / PPO intent" | 限制每次更新的 KL，以保证 monotone improvement。 |
| KL penalty | "Soft trust region" | 替代 PPO：$L - \beta \cdot \mathrm{KL}(\pi_\theta \Vert \pi_{\text{old}})$。Adaptive $\beta$。 |
| Clip fraction | "How often clipping triggers" | Diagnostic —— 应该是 0.1-0.3；超出范围表示调参错误。 |
| Multi-epoch training | "Data reuse" | 每次 rollout 上跑 K 个 epochs；用 variance cost 换 sample efficiency。 |
| On-policy-ish | "Mostly on-policy" | PPO 名义上是 on-policy，但 K>1 个 epochs 会安全地使用 slightly-off-policy data。 |
| PPO-KL | "The other PPO" | KL-penalty 变体；用于 RLHF，因为 KL-to-reference 已经是一个约束。 |

## 延伸阅读

- [Schulman et al. (2017). Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347) 论文。
- [Schulman et al. (2015). Trust Region Policy Optimization](https://arxiv.org/abs/1502.05477) TRPO,PPO 
- [Andrychowicz et al. (2021). What Matters In On-Policy RL? A Large-Scale Empirical Study](https://arxiv.org/abs/2006.05990) برای هر پارامتر PPO آبلاسیون انجام دهید
- [Ouyang et al. (2022). Training language models to follow instructions with human feedback](https://arxiv.org/abs/2203.02155) آموزشGPT;PPO-in-RLHF 配方。
- [OpenAI Spinning Up — PPO](https://spinningup.openai.com/en/latest/algorithms/ppo.html) 使用 PyTorch 的清晰现代讲解──
- [CleanRL PPO implementation](https://github.com/vwxyzjn/cleanrl) 很多论文使用的 مرجع یک فایل PPO──
- [Hugging Face TRL — PPOTrainer](https://huggingface.co/docs/trl/main/en/ppo_trainer) در مدل های زبان 上 استفاده از PPO  تولید配方;请和课 09(RLHF)
- [Engstrom et al. (2020). Implementation Matters in Deep Policy Gradients](https://arxiv.org/abs/2005.12729) 37 بهینه سازی سطح کد 论文; 哪些PPO ترفند ها 是承重结构,哪些只是民间――
