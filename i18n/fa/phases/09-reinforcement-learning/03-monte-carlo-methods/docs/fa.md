# روش های مونت کارلو  یادگیری از قسمت های کامل

> برنامه نویسی پویا  نیاز به مدل٬ مونت کارلو به جز قسمت ها٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 9 · 01 (MDPs), Phase 9 · 02 (Dynamic Programming)
**Time:** ~75 minutes

## 问题

برنامه نویسی پویا خیلی خوبه ولی فرض میکنه که میتونی در مورد هر حالت و عمل سوال کنی$P(s' \mid s, a)$△ در دنیای واقعی تقریباً هیچ چیز به این شکل کار نمی کند. △ روبات نمی تواند به طور قابل تحلیلی محاسبه کند و به طور قابل تحلیلی ضربان مشترک را اضافه کند. △ توزیع پیکسل های دوربین.

شما نیاز به یک روش منحصر به محیط دارید.`s_0, a_0, r_1, s_1, a_1, r_2, …, s_T` با استفاده از آن ارزش های تخمین...

تغییر از DP به MC در فکری بسیار مهم است: ما از * مدل شناخته شده + پشتیبان دقیق * به * نمونه گیری انجام شده + متوسط بازگشت *.

## 概念

![Monte Carlo: rollout, compute returns, average; first-visit vs every-visit](../assets/monte-carlo.svg)

**核心思想，一行表达：** $V^\pi(s) = \mathbb E_\pi[G_t \mid s_t = s] \approx (1/N) \sum_i G^{(i)}(s)$، از جمله$G^{(i)}(s)$در سیاست هست$\pi$下访问 $s$之后观察到的回报──

**First-visit vs every-visit MC。**给定一个多次访问状态 $s$در هر قسمت، اولین بازدید MC فقط آمار بازگشت پس از اولین بازدید؛هر بازدید MC 统计所有 بازدیدها。 اولین بازدید MC غیر جانبدار است。هر بازدید MC در قسمت های محدود 后可能略有偏见, چون آن را به هر قسمت 个数 平均的回报随机, و این تعداد ممکن است با بازگشتها 相关, اما با توجه به تعداد بازدید به طور مداوم بی پایان, دو نفر هم دریافت می کنند.$V^\pi(s)$✿ اولین بازدید 更容易分析 ✿ نمونه های ID)✿ هر بازدید هر قسمت استفاده بیشتر داده، در عمل معمولا دریافت ✿ سریع تر✿

**Incremental mean。**نه ذخیره تمام بازده ها، بلکه تازه متوسط اجرا:

```math
V_n(s) = V_{n-1}(s) + (1/n) [G_n - V_{n-1}(s)]
```

重新整理:$V_{\text{new}} = V_{\text{old}} + \alpha \cdot (\text{target} - V_{\text{old}})$، از جمله$\alpha = 1/n$✿ ✿$1/n$换成 ثابت اندازه پله $\alpha \in (0, 1)$، تو یه محاسبات غیر ثابت میکسی رو بدست میاری که دنبالش میره$\pi$این حرکت از MC 跳 تا TD، دوباره به هر الگوریتم RL مدرن تمام کلیدها را تغییر می دهد.

**Exploration 现在成了问题。**DP 通过枚举触及每个州──MC فقط سیاست می بیند 会访问的州──如果$\pi$در واقع، تمام بخش های منطقه هرگز نمونه گیری نمی شوند، تخمین های ارزش آنها همیشه در صفر باقی می ماند.

1. **Exploring starts。**از随机 (s, a) زوج 开始每个集──保证 پوشش;实践中不现实(你不能把机器人 重置到任意状态)──
2. **ε-greedy。**نسبت به حال Q اقدام بخیلانه ای انجام میدم اما احتمال زیاد$\epsilon$选择随机行动―― همه جفت های عمل دولت به طور فزاینده ای نمونه گیری می شوند――
3. **Off-policy MC。**در سیاست رفتار$\mu$下收集数据,通过 اهمیت نمونه گیری 学习 هدف سیاست $\pi$✿ ویرایش بالا، اما این یک برج از طریق DQN و روش های بازخوردن بفر است.

**Monte Carlo Control。**ارزیابی → بهبود → ارزیابی، مثل تکرار سیاست مانند، اما ارزیابی مبتنی بر نمونه گیری است:

1. 运行 $\pi$، یه قسمت رو گرفتم
2. بر اساس گزارشات مشاهده شده$Q(s, a)$
3. 让 $\pi$نسبت به$Q$تبدیل به یه طمع شدم
4. تکرار کردم

در شرایط گرما و آب، هر جفت بازدیدهای بیحد داشته باشند.$\alpha$满足 رابینز-مونرو) ، به احتمال زیاد 1 收到$Q^{\ast}$و$\pi^{\ast}$

