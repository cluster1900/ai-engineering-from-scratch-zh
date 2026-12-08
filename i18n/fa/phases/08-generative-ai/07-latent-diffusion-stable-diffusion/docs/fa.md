# انتشار غائب و انتشار پایدار

> در 512×512 图像 انجام پکسل- فضای انتشار، در محاسبه به عنوان جنگی گناه. Rombach و همکاران (2022) توجه داشته باشید، تولید یک تصویر نیاز به تمام 786k 维度 نیست، شما نیاز به کافی برای گرفتن طول ساختار语义، و همچنین یک دیکودر جداگانه برای پردازش باقی مانده از بخش های.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 8 · 02 (VAE), Phase 8 · 06 (DDPM), Phase 7 · 09 (ViT)
**Time:** ~75 minutes

## 问题

5122 پکسل-فضا پخش معنی U-Net باید در شکل است`[B, 3, 512, 512]`برای یک شبکه ی U-Net 500M-param، هر مرحله ی نمونه ی حدود 100 GFLOPS است.

این FLOPs خیلی زیادی در حال استفاده از جزئیات غیر مهم در شبکه است، یعنی آنهایی که دارای VAE هستند که می توانند از ساخت و ساخت فرکانس های بالا خلاص شوند. ایده Rombach این است که: ابتدا یک بار VAE را تمرین کنید.

این است که انتشار ثابت 配方 SD 1.x / 2.x استفاده از یک 860M U-Net  پردازش `64×64×4`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`128×128×4`,SD3 با استفاده از متمایز کردن جریان Diffusion Transformer (DiT) جایگزین U-Net──Flux.1-dev (Black Forest Labs، 2024)  یک 12B-param DiT-MMDiT── همه آنها در یک دو مرحله زیر اجرا می شوند.

## 概念

![Latent diffusion: VAE compression + diffusion in latent space](../assets/latent-diffusion.svg)

**两个阶段，分别训练。**

1. **Stage 1 — VAE.**کدیگر$E(x) \to z$، decoder$D(z) \to x$ هدف فشار: هر فضای轴下采样 8×,再调整 کانال,使总潜图大小 约为像素数的 1/16──Loss = بازسازی (L1 + LPIPS ادراک) + KL(权重很小,使 $z$به خاطر اينکه ما نيازي به اين کار نداري$z$انجام دقیق از نمونه)  معمولا همگی با ضایع مخالف همراه است  آموزش، اجازه دهید رمزگشایی  عکس خارج شده بیشتر  استفاده

2. **Stage 2 — 在 $z$ 上做 diffusion。**.$z = E(x_{\text{real}})$وقتی که به اطلاعاتم رسیدم، یه شبکه ی "U-Net" رو آموزش دادم$z_t$◊推理时: از طریق انتشار 采样 $z_0$، بعدش$x = D(z_0)$

**文本 conditioning。**همچنین دو بخش اضافی وجود دارد. یکی از آن ها کدرس متن است.`[Q = image features, K = V = text tokens]`و آنها را در یک جا و هم ترکیب کنید. توکن ها تنها راه تاثیرگذاری بر متن و تصویر است.

**Loss Function 与 Lesson 06 完全相同。**همین طور در صدا بالا انجام DDPM / جریان مطابقت MSE. شما فقط جایگزین دامنه داده.

## 架构变体

| Model | Year | Backbone | Latent shape | Text encoder | Params |
|-------|------|----------|--------------|--------------|--------|
| SD 1.5 | 2022 | U-Net | 64×64×4 | CLIP-L (77 tokens) | 860M |
| SD 2.1 | 2022 | U-Net | 64×64×4 | OpenCLIP-H | 865M |
| SDXL | 2023 | U-Net + refiner | 128×128×4 | CLIP-L + OpenCLIP-G | 2.6B + 6.6B |
| SDXL-Turbo | 2023 | Distilled | 128×128×4 | same | 1-4 step sampling |
| SD3 | 2024 | MMDiT (multimodal DiT) | 128×128×16 | T5-XXL + CLIP-L + CLIP-G | 2B / 8B |
| Flux.1-dev | 2024 | MMDiT | 128×128×16 | T5-XXL + CLIP-L | 12B |
| Flux.1-schnell | 2024 | MMDiT distilled | 128×128×16 | T5-XXL + CLIP-L | 12B, 1-4 step |

趋势是: با استفاده از DiT (作用于变化器) جایگزین U-Net, گسترش کدرس متن ((T5 在快速遵守上胜过CLIP),增加潜伏频道 ((4 → 16 带来更多细节余量) ]]


