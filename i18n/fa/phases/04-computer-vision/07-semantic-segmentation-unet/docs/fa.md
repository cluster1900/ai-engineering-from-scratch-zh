# بخش بندی معنوی  U-Net

> تقسیم بندی برای هر پیکسل است  طبقه بندی انجام می شود  U-Net 通过将下采样编码与上采样解码器 配对, و بین این دو ارتباط را رد کنید, تا این موضوع قابل اجرا شود 

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 03 (CNNs), Phase 4 Lesson 04 (Image Classification)
**Time:** ~75 minutes

## هدف یادگیری
- 区分语义、实例 和泛光细分化,并为给定问题选择正确任务
- در PyTorch از صفر ساخت U-Net، حاوی کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کدهای کُنده کدهای کُنده کُنده کدهای کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُنده کُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُُ
- 实现 پیکسل های هوشمند عبور انتروپی、Dice از دست دادن، و همچنین در حال حاضر پزشکی و صنعتی بخشیدن به کاهش متفق ترکیب
- 按类 解读 IoU 和 Dice متریک،并诊断低分是来自小物体回忆、حدود دقت،还是类失衡

## 问题
طبقه بندی برای هر تصویر 输出一个标签―― تشخیص برای هر تصویر 输出少量框―― phânگی برای هر پیکسل 输出一个标签――对于大小为`H x W`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`H x W`(مناطق) یا `H x W x N_instances`این به معنی هر تصویر میلیون ها پیش بینی دارد نه یک

ساختار بخش بندی توضیح می دهد که چرا تقریبا تمام چشم انداز پیش بینی فشرده را پشتیبانی می کند. محصولات: تصویربرداری پزشکی (ماسک تومور) ، رانندگی مستقل (راه، مسیر، موانع) ، ماهواره (پات بنایی، مرز محصولات) ، تجزیه و تحلیل اسناد (مناطق طرح) ، رباتیک (مناطق قابل درک) ، این وظایف نمی توانند به یک شی عبور کنند. یک جعبه را نقاشی کنید تا حل شود. آنها نیاز به یک شکل دقیق دارند.

 مشکل ساخت و ساز ساده است، اما حل آن ساده نیست: شما نیاز به شبکه دارید و همزمان زمینه جهانی تصویر را ببینید.

## 概念
### 语义 vs 实例 vs 全景

```mermaid
flowchart LR
    IN["Input image"] --> SEM["Semantic<br/>(pixel → class)"]
    IN --> INS["Instance<br/>(pixel → object id,<br/>only foreground classes)"]
    IN --> PAN["Panoptic<br/>(every pixel → class + id)"]

    style SEM fill:#dbeafe,stroke:#2563eb
    style INS fill:#fef3c7,stroke:#d97706
    style PAN fill:#dcfce7,stroke:#16a34a
```

- **Semantic**نشان دادن این پیکسل جاده است، اون پیکسل ماشین است. دو ماشین در کنار هم به یک بلوک تبدیل شده اند.
- **Instance**نشان دادن  این پیکسل ماشین شماره 3 است،  این پیکسل ماشین شماره 5 است.
- **Panoptic**هر پیکسل یک برچسب کلاس و هر مثال یک شناسه منحصر به فرد را دریافت می کند، چیزهای و چیزها به بخش هایی تقسیم می شوند.

本课涵盖语义――下一课( ماسک R-CNN)涵盖 مثال――

### شکل U-Net

```mermaid
flowchart LR
    subgraph ENC["Encoder (contracting)"]
        E1["64<br/>H x W"] --> E2["128<br/>H/2 x W/2"]
        E2 --> E3["256<br/>H/4 x W/4"]
        E3 --> E4["512<br/>H/8 x W/8"]
    end
    subgraph BOT["Bottleneck"]
        B1["1024<br/>H/16 x W/16"]
    end
    subgraph DEC["Decoder (expanding)"]
        D4["512<br/>H/8 x W/8"] --> D3["256<br/>H/4 x W/4"]
        D3 --> D2["128<br/>H/2 x W/2"]
        D2 --> D1["64<br/>H x W"]
    end
    E4 --> B1 --> D4
    E1 -. skip .-> D1
    E2 -. skip .-> D2
    E3 -. skip .-> D3
    E4 -. skip .-> D4
    D1 --> OUT["1x1 conv<br/>classes"]

    style ENC fill:#dbeafe,stroke:#2563eb
    style BOT fill:#fef3c7,stroke:#d97706
    style DEC fill:#dcfce7,stroke:#16a34a
```

