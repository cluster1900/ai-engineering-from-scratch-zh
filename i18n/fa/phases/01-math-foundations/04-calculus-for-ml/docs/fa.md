# یادگیری ماشین 微积分

> 导数会告诉你哪边是下坡──这是神经网络学习所需的一切──

**Type:** Learn
**Language:**پیتون
**Prerequisites:** Phase 1, Lessons 01-03
**Time:** ~60 minutes

## هدف یادگیری

- 计算常见 ML 函数($x^2$、سیگمائید、کراس انترپی)
- از صفر به دست آوردن کاهش درجه ای، در 1D و 2D حداقل کردن عملکرد از دست دادن
- 推导 خطی بازگشت 模型的 Gradient,并通过手动更新权重来训练它
- توضیح ماتریکس هسیانی٬ سری تیلور 近似، و ارتباط آنها با روش های بهینه سازی

## 问题

شما یک شبکه عصبی دارید که شامل میلیون ها وزن است. هر وزن یک چرخ است. شما باید متوجه شوید که هر چرخ باید به کدام سمت حرکت کند تا اشتباهات مدل را کمی کم کنید.

بدون حاشیه، آموزش شبکه عصبی به معنای تلاش برای تغییر و امید به موفقیت است. با داشتن تعداد هدایت، شما می توانید دقیقاً بدانید که هر وزن چگونه بر اشتباهات تاثیر می گذارد.

## 概念

### چه چيزي است؟

导数衡变量率――对函数 $y = f(x)$,导数 $f'(x)$میگم اگه اینو بکنی$x$微小地推动一点،$y$چقدر تغییر می کنه؟

از نظر هندسی، محور در یک نقطه از منحنیات خط است.

**$f(x) = x^2$：**

| $x$ | $f(x)$ | $f'(x)$（斜率） |
|---|------|---------------|
| 0 | 0    | 0（平坦，在底部） |
| 1 | 1    | 2 |
| 2 | 4    | 4（该点处切线的斜率） |
| 3 | 9    | 6 |

در$x=2$时, ترازو 4... اگر می دانی$x$به سمت راست حرکت خیلی کوچک$y$حدود 4 برابر این حرکت رو افزایش می ده$x=0$时,斜率 0 ∙∙ شما در پایین ظرف هستید

形式化定义:

```math
f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}
```

در کود، تو از حد عبور ميکني، از يه کود خيلي كوچك استفاده ميکني$h$                                                                                                                                                                                                                                                              

### 偏导数: یک بار فقط به یک تغییر نگاه کنید

عملکرد واقعی دارای بسیاری از ورودی ها است. از دست دادن شبکه عصبی بستگی به هزاران وزن دارد. تعداد محورها تمام متغیرها را خارج از یک متغیر حفظ می کند و سپس به این متغیر هدایت می کند.

```math
\begin{aligned}
f(x, y) &= x^2 + 3xy + y^2 \\[4pt]
\frac{\partial f}{\partial x} &= 2x + 3y \quad \text{（将 } y \text{ 视为常量）} \\
\frac{\partial f}{\partial y} &= 3x + 2y \quad \text{（将 } x \text{ 视为常量）}
\end{aligned}
```

هر محور جواب داده: اگر من فقط وزن این وزن را کاهش دهم، از دست دادن چگونه تغییر خواهد کرد؟

### درجه: تمام ویکتورهای تشکیل دهنده

درجه بندی می کند هر محور را به یک ویکتور جمع کند.$f(x, y, z)$,در درجه ی:

```math
\nabla f = \left[ \frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}, \frac{\partial f}{\partial z} \right]
```

درجه بندی به سمت بالا رفتن است. برای حداقل کردن یک تابع، به سمت برعکس حرکت است.

**$f(x,y) = x^2 + y^2$ 的等高线图：**

این تابع شکل یک شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل

| 点 | $\nabla f$ | $-\nabla f$（下降方向） |
|-------|--------|----------------------------|
| (1, 1) | [2, 2]（指向上坡，远离最小值） | [-2, -2]（指向下坡，朝向最小值） |
| (0, 0) | [0, 0]（平坦，在最小值处） | [0, 0] |

این یک تراز درجه ای در نقشه است.

### ارتباط با اصلاح

訓練 شبکه عصبی 就是优化── شما یک عملکرد از دست دادن دارید $L(w_1, w_2, \ldots, w_n)$، این مدل را اندازه گیری می کند . شما می خواهید آن را به حداقل برساند .

