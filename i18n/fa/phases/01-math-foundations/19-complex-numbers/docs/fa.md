# تعداد تعداد تعداد

> ریشه مربع -1 غیر واقعی است. این کلید گردش و فرکانس و نیمه پردازش سیگنال است.

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 1, Lessons 01-04（linear algebra, calculus）
**Time:** ~60 分钟

## هدف یادگیری
- در شکل مستقیم و شکل极坐标 در شکل انجام تکرار عدد عملیات (加法、乘法、除法、共)
-  کاربرد فرمول یولر در میان شاخص های تکرار و سه بعدی
- استفاده از عدد واحد برای تحقق تغییر فوریتر متمایز
-  توضیح تکرار عدد چرخ چگونه ساخت ترانسفورمتر 中 RoPE 和正弦位置编码的基础

## 问题
تو افتتاحيه مقاله ي درباره ي تحويلات فوريري، همه جا هست`i`✿ شما نگاه کنید ترانسفورماتور  موقعیت کد، ببینید زیر فرکانس ✿`sin`و`cos` 也就是复指数的实部和虚部──你读到量子计算,又发现一切都用复向 空间来表达──

复数 به نظر می رسد بسیار انتزاعی است. یک سیستم عددی بر پایه ریشه مربع -1 ساخته شده است، به نظر می رسد مانند یک تکنیک ریاضی است. اما این یک تکنیک نیست. این یک زبان طبیعی چرخش و چرخش است. هر زمان که چیزی چرخش می کند، چرخش یا چرخش می کند، عدد یک ابزار مناسب است.

اگر نمی فهمید عدد چند، شما نمی توانید فرمول فوریتر متمایز را درک کنید. شما نمی توانید FFT را درک کنید. شما نمی توانید روپی در مدل های مدرن زبان را درک کنید.

این کلاس از صفر ساخت و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و ساز و

## 概念
### چه عددی هست؟

复数 دارای دو بخش:实部 و虚部。

```
z = a + bi

where:
  a is the real part
  b is the imaginary part
  i is the imaginary unit, defined by i^2 = -1
```

همین طور است. شما محور عددی را به یک مسطح گسترش می دهید. تعداد واقعی در یک محور قرار دارد و عدد واقعی در محور دیگر قرار دارد. هر عدد پیچیده یک نقطه در این مسطح است.

### 复数运算

**加法。**实部相加,虚部相加.

```math
\begin{aligned}
(a + bi) + (c + di) &= (a + c) + (b + d)i \\[4pt]
\text{示例：} (3 + 2i) + (1 + 4i) &= 4 + 6i
\end{aligned}
```

**乘法。**استفاده از قانون توزیع،并记住 $i^2 = -1$

```math
\begin{aligned}
(a + bi)(c + di) &= ac + adi + bci + bdi^2 \\
&= ac + adi + bci - bd \\
&= (ac - bd) + (ad + bc)i \\[8pt]
\text{示例：} (3 + 2i)(1 + 4i) &= 3 + 12i + 2i + 8i^2 \\
&= 3 + 14i - 8 \\
&= -5 + 14i
\end{aligned}
```

**共轭。**翻转虚部的符号──

```math
(a + bi)\text{ 的共轭} = a - bi
```

یک عدد چند و ضرب مجموع آن عدد واقعی است:

```math
(a + bi)(a - bi) = a^2 + b^2
```

**除法。**分子 و分母 همزمان با تقسیم مشترک

```math
\frac{a + bi}{c + di} = \frac{(a + bi)(c - di)}{c^2 + d^2}
```

اين قسمت هاي خوري از قسمت هاي خوري از بين مي رود و تعداد پاکي ميگيره

### 复平面

复平面把每复数映射到一个2D点――水平轴是实轴,垂直轴是虚轴――

```
z = 3 + 2i  corresponds to the point (3, 2)
z = -1 + 0i corresponds to the point (-1, 0) on the real axis
z = 0 + 4i  corresponds to the point (0, 4) on the imaginary axis
```