کدگر خواهد شد محل وقوع فضایی  کاهش نصف چهار بار,并将 کانال 翻倍――Decoder 反向执行:将空间分辨率 翻倍四次,并将 کانال 减半――Skip connections 会在每个分辨率上将匹配的 کدگر ویژگی های با ویژگی های کدگر 进行 concatenate──最终的1x1 conv 在全分辨率下将`64 -> num_classes`

چرا اتصال ها را رد کردن ضروری است: وقتی دیکودر 尝试 برای تولید پیش بینی های سطح پیکسل 时, آن را فقط می بینید نقشه های ویژگی های بسیار کوچک. 没有跳,它无法精确定位边缘,因为这些信息已经在码器中被压缩掉了.

### نقل شده در مقابل نمونه بالا دو خطی

کدگر باید ابعاد فضایی را گسترش دهد.

- **Transposed convolution**(`nn.ConvTranspose2d`)  قابل یادگیری نمونه بالا  默认方案 U-Net در تاریخ  اگر قدم و اندازه هسته را نمی توان جدا کرد، ممکن است آثار شطرنج صفحه ایجاد شود
- **Bilinear upsample + 3x3 conv** نمایه ساده 后一个 conv── آثار بیشتر کمتر، پارامترهای کمتر،现在是现代默认方案──

در پروژه های عملی هم می توان دید. برای اولین U-Net، بیلیونیر بهتر است.

### پکسل شبکه بالا

برای شامل شدن$C$个类的语义 phân đoạn,نموذج تولید`(N, C, H, W)`✿ هدف هم هست`(N, H, W)`, شامل شناسه های کلاس کامل است.

```math
\text{Loss} = \mathop{\mathrm{mean}}\limits_{(n, h, w)} \left[ -\log\left( \mathop{\mathrm{softmax}}(\text{logits}[n, :, h, w])[\text{target}[n, h, w]] \right) \right]
```

پیتورچ 中的`F.cross_entropy`‫در اصل زندگی این شکل رو پردازش می کنم ‫نمیخوام شکلش رو عوض کنم

### بازي بازي و چرا نياز به اين

در یک کلاس 占据 فریم، این اشتباه است. تصویربرداری پزشکی: 99% پس زمینه، 1٪ تومور)

از دست دادن آذرین با بهینه سازی مستقیم ماسک پیش بینی شده و ماسک واقعی برای حل این مشکل:

```math
\begin{aligned}
\mathop{\mathrm{Dice}}(p, y) &= \frac{2 \sum (p \cdot y)}{\sum p + \sum y + \epsilon} \\
\text{Dice}_{\text{loss}} &= 1 - \text{Dice}
\end{aligned}
```

در میان آنها`p`نقشه احتمالي سيگمايد/سفت ماكس`y`فقط وقتی که همپوشانی کامل می شود، خسارت فقط برای صفر است، چون این بر اساس نسبت، عدم تعادل کلاس نیست.

实践中, استفاده **combined loss**:

```math
L = L_{\text{cross\_entropy}} + \lambda \cdot L_{\text{dice}} \qquad (\lambda \approx 1)
```

کراس انترپی در آموزش  ابتدا ارائه یک درجه ثابت; این آموزش  پس از آموزش  تمرکز در شکل ماسک واقعی مناسب 上.

### متریک ارزیابی

- **Pixel accuracy** 预测 درست پکسل 百分比──计算便宜── با دقت در طبقه بندی مانند، در داده های نامتوازن 上会失效──
- **IoU per class** هر کلاس ماسک  در میان کلاس ها 求平均 = mIoU
- **Dice (F1 on pixels)** 类似 IoU$\text{Dice} = 2 \cdot \text{IoU} / (1 + \text{IoU})$❖ تصویربرداری پزشکی، بهتر است، قایق، رانندگی جامعه، بهتر است، بهتر است،
- **Boundary F1**  اندازه گیری مرز های پیش بینی شده با نزدیک بودن مرز های واقعی زمین، حتی اگر تغییر کوچک نیز مجازات می شود.

 گزارش IoU در هر کلاس، نه فقط mIoU.  متوسط IoU تنها 15٪ را پوشش می دهد، در حالی که 9 کلاس دیگر 85٪ را پوشش می دهد.

### قطعنامه ورودی 权衡

