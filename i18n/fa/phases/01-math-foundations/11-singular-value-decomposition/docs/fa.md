# تجزیه ارزش منحصر به فرد

> 奇异值分解 (SVD) می تواند هر矩阵 را به سه矩阵 ساده تر تقسیم کند: یک چرخش یا عکس بندی٬ غیر منفی کوچک شدن در طول محور های مختلف محور، و همچنین دومین چرخش یا عکس بندی٬ SVD یک رومیزی در میان اعداد است، هر矩阵 دارای SVD٬ در این درس، شما از طریق تکرار قدرت به SVD دست خواهید یافت، و آن را برای تصویر فشرده سازی٬ حذف صدا و تلاش برای حل نقلی برعکس (pseudoinverse) استفاده خواهید کرد.

**Type:** Build
**Languages:** Python, Julia
**Prerequisites:** Phase 1，Lessons 01 (Linear Algebra Intuition)、02 (Vectors & Matrices Operations)、03 (Matrix Transformations)
**Time:** ~120 minutes

## هدف یادگیری
- 通过 تکرار قدرت 实现 SVD,并解释 $U$$\Sigma$و$V^T$                                                                                                                                                                                                                                                              
-  کاربرد SVD کوتاه شده  انجام فشرده سازی تصویر،并 اندازه گیری رابطه بین نرخ فشرده سازی و اشتباهات بازسازی
- 通过 SVD  حساب کردن Moore-Penrose pseudoinverse, برای یافتن حل super-定 حداقل مربع  سیستم
- به SVD با PCA 、推系统  عوامل غش) و همچنین تحلیل معنوی غش در NLP                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   

## 问题
شما یک ماتریس 1000×2000 دارید. میتوان به عنوان یک کاربر- فیلم ارزیابی کنید. میتوان به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک تصویر به عنوان یک سیستم به عنوان یک سیستم به عنوان یک سیستم به عنوان یک سیستم به عنوان یک سیستم به عنوان یک سیستم به عنوان یک ساختار به عنوان یک نوع به طور کامل مناسب است.

SVD برای هر ماتریکس مناسب است. هر شکل و هر درجه ای. بدون محدودیت شرایطی. آن را به سه عامل تقسیم می کند که نشان می دهد این ماتریکس برای ساختار تغییراتی در فضا است. این عامل رایج ترین عوامل است.

## 概念
### SVD در چند تا چه کاری انجام می دهد

هر ماتریکس، هر شکل و شکل ای که داشته باشد، به ترتیب سه عملیات را انجام می دهد: چرخش، تراکم، چرخش.

```math
\underset{\substack{m \times n \\ \text{（任意形状）}}}{A} = \underset{\substack{m \times m \\ \text{（旋转）}}}{U} \cdot \underset{\substack{m \times n \\ \text{（缩放）}}}{\Sigma} \cdot \underset{\substack{n \times n \\ \text{（旋转）}}}{V^T}
```

给定任意矩阵 $A$,SVD آن را به:
- $V^T$旋转输入空间$n$维) در ویکتور
- $\Sigma$沿 هر محور انجام شود کشش یا فشرده سازی)
- $U$نتیجه رو به فضا خارج می کنم$m$维)

```mermaid
graph LR
    A["输入空间 (n-dim)\n数据云\n(任意方向)"] -->|"V^T\n(旋转)"| B["缩放空间\n与坐标轴对齐\n然后由 Sigma 缩放"]
    B -->|"U\n(旋转)"| C["输出空间 (m-dim)\n旋转到输出\n方向"]
```

می تونم اینو درک کنم. تو یه ماتریکس رو به SVD میدی.$V^T$旋转输入球体, سپس استفاده کنید $\Sigma$و بعدش به توپ می کشم$U$

### تمام تجزیه

برای شکل$m \times n$        $A$:

