# RL چند عامل

> یک عامل RL  فرضیه محیط استقرار است.  اگر دو عامل در حال یادگیری را به یک جهان قرار دهید، این فرضیه شکست می خورد: هر عامل بخشی از یک عامل دیگر است.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 9 · 04 (Q-learning), Phase 9 · 06 (REINFORCE), Phase 9 · 07 (Actor-Critic)
**Time:** ~45 minutes

## 问题

یک ربات در اتاق در حال یادگیری جهت گیری است، یک تیم فوتبال نیست. یک تیم فوتبال نیست. یک بازار با نمایندگی های داوطلبانه تشکیل شده است.

در هر تنظیم چند عامل، از دیدگاه هر یک از عوامل، عوامل دیگر *就是* بخشی از محیط است. با یادگیری و تغییر رفتار خود، محیط غیر ثابت می شود. ملک مارکوف در حالت بعدی فقط به وضعیت فعلی و اقدامات من بستگی دارد.

این می تواند مدارک تراکنش تابلو را خراب کند. این می تواند عوامل بی سواد عمیق RL را هم نابود کند. آنها در چرخه ای به یکدیگر پیگرد می کنند و همیشه نمی توانند به سیاست های ثابت دست یابند. شما نیاز به یک فناوری چند عامل دارید.

برنامه های سال 2026 شامل: روبات های رطوبت، مسیرهای ترافیک، ناوگان های خودروهای مستقل، شبیه سازهای بازار، سیستم های LLM چند عامل (فاز 16) و همچنین هر بازی ای که دارای چند بازیکن هوشمند باشد.

## 概念

![Four MARL regimes: indep, centralized critic, self-play, league](../assets/marl.svg)

**Formalism: Markov Game.**MDP           $S$、عمل مشترک $a = (a_1, \ldots, a_n)$انتقال$P(s' \mid s, a)$، و پاداش هر مامور$R_i(s, a, s')$✿ هر مامور$i$در سیاست خودش$\pi_i$اگه پاداش ها کاملاً مشابه باشه،**fully cooperative**اگر صفر باشد، این**adversarial**اگر مخلوط شده، پس هم هست**general-sum**

**核心挑战：**