کدگر U-Net قرار گیری را به نصف کاهش می دهد چهار بار، بنابراین فقط ورودی می تواند 16 整除时,skip اتصال 才能精确对齐.`H * W * C_max`缩放, در 1024x1024 且瓶为 1024 时,前传 已经会使用数GBVRAM

دو راه حل استاندارد:
1. کاشی ورودی  处理带  256×256 کاشی را پوشش دهید و سپس بخیه کنید.
2. با استفاده از پیچیدگی های گسترده  جایگزین گوشه بطری، در حفظ رزولوشن فضایی بالاتر در عین حال گسترش میدان گیرنده (خاندان DeepLab)

برای مدل اول، با استفاده از ورودی 256x256 و 64-چانل U-Net می توان در 8 GB VRAM بالا را راحت تر تمرین کرد.


```figure
segmentation-flood
```

## ساختش
### 步骤 1: بلاک کدرها

两个3×3 کنو،带批量规范和 ReLU――第一 con 改变频道数;第二保持不变――

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

class DoubleConv(nn.Module):
    def __init__(self, in_c, out_c):
        super().__init__()
        self.net = nn.Sequential(
            nn.Conv2d(in_c, out_c, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(out_c),
            nn.ReLU(inplace=True),
            nn.Conv2d(out_c, out_c, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(out_c),
            nn.ReLU(inplace=True),
        )

    def forward(self, x):
        return self.net(x)
```

این بلوک در تمام طول استفاده میشه`bias=False`به خاطر این که بیتا BN قبلاً با تعصب برخورد کرده است.

### 步骤 2: بلوک های پایین و بالا

```python
class Down(nn.Module):
    def __init__(self, in_c, out_c):
        super().__init__()
        self.net = nn.Sequential(
            nn.MaxPool2d(2),
            DoubleConv(in_c, out_c),
        )

    def forward(self, x):
        return self.net(x)


class Up(nn.Module):
    def __init__(self, in_c, out_c):
        super().__init__()
        self.up = nn.Upsample(scale_factor=2, mode="bilinear", align_corners=False)
        self.conv = DoubleConv(in_c, out_c)

    def forward(self, x, skip):
        x = self.up(x)
        if x.shape[-2:] != skip.shape[-2:]:
            x = F.interpolate(x, size=skip.shape[-2:], mode="bilinear", align_corners=False)
        x = torch.cat([skip, x], dim=1)
        return self.conv(x)
```

فقط چک چک شکل فضایی`shape[-2:]`) می توان اندازه ها را پردازش کرد`F.interpolate`در حال حاضر در حال حاضر در حال حاضر در حال بررسی این نوع تفاوت ها در حالت کامل است.

### 步骤 3: شبکه ی U-Net

```python
class UNet(nn.Module):
    def __init__(self, in_channels=3, num_classes=2, base=64):
        super().__init__()
        self.inc = DoubleConv(in_channels, base)
        self.d1 = Down(base, base * 2)
        self.d2 = Down(base * 2, base * 4)
        self.d3 = Down(base * 4, base * 8)
        self.d4 = Down(base * 8, base * 16)
        self.u1 = Up(base * 16 + base * 8, base * 8)
        self.u2 = Up(base * 8 + base * 4, base * 4)
        self.u3 = Up(base * 4 + base * 2, base * 2)
        self.u4 = Up(base * 2 + base, base)
        self.outc = nn.Conv2d(base, num_classes, kernel_size=1)

    def forward(self, x):
        x1 = self.inc(x)
        x2 = self.d1(x1)
        x3 = self.d2(x2)
        x4 = self.d3(x3)
        x5 = self.d4(x4)
        x = self.u1(x5, x4)
        x = self.u2(x, x3)
        x = self.u3(x, x2)
        x = self.u4(x, x1)
        return self.outc(x)

net = UNet(in_channels=3, num_classes=2, base=32)
x = torch.randn(1, 3, 256, 256)
print(f"output: {net(x).shape}")
print(f"params: {sum(p.numel() for p in net.parameters()):,}")
```

شکل خروجی`(1, 2, 256, 256)` با اندازه فضایی ورودی مشابه، شامل `num_classes`个 کانال――在 `base=32`حدود ۷٫۷ میلی متر پارامتر

### مرحله 4: خسارت

```python
def dice_loss(logits, targets, num_classes, eps=1e-6):
    probs = F.softmax(logits, dim=1)
    targets_one_hot = F.one_hot(targets, num_classes).permute(0, 3, 1, 2).float()
    dims = (0, 2, 3)
    intersection = (probs * targets_one_hot).sum(dim=dims)
    denom = probs.sum(dim=dims) + targets_one_hot.sum(dim=dims)
    dice = (2 * intersection + eps) / (denom + eps)
    return 1 - dice.mean()


def combined_loss(logits, targets, num_classes, lam=1.0):
    ce = F.cross_entropy(logits, targets)
    dc = dice_loss(logits, targets, num_classes)
    return ce + lam * dc, {"ce": ce.item(), "dice": dc.item()}
```

Dice 按类 计算后再平均 `eps`防止 دسته 中缺失某些类 时出现除零──

### مرحله 5: اندازه گیری IoU

```python
@torch.no_grad()
def iou_per_class(logits, targets, num_classes):
    preds = logits.argmax(dim=1)
    ious = torch.zeros(num_classes)
    for c in range(num_classes):
        pred_c = (preds == c)
        true_c = (targets == c)
        inter = (pred_c & true_c).sum().float()
        union = (pred_c | true_c).sum().float()
        ious[c] = (inter / union) if union > 0 else torch.tensor(float("nan"))
    return ious
```

返回长度为 C's ویکتور。`nan`标记批 中缺失类  计算 mIoU 时不要把这些值纳入平均――

### 步骤 6: مجموعه داده های مصنوعی برای تأیید کامل

در رنگین زمینه ها شکل تولید می شود، شبکه باید شکل را یاد بگیرد، نه رنگ پیکسل ها.

```python
import numpy as np
from torch.utils.data import Dataset, DataLoader

def synthetic_segmentation(num_samples=200, size=64, seed=0):
    rng = np.random.default_rng(seed)
    images = np.zeros((num_samples, size, size, 3), dtype=np.float32)
    masks = np.zeros((num_samples, size, size), dtype=np.int64)
    for i in range(num_samples):
        bg = rng.uniform(0, 1, (3,))
        images[i] = bg
        masks[i] = 0
        num_shapes = rng.integers(1, 4)
        for _ in range(num_shapes):
            cls = int(rng.integers(1, 3))
            color = rng.uniform(0, 1, (3,))
            cx, cy = rng.integers(10, size - 10, size=2)
            r = int(rng.integers(4, 12))
            yy, xx = np.meshgrid(np.arange(size), np.arange(size), indexing="ij")
            if cls == 1:
                mask = (xx - cx) ** 2 + (yy - cy) ** 2 < r ** 2
            else:
                mask = (np.abs(xx - cx) < r) & (np.abs(yy - cy) < r)
            images[i][mask] = color
            masks[i][mask] = cls
        images[i] += rng.normal(0, 0.02, images[i].shape)
        images[i] = np.clip(images[i], 0, 1)
    return images, masks


class SegDataset(Dataset):
    def __init__(self, images, masks):
        self.images = images
        self.masks = masks

    def __len__(self):
        return len(self.images)

    def __getitem__(self, i):
        img = torch.from_numpy(self.images[i]).permute(2, 0, 1).float()
        mask = torch.from_numpy(self.masks[i]).long()
        return img, mask
```

سه کلاس: پس زمینه (0)٬ دایره ها (1)٬ مربع (2)٬ شبکه ها باید شکل های مختلف را یاد بگیرند٬

### مرحله 7: حلقه آموزش

```python
def train_one_epoch(model, loader, optimizer, device, num_classes):
    model.train()
    loss_sum, total = 0.0, 0
    iou_sum = torch.zeros(num_classes)
    for x, y in loader:
        x, y = x.to(device), y.to(device)
        logits = model(x)
        loss, _ = combined_loss(logits, y, num_classes)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        loss_sum += loss.item() * x.size(0)
        total += x.size(0)
        iou_sum += iou_per_class(logits, y, num_classes).nan_to_num(0)
    return loss_sum / total, iou_sum / len(loader)
```

در مجموعه داده های مصنوعی 上运行 10-30 دوره، مشاهده mIoU کلاس های شکل 爬升到 0.9 以上──注意,`nan_to_num(0)`会把批中缺失类当作零; به منظور بدست آوردن دقیق per class IoU, در مرحله ارزیابی 应根据 حضور انجام ماسک,并跨批使用 `torch.nanmean`، نه در اینجا مستقیم متوسط

## استفاده کن
برای تولید،`segmentation_models_pytorch`("smp") با استفاده از هر گونه مشعل دید یا زمان ستون فقرات 封装了所有标准分割架构──三行代码:

```python
import segmentation_models_pytorch as smp

model = smp.Unet(
    encoder_name="resnet34",
    encoder_weights="imagenet",
    in_channels=3,
    classes=3,
)
```

实际工作中 همچنین ارزش درک کردن:
- **DeepLabV3+**استفاده از کنوانس های گسترده  جایگزین بر اساس نمونه گیری حداکثر پول، باعث می شود گلو بطن  حفظ وضوح؛ در ماهواره و رانندگی داده ها 上边界更快──
- **SegFormer**将 conv encoder 替换为层次变压器; در بسیاری از معیار ها 上是当前 SOTA。
- **Mask2Former**-**OneFormer**در معماری واحد 中统一 معنوی、 نمونه 和 بخش بندی پانوپتیک

این یکی در`smp`یا`transformers`در میان می توان به عنوان جایگزین های افت،并 استفاده از همان بارگذاری داده ها.

## تحویلش بده
本课产 出:

- `outputs/prompt-segmentation-task-picker.md` یک پرامپت، برای انتخاب بین بخش بندی معنوی، نمونه و پانوپتیک، و برای معماری نامگذاری وظیفه ای استفاده می شود.
- `outputs/skill-segmentation-mask-inspector.md` یک مهارت برای گزارش توزیع کلاسها  آمار ماسک پیش بینی شده و همچنین کلاس های پیش بینی نشده یا مرزی

## تمرین
1. **(Easy)**برای انجام وظیفه بخش بندی دوگانه ((پیش زمینه در مقابل پس زمینه)`bce_dice_loss` در مجموعه داده های دو طبقه مصنوعی 上验证، در پیش زمینه تنها 5% پیکسل ها را تشکیل می دهد 时, مجموعی از دست دادن نسبت به تک تک قبل از زمان 收更快.
2. **(Medium)**.`nn.Upsample + conv`اپ بلوک 替换为 `nn.ConvTranspose2d`در مجموعه داده های مصنوعی 上 train二者并比较 mIoU。观察 نقل شده-conv 版本中 چکربورد آثار هنری 出现位置。
3. **(Hard)**选取一个真实细分数据集 ((Oxford-IIIT حیوانات خانگی、شهرها mini split,或一个医学子集),并将 U-Net 训练到距离 `smp.Unet`اشاره نه بیش از 2 امتیاز IoU¬ گزارش در هر کلاس IoU،并识别哪些类从向损失中加入 Dice 获取最多――

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Semantic segmentation | “标注每个 pixel” | 对每个 pixel 进行 C classes 的 Classification；同一 class 的 instances 会合并 |
| Instance segmentation | “标注每个 object” | 分离同一 class 的不同 instances；仅 foreground |
| Panoptic segmentation | “Semantic + instance” | 每个 pixel 得到一个 class；每个 thing instance 还得到一个唯一 id |
| Skip connection | “U-Net bridge” | 将 encoder features concatenate 到匹配 resolution 的 decoder features 中；保留 high-frequency detail |
| Transposed conv | “Deconvolution” | 可学习的 upsampling；可能产生 checkerboard artifacts |
| Dice loss | “Overlap loss” | 1 - 2|A ∩ B| / (|A| + |B|)；直接优化 mask overlap，并且对 class imbalance 鲁棒 |
| mIoU | “Mean intersection over union” | 跨 classes 平均 IoU；segmentation 的 community-standard metric |
| Boundary F1 | “Boundary accuracy” | 只在 boundary pixels 上计算的 F1 score；对 precision-critical tasks 很重要 |

## 延伸阅读
- [U-Net: Convolutional Networks for Biomedical Image Segmentation (Ronneberger et al., 2015)](https://arxiv.org/abs/1505.04597) کاغذ اصلی؛ همه می توانند شکل را در صفحه دوم تکرار کنند
- [Fully Convolutional Networks (Long et al., 2015)](https://arxiv.org/abs/1411.4038) 首个将分割 变成 پایان تا پایان مشکل کنو
- [segmentation_models_pytorch](https://github.com/qubvel/segmentation_models.pytorch) بخش بندی تولید؛ شامل تمام معماری استاندارد و تمام معیارهای از دست دادن
- [Lessons learned from training SOTA segmentation (kaggle.com competitions)](https://www.kaggle.com/code/iafoss/carvana-unet-pytorch) 讲解为什么 TTA                                                                                                                                                                                                                                                           
