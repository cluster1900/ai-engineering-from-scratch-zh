# 图像生成  مدل های انتشار

> مدل انتشار یادگیری است که به عنوان یک مدل انتشار اطلاعات و اطلاعات استفاده می شود. آموزش آن را از یک تصویر حاوی صدا حذف کنید.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 07 (U-Net), Phase 1 Lesson 06 (Probability), Phase 3 Lesson 06 (Optimizers)
**Time:** ~75 分钟

## هدف یادگیری

- 推导 روند صداي جلو `x_0 -> x_1 -> ... -> x_T`، و توضیح دادم چرا بسته شده`q(x_t | x_0)`برای هر چیزی که میخواهم
- 实现 یک هدف آموزش DDPM 风格، برای بازگشت به هر مرحله اضافه شده شور، و تحقق یک نمونه از صدا خالص  مرحله به مرحله بازگشت به تصویر
-  ساخت یک U-Net زمان شرایط(小到可以在CPU上训练) ، برای پیش بینی هر زمان از صدا
- توضیح تفاوت نمونه گیری DDPM و DDIM و همچنین موقعیت های مناسب آنها (درسی ۲۳)

## 问题

GAN ها یک بار تولید می شوند: صدا وارد، تصویر خارج، فقط یک بار به جلو عبور می کنند. آنها سریع، اما بسیار دشوار است آموزش داده شود. مدل های انتشار به طور کلی تولید می شوند: از صداهای خالص شروع، از طریق کوچکترین مرحله، تصاویر به تدریج ظاهر می شوند. آنها سرعت آهسته، اما آسان آموزش داده می شوند. در پنج سال گذشته، یک ویژگی بعدی غالب شده است: هر گروه کوچک می تواند یک مدل انتشار را آموزش دهد و نمونه منطقی دریافت کند.

علاوه بر آموزش ثبات، ساختار نسل انتشار نیز تمام توانایی های تولید تصویر مدرن را از بین می برد: شرایط متن، نقاش سازی، ویرایش تصویر، فوق العاده وضوح، سبک قابل کنترل. هر مرحله از حلقه نمونه گیری در ورودی یک مجموعه جدید قرار دارد. این هوک است که باعث می شود انتشار پایدار، تصویر، DALL-E 3، Midjourney و هر مدل تصویر قابل کنترل شما استفاده شود، مبتنی بر انتشار است.

本课会构建一个最小的DDPM:前声、后声、训练循环――下一课(Stable Diffusion)将它连接到一个生产系统,其中包含VAE、文本编码和类别器免费指导――

## 核心概念

### روند پیشروی

取一张图像 `x_0`✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿`x_1`✿ دوباره اضافه کردن کمی شور ✿`x_2`ادامه داره$T$步، تا`x_T`تقریباً با صداهای خالص گاوسی قابل مقایسه نیست.

```math
q(x_t \mid x_{t-1}) = \mathcal{N}\left(x_t; \sqrt{1 - \beta_t} \, x_{t-1}, \; \beta_t I\right)
```

`beta_t`یک جدول متفاوت کوچکتر است، معمولا در$T=1000$步内 از 0.0001 线性 رشد تا 0.02 ٬ هر مرحله می شود به سبک کوچک تر شدن سیگنال و تزریق در نویز ٬

### 闭式跳转

قدم به قدم اضافه کردن صدا یک زنجیره مارکوف است، اما ریاضیات می تواند خم شود: شما می توانید یک قدم به طور مستقیم از `x_0`نمونه 出 `x_t`

```math
\begin{aligned}
&\text{定义 } \alpha_t = 1 - \beta_t \\
&\text{定义 } \bar{\alpha}_t = \prod_{s=1}^{t} \alpha_s \\[6pt]
&\text{则：} q(x_t \mid x_0) = \mathcal{N}\left(x_t; \sqrt{\bar{\alpha}_t} \, x_0, \; (1 - \bar{\alpha}_t) I\right) \\[6pt]
&\text{等价地：} x_t = \sqrt{\bar{\alpha}_t} \, x_0 + \sqrt{1 - \bar{\alpha}_t} \, \epsilon \quad \text{其中 } \epsilon \sim \mathcal{N}(0, I)
\end{aligned}
```

