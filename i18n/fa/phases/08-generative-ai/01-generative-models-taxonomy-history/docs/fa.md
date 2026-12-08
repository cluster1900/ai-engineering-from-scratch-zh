# مدل های نسلآور  分类法与历史

> هر مدل تصویری، مدل متن، مدل ویدیو و مدل سه بعدی به یکی از پنج دسته تعلق دارد.

**类型:**学习
**语言:**پایتون، تایپ اسکریپت
**先修要求:**مرحله 2 (مبانی ML) ، مرحله 3 (مرکز یادگیری عمیق) ، مرحله 7 · 14 (ترانسفارمر)
**时间:**45 دقیقه

## 问题

مدل تولیدی یک کار انجام میده: از یک توزیع ناشناخته مشخص میشه$p_{\text{data}}(x)$نمونه های تمرینی که از آن ها گرفته شده، به نظر می رسد که از نمونه های جدید با همان توزیع آمده اند.

مشکل اینه که$p_{\text{data}}$در فضای دارای میلیون ها ابعاد وجود دارد (۵۱۲×۵۱۲ تصویر RGB حدود ۷۸۶ هزار ابعاد) نمونه ای در داخل این فضا وجود دارد که دارای یک کثیرالتهای بسیار نازک است و شما ممکن است تنها ۱۰ میلیون نمونه داشته باشید.

در 12 سال گذشته پنج خانواده زنده مانده اند. درک هر خانواده ای که در تلاش است به شما می گوید که چرا در برخی از وظایف موفق شده و در برخی دیگر سقوط می کند.

## 概念

![Generative models 的五个家族 — 按它们建模的对象分类](../assets/taxonomy.svg)

**1. Explicit density, tractable。**.$\log p(x)$写成一个你真的能计算的求和──نموذج های خودکشی (PixelCNN، WaveNet، GPT) خواهد بود $p(x) = \prod_i p(x_i \mid x_{<i})$因式分解── عادی سازی جریان (RealNVP, Glow)$p(x)$构建一个简单基础 分布的可逆变换――优点:精确概率,干净的训练 Loss――缺点:自主退行 推理是顺序的(长序列会慢),流动 需要可逆架构(架构限制很强)。

**2. Explicit density, approximate。**از زیر تعریف$\log p(x)$(ELBO)并优化这个界限──VAEs (Kingma 2013) 使用带变化后的编码-decoder──Diffusion models (DDPM, Ho 2020) 训练一个指标,它隐式优化加权 ELBO──Diffusion 是 2026 年图像、视频和 3D 的主导脊柱──

