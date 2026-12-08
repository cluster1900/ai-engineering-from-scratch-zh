# نسل تصویر  GAN

> GAN یک شبکه عصبی است که بین دو شبکه عصبی است. یکی مسئول نقاشی و دیگری مسئول قضاوت. آنها با هم بهتر می شوند تا نتیجه نقاشی توسط یک قضاوت کننده فریب داده شود.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 03 (CNNs), Phase 3 Lesson 06 (Optimizers), Phase 3 Lesson 07 (Regularization)
**Time:** ~75 分钟

## هدف یادگیری
- توضیح حداقل بین ژنراتور و تبعیضگر و چرا تعادل در برابر$p_{\text{model}} = p_{\text{data}}$
- در PyTorch DCGAN را اجرا کنید و در عرض 60 خط آن را به تولید تصاویر 32x32 ترکیب کنید
- استفاده三种标准技巧稳定 GAN 训练: ضایعات غیرشبعه٬ استاندارد طیف٬TTUR (قاعده دو بار
- 读取训练曲线,区分健康收与模式 سقوط、استنقلاب、تفرق کننده-انتخابات-کاملا

## 问题
طبقه بندی شبکه کلیسا تصویر را به برچسب ها نقشه برداری می کند. نسل به این مسئله بازنگری کرده است: نمونه به نظر می رسد مانند تصویر جدید از توزیع یکسان است. اینجا نمی توان با استفاده از تفاوت در مقایسه با  درست محصول؛ تنها یک توزیع شما می خواهید شبیه سازی کنید.

标准 Loss Function ((MSE、クロس-انترپی) نمی تواند اندازه گیری کند که آیا این نمونه از توزیع واقعی است یا نه. حداقل سازی به طور متوسط به طور متوسط به طور متوسط به نتیجه می رسد، نه به عنوان یک نمونه واقعی.

GANs (Goodfellow و همکاران، 2014) این چارچوب را تعریف کردند. تا سال 2018، StyleGAN 已能生成与照片难以区分的1024x1024 人脸. بعد از این مدل های انتشار در کیفیت و قابل کنترل بودن بر روی حجم غالب هستند، اما اجازه دهید انتشار 成为实际的 هر تکنیک normalisation 选择、空隙、 ویژگی های از دست دادن  اولین مورد در GANs است.

## 概念
### دو شبکه

```mermaid
flowchart LR
    Z["z ~ N(0, I)<br/>noise"] --> G["Generator<br/>transposed convs"]
    G --> FAKE["Fake image"]
    REAL["Real image"] --> D["Discriminator<br/>conv classifier"]
    FAKE --> D
    D --> OUT["P(real)"]

    style G fill:#dbeafe,stroke:#2563eb
    style D fill:#fef3c7,stroke:#d97706
    style OUT fill:#dcfce7,stroke:#16a34a
```

**generator**G 接收一个噪声 `z`و یک تصویر بیرون آورد**discriminator**D 接收一张图像并输出单个标量: احتمال این图像为真实的.

### بازی

G 希望 D 犯错――D 希望自己判断正确――形式化地说:

```math
\min_G \max_D \; \mathbb{E}_x[\log D(x)] + \mathbb{E}_z[\log(1 - D(G(z)))]
```

از راست به چپ مطالعه:D دارم در حال حداکثر کردنش هستم`log D(real)`) و جعلی`log (1 - D(fake))`) دقت روی تصویر. G در حال حداقل کردن D در ساخت بالا دقت  آن را می خواهد `D(G(z))`خیلی بالا

رفيق خوب ثابت کرد که حداقل وجود يک تعادل کامل در بين اين ها وجود داره`p_G = p_data`,D در تمام موقعیت ها 0.5 تولید می کند و توزیع و شکاف واقعی بین توزیع جینسن-شانون را به صفر می رساند. مشکل این است که چگونه به آنجا برسیم.

### خسارت غیر تشباع

شکل بالا در مقدار ارقام نامطمئن است.`D(G(z))`به هر جعلي که نزديک صفر هست، پس`log(1 - D(G(z)))`به خاطر غیّر شدن G٬٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر شدن G٬ غیّر

```math
\begin{aligned}
L_D &= -\mathbb{E}_x[\log D(x)] - \mathbb{E}_z[\log(1 - D(G(z)))] \\
L_G &= -\mathbb{E}_z[\log D(G(z))] \qquad \text{（非饱和）}
\end{aligned}
```

حالا حالا`D(G(z))`接近零时,G 的损失 很大,Gradient 也有信息量──每个现代GAN 都使用这个变体进行训练──

### قوانین معماری DCGAN

