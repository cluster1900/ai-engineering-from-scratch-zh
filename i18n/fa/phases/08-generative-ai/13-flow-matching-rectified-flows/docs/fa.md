# جریان مطابق با جریان اصلاح شده

> مدل های انتشار نیاز به 20-50 个采样步骤 دارند، زیرا آنها در امتداد از صدای به داده ها می روند.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 8 · 06 (DDPM), Phase 1 · Calculus
**Time:** ~45 minutes

## 问题

DDPM                      $\mathcal{N}(0, I)$بازگشت به 1000 مرحله از توزیع داده ها به طور مداوم ادامه می یابد. DDIM آن را به 20-50 مرحله تعیین کننده کاهش می دهد. شما می خواهید که مراحل کمتری داشته باشید. در حالت ایده آل فقط یک مرحله است.

اگه ميتوني مدل رو آموزش بدي، راه از صدا به داده ها يه خط مستقيم باشه، پس از$t=1$تا$t=0$از یک مرحله ی یولر 就能工作──تلاش جریان 直接构建$x_1 \sim \mathcal{N}(0, I)$تا$x_0 \sim \text{data}$                 $v_\theta(x, t)$به اندازه ی زمانش همبستگی و نتیجه گیری

جریان اصلاح شده ((Liu 2022) بیشتر: با استفاده از روند بازخورد 代地拉直路径، تولید یک ODE به تدریج نزدیک تر به线性 باشد.

## 核心概念

![Flow matching: straight-line interpolation between noise and data](../assets/flow-matching.svg)

### جریان مستقیم

定义:

```math
x_t = t \cdot x_1 + (1 - t) \cdot x_0, \quad t \in [0, 1]
```

در میان آنها$x_0 \sim \text{data}$،$x_1 \sim \mathcal{N}(0, I)$  در طول این خط مستقیم، زمان هدایت است:

```math
\frac{dx_t}{dt} = x_1 - x_0
```

 define a field Neural Vector   تعریف یک میدان متری عصبی$v_\theta(x_t, t)$,并训练它匹配这个导数:

```math
L = \mathbb{E}_{x_0, x_1, t} \left\lVert v_\theta(x_t, t) - (x_1 - x_0) \right\rVert^2
```

اینجوری شد**conditional flow matching**خسارت ((Lipman 2023) ✿ آموزش نیازی به شبیه سازی نیست:$(x_0, x_1, t)$نه بازپسين

### 采样

در نتیجه گیری 时، در طول زمان* برعکس*积分学到的 ویکتور فیلد:

```math
x_{t-\Delta t} = x_t - \Delta t \cdot v_\theta(x_t, t)
```

از$x_1 \sim \mathcal{N}(0, I)$شروع کن، با قدم یولر راه پایین بر$t=0$

### جریان اصلاح شده (Liu 2022)

جریان مستقیم می تواند کار کند، اما مسیر یادگیری* در واقع مستقیم نیست*، زیرا بسیاری $x_0$می تونم به هم عکس بگیرم$x_1$❖ مرحله بازخورد جریان اصلاح شده:

1. استفاده از مدل جریان آموزش$v_1$
2. از طریق$v_1$از$x_1$积分到其落点 $x_0$, از نظر$(x_1, x_0)$
3. در اين آموزش ها با نمونه ها$v_2$因为 این دو نسبت در حال حاضر ODE-متوازنه هستند، خطوط مستقیم بین آنها واقعاً ساده تر هستند
4. تکرار کردم

در عمل، 2 بار بازخورد 代就能接近线性، به طوری که نتیجه گیری 2-4 مرحله ای به دست آید.

### چرا در سال 2024 در حوزه تصویر برنده شد؟

سه دلیل:

1. **Simulation-free training**: در طول دوره آموزش نیازی به ODE 展开,实现极其简单
2. **更好的 Loss geometry**: راست مسیر دارای یکپارچه سیگنال به صدا، در حالی که DDPM ε-خسارت در جدول 边缘 SNR 很差──
3. **更快的 inference**: در SDXL-Turbo 质量下 نیاز به 4-8 مرحله; همراهی تزریق یکپارچه می تواند به 1 مرحله برسد.

## تطابق جریان در مقابل DDPM:精确联系

带 گاوسیان-شرطی مسیر جریان مطابقت 就是使用*特定噪声表* 的 Diffusion──选择 $x_t = \alpha(t) x_0 + \sigma(t) x_1$برنامه، تطابق جریان تا بازيابي انتشار اصلاح شده استراتونويچ$v = \alpha' \cdot x_0 - \sigma' \cdot x_1$ برای مسیرهای گوسسی، دو مورد در اعداد بالا برابر هستند

مطابقت جریان  افزایش می یابد: هدف از * وضوحی * عادي سرعت) 、更干净的 Loss,以及尝试 غیر Gaussian interpolants 的自由度──


```figure
normalizing-flow
```

## ساختش

`code/main.py`در دو اوج مخلوط گاسین 上 تحقق یک بعدی جریان مطابقت دادن。 میدان ویکتور $v_\theta(x, t)$یک MLP کوچک است، با استفاده از آموزش هدف مستقیم. در نتیجه گیری، با استفاده از 1、2、4 و 20 مرحله ایولر،

### 步骤1: از دست دادن آموزش

```python
def train_step(x0, net, rng, lr):
    x1 = rng.gauss(0, 1)
    t = rng.random()
    x_t = t * x1 + (1 - t) * x0
    target = x1 - x0
    pred = net_forward(x_t, t)
    loss = (pred - target) ** 2
    # backprop + update
```

### 步骤 2: نتیجه گیری چند مرحله ای

```python
def sample(net, num_steps):
    x = rng.gauss(0, 1)
    for i in range(num_steps):
        t = 1.0 - i / num_steps
        dt = 1.0 / num_steps
        x -= dt * net_forward(x, t)
    return x
```

### مرحله 3: مقایسه شماره مراحل

预期 نمونه برداری 4 مرحله 已能匹配 20 مرحله 质量, this for latency 来说意义重大──

## آسان است

- **Time parameterization。**تطابق جریان استفاده $t \in [0, 1]$، از جمله$t=0$داده ها$t=1$                                                                                                                                                                                                                                                              $t \in [0, T]$، از جمله$t=0$داده ها$t=T$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
- **Schedule choice。**خط مستقیم جریان اصلاح شده  جدول مطابقت جریان است، اما شما همچنین می توانید از نمونه گیری t-معمولی (SD3) استفاده کنید تا میزان بهتر پوشش را بدست آورید.
- **Reflow cost。**برای بازخورد تولید مجموعه داده های متناسب با هر نمونه یک بار یک نتیجه گیری کامل اجرا می شود. تنها زمانی که واقعا نیاز به یک یا دو مرحله از نتیجه گیری دارید، بازخورد را انجام می دهید.
- **Classifier-free guidance 仍然适用。**فقط باید در این قسمت قرار بگیریم$\epsilon$换成 $v$:$v_{\text{cfg}} = (1+w) v_{\text{cond}} - w v_{\text{uncond}}$

## استفاده کن

| Use case | 2026 stack |
|----------|-----------|
| Text-to-image，最佳质量 | Flow matching：SD3、Flux.1-dev |
| Text-to-image，1-4 步 | Distilled flow matching：Flux.1-schnell、SD3-Turbo、SDXL-Turbo |
| 实时 inference | 来自 flow-matched base 的 consistency distillation（LCM、PCM） |
| Audio generation | Flow matching：Stable Audio 2.5、AudioCraft 2 |
| Video generation | Flow matching 与 Diffusion 混合（Sora、Veo、Stable Video） |
| Science / physics（particle trajectories、molecules） | Flow matching + equivariant Vector field |

فقط اگر یک مقاله مقاله سال 2025-2026 می گوید از انتشار سریعتر، تقریبا همیشه تطابق جریان + تزریق است

## تحویلش بده

保存 `outputs/skill-fm-tuner.md`△ این مهارت 接收一个 Diffusion-style model spec,并将其转换为流相对训练配置:تاریخ انتخاب  توزیع نمونه گیری زمان  یکنواخت / منطق-طبعی)  بهینه سازی  طرح بازتاب  شمار مراحل هدف  پروتکل 

