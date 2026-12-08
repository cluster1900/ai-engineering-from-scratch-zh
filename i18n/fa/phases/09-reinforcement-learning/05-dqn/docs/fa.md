# شبکه های Q عمیق (DQN)

> 2013:Mnih در پیکسل های اولیه 上 آموزش یک شبکه Q- یادگیری، در هفت بازی Atari  بازی تمام کلاسیکی RL عامل شکست. 2015: گسترش به 49 بازی, منتشر شده در طبیعت 上,点燃了深度RL 时代.

**类型：**ساخت
**语言：**پایتون، تایپ اسکریپت
**前置要求：**مرحله 3 · 03 (تعمیر مجدد) ، مرحله 9 · 04 (تعلم Q، SARSA)
**时间：**~75 دقیقه

## 问题

جدول Q- یادگیری  نیاز به برای هر (حالت، عمل) برای حفظ تک تک یک Q- ارزش。 یک شطرنج صفحه حدود 1043 state。 یک Atari 画面是 210×160×3 = 100,800 个特征。 جدول RL در چند هزار ایالت 时就会失效,更不用说数十亿州。

بعدش، روش اصلاحي رو واضح ميکنه: با نيتر نيوراني$Q(s, a; \theta)$替换 Q-table―― اما بعد از این اتفاقات به وضوح چند دهه طول کشید تا به اینجا رفت― 搭配 Q-learning 简单的函数近似 搭配 Q-learning 会在 致命三三 下发散:函数近似 + bootstrapping + غیر پالیسی یادگیری― Mnih et al. (2013, 2015) 找出三个能稳定学习过程的工程技巧:

1. **Experience replay**让过渡 去相关――
2. **Target network**结 هدف بوتر استراپ
3. **Reward clipping**归一化 درجه بندی 幅度。

DQN Atari بالا اولین بار با استفاده از یک ساختار و یک پارامتر بالا 集合، از پیکسل های اولیه  حل چند ده مشکل کنترل است. بعد از ساخت تمام روش های عمیق RL  شامل DDQN، Rainbow، دویدن، توزیع، R2D2، Agent57، همه بر روی این سه تکنیک پایه است.

## 概念

![DQN training loop: env, replay buffer, online net, target net, Bellman TD loss](../assets/dqn.svg)

**目标。**DQN در عملکرد Q عصبی 上 حداقل کردن یک مرحله از دست دادن TD:

```math
L(\theta) = \mathbb{E}_{(s,a,r,s') \sim D}[ (r + \gamma \max_{a'} Q(s', a'; \theta^-) - Q(s, a; \theta))^2 ]
```

$\theta$= شبکه آنلاین، هر مرحله از طریق گرادینت دزد شدن 更新。$\theta^-$= شبکه هدف، از دوره ای$\theta$复制(تقريباً هر 10 هزار قدم یکبار)$D$= بازخورد بازخورد انتقال های گذشته

**三个技巧，按重要性排序：**

**Experience replay。**یک شامل`~10⁶`هر مرحله از تمرین در هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از هر مرحله از این مرحله از این مرحله از این مرحله از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق از طریق

**Target network。**در دو طرف از راه بيلمن هم با استفاده از شبکه ي مشابهي$Q(\cdot; \theta)$، می گذارد هدف در هر بار تازه کار حرکت کند، یعنی دنبال کردن خود را با عقب رانند.$Q(\cdot; \theta^-)$، وزنهايش 结──每隔 $C$步,复制 $\theta \to \theta^-$✿ این باعث می شود که هدف بازپسین در هزاران مرحله درجه بندی در حفظ ثبات٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬$\theta^- \leftarrow \tau \theta + (1-\tau) \theta^-$(برای استفاده از DDPG، SAC) یک تغییر ساده تر است.

**Reward clipping。**اندازه پاداش آتاري از 1 تا 1000+ فرق داره$\lbrace-1, 0, +1 \rbrace$می توان یک درجه بندی را متوقف کرد. وقتی مقدار پاداش مهم است، این اشتباه است. اما برای آتاری می توان گفت، زیرا فقط نماد مهم است.

**Double DQN。**Hasselt (2016) 修复了最大化偏见: استفاده از شبکه آنلاین 来*选择* عمل، استفاده از شبکه هدف 来* ارزیابی* آن。

```math
\text{target} = r + \gamma Q(s', \arg\max_{a'} Q(s', a'; \theta); \theta^-)
```

این یک جایگزین افتادن است، تاثیرات بهتر است.