```math
\begin{aligned}
& A = U \cdot \Sigma \cdot V^T \\[6pt]
& \text{其中：} \\
& \quad U \text{ 为 } m \times m, \text{，正交 } (U^T U = I) \\
& \quad \Sigma \text{ 为 } m \times n, \text{，对角矩阵（对角线为奇异值）} \\
& \quad V \text{ 为 } n \times n, \text{，正交 } (V^T V = I) \\[6pt]
& \text{奇异值 } \sigma_1 \ge \sigma_2 \ge \cdots \ge \sigma_r > 0 \\
& \text{其中 } r = \mathop{\mathrm{rank}}(A)
\end{aligned}
```

$U$列 نامیده می شود left strange Vector.$V$列 را right strange vector می نامند.$\Sigma$عناصر مقابل زاویه ها به عنوان ارزشی عجیب نامیده می شوند.

### متری های تک تک چپ ٬ ارزش های تک تک راست ٬ متری های تک راست

هر بخش از SVD دارای معنی های مختلف است.

**Right singular vectors（$V$ 的列）：**اونا برای ورود به فضا هستن$\mathbb{R}^n$) تشکیل یک گروه از اساس ارثونورمالی هستند. آنها جهت های داخل فضا هستند. ماتریکس می تواند این جهت ها را به سمت های درست داخل فضا نقشه برداری کند.

**Singular values（$\Sigma$ 的对角线）：**它们是缩小因子――第一个奇异值告诉你,矩阵 沿第一个右边奇异向量 方向将向量 拉伸多少――奇异值为零意味着矩阵将该方向完全压──

**Left singular vectors（$U$ 的列）：**اونا برای بیرون رفتن فضا هستن$\mathbb{R}^m$) تشکیل یک گروه از اساس ارثونورمالی است.

روابط بین آنها:

```
A * v_i = sigma_i * u_i

Matrix A 接收第 i 个右奇异Vector v_i，
用 sigma_i 对其缩放，并将其映射到第 i 个左奇异Vector u_i。
```

اين يه تصوير هر ميتريسي رو به صورت هرکدام مي دهد

### شکل محصول خارجی

SVD می تواند به عنوان درجه 1 ماتریکس نوشته شود:

```
A = sigma_1 * u_1 * v_1^T + sigma_2 * u_2 * v_2^T + ... + sigma_r * u_r * v_r^T

每一项 sigma_i * u_i * v_i^T 都是一个 rank-1 Matrix（一个 outer product）。
完整 Matrix 是 r 个这类 Matrix 的和，其中 r 是 rank。
```

این شکل پایه ی مقربات درجه پایین است. هر یک از آنها یک ساختار اضافه می کند. اولین مورد برای گرفتن مهمترین الگوی واحد است.

```math
\begin{aligned}
\text{秩 1 近似：} \quad & A_1 = \sigma_1 u_1 v_1^T \\
& \text{（捕捉主导模式）} \\[6pt]
\text{秩 2 近似：} \quad & A_2 = \sigma_1 u_1 v_1^T + \sigma_2 u_2 v_2^T \\
& \text{（捕捉最重要的两个模式）} \\[6pt]
\text{秩 }k\text{ 近似：} \quad & A_k = \text{前 } k \text{ 项之和} \\
& \text{（由 Eckart-Young 定理可知最优）}
\end{aligned}
```

### رابطه با خود ساخت

SVD و خود ساخت ارتباط عمیق دارد.$A$از ارزش های عجیب و غریب وکتور مستقیم$A^T A$و$A A^T$ارزش های خاص و متریهای خاص

```
A^T A = V * Sigma^T * U^T * U * Sigma * V^T
      = V * Sigma^T * Sigma * V^T
      = V * D * V^T

其中 D = Sigma^T * Sigma 是一个对角 Matrix，其对角线上为 sigma_i^2。

因此：
- 右奇异Vector (V) 是 A^T A 的 eigenvectors
- 奇异值的平方 (sigma_i^2) 是 A^T A 的 eigenvalues

类似地：
A A^T = U * Sigma * V^T * V * Sigma^T * U^T
      = U * Sigma * Sigma^T * U^T

因此：
- 左奇异Vector (U) 是 A A^T 的 eigenvectors
- A A^T 的 eigenvalues 也都是 sigma_i^2
```