این راه تک طرفی همه ی دلایل استفاده ی قابل استفاده ی انتشار است.`t`، مستقیماً از`x_0`نمونه 出 `x_t`،并一步完成训练,不需要模拟完整的马科夫链――

### روند معکوس

روند پیش رو 是固定的── روند برعکس `p(x_{t-1} | x_t)`                                                                                                                                                                                                                                                              `x_{t-1}`؛ آنها در مرحله ای پیش بینی می شوند$t$步加入的噪音 `epsilon`، و بعد از آن توسط معادلات ریاضی پیش بینی شده`x_{t-1}`

```mermaid
flowchart LR
    X0["x_0<br/>(clean image)"] --> Q1["q(x_t|x_0)<br/>add noise"]
    Q1 --> XT["x_t<br/>(noisy)"]
    XT --> MODEL["model(x_t, t)"]
    MODEL --> EPS["predicted epsilon"]
    EPS --> LOSS["MSE against<br/>true epsilon"]

    XT -.->|sampling| STEP["p(x_{t-1}|x_t)"]
    STEP -.-> XT1["x_{t-1}"]
    XT1 -.->|repeat 1000x| X0S["x_0 (sampled)"]

    style X0 fill:#dcfce7,stroke:#16a34a
    style MODEL fill:#fef3c7,stroke:#d97706
    style LOSS fill:#fecaca,stroke:#dc2626
    style X0S fill:#dbeafe,stroke:#2563eb
```

### 訓練 خسارت

برای هر مرحله آموزش:

1. نمونه یک张 واقعی تصویر `x_0`
2. از$[1, T]$中平均样本  یک مرحله زمان`t`
3. صداي نمونه`epsilon ~ N(0, I)`
4. 计算 `x_t = sqrt(alpha_bar_t) * x_0 + sqrt(1 - alpha_bar_t) * epsilon`
5. استفاده از شبکه 预测 `epsilon_theta(x_t, t)`
6. حداقل`|| epsilon - epsilon_theta(x_t, t) ||^2`

همینطور. شبکه عصبی در هر مرحله ای یاد می گیرد.

### نمونه برداری (DDPM)

生成时: از`x_T ~ N(0, I)`شروع، مرحله ای به عقب

```
for t = T, T-1, ..., 1:
    eps = model(x_t, t)
    x_{t-1} = (1 / sqrt(alpha_t)) * (x_t - (beta_t / sqrt(1 - alpha_bar_t)) * eps) + sqrt(beta_t) * z
    where z ~ N(0, I) if t > 1, else 0
return x_0
```

کلید این است که، اگرچه حالت معکوس به طور کلی شکل بسته شناخته شده ای ندارد، اما برای این فرآیند خاص گوسسی به جلو، بسته شده است.

### چرا هزار قدم؟

هدف انتخاب برنامه های پیشروی شور این است که هر مرحله به اندازه کافی شور اضافه شود، باعث شود که مرحله برعکس نزدیک به گاوسیان باشد.$T=1000$برنامه خطی 搭配 (搭配) یک تنظیم متخلف DDPM است.

### نمونه گیری DDIM:快 20 倍

訓練相同,样本化 改变──DDIM(Song et al., 2020) یک فرآیند معکوس مشخص تعریف کرد که می تواند در حالت عدم آموزش مجدد از مراحل زمانی عبور کند── با استفاده از DDIM با نمونه گیری 50 مرحله ای، می توان از کیفیت DDPM 1000 مرحله ای نزدیک به دست آورد── هر سیستم تولید از DDIM یا تغییرات سریع تر استفاده می کند──DPM-Solver、Euler اجداد)──

