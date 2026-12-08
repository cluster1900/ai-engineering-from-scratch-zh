# MDPs٬دولتهای٬اعمال و پاداش ها

> فرآیند تصمیم گیری مارکوف از پنج مورد تشکیل شده است: دولت ها، اقدامات، انتقال ها، پاداش ها، تخفیف ها، همه چیز در RL: Q-Learning POPO DPO GRPO، همه در این شکل بهینه سازی شده است.

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 1 · 06 (Probability & Distributions), Phase 2 · 01 (ML Taxonomy)
**Time:** ~45 minutes

## 问题

شما در حال نوشتن یک ربات شطرنج هستید یا یک برنامه نویس موجودی یا یک عامل تجاری یا یک حلقه PPO مدل استدلال آموزش داده شده است چهار حوزه مختلف، اما یک واقعیت شگفت انگیز وجود دارد: همه آنها می توانند به عنوان یک جسم ریاضی مرتبط باشند.

آموزش تحت نظارت 给你 `(x, y)`دوتا،并 شما را به عنوان یک تابع مناسب می کند. آموزش تقویت به شما برچسب نمی دهد، فقط به شما یک سری از اقدامات شما و همچنین یک پاداش مقیاس داده می شود. آیا این حرکت برنده شده است؟ آیا این تصمیم بازپرداخت هزینه را صرفه جویی کرده است؟ آیا این تجارت سودآور است؟ آیا توکن تازه تولید شده توسط قاضی پاداش بیشتری را به ارمغان آورده است؟

در پیش از شکل گیری، شما نمی توانید از این جریان در یادگیری.  من دیدم چه چیزی را انجام دادم.  من چه کاری را انجام دادم.  بعد اتفاق افتاد.  این خوب است که هر یک از آنها باید به یک شی که می توانید به آن فکر کنید تبدیل شود.

## 概念

![Markov decision process: states, actions, transitions, rewards, discount](../assets/mdp.svg)

**五个对象。**