Radford、Metz、Chintala (2015) خواهد بود که تجربیات شکست خورده به پنج قاعده تبدیل شود، که آموزش GAN را بیشتر پایدار کند:

1. استفاده از کنوانس های قدم به قدم  جایگزین جمع کردن 
2. در ژنراتور و تبعیض کننده در همه استفاده از دسته استاندارد، اما G از خارج و D از واردات را خارج کنید.
3. در ساختار عمیق تر، لایه های کاملاً متصل را حذف کنید.
4. G 在除输出层外所有层使用 ReLU(输出层用 tanh,将输出限制在 [-1, 1])。
5. D 在所有层使用LeakyReLU(negative_slope=0.2)。

هر گونه GAN مدرن مبتنی بر کنو (StyleGAN、BigGAN、GigaGAN) هنوز هم از این قوانین به وجود آمده و بخشی از آن را جایگزین کرده است.

### حالت شکست  و ویژگی های آن

```mermaid
flowchart LR
    M1["Mode collapse<br/>G produces a narrow<br/>set of outputs"] --> S1["D loss low,<br/>G loss oscillating,<br/>sample variety drops"]
    M2["Vanishing gradients<br/>D wins completely"] --> S2["D accuracy ~100%,<br/>G loss huge and static"]
    M3["Oscillation<br/>G and D keep trading<br/>wins forever"] --> S3["Both losses swing<br/>wildly with no downward trend"]

    style M1 fill:#fecaca,stroke:#dc2626
    style M2 fill:#fecaca,stroke:#dc2626
    style M3 fill:#fecaca,stroke:#dc2626
```

- **Mode collapse**:G 找到一张能骗过D 的图像,然后只生成它──修复:加入迷你批次歧视、光谱规范,或标签条件──
- **Discriminator wins**:D 变强太快,G 的 درجه 消失──修复:减小 D、降低 D یادگیری نرخ,或对真实标签 应用标签滑滑──
- **Oscillation**دو شبکه به طور مداوم به یکدیگر دست می دهند، اما از تعادل نزدیک نمی شوند.

### ارزیابی

خب، اينها هيچ حقيقتي ندارن، پس چطور مي دوني که دارن کار ميکنن؟

- **Sample inspection** هر دوره  پایان زمانی مستقیما به 64 نمونه نگاه کنید.
- **FID (Fréchet Inception Distance)** واقعی مجموعه و تولید مجموعه از توزیع ویژگی های Inception-v3  فاصله میان¬¬越低越好¬社区标准¬
- **Inception Score**旧,也更脆弱; اولویت استفاده از FID。
- **Precision/Recall for generative models**分别衡量质量 (در حال دقیق بودن) و پوشش (در حال بازتاب)  یادآوری (در حال دقیق بودن) 

برای انجام آزمایشات کوچک، نمونه کافی است.


```figure
cv-gan-image
```

## ساختش
### مرحله 1: ژنراتور

یک ژنراتور کوچک DCGAN، 64 维 صدا را دریافت می کند و یک张 32x32 图像 تولید می کند.

```python
import torch
import torch.nn as nn

class Generator(nn.Module):
    def __init__(self, z_dim=64, img_channels=3, feat=64):
        super().__init__()
        self.net = nn.Sequential(
            nn.ConvTranspose2d(z_dim, feat * 4, kernel_size=4, stride=1, padding=0, bias=False),
            nn.BatchNorm2d(feat * 4),
            nn.ReLU(inplace=True),
            nn.ConvTranspose2d(feat * 4, feat * 2, kernel_size=4, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(feat * 2),
            nn.ReLU(inplace=True),
            nn.ConvTranspose2d(feat * 2, feat, kernel_size=4, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(feat),
            nn.ReLU(inplace=True),
            nn.ConvTranspose2d(feat, img_channels, kernel_size=4, stride=2, padding=1, bias=False),
            nn.Tanh(),
        )

    def forward(self, z):
        return self.net(z.view(z.size(0), -1, 1, 1))
```

چهار تا کنوانسیون نقل شده، هر کدام استفاده می کنند`kernel_size=4, stride=2, padding=1`، تا بتوانند اندازه فضا را دوبرابر کنند. از طریق آن، تولید فعال محدود می شود.

### 步骤 2: تبعیضگر

عکس ژنراتور: "لوی ریلو"