```figure
epsilon-greedy
```

## 动手构建

### مرحله 1: راه اندازی → (s, a, r) 列表

```python
def rollout(env, policy, max_steps=200):
    trajectory = []
    s = env.reset()
    for _ in range(max_steps):
        a = policy(s)
        s_next, r, done = env.step(s, a)
        trajectory.append((s, a, r))
        s = s_next
        if done:
            break
    return trajectory
```

没有模型,只有 `env.reset()`و`env.step(s, a)` رابط با محیط ورزشی مشابه است، اما به طور خلاصه

### مرحله 2: 计算 باز می گردد(反向扫)

```python
def returns_from(trajectory, gamma):
    returns = []
    G = 0.0
    for _, _, r in reversed(trajectory):
        G = r + gamma * G
        returns.append(G)
    return list(reversed(returns))
```

یک بار عبور کرد$O(T)$❖ برعکس تکرار$G_t = r_{t+1} + \gamma G_{t+1}$避免了重复求和──

### مرحله سوم: ارزیابی MC در اولین بازدید

```python
def mc_policy_evaluation(env, policy, episodes, gamma=0.99):
    V = defaultdict(float)
    counts = defaultdict(int)
    for _ in range(episodes):
        trajectory = rollout(env, policy)
        returns = returns_from(trajectory, gamma)
        seen = set()
        for t, ((s, _, _), G) in enumerate(zip(trajectory, returns)):
            if s in seen:
                continue
            seen.add(s)
            counts[s] += 1
            V[s] += (G - V[s]) / counts[s]
    return V
```

واقعا کار کردن در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر است.

### مرحله 4: کنترل کلاهبرداری MC (در سیاست)

```python
def mc_control(env, episodes, gamma=0.99, epsilon=0.1):
    Q = defaultdict(lambda: {a: 0.0 for a in ACTIONS})
    counts = defaultdict(lambda: {a: 0 for a in ACTIONS})

    def policy(s):
        if random() < epsilon:
            return choice(ACTIONS)
        return max(Q[s], key=Q[s].get)

    for _ in range(episodes):
        trajectory = rollout(env, policy)
        returns = returns_from(trajectory, gamma)
        seen = set()
        for (s, a, _), G in zip(trajectory, returns):
            if (s, a) in seen:
                continue
            seen.add((s, a))
            counts[s][a] += 1
            Q[s][a] += (G - Q[s][a]) / counts[s][a]
    return Q, policy
```

### مرحله 5: نسبت به استاندارد طلا DP

وقتی حوادث → ∞ 时,你对 $V^\pi$در واقع، در 4×4 GridWorld 上运行 50،000 قسمت، می توان به میزان تفاوت با DP پاسخ رسید.`~0.1`در محدوده ی

## 常见陷

- **Infinite episodes。**MC        باید * پایان دادن به *                             `max_steps`                                                                                                                                                                                                                                                              
- **Variance。**MC استفاده کامل بازده می کنه... در قسمت های بلند، تفاوت خیلی زیاد، آخرین بار هم بازده می شه$V(s_0)$روش های TD (درسی 04) از طریق بوترسترینگ
- **State coverage。**در حال حاضر، اگر شما در حال انجام یک کار هستید، شما باید به دنبال کار باشید.
- **Non-stationary policies。**اگه$\pi$发生变化(如 MC کنترل 中那样),旧返回来自不同政策──常态-α MC می تواند این نکته را پردازش کند; نمونه-متوسط MC 不行──
- **Off-policy importance sampling。**权重 $\pi(a \mid s)/\mu(a \mid s)$会沿轨迹 连乘──Variance 会随地平线 爆炸──用 per-decision وزن IS 截断,或切换到 TD──


## استفاده کن

روش مونت کارلو در سال 2026:

| Use case | Why MC |
|----------|--------|
| Short-horizon games（blackjack、poker） | Episodes 自然 terminate；returns 清晰。 |
| Logged policy 的 offline evaluation | 对 stored trajectories 的 discounted returns 求平均。 |
| Monte Carlo Tree Search（AlphaZero） | 从 tree leaves 发起的 MC rollouts 指导 selection。 |
| LLM RL evaluation | 为给定 policy 计算 sampled completions 的 average reward。 |
| PPO 中的 baseline estimation | Advantage target $A_t = G_t - V(s_t)$ 使用 MC $G_t$。 |
| RL 教学 | 最简单且真正有效的 algorithm；去掉 bootstrapping 就能看到核心。 |