```
Gradient descent update rule:

  w_new = w_old - learning_rate * dL/dw

For every weight:
  1. Compute the partial derivative of loss with respect to that weight
  2. Subtract a small multiple of it from the weight
  3. Repeat
```

سرعت یادگیری  کنترل قدم طولانی。 خیلی بزرگ تا به اندازه ی هدف بالا می رود。 خیلی کوچک تا به اندازه ی آهسته بالا می رود。

**Loss landscape（1D 切片）：**

عملکرد از دست دادن$L(w)$ با وزن$w$تغییر شکل یک منحنی با اوج و دره

| 特征 | 描述 |
|---------|-------------|
| Global minimum | 整条曲线上的最低点，即最佳解 |
| Local minimum | 比邻近位置更低、但不是整体最低点的谷 |
| Slope | Gradient Descent 会从任意起点沿斜率向下走 |

گرادینت داسنت در طول تراش پایین می رود. ممکن است به حداقل های محلی گرفتار شود، اما در فضای بالا، این بسیار کم مشکل واقعی است.

### 数值导数 در مقابل 解析导数

دو روش وجود دارد.

解析方式:手动应用微积分规则──对 $f(x) = x^2$,导数是$f'(x) = 2x$✿精确,快速✿

روش اعداد: استفاده از تعریف برای انجام نزدیک به یک بسیار کوچک$h$计算 $f(x+h)$و$f(x-h)$، بعدش فرق ميکنه

```
Numerical (central difference):

f'(x) ~= f(x + h) - f(x - h)
          -----------------------
                  2h

h = 0.0001 works well in practice
```

نمرات ارقام کندتر، اما برای هر تابع قابل استفاده است. نمرات ارقام سریع، اما نیاز به شما دارد. نمرات ارقام.

### 手动推导简单函数的导数

این ها تعداد راهنماهایی هستند که در ML می بینید.

```
Function        Derivative       Used in
--------        ----------       -------
f(x) = x^2     f'(x) = 2x      Loss functions (MSE)
f(x) = wx + b  f'(w) = x        Linear layer (gradient w.r.t. weight)
                f'(b) = 1        Linear layer (gradient w.r.t. bias)
                f'(x) = w        Linear layer (gradient w.r.t. input)
f(x) = e^x     f'(x) = e^x     Softmax, attention
f(x) = ln(x)   f'(x) = 1/x     Cross-entropy loss
f(x) = 1/(1+e^-x)  f'(x) = f(x)(1-f(x))   Sigmoid activation
```

برای$f(x) = x^2$:

```
f(x) = x^2    f'(x) = 2x

  x    f(x)   f'(x)   meaning
  -2    4      -4      slope tilts left (decreasing)
  -1    1      -2      slope tilts left (decreasing)
   0    0       0      flat (minimum!)
   1    1       2      slope tilts right (increasing)
   2    4       4      slope tilts right (increasing)
```

برای$f(w) = wx + b$، و$x=3$$b=1$:

```
f(w) = 3w + 1    f'(w) = 3

The derivative with respect to w is just x.
If x is big, a small change in w causes a big change in output.
```

### 链式法则

وقتی تابع ها ترکیب می شوند، قانون زنجیره ای به شما می گوید که چگونه برای هدایت درخواست کنید.

```
If y = f(g(x)), then dy/dx = f'(g(x)) * g'(x)

Example: y = (3x + 1)^2
  outer: f(u) = u^2       f'(u) = 2u
  inner: g(x) = 3x + 1    g'(x) = 3
  dy/dx = 2(3x + 1) * 3 = 6(3x + 1)
```

شبکه عصبی یک رشته تابع:دخل -> خطی -> فعال سازی -> خطی -> فعال سازی -> از دست دادن است.

### ماتریکس هسیانی

درجه بندی 告诉你斜率──Hessian 告诉你曲率──

Hessian ها یک ماتریکس تشکیل شده از دو مرحله است.$f(x_1, x_2, \ldots, x_n)$، هسیان از$(i, j)$项是:

```math
H_{ij} = \frac{\partial^2 f}{\partial x_i \, \partial x_j}
```

对于二变量函数 $f(x, y)$:

```math
H = \begin{bmatrix} \dfrac{\partial^2 f}{\partial x^2} & \dfrac{\partial^2 f}{\partial x \, \partial y} \\[8pt] \dfrac{\partial^2 f}{\partial y \, \partial x} & \dfrac{\partial^2 f}{\partial y^2} \end{bmatrix}
```

