# یادگیری ماشین 统计学

> آمار به شما میگه مدل شما واقعاً کارآمد است یا فقط تصادفی اجرا شده است.

**Type:** Build
**Languages:** Python, TypeScript
**前置要求：**مرحله 1، درس 06 (احتمال و توزیع) ،07 (نظریه بایز)
**Time:** ~120 分钟

## هدف یادگیری
- از صفر محاسبه آمار توصیفاتی٬ ارتباط پیرسون/ اسپیرمین و ماتریس های همتای
- 执行 فرضیه تست ها ((t-test、chi-squared)),并正确解释 p-قيمات 和 اعتماد فواصل
- استفاده از نمونه گیری مجدد بوترپ برای هر متریک  ایجاد فواصل اعتماد، بدون وابستگی به فرضیه توزیع
- استفاده از اندازه گیری اثر 区分统计 اهمیت و اهمیت عملی

## 问题
شما دو مدل را آموزش داده اید. مدل A در مجموعه آزمون نمره 0.87 بود. نمره B نمره 0.89 بود. شما مدل B را پیاده سازی کرده اید.

مدل B  در واقع هیچ تفاوت بهتری از مدل A ∼0.02 ندارد. تفاوت شما فقط در صدای است.

این وضعیت همیشه اتفاق می افتد. رتبه بندی در رتبه بندی رتبه بندی در رتبه بندی رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه بندی در رتبه

آمار به شما ابزاری می دهد تا سیگنال و صدا را تشخیص دهد. به شما می گوید که چه زمانی تفاوت واقعی است، شما باید چقدر درک کنید و چه مقدار داده ای قبل از اعتماد به یک نتیجه نیاز دارید. هر خط لوله ML، هر مدل مقایسه، هر آزمایش نیاز به آمار دارد.

## 概念
### آمار توصیف: 总结你的数据

قبل از اینکه چیزی را بسازید، باید بدانید که داده ها چگونه هستند. آمار توصیفاتی یک مجموعه داده را به تعداد کمی که شکل آن را درک می کند، محدود می کند.

**Measures of central tendency**جواب دادن وسط در کجا؟

```
Mean:   所有值之和 / 数量
        mu = (1/n) * sum(x_i)

Median: 排序后的中间值
        对 outliers 稳健。如果你有 [1, 2, 3, 4, 1000]，mean 是 202，
        但 median 是 3。

Mode:   出现最频繁的值
        对 categorical data 有用。对 continuous data，通常信息量很低。
```

متوسط هم نقطه توازن است. متوسط هم نقطه وسط است.$\text{mean} \gg \text{median}$(به خاطر انحراف راست اربابین)$\text{mean} \ll \text{median}$(بعد از نمونه ساده باعث انحراف سمت چپ می شود)

**Measures of spread**جواب دادن اطلاعات وجود داره؟

```
Variance:   相对 mean 的平均平方偏差
            sigma^2 = (1/n) * sum((x_i - mu)^2)

Standard deviation:  variance 的平方根
                     sigma = sqrt(sigma^2)
                     与数据单位相同，因此更容易解释。

Range:      max - min
            对 outliers 敏感。单独使用几乎从来没什么用。

IQR:        Q3 - Q1 (interquartile range)
            数据中间 50% 的范围。
            对 outliers 稳健。用于 box plots 和 outlier detection。
```

**Percentiles**بگذارید اعداد را به 100 个相等部分分分.第 25 درصد Q1) نشان می دهد که 25 درصد از ارزش کمتر از این نقطه است.

```
用于 latency monitoring:
  P50 = median latency        （典型用户体验）
  P95 = 95th percentile       （较差但不是最坏情况）
  P99 = 99th percentile       （tail latency，通常是 median 的 10 倍）
```

در ML، شما به پرسنتیل ها توجه می کنید، برای استفاده از توزیع اطمینان تاخیر و پیش بینی، و همچنین درک توزیع خطا. یک خطا متوسط بسیار کم اما P99 اشتباه بسیار بد است.

