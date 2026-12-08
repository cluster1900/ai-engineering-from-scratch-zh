# ویدیو درک  时间建模

> 视频 یک سری تصاویر است، به علاوه قوانین فیزیکی مربوط به آنها است. هر مدل ویدیو یا زمان را به عنوان یک محور اضافی (((3D conv) ، یا آن را به عنوان یک سری نیاز به انجام توجه (((Transformer) ، یا آن را به عنوان یک بار به عنوان یک ویژگی جمع آوری و جمع آوری (((2D +pool))).

**类型：**学习 + 构建
**语言：**پیتون
**先修要求：**مرحله 4 درس 03(CNN) ، مرحله 4 درس 04 ((صنعه سازی تصویر)
**时间：**45 دقیقه

## هدف یادگیری

- 区分三种主要视频建模方法(2D+pool、3D conv、空间-زمان Transformer) ، و پیش بینی آنها در هزینه و نرخ دقیق
- در PyTorch، نمونه گیری فریمها و جمع آوری زمانی و همچنین طبقه بندی کننده پایه 2D+pool را اجرا کنید
- توضیح اینکه چرا هسته های I3D افشاده3D 能很好从 ImageNet وزن 迁移,以及因数化 (2+1)D conv 的不同之处
- درک استاندارد مجموعه داده های تشخیص عمل با متریک:Kinetics-400/600、UCF101、Something-Something V2; سطح کلیپ و سطح ویدئو دقت برتر 1

## 问题

یک ویدیو ۳۰ ثانیه٬ ۳۰ فابایت حاوی ۹۰۰张图像٬ به سادگی نگاه کنید، طبقه بندی ویدیو این است که ۹۰۰ بار طبقه بندی تصویر را اجرا کنید، سپس نوعی جمع بندی کنید٬ در هنگام حرکت تقریبا در هر یک از آنها قابل مشاهده است، این روش موثر است٬ اما وقتی حرکت خود توسط حرکت تعریف می شود، آن را به شدت شکست می دهد:  فشار دادن چیزی از چپ به راست در هر یک از آنها به نظر می رسد فقط دو چیز ایستاده است٬٬

پرسش اصلی هر ساختار ویدیویی این است که: ساختار زمانی در چه زمانی و به چه روش ساخته می شود؟ پاسخ به همه چیز دیگر، از جمله هزینه های محاسبه، استراتژی های تمرین، آیا می توان از وزن ImageNet استفاده کرد و همچنین اینکه مدل در کدام مجموعه داده آموزش می کند.

در حال حاضر، سیستم تصویر مرکزی در حال حاضر در محل است، در حالی که درک ویدیو به طور عمده به زمان توجه می کند.

## 核心概念

### 三类架构家族

```mermaid
flowchart LR
    V["Video clip<br/>(T frames)"] --> A1["2D + pool<br/>对每帧运行 2D CNN，<br/>沿时间平均"]
    V --> A2["3D conv<br/>在<br/>T x H x W 上进行 conv"]
    V --> A3["Spatio-temporal<br/>Transformer<br/>在<br/>(t, h, w) tokens 上做 Attention"]

    A1 --> C["Logits"]
    A2 --> C
    A3 --> C

    style A1 fill:#dbeafe,stroke:#2563eb
    style A2 fill:#fef3c7,stroke:#d97706
    style A3 fill:#dcfce7,stroke:#16a34a
```

### 2D + حوضچه

取一个2D CNN(ResNet、EfficientNet、ViT) ⋅在每个采样上独立运行它──对每的嵌入做平均(或最大pool,或注意pool)──将聚向量输入分类器──

优点:
- آموزش پیش از آموزش ImageNet می تواند به طور مستقیم انتقال یابد.
- 实现最简单――
- 便宜:T  * 单张图像推理成本──

缺点:
- 无法建模 حرکت。عمل = جمع شدن ظاهرها。
- جمع بندی زمانی نسبت به ترتیب حساس نیست؛ در باز و در بسته به نظر می رسد یکسان

适用场景: به نظر می رسد به عنوان مهم ترین وظایف 小视频数据集 انتقال یادگیری 初始基线――

### پیچ و پیچ های 3D

برای انجام کنسول های 2D (H، W) هسته های 3D (T، H، W) هسته های 网络同时在空间和时间进行 conv──早期家族包括:C3D、I3D、SlowFast──

I3D 技巧: یک مدل پیش از آموزش 2D ImageNet را بگیرید، هر هسته 2D را در طول زمان جدید تکرار کنید، تا به این ترتیب  انفلاسیون── یک 3x3 2D conv  تبدیل به یک 3x3x3 3D conv──

优点:
- 直接建模 motion
- تورم I3D  ارائه آموزش انتقال رایگان

缺点:
- FLOPs تقریباً 3 برابر شبکه 2D در حال اجرا است، چون هر هسته 3x3 به 3x3x3 تبدیل شده است.
- هسته های موقتی 很小;长程 حرکت 需要金字塔或双流方法──

适用场景:motion 是信号的行动识别(Something-Something V2、包含大量运动-重类的动力学)

### 时空 ترانسفورماتور

将视频 Tokenize 成 فضا-زمان پیچ ها 网格, و بین تمام پیچ ها 做 Attention──TimeSformer、ViViT、Video Swin、VideoMAE──

 مهم توجه:
- **Joint** در (t, h, w) 上做一次大注意──对 `T*H*W`呈二次复杂度;昂贵.
- **Divided** هر بلوک دو بار توجه کنید: یک بار در طول زمان، یک بار در طول فضا.
- **Factorised**توجه زمان و توجه فضا در بلوک ها در عوض می شوند.

优点:
- در تمام معیار های اصلی بالا به دقت SOTA برسد.
- 通过 تگ ها از تصویر تبدیل کنندگان 
- 通过 توجه کمی  حمایت از ویدیو های طولانی

缺点:
- 计算 تقاضا بالا
- باید با دقت انتخاب کنید الگوی توجه، در غیر اینصورت زمان اجرا می شود افزایش یابد.

适用场景:大数据集、高保真 درک ویدیو、 چند حالت ویدیو+کار های متن。

### نمونه گیری قاب

یک کلیپ 10 ثانیه٬30 فاب/س 300 فاب/سایت دارد؛ تمام 300 فاب/سایت را وارد کنید هر مدل بسیار ضایع می شود٬

- **Uniform sampling** 在片中均选取 T ──2D+pool 的默认选择──
- **Dense sampling** 随机连续 T-frame window──3D convs 中常见,因为 حرکت 需要相邻──
- **Multi-clip** از یک ویدیو در حال بررسی چندین پنجره T- فریم،分别分类، و در آزمون زمان متوسط پیش بینی ها

T معمولاً 8、16、32 یا 64٬٬ T بالاتر =  signal زمان بیشتر، همچنین به معنای محاسبه بیشتر است٬

### ارزیابی

دو طبقه:
- **Clip-level accuracy** 模型 ببینید یک کلیپ T- فریم، گزارش بالا-k。
- **Video-level accuracy** پیش بینی های سطح کلیپ برای هر کلیپ در هر ویدیو  متوسط؛ بالاتر و پایدارتر 

始终报告两者──一个得分为78% क्लिپ / 82% ویدئو مدل高度依赖测试时间平均;一个得分为80% / 81% مدل在每片上更强──

### شما با هم ملاقات می کنید

- **Kinetics-400 / 600 / 700**  通用 عمل مجموعه داده ها٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
- **Something-Something V2** توسط حرکت 定义的行动(تحرک X از چپ به راست)
- **UCF-101****HMDB-51** 更老、更小, اما هنوز گزارش شده
- **AVA** در فضا و زمان عمل *لوکالیزاسیون*؛بیشتر از طبقه بندی دشوارتر است


```figure
v4-video-temporal
```

## ساختش

### 步骤 1: نمونه گیری فریم

适用于列表或视频 Tensor) 和 密样剂的均和密样剂

```python
import numpy as np

def sample_uniform(num_frames_total, T):
    if num_frames_total <= T:
        return list(range(num_frames_total)) + [num_frames_total - 1] * (T - num_frames_total)
    step = num_frames_total / T
    return [int(i * step) for i in range(T)]


def sample_dense(num_frames_total, T, rng=None):
    rng = rng or np.random.default_rng()
    if num_frames_total <= T:
        return list(range(num_frames_total)) + [num_frames_total - 1] * (T - num_frames_total)
    start = int(rng.integers(0, num_frames_total - T + 1))
    return list(range(start, start + T))
```

دو تا برگشته`T`个 شاخص، برای استفاده از تنسور ویدیویی

### مرحله 2: یک خط پایه 2D + پول

در هر زمان که 2D ResNet-18 اجرا می شود، ویژگی های میانگین استخر، سپس تقسیم بندی می شود.

```python
import torch
import torch.nn as nn
from torchvision.models import resnet18, ResNet18_Weights

class FramePool(nn.Module):
    def __init__(self, num_classes=400, pretrained=True):
        super().__init__()
        weights = ResNet18_Weights.IMAGENET1K_V1 if pretrained else None
        backbone = resnet18(weights=weights)
        self.features = nn.Sequential(*(list(backbone.children())[:-1]))  # global avg pool kept
        self.head = nn.Linear(512, num_classes)

    def forward(self, x):
        # x: (N, T, 3, H, W)
        N, T = x.shape[:2]
        x = x.view(N * T, *x.shape[2:])
        feats = self.features(x).view(N, T, -1)
        pooled = feats.mean(dim=1)
        return self.head(pooled)

model = FramePool(num_classes=10)
x = torch.randn(2, 8, 3, 224, 224)
print(f"output: {model(x).shape}")
print(f"params: {sum(p.numel() for p in model.parameters()):,}")
```

یک هزار تا یک میلیون پارامتر، ImageNet پیش از آموزش، به تدریج اجرا٬ متوسط٬分类٬ در کارهای ظاهری سنگین، این پایه معمولا فقط نسبت به مدل های 3D واقعی ۵ تا ۱۰ امتیاز پایین تر است، گاهی حتی بهتر است، زیرا از ستون فقرات ImageNet قوی تر استفاده می کند٬

### 步骤 3:I3D سبک انفجاره 3D

از طریق زمان جدید، یک کنسول دو بعدی به یک کنسول سه بعدی تبدیل می شود.

```python
def inflate_2d_to_3d(conv2d, time_kernel=3):
    out_c, in_c, kh, kw = conv2d.weight.shape
    weight_3d = conv2d.weight.data.unsqueeze(2)  # (out, in, 1, kh, kw)
    weight_3d = weight_3d.repeat(1, 1, time_kernel, 1, 1) / time_kernel
    conv3d = nn.Conv3d(in_c, out_c, kernel_size=(time_kernel, kh, kw),
                        padding=(time_kernel // 2, conv2d.padding[0], conv2d.padding[1]),
                        stride=(1, conv2d.stride[0], conv2d.stride[1]),
                        bias=False)
    conv3d.weight.data = weight_3d
    return conv3d

conv2d = nn.Conv2d(3, 64, kernel_size=3, padding=1, bias=False)
conv3d = inflate_2d_to_3d(conv2d, time_kernel=3)
print(f"2D weight shape:  {tuple(conv2d.weight.shape)}")
print(f"3D weight shape:  {tuple(conv3d.weight.shape)}")
x = torch.randn(1, 3, 8, 56, 56)
print(f"3D output shape:  {tuple(conv3d(x).shape)}")
```

از`time_kernel`می دهد تا شدت فعال سازی را تغییر ندهد، این برای ایجاد آسیب برای اولین بار در جریان انتشار استیتالیسم های دسته بندی بسیار مهم است.

### 步骤 4:فاکتور (2+1)

به یک 3D کنوانسیون  تجزیه به یک 2D ((جسم) کنوانسیون و یک 1D ((زمان) کنوانسیون ٬ همان میدان گیرنده، کمتر از پارامتر، در برخی معیارها ٬ 上准确率 بهتر٬٬

```python
class Conv2Plus1D(nn.Module):
    def __init__(self, in_c, out_c, kernel_size=3):
        super().__init__()
        mid_c = (in_c * out_c * kernel_size * kernel_size * kernel_size) \
                // (in_c * kernel_size * kernel_size + out_c * kernel_size)
        self.spatial = nn.Conv3d(in_c, mid_c, kernel_size=(1, kernel_size, kernel_size),
                                 padding=(0, kernel_size // 2, kernel_size // 2), bias=False)
        self.bn = nn.BatchNorm3d(mid_c)
        self.act = nn.ReLU(inplace=True)
        self.temporal = nn.Conv3d(mid_c, out_c, kernel_size=(kernel_size, 1, 1),
                                  padding=(kernel_size // 2, 0, 0), bias=False)

    def forward(self, x):
        return self.temporal(self.act(self.bn(self.spatial(x))))

c = Conv2Plus1D(3, 64)
x = torch.randn(1, 3, 8, 56, 56)
print(f"(2+1)D output: {tuple(c(x).shape)}")
```

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             `Conv2Plus1D`

## استفاده کن

دو کتابخانه شامل تولید و پخش فیلم:

- `torchvision.models.video` R(2+1) D、MViT、Swin3D، با با وزن های قبل از آموزش کینتکس٬API با مدل های تصویر 相同──
- `pytorchvideo`(Meta)  مدل حیوانات٬ برای Kinetics / SSv2 / AVA های بارگذاری داده٬ استاندارد تبدیلها٬

对于视频模型视频类型 (视频字幕化,视频质量测量),使用 `transformers`(`VideoMAE``VideoLLaMA``InternVideo`)

## تحویلش بده

本课会产出:

- `outputs/prompt-video-architecture-picker.md` یک پرامپت، بر اساس ظاهر به حرکت٬ اندازه مجموعه داده ها و بودجه محاسبه  انتخاب 2D+pool / I3D / (2+1)D / Transformer。
- `outputs/skill-frame-sampler-auditor.md` یک مهارت برای بررسی نمونه کشی لوله ویدئو،并标记常见错误:off-by-one index`num_frames < T`时采样 不均、缺少维护面的作物等──

## تمرین

1. **（简单）**计算 FramePool در T=8 时 FLOPs (تقریبی) ،并与 T=8 I3D سبک 3D ResNet نسبت.
2. **（中等）**生成一个合成视频数据集:随机小球朝随机方向移动,并按运动方向标注(左到右、右到左、斜向上) 在上面训练 FramePool──显示它的准确率接近随机水平,从而证明仅靠外观不足以完成运动任务──
3. **（困难）**از طریق هر کنویژن در ResNet-18 جایگزین می شود`Conv2Plus1D`, ساخت یک R(2+1) D-18── با استفاده از ImageNet پیش آموزش ResNet-18 بلد 第一个 conv 的 وزن──在练习 2 的运动数据集 上训,并超过 FramePool──

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| 2D + pool | “Per-frame classifier” | 在每个采样帧上运行 2D CNN，跨时间 average-pool features，然后分类 |
| 3D convolution | “Spatio-temporal kernel” | 在 (T, H, W) 上进行 conv 的 kernel；可以原生建模 motion |
| Inflation | “Lift 2D weights to 3D” | 通过沿新的时间轴重复 2D conv 的 weights 来初始化 3D conv weights，然后除以 kernel_T 以保持 activation scale |
| (2+1)D | “Factorised conv” | 将 3D 拆成 2D spatial + 1D temporal；参数更少，中间多一个非线性 |
| Divided attention | “Time then space” | 每层有两次 Attention 的 Transformer block：一次在同一帧的 tokens 上，一次在同一位置的 tokens 上 |
| Clip | “T-frame window” | T 帧的采样子序列；video model 消费的单位 |
| Clip vs video accuracy | “Two eval settings” | Clip = 每个视频一个 sample，video = 对多个 sampled clips 取平均 |
| Kinetics | “The ImageNet of video” | 400-700 个 action classes，300k+ YouTube clips，标准 video pretraining corpus |

## 延伸阅读

- [I3D: Quo Vadis, Action Recognition (Carreira & Zisserman, 2017)](https://arxiv.org/abs/1705.07750)  پیشنهاد افراط گرایی و کاینتیک
- [R(2+1)D: A Closer Look at Spatiotemporal Convolutions (Tran et al., 2018)](https://arxiv.org/abs/1711.11248) فاکتور شده کنو، تا کنون هنوز هم پایه قوی است
- [TimeSformer: Is Space-Time Attention All You Need? (Bertasius et al., 2021)](https://arxiv.org/abs/2102.05095) اولین ترانسفورماتور ویدیویی قوی
- [VideoMAE (Tong et al., 2022)](https://arxiv.org/abs/2203.12602) استفاده از ویدیو از ماسک خود کدگر پیش تمرین؛ حال حاضر اصلی نسخه پیش تمرین