**3. Implicit density。** کاملا از تراکم عبور کرد؛ یاد گرفتن یک ژنراتور نمونه تولید$G(z)$و همچنین یک قضاوت واقعی و نادرست$D(x)$GANs (Goodfellow 2014) ・推理很快(一次进步通过), اما روند آموزش به نام زمین بی ثبات بود٬ حتی در سال 2026، StyleGAN 1/2/3 در زمینه عکاسی ثابت ((人脸、卧室) همچنان در حال پیشرفت است٬

**4. Score-based / continuous-time。**直接学习 log-density 的 درجه بندی $\nabla_x \log p(x)$(نمره) ・Song & Ermon (2019) نشان می دهد مطابقت نمره 将 انتشار 推广为一个SDE──Flow match (Lipman 2023) 是 2024-2026 سال热点:无需模拟的训练、更直的路径、比 DDPM 快 4-10 倍的采样──Stable Diffusion 3、Flux、AudioCraft 2 都使用流量匹配──

**5. 基于 Token 的离散 codes 上的 autoregressive。**استفاده از VQ-VAE یا مقدار دهنده باقیمانده خواهد بود که داده ها را به یک بخش کوتاه تر از توکن های جدا شده فشرده کند، سپس از ترانسفارمر برای تسلسل توکن استفاده کنید.

## 简史

| 年份 | 模型 | 为什么重要 |
|------|-------|-----------------|
| 2013 | VAE (Kingma) | 第一个拥有可用训练 Loss 的 deep generative model。 |
| 2014 | GAN (Goodfellow) | Implicit density，没有 likelihood，却能产生惊人锐利的样本。 |
| 2015 | DRAW, PixelCNN | 顺序图像生成。 |
| 2017 | Glow, RealNVP | 可逆 flows；通过 depth 获得精确 likelihood。 |
| 2017 | Progressive GAN | 第一个 megapixel 人脸。 |
| 2019 | StyleGAN / StyleGAN2 | 在人脸这个单一领域中，photorealistic faces 依然很难被击败。 |
| 2020 | DDPM (Ho) | Diffusion 变得实用。 |
| 2021 | CLIP, DALL-E 1, VQGAN | Text-to-image 进入主流。 |
| 2022 | Imagen, Stable Diffusion 1, DALL-E 2 | Latent diffusion + text conditioning = 商品化。 |
| 2022 | ControlNet, LoRA | 对 pretrained diffusion 进行精细控制。 |
| 2023 | SDXL, Midjourney v5, Flow matching | 规模 + 更好的训练动态。 |
| 2024 | Sora, Stable Diffusion 3, Flux.1 | Video diffusion；flow matching 胜出。 |
| 2025 | Veo 2, Kling 1.5, Runway Gen-3, Nano Banana | 生产级视频。 |
| 2026 | Consistency + Rectified Flow | 从 diffusion backbones 进行一步采样。 |

## 五问分诊

وقتی یک مقاله جدید مدل تولید کننده در نظر گرفته می شود، قبل از اینکه به این پنج سوال پاسخ دهید.

1. **建模的是什么？**پکسل ها، لانت ها، توکن های جدا شدن، گاسیان های سه بعدی، میش ها، شکل های موج؟
2. **Density 是 explicit 还是 implicit？**آیا نوشته شده؟$\log p(x)$؟
3. **Sampling：one-shot 还是 iterative？**تکرار به معنای تدریج آهسته تر است؛ یک گلوله معمولا به معنای خصومت یا نشت شده است.
4. **Conditioning：unconditional、class、text、image、pose？**این تصمیم تلفات و ساخت و ساز رو گرفت
5. **Evaluation：FID、CLIP score、IS、human preference、task accuracy？**هرکدوم از آنها دارای حالت شکست شناخته شده هستند (درسی 14)

در هر درس این مرحله، شما به این پنج سوال پاسخ می دهید.


```figure
autoencoder-bottleneck
```

## ساختش

کد این کلاس یک کادای سبک است: با استفاده از سه روش بازی: (چراغ هسته ای، جداسازی هیستogram و همچنین نزدیک ترین نمونه ژنراتور GAN) از نمونه مناسب یک مخلوط 1-D از Gaussians، بنابراین شما می توانید در یک سوال می تواند چاپ در یک صفحه ببینید صریح و تضمینی تفاوت تراکم.

运行 `code/main.py`✿ از يک مخلوط دو قله گاسيان ميخوره و 2000 نمونه ميخوره و بعدش مي پرينته:

```
explicit density (histogram): p(x in [-0.5, 0.5]) ≈ 0.38
approximate density (KDE):     p(x in [-0.5, 0.5]) ≈ 0.41
implicit (nearest-sample gen): 20 new samples printed, no p(x)
```

توجه: دو تا اجازه می دهند تا شما بپرسید: آیا این نقطه امکان پذیر است؟

## استفاده کن

سال 2026، کدام خانواده برای کدام ماموریت مناسب است؟

| 任务 | 最佳家族 | 原因 |
|------|-------------|-----|
| Photoreal faces，窄领域 | StyleGAN 2/3 | 仍然最锐利，推理最快。 |
| 通用 text-to-image | Latent diffusion + flow matching | SD3, Flux.1, DALL-E 3。 |
| 快速 text-to-image | Rectified flow + distillation | SDXL-Turbo, SD3-Turbo, LCM。 |
| Text-to-video | Diffusion Transformer + flow matching | Sora, Veo 2, Kling。 |
| Speech + music | Token-based AR (AudioLM, VALL-E, MusicGen) 或 flow matching (AudioCraft 2) | 离散 tokens 扩展成本低。 |
| 3D scenes | Gaussian Splatting fit, diffusion prior | 3D-GS 用于重建，diffusion 用于 novel-view。 |
| Density estimation（不采样） | Flows | 唯一拥有精确 $\log p(x)$ 的家族。 |
| Simulation / physics | Flow matching, score SDE | 直线路径，平滑 Vector fields。 |

## تحویلش بده

保存为 `outputs/skill-model-chooser.md`

این مهارت  دریافت یک وظیفه توصیف并输出:(1) برای استفاده از کدام خانواده،(2) سه گزینه باز و سه گزینه میزبانی شده  排列列列表,(3) شما باید توجه کنید به احتمال ناکامی حالت، و (4) 计算/ زمان بودجه.

## تمرین

1. **Easy。**برای پنج محصول زیر، شناسایی خانواده و ستون فقرات: چتگپت تصویر٬Midjourney v7٬Sora٬Runway Gen-3٬ElevenLabs٬ گواهی باید از گزارش های عمومی فناوری باشد٬
2. **Medium。**شما فردا باید مطالعه کنید مقاله ادعا می کند که از انتشار 快 100 倍 استفاده می شود.
3. **Hard。**选择一个你关心的领域 (例如蛋白质结构,CAD,分子轨迹) ◦ برای این زمینه مدل SOTA فعلی پاسخ به پنج سوال را انتخاب کنید,并勾勒一个更好的模型会改变什么──

## 关键术语

| 术语 | 人们怎么说 | 它实际是什么意思 |
|------|-----------------|-----------------------|
| Generative model | “它会生成新东西” | 学习 $p_{\text{data}}(x)$ 的 sampler，可选地暴露 $\log p(x)$。 |
| Explicit density | “你可以计算它” | 模型提供 closed-form 或 tractable 的 $\log p(x)$。 |
| Implicit density | “GAN-style” | 只有 sampler——无法计算给定点的 $p(x)$。 |
| ELBO | “Evidence lower bound” | $\log p(x)$ 的一个 tractable 下界；VAEs 和 diffusion 会优化它。 |
| Score | “log-density 的 Gradient” | $\nabla_x \log p(x)$；diffusion 和 SDE models 学习这个 field。 |
| Manifold hypothesis | “数据存在于一个表面上” | 高维数据集中在低维 manifold 上；这就是 dimensionality reduction 有效的原因。 |
| Autoregressive | “预测下一个片段” | 将 joint 因式分解为 conditionals 的乘积。 |
| Latent | “压缩 code” | 一种低维表示，decoder 可以从中重建输入。 |

## 生产备注: پنج خانواده، پنج گونه شکل

هر خانواده تا نقشه برداری به سرورهای مختلف استدلالی 成本曲线―― تولید-استدلالی 文献将 LLM 推理框定为预填 +解码;同样分解也适用于这里:

- **Autoregressive（类别 1 和 5）。**顺序 decode 主导延迟;KV-کاش٬ دسته بندی مداوم و رمزگذاری حدس زدنی می تواند مستقیماً اعمال شود٬
- **VAE / diffusion / flow-matching（类别 2 和 4）。**در اینجا هیچ رمزگذاری LLM نیست.`num_steps × step_cost`و`step_cost`در حال حاضر در یک تراکنش کامل در حال انجام است.
- **GAN（类别 3）。**یک بار به جلو گذراندن. هیچ برنامه ای، هیچ KV-کیش.

وقتی در خلاصه مقاله ای از انتشار سریعتر می بینید، آن را به مراحل کمتر ترجمه کنید × هزینه های مشابهی × هزینه های مشابهی × هزینه های ارزان تر.

## 延伸阅读

- [Goodfellow et al. (2014). Generative Adversarial Nets](https://arxiv.org/abs/1406.2661) GAN 论文。
- [Kingma & Welling (2013). Auto-Encoding Variational Bayes](https://arxiv.org/abs/1312.6114) VAE 论文。
- [Ho, Jain, Abbeel (2020). Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239) DDPM 论文。
- [Song et al. (2021). Score-Based Generative Modeling through SDEs](https://arxiv.org/abs/2011.13456) 作为 SDE انتشار
- [Lipman et al. (2023). Flow Matching for Generative Modeling](https://arxiv.org/abs/2210.02747) جریان مطابقت 论文。
- [Esser et al. (2024). Scaling Rectified Flow Transformers for High-Resolution Image Synthesis](https://arxiv.org/abs/2403.03206) انتشار ثابت 3。
