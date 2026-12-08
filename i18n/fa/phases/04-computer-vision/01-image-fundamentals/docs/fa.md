# 图像基础  پکسل٬ کانال٬ فضای رنگی

> هر مدل دیدي که بعد از اين استفاده ميکني از اين موضوع شروع ميشه

**类型：**ساخت
**语言：**پیتون
**前置要求：**مرحله 1 درس 12 (عملیات تنسور) ، مرحله 3 درس 11 (درانی تا پیتورچ)
**时间：**حدود 45 دقیقه

## هدف یادگیری

- توضیح اینکه چگونه صحنه های مداوم به پیکسل ها تقسیم می شوند و همچنین تصمیم گیری در مورد نمونه گیری و اندازه گیری چرا محدودیت های بالای هر مدل پایین را تعیین می کند
- به عنوان آرایه NumPy تصویر را به عنوان آرایه NumPy 读取、切片和检查,并熟练在HWC和CHW布局之间切换
- در RGB, خاکستری, HSV و YCbCr, تغییر، توضیح دادن هر نوع فضای رنگی
- 严格按照火视的预期应用 پکسل 级预处理(normalisation、standardize、size、channel-first)

## 问题

هر مقاله ای که میخوای بشی، هر وزن پیش از آموزش، هر API دید مورد استفاده قرار می گیرد، و فرض می کند که واردات با کدگذاری خاصی باشد.`uint8`图像传给期望 `float32`مدل هنوز هم اجرا می شود و نتیجه بی معنی به دست می آورد. به شبکه آموزش داده شده در RGB، دقت به ۱۰ درصد کاهش می یابد. وقتی مدل انتظار می رود که کانال ها اول باشند و شما به آن کانال ها آخرین ورودی بدهید، لایه اول کنو به عنوان کانال ویژگی قرار می گیرد.

وقتی می دانید که کنولوشن در آنچه روی آن حرکت می کند، خود پیچیده نیست. مشکل این است که،  یک تصویر برای دوربین، JPEG decoder،PIL،OpenCV،torchvision و CUDA هسته برای معنی متفاوت است.

این کلاس این پایه را اصلاح می کند تا محتوای بعدی این مرحله بر روی آن ساخته شود. تا آخر، شما می دانید که پیکسل چیست، چرا هر پیکسل سه عدد دارد و نه یک، با آمار ImageNet عادی سازی کنید.

## 概念

### 完整预处理 لوله یک览

هر سیستم دید سطح تولید یک سلسله قابل برگشت است. هر مرحله ای که از آن خارج می شود، ورودی که مدل می بیند، متفاوت از ورودی که در تمرین می باشد.

```mermaid
flowchart LR
    A["Image file<br/>(JPEG/PNG)"] --> B["Decode<br/>uint8 HWC"]
    B --> C["Convert<br/>colorspace<br/>(RGB/BGR/YCbCr)"]
    C --> D["Resize<br/>shorter side"]
    D --> E["Center crop<br/>model size"]
    E --> F["Divide by 255<br/>float32 [0,1]"]
    F --> G["Subtract mean<br/>Divide by std"]
    G --> H["Transpose<br/>HWC → CHW"]
    H --> I["Batch<br/>CHW → NCHW"]
    I --> J["Model"]

    style A fill:#fef3c7,stroke:#d97706
    style J fill:#ddd6fe,stroke:#7c3aed
    style G fill:#fecaca,stroke:#dc2626
    style H fill:#bfdbfe,stroke:#2563eb
```

红色和蓝色两个框是80% 静默失败发生的地方:缺少标准化,以及布局 错误――

### پکسل نمونه ای است نه شکل مربع

سنسور دوربین قرار می گیرد در یک فوتون کوچک در شبکه. هر یک از این سنسور ها در یک دوره کوچک نور را جمع می کند و ولتاژ متناسب با تعداد فوتون ها را تولید می کند. سپس سنسور این ولتاژ را به یک عدد کامل تقسیم می کند. یک سنسور به یک پیکسل تبدیل می شود.