**其他改进（Rainbow, 2017）：**بازی مجدد اولویت بندی شده است (((更多采样高TD خطا انتقال)$V(s)$و مزایای) ̳شبکه های سر و صدا (شبکه های سر و صدا) ̳بازرسی آموخته شده ̳بازدید مرحله ای ̳Q توزیع (C51/QR-DQN) ̳بدات چند مرحله ای ̳ هر یک از آنها باعث افزایش چند صد امتیاز می شود ̳收益大致可叠加』.


```figure
f3-dqn-stability
```

## ساختش

کد این جا فقط stdlib و numpy-free است: ما در یک شبکه کوچک مداوم GridWorld 上 با استفاده از یک لایه پنهان MLP دست نوشته شده است، بنابراین هر مرحله آموزش می تواند در مایکرو ثانیه در جریان باشد.

### 步骤 1: بازخورد بازخورد

```python
class ReplayBuffer:
    def __init__(self, capacity):
        self.buf = []
        self.capacity = capacity
    def push(self, s, a, r, s_next, done):
        if len(self.buf) == self.capacity:
            self.buf.pop(0)
        self.buf.append((s, a, r, s_next, done))
    def sample(self, batch, rng):
        return rng.sample(self.buf, batch)
```

آتاری تقریباً با ظرفیت ۱۰۶ مورد استفاده می کند، مانند DQN اولیه.

### قدم 2: یک شبکه کوچک Q (MLP)

```python
class QNet:
    def __init__(self, n_in, n_hidden, n_actions, rng):
        self.W1 = [[rng.gauss(0, 0.3) for _ in range(n_in)] for _ in range(n_hidden)]
        self.b1 = [0.0] * n_hidden
        self.W2 = [[rng.gauss(0, 0.3) for _ in range(n_hidden)] for _ in range(n_actions)]
        self.b2 = [0.0] * n_actions
    def forward(self, x):
        h = [max(0.0, sum(w * xi for w, xi in zip(row, x)) + b) for row, b in zip(self.W1, self.b1)]
        q = [sum(w * hi for w, hi in zip(row, h)) + b for row, b in zip(self.W2, self.b2)]
        return q, h
```

پیش رو: خطی → ReLU → خطی.

### 步骤 3: DQN تازه

```python
def train_step(online, target, batch, gamma, lr):
    grads = zeros_like(online)
    for s, a, r, s_next, done in batch:
        q, h = online.forward(s)
        if done:
            y = r
        else:
            q_next, _ = target.forward(s_next)
            y = r + gamma * max(q_next)
        td_error = q[a] - y
        accumulate_grads(grads, online, s, h, a, td_error)
    apply_sgd(online, grads, lr / len(batch))
```

شکلش در کلاس 04 است. فقط دو نکته فرق داره:$Q(\cdot; \theta)$انجام بازپاشا، نه جدول شاخص؛$Q(\cdot; \theta^-)$

### مرحله 4: حلقه بیرونی

به هر قسمت، بر اساس$Q(\cdot; \theta)$执行 ε-greedy,把 transitions 放入缓冲,采样minibatch,执行一次渐进步,并周期性同步 $\theta^- \leftarrow \theta$✿ مدل:

```python
for episode in range(N):
    s = env.reset()
    while not done:
        a = epsilon_greedy(online, s, epsilon)
        s_next, r, done = env.step(s, a)
        buffer.push(s, a, r, s_next, done)
        if len(buffer) >= batch:
            train_step(online, target, buffer.sample(batch), gamma, lr)
        if steps % sync_every == 0:
            target = copy(online)
        s = s_next
```

در این برنامه با استفاده از 16 بعدی یک حالت گرم در شبکه جهانی، آژانس در حدود 500 قسمت در حال حاضر در حال یادگیری نزدیک به بهترین سیاست است. در آتاری، آن را به 200M فریم گسترش داده و اضافه کردن CNN ویژگی استخراج کننده.

## 常见陷

- **Deadly triad。**تقریب عملکرد + خارج از سیاست + بوتر استریپنگ 可能发散──DQN 使用 هدف شبکه + تکرار 缓解这个问题;不要移除任何一个──
- **Exploration。**ε  باید کاهش یابد، معمولا در مرحله ۱۰٪ قبل از تمرین از ۱.۰  کاهش تا ۰.۰۱٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
- **Overestimation。**برای صدای بلند`max`会产生向上偏差──生产中始终使用双DQN──
- **Reward scale。**剪剪或归归化奖励; درجه بندی 幅度与奖励大小 成正比──
- **Replay buffer coldstart。**در بفر  دارای چند هزار انتقال  قبل از تمرین نکنید ٬ بر اساس حدود 20 نمونه از درجه بندی های اولیه می توان آنها را به خوبی تنظیم کرد٬٬
- **Target sync frequency。**太频繁 ≈ 没有目标网;太不频繁 ≈ اهداف 过时――Atari DQN 使用 10,000 个 env 步骤――经验规则:每约1/100 个训练视野 同步一次――
- **Observation preprocessing。**Atari DQN 堆叠 4 ,使状态 满足 Markov──任何包含速度信息的环境都需要框架-اسٹیکینگ یا حالت تکراری──

## استفاده کن

تا سال 2026، DQN خیلی کم از آن پیشرفته است، اما هنوز هم یک الگوریتم غیر سیاسی است:

| Task | 首选 Method | 为什么不是 DQN？ |
|------|-------------|------------------|
| Discrete-action Atari-like | Rainbow DQN or Muesli | 同一框架，更多技巧。 |
| Continuous control | SAC / TD3 (Phase 9 · 07) | DQN 没有 policy network。 |
| On-policy / high-throughput | PPO (Phase 9 · 08) | 没有 replay buffer；更容易扩展。 |
| Offline RL | CQL / IQL / Decision Transformer | Conservative Q targets，没有 bootstrapping blowups。 |
| Large discrete action spaces (recommender) | DQN with action embedding, or IMPALA | 可以；细节装饰很重要。 |
| LLM RL | PPO / GRPO | Sequence-level，而不是 step-level；Loss 不同。 |

این تجربه ها هنوز هم در دسترس است. بازی و شبکه های هدف در حال حاضر SAC، TD3, DDPG، SAC-X، AlphaZero، و همچنین هر نوع روش های RL غیر آنلاین است.

## تحویلش بده

保存为 `outputs/skill-dqn-trainer.md`:

```markdown
---
name: dqn-trainer
description: 为 discrete-action RL task 生成 DQN training config（buffer、target sync、ε schedule、reward clipping）。
version: 1.0.0
phase: 9
lesson: 5
tags: [rl, dqn, deep-rl]
---

给定一个 discrete-action environment（observation shape、action count、horizon、reward scale），输出：

1. Network。Architecture（MLP / CNN / Transformer）、feature dim、depth。
2. Replay buffer。Capacity、minibatch size、warmup size。
3. Target network。Sync strategy（hard every C steps 或 soft τ）。
4. Exploration。ε start / end / schedule length。
5. Loss。Huber vs MSE、gradient clip value、reward clipping rule。
6. Double DQN。默认启用，除非有明确理由禁用。

拒绝交付没有 target network、没有 replay buffer，或 ε 固定为 1 的 DQN。拒绝 continuous-action tasks（路由到 SAC / TD3）。标记任何 reward range > 10× per-step mean 的情况，说明需要 clipping 或 scale normalization。
```

## تمرین

1. **Easy。**运行 `code/main.py`◊ نقشه برداری در هر قسمت منحنی بازگشت٬ متوسط اجرا 超过 -10 需要多少集?
2. **Medium。**禁用 هدف شبکه 在贝尔曼 هدف 两侧都使用网)
3. **Hard。**添加 دوگانه DQN: استفاده از شبکه آنلاین 选择 `argmax a'`, استفاده از شبکه هدف  ارزیابی。 مقایسه با جبران شور GridWorld 上 آموزش 1000 个集 后,使用与不使用双DQN 时`Q(s_0, best_a)`به واقع$V^{\ast}(s_0)$تعصب

