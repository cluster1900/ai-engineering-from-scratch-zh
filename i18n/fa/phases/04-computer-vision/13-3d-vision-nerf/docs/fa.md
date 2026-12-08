# 3D Vision  ابرهای نقطه ای و NeRFs

> 3D بینایی دارای دو شکل است. ابر نقطه ای، خروجی اولیه سنسور است. NeRF، میدان حجمگری است که از آن آموخته می شود.

**类型：**یاد بگیرید + بسازید
**语言：**پیتون
**先修：**مرحله 4 درس 03 (CNNs) ، مرحله 1 درس 12 (عملیات تنسور)
**时间：**45 دقیقه

## هدف یادگیری
- 区分显式(پوائنٹ ابر、شبکه、واکسل) و隐式(میدان فاصله امضاء شده、NeRF) نمایش های 3D،并 درک موقعیت های مناسب خود
- درک عملکرد متقابل پوائنت نت: چگونه شبکه عصبی را به نقاط بی ترتیب با یک نوع متغیر تغییراتی تبدیل کند
-  ردیابی NRF پیش رو: ریزنگ  رندر حجم متری  کد گذاری موقعیت  تراکم MLP + سر رنگ
- استفاده کنید`nerfstudio`یا`instant-ngp`بر اساس تصویر های کمی از پوژ انجام بازسازی 3D پیش از آموزش

## 问题
دوربین  تولید تصویر 2D。LIDAR  تولید یک گروه بدون ترتیب نقاط 3D。 ساختار از لوله حرکت  تولید سنگینی 3D کلید نقطه ابر。NeRF می تواند از مقدار کمی با تصویر پوزه بازسازی کامل صحنه 3D。 اینها متعلق بهvision، اما آنها همه شبیه به CNN ต้องการ تنسور ضخیم。

بینایی 3D بسیار مهم است، زیرا تقریبا تمام وظایف ربات با ارزش بالا در 3D انجام می شود: دستگیر کردن، اجتناب از موانع، ناوبری، آرکلوژن، ضبط محتوای 3D. تنها یک مهندس بینایی که می تواند تصاویر 2D را درک کند، خارج از بخش سریع ترین رشد این زمینه قرار خواهد گرفت.

این دو نوع نمایش به دلایل مختلف است. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

## 概念
### ابرهای نقطه ای

ابر نقطه ای$\mathbb{R}^3$中 $N$مجموعه بی ترتیب نقاط، هر نقطه قابل انتخاب با ویژگی های خاص (رنگ، شدت، عادی)

```
cloud = [
  (x1, y1, z1, r1, g1, b1),
  (x2, y2, z2, r2, g2, b2),
  ...
  (xN, yN, zN, rN, gN, bN),
]
```

بدون شبکه، بدون اتصال. دو نوع باعث می شود این برای شبکه عصبی بسیار دشوار باشد:

- **Permutation invariance** 输出 نمی تواند به ترتیب بستگی داشته باشد.
- **Variable N** 单个模型 必须能够处理不同大小的云

