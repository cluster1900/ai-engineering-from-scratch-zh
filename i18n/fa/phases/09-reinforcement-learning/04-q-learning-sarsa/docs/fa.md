# تفاوت زمانی  Q-Learning & SARSA

> مونت کارلو 会一直等到集结束.TD 通过bootstrap 下一个价值估计,在每一步后更新.

**Type:** Build
**Languages:** Python, TypeScript
**前置要求:**مرحله 9 · 01 (MDPs) ، مرحله 9 · 02 (برنامه نویسی دینامیک) ، مرحله 9 · 03 (مونت کارلو)
**Time:** ~75 minutes

## 问题

مونت کارلو قابل اجرا است، اما دو مورد بسیار بالا دارد. این مورد نیاز دارد که قسمت های نهایی را به پایان برساند و فقط پس از بازگشت نهایی قابل تجدید باشد. اگر قسمت شما 1000 مرحله ای داشته باشد، MC باید 1000 مرحله را صبر کند تا چیزی را به روز کند.

برنامه نویسی پویا 则相反:零方差的 بوتر شده پشتیبان گیری، اما نیاز به مدل شناخته شده است.

تفاوت زمانی (TD) یادگیری 折中了两者──根据单个过渡 $(s, a, r, s')$، ساخت يه هدف يک مرحله اي$r + \gamma V(s')$،并把 $V(s)$朝它推近──不需要模型──不需要完整的集──由于在RHS上使用近似的$V$می تواند تفاوت ایجاد کند، اما تفاوت بسیار پایین تر از MC است و از اولین مرحله شروع می شود تا در حال بروزرسانی باشد.

این همه RL مدرن است DQN、A2C、PPO、SAC) وابسته به支点。فاز 9 剩下的内容,都在你将在本课中写的单步TD更新 之上叠加函数近似和技巧。

## 概念

![Q-learning vs SARSA: off-policy max vs on-policy Q(s', a')](../assets/td.svg)

**用于 V 的 TD(0) update：**

```math
V(s) \leftarrow V(s) + \alpha [r + \gamma V(s') - V(s)]
```