### تنظیم زمان

شبکه`epsilon_theta(x_t, t)`需要知道它正在指明 哪个时间步骤──现代 Diffusion Models 通过突状时间嵌入 注入 `t`(به عنوان یک ایده از کدگذاری موقعیت در ترانسفورماتورها) ، و در هر سطح U-Net آن را به نقشه های ویژگی بالا اضافه کنید.

```
t_embedding = sinusoidal(t)
feature_map += MLP(t_embedding)
```

بدون زمان، شبکه باید از تصویر خود حدس بزند که سطح صدا چیست، این کار هم می تواند انجام شود، اما بهره وری نمونه ها بسیار پایین خواهد بود.


```figure
cv-diffusion-image
```

## ساختش

### 步骤 1: برنامه شور

```python
import torch

def linear_beta_schedule(T=1000, beta_start=1e-4, beta_end=2e-2):
    return torch.linspace(beta_start, beta_end, T)


def precompute_schedule(betas):
    alphas = 1.0 - betas
    alphas_cumprod = torch.cumprod(alphas, dim=0)
    return {
        "betas": betas,
        "alphas": alphas,
        "alphas_cumprod": alphas_cumprod,
        "sqrt_alphas_cumprod": torch.sqrt(alphas_cumprod),
        "sqrt_one_minus_alphas_cumprod": torch.sqrt(1.0 - alphas_cumprod),
        "sqrt_recip_alphas": torch.sqrt(1.0 / alphas),
    }

schedule = precompute_schedule(linear_beta_schedule(T=1000))
```

预先计算一次,在训练和采样中 根据索引收集

### 步骤 2: انتشار جلو (q_sample)

```python
def q_sample(x0, t, noise, schedule):
    sqrt_a = schedule["sqrt_alphas_cumprod"][t].view(-1, 1, 1, 1)
    sqrt_one_minus_a = schedule["sqrt_one_minus_alphas_cumprod"][t].view(-1, 1, 1, 1)
    return sqrt_a * x0 + sqrt_one_minus_a * noise
```

یک行闭式形式――`t`يه دسته از مراحل زماني، دسته اي در هر دسته از عکس ها در مقابل يک

### مرحله 3: یک شبکه U-Net کوچک با شرایط زمانی

```python
import torch.nn as nn
import torch.nn.functional as F
import math

def timestep_embedding(t, dim=64):
    half = dim // 2
    freqs = torch.exp(-math.log(10000) * torch.arange(half, device=t.device) / half)
    args = t[:, None].float() * freqs[None]
    emb = torch.cat([args.sin(), args.cos()], dim=-1)
    return emb


class TinyUNet(nn.Module):
    def __init__(self, img_channels=3, base=32, t_dim=64):
        super().__init__()
        self.t_mlp = nn.Sequential(
            nn.Linear(t_dim, base * 4),
            nn.SiLU(),
            nn.Linear(base * 4, base * 4),
        )
        self.t_dim = t_dim
        self.enc1 = nn.Conv2d(img_channels, base, 3, padding=1)
        self.enc2 = nn.Conv2d(base, base * 2, 4, stride=2, padding=1)
        self.mid = nn.Conv2d(base * 2, base * 2, 3, padding=1)
        self.dec1 = nn.ConvTranspose2d(base * 2, base, 4, stride=2, padding=1)
        self.dec2 = nn.Conv2d(base * 2, img_channels, 3, padding=1)
        self.time_proj = nn.Linear(base * 4, base * 2)

    def forward(self, x, t):
        t_emb = timestep_embedding(t, self.t_dim)
        t_emb = self.t_mlp(t_emb)
        t_proj = self.time_proj(t_emb)[:, :, None, None]

        h1 = F.silu(self.enc1(x))
        h2 = F.silu(self.enc2(h1)) + t_proj
        h3 = F.silu(self.mid(h2))
        d1 = F.silu(self.dec1(h3))
        d2 = torch.cat([d1, h1], dim=1)
        return self.dec2(d2)
```

