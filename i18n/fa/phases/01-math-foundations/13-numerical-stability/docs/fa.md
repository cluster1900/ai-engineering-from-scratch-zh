# عدد ارزش ثبات

> نقطه شناور یک انتزاعی از شکاف است. در طول تمرین، به شما گاز می زند و شما متوجه نمی شوید.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 1, Lessons 01-04
**Time:** ~120 分钟

## هدف یادگیری

- استفاده از ترفند حداکثر تخفیف  تحقق مقدار ثابت نرم حداکثر و log-sum-exp
- شناسایی نقطه شناور  محاسبه بیش از حد و کاهش جریان و لغو فاجعه بار
- استفاده از تفاوت های محدود متمرکز gradients تجزیه و تحلیل و gradients عددی  برای انجام آزمایش
- توضیح اینکه چرا تمرین کردن bfloat16 优于 float16 و همچنین مقیاس خسارت  چگونه از جریان پایین درجه جلوگیری کنیم

## 问题

نماد شما سه ساعت تمرین کرد، بعد از آن از دست دادن به NaN... شما یک متن چاپ کرده اید...`inf`تا مرحله 9،002، هر درجه شهر`nan`، آموزش مرده

یا: آموزش مدل شما تمام شده است، اما دقت نسبت به ادعای مقاله کمتر از 2% است. شما همه چیز را بررسی کرده اید. ساختار سازگار است.

یا: شما از صفر به دست آوردن از دست دادن کرس-انترپی.`inf`✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿`exp(100)`در هر چارچوب ML با یک ترفند دو خط در حال پردازش این مشکل هستید.

ثبات اعداد یک مسئله تئوری نیست. این یک تمرین موفقیت آمیز یا شکست ناپذیر است.

## 概念

### IEEE 754: کامپیوتر چگونه ذخیره سازی واقعی

计算机 مطابق با استاندارد IEEE 754 将实数存储为浮点值 ⋅一个浮点 有三部分:sign bit、元和 mantissa(significand) ⋅

```
Float32 layout (32 bits total):
[1 sign] [8 exponent] [23 mantissa]

Value = (-1)^sign * 2^(exponent - 127) * 1.mantissa
```