**Sample vs population statistics.**از نمونه  محاسبه تفاوت 时,用 $(n-1)$نه$n$作为除数──这是贝塞尔的修正──它补偿了样本的意思 不是真实人口的意思 这一事实──如果分母是$n$،تو ميخواي به طور سیستماتیک تفاوت واقعي را کمي کني$(n-1)$، تخمینش غیر جانبداره

```math
\begin{aligned}
\text{总体方差：} \quad \sigma^2 &= \frac{1}{N} \sum (x_i - \mu)^2 \\
\text{样本方差：} \quad s^2 &= \frac{1}{n-1} \sum (x_i - \bar{x})^2
\end{aligned}
```

实践中: اگر $n$ خیلی بزرگ٬ هزاران نمونه، تفاوت ها را می توان نادیده گرفت٬ اگر$n$خیلی خیلی مهمه

### ارتباط: 变量 چگونه با هم تغییر می کند

ارتباط: اندازه گیری شدت و جهت رابطه جنسی بین دو متغیر

**Pearson correlation coefficient**衡量线性关联:

```
r = sum((x_i - x_bar)(y_i - y_bar)) / (n * s_x * s_y)

r = +1:  完美正线性关系
r = -1:  完美负线性关系
r =  0:  无线性关系（但可能存在非线性关系！）

Range: [-1, 1]
```

پیرسون فرض کرد که رابطه ای خطی است و دو متغیر تقریباً با توزیع طبیعی مطابقت دارند.$r$از 0.1 تا 0.9...

**Spearman rank correlation**衡量单调关联:

```
1. 将每个值替换为其 rank（1, 2, 3, ...）
2. 在 ranks 上计算 Pearson correlation

Spearman 能捕捉任意单调关系，而不只是线性关系。
如果 y = x^3，Pearson 给出 r < 1，但 Spearman 给出 rho = 1。
```

**何时使用哪一个：**

```
Pearson:    两个变量都是 continuous 且大致 normal。
            你特别关心线性关系。
            没有极端 outliers。

Spearman:   Ordinal data（rankings、ratings）。
            数据不服从 normal distribution。
            你怀疑存在单调但非线性的关系。
            存在 outliers。
```

**黄金法则：**ارتباط به علت وجو نیست. فروش یخ و غرق شدن در آب مرتبط است، زیرا هر دو در تابستان افزایش می یابد. دقت مدل و تعداد پارامترها مرتبط است، اما افزایش پارامترها به طور خودکار افزایش دقیق نمی کند.

### ماتریکس کوویاریانس

 تفاوت بین دو متغیر  اندازه گیری چگونگی تغییر آنها:

```
Cov(X, Y) = (1/n) * sum((x_i - x_bar)(y_i - y_bar))

Cov(X, Y) > 0:  X 和 Y 倾向于一起增加
Cov(X, Y) < 0:  当 X 增加时，Y 倾向于减少
Cov(X, Y) = 0:  无线性共同变化
```

برای$d$ویژگی ها، ماتریس کوویاریانس$C$یه نفر$d \times d$ماتریکس، یکی از آنها$C[i][j] = \mathop{\mathrm{Cov}}(\text{feature}_i, \text{feature}_j)$◊对角线项 $C[i][i]$این تفاوت هر ویژگی است.

```
C = | Var(x1)      Cov(x1,x2)  Cov(x1,x3) |
    | Cov(x2,x1)  Var(x2)      Cov(x2,x3) |
    | Cov(x3,x1)  Cov(x3,x2)  Var(x3)     |

Properties:
  - Symmetric: C[i][j] = C[j][i]
  - Positive semi-definite: all eigenvalues >= 0
  - Diagonal = variances
  - Off-diagonal = covariances
```

**与 PCA 的联系。**PCA برای ماتریس کوویاریانس ساخت ترکیب خاص خود است. خودکشان ها اجزای اصلی هستند. ارزش های خودکشان به شما می گویند که هر اجزای مختلف چقدر تفاوت را در اختیار گرفته اند. این دقیقاً محتوای درس 10 است. اما اکنون می توانید ببینید که چرا ماتریس کوویاریانس برای اشیاء قابل تجزیه مناسب است.