两层 U-Net, و در گلو زبانه وارد کنډیشن زمان. برای استفاده در تصاویر واقعی، نیاز به گسترش عمق و عرض است.

### مرحله 4: حلقه آموزش

```python
def train_step(model, x0, schedule, optimizer, device, T=1000):
    model.train()
    x0 = x0.to(device)
    bs = x0.size(0)
    t = torch.randint(0, T, (bs,), device=device)
    noise = torch.randn_like(x0)
    x_t = q_sample(x0, t, noise, schedule)
    pred = model(x_t, t)
    loss = F.mse_loss(pred, noise)
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()
    return loss.item()
```

اینم یه چرخه کامل آموزش... هیچ بازی GAN، هیچ خسارت خاصی نیست، فقط یک بار MSE استفاده می کنه...

### 步骤 5: نمونه برداری (DDPM)

```python
@torch.no_grad()
def sample(model, schedule, shape, T=1000, device="cpu"):
    model.eval()
    x = torch.randn(shape, device=device)
    betas = schedule["betas"].to(device)
    sqrt_one_minus_a = schedule["sqrt_one_minus_alphas_cumprod"].to(device)
    sqrt_recip_alphas = schedule["sqrt_recip_alphas"].to(device)

    for t in reversed(range(T)):
        t_batch = torch.full((shape[0],), t, dtype=torch.long, device=device)
        eps = model(x, t_batch)
        coef = betas[t] / sqrt_one_minus_a[t]
        mean = sqrt_recip_alphas[t] * (x - coef * eps)
        if t > 0:
            x = mean + torch.sqrt(betas[t]) * torch.randn_like(x)
        else:
            x = mean
    return x
```

براي ساخت يه نمونه بايد 1000 بار پيشرفت کرد. در كود واقعي، شما اين را به عنوان نمونه دار 50 مرحله DDIM عوض مي كنيد.

### مرحله 6: نمونه گیری DDIM (تقریباً 20 برابر)

```python
@torch.no_grad()
def sample_ddim(model, schedule, shape, steps=50, T=1000, device="cpu", eta=0.0):
    model.eval()
    x = torch.randn(shape, device=device)
    alphas_cumprod = schedule["alphas_cumprod"].to(device)

    ts = torch.linspace(T - 1, -1, steps + 1).round().long()
    for i in range(steps):
        t = ts[i]
        t_prev = ts[i + 1]
        t_batch = torch.full((shape[0],), t, dtype=torch.long, device=device)
        eps = model(x, t_batch)
        a_t = alphas_cumprod[t]
        a_prev = alphas_cumprod[t_prev] if t_prev >= 0 else torch.tensor(1.0, device=device)
        x0_pred = (x - torch.sqrt(1 - a_t) * eps) / torch.sqrt(a_t)
        sigma = eta * torch.sqrt((1 - a_prev) / (1 - a_t) * (1 - a_t / a_prev))
        dir_xt = torch.sqrt(1 - a_prev - sigma ** 2) * eps
        noise = sigma * torch.randn_like(x) if eta > 0 else 0
        x = torch.sqrt(a_prev) * x0_pred + dir_xt + noise
    return x
```

برنامه پایان`t_prev = -1`، پس آخرین مرحله استفاده`a_prev = 1.0`, برگشت بدون شور باقی مانده`x0_pred``eta=0`دقیقاً مشخص است.                                                                                                                                                                                                                                                             `steps=T`)`eta=1`به بازيابي DDPM

## استفاده کن

生产工作中, استفاده `diffusers`:

```python
from diffusers import DDPMScheduler, UNet2DModel

unet = UNet2DModel(sample_size=32, in_channels=3, out_channels=3, layers_per_block=2)
scheduler = DDPMScheduler(num_train_timesteps=1000)
```

