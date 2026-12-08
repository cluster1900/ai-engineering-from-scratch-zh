# خودکار کدرها و خودکار کدرها (VAE)

> معمولا Autoencoder پیش فشار دوباره ساخت. یاد می آید. یاد می کند. تولید نمی کند. اضافه کردن یک تکنیک.$z = \mu + \sigma \cdot \epsilon$در این زمینه، هر مدل انتشار خفیه و جریان سازنده ای که در سال 2026 استفاده می کنید، یک VAE در انتهای ورودی وجود دارد.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 3 · 02 (Backprop), Phase 3 · 07 (CNNs), Phase 8 · 01 (Taxonomy)
**Time:** ~75 分钟

## مشکل

یک عدد MNIST 784 پیکسل را به 16 عدد کد فشرده کنید و سپس دوباره آن را بسازید. یک Autoencoder معمولی در بازسازی MSE به خوبی کار می کند، اما فضای کد یک دسته از آشفتگی های نامساوی است. هر وقت در فضای کد یک نقطه را انتخاب کنید، آن را رمزگذاری کنید، شما صدای آن را دریافت می کنید.

شما واقعا می خواهید: ((a) فضای کد یک توزیع خالص، ساده، قابل استفاده از نمونه است، مانند Gaussian ایزوترپیک$\mathcal{N}(0, I)$,(ب) رمزگذاری هر نمونه ای می تواند یک رقم منطقی را تولید کند,(ج) رمزگذاری و رمزگذاری هنوز هم می تواند بسیار خوب فشرده شود.

Kingma's 2013 VAE 通过让编码 输出一个 * توزیع * $q(z \mid x) = \mathcal{N}(\mu(x), \sigma(x)^2)$براي حل اين مشکل، با مجازات KL اين توزیع رو به جلو ببر$\mathcal{N}(0, I)$، بعدش در حال رمزگشایی$q(z \mid x)$نمونه$z$ در نتیجه ، کدرها گم شده، نمونه $z \sim \mathcal{N}(0, I)$،کد زدایی و مجازات KL 正是 مکانیسم ساختاری فضای کد را مجبور می کند

در سال 2026، VAE 很少单独交付  در کیفیت تصویر اولیه آنها قبلاً منتشر شده اند 超越  اما آنها اولین کدگر هر مدل انتشار غش هستند 

## مفهوم

![Autoencoder vs VAE: the reparameterization trick](../assets/vae.svg)

**Autoencoder.** $z = \text{encoder}(x)$،$\hat{x} = \text{decoder}(z)$، از دست دادن = $\lVert x - \hat{x} \rVert^2$✿ فضای کد 无结构✿

**VAE encoder.**输出 دو متری:$\mu(x)$و$\log \sigma^2(x)$ آنها تعریف شده اند $q(z \mid x) = \mathcal{N}(\mu, \mathop{\mathrm{diag}}(\sigma^2))$

**Reparameterization trick.**از$q(z \mid x)$نمونه ای غیر قابل قبول$z = \mu + \sigma \cdot \epsilon$، از جمله$\epsilon \sim \mathcal{N}(0, I)$حالا$z$آره$(\mu, \sigma)$اضافه کردن غیردسترکتی غیر پارامتر صدا  گرادیان می تواند جریان `μ`و$\sigma$

**Loss.**شواهد بند پایین (ELBO) ، دو项:

```math
\begin{aligned}
\text{loss} &= \text{重建误差} + \beta \cdot \mathrm{KL}[q(z \mid x) \,\Vert\, \mathcal{N}(0, I)] \\
&= \lVert x - \hat{x} \rVert^2 + \beta \cdot \sum_i \frac{\sigma_i^2 + \mu_i^2 - \log \sigma_i^2 - 1}{2}
\end{aligned}
```

بازسازی$\hat{x}$推向 $x$✿ ✿$q(z \mid x)$推向前──它们相互权衡──小 $\beta$($<1$) = نمونه های بیشتر، فضای کد 不那么 گاوسین。大$\beta$($>1$) = 更干净的代码空间,更模糊的样本──β-VAE(Higgins 2017) این旋 را به نام آورد,并开启了解散研究──

**Sampling.**انفرنس 时:抽取 $z \sim \mathcal{N}(0, I)$،به جلو از طریق دیکوتر٬ یکبار به جلو عبور  不像 انتشار 那样需要反复采样٬


```figure
vae-latent-grid
```

## آن را بسازید

`code/main.py`实现 یک VAE کوچک بدون استفاده از numpy یا مشعل 输入 از ترکیب دو عنصر گاوسی در 8-D است 抽取 از 8 بعدی داده های مصنوعی 编码和解码 都是单隐层 MLP 实现 tanh فعال سازی 前传、损失,以及手写后传――不是生产  是教学。

### مرحله اول: کدگر جلو

```python
def encode(x, enc):
    h = tanh(add(matmul(enc["W1"], x), enc["b1"]))
    mu = add(matmul(enc["W_mu"], h), enc["b_mu"])
    log_sigma2 = add(matmul(enc["W_sig"], h), enc["b_sig"])
    return mu, log_sigma2
```

استفاده کنید$\log \sigma^2$نه$\sigma$، به این ترتیب تولید شبکه غیرقابل تحمیل است$\sigma \approx 0$时梯会消失)

