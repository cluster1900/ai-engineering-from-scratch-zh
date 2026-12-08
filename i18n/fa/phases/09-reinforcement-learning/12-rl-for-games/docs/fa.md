# 面向游戏的RL  AlphaZero、MuZero و LLM استدلال 时代

> 1992:TD-Gammon با استفاده از خالص TD در Backgammon 中击败人类冠军──2016:AlphaGo 击败 Lee Sedol──2017:AlphaZero از零开始统治棋、shogi 和 Go──2025:DeepSeek-R1 证明了同一套配方在推理上也有效,只是使用GRPO 替代PPO──游戏是推动本阶段的每次突破的基准──

**类型：**ساخت
**语言：**پایتون، تایپ اسکریپت
**先修要求：**مرحله 9 · 05 (DQN) ̊ مرحله 9 · 08 (PPO) ̊ مرحله 9 · 09 (RLHF) ̊ مرحله 9 · 10 (MARL)
**时间：**حدود 120 دقیقه

## 问题

游戏具备 RL 想要的一切──清晰的奖励(胜/负)──无限集(خودبازی 可以重置)──完美模拟版(游戏本身就是模拟器)──离散或小规模连续行动空间──迫使对抗鲁棒性的多代理结构──

و بازی درست است هر بار بزرگ RL 突破的测试场。TD-Gammon(backgammon,1992)。Atari-DQN(2013)。AlphaGo(2016)。AlphaZero(2017)。OpenAI Five(Dota 2,2019)。AlphaStar(StarCraft II,2019)。MuZero(نموذج آموخته،,2019)。AlphaTensor(مترس ضرب,2022)。AlphaDev(الگوریتم های مرتب سازی,2023)。DeepSeek-R1(ریاضیات استدلال,2025) آخرین نشان دهنده بازی-RL 技术 نیز می تواند برای استفاده در文本。

این سنگ پایه از طریق یک دیدگاه متحد به سه ساختار تاریخی: الفا زرو٬ موزرو و GRPO:**self-play + search + policy improvement**هر یک از این روش ها یک نوع عمومی سازی است؛ به ویژه GRPO، این روش را به استدلال LLM اعمال می کند، که نشان دهنده آن عمل است، آزمون ریاضی است.

## 概念

![AlphaZero ↔ MuZero ↔ GRPO：相同循环，不同环境](../assets/rl-games.svg)

**统一循环。**

```
while True:
    trajectory = self_play(current_policy, search)     # 和自己对局
    policy_target = search.improved_policy(trajectory) # search 改进原始 policy
    policy_net.update(policy_target, value_target)     # 在 search 输出上做 supervised 训练
```

**AlphaZero (2017)。**Silver et al. 给定一个规则已知的游戏(شطرنج、 شوگی、گو):

- شبکه ارزش های سیاست: یک塔 $f_\theta(s) \to (p, v)$$p$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .$v$. انتظار نتیجه بازی رو دارم
- جستجوی درخت مونت کارلو (MCTS): در هر مرحله،展开可能后续状态的树──使用 $(p, v)$作为前 + بوترستراپ──用 UCB (PUCT) 选择节点:$a^{\ast} = \arg\max_a Q(s, a) + c \cdot p(a \mid s) \cdot \sqrt{N(s)} / (1 + N(s, a))$
- خود بازی:让代理 مقابل代理对局――在第$t$步،توزيع بازدیدهای MCTS $\pi_t$成为 سیاست 训练目标――
- خسارت:$L = (v - z)^2 - \pi \cdot \log p + c \cdot \lVert \theta \rVert^2$$z$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

零人类知识――零手工وریستی٬ یک ترکیب واحد، پس از بازی شخصی هزاران میلیون بازی٬ پس از بازی شطرنج٬ شوگی و گوها٬

**MuZero (2019)。**Schrittwieser et al. 移除了规则已知的要求──