- **Non-stationarity.**از طرف مامور$i$از نگاهي که نگاه ميکني$P(s' \mid s, a_i)$取决于$\pi_{-i}$و داره عوض ميشه
- **Credit assignment.**در پاداش مشترک، کدام عامل باعث شد؟
- **Exploration coordination.**ماموران باید استراتژی های تعویض آمیز را کشف کنند نه اینکه دوباره تلاش کنند تا یک کشور را کشف کنند.
- **Scalability.**فضای عملی مشترک 会随 $n$نمره رشد:
- **Partial observability.**هر مامور فقط مي تونه مشاهدات خودشو ببينه.

**四种主导范式：**

**1. Independent Q-learning / independent PPO (IQL, IPPO).**هر عامل یاد بگیرد که خود را Q یا سیاست، دیگر عوامل را به عنوان بخشی از محیط خود قرار دهد. ساده، گاهی موثر است. به ویژه تجربه تکرار شده است. به عنوان یک مدل سازی ساده ای از عوامل.

**2. Centralized training, decentralized execution (CTDE).**تمام عوامل با سیاست های خاص خود هستند$\pi_i$، با مشاهدات محلی$o_i$برای شرایط تعینات، اجرای غیرمتمرکز استاندارد است. در دوره آموزش، منتقد متمرکز است.$Q(s, a_1, \ldots, a_n)$به صورت کامل وضعیت جهانی و اقدامات مشترک به عنوان شرایط:
- **MADDPG**(لو و همکاران 2017): 带有每个代理 一个集中批评的 DDPG──
- **COMA**(Foerster et al. 2017): اصل اصل ضدفی است  سوال  اگر من در آن زمان اقدام کنم $a'$، پاداش من خواهد بود چقدر؟
- **MAPPO**-**IPPO**با منتقد مشترک (Yu et al. 2022): 带有中心化的 ارزش عملکرد PPO──2026 سال همکاری MARL 中的主导方法──
- **QMIX**(Rashid و همکاران 2018): تجزیه ارزش$Q_{\text{tot}}(s, a) = f(Q_1(s, a_1), \ldots, Q_n(s, a_n))$,并使用混合 یکسره

**3. Self-play.**دو نسخه از یک عامل با یکدیگر در مقابل جنگ هستند. سیاست در مقابل یکدیگر.

**4. League play.**خود بازی به سمت کل-هم / محیط های خصومت آمیز گسترش: حفظ یک گروه گذشته و فعلی سیاست ها، از لیگ در حال گرفتن مخالف،并 در جهت آنها آموزش.

**Communication.**اجازه دادن به ماموران ارسال پيام هاي آموخته شده به همديگه$m_i$فورستر و همکاران (2016) نشان می دهد که ارتباطات بین عوامل قابل تشخیص می تواند از پایان تا پایان آموزش داده شود. امروزه سیستم های چند عامل مبتنی بر LLM (فاز 16) اساسا با استفاده از ارتباطات زبان طبیعی است.


```figure
f3-marl-orbit
```

## ساختش

این کلاس با استفاده از یک 6×6 GridWorld، شامل دو عامل همکاری است. آنها از زاویه های متقابل شروع می شوند، باید به یک هدف مشترک برسند. پاداش مشترک:当任一代理 仍在移动时,每步`-1`؛ دو تا تا زمان رسيدن`+10`参见 `code/main.py`

### مرحله 1: محیط چند عامل

```python
class CoopGridWorld:
    def __init__(self):
        self.size = 6
        self.goal = (5, 5)

    def reset(self):
        return ((0, 0), (5, 0))  # two agents

    def step(self, state, actions):
        a1, a2 = state
        new1 = move(a1, actions[0])
        new2 = move(a2, actions[1])
        done = (new1 == self.goal) and (new2 == self.goal)
        reward = 10.0 if done else -1.0
        return (new1, new2), reward, done
```

* فضای عمل مشترک (Joint)`|A|² = 16`✿حالتی جهانی دو مکان است٬٬

### 步骤 2: یادگیری مستقل Q

هر عامل 运行自己的Q-table,以共同状态 作为关键. هر مرحله:两者都选择 ε-贪行动, جمع آوری انتقال مشترک,并各自用共享奖励 更新自己的Q──

```python
def independent_q(env, episodes, alpha, gamma, epsilon):
    Q1, Q2 = defaultdict(default_q), defaultdict(default_q)
    for _ in range(episodes):
        s = env.reset()
        done = False
        while not done:
            a1 = epsilon_greedy(Q1, s, epsilon)
            a2 = epsilon_greedy(Q2, s, epsilon)
            s_next, r, done = env.step(s, (a1, a2))
            if done:
                Q1[s][a1] += alpha * (r - Q1[s][a1])
                Q2[s][a2] += alpha * (r - Q2[s][a2])
                break
            target1 = r + gamma * max(Q1[s_next].values())
            target2 = r + gamma * max(Q2[s_next].values())
            Q1[s][a1] += alpha * (target1 - Q1[s][a1])
            Q2[s][a2] += alpha * (target2 - Q2[s][a2])
            s = s_next
```

این در این کار موثر است، زیرا پاداش ها بسیار فشرده و با هم برابر است. در وظایف به شدت مرتبط، به عنوان مثال، یک عامل باید* منتظر* ماموریت دیگری باشد.

### مرحله 3: Q متمرکز با بروزرسانی ارزش تجزیه شده

برای اقدامات مشترک استفاده کنید یک سوال:$Q(s, a_1, a_2)$ با استفاده از پاداش مشترک 更新──执行时通过 هامر گذاری来分散:$\pi_i(s) = \arg\max_{a_i} \max_{a_{-i}} Q(s, a_1, a_2)$ آن را با استفاده از فضای عمل مشترک در سطح شاخص تبدیل به یک دیدگاه جهانی درست

### 步骤 4: 简单 خود بازی

با يک مامور، دو نقش. مامور آموزش A با مامور مبارزه B.$K$个集,把 A's weights 复制到 B――对称训练,进展一致―― AlphaZero نسخه کوچک شده――

## 常见陷

- **Non-stationary replay.**استفاده از عوامل مستقل 时, تجربی تکرار بیش از یک عامل بدتر, چون انتقال های قدیمی توسط مخالفان از حال حاضر گذشته است 生成的──修复: مطابق با حال 重新标注或加权──
- **Credit assignment ambiguity.**长 后得到共享奖励;没有明确方式说明哪个代理做出贡献──修复:counterfactual baselines(COMA),或按代理做奖励塑造──
- **Policy drift / chasing.**بهترین پاسخ هر عامل با بروزرسانی و تغییر یک عامل دیگر است.
- **Reward hacking via coordination.**عوامل 找到了设计者没有预期到的协调 exploits── 卖场代理会收到报价零──修复:谨慎的奖励设计、行为限制──
- **Exploration redundancy.**两个代理 探索相同的状态action对──修复: هر عامل استفاده از پاداش های انتروپی، یا شرایط نقش──
- **League cycles.**纯自动玩可能卡在统治周期 中──修复:使用包含多样对手的联赛比赛──
- **Sample explosion.** `n`个 عوامل × فضای دولت × اقدامات مشترک。用 تقریب تقریب 近似; استفاده از فضاهای عمل فاکتور شده(هر عامل یک سر تولید سیاست)。

## استفاده کن

سال 2026 MARL 应用图谱:

| Domain | Method | Notes |
|--------|--------|-------|
| Cooperative navigation / manipulation | MAPPO / QMIX | CTDE；shared critic + decentralized actors。 |
| Two-player games (chess, Go, poker) | Self-play with MCTS (AlphaZero) | Zero-sum；对称训练。 |
| Complex multiplayer (Dota, StarCraft) | League play + imitation pretraining | OpenAI Five, AlphaStar。 |
| Autonomous-vehicle fleets | CTDE MAPPO / PPO with attention | Partial obs；可变 team sizes。 |
| Auction markets | Game-theoretic equilibrium + RL | 当 `n` → ∞ 时使用 mean-field RL。 |
| LLM multi-agent systems (Phase 16) | Natural-language comm + role conditioning | RL loop 位于 agent-planning layer。 |

در سال 2026، بزرگترین رشد زمینه MARL مبتنی بر سیستم LLM است: توسط گروه های تشکیل شده از عوامل مدل زبان مذاکره، بحث، ساخت نرم افزارها.

## تحویلش بده

保存为 `outputs/skill-marl-architect.md`:

```markdown
---
name: marl-architect
description: 为给定任务选择正确的 multi-agent RL regime（IPPO, CTDE, self-play, league）。
version: 1.0.0
phase: 9
lesson: 10
tags: [rl, multi-agent, marl, self-play]
---

给定一个包含 `n` 个 agents 的任务，输出：

1. Regime classification。Cooperative / adversarial / general-sum。说明理由。
2. Algorithm。IPPO / MAPPO / QMIX / self-play / league。理由要关联 coupling tightness 和 reward structure。
3. Information access。Centralized training（哪些 global info 会进入 critic）？Decentralized execution？
4. Credit assignment。Counterfactual baseline、value decomposition，或 reward shaping。
5. Exploration plan。Per-agent entropy、population-based training，或 league。

在 tightly-coupled cooperative tasks 上拒绝 independent Q-learning。拒绝为存在 cycle risks 的 general-sum 推荐 self-play。标记任何没有 fixed-opponent eval 的 MARL pipeline（cherry-picked self-play numbers 很常见）。
```

## تمرین

1. **Easy.**در همکاری دو عامل GridWorld 上 آموزش مستقل Q- یادگیری.
2. **Medium.** اضافه کردن یک  هماهنگی وظیفه: فقط زمانی که دو عامل در یک چرخه در مسیر هدف، تا به دست آوردن هدف.
3. **Hard.**实现 یک منتقد متمرکز برای آموزش سبک MAPPO و هماهنگی با کار خود مختار PPO در مقایسه با سرعت تقارب

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Markov game | "Multi-agent MDP" | $(S, A_1, \ldots, A_n, P, R_1, \ldots, R_n)$；每个 agent 都有自己的 reward。 |
| CTDE | "Centralized training, decentralized execution" | Training time 使用 joint critic；每个 agent 的 policy 只使用 local obs。 |
| IPPO | "Independent PPO" | 每个 agent 单独运行 PPO。简单 baseline；经常被低估。 |
| MAPPO | "Multi-agent PPO" | 带有以 global state 为条件的 centralized value function 的 PPO。 |
| QMIX | "Monotonic value decomposition" | $Q_{\text{tot}} = f_{\text{monotone}}(Q_1, \ldots, Q_n)$ 允许 decentralized argmax。 |
| COMA | "Counterfactual multi-agent" | Advantage = 我的 Q 减去对我的 action 做 marginalizing 后的 expected Q。 |
| Self-play | "Agent vs past self" | 单个 agent，两个 roles；zero-sum games 的标准方法。 |
| League play | "Population training" | 缓存过去的 policies，从 pool 中采样 opponents；处理 strategy cycles。 |

## 延伸阅读

- [Lowe et al. (2017). Multi-Agent Actor-Critic for Mixed Cooperative-Competitive Environments (MADDPG)](https://arxiv.org/abs/1706.02275) 带 مرکزی انتقادات 
- [Foerster et al. (2017). Counterfactual Multi-Agent Policy Gradients (COMA)](https://arxiv.org/abs/1705.08926) با استفاده از خط های پایه ی ضد واقعیت در زمینه اعطای اعتبارها
- [Rashid et al. (2018). QMIX: Monotonic Value Function Factorisation](https://arxiv.org/abs/1803.11485) 带 monotonicity ارزش تجزیه 
- [Yu et al. (2022). The Surprising Effectiveness of PPO in Cooperative Multi-Agent Games (MAPPO)](https://arxiv.org/abs/2103.01955) PPO به مارل بیرون اومده
- [Vinyals et al. (2019). Grandmaster level in StarCraft II using multi-agent reinforcement learning (AlphaStar)](https://www.nature.com/articles/s41586-019-1724-z) بازی لیگ بزرگ
- [Silver et al. (2017). Mastering the game of Go without human knowledge (AlphaGo Zero)](https://www.nature.com/articles/nature24270) بازی های صفر جمع 中的纯粹自动玩──
- [Sutton & Barto (2018). Ch. 15 — Neuroscience & Ch. 17 — Frontiers](http://incompleteideas.net/book/RLbook2020.pdf)  شامل آموزش برای تنظیمات چند عامل و مشکل عدم ایستگاهیت، و CTDE برای حل این مشکل طراحی شده است.
- [Zhang, Yang & Başar (2021). Multi-Agent Reinforcement Learning: A Selective Overview](https://arxiv.org/abs/1911.10635)  پوشش همکاری های رقابت و MARL مخلوط و نتایج تقارب