## تمرین

1. **Easy。**运行 `code/main.py`, مقایسه 1- مرحله با 20- مرحله MSE در مقایسه با عملکرد توزیع داده های واقعی
2. **Medium。**از لباس$t$نمونه گیری 切换到logit-normal (→ نمونه گیری متمرکز در وسط t) ・ مدل 质量是否提升؟
3. **Hard。**实现一次回流 代:通过积分第一个模型 生成对$(x_0, x_1)$, در این جفت ها 上训练第二模型,并比较1 مرحله کیفیت نمونه

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Flow matching | “Straight-line diffusion” | 训练 $v_\theta(x, t)$，使其沿 interpolant 匹配 $x_1 - x_0$。 |
| Rectified flow | “Reflow” | 拉直已学习 flows 的迭代过程。 |
| Velocity field | “v_θ” | model 的输出，即移动 $x_t$ 的方向。 |
| Straight-line interpolant | “The path” | $x_t = (1-t) \cdot x_0 + t \cdot x_1$；目标导数很简单。 |
| Euler sampler | “1st order ODE solver” | 最简单的 integrator；当路径较直时效果很好。 |
| Logit-normal t | “SD3 sampling” | 将 $t$ sampling 集中到 gradients 最强的中间值附近。 |
| Consistency distillation | “1-step sampler” | 训练 student 将任意 $x_t$ 直接映射到 $x_0$。 |
| CFG with velocity | “v-CFG” | $v_{\text{cfg}} = (1+w) v_{\text{cond}} - w v_{\text{uncond}}$；同样技巧，新的变量。 |

