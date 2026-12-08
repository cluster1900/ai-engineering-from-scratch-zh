# مدل های انتشار  DDPM از ابتدا

> Ho、Jain、Abbeel(2020) به این زمینه یک ترکیب نامناسب ارائه داد. به وسیله ی صدا 经过千个小步骤破坏数据―― آموزش یک شبکه عصبی برای پیش بینی صدا٬ در نتیجه گیری 时反转这个过程―― امروز، هر مدل اصلی تصویر٬ ویدیو٬ ۳D و موسیقی در این حلقه اجرا می شود.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 3 · 02 (Backprop), Phase 8 · 02 (VAE)
**Time:** ~75 分钟

## مشکل

تو ميخواي يکي از اونها رو استفاده کني$p_{\text{data}}(x)$شما واقعا می خواهید یک هدف آموزشی داشته باشید، این دارای: (((a) 单一稳定损失(没有车点,没有最小x),(b)$\log p(x)$(ج) نمونه های کیفیت SOTA را مطابقت دهید.

Sohl-Dickstein et al. ((2015) به عنوان یک نظریه پاسخ داده است: تعریف یک زنجیره Markov به تدریج به شور Gaussian اضافه شود.$q(x_t \mid x_{t-1})$،并训练一个逆链 $p_\theta(x_{t-1} \mid x_t)$برای انتقاد از:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::

## مفهوم

![DDPM: forward noise, reverse denoise](../assets/ddpm.svg)

**Forward process $q$.**در$T$个小步骤中加入 گاوس شور── فرم بسته  数学可处理的原因  是累积步骤 仍然是 گاوس:

```math
q(x_t \mid x_0) = \mathcal{N}\left( \sqrt{\bar{\alpha}_t} \cdot x_0, (1 - \bar{\alpha}_t) \cdot I \right)
```

در میان آنها$\bar\alpha_t = \prod_{s=1}^{t} (1 - \beta_s)$,对应一个$\beta_t$برنامه ریزی$\beta_t$در$T=1000$در مرحله ي 1e-4 تا 0.02                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     $x_T$به نظرم$\mathcal{N}(0, I)$

**Reverse process $p_\theta$.**学习一个神经网络 $\epsilon_\theta(x_t, t)$,预测被加入的噪音──给定 $x_t$,按下式 تعریف:

```math
x_{t-1} = \frac{1}{\sqrt{\alpha_t}} \cdot \left( x_t - \frac{\beta_t}{\sqrt{1 - \bar{\alpha}_t}} \cdot \epsilon_\theta(x_t, t) \right) + \sigma_t \cdot z
```

در میان آنها$\sigma_t$یا اینکه$\sqrt{\beta_t}$، یا این یک تفاوت آموخته شده است. این عبارت بد است، اما فقط یک عدد است.$q(x_{t-1} \mid x_t, x_0)$در حال حاضر$x_{t-1}$,并用 اندازۀ پیش بینی شده از شور 替换 $x_0$

**Training loss.**

```math
L_{\text{simple}} = \mathbb{E}_{x_0, t, \epsilon} \left[ \left\lVert \epsilon - \epsilon_\theta\left( \sqrt{\bar{\alpha}_t} \cdot x_0 + \sqrt{1 - \bar{\alpha}_t} \cdot \epsilon, t \right) \right\rVert^2 \right]
```

از داده ها در نمونه$x_0$، هر وقت یکی را انتخاب کنی$t$، نمونه$\epsilon \sim \mathcal{N}(0, I)$، از طریق فرم بسته یک بار$x_t$,并对噪音做回归──一个损失,没有最小x,没有KL,没有重构技巧──

**Sampling.**از$x_T \sim \mathcal{N}(0, I)$شروع شد$t = T$تا 1 代 قدم برگشت

## چرا کار ميکنه

سه تا حس:

1. **Denoising is easy; generating is hard.**در$t=T$،داده ها صدا خالص هستند . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .$t=0$،نيت فقط ميخوام چند تا پيكسل رو پاک کنم$t$مشکل سخت است، اما از هر سطح صدا در میان گروه های مشابه وزن، گرادیان زیادی بدست می آید.

2. **Score matching in disguise.**وینسنت ((2011) اثبات، پیش بینی صدا و غیره$\nabla_x \log q(x_t \mid x_0)$,也就是 *score*──reverse SDE استفاده از این امتیاز 沿着 ترازو ترازو 上行  一次被引导的随机走,向高概率区域,

3. **The ELBO reduces to simple MSE.** کامل تغییر پایین مرز در هر مرحله زمان یک اصطلاح KL وجود دارد. استفاده از DDPM پارامترسازی، این اصطلاح KL خواهد ساده برای همراه با معادلات خاص از صدا پیش بینی MSE؛ چه حذف معادلات است (((称其为 simple loss), کیفیت برعکس و * بهبود* 了.


```figure
diffusion-denoise
```

## آن را بسازید

`code/main.py`实现 یک DDPM 1-D──Data یک ترکیب دو حالت است──net یک MLP کوچک است، دریافت $(x_t, t)$并输出预测噪声――训练 是一行损失――样本 代逆链――

### مرحله ی اول: برنامه پیش بینی (برنامه بسته)

```python
betas = [1e-4 + (0.02 - 1e-4) * t / (T - 1) for t in range(T)]
alphas = [1 - b for b in betas]
alpha_bars = []
cum = 1.0
for a in alphas:
    cum *= a
    alpha_bars.append(cum)
```

### مرحله دوم: نمونه`x_t`در یک شات

```python
def forward_sample(x0, t, alpha_bars, rng):
    a_bar = alpha_bars[t]
    eps = rng.gauss(0, 1)
    x_t = math.sqrt(a_bar) * x0 + math.sqrt(1 - a_bar) * eps
    return x_t, eps
```

### مرحله سوم: یک مرحله آموزش

```python
def train_step(x0, model, alpha_bars, rng):
    t = rng.randrange(T)
    x_t, eps = forward_sample(x0, t, alpha_bars, rng)
    eps_hat = model_forward(model, x_t, t)
    loss = (eps - eps_hat) ** 2
    return loss, gradient_step(model, ...)
```

### مرحله 4: نمونه گیری معکوس

```python
def sample(model, alpha_bars, T, rng):
    x = rng.gauss(0, 1)
    for t in range(T - 1, -1, -1):
        eps_hat = model_forward(model, x, t)
        beta_t = 1 - alphas[t]
        x = (x - beta_t / math.sqrt(1 - alpha_bars[t]) * eps_hat) / math.sqrt(alphas[t])
        if t > 0:
            x += math.sqrt(beta_t) * rng.gauss(0, 1)
    return x
```

برای یک مشکل ۴۰ مرحله ای و ۲۴ واحد MLP ۱ بعدی، حدود ۲۰۰ دوره می تواند دو حالت را ترکیب کند.

## تنظیم زمان

این موضوع در مورد دو مرحله ی زمان مشخص می شود.

- **Sinusoidal embedding.**类似 ترانسفورماتور کدگذاری موقعیت$\text{embed}(t) = [\sin(t/\omega_0), \cos(t/\omega_0), \sin(t/\omega_1), \ldots]$✿ انتقال به MLP، پخش به شبکه
- **Film / group-norm conditioning.**در هر بلوک در پروژه های ادغام برای هر کانال مقیاس / تعصب (FiLM)

ما از کد اسباب بازی استفاده می کنیم

## دام ها

- **Schedule matters a lot.**خطی$\beta$این برنامه پیش فرض DDPM است، اما جدول cosine ((نیچول و دریاول، 2021) در همان محاسبه 下给出更好的FID―― اگر کیفیت بالا باشد،就切换时间表――
- **Timestep embedding is fragile.**. . . . .$t$作为浮游 传入对玩具 1-D 可行,但对图像会失败;始终使用正确嵌入──
- **V-prediction vs ε-prediction.**برای رژیم تنگ ((( خیلی کوچک یا خیلی بزرگ)$\epsilon$很差──V-پیش بینی$v = \alpha \cdot \epsilon - \sigma \cdot x$) بیشتر استقرار;SDXL、SD3 و فلوکس هم از آن استفاده می کنند.
- **Classifier-free guidance.**در این زمان، همزمان محاسبه مشروط و بی مشروط$\epsilon$، بعدش$\epsilon_{\text{cfg}} = (1 + w) \cdot \epsilon_{\text{cond}} - w \cdot \epsilon_{\text{uncond}}$، از جمله$w \approx 3\text{-}7$✿ درس ۸ 会覆盖✿
- **1000 steps is a lot.**تولید با استفاده از DDIM ((20-50 مرحله)、DPM-Solver ((10-20 مرحله) یا لوله سازی ((1-4 مرحله)。见 درس 12。

## ازش استفاده کن

| Role | Typical stack in 2026 |
|------|-----------------------|
| Image pixel-space diffusion (small, toy) | DDPM + U-Net |
| Image latent diffusion | VAE encoder + U-Net or DiT (Lesson 07) |
| Video latent diffusion | Spatiotemporal DiT (Sora, Veo, WAN) |
| Audio latent diffusion | Encodec + diffusion transformer |
| Science (molecules, proteins, physics) | Equivariant diffusion (EDM, RFdiffusion, AlphaFold3) |

انتشار ستون فقرات تولید کننده عمومی است.

## -باده

保存 `outputs/skill-diffusion-trainer.md`◊ مهارت 接收数据集 + بودجه محاسبه,并输出:جدول:خط خطی/کوسین/سیگمائید) هدف پیش بینی ε/v/x) عددی مراحل、 مقیاس راهنما٬ خانواده نمونه ها و پروتکل ارزیابی

## تمرینات

1. **Easy.**در`code/main.py`中把 T از 40 改为 10 △ نمونه کیفیت ((هستogram بصری از خروجی) چگونه به عقب می رود؟
2. **Medium.**از ε- پیش بینی 切换到 v- پیش بینی ⋅ دوباره推导 step reverse ⋅ مقایسه با کیفیت نمونه نهایی ⋅
3. **Hard.**添加 دسته بندی کننده رایگان راهنمایی.$c \in \lbrace 0, 1 \rbrace$به عنوان یک شرط، در آموزش ٪ 10 از زمان آن را کاهش می دهد و در نمونه گیری  استفاده $\epsilon = (1+w) \cdot \epsilon_{\text{cond}} - w \cdot \epsilon_{\text{uncond}}$    $w = 0, 1, 3, 7$时的 حالت مشروط-مؤثرات نرخ

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Forward process | “Adding noise” | 固定 Markov chain $q(x_t \mid x_{t-1})$，用于摧毁 data。 |
| Reverse process | “Denoising” | Learned chain $p_\theta(x_{t-1} \mid x_t)$，用于重构 data。 |
| β schedule | “The noise ladder” | Per-step variance；linear、cosine 或 sigmoid。 |
| α̅ | “Alpha bar” | Cumulative product $\prod (1 - \beta)$；给出从 $x_0$ 得到 $x_t$ 的 closed-form。 |
| Simple loss | “MSE on noise” | $\lVert \epsilon - \epsilon_\theta(x_t, t) \rVert^2$；所有 variational derivations 都 collapse 到这里。 |
| ε-prediction | “Predict noise” | 输出是被加入的 noise；standard DDPM。 |
| V-prediction | “Predict velocity” | 输出是 $\alpha \cdot \epsilon - \sigma \cdot x$；在整个 t 上有更好的 conditioning。 |
| DDPM | “The paper” | Ho et al. 2020；linear β、1000 steps、U-Net。 |
| DDIM | “Deterministic sampler” | Non-Markov sampler，20-50 steps，同一个 training objective。 |
| Classifier-free guidance | “CFG” | 混合 conditional 和 unconditional noise predictions 来放大 conditioning。 |

## توجه تولید: نتیجه گیری انتشار یک مشکل قدم شمارش است

کاغذ DDPM 运行 T=1000 مراحل معکوس― هیچ کس آن را برای تولید 交付― استفاده نمی کند هر یک از مراحل اصلی نتیجه گیری                                                                                                                                                                                                                                              

1. **Faster sampler, same model.**DDIM(20-50 مرحله)、DPM-Solver++(10-20)、UniPC(8-16)。 جایگزینی ریورس لوپ$\epsilon_\theta$وزن 不变──将延迟 降低 20-50×──
2. **Distillation.**訓練 دانش آموز 以更少步骤 匹配 معلم:ترجاتی کشیدن(2 → 1)、مدن های پیوستگی(خودخواهانه → 1-4)、LCM、SDXL-توربو、SD3-توربو── بیشتر کاهش تاخیر 5-10×، نیاز به آموزش مجدد。
3. **Caching and compilation.** `torch.compile(unet, mode="reduce-overhead")`、تنسورRT-LLM پس زمینه های انتشار`xformers`توجه SDPA٬ bf16 وزنها٬ خواهد شد در هر مرحله تاخیر  کاهش حدود 2×٬可与 (1) 和 (2) 叠加٬

对于制作传播服务器,预算对话和制作文献对 LLM的描述相同:延迟是`num_steps × step_cost + VAE_decode`،تثبیت هم هست`batch_size × (num_steps × step_cost)^-1`TTFT 很小(یک مرحله) ؛ TPOT-متساو زمان پاسخ کامل است، چون از دیدگاه کاربر، تولید تصویر  همه در یک بار。

## خواندن بیشتر

- [Sohl-Dickstein et al. (2015). Deep Unsupervised Learning using Nonequilibrium Thermodynamics](https://arxiv.org/abs/1503.03585) کاغذ پخش،超前于时代。
- [Ho, Jain, Abbeel (2020). Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239) DDPM。
- [Song, Meng, Ermon (2021). Denoising Diffusion Implicit Models](https://arxiv.org/abs/2010.02502) DDIM،  کم قدم
- [Nichol & Dhariwal (2021). Improved DDPM](https://arxiv.org/abs/2102.09672) برنامه ی کوسین، متغیر آموخته شده
- [Dhariwal & Nichol (2021). Diffusion Models Beat GANs on Image Synthesis](https://arxiv.org/abs/2105.05233) راهنمایی برای طبقه بندی کنندگان
- [Ho & Salimans (2022). Classifier-Free Diffusion Guidance](https://arxiv.org/abs/2207.12598) CFG。
- [Karras et al. (2022). Elucidating the Design Space of Diffusion-Based Generative Models (EDM)](https://arxiv.org/abs/2206.00364) نماد متحد، بهترین دستور
