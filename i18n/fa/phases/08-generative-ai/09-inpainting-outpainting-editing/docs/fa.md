# رنگ گذاری 、آورپینینگ و تصویر

> متن به تصویر می سازد چیزهای جدید. نقاشی می کند چیزهای قدیمی را بازسازی می کند. در محیط تولید، ۷۰ درصد از کارهای تصویر قابل پرداخت برای کار است.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 8 · 07 (Latent Diffusion), Phase 8 · 08 (ControlNet & LoRA)
**Time:** ~75 minutes

## 问题

客户发来一张完美产品照片,但背景有一个分散注意的标牌. شما می خواهید این标牌 را پاک کنید و همه بخش های دیگر را با یکپارچه بودن تصویر همراه کنید. شما نمی توانید از متن به تصویر حرکت کنید، زیرا نتایج رنگ های مختلف، نورهای مختلف، زاویه های مختلف محصول خواهد بود. شما فقط می خواهید منطقه ای که ماسک شده است دوباره تولید شود و می خواهید محتوای تولید شده را به احترام بگذارید.

این نقاشی است. تغییرات آن عبارتند از:

- **Inpainting.**در صورت بازتولید مجدد، تصویر خارجی را حفظ کنید.
- **Outpainting.**در حال تولید مجدد (یا گسترش به خارج از نقاشی) ، حفظ داخلی
- **Image editing.**دوباره تولید کل تصویر، اما با متن اصلی متن را حفظ کنید

هر خط لوله انتشار در سال 2026 دارای رنگ بندی هستند 模式──Flux.1-Fill、Stable Diffusion Inpaint、SDXL-Inpaint、DALL-E 3 Edit── آنها بر اساس یک اصل هستند──

## 概念

![Inpainting: mask-aware denoising with context-preserving reinjection](../assets/inpainting.svg)

### روش ساده (((و چرا اشتباه است))

带着面具 运行标准文字-to-image── در هر مرحله نمونه گیری، منطقه ای از مسک پنهان در میان پنهان را به صورت تصویر پاک صاف مخروط جایگزین کنید── آن می تواند کار کند ...... اما تاثیر بسیار بد است── مرز آثار هنری می تواند از بین برود، زیرا مدل نمی داند که ماسک در منطقه باید چه چیزی داشته باشد──

### مدل رنگ درست

آموزش یک U-Net اصلاح شده، اجازه دهید آن را دریافت 9 کانال ورودی، به جای 4:

```
input = concat([ noisy_latent (4ch), encoded_image (4ch), mask (1ch) ], dim=channel)
```

 کانال های اضافی یک نسخه از تصویر منبع کد VAE است، به علاوه یک ماسک کانال واحد.  آموزش زمانی، شما هر وقت ماسک 区域 در تصویر،并 آموزش مدل فقط به ماسک 区域 را مشخص می کند، در عین حال به عنوان سیگنال تنظیم کننده تمیز  ارائه  توصیه زمانی، مدل می تواند  مشاهده  ماسک  مناطق اطراف محتوا،并生成连贯的补充.

SD-Inpaint、SDXL-Inpaint、Flux-Fill 都使用这种9 کانال(或类似)输入──diffuser`StableDiffusionInpaintPipeline``FluxFillPipeline`

### SDEdit (Meng et al., 2022)  免费编辑

به يه منبع تصوير اضافه شده تا يه وسط`t`، بعد ازش از يه پرامپت جديد استفاده کن`t`برعکس راه رفتن به صفر.`t`انتخاب در میان حراست و آزادی خلق وزن می کند:

- `t/T = 0.3`→  تقریبا با منبع متفق، فقط تغییر سبک کوچک
- `t/T = 0.6`→ 中等编辑,保留粗略结构
- `t/T = 0.9`→  نزدیک از صدا 生成,对源图保留最小

### InstructPix2Pix (بروکس و همکارانش، 2023)

در`(input_image, instruction, output_image)`三元组上细调 一个扩散模型──推理时,同时基于输入图像和文本指令(使它日落、添加龙)进行调节──有两个CFG مقیاس:图像规模和文本规模──

### RePaint (Lugmayr و همکارانش، 2022)