```
Continuous scene                 Sensor grid                     Digital image
(infinite detail)                (H x W detectors)               (H x W integers)

    ~~~~~                        +--+--+--+--+--+                 210 198 180 155 120
   ~   ~   ~                     |  |  |  |  |  |                 205 195 178 152 118
  ~ light ~      ---->           +--+--+--+--+--+     ---->       200 190 175 150 115
   ~~~~~                         |  |  |  |  |  |                 195 185 170 148 112
                                 +--+--+--+--+--+                 188 180 165 145 108
```

این مرحله دو انتخاب را به وجود می آورد که محدودیت های بالای تمام وظایف زیر را تعیین می کند:

- **Spatial sampling**تصمیم گیری در صحنه هر بار به اندازه ی چند دستگاه گیرنده ای.
- **Intensity quantization**تصمیم گیری ولتاژ 被分桶得多细──8 بیت 提供 256 سطح، استانداردهای نمایش──10、12、16 بیت 提供平滑的 Gradient، برای تصویربرداری پزشکی、HDR و لوله سنسور خام بسیار مهم است──

پیکسل نه با رنگ مساحت است. این یک اندازه گیری منحصر به فرد است.

### چرا سه کانال هست؟

یک آشکارساز 会统计整个可见光谱范围内的光子,那就是灰度. برای بدست آوردن رنگ,sensor 会用红、绿、蓝过 mozaic 覆盖网格.经过测试后,每个空间位置都有三个整数:附近红色过器、绿色过器和蓝色过器的响应.

```
One pixel in memory:

    (R, G, B) = (210, 140, 30)   <- reddish-orange

An H x W RGB image:

    shape (H, W, 3)     stored as   H rows of W pixels of 3 values
                                    each in [0, 255] for uint8
```

三并不奇奇怪── دوربین عمیق 会添加Z کانال──卫星会添加红外线和紫外线带──扫描 پزشکی معمولا یک کانال دارد(X-ray、CT) یا کانال های زیادی(هایپرسپکترال)── تعداد کانال ها در محور آخر است؛ لایه کنو به صورت یکپارچه می شود 会学习跨频道 混合──

### 两种布局公约:HWC 和 CHW

با هم يک تنسور، دو دسته... هر كسي مي خواد يکي از آنها رو انتخاب کنه...

```
HWC (height, width, channels)           CHW (channels, height, width)

   W ->                                    H ->
  +-----+-----+-----+                     +-----+-----+
H |R G B|R G B|R G B|                   C |R R R R R R|
| +-----+-----+-----+                   | +-----+-----+
v |R G B|R G B|R G B|                   v |G G G G G G|
  +-----+-----+-----+                     +-----+-----+
                                          |B B B B B B|
                                          +-----+-----+

   PIL, OpenCV, matplotlib,              PyTorch, most deep learning
   almost every image file on disk       frameworks, cuDNN kernels
```

دلیل وجود CHW این است که هسته کنولسیون در کنار H و W حرکت می کند. محور کانال را در جلو قرار می دهد، به این معنی که هر هسته می تواند هر کانال را در سطح دو بعدی بالا ببیند. بنابراین، شکل ویکتور را در سطح دو بعدی مشاهده می کند.

شما وارد میشه 1000 بار

```
img_chw = img_hwc.transpose(2, 0, 1)      # NumPy
img_chw = img_hwc.permute(2, 0, 1)        # PyTorch tensor
```

طرح حافظه 可视化:

```mermaid
flowchart TB
    subgraph HWC["HWC — pixels stored interleaved (PIL, OpenCV, JPEG)"]
        H1["row 0: R G B | R G B | R G B ..."]
        H2["row 1: R G B | R G B | R G B ..."]
        H3["row 2: R G B | R G B | R G B ..."]
    end
    subgraph CHW["CHW — channels stored as stacked planes (PyTorch, cuDNN)"]
        C1["plane R: entire H x W of red values"]
        C2["plane G: entire H x W of green values"]
        C3["plane B: entire H x W of blue values"]
    end
    HWC -->|"transpose(2, 0, 1)"| CHW
    CHW -->|"transpose(1, 2, 0)"| HWC
```

### باط محدوده و dtype

سه نوع کنوانسیون

| Convention | dtype | Range | 你会在哪里见到它 |
|------------|-------|-------|------------------|
| Raw | `uint8` | [0, 255] | Disk 上的文件、PIL、OpenCV output |
| Normalized | `float32` | [0.0, 1.0] | `img.astype('float32') / 255` 之后 |
| Standardized | `float32` | 大约 [-2, +2] | 减去 mean 并除以 std 之后 |