## 关键术语
| Term | 人们怎么说 | 它实际是什么意思 |
|------|------------|------------------|
| DQN | “Deep Q-learning” | 带有 Neural Q-function、replay buffer 和 target network 的 Q-learning。 |
| Experience replay | “Shuffled transitions” | 每个 Gradient step 都均匀采样的 ring buffer；让数据去相关。 |
| Target network | “Frozen bootstrap” | 用于 Bellman target 的 Q 的周期性副本；稳定训练。 |
| Deadly triad | “为什么 RL 会发散” | Function approximation + bootstrapping + off-policy = 没有收敛保证。 |
| Double DQN | “修复 maximization bias” | Online net 选择 action，target net 评估它。 |
| Dueling DQN | “V and A heads” | 分解 Q = V + A - mean(A)；输出相同，Gradient flow 更好。 |
| Rainbow | “所有技巧” | DDQN + PER + dueling + n-step + noisy + distributional 合在一起。 |
| PER | “Prioritized Replay” | 按 TD-error magnitude 成比例采样 transitions。 |

## 延伸阅读

- [Mnih et al. (2013). Playing Atari with Deep Reinforcement Learning](https://arxiv.org/abs/1312.5602) 开启 Deep RL  مقاله ورشکست NeurIPS سال 2013
- [Mnih et al. (2015). Human-level control through deep reinforcement learning](https://www.nature.com/articles/nature14236) طبیعت 论文,49 بازی DQN
- [Hasselt, Guez, Silver (2016). Deep Reinforcement Learning with Double Q-learning](https://arxiv.org/abs/1509.06461) DDQN
- [Wang et al. (2016). Dueling Network Architectures](https://arxiv.org/abs/1511.06581) دوال DQN。
- [Hessel et al. (2018). Rainbow: Combining Improvements in Deep RL](https://arxiv.org/abs/1710.02298) 叠加技巧的论文──
- [OpenAI Spinning Up — DQN](https://spinningup.openai.com/en/latest/algorithms/dqn.html) 清晰的现代讲解。
- [Sutton & Barto (2018). Ch. 9 — On-policy Prediction with Approximation](http://incompleteideas.net/book/RLbook2020.pdf) آموزش科中对 致命三三(ادامهای نزدیک شدن + بوتر استریپینگ + خارج از سیاست) ؛
- [CleanRL DQN implementation](https://docs.cleanrl.dev/rl-algorithms/dqn/) با استفاده از یک فایل DQN برای مطالعات ابلاسیون؛ مناسب با نسخه از نو از این کلاس