نگه دارید یک مدل استاندارد انتشار بی قید و شرط باشد. در هر مرحله برعکس، نمونه گیری مجدد انجام دهید: گاهی اوقات به حالت بلند تر می رود و دوباره تولید می شود.


```figure
inpaint-mask-reinject
```

## آن را بسازید

`code/main.py`ما در 5 维数据 یک نسخه بازی 1D رنگ گذاری 方案 را اجرا کردیم. ما در 5D مخلوط داده ها یک DDPM را آموزش دادیم. هر نمونه از آن از دو خوشه ٬ یکی از 5 شناور است.

### مرحله 1: 5-D داده های DDPM

```python
def sample_data(rng):
    cluster = rng.choice([0, 1])
    center = [-1.0] * 5 if cluster == 0 else [1.0] * 5
    return [c + rng.gauss(0, 0.2) for c in center], cluster
```

### مرحله دوم: در تمام 5 طول آموزش denoiser

标准 DDPM。Net برای ورود صداهای 5D 输出 5D پیش بینی صداها。

### مرحله 3: استفاده از ماسک آگاهانه برعکس

```python
def inpaint_step(x_t, mask, clean_image, alpha_bars, t, rng):
    # replace unmasked dims with a freshly noised version of the clean source
    a_bar = alpha_bars[t]
    for i in range(len(x_t)):
        if not mask[i]:
            x_t[i] = math.sqrt(a_bar) * clean_image[i] + math.sqrt(1 - a_bar) * rng.gauss(0, 1)
    # ...then run the normal reverse step on x_t
```

این یک روش ساده است و در بازی ها 1-D اعداد و ارقام موثر است.

### مرحله 4: نقاشی

نقاشی کردن عبارت است از نقاشی کردن ماسک در قسمت های دیگر. هدف آموزش کاملاً یکسان است.

## 陷

- **Seams.**朴素方法会留下可见边界,因为 Gradient 信息不会跨面具 流动――修复方式:把面具 膨胀 8-16 个像素,或使用正确的涂料模型──
- **Mask leakage.**اگر کیفیت منطقه ای ماسک های حالت دهی کم یا وجود دارد، تولید ماسک های آلوده می شود.
- **CFG interacts with mask size.**✿ ماسک 上 استفاده بالا CFG 会得到过和补丁──小编辑应降低 CFG──
- **SDEdit fidelity cliff.**از`t/T = 0.5`تا`t/T = 0.6`ممکنه هویت اصلي رو از دست بده...
- **Prompt mismatch.**سریع باید تصویر را توصیف کنید، و نه فقط محتوای جدید استفاده کنید.

## ازش استفاده کن

| Task | Pipeline |
|------|----------|
| 移除物体，小 mask | SD-Inpaint 或 Flux-Fill，标准 prompt |
| 替换天空 | SD-Inpaint + "blue sky at sunset" |
| 扩展画布 | SDXL outpaint mode（8px feather）或带 outpaint mask 的 Flux-Fill |
| 重新生成手 / 脸 | SD-Inpaint，prompt 重新描述主体 + ControlNet-Openpose |
| 改变某个区域的风格 | 在 mask 区域上使用 `t/T=0.5` 的 SDEdit |
| "Make it sunset" | InstructPix2Pix 或 Flux-Kontext |
| 背景替换 | SAM mask → SD-Inpaint |
| 超高保真 | 最难场景使用 Flux-Fill 或 GPT-Image（hosted） |

SAM(Meta  Segment Anything,2023) + رنگ انتشار                                                                                                                                                                                                                                                        

## -باده

保存 `outputs/skill-editing-pipeline.md` مهارت 接收一张原图 + 编辑描述 + 可选面具(或 SAM prompt),并输出:面具 生成方法、基模型、CFG مقیاس(تصاویر + متن)、SDEdit-t یا حالت نقاشی، و همچنین فهرست چک QA。

## تمرین

