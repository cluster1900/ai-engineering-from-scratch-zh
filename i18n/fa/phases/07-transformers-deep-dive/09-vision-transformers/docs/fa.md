# ترانسفورماتورهای بینایی (ViT)

> یک تصویر توسط یک پیچ تشکیل شده است. یک جمله توسط یک نماد تشکیل شده است.

**Type:** Build
**Languages:** Python, Rust
**先修要求:**مرحله 7 · 05 (ترانسفارمر کامل) ، مرحله 4 · 03 (CNNs) ، مرحله 4 · 14 (ترانسفارمر های دید)
**Time:** ~45 minutes

## 问题

در سال 2020، دید رایانه ای اساسا به معنای کنولوشن است.

Dosovitskiy et al. (2020) An Image is Worth 16x16 Words نشان می دهد که شما می توانید کاملا از کنولسیون خلاص شوید。 تصاویر را به پیچ های بزرگ ثابت برش دهید، هر پیچ را به یک پیوند متصل کنید، دوباره این ترتیب را به یک کدگر ترانسفارمر معمولی ارسال کنید。 در مقیاس کافی زیر(ImageNet-21k پیش از تمرین یا بزرگتر، ViT می تواند متناسب و حتی فراتر از مدل های مبتنی بر ResNet باشد。

ViT آغاز یک روند بزرگ تر در سال 2026 است: یک ساختار، روش های مختلف.

تا سال 2026، ویت و جانشین های آن ((DeiT、Swin、DINOv2、ViT-22B、SAM 3) ، بخش عمده ای از دید را در اختیار گرفته اند.

## 概念

![Image → patches → tokens → transformer](../assets/vit.svg)

### مرحله 1  پیچ کردن

.`H × W × C`图像拆成一个 `N × (P·P·C)`序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序列 序 序 序 序 序列 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序 序                 序    `224 × 224`图像,`16 × 16`پیچ ها → 196 پیچ، هر کدام شامل 768 个值.

```
image (224, 224, 3) → 14 × 14 grid of 16x16x3 patches → 196 vectors of length 768
```

اندازه پچ ها کلیدی است. پچ های کوچکتر = نماد بیشتری.

### مرحله 2  ادغام خطی

یک ماتریک منحصر به فرد یاد گرفته شده هر یک از پیچ های ساده را به نمایش می گذارد`d_model`                                                                                                                                                                                                                                                              `P`قدم زدن`P`در پي تورچ اين در واقع اتفاق افتاده`nn.Conv2d(C, d_model, kernel_size=P, stride=P)`، فقط 2 قدم لازم براي انجامش

### 步骤 3  前置 `[CLS]`توکن، اضافه کردن جایگذاری

- در ابتدا يه چيز ديگه هم ياد بگيرم`[CLS]`نشان دهنده٬ حالت پنهان نهایی آن٬ به عنوان نشان دهنده تصویر برای طبقه بندی استفاده می شود٬
- 添加可学习的位置嵌入式 (ViT 原版) یا سینوسایدی 2D (后续变体)
- بعد از سال 2024، RoPE به موقعیت 2D گسترش یافته است، گاهی دیگر نیازی به پیوند آشکار نیست.

### 步骤 4  标准 ترانسفورماتور کدر

堆叠 L 个 `LayerNorm → Self-Attention → + → LayerNorm → MLP → +`بلوک ها، کاملا مشابه BERT، هیچ لایه ای خاص به دیدگاه ندارد، این نتیجه اصلی این مقاله در آموزش است.

### مرحله پنجم

对于 طبقه بندی:取 `[CLS]`حالت پنهان → خطی → نرم حداکثر.`[CLS]`, مستقیما استفاده از پیوند های پیوند شده

###  مهم تغییر

| Model | Year | Change |
|-------|------|--------|
| ViT | 2020 | 原始版本。固定 patch size，完整 global attention。 |
| DeiT | 2021 | Distillation；只用 ImageNet-1k 就能训练。 |
| Swin | 2021 | 使用 shifted windows 的层级结构。固定的 sub-quadratic 成本。 |
| DINOv2 | 2023 | Self-supervised（无 labels）。最好的通用 vision features。 |
| ViT-22B | 2023 | 22B 参数；scaling laws 适用。 |
| SigLIP | 2023 | ViT + language pair，sigmoid contrastive loss。 |
| SAM 3 | 2025 | Segment anything；ViT-Large + promptable mask decoder。 |

### چرا طول کشيد تا موفق بشه؟

ViT  نیاز به مقدار زیادی داده برای تطابق CNNs، زیرا آن را ندارد CNNs تحرک biases ((تغییر نامناسب  محلی) . اگر بیش از 100M از تصاویر برچسب شده یا قوی خود نظارت پیش تر آموزش, در همان محاسبه 下 CNNs  هنوز هم قوی تر.


```figure
n5-patch-stream
```

## ساختش

参见 `code/main.py`✿ ✿ پاک کردن ستدلب + پیوند خطی + بررسی های ذهنی٬٬ تمرین نمی کند٬ چون هر نوع ویتی به اندازه واقعی نیاز به پی تورتچ و تعداد ساعت های GPU دارد٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

### 步骤 1: تصویر جعلی

یک تصویر 24 × 24 RGB، استفاده کنید`(R, G, B)`نمایش لیست نمایش ها. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

### مرحله 2: پیچ کردن

```python
def patchify(image, P):
    H = len(image)
    W = len(image[0])
    patches = []
    for i in range(0, H, P):
        for j in range(0, W, P):
            patch = []
            for di in range(P):
                for dj in range(P):
                    patch.extend(image[i + di][j + dj])
            patches.append(patch)
    return patches
```

ترتیب راستر:按网格的行-主要 顺序排列──所有 ViT 都使用这种顺序──

### 步骤 3: پیوند خطی

هر تکه ي ساده رو به يک تکه ي تصادفي بزنيد`(patch_flat_size, d_model)`ماتریکس`[CLS]`后,验证输出 شکل 为 `(N_patches + 1, d_model)`

### مرحله 4: 统计真实ViT 的参数

打印 ViT-Base 参数:12 لایه、12 سر、d=768、پچ=16。 با ResNet-50(~25M) مقایسه。ViT-Base 大约是 ~86M。ViT-Large ~307M。ViT-Huge ~632M。

## استفاده کن

```python
from transformers import ViTImageProcessor, ViTModel
import torch
from PIL import Image

processor = ViTImageProcessor.from_pretrained("google/vit-base-patch16-224-in21k")
model = ViTModel.from_pretrained("google/vit-base-patch16-224-in21k")

img = Image.open("cat.jpg")
inputs = processor(img, return_tensors="pt")
out = model(**inputs).last_hidden_state   # (1, 197, 768): [CLS] + 196 patches
cls_emb = out[:, 0]                       # image representation
```

**DINOv2 embeddings 是 2026 年 image features 的默认选择。**结脊椎, آموزش یک سر کوچک زیادی. برای طبقه بندی, بازیابی, تشخیص, عنوان دادن استفاده می شود.

**Patch-size 选择。**小模型使用 16×16(ViT-B/16)。 پیش بینی چگالی (Density prediction)  تقسیم بندی (segmentation)  استفاده از 8×8 یا 14×14(SAM、DINOv2)。超大模型使用 14×14。

## تحویلش بده

参见 `outputs/skill-vit-configurator.md`◊ این مهارت خواهد بود بر اساس اندازه مجموعه داده ها٬ قطعنامه و بودجه محاسبه، برای وظیفه جدید دید  انتخاب یک ویرانت ViT و اندازه پیچ ◊

## تمرین

1. **Easy.**运行 `code/main.py` تایید پیچ 数量等于`(H/P) * (W/P)`,平 پیچ 维度等于 `P*P*C`
2. **Medium.**实现 2D sinusoidal موقعیت های داخلی، یعنی برای هر پیچ `row`و`col`创建 دو کد سینوسایدی مستقل، آنها را به هم پیوند دهید. آنها را به یک PyTorch ViT کوچک ارسال کنید و CIFAR-10 را با دقت ورودی های موقعیت پذیر مقایسه کنید.
3. **Hard.**构建 یک ViT3 لایه (PyTorch) ، با استفاده از پیچ های 4×4 در 1000 张 MNIST 图像上训练――测试精度――然后在同样 1000 张图像上加入 DINOv2 پیش آموزش(简化版:只训练编码器 根据掩盖补丁 预测补丁嵌入) ―― دقت آیا افزایش می یابد؟

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Patch | “vision-transformer token” | 图像中一个 `P × P × C` 区域的 pixel values 所组成的扁平 Vector。 |
| Patchify | “Chop + flatten” | 将图像切成不重叠的 patches，并将每个 patch flatten 成一个 Vector。 |
| `[CLS]` token | “图像摘要” | 添加在开头的可学习 token；它的最终 Embedding 是图像表示。 |
| Inductive bias | “模型预设的假设” | ViT 的 priors 比 CNNs 少；需要更多数据来弥补差距。 |
| DINOv2 | “Self-supervised ViT” | 使用 image augmentation + momentum teacher，在没有 labels 的情况下训练。2026 年最好的通用 image features。 |
| SigLIP | “CLIP 的继任者” | ViT + text encoder，使用 sigmoid contrastive loss 训练；在相同 compute 下优于 CLIP。 |
| Swin | “Windowed ViT” | 带有 local attention + shifted windows 的层级 ViT；sub-quadratic。 |
| Register tokens | “2023 trick” | 几个额外的可学习 tokens，用来吸收 attention sinks；可以改进 DINOv2 features。 |

## 延伸阅读

- [Dosovitskiy et al. (2020). An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale](https://arxiv.org/abs/2010.11929) ViT 论文。
- [Touvron et al. (2021). Training data-efficient image transformers & distillation through attention](https://arxiv.org/abs/2012.12877) DeiT。
- [Liu et al. (2021). Swin Transformer: Hierarchical Vision Transformer using Shifted Windows](https://arxiv.org/abs/2103.14030) سوين 
- [Oquab et al. (2023). DINOv2: Learning Robust Visual Features without Supervision](https://arxiv.org/abs/2304.07193) DINOv2。
- [Darcet et al. (2023). Vision Transformers Need Registers](https://arxiv.org/abs/2309.16588) DINOv2 修复方案