现代 ژرف-RL الگوریتم ها ((PPO、SAC) خواهد شد منظور $n$- مرحله بازگشت یا GAE، در خالص MC (مکمل بازگشت) و خالص TD (یک مرحله شروع) بین插值── دو نقطه هستند مثال از یک نوع تخمین دهنده──

## تحویلش بده

保存为 `outputs/skill-mc-evaluator.md`:

```markdown
---
name: mc-evaluator
description: 通过 Monte Carlo rollouts 评估 policy，并在可用时生成带有 DP-comparison 的 convergence report。
version: 1.0.0
phase: 9
lesson: 3
tags: [rl, monte-carlo, evaluation]
---

给定一个 environment（episodic，带 reset+step API）和一个 policy，输出：

1. 方法。First-visit vs every-visit MC。理由。
2. Episode budget。目标数量、variance diagnostic、预期 standard error。
3. Exploration plan。ε schedule（如需要）或 exploring starts。
4. Gold-standard comparison。如果是 tabular，则给出 DP-optimal V*；否则给出来自 Q-learning / PPO baseline 的 bound。
5. Termination check。Max-step cap、timeouts、non-terminating trajectories 的处理。

没有 finite horizon cap 时，拒绝在 non-episodic tasks 上运行 MC。对于 tabular tasks，如果每个 state 少于 100 个 episodes，拒绝报告 V^π estimates。将任何具有 zero-variance actions 的 policy 标记为 exploration risk。
```

## تمرین

1. **Easy.**实现 4×4 GridWorld 上 یکپارچه تصادفی سیاست اولین بازدید از ارزیابی MC ٬运行 10,000 قسمت٬将$V(0,0)$随 قسمت شمارش  تغییر منحنیات و DP 答案对照绘制
2. **Medium.**استفاده کن$\epsilon \in \lbrace 0.01, 0.1, 0.3 \rbrace$实现 ε-طمع MC کنترل.  مقایسه 20،000 قسمت  پس از بازگشت متوسط.  منحنی به نظر می رسد چگونه است؟ تعصب-تبدیل تعادل 体现在哪里?
3. **Hard.**استفاده از نمونه گیری اهمیت 实现 *off-policy* MC:在统一随机政策 $\mu$下 جمع آوری داده ها، تخمین گذاری سیاست مطلوب تعیین کننده$\pi$$V^\pi$◊ مقایسه ساده IS、برای هر تصمیم IS 和 وزن IS── کدام تفاوت کمترین است؟

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Monte Carlo | “Random sampling” | 通过对来自分布的 iid samples 求平均来估计 expectations。 |
| Return $G_t$ | “Future reward” | 从 step $t$ 到 episode 结束的 discounted rewards 总和：$\sum_{k\ge 0} \gamma^k r_{t+k+1}$。 |
| First-visit MC | “Count each state once” | 一个 episode 中只有第一次访问会贡献到 value estimate。 |
| Every-visit MC | “Use all visits” | 每次访问都会贡献；有限样本下略有 biased，极限下 consistent，且 sample-efficient 更高。 |
| ε-greedy | “Exploration noise” | 以概率 $1-\epsilon$ 选择 greedy action；以概率 $\epsilon$ 选择 random action。 |
| Importance sampling | “Correcting for sampling from the wrong distribution” | 通过 $\pi(a \mid s)/\mu(a \mid s)$ 乘积对 returns 重新加权，从 $\mu$ 数据估计 $V^\pi$。 |
| On-policy | “Learn from my own data” | Target policy = behavior policy。Vanilla MC、PPO、SARSA。 |
| Off-policy | “Learn from someone else's data” | Target policy ≠ behavior policy。Importance-sampled MC、Q-learning、DQN。 |

## 延伸阅读

- [Sutton & Barto (2018). Ch. 5 — Monte Carlo Methods](http://incompleteideas.net/book/RLbook2020.pdf) 经典处理。
- [Singh & Sutton (1996). Reinforcement Learning with Replacing Eligibility Traces](https://link.springer.com/article/10.1007/BF00114726) اولین بازدید در مقابل هر بازدید تحلیل
- [Precup, Sutton, Singh (2000). Eligibility Traces for Off-Policy Policy Evaluation](http://incompleteideas.net/papers/PSS-00.pdf) خارج از سیاست MC 和 کنترل متغیرها
- [Mahmood et al. (2014). Weighted Importance Sampling for Off-Policy Learning](https://arxiv.org/abs/1404.6362) 现代 مقادیر کم تنوع IS
- [Tesauro (1995). TD-Gammon, A Self-Teaching Backgammon Program](https://dl.acm.org/doi/10.1145/203330.203343) MC / TD خود بازی 收到超人玩的首个大规模实证展示; همچنین در مرحله دوم 后半部分每节课的概念先驱──
