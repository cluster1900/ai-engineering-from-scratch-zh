# انتشار پایدار  架构与细调

> انتشار پایدار یک نوع DDPM است که در فضای پنهان VAE در پیش آموزش انجام می شود، از طریق توجه متقابل به عنوان یک متن به طور مشروط، با استفاده از یک حل کننده ODE سریع تعیین کننده  انجام نمونه گیری،并 توسط راهنمایی بدون طبقه بندی کننده 引导。

**Type:** Learn + Use
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 10 (Diffusion), Phase 7 Lesson 02 (Self-Attention)
**Time:** ~75 分钟

## هدف یادگیری
-  ردیابی پنج بخش خط لوله انتشار پایدار:VAE、 متن کدرها、 U-Net、 برنامه نویس٬ چکرهای ایمنی، و درک آنها در واقع چه می کنند
- توضیح انتشار غش و همچنین چرا در فضای غش 4x64x64 تمرین می شود و نه در 3x512x512  تصویر آموزش) می تواند در شرایط عدم از دست دادن کیفیت مقدار محاسبه را 48x کاهش دهد
- استفاده کنید`diffusers`生成图像,运行 تصویر به تصویر、 انباين و کنترلنت 引导的生成
- در مجموعه داده های کوچک خود تعریف با استفاده از LoRA fine-tune Stable Diffusion و نتیجه گیری 时加载 LoRA آداپتور

## 问题
直接在 512x512 RGB 图像上训练 DDPM 成本很高. هر مرحله آموزش باید از طریق یک U-Net انجام شود Backpropagation, در حالی که این U-Net 看到 3x512x512 = 786,432 个输入值; نمونه نیز نیاز به انجام 50+ بار جلو از طریق همان U-Net 通过.

让 باز وزن متن به تصویر   become practical技巧**latent diffusion**(Rombach et al., CVPR 2022) ―― آموزش یک VAE، خواهد شد 3x512x512 图像映射到4x64x64 潜伏 Tensor 再映射回来,然后在这个潜伏空间中做 Diffusion──计算量下降`(3*512*512)/(4*64*64) = 48x` در همان بلوک GPU، زمان نمونه برداری از چند ثانیه به دو ثانیه کاهش می یابد

تقریبا تمام مدل های تولید تصاویر مدرن SDXL、SD3、FLUX、HunyuanDiT、Wan-Video هستند مدل انتشار غش، فقط در autoencoder、denoiser(U-Net یا DiT) و شرایط متن تغییراتی وجود دارد٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

## 概念
### خط لوله

```mermaid
flowchart LR
    TXT["Text prompt"] --> TE["Text encoder<br/>(CLIP-L or T5)"]
    TE --> CT["Text<br/>embedding"]

    NOISE["Noise<br/>4x64x64"] --> UNET["UNet<br/>(denoiser with<br/>cross-attention<br/>to text)"]
    CT --> UNET

    UNET --> SCHED["Scheduler<br/>(DPM-Solver++,<br/>Euler)"]
    SCHED --> LATENT["Clean latent<br/>4x64x64"]
    LATENT --> VAE["VAE decoder"]
    VAE --> IMG["512x512<br/>RGB image"]

    style TE fill:#dbeafe,stroke:#2563eb
    style UNET fill:#fef3c7,stroke:#d97706
    style SCHED fill:#fecaca,stroke:#dc2626
    style IMG fill:#dcfce7,stroke:#16a34a
```

