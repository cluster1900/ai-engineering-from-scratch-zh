# برنامه نویسی پویا  تکرار سیاست و تکرار ارزش

> برنامه نویسی پویا RL است. شما قبلاً از عملکردهای انتقال و پاداش آگاه بوده اید. شما فقط نیاز به تکرار معادله بلمن دارید تا زمانی که$V$یا$\pi$این روش مبتنی بر نمونه گیری است که هر کدام سعی می کنند به پایه ی آن نزدیک شوند.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 9 · 01 (MDPs)
**Time:** ~75 minutes

## 问题

شما یک مدل شناخته شده از MDP: شما می توانید برای هر دو حالت عمل سوال کنید $P(s' \mid s, a)$و$R(s, a, s')$✿库存经理知道需求分布✿棋盘游戏有确定性过渡✿ GridWorld فقط需要四行Python✿你有一个模型✿✿

RL بدون مدل ((Q-Learning、PPO、REINFORCE) برای وضعیت بدون مدل ایجاد شده است، یعنی شما فقط می توانید از محیط نمونه بگیرید. اما وقتی که شما واقعا یک مدل دارید، روش های سریع تر وجود دارد: برنامه نویسی پویا.

شما در سال 2026 هنوز به آنها نیاز دارید، به دلیل سه نکته وجود دارد. اول، تحقیقات RL در هر محیط تابلو (GridWorld, FrozenLake, CliffWalking) با استفاده از DP 求解، برای تولید سیاست استاندارد طلا استفاده می شود. دوم، ارزش های دقیق می توانند به شما اجازه دهند که روش های نمونه گیری را *debug* کنید. اگر Q-Learning برای$V^{\ast}(s_0)$در مقایسه با DP  پاسخ تفاوت 30٪، یادگیری Q شما در مورد یک خطا وجود دارد.

## 概念

![Policy iteration and value iteration, side by side](../assets/dp.svg)

**两个算法，都是 Bellman 上的 fixed-point iteration。**

**Policy iteration。**交替执行两个步骤, تا سیاست تغییر نکند.

1. * ارزیابی:* 给定 سیاست $\pi$,反复应用$V(s) \leftarrow \sum_a \pi(a \mid s) \sum_{s',r} P(s',r \mid s,a) [r + \gamma V(s')]$تا اینکه دریافت کنم، تا حساب کنم$V^\pi$
2. *تحسين:* 给定 $V^\pi$،让 $\pi$نسبت به$V^\pi$变为贪:$\pi(s) \leftarrow \arg\max_a \sum_{s',r} P(s',r \mid s,a) [r + \gamma V(s')]$

收是有保证的,因为 (a) هر مرحله بهبود باید حفظ شود $\pi$تغییر نمی کند، یا باید به شدت بهبود برخی از دولت $V^\pi$,(ب) فضای سیاست های تعیین کننده محدود است. حتی در فضاهای بزرگ، معمولاً در حدود 520 بار تکرار خارجی در داخل دریافت می شود.

**Value iteration。**به ارزیابی و بهبود 合并成一次扫扫――应用 بيلمن * بهینه سازی * معادله:

```math
V(s) \leftarrow \max_a \sum_{s',r} P(s',r \mid s,a) [r + \gamma V(s')]
```

重复 تا$\max_s \lvert V_{\text{new}}(s) - V(s) \rvert < \epsilon$◊ آخرین گزاره انتخاب اقدام طمع آمیز 提取 سیاست. ◊ هر تکرار سخت تر است، زیرا حلقه ارزیابی داخلی وجود ندارد، اما معمولاً نیاز به تکرار های بیشتری دارد تا دریافت شود.

**Generalized policy iteration (GPI)。**统一视角──值函数 和政策被锁定在一个双向改进循环中;任何同时推动二者走向相互一致的方法(غیر متوافق ارزش تکرار、修改政策 تکرار、Q-learning、演员-批判、PPO) همه نمونه ای از GPI هستند──

**为什么 $\gamma < 1$ 很重要。**اپراتور بيلمن در اون دور يه کم$\gamma$- انقباض:$\lVert T V - T V' \rVert_\infty \le \gamma \lVert V - V' \rVert_\infty$✿ انقباض به معنی تنها نقطه ثابت 和几何收✿ حذف ✿$\gamma < 1$،تو از دست دادي، نیاز به افق محدود يا جذب حالت پاياني

```figure
value-iteration-gamma
```

## 动手构建

### مرحله اول: 构建 مدل MDP GridWorld

استفاده از درس 01 در همان 4×4 GridWorld... ما اضافه کردن یک استوکاستیک 变体:代理 以`0.1`احتمال حرکت به سمت عمودی

```python
SLIP = 0.1

def transitions(state, action):
    if state == TERMINAL:
        return [(state, 0.0, 1.0)]
    outcomes = []
    for direction, prob in action_probs(action):
        outcomes.append((apply_move(state, direction), -1.0, prob))
    return outcomes
```

`transitions(s, a)`برگرد`(s', r, p)`列表──这是整个模型──

### مرحله دوم: ارزیابی سیاست

سیاست مشخص`π(s) = {action: prob}`، 代 بيلمن معادله، تا $V$تغییر:

```python
def policy_evaluation(policy, gamma=0.99, tol=1e-6):
    V = {s: 0.0 for s in states()}
    while True:
        delta = 0.0
        for s in states():
            v = sum(pi_a * sum(p * (r + gamma * V[s_prime])
                              for s_prime, r, p in transitions(s, a))
                   for a, pi_a in policy(s).items())
            delta = max(delta, abs(v - V[s]))
            V[s] = v
        if delta < tol:
            return V
```

### مرحله سوم: بهبود سیاست

با هم$V$سیاست طمع آمیز          $\pi$✿ اگر$\pi$هيچ تغييري در اين صورت نيست، پس برگرديم، چون ما به بهترين نقطه رسيديم.

```python
def policy_improvement(V, gamma=0.99):
    new_policy = {}
    for s in states():
        best_a = max(
            ACTIONS,
            key=lambda a: sum(p * (r + gamma * V[s_prime])
                              for s_prime, r, p in transitions(s, a)),
        )
        new_policy[s] = best_a
    return new_policy
```

### مرحله 4: 组合起来

```python
def policy_iteration(gamma=0.99):
    policy = {s: "up" for s in states()}   # arbitrary start
    for _ in range(100):
        V = policy_evaluation(lambda s: {policy[s]: 1.0}, gamma)
        new_policy = policy_improvement(V, gamma)
        if new_policy == policy:
            return V, policy
        policy = new_policy
```

در 4×4 上典型会在 46 بار تکرار بیرونی内收──输出 $V^{\ast}(0,0) \approx -6$و همچنین یک سیاست برای کاهش تعداد مراحل

### مرحله 5: تکرار ارزش (单 loop 版本)

```python
def value_iteration(gamma=0.99, tol=1e-6):
    V = {s: 0.0 for s in states()}
    while True:
        delta = 0.0
        for s in states():
            v = max(sum(p * (r + gamma * V[s_prime])
                       for s_prime, r, p in transitions(s, a))
                   for a in ACTIONS)
            delta = max(delta, abs(v - V[s]))
            V[s] = v
        if delta < tol:
            break
    policy = policy_improvement(V, gamma)
    return V, policy
```

نقطه ثابت مشابه، کمتر از تعداد کد

## 常见陷

- **忘记处理 terminals。**اگه به حالت جذب کننده استفاده کنی، هنوز هم یک عمل بهتر و بدون تغییر رو بدست میاره`if s == terminal: V[s] = 0`حفاظت
- **Sup-norm vs L2 convergence。**استفاده کنید`max |V_new - V|`, استفاده نکن از متوسط ارزش.
- **In-place vs synchronous updates。**تازه تر شدن`V[s]`(گاوس-سایدل) نسبت به استفاده از تک تک`V_new`dict(Jacob)收更快── کد تولید استفاده در محل──
- **Policy ties。**اگر دو عمل دارای ارزش Q یکسان باشند،`argmax`ممکن است هر تکرار با روش های مختلف به طور متفاوت از یک خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط
- **State-space explosion。**هر بار که مي تونيم بگيم$O(\lvert S \rvert \cdot \lvert A \rvert)$◊ بیشترین استفاده را در حدود 107 ایالت می توان کرد.


## استفاده کن

در سال 2026، DP یک حلقه داخلی برای برنامه ریزی کننده ها است.

| Use case | Method |
|----------|--------|
| 精确求解小型 tabular MDP | Value iteration（更简单）或 policy iteration（outer steps 更少） |
| 验证 Q-learning / PPO 实现 | 在 toy environment 上与 DP-optimal $V^{\ast}$ 对比 |
| Model-based RL（Phase 9 · 10） | 在 learned transition model 上做 Bellman backup |
| AlphaZero / MuZero 中的 Planning | Monte Carlo Tree Search = async Bellman backup |
| Offline RL（CQL、IQL） | Conservative Q-iteration，即带有 OOD actions penalty 的 DP |

هر وقت کسی میگه ظروف ارزش مطلوب 时، آنها اشاره می کنند قطعی ثابت DP ──当你在论文中看到 $V^{\ast}$یا$Q^{\ast}$. لطفاً اين حلقه رو تصور کن

## تحویلش بده

保存为 `outputs/skill-dp-solver.md`:

```markdown
---
name: dp-solver
description: 通过 policy iteration 或 value iteration 精确求解小型 tabular MDP。报告收敛行为。
version: 1.0.0
phase: 9
lesson: 2
tags: [rl, dynamic-programming, bellman]
---

给定一个已知 model 的 MDP，输出：

1. 选择。Policy iteration vs value iteration。理由需关联 |S|、|A|、γ。
2. 初始化。V_0、starting policy。Convergence sensitivity。
3. 停止条件。Sup-norm tolerance ε。预期 sweeps 数。
4. 验证。精确计算的 V*(s_0)。提取出的 Greedy policy。
5. 使用方式。这个 baseline 将如何用于 debug/evaluate sampling-based methods。

拒绝在 state spaces > 10⁷ 上运行 DP。没有 sup-norm check 时，拒绝声称收敛。将 infinite-horizon task 上任何 γ ≥ 1 标记为 guarantee violation。
```

## تمرین

1. **Easy.**در 4×4 GridWorld 上用 $\gamma \in \lbrace 0.9, 0.99 \rbrace$运行 تکرار ارزشها$\max \lvert \Delta V \rvert < 10^{-6}$چقدر طول ميکشه؟$V^{\ast}$打印为4×4 شبکه
2. **Medium.**در *استوچاسtic* GridWorld`0.1`) 上比较政策 تکراری 和 ارزش تکراری ٬统计:sweeps、wall-clock time、最终 $V^{\ast}(0,0)$✿ کدام یک از این تکرار ها سریع تر است؟
3. **Hard.**构建 اصلاح شده سیاست تکرار: در مرحله ارزیابی 中, فقط运行 $k$بعد از اينکه از دستش بريم، به جاي اينکه از دستش بريم$k \in \lbrace 1, 2, 5, 10, 50 \rbrace$ نقاشی$V^{\ast}(0,0)$اشتباه در مقابل$k$                                                                                                                                                                                                                                                              

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Policy iteration | “DP algorithm” | 交替进行 evaluation（$V^\pi$）和 improvement（相对于 $V^\pi$ 的 greedy $\pi$），直到 policy 不再变化。 |
| Value iteration | “Faster DP” | Bellman optimality backup 在一次 sweep 中应用；几何收敛到 $V^{\ast}$。 |
| Bellman operator | “The recursion” | $(T V)(s) = \max_a \sum P (r + \gamma V(s'))$；sup-norm 下的 $\gamma$-contraction。 |
| Contraction | “Why DP converges” | 任何满足 $\lVert T x - T y \rVert \le \gamma \lVert x - y \rVert$ 的 operator $T$ 都有唯一 fixed point。 |
| GPI | “Everything is DP” | Generalized Policy Iteration：任何推动 $V$ 和 $\pi$ 达到相互一致的方法。 |
| Synchronous update | “Jacobi-style” | 在一次 sweep 中始终使用旧的 $V$；便于清晰分析，但更慢。 |
| In-place update | “Gauss-Seidel-style” | 使用正在被更新的 $V$；实践中收敛更快。 |

## 延伸阅读

- [Sutton & Barto (2018). Ch. 4 — Dynamic Programming](http://incompleteideas.net/book/RLbook2020.pdf) تکرار سیاست و تکرار ارزش 
- [Bertsekas (2019). Reinforcement Learning and Optimal Control](http://www.athenasc.com/rlbook.html) در مورد نقشه برداری انقباض 论证的严谨处理
- [Puterman (2005). Markov Decision Processes](https://onlinelibrary.wiley.com/doi/book/10.1002/9780470316887) تکرار اصلاح شده سیاست ها  و تحلیل تراکم آن
- [Howard (1960). Dynamic Programming and Markov Processes](https://mitpress.mit.edu/9780262582300/dynamic-programming-and-markov-processes/) اصل اصلی سیاست تکرار کاغذ
- [Bertsekas & Tsitsiklis (1996). Neuro-Dynamic Programming](http://www.athenasc.com/ndpbook.html) از DP تا نزدیک-DP / عمیق RL                                                                                                                                                                                                                                                         