复数同时是一点,也是从原点出发的向量. این دو重解释 درست است که در هندسه ها برای عدد مفید است.

### 极坐标形式

هر نقطه ای در سطح می تواند از فاصله آن تا نقطه اصلی و همچنین زاویه آن نسبت به محور واقعی استفاده شود.

```math
\begin{aligned}
z &= r (\cos\theta + i \sin\theta) \\[4pt]
\text{其中：} r &= |z| = \sqrt{a^2 + b^2} \quad \text{（magnitude，即模）} \\
\theta &= \mathop{\mathrm{atan2}}(b, a) \quad \text{（phase，即辐角）}
\end{aligned}
```

شکل مستقیم$(a + bi)$适合加法。极坐标形式 $(r, \theta)$适合乘法:

**极坐标形式下的乘法。**模长相乘، از زاویه

```math
\begin{aligned}
z_1 &= r_1 e^{i\theta_1} \\
z_2 &= r_2 e^{i\theta_2} \\[4pt]
z_1 z_2 &= (r_1 r_2) \, e^{i(\theta_1 + \theta_2)}
\end{aligned}
```

این دلیل است که عدد بسیار مناسب برای نشان دادن چرخش است.

### فرمول یولر

برج بین 复指数 و 三角函数:

```math
e^{i\theta} = \cos\theta + i \sin\theta
```

اين مهمترين فرمول در اين کلاسه$\theta = \pi$时:

```math
\begin{aligned}
e^{i\pi} &= \cos\pi + i \sin\pi = -1 + 0i = -1 \\[4pt]
\text{因此：} e^{i\pi} + 1 &= 0
\end{aligned}
```

五个基本常数$e$،$i$،$\pi$, 1, 0) با هم در یک ارتباط هستند

### چرا فرمول یولر برای ML مهم است

فرمول یولر نشان می دهد$e^{i\theta}$-معاونش مي کنم$\theta$变化描绘单位圆――当 $\theta = 0$وقتی که تو هستی$(1, 0)$✿ حالا$\theta = \pi/2$وقتی که تو هستی$(0, 1)$✿ حالا$\theta = \pi$وقتی که تو هستی$(-1, 0)$✿ حالا$\theta = 3\pi/2$وقتی که تو هستی$(0, -1)$                                                                                                                                                                                                                                                              $\theta = 2\pi$

این به این معنی است که شاخص تکرار در حال چرخش است. در حالی که چرخش در پردازش سیگنال و ML وجود ندارد.

### ارتباط با دو بعدی

 将复数$(x + yi)$乘以 $e^{i\theta}$، ميخوام اينو بگم$(x, y)$ گرد گردي نقطه اصلي $\theta$角。

```math
\begin{aligned}
&\text{通过复数乘法旋转：} \\
&\quad (x + yi)(\cos\theta + i \sin\theta) = (x \cos\theta - y \sin\theta) + (x \sin\theta + y \cos\theta)i \\[8pt]
&\text{通过矩阵乘法旋转：} \\
&\quad \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix} \begin{bmatrix} x \\ y \end{bmatrix} = \begin{bmatrix} x \cos\theta - y \sin\theta \\ x \sin\theta + y \cos\theta \end{bmatrix}
\end{aligned}
```

它们产生完全相同的结果──复数乘法就是2D 旋转──旋转 ماتریکس 只是用 ماتریکس 记法写出的复数乘法──

```mermaid
graph TD
    subgraph "Complex Multiplication = 2D Rotation"
        A["z = x + yi<br/>Point (x, y)"] -->|"multiply by e^(i*theta)"| B["z' = z * e^(i*theta)<br/>Point rotated by theta"]
    end
    subgraph "Equivalent Matrix Form"
        C["vector [x, y]"] -->|"multiply by rotation matrix"| D["[x cos theta - y sin theta,<br/> x sin theta + y cos theta]"]
    end
    B -.->|"same result"| D
```

### فازور و سیگنال گردش

复指数 $e^{i\omega t}$. یک تا فرکانس$\omega$绕单位圆旋点――随着$t$增加, این نقطه می تواند به صورت خلاصه