- **States** $S$✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿. ✿.
- **Actions** $A$△可选行为──上/下/左/右移动──下一步棋──输出一个代币──
- **Transitions** $P(s' \mid s, a)$✿ به یک دولت مشخص$s$و عمل$a$,توزيع حالت بعدی: در شطرنج در وسط تعیین کننده است ، در فهرست در وسط ایستوکاستيك است ، در رمزگذاری LLM تقریبا تعیین کننده است
- **Rewards** $R(s, a, s')$                                                                                                                                                                                                                                                              
- **Discount** $\gamma \in [0, 1)$️ پاداش آینده در مقایسه با وزن پاداش فعلی$\gamma = 0.99$تا حدود 100 قدم افق$\gamma = 0.9$تا حدود 10 تا

**Markov property** $P(s_{t+1} \mid s_t, a_t) = P(s_{t+1} \mid s_0, a_0, \ldots, s_t, a_t)$ آینده تنها به دولت فعلی بستگی دارد اگر وجود نداشته باشد، نشان دهد که نمایندگی دولت نامکمل نیست

**Policies 与 returns。**سیاست$\pi(a \mid s)$                                                                                                                                                                                                                                                              $G_t = r_t + \gamma r_{t+1} + \gamma^2 r_{t+2} + \ldots$همۀ پاداش های آینده$V^\pi(s) = \mathbb{E}[G_t \mid s_t = s]$در سیاست هست$\pi$از پایین$s$开始的预期回报──Q-值 $Q^\pi(s, a) = \mathbb{E}[G_t \mid s_t = s, a_t = a]$هر الگوریتم RL به طور مشخص یکی از این دو را تخمین می زند و سپس باید بهبود یابد.$\pi$

**Bellman equations。**در این مرحله تمام مطالب مورد استفاده قرار می گیرند تا معادلات نقطه ثابت:

```math
\begin{aligned}
V^\pi(s) &= \sum_a \pi(a \mid s) \sum_{s', r} P(s', r \mid s, a) [r + \gamma V^\pi(s')] \\
Q^\pi(s, a) &= \sum_{s', r} P(s', r \mid s, a) [r + \gamma \sum_{a'} \pi(a' \mid s') Q^\pi(s', a')]
\end{aligned}
```

آنها بازگشت انتظار را به عنوان پاداش این مرحله 加上落点的折扣值──递归──本 هر الگوریتم در مرحله 9، یا این معادله را به دریافت 代到收((داینامیک برنامه نویسی) ، یا از وسط采采采 ((مونت کارلو) ، یا با یک مرحله برای بوتستراپ ((فرق زمانی) ──


```figure
discount-horizon
```

## آن را بسازید

### مرحله اول: یک MDP تعیین کننده بسیار کوچک

یک 4×4 GridWorld──Agent از سمت چپ بالا شروع، ترمینال در سمت راست پایین، هر مرحله پاداش 为 -1, اعمال 为 `{up, down, left, right}`✿ میبینم`code/main.py`

```python
GRID = 4
TERMINAL = (3, 3)
ACTIONS = {"up": (-1, 0), "down": (1, 0), "left": (0, -1), "right": (0, 1)}

def step(state, action):
    if state == TERMINAL:
        return state, 0.0, True
    dr, dc = ACTIONS[action]
    r, c = state
    nr = min(max(r + dr, 0), GRID - 1)
    nc = min(max(c + dc, 0), GRID - 1)
    return (nr, nc), -1.0, (nr, nc) == TERMINAL
```

五行──这是完整环境──تحولات تعیین کننده٬恒定步骤 مجازات٬ جذب حالت نهایی──

### مرحله دوم: یک سیاست را اجرا کنید

سیاست از حالت تا عملکرد توزیع عمل ساده ترین کار تصادفی است.

```python
def uniform_policy(state):
    return {a: 0.25 for a in ACTIONS}

def rollout(policy, max_steps=200):
    s, total, steps = (0, 0), 0.0, 0
    for _ in range(max_steps):
        a = sample(policy(s))
        s, r, done = step(s, a)
        total += r
        steps += 1
        if done:
            break
    return total, steps
```

运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 1000 次── 运行随机政策 运行随机政策 运行随机政策 运行随机政策 运行随机政策 运行随机政策 运行随机政策 运行随机政策 运行随机政策 运行随机政策 运行 运行随机率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率率

### مرحله 3: از طریق معادله بيلمن 精确计算 `V^π`

برای MDP های کوچک، معادله بِلمن یک سیستم خطی است.

```python
def policy_evaluation(policy, gamma=0.99, tol=1e-6):
    V = {s: 0.0 for s in all_states()}
    while True:
        delta = 0.0
        for s in all_states():
            if s == TERMINAL:
                continue
            v = 0.0
            for a, pi_a in policy(s).items():
                s_next, r, _ = step(s, a)
                v += pi_a * (r + gamma * V[s_next])
            delta = max(delta, abs(v - V[s]))
            V[s] = v
        if delta < tol:
            return V
```

این ارزیابی سیاست تکراری است. این اولین الگوریتم در Sutton & Barto است و همچنین پایه ی تئوری هر روش RL بعدی است.

### مرحله چهارم:`γ`یک هیپر پارامتر دارای معنی فیزیکی است

افق موثر تقريباً$1 / (1 - \gamma)$$\gamma = 0.9$→ 10 مرحله$\gamma = 0.99$... 100 قدم$\gamma = 0.999$→ 1000 قدم

太低时,代理会目光短浅──太高时,信用分配会变噪,因为许多早期步骤都会共同承担远未来奖励的责任──LLM RLHF معمولا استفاده می شود $\gamma = 1$,因为 قسمت ها کوتاه و دارای حد٬ وظایف کنترل استفاده `0.95–0.99`✿ بازی های استراتژی بلند مدت استفاده `0.999`

## 陷

- **Non-Markovian state.**اگر نیاز به آخرین سه بار مشاهده کنید 才能决策، پس state 不只是当前观察──修复:stack frames(DQN 在 Atari 上堆叠 4 ) یا استفاده از حالت تکراری (((在观测上使用 LSTM/GRU) 
- **Sparse rewards.**تنها در زمان پیروزی به پاداش، می دهد فضای بزرگ دولت در یادگیری تقریبا غیر ممکن است.
- **Reward hacking.**优化代理奖励 经常产生病态行为――                                                                                                                                                                                                                                                         
- **Discount mis-spec.**در افق بی نهایت کار 上使用 $\gamma = 1$ميخوام هر ارزش رو بدون پايان بکنم$\gamma < 1$برای محدودیت
- **Reward scale.**پاداش {+100، -100} با {+1, -1} به همان سیاست های مطلوبی می دهد، اما شدت درجه ای 会 بسیار متفاوت باشد.`[-1, 1]`

## ازش استفاده کن

تا سال 2026، هر خط لوله RL را به یک MDP تبدیل کنید:

| Situation | State | Action | Reward | γ |
|-----------|-------|--------|--------|---|
| Control（locomotion, manipulation） | Joint angles + velocities | Continuous torques | Task-specific shaped | 0.99 |
| Games（chess, Go, poker） | Board + history | Legal move | Win=+1 / loss=-1 | 1.0（finite） |
| Inventory / pricing | Stock + demand | Order qty | Revenue - cost | 0.95 |
| RLHF for LLMs | Context tokens | Next token | Reward-model score at end | 1.0（episode ~200 tokens） |
| GRPO for reasoning | Prompt + partial response | Next token | Verifier 0/1 at end | 1.0 |

در نوشتن هر حلقه آموزشی 之前، ابتدا این پنجه گروه را بنویسید. بیشتر گزارش های خطا RL کار نمی کنند، در نهایت می توانند به فرمول MDP در کاغذ آسیب دیده باشند.

## -باده

保存为 `outputs/skill-mdp-modeler.md`:

```markdown
---
name: mdp-modeler
description: 给定一个 task description，在训练前产出 Markov Decision Process spec 并标记 formulation risks。
version: 1.0.0
phase: 9
lesson: 1
tags: [rl, mdp, modeling]
---

给定一个 task（control / game / recommendation / LLM fine-tuning），输出：

1. State。精确的 feature vector 或 tensor spec。解释 Markov property。
2. Action。Discrete set 或 continuous range。Dimensionality。
3. Transition。Deterministic、stochastic-with-known-model，或 sample-only。
4. Reward。Function 与 source。Sparse vs shaped。Terminal vs per-step。
5. Discount。Value 与 horizon justification。

拒绝交付任何 state 为 non-Markovian、且未明确提到 frame-stacking 或 recurrent state 的 MDP。拒绝任何不是根据 target outcome 定义的 reward。标记 infinite-horizon task 上的任何 `γ ≥ 1.0`。标记任何 reward range 超过 typical step reward 100x 的情况，因为这很可能是 gradient-explosion source。
```

## تمرین

1. **Easy.**در`code/main.py`در حال حاضر، این برنامه در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است. در حال اجرا است.
2. **Medium.**برای سیاست تصادفی یکسانی, استفاده$\gamma \in \lbrace 0.5, 0.9, 0.99 \rbrace$运行 `policy_evaluation`✿ هر کس رو`V`打印为4×4网―― توضیح دهید چرا ترمینال  نزدیک ترین حالت ها با افزایش $\gamma$بيشتر رشد ميکنه
3. **Hard.**براي تبديل شبکه دنيا به ستوکاستي: هر عمل به احتمال$p = 0.1$滑向相邻方向―― دوباره ارزیابی سیاست یکسره`V[start]`بهتره یا بد؟ چرا؟

## 关键术语

| Term | 人们的说法 | 实际含义 |
|------|------------|----------|
| MDP | “Reinforcement Learning setup” | 满足 Markov property 的元组 $(S, A, P, R, \gamma)$。 |
| State | “Agent 看到的东西” | 在所选 policy class 下，future dynamics 的 sufficient statistic。 |
| Policy | “Agent 的行为” | Conditional distribution $\pi(a \mid s)$ 或 deterministic map $s \to a$。 |
| Return | “Total reward” | 从当前 step 开始的 discounted sum $\sum \gamma^t r_t$。 |
| Value | “一个 state 有多好” | 在 $\pi$ 下从 $s$ 开始的 expected return。 |
| Q-value | “一个 action 有多好” | 在 $\pi$ 下从 $s$ 开始并以第一个 action $a$ 开始的 expected return。 |
| Bellman equation | “Dynamic programming recursion” | 把 value / Q 分解为 one-step reward 加 discounted successor value 的 fixed-point。 |
| Discount $\gamma$ | “未来 vs 现在” | 远未来 reward 的 geometric weight；effective horizon 为 $\approx 1/(1-\gamma)$。 |

## 延伸阅读

- [Sutton & Barto (2018). Reinforcement Learning: An Introduction, 2nd ed.](http://incompleteideas.net/book/RLbook2020.pdf) 教科书。第3章介绍 MDPs 和 Bellman معادلات;第1章提出 فرضیه پاداش,它支后续每一课──
- [Bellman (1957). Dynamic Programming](https://press.princeton.edu/books/paperback/9780691146683/dynamic-programming) منبع معادله بيلمن
- [OpenAI Spinning Up — Part 1: Key Concepts](https://spinningup.openai.com/en/latest/spinningup/rl_intro.html) از زاویه عمیق RL 写的简洁MDP primer──
- [Puterman (2005). Markov Decision Processes](https://onlinelibrary.wiley.com/doi/book/10.1002/9780470316887)  关于MDPs و روش های دقیق حل عملیات-تحقیق 参考书。
- [Littman (1996). Algorithms for Sequential Decision Making (PhD thesis)](https://www.cs.rutgers.edu/~mlittman/papers/thesis-main.pdf) به عنوان مشخص ترین راهنمایی برای برنامه نویسی پویا استفاده کنید.