اين تماس به تو سه تا چيز ميگه:
1. 奇异值总是实数且非负 (این ها ارزش های خاص ماتریکس نیمه مشخص مثبت هستند) ⋅
2. تو میتونی از طریقش بری$A^T A$ساخت ترکیب خاص برای محاسبه SVD، اما این می تواند مقدار شرط مربع و عدم از دست دادن دقت عددی باشد.
3. وقتی$A$در حال حاضر، SVD و ترکیب خود یک چیز مشابه هستند.

### SVD کوتاه شده:تقریباً درجه پایین

نظريه ايكارت-جوان-ميرسكي نشان داد$A$بهترین ها$\text{rank-}k$نزديک به نظر مياد که در نورم فروبنيوس و نورم اسپکترالي$k$个奇异值 و对应 ویکتور 得到:

```math
\begin{aligned}
& A_k = U_k \cdot \Sigma_k \cdot V_k^T \\[6pt]
& \text{其中：} \\
& \quad U_k \text{ 为 } m \times k \quad \text{（前 } k \text{ 列，来自 } U\text{）} \\
& \quad \Sigma_k \text{ 为 } k \times k \quad \text{（左上角 } k \times k \text{ 子块，来自 } \Sigma\text{）} \\
& \quad V_k \text{ 为 } n \times k \quad \text{（前 } k \text{ 列，来自 } V\text{）} \\[6pt]
& \text{近似误差} = \sigma_{k+1} \quad \text{（谱范数下）} \\
& \text{近似误差} = \sqrt{\sigma_{k+1}^2 + \cdots + \sigma_r^2} \quad \text{（Frobenius 范数下）}
\end{aligned}
```

اين فقط يه روش خوب نيست. اين بهترين درجه ثابت شده.$k$نزديک هستي$\text{rank-}k$ماتریکس می تواند نزدیکتر شود$A$

| Component | Relative magnitude | Kept in rank-3 approx? |
|-----------|-------------------|------------------------|
| $\sigma_1$ | 最大 | 是 |
| $\sigma_2$ | 大 | 是 |
| $\sigma_3$ | 中等偏大 | 是 |
| $\sigma_4$ | 中等 | 否（误差） |
| $\sigma_5$ | 中等偏小 | 否（误差） |
| $\sigma_6$ | 小 | 否（误差） |
| $\sigma_7$ | 很小 | 否（误差） |
| $\sigma_8$ | 极小 | 否（误差） |

نگه داشتن اولين:$A_3$捕获三个最大的奇异值──误差 = 剩余值($\sigma_4$تا$\sigma_8$)

اگه ارزش خارق العاده خیلی زود کاهش پیدا کنه، یه خیلی کوچک$k$اگه کاهش خیلی کند باشه، این ماتریکس بدون ساختار پایین

### استفاده از SVD  برای فشرده سازی تصویر

灰度图像是像素强度组成的矩阵――一张800x600 图像有480,000 个值――SVD 让你用更少的值来接近它――

```
原始图像：800 x 600 = 480,000 个值

rank k 的 SVD：
  U_k:      800 x k 个值
  Sigma_k:  k 个值
  V_k:      600 x k 个值
  总计:     k * (800 + 600 + 1) = k * 1401 个值

  k=10:   14,010 个值   (原始的 2.9%)
  k=50:   70,050 个值  (原始的 14.6%)
  k=100: 140,100 个值  (原始的 29.2%)

  k 越小，压缩率越好，
  但视觉质量会下降。
```

关键洞察: عجیب و غریب تصاویر طبیعی به سرعت کاهش می یابد. چند عجیب و غریب در ساختارهای بزرگ شکل و تغییر شکل می یابند.