- **VAE** 结的自动编码器──Encoder 将图像转换为潜藏的(用于img2img 和训练)──Decoder 将潜藏的图像转回──
- **Text encoder** کدرس متن CLIP ((SD 1.x/2.x)、CLIP-L + CLIP-G(SDXL) یا T5-XXL(SD3/FLUX)。生成一串 سمبوسه های توکن。
- **U-Net** denoiser── شامل توجه متقابل 层, در هر سطح در نظر گرفتن از سطح غشای حاضر به متن گنجانده شده──
- **Scheduler** 采样算法(DDIM、Euler、DPM-Solver++)。 انتخاب سیگما،并将预测的噪音 混合回 latente。
- **Safety checker**可选的输出图像 NSFW / 非法内容过器──

### راهنمایی بدون طبقه بندی کننده (CFG)

شرایطی که برای هر درخواست مشخص می شود`c`学习 `epsilon_theta(x_t, t, c)`✿CFG ✿ تمرین کردن در شبکه ای، اما 10% از زمان از دست میداد`c`(بدل به جای جای جای خالی) ، به طوری که یک می تواند همزمان پیش بینی مشروط و بدون شرایط شور مدل واحد.

```math
\epsilon = \epsilon_{\text{uncond}} + w \cdot (\epsilon_{\text{cond}} - \epsilon_{\text{uncond}})
```

`w`يه مقیاس راهنمايي بود`w=0`غیر مشروطه`w=1`این یک شرط عادی است`w>1`                                                                                                                                                                                                                                                              `w=7.5`

CFG یک دلیل برای رسیدن به کیفیت تولید است.

### هندسه فضای لغز

VAE 4 کانال پنهان نه تنها تصویر بعد از فشرده شدن است. این یک متنوعی است که در آن حسابداری انجام می شود.

دو نتیجه:

1. **Img2img**= برای کدگذاری تصویر به عنوان غائب، اضافه کردن بخشی از صدا، استفاده از نامبرد، دوباره کدگذاری.
2. **Inpainting**= با img2img مشابه، اما نامزدی فقط ماسک 区域 را تازه می کند؛ غیر ماسک 区域 را برای کدگذاری شده نگه می دارد.

### معماری U-Net

SD U-Net یک نسخه بزرگ از TinyUNet در درس 10 است و سه نکته اضافه شده است:

- هر فاشي از فضا**Transformer blocks**, شامل توجه به خود + توجه به متن های متشبث شده است.
- از طریق کد بندی سینوسایدی بالا از MLP بدست می آورم**Time embedding**
- کدگر و دیکوتر در میان تناسب**Skip connections**

SD 1.5 总参数:约860M。SDXL:约2.6B。FLUX:约12B。 افزایش参数 عمدتاً از لایه توجه است。

### تنظیم دقیق LoRA

برای انتشار پایدار انجام کامل تنظیم دقیق  نیاز به 20+ GB VRAM،并更新 860M 个参数。LoRA(Low-Rank Adaptation) حفظ مدل پایه 结,并向 توجه 层注入 کوچک رتبه تجزیه ماتریس。 استفاده می شود SD LoRA آداپتور معمولا برای 10-50 MB, در واحد بلاک مصرف درجه GPU 上练 10-60 分钟, و در نتیجه گیری 时作为降入修改 加载。

```
Original: W_q : (d_in, d_out)   frozen
LoRA:     W_q + alpha * (A @ B)   where A : (d_in, r), B : (r, d_out)

r is typically 4-32.
```

لورا تقریباً تمام شیوه های تنظیم خوب جامعه ای است.

### برنامه ریزی هایی که می بینید

- **DDIM** 确定性، حدود 50 مرحله،简单――
- **Euler ancestral** 随机性,30-50 قدم، نمونه کمی خلاقیت بیشتر
- **DPM-Solver++ 2M Karras** 确定性,20-30 مرحله, تولید默认选择。
- **LCM / TCD / Turbo** مدل های سازگار و انواع تزریق شده:

در`diffusers`در زمان زمان تغییر برنامه فقط نیاز به تغییر یک خط، گاهی اوقات بدون نیاز به هر گونه آموزش


```figure
cv3-latent-compression
```

## ساختش
本课端到端使用`diffusers`، به جای از صفر بازسازی توزیع پایدار. شما نیاز به بازسازی بخش ((VAE、 متن کدر、U-Net、 برنامه نویس) خود را در مورد موضوعات دوره خود هستند. هدف این است که با آشنایی با سطح تولید API.

### 步骤 1: متن به تصویر

```python
import torch
from diffusers import StableDiffusionPipeline

pipe = StableDiffusionPipeline.from_pretrained(
    "runwayml/stable-diffusion-v1-5",
    torch_dtype=torch.float16,
).to("cuda")

image = pipe(
    prompt="a dog riding a skateboard in tokyo, studio ghibli style",
    guidance_scale=7.5,
    num_inference_steps=25,
    generator=torch.Generator("cuda").manual_seed(42),
).images[0]
image.save("dog.png")
```

`float16`در صورت عدم کاهش کیفیت VRAM ٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫٫`num_inference_steps=25`                                                                                                                                                                                                                                                              `num_inference_steps=50`

### 步骤 2: تغییر برنامه ریزی

```python
from diffusers import DPMSolverMultistepScheduler, EulerAncestralDiscreteScheduler

pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config)
pipe.scheduler = EulerAncestralDiscreteScheduler.from_config(pipe.scheduler.config)
```

برنامه ريزي كننده با وزن U-Net 解── شما ميتوني در DDPM 上 آموزش، سپس با استفاده از برنامه ريزي كننده 采样──

### 步骤 3: تصویر به تصویر

```python
from diffusers import StableDiffusionImg2ImgPipeline
from PIL import Image

img2img = StableDiffusionImg2ImgPipeline.from_pretrained(
    "runwayml/stable-diffusion-v1-5",
    torch_dtype=torch.float16,
).to("cuda")

init_image = Image.open("dog.png").convert("RGB").resize((512, 512))
out = img2img(
    prompt="a dog riding a skateboard, oil painting",
    image=init_image,
    strength=0.6,
    guidance_scale=7.5,
).images[0]
```

`strength`نشان دادن در تنبیه  قبل از اینکه باید اضافه کنید مقدار شور ((0.0 = 不变,1.0 = 完全重新生成) ⋅0.5-0.7 استانداردهای انتقال سبک ⋅

### 步骤 4: رنگ گذاری

```python
from diffusers import StableDiffusionInpaintPipeline

inpaint = StableDiffusionInpaintPipeline.from_pretrained(
    "runwayml/stable-diffusion-inpainting",
    torch_dtype=torch.float16,
).to("cuda")

image = Image.open("dog.png").convert("RGB").resize((512, 512))
mask = Image.open("dog_mask.png").convert("L").resize((512, 512))

out = inpaint(
    prompt="a cat",
    image=image,
    mask_image=mask,
    guidance_scale=7.5,
).images[0]
```

رنگ سفید در داخل ماسک، منطقه ای است که باید دوباره تولید شود.

### 步骤 5: بارگذاری LRA

```python
pipe.load_lora_weights(
    "artificialguybr/studioghibli-redmond-1-5v-studio-ghibli-lora-for-liberteredmond-sd-1-5",
    weight_name="StudioGhibliRedmond-15V-LiberteRedmond-StdGBRedmAF-StudioGhibli.safetensors",
)
pipe.fuse_lora(lora_scale=0.8)

image = pipe(prompt="a village square, StdGBRedmAF, Studio Ghibli").images[0]
```

کارت مدل 中的触发短语(`StdGBRedmAF, Studio Ghibli`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`lora_scale`控制强度;0.0 = 无效,1.0 = 完整效果──`fuse_lora`ميخوام که اپدتر رو به وزن بالا ببرم ولي ميخوام که سرعتش رو از هم بگيرم`pipe.unfuse_lora()`

### 步骤 6: آموزش LoRA (نمره)

آموزش واقعی LoRA`peft`یا`diffusers.training`中──大纲如下:

```python
# Pseudocode
for step, batch in enumerate(dataloader):
    images, prompts = batch
    latents = vae.encode(images).latent_dist.sample() * 0.18215

    t = torch.randint(0, num_train_timesteps, (batch_size,))
    noise = torch.randn_like(latents)
    noisy_latents = scheduler.add_noise(latents, noise, t)

    text_emb = text_encoder(tokenizer(prompts))

    pred_noise = unet(noisy_latents, t, text_emb)  # LoRA weights injected here

    loss = F.mse_loss(pred_noise, noise)
    loss.backward()
    optimizer.step()
```

只有LoRA ماتریس 会接收 Gradient;base U-Net、VAE 和 متن کدگذاری 都被结──使用批量为 1 和梯度检查点时,这可以适应8GBVRAM──

## استفاده کن
در تولید، تصمیم گیری هایی که شما باید انجام دهید این است:

- **Model family**:SD 1.5 برای منبع باز  انجمن های خوب,SDXL برای بالاترین وفاداری,SD3 / FLUX برای حالت هنر 和严格许可要求――
- **Scheduler**:20-30 مرحله استفاده از DPM-Solver++ 2M Karras; زمانی که تاخیر  کمتر از 1s 时使用 LCM-LoRA。
- **Precision**۴۴۰۸۰/۴۰۹۰ 上使用 `float16`,A100 及更新设备上使用 `bfloat16`,VRAM 紧张时使用 `int8`(از طریق)`bitsandbytes`)
- **Conditioning**:普通文本可用; اگر نیاز به کنترل قوی تر دارید، در پایپلائن پایه 之上加入ControlNet (کنی٬عمق٬موقع)

برای تولید عمده،`AUTO1111`-`ComfyUI`برای تولید API، استفاده`diffusers`+ `accelerate`, یا استفاده از همراه با TensorRT مجموعه `optimum-nvidia`

## تحویلش بده
本课产 出:

- `outputs/prompt-sd-pipeline-planner.md` یک پرامپ، بر اساس بودجه تاخیر٬ هدف وفاداری و محدودیت مجوز  انتخاب SD 1.5 / SDXL / SD3 / FLUX، و همچنین برنامه ریزی کننده و دقت٬
- `outputs/skill-lora-training-setup.md` یک مهارت برای نوشتن مجموعه داده های خود تعریف کامل LoRA، شامل عنوانات٬ رتبه٬ اندازه دسته و نرخ یادگیری

## تمرین
1. **(Easy)**استفاده کنید`[1, 3, 5, 7.5, 10, 15]`در وسط`guidance_scale`生成同一个提示――描述图像如何变化――在哪个指导价值开始出现文物?
2. **(Medium)**选择任意真实照片,在 `[0.2, 0.4, 0.6, 0.8, 1.0]``strength`پایین از طریق`StableDiffusionImg2ImgPipeline`运行―― کدام قدرت می تواند در تغییر سبک در عین حال ساخت را حفظ کند؟ چرا 1.0 واردات را کاملا نادیده می گیرد؟
3. **(Hard)**استفاده از یک موضوع (物、logo、角色) از 10-20张 تصویر آموزش یک LoRA، و تولید حاوی صحنه های جدید این موضوع است.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Latent diffusion | “在 latents 中 diffuse” | 在 VAE latent space（4x64x64）而不是 pixel space（3x512x512）中运行整个 DDPM；节省 48x 计算量 |
| VAE scale factor | “0.18215” | 将 VAE 的原始 latent 重新缩放到大致 unit variance 的常数；硬编码在每个 SD pipeline 中 |
| Classifier-free guidance | “CFG” | 混合 conditional 和 unconditional noise predictions；影响最大的 inference knob |
| Scheduler | “Sampler” | 将 noise + model predictions 转换为 denoised latent trajectory 的算法 |
| LoRA | “Low-rank adapter” | 小型 rank-decomposition matrices，可在不触碰 base weights 的情况下 fine-tune Attention 层 |
| Cross-attention | “Text-image attention” | 从 latent tokens 到 text tokens 的 Attention；在每个 U-Net 层级注入 prompt 信息 |
| ControlNet | “Structure conditioning” | 一个单独训练的 adapter，用额外输入（canny、depth、pose、segmentation）引导 SD |
| DPM-Solver++ | “默认 scheduler” | 二阶确定性 ODE solver；在低 step counts（20-30）下拥有最佳质量（2026 年） |

## 延伸阅读
- [High-Resolution Image Synthesis with Latent Diffusion (Rombach et al., 2022)](https://arxiv.org/abs/2112.10752) انتشار ثابت 论文; حاوی اثبات طراحی منطقی هر ابلاسیون
- [Classifier-Free Diffusion Guidance (Ho & Salimans, 2022)](https://arxiv.org/abs/2207.12598) CFG 论文
- [LoRA: Low-Rank Adaptation of Large Language Models (Hu et al., 2021)](https://arxiv.org/abs/2106.09685) LoRA در ابتدا برای NLP استفاده می شد؛ تقریباً بدون نیاز به تغییر به SD منتقل شد
- [diffusers documentation](https://huggingface.co/docs/diffusers) هر خط لوله SD / SDXL / SD3 / FLUX
