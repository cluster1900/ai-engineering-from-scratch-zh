# GAN های مشروط با Pix2Pix

> اولین پیشرفت بزرگ سال 2014-2017، کنترل GAN است. به یک برچسب، یک تصویر، یا یک جمله اضافه شده است. Pix2Pix نسخه ای از تصاویر است که در یک ماموریت کوچک از تصویر به تصویر، هنوز هم از هر مدل کلی از متن به تصویر پیروز شده است.

**Type:** 构建
**Languages:** Python, TypeScript
**Prerequisites:** Phase 8 · 03 (GANs), Phase 4 · 06 (U-Net), Phase 3 · 07 (CNNs)
**Time:** ~75 分钟

## 问题
无条件 GAN 会采样任意人脸。做演示 有用,进生产 没用──你想要的是:*把草图 映射成照片*、*把地图 映射成空照片*、*把白天场景 映射成夜间*、*给灰色图像 上色*。在所有这些任务中,你会得到一个输入图像$x$و باید با یک نوع مطابقت معنوی تولید شود$y$✿ هر کس$x$تو می تونستی به خیلی چیزا مناسب توجه کنی$y$✿ اشتباه متوسط مربع می تواند آنها را به نتیجه ی ساده و واضح تبدیل کند✿ خسارت های مخالف نمی تواند رخ دهد، زیرا به نظر می رسد واقعی است

حالت GAN (Mirza & Osindero, 2014) وضع حالت $c$作为输入加入 $G$و$D$◊Pix2Pix (Isola et al., 2017) در مورد این موضوع تخصصی سازی کرد:شرط یک تصویر ورودی کامل است، ژنراتور یک U-Net است، تبعیضگر یک دسته بندی مبتنی بر پیچ (PatchGAN) است، از دست دادن یک خصومت + L1 است. حتی در سال 2026، این مجموعه در دامنه تصویر به تصویر محدود است.

## 概念
![Pix2Pix: U-Net generator, PatchGAN discriminator](../assets/pix2pix.svg)

**Conditional G.** $G(x, z) \to y$✿ در Pix2Pix،$z$                                                                                                                                                                                                                                                              

**Conditional D.** $D(x, y) \to [0, 1]$△输入是 *pair*(condition, output) ・・・这是关键差异:D 必须判断 $y$آیا با$x$یک致، و نه فقط قضاوت$y$به نظر مياد واقعاً هست؟

**U-Net generator.**带有跨瓶跳连接的编码器-decoder――对于输入和输出共享低级结构 (边,轮) 任务至关重要――没有这些跳,高频细节会消失――

**PatchGAN discriminator.**D نه یک نمره واقعی / جعلی را به بیرون آورد، بلکه یک نمره را به بیرون آورد$N \times N$شبکه، هر سلول در آن  قضاوت می کند حدود 70×70 پیکسل میدان گیرنده است٬ سپس متوسط می گیرد٬ این یک میدان تصادفی مارکوف است٬ فرض کنید:

**Loss.**

```math
\begin{aligned}
\text{loss}_G &= -\log D(x, G(x)) + \lambda \cdot \lVert y - G(x) \rVert_1 \\
\text{loss}_D &= -\log D(x, y) - \log(1 - D(x, G(x)))
\end{aligned}
```

L1 项稳定训练,并推动 G 接近已知目标──L1 产生更利的边缘 (وسطایی، نه وسیله) ⋅$\lambda = 100$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

## CycleGAN  وقتی که جفتی ندارید

Pix2Pix  نیاز به جفت کردن $(x, y)$داده ها٬ CycleGAN (Zhu et al., 2017) 通过额外的 Loss 放弃这个要求:*تبصیری در چرخه* از دست دادن٬ دو ژنراتور:$G: X \to Y$و$F: Y \to X$آموزششون بده$F(G(x)) \approx x$و$G(F(y)) \approx y$✿ این اجازه می دهد که در صورت عدم وجود مثال های جفت، اسب را به زبرای تبدیل کنید٬ تابستان را به زمستان تبدیل کنید٬