شبکه کنولوشنالی در ورودی استاندارد بالا آموزش داده شده است.`mean=[0.485, 0.456, 0.406]``std=[0.229, 0.224, 0.225]`در مجموعه آموزش کامل ImageNet بالا، برای [0, 1] پیکسل های نرمال شده  محاسبه شده حاصل از سه کانال متوسط ریاضی و انحراف استاندارد`uint8`输入给期望标准化的 مدل شناور، 是应用视觉中最常见的静默失败

### فضاهای رنگی و چرا وجود دارند

RGB یک فرمت ضبط است، اما همیشه برای مدل مفید ترین نشان دهنده نیست.

```
 RGB               HSV                       YCbCr / YUV

 R red             H hue (angle 0-360)       Y luminance (brightness)
 G green           S saturation (0-1)        Cb chroma blue-yellow
 B blue            V value/brightness (0-1)  Cr chroma red-green

 Linear to         Separates color from      Separates brightness from
 sensor output     brightness. Useful for    color. JPEG and most video
                   color thresholding, UI    codecs compress the chroma
                   sliders, simple filters   channels harder because the
                                             human eye is less sensitive
                                             to chroma detail than to Y.
```

برای اکثر سی ان ان های مدرن، شما به RGB وارد می شوید.

- **HSV** کد CV کلاسیک  بخش بندی مبتنی بر رنگ  توازن سفید
- **YCbCr** 读取JPEG 内部、视频管线、 فقط روی مدل فوق العاده وضوح Y بالا عمل می کند。
- **Grayscale** مدل OCR٬ سند، و هر رنگ یک متغیر آزار دهنده است نه وضعیت سیگنال٬

از RGB 转灰度 转灰度 增加权和,不是平均值, چون چشم انسان نسبت به سبز نسبت به قرمز یا آبی حساس تر است:

```math
Y = 0.299 R + 0.587 G + 0.114 B \qquad \text{(ITU-R BT.601, 经典权重)}
```

### نسبت جنبه ها٬ اندازه گیری و انترپولاسیون

هر مدل دارای اندازه ورودی ثابت است. بیشتر دسته بندی کننده ImageNet 224x224، آشکارساز مدرن (معمولا 384x384 یا 512x512) است.

- **Resize shorter side, then center crop** 标准 ImageNet ترکیب。 حفظ نسبت ابعاد، رها کردن یک条边缘 پکسل。
- **Resize and pad** حفظ نسبت جنبه ها و هر پیکسل، اضافه کردن سیاه边―― تشخیص و OCR
- **Resize directly to target** 拉伸图像──便宜,会扭曲几何, اما برای بسیاری از وظایف طبقه بندی 足够好──

وقتی شبکه جدید با شبکه قدیمی در ارتباط نیست، روش تعصب تصمیم می گیرد که چگونه پیکسل های میان را محاسبه کند:

```
Nearest neighbour     fastest, blocky, only choice for masks/labels
Bilinear              fast, smooth, default for most image resizing
Bicubic               slower, sharper on upscaling
Lanczos               slowest, best quality, used for final display
```

经验法则: آموزش با استفاده از دو خطی، شما خواهید دید از دارایی با استفاده از دو قطب یا لنچوس، هر چیزی که شامل عدد کامل کلاس ID از نزدیک ترین استفاده کنید.


```figure
conv-output-size
```

## ساختش

### 步骤 1: بارگذاری تصویر و شکل بررسی

استفاده از کالسین بارگذاری هرچه JPEG یا PNG, تبدیل به NumPy, و چاپ محتوای شما می توانید استفاده کنید. برای ارائه یک مثال مشخصی از راه اندازی آنلاین, اینجا ترکیب یک张图――

```python
import numpy as np

def synthetic_rgb(h=128, w=192, seed=0):
    rng = np.random.default_rng(seed)
    yy, xx = np.meshgrid(np.linspace(0, 1, h), np.linspace(0, 1, w), indexing="ij")
    r = (np.sin(xx * 6) * 0.5 + 0.5) * 255
    g = yy * 255
    b = (1 - yy) * xx * 255
    rgb = np.stack([r, g, b], axis=-1) + rng.normal(0, 6, (h, w, 3))
    return np.clip(rgb, 0, 255).astype(np.uint8)

arr = synthetic_rgb()

print(f"type:   {type(arr).__name__}")
print(f"dtype:  {arr.dtype}")
print(f"shape:  {arr.shape}     # (H, W, C)")
print(f"min:    {arr.min()}")
print(f"max:    {arr.max()}")
print(f"pixel at (0, 0): {arr[0, 0]}")
```