**Hessian 在临界点（Gradient = 0 的地方）告诉你什么：**

| Hessian 性质 | 含义 | 示例曲面 |
|-----------------|---------|-----------------|
| 正定（所有 eigenvalues > 0） | Local minimum | 向上开口的碗 |
| 负定（所有 eigenvalues < 0） | Local maximum | 向下开口的碗 |
| 不定（eigenvalues 正负混合） | Saddle point | 马鞍形 |

**示例：** $f(x, y) = x^2 - y^2$(یک صعد 函数)

```
df/dx = 2x       df/dy = -2y
d^2f/dx^2 = 2    d^2f/dy^2 = -2    d^2f/dxdy = 0

H = | 2   0 |
    | 0  -2 |

Eigenvalues: 2 and -2 (one positive, one negative)
--> Saddle point at (0, 0)
```

با$f(x, y) = x^2 + y^2$(ایک碗形函数) (به انگلیسی:

```
H = | 2  0 |
    | 0  2 |

Eigenvalues: 2 and 2 (both positive)
--> Local minimum at (0, 0)
```

**为什么 Hessian 在 ML 中重要：**

روش نیوتن با استفاده از روش هسیان برای استفاده از روند بهبود بهتر از روند انحطاط، نه تنها به سمت منحنیات حرکت می کند بلکه به سمت منحنیات حرکت می کند:

```math
\begin{aligned}
\text{牛顿法更新：} \quad & w_{\text{new}} = w_{\text{old}} - H^{-1} \cdot \text{梯度} \\
\text{梯度下降：} \quad & w_{\text{new}} = w_{\text{old}} - \text{lr} \cdot \text{梯度}
\end{aligned}
```

روش نیوتن 收更快,因为 Hessian 会 دوباره缩小Gradient:方向的步子更小,平坦方向的步子更大──

 مسئله در این است: برای $N$شبکه عصبی، هسیان$N \times N$❖ یک مدل با یک میلیون پارامتر نیاز به یک ماتریس با یک میلیارد عنصر دارد٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

| 方法 | 使用什么 | 成本 | 收敛 |
|--------|-------------|------|-------------|
| Gradient Descent | 只使用一阶导数 | 每步 $O(N)$ | 慢（线性） |
| Newton's method | 完整 Hessian | 每步 $O(N^3)$ | 快（二次） |
| L-BFGS | 从 Gradient 历史近似 Hessian | 每步 $O(N)$ | 中等（超线性） |
| Adam | 每参数自适应 rate（对角 Hessian 近似） | 每步 $O(N)$ | 中等 |
| Natural gradient | Fisher information matrix（统计 Hessian） | 每步 $O(N^2)$ | 快 |

در عمل، آدم یک بهینه سازی پیش فرض یادگیری عمیق است.

### سری تیلر 近似

هر تابع ساده ای می تواند در محوری با چندین نوع شبیه باشد:

```math
f(x + h) = f(x) + f'(x)\,h + \frac{1}{2} f''(x)\,h^2 + \frac{1}{6} f'''(x)\,h^3 + \cdots
```

شامل موارد بیشتر، نزدیک به بهتر، اما فقط در نقطه$x$نزدیک بودن

**为什么 Taylor series 对 ML 重要：**

- **一阶 Taylor = Gradient Descent。**وقتی که استفاده می کنی$f(x + h) \approx f(x) + f'(x) h$وقتی که تو در حال انجام نزديکيت خطي هستي، درجه ي نزديکيت خطي را به حداقل رساندن مي رسونه، تا انتخاب کني$h = -\text{lr} \cdot f'(x)$

- **二阶 Taylor = Newton's method。**استفاده کنید$f(x + h) \approx f(x) + f'(x) h + \frac{1}{2} f''(x) h^2$وقتی که یه مدل دوم پیدا میکنی حداقلش می شه$h = -f'(x)/f''(x)$،این قدم نیوتن بود

- **Loss Function 设计。**MSE و کراس انترپی هموار است، به این معنی که گسترش تیلور آنها به خوبی عمل می کند. این یک تصادف نیست.

```
Approximation order    What it captures    Optimization method
-------------------    -----------------   -------------------
0th order (constant)   Just the value      Random search
1st order (linear)     Slope               Gradient descent
2nd order (quadratic)  Curvature           Newton's method
Higher orders          Finer structure     Rarely used in ML
```

关键洞见是: تمام بهینه سازی مبتنی بر درجه بندی، در ماهیت در محل نزدیک به عملکرد از دست دادن، و به سمت حداقل ارزش از عملکرد نزدیک می باشد.

### 积分 در میان ML

导数 به شما شرح تغییر می گوید.

در ML، شما تعداد کمی از حساب های دستی را می توانید محاسبه کنید، اما این مفهوم در همه جا وجود دارد:

**概率。**برای چگالی$p(x)$                                                                                                                                                                                                                                                              
```math
P(a < X < b) = \int_a^b p(x) \, dx
```
概率 تراکم منحنی در $a$و$b$间面积,就是落在该区间内的概率

**期望值。**按概率加权的平均结果:
```math
\mathbb{E}[f(X)] = \int f(x) \, p(x) \, dx
```
از دست دادن انتظار می رود در توزیع داده ها یک积分―― آموزش به حداقل رساندن تجربه آن نزدیک است――

**KL divergence。**اندازه گیری دو توزیع متفاوت:
```math
\mathrm{KL}(p \,\|\, q) = \int p(x) \log \frac{p(x)}{q(x)} \, dx
```
با استفاده از VAEs,استلاسیون دانش و نتیجه گیری بیزیایی

**归一化常数。**در نتیجه گیری بیزی در:
```math
p(w \mid \text{data}) = \frac{p(\text{data} \mid w) \, p(w)}{\int p(\text{data} \mid w) \, p(w) \, dw}
```
تقسیم مُتّر به اندازه تمام مقدار های ممکن است. معمولاً قابل پردازش است، به همین دلیل ما از روش های نزدیک به MCMC و نتیجه گیری متغیر و غیره استفاده می کنیم.

| 积分概念 | 在 ML 中出现的位置 |
|-----------------|----------------------|
| 曲线下面积 | 由 density functions 得到概率 |
| 期望值 | Loss Functions、risk minimization |
| KL divergence | VAEs、policy optimization、distillation |
| 归一化 | Bayesian posteriors、softmax denominator |
| Marginal likelihood | Model comparison、evidence lower bound (ELBO) |

### نمودار محاسبات 中的多变量链式法则

链式法则不仅适用于一条线上的标量函数――在神经网络中,变量会分叉并合并――下面展示导数如何流过一个简单的前进通过:

```mermaid
graph LR
    x["x (input)"] -->|"*w"| z1["z1 = w*x"]
    z1 -->|"+b"| z2["z2 = w*x + b"]
    z2 -->|"sigmoid"| a["a = sigmoid(z2)"]
    a -->|"loss fn"| L["L = -(y*log(a) + (1-y)*log(1-a))"]
```

رد رد رد 会从右到左计算 درجه بندی:

```mermaid
graph RL
    dL["dL/dL = 1"] -->|"dL/da"| da["dL/da = -y/a + (1-y)/(1-a)"]
    da -->|"da/dz2 = a(1-a)"| dz2["dL/dz2 = dL/da * a(1-a)"]
    dz2 -->|"dz2/dw = x"| dw["dL/dw = dL/dz2 * x"]
    dz2 -->|"dz2/db = 1"| db["dL/db = dL/dz2 * 1"]
```

هر تیر بر روی محوری هدایت می شود. درجه ی هر پارامتر، ضرب و شمول تمام محوری هدایت از طریق از دست دادن تا مسیر این پارامتر است. وقتی مسیر تقسیم و ترکیب می شود، شما سهم هر مسیر را به طور مشترک اضافه می کنید.

کل محتوای Backpropagation عبارت است از: از output تا input, سیستماتیک در نمودار محاسباتی در کاربرد قانون زنجیره ای.

### ماتریکس جیکوبیان

وقتی یک تابع به ویکتور 映射到 ویکتور 时(مثلاً لایه شبکه عصبی) ،导数 آن یک ماتریکس است。 جیکوبیان 包含 هر output نسبت به هر input تمام جهت های هدایت شده است。

برای$f: \mathbb{R}^n \to \mathbb{R}^m$،جاکوبيان$J$یه نفر$m \times n$ماتریکس:

| | $x_1$ | $x_2$ | ... | $x_n$ |
|---|---|---|---|---|
| $f_1$ | $\partial f_1/\partial x_1$ | $\partial f_1/\partial x_2$ | ... | $\partial f_1/\partial x_n$ |
| $f_2$ | $\partial f_2/\partial x_1$ | $\partial f_2/\partial x_2$ | ... | $\partial f_2/\partial x_n$ |
| ... | ... | ... | ... | ... |
| $f_m$ | $\partial f_m/\partial x_1$ | $\partial f_m/\partial x_2$ | ... | $\partial f_m/\partial x_n$ |

شما نمی توانید برای شبکه عصبی دست به دست محاسبه Jacobian.PyTorch خواهد شد آن را پردازش. اما می دانید که آن وجود دارد، به شما کمک می کند تا درک شکل در Backpropagation: اگر یک لایه قرار دهید.$\mathbb{R}^n$映射到$\mathbb{R}^m$، از "جاکوبین" ـش$m \times n$✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿

### چرا اين براي شبکه عصبي مهمه؟

هر وزن در شبکه عصبی به یک درجه می رسد.

```mermaid
graph LR
    subgraph Forward["Forward Pass"]
        I["input"] --> W1["W1"] --> R["relu"] --> W2["W2"] --> S["softmax"] --> L["loss"]
    end
```

```mermaid
graph RL
    subgraph Backward["Backward Pass"]
        dL["dL/dloss"] --> dW2["dL/dW2"] --> d2["..."] --> dW1["dL/dW1"]
    end
```

هر بار تازه ترميم ميکنه:
- `W1 = W1 - lr * dL/dW1`
- `W2 = W2 - lr * dL/dW2`

پیش بینی و از دست دادن محاسبه و از دست دادن نسبت به هر وزن در درجه بندی. سپس هر وزن در جهت پایین رفتن می رود.


```figure
derivative-tangent
```

## ساختش

### 步骤 1: از صفر به دست آوردن عدد ارقام

```python
def numerical_derivative(f, x, h=1e-7):
    return (f(x + h) - f(x - h)) / (2 * h)

def f(x):
    return x ** 2

for x in [-2, -1, 0, 1, 2]:
    numerical = numerical_derivative(f, x)
    analytical = 2 * x
    print(f"x={x:2d}  f'(x) numerical={numerical:.6f}  analytical={analytical:.1f}")
```

در بسیاری از موارد، شاخص های ارقام و شاخص های حل همگی با هم مطابقت دارند.

### مرحله 2: محور با درجه

```python
def numerical_gradient(f, point, h=1e-7):
    gradient = []
    for i in range(len(point)):
        point_plus = list(point)
        point_minus = list(point)
        point_plus[i] += h
        point_minus[i] -= h
        partial = (f(point_plus) - f(point_minus)) / (2 * h)
        gradient.append(partial)
    return gradient

def f_multi(point):
    x, y = point
    return x**2 + 3*x*y + y**2

grad = numerical_gradient(f_multi, [1.0, 2.0])
print(f"Numerical gradient at (1,2): {[f'{g:.4f}' for g in grad]}")
print(f"Analytical gradient at (1,2): [2*1+3*2, 3*1+2*2] = [{2*1+3*2}, {3*1+2*2}]")
```

### 步骤 3: با استفاده از گرادینس پایین آوردن 找到 f(x) = حداقل ارزش x^2

```python
x = 5.0
lr = 0.1
for step in range(20):
    grad = 2 * x
    x = x - lr * grad
    print(f"step {step:2d}  x={x:8.4f}  f(x)={x**2:10.6f}")
```

از$x=5$شروع کن، هر قدم ديگه نزديک تر ميشه$x=0$(کمترین ارزش)

### مرحله 4: در 2D  تابع انجام کاهش درجه

```python
def f_2d(point):
    x, y = point
    return x**2 + y**2

point = [4.0, 3.0]
lr = 0.1
for step in range(30):
    grad = numerical_gradient(f_2d, point)
    point = [p - lr * g for p, g in zip(point, grad)]
    loss = f_2d(point)
    if step % 5 == 0 or step == 29:
        print(f"step {step:2d}  point=({point[0]:7.4f}, {point[1]:7.4f})  f={loss:.6f}")
```

### مرحله 5: مقایسه ارقام و ارقام

```python
import math

test_functions = [
    ("x^2",      lambda x: x**2,          lambda x: 2*x),
    ("x^3",      lambda x: x**3,          lambda x: 3*x**2),
    ("sin(x)",   lambda x: math.sin(x),   lambda x: math.cos(x)),
    ("e^x",      lambda x: math.exp(x),   lambda x: math.exp(x)),
    ("1/x",      lambda x: 1/x,           lambda x: -1/x**2),
]

x = 2.0
print(f"{'Function':<12} {'Numerical':>12} {'Analytical':>12} {'Error':>12}")
print("-" * 50)
for name, f, df in test_functions:
    num = numerical_derivative(f, x)
    ana = df(x)
    err = abs(num - ana)
    print(f"{name:<12} {num:12.6f} {ana:12.6f} {err:12.2e}")
```

### 步骤 6: شمارش ارزش ها

```python
def hessian_2d(f, x, y, h=1e-5):
    fxx = (f(x + h, y) - 2 * f(x, y) + f(x - h, y)) / (h ** 2)
    fyy = (f(x, y + h) - 2 * f(x, y) + f(x, y - h)) / (h ** 2)
    fxy = (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / (4 * h ** 2)
    return [[fxx, fxy], [fxy, fyy]]

def saddle(x, y):
    return x ** 2 - y ** 2

def bowl(x, y):
    return x ** 2 + y ** 2

H_saddle = hessian_2d(saddle, 0.0, 0.0)
H_bowl = hessian_2d(bowl, 0.0, 0.0)
print(f"Saddle Hessian: {H_saddle}")  # [[2, 0], [0, -2]] -- mixed signs
print(f"Bowl Hessian:   {H_bowl}")    # [[2, 0], [0, 2]]  -- both positive
```

صعد  تابع Hessian دارای مقادیر خاص 2 和 -2(符号混合,确认是 صعد نقطه) ・ کاسه  تابع دارای مقادیر خاص 2 和 2(均为正,确认是最小) ・

### مرحله 7:تایلور 近似的实际效果

```python
import math

def taylor_approx(f, f_prime, f_double_prime, x0, h, order=2):
    result = f(x0)
    if order >= 1:
        result += f_prime(x0) * h
    if order >= 2:
        result += 0.5 * f_double_prime(x0) * h ** 2
    return result

x0 = 0.0
for h in [0.1, 0.5, 1.0, 2.0]:
    true_val = math.sin(h)
    t1 = taylor_approx(math.sin, math.cos, lambda x: -math.sin(x), x0, h, order=1)
    t2 = taylor_approx(math.sin, math.cos, lambda x: -math.sin(x), x0, h, order=2)
    print(f"h={h:.1f}  sin(h)={true_val:.4f}  order1={t1:.4f}  order2={t2:.4f}")
```

در$x_0=0$نزدیک$\sin(x) \approx x$(در مرحله اول تايلور)$h$، اين نزديک خيلي خوبه اما براي بزرگتر$h$، این کار نمی کند. به همین دلیل کاهش درجه در نرخ یادگیری کمتر نتیجه ی بهتری دارد: هر مرحله فرضیه ی نزدیک بودن خطی دقیق است.

### مرحله 8: چرا این برای شبکه عصبی مهم است

```python
import random

random.seed(42)

w = random.gauss(0, 1)
b = random.gauss(0, 1)
lr = 0.01

xs = [1.0, 2.0, 3.0, 4.0, 5.0]
ys = [3.0, 5.0, 7.0, 9.0, 11.0]

for epoch in range(200):
    total_loss = 0
    dw = 0
    db = 0
    for x, y in zip(xs, ys):
        pred = w * x + b
        error = pred - y
        total_loss += error ** 2
        dw += 2 * error * x
        db += 2 * error
    dw /= len(xs)
    db /= len(xs)
    total_loss /= len(xs)
    w -= lr * dw
    b -= lr * db
    if epoch % 40 == 0 or epoch == 199:
        print(f"epoch {epoch:3d}  w={w:.4f}  b={b:.4f}  loss={total_loss:.6f}")

print(f"\nLearned: y = {w:.2f}x + {b:.2f}")
print(f"Actual:  y = 2x + 1")
```

هر چرخه آموزشی مبتنی بر درجه بندی به این مدل عمل می کند: پیش بینی، محاسبه، کاهش، محاسبه درجه بندی، افزایش وزن.

## استفاده کن

استفاده از NumPy 时, همان عملیات خواهد شد سریعتر

```python
import numpy as np

x = np.array([1, 2, 3, 4, 5], dtype=float)
y = np.array([3, 5, 7, 9, 11], dtype=float)

w, b = np.random.randn(), np.random.randn()
lr = 0.01

for epoch in range(200):
    pred = w * x + b
    error = pred - y
    loss = np.mean(error ** 2)
    dw = np.mean(2 * error * x)
    db = np.mean(2 * error)
    w -= lr * dw
    b -= lr * db

print(f"Learned: y = {w:.2f}x + {b:.2f}")
```

شما تازه از صفر ساخت گريدينت نزول رو ساختيد.

## تمرین

1. استفاده کنید`numerical_derivative`چگونه به دست آورد`numerical_second_derivative(f, x)`❖ تایید$x^3$در$x=2$در مرحله دوم، تعداد 12 است.
2. استفاده از گرادینت Descent 找到 $f(x, y) = (x - 3)^2 + (y + 1)^2$از حداقل ارزش$(0, 0)$开始──答案应收到 $(3, -1)$
3. در چرخه نزول درجه ای اضافه کنید:维护一个会累积过去 در طول سرعت درجه ای.$f(x) = x^4 - 3x^2$سرعت دریافت نسبت به سرعت حرکت

### 提示

**练习 1。**定义一个返回 `numerical_derivative(f, x)`از تابع کمک، دوباره بهش منتقل کن`numerical_derivative`اگر نتیجه شور بیشتر باشد، دو بار استفاده از قدم های بزرگتر، به عنوان مثال`h=1e-4`؛ در$x=2$处的结果应接近12

**练习 2。**写出梯度 $(2(x - 3), 2(y + 1))$, یا استفاده`numerical_gradient`، از$(0, 0)$شروع به استفاده کردن`gradient_descent_nd`❖ هر 10 مرحله یک بار یک رکاب چاپ می کند؛ باید به سمت$(3, -1)$حرکت، خسارت باید به صفر نزديک شود

**练习 3。**保存速度 `v`،按`v = momentum * v - lr * grad`تازه، دوباره`v`تا`x`上。 دو روش آمار هر دو نیاز به چند مرحله برای نزدیک کردن درجه به صفر دارد. حداقل ارزش واقع می شود.$x = \pm\sqrt{1.5} \approx \pm 1.225$

## 关键术语

| 术语 | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Derivative | “斜率” | 函数在某一点的变化率。告诉你输入每变化一个单位，输出会变化多少。 |
| Partial derivative | “一个变量的导数” | 在保持其他所有变量不变时，对某一个变量求导。 |
| Gradient | “最陡上升方向” | 由所有偏导数组成的 Vector。指向让函数增长最快的方向。 |
| Gradient Descent | “往下坡走” | 从参数中减去 Gradient（乘以 learning rate），从而降低 Loss。Neural Network 训练的核心。 |
| Learning rate | “步长” | 控制每一步 Gradient Descent 有多大的标量。太大：发散。太小：收敛缓慢。 |
| Chain rule | “把导数相乘” | 对复合函数求导的规则：$\frac{df}{dx} = \frac{df}{dg} \cdot \frac{dg}{dx}$。Backpropagation 的数学基础。 |
| Jacobian | “导数 Matrix” | 当一个函数把 Vector 映射到 Vector 时，Jacobian 是所有输出相对于输入的偏导数组成的 Matrix。 |
| Numerical derivative | “有限差分” | 通过在两个相邻点上评估函数并计算它们之间的斜率来近似导数。 |
| Backpropagation | “Reverse-mode autodiff” | 使用链式法则，从输出到输入逐层计算 Gradient。Neural Network 就是这样学习的。 |
| Hessian | “二阶导数 Matrix” | 所有二阶偏导数组成的 Matrix。描述函数的曲率。在临界点处 Hessian 正定意味着 local minimum。 |
| Taylor series | “多项式近似” | 使用函数的导数在某一点附近近似函数：$f(x+h) \approx f(x) + f'(x)h + \frac{1}{2}f''(x)h^2 + \cdots$ 它是理解 Gradient Descent 和 Newton's method 为什么有效的基础。 |
| Integral | “曲线下面积” | 某个量在一个范围内的累积。在 ML 中，积分定义概率、期望值和 KL divergence。 |

## 延伸阅读

- [3Blue1Brown: Essence of Calculus](https://www.3blue1brown.com/topics/calculus)- درباره ی قانون هدایت، جمع بندی و زنجیره
- [Stanford CS231n: Backpropagation](https://cs231n.github.io/optimization-2/)- درجه بندی  چطور از لایه شبکه عصبی عبور کرد
