# سیاست درجه بندی  از صفر به تحقق REINFORCE

> 停止估值──直接 parameterize policy, محاسبه انتظار بازگشت درجه, سپس در امتداد مسیر تازه──Williams (1992) با استفاده از یک نظریه 写清了它──

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 3 · 03 (Backpropagation), Phase 9 · 03 (Monte Carlo), Phase 9 · 04 (TD Learning)
**Time:** ~75 分钟

## 问题

Q-Learning 和 DQN parameterize 的是 * ارزش* تابع──你通过 `argmax Q`选择 عمل. . . این در مورد اقدامات متمایز و حالت متمایز نیست. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`argmax`؟) ، یا وقتی می خوای سیاست استوکاستی (حتی که این سیاست عملی نمیشه)`argmax`按构造就是 تعیین کننده)

گرادینت های سیاست 改为 پارامتر *سیاست*。$\pi_\theta(a \mid s)$یک شبکه عصبی، تولید عمل و توزیع بالا. از نمونه برای انجام عمل. محاسبه بازگشت انتظار$\theta$                                                                                                                                                                                                                                                              `argmax`✿ هیچ تکرار بلمن نیست٬ فقط برای$J(\theta) = \mathbb E_{\pi_\theta}[G]$...بذار به ارتفاع درجه ای برسم

نظريه REINFORCE (Williams 1992)  به تو بگو اين درجه قابل محاسبه است:$\nabla J(\theta) = \mathbb E_\pi[ G \cdot \nabla_\theta \log \pi_\theta(a \mid s) ]$◊运行一个集――计算回来――把每一步的$\nabla \log \pi_\theta(a \mid s)$乘以 بازگشت──取平均──做 درجه ای-پرفتن──完成──

هر الگوریتم LLM-RL در سال 2026:PPO、DPO、GRPO، هم اصلاح REINFORCE هستند.

## 概念

![Policy gradient: softmax policy, log-π gradient, return-weighted update](../assets/policy-gradient.svg)

**Policy gradient theorem。**به هر حال$\theta$سیاست پارامتر شده$\pi_\theta$:

```math
\nabla J(\theta) = \mathbb{E}_{\tau \sim \pi_\theta}[ \sum_{t=0}^{T} G_t \cdot \nabla_\theta \log \pi_\theta(a_t \mid s_t) ]
```

در میان آنها$G_t = \sum_{k=t}^{T} \gamma^{k-t} r_{k+1}$از قدم$t$开始的 تخفیف بازگشت ٬ انتظار در حال انجام است$\pi_\theta$مسیرهای کامل نمونه$\tau$اونم دستاورد

**证明很短。**در انتظار 下对 $J(\theta) = \sum_\tau P(\tau; \theta) G(\tau)$求导──使用 $\nabla P(\tau; \theta) = P(\tau; \theta) \nabla \log P(\tau; \theta)$(مخدمه مشتقات) 。分解 $\log P(\tau; \theta) = \sum \log \pi_\theta(a_t \mid s_t) + \text{environment terms that do not depend on } \theta$△ اصطلاحات محیط زیست از بین می روند.

**Variance reduction 技巧。**تنوع وانيلا REINFORCE بسیار بالا است: بازگشت ها شور و صداي هستند$\nabla \log \pi$.آنها خیلی سر و صدا هستند.

1. **Baseline subtraction。**به هر چیزی وابسته نیست$a_t$$b(s_t)$،把 $G_t$替换成 $G_t - b(s_t)$✿ این غیر جانبدار است، چون$\mathbb{E}[b(s_t) \cdot \nabla \log \pi(a_t \mid s_t)] = 0$❖ انتخاب نمادین: توسط منتقدین 学到的$b(s_t) = \hat{V}(s_t)$→ بازیگر- منتقد (درسی 07)
2. **Reward-to-go。**.$\sum_t G_t \cdot \nabla \log \pi_\theta(a_t \mid s_t)$替换成 $\sum_t G_t^{\text{from } t} \cdot \nabla \log \pi_\theta(a_t \mid s_t)$◊ به یک عمل مشخص، فقط آینده بازده 相关, پاداش گذشته فقط سهم صفر متوسط شور ◊

جمع آوری کنید:

```math
\nabla J \approx (1/N) \sum_{i=1}^{N} \sum_{t=0}^{T_i} [ G_t^{(i)} - \hat{V}(s_t^{(i)}) ] \cdot \nabla_\theta \log \pi_\theta(a_t^{(i)} \mid s_t^{(i)})
```

این همان نیروی اصلی است که A2C (درسی 07) و PPO (درسی 08) را به دست آورده است.

**Softmax policy parameterization。**برای اقدامات متمایز، استاندارد انتخاب این است:

