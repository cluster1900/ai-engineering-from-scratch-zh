# تشخیص نقطه کلیدی و تخمین موقعیت

> یک حالت یک گروه از نقاط کلیدی است. یک آشکارساز نقطه کلیدی یک بازتابگر نقشه گرما است.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 06 (Detection), Phase 4 Lesson 07 (U-Net)
**Time:** ~45 分钟

## هدف یادگیری
- 区分 بالا به پایین و پایین به بالا تخمین،并说明各自何时使用
- استفاده از هدف گوسین در هر نقطه کلید برای K 个 نقطه کلید نقشه های گرما بازپسین و نتیجه گیری 时提取 نقاط کلیدی
- توضیح بخش زمینه های ارتباط (PAF) و همچنین خطوط لوله پایین تا بالا  چگونه نقاط کلیدی را 关联成 مثال
- استفاده از MediaPipe Pose یا MMPose برای تخمین کلیدپوائنتی در سطح تولید، و درک فرمت تولید آنها

## 问题
وظایف کلیدی دارای بسیاری از نام ها: پوست انسان ((17 مفصل بدن) ٬ نقاط دید (۶۸ یا ۴۷۸ نقطه) ٬ دست ((۲۱ نقطه) ٬ پوست حیوانات٬ حالت اجسام رباتیک٬ نقاط دید آناتومی پزشکی٬ آنها هم با هم با یک ساختار مشترک هستند: در یک جسم 上检测 K 个离散点,并输出它们的 (x, y) هماهنگی٬

تخمین بندی پوزه ها: ضبط حرکت، برنامه های تناسب اندام، تجزیه و تحلیل ورزشی، کنترل حرکات، انیمیشن، آزمایش AR و درک رباتیک است.

工程问题在于尺度――单图、单人 Pose 是一个20ms 问题――人群中的多人 Pose 要在30fps 下运行,则是一个完全不同的结构问题――

## 概念
### بالا به پایین مقابل پایین به بالا

```mermaid
flowchart LR
    subgraph TD["Top-down pipeline"]
        A1["Detect person boxes"] --> A2["Crop each box"]
        A2 --> A3["Per-box keypoint model<br/>(HRNet, ViTPose)"]
    end
    subgraph BU["Bottom-up pipeline"]
        B1["One pass over image"] --> B2["All keypoint heatmaps<br/>+ association field"]
        B2 --> B3["Group keypoints into<br/>instances (greedy matching)"]
    end

    style TD fill:#dbeafe,stroke:#2563eb
    style BU fill:#fef3c7,stroke:#d97706
```

- **Top-down** پیش از بررسی مردم، دوباره برای هر محصول 运行 در هر فرد مدل نقطه کلیدی٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
- **Bottom-up** یک بار به جلو عبور 预测 تمام نقاط کلیدی 加一个协会场;再把它们分组──无论群体规模 如何,耗时恒定──

بالا- پایین (HRNet, ViTPose) = "准确率领先方案"؛ پایین- بالا (OpenPose, HigherHRNet) = "مشهد پرجمعیت" در میان صحنه های پرجمعیت (Intro-output) = "吞吐量-领先方案").

### بازگشت نقشه گرما

نه مستقیم برگشت`(x, y)`، بلکه برای هر نقطه کلیدی  پیش بینی یک `H x W`نقشه گرما، در مرکز موقعیت واقعی، یک نقطه گاسین وجود دارد.

```math
\text{target}[k, y, x] = \exp\left(-\frac{(x - \mathit{cx}_k)^2 + (y - \mathit{cy}_k)^2}{2 \sigma^2}\right)
```

در نتیجه، argmax هر نقشه گرما، مکان کلید نقطه پیش بینی است.

چرا نقشه های گرما نسبت به بازگشت مستقیم بهتر است: ساختار فضایی شبکه (conv feature map) طبیعی برای تولید فضای آماده است. اهداف گاسسی همچنین به عنوان یک عامل تنظیم کننده می شوند.

### موقعیت مکانی زیر پیکسل

Argmax                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            `dx = 0.25 * (heatmap[y, x+1] - heatmap[y, x-1])`به سمت همسایه های بالاتر حرکت کنید`dy`همینطور

### بخش زمینه های وابستگی (PAF)

OpenPose با استفاده از تکنیک های ارتباط پایین تا بالا استفاده می شود. برای هر نقطه کلیدی اتصال (به عنوان مثال شانه چپ تا لمبای چپ) ، پیش بینی یک میدان دو کانال، کدگذاری از یک نقطه به نقطه دیگر متری واحد است. باید شانه را با لمبای خود مرتبط کنید، تا در امتداد اتصال زوج های نامزد، PAF.

```
For each connection (limb):
  PAF channels: 2 (unit vector x, y)
  Line integral: sum over sample points of (PAF . line_direction)
  Higher integral = stronger match
```

این روش خوب است و نیازی به محصولات هر فرد ندارد تا بتواند به اندازه هر جمعیت گسترش یابد.

### نقاط کلیدی COCO

标准的 body-pose dataset: هر فرد 17 个关键点, با استفاده از PCK (%) Person of Correct Keypoints) و OKS (%) Oject Keypoint Similarity (%) به عنوان متریکها.