预期 تولید:`shape: (H, W, 3)``dtype: uint8`、مجموعه `[0, 255]`❖ هر بايت از كامرا٬ JPEG decoder یا ژنراتور مصنوعي باشد، همه اين ها نمايشي هاي كانونيك در ديسک هستند

### مرحله 2: جدا کردن کانال و دوباره ترتیب دادن

分别取出R、G、B,然后从HWC 转换为Pytorch使用的CHW──

```python
R = arr[:, :, 0]
G = arr[:, :, 1]
B = arr[:, :, 2]
print(f"R shape: {R.shape}, mean: {R.mean():.1f}")
print(f"G shape: {G.shape}, mean: {G.mean():.1f}")
print(f"B shape: {B.shape}, mean: {B.mean():.1f}")

arr_chw = arr.transpose(2, 0, 1)
print(f"\nHWC shape: {arr.shape}")
print(f"CHW shape: {arr_chw.shape}")
```

سه خط خاکستری، هر کانال یک.CHW فقط محور وزن است.

### 步骤 3:تحول خاکستری و HSV

اضافه شده و خاکستری، سپس دست به RGB به HSV

```python
def rgb_to_grayscale(rgb):
    weights = np.array([0.299, 0.587, 0.114], dtype=np.float32)
    return (rgb.astype(np.float32) @ weights).astype(np.uint8)

def rgb_to_hsv(rgb):
    rgb_f = rgb.astype(np.float32) / 255.0
    r, g, b = rgb_f[..., 0], rgb_f[..., 1], rgb_f[..., 2]
    cmax = np.max(rgb_f, axis=-1)
    cmin = np.min(rgb_f, axis=-1)
    delta = cmax - cmin

    h = np.zeros_like(cmax)
    mask = delta > 0
    argmax = np.argmax(rgb_f, axis=-1)
    rmax = mask & (argmax == 0)
    gmax = mask & (argmax == 1)
    bmax = mask & (argmax == 2)
    h[rmax] = ((g[rmax] - b[rmax]) / delta[rmax]) % 6
    h[gmax] = ((b[gmax] - r[gmax]) / delta[gmax]) + 2
    h[bmax] = ((r[bmax] - g[bmax]) / delta[bmax]) + 4
    h = h * 60.0

    s = np.divide(delta, cmax, out=np.zeros_like(delta), where=cmax > 0)
    v = cmax
    return np.stack([h, s, v], axis=-1)

gray = rgb_to_grayscale(arr)
hsv = rgb_to_hsv(arr)
print(f"gray shape: {gray.shape}, range: [{gray.min()}, {gray.max()}]")
print(f"hsv   shape: {hsv.shape}")
print(f"hue range: [{hsv[..., 0].min():.1f}, {hsv[..., 0].max():.1f}] degrees")
print(f"sat range: [{hsv[..., 1].min():.2f}, {hsv[..., 1].max():.2f}]")
print(f"val range: [{hsv[..., 2].min():.2f}, {hsv[..., 2].max():.2f}]")
```

Hue's output unit is degree, saturation 和 value در [0, 1] 中── این با OpenCV `hsv_full`توافق نامه

### 步骤 4: عادی سازی  استاندارد سازی و بازگردانیدن

از بایت خام 转到预训的 ImageNet مدل 期望的精确 Tensor,然后再转回来──