این بخش واقعی از نقطه چرخش$\cos(\omega t)$✿虚部是$\sin(\omega t)$正弦信号就是旋转复数投下的影子

```math
\begin{aligned}
e^{i\omega t} &= \cos(\omega t) + i \sin(\omega t) \\[4pt]
\text{实部：} & \cos(\omega t) \quad \text{，即 cosine wave} \\
\text{虚部：} & \sin(\omega t) \quad \text{，即 sine wave}
\end{aligned}
```

این همان فیزر است که نشان می دهد. شما دیگر یک موج صوتی از یک حرکت را دنبال نمی کنید، بلکه دنبال یک تیر از یک چرخش صاف می شوید.

### 单位根

$N$بعدی واحد ریشه واحد دایره بالا و تقسیم فاصله است$N$个点:

```math
w_k = e^{2\pi i k/N} \quad \text{其中 } k = 0, 1, 2, \ldots, N-1
```

وقتی$N = 4$时,根是:$1, i, -1, -i$(چوار طرف روسي)
وقتی$N = 8$وقتی که می خوای چهار مسیر رو پیدا کنی، دوباره چهار مسیر رو به سمت کون می کنی

单位根是基础 برای تغییر فوریتر متمایز.$N$个等间隔频率上的分量――

### با DFT ارتباط

信号 $x[0], x[1], \ldots, x[N-1]$صيغ فوريري متنازل:

```math
X[k] = \sum_{n=0}^{N-1} x[n] \, e^{-2\pi i k n/N}
```

هر یک$X[k]$衡量信号与第 $k$个单位根的相关程度,也就是与频率$k$در واقع یک تکرار صریحه در طول موج است.$N$个旋转phasor,并告诉你每一个振幅和相位.

### چرا من دروغ نميگم

خیالی این کلمه یک تصادف تاریخی است.$i$نه比负数更虚──负数 پاسخ این است: از 3 از 5 به چه چیزی می رسد؟ 虚数单位 پاسخ این است: 什么数平方后得到 -1?

بهتر است درک کنیم:$i$يه عدد واقعي رو به طور 90 درجه محور ميکنه$i$يه بار، تو 90 درجه به سمت راست مي گردي$i$یک بار$i^2$،تو دوباره 90 درجه چرخیدی، حالا به سمت سمت سمت منفی$i^2 = -1$ آن را نه اسرار. آن را دو چهارده یک دایره تشکیل شده از یک نصف دایره چرخش.

به همین دلیل که پیچیدگی در مهندسی وجود ندارد. هر چیزی که به طور خودکار در حال چرخش است، از موج های الکترومغناطیسی، حالت کوانتومی، حرکت سیگنال، موقعیت کدگذاری می تواند به طور طبیعی برای توصیف پیچیدگی مناسب باشد.

### 复指数 vs 三角函数

قبل از فرمول "ایلر" ، مهندسین سیگنال نوشتند$A \cos(\omega t + \phi)$ 振幅 $A$、در طول طول$\omega$、相位 $\phi$ این کار قابل انجام است، اما باعث می شود که حساب دردناکی شود                                                                                                                                                                                                                                                      

با استفاده از شاخص های تکراری، یک سیگنال می تواند به صورت کامل نوشته شود.$A e^{i(\omega t + \phi)}$△相加两个信号只是相加两个复数――相乘(调制) فقط模长相乘、角度相加――相位偏移变成角度加法――频率偏移变成乘相──

تمام حوزه پردازش سیگنال ها به سمت تکرار شاخص های عددی تغییر کرده است، زیرا ریاضیات بیشتر تمیز است.

### ارتباط با ترانسفورم

**正弦位置编码**(原始 Transformer 论文):

```math
\begin{aligned}
PE(pos, 2i) &= \sin\left(pos / 10000^{2i/d}\right) \\
PE(pos, 2i+1) &= \cos\left(pos / 10000^{2i/d}\right)
\end{aligned}
```

و چون به وجود می آیند، آنها بخش واقعی و虚部 از شاخص های تکراری با فرکانس های مختلف هستند. هر فرکانس برای موقعیت کد گذاری یک شکل متفاوت ارائه می دهد.