```figure
noise-schedule
```

## ساختش

`code/main.py`قرار دادن یک اسباب بازی 1-D VAE( ثابت ضرب 0.5 کدگر، و همچنین به عنوان یک کدهایر دقیق برعکس تغییر، فقط برای نمایش؛ واقعی VAE 会是 conv net) بر روی DDPM در درس 06، و از طریق راهنمایی بدون طبقه بندی 加入 کلاس شرایط.

### 步骤 1: کدگر/دکودگر

```python
def encode(x):    return x * 0.5          # toy "compression" to smaller scale
def decode(z):    return z * 2.0
```

برای اهداف آموزشی، این نقشه کشی خطی به اندازه کافی برای توضیح انتشار می تواند در$z$بالا操作، بدون توجه به فضای داده اولیه

### مرحله 2:`z`- فضا در فضا

با درس 06 مشابه DDPM.$z = E(x)$✿ از نظر شما$z_0$بعد، استفاده کن$D(z_0)$رمزگشایی کنید

### 步骤 3: راهنمایی بدون طبقه بندی

訓練 دوران,10% از زمان حذف برچسب کلاس (((بدل به نماد صفر)$\epsilon_{\text{cond}}$و$\epsilon_{\text{uncond}}$و بعدش:

```python
eps_cfg = (1 + w) * eps_cond - w * eps_uncond
```

$w = 0$= 无指导(完全多样性)$w = 3$= 默认值$w = 7+$= 和 / 过化。

### 步骤 4: 文本条件化 (概念,不是代码)

把 class label 替换为结 متن کدگر 的输出──通过 عبور توجه 把 متن ادغام 输入 U-Net:

```python
h = h + CrossAttention(Q=h, K=text_embed, V=text_embed)
```

این تنها تفاوت واقعی بین مدل انتشار طبقاتی و انتشار پایدار است.

## 陷

- **VAE-scale mismatch。**SD 1.x VAEs در کدگذاری 后会应用一个缩放常数(`scaling_factor ≈ 0.18215`)― فراموش کنید این نکته باعث می شود U-Net در طول طول طول طول خطاهای جدی اشتباهات بالا تمرین کند― هر نقطه بازرسی دارای این ارزش است―
- **Text encoder silently wrong。**SD3 需要带 >=128 توکن T5-XXL,fallback تا فقط CLIP 会有损──始终检查 `use_t5=True`، در غیر این صورت ، وفاداری سریع خواهد بود
- **混用 latent spaces。**SDXL、SD3、Flux هم از VAEs مختلف استفاده می کنند. در موارد زیر LoRA نمی تواند برای SD3 استفاده شود.
- **CFG too high。** `w > 10`تصاویر تولید شده و تولید شده و به قیمت تنوع قربانی شده است.`w = 3-7`
- **Negative prompts leaking。**پر کردن منفی به علامت صفر تبدیل می شود پر کردن منفی به علامت صفر تبدیل می شود$\epsilon_{\text{uncond}}$ این دو یکسان نیستند؛ برخی از لوله ها 会静默默认使用 null。

## استفاده کن

تولید سال 2026:

| Target | Recommended backbone |
|--------|----------------------|
| 窄领域、配对数据、从零训练模型 | SDXL fine-tune (LoRA / full) — 最快交付 |
| 开放域 text-to-image，开放权重 | Flux.1-dev (12B, Apache / non-commercial) 或 SD3.5-Large |
| 最快推理，开放权重 | Flux.1-schnell (1-4 step, Apache) 或 SDXL-Lightning |
| 最佳 prompt adherence，托管服务 | GPT-Image / DALL-E 3 (still), Midjourney v7, Imagen 4 |
| 编辑工作流 | Flux.1-Kontext (Dec 2024) — 原生接受 image + text |
| 研究、baseline | SD 1.5 — 古老但研究充分 |

## تحویلش بده

保存 `outputs/skill-sd-prompter.md` مهارت در دریافت یک متن پیامک + 目标风格,并输出:نموذج + چک پوائنٹ,CFG مقیاس, نمونه گیری, منفی پیامک, قطعنامه, قابل انتخاب ControlNet / IP-Adapter组合, و همچنین یک چک لیست QA مرحله به مرحله

## تمرین

1. **Easy.**استفاده از راهنما$w \in \lbrace 0, 1, 3, 7, 15 \rbrace$运行 `code/main.py`                                                                                                                                                                                                                                                              $w$طبقه يعني از متوسط داده های واقعی دور میشه؟
2. **Medium.**برای استفاده از کدگر خطی بازی  جایگزین برای کدگر/دکودر TANH-MLP برای،并加入 بازسازی از دست دادن.
3. **Hard.**استفاده از پخش کننده ها ساخت یک پخش ثابت واقعی`sdxl-base`، با CFG=7 运行 30 个 爱勒步骤,并计时――然后切换到 `sdxl-turbo`, با استفاده از 4 مرحله 和 CFG=0―― همان موضوع، کیفیت متفاوت، توصیف آنچه تغییر و علت رخ داده است٬

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| First stage | “The VAE” | 训练好的 encoder/decoder 对；把 512² 压缩到 64²。 |
| Second stage | “The U-Net” | latent space 上的 diffusion model。 |
| CFG | “Guidance scale” | $(1+w) \cdot \epsilon_{\text{cond}} - w \cdot \epsilon_{\text{uncond}}$；调节 conditioning strength。 |
| Null token | “Empty prompt embed” | 用于 $\epsilon_{\text{uncond}}$ 的 unconditional embed。 |
| Cross-attention | “How text gets in” | 每个 U-Net block 都以 text tokens 作为 K 和 V 进行 attention。 |
| DiT | “Diffusion Transformer” | 用作用于 latent patches 的 transformer 替换 U-Net；扩展性更好。 |
| MMDiT | “Multi-modal DiT” | SD3 的架构：带 joint attention 的文本与图像流。 |
| VAE scaling factor | “Magic number” | 将 latents 除以约 5.4，使 diffusion 在 unit-variance 空间中运行。 |

## توضیحات تولید: در 8GB  مصرف درجه GPU بالا اجرا Flux-12B

参考流集是经典的我有一个消费级GPU,能交付吗?配方──技巧就是把生产推理文献列出的同一个三旋配方应用到扩散 DiT:

1. **Staggered loading。**فلکس 有四个不需要同时存在在VRAM 中的网络:T5-XXL متن کدگذاری(fp32 下约 10 GB)、CLIP-L(小)、12B MMDiT، و همچنین VAE。先 کدگذاری فوری,* حذف* کدگذاری, tải DiT,denoise,* حذف* DiT, tải VAE,decode。消费级 8GB GPUs 一次只能容纳一个阶段。
2. **通过 bitsandbytes 做 4-bit quantization。**در T5 کدر و DiT 上都使用 `BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_compute_dtype=torch.bfloat16)`◊内存 کاهش 8×، بر اساس معیار Aritra (در دفترچه یادداشت های موجود) ، کیفیت متن به تصویر تقریبا غیر قابل مشاهده کاهش می یابد.
3. **CPU offload。** `pipe.enable_model_cpu_offload()`در هر مرحله پیشروی می شود، در زمان پیشروی، ماژول های تعویض خودکار بین CPU و GPU، افزایش تاخیر 10-20٪، اما می تواند باعث شود که لوله ها به سرعت حرکت کنند.

در حساب:`10 GB T5 / 8 = 1.25 GB`مقدار گذاری شده`12 B params × 0.5 bytes = ~6 GB`DiT کوانتایی شده، دوباره اضافه کردن فعال سازی ها، استفاده از stas00 گفت: این حالت انتهای نتیجه گیری TP=1 است: هیچ موازی مدل، حداکثر سازی کوانتایی.

## 延伸阅读

- [Rombach et al. (2022). High-Resolution Image Synthesis with Latent Diffusion Models](https://arxiv.org/abs/2112.10752) انتشار ثابت
- [Podell et al. (2023). SDXL: Improving Latent Diffusion Models for High-Resolution Image Synthesis](https://arxiv.org/abs/2307.01952) SDXL。
- [Peebles & Xie (2023). Scalable Diffusion Models with Transformers (DiT)](https://arxiv.org/abs/2212.09748) DiT。
- [Esser et al. (2024). Scaling Rectified Flow Transformers for High-Resolution Image Synthesis](https://arxiv.org/abs/2403.03206) SD3، MMDiT
- [Ho & Salimans (2022). Classifier-Free Diffusion Guidance](https://arxiv.org/abs/2207.12598) CFG。
- [Labs (2024). Flux.1 — Black Forest Labs announcement](https://blackforestlabs.ai/announcing-black-forest-labs/) فلوکس 1 系列
- [Hugging Face Diffusers docs](https://huggingface.co/docs/diffusers/index)                                                                                                                                                                                                                                                              
