# StyleGAN

> بیشتر تولید کنندگان می کنند$z$هم زمان به هر طبقه وارد شد$z$映射到中间表示 $w$، بعد از اين از طريق AdaIN در هر سطح تصميم داخل مي شه$w$ این تغییر فضای پنهان را باز کرد و باعث شد که چهره های واقعی در طول هفت سال یک مشکل حل شده باشد

**类型：**ساخت و ساز
**语言：**پایتون، تایپ اسکریپت
**前置要求：**مرحله 8 · 03 (GAN ها) ، مرحله 4 · 08 (نورمال سازی) ، مرحله 3 · 07 (CNNs)
**时间：**45 دقیقه

## 问题

DCGAN  از طریق یکپارچه تحويلات انتقال داده خواهد شد $z$映射成一张图像── سوال اینه:$z$همه چیز را کنترل می کنم، از جمله حالت، نور، هویت، پس زمینه، و همه آنها با هم پیچیده هستند.$z$شما نمی توانید از یک مدل از یک شخص، حالت متفاوت درخواست کنید، زیرا این نشان دهنده به این شکل تجزیه نمی شود.

Karras et al. (2019, NVIDIA)  پیشنهاد: توقف$z$直接送入conv لایه ها`4×4×512`تنسور 作为网络输入──学习一个8层 MLP,把 $z \in Z \to w \in W$ از طریق * عادی سازی نمونه ساز (AdaIN) در هر رزولوشن $w$: اول هر نقشه ویژگی های کنو را عادی سازی کنید، سپس استفاده کنید$w$                                                                                                                                                                                                                                                              

نتیجه اینه:$W$برای  سبک سطح بالا姿态、身份) با 细粒度 سبک光照、颜色) دارای محور های بسیار正交 شما می توانید از تصویر A استفاده کنید $w$به عنوان سبک سطح با وضوح پایین، از تصویر B استفاده کنید.$w$به عنوان سبک سطح بالا، به طوری که در میان دو تصویر استایل های تبادل شده است.

## 概念

![StyleGAN: mapping network + AdaIN + per-layer noise](../assets/stylegan.svg)

**Mapping network。** $f: Z \to W$، يک 8 طبقه MLP$Z = \mathcal{N}(0, I)^{512}$$W$به جای اینکه مجبور به گاسین شود، به شکل داده های مناسب یاد می گیرد.

**Synthesis network。**از یک مقدار معمول یاد گرفته شده`4×4×512`开始── هر بلوک تصميم:`upsample → conv → AdaIN(w_i) → noise → conv → AdaIN(w_i) → noise`△分辨率翻倍: 4, 8, 16, 32, 64, 128, 256, 512, 1024

**AdaIN。**

```math
\mathop{\mathrm{AdaIN}}(x, y) = y_{\text{scale}} \cdot \frac{x - \mathop{\mathrm{mean}}(x)}{\mathop{\mathrm{std}}(x)} + y_{\text{bias}}
```

در میان آنها$y_{\text{scale}}$و$y_{\text{bias}}$از$w$طرح های affine  به طور معمول بر اساس نقشه ویژگی ها، سپس دوباره به سبک اضافه شده است. Style  در اینجا نشان می دهد که یک مرحله و دو مرحله از نقشه ویژگی ها است.

**逐层 noise。**به هر نقشه ویژگی  اضافه کردن صداهای گاوسی یک راه، و از طریق یادگیری عوامل هر راه را کوچک می کند.

**Truncation trick。**نتیجه گیری 时,采样 $z$,计算 $w = \text{mapping}(z)$، بعدش$w' = \hat{w} + \psi \cdot (w - \hat{w})$، از جمله$\hat{w}$در میانگین تعداد نمونه ها$w$$\psi < 1$استفاده از انواع مختلف از کیفیت استفاده می شود$\psi \approx 0.7$

## StyleGAN 1 → 2 → 3

