# انتقال سیم به واقعی

> یک سیاست در شبیه ساز آموزش داده شده است، اما در سخت افزار شکست خورده است، در اصل شبیه ساز را حفظ کرده است.

**Type:** 学习
**Languages:** Python, TypeScript
**Prerequisites:** Phase 9 · 08 (PPO), Phase 2 · 10 (Bias/Variance)
**Time:** ~45 分钟

## 问题

訓練 یک ربات واقعی 很慢、危险且昂贵── یک بیپد 需要数百万次训练 才能学会走走;而真实 biped 哪怕摔倒一次,也可能损坏硬件── شبیه سازی 给你无限重置、确定性可复现、并行环境,并且不会造成物理损坏──

اما شبیه سازها اشتباه هستند. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .**reality gap**، یعنی تفاوت سیستماتیک بین توزیع سیم و توزیع واقعی، یک مشکل اصلی RL در رباتیک است.

شما نیاز به یک تغییر توزیع *sim-to-real* 具有强烈性政策──三种历史方法:randomize simulator(دوماین تصادفی سازی)、用少量真数据 适配政策(دوماین تطبیق / تنظیم دقیق) ، یا شناسایی واقعی سیستم 参数并匹配它们 (نظام شناسایی)──تا سال 2026،主流配方将三者与大规模并行模拟️ Isaac Sim、Isaac LabMujoco MJX روی GPU) 结合────

## 概念

![Three sim-to-real regimes: domain randomization, adaptation, system identification](../assets/sim-to-real.svg)

**Domain Randomization (DR)。**Tobin et al. 2017,Peng et al. 2018。 در طی دوره آموزش، هر یک را ممکن است در یک ربات واقعی روی پارامتر های مختلف سیم تصادفی کنید: جرمها٬ معادلات رگزش٬ موتر PD دستاورد٬ سنسور های صدا٬ موقعیت دوربین٬ نور٬ بافت ها٬ مدل های تماس٬ سیاست یاد بگیرید تا یک مورد درباره امروز در هر یک از سیم ها در حال توزیع است٬ و در کل محدوده آن به طور کلی گسترش یابد٬٬ اگر ربات واقعی 落在训练包内,سیاسی 就能工作。

- **优点：**نیازی به داده های واقعی ندارد.
- **缺点：**تمرینات تصادفی بیش از حد یک سیاست جهانی اما بیش از حد احتیاطی ایجاد می کند.

**System Identification (SI)。**در تمرین، با استفاده از داده های دنیای واقعی 拟合模拟器参数―― اگر می توانید رابراتوار واقعی را بالا دست مشترک درخشان اندازه گیری کنید، آن را به سیم پر کنید―― سپس یک سیاست پیش بینی این ارزش ها را تمرین کنید―― آن نیاز به دسترسی به سیستم واقعی دارد، اما می تواند مستقیماً شکاف واقعیت را کاهش دهد――

- **优点：**精确、低噪音 آموزش هدف
- **缺点：**خطا باقی مانده مدل برای سیاست های غیر قابل مشاهده؛ اثرات کوچک غیر قابل شناسایی (مانند موتر های مرده) هنوز هم به انتشار آسیب می رساند.

**Domain Adaptation。**در آموزش در sim، دوباره با استفاده از مقدار کمی از داده های واقعی، تنظیم دقیق کنید.

- **Real2Sim2Real：**با استفاده از راه اندازی های واقعی یاد بگیرید یک شبیه ساز باقی مانده$f(s, a, z) - f_{\text{sim}}(s, a)$, دوباره در اصلاحات پس از سیمینار آموزش.
- **Observation adaptation：**训练一个政策,通过 یاد گرفته شده ویژگی استخراج کننده (مثلا GAN پکسل به پکسل) خواهد بود واقعی obs → سم مانند obs──کنترلر 仍然停留在sim中──