```python
mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
std = np.array([0.229, 0.224, 0.225], dtype=np.float32)

def preprocess_imagenet(rgb_uint8):
    x = rgb_uint8.astype(np.float32) / 255.0
    x = (x - mean) / std
    x = x.transpose(2, 0, 1)
    return x

def deprocess_imagenet(chw_float32):
    x = chw_float32.transpose(1, 2, 0)
    x = x * std + mean
    x = np.clip(x * 255.0, 0, 255).astype(np.uint8)
    return x

x = preprocess_imagenet(arr)
print(f"preprocessed shape: {x.shape}     # (C, H, W)")
print(f"preprocessed dtype: {x.dtype}")
print(f"preprocessed mean per channel:  {x.mean(axis=(1, 2)).round(3)}")
print(f"preprocessed std  per channel:  {x.std(axis=(1, 2)).round(3)}")

roundtrip = deprocess_imagenet(x)
max_diff = np.abs(roundtrip.astype(int) - arr.astype(int)).max()
print(f"roundtrip max pixel diff: {max_diff}    # should be 0 or 1")
```

متوسط هر کانال 应接近0,std 接近1―― این جفت پیش پردازش/پرداخت درست است هر مشعل`transforms.Normalize`در مورد کار هاي زيرمردون تماس بگيرين

### مرحله 5: با استفاده از روش سه نوع تعقيب اندازه گیری

در بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا بالا

```python
def resize_coordinates(source_length, target_length):
    if target_length == 1:
        return np.zeros(1, dtype=np.float32)
    return np.linspace(0, source_length - 1, target_length, dtype=np.float32)

def nearest_resize(image, target_height, target_width):
    y = np.rint(resize_coordinates(image.shape[0], target_height)).astype(int)
    x = np.rint(resize_coordinates(image.shape[1], target_width)).astype(int)
    return image[y[:, None], x[None, :]]

def bilinear_resize(image, target_height, target_width):
    y = resize_coordinates(image.shape[0], target_height)
    x = resize_coordinates(image.shape[1], target_width)
    y0 = np.floor(y).astype(int)
    x0 = np.floor(x).astype(int)
    y1 = np.minimum(y0 + 1, image.shape[0] - 1)
    x1 = np.minimum(x0 + 1, image.shape[1] - 1)
    wy = (y - y0)[:, None, None]
    wx = (x - x0)[None, :, None]

    source = image.astype(np.float32)
    top = source[y0[:, None], x0[None, :]] * (1 - wx)
    top += source[y0[:, None], x1[None, :]] * wx
    bottom = source[y1[:, None], x0[None, :]] * (1 - wx)
    bottom += source[y1[:, None], x1[None, :]] * wx
    result = top * (1 - wy) + bottom * wy
    return np.clip(np.rint(result), 0, 255).astype(image.dtype)

target_height = arr.shape[0] * 3
target_width = arr.shape[1] * 3
nearest = nearest_resize(arr, target_height, target_width)
bilinear = bilinear_resize(arr, target_height, target_width)

def local_roughness(x):
    gy = np.diff(x.astype(float), axis=0)
    gx = np.diff(x.astype(float), axis=1)
    return float(np.abs(gy).mean() + np.abs(gx).mean())

for name, out in [("nearest", nearest), ("bilinear", bilinear)]:
    print(f"{name:>8}  shape={out.shape}  roughness={local_roughness(out):6.2f}")
```

خشن ترین قسمت نزدیک ترین قسمت، به دلیل حفظ سختی کنار است.

## استفاده کن

پیتورچ در دسته بندی٬ تنسور دستگاه های حسگر بالا انجام همان عملیات٬ کد زیر ابتدا به سمت کوتاه تر کوچک می شود، دوباره به سمت مرکز برش می کند، به صورت استاندارد می شود، در نهایت مدل پیش از آموزش تولید می شود٬ انتظار تنسور NCHW٬

```python
import torch
import torch.nn.functional as F

image_hwc = torch.from_numpy(synthetic_rgb(256, 320))
batch = image_hwc.permute(2, 0, 1).unsqueeze(0).float() / 255.0

height, width = batch.shape[-2:]
scale = 256 / min(height, width)
resized_height = round(height * scale)
resized_width = round(width * scale)
batch = F.interpolate(
    batch,
    size=(resized_height, resized_width),
    mode="bilinear",
    align_corners=False,
    antialias=True,
)

top = (resized_height - 224) // 2
left = (resized_width - 224) // 2
batch = batch[:, :, top:top + 224, left:left + 224]

mean = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
std = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)
batch = (batch - mean) / std

print(f"tensor dtype: {batch.dtype}")
print(f"batched shape: {tuple(batch.shape)}")
print(f"per-channel mean: {batch.mean(dim=(0, 2, 3)).tolist()}")
print(f"per-channel std:  {batch.std(dim=(0, 2, 3)).tolist()}")
```