### مرحله دوم: دوباره اندازه گیری و رمزگذاری

```python
def reparameterize(mu, log_sigma2, rng):
    eps = [rng.gauss(0, 1) for _ in mu]
    sigma = [math.exp(0.5 * lv) for lv in log_sigma2]
    return [m + s * e for m, s, e in zip(mu, sigma, eps)]

def decode(z, dec):
    h = tanh(add(matmul(dec["W1"], z), dec["b1"]))
    return add(matmul(dec["W_out"], h), dec["b_out"])
```

### مرحله سوم: ELBO

```python
def elbo(x, x_hat, mu, log_sigma2, beta=1.0):
    recon = sum((a - b) ** 2 for a, b in zip(x, x_hat))
    kl = 0.5 * sum(math.exp(lv) + m * m - lv - 1 for m, lv in zip(mu, log_sigma2))
    return recon + beta * kl, recon, kl
```

精确的闭式KL,因为两个分布都是高斯的──不要数值积分──2026年仍然有人交付带蒙特卡洛KL估算的代码  无理由地慢3x──

### مرحله 4: تولید

```python
def sample(dec, z_dim, rng):
    z = [rng.gauss(0, 1) for _ in range(z_dim)]
    return decode(z, dec)
```

این مدل تولید کننده است.

## دام ها

- **Posterior collapse.**اصطلاح KL 过于激进地驱动 $q(z \mid x) \to \mathcal{N}(0, I)$، منجر شد$z$درباره ی$x$                                                                                                                                                                                                                                                              $\beta=0$شروع، به تدریج به 1) ٬ بایت های آزاد، یا در ابعاد غیر فعال بالا به KL
- **Blurry samples.**احتمال گاوسیان در مورد بازسازی MSE، به معنای L2 است باایز-افزونی است. معنی: یک گروه از ارقام منطقی است. معنی یک عدد مبهم است.
- **β too large, too early.**见 عقب سقوط$\beta \approx 0.01$شروع شد و به سرعت شروع شد.
- **Latent dim too small.**16-D  برای MNIST،256-D  برای ImageNet 2562,2048-D  برای ImageNet 10242 ٬ VAE انتشار پایدار خواهد بود 512 × 512 × 3                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    

## ازش استفاده کن

2026 دسته VAE:

| Situation | Pick |
|-----------|------|
| Image-latent encoder for diffusion | Stable Diffusion VAE (`sd-vae-ft-ema`) or Flux VAE |
| Audio-latent encoder | Encodec (Meta), SoundStream, or DAC (Descript) |
| Video latents | Sora's spatiotemporal patches, Latte VAE, WAN VAE |
| Disentangled representation learning | β-VAE, FactorVAE, TCVAE |
| Discrete latents (for transformer modelling) | VQ-VAE, RVQ (ResidualVQ) |
| Continuous latents for generation | Plain VAE, then condition a flow/diffusion model in that latent space |

مدل انتشار خفیه یک مدل انتشار است که در میان یک مدل انتشار قرار دارد، واقع در کدر و کدر میان دارد.

## -باده

保存 `outputs/skill-vae-trainer.md`

مهارت 接收:پروفایل مجموعه داده ها + هدف غش-dim + استفاده در جریان پایین (استفاده مجدد، نمونه گیری یا ورودی انتشار غش) ،并输出:انتخاب معماری (صفحه / β/VQ/RVQ)$q(z \mid x)$و$\mathcal{N}(0, I)$فاصله بین فرشه)

