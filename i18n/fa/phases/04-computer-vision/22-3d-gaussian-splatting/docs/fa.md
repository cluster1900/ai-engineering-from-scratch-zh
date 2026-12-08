# از صفر تحقق 3D Gaussian Splatting

> یک صحنه یک گروه از میلیون ها گاوسی 3D تشکیل شده است. هر گاوسی دارای موقعیت، جهت گیری، مقیاس، ناپاکی و همچنین یک رنگ وابسته به جهت مشاهده است.

**类型：**ساخت و ساز
**语言：**پیتون
**先修要求：**مرحله 4 درس 13 (3D Vision & NeRF) ̊ مرحله 1 درس 12 (عملیات تنسور) ̊ مرحله 4 درس 10 (مبدأ انتشار اختیاری)
**时间：**حدود 90 دقیقه

## هدف یادگیری

- توضیح اینکه چرا تا سال 2026، 3D Gaussian Splating  جایگزین NeRF شده است، به عنوان یک برنامه تولید متفق برای بازسازی 3D عکاسی واقعی تبدیل شده است
- توضیح هر شش دسته از عوامل گاوسیان (موقع، چرخش چهارگانه، مقیاس، ناپاکی، رنگ هارمونیک های کروی، ویژگی اختیاری) و هر دسته چند دسته از سوق
- از صفر实现 یک استفاده`alpha`ترکیب 2D Gaussian splating rasterizer، سپس توضیح 3D  وضعیت چگونه به طرح به یک چرخه
- استفاده کنید`nerfstudio``gsplat`یا`SuperSplat`از 20-50 张照片 بازسازی یک صحنه،并导出为 `KHR_gaussian_splatting`غلتف تمدید یا OpenUSD 26.03 `UsdVolParticleField3DGaussianSplat`طرح

## 问题

NeRF صحنه را به یک وزن MLP ذخیره می کند. هر پیکسل منتشر شده نیاز به یک اشعه دارد. صدها بار MLP را جستجو می کند. تمرین چند ساعت، تمرین چند ثانیه طول می کشد و وزن ها قابل ویرایش نیستند.

3D Gaussian Splating(Kerbl、Kopanas、Leimkühler、Drettakis,SIGGRAPH 2023) جایگزین همه اینها شده است. یک صحنه یک مجموعه 3D Gaussian آشکار است. 染 در GPU بالا با 100+ fps  انجام شده است. 染 در GPU بالا با 染 مواد ساختمانی است. آموزش فقط چند دقیقه طول می کشد.  edit is direct:平移部分 Gaussians,你就移动椅子了.  تا سال 2026، گروه کرونوس 已批准 برای استفاده از گسترش glTF جاگاه های Gaussian,OpenUSD 26.03 已内置Gaussian splat schema,Zillow 和染地产地产地内容,而大多数关于3D بازسازی در مقالات جدید مطالعه هستند هسته ای 3DGS فکر می کنم تغییر جسمی.

مدل ذهن بسیار ساده است، اما به اندازه کافی از لحاظ ریاضی، بخش های فعالانه ای وجود دارد، تا اینکه اکثر معرفی ها از راستر کردن شروع می کنند، سپس از پروژکتور و هارمونیک های کره ای عبور می کنند.

## 核心概念

### يه گاسيه چه چيز رو با خودت مياره

یک گاوسیان ۳ بعدی یک نقطه ی پارامتر شده در فضا است که دارای این ویژگی ها است:

```
position         mu         (3,)    centre in world coordinates
rotation         q          (4,)    unit quaternion encoding orientation
scale            s          (3,)    log-scales per axis (exponentiated at render time)
opacity          alpha      (1,)    post-sigmoid opacity [0, 1]
SH coefficients  c_lm       (3 * (L+1)^2,)   view-dependent colour
```

