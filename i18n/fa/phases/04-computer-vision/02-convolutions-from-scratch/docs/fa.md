# کاوش ها از صفر

> کنولوشن يه لايه ي کثيف بسيار كوچك است، تو اونو از روي يک تصويري مي کشي و در هر موقعي با هم در برابر هم در ميگردي.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 3 (Deep Learning Core), Phase 4 Lesson 01 (Image Fundamentals)
**Time:** ~75 分钟

## هدف یادگیری
- فقط از NumPy استفاده کنید از صفر برای تحقق کنولسیون 2D، شامل حلقه های سرسبز  نسخه و متریزی`im2col` نسخه
- 针对 حجم ورودی٬ اندازه هسته٬ پیچ و جوی و هر مجموعه ای از مراحل، محاسبه اندازه فضای،并 توضیح `(H - K + 2P) / S + 1`公式为什么成立
- دستکاری طراحی هسته های ((حرف٬ بلور٬ تیزه٬ سنگ) ، و توضیح هر یک از چرا ایجاد خواهد شد در واکنش به فعال سازی 模式
- جمع کردن پیچ و پیچ به یک استخراج کننده ویژگی، جمع کردن عمق و اندازه میدان گیرنده را با هم وصل کنید

## 问题
در یک تصویر 224x224 RGB با استفاده از لایه کاملا متصل، هر نورون نیاز به 224 * 224 * 3 = 150,528 وزن ورودی دارد. یک لایه پنهان تنها 1000 واحد، 1.5 میلیارد پارامتر دارد و این قبل از اینکه چیزی مفید را یاد بگیریم. بدتر از آن، این لایه نمی داند که یک سگ در گوشه بالا و گوشه پایین چپ و یک سگ در گوشه پایین راست یک الگوی مشابه است. این لایه هر تصویر را به عنوان یک جسم مستقل در نظر می گیرد، اما این تصویر به طور تصادفی اشتباه است: یک گربه را به سه تصویر منتقل کنید، نباید شبکه را مجبور به یادگیری مجدد این مفهوم کنید.

图像模型 نیاز به دو نوع دارد:**translation equivariance**(دخلی در حال حرکت و همچنین در حال حرکت) و**parameter sharing**(هم یک آشکارساز ویژگی در تمام موقعیت های اجرا) ―― لایه های کثافت 两者都不给你―― کنولسیون 两者都天然具备――

کنولوشن برای یادگیری عمیق ایجاد نشده است. همچنین تشخیص لبه گاوسی در فشرده سازی JPEG٬ تصاویر شاپ٬ و همچنین تقریباً تمام فیلتر های صوتی پشت آن عمل می کند. دلیل این است که از سال 2012 تا 2020، کنولوشن یک روش مناسب برای این نوع داده است.

## 概念
### یک هسته، حرکت

کنولوشن دو بعدی یک ماتریس وزن کوچک به نام هسته (که به عنوان یک فیلتر شناخته می شود) را می گیرد، آن را از طریق ورودی وارد می کند و در هر موقعیت به هر عنصر ضرب و شمول می کند.

```mermaid
flowchart LR
    subgraph IN["Input (H x W)"]
        direction LR
        I1["5 x 5 image"]
    end
    subgraph K["Kernel (3 x 3)"]
        K1["learned<br/>weights"]
    end
    subgraph OUT["Output (H-2 x W-2)"]
        O1["3 x 3 map"]
    end
    I1 --> |"slide kernel<br/>compute dot product<br/>at each position"| O1
    K1 --> O1

    style IN fill:#dbeafe,stroke:#2563eb
    style K fill:#fef3c7,stroke:#d97706
    style OUT fill:#dcfce7,stroke:#16a34a
```

یک نمونه 3x3 مشخص، وارد شدن برای 5x5 ((بدون پوشاندن، مرحله 1)):

```
Input X (5 x 5):                Kernel W (3 x 3):

  1  2  0  1  2                   1  0 -1
  0  1  3  1  0                   2  0 -2
  2  1  0  2  1                   1  0 -1
  1  0  2  1  3
  2  1  1  0  1

The kernel slides across every valid 3 x 3 window. Output Y is 3 x 3:

 Y[0,0] = sum( W * X[0:3, 0:3] )
 Y[0,1] = sum( W * X[0:3, 1:4] )
 Y[0,2] = sum( W * X[0:3, 2:5] )
 Y[1,0] = sum( W * X[1:4, 0:3] )
 ... and so on
```

این یک فرمول، یعنی**shared weights、locality、sliding window**،就是完整思想...... همه چیز دیگه حسابداریه...

### فرمول اندازه تولید

给定输入空间尺寸 `H`اندازه هسته`K`、پادینگ `P`قدم زدن`S`:

```math
H_{\text{out}} = \left\lfloor \frac{H - K + 2P}{S} \right\rfloor + 1
```

یادت باشه. تو در هر معماری چند بار حسابش می کنی.

| Scenario | H | K | P | S | H_out |
|----------|---|---|---|---|-------|
| Valid conv，无 padding | 32 | 3 | 0 | 1 | 30 |
| Same conv（保持尺寸） | 32 | 3 | 1 | 1 | 32 |
| 按 2 倍 downsample | 32 | 3 | 1 | 2 | 16 |
| Pool 2x2 | 32 | 2 | 0 | 2 | 16 |
| 大 receptive field | 32 | 7 | 3 | 2 | 16 |

"همين پوشيدن" يعني انتخاب$P$، تا بتونيم$S = 1$时 $H_{\text{out}} = H$✿ برای عجیب$K$، یعنی$P = (K - 1) / 2$ به همین دلیل هسته های 3x3 در این زمینه غالب هستند: آنها هنوز دارای حداقل هسته های عجیب در نقطه مرکزی هستند

### پادینگ

 بدون پوشاندن  هر کنولسیون نقشه ویژگی را کوچک می کند بعد از جمع آوری 20، 224x224 图像 شما به 184x184 تبدیل می شود، که هم زمان محاسبه در مرزها، همچنین باعث می شود نیاز به اتصال های باقیمانده شکل مناسب 变复杂

```
Zero padding (P = 1) on a 5 x 5 input:

  0  0  0  0  0  0  0
  0  1  2  0  1  2  0
  0  0  1  3  1  0  0
  0  2  1  0  2  1  0       Now the kernel can centre on pixel
  0  1  0  2  1  3  0       (0, 0) and still have three rows and
  0  2  1  1  0  1  0       three columns of values to multiply.
  0  0  0  0  0  0  0
```

实践中会遇到的模式:`zero`(زیاترین دید)`reflect`(镜像边缘, در مدل های تولید کننده در اجتناب از مرز سخت)`replicate`(محموم)`circular`(تولید، در مشکلات توئیدل 中使用)

### قدم

قدم زدن، حرکت کردن است.`stride=1`. . ارزش مرموز`stride=2`会让空间维度减半, در CNN 内部不使用单独聚合层而进行 downsample的经典方式. هر نوع معماری مدرن (ResNet,ConvNeXt,MobileNet) در هر جایی با استفاده از کنوانس های مرحله ای جایگزین میکس پول می شود.

```
Stride 1 on a 5 x 5 input, 3 x 3 kernel:

  starts: (0,0) (0,1) (0,2)        -> output row 0
          (1,0) (1,1) (1,2)        -> output row 1
          (2,0) (2,1) (2,2)        -> output row 2

  Output: 3 x 3

Stride 2 on the same input:

  starts: (0,0) (0,2)              -> output row 0
          (2,0) (2,2)              -> output row 1

  Output: 2 x 2
```

### کانال های ورودی چندگانه

واقعاً تصویر دارای سه کانال است. روی ورودی RGB 3x3 کنوولسیون در واقع یک 3x3x3 体积: هر کانال ورودی دارای یک قطعه 3x3 است. در هر موقعیت فضایی، شما به سه قطعه در تمام موارد ضرب و ضرب می کنید و می خواهید با افزایش تعصب.

```
Input:   (C_in,  H,  W)        3 x 5 x 5
Kernel:  (C_in,  K,  K)        3 x 3 x 3 (one kernel)
Output:  (1,     H', W')       2D map

For a layer that produces C_out output channels, you stack C_out kernels:

Weight:  (C_out, C_in, K, K)   e.g. 64 x 3 x 3 x 3
Output:  (C_out, H', W')       64 x 3 x 3

Parameter count: C_out * C_in * K * K + C_out   (the + C_out is biases)
```

آخرین یک خط در مورد شما در حال برنامه ریزی است.`64 * 3 * 3 * 3 + 64 = 1,792`个参数―― خیلی راحت

### ترفند "مکس"

حلقه های سرپوشیده  آسان خواندن، اما خیلی آهسته٬ GPU ها  می خواهند ضربات ماتریکس بزرگ٬ تکنیک این است که: 输入 در هر پنجره میدان گیرنده 展平 به یک صف از ماتریکس بزرگ،  هسته 展平 به یک خط، و سپس کل کنولسیون به یک مالمول تبدیل می شود٬

```mermaid
flowchart LR
    X["Input<br/>(C_in, H, W)"] --> IM2COL["im2col<br/>(extract patches)"]
    IM2COL --> COLS["Cols matrix<br/>(C_in * K * K, H_out * W_out)"]
    W["Weight<br/>(C_out, C_in, K, K)"] --> FLAT["Flatten<br/>(C_out, C_in * K * K)"]
    FLAT --> MM["matmul"]
    COLS --> MM
    MM --> OUT["Output<br/>(C_out, H_out * W_out)<br/>reshape to (C_out, H_out, W_out)"]

    style X fill:#dbeafe,stroke:#2563eb
    style W fill:#fef3c7,stroke:#d97706
    style OUT fill:#dcfce7,stroke:#16a34a
```

هر مرحله تولید کنوژن 实现 هم این فکر و هم بر روی کیش-تیلینگ  تکنیک نوع نوع تغییراتی  مستقیم کنوژن  وینوگراد  بزرگ هسته استفاده کنوژن FFT 

### میدان دریافت کننده

单个3x3 conv 会查看9个输入像素――堆叠两个3x3 conv,第二层中的一个神经元 会查看5x5 输入像素――三个3x3 conv 给出7x7――一般来说:

```
RF after L stacked K x K convs (stride 1) = 1 + L * (K - 1)

With strides:   RF grows multiplicatively with stride along each layer.
```

دلیل اصلی "一路 3x3" 能够有效 (VGG、ResNet、ConvNeXt) این است که دو کنو 3x3 看到的输入区域与一个5x5 conv مشابه است، اما参数 کمتر است، و در میانش یک غیر خطی است.


```figure
convolution-kernel
```

## ساختش
### 步骤 1: یک صف را بپوشید

از کمترین ابتدایی  آغاز: یک در H x W صف  اطراف تکمیل صفر  تابع

```python
import numpy as np

def pad2d(x, p):
    if p == 0:
        return x
    h, w = x.shape[-2:]
    out = np.zeros(x.shape[:-2] + (h + 2 * p, w + 2 * p), dtype=x.dtype)
    out[..., p:p + h, p:p + w] = x
    return out

x = np.arange(9).reshape(3, 3)
print(x)
print()
print(pad2d(x, 1))
```

محورات عقب`x.shape[:-2]`به این معنی که یک تابع بدون نیاز به تغییر می تواند به طور موثر در`(H, W)``(C, H, W)`یا`(N, C, H, W)`

### مرحله 2: استفاده از چرخه ی嵌套 برای تحقق پیچ 2D

参考实现:慢,但毫不含糊.`torch.nn.functional.conv2d`کاری که باید بکنی

```python
def conv2d_naive(x, w, b=None, stride=1, padding=0):
    c_in, h, w_in = x.shape
    c_out, c_in_w, kh, kw = w.shape
    assert c_in == c_in_w

    x_pad = pad2d(x, padding)
    h_out = (h + 2 * padding - kh) // stride + 1
    w_out = (w_in + 2 * padding - kw) // stride + 1

    out = np.zeros((c_out, h_out, w_out), dtype=np.float32)
    for oc in range(c_out):
        for i in range(h_out):
            for j in range(w_out):
                hs = i * stride
                ws = j * stride
                patch = x_pad[:, hs:hs + kh, ws:ws + kw]
                out[oc, i, j] = np.sum(patch * w[oc])
        if b is not None:
            out[oc] += b[oc]
    return out
```

چهار حلقۀ محوطه شده است: کانال خروجی، ردیف، ستون، دوباره اضافه شدن به C_in、kh、kw

### مرحله 3: تایید هسته طراحی شده توسط دست

构建 یک هسته عمودی Sobel، آن را به یک تصویر مرحله ساخت بالا، سپس مشاهده کناره عمودی 被点亮

```python
def synthetic_step_image():
    img = np.zeros((1, 16, 16), dtype=np.float32)
    img[:, :, 8:] = 1.0
    return img

sobel_x = np.array([
    [[-1, 0, 1],
     [-2, 0, 2],
     [-1, 0, 1]]
], dtype=np.float32)[None]

x = synthetic_step_image()
y = conv2d_naive(x, sobel_x, padding=1)
print(y[0].round(1))
```

预期在第7列出现较大的正值 (((从左到右亮度增加),其他位置为零――这个印就是你确认数学正确的智力检查――

### 步骤 4: im2col

把输入中每个内核尺寸窗口 转换为矩阵的一列──对 `C_in=3, K=3`، هر سطر 27 عدد هست

```python
def im2col(x, kh, kw, stride=1, padding=0):
    c_in, h, w = x.shape
    x_pad = pad2d(x, padding)
    h_out = (h + 2 * padding - kh) // stride + 1
    w_out = (w + 2 * padding - kw) // stride + 1

    cols = np.zeros((c_in * kh * kw, h_out * w_out), dtype=x.dtype)
    col = 0
    for i in range(h_out):
        for j in range(w_out):
            hs = i * stride
            ws = j * stride
            patch = x_pad[:, hs:hs + kh, ws:ws + kw]
            cols[:, col] = patch.reshape(-1)
            col += 1
    return cols, h_out, w_out
```

هنوز هم یک حلقه پایتون است، اما در حال حاضر محاسبه سنگین به یک ماتمول متروکی تبدیل می شود.

### مرحله 5: از طریق im2col + matmul 实现快速 conv

با استفاده از ضرب ماتریکس یک بار عوض حلقه چهار برابر

```python
def conv2d_im2col(x, w, b=None, stride=1, padding=0):
    c_out, c_in, kh, kw = w.shape
    cols, h_out, w_out = im2col(x, kh, kw, stride, padding)
    w_flat = w.reshape(c_out, -1)
    out = w_flat @ cols
    if b is not None:
        out += b[:, None]
    return out.reshape(c_out, h_out, w_out)
```

درست بودن چک: دو اجرا در حال انجام

```python
rng = np.random.default_rng(0)
x = rng.normal(0, 1, (3, 16, 16)).astype(np.float32)
w = rng.normal(0, 1, (8, 3, 3, 3)).astype(np.float32)
b = rng.normal(0, 1, (8,)).astype(np.float32)

y_naive = conv2d_naive(x, w, b, padding=1)
y_im2col = conv2d_im2col(x, w, b, padding=1)

print(f"max abs diff: {np.max(np.abs(y_naive - y_im2col)):.2e}")
```

`max abs diff`باید در`1e-5`左右── این تفاوت از نقطه شناور 累加顺序 است، نه خطا──

### مرحله 6: یک گروه هسته های طراحی دستکاری

پنج فیلتر، نمایش یک لایه کنو در هر تمرین قبل از هر چیزی که می تواند نشان دهد.

```python
KERNELS = {
    "identity": np.array([[0, 0, 0], [0, 1, 0], [0, 0, 0]], dtype=np.float32),
    "blur_3x3": np.ones((3, 3), dtype=np.float32) / 9.0,
    "sharpen": np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]], dtype=np.float32),
    "sobel_x": np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=np.float32),
    "sobel_y": np.array([[-1, -2, -1], [0, 0, 0], [1, 2, 1]], dtype=np.float32),
}

def apply_kernel(img2d, kernel):
    x = img2d[None].astype(np.float32)
    w = kernel[None, None]
    return conv2d_im2col(x, w, padding=1)[0]
```

应用到任意灰度图像 上时,blur 会柔化, sharpen 会让边缘更清晰,Sobel-x 会点亮垂直边缘,Sobel-y 会点亮 افقی边缘──这些正是AlexNet 和 VGG 中第一个训练出的 conv layer 最终学到的模式,因为优秀的图像模型无论接下来的任务是什么,都需要边缘和斑探测器──

## استفاده کن
پایتورچ`nn.Conv2d`استفاده از خودگرد٬ هسته های CUDA و بهینه سازی cuDNN 包装了同一个操作──形形语义 完全相同──

```python
import torch
import torch.nn as nn

conv = nn.Conv2d(in_channels=3, out_channels=64, kernel_size=3, stride=1, padding=1)
print(conv)
print(f"weight shape: {tuple(conv.weight.shape)}   # (C_out, C_in, K, K)")
print(f"bias shape:   {tuple(conv.bias.shape)}")
print(f"param count:  {sum(p.numel() for p in conv.parameters())}")

x = torch.randn(8, 3, 224, 224)
y = conv(x)
print(f"\ninput  shape: {tuple(x.shape)}")
print(f"output shape: {tuple(y.shape)}")
```

.`padding=1`换成 `padding=0`، تا اون موقع که به 222x222 برسيم`stride=1`换成 `stride=2`،درسته به 112x112... همون فرمولي که تو يادت مياد

## تحویلش بده
本课会产出:

- `outputs/prompt-cnn-architect.md`: یک پرامپت، اندازه ورودی مشخص شده ٬ پارامتر بودجه و هدف میدان گیرنده ٬ بعد، طراحی یک گروه `Conv2d`لایه ها و در هر مرحله با استفاده از K/S/P درست
- `outputs/skill-conv-shape-calculator.md`: یک مهارت، از لایه به لایه از طریق مشخصات شبکه،并 بازگشت به شکل خروجی هر بلوک 、 میدان گیرنده 和 شمار پارتمنتها

## تمرین
1. **(Easy)**给定一个128×128 خاکستری 输入,以及一组 `[Conv3x3(s=1,p=1), Conv3x3(s=2,p=1), Conv3x3(s=1,p=1), Conv3x3(s=2,p=1)]`, دستکاری محاسبه هر طبقه از اندازه فضای خروجی و میدان گیرنده . با استفاده از یک از convs ساخته شده از PyTorch`nn.Sequential`进行验证。
2. **(Medium)**扩展 `conv2d_naive`و`conv2d_im2col`، اجازه بده قبول کنن`groups`参数―― اثبات`groups=C_in=C_out`می توان پیچیدگی عمق را تکرار کرد و شمارش پارامتر آن`C * K * K`، بجاي اين`C * C * K * K`
3. **(Hard)**دستکاری`conv2d_im2col`                                                                                                                                                                                                                                                              `x`و`w`در همان واردات و وزن بالا با`torch.autograd.grad`验证──关键技巧是:`col2im`و بايد پنجره ها رو هم اضافه کنه

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Convolution | “滑动一个 filter” | 一个在每个空间位置用 shared weights 应用的可学习 dot product；数学上是 cross-correlation，但大家都叫它 convolution |
| Kernel / filter | “feature detector” | 一个形状为 (C_in, K, K) 的小型 weight tensor，它与输入窗口的 dot product 会产生一个输出像素 |
| Stride | “每次跳多远” | 连续 kernel placements 之间的步长；stride 2 会让每个空间维度减半 |
| Padding | “边缘上的零” | 在输入周围添加的额外值，使 kernel 可以以边界像素为中心；`same` padding 会让输出尺寸等于输入尺寸 |
| Receptive field | “neuron 能看到多少” | 某个输出 activation 所依赖的原始输入 patch，会随着深度和 stride 增长 |
| im2col | “GEMM trick” | 把每个 receptive window 重排成列，让 convolution 变成一次大型 matrix multiply，这是每个快速 conv kernel 的核心 |
| Depthwise conv | “每个 channel 一个 kernel” | 一个满足 `groups == C_in` 的 conv，每个输出 channel 只由匹配的输入 channel 计算得到；是 MobileNet 和 ConvNeXt 的 backbone |
| Translation equivariance | “输入平移，输出平移” | 输入平移 k 个像素时，输出也平移 k 个像素的性质；shared weights 天然带来这个性质 |

## 延伸阅读
- [A guide to convolution arithmetic for deep learning (Dumoulin & Visin, 2016)](https://arxiv.org/abs/1603.07285) هر门课程都会借鉴 权威图解
- [CS231n: Convolutional Neural Networks for Visual Recognition](https://cs231n.github.io/convolutional-networks/) 经典 سخنرانی یادداشت, شامل اولیه im2col  توضیح
- [The Annotated ConvNet (fast.ai)](https://nbviewer.org/github/fastai/fastbook/blob/master/13_convolutions.ipynb) یک دفترچه یادداشت از دست نوشتن کنولسیون 走到训练数字分类器
- [Receptive Field Arithmetic for CNNs (Dang Ha The Hien)](https://distill.pub/2019/computing-receptive-fields/)  دارای میدان پذیر مقالات درجه کیفیت 计算交互式讲解器