این库 ارائه می دهد برنامه ریزی های موجود ((DDPM、DDIM、DPM-Solver、Euler、Heun)、 قابل تنظیم U-Nets、 متن به تصویر و تصویر به تصویر لوله ها، و همچنین کمک کننده های تنظیم دقیق LoRA

در مطالعه`k-diffusion`(کاترين کراوسن) وجود دارد بهترین نمونه گیری و بهترین نمونه گیری

## تحویلش بده

本课会产出:

- `outputs/prompt-diffusion-sampler-picker.md` یک پرامپ، خواهد بود مبتنی بر هدف کیفیت 延迟预算和条件化 类型选择 DDPM / DDIM / DPM-Solver / Euler。
- `outputs/skill-noise-schedule-designer.md` یک مهارت، بر اساس سطح فساد T و هدف 生成 خطی、کوسین یا سیگماید برنامه بتا،并附带信号- شور نسبت 随着时间变化的诊断图

## تمرین

1. **（简单）**قابل مشاهده روند پیشروی: 取一张图像,并绘制 `t in [0, 100, 250, 500, 750, 1000]`时的`x_t`❖ تایید`x_1000`به نظر مياد مثل صداي خالص گاسسي
2. **（中等）**در مجموعه داده های دایره های مصنوعی 上 тренинг TinyUNet 20 دوره،并 نمونه 16 دایره.
3. **（困难）**实现 برنامه نویسی کوسین ((نیچول و دریاول، 2021):`alpha_bar_t = cos^2((t/T + s) / (1 + s) * pi / 2)`◊ با استفاده از خطی و جدول های کوسین  تمرین یک مدل،并 نشان دادن کوسین در تعداد پایین مراحل می تواند نمونه بهتر تولید شود¬

## 关键术语

| Term | 人们通常怎么说 | 实际含义 |
|------|----------------|----------------------|
| Forward process | “随时间加入 noise” | 一个固定的 Markov chain，会在 $T$ 步内把图像破坏成 Gaussian noise |
| Reverse process | “一步步 denoise” | 学到的分布，会从 noise 逐步走回图像 |
| Epsilon prediction | “预测 noise” | 训练目标：`epsilon_theta(x_t, t)` 预测在第 $t$ 步加入的 noise |
| Beta schedule | “noise 大小” | $T$ 个小 variance 组成的序列，定义每一步进入多少 noise |
| $\bar{\alpha}_t$ | “累计保留因子” | 到时间 $t$ 为止的 $(1 - \beta_s)$ 乘积；$t$ 越大，剩余信号越少 |
| DDPM sampler | “Ancestral，随机” | 从每个 $x_{t-1}$ 的 conditional Gaussian 中 sample；1000 步 |
| DDIM sampler | “确定性，快速” | 将 sampling 重写为确定性 ODE；20-100 步即可得到相似质量 |
| Time conditioning | “告诉 model 当前是哪个 t” | 注入 U-Net 的 $t$ 的 sinusoidal embedding，让它知道 noise level |

## 延伸阅读

- [Denoising Diffusion Probabilistic Models (Ho et al., 2020)](https://arxiv.org/abs/2006.11239) 让 انتشار 变得实用 و FID 上击败 GANs 的论文
- [Improved DDPM (Nichol & Dhariwal, 2021)](https://arxiv.org/abs/2102.09672) جدول کوسین و v-پارامترسازی
- [DDIM (Song, Meng, Ermon, 2020)](https://arxiv.org/abs/2010.02502) 让实时推断 成为可能的确定性样本
- [Elucidating the Design Space of Diffusion (Karras et al., 2022)](https://arxiv.org/abs/2206.00364) برای هر یک از انتشارات  طراحی انتخاب 统一视角; بهترین مرجع فعلی