## تمرینات

1. **Easy.**.`code/main.py`در وسط$\beta$改为 `0.01``0.1``1.0``5.0`✿记录最终 بازسازی MSE 和 KL✿ برای داده های مصنوعی شما، کدام ✿$\beta$بهترين پارتو؟
2. **Medium.**استفاده از احتمال برنولی (باختن کراس انترپی) جایگزین احتمال گوسسی دیکودر (باختن گوسسی) در نسخه دوگانه داده های مصنوعی مشابه
3. **Hard.**.`code/main.py`扩展成一个小型VQ-VAE:用 K=32 ادغام 代码簿 中的近邻查找 替换连续 $z$❖ مقایسه بازسازی MSE,并 گزارش تعداد ورودی های کد بوک مورد استفاده قرار می گیرد

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Autoencoder | Encode-decode network | $x \to z \to \hat{x}$，学习 MSE。不是 generative。 |
| VAE | 带 sampler 的 AE | Encoder 输出一个 distribution，KL penalty 塑造 code space。 |
| ELBO | Evidence lower bound | $\log p(x) \ge \text{recon} - \mathrm{KL}[q(z \mid x) \Vert p(z)]$；当 $q = p(z \mid x)$ 时 tight。 |
| Reparameterization | $z = \mu + \sigma \cdot \epsilon$ | 将 stochastic node 重写为 deterministic + pure noise。使 sampling 可参与 backprop。 |
| Prior | $p(z)$ | latent 的目标 distribution，通常是 $\mathcal{N}(0, I)$。 |
| Posterior collapse | “KL term wins” | Encoder 忽略 $x$，输出 prior；decoder 必须 hallucinate。 |
| β-VAE | 可调 KL weight | $\text{loss} = \text{recon} + \beta \cdot \mathrm{KL}$。更高 $\beta$ = 更 disentangled 但更模糊。 |
| VQ-VAE | Discrete latent | 用 nearest codebook vector 替换 continuous $z$；支持 transformer modelling。 |

## 生产提示:VAE است پخش سرور در میان گرمترین مسیر

در لوله ی Stable Diffusion / Flux / SD3 در،VAE هر درخواست خواهد شد به دو بار调用  یک بار برای کدگذاری استفاده می شود (اگر انجام شود) ، یک بار برای کدگذاری استفاده می شود. در 10242 时، decoder pass 往往是整条 لوله 中单个最大的激活 حافظه اوج,因为它把`128×128×16`نماد بالا`1024×1024×3`◊ دو نتیجه واقعی:

- **对 decode 做 slicing 或 tiling。** `diffusers`暴露 `pipe.vae.enable_slicing()`و`pipe.vae.enable_tiling()`✿ تيلنگ 用少量 نخبگان خياطي 换取 $O(\text{tile}^2)$حافظه، نه$O(H \cdot W)$◊ برای GPU های مصرف کننده ◊
- **bf16 decoder，最终 resize 使用 fp32 numerics。**SD 1.x VAE از fp32  منتشر شده و در 10242+ به fp16 时会 * خاموش تولید NaNs*。SDXL 提供 `madebyollin/sdxl-vae-fp16-fix` 总是优先 استفاده از فرکانس ثابت fp16، یا استفاده از bf16。

## خواندن بیشتر

- [Kingma & Welling (2013). Auto-Encoding Variational Bayes](https://arxiv.org/abs/1312.6114) کاغذ VAE
- [Higgins et al. (2017). β-VAE: Learning Basic Visual Concepts with a Constrained Variational Framework](https://openreview.net/forum?id=Sy2fzU9gl) β-VAE جدا شده
- [van den Oord et al. (2017). Neural Discrete Representation Learning](https://arxiv.org/abs/1711.00937) VQ-VAE。
- [Vahdat & Kautz (2021). NVAE: A Deep Hierarchical Variational Autoencoder](https://arxiv.org/abs/2007.03898) تصویر پیشرفته VAE。
- [Rombach et al. (2022). High-Resolution Image Synthesis with Latent Diffusion Models](https://arxiv.org/abs/2112.10752) انتشار پایدار؛VAE به عنوان کدر
- [Défossez et al. (2022). High Fidelity Neural Audio Compression](https://arxiv.org/abs/2210.13438) Encodec، استاندارد صدا VAE