چرخش + مقیاس 会构建 یک 3x3 همگرفتگی:`Sigma = R S S^T R^T` یہی شکل گاوسی در 3D است هارمونیک های کره ای 让 رنگ 能随着视觉方向 改变:specular highlights、微微 shimen、view-dependent glow,不需要存储 per-view textures── استفاده از SH درجه 3 时, هر کانال رنگی دارای 16  koeficient,也就是每一个 گاوسی 只有颜色需要48 浮──

یک صحنه معمولاً 1-5 میلیون گاوسی دارد. هر یک تقریباً 60 صفحه شناور است. 3 + 4 + 3 + 1 + 48 + مخلوط.

### نه راديوي، نه راديوي

```mermaid
flowchart LR
    SCENE["Millions of 3D Gaussians<br/>(position, rotation, scale,<br/>opacity, SH colour)"] --> PROJ["Project to 2D<br/>(camera extrinsics + intrinsics)"]
    PROJ --> TILES["Assign to tiles<br/>(16x16 screen-space)"]
    TILES --> SORT["Depth-sort<br/>per tile"]
    SORT --> ALPHA["Alpha-composite<br/>front-to-back"]
    ALPHA --> PIX["Pixel colour"]

    style SCENE fill:#dbeafe,stroke:#2563eb
    style ALPHA fill:#fef3c7,stroke:#d97706
    style PIX fill:#dcfce7,stroke:#16a34a
```

五个步骤,全都对 GPU好――没有每个像素的 MLP查询――一张RTX 3080 Ti 可以以147fps 染色 600万个位置――

### پیش بینی 步骤

 موقعیت جهانی `mu`、 دارای تفاوت 3D `Sigma`با 3D Gaussian، به صورت صورت صفحه نمایش`mu'`、 دارای متغیر دو بعدی `Sigma'`از گاوسیان 2D:

```math
\begin{aligned}
\mu' &= \mathop{\mathrm{project}}(\mu) \\
\Sigma' &= J W \Sigma W^T J^T \qquad (2 \times 2) \\[6pt]
W &= \text{观察变换（相机的旋转与平移）} \\
J &= \text{透视投影的 Jacobian（雅可比矩阵），计算位置为 } \mu'
\end{aligned}
```

نقش دو بعدی گاوسیان یک الیپس است،`Sigma'`هر پیکسل در این elipse به دست می آید، به عنوان یک سوزن.`exp(-0.5 * (p - mu')^T Sigma'^-1 (p - mu'))`

### ترکیب آلفا 规则