- استفاده از محیط ثابت نیست بلکه یادگیری یک مدل دینامیک پنهان$(h, g, f)$:
  - $h(s)$:将观察 编码为潜伏状态――
  - $g(s_{\text{latent}}, a)$:预测下一个潜伏状态 + پاداش
  - $f(s_{\text{latent}})$:预测 سیاست پیش + ارزش
- MCTS در فضای پنهان آموخته شده در جریان است.
- 适用于 Go、棋、shogi *以及* Atari  یک الگوریتم,不需要规则知识──

**Stochastic MuZero (2022)。**加入 ستوکاستیک دینامیک و گرهای شانس؛ گسترش به backgammon 这类游戏

**Muesli、Gumbel MuZero (2022-2024)。**در بهره وری نمونه و جستجو تعیین کننده بالا

**GRPO (2024-2025)。**DeepSeek-R1 配方── همان چرخه شکل AlphaZero، به استدلال مدل زبان اعمال می شود:

- 游戏: پاسخ به مشکل ریاضی / کدینگ / استدلال 胜利= تایید کننده
- سیاست:LLM。 اقدامات:Token。State:prompt + response-so-so-till。
- 没有批评 PPO 风格的 $V_\phi$)¬ برعکس، به هر لحظه، از نظر سیاست$G$个 تکمیل―― محاسبه هر تکمیل 奖励――使用 **group-relative advantage** $A_i = (r_i - \text{mean}_r) / \text{std}_r$作为 REINFORCE 风格更新的信号──
- به سیاست مرجع اضافه کردن مجازات KL 以防漂移(类似RLHF)
- 完整 خسارت:

  $L_{\text{GRPO}}(\theta) = -\mathbb E_{q, \lbrace o_i \rbrace} \left[ \frac{1}{G} \sum_i A_i \cdot \log \pi_\theta(o_i \mid q) \right] + \beta \cdot \mathrm{KL}(\pi_\theta \Vert \pi_{\text{ref}})$

没有学习得到的奖励模型,没有批评,没有MCTS──由规则基础验证器提供奖励,组相关基线 替代批评,搜索 步骤则被删除──在推理基准上,使用少得多的计算 达到或超过PPO-RLHF质量──

**完整的 R1 配方。**DeepSeek-R1 ((DeepSeek 2025) یک مقاله در دو مدل است:

- **R1-Zero。**از مدل پایه DeepSeek-V3 开始──没有 SFT──直接应用 GRPO,使用两个奖励组件:*准确性奖励*(基于规则的 最终答案是否能解析成正确数字 / 代码是否通过单元测试) 和 *格式奖励*(完成 是否把链思维包在`<think>…</think>`标签内) ・经过数千步后, متوسط طول پاسخ از حدود 100 增长到约 10,000 Token,数学基准 分数上升到接近 o1 پیش نمایش 水平――模型 从零开始学会推理――缺点:
- **R1。**با استفاده از چهار مرحله خط لوله 修复 R1-Zero                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               
  1. **Cold-start SFT。**收集 هزاران条 قالب واضح نمایش طولانی CoT ⋅ برای مدل پایه انجام زیر نظر-فینیتون ⋅ این ارائه می دهد یک نقطه شروع قابل خواندن ⋅
  2. **Reasoning-oriented GRPO。**استفاده از پاداش دقت+فورمات،并加入 *تسلسل زبان* پاداش برای جلوگیری از تغییر کد。
  3. **Rejection sampling + SFT 第 2 轮。**از نقطه بازرسی RL 采样约600K条 استدلال مسیر، فقط حفظ نهایی پاسخ درست و CoT قابل خواندن نمونه،并与约200K条非 استدلال SFT مثال (((نویسیدن、QA、خود شناخت)组合。 دوباره دقیق تنظیم پایه。
  4. **Full-spectrum GRPO。**دوباره یک دور RL انجام دهید، پوشش استدلال (در نظر گرفتن پاداش مبتنی بر قوانین) و تعادل عمومی (در نظر گرفتن پاداش مبتنی بر اولویت های مفید/ مضر)

结果在开放权重下于 AIME 和 MATH-500 上匹配 o1,并且足够小,可以蒸──同一篇论文还发布了六个蒸密集型模型(从Qwen-1.5B到Llama-70B),方式在R1 استدلال  上对学生做SFT  学生端没有RL──强RL 师的蒸 在学生规模持续优于从零开始的RL──

**为什么 reasoning 用 GRPO 而不是 PPO。**DeepSeekMath 论文(2024 年 2 月) به سه دلیل می دهد: 1) نیازی به آموزش شبکه ارزش،内存 کاهش نصف؛ 2) پایه گروه 天然适配 استدلال وظیفه  ناشی از کمیاب پایان مسیر پاداش؛ 3) هر لحظه عادی سازی 让不同难度问题之间的优势可比,而PPO单一批评做不到这一点.