در سال 2026، تصویر به تصویر غیر جفت (ControlNet、IP-Adapter) تکمیل شد، نه CycleGAN، اما چرخه-تبصیری هنوز در تقریبا هر یک از ایده های تطبیق دامنه غیر جفت وجود دارد.


```figure
gx-patchgan
```

## ساختش
`code/main.py`در داده های 1-D بالا یک GAN مشروط کوچک را تحقق بخشید.$c$                                                                                                                                                                                                                                                              

### مرحله 1: وارد کردن حالت G و D

```python
def G(z, c, params):
    return mlp(concat([z, one_hot(c)]), params)

def D(x, c, params):
    return mlp(concat([x, one_hot(c)]), params)
```

کدگذاری یک گرم ساده ترین روش است. مدل های بزرگتر از طریق استفاده از ادغام های آموخته شده، مدل سازی FileM یا توجه متقابل استفاده می کنند.

### مرحله 2: حالت قطار

```python
for step in range(steps):
    x, c = sample_real_conditional()
    noise = sample_noise()
    update_D(x_real=x, x_fake=G(noise, c), c=c)
    update_G(noise, c)
```

ژنراتور باید با *به یک شرط مشخص * تقسیم واقعی پایین * مطابقت داشته باشد نه حاشیه ای.

### مرحله 3: تایید هر کلاس از خروجی

```python
for c in [0, 1]:
    samples = [G(noise, c) for noise in batch]
    mean_c = mean(samples)
    assert_near(mean_c, real_mean_for_class_c)
```

## 陷
- **Condition 被忽略。**G 学会 کنار گذاشته,D 从不惩罚,因为 حالت سیگنال 太弱──修复:更强地 حالت D(در لایه اولیه,而不只是迟), استفاده از پروژکتور تبعیض (Miyato & Koyama 2018)──
- **L1 weight 过低。**G 漂移到任意看起来真实输出,而不是忠实的输出――Pix2Pix-style 任务从 $\lambda \approx 100$شروع کرد
- **L1 weight 过高。**G  产生模糊 محصول، چون L1  هنوز هم $L_p$آموزش استقرار پس از مرحله به مرحله به پایین
- **D 中 ground-truth leakage。**.$(x, y)$concat  به عنوان D input,而不只是 $y$◊否则 D 无法检查一致性──
- **每个 class 的 mode collapse。**هر کلاس ممکن است به طور مستقل سقوط کند.

## استفاده کن
سال 2026 任务状态:

| Task | Best approach |
|------|---------------|
| Sketch → photo, same domain, paired data | Pix2Pix / Pix2PixHD（仍然快，仍然锐利） |
| Sketch → photo, unpaired | 带 Scribble conditioning model 的 ControlNet |
| Semantic seg → photo | SPADE / GauGAN2 或 SD + ControlNet-Seg |
| Style transfer | 带 IP-Adapter 或 LoRA 的 Diffusion；GAN methods 属于 legacy |
| Depth → photo | Stable Diffusion 上的 ControlNet-Depth |
| Super-resolution | Real-ESRGAN (GAN), ESRGAN-Plus, 或 SD-Upscale (diffusion) |
| Colorization | ColTran、diffusion-based colorizers，或 Pix2Pix-color |
| Daytime → nighttime, seasons, weather | CycleGAN 或 ControlNet-based |

وقتی (الف) شما هزاران مثال جفت دارید، (ب) وظایف کوچک و قابل تکرار هستند و (ج) نیاز به نتیجه گیری سریع دارند، (ج) Pix2Pix هنوز هم ابزار درست است.