```math
\pi_\theta(a \mid s) = \exp(f_\theta(s, a)) / \sum_{a'} \exp(f_\theta(s, a'))
```

در میان آنها$f_\theta$. هر عمل براي هر عمل . نمره اي از شبکه عصبی .

```math
\nabla_\theta \log \pi_\theta(a \mid s) = \nabla_\theta f_\theta(s, a) - \sum_{a'} \pi_\theta(a' \mid s) \nabla_\theta f_\theta(s, a')
```

یعنی نتیجه اعمال انجام شده از ارزش انتظارات آن در سیاست پایین تر می رود.

**用于 continuous actions 的 Gaussian policy。** $\pi_\theta(a \mid s) = N(\mu_\theta(s), \sigma_\theta(s))$$\nabla \log N(a; \mu, \sigma)$شکل بسته ای هست. این تمام نیاز های SAC مرحله 9 · 07 است.


```figure
policy-gradient-landscape
```

## آن را بسازید

### مرحله اول: شبکه سیاست softmax

```python
def policy_logits(theta, state_features):
    return [dot(theta[a], state_features) for a in range(N_ACTIONS)]

def softmax(logits):
    m = max(logits)
    exps = [exp(l - m) for l in logits]
    Z = sum(exps)
    return [e / Z for e in exps]
```

برای جدول سازی استفاده از سیاست خطی (برای هر عمل یک وزن ویکتور)

### مرحله دوم: نمونه گیری و احتمال ثبت

```python
def sample_action(probs, rng):
    x = rng.random()
    cum = 0
    for a, p in enumerate(probs):
        cum += p
        if x <= cum:
            return a
    return len(probs) - 1

def log_prob(probs, a):
    return log(probs[a] + 1e-12)
```

### مرحله 3: پیاده سازی با ضبط سوابق

```python
def rollout(theta, env, rng, gamma):
    trajectory = []
    s = env.reset()
    while not done:
        logits = policy_logits(theta, s)
        probs = softmax(logits)
        a = sample_action(probs, rng)
        s_next, r, done = env.step(s, a)
        trajectory.append((s, a, r, probs))
        s = s_next
    return trajectory
```

### مرحله 4: بروزرسانی REINFORCE

```python
def reinforce_step(theta, trajectory, gamma, lr, baseline=0.0):
    returns = compute_returns(trajectory, gamma)
    for (s, a, _, probs), G in zip(trajectory, returns):
        advantage = G - baseline
        grad_log_pi_a = [-p for p in probs]
        grad_log_pi_a[a] += 1.0
        for i in range(N_ACTIONS):
            for j in range(len(s)):
                theta[i][j] += lr * advantage * grad_log_pi_a[i] * s[j]
```

درجه بندی$\nabla \log \pi(a \mid s) = e_a - \pi(\cdot \mid s)$($a$از یکمایش  کاهش احتمالات) در هسته گرادینت های سیاست نرمmax است.

### مرحله 5: خط پایه

برای حوادث اخیر$G$取 running mean,已经足够把4×4 GridWorld 跑起来; تقریبا نیاز به 500 قسمت 收──把基线 升级为学 $\hat{V}(s)$، از طرف نقاد بازیگرها

## دام ها

- **Exploding gradients。**بازده ها ممکنه خيلي بزرگ باشه$\nabla \log \pi$之前,始终在批内把 $G$تا به حال عادی شدن`~N(0, 1)`
- **Entropy collapse。**سیاست 过早收到近似决定性的行动,停止探索,然后卡住──修复方式:向目标 添加 Entropy bonus $\beta \cdot H(\pi(\cdot \mid s))$
- **High variance。**وانیلا REINFORCE  نیاز به هزاران قسمت است.
- **Sample inefficiency。**در سیاست معنی هر انتقال در یک بار به روز رسانی  بعد از آن رها می شود از طریق نمونه گیری اهمیت انجام اصلاحات خارج از سیاست می توان داده را به ارمغان آورد، قیمت تغییر است
- **Non-stationary gradients。**100 قسمت از همون قسمت قبلی که از اون استفاده کردم$\pi$همین است که روش های سیاست هر چند بار به روز رسانی می شود.
- **Credit assignment。**没有奖励-to-go 时,过去奖励 会贡献噪声──始终使用奖励-to-go──

## ازش استفاده کن

سال 2026، نیروی دریایی به طور مستقیم اجرا می شود، اما فرمول درجه بندی آن در دسترس نیست:

| Use case | Derived method |
|----------|---------------|
| Continuous control | PPO / SAC with Gaussian policy |
| LLM RLHF | PPO with KL penalty, running on token-level policy |
| LLM reasoning (DeepSeek) | GRPO — REINFORCE with group-relative baseline, no critic |
| Multi-agent | Centralized-critic REINFORCE (MADDPG, COMA) |
| Discrete action robotics | A2C, A3C, PPO |
| Preference-only settings | DPO — REINFORCE rewritten as a preference-likelihood loss, no sampling |