چهار مرحله، ترتیب باید این باشد:把字节转换为浮动并把HWC转换为NCHW،把短侧缩小到256,取224x224的中心剪切,然后减减 ImageNet معنی并除其标准差――颠倒这个序会改变到达模型的内容――

## تحویلش بده

本课会产出:

- `outputs/prompt-vision-preprocessing-audit.md` یک کارت سریع، می تواند هر مدل یا کارت مجموعه داده را به یک لیست تبدیل کند، لیست باید با یک متغیر دقیق پیش پردازش مطابقت داشته باشد.
- `outputs/skill-image-tensor-inspector.md` یک مهارت، به هر نوع Tensor یا array شکل تصویر، گزارش dtype レイアウト  Range، و همچنین به نظر می رسد خام  عادی یا استاندارد شده

## تمرین

1. **(Easy)**分別用 OpenCV (`cv2.imread`) 和枕 加载一张 JPEG──打印`(0, 0)`处的 پکسل―― توضیح کانال-آردهای 差异، سپس یک خط تبدیل را بنویسید، اجازه دهید صف OpenCV با صف Pillow 完全 مطابق باشد――
2. **(Medium)**编写 `standardize(img, mean, std)` و برعکس، make二者能在任意 uint8 تصویر 上通过 `roundtrip_max_diff <= 1`测试── تابع شما باید بتواند با همان تماس همزمان با پردازش تصاویر واحد در HWC و دسته بندی NCHW باشد──
3. **(Hard)**取一个3频道图像网标准化的 Tensor,让它通过一个1x1 conv,该 conv学习RGB到单个灰度频道的加权混合――将重量初始化为 `[0.299, 0.587, 0.114]`،结结它们,并验证输出与你的手动`rgb_to_grayscale`در خطای نقطه شناور 范围内 تطابق٬ چه تغییراتی کلاسیک فضای رنگی می توان به یک کنولسیون 1x1 نوشت؟

## 关键术语

| Term | 人们的说法 | 它实际的意思 |
|------|----------------|----------------------|
| Pixel | “一个彩色方块” | 一个 grid location 上的一次光强采样；color 用三个数字，grayscale 用一个数字 |
| Channel | “颜色” | 堆叠成 image Tensor 的并行 spatial grid 之一；在 HWC 中是最后一个 axis，在 CHW 中是第一个 |
| HWC / CHW | “shape” | image Tensor 的 axis ordering；disk 和 PIL 使用 HWC，PyTorch 和 cuDNN 使用 CHW |
| Normalize | “缩放图像” | 除以 255，让 Pixel 落在 [0, 1] 中；这是必要的，但还不充分 |
| Standardize | “零中心化” | 按 channel 减去 mean 并除以 std，使 input distribution 匹配模型训练时看到的分布 |
| Grayscale conversion | “对 channel 求平均” | 使用系数 0.299/0.587/0.114 的加权和，匹配人类 luminance perception |
| Interpolation | “resize 如何选 Pixel” | 当新 grid 与旧 grid 不对齐时决定 output value 的规则；label 用 nearest，training 用 bilinear，display 用 bicubic |
| Aspect ratio | “宽高比” | 区分“resize and pad”和“resize and stretch”的 ratio |

## 延伸阅读

- [Charles Poynton — A Guided Tour of Color Space](https://poynton.ca/PDFs/Guided_tour.pdf) درباره اینکه چرا فضای رنگی زیادی وجود دارد و هر یک از مهم ترین و روشن ترین توضیحات فنی در زمان
- [PyTorch Vision Transforms Docs](https://pytorch.org/vision/stable/transforms.html) شما در تولید در واقع می سازید  کامل تبدیل لوله
- [How JPEG Works (Colt McAnlis)](https://www.youtube.com/watch?v=F1kYBnY6mwg) برای نمونه گیری زیر کروم٬DCT و چرا JPEG  کد YCbCr و نه RGB
- [ImageNet Preprocessing Conventions (torchvision models)](https://pytorch.org/vision/stable/models.html) `mean=[0.485, 0.456, 0.406]`منبع قدرت و هر مدل در باغ وحش چرا انتظارش رو داره