**Search-free vs search-based。**游戏领域已经分叉:

- *长视野的完美信息游戏*(Go、棋): هنوز هم مبتنی بر جستجو است。AlphaZero / MuZero 占主导。
- * استدلال LLM*: تولید中还没有 MCTS;对完整部署做GRPO,推理计算 使用最好的N―― فرآیند پاداش مدل (PRM) 暗示 مرحله ای سطح جستجو 正被重新加入──


```figure
f3-selfplay-ladder
```

## ساخت و ساز

`code/main.py`کد وسط اجرا شد**微型 GRPO**یک الگورتھم با نمونه های متعدد از ناجوانی ها با LLM مشابه است؛ فقط سیاست و محیط ساده تر است.

### 步骤 1: یک محیط تایید کننده کوچک

```python
QUESTIONS = [
    {"prompt": "q1", "correct": 3},
    {"prompt": "q2", "correct": 1},
]

def verify(prompt_idx, answer_token):
    return 1.0 if answer_token == QUESTIONS[prompt_idx]["correct"] else 0.0
```

در GRPO واقعی، تایید کننده به آزمایشات واحد یا بررسی معادلات ریاضی می پردازد.

### 步骤 2: سیاست: هر پرسشنامه 上对 K 个 پاسخ نشان دادن نرم حداکثر

```python
def policy_probs(theta, p_idx):
    return softmax(theta[p_idx])
```

به عنوان یک شرایط سریع برای LLM در سطح نهایی تولید.

### 步骤 3: نمونه گیری گروه و مزایای مربوط به گروه

```python
def grpo_step(theta, p_idx, G=8, beta=0.01, lr=0.1, rng=None):
    probs = policy_probs(theta, p_idx)
    samples = [sample(probs, rng) for _ in range(G)]
    rewards = [verify(p_idx, s) for s in samples]
    mean_r = sum(rewards) / G
    std_r = stddev(rewards) + 1e-8
    advs = [(r - mean_r) / std_r for r in rewards]

    for a, A in zip(samples, advs):
        grad = onehot(a) - probs
        for i in range(len(probs)):
            theta[p_idx][i] += lr * A * grad[i]
    # KL penalty: pull theta toward reference
    for i in range(len(probs)):
        theta[p_idx][i] -= beta * (theta[p_idx][i] - reference[p_idx][i])
```

مزایای مربوط به گروه ها این است که در سال 2024  DeepSeek 技巧──不需要批评──基线是群中,正常化 使用群 std──

### مرحله 4: با خط پایه REINFORCE

همان تنظیمات٬ همان محاسبه٬ عادی REINFORCE٬ GRPO 收更快、更稳定٬

### 步骤 5: مشاهده انترپی و KL

تشخیص مشابه RLHF: تا متوسط KL ٬ انتروپی سیاست ٬ پاداش بیش از زمان٬ یک بار که این موارد ثابت شده، تمرین به پایان رسیده٬