```python
class Discriminator(nn.Module):
    def __init__(self, img_channels=3, feat=64):
        super().__init__()
        self.net = nn.Sequential(
            nn.Conv2d(img_channels, feat, kernel_size=4, stride=2, padding=1),
            nn.LeakyReLU(0.2, inplace=True),
            nn.Conv2d(feat, feat * 2, kernel_size=4, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(feat * 2),
            nn.LeakyReLU(0.2, inplace=True),
            nn.Conv2d(feat * 2, feat * 4, kernel_size=4, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(feat * 4),
            nn.LeakyReLU(0.2, inplace=True),
            nn.Conv2d(feat * 4, 1, kernel_size=4, stride=1, padding=0),
        )

    def forward(self, x):
        return self.net(x).view(-1)
```

آخرین کنوانسیون`4x4`نقشه ویژگی ها 降到 `1x1`◊输出是每张图像一个标量; فقط در طول زمان محاسبه Loss 应用 sigmoid。

### مرحله سوم: مرحله آموزش

交替执行: هر دسته پیشاپدیتشدید یک بار D، دوبارهپدیتشدید یک بار G

```python
import torch.nn.functional as F

def train_step(G, D, real, z, opt_g, opt_d, device):
    real = real.to(device)
    bs = real.size(0)

    # D step
    opt_d.zero_grad()
    d_real = D(real)
    d_fake = D(G(z).detach())
    loss_d = (F.binary_cross_entropy_with_logits(d_real, torch.ones_like(d_real))
              + F.binary_cross_entropy_with_logits(d_fake, torch.zeros_like(d_fake)))
    loss_d.backward()
    opt_d.step()

    # G step
    opt_g.zero_grad()
    d_fake = D(G(z))
    loss_g = F.binary_cross_entropy_with_logits(d_fake, torch.ones_like(d_fake))
    loss_g.backward()
    opt_g.step()

    return loss_d.item(), loss_g.item()
```

مرحله در میان`G(z).detach()`至关重要: 我们不希望在更新 D 时 Gradient 流入 G ⋅ فراموش کنید این نکته یک اشتباه ابتدایی کلاسیک است

### مرحله 4: در شکل های مصنوعی 上运行 کامل چرخه آموزش

```python
from torch.utils.data import DataLoader, TensorDataset
import numpy as np

def synthetic_images(num=2000, size=32, seed=0):
    rng = np.random.default_rng(seed)
    imgs = np.zeros((num, 3, size, size), dtype=np.float32) - 1.0
    for i in range(num):
        r = rng.uniform(6, 12)
        cx, cy = rng.uniform(r, size - r, size=2)
        yy, xx = np.meshgrid(np.arange(size), np.arange(size), indexing="ij")
        mask = (xx - cx) ** 2 + (yy - cy) ** 2 < r ** 2
        color = rng.uniform(-0.5, 1.0, size=3)
        for c in range(3):
            imgs[i, c][mask] = color[c]
    return torch.from_numpy(imgs)

device = "cuda" if torch.cuda.is_available() else "cpu"
data = synthetic_images()
loader = DataLoader(TensorDataset(data), batch_size=64, shuffle=True)

G = Generator(z_dim=64, img_channels=3, feat=32).to(device)
D = Discriminator(img_channels=3, feat=32).to(device)
opt_g = torch.optim.Adam(G.parameters(), lr=2e-4, betas=(0.5, 0.999))
opt_d = torch.optim.Adam(D.parameters(), lr=2e-4, betas=(0.5, 0.999))

for epoch in range(10):
    for (batch,) in loader:
        z = torch.randn(batch.size(0), 64, device=device)
        ld, lg = train_step(G, D, batch, z, opt_g, opt_d, device)
    print(f"epoch {epoch}  D {ld:.3f}  G {lg:.3f}")
```

`Adam(lr=2e-4, betas=(0.5, 0.999))`                                                                                                                                                                                                                                                              

### مرحله 5: نمونه گیری

```python
@torch.no_grad()
def sample(G, n=16, z_dim=64, device="cpu"):
    G.eval()
    z = torch.randn(n, z_dim, device=device)
    imgs = G(z)
    imgs = (imgs + 1) / 2
    return imgs.clamp(0, 1)
```

采样前始终切换到 eval mode── برای DCGAN این مهم است، زیرا استاندارد دسته از آمار اجرا استفاده می کند، نه آمار دسته فعلی──

### 步骤 6: نرمال سازی طیف

در این بخش، این برنامه به طور کامل با یک برنامه جایگزین، تضمین شده است.

```python
from torch.nn.utils import spectral_norm

def build_sn_discriminator(img_channels=3, feat=64):
    return nn.Sequential(
        spectral_norm(nn.Conv2d(img_channels, feat, 4, 2, 1)),
        nn.LeakyReLU(0.2, inplace=True),
        spectral_norm(nn.Conv2d(feat, feat * 2, 4, 2, 1)),
        nn.LeakyReLU(0.2, inplace=True),
        spectral_norm(nn.Conv2d(feat * 2, feat * 4, 4, 2, 1)),
        nn.LeakyReLU(0.2, inplace=True),
        spectral_norm(nn.Conv2d(feat * 4, 1, 4, 1, 0)),
    )
```