**RoPE（Rotary Position Embedding）**بیشتر بیشتر٬ به وضوح با استفاده از تکرار گردش ماتریکس  ضرب به جستجو و کلید ویکتور٬ موقعیت نسبی بین دو نماد به یک گوشه چرخش تبدیل می شود٬ توجه با استفاده از این چرخش های بعد ویکتور  محاسبه، باعث می شود که مدل از طریق ضرب عدد متعدد نسبت به موقعیت نسبی حساس٬٬

| Operation | Algebraic Form | Geometric Meaning |
|-----------|---------------|-------------------|
| 加法 | $(a+c) + (b+d)i$ | 平面中的 Vector 加法 |
| 乘法 | $(ac-bd) + (ad+bc)i$ | 旋转并缩放 |
| 共轭 | $a - bi$ | 关于实轴反射 |
| 模长 | $\sqrt{a^2 + b^2}$ | 到原点的距离 |
| 相位 | $\mathop{\mathrm{atan2}}(b, a)$ | 相对正实轴的角度 |
| 除法 | multiply by conjugate | 反向旋转并重新缩放 |
| 幂 | $r^n e^{in\theta}$ | 旋转 $n$ 次，按 $r^n$ 缩放 |

```mermaid
graph LR
    subgraph "Unit Circle"
        direction TB
        U1["e^(i*0) = 1"] -.-> U2["e^(i*pi/2) = i"]
        U2 -.-> U3["e^(i*pi) = -1"]
        U3 -.-> U4["e^(i*3pi/2) = -i"]
        U4 -.-> U1
    end
    subgraph "Applications"
        A1["Euler's formula:<br/>e^(i*theta) = cos + i*sin"]
        A2["DFT uses roots of unity:<br/>e^(2*pi*i*k/N)"]
        A3["RoPE uses rotation:<br/>q * e^(i*m*theta)"]
    end
    U1 --> A1
    U1 --> A2
    U1 --> A3
```


```figure
roots-of-unity
```

## ساختش
### مرحله 1: طبقه پیچیده

构建 یک عدد پیچیده، پشتیبانی از运算、模长、相位، و همچنین انتقال بین شکل مستقیم و شکل极坐标

```python
import math

class Complex:
    def __init__(self, real, imag=0.0):
        self.real = real
        self.imag = imag

    def __add__(self, other):
        return Complex(self.real + other.real, self.imag + other.imag)

    def __mul__(self, other):
        r = self.real * other.real - self.imag * other.imag
        i = self.real * other.imag + self.imag * other.real
        return Complex(r, i)

    def __truediv__(self, other):
        denom = other.real ** 2 + other.imag ** 2
        r = (self.real * other.real + self.imag * other.imag) / denom
        i = (self.imag * other.real - self.real * other.imag) / denom
        return Complex(r, i)

    def magnitude(self):
        return math.sqrt(self.real ** 2 + self.imag ** 2)

    def phase(self):
        return math.atan2(self.imag, self.real)

    def conjugate(self):
        return Complex(self.real, -self.imag)
```

### 步骤 2:极坐标转换 با فرمول یولر

```python
def to_polar(z):
    return z.magnitude(), z.phase()

def from_polar(r, theta):
    return Complex(r * math.cos(theta), r * math.sin(theta))

def euler(theta):
    return Complex(math.cos(theta), math.sin(theta))
```

验证:`euler(theta).magnitude()`应始终为1.0`euler(0)`应给出 (1, 0)`euler(pi)`应给出 (-1, 0)

### مرحله 3: چرخ

.$(x, y)$旋转 $\theta$角, فقط نیاز به یک بار تکرار

```python
point = Complex(3, 4)
rotated = point * euler(math.pi / 4)
```

模长保持不变―― فقط زاویه تغییر می کند――

### مرحله 4: DFT بر اساس محاسبه چندگانه