| 版本 | 年份 | 创新 |
|---------|------|------------|
| StyleGAN | 2019 | Mapping network + AdaIN + noise + progressive growing。 |
| StyleGAN2 | 2020 | Weight demodulation 替代 AdaIN（修复 droplet artifacts）；skip/residual architecture；path-length regularization。 |
| StyleGAN3 | 2021 | Alias-free convolution + equivariant kernels；消除 texture 粘在 pixel grid 上的问题。 |
| StyleGAN-XL | 2022 | Class-conditional, 1024², ImageNet。 |
| R3GAN | 2024 | 以更强的 reg 重新包装；在 FFHQ-1024 上用少 20 倍的 params 缩小与 diffusion 的差距。 |

تا سال 2026، StyleGAN3 هنوز هم در زیر است: a) تولید دقیق عکس در حوزه های تنگ FPS بالا, b) تطبیق چند عکس دامنه, c) تدوین با 100张图像 در مجموعه داده جدید,结 نقشه برداری, c) تدوین بر اساس معکوس, پیدا کردن بازسازی عکس های واقعی$w$، دوباره اينو تدوين کن$w$)― برای زمینه باز، متن به تصویر، ابزار مناسب نیست، پخش فقط همین است.


```figure
gx-stylegan-mapping
```

## ساختش

`code/main.py`实现 یک نسخه 1D از بازی style-GAN lite: یک نقشه برداری MLP، یک عملکرد سنتز، آن را دریافت می شود تا از ویکتور مقدار عادی،并 از $w$派生的尺度/bias 进行调整,还有层次噪声──它通过调整$w$، می تونم به این دست بیارم یا بیشتر$z$拼接进生成器输入方式──

### 步骤 1: شبکه نقشه برداری

```python
def mapping(z, M):
    h = z
    for i in range(num_layers):
        h = leaky_relu(add(matmul(M[f"W{i}"], h), M[f"b{i}"]))
    return h
```

### 步骤 2: عادی سازی نمونه ساز

```python
def adain(x, w_scale, w_bias):
    mu = mean(x)
    sd = std(x)
    x_norm = [(xi - mu) / (sd + 1e-8) for xi in x]
    return [w_scale * xi + w_bias for xi in x_norm]
```

هر نقشه ویژگی های مقیاس و تعصب از طریق پروژکتور خطی از $w$-بگيم .

### 步骤 3: هر لایه صدا

```python
def add_noise(x, sigma, rng):
    return [xi + sigma * rng.gauss(0, 1) for xi in x]
```

هر راه سیگما قابل یادگیری است.

## 陷

- **Droplet artifacts。**StyleGAN 1 در نقشه های ویژگی ها قطره های بلوک شکل ایجاد می کند، زیرا AdaIN ≠ 归零了――StyleGAN 2 وزن از طریق کاهش وزن کنوولسیون برای اصلاح آن
- **Texture sticking。**بافت های StyleGAN 1 و 2 با هماهنگی پیکسل ها، نه هماهنگی اشیاء همراه است.
- **Mode coverage。**قطع کردن`ψ < 0.7`به نظر می رسد تمیز است، اما آن را فقط از یک بسیار تنگ  شکل منطقه نمونه است؛ اگر نیاز به تنوع، استفاده کنید `ψ = 1.0`
- **Inversion 有损。**عکس واقعی رو برگردون$W$معمولا از طریق بهینه سازی یا کدگذاری (e4e, ReStyle, HyperStyle) تکمیل شده است.

## استفاده کن

| 使用场景 | 方法 |
|----------|----------|
| 照片级真实人脸（anime、product、窄领域） | StyleGAN3 FFHQ / custom fine-tune |
| 从照片进行人脸编辑 | e4e inversion + StyleSpace / InterFaceGAN directions |
| Face swap / reenactment | StyleGAN + encoder + blending |
| Avatar pipelines | StyleGAN3 w/ ADA for low-data fine-tune |
| 从少量图像做 domain adaptation | 冻结 mapping network，fine-tune synthesis |
| Multimodal 或 text-conditioned generation | 不要用它，使用 diffusion |

对于答案是                                                                                                                                                                                                                                                            

## تحویلش بده