### SVD به منظور سیستم

جایزه نتفلیکس 让这一点广为人知──你有一个用户电影评分矩阵,其中大多数条目是缺失的──

```
             Movie1  Movie2  Movie3  Movie4  Movie5
  User1      [  5      ?       3       ?       1  ]
  User2      [  ?      4       ?       2       ?  ]
  User3      [  3      ?       5       ?       ?  ]
  User4      [  ?      ?       ?       4       3  ]

  ? = 未知评分
```

核心思想:这个评分 ماتریکس 具有低级别――用户的品味不是完全独立的――有少数隐藏因素――动作与剧情、旧与新、理性与感官)能够解释大多数偏好――

برای                                                                                                                                                                                                                                                               
- $U$: فاکتور های پنهان 中的用户 پروفایل
- $\Sigma$اهمیت هر عامل غش
- $V^T$: فاکتور های پنهان 中的电影 پروفایل

کاربران برای یک فیلم، این است که پروفایل کاربر با محصول نقطه پروفایل فیلم است.

در عمل، شما از SVD یا ALS افزونی سیمون فنک استفاده می کنید (به طور متناوب حداقل مربع) این نوع می تواند به طور مستقیم با تغییرات داده های گمشده کار کند. اما ایده اصلی یکسان است: از طریق SVD تجزیه فاکتور پنهان را انجام دهید.

### NLP 中的 SVD: تحلیل معنوی غش

تجزیه و تحلیل معنوی لغت (LSA) ، همچنین به عنوان شاخصه سازی معنوی لغت (LSI) شناخته می شود، SVD را به عنوان ماتریکس سند اصطلاحی استفاده می کند.

```
             Doc1   Doc2   Doc3   Doc4
  "cat"      [  3      0      1      0  ]
  "dog"      [  2      0      0      1  ]
  "fish"     [  0      4      1      0  ]
  "pet"      [  1      1      1      1  ]
  "ocean"    [  0      3      0      0  ]

rank k=2 的 SVD 之后：

  每个文档变成 2D “概念空间”中的一个点。
  每个词项变成同一个 2D 空间中的一个点。
  主题相似的文档会聚在一起。
  含义相似的词项会聚在一起。

  "cat" 和 "dog" 最终会靠近彼此（陆地宠物）。
  "fish" 和 "ocean" 最终会靠近彼此（水相关概念）。
  如果 Doc1 和 Doc3 共享相似主题，它们会聚在一起。
```

LSA یکی از اولین روش های موفق در ضبط واژه های مشابه در متن اولیه است. به همین دلیل موثر است که واژه های مشابه معمولا در اسناد مشابه ظاهر می شوند، بنابراین SVD می تواند آنها را به همان ابعاد پنهان اختصاص دهد.

### SVD برای کاهش صدا

اطلاعات در مورد صدا معمولاً سیگنال را در بالاترین عجیب و غریب متمرکز می کند، در حالی که صدا در تمام عجیب و غریب ها پخش می شود.

**干净信号的奇异值：**

| Component | Magnitude | Type |
|-----------|-----------|------|
| $\sigma_1$ | 非常大 | 信号 |
| $\sigma_2$ | 大 | 信号 |
| $\sigma_3$ | 中等 | 信号 |
| $\sigma_4$ | 接近零 | 可忽略 |
| $\sigma_5$ | 接近零 | 可忽略 |

**有噪声信号的奇异值（噪声会加到所有分量上）：**

| Component | Magnitude | Type |
|-----------|-----------|------|
| $\sigma_1$ | 非常大 | 信号 |
| $\sigma_2$ | 大 | 信号 |
| $\sigma_3$ | 中等 | 信号 |
| $\sigma_4$ | 小 | 噪声 |
| $\sigma_5$ | 小 | 噪声 |
| $\sigma_6$ | 小 | 噪声 |
| $\sigma_7$ | 小 | 噪声 |

