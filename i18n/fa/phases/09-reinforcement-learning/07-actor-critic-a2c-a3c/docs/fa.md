# بازیگر- منتقد  A2C و A3C

> تقویت شد خیلی سر و صدا بود$\hat{V}(s)$از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که می شود، از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که از طرفی که می شود، از طرفی که از طرفی که از طرفی که از طرفی که از او که از او که از او که از او به او که از او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به او به دست داده داده داده داده به او

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 9 · 04 (TD Learning), Phase 9 · 06 (REINFORCE)
**Time:** ~75 分钟

## 问题

وانيلا REINFORCE 能工作، اما تفاوتش خيلي بد بود. مونت کارلو برگشته.$G_t$در حوادث مختلف ممکن است 10 برابر حجم نوسانات باشد.$\nabla \log \pi$به طور متوسط، یک تخمین دهنده درجه ای تولید می شود، به هزاران قسمت نیاز دارد تا سیاست را به طور کامل با استفاده از اطلاعات DQN کمتر به دست آورد تا بتواند به فاصله برسد.

تفاوت از استفاده از بازده خام... اگر از یک خط پایه حذف کنید$b(s_t)$: هر عملکرد حالت، از جمله ارزش آموخته، انتظار 保持不变، و تفاوت 会下降── بهترین پایه قابل درمان است$\hat{V}(s_t)$حالا به اون مي ريم$\nabla \log \pi$مقدارش همينه *فائده*:

```math
A(s, a) = G - \hat{V}(s)
```

اگر یک عمل  به دست آورد بالاتر از متوسط، آن است خوب؛ اگر پایین از متوسط، این است差 از. با تقویت انتقادی آموخته شده است که این است * بازیگر-انتقاد*。 انتقادی به بازیگر یک معلم با تفاوت پایین.

## 概念

![Actor-critic: policy net plus value net, TD residual as advantage](../assets/actor-critic.svg)

**两个 networks，一个 shared loss：**

- **Actor** $\pi_\theta(a \mid s)$:سیاست: نمونه: اقدام: با استفاده از درجه بندی سیاست: آموزش
- **Critic** $V_\phi(s)$: تخمین بازگشت انتظار می رود از طریق حداقل$(V_\phi(s) - \text{target})^2$آموزش

**Advantage。**两种标准形式:

- *فائده ی MC*$A_t = G_t - V_\phi(s_t)$✿ غیر جانبدار، متفاوت ✿
- *فائده ی TD*$A_t = r_{t+1} + \gamma V_\phi(s_{t+1}) - V_\phi(s_t)$△ تعصب$V_\phi$),فاریانس 低得多──也叫 *TD باقی مانده* $\delta_t$

**n-step advantage。**در میان دو مورد:

```math
A_t^{(n)} = r_{t+1} + \gamma r_{t+2} + \ldots + \gamma^{n-1} r_{t+n} + \gamma^n V_\phi(s_{t+n}) - V_\phi(s_t)
```

$n = 1$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .$n = \infty$MC. بیشتر پیاده سازی ها در Atari 上 استفاده می شوند.$n = 5$, در استفاده از PPO MuJoCo $n = 2048$

**Generalized Advantage Estimation (GAE)。**Schulman et al. (2016)  پیشنهاد می کند که برای تمام مزایای مرحله n، متوسط وزن شده را انجام دهید:

```math
A_t^{\text{GAE}} = \sum_{l=0}^{\infty} (\gamma \lambda)^l \delta_{t+l}
```

