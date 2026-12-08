# عمق یک قطبی و تخمین هندسی

> نقشه عمق یک تصویر یکپارچه است که هر پیکسل به فاصله دوربین اشاره دارد. در گذشته، اگر بدون استریو یا لیدر، فقط از یک RGB پیش بینی می شود که غیرممکن است. تا سال 2026، یک کدر ViT همراه با سر درجه سبک، می تواند به نتایج چند صد نقطه با حقیقت زمین متفاوت باشد.

**类型：**构建 + 使用
**语言：**پیتون
**前置要求：**مرحله 4 درس 14 (ViT) ، مرحله 4 درس 17 (بینایی خود نظارت) ، مرحله 4 درس 07 (U-Net)
**时间：**حدود 60 دقیقه

## هدف یادگیری

- 区分 نسبي عمق و عمق متريک,并说明 هر مدل تولید درجه ((MiDaS, Marigold, عمق هر چیزی V3, ZoeDepth) حل شده است که کدام نوع
- استفاده عمق هر چیزی V3 ((DINOv2 ستون فقرات) در حالت بدون نیاز کالیبریشن، برای هر یک از تصاویر عمق پیش بینی
- توضیح اینکه چرا عمق یک قطبی می تواند از یک تصویر ساده ایجاد شود (ملاحظات چشم انداز، گرادیان بافت، پیشینه های آموخته) و اینکه نمی تواند چیزی را بهبود بخشد (معدل مطلق، هندسه محصور)
- استفاده از نقشه عمق و ویژگی های دوربین سوراخ 2D شناسایی را به نقاط 3D ارتقا می دهد

## 问题

عمق در بینشی دو بعدی است. به عنوان RGB مشخص، شما می دانید که اشیاء در سطح تصویر کجا هستند. اما شما نمی دانید که آنها چقدر دور هستند. سنسورهای عمق (استریو رگ، لیدار، زمان پرواز) می توانند به طور مستقیم این مشکل را حل کنند. اما آنها گران هستند.

تخمین عمق یک قطبی، یعنی از یک چانکی RGB  پیش بینی عمق، گذشته همیشه تولید模糊 و غیر قابل اعتماد output。 تا سال 2026، کدرهای بزرگ پیش از آموزش  تغییر این نکته: عمق هر چیزی V3 استفاده结 از ستون فقرات DINOv2,并生成 قادر به گسترش به فضای داخلی、خارج٬ پزشکی و دامنه های ماهواره ای در عمق نقشه های。 مارگولد خواهد 重新表述为条件分散 问题。ZoeDepth 回归真实的 متریکی فاصله ها。

عمق نیز بین تشخیص 2D و درک 3D است: پیکسل های جعبه کشف شده را به اندازه عمق ضرب کنید، می توانید یک شی 2D را به ابر نقطه 3D ارتقا دهید. این هر سیستم اکسلوشن AR است.

## 概念

### عمق نسبت به متریک

- **Relative depth** 没有真实世界单位的有序 `z`ارزش ها٬پیکسل A نسبت به پیکسل B نزدیک تر است، اما نسبت فاصله تا متر مشخص نیست٬
- **Metric depth** از دوربین بیرون رفتن ٬ ٬ در فاصله قطعی در مترها٬ نیاز به مدل یادگیری نشانات تصویر و ارتباط بین فاصله واقعی٬

MiDaS و عمق هر چیزی V3 生成 نسبی عمق。Marigold 生成 نسبی عمق。ZoeDepth、UniDepth 和 Metric3D 生成 متریک عمق。 مدل های متریک نسبت به ویژگی های داخلی دوربین  حساس؛ مدل های نسبی 则不敏感。

### کدگر- decoder 模式

```mermaid
flowchart LR
    IMG["Image (H x W x 3)"] --> ENC["Frozen ViT encoder<br/>(DINOv2 / DINOv3)"]
    ENC --> FEATS["Dense features<br/>(H/14, W/14, d)"]
    FEATS --> DEC["Depth decoder<br/>(conv upsampler,<br/>DPT-style)"]
    DEC --> DEPTH["Depth map<br/>(H, W, 1)"]

    style ENC fill:#dbeafe,stroke:#2563eb
    style DEC fill:#fef3c7,stroke:#d97706
    style DEPTH fill:#dcfce7,stroke:#16a34a
```

عمق هر چیزی V3 结 کدگر, فقط آموزش DPT سبک کدگر.

### چرا فقط یک تصویر می تواند عمق ایجاد کند

یک张 2D 图像 حاوی بسیاری از نشانه های یک منظره مرتبط با عمق:

- **Perspective** 3D 中的平行线在 2D 中会收──
- **Texture gradient**  سطح دور دارای بافت کوچکتر و فشرده تر است.
- **Occlusion order** اجسام نزدیک تر، اجسام دورتر را می پوشاند.
- **Size constancy** 已知物体 (ماشین ها) ارائه مقیاس نزدیک است.
- **Atmospheric perspective** در صحنه های بیرونی، اشیاء دور دور به نظر می رسند

در آموزش بر روی میلیاردها تصویر، ViT این نشانه ها را به خود می گیرد. به محض اینکه داده های کافی وجود داشته باشد، ریخته پشتی کافی قوی، عمق یک قطبی حتی بدون نظارت 3D آشکار، می تواند دقت منطقی را به دست آورد.

### عمق تک قطبی نمیتونه چیکار کنه

- 时无内在或场景中的已知对象 时无法得到 **absolute metric scale**✿ شبکه می تونه فاصله اش دو برابر باشه، ولی نمی تونه که یک متر یا ده متر فاصله باشه
- **Occluded geometry**پشت صندلی نمیشه دید، نمیشه حدس زد
- **真正无 texture / reflective surfaces** آینه ها٬ شیشه٬ دیوارهای یکسره٬ شبکه٬ گزارش می دهد که به نظر می رسد عمق منطقی اما اشتباه٬

### 2026 سال عمق هرچیز V3

- استفاده原生 DINOv2 ViT-L/14 作为编码器(结)
- دیکوتر DPT
- در دو عکس از منابع مختلف قرار گرفته است.
-  قادر از**任意数量的 visual inputs 中预测空间一致的 geometry，无论是否已知 camera poses**
- در عمق یک منظره, هندسه هر منظره, نمایش بصری, تخمین موقعیت دوربین, بالا به SOTA

این مدل 2026 است که باید به طور کامل مورد استفاده قرار گیرد.

### مارگولد  با استفاده از انتشار عمق

Marigold(Ke et al., CVPR 2024) خواهد تخمین عمق 重新表述为 مشروط تصویر به تصویر انتشار。Conditioning:RGB。Target:depth map。استفاده از پیش از آموزش Stable Diffusion 2 U-Net 作为脊柱。输出深度地图 在对象边界处格外清晰。权衡:inference比 feed-forward models 更慢(10-50 个 个 个 个 个 否定步骤)。

### درونی و دوربین سوراخ

بايد عمق داشته باشه`d``(u, v)`提升为 دوربین نقاط مرکزی 3D نقطه `(X, Y, Z)`:

```math
\begin{aligned}
f_x, f_y, c_x, c_y &= \text{相机内参} \\
X &= (u - c_x) \cdot d / f_x \\
Y &= (v - c_y) \cdot d / f_y \\
Z &= d
\end{aligned}
```

درونی از متا داده های EXIF٬ الگوی کالیبریشن، یا محاسبات یک قطبی درونی ((Perspective Fields٬UniDepth) ٬ بدون درونی ٬ شما هنوز هم می توانید فرض کنید که نقطه اصلی ۶۰ تا ۷۰ درجه FOV٬ نقطه اصلی در مرکز تصویر واقع شده است٬ نقطه رنگ بر روی ابر٬٬ این برای تصویرسازی مناسب است، اما برای اندازه گیری مناسب نیست٬٬

### ارزیابی

دو معیار متریک:

- **AbsRel**(خطای نسبی مطلق):`mean(|d_pred - d_gt| / d_gt)`△越低越好。 مدل های درجه تولید معمولاً 0.05 تا 0.1♦
- **delta < 1.25**(درست بودن حد):满足 `max(d_pred/d_gt, d_gt/d_pred) < 1.25`                                                                                                                                                                                                                                                              

对于相对深度 ((عمق هرچیزی V3、MiDaS),评估 با استفاده از این دو متریک مقیاس و تغییر نامتغیر 版本。


```figure
depth-sweep
```

## ساخت و ساز

### 步骤 1: اندازه گیری عمق

```python
import torch

def abs_rel_error(pred, target, mask=None):
    if mask is not None:
        pred = pred[mask]
        target = target[mask]
    return (torch.abs(pred - target) / target.clamp(min=1e-6)).mean().item()


def delta_accuracy(pred, target, threshold=1.25, mask=None):
    if mask is not None:
        pred = pred[mask]
        target = target[mask]
    ratio = torch.maximum(pred / target.clamp(min=1e-6), target / pred.clamp(min=1e-6))
    return (ratio < threshold).float().mean().item()
```

در ارزیابی 前,始终 ماسک 无效的深度像素 ((صفر、NaN、شباع) ⋅

### 步骤 2:تحریف مقیاس و تغییر

برای مدل های عمق نسبی، در متریک های محاسبه پیش بینی به حقیقت کامل است.`a * pred + b = target`کمترین مربع ها را مناسب کنید:

```python
def align_scale_shift(pred, target, mask=None):
    if mask is not None:
        p = pred[mask]
        t = target[mask]
    else:
        p = pred.flatten()
        t = target.flatten()
    A = torch.stack([p, torch.ones_like(p)], dim=1)
    coeffs, *_ = torch.linalg.lstsq(A, t.unsqueeze(-1))
    a, b = coeffs[:2, 0]
    return a * pred + b
```

در ارزیابی MiDaS / عمق هرچیزی 时,先运行 `align_scale_shift`,再运行`abs_rel_error`

### مرحله 3: عمق را به ابر نقطه ای افزایش دهید

```python
import numpy as np

def depth_to_point_cloud(depth, intrinsics):
    H, W = depth.shape
    fx, fy, cx, cy = intrinsics
    v, u = np.meshgrid(np.arange(H), np.arange(W), indexing="ij")
    z = depth
    x = (u - cx) * z / fx
    y = (v - cy) * z / fy
    return np.stack([x, y, z], axis=-1)


depth = np.random.uniform(0.5, 4.0, (240, 320))
intr = (320.0, 320.0, 160.0, 120.0)
pc = depth_to_point_cloud(depth, intr)
print(f"point cloud shape: {pc.shape}  (H, W, 3)")
```

یک تابع، برای تمام برنامه های 3D بالا رفته قابل استفاده است.`.ply`, و در MeshLab یا CloudCompare باز شده

### مرحله 4: با استفاده از صحنه عمق مصنوعی آزمایش دود انجام دهید

```python
def synthetic_depth(size=96):
    yy, xx = np.meshgrid(np.arange(size), np.arange(size), indexing="ij")
    # Floor: linear gradient from near (top) to far (bottom)
    depth = 1.0 + (yy / size) * 4.0
    # Box in the middle: closer
    mask = (np.abs(xx - size / 2) < size / 6) & (np.abs(yy - size * 0.6) < size / 6)
    depth[mask] = 2.0
    return depth.astype(np.float32)


gt = torch.from_numpy(synthetic_depth(96))
pred = gt + 0.3 * torch.randn_like(gt)  # simulated prediction
aligned = align_scale_shift(pred, gt)
print(f"before align  absRel = {abs_rel_error(pred, gt):.3f}")
print(f"after align   absRel = {abs_rel_error(aligned, gt):.3f}")
```

### 步骤 5: عمق هرچیزی V3 使用方式(رجعت)

```python
import numpy as np
from transformers import pipeline
from PIL import Image

pipe = pipeline(task="depth-estimation", model="depth-anything/Depth-Anything-V2-Large-hf")

image = Image.open("street.jpg").convert("RGB")
out = pipe(image)
depth_np = np.array(out["depth"])
```

سه تا`out["depth"]`در این زمینه، در حال بررسی این موضوع، در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که در حال بررسی این موضوع است که آیا در حال بررسی این موضوع است که در حال بررسی این موضوع است که در حال بررسی این موضوع است که در مورد این موضوع در نظر گرفته شده است که آیا در مورد این موضوع در نظر گرفته شده است که آیا در مورد این موضوع در نظر گرفته شده است که آیا در مورد این موضوع در نظر گرفته شده است که آیا در مورد این موضوع در نظر گرفته شده است که آیا در مورد این موضوع در مورد چه چیزی است.

## استفاده

- **Depth Anything V3**(Meta AI / ByteDance, 2024-2026)  عمق نسبی ‬默认选择──生产中最快的 ViT-大脊椎模型──
- **Marigold**(ETH، 2024)  بهترین کیفیت بصری، انفرنس 慢。
- **UniDepth**(ETH, 2024)  عمق متریکی,并带 دوربین تخمین گذاری ذاتی
- **ZoeDepth**(Intel, 2023)  عمق متریکی؛ قدیمی تر، اما هنوز قابل اعتماد است.
- **MiDaS v3.1** میراث اما استقرار؛适合作为比较基线――

الگوی ادغام معمولی:

1. قاب RGB تا حالا رسيده
2. مدل عمق 生成 نقشه عمق
3. کشنده جعبه هاي توليدي شده
4. از طریق عمق، جعبه های مرکزی به 3D ارتقا می یابند؛ اگر ابر نقطه ای وجود داشته باشد، با هم می شوند.
5. 下游:آکسلوشن AR, برنامه ریزی مسیر, تخمین اندازه شی, جایگزینی استریو

 برای استفاده در زمان واقعی، عمق هر چیزی V2 کوچک ((INT8 مقادیر) در GPU مصرف کننده بالا به 518x518 می تواند به حدود 30 fps برسد.

## 交付

本课会生成:

- `outputs/prompt-depth-model-picker.md`                                                                                                                                                                                                                                                              
- `outputs/skill-depth-to-pointcloud.md` یک نقشه از عمق  مهارت ساخت ابرهای نقطه ای، درست پردازش ذاتی و هدایت`.ply`

## تمرین

1. **（Easy）**در سطح میز شما هر 10张图像上运行 深度 هر چیزی V2――将深度保存为灰度 PNGs并检查――找到预测深度 看看错误对象,并解释为什么单极线索 失败了――
2. **（Medium）**给定 Depth هرچیزی که V2 RGB + عمق باشد، به نقطه ابر افزایش می یابد و استفاده نمی شود `open3d`染──比较两个场景(室内/室外),并记录哪个看起来更可信──
3. **（Hard）**拍摄五对图像,每对只改变一个已知对象的位置 (例如,瓶向近处移动 30cm) ⋅ استفاده از UniDepth 在两张图像上预测测米特里深度――报告预测距离与真实30cm的差异――

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Monocular depth | "Single-image depth" | 从一帧 RGB 进行 depth estimation，不使用 stereo 或 LiDAR |
| Relative depth | "Ordered depth" | 没有真实世界单位的有序 z-values |
| Metric depth | "Absolute distance" | 以 metres 表示的 depth；需要 calibration 或使用 metric supervision 训练的 model |
| AbsRel | "Absolute relative error" | $\lvert d_{\text{pred}} - d_{\text{gt}} \rvert / d_{\text{gt}}$ 的平均值；标准 depth metric |
| Delta accuracy | "delta < 1.25" | prediction 位于 ground truth 25% 以内的 pixels 占比 |
| Pinhole camera | "fx, fy, cx, cy" | 用于将 (u, v, d) 提升到 (X, Y, Z) 的 camera model |
| DPT | "Dense Prediction Transformer" | 位于冻结 ViT encoders 之上的 conv-based decoder，用于 depth |
| DINOv2 backbone | "The reason it works" | 无需 depth labels 即可跨 domains 泛化的 self-supervised features |

## 延伸阅读

- [Depth Anything V3 paper page](https://depth-anything.github.io/) استفاده از کدگر DINOv2 SOTA عمق یک منظره
- [Marigold (Ke et al., CVPR 2024)](https://marigoldmonodepth.github.io/)  تخمین عمق انتشار بر اساس
- [UniDepth (Piccinelli et al., 2024)](https://arxiv.org/abs/2403.18913) 带 درونی 带 درونی 带 درونی
- [MiDaS v3.1 (Intel ISL)](https://github.com/isl-org/MiDaS) خط پایه نسبی عمق
- [DINOv3 blog post (Meta)](https://ai.meta.com/blog/dinov3-self-supervised-vision-model/) 提升 دقت عمق خانواده کدرها