```mermaid
graph TD
    A["所有奇异值"] --> B{"有清晰间隙吗？"}
    B -->|"间隙之上"| C["信号：保留这些 (top k)"]
    B -->|"间隙之下"| D["噪声：丢弃这些"]
    C --> E["用 A_k 重建，得到去噪版本"]
```

این برای پردازش سیگنال، اندازه گیری علمی و تمیز کردن داده ها استفاده می شود. هر زمان که ماتریس شما آلوده به صدای اضافی باشد، SVD های قطع شده یک روش جداسازی صدا و صدا هستند.

### مخفف ضدعكس از طریق SVD

پروژکتور مور-پینروز$A^+$به غیر فاضلاب و عجیب و غریب ماتریکس منتقل کنید SVD محاسبه آن را بسیار ساده کند

```
如果 A = U * Sigma * V^T，那么：

A+ = V * Sigma+ * U^T

其中 Sigma+ 的构造方式为：
  1. 转置 Sigma（交换行和列）
  2. 将每个非零对角元素 sigma_i 替换为 1/sigma_i
  3. 零保持为零

对于 A (m x n)：      A+ 是 (n x m)
对于 Sigma (m x n)：  Sigma+ 是 (n x m)
```

در واقع، این موضوع را می توان به عنوان یک سوال حل کرد.$Ax = b$没有精确解(超定系统),那么 $x = A^+ b$همین کمترین مربع ها$\lVert Ax - b \rVert$)

```
超定系统（方程数多于未知数）：

  [1  1]         [3]
  [2  1] x   =   [5]       不存在精确解。
  [3  1]         [6]

  x_ls = A+ b = V * Sigma+ * U^T * b

  这给出了使残差平方和最小的 x。
  结果与 normal equations (A^T A)^(-1) A^T b 相同，
  但数值上更稳定。
```

### ثبات عددی 优势

计算 $A^T A$از خود ساخت 会平方奇异值$A^T A$ارزش های شخصی این است$\sigma_i^2$)― این عدد شرط مربع است، به این ترتیب تفاوت های مقدار را افزایش می دهد

```
示例：
  A 的奇异值为 [1000, 1, 0.001]
  A 的 condition number：1000 / 0.001 = 10^6

  A^T A 的 eigenvalues 为 [10^6, 1, 10^{-6}]
  A^T A 的 condition number：10^6 / 10^{-6} = 10^{12}

  直接计算 SVD：使用 condition number 10^6
  通过 A^T A 计算：使用 condition number 10^{12}
                   （额外损失 6 位精度）
```

现代 SVD 算法(گلوب-کاهان دو تشخیص) مستقیم در $A$上工作,从不构造 $A^T A$ به همین دلیل باید همیشه از این استفاده کنید`np.linalg.svd(A)`، بجاي اين`np.linalg.eig(A.T @ A)`

### اتصال به PCA

PCA یعنی برای SVD انجام داده های متمرکز شده است. این یک نوع نیست.

```
给定数据 Matrix X (n_samples x n_features)，已中心化（减去均值）：

Covariance Matrix: C = (1/(n-1)) * X^T X

PCA 寻找 C 的 eigenvectors。但：

  X = U * Sigma * V^T    (X 的 SVD)

  X^T X = V * Sigma^2 * V^T

  C = (1/(n-1)) * V * Sigma^2 * V^T

所以 principal components 恰好就是右奇异Vector V。
每个 component 的 explained variance 是 sigma_i^2 / (n-1)。

在 sklearn 中，PCA 使用 SVD 实现，而不是 eigendecomposition。
它更快，数值上也更稳定。
```

این بدان معنی است که در درس ۱۰ در مورد کاهش ابعاد آموخته شده، زیرین لایه ها SVD هستند.


```figure
svd-rank-reconstruction
```

## ساختش
### 步骤 1: SVD از ابتدا با استفاده از تکرار قدرت