方括号中量是 TD خطا$\delta = r + \gamma V(s') - V(s)$✿ این در MC است$G_t - V(s_t)$                                                                                                                                                                                                                                                              $\alpha$满足 رابینز مونرو$\sum \alpha = \infty$،$\sum \alpha^2 < \infty$), و همه ایالت ها 被无限次访问.

**Q-learning。**روش TD غیر از سیاست برای کنترل:

```math
Q(s, a) \leftarrow Q(s, a) + \alpha [r + \gamma \max_{a'} Q(s', a') - Q(s, a)]
```

`max`假设 از$s'$开始会遵循 *贪* سیاست,不管代理 实际采取了什么行动――这种解让Q-学习在代理 通过 ε-贪 探索时仍然学习$Q^{\ast}$✿Mnih et al. (2015) 将将其转换为Atari 上的深度Q-学习 (درسی 05) ✿

**SARSA。**یک نوع روش TD در سیاست:

```math
Q(s, a) \leftarrow Q(s, a) + \alpha [r + \gamma Q(s', a') - Q(s, a)]
```

این اسم از توپل میاد$(s, a, r, s', a')$✿ SARSA استفاده از عامل ✿ گام بعدی* عملی* اقدام$a'$و نه طمع`argmax`✿تا به حال حاضر اجرا شود هرچیزی که میخواد$\pi$در مقابل$Q^\pi$در حد$\epsilon \to 0$اونم تبدیل میشه$Q^{\ast}$

**cliff-walking 的差异。**در ماموریت های کلاسیک پیاده روی در صخره (در میان) ، یادگیری Q به بهترین راه در کنار صخره می رسد، اما در طول جستجو گاهی اوقات به مجازات می رسد. SARSA به یک راه امن تر از صخره می آموزد، زیرا آن را به ارزش Q خود در نظر می گیرد.$\epsilon \to 0$در عمل این مهم است: در هنگام تعینات واقعاً در حال کشف است، رفتار SARSA حفظ خواهد شد.

**Expected SARSA。**استفاده کن$\pi$ 下的期望值替换 $Q(s', a')$:

```math
Q(s, a) \leftarrow Q(s, a) + \alpha [r + \gamma \sum_{a'} \pi(a' \mid s') Q(s', a') - Q(s, a)]
```

方差低于 SARSA(不对 $a'$采样) ، هدف مشابهی در سیاست است.

**n-step TD 和 TD(λ)。**通过 انتظار $n$步再bootstrap,在 TD(0) و MC 之间插值──$n=1$آره،$n=\infty$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .$(1-\lambda)\lambda^{n-1}$برای همه$n$求平均── بیشتر عمیق-RL استفاده 3 تا 20   $n$


```figure
qlearning-gridworld
```

## ساختش

### مرحله ی اول: SARSA بر اساس سیاست های غریبی

```python
def sarsa(env, episodes, alpha=0.1, gamma=0.99, epsilon=0.1):
    Q = defaultdict(lambda: {a: 0.0 for a in ACTIONS})

    def choose(s):
        if random() < epsilon:
            return choice(ACTIONS)
        return max(Q[s], key=Q[s].get)

    for _ in range(episodes):
        s = env.reset()
        a = choose(s)
        while True:
            s_next, r, done = env.step(s, a)
            a_next = choose(s_next) if not done else None
            target = r + (gamma * Q[s_next][a_next] if not done else 0.0)
            Q[s][a] += alpha * (target - Q[s][a])
            if done:
                break
            s, a = s_next, a_next
    return Q
```

八行── با یادگیری Q تنها تفاوت هدف آن یک行──

### مرحله 2: یادگیری Q

```python
def q_learning(env, episodes, alpha=0.1, gamma=0.99, epsilon=0.1):
    Q = defaultdict(lambda: {a: 0.0 for a in ACTIONS})
    for _ in range(episodes):
        s = env.reset()
        while True:
            a = choose(s, Q, epsilon)
            s_next, r, done = env.step(s, a)
            target = r + (gamma * max(Q[s_next].values()) if not done else 0.0)
            Q[s][a] += alpha * (target - Q[s][a])
            if done:
                break
            s = s_next
    return Q
```

`max`این یک علامت این است که تفاوت سیاست ها و خارج از سیاست ها را بیان می کند.

### 步骤 3: منحنیات یادگیری

دنباله هر 100 قسمت متوسط بازگشت ✿ Q-علم در ساده ترین مشخصه ی GridWorld 上收快;SARSA 在悬崖-پیاده رفتن 上更保守──在 ✿`code/main.py`در شبکه 4×4 در میان دو طرفه$\alpha=0.1, \epsilon=0.1$نزديک ترين قسمت ها

### 步骤 4: با DP مقایسه

运行 ارزش تکرار ((درس 02) بدست آورد $Q^{\ast}$❖ چک$\max_{s,a} \lvert Q_{\text{learned}}(s,a) - Q^{\ast}(s,a) \rvert$✿ یک عامل TD تابلو سالم در 4×4 GridWorld ✿ آموزش 10،000 قسمت ✿ بعد از اینکه باید سقوط ✿`~0.5`...به داخل

## 陷

- **初始 Q values 很重要。**乐观初始化 负 پاداش 任务中 $Q = 0$) به دنبال کشف کردن می شود.
- **α schedule。**常数 $\alpha$برای مشکلات عدم ثبات می توان...$\alpha_n = 1/n$در تئوری می توانستم، اما در عمل خیلی کندم.$\alpha$ثابت شده`[0.05, 0.3]`,并 نظارت بر منحنی یادگیری
- **ε schedule。**از高值 شروع کنید$\epsilon=1.0$، کاهش تا$\epsilon=0.05$"جلي" ((طمع در حد با اکتشافات بی انتها)
- **Q-learning 中的 max bias。**وقتی$Q$وقتی صدا می آید`max` وجود وجود بالا偏差── منجر به高估;Hasselt دو برابر Q یادگیری(درسی 05 در DDQN استفاده از شیوه) با استفاده از دو Q جدول 修复 این مشکل──
- **非终止 episodes。**TD می تواند در شرایط بدون ترمینل یاد بگیرد، اما شما نیاز به محدود کردن تعداد مراحل، یا در حد بالا درست پردازش بوتر استاپ.
- **State hashing。**اگر حالت ها هم tuples/tensors, استفاده可 hash 的 کلید است ((تپل, ليست نیست;四舍五入后的浮游 tuple,不是原油浮游)

## استفاده کن

منظره TD سال 2026:

| Task | Method | Reason |
|------|--------|--------|
| 小型 tabular environments | Q-learning | 直接学习 optimal policy。 |
| On-policy safety-critical | SARSA / Expected SARSA | 探索期间更保守。 |
| High-dimensional state | DQN (Phase 9 · 05) | 带 replay 和 target net 的 Neural Network Q-function。 |
| Continuous actions | SAC / TD3 (Phase 9 · 07) | 在 Q-network 上做 TD update；policy net 发出 actions。 |
| LLM RL (reward-model-based) | PPO / GRPO (Phase 9 · 08, 12) | 使用通过 GAE 得到的 TD-style advantage 的 actor-critic。 |
| Offline RL | CQL / IQL (Phase 9 · 08) | 带 conservative regularization 的 Q-learning。 |

۹ تا "RL" که در مقاله ۲۰۲۶ خواهید خواند، نوعی گسترش Q-learning یا SARSA است.

## تحویلش بده

保存为 `outputs/skill-td-agent.md`:

```markdown
---
name: td-agent
description: Pick between Q-learning, SARSA, Expected SARSA for a tabular or small-feature RL task.
version: 1.0.0
phase: 9
lesson: 4
tags: [rl, td-learning, q-learning, sarsa]
---

Given a tabular or small-feature environment, output:

1. Algorithm. Q-learning / SARSA / Expected SARSA / n-step variant. One-sentence reason tied to on-policy vs off-policy and variance.
2. Hyperparameters. α, γ, ε, decay schedule.
3. Initialization. Q_0 value (optimistic vs zero) and justification.
4. Convergence diagnostic. Target learning curve, `|Q - Q*|` check if DP is possible.
5. Deployment caveat. How will exploration behave at inference? Is SARSA's conservatism needed?

Refuse to apply tabular TD to state spaces > 10⁶. Refuse to ship a Q-learning agent without a max-bias caveat. Flag any agent trained with ε held at 1.0 throughout (no exploitation phase).
```

## تمرین

1. **Easy。**در 4×4 GridWorld 上实现 Q-learning و SARSA―― نقشه برداری از منحنیات یادگیری 2000 قسمت (در هر 100 قسمت)
2. **Medium。**构建 یک محیط پیاده روی صخره ای ((4×12,最后一行是悬崖, پاداش -100 并重新设置到起点)  مقایسه Q-learning و SARSA با سیاست های نهایی 截图 نشان دادن مسیرهای عبور آنها  کدام یک نزدیک تر به صخره است؟
3. **Hard。**实现 دوگانه یادگیری Q──在噪音- پاداش GridWorld 上(给每步 پاداش 添加高斯噪音 $\sigma=5$), نشان دادن Q-Learning 会明显高估 $V^{\ast}(0,0)$و دو بار یادگیری "ک" هم اتفاق نمی افتد

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| TD error | "The update signal" | $\delta = r + \gamma V(s') - V(s)$，bootstrapped residual。 |
| TD(0) | "One-step TD" | 每次 transition 后只使用 next state's estimate 进行更新。 |
| Q-learning | "Off-policy RL 101" | 对 next-state actions 使用 `max` 的 TD update；无论 behavior policy 如何，都会学习 $Q^{\ast}$。 |
| SARSA | "On-policy Q-learning" | 使用实际 next action 的 TD update；为当前 ε-greedy π 学习 $Q^\pi$。 |
| Expected SARSA | "The low-variance SARSA" | 用 π 下的期望替换采样得到的 $a'$。 |
| GLIE | "Correct exploration schedule" | Greedy in the Limit with Infinite Exploration；Q-learning 收敛所需。 |
| Bootstrapping | "Using current estimate in the target" | 区分 TD 和 MC 的关键。是偏差来源，但能大幅降低方差。 |
| Maximization bias | "Q-learning overestimates" | 对有噪声 estimates 取 `max` 会产生向上偏差；由 Double Q-learning 修复。 |

## 延伸阅读
- [Watkins & Dayan (1992). Q-learning](https://link.springer.com/article/10.1007/BF00992698) 原始论文和收证明。
- [Sutton & Barto (2018). Ch. 6 — Temporal-Difference Learning](http://incompleteideas.net/book/RLbook2020.pdf) TD(0) 、SARSA、Q-تعلم、SARSA انتظار می رود
- [Hasselt (2010). Double Q-learning](https://papers.nips.cc/paper_files/paper/2010/hash/091d584fced301b442654dd8c23b3fc9-Abstract.html) اصلاحات تعصب حداکثر سازی
- [Seijen, Hasselt, Whiteson, Wiering (2009). A Theoretical and Empirical Analysis of Expected SARSA](https://ieeexplore.ieee.org/document/4927542) انتظار می رود SARSA حرکت
- [Rummery & Niranjan (1994). On-line Q-learning using connectionist systems](https://www.researchgate.net/publication/2500611_On-Line_Q-Learning_Using_Connectionist_Systems) 创造 SARSA 这个术语的论文 (((当时被称为"تعلّم Q-تعلّم ارتباطگرای اصلاح شده")
- [Sutton & Barto (2018). Ch. 7 — n-step Bootstrapping](http://incompleteideas.net/book/RLbook2020.pdf) 将 TD(0) 泛化到 TD(n) ، این از Q-learning 走向 ردیابی واجد شرایطی، و سپس مسیر GAE در PPO است.