```python
def dft(signal):
    N = len(signal)
    result = []
    for k in range(N):
        total = Complex(0, 0)
        for n in range(N):
            angle = -2 * math.pi * k * n / N
            total = total + Complex(signal[n], 0) * euler(angle)
        result.append(total)
    return result
```

اینم$O(N^2)$هر محصول و محصول$X[k]$نمونه سیگنال به مجموعی بعد از یک واحد است.

### 步骤 5: DFT معکوس

DFT معکوس از فرکانس مجدد سیگنال های اولیه است. در مقایسه با DFT راست، تنها تغییر این است که:$N$

```python
def idft(spectrum):
    N = len(spectrum)
    result = []
    for n in range(N):
        total = Complex(0, 0)
        for k in range(N):
            angle = 2 * math.pi * k * n / N
            total = total + spectrum[k] * euler(angle)
        result.append(Complex(total.real / N, total.imag / N))
    return result
```

این می تواند یک ساختار کامل را ارائه دهد. اول DFT را استفاده کنید، دوباره IDFT را استفاده کنید، شما در محدوده دقیق دستگاه سیگنال اولیه را دریافت خواهید کرد.

### مرحله 6: واحد

```python
def roots_of_unity(N):
    return [euler(2 * math.pi * k / N) for k in range(N)]
```

验证 دو نوع:
- هرکدام از اونها به طور سختي به عنوان يک...
- همه$N$个根的和为零 (它们因对称性相互抵消)

این ویژگی ها باعث می شود DFT قابل برگشت باشد.

## استفاده کن
پایتون 内置支持复数――字面量 `j`نشان دادن عدد واحد ها

```python
z = 3 + 2j
w = 1 + 4j

print(z + w)
print(z * w)
print(abs(z))

import cmath
print(cmath.phase(z))
print(cmath.exp(1j * cmath.pi))
```

برای تعداد،نمایز اولیوم

```python
import numpy as np

z = np.array([1+2j, 3+4j, 5+6j])
print(np.abs(z))
print(np.angle(z))
print(np.conj(z))
print(np.real(z))
print(np.imag(z))

signal = np.sin(2 * np.pi * 5 * np.linspace(0, 1, 128))
spectrum = np.fft.fft(signal)
freqs = np.fft.fftfreq(128, d=1/128)
```

## تحویلش بده
运行 `code/complex_numbers.py`تولید`outputs/skill-complex-arithmetic.md`

## تمرین
1. **手算复数运算。**计算 $(2 + 3i)(4 - i)$,并用代码验证――然后计算 $(5 + 2i) / (1 - 3i)$                                                                                                                                                                                                                                                              

2. **旋转序列。**از نقطه$(1, 0)$شروع کنید$e^{i\pi/6}$12 بار. 12 بار. بعد از اون دوباره برمي گردي.$(1, 0)$❖ هر مرحله را چاپ کنید و آنها را به صورت 12 طرفی نشان دهید

3. **已知信号的 DFT。**يه سيگنال بساز، در 32 نقطه بالا قرار داره$\sin(2\pi \cdot 3t)$با$0.5 \sin(2\pi \cdot 7t)$之和──运行 DFT شما── تایید دامنه فرکانس در فرکانس 3 و 7 در اوج است، و ارتفاع اوج فرکانس 7 در اوج است نصف فرکانس 3 در اوج.

4. **单位根可视化。**計算 8 次单位根──验证它们的和为零──验证任意根乘以本原根$e^{2\pi i/8}$تا يه روبه رو پيدا کنم

5. **旋转 Matrix 等价性。**برای 10 زاویه و 10 نقطه ای که با استفاده از 2x2 میترکس دوشیزه می شود، نتایج ضرب ضرب داده شده با استفاده از ماتریس وکتور برابر است.

### 提示

**练习 1。**استفاده کنید$i^2 = -1$展开乘积;做除法时,将分子和分母同时乘以结合 $1 + 3i$استفاده`Complex(2, 3) * Complex(4, -1)`检查乘积:其 `magnitude()`باید برابر به ضرب دو مقدار باشد`phase()`باید به دو مرحله برابر باشد