فکر کنم اگه بتونيم بزرگترين خريج و متري رو پيدا کنيم، ميتونيم با هم صحبت کنيم$A^T A$(یا $A A^T$) استفاده از تکرار قدرت.٬ سپس به ماتریکس انجام دیفلاسیون,并重复寻找下一个奇异值.٬

```python
import numpy as np

def power_iteration(M, num_iters=100):
    n = M.shape[1]
    v = np.random.randn(n)
    v = v / np.linalg.norm(v)

    for _ in range(num_iters):
        Mv = M @ v
        v = Mv / np.linalg.norm(Mv)

    eigenvalue = v @ M @ v
    return eigenvalue, v

def svd_from_scratch(A, k=None):
    m, n = A.shape
    if k is None:
        k = min(m, n)

    sigmas = []
    us = []
    vs = []

    A_residual = A.copy().astype(float)

    for _ in range(k):
        AtA = A_residual.T @ A_residual
        eigenvalue, v = power_iteration(AtA, num_iters=200)

        if eigenvalue < 1e-10:
            break

        sigma = np.sqrt(eigenvalue)
        u = A_residual @ v / sigma

        sigmas.append(sigma)
        us.append(u)
        vs.append(v)

        A_residual = A_residual - sigma * np.outer(u, v)

    U = np.column_stack(us) if us else np.empty((m, 0))
    S = np.array(sigmas)
    V = np.column_stack(vs) if vs else np.empty((n, 0))

    return U, S, V
```

### 步骤 2: آزمایش و مقایسه با NumPy

```python
np.random.seed(42)
A = np.random.randn(5, 4)

U_ours, S_ours, V_ours = svd_from_scratch(A)
U_np, S_np, Vt_np = np.linalg.svd(A, full_matrices=False)

print("Our singular values:", np.round(S_ours, 4))
print("NumPy singular values:", np.round(S_np, 4))

A_reconstructed = U_ours @ np.diag(S_ours) @ V_ours.T
print(f"Reconstruction error: {np.linalg.norm(A - A_reconstructed):.8f}")
```

### 步骤 3: نمایش فشرده سازی تصویر

```python
def compress_image_svd(image_matrix, k):
    U, S, Vt = np.linalg.svd(image_matrix, full_matrices=False)
    compressed = U[:, :k] @ np.diag(S[:k]) @ Vt[:k, :]
    return compressed

image = np.random.seed(42)
rows, cols = 200, 300
image = np.random.randn(rows, cols)

for k in [1, 5, 10, 20, 50]:
    compressed = compress_image_svd(image, k)
    error = np.linalg.norm(image - compressed) / np.linalg.norm(image)
    original_size = rows * cols
    compressed_size = k * (rows + cols + 1)
    ratio = compressed_size / original_size
    print(f"k={k:>3d}  error={error:.4f}  storage={ratio:.1%}")
```

### 步骤 4: کاهش صدا

```python
np.random.seed(42)
clean = np.outer(np.sin(np.linspace(0, 4*np.pi, 100)),
                 np.cos(np.linspace(0, 2*np.pi, 80)))
noise = 0.3 * np.random.randn(100, 80)
noisy = clean + noise

U, S, Vt = np.linalg.svd(noisy, full_matrices=False)
denoised = U[:, :5] @ np.diag(S[:5]) @ Vt[:5, :]

print(f"Noisy error:    {np.linalg.norm(noisy - clean):.4f}")
print(f"Denoised error: {np.linalg.norm(denoised - clean):.4f}")
print(f"Improvement:    {(1 - np.linalg.norm(denoised - clean) / np.linalg.norm(noisy - clean)):.1%}")
```

### 步骤 5: پلوکوپرو