در میان آنها$\lambda \in [0, 1]$$\lambda = 0$ TD ((غیرتایزی کم، تعصب بالا)$\lambda = 1$(ایم سی) (با تفاوت زیاد، بدون طرفداری)$\lambda = 0.95$##############################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################################

**A2C：synchronous advantage actor-critic。**در$N$个 موازی محیط 上 جمع $T$مراحل。 برای هر مرحله  حساب کردن مزایای。 در دسته ترکیب 上更新 بازیگر 和 منتقد。重复。 این A3C 更简单、更可扩展的兄弟姐妹。

**A3C：asynchronous advantage actor-critic。**Mnih et al. (2016) ٬ آغاز$N$个 worker threads, هر thread 运行一个环境―― هر کارگر در انتشار خود 上本地计算梯度, سپس به طور غیرمسلسل 应用到共享参数服务器――不需要重复缓冲:کارگران 通过运行不同的轨迹来去调解――A3C 证明你可以在CPU上规模训练――到2026年,GPU-based A2C(batched parallel envs)占主导,因为GPUs 需要大批量――

**Combined loss。**

```math
L(\theta, \phi) = -\mathbb{E}[ A_t \cdot \log \pi_\theta(a_t \mid s_t) ] + c_v \cdot \mathbb{E}[(V_\phi(s_t) - G_t)^2] - c_e \cdot \mathbb{E}[H(\pi_\theta(\cdot \mid s_t))]
```

سه موضوع:نقصان درجه بندی سیاست ها، بازگشت ارزش، پاداش انتروپی`c_v ~ 0.5``c_e ~ 0.01`این ها نقطه شروع قنونی هستند.


```figure
actor-critic
```

## آن را بسازید

### مرحله اول: یک منتقد

نقد کننده خطی$V_\phi(s) = w \cdot \text{features}(s)$استفاده از MSE 更新:

```python
def critic_update(w, x, target, lr):
    v_hat = dot(w, x)
    err = target - v_hat
    for j in range(len(w)):
        w[j] += lr * err * x[j]
    return v_hat
```

در محیط تابلو، منتقدین 会在几百个集内收──在 Atari 上،把线性 منتقدین 换为共享 CNN 库 + ارزش سر──

### مرحله دوم: مزیت مرحله n

给定长度为 $T$و آخرين بازي$V(s_T)$:

```python
def compute_advantages(rewards, values, gamma=0.99, lam=0.95, last_value=0.0):
    advantages = [0.0] * len(rewards)
    gae = 0.0
    for t in reversed(range(len(rewards))):
        next_v = values[t + 1] if t + 1 < len(values) else last_value
        delta = rewards[t] + gamma * next_v - values[t]
        gae = delta + gamma * lam * gae
        advantages[t] = gae
    returns = [a + v for a, v in zip(advantages, values)]
    return advantages, returns
```

`returns`هدف انتقادي هست`advantages`.$\nabla \log \pi$محتوایش

### مرحله 3: بروزرسانی ترکیبی

```python
for step_i, (x, a, _r, probs) in enumerate(traj):
    adv = advantages[step_i]
    target_v = returns[step_i]

    # critic
    critic_update(w, x, target_v, lr_v)

    # actor
    for i in range(N_ACTIONS):
        grad_logpi = (1.0 if i == a else 0.0) - probs[i]
        for j in range(N_FEAT):
            theta[i][j] += lr_a * adv * grad_logpi * x[j]
```

در سیاست، هر بار تازه کاری، یک راه اندازی، بازیگر و منتقد استفاده از نرخ یادگیری باز

### مرحله 4: موازی (A3C در مقابل A2C)

- **A3C：**شروع$N$个线程──每个线程 运行自己的环境和自己的前进通行──周期性地把 推送到共享的主人──主人 上不加锁:种族 没关系,它们只是增加噪声──
- **A2C：**در یک فرآیند در حال اجرا است$N$个v مثال,把 مشاهدات دسته 成 `[N, obs_dim]`استفاده از GPU بیشتر، تعیین کننده، آسان تر推理──2026 سال

کد اسباب بازی ما برای حفظ شفافیت یک رشته ای؛ به A2C دسته بندی شده تغییر دهید فقط به سه خط نمپی نیاز دارید.

## دام ها

- **Critic bias before actor gradient。**اگر انتقاد تصادفی باشد، پایه آن به طور کلی مقدار اطلاعات نیست، و شما در شور خالص هستید.
- **Advantage normalization。**در هر دسته از مزایای درون به طور معمول به صفر متوسط/یگانۀ-std.
- **Shared trunk。**برای ورودی تصویر، برای بازیگر و منتقد استفاده از استخراج کننده ویژگی های مشترک٬ جدا کردن سر٬ ویژگی های مشترک می تواند همزمان از دو ضرر بهره مند شود٬
- **On-policy contract。**A2C برای داده ها دقیق تکرار با یک بار به روز رسانی. بیشتر اوقات اجازه می دهد تا درجه بندی طرفدار باشد.
- **Entropy collapse。** هیچ$c_e > 0$وقتی که سیاست ها چندصد بار به روز رسانی می شوند، به شکل قریب به اتفاق تبدیل می شوند و جستجو را متوقف می کنند.
- **Reward scale。**مقادیر مزایایی بستگی به مقیاس پاداش دارد. مقادیر درجه ای را با یکدیگر هماهنگ نگه دارید.

## ازش استفاده کن

A2C/A3C در سال 2026 به ندرت انتخاب نهایی است، اما آنها پایه و اساس تمام اصلاحات معماری بعدی هستند:

| Method | Relation to A2C |
|--------|----------------|
| PPO | A2C + clipped importance ratio for multi-epoch updates |
| IMPALA | A3C + V-trace off-policy correction |
| SAC (Phase 9 · 07) | Off-policy A2C with a soft-value critic (next lesson) |
| GRPO (Phase 9 · 12) | A2C without the critic — group-relative advantage |
| DPO | A2C collapsed into a preference-ranking loss, no sampling |
| AlphaStar / OpenAI Five | A2C with league training + imitation pre-training |

اگه تو مقاله سال 2026 "فراخت" رو ببيني، به "تنديشه بازي" فکر کن

## -باده

保存为 `outputs/skill-actor-critic-trainer.md`:

```markdown
---
name: actor-critic-trainer
description: 为给定 environment 生成 A2C / A3C / GAE configuration，并指定 advantage estimation 和 loss weights。
version: 1.0.0
phase: 9
lesson: 7
tags: [rl, actor-critic, gae]
---

给定一个 environment 和 compute budget，输出：

1. Parallelism。A2C（GPU batched）vs A3C（CPU async）以及 workers 数量。
2. Rollout length T。每个 env 每次 update 的 steps。
3. Advantage estimator。n-step 或 GAE(λ)；指定 λ。
4. Loss weights。`c_v`（value）、`c_e`（entropy）、gradient clip。
5. Learning rates。Actor 和 critic（如果使用则分开）。

拒绝在 horizon > 1000 的 environments 上使用 single-worker A2C（太 on-policy，太慢）。拒绝在没有 advantage normalization 的情况下交付。把任何 `c_e = 0` 且 observed entropy < 0.1 的 run 标记为 entropy-collapsed。
```

## تمرینات

1. **Easy。**در 4×4 GridWorld 上 استفاده از MC مزیت $(G_t - V(s_t))$訓練 بازیگر- منتقد٬٬ دروس 06 中 REINFORCE-with-running-mean-baseline
2. **Medium。**切换到 TD-بقایای مزیت$(r + \gamma V(s') - V(s))$◊ اندازه گیری مزیت دسته های متفاوت¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
3. **Hard。**实现 GAE(λ)。扫描 $\lambda \in \lbrace 0, 0.5, 0.9, 0.95, 1.0 \rbrace$◊ نقشه بازگشت نهایی در مقابل بهره وری نمونه.

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Actor | “Policy net” | $\pi_\theta(a \mid s)$，由 policy gradient 更新。 |
| Critic | “Value net” | $V_\phi(s)$，通过对 returns / TD targets 做 MSE regression 更新。 |
| Advantage | “比平均好多少” | $A(s, a) = Q(s, a) - V(s)$ 或它的 estimators。$\nabla \log \pi$ 的 multiplier。 |
| TD residual | “δ” | $\delta_t = r + \gamma V(s') - V(s)$；one-step advantage estimate。 |
| GAE | “插值旋钮” | n-step advantages 的 exponentially weighted sum，由 $\lambda$ parameterized。 |
| A2C | “Synchronous actor-critic” | 跨 envs batching；每个 rollout 做一次 Gradient step。 |
| A3C | “Async actor-critic” | Worker threads 把 gradients 推送到 shared param server。Original paper；2026 年较少见。 |
| Bootstrap | “在 horizon 使用 V” | 截断 rollout，添加 $\gamma^n V(s_{t+n})$ 来闭合求和。 |

## خواندن بیشتر

- [Mnih et al. (2016). Asynchronous Methods for Deep Reinforcement Learning](https://arxiv.org/abs/1602.01783) A3C، اولین مقاله نقادانه ی بازیگرانه
- [Schulman et al. (2016). High-Dimensional Continuous Control Using Generalized Advantage Estimation](https://arxiv.org/abs/1506.02438) GAE。
- [Sutton & Barto (2018). Ch. 13 — Actor-Critic Methods](http://incompleteideas.net/book/RLbook2020.pdf) پایه ها؛ وقتی انتقاد می شود شبکه عصبی 时،把它和 Ch. 9 تقریب نزدیک کردن 配套阅读。
- [Espeholt et al. (2018). IMPALA](https://arxiv.org/abs/1802.01561) مقیاس پذیر بازیگر- منتقد توزیع شده با اصلاح خارج از سیاست های V-trace
- [OpenAI Baselines / Stable-Baselines3](https://stable-baselines3.readthedocs.io/)  ارزش خواندن: اجرای تولید A2C/PPO
- [Konda & Tsitsiklis (2000). Actor-Critic Algorithms](https://papers.nips.cc/paper/1786-actor-critic-algorithms) نتیجه کنورژن اساسی تجزیه بازیگر- منتقد در دو مقیاس
