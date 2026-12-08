# ترانسفورماتورهای انتشار و جریان اصلاح شده

> U-Net راز انتشار نیست. آن را به عنوان ترانسفورم تبدیل کنید، برنامه های سر و صدا را به جریان مسیر مستقیم تبدیل کنید، ناگهان SD3 、FLUX و هر مدل متن به تصویر در سال 2026 را دریافت کنید.

**类型：**学习 + 构建
**语言：**پیتون
**前置要求：**مرحله 4 درس 10 (DDPM انتشار) ، مرحله 4 درس 14 (ViT) ، مرحله 7 درس 02 (خود توجه)
**时间：**حدود 75 دقیقه

## هدف یادگیری

-  ردیابی از U-Net DDPM (درسی 10) تا Diffusion Transformer (DiT) 、MMDiT (SD3) ، و همچنین پیشرفت های DiT (FLUX) یک+دوگانه جریان
- توضیح جریان اصلاح شده: چرا مسیر مستقیم بین صدا و داده ها می تواند مدل را با استفاده از 20 مرحله به جای 1000 مرحله تکمیل کند
- 实现 یک بلوک کوچک DiT و یک حلقه آموزش جریان اصلاح شده، هر دو کنترل شده در 100 خط
- 根据 معماری、پیرامیتر شمارش 和 مجوز 区分 مدل انواع ((SD3、FLUX.1-dev、FLUX.1-schnell、Z-Image、Qwen-Image)

## 问题

درس 10 با استفاده از U-Net denoiser  ساخت یک DDPM ٬ این ترکیب بر اساس سال 2020-2023 سال: U-Net + برنامه بتا + کاهش پیش بینی صدا ٬ تولید کرد Stable Diffusion 1.5、2.1 و DALL-E 2٬

هر مدل پیشرفته تر از متن به تصویر در سال 2026 از آن عبور کرده است. انتشار ثابت 3、FLUX、SD4、Z-Image、Qwen-Image、Hunyuan-Image هیچ کدام از آنها از U-Net استفاده نمی کنند. آنها از Diffusion Transformers (DiT) ・SD3 و FLUX استفاده می کنند. همچنین برنامه های DDPM را به جریان اصلاح شده تبدیل می کنند که از طریق صدا به داده ها مسیر را مستقیم می کند و از طریق یکپارچگی یا فرکانس های تزریق شده پشتیبانی می کند.

این تحول مهم است، زیرا آن را در حال حاضر مبتنی بر انتشار تصویر تولید 变得可控、迅速-حقیقت ((SD3/SD4 解决文本染) و کافی سریع برای وارد شدن به تولید است.

## 核心概念

### از شبکه ی ی یوتوب تا ترانسفورم

```mermaid
flowchart LR
    subgraph UNET["DDPM U-Net (2020)"]
        U1["Conv encoder"] --> U2["Conv bottleneck"] --> U3["Conv decoder"]
    end
    subgraph DIT["DiT (2023)"]
        D1["Patch embed"] --> D2["Transformer blocks"] --> D3["Unpatchify"]
    end
    subgraph MMDIT["MMDiT (SD3, 2024)"]
        M1["Text stream"] --> M3["Joint attention<br/>(separate weights per modality)"]
        M2["Image stream"] --> M3
    end
    subgraph FLUX["FLUX (2024)"]
        F1["Double-stream blocks<br/>(text + image separate)"] --> F2["Single-stream blocks<br/>(concat + shared weights)"]
    end

    style UNET fill:#e5e7eb,stroke:#6b7280
    style DIT fill:#dbeafe,stroke:#2563eb
    style MMDIT fill:#fef3c7,stroke:#d97706
    style FLUX fill:#dcfce7,stroke:#16a34a
```

- **DiT**(Peebles & Xie, 2023)  با یک ترانسفارمر مشابه ViT  جایگزین U-Net، در پیچ های پنهان 上运行。 از طریق استاندارد لایه سازنده (AdaLN)  انجام مشروط سازی。
- **MMDiT**(SD3، Esser و همکاران، 2024) 为文字 टोकन 和图像 टोकन 使用两个拥有独立权重的流,并共享一个共同关注――
- **FLUX**(بلاکس جنگل سیاه، 2024)  پیش N 个 بلوک 像 SD3 一样采用双流,后续 بلوک ها توکن ها را به هم متصل می کنند و وزنه های مشترک را به اشتراک می گذارند ((یک جریان) ، تا بهره وری ساختار عمیق تر را افزایش دهد.
- **Z-Image**(2025)  یک پارامتر 6B با یک جریان واحد DiT، چالش کشید  ب惜一切 هزینه گسترش 

### 用一段话解释 جریان اصلاح شده

DDPM به طور مداوم فرآیند را به عنوان یک SDE شور تعریف می کند.`x_t`به تدریج تخریب شده است. برعکس یادگیری است.

جریان اصلاح شده  تعریف شده بین داده های تمیز و صداهای خالص**直线**插值:

```math
x_t = (1 - t) \, x_0 + t \, \epsilon, \qquad t \in [0, 1]
```

 آموزش یک شبکه برای پیش بینی سرعت `v_theta(x_t, t) = epsilon - x_0`也就是沿着 مسیر مستقیم از داده های تمیز تا صدا به جلو`dx_t/dt`)¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

SD3 به عنوان**Rectified Flow Matching**FLUX、Z-Image 和 بیشتر مدل 2026 سال استفاده از همان هدف٬ نتیجه گیری نمادی:20-30 个 Euler مراحل  تعیین کننده٬相比旧 DDPM 体系 50+ DDIM مراحل٬ Distilled / turbo / schnell / LCM انواع می تواند آن را به 1-4 步 کاهش دهد

### تنظیمات AdaLN

از طریق دیت**adaptive layer norm**در مرحله زمانی 和 کلاس/متن 上做 تنظیم: از تنظیم ویکتور 中预测 `scale`و`shift`این روش بیشتر از مدل سازی سبک FiLM در U-Nets است.

```
cond -> MLP -> (scale, shift, gate)
norm(x) * (1 + scale) + shift, then residual add * gate
```

### کدرهای متن در SD3 و FLUX

- **SD3**استفاده از سه کدرس متن: دو مدل CLIP + T5-XXL。 ایمبدن ها به عنوان تنظیمات متن به جریان تصویر ارسال می شوند.
- **FLUX**استفاده از یک CLIP-L + T5-XXL
- **Qwen-Image / Z-Image**انواع استفاده از LLM های پایه برای کدرهای متن خودکشی

کدرس متن SD3/FLUX 之所以比 SD1.5 更能理解提示的重要原因──单独T5-XXL 就有4.7B参数──

### راهنمایی بدون طبقه بندی کننده  هنوز هم成立

جریان اصلاح شده  تغییر نمونه سازی است نه شرایط بندی. راهنمایی بدون طبقه بندی کننده.  آموزش زمان با 10% احتمال از دست دادن متن، تعبیر زمان ترکیبی مشروط و پیش بینی های بی قید و شرط) در جریان اصلاح شده در همان صورت استفاده می شود. بیشتر مدل 2026 سال استفاده از مقیاس راهنمایی 3.5-5 پایین تر از SD1.5 7.5, زیرا مدل های جریان اصلاح شده 默认就更紧地遵循提示.

### هماهنگی توربو شنل LCM

چهار اسم اشاره به یک ایده:把一个慢速多步模型蒸成一个快速几步模型――

- **LCM (Latent Consistency Model)** آموزش یک دانش آموز، اجازه دهید آن را از هر میانگین `x_t`یک步预测最终 `x_0`
- **SDXL Turbo / FLUX schnell** استفاده از مدل های 1-4 مرحله ای از تزریق انتشار ضد
- **SD Turbo**将 OpenAI-style مدل های پیوستگی 适配到潜伏传播――

هر مدل جدید تولید خدمات معمولا در عین حال منتشر یکمکمل کیفیت چک پوند و یکتوربو / سریع ویرانت.

### مدل منظره ای در سال 2026

| Model | Size | Architecture | License |
|-------|------|--------------|---------|
| Stable Diffusion 3 Medium | 2B | MMDiT | SAI Community |
| Stable Diffusion 3.5 Large | 8B | MMDiT | SAI Community |
| FLUX.1-dev | 12B | Double + Single Stream DiT | non-commercial |
| FLUX.1-schnell | 12B | same, distilled | Apache 2.0 |
| FLUX.2 | — | iterated FLUX.1 | mixed |
| Z-Image | 6B | S3-DiT (Scalable Single-Stream) | permissive |
| Qwen-Image | ~20B | DiT + Qwen text tower | Apache 2.0 |
| Hunyuan-Image-3.0 | ~80B | DiT | research |
| SD4 Turbo | 3B | DiT + distillation | SAI Commercial |

FLUX.1-schnell در سال 2026 منبع باز است 默认选择。Z-Image در سال 2026 پیشرو در بهره وری است。FLUX.2 و SD4 در حال حاضر معتبرترین مدل هستند。

### چرا این مرحله تغییر مهم است

DDPM + U-Net 能工作──DiT + جریان اصلاح شده 工作得**更好、更快，并且扩展得更干净**◊ این تحول شبیه به NLP در انتقال از RNNs به ترانسفورماتورها: دو نوع معماری  حل یک مشکل است، اما ترانسفورماتورها حتی می توانند گسترش یابند و اکنون به عنوان یک موقعیت غالب در حال حاضر است.


```figure
cv3-rectified-flow
```

## ساختش

### مرحله 1: با بلوک DiT AdaLN

```python
import torch
import torch.nn as nn


class AdaLNZero(nn.Module):
    """
    Adaptive LayerNorm with a gate. Predicts (scale, shift, gate) from the conditioning.
    Init such that the whole block starts as identity ("zero init").
    """

    def __init__(self, dim, cond_dim):
        super().__init__()
        self.norm = nn.LayerNorm(dim, elementwise_affine=False)
        self.mlp = nn.Linear(cond_dim, dim * 3)
        nn.init.zeros_(self.mlp.weight)
        nn.init.zeros_(self.mlp.bias)

    def forward(self, x, cond):
        scale, shift, gate = self.mlp(cond).chunk(3, dim=-1)
        h = self.norm(x) * (1 + scale.unsqueeze(1)) + shift.unsqueeze(1)
        return h, gate.unsqueeze(1)


class DiTBlock(nn.Module):
    def __init__(self, dim=192, heads=3, mlp_ratio=4, cond_dim=192):
        super().__init__()
        self.adaln1 = AdaLNZero(dim, cond_dim)
        self.attn = nn.MultiheadAttention(dim, heads, batch_first=True)
        self.adaln2 = AdaLNZero(dim, cond_dim)
        self.mlp = nn.Sequential(
            nn.Linear(dim, dim * mlp_ratio),
            nn.GELU(),
            nn.Linear(dim * mlp_ratio, dim),
        )

    def forward(self, x, cond):
        h, gate1 = self.adaln1(x, cond)
        a, _ = self.attn(h, h, h, need_weights=False)
        x = x + gate1 * a
        h, gate2 = self.adaln2(x, cond)
        x = x + gate2 * self.mlp(h)
        return x
```

`AdaLNZero`یک آغاز یک نقشه برداری هویت است، زیرا وزنهای MLP آن به صفر آغاز می شود. آموزش به بلاک از هویت به تدریج آغاز می شود. این به طور قابل توجهی مدل های انتشار ترانسفورم در سطح عمیق را ثابت می کند.

### مرحله 2: يه ديت کوچولو

```python
def timestep_embedding(t, dim):
    import math
    half = dim // 2
    freqs = torch.exp(-math.log(10000) * torch.arange(half, device=t.device) / half)
    args = t[:, None].float() * freqs[None]
    return torch.cat([args.sin(), args.cos()], dim=-1)


class TinyDiT(nn.Module):
    def __init__(self, image_size=16, patch_size=2, in_channels=3, dim=96, depth=4, heads=3):
        super().__init__()
        self.patch_size = patch_size
        self.num_patches = (image_size // patch_size) ** 2
        self.patch = nn.Conv2d(in_channels, dim, kernel_size=patch_size, stride=patch_size)
        self.pos = nn.Parameter(torch.zeros(1, self.num_patches, dim))
        self.time_mlp = nn.Sequential(
            nn.Linear(dim, dim * 2),
            nn.SiLU(),
            nn.Linear(dim * 2, dim),
        )
        self.blocks = nn.ModuleList([DiTBlock(dim, heads, cond_dim=dim) for _ in range(depth)])
        self.norm_out = nn.LayerNorm(dim, elementwise_affine=False)
        self.head = nn.Linear(dim, patch_size * patch_size * in_channels)

    def forward(self, x, t):
        n = x.size(0)
        x = self.patch(x)
        x = x.flatten(2).transpose(1, 2) + self.pos
        t_emb = self.time_mlp(timestep_embedding(t, self.pos.size(-1)))
        for blk in self.blocks:
            x = blk(x, t_emb)
        x = self.norm_out(x)
        x = self.head(x)
        return self._unpatchify(x, n)

    def _unpatchify(self, x, n):
        p = self.patch_size
        h = w = int(self.num_patches ** 0.5)
        x = x.view(n, h, w, p, p, -1).permute(0, 5, 1, 3, 2, 4).reshape(n, -1, h * p, w * p)
        return x
```

### 步骤 3: آموزش جریان اصلاح شده

```python
import torch.nn.functional as F

def rectified_flow_train_step(model, x0, optimizer, device):
    model.train()
    x0 = x0.to(device)
    n = x0.size(0)
    t = torch.rand(n, device=device)
    epsilon = torch.randn_like(x0)
    x_t = (1 - t[:, None, None, None]) * x0 + t[:, None, None, None] * epsilon

    target_velocity = epsilon - x0
    pred_velocity = model(x_t, t)

    loss = F.mse_loss(pred_velocity, target_velocity)
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()
    return loss.item()
```

با کاهش پیش بینی صدا در DDPM (درسی 10)`epsilon`، بلکه پیش بینی**velocity** `epsilon - x_0`، آن را در طول خط مستقیم از داده ها به سمت صدا

### 步骤 4: نمونه گیری ایولر

جریان اصلاح شده یک ODE است. روش ایولر ساده ترین روش است و برای یک مدل جریان اصلاح شده خوب آموزش داده شده، تقریباً در 20+ مرحله با حل کننده های درجه بالاتر درست است.

```python
@torch.no_grad()
def rectified_flow_sample(model, shape, steps=20, device="cpu"):
    model.eval()
    x = torch.randn(shape, device=device)
    dt = 1.0 / steps
    t = torch.ones(shape[0], device=device)
    for _ in range(steps):
        v = model(x, t)
        x = x - dt * v
        t = t - dt
    return x
```

در یک مدل خوب آموزش بالا، این نمونه ها قابل مقایسه با 1000 مرحله DDPM تولید می شود.

### مرحله 5: آزمون دود

```python
import numpy as np

def synthetic_blobs(num=200, size=16, seed=0):
    rng = np.random.default_rng(seed)
    out = np.zeros((num, 3, size, size), dtype=np.float32)
    yy, xx = np.meshgrid(np.arange(size), np.arange(size), indexing="ij")
    for i in range(num):
        cx, cy = rng.uniform(4, size - 4, size=2)
        r = rng.uniform(2, 4)
        mask = (xx - cx) ** 2 + (yy - cy) ** 2 < r ** 2
        colour = rng.uniform(-1, 1, size=3)
        for c in range(3):
            out[i, c][mask] = colour[c]
    return torch.from_numpy(out)
```

با استفاده از جریان اصلاح شده در این مجموعه داده آموزش یک `TinyDiT`◊500 مرحله بعد، نمونه های تولید شده باید شبیه لکه های رنگی淡淡 به نظر برسند.

## استفاده کن

برای استفاده از تولید تصویر واقعی FLUX / SD3 / Z-Image،`diffusers`برای هر مدل  ارائه یک API:

```python
from diffusers import FluxPipeline, StableDiffusion3Pipeline
import torch

pipe = FluxPipeline.from_pretrained(
    "black-forest-labs/FLUX.1-schnell",
    torch_dtype=torch.bfloat16,
).to("cuda")

out = pipe(
    prompt="a golden retriever surfing a tsunami, hyperrealistic, studio lighting",
    guidance_scale=0.0,           # schnell was trained without CFG
    num_inference_steps=4,
    max_sequence_length=256,
).images[0]
out.save("surf.png")
```

سه تا`FLUX.1-schnell`چهار مرحله تکمیل شده`black-forest-labs/FLUX.1-dev`در این مرحله می توان از ۲۰ تا ۳۰ مرحله CFG را در اختیار داشت تا کیفیت بهتری داشته باشد.

 برای SD3:

```python
pipe = StableDiffusion3Pipeline.from_pretrained(
    "stabilityai/stable-diffusion-3.5-large",
    torch_dtype=torch.bfloat16,
).to("cuda")
out = pipe(prompt, guidance_scale=3.5, num_inference_steps=28).images[0]
```

## تحویلش بده

本课会产出:

- `outputs/prompt-dit-model-picker.md` در زمان تعیین کیفیت 、 تاخیر و مجوز 约束时, در SD3 、FLUX.1-dev 、FLUX.1-schnell 、 Z-Image 、SD4 Turbo 之间做选择
- `outputs/skill-rectified-flow-trainer.md` یک حلقه کامل آموزش جریان اصلاح شده را تهیه کنید، شامل نمونه گیری AdaLN DiT و Euler

## تمرین

1. **（简单）**در مجموعه داده های بلوب مصنوعی 上 آموزش بالا از مراحل 500 TinyDiT 👇🏻 مقایسه با استفاده از 10、20 و 50 مرحله ایلر ✅ نمونه های تولید شده 👇🏻
2. **（中等）**通过把一个学会的类嵌入 拼接到时间嵌入 上,加入文本调节(按颜色划分的10个斑点 类) △分别用类0、5 和 9 采样,并验证颜色匹配──
3. **（困难）**计算 در شبکه های مشابه ٬ همان داده ها٬ همان تمرین در زیر تعداد، جریان اصلاح شده و نسخه تولید نمونه ها  فاصله فرش بین FID proxy ٬

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| DiT | “Diffusion transformer” | 替代 U-Net 作为 diffusion denoiser 的 Transformer；在 patchified latents 上运行 |
| AdaLN | “Adaptive layer norm” | 通过学习到的 scale、shift、gate 进行 timestep/text conditioning，并在 LayerNorm 之后应用；每个现代 DiT 的标准做法 |
| MMDiT | “Multi-modal DiT (SD3)” | 为 text tokens 和 image tokens 使用独立 weight streams，并共享一个 joint self-attention |
| Single-stream / double-stream | “FLUX trick” | 前 $N$ 个 blocks 为 double-stream（每种 modality 使用独立 weights），后续 blocks 为 single-stream（concat + shared weights），以提升效率 |
| Rectified flow | “Straight-line noise-to-data” | data 与 noise 之间的线性插值；网络预测 velocity；inference 所需 ODE steps 更少 |
| Velocity target | “epsilon - x_0” | rectified flow 中的 Regression target；从 clean data 指向 noise |
| CFG guidance | “classifier-free guidance” | 混合 conditional 与 unconditional predictions；rectified-flow models 中仍然使用 |
| Schnell / turbo / LCM | “1-4 step distillation” | 从 full-quality models distill 得到的小步数 variants；用于生产实时场景 |

## 延伸阅读

- [Scalable Diffusion Models with Transformers (Peebles & Xie, 2023)](https://arxiv.org/abs/2212.09748)DiT 论文
- [Scaling Rectified Flow Transformers (Esser et al., SD3 paper)](https://arxiv.org/abs/2403.03206) حجم MMDiT و جریان اصلاح شده
- [FLUX.1 model card and technical report (Black Forest Labs)](https://huggingface.co/black-forest-labs/FLUX.1-dev)دو برابر + تک جریان 细节
- [Z-Image: Efficient Image Generation Foundation Model (2025)](https://arxiv.org/html/2511.22699v1)6B DiT یک جریان
- [Elucidating the Design Space of Diffusion (Karras et al., 2022)](https://arxiv.org/abs/2206.00364) هر انتشار  طراحی تجارت
- [Latent Consistency Models (Luo et al., 2023)](https://arxiv.org/abs/2310.04378)LCM-LoRA  چگونه نتیجه گیری چهار مرحله ای را تحقق بخشیم