```python
A = np.array([[1, 1], [2, 1], [3, 1]], dtype=float)
b = np.array([3, 5, 6], dtype=float)

U, S, Vt = np.linalg.svd(A, full_matrices=False)
S_inv = np.diag(1.0 / S)
A_pinv = Vt.T @ S_inv @ U.T

x_svd = A_pinv @ b
x_lstsq = np.linalg.lstsq(A, b, rcond=None)[0]
x_pinv = np.linalg.pinv(A) @ b

print(f"SVD pseudoinverse solution:  {x_svd}")
print(f"np.linalg.lstsq solution:   {x_lstsq}")
print(f"np.linalg.pinv solution:    {x_pinv}")
```

## استفاده کن
完整可运行 Demo 位于 `code/svd.py`◊运行 می توان دید SVD 应用于图像压缩、推系统、لاتنت سیمانیک تجزیه و تحلیل 和噪声降低――

```bash
python svd.py
```

`code/svd.jl`中的 جولیا 版本使用 جولیا اصلی زندگی `svd()`函数和 `LinearAlgebra`بسته بندی 演示相同概念――

```bash
julia svd.jl
```

## تحویلش بده
本课会产出:
- `outputs/skill-svd.md`- یک مهارت برای درک اینکه چه زمانی و چگونه در پروژه های واقعی استفاده شود

## تمرین
1. از صفر به طور کامل SVD را تحقق بخشید، استفاده از تکرار قدرت نیست.$A^T A$از ترکیب خودشون استفاده کن$V$و ارزش عجیب و غریب و بعد محاسبه$U = A V \Sigma^{-1}$△将数值精度与你的功率回复 版本以及NumPy 进行比较──

2. √√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√

3. 构建一个微型推系统――创建一个10x8的用户电影评分矩阵,其中包含一些已知条目――使用行平均值填充缺失条目――计算 SVD 并重建排列-3 近似――使用重建矩阵 预测缺失评分――验证预测结果是合理的――

4. 创建 یک ماتریس 100x50 مستند، شامل 3 موضوع ترکیب شده است. هر موضوع دارای 5 کلمه مرتبط است. 添加噪声. 应用 SVD,并验证 top 3 个奇异值明显大于其余奇异值. 将文档投影到3D潜空间,并检查来自同一主题的文档是否聚集在一起.