.`Discriminator`替换为 `build_sn_discriminator()`بعد، شما معمولاً نیازی به مهارت های TTUR ندارید.

## استفاده کن
برای نسل سخت، استفاده از وزنهای پیش از آموزش یا تغییر به انتشار:

- `torch_fidelity`می توان در ژنراتور خود را بالا محاسبه FID / IS، و بدون نیاز به نوشتن خود تعریف eval 代码
- `pytorch-gan-zoo`(موروثی) و `StudioGAN`提供经过测试的DCGAN、WGAN-GP、SN-GAN、StyleGAN 和 BigGAN 实现──

تا سال 2026، GAN ها هنوز بهترین انتخاب این صحنه ها هستند: تولید تصاویر واقعی: تاخیر <10 ms) ٬ انتقال سبک٬ دارای کنترل دقیق ترجمه تصویر به تصویر ٬Pix2Pix、CycleGAN)٬ انتشار در عکاسی و شرایط متن 上胜出。

## تحویلش بده
本课产 出:

- `outputs/prompt-gan-training-triage.md` یک پرامپت، برای خواندن تمرین曲线 توصیف并选择 ناکامی حالت ((طریق سقوط、D-گیت、استیلاشن) ، و همچنین单个推修复方案。
- `outputs/skill-dcgan-scaffold.md`یک مهارت، می تونم بر اساسش باشم `z_dim`、 هدف`image_size`و`num_channels`编写 DCGAN اسکارفول، شامل حلقه آموزش و نمونه ذخیره سازی

## تمرین
1. **(Easy)**در مجموعه داده های دایره مصنوعی بالا آموزش بالا DCGAN، و در هر دوره  پایان زمانی ذخیره 16 نمونه از شبکه ⋅ تا چه دوره ٬ زمانی که تولید دایره تبدیل به واضح دایره ؟
2. **(Medium)**با استفاده از استاندارد طیف  جایگزین استاندارد دسته بندی تبعیض کننده 并排训练 دو نسخه 哪个收更快?哪个收更快?哪个在三个种子中上方差更低?
3. **(Hard)**实现 مشروط DCGAN:将类标签 输入 G 和 D(在 G 中将 one-hot拼接到噪音,在 D 中拼接到一个类嵌入频道) ⋅ در درس 7 مجموعه داده های مصنوعی "حلقات مقابل مربع" 上训练,并通过使用指定标签 采样来展示类调节 有效之──

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Generator (G) | “负责画东西的网络” | 将 noise 映射到图像；训练目标是骗过 discriminator |
| Discriminator (D) | “评判者” | Binary classifier；训练目标是区分真实图像与生成图像 |
| Minimax | “这个博弈” | 在 adversarial loss 上对 G 取 min、对 D 取 max；均衡是 $p_G = p_{\text{data}}$ |
| Non-saturating loss | “数值上合理的版本” | G 的 Loss 是 $-\log(D(G(z)))$，而不是 $\log(1 - D(G(z)))$，以避免训练早期 Gradient 消失 |
| Mode collapse | “Generator 只生成一种东西” | G 只生成数据分布中的一小部分；用 SN、minibatch discrimination 或更大的 batch 修复 |
| TTUR | “两个 learning rates” | D 比 G 学得更快，通常快 2-4 倍；稳定训练 |
| Spectral norm | “1-Lipschitz layer” | 一种 weight-normalisation，用来限制每层的 Lipschitz constant；防止 D 变得任意陡峭 |
| FID | “Fréchet Inception Distance” | 真实集合与生成集合的 Inception-v3 feature distributions 之间的距离；标准评估指标 |

## 延伸阅读
- [Generative Adversarial Networks (Goodfellow et al., 2014)](https://arxiv.org/abs/1406.2661) آغاز مقاله در این زمینه
- [DCGAN (Radford, Metz, Chintala, 2015)](https://arxiv.org/abs/1511.06434)让GAN可训练的架构规则
- [Spectral Normalization for GANs (Miyato et al., 2018)](https://arxiv.org/abs/1802.05957) مفیدترین تکنیک های تک تک استقرار
- [StyleGAN3 (Karras et al., 2021)](https://arxiv.org/abs/2106.12423)SOTA GAN؛ به نظر می رسد که این مجموعه انتخاب شده از تمام مهارت های دهه گذشته است