برای یک پیکسل، Gaussians آن را پوشش می دهد به صورت Back-to-Front 排序(( یا等价地، با استفاده از invers向公式 به صورت Front-to-back 排序)  رنگ استفاده شده از سال 1980 تمام rasteriser نیمه شفاف در حال استفاده در همان روش برای ترکیب:

```math
\begin{aligned}
C_{\text{pixel}} &= \sum_i \alpha_i T_i c_i \\[6pt]
T_i &= \prod_{j < i} (1 - \alpha_j) && \text{到达此处的透射率，位置为 } i \\
\alpha_i &= \text{opacity}_i \cdot \exp\left(-0.5 \, d^T \Sigma'^{-1} d\right) && \text{局部贡献} \\
c_i &= \mathop{\mathrm{eval\_SH}}(\text{SH}_i, \text{view\_direction}) && \text{与视角相关的颜色}
\end{aligned}
```

این با**NeRF 的 volumetric render 是同一个方程**، فقط با این حال در اینجا در یک مشخص نادر Gaussians 集合 محاسبه شده است، نه در نمونه های کثیف در اشعه بالا  محاسبه شده است. این معادلات علت این است که کیفیت رنگ می تواند با NeRF مطابقت داشته باشد:

### چرا قابل تفاوتی است؟

هر مرحله: پروژکتور، تایل اختصاص، آلفا ترکیب، ارزیابی،都 نسبت به گاوسیان 参数 is differentiable 的──给定一张 زمین-حقیقت تصویر، محاسبه rendered پیکسل از دست دادن، از طریق rasteriser  انجام backprop، با استفاده از Gradient Descent 更新所有`(mu, q, s, alpha, c_lm)`◊ از طریق حدود 30,000 بار تکرار، گاسیان ها موقعیت درست، اندازه و رنگ را پیدا می کنند

### فشرده سازی و برش

 تعداد ثابت گاسیان 无法覆盖复杂场景―― آموزش شامل دو مکانیسم خود سازگاری است:

- **Clone**در زمان بزرگی درجه گازیون بسیار بالا است اما مقیاس بسیار کوچک است، در موقعیت فعلی آن به طور کامل به یک گازیون تبدیل می شود.
- **Split**: وقتی یک گازیانت بزرگ گازیانت بسیار بالا باشد، آن را به دو گازیانت کوچکتر تقسیم می کند.
- **Prune**: حذف ناپاکی 低于值的 گاسیان ──它们没有贡献──

فشرده شدن هر$N$تکرار بعدی 运行一次── یک صحنه معمولا از حدود 100،000 گاسین اولیه است ((از نقاط SfM ابتداء) رشد تا پایان تمرین 1-5M──

### 用一段话 درک هارمونیک های کره ای

رنگ وابسته به دید یک تابع روی واحد است`c(direction)`هارمونیک های کره ای بر روی سطح توپ پایه فوری هستند.`L`، هر کانال مياد`(L+1)^2`个基因函数――为一个新视角评估颜色,就是将学到的SH系数与在观测方向上求值的基础做点产品――درجات 0 = یک系数 = رنگ ثابت――درجات 3 = 16 个系数 =足以捕捉لامبرتین سایه٬آینه٬ و سبک بازتاب――3D گاسیان Splating 论文默认使用程度 3――

### 2026 سال تولید تکنولوژی

```
1. Capture         smartphone / DJI drone / handheld scanner
2. SfM / MVS       COLMAP or GLOMAP derives camera poses + sparse points
3. Train 3DGS      nerfstudio / gsplat / inria official / PostShot (~10-30 min on RTX 4090)
4. Edit            SuperSplat / SplatForge (clean floaters, segment)
5. Export          .ply -> glTF KHR_gaussian_splatting or .usd (OpenUSD 26.03)
6. View            Cesium / Unreal / Babylon.js / Three.js / Vision Pro
```

### 4D با تولید کننده 变体

- **4D Gaussian Splatting**Gaussians: Gaussians: زمان: برای استفاده از حجم ویدئو
- **Generative splats**: متن به مدل های اسپلات ((مربر آزمایشگاه های جهانی) ، می تواند هالوسیناتی را از منظر کامل بیرون آورد
- **3D Gaussian Unscented Transform**:NVIDIA NuRec به عنوان یک شبیه سازی رانندگی خودکار استفاده می شود


```figure
cv3-gaussian-splat
```

## ساختش

### مرحله 1: یک گاوسیان 2D

ما اول يه رستراير دو بعدی ساختيم.

```python
import torch
import torch.nn as nn
import torch.nn.functional as F


def eval_2d_gaussian(means, covs, points):
    """
    means:  (G, 2)      centres
    covs:   (G, 2, 2)   covariance matrices
    points: (H, W, 2)   pixel coordinates
    returns: (G, H, W)  density at every pixel for every Gaussian
    """
    G = means.size(0)
    H, W, _ = points.shape
    flat = points.view(-1, 2)
    inv = torch.linalg.inv(covs)
    diff = flat[None, :, :] - means[:, None, :]
    d = torch.einsum("gpi,gij,gpj->gp", diff, inv, diff)
    density = torch.exp(-0.5 * d)
    return density.view(G, H, W)
```

`einsum`会对每个 (گوسین، پیکسل) زوج  محاسبه شکل مربع `diff^T Sigma^-1 diff`

### 步骤 2:2D اسپلاتینگ راسترایزر

ترکیب آلفا پیش به عقب. در عمق 2D  هیچ معنا ندارد، بنابراین ما از یک مقیاس آموخته شده به طور گاسین برای نشان دادن ترتیب استفاده می کنیم.

```python
def rasterise_2d(means, covs, colours, opacities, depths, image_size):
    """
    means:     (G, 2)
    covs:      (G, 2, 2)
    colours:   (G, 3)
    opacities: (G,)     in [0, 1]
    depths:    (G,)     per-Gaussian scalar used for ordering
    image_size: (H, W)
    returns:   (H, W, 3) rendered image
    """
    H, W = image_size
    yy, xx = torch.meshgrid(
        torch.arange(H, dtype=torch.float32, device=means.device),
        torch.arange(W, dtype=torch.float32, device=means.device),
        indexing="ij",
    )
    points = torch.stack([xx, yy], dim=-1)

    densities = eval_2d_gaussian(means, covs, points)
    alphas = opacities[:, None, None] * densities
    alphas = alphas.clamp(0.0, 0.99)

    order = torch.argsort(depths)
    alphas = alphas[order]
    colours_sorted = colours[order]

    T = torch.ones(H, W, device=means.device)
    out = torch.zeros(H, W, 3, device=means.device)
    for i in range(means.size(0)):
        a = alphas[i]
        out += (T * a)[..., None] * colours_sorted[i][None, None, :]
        T = T * (1.0 - a)
    return out
```

این کار سریع نیست، واقعاً از هسته های CUDA مبتنی بر کاشی استفاده می شود، اما ریاضیات کاملاً درست و کاملاً قابل تفاوت است.

### مرحله 3: یک صحنه 2D قابل تمرین

```python
class Splats2D(nn.Module):
    def __init__(self, num_splats=128, image_size=64, seed=0):
        super().__init__()
        g = torch.Generator().manual_seed(seed)
        H, W = image_size, image_size
        self.means = nn.Parameter(torch.rand(num_splats, 2, generator=g) * torch.tensor([W, H]))
        self.log_scale = nn.Parameter(torch.ones(num_splats, 2) * math.log(2.0))
        self.rot = nn.Parameter(torch.zeros(num_splats))  # single angle in 2D
        self.colour_logits = nn.Parameter(torch.randn(num_splats, 3, generator=g) * 0.5)
        self.opacity_logit = nn.Parameter(torch.zeros(num_splats))
        self.depth = nn.Parameter(torch.rand(num_splats, generator=g))

    def covs(self):
        s = torch.exp(self.log_scale)
        c, si = torch.cos(self.rot), torch.sin(self.rot)
        R = torch.stack([
            torch.stack([c, -si], dim=-1),
            torch.stack([si, c], dim=-1),
        ], dim=-2)
        S = torch.diag_embed(s ** 2)
        return R @ S @ R.transpose(-1, -2)

    def forward(self, image_size):
        covs = self.covs()
        colours = torch.sigmoid(self.colour_logits)
        opacities = torch.sigmoid(self.opacity_logit)
        return rasterise_2d(self.means, covs, colours, opacities, self.depth, image_size)
```

`log_scale``opacity_logit`و`colour_logits`                                                                                                                                                                                                                                                              

### مرحله 4: به اندازه ی عکس های هدف، گازیان 2D را طراحی کنید

```python
import math
import numpy as np

def make_target(size=64):
    yy, xx = np.meshgrid(np.arange(size), np.arange(size), indexing="ij")
    img = np.zeros((size, size, 3), dtype=np.float32)
    # Red circle
    mask = (xx - 20) ** 2 + (yy - 20) ** 2 < 10 ** 2
    img[mask] = [1.0, 0.2, 0.2]
    # Blue square
    mask = (np.abs(xx - 45) < 8) & (np.abs(yy - 40) < 8)
    img[mask] = [0.2, 0.3, 1.0]
    return torch.from_numpy(img)


target = make_target(64)
model = Splats2D(num_splats=64, image_size=64)
opt = torch.optim.Adam(model.parameters(), lr=0.05)

for step in range(200):
    pred = model((64, 64))
    loss = F.mse_loss(pred, target)
    opt.zero_grad(); loss.backward(); opt.step()
    if step % 40 == 0:
        print(f"step {step:3d}  mse {loss.item():.4f}")
```

经过200步,64 个高西人会收收到到这两个形状中――这是整个思路:在显式几何原始上做渐进下降――

### مرحله 5: از 2D تا 3D

بخش های جدید شامل:

1. هر چرخش گاوسیان چهارگانه است نه یک زاویه.
2. همتايه`R S S^T R^T`، از جمله`R`توسط کواترنیون ساخته شده`S = diag(exp(log_scale))`
3. پیش بینی`(mu, Sigma) -> (mu', Sigma')`استفاده از خارج از دوربین و همچنین در`mu`处的视角投影 جیکوبیانی。
4. رنگ تبدیل به گسترش توپ-هارمونیک؛ در جهت مشاهده 上 ارزیابی آن
5. نوع عمق از فضای دوربین واقعی z، نه مقیاس آموخته شده

هر تولیدي که انجام بشه`gsplat``inria/gaussian-splatting``nerfstudio`) همه این کار را با استفاده از هسته های CUDA مبتنی بر کاشی در GPU انجام می دهند.

### 步骤 6: ارزیابی هارمونیک های کره ای

حداکثر تا درجه 3 از SH پایه هر کانال دارای 16 تکه است.

```python
def eval_sh_degree_3(sh_coeffs, dirs):
    """
    sh_coeffs: (..., 16, 3)   last dim is RGB channels
    dirs:      (..., 3)       unit vectors
    returns:   (..., 3)
    """
    C0 = 0.282094791773878
    C1 = 0.488602511902920
    C2 = [1.092548430592079, 1.092548430592079,
          0.315391565252520, 1.092548430592079,
          0.546274215296039]
    x, y, z = dirs[..., 0], dirs[..., 1], dirs[..., 2]
    x2, y2, z2 = x * x, y * y, z * z
    xy, yz, xz = x * y, y * z, x * z

    result = C0 * sh_coeffs[..., 0, :]
    result = result - C1 * y[..., None] * sh_coeffs[..., 1, :]
    result = result + C1 * z[..., None] * sh_coeffs[..., 2, :]
    result = result - C1 * x[..., None] * sh_coeffs[..., 3, :]

    result = result + C2[0] * xy[..., None] * sh_coeffs[..., 4, :]
    result = result + C2[1] * yz[..., None] * sh_coeffs[..., 5, :]
    result = result + C2[2] * (2.0 * z2 - x2 - y2)[..., None] * sh_coeffs[..., 6, :]
    result = result + C2[3] * xz[..., None] * sh_coeffs[..., 7, :]
    result = result + C2[4] * (x2 - y2)[..., None] * sh_coeffs[..., 8, :]

    # degree 3 terms omitted here for brevity; full 16-coefficient version in the code file
    return result
```

تا تا`sh_coeffs`存储该高斯的在每个方向上的颜色──在 render time,将其与当前视觉方向求值,得到一个3向量 RGB──

## استفاده کن

واقعا 3DGS 工作请使用 `gsplat`(متا) یا `nerfstudio`:

```bash
pip install nerfstudio gsplat
ns-download-data example
ns-train splatfacto --data path/to/data
```

`splatfacto`برای یک صحنه ی معمول، اولین بار در RTX 4090 10-30 دقیقه طول می کشد.

در سال 2026، توجه به:

- `.ply`:原始 گوس cloud ((可移植,文件最大) ⋅
- `.splat`:PlayCanvas / SuperSplat اندازه گیری شده 格式。
- glTF `KHR_gaussian_splatting`:Khronos 标准,可在观众 间移植(2026 年 2 月 RC) 』
- OpenUSD `UsdVolParticleField3DGaussianSplat`:USD-منی، برای استفاده از لوله های NVIDIA Omniverse و Vision Pro

برای صحنه های 4D / پویا`4DGS`و`Deformable-3DGS`استفاده از زمان متفاوت با روش های غیر شفافیت  گسترش همان مجموعه مکانیزم

## تحویلش بده

本课会产出:

- `outputs/prompt-3dgs-capture-planner.md`: یک پرامپت، برای ضبط جلسه مشخصی استفاده می شود
- `outputs/skill-3dgs-export-router.md`: یک مهارت، برای استفاده بر اساس زیر游 بیننده یا موتور  انتخاب مناسب برای صادرات قالب`.ply`-`.splat`/ glTF / USD)

## تمرین

1. **（简单）**در يک تصوير مصنوعي ديگه بالا اجرا ميشه`num_splats`در`[16, 64, 256]`در میان تغییرات، و نقشه برداری در هر مورد MSE در مقابل مرحله ٬ و ایجاد امتیازات و کاهش نقاط٬
2. **（中等）** گسترش 2D rasteriser، اجازه می دهد تا آن را پشتیبانی از هر گاوسی رنگ RGB، این رنگ ها 通过 درجه-2 هماهنگ بستگی به یک مقدار  زاویه مشاهده──
3. **（困难）**کلون`nerfstudio`، با استفاده از 20张 عکس از هر صحنه ای که می خواهید بگیرید`splatfacto`✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿`KHR_gaussian_splatting`, و در بیننده ((Three.js `GaussianSplats3D`、SuperSplat、Babylon.js V9) 中打开──報告訓練時間、Gaussians 数量和染 fps──

## 关键术语

| Term | 人们通常怎么说 | 它实际意味着什么 |
|------|----------------|----------------------|
| 3DGS | "Gaussian splats" | 将场景显式表示为数百万个 3D Gaussians，每个 Gaussian 带有 position、rotation、scale、opacity、SH colour |
| Covariance | "Shape of the Gaussian" | `Sigma = R S S^T R^T`；一个 Gaussian 的 orientation 与 anisotropic scale |
| Alpha compositing | "Back-to-front blend" | 与 NeRF 的 volumetric render 相同的方程，但现在作用在显式稀疏集合上 |
| Densification | "Clone and split" | 在 reconstruction under-fit 的位置自适应添加新 Gaussians |
| Pruning | "Delete low-opacity" | 移除训练过程中 opacity 已塌缩到接近零的 Gaussians |
| Spherical harmonics | "View-dependent colour" | 球面上的 Fourier basis；将 colour 存储为 viewing direction 的函数 |
| Splatfacto | "nerfstudio's 3DGS" | 2026 年训练 3DGS 最简单的路径 |
| `KHR_gaussian_splatting` | "glTF standard" | Khronos 2026 extension，使 3DGS 能在 viewers 和 engines 之间移植 |

## 延伸阅读

- [3D Gaussian Splatting for Real-Time Radiance Field Rendering (Kerbl et al., SIGGRAPH 2023)](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/) 原始论文
- [gsplat (Meta/nerfstudio)](https://github.com/nerfstudio-project/gsplat)  生产级 CUDA راسترایزر
- [nerfstudio Splatfacto](https://docs.nerf.studio/nerfology/methods/splat.html) 参考 آموزش برنامه
- [Khronos KHR_gaussian_splatting extension](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_gaussian_splatting/README.md) قالب قابل انتقال سال 2026
- [OpenUSD 26.03 release notes](https://openusd.org/release/) `UsdVolParticleField3DGaussianSplat`طرح
- [THE FUTURE 3D State of Gaussian Splatting 2026](https://www.thefuture3d.com/blog-0/2026/4/4/state-of-gaussian-splatting-2026) 行业概览