### 2D vs 3D

- **2D pose** هماهنگی تصویر؛                                                                                                                                                                                                                                                            
- **3D pose** هماهنگی جهان / دوربین; هنوز هم فعال است مطالعه جهتها.
  - با استفاده از یک MLP کوچک پیش بینی های 2D را به 3D بالا ببرد
  - 直接 از تصویر انجام بازگشت 3D ((PyMAF, MHFormer) 👇
  - تنظیمات چند منظره (CMU Panoptic) برای حقیقت زمینی استفاده می شود.


```figure
cv3-pose-heatmap
```

## ساختش
### 步骤 1: هدف نقشه گرما گاس

```python
import numpy as np
import torch

def gaussian_heatmap(size, cx, cy, sigma=2.0):
    yy, xx = np.meshgrid(np.arange(size), np.arange(size), indexing="ij")
    return np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * sigma ** 2)).astype(np.float32)

hm = gaussian_heatmap(64, 32, 32, sigma=2.0)
print(f"peak: {hm.max():.3f} at ({hm.argmax() % 64}, {hm.argmax() // 64})")
```

در طول محور کانال نقشه های گرمای هر نقطه کلیدی را جمع آوری کنید تا به طور کامل تنسور هدف را بدست آورید.

### 步骤 2: سر کوچک کلید

یک مدل سبک U-Net، از کانال های نقشه گرما K  استفاده می شود.

```python
import torch.nn as nn
import torch.nn.functional as F

class TinyKeypointNet(nn.Module):
    def __init__(self, num_keypoints=4, base=16):
        super().__init__()
        self.down1 = nn.Sequential(nn.Conv2d(3, base, 3, 2, 1), nn.ReLU(inplace=True))
        self.down2 = nn.Sequential(nn.Conv2d(base, base * 2, 3, 2, 1), nn.ReLU(inplace=True))
        self.mid = nn.Sequential(nn.Conv2d(base * 2, base * 2, 3, 1, 1), nn.ReLU(inplace=True))
        self.up1 = nn.ConvTranspose2d(base * 2, base, 2, 2)
        self.up2 = nn.ConvTranspose2d(base, num_keypoints, 2, 2)

    def forward(self, x):
        h1 = self.down1(x)
        h2 = self.down2(h1)
        h3 = self.mid(h2)
        u1 = self.up1(h3)
        return self.up2(u1)
```

输入 `(N, 3, H, W)`, صادرات`(N, K, H, W)`✿ از دست دادن در مورد اهداف گاسسی در هر پیکسل MSE✿

### 步骤 3: نتیجه گیری  استخراج نقاط کلیدی

```python
def heatmap_to_coords(heatmaps):
    """
    heatmaps: (N, K, H, W)
    returns:  (N, K, 2) float coordinates in image pixels
    """
    N, K, H, W = heatmaps.shape
    hm = heatmaps.reshape(N, K, -1)
    idx = hm.argmax(dim=-1)
    ys = (idx // W).float()
    xs = (idx % W).float()
    return torch.stack([xs, ys], dim=-1)

coords = heatmap_to_coords(torch.randn(2, 4, 32, 32))
print(f"coords: {coords.shape}")  # (2, 4, 2)
```

در اینفرنس 时只需要一行── برای اصلاح زیر پیکسل ها، در argmax 周围插值──

### 步骤 4: مجموعه داده های کلیدی مصنوعی

خیلی ساده: در پارچه سفید بالا چهار نقطه را نقاشی کنید،并学习预测它们――

```python
def make_synthetic_sample(size=64):
    img = np.ones((3, size, size), dtype=np.float32)
    rng = np.random.default_rng()
    kps = rng.integers(8, size - 8, size=(4, 2))
    for cx, cy in kps:
        img[:, cy - 2:cy + 2, cx - 2:cx + 2] = 0.0
    hms = np.stack([gaussian_heatmap(size, cx, cy) for cx, cy in kps])
    return img, hms, kps
```

این کار به اندازه کافی ساده است، مدل کوچولو یک دقیقه بعد می تونه درس بخونه

### مرحله 5: آموزش

```python
model = TinyKeypointNet(num_keypoints=4)
opt = torch.optim.Adam(model.parameters(), lr=3e-3)

for step in range(200):
    batch = [make_synthetic_sample() for _ in range(16)]
    imgs = torch.from_numpy(np.stack([b[0] for b in batch]))
    hms = torch.from_numpy(np.stack([b[1] for b in batch]))
    pred = model(imgs)
    # Upsample pred to full resolution
    pred = F.interpolate(pred, size=hms.shape[-2:], mode="bilinear", align_corners=False)
    loss = F.mse_loss(pred, hms)
    opt.zero_grad(); loss.backward(); opt.step()
```

## استفاده کن
- **MediaPipe Pose** تخمینگر پوزی تولید درجه گوگل؛ ارائه زمان اجرا WebGL + موبایل، تاخیر کمتر از 10ms。
- **MMPose**(OpenMMLab)  کل面的研究代码库;包含每种SOTA معماری 及预训重量──
- **YOLOv8-pose** 最快的 real-time چند نفره، با استفاده از تک بار پیش رفتن
- **transformers HumanDPT / PoseAnything** با استفاده از رویکردهای زبان بینایی جدید با استفاده از موضع لغات باز (任意对象、任意关键点集合)

## تحویلش بده
本课产 出:

- `outputs/prompt-pose-stack-picker.md` یک پرامپت، قابل توجه به تاخیر٬ اندازه جمعیت، و همچنین 2D در مقابل 3D  نیاز انتخاب MediaPipe / YOLOv8-pose / HRNet / ViTPose。
- `outputs/skill-heatmap-to-coords.md` یک مهارت برای نوشتن هر مدل پوزی تولید می شود تا زیر پیکسل های نقشه گرما-برای هماهنگی روتین استفاده می شود.

## تمرین
1. **(Easy)**در مجموعه داده های مصنوعی 4 نقطه 上训练 کوچک مدل کلیدپوائنٹ― گزارش 200 مرحله 后 پیش بینی شده با اشتباه L2 میانگین بین کلیدپوائنت های واقعی―
2. **(Medium)**添加亚像素精炼:给定 argmax位置,沿 x 和 y 方向使用邻近像素 拟合1D抛物线――报告对整数 argmax的精度增
3. **(Hard)**构建 مجموعه داده های مصنوعی دو نفری که هر تصویر از آن دو نمونه الگوی ۴ نکته را نشان می دهد٬ آموزش یک لوله پایین تا بالا با PAFs، پیش بینی کدام نقطه کلیدی  تعلق دارد، و ارزیابی OKS٬

## 关键术语
| Term | 人们怎么说 | 它实际是什么意思 |
|------|----------------|----------------------|
| Keypoint | "一个 landmark" | object 上的一个特定有序点（joint、corner、feature） |
| Pose | "skeleton" | 属于一个 instance 的一组有序 keypoints |
| Top-down | "先 detect，再 pose" | Two-stage pipeline：person detector + per-crop keypoint model；准确率最高 |
| Bottom-up | "先 pose，后 group" | Single-pass all-keypoint prediction + grouping；在 crowd size 上耗时恒定 |
| Heatmap | "Gaussian target" | 每个 keypoint 一个 H x W tensor，峰值位于真实位置；首选的 Regression target |
| PAF | "Part Affinity Field" | 编码 limb directions 的 2-channel unit vector field；用于把 keypoints 分组为 instances |
| OKS | "Keypoint IoU" | Object Keypoint Similarity；COCO 的 pose metric |
| HRNet | "High-Resolution Net" | 主流 top-down keypoint architecture；全程保留 high-res features |

## 延伸阅读
- [OpenPose (Cao et al., 2017)](https://arxiv.org/abs/1812.08008) استفاده از PAFs از پایین به بالا; هنوز هم بهترین توضیح مواد این روش است
- [HRNet (Sun et al., 2019)](https://arxiv.org/abs/1902.09212) از بالا به پایین 参考架构
- [ViTPose (Xu et al., 2022)](https://arxiv.org/abs/2204.12484) استفاده از ساده ViT  به عنوان ستون فقرات پوز; در بسیاری از معیار 上是当前 SOTA
- [MediaPipe Pose](https://developers.google.com/mediapipe/solutions/vision/pose_landmarker) تولید درجه در زمان واقعی;2026 سال部署 سریع ترین دسته