mantissa تصمیم گیری دقیق ((有多少有效数字) ・اعضوی تصمیم گیری دامنه (((یک عدد می تواند دارای بیشتر یا بیشتر) ✿

```
Format     Bits   Exponent  Mantissa  Decimal digits  Range (approx)
float64    64     11        52        ~15-16          +/- 1.8e308
float32    32     8         23        ~7-8            +/- 3.4e38
float16    16     5         10        ~3-4            +/- 65,504
bfloat16   16     8         7         ~2-3            +/- 3.4e38
```

float32  به شما حدود 7 درجه دقت وارد می کند. این بدان معنی است که می تواند بین 1.0000001 و 1.0000002 تفاوت داشته باشد، اما نمی تواند بین 1.00000001 و 1.00000002 تفاوت داشته باشد. بعد از 7 درجه، همه چیز شور گردی است.

float16  به شما حدود 3 درجه دقت می دهد. حداکثر تعداد آن ها 65،504 است. برای ML، این دامنه بسیار نگران کننده است، زیرا منطق ها، درجه بندی ها و فعال سازی ها اغلب بیش از این ارزش هستند.

bfloat16 پاسخ گوگل به سوال مربوط به فلوات16 است. این دارای یک معترض 8-بیت مشابه با فلوات32 است.

### چرا 0.1 + 0.2= 0.3

اعداد 0.1 无法在二进制浮点中精确表示──在基础 2中,它是一个循环小数:

```
0.1 in binary = 0.0001100110011001100110011... (repeating forever)
```

Float32 می تواند آن را به 23 بیت از mantissa. ذخیره ارزش حدود 0.100000001490116 است. به همین ترتیب، 0.2 ذخیره برای حدود 0.200000002980232 است.

```
In Python:
>>> 0.1 + 0.2
0.30000000000000004

>>> 0.1 + 0.2 == 0.3
False
```

این برای ML مهم است، چون:

1. 像 `if loss < threshold`این نوع از خسارت ها می توانند جواب اشتباه بدهند
2. 累积许多小值(数千步的 渐进更新)会偏离真相和
3. اگه استفاده کنم`==`مقایسه با فلوات، چکوم و تست های قابل بازیافتیت

修复方法: همیشه استفاده نکن`==`مقایسه با شناورها`abs(a - b) < epsilon`یا`math.isclose()`

### لغو فاجعه بار

وقتی شما به دو نقطه شناور تقریبا مشابه کاهش می دهید، تعداد ساعت ها، اعداد موثر یکدیگر را با هم با هم مقابله می کنند، بقیه اش به شور گردی بلند ارتقا می یابد.

```
a = 1.0000001    (stored as 1.00000011920929 in float32)
b = 1.0000000    (stored as 1.00000000000000 in float32)

True difference:  0.0000001
Computed:         0.00000011920929

Relative error: 19.2%
```

این به این معنی است که یک بار کاهش خطا نسبت به ۱۹٪ ایجاد می شود. در ML، این وضعیت به نظر می رسد:

- استفاده از متوسط ارزش داده محاسبه تفاوت:当 $\mathbb{E}[x]$ خیلی وقت پیش$\mathbb{E}[x^2] - \mathbb{E}[x]^2$
- احتمالات ثبت دو نوع تقریبا مشابه
- استفاده از过小 epsilon  محاسبه گرادینت تفاوت های محدود

修复方法:重排公式,避免相减两个很大且几乎相等数――对方差,使用威尔福德算法,或先对数据居中――对日记概率,始终在日记空间中工作――

### جریان بیش از حد و جریان پایین

بیش از حد جریان 发生在结果过大,无法表示时――下流 发生在结果过小时――比最小可表示正数还接近零) 』

```
Float32 boundaries:
  Maximum:  3.4028235e+38
  Minimum positive (normal): 1.175e-38
  Minimum positive (denorm): 1.401e-45
  Overflow:  anything > 3.4e38 becomes inf
  Underflow: anything < 1.4e-45 becomes 0.0
```

`exp()`函数是 ML  منبع اصلی:

```
exp(88.7)  = 3.40e+38   (barely fits in float32)
exp(89.0)  = inf         (overflow)
exp(-87.3) = 1.18e-38   (barely above underflow)
exp(-104)  = 0.0         (underflow to zero)
```

`log()`函数会碰到另一个方向问题:

```
log(0.0)   = -inf
log(-1.0)  = nan
log(1e-45) = -103.3      (fine)
log(1e-46) = -inf        (input underflowed to 0, then log(0) = -inf)
```

در میان ML،`exp()`در حال حاضر نرمترین، سیگمائید و احتمال محاسبه شده است.`log()`در حال حاضر در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که در حالي که دري که در حالي که دري که دري`log(exp(x))`组合就是雷区――

### ترفند ثبت رقم و حساب

直接计算 `log(sum(exp(x_i)))`در مقدار بالا خطرناکه اگه هرچیزی باشه`x_i`خیلی بزرگ`exp(x_i)`ميخوام از اينجا برم`x_i`خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی خیلی`exp(x_i)`شهر به صفر مي رود و`log(0)`آره`-inf`

این ترفند: در جستجوی معادل  قبل از آن از دست دادن حداکثر ارزش

```math
\log\left(\sum_i \exp(x_i)\right) = \max(x) + \log\left(\sum_i \exp(x_i - \max(x))\right)
```

چرا اين کار ميکنه؟`max(x)`بعد، بزرگترین نماد نماد`exp(0) = 1` امکان ندارد که بیش از حد اتفاق بیفتد  در میان طلب و تقاضا حداقل یک عدد یک است، بنابراین مجموع و حداقل یک است.`log(1) = 0`✿ امکان نداره که به سمت پایین بیاد`-inf`

 اثبات:

```math
\begin{aligned}
& \log\left(\sum_i \exp(x_i)\right) \\
&= \log\left(\sum_i \exp(x_i - c + c)\right) && \text{（加上并减去 } c\text{）} \\
&= \log\left(\sum_i \exp(x_i - c) \cdot \exp(c)\right) && (\exp(a+b) = \exp(a) \cdot \exp(b)) \\
&= \log\left(\exp(c) \cdot \sum_i \exp(x_i - c)\right) && \text{（提取公因子 } \exp(c)\text{）} \\
&= c + \log\left(\sum_i \exp(x_i - c)\right) && (\log(a \cdot b) = \log(a) + \log(b))
\end{aligned}
```

.`c = max(x)`،افشال رو از بین بردن

اين ترفند در ML هر جا قابل مشاهده است:
- نرمال شدن نرم ماکس
- کاهش کرس-انترپی 计算
- مدل های تسلسل 中的 امکان ثبت 求和
- ترکیب گاسیان
- نتیجه گیری متغیر

### چرا نرم ماکس نیاز به ترفند مکس تخفیف دارد؟

Softmax خواهد شد Logits 转换为概率:

```math
\mathop{\mathrm{softmax}}(x_i) = \frac{\exp(x_i)}{\sum_j \exp(x_j)}
```

بدون اين ترفند، لغو ها به خاطر [100، 101, 102] باعث زيادتي مي شوند:

```
exp(100) = 2.69e43
exp(101) = 7.31e43
exp(102) = 1.99e44
sum      = 2.99e44

2.69e43 > 3.4e38, the float32 maximum, so every term overflows.
exp(88.7) is already at the float32 limit.
exp(100) = inf in float32.
```

با استفاده از این ترفند، از دست دادن حداکثر x = 102:

```
exp(100 - 102) = exp(-2) = 0.135
exp(101 - 102) = exp(-1) = 0.368
exp(102 - 102) = exp(0)  = 1.000
sum = 1.503

softmax = [0.090, 0.245, 0.665]
```

احتمالات کاملاً یکسان هستند. محاسبه امن است. این یک مطلوب نیست.

### NaN 和 Inf:检测与预防

`nan`(نه شماره) و`inf`(بعد از حد) می شود مثل ویروس در محاسبه پخش می شود.`nan`‫موقع وزن رو عوض می کنه`nan`، تا هر محصول بعدش رو تبدیل کنه`nan`آموزش در مرحله ي مرگ مي ميره

`inf`چگونه ظاهر شود:
- برای یک عدد واقعی بزرگ اجرا کنید`exp()`
- غیر از صفر:`1.0 / 0.0`
- تراکم ها 中的 `float32`پرتاب

`nan`چگونه ظاهر شود:
- `0.0 / 0.0`
- `inf - inf`
- `inf * 0`
- برای انجام منفی`sqrt()`
- برای انجام منفی`log()`
- هرچیزی که مربوطه`nan`ریاضیات

检测:

```python
import math

math.isnan(x)       # True if x is nan
math.isinf(x)       # True if x is +inf or -inf
math.isfinite(x)    # True if x is neither nan nor inf
```

策略 پیشگیری:

1. کلیمپ`exp()`                                                                                                                                                                                                                                                              `exp(clamp(x, -80, 80))`
2. 给 ناوگان 加 epsilon:`x / (y + 1e-8)`
3. در`log()`內加 :`log(x + 1e-8)`
4. استفاده استقرار实现 (log-sum-exp, مستحکم softmax)
5. استفاده از تراش درجه ای  جلوگیری از وزن  انفجار
6. 调试时在每次前进通过 后检查 `nan`-بله .`inf`

### بررسی درجه بندی عددی

گرادینت های تحلیلی ((از Backpropagation) ممکن است خطا باشد.

تفاوت مرکزی 公式:

```math
\frac{df}{dx} \approx \frac{f(x + h) - f(x - h)}{2h}
```

اینم$O(h^2)$精度,远好于 پیش رو تفاوت $(f(x+h) - f(x)) / h$، بعدش فقط$O(h)$

选择 $h$:太大则近似不准确──太小则 فاجعه بار لغو 会毁掉结果──`h = 1e-5`تا`1e-7`خیلی خوب میبینم

روش چک: تفاوت نسبی بین ترازۀ تحلیلی و عددی ٬

```math
\text{relative\_error} = \frac{\lvert \text{grad}_{\text{analytical}} - \text{grad}_{\text{numerical}} \rvert}{\max(\lvert \text{grad}_{\text{analytical}} \rvert, \lvert \text{grad}_{\text{numerical}} \rvert, 10^{-8})}
```

经验规则:
- اشتباه نسبتي < 1e-7: کامل , درجه درست
- relative_error < 1e-5: قابل قبول، خیلی ممکن درست
- relative_error > 1e-3: چیزی اشتباه شده
- relative_error > 1:Gradient 完全错误

هر زمان که یک لایه جدید یا عملکرد از دست دادن را اجرا کنید، باید گرادینتهای را بررسی کنید.`torch.autograd.gradcheck()`

### آموزش دقیق مخلوط

GPU های مدرن دارای سخت افزار های ویژه هستند، می توان از float32 快 2-8 倍地计算 float16 ضربات ماتریکس استفاده کرد.

```
1. Maintain float32 master copy of weights
2. Forward pass in float16 (fast)
3. Compute loss in float32 (prevents overflow)
4. Backward pass in float16 (fast)
5. Scale gradients to float32
6. Update float32 master weights
```

纯浮16 训练问题: gradients 往往非常小(1e-8 或更小) ・Float16 会把低于约 6e-8 هر مقدار زیر جریان 为零。模型会停止学习,因为所有 渐进更新 都是零。

修复方法是 مقیاس خسارت:

```
1. Multiply loss by a large scale factor (e.g., 1024)
2. Backward pass computes gradients of (loss * 1024)
3. All gradients are 1024x larger (pushed above float16 underflow)
4. Divide gradients by 1024 before updating weights
5. Net effect: same update, but no underflow
```

مقیاس گذاری پویایی از دست دادن 会自动调整尺度因子──从一个大值(65536)开始──如果梯度过溢 成 `inf`، تا نصف بشه اگه$N$步没有溢出,就加倍――

### Bfloat16 vs Float16: چرا Bfloat16 در تمرینات برنده شدن

```
float16:   [1 sign] [5 exponent]  [10 mantissa]
bfloat16:  [1 sign] [8 exponent]  [7 mantissa]
```

فلوات16 精度更高(10 mantissa bits vs 7),但范围有限(最大约65,504) ・bfloat16 精度较低,但范围与float32 相同(最大约3.4e38) ・

برای آموزش شبکه عصبی:

- فعال سازی و ثبت در دوران تمرین اغلب بیش از 65،504 است.
- float16  نیاز به مقیاس پذیری از دست دادن دارد، اما bfloat16 معمولاً نیازی به آن ندارد، زیرا دامنه آن طیف بزرگی درجه ای را پوشش می دهد.
- bfloat16 یک قطع ساده از float32 است: از دست دادن پایین 16 位 mantissa.

فلوات 16 بیشتر مناسب است برای نتیجه گیری، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای تمرین، فلوات 16 بیشتر مناسب است برای استفاده از فلوات 16 و فلوات 16 و فلوات 16 برای استفاده از فلوات 16 و فلوات 16 (Float 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات 16 و فلوات و فلوات 16 و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات و فلوات

### ترازیدن درجه

gradients انفجار در gradients رخ می دهد  عبور از بسیاری از سطوح زمانی که شاخص درجه رشد است (((

两种剪辑:

**Clip by value：**هر عنصر درجه اینده

```
grad = clamp(grad, -max_val, max_val)
```

ساده، ولي ممکنه جهت متری درجه ای رو عوض کنه

**Clip by norm：**缩放整个 Gradient Vector,使其规范不超过值──

```
if ||grad|| > max_norm:
    grad = grad * (max_norm / ||grad||)
```

نگه داشتن مسیر درجه بندی`torch.nn.utils.clip_grad_norm_()`آنچه باید انجام شود، انتخاب استاندارد است.

典型值:ترانسفارمر ها 使用 `max_norm=1.0`,RL استفاده `max_norm=0.5`, شبکه های ساده تر استفاده کنید`max_norm=5.0`

کليپ گريدينت نه هک است. يه دستگاه ايمني است. بدون آن، يه دسته غير معمول مي تواند گريدينت بزرگي پيدا کنه.

### لایه های عادی سازی  به عنوان یک عدد استقرار دهنده

استاندارد سازی دسته بندی٬ استاندارد سازی لایه و استاندارد سازی RMS معمولا برای کمک به آموزش تنظیم کننده ها معرفی می شوند.

 بدون عادی سازی، فعال سازی ها در سطح شاخص ها افزایش یا کاهش می یابد:

```
Layer 1: values in [0, 1]
Layer 5: values in [0, 100]
Layer 10: values in [0, 10,000]
Layer 50: values in [0, inf]
```

عادی سازی 会在每一层重新居中并重新缩放激活:

```math
\mathop{\mathrm{LayerNorm}}(x) = \frac{x - \mathop{\mathrm{mean}}(x)}{\mathop{\mathrm{std}}(x) + \epsilon} \cdot \gamma + \beta
```

`epsilon`(معمولاً برای 1e-5) در تمام فعال سازی ها هم زمان جلوگیری از حذف از صفر.`gamma`و`beta`اجازه بده شبکه هر اندازه ای که نیاز داره رو باز کنه

این باعث می شود که ارزش میان شبکه در محدوده امنیت ارقام باقی بماند، و از عبور جلو و همچنین از انفجار درجه ای در مسیر عقب جلوگیری کند.

### 常见 ML 数值 خطا

**Bug：Loss 在几个 epochs 后变成 NaN。**
علت:logits 变得太大,软max溢出了. یا نرخ یادگیری 太高,重量发散了.
修复: استفاده از نرم استاندارد (max) ، کاهش سرعت یادگیری،加入 Gradient clipping。

**Bug：Loss 卡在 log(num_classes)。**
علت: مدل به احتمالات یکسانی نزدیک می شود٬ معمولاً به معنای انحدار ها در حال ناپدید شدن است٬ یا مدل کاملاً بدون یادگیری است٬
修复: چک چک برچسب های داده ها 是否正确,校验损失函数, چک چک مرده ReLUs

**Bug：Validation accuracy 比预期低 1-3%。**
原因: دقت مخلوط  هیچ مقیاس مناسب از دست دادن نیست.
修复: فعال کردن مقیاس پذیری پویا، یا تبدیل به bfloat16。

**Bug：某些 layers 的 Gradient norms 是 0.0。**
علت: نورون های مرده ReLU (((تمام输入为负) ، یا شناور16 زیر جریان
修复: استفاده از LeakyReLU یا GELU, استفاده از مقیاس درجه, چک وزن شروع کردن

**Bug：模型在一张 GPU 上正常，但在另一张 GPU 上给出不同结果。**
علت:نابلایی غیر تعیین کننده ی ترتیب جمع بندی نقطه شناورها٬ GPU کاهش موازی در سخت افزار های مختلف با ترتیب مختلف می شود٬ و اضافه کردن نقطه شناورها٬
修复: قبول小差异 ((1e-6) ، یا تنظیم `torch.use_deterministic_algorithms(True)`و سرعت تلفات رو قبول نميکنه

**Bug：`exp()` 在 Loss 计算中返回 `inf`。**
علت: لغو خام به طور مستقیم منتقل می شود`exp()`، نميشه از ترفند اعلى تخريب استفاده کرد
修复: استفاده`torch.nn.functional.log_softmax()`، این در داخل تحقق log-sum-exp

**Bug：从 float32 切换到 float16 后训练发散。**
علت:float16 نمی تواند نشان دهد که شدت درجه 6e-8 کمتر است، همچنین نمی تواند نشان دهد که فعالیت های 65,504 بالاتر است.
修复: استفاده از دقت مخلوط از مقیاس بندی با کاهش ضایعات (AMP) ، یا改用 bfloat16。


```figure
logsumexp-stability
```

## ساختش

### 步骤 1: نمایش نقطه شناور 精度限制

```python
print("=== Floating Point Precision ===")
print(f"0.1 + 0.2 = {0.1 + 0.2}")
print(f"0.1 + 0.2 == 0.3? {0.1 + 0.2 == 0.3}")
print(f"Difference: {(0.1 + 0.2) - 0.3:.2e}")
```

### 步骤 2: تحقق ساده مقابل نرم مستحکم

```python
import math

def softmax_naive(logits):
    exps = [math.exp(z) for z in logits]
    total = sum(exps)
    return [e / total for e in exps]

def softmax_stable(logits):
    max_logit = max(logits)
    exps = [math.exp(z - max_logit) for z in logits]
    total = sum(exps)
    return [e / total for e in exps]

safe_logits = [2.0, 1.0, 0.1]
print(f"Naive:  {softmax_naive(safe_logits)}")
print(f"Stable: {softmax_stable(safe_logits)}")

dangerous_logits = [100.0, 101.0, 102.0]
print(f"Stable: {softmax_stable(dangerous_logits)}")
# softmax_naive(dangerous_logits) would return [nan, nan, nan]
```

### 步骤 3: دستیابی به یک log-sum-exp پایدار

```python
def logsumexp_naive(values):
    return math.log(sum(math.exp(v) for v in values))

def logsumexp_stable(values):
    c = max(values)
    return c + math.log(sum(math.exp(v - c) for v in values))

safe = [1.0, 2.0, 3.0]
print(f"Naive:  {logsumexp_naive(safe):.6f}")
print(f"Stable: {logsumexp_stable(safe):.6f}")

large = [500.0, 501.0, 502.0]
print(f"Stable: {logsumexp_stable(large):.6f}")
# logsumexp_naive(large) returns inf
```

### مرحله 4: دستیابی به یک انترپای متقابل پایدار

```python
def cross_entropy_naive(true_class, logits):
    probs = softmax_naive(logits)
    return -math.log(probs[true_class])

def cross_entropy_stable(true_class, logits):
    max_logit = max(logits)
    shifted = [z - max_logit for z in logits]
    log_sum_exp = math.log(sum(math.exp(s) for s in shifted))
    log_prob = shifted[true_class] - log_sum_exp
    return -log_prob

logits = [2.0, 5.0, 1.0]
true_class = 1
print(f"Naive:  {cross_entropy_naive(true_class, logits):.6f}")
print(f"Stable: {cross_entropy_stable(true_class, logits):.6f}")
```

### 步骤 5:تحقق درجه

```python
def numerical_gradient(f, x, h=1e-5):
    grad = []
    for i in range(len(x)):
        x_plus = x[:]
        x_minus = x[:]
        x_plus[i] += h
        x_minus[i] -= h
        grad.append((f(x_plus) - f(x_minus)) / (2 * h))
    return grad

def check_gradient(analytical, numerical, tolerance=1e-5):
    for i, (a, n) in enumerate(zip(analytical, numerical)):
        denom = max(abs(a), abs(n), 1e-8)
        rel_error = abs(a - n) / denom
        status = "OK" if rel_error < tolerance else "FAIL"
        print(f"  param {i}: analytical={a:.8f} numerical={n:.8f} "
              f"rel_error={rel_error:.2e} [{status}]")

def f(params):
    x, y = params
    return x**2 + 3*x*y + y**3

def f_grad(params):
    x, y = params
    return [2*x + 3*y, 3*x + 3*y**2]

point = [2.0, 1.0]
analytical = f_grad(point)
numerical = numerical_gradient(f, point)
check_gradient(analytical, numerical)
```

## استفاده کن

### دقت مخلوط 模拟

```python
import struct

def float32_to_float16_round(x):
    packed = struct.pack('f', x)
    f32 = struct.unpack('f', packed)[0]
    packed16 = struct.pack('e', f32)
    return struct.unpack('e', packed16)[0]

def simulate_bfloat16(x):
    packed = struct.pack('f', x)
    as_int = int.from_bytes(packed, 'little')
    truncated = as_int & 0xFFFF0000
    repacked = truncated.to_bytes(4, 'little')
    return struct.unpack('f', repacked)[0]
```

### قطع کردن درجه

```python
def clip_by_norm(gradients, max_norm):
    total_norm = math.sqrt(sum(g**2 for g in gradients))
    if total_norm > max_norm:
        scale = max_norm / total_norm
        return [g * scale for g in gradients]
    return gradients

grads = [10.0, 20.0, 30.0]
clipped = clip_by_norm(grads, max_norm=5.0)
print(f"Original norm: {math.sqrt(sum(g**2 for g in grads)):.2f}")
print(f"Clipped norm:  {math.sqrt(sum(g**2 for g in clipped)):.2f}")
print(f"Direction preserved: {[c/clipped[0] for c in clipped]} == {[g/grads[0] for g in grads]}")
```

### تشخیص NaN/Inf

```python
def check_tensor(name, values):
    has_nan = any(math.isnan(v) for v in values)
    has_inf = any(math.isinf(v) for v in values)
    if has_nan or has_inf:
        print(f"WARNING {name}: nan={has_nan} inf={has_inf}")
        return False
    return True

check_tensor("good", [1.0, 2.0, 3.0])
check_tensor("bad",  [1.0, float('nan'), 3.0])
check_tensor("ugly", [1.0, float('inf'), 3.0])
```

完整实现见 `code/numerical.py`، از جمله تمام موارد کناری رو نشان داد

## تحویلش بده

本课会产出:
- `code/numerical.py`, شامل نرم استیبر ,log-sum-exp , cross-entropy , Gradient checking و مخلوط شبیه سازی دقیق
- `outputs/prompt-numerical-debugger.md`, برای استفاده از مشکلات NaN/Inf و عدد در آموزش تشخیصی

این ثبات ها در مرحله 3 در حال ساخت چرخه آموزشی و همچنین در مرحله 4 در حال تحقق مکانیسم های توجه دوباره ظاهر می شوند.

## تمرین

1. **Catastrophic cancellation。**استفاده از فرمول ساده در میان float32$\mathbb{E}[x^2] - \mathbb{E}[x]^2$計算 [1000000.0, 1000001.0, 1000002.0] 方差── سپس با استفاده از الگوریتم آنلاین ویلفورد 計算──将误差与真实方差──0.6667) 比较──

2. **Precision hunt。**در پایتون کمترین ارزش فلوات32 را پیدا کنید`x`، تا بتونم`1.0 + x == 1.0`✿ این یه ماشین است که میخواد امتحان کنه که آیا با هم مطابقت داره`numpy.finfo(numpy.float32).eps`

3. **Log-sum-exp edge cases。**用以下输入测试你的 `logsumexp_stable`函数:((a) 所有值相等,(b) 一个值远大于其他值,(c) 所有值都非常负(-1000) ――验证它在天真版本 失败的地方给出正确结果──

4. **Gradient checking a Neural Network layer。**实现 یک لایه ی یک خطی `y = Wx + b` و آن را تجزیه و تحلیل پس از رفتن به عقب.`numerical_gradient`校验 3x2 وزن ماتریکس 

5. **Loss scaling experiment。**模拟 float16 训练:创建范围在 [1e-9, 1e-3] 内的随机梯度,转换为 float16,并测量有多少比例变成零――然后应用损失规模(乘以 1024),转换为 float16,再缩小回,并再次测量零比例――

### 提示

**练习 1。**در مربع قبل از استفاده`np.float32`转换 این سه ارزش، سپس调用 `variance_naive`و`welford_variance`✿float32 در$10^{12}$ فاصله نزدیک با ارزش های نزدیک از 1 بزرگتر است، بنابراین انتظار می رود نتایج ساده از 0.6667 فاصله داشته باشد، و Welford  نتایج نزدیک به این ارزش است.

**练习 2。**از`x = np.float32(1.0)`شروع کن، فقط`np.float32(1.0) + x != np.float32(1.0)`در حال کاهش آن به نصف. اجازه دهید هر ارزش باقی بماند float32  نوع, دوباره آخرین خواهد بود که هنوز هم تغییر خواهد کرد در مورد خواسته و نتیجه با ارزش.`numpy.finfo(numpy.float32).eps`مقایسه، پسین$2^{-23}$

**练习 3。**پیش بینی هر پاسخ$n$个相等的值 $c$، نتیجهش$c + \ln n$ فقط یک مقدار بسیار بزرگ، نتیجه نزدیک به این مقدار است برای نزدیک به -1000، نتیجه نزدیک است$-1000 + \ln n$و`logsumexp_naive`برگرد`-inf`، چون هر شاخصي که در آن هست 0

**练习 4。**برای$y = Wx + b$و از دست دادن$L$،$W$                                                                                                                                                                                                                                                              $x$                                                                                                                                                                                                                                                              $W$调用 `numerical_gradient`، و دو نتیجه رو به من میگه`check_gradient`

**练习 5。**استفاده کن`10 ** np.random.uniform(-9, -3, n)`در مقیاس های متعدد، مقدار نمونه استفاده نمی شود.`np.float16`转换──Float16 无法保留小于约 $6 \times 10^{-8}$ارزش، بنابراین ارزش پیش بینی شده در حدود یک چهارم از کاهش به صفر تبدیل می شود، در حالی که بعد از 1024 تقریبا هیچ ارزش تغییر به صفر نمی کند.

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| IEEE 754 | “float 标准” | 定义 binary floating point formats、rounding rules 和 special values（inf、nan）的国际标准。每个现代 CPU 和 GPU 都实现了它。 |
| Machine epsilon | “精度极限” | 在给定 float format 中，使 $1.0 + e \ne 1.0$ 成立的最小值 $e$。对于 float32，它约为 1.19e-7。 |
| Catastrophic cancellation | “减法导致的精度损失” | 相减两个几乎相等的 floating point 数时，有效数字相互抵消，rounding noise 主导结果。 |
| Overflow | “数字太大” | 结果超过最大可表示值并变成 inf。exp(89) 会使 float32 overflow。 |
| Underflow | “数字太小” | 结果比最小可表示正数还接近零，并变成 0.0。exp(-104) 会使 float32 underflow。 |
| Log-sum-exp trick | “先减去最大值” | 通过提出 $\exp(\max(x))$ 来计算 $\log(\sum \exp(x))$，以防止 overflow 和 underflow。用于 softmax、cross-entropy 和 log-probability math。 |
| Stable softmax | “不会爆炸的 softmax” | 在 exponentiating 之前减去 $\max(\text{logits})$。结果在数值上相同，且不可能 overflow。 |
| Gradient checking | “校验你的 Backpropagation” | 将 Backpropagation 得到的 analytical gradients 与 finite differences 得到的 numerical gradients 比较，以捕获实现 bug。 |
| Mixed precision | “Float16 forward，float32 backward” | 对 speed-critical operations 使用低精度 floats，对 numerically sensitive operations 使用高精度 floats。典型提速为 2-3x。 |
| Loss scaling | “防止 Gradient underflow” | 在 Backpropagation 前将 Loss 乘以一个大常数，使 gradients 保持在 float16 可表示范围内，然后在 weight updates 前除以同一个常数。 |
| bfloat16 | “Brain floating point” | Google 的 16-bit format，包含 8 个 exponent bits（与 float32 范围相同）和 7 个 mantissa bits（精度低于 float16）。训练时更常用。 |
| Gradient clipping | “限制 Gradient norm” | 缩放 Gradient Vector，使其 norm 不超过阈值。防止 exploding gradients 毁掉 weights。 |
| NaN | “Not a Number” | 来自未定义操作（0/0、inf-inf、sqrt(-1)）的特殊 float value。会传播到所有后续 arithmetic。 |
| Inf | “Infinity” | 来自 overflow 或除以零的特殊 float value。可以组合产生 NaN（inf - inf、inf * 0）。 |
| Numerical gradient | “暴力求导” | 通过计算 $f(x+h)$ 和 $f(x-h)$，再除以 $2h$ 来近似 derivative。很慢，但用于校验时可靠。 |

## 延伸阅读

- [What Every Computer Scientist Should Know About Floating-Point Arithmetic (Goldberg 1991)](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html)-- 权威参考资料, مطالب فشرده اما کامل
- [Mixed Precision Training (Micikevicius et al., 2018)](https://arxiv.org/abs/1710.03740)-- NVIDIA  پیشنهاد float16  آموزش در مقیاس پذیری از دست دادن
- [AMP: Automatic Mixed Precision (PyTorch docs)](https://pytorch.org/docs/stable/amp.html)-- PyTorch 中 دقیق مخلوط
- [bfloat16 format (Google Cloud TPU docs)](https://cloud.google.com/tpu/docs/bfloat16)-- گوگل چرا برای TPU ها انتخاب این قالب
- [Kahan Summation (Wikipedia)](https://en.wikipedia.org/wiki/Kahan_summation_algorithm)--  کاهش مبلغ نقطه شناور 中 گرد کردن خطا 的算法