وقتي که تو در اسکرين آموزش سال 2026 مي بيني`loss = -advantage * log_prob`,那就是带基线的 REINFORCE──整篇论文(DPO、GRPO、RLOO) همه تکنیک های کاهش تفاوت در این خط را بر اساس می کنند.

## -باده

保存为 `outputs/skill-policy-gradient-trainer.md`:

```markdown
---
name: policy-gradient-trainer
description: 为给定 task 生成 REINFORCE / actor-critic / PPO training config，并诊断 variance 问题。
version: 1.0.0
phase: 9
lesson: 6
tags: [rl, policy-gradient, reinforce]
---

给定一个 environment（discrete / continuous actions、horizon、reward stats），输出：

1. Policy head。Softmax（discrete）或 Gaussian（continuous），并包含 parameter counts。
2. Baseline。None（vanilla）、running mean、learned `V̂(s)`，或 A2C critic。
3. Variance controls。默认启用 reward-to-go、return normalization、gradient clip value。
4. Entropy bonus。Coefficient β 和 decay schedule。
5. Batch size。每次 update 的 episodes 数；on-policy data freshness contract。

拒绝在 horizons > 500 steps 上使用 REINFORCE-no-baseline。拒绝为 continuous-action control 使用 softmax head。把任何 `β = 0` 且 observed policy entropy < 0.1 的 run 标记为 entropy-collapsed。
```

## تمرینات

1. **Easy。**در 4×4 GridWorld 上 با استفاده از سیاست نرم افزاری خطی 实现 REINFORCE。不使用基线,训练 1,000 个集──绘制学习曲线;测量变量(回报的 std)。
2. **Medium。**添加运行平均基线――再训练――把样品效率 和与尼拉运行相比――基线 让收所需步骤 减少了多少?
3. **Hard。**添加 انتروپی بونس $\beta \cdot H(\pi)$✿扫描$\beta \in \lbrace 0, 0.01, 0.1, 1.0 \rbrace$✿ نقشه بازگشت نهایی و سیاست انتروپی✿✿ این کار بهترین نقطه در کجاست؟

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Policy gradient | “直接训练 policy” | $\nabla J(\theta) = \mathbb{E}[G \cdot \nabla \log \pi_\theta(a \mid s)]$；由 log-derivative trick 推导而来。 |
| REINFORCE | “最初的 PG algorithm” | Williams (1992)；Monte Carlo returns 乘以 log-policy Gradient。 |
| Log-derivative trick | “Score function estimator” | $\nabla P(\tau;\theta) = P(\tau;\theta) \cdot \nabla \log P(\tau;\theta)$；让 expectations 的 gradients 变得 tractable。 |
| Baseline | “Variance reduction” | 从 $G$ 中减去的任意 $b(s)$；是 unbiased 的，因为 $\mathbb{E}[b \cdot \nabla \log \pi] = 0$。 |
| Reward-to-go | “只计算未来 returns” | 使用 $G_t^{\text{from } t}$ 而不是完整的 $G_0$；正确且 variance 更低。 |
| Entropy bonus | “鼓励探索” | $+\beta \cdot H(\pi(\cdot \mid s))$ 项防止 policy collapse。 |
| On-policy | “用你刚看到的数据训练” | Gradient expectation 是相对于当前 policy 的，不能直接复用旧数据。 |
| Advantage | “比平均好多少” | $A(s, a) = G(s, a) - V(s)$；带 baseline 的 REINFORCE 所乘的带符号 quantity。 |

## خواندن بیشتر

- [Williams (1992). Simple Statistical Gradient-Following Algorithms for Connectionist Reinforcement Learning](https://link.springer.com/article/10.1007/BF00992696) اصلی مقاله تقویت
- [Sutton et al. (2000). Policy Gradient Methods for Reinforcement Learning with Function Approximation](https://papers.nips.cc/paper_files/paper/1999/hash/464d828b85b0bed98e80ade0a5c43b0f-Abstract.html) 带 تقریب عملکرد ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ 
- [Sutton & Barto (2018). Ch. 13 — Policy Gradient Methods](http://incompleteideas.net/book/RLbook2020.pdf) ارائه کتاب درسی
- [OpenAI Spinning Up — VPG / REINFORCE](https://spinningup.openai.com/en/latest/algorithms/vpg.html) 清晰的教学式讲解,包含 PyTorch کد
- [Peters & Schaal (2008). Reinforcement Learning of Motor Skills with Policy Gradients](https://homes.cs.washington.edu/~todorov/courses/amath579/reading/PolicyGradient.pdf) کاهش تفاوت، و همچنین  REINFORCE  连接到信任区域家族 (TRPO, PPO) 视角