**与 correlation 的联系。**ماتریس ارتباط یک ماتریس همبستگی متغیر استاندارد است ((هر متغیر با انحراف استاندارد خود جدا می شود)$[-1, 1]$

### آزمایش فرضیه

آزمایش فرضیه یک چارچوبی برای تصمیم گیری در بی ثباتی است. شما از یک موضوع شروع می کنید، داده ها را جمع آوری می کنید و سپس قضاوت می کنید که آیا داده ها با این موضوع مطابقت دارند.

**设置：**

```
Null hypothesis (H0):        默认假设，通常是“无效应”
Alternative hypothesis (H1): 你试图证明的内容

Example:
  H0: Model A 和 Model B 具有相同 accuracy
  H1: Model B 的 accuracy 高于 Model A
```

**p-value**احتمالات داده های بسیار زیادی مانند داده های مشاهده شده در H0 به طور واقعی است.

```
p-value = P(data this extreme | H0 is true)

If p-value < alpha（通常是 0.05）:
    Reject H0。结果是“statistically significant”。
If p-value >= alpha:
    Fail to reject H0。你没有足够证据。
    这并不意味着 H0 为真。
```

**Confidence intervals**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             

```
mean 的 95% confidence interval:
    x_bar +/- z * (s / sqrt(n))

where z = 1.96 for 95% confidence

解释：如果你重复这个实验很多次，计算得到的 intervals 中有 95%
会包含 true mean。它并不意味着 true mean 有 95% 的概率落在这个
具体 interval 中。
```

فاصله ی وسیع به شما می گوید دقت. فاصله ی وسیع به معنای ارتفاع نامشخص است. فاصله ی تنگ به معنای تخمین شما بسیار دقیق است. اما اگر داده ها منحرف باشند، قطعاً درست نیستند.

### آزمون t

آزمون مقایسه با روش ها

**One-sample t-test:**آیا متوسط جمعیت از یک فرضیه متفاوت است؟

```math
\begin{aligned}
t &= \frac{\bar{x} - \mu_0}{s / \sqrt{n}} \\[4pt]
\text{自由度} &= n - 1
\end{aligned}
```

**Two-sample t-test (independent):**两组 گروه معنی یابی یا فرق دارد؟

```
t = (x_bar_1 - x_bar_2) / sqrt(s1^2/n1 + s2^2/n2)

这是 Welch's t-test，它不假设 equal variances。
除非你有特定理由假设 equal variances，否则始终使用 Welch's。
```

**Paired t-test:**وقتی اندازه گیری ها 成对出现时(同一个模型在相同数据中分开上评估):

```
对每一对计算 d_i = x_i - y_i
然后在 d_i values 上针对 mu_0 = 0 运行 one-sample t-test
```

در ML، آزمون جفت t بسیار رایج است: شما در 10 گلد کراس اعتبار یکسان، دو مدل را اجرا می کنید و امتیاز آنها را با یکدیگر مقایسه می کنید.

### آزمون چِ مربع

آزمایش چِ- مربع  بررسی فرکانس های مشاهده شده یا نه مطابق با فرکانس های انتظار می رود٬٬ برای داده های دسته بندی٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

```
chi^2 = sum((observed - expected)^2 / expected)

Example: language model 的 output distribution 是否匹配
各类别上的 training distribution？

Category    Observed   Expected
Positive       120        100
Negative        80        100
chi^2 = (120-100)^2/100 + (80-100)^2/100 = 4 + 4 = 8

在 1 degree of freedom 下，chi^2 = 8 给出 p < 0.005。
差异是 significant。
```

### آزمایش A/B برای مدل های ML

آزمایش A/B در ML با آزمایش A/B وب متفاوت است.

```
1. Same test set:    两个模型必须在完全相同的数据上评估。
                     不同 test sets 会让比较失去意义。

2. Multiple metrics: Accuracy alone is not enough. You need precision,
                     recall, F1, latency, and fairness metrics.

3. Variance:         使用 cross-validation 或 bootstrap 来估计
                     每个 metric 的 variance，而不只是 point estimates。

4. Data leakage:     如果 test set 在 model selection 期间被使用过，
                     你的比较就是 biased。留出最终 test set。
```

**流程：**

```
1. 定义你的 metric 和 significance level（alpha = 0.05）
2. 在相同的 k-fold cross-validation splits 上运行两个模型
3. 收集 paired scores: [(a1, b1), (a2, b2), ..., (ak, bk)]
4. 计算 differences: d_i = b_i - a_i
5. 在 differences 上运行 paired t-test
6. 检查：mean difference 是否显著不同于 0？
7. 为 mean difference 计算 confidence interval
8. 计算 effect size（Cohen's d）来判断 practical significance
```

### اهمیت آماری در مقابل اهمیت عملی

یک نتیجه می تواند از نظر آماری قابل توجه باشد، اما در عمل هیچ معنی ندارد.

```
Example:
  Model A accuracy: 0.9234
  Model B accuracy: 0.9237
  n = 1,000,000 test samples
  p-value = 0.001

Statistically significant? 是。
Practically significant? 0.03% 的提升不值得
部署新模型所需的 engineering cost。
```

**Effect size**تفاوت اندازه گیری بسیار زیاد است و مستقل از اندازه نمونه است:

```math
\begin{aligned}
\text{Cohen's } d &= \frac{\text{mean}_1 - \text{mean}_2}{\text{pooled\_std}} \\[4pt]
d &= 0.2: \quad \text{小效应} \\
d &= 0.5: \quad \text{中等效应} \\
d &= 0.8: \quad \text{大效应}
\end{aligned}
```

始终同时报告 p- value 和 تاثیر اندازه. p- value 告诉你差异是否真实.

### مشکل مقایسه چندگانه

وقتي که فرضيه هاي زيادي رو امتحان مي کني، بعضي از آنها به خاطر تصادف مهم ميشه.$\alpha = 0.05$20 مورد حتی بدون هیچ تاثیر واقعی، انتظار می رود 1 مثبت نادرست ظاهر شود.

```
P(at least one false positive) = 1 - (1 - alpha)^m

m = 20 tests, alpha = 0.05:
P(false positive) = 1 - 0.95^20 = 0.64

你有 64% 的概率至少得到一个 false positive。
```

**Bonferroni correction:**.$\alpha$از جمله آزمایشات

```
Adjusted alpha = alpha / m = 0.05 / 20 = 0.0025

只有当 p-value < 0.0025 时才 reject H0。
保守但简单。在 tests 独立时有效。
```

در ML، وقتی شما از طریق چندین متریک مقایسه کنید، بسیاری از پیکربندی های هیپرامیتر را آزمایش کنید یا در چندین مجموعه داده ها را ارزیابی کنید، این نکته بسیار مهم است.

### روش های بوتر استرپ

بوتر استریپینگ 通过 انجام نمونه گیری مجدد داده ها برای تخمین توزیع نمونه گیری یک آمار است.

**算法：**

```
1. 你有 n 个 data points
2. 有放回地抽取 n 个 samples（有些点出现多次，
   有些完全不出现）
3. 在这个 bootstrap sample 上计算你的 statistic
4. 重复 B 次（通常 B = 1000 到 10000）
5. bootstrap statistics 的分布近似于
   sampling distribution
```

**Bootstrap confidence interval (percentile method):**

```
对 B 个 bootstrap statistics 排序
95% CI = [2.5th percentile, 97.5th percentile]
```

**为什么 bootstrap 对 ML 很重要：**

```
- Test set accuracy 是 point estimate。Bootstrap 给你
  confidence intervals。
- 你不能假设 metric distributions 是 normal（尤其是
  AUC、F1、precision at k）。
- Bootstrap 适用于任意 statistic：median、两个 means 的 ratio、
  两个模型之间的 AUC difference。
- 不需要 closed-form formula。
```

**用于模型比较的 Bootstrap：**

```
1. 你有 Model A 和 Model B 在同一个 test set 上的 predictions
2. 对每次 bootstrap iteration:
   a. 有放回地 resample test indices
   b. 在 resampled set 上计算 metric_A 和 metric_B
   c. 存储 diff = metric_B - metric_A
3. difference 的 95% CI:
   [diffs 的 2.5th percentile, diffs 的 97.5th percentile]
4. 如果 CI 不包含 0，则差异 significant
```

این بهتر از تست ت جفت است، چون این فرضیه توزیع نمی کند.

### آزمایشات پارامتراتیک در مقابل آزمایشات غیر پارامتراتیک

**Parametric tests**假设特定分布 (معمولاً معمول است):

```
t-test:         假设数据 normal distributed（或由于 CLT 而 n 很大）
ANOVA:          假设 normality 和 equal variances
Pearson r:      假设 bivariate normality
```

**Non-parametric tests**غیر انجام فرضی:

```
Mann-Whitney U:     比较两组（替代 independent t-test）
Wilcoxon signed-rank: 比较 paired data（替代 paired t-test）
Spearman rho:       ranks 上的 correlation（替代 Pearson）
Kruskal-Wallis:     比较多个 groups（替代 ANOVA）
```

**何时使用 non-parametric：**

```
- sample size 很小（n < 30）且数据明显 non-normal
- Ordinal data（ratings、rankings）
- 无法移除的 heavy outliers
- Skewed distributions
```

**何时使用 parametric：**

```
- sample size 很大（CLT 使 test statistic 近似 normal）
- 数据大致 symmetric 且没有极端 outliers
- 更高 statistical power（更擅长检测真实差异）
```

در تجربیات ML، معمولاً فقط خیلی کوچک هستید.$n$(5 یا 10 فولدهای اعتبارسنجی متقاطع) ، بنابراین مانند Wilcoxon امضا درجه بندی، این نوع تست های غیر پارامترکی 往往比 t-test 更合适──

### نظریه محدودی مرکزی: تاثیر واقعی

CLT نشان می دهد، همراه با$n$增大,نموذج معنی 的分布会接近分布 عادی,هر چه طبقه پایین توزیع جمعیت است.

```
If X_1, X_2, ..., X_n are iid with mean mu and variance sigma^2:

    X_bar ~ Normal(mu, sigma^2 / n)    as n -> infinity

在大多数情况下 n >= 30 即可工作。
对于高度 skewed distributions，你可能需要 n >= 100。
```

**为什么这对 ML 很重要：**

```
1. 为 aggregated metrics 上的 confidence intervals 和 t-tests 提供依据
2. 解释了为什么对 cross-validation folds 取平均会给出稳定估计，
   即使单个 folds 差异很大
3. Mini-batch Gradient Descent 有效，是因为一个 batch 上的平均 Gradient
   近似 true Gradient（CLT 在发挥作用）
4. Ensemble methods: 对多个模型的 predictions 取平均，
   比任何单个模型都更稳定
```

**CLT 不能做什么：**

```
- 不会让你的数据变 normal。它让 samples 的 MEAN 变 normal。
- 不适用于具有 infinite variance 的 heavy-tailed distributions
  （Cauchy distribution）。
- 不适用于 dependent data（没有修正的 time series）。
```

### ML 论文中常见的统计错误

1. **在 training set 上测试。**تضمین بیش از حد مناسب بودن٬ همیشه داده های مورد نظر را در طول تمرین مشاهده نمی کند٬

2. **没有 confidence intervals。**فقط یک گزارش دقیق و عدد بدون توضیح عدم قطعیت، نتیجه را غیر قابل تکرار و غیر قابل اثبات می کند.

3. **忽略 multiple comparisons。**测试 50 تدوین و در صورت عدم اصلاح بهترین را گزارش کنید، نرخ مثبت دروغین را افزایش می دهد.

4. **混淆 statistical 和 practical significance。**دقت 0.01٪ 提升 p- ارزش = 0.001 并没有意义──

5. **在 imbalanced data 上使用 accuracy。**یک مجموعه داده 99٪ کلاس منفی بالا به 99٪ دقت، به معنی مدل چیزی که نه آموخته شده است.

6. **Cherry-picking metrics。**فقط گزارش نماد شما را برنده میترکها.

7. **在 train/test splits 之间泄露信息。**در تقسیم  قبل از انجام عادی سازی، یا با استفاده از آینده داده پیش بینی گذشته

8. **小 test sets 且没有 variance estimates。**در 100 نمونه بالا ارزیابی و ادعا کرد که 2 درصد افزایش وجود دارد، این صدا، نه سیگنال است.

9. **在数据不独立时假设 independence。**تصاویر پزشکی از یک بیمار از چندین جمله از یک سند است.

10. **P-hacking。**سعی کن امتحانات مختلف و زیر مجموعه ها و یا معیارهای حذف تا وقتی که بدست بیای$p < 0.05$ نتیجه ی این کار فقط یک اثر در فرآیند جستجو است

## ساخت آن


```figure
f3-bootstrap-resample
```

شما به این نتیجه خواهید رسید:

1. **从零实现 descriptive statistics**(متوسط، متوسط، حالت، انحراف استاندارد، درصد، IQR)
2. **Correlation functions**(پیرسون و اسپیرمن و همچنین ماتریس همتای)
3. **Hypothesis tests**(تخت یک نمونه t-test 2, نمونه t-test, چِ- مربع)
4. **Bootstrap confidence intervals**(برای آمار ارادی مناسب، نیازی به فرض نیست)
5. **A/B test simulator**(تولید داده٬ آزمون٬ بررسی نوع I و نوع II خطا)
6. **Statistical vs practical significance demo**(نمایشگاه بزرگ$n$چطور همه چیز رو مهم تر کنم؟

همه از صفر انجام شده، فقط استفاده شده`math`و`random`。不使用 numpy,不使用 scipy。

## 关键术语
| Term | Definition |
|---|---|
| Mean | values 之和除以 count。对 outliers 敏感。 |
| Median | 排序后数据的中间值。对 outliers 稳健。 |
| Standard deviation | variance 的平方根。以原始单位衡量 spread。 |
| Percentile | 给定百分比的数据低于该值。 |
| IQR | Interquartile range。Q3 减 Q1。中间 50% 的 spread。 |
| Pearson correlation | 衡量两个变量之间的线性关联。Range $[-1, 1]$。 |
| Spearman correlation | 使用 ranks 衡量单调关联。 |
| Covariance matrix | 所有 features 两两 covariances 组成的 Matrix。 |
| Null hypothesis | 默认假设，即无效应或无差异。 |
| p-value | 在 null hypothesis 为真时，出现如此极端数据的概率。 |
| Confidence interval | 在给定 confidence level 下，参数的一组 plausible values。 |
| t-test | 检验 means 是否显著不同。使用 t-distribution。 |
| Chi-squared test | 检验 observed frequencies 是否不同于 expected frequencies。 |
| Effect size | 差异的大小，独立于 sample size。Cohen's d 很常见。 |
| Bonferroni correction | 将 significance threshold 除以 tests 数量，以控制 false positives。 |
| Bootstrap | 有放回 resampling，用于估计 sampling distributions。 |
| Type I error | False positive。当 H0 为真时 reject H0。 |
| Type II error | False negative。当 H0 为假时 fail to reject H0。 |
| Statistical power | 正确 reject false H0 的概率。Power = 1 减 Type II error rate。 |
| Central limit theorem | 随着 sample size 增大，sample means 收敛到 normal distribution。 |
| Parametric test | 假设数据服从特定分布（通常是 normal）。 |
| Non-parametric test | 不做分布假设。基于 ranks 或 signs 工作。 |