## 常见陷

- **通过操纵 verifier 进行 reward hacking。**GRPO 继承风险 RLHF: اگر تایید کننده 错误或可被利用,LLM 会找到利用──鲁棒验证器(多种试例、正式证据) بسیار مهم است──
- **Group size 太小。**تفاوت میانگین گروه در خط پایه$1/G$缩放(其 خطا استاندارد 按 $1/\sqrt{G}$.♪ کمتر از$G = 4$时,گوشش های مثبت می شوند.$G = 8$تا 64...
- **Length bias。**✓ تکمیل LLM با احتمالات مختلف ثبت شده است.
- **纯 self-play 循环。**AlphaZero 风格训练可能在一般数游戏中卡进统治循环──可通过多样化对手池
- **Search-policy mismatch。**AlphaZero  آموزش سیاست 去模仿搜索结果── اگر شبکه سیاست 太小,不能表示分布搜索, آموزش متوقف خواهد شد──
- **Compute floor。**MuZero / AlphaZero  نیاز به محاسبات حجم است. یک بار آبلاسیون 往往就是数百 GPU-ساعت است.
- **Verifier coverage。**برای راه حل خطا و همچنین می تواند از آزمون های واحد عبور کند، این خطا را تقویت می کند.

## استفاده

سال ۲۰۲۶ بازی-RL 版图,按域 划分:

| Domain | 主导方法 |
|--------|-----------------|
| Two-player zero-sum board games（Go、chess、shogi） | AlphaZero / MuZero / KataGo |
| Imperfect info card games（poker） | CFR + deep learning（DeepStack、Libratus、Pluribus） |
| Atari / pixel games | Muesli / MuZero / IMPALA-PPO |
| Large multiplayer strategy（Dota、StarCraft） | PPO + self-play + league（OpenAI Five、AlphaStar） |
| LLM math/code reasoning | GRPO（DeepSeek-R1、Qwen-RL、open replications） |
| LLM alignment | DPO / RLHF-PPO（不是 GRPO；verifier 是 preference，不是 verifiable） |
| Robotics | PPO + DR（不是 game-RL，但使用相同的 policy-gradient tools） |
| Combinatorial problems | AlphaZero variants（AlphaTensor、AlphaDev） |

این * ترکیب*  خود بازی  بهبود افزایش یافته جستجو  اصلاح سیاست  横跨文本、像素和物理控制。GRPO جوانترین نمونه است؛ نمونه های بیشتری نیز ظاهر می شوند。

## 交付

保存为 `outputs/skill-game-rl-designer.md`:

```markdown
---
name: game-rl-designer
description: 为给定 domain 设计 game-RL 或 reasoning-RL training pipeline（AlphaZero / MuZero / GRPO）。
version: 1.0.0
phase: 9
lesson: 12
tags: [rl, alphazero, muzero, grpo, self-play]
---

给定一个目标（perfect-info game / imperfect-info / Atari / LLM reasoning / combinatorial），输出：

1. Environment fit。规则是否已知？Markov？Stochastic？Multi-agent？用于判断 AlphaZero vs MuZero vs GRPO。
2. Search strategy。MCTS（带 learned prior 的 PUCT）、Gumbel-sampled、best-of-N，或 none。
3. Self-play plan。Symmetric self-play / league / offline data / verifier-generated。
4. Target signal。Game outcome / verifier reward / preference / learned model。包含 robustness plan。
5. Diagnostics。相对 baseline 的 win rate、ELO curve、verifier pass rate、到 reference 的 KL。

对 imperfect-info games 拒绝使用 AlphaZero（转向 CFR）。没有可信 verifier 时拒绝 GRPO。没有固定 baseline opponent set 时拒绝任何 game-RL pipeline（否则 self-play ELO 未校准）。
```

## تمرین

1. **Easy。**در`code/main.py`中实现 GRPO bandit──在 2 个提示 × هر 4 个回答 نشان 上训练──使用 $G=8$در < 1000 بار تازه وارد شدن
2. **Medium。**接入 PPO(کلیپ) و وانیل REINFORCE。 در همان باند بالا مقایسه نمونه بهره وری 和 پاداش تفاوت با GRPO。
3. **Hard。**扩展到长度为 2 的推理链:代理 发发发两个代币,verifier对代币对代币 给奖励──测量GRPO 如何处理两步序列 上的信用分配──(提示:按 *全序列* 计算组优势,并传播到两个代币位置──)

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|-----------------|-----------------------|
| MCTS | “带 learned net 的 tree search” | Monte Carlo Tree Search；使用 learned $(p, v)$ prior 的 UCB1/PUCT selection。 |
| AlphaZero | “Self-play + MCTS” | Policy-value net 被训练来匹配 MCTS visits 和 game outcome。 |
| MuZero | “Learned-model AlphaZero” | 相同循环，但通过 learned dynamics 在 latent space 中进行。 |
| GRPO | “Critic-free PPO” | Group Relative Policy Optimization；带 group-mean baseline + KL 的 REINFORCE。 |
| PUCT | “AlphaZero 的 UCB” | $Q + c \cdot p \cdot \sqrt{N} / (1 + N_a)$ —— 平衡 value estimate 与 prior。 |
| Self-play | “Agent vs past self” | Zero-sum 的标准做法；提供对称训练信号。 |
| League play | “Population-based self-play” | 将 past + current + exploiters 采样为 opponents。 |
| Verifier reward | “Verifiable RL” | Reward 来自 deterministic checker（tests pass、answer matches）。 |
| Process reward | “PRM” | 为每个 reasoning step 打分，而不只是最终答案。 |

## 延伸阅读

- [Silver et al. (2017). Mastering the game of Go without human knowledge (AlphaGo Zero)](https://www.nature.com/articles/nature24270)
- [Silver et al. (2018). A general reinforcement learning algorithm that masters chess, shogi, and Go through self-play (AlphaZero)](https://www.science.org/doi/10.1126/science.aar6404)
- [Schrittwieser et al. (2020). Mastering Atari, Go, chess and shogi by planning with a learned model (MuZero)](https://www.nature.com/articles/s41586-020-03051-4)
- [Vinyals et al. (2019). Grandmaster level in StarCraft II (AlphaStar)](https://www.nature.com/articles/s41586-019-1724-z)
- [DeepSeek-AI (2024). DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models (GRPO)](https://arxiv.org/abs/2402.03300)  معرفی GRPO و گروه های مرتبط با خط پایه 
- [DeepSeek-AI (2025). DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning](https://arxiv.org/abs/2501.12948) 完整的四阶段 R1 配方 و همچنین R1-Zero ablation
- [Brown et al. (2019). Superhuman AI for multiplayer poker (Pluribus)](https://www.science.org/doi/10.1126/science.aay2400) CFR در مقیاس بزرگ + یادگیری عمیق
- [Tesauro (1995). Temporal Difference Learning and TD-Gammon](https://dl.acm.org/doi/10.1145/203330.203343)  开创这一切的论文──
- [Hugging Face TRL — GRPOTrainer](https://huggingface.co/docs/trl/main/en/grpo_trainer) استفاده از عملکردهای اجرایی سفارشی 应用 GRPO 生产参考。
- [Qwen Team (2024). Qwen2.5-Math — GRPO replication](https://github.com/QwenLM/Qwen2.5-Math) چندین مقیاس بالا نسبت به R1 配方 
- [Sutton & Barto (2018). Ch. 17 — Frontiers of Reinforcement Learning](http://incompleteideas.net/book/RLbook2020.pdf) برای خود بازی  جستجوی و R1 در مقیاس LLM بالا نمونه سازی  طراحی پاداش  آموزش و پرورش چارچوب