**练习 2。**استفاده کنید`euler(math.pi / 6)` ساخت هر مرحله از گردش،并连续乘 12 بار. هر مرحله از بررسی میزان آیا برای 1 زاویه نگه داشته و یا افزایش 30 درجه.

**练习 3。**استفاده کنید$t = n/32$构建时间点,并调用 `dft`✿ فقط به کوله ها نگاه کن 0 تا 15، چون نیمه بالا عکس است٬٬ برای عرض$A$. موج سينوس، بن$k$اندازه ی این جا$AN/2$، بنابراین انتظار می رود که بین 3 در حدود 16، بین 7 در حدود 8 باشد.

**练习 4。**调用 `roots_of_unity(8)`و تمام ریشه ها را به هم اضافه می کند: مقدار مجموعی باید نزدیک به 0 باشد. و هر ریشه را از یک ریشه جدا می کند و بررسی می کند که آیا هر نتیجه برابر است.`euler(2 * math.pi / 8)`

**练习 5。**ماتریس چرخش هم [cos t، -sin t، [sin t، cos t]]。对每个角度 和点,计算 `euler(t) * Complex(x, y)`و همچنین در طول طول و عرض، بازتویزی بزرگترین تفاوت مطلق را ثبت کنید.$10^{-15}$

## 关键术语
| Term | What it means |
|------|---------------|
| 复数 | 形如 $a + bi$ 的数，其中 $a$ 是实部，$b$ 是虚部，并且 $i^2 = -1$ |
| 虚数单位 | 数 $i$，定义为 $i^2 = -1$。它在哲学意义上并不“虚”——它是一个旋转算子 |
| 复平面 | x 轴为实轴、y 轴为虚轴的 2D 平面。也称为 Argand plane |
| 模长（模） | 到原点的距离：$\sqrt{a^2 + b^2}$。写作 $\lvert z \rvert$ |
| 相位（辐角） | 相对正实轴的角度：$\mathop{\mathrm{atan2}}(b, a)$。写作 $\arg(z)$ |
| 共轭 | 关于实轴的镜像：$a + bi$ 的共轭是 $a - bi$ |
| 极坐标形式 | 将 $z$ 表示为 $r e^{i\theta}$，而不是 $a + bi$。让乘法变得容易 |
| Euler's formula | $e^{i\theta} = \cos\theta + i \sin\theta$。连接指数函数与三角函数 |
| Phasor | 表示正弦信号的旋转复数 $e^{i\omega t}$ |
| 单位根 | $k = 0$ 到 $N-1$ 时的 $N$ 个复数 $e^{2\pi i k/N}$。单位圆上等间隔的 $N$ 个点 |
| DFT | Discrete Fourier Transform。使用单位根将信号分解为复正弦分量 |
| RoPE | Rotary Position Embedding。使用复数乘法在 Transformer Attention 中编码相对位置 |

## 延伸阅读
- [Visual Introduction to Euler's Formula](https://betterexplained.com/articles/intuitive-understanding-of-eulers-formula/)- در شرایطی که از روزنامه نگاری استفاده نمی شود ، ایجاد یک هیدروژنی
- [Su et al.: RoFormer (2021)](https://arxiv.org/abs/2104.09864)-  پیشنهاد استفاده از تکرار عدد گردش در حال نصب موقعیت روتر
- [Vaswani et al.: Attention Is All You Need (2017)](https://arxiv.org/abs/1706.03762)-  پیشنهاد اصلی ترانسفورمتر 论文
- [3Blue1Brown: Euler's formula with introductory group theory](https://www.youtube.com/watch?v=mvmuCPvRoWQ)- به خاطر چي$e^{i\pi} = -1$توضیح قابل مشاهده
- [Needham: Visual Complex Analysis](https://global.oup.com/academic/product/visual-complex-analysis-9780198534464)- درباره بهترین تفسیر قابل مشاهده تعداد، پر از بینش های مختلف
- [Strang: Introduction to Linear Algebra, Ch. 10](https://math.mit.edu/~gs/linearalgebra/)- تعداد و ویژگی های متعدد در زبان