5. 生成一个干净的低级矩阵(درجات 3،大小 50x40) و در سطوح مختلف زیر اضافه کردن صدای گاسین ((($\sigma$= 0.1、0.5、1.0、2.0) ◦ برای هر سطح صدا، از طریق$k$=1 تا 40 扫描并测量对干净 ماتریکس 重建错误,找到最优截断排名──绘制最优$k$ چگونه با تغییر سطح صدا

### 提示

**练习 1。**计算 $A^T A$، استفاده`np.linalg.eigh`得到其特征值和特征向量,并按特征值降序列──奇异值是特征值的平方根;检查 $U \Sigma V^T$能重构 $A$,并将差与 `svd_from_scratch`و`np.linalg.svd`مقایسه

**练习 2。**برای هر رتبه ای`truncated_svd`، استفاده`reconstruct`تصاویر سنگین`compression_ratio(m, n, k)`计算大小── نسبت به خطا باید با رتبه  رشد و کاهش باشد؛ اول به نظر نمی رسد که مشخص باشد که بلاک شکل از دست رفته است.

**练习 3。**标记缺失单元格, با استفاده از 平均值 پر کردن, تکرار استفاده `truncated_svd`و`reconstruct`重构级 3 近似──随后测量结果:统计超出评分范围的预测数,并印出已知单元格中最大变化──级 3 近似不保证这两性质,因此如果需要合法评分,应把预测剪切到评分范围──

**练习 4。**برای هر موضوع تقسیم 5 کلمه از قطعات تشکیل شده، به طوری که مستند موضوع در این کلمات دارای تعداد بالا، دوباره اضافه کردن مقدار کمی از صدا: اولین 3 باید بیشتر از چهارم باشد. سپس به عنوان موضوع به 3D 坐标着色, بررسی هر موضوع آیا تشکیل یک گروه.

**练习 5。**یک 50x3 را به طور خودکار با یک 3x40 را به طور خودکار ضرب کنید، به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور خودکار به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور قابل قابل قابل قابل قابل قابل قابل قابل قابل اعتماد به انجام می شود.$\sigma$加入噪声──对每个 $k$, مقارن رتبه$k$重构与干净矩阵;预期低噪音时优优$k$نزدیک به 3، بلند صدا در زمان کوچکتر.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| SVD | “Factor 任意 Matrix” | 将 $A$ 分解为 $U \Sigma V^T$，其中 $U$ 和 $V$ 是正交的，$\Sigma$ 是具有非负元素的对角 Matrix。适用于任意形状的任意 Matrix。 |
| Singular value | “这个 component 有多重要” | $\Sigma$ 的第 $i$ 个对角元素。衡量 Matrix 沿第 $i$ 个 principal direction 拉伸的程度。总是非负，并按降序排列。 |
| Left singular vector | “输出方向” | $U$ 的一列。第 $i$ 个右奇异Vector 经过 $\sigma_i$ 缩放后映射到的输出空间方向。 |
| Right singular vector | “输入方向” | $V$ 的一列。输入空间中的一个方向，Matrix 会将其映射到第 $i$ 个左奇异Vector（经过 $\sigma_i$ 缩放后）。 |
| Truncated SVD | “Low-rank approximation” | 只保留 top $k$ 个奇异值及其 Vector。生成原始 Matrix 的可证明最佳 $\text{rank-}k$ 近似（Eckart-Young theorem）。 |
| Rank | “真实维度” | 非零奇异值的数量。告诉你 Matrix 实际使用了多少个独立方向。 |
| Pseudoinverse | “广义逆” | $V \Sigma^+ U^T$。对非零奇异值取倒数，零保持为零。为非方阵或奇异 Matrix 求解 least-squares 问题。 |
| Condition number | “对误差有多敏感” | $\sigma_{\max} / \sigma_{\min}$。大的 condition number 意味着很小的输入变化会造成很大的输出变化。SVD 直接揭示这一点。 |
| Latent factor | “隐藏变量” | SVD 发现的 low-rank space 中的一个维度。在推荐中，latent factor 可能对应类型偏好。在 NLP 中，它可能对应一个主题。 |
| Frobenius norm | “Matrix 的总大小” | 所有元素平方和的平方根。等于所有奇异值平方和的平方根。用于衡量近似误差。 |
| Eckart-Young theorem | “SVD 给出最佳压缩” | 对任意目标 rank $k$，truncated SVD 会在所有可能的 $\text{rank-}k$ Matrix 中最小化近似误差。 |
| Power iteration | “找到最大的 eigenvector” | 反复用 Matrix 乘以一个随机 Vector 并归一化。会收敛到具有最大 eigenvalue 的 eigenvector。它是许多 SVD 算法的构建模块。 |

## 延伸阅读
- [Gilbert Strang: Linear Algebra and Its Applications, Chapter 7](https://math.mit.edu/~gs/linearalgebra/)- توضیح عمیق در مورد SVD و کاربرد آن
- [3Blue1Brown: But what is the SVD?](https://www.youtube.com/watch?v=vSczTbgc8Rc)- منظورتون رو از کجا گرفتي؟
- [We Recommend a Singular Value Decomposition](https://www.ams.org/publicoutreach/feature-column/fcarc-svd)- انجمن ریاضیات آمریکا  ارائه شده آسان درک概览
- [Netflix Prize and Matrix Factorization](https://sifter.org/~simon/journal/20061211.html)- سايمون فانک درباره ي رئيس جمهور
- [Latent Semantic Analysis](https://en.wikipedia.org/wiki/Latent_semantic_analysis)- SVD در NLP در اوایل کاربرد
- [Numerical Linear Algebra by Trefethen and Bau](https://people.maths.ox.ac.uk/trefethen/text.html)- درک الگوریتم SVD و قدرت ارقام