## تحویلش بده
保存 `outputs/skill-img2img-chooser.md` مهارت 接收 وظیفه توصیف  دسترسی به داده ها ((در مقایسه با نمونه های N) و بودجه خستگی / کیفیت، سپس输出: رویکرد ((Pix2Pix、CycleGAN、ControlNet variant、SDXL + IP-Adapter)  نیازهای داده های آموزش٬ هزینه های تعبیر و پروتکل ارزیابی ((LPIPS、FID、تخصیص وظایف) 

## تمرین
1. **Easy.**修改 `code/main.py`,加入第三类―― تایید کنید که G  هنوز هم هر کلاس را به حالت درست می کند٬
2. **Medium.**در تنظیمات 1-D 中 با استفاده از سبک درک از دست دادن  جایگزین L1(مثلا یک D کوچک منجمد  به عنوان استخراج کننده ویژگی) ―― آیا آن را تغییر می دهد تقسیم مشروط ؟
3. **Hard.**در تنظیمات 1-D 中草拟一个CycleGAN: دو توزیع、 دو ژنراتور٬ چرخه از دست دادن٬ نشان دهد که می تواند در شرایطی که بدون داده های جفت شده باشد٬ بین دو نفر نقشه برداری شود٬

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Conditional GAN | “带 labels 的 GAN” | G(z, c), D(x, c)。两个 networks 都看到 condition。 |
| Pix2Pix | “Image-to-image GAN” | 带 U-Net G 和 PatchGAN D + L1 loss 的 paired cGAN。 |
| U-Net | “带 skips 的 encoder-decoder” | 对称 conv network；skips 保留 high-freq。 |
| PatchGAN | “Local-realism classifier” | D 输出 per-patch score，而不是 global score。 |
| CycleGAN | “Unpaired image translation” | 两个 G + cycle-consistency loss；没有 paired data。 |
| SPADE | “GauGAN” | 用 semantic map normalize intermediate activations；segmentation-to-image。 |
| FiLM | “Feature-wise linear modulation” | 来自 condition 的 per-feature affine transform；便宜的 conditioning。 |

## توضیحات تولید: Pix2Pix  به عنوان خط اصلی تاخیر

وقتی شما داده های جفت و وظیفه های تنگ را دارید، نقشه های ارسالی را انجام دهید، نقشه های معنوی را انجام دهید، نقشه های عکاسی را به روز دهید، نقشه های شبانه را انجام دهید.

| Path | Steps | Typical latency at 512² on a single L4 |
|------|-------|----------------------------------------|
| Pix2Pix (U-Net forward) | 1 | ~30 ms |
| SD-Inpaint or SD-Img2Img | 20 | ~1.2 s |
| SDXL-Turbo Img2Img | 1-4 | ~0.15-0.35 s |
| ControlNet + SDXL base | 20-30 | ~3-5 s |

Pix2Pix در تولید دسته های جامد 上胜出(هر درخواست 都是相同 FLOPs) ――تفرق در کیفیت 和 عمومی سازی 上胜出。 شیوه های مدرن معمولا برای وظیفه های تنگ تحویل مدل تزریق شده سبک Pix2Pix،并为尾输入 提供 انتشار سقوط。

## 延伸阅读
- [Mirza & Osindero (2014). Conditional Generative Adversarial Nets](https://arxiv.org/abs/1411.1784) cGAN 论文。
- [Isola et al. (2017). Image-to-Image Translation with Conditional Adversarial Networks](https://arxiv.org/abs/1611.07004) پکس2 پکس
- [Zhu et al. (2017). Unpaired Image-to-Image Translation using Cycle-Consistent Adversarial Networks](https://arxiv.org/abs/1703.10593) CycleGAN。
- [Wang et al. (2018). High-Resolution Image Synthesis with Conditional GANs](https://arxiv.org/abs/1711.11585) Pix2PixHD
- [Park et al. (2019). Semantic Image Synthesis with Spatially-Adaptive Normalization](https://arxiv.org/abs/1903.07291) اسپید / گاوگان
- [Miyato & Koyama (2018). cGANs with Projection Discriminator](https://arxiv.org/abs/1802.05637) پروژکتور D。
