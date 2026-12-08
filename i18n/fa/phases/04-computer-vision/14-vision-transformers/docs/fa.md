# ترانسفورماتورهای بینایی (ViT)

> به صورت یک کلمه، به صورت یک استاندارد تبدیل کنید.

**类型：**ساخت و ساز
**语言：**پیتون
**前置要求：**مرحله 7 درس 02 (خود توجه) ، مرحله 4 درس 04 (صنفی تصویر)
**时间：**45 دقیقه

## هدف یادگیری

- از صفر پیاده سازی پیوند پیوند٬ یادگیری پیوند موقعیت٬ نماد کلاس و بلوک های کدگر ترانسفورماتور، ساخت یک حداقل ViT
- توضیح اینکه چرا به نظر می رسید که به اطلاعات پیشگیری در سطح دریا نیاز دارد تا زمانی که DeiT و MAE ثابت نکردند که این طور نیست
- از دیدگاه های قبلی از معماری مقایسه ViT、Swin 和 ConvNeXt ((无先验、局部窗口注意、conv spine)
- استفاده کنید`timm`和标准 خطی-سوند / دقیق-آهنگ 流程,在小数据集上 دقیق-آهنگ 预训练 ViT

## 问题

در دهه گذشته، کنولوشن تقریباً یک مترادف برای دید رایانه ای است. CNN دارای تعصب های بسیار قوی است، از جمله محوریتی، تعادل ترجمه، هیچ کس فکر نمی کند که شما می توانید آنها را جایگزین کنید. سپس Dosovitskiy و همکاران (2020) ثابت می کند که یک ترانسفارمر معمولی که به طور مستقیم برای تدوین تکه های تصویر استفاده می شود، کاملاً از مکانیسم کنولوشن استفاده نمی کند، نیز می تواند در مقیاس کافی بزرگ متناسب باشد و حتی از بهترین CNN فراتر برود.

关键在于规模足够大──在 ImageNet-1k 上,ViT 输给了ResNet──先在 ImageNet-21k 或 JFT-300M 上预训,再在 ImageNet-1k 上细调的 ViT则超过它──当时的结论是:ترانسفارمر ها 缺少有用的先验,但可以从足够的数据中学习这些先验──后续工作 ((DeiT、MAE、DINO) نشان می دهد,只要训练配方正确,例如强增强,自我监督预训,蒸,ViT 在小数据上也可以训练很好──

تا سال 2026، خالص CNN در دستگاه های کناری همچنان در رقابت است، اما ترانسفورماتورها تقریبا تمام مسیرهای دیگر را هدایت می کنند: بخش بندی، تشخیص، کشف، کلاهک، RT-DETR، کلاهک، کلیپ، سیگلپ، ویدئو، ویدئو، ویدئوما، VJEPA، ساخت و ساز.

## 核心概念

### 流程

```mermaid
flowchart LR
    IMG["Image<br/>(3, 224, 224)"] --> PATCH["Patch embedding<br/>conv 16x16 s=16<br/>-> (768, 14, 14)"]
    PATCH --> FLAT["Flatten to<br/>(196, 768) tokens"]
    FLAT --> CAT["Prepend<br/>[CLS] token"]
    CAT --> POS["Add learned<br/>positional embed"]
    POS --> ENC["N transformer<br/>encoder blocks"]
    ENC --> CLS["Take [CLS]<br/>token output"]
    CLS --> HEAD["MLP classifier"]

    style PATCH fill:#dbeafe,stroke:#2563eb
    style ENC fill:#fef3c7,stroke:#d97706
    style HEAD fill:#dcfce7,stroke:#16a34a
```

七个步骤―― پیچ ها -> توکن ها -> توجه -> طبقه بندی کننده―― هر变体(DeiT、Swin、ConvNeXt、MAE پیش تمرین)都只改变其中的七步中的一个两个,其余保持不变――

### پیوند پیچ

اولین پیچ کلیدی است. کلرین اندازه 16، مرحله 16 است. بنابراین یک张 224x224 图像会变成 14x14 网格,由 16x16 پیچ تشکیل شده, هر پیچ مورد نیاز برای 768-dim دربودی است.

```
Input:  (3, 224, 224)
Conv (3 -> 768, k=16, s=16, no padding):
Output: (768, 14, 14)
Flatten spatial: (196, 768)
```

196 پچ = 196 توکنها. هر توکن دارای 768 تکه است.

### نماد کلاس

در序列前加上 یک متری آموخته:

```
tokens = [CLS; patch_1; patch_2; ...; patch_196]   shape (197, 768)
```

بعد از اين که از اين بلاک هاي ترانسفورماتور عبور کرديم`[CLS]`output=============================================================================================================================================================================================================================================================================================================================================================================================================================================================================================================================

### تعویض موقعیت

ترانسفورمرها 没有内置的空间位置概念―― برای هر نماد اضافه کردن یک متری آموخته شده:

```
tokens = tokens + learned_pos_embedding   (also shape (197, 768))
```

این ادغام یک پارامتر مدل است؛ تمرین مبتنی بر گرادینت می تواند آن را متناسب با ساختار تصویر 2D باشد.

### بلاک کدگر ترانسفورماتور

标准结构――خود توجه چند سر MLP٬ اتصال های باقیمانده٬ پیش از لایهNorm

```
x = x + MSA(LN(x))
x = x + MLP(LN(x))

MLP is two-layer with GELU: Linear(d -> 4d) -> GELU -> Linear(4d -> d)
```

ViT-B/16                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         

### چرا از قبل از LN استفاده می کنیم؟

早期 трансформатор ها 使用 post-LN(`x = LN(x + sublayer(x))`در صورت گرم شدن، تمرین بیش از 6-8 سطح بسیار دشوار است.`x = x + sublayer(LN(x))`) می توان در شرایط بدون گرمایش شبکه های عمیق تر را به طور مستحکم آموزش داد.

### اندازه ی پیچ 权衡

- 16×16 پیچ -> 196 توکن، استاندارد تنظیم شده
- 32x32 پچ -> 49 توکن، سریعتر اما رزولوشن کمتر
- 8x8 پچ ها -> 784 توکن, بیشتر دقیق, اما $O(n^2)$هزینه توجه 扩展性 بسیار متفاوت است.

پیچ های بزرگتر = نماد های کمتر = سریعتر اما جزئیات فضایی کمتر。SwinV2 در پنجره های سلسله مراتبی استفاده از پیچ های 4x4。

### DeiT در ImageNet-1k 上 آموزش ViT

ابتدا ViT  نیاز به JFT-300M 才能超过 CNN――DeiT(Touvron et al., 2020) فقط با استفاده از ImageNet-1k، بر اساس چهار تغییر در آموزش ViT-B تا 81.8% top-1:

1. افزونه سنگین: افزونه تصادفی、 مخلوط٬ مخلوط قطعی٬ پاک کردن تصادفی٬
2. عمق استوکاستیک (در آموزش زمان هر وقت تمام بلوک ها را از دست می دهد)
3. افزایش مکرر ((( همان张图像在每个批中采样 3 次)
4. از معلم CNN  انجام تزریق

هر ساز و ساز مدرن آموزش و پرورش از DeiT آمده است.

### سوین vs کنوینکس

- **Swin**(Liu et al., 2021)  توجه مبتنی بر پنجره ها٬ هر بلوک فقط در پنجره های محلی توجه می کند٬ عوض کردن بلوک ها٬ پنجره حرکت می کند٬ تا در میان پنجره ها 混合信息٬ در عین حال، در جریان نگه داشتن توجه، دوباره به مکان های مشابه CNN معرفی می شود٬
- **ConvNeXt**(Liu et al., 2022)  重新设计的 CNN,匹配 Swin 的架构选择(عمق کنvs、LayerNorm、GELU、逆瓶) 

در سال 2026، ConvNeXt-V2 و Swin-V2 都是生产级选择;正确选择取决于你的推断堆(ConvNeXt 更适合边缘 编译) و پیش از آموزش کورپوس。

### آموزش قبل از آموزش

ماسک خود کدگر (((هتد، 2022):随机 ماسک 75% پیچ، آموزش کدگر تنها پردازش قابل مشاهده 25%,再训练一个小码器,根据码器输出重建被 ماسک的补丁──预训完成后,丢弃解码器并调整细节码器──

MAE 让 ViT فقط با استفاده از ImageNet-1k نیز قابل آموزش است، به SOTA برسد، و همچنین در حال حاضر به طور متضمن خود نظارت 配方.


```figure
batchnorm-inference
```

## ساختش

### 步骤 1: پیوند پیچ

```python
import torch
import torch.nn as nn

class PatchEmbedding(nn.Module):
    def __init__(self, in_channels=3, patch_size=16, dim=192, image_size=64):
        super().__init__()
        assert image_size % patch_size == 0
        self.proj = nn.Conv2d(in_channels, dim, kernel_size=patch_size, stride=patch_size)
        num_patches = (image_size // patch_size) ** 2
        self.num_patches = num_patches

    def forward(self, x):
        x = self.proj(x)
        return x.flatten(2).transpose(1, 2)
```

يک کنو، يک صاف، يک ترانسپوز. اينم مرحله کامل تصوير به توکن ها.

### مرحله 2: بلوک ترانسفورماتور

٬ملاحظه خود چند سر٬٬ملاحظه خود چند سر٬٬ملاحظه های باقیمانده٬٬

```python
class Block(nn.Module):
    def __init__(self, dim, num_heads, mlp_ratio=4, dropout=0.0):
        super().__init__()
        self.ln1 = nn.LayerNorm(dim)
        self.attn = nn.MultiheadAttention(dim, num_heads, dropout=dropout, batch_first=True)
        self.ln2 = nn.LayerNorm(dim)
        self.mlp = nn.Sequential(
            nn.Linear(dim, dim * mlp_ratio),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(dim * mlp_ratio, dim),
            nn.Dropout(dropout),
        )

    def forward(self, x):
        a, _ = self.attn(self.ln1(x), self.ln1(x), self.ln1(x), need_weights=False)
        x = x + a
        x = x + self.mlp(self.ln2(x))
        return x
```

`nn.MultiheadAttention`负责拆分头, مقیاس نقطه محصول و تولید پیش بینی`batch_first=True`، بنابراین شکل ها هم هستند`(N, seq, dim)`

### مرحله 3: ViT

```python
class ViT(nn.Module):
    def __init__(self, image_size=64, patch_size=16, in_channels=3,
                 num_classes=10, dim=192, depth=6, num_heads=3, mlp_ratio=4):
        super().__init__()
        self.patch = PatchEmbedding(in_channels, patch_size, dim, image_size)
        num_patches = self.patch.num_patches
        self.cls_token = nn.Parameter(torch.zeros(1, 1, dim))
        self.pos_embed = nn.Parameter(torch.zeros(1, num_patches + 1, dim))
        self.blocks = nn.ModuleList([
            Block(dim, num_heads, mlp_ratio) for _ in range(depth)
        ])
        self.ln = nn.LayerNorm(dim)
        self.head = nn.Linear(dim, num_classes)
        nn.init.trunc_normal_(self.pos_embed, std=0.02)
        nn.init.trunc_normal_(self.cls_token, std=0.02)

    def forward(self, x):
        x = self.patch(x)
        cls = self.cls_token.expand(x.size(0), -1, -1)
        x = torch.cat([cls, x], dim=1)
        x = x + self.pos_embed
        for blk in self.blocks:
            x = blk(x)
        x = self.ln(x[:, 0])
        return self.head(x)

vit = ViT(image_size=64, patch_size=16, num_classes=10, dim=192, depth=6, num_heads=3)
x = torch.randn(2, 3, 64, 64)
print(f"output: {vit(x).shape}")
print(f"params: {sum(p.numel() for p in vit.parameters()):,}")
```

حدود 2.8M پارامتر، یک ViT کوچک می تواند در CPU بالا پردازش شود.`dim=768, depth=12, num_heads=12`

### مرحله 4: بررسی عقل و شعور

```python
logits = vit(torch.randn(1, 3, 64, 64))
print(f"logits: {logits}")
print(f"probs:  {logits.softmax(-1)}")
```

应该能无错运行――احتمالات 总和为 1――

## استفاده کن

`timm`提供了所有VIT 变体 و تصاویرNet وزن های پیش از آموزش:

```python
import timm

model = timm.create_model("vit_base_patch16_224", pretrained=True, num_classes=10)
```

`timm`این در یک API زیر پشتیبانی از ViT,Deit,Swin,Swin-V2,ConvNeXt,ConvNeXt-V2,MaxViT,MViT,EfficientFormer و همچنین ده ها مدل دیگر است.

对于多模 工作(تصویر + متن)`transformers`提供 CLIP、SigLIP、BLIP-2、LLaVA── این مدل ها دارای یک نوع ویرایشگر تصویر هستند.

## تحویلش بده

本课会产出:

- `outputs/prompt-vit-vs-cnn-picker.md` یک پرامپت، بر اساس اندازه مجموعه داده ها٬ محاسبه و نتیجه گیری، در میان ViT٬ConvNeXt یا Swin  انتخاب کنید٬
- `outputs/skill-vit-patch-and-pos-embed-inspector.md` یک مهارت، برای آزمایش پیوند پیچ و شکل های پیوند موقعیت و یا نه مطابقت طول دنباله انتظارات مدل، گرفتن رایج ترین اشکال پیوند

## تمرین

1. **（Easy）**打印上面小型 ViT 中一次前进通过 `(N, 3, 64, 64)`-> پیچ ها`(N, 16, 192)`-> با CLS `(N, 17, 192)`-> ورودی طبقه بندی کننده`(N, 192)`-> محصول`(N, num_classes)`
2. **（Medium）**در درس 4 از سنتی-CIFAR اعداد و شمار را تنظیم دقیق یک تمرین پیش بینی`timm`ViT-S/16── با همان داده ها تنظیم دقیق ResNet-18 انجام مقایسه── گزارش زمان آموزش و دقت نهایی──
3. **（Hard）**برای کوچکترین ViT 实现 MAE پیش تمرین:75٪ از پخت های ماسک، آموزش کدگر + یک decoder کوچک برای بازسازی شده توسط پخت های ماسک.

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Patch embedding | “第一个 conv” | kernel size = stride = patch size 的 conv；将图像转换为 token embeddings 的网格 |
| Class token | “[CLS]” | 加在 token sequence 前面的 learned vector；它的最终 output 是全局图像表示 |
| Positional embedding | “Learned pos” | 添加到每个 token 上的 learned vector，让 transformer 知道每个 patch 来自哪里 |
| Pre-LN | “LayerNorm before sublayer” | 稳定的 transformer 变体：使用 `x + sublayer(LN(x))`，而不是 `LN(x + sublayer(x))` |
| Multi-head attention | “Parallel attention” | 标准 transformer attention，被拆分为 num_heads 个独立子空间，之后再 concatenated |
| ViT-B/16 | “Base, patch 16” | 规范尺寸：dim=768、depth=12、heads=12、patch_size=16、image=224；约 86M params |
| DeiT | “Data-efficient ViT” | 只用 ImageNet-1k 并配合强 augmentation 训练的 ViT；证明大型 pretraining datasets 并非绝对必要 |
| MAE | “Masked autoencoder” | Self-supervised pretraining：mask 75% 的 patches 并重建；主流 ViT pretraining 配方 |

## 延伸阅读

- [An Image is Worth 16x16 Words (Dosovitskiy et al., 2020)](https://arxiv.org/abs/2010.11929) ViT 论文
- [DeiT: Data-efficient Image Transformers (Touvron et al., 2020)](https://arxiv.org/abs/2012.12877)  چطور فقط با ImageNet-1k  آموزش ViT
- [Masked Autoencoders are Scalable Vision Learners (He et al., 2022)](https://arxiv.org/abs/2111.06377) MAE 预训练
- [timm documentation](https://huggingface.co/docs/timm) مرجع هر نوع تراسمور دیداری که در تولید استفاده می کنید