1. **Easy.**در`code/main.py`در میان، در میان میزان حجم ماسک از 0.2  تغییر تا 0.8 ⋅ در کدام درصد، کیفیت رنگین
2. **Medium.**实现 RePaint: هر تا第 10 个 逆步骤,跳回 5 步(加噪)并重新指责──测量它是否降低面具 边缘的边界残留──
3. **Hard.**استفاده Hugging Face diffusers مقایسه:SD 1.5 Inpaint + ControlNet-Openpose 与 Flux.1-Fill,在 20 个脸再生任务上测试──分别评分

## 关键术语

| Term | 人们的说法 | 实际含义 |
|------|------------|----------|
| Inpainting | “填洞” | 在 mask 内重新生成；保留外部像素。 |
| Outpainting | “扩展画布” | 在画布外重新生成；保留内部。 |
| 9-channel U-Net | “正确的 inpainting model” | 输入为 `noisy \| encoded-source \| mask` 的 U-Net。 |
| SDEdit | “带 noise level 的 img2img” | 加噪到时间 `t`，用新 prompt denoise。 |
| InstructPix2Pix | “纯文本编辑” | 在 (image, instruction, output) 三元组上 fine-tuned 的 diffusion。 |
| RePaint | “无需重新训练” | 在 reverse 过程中周期性 re-noise，以减少 seams。 |
| SAM | “Segment Anything” | 通过点击或框生成 mask；与 inpaint 配合使用。 |
| Flux-Kontext | “带上下文编辑” | 接收 reference image + instruction 进行编辑的 Flux 变体。 |

## 生产提示:تحرک خط لوله ها به تاخیر بسیار حساس است

در L4 بالا، 10242 از 30 مرحله SDXL-Inpaint نیاز به 3-4 ثانیه، دوباره اضافه کردن SAM ماسک نسل ((حدود 200 ms) و VAE کد / کد ((حدود 500 ms) ⋅ از دیدگاه تولید، این تحت محدودیت TTFT، نه محدود کردن:

- **SAM-H 是慢的那个。**10242 下 SAM-H 约200ms;SAM-ViT-B 约40ms,质量损失很小──SAM 2(视频) باعث افزایش زمان و حجم فروش می شود; آن را برای ویرایش تک صفحه ای استفاده نکنید──
- **能跳过 encode 就跳过。** `pipe.image_processor.preprocess(img)`به صورت متخلفه ها رمزگذاری می شود. اگر یک بار در حال تولید متخلفه ها هستید، به طور مستقیم از طریق`latents=...`传入,跳过一次 VAE کد
- **Mask dilation 也影响吞吐。**"ماسک کوچک" به معنای "ماسک کوچک" است که بیشتر از "ماسک های U-Net" به جلو منتقل می شوند.`diffusers``StableDiffusionInpaintPipeline`هر چه که شد همه ی شبکه ی ی یوتو را به صورت کامل اجرا می کنند، تنها یک شبکه ی ۹ کانال با رنگ مناسب می توانند از مخمور استفاده کنند.
- **Flux-Kontext 是 2025 年的答案。**برای`(source_image, instruction)`انجام یک بار پیش: بدون ماسک جداگانه، بدون SDEdit شور پاک کردن. در H100 بالا حدود 1.5 ثانیه به پایان یک بار ویرایش.

## 延伸阅读

- [Lugmayr et al. (2022). RePaint: Inpainting using Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2201.09865) 无需训练的涂料――
- [Meng et al. (2022). SDEdit: Guided Image Synthesis and Editing with Stochastic Differential Equations](https://arxiv.org/abs/2108.01073) SDEdit。
- [Brooks, Holynski, Efros (2023). InstructPix2Pix](https://arxiv.org/abs/2211.09800) 文本指令编辑。
- [Kirillov et al. (2023). Segment Anything](https://arxiv.org/abs/2304.02643)سام، ماسک
- [Ravi et al. (2024). SAM 2: Segment Anything in Images and Videos](https://arxiv.org/abs/2408.00714) ویدیو SAM。
- [Hertz et al. (2022). Prompt-to-Prompt Image Editing with Cross-Attention Control](https://arxiv.org/abs/2208.01626) توجه 层级编辑
- [Black Forest Labs (2024). Flux.1-Fill and Flux.1-Kontext](https://blackforestlabs.ai/flux-1-tools/) 2024 ابزارها