PointNet (Qi et al., 2017) با استفاده از یک ایده دو را حل کرد: برای هر نقطه استفاده مشترک MLP، سپس با استفاده از تابع متقابل ((ماکس پول) جمع آوری. نتیجه یک ویکتور ثابت بزرگ است و بستگی به ترتیب ندارد.

```math
f(P) = \max_{p \in P} \mathop{\mathrm{MLP}}(p)
```

این است که کل هسته PointNet است. تغییرات عمیق تر (PointNet++、Point Transformer) شامل نمونه گیری سلسله مراتبی و جمع آوری محلی شده است، اما عملکرد همتایی (Tickets) تغییر نکرده است.

### معماری PointNet

```mermaid
flowchart LR
    PTS["N points<br/>(x, y, z)"] --> MLP1["shared MLP<br/>(64, 64)"]
    MLP1 --> MLP2["shared MLP<br/>(64, 128, 1024)"]
    MLP2 --> MAX["max pool<br/>(symmetric)"]
    MAX --> FEAT["global feature<br/>(1024,)"]
    FEAT --> FC["MLP classifier"]
    FC --> CLS["class logits"]

    style MLP1 fill:#dbeafe,stroke:#2563eb
    style MAX fill:#fef3c7,stroke:#d97706
    style CLS fill:#dcfce7,stroke:#16a34a
```

MLP مشترک  نشان دهنده یک MLP 独立地运行在每个点上──为了效率,通常实现为沿点维度的1x1 conv──

### میدان های نورانی اشعه (Neural Radiance Fields)

NeRFs (Mildenhall et al., 2020) سوال مطرح کردند: کیا می توانیم از N 张照片 یک صحنه 3D را بازسازی کنیم؟ پاسخ آن این است: با یک شبکه عصبی که خودش صحنه است.`(x, y, z, viewing_direction)`映射到`(density, colour)`染新视角就是 یک چرخه اشعه ای در اطراف شبکه است.

```
NeRF MLP:  (x, y, z, theta, phi) -> (sigma, r, g, b)

To render a pixel (u, v) of a new view:
  1. Cast a ray from the camera through pixel (u, v)
  2. Sample points along the ray at distances t_1, t_2, ..., t_N
  3. Query the MLP at each point
  4. Composite the colours weighted by (1 - exp(-sigma * dt))
  5. The sum is the rendered pixel colour
```

از دست دادن می شود پکسل رنگ شده با پکسل واقعی زمین در عکس آموزش  مقایسه کنید 通过 مرحله رندر کردن انجام Backprop برای به روز رسانی MLP  بدون حقیقت زمینی 3D  بدون هندسه آشکار   صحنه  ذخیره در وزن MLP 👇

### کدگذاری موقعیت در NeRF

作用在 `(x, y, z)`بالا از ملفی MLP 无法表示高频细节,因为 MLP 在频谱上偏向低频――NeRF 通过在送进 MLP 前,将每个坐标编码成Fourier ویژگی ویکتور 来修正这一点:

```math
\gamma(p) = \left(\sin(2^0 \pi p), \cos(2^0 \pi p), \sin(2^1 \pi p), \cos(2^1 \pi p), \ldots\right)
```

تا بهترين$L=10$个频率级别──这与变压器用位置的技巧相同,也会在扩散时间调节中再次出现──没有它,NeRFs看起来会很模糊──

### نمایش حجم

```math
\begin{aligned}
C(r) &= \sum_i T_i \left(1 - \exp(-\sigma_i \delta_i)\right) c_i \\[4pt]
T_i &= \exp\left(-\sum_{j<i} \sigma_j \delta_j\right) \\
\delta_i &= t_{i+1} - t_i
\end{aligned}
```

`T_i`.درواقع اينقدر نور داره که مي تونم به نقطه اي برسيم$i$`(1 - exp(-sigma_i * delta_i))`آره$i$处的不透明度──`c_i`رنگ است. پیکسل نهایی در طول اشعه است.

### چه چیزی جایگزین NRF ها شد

纯 NeRFs 训练慢(数小时), 染也慢(每张图数秒)

- **Instant-NGP**(2022)  رمزگذاری هشتگ شبکه  جایگزین ورودی موقعیت MLP;数秒内完成训练――
- **Mip-NeRF 360** 处理 بدون محدودیت صحنه ها و ضد aliasing。
- **3D Gaussian Splatting**(2023)  با استفاده از میلیون ها گاسین 3D  جایگزین میدان حجم؛

در سال 2026 تقریبا تمام محصولات واقعی NeRF در واقع 3D Gaussian splatting هستند.

### مجموعه داده ها و معیارها

- **ShapeNet** مدل های 3D CAD را به عنوان ابرهای نقطه ای طبقه بندی و تقسیم بندی کنید.
- **ScanNet** با استفاده از اسکن های واقعی در اتاقی بخش بندی
- **KITTI** برای استفاده از ابر نقطه LIDAR خارج از محیط رانندگی مستقل
- **NeRF Synthetic**-**Blended MVS** برای مشاهده مجموعه داده های تصویر تصویر ترکیب شده
- **Mip-NeRF 360**مجموعه داده ها  صحنه های واقعی بدون محدودیتها。


```figure
nerf-rays
```

## ساختش
### 步骤 1: طبقه بندی کننده PointNet

```python
import torch
import torch.nn as nn

class PointNet(nn.Module):
    def __init__(self, num_classes=10):
        super().__init__()
        self.mlp1 = nn.Sequential(
            nn.Conv1d(3, 64, 1),    nn.BatchNorm1d(64),   nn.ReLU(inplace=True),
            nn.Conv1d(64, 64, 1),   nn.BatchNorm1d(64),   nn.ReLU(inplace=True),
        )
        self.mlp2 = nn.Sequential(
            nn.Conv1d(64, 128, 1),  nn.BatchNorm1d(128),  nn.ReLU(inplace=True),
            nn.Conv1d(128, 1024, 1), nn.BatchNorm1d(1024), nn.ReLU(inplace=True),
        )
        self.head = nn.Sequential(
            nn.Linear(1024, 512),   nn.BatchNorm1d(512),  nn.ReLU(inplace=True),
            nn.Dropout(0.3),
            nn.Linear(512, 256),    nn.BatchNorm1d(256),  nn.ReLU(inplace=True),
            nn.Dropout(0.3),
            nn.Linear(256, num_classes),
        )

    def forward(self, x):
        # x: (N, 3, num_points) — transposed for Conv1d
        x = self.mlp1(x)
        x = self.mlp2(x)
        x = torch.max(x, dim=-1)[0]       # (N, 1024)
        return self.head(x)

pts = torch.randn(4, 3, 1024)
net = PointNet(num_classes=10)
print(f"output: {net(pts).shape}")
print(f"params: {sum(p.numel() for p in net.parameters()):,}")
```

حدود 1.6M پارامترها٬ هر ابر٬ در 1,024 نقطه اجرا می شود٬

### 步骤 2: کد بندی موقعیت

```python
def positional_encoding(x, L=10):
    """
    x: (..., D) -> (..., D * 2 * L)
    """
    freqs = 2.0 ** torch.arange(L, dtype=x.dtype, device=x.device)
    args = x.unsqueeze(-1) * freqs * 3.141592653589793
    sinc = torch.cat([args.sin(), args.cos()], dim=-1)
    return sinc.reshape(*x.shape[:-1], -1)

x = torch.randn(5, 3)
y = positional_encoding(x, L=10)
print(f"input:  {x.shape}")
print(f"encoded: {y.shape}     # (5, 60)")
```

乘以 `2^l * pi`تا بتونم به تدريج فرکانس هاي بيشتر رو پيدا کنم

### مرحله 3: کوچک NeRF MLP

```python
class TinyNeRF(nn.Module):
    def __init__(self, L_pos=10, L_dir=4, hidden=128):
        super().__init__()
        self.L_pos = L_pos
        self.L_dir = L_dir
        pos_dim = 3 * 2 * L_pos
        dir_dim = 3 * 2 * L_dir
        self.trunk = nn.Sequential(
            nn.Linear(pos_dim, hidden), nn.ReLU(inplace=True),
            nn.Linear(hidden, hidden),  nn.ReLU(inplace=True),
            nn.Linear(hidden, hidden),  nn.ReLU(inplace=True),
            nn.Linear(hidden, hidden),  nn.ReLU(inplace=True),
        )
        self.sigma = nn.Linear(hidden, 1)
        self.color = nn.Sequential(
            nn.Linear(hidden + dir_dim, hidden // 2), nn.ReLU(inplace=True),
            nn.Linear(hidden // 2, 3), nn.Sigmoid(),
        )

    def forward(self, x, d):
        x_enc = positional_encoding(x, self.L_pos)
        d_enc = positional_encoding(d, self.L_dir)
        h = self.trunk(x_enc)
        sigma = torch.relu(self.sigma(h)).squeeze(-1)
        rgb = self.color(torch.cat([h, d_enc], dim=-1))
        return sigma, rgb

nerf = TinyNeRF()
x = torch.randn(128, 3)
d = torch.randn(128, 3)
s, c = nerf(x, d)
print(f"sigma: {s.shape}   rgb: {c.shape}")
```

با NeRF اولیه ((有 2 个深度为 8 的 MLP 干) نسبتاً کوچک است.

### 步骤 4: ارائه حجم در امتداد یک اشعه

```python
def volumetric_render(sigma, rgb, t_vals):
    """
    sigma: (..., N_samples)
    rgb:   (..., N_samples, 3)
    t_vals: (N_samples,) distances along the ray
    """
    delta = torch.cat([t_vals[1:] - t_vals[:-1], torch.full_like(t_vals[:1], 1e10)])
    alpha = 1.0 - torch.exp(-sigma * delta)
    trans = torch.cumprod(torch.cat([torch.ones_like(alpha[..., :1]), 1.0 - alpha + 1e-10], dim=-1), dim=-1)[..., :-1]
    weights = alpha * trans
    rendered = (weights.unsqueeze(-1) * rgb).sum(dim=-2)
    depth = (weights * t_vals).sum(dim=-1)
    return rendered, depth, weights


N = 64
t_vals = torch.linspace(2.0, 6.0, N)
sigma = torch.rand(N) * 0.5
rgb = torch.rand(N, 3)
rendered, depth, weights = volumetric_render(sigma, rgb, t_vals)
print(f"rendered colour: {rendered.tolist()}")
print(f"depth:           {depth.item():.2f}")
```

يک ريز، 64 نمونه، با يک پکسل RGB و يک عمق

## استفاده کن
به عنوان یک کار واقعی:

- `nerfstudio`(Tancik et al.)  当前用于 NeRF / Instant-NGP / Gaussian Splatting 的参考库――命令行加网观看器――
- `pytorch3d`(میتا)  رندینگ قابل تفاوتی  ابزار های نقطه ابر  عملیات شبکه
- `open3d` پردازش ابر نقطه ای  ثبت  نمایش

部署时,3D Gaussian splatting 已基本取代纯 NeRFs,因为它染速度快100倍──

## تحویلش بده
本课产 出:

- `outputs/prompt-3d-task-router.md` یک پرامپت، خواهد بود بر اساس وظیفه و داده های ورودی 路由到合适的 3D نمایش ((نقطه ابر、شبکه、واکسل、NeRF、گاسین اسپلات) 
- `outputs/skill-point-cloud-loader.md` يه مهارت براي نوشتن PyTorch`Dataset`, load .ply / .pcd / .xyz 文件,并 انجام یک استاندارد سازی صحیح, مرکز و نمونه گیری نقطه ای

## تمرین
1. **（Easy）**证明 PointNet is permutation-invariant:将同一个云 运行两次,一次保持原顺序,一次打乱点――验证输出除了浮点噪声之外 完全相同――
2. **（Medium）**实现 یک حداقل تابع تولید اشعه: به عنوان یک تصویر H x W برای هر پیکسل، مشخص شده است که اشعه از کجا می آید و در چه جهت است.
3. **（Hard）**در نمایش داده های رنگین مکعب 合成 dataset 上训练 TinyNeRF(可通过分化 rendering یا简单射线追踪生成) ⋅ گزارش دوره 1、10 和 100 ′ rendering loss──模型 在哪个时代 产生可识别的视图?

## 关键术语
| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Point cloud | “来自 LIDAR 的 3D points” | 无序的 (x, y, z) 集合 + 每个点可选的 features |
| PointNet | “第一个用于 point clouds 的 neural net” | 每个点一个 shared MLP + symmetric (max) pool；结构上天然 permutation-invariant |
| NeRF | “本身就是 scene 的 MLP” | 将 (x, y, z, dir) 映射到 (density, colour) 的 network；通过 ray casting 渲染 |
| Positional encoding | “Fourier features” | 将每个 coordinate 编码为多个 frequencies 下的 sin/cos，以克服 MLP 的低频偏置 |
| Volumetric rendering | “Ray integration” | 使用 transmittance 和 alpha 将 ray 上的 samples 合成为单个 pixel |
| Instant-NGP | “Hash-grid NeRF” | 用 multi-resolution hash grid 替换 NeRF 的 coordinate MLP；快 100-1000 倍 |
| 3D Gaussian splatting | “数百万个 Gaussians” | Scene = 3D Gaussians 的集合；实时渲染，数分钟训练 |
| SDF | “Signed distance field” | 返回到最近 surface 的 signed distance 的 function；另一种 implicit representation |

## 延伸阅读
- [PointNet (Qi et al., 2017)](https://arxiv.org/abs/1612.00593) طبقه بندی کننده تغییر تغییر
- [NeRF (Mildenhall et al., 2020)](https://arxiv.org/abs/2003.08934) 让从照片进行3D بازسازی 成为网络神经问题 的论文
- [Instant-NGP (Müller et al., 2022)](https://arxiv.org/abs/2201.05989) شبکه های هش,1000 倍加速
- [3D Gaussian Splatting (Kerbl et al., 2023)](https://arxiv.org/abs/2308.04079) در تولید جایگزین معماری NeRFs