**Privileged learning / teacher-student。**Miki et al. 2022 ((اینسان چهارگانه) ・・・ در شبیه سازی آموزش یک می تواند به اطلاعات امتیاز داده شود ((در زمین حقیقت فرش٬ ارتفاع زمین٬ IMU حرکت))  معلم*。再蒸ل یک تنها مشاهده مشاهده سنسور واقعی  دانش آموز*。 دانش آموز 学会 از تاریخ فرض ویژگی های امتیاز داده شده و در پارامترهای فیزیکی 变化 تحت حفظ قوی。

**Massively parallel simulation。**۲۰۲۴۲۰۲۶٬٬ Isaac Lab٬ Mujoco MJX٬ Brax 都能在单个GPU上运行数千个并行机器人٬PPO 搭配 4,096 个并行人形,可以在数小时内收集多年经验٬随着训练分布 变宽, 现实差 缩小;当这4,096 个环境中每个都有不同的随机参数时,DR 几乎是免费的٬

**2026 年真实世界配方（quadruped walking 示例）：**

1. استفاده از سیمسنگ موازی گسترده،并对重力、摩擦、 موتورزاید٬ بار پرداخت انجام دامنه تصادفی٬
2. استفاده از اطلاعات امتیاز یافته نقشه زمین٬ سرعت بدن٬ حقیقت زمین
3. فقط با استفاده از خودآگاهی (استفاده از کدرهای مفاصل پا) از معلم سیاست دانشجویی را تصفیه کنید.
4. 可选: از طریق IMU بالا از خودکودر انجام سازگاری مشاهده
5. در محیط های 10+ بالا صفر شات. اگر شکست بخورید، با PPO محدود به ایمنی چند دقیقه دقیق دنیای واقعی کار کنید.


```figure
f3-reality-gap
```

## ساختش

本课代码 یک دامنه تصادفی بسیار کوچک است 演示، صحنه ای با * شور * انتقال های GridWorld است.

### 步骤 1: سم پارامتر شده

```python
def step(state, action, slip):
    if rng.random() < slip:
        action = random_perpendicular(action)
    ...
```

`slip`در رباتیک واقعی، می تواند فرکانس، جرم، افزایش موتور باشد، یا می تواند هر چیزی باشد که در سیم و واقعی اتفاق می افتد.

### 步骤 2: استفاده از DR 训练

در هر قسمت شروع می شود، به عنوان مثال`slip ~ Uniform[0.0, 0.4]`آموزش PPO / Q-learning / 任意方法──重复许多集──

### مرحله 3: در real slips 上做零射 评估

در`slip ∈ {0.0, 0.1, 0.2, 0.3, 0.5, 0.7}`上评估──前四个在培训支持内`0.5`و`0.7`در خارج٬ سیاست آموزش دیده در خارج٬ باید در حمایت٬ نزدیک ترین بهترین باشد٬ و در حمایت٬ سیاست های ثابت٬ شیفت٬ شیفت٬ در خارج٬ سیاست های شیفت٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در خارج٬ در٬ در٬ در خارج٬ در خارج٬ در٬ در خارج٬ در٬ در خارج٬ در خارج٬ در٬ در خارج٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در خارج٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬ در٬

### مرحله 4: در مقایسه با آموزش باریک

訓練 دومين سيستم، فقط استفاده کن`slip = 0.0` در همان گروه`slip`بالا ارزیابی کنید. باید ببینید که وقتی که واقعاً سقوط می کند، "۰" به عقب می رود.

## 陷

- **过多 randomization。**در`slip ∈ [0, 0.9]`در آموزش بالا، سیاست شما به شدت ریسک ناپذیر خواهد شد، تا جایی که از تلاش برای مسیر بهینه استفاده نشود.
- **过少 randomization。**در یک بخش بسیار تنگ در آموزش، سیاست  کاملاً غیرممکن است به طور کلی گسترش یابد.
- **误判 parameter space。**تصادفی کردن 错误的东西(真实差是机动延迟,但随机化摄像头色),DR 不会有帮助──先配置 真实机器人──
- **Privileged info leakage。**اگر معلم با استفاده از وضعیت جهانی اقدامات انجام دهد، نه فقط مشاهدات، ممکن است نتیجه ای برای دانش آموز ایجاد کند که نتوانسته است دنبال کند.
- **Sim-to-sim transfer failure。**اگر سیاست شما در مورد نوع سیم سخت تر قوی نباشد، در مورد دنیای واقعی قوی نخواهد بود.
- **没有 real-world safety envelope。**یک سیاست در sim موثر و در واقعی موثر است، اگر در حال حاضر در سطح پایین در حال حفاظت از دستگاه ها، هنوز هم ممکن است خراب شود.

## استفاده کن

سال 2026:

| Domain | Stack |
|--------|-------|
| Legged locomotion (ANYmal, Spot, humanoid) | Isaac Lab + DR + privileged teacher / student |
| Manipulation (dexterous hands, pick-and-place) | Isaac Lab + DR + DR-GAN for vision |
| Autonomous driving | CARLA / NVIDIA DRIVE Sim + DR + real fine-tune |
| Drone racing | RotorS / Flightmare + DR + online adaptation |
| Finger/in-hand manipulation | OpenAI Dactyl (DR at unprecedented scale) |
| Industrial arms | MuJoCo-Warp + SI + small real fine-tune |

برای کنترل تمام اندازه ها، جریان کار همگام است: هرچه ممکن است برای سم مناسب باشد، قسمت هایی را که شما نمی توانید مناسب کنید تصادفی کنید، سیاست های بزرگ را آموزش دهید، سپس با سپر ایمنی استفاده کنید.

##  منتشرش کن

保存为 `outputs/skill-sim2real-planner.md`:

```markdown
---
name: sim2real-planner
description: 为给定 robot + task 规划 sim-to-real transfer pipeline，覆盖 DR、SI 和 safety。
version: 1.0.0
phase: 9
lesson: 11
tags: [rl, sim2real, robotics, domain-randomization]
---

给定一个 robot platform、一个 task，以及可访问真实硬件的时间，输出：

1. Reality gap 清单。按预期影响排序的可疑来源（contact、sensing、actuation delay、vision）。
2. DR parameters。精确列表、范围、distribution。针对 real measurements 论证每个范围。
3. SI steps。要测量哪些参数；测量方法。
4. Teacher/student 拆分。teacher 使用哪些 privileged info；student 使用哪些 obs。
5. Safety envelope。Low-level limits、emergency stops、backup controller。

拒绝在没有 (a) zero-shot sim-variant test，(b) safety shield，(c) rollback plan 的情况下 deploy。标记任何超过 measured real variability 3× 的 DR range，因为它很可能 over-randomized。
```

## تمرین

1. **Easy。**در شبکه ی ثابت گلیپ ((سلیپ=0.0)) بالا آموزش یک عامل Q-تعلم$\text{slip} \in \lbrace 0.0, 0.1, 0.3, 0.5 \rbrace$بالا ارزیابی ٬ نقشه برداری بازگشت در مقابل رد
2. **Medium。**訓練 یک مامور آموزش DR Q،采样 `slip ~ Uniform[0, 0.3]`◊ ارزیابی یک گروه پاک کردن ◊ در خروجی=0.5 ((خارج از توزیع) زمانی که DR  چه مقدار سود آورده است؟
3. **Hard。**实现 یک برنامه آموزشی: از slip=0.0  آغاز، هر زمان که سیاست                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Reality gap | “Sim-to-real difference” | training 与 deployment 的 physics/sensing 之间的 distribution shift。 |
| Domain randomization (DR) | “Train across random sims” | 训练期间 randomize sim parameters，让 policy 泛化。 |
| System identification (SI) | “Measure real and fit sim” | 估计真实物理参数；设置 sim 来匹配。 |
| Domain adaptation | “Fine-tune on real data” | sim training 后进行少量 real-world fine-tune；可能适配 obs 或 dynamics。 |
| Privileged info | “Ground truth for teacher” | 只有 sim 拥有的信息；student 必须从 obs history 中推断它。 |
| Teacher/student | “Distill privileged -> observable” | teacher 使用捷径训练；student 学会在没有这些捷径的情况下模仿。 |
| ADR | “Automatic Domain Randomization” | 随着 policy 改进而拓宽 DR ranges 的 curriculum。 |
| Real2Sim | “Close the gap with real data” | 学习一个 residual，让 sim 模仿 real rollouts。 |

##  ادامه مطلب

- [Tobin et al. (2017). Domain Randomization for Transferring Deep Neural Networks from Simulation to the Real World](https://arxiv.org/abs/1703.06907) 原始 DR کاغذ ((روبات های بینایی)
- [Peng et al. (2018). Sim-to-Real Transfer of Robotic Control with Dynamics Randomization](https://arxiv.org/abs/1710.06537) دینامیک  DR, محرک چهارگانه
- [OpenAI et al. (2019). Solving Rubik's Cube with a Robot Hand](https://arxiv.org/abs/1910.07113) داکتیل، ADR در مقیاس بزرگ
- [Miki et al. (2022). Learning robust perceptive locomotion for quadrupedal robots in the wild](https://www.science.org/doi/10.1126/scirobotics.abk2822) استاد-مدرسه حیوانات
- [Makoviychuk et al. (2021). Isaac Gym: High Performance GPU Based Physics Simulation for Robot Learning](https://arxiv.org/abs/2108.10470) 驱动 20252026 انتشارات گسترده موازی sim。
- [Akkaya et al. (2019). Automatic Domain Randomization](https://arxiv.org/abs/1910.07113) روش برنامه ی آموزشی ADR¬
- [Sutton & Barto (2018). Ch. 8 — Planning and Learning with Tabular Methods](http://incompleteideas.net/book/RLbook2020.pdf) طراحی داینا (使用模型做规划 + rollouts),支现代 سیم-تو-حقیقی لوله­ های
- [Zhao, Queralta & Westerlund (2020). Sim-to-Real Transfer in Deep Reinforcement Learning for Robotics: a Survey](https://arxiv.org/abs/2009.13303) تاکسونومی روش های sim-to-real،并包含 نتایج معیارها