保存 `outputs/skill-stylegan-inversion.md`◊ مهارت 接收一张真实照片并输出: reversion method (استایل باز / ReStyle / HyperStyle) 、预期 پنهان از دست دادن 、 ویرایش بودجه ٬$W$در میان رفت و آمد (در میان رفت و آمد) ، و همچنین لیست مشخصه های ویرایش موثر (در میان رفت و آمد)

## تمرین

1. **简单。**.`adain_on=True`و`adain_on=False`运行 `code/main.py`◊ مقایسه با خرده ثابت با خرده تحرک
2. **中等。**实现 تنظیم آمیز کردن: برای یک دسته آموزش، محاسبه $w_a$$w_b$, و در نیمه اول ترکیب استفاده$w_a$, آخرين بخش کاربرد$w_b$❖ decoder 是否学到了 سبک های خلوت شده؟
3. **困难。**取一个预训的StyleGAN3FFHQ模型(ffhq-1024.pkl) ――通过在带标签样本上训练SVM,找到控制 微笑 的 $w$جهت: گزارش در هویت漂移前 می تواند به پیشرفت بیشتری منجر شود.

## 关键术语

| 术语 | 人们怎么说 | 它实际意味着什么 |
|------|-----------------|-----------------------|
| Mapping network | “那个 MLP” | $f: Z \to W$，8 层，把 latent geometry 与数据统计解耦。 |
| W space | “Style space” | Mapping network 的输出；大致 disentangled。 |
| AdaIN | “Adaptive instance norm” | Normalize feature map，然后由 $w$-projection 做 scale + shift。 |
| Truncation trick | “Psi” | $w = \text{mean} + \psi \cdot (w - \text{mean})$，$\psi<1$ 用多样性换质量。 |
| Path-length regularization | “PL reg” | 惩罚 $w$ 中单位变化导致的图像大幅变化；让 $W$ 更平滑。 |
| Weight demodulation | “StyleGAN2 的修复” | Normalize conv weights 而不是 activations；消除 droplet artifacts。 |
| Alias-free | “StyleGAN3 的技巧” | Windowed sinc filters；消除 texture 粘在 pixel grid 上的问题。 |
| Inversion | “为真实图像找到 w” | Optimize 或 encode $x \to w$，使 $G(w) \approx x$。 |

## توضیحات تولید: چرا StyleGAN در سال 2026 هنوز می تواند به طور آنلاین

4090 StyleGAN3 能在10 ms内生成一张 10242 FFHQ 人脸:`num_steps = 1`، بدون کد VAE، بدون گذرگاه توجه متقاطع. با استفاده از اصطلاحات تولید، این تاخیر پایین هر تولید کننده تصویر است.**300× 差距**, برای محصولات حوزه های تنگ ((خدمات آواتار]], خطوط لوله اسناد شناسايي]], تولید چهره های سهام) ، این در TCO 上胜出

دو تا نتیجه:

- **没有 scheduler，没有 batcher。**به عنوان هدف اشغال کردن ساخت دسته ثابت بهترین است.
- **Truncation `ψ` 是安全旋钮。** `ψ < 0.7`از شبکه نقشه برداری                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          `ψ`، برای کاربران برتر  بهبود آن.

## 延伸阅读

- [Karras et al. (2019). A Style-Based Generator Architecture for GANs](https://arxiv.org/abs/1812.04948) StyleGAN
- [Karras et al. (2020). Analyzing and Improving the Image Quality of StyleGAN](https://arxiv.org/abs/1912.04958) StyleGAN2。
- [Karras et al. (2021). Alias-Free Generative Adversarial Networks](https://arxiv.org/abs/2106.12423) StyleGAN3。
- [Tov et al. (2021). Designing an Encoder for StyleGAN Image Manipulation](https://arxiv.org/abs/2102.02766) معکوس شدن e4e
- [Sauer et al. (2022). StyleGAN-XL: Scaling StyleGAN to Large Diverse Datasets](https://arxiv.org/abs/2202.00273) StyleGAN-XL
- [Huang et al. (2024). R3GAN: The GAN is dead; long live the GAN!](https://arxiv.org/abs/2501.05441) 现代最小化 GAN دستور