## توجه تولید:Flux.1-schnell بهترین شکل است.

تولید تطابق جریان 胜利案例是 Flux.1-schnell: یک DiT تطابق جریان،蒸到1-4 个推断步骤,同时保持 Flux-dev 级别质量。Niels Run Flux روی یک لپ تاپ ماشین 8GB 是参考部署方案:T5 + CLIP کد,quantized MMDiT denoise(schnell 用4 步,而 dev 用50 步),VAE decode。核成本计算如下:

| Variant | Steps | Latency at 1024² on L4 | Total FLOPs (relative) |
|---------|-------|------------------------|------------------------|
| Flux.1-dev (raw) | 50 | ~15 s | 1.0× |
| Flux.1-schnell | 4 | ~1.2 s | 0.08× (12× faster) |
| SDXL-base | 30 | ~4 s | 0.25× |
| SDXL-Lightning 2-step | 2 | ~0.3 s | 0.03× |

قوانین تولید:**flow-matched base + distillation = 2026 年快速 text-to-image 的默认方案。**هر سازنده اصلی در حال انتشار این مجموعه:SD3-Turbo(SD3 + جریان + تزریق) ✓ فلکس-شنل (Flux-dev + جریان اصلاح شده) ✓ CogView-4-Flash。 خالص پایگاه انتشار تنها در نقاط بازرسی قدیمی وجود دارد ✓

## 延伸阅读
- [Liu, Gong, Liu (2022). Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow](https://arxiv.org/abs/2209.03003) جریان اصلاح شده
- [Lipman et al. (2023). Flow Matching for Generative Modeling](https://arxiv.org/abs/2210.02747) تطابق جریانها
- [Esser et al. (2024). Scaling Rectified Flow Transformers for High-Resolution Image Synthesis](https://arxiv.org/abs/2403.03206) SD3، جریان اصلاح شده در مقیاس بزرگ
- [Albergo, Vanden-Eijnden (2023). Stochastic Interpolants](https://arxiv.org/abs/2303.08797) 覆盖 FM + انتشار 
- [Song et al. (2023). Consistency Models](https://arxiv.org/abs/2303.01469) یک مرحله از تخلیه انتشار / جریان
- [Sauer et al. (2023). Adversarial Diffusion Distillation (SDXL-Turbo)](https://arxiv.org/abs/2311.17042) تربو ویرانت
- [Black Forest Labs (2024). Flux.1 models](https://blackforestlabs.ai/announcing-black-forest-labs/) تولید در میان جریان مطابقت
