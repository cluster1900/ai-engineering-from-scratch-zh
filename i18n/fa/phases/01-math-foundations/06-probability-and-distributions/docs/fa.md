# 概率 و توزیع

> احتمال استفاده از هوش مصنوعی برای بیان زبان عدم قطعیت است.

**Type:** 学习
**Language:**پیتون
**Prerequisites:** Phase 1, Lessons 01-04
**Time:** ~75 分钟

## هدف یادگیری

- از صفر تحقق برنولی٬قطعی٬پیسون٬وحدانه و توزیع عادی PMF و PDF
-  محاسبه ارزش انتظار می رود٬ تغییرات،并 با استفاده از تئورم محدودیت مرکزی  توضیح اینکه چرا گوسین 如此常见
- استفاده از عدد ارزش استقرار تکنیک( کاهش حداکثر logit) ساخت نرم حداکثر و log-softmax  تابع
- از logits  محاسبه از دست دادن آنترپی متقابل،并将其与负 log-احتمال 联系起来

## 问题

یک طبقه بندی کننده 输出 `[0.03, 0.91, 0.06]`◊ یک مدل زبان از ۵۰ هزار 个候选词中选择下一个词―― یک مدل انتشار 通过从学习到的分布 中采样生成图像―― اینها احتمالات در发挥作用――

هر پیش بینی که یک مدل انجام می دهد توزیع احتمالی است. هر عملکرد از دست دادن در اندازه گیری فاصله بین توزیع پیش بینی و توزیع واقعی است. هر مرحله تمرین، تنظیمات را تنظیم می کند، اجازه می دهد که یک توزیع به نظر برسد مانند توزیع دیگری. بدون احتمال، شما نمی توانید هر مقاله ML را بخوانید، نمی توانید هیچ مدل را خراب کنید، و نمی توانید بفهمید چرا تمرین از دست دادن به NaN تبدیل می شود.

## 概念

### رویدادها٬مناطق نمونه و احتمال

فضای نمونه$S$همۀ تمام نتایج ممکن است. اتفاقات یک مجموعه از فضاهای نمونه است. احتمال وقوع اتفاقات به تعداد بین 0 تا 1 است.

```
Coin flip:
  S = {H, T}
  P(H) = 0.5,  P(T) = 0.5

Single die roll:
  S = {1, 2, 3, 4, 5, 6}
  P(even) = P({2, 4, 6}) = 3/6 = 0.5
```

سه روش تعریف کل سیستم احتمال:
1. برای هر اتفاقی$A$،$P(A) \ge 0$
2. $P(S) = 1$(هميشه اتفاقي ميفته)
3. وقتی$A$و$B$نمیتونه همزمان اتفاق بیفتد$P(A \text{ or } B) = P(A) + P(B)$

其他所有内容 ((نظریه بایز٬ انتظارات٬ توزیع ها) می تواند از این 3 قواعد ارائه شود٬

### احتمال مشروط و استقلال

$P(A \mid B)$نشان دادن در $B$به شرایطی که اتفاق افتاده$A$احتمال وقوع

```
P(A|B) = P(A and B) / P(B)

Example: deck of cards
  P(King | Face card) = P(King and Face card) / P(Face card)
                      = (4/52) / (12/52)
                      = 4/12 = 1/3
```

وقتی میدونیم که یک رویداد نسبت به یک رویداد دیگر هیچ اطلاعاتی برای افزایش وجود ندارد، این دو رویداد مستقل هستند:

```math
\begin{aligned}
\text{相互独立：} \quad & P(A \mid B) = P(A) \\
\text{等价于：} \quad & P(A \text{ and } B) = P(A) \cdot P(B)
\end{aligned}
```

抛硬币是独立的──不放回抽牌则不是──

### عملکردهای احتمالی جرم و عملکردهای احتمالی تراکم

离散随机变量 有概率质量函数 (PMF)                                                                                                                                                                                                                                                      

```
PMF: P(X = k)

Fair die:
  P(X = 1) = 1/6
  P(X = 2) = 1/6
  ...
  P(X = 6) = 1/6

  Sum of all probabilities = 1
```

连续随机变量 有概率密度函数 (PDF) ⋅ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬      ٬                         

```
PDF: f(x)

P(a <= X <= b) = integral of f(x) from a to b

f(x) can be greater than 1 (density, not probability)
integral from -inf to +inf of f(x) dx = 1
```

این تفاوت در ML بسیار مهم است. طبقه بندی 输出是 PMF (PDF) 离散选择)  VAE خالی های پنهان استفاده کنید PDF (连续) 

### 常见 توزیع

**Bernoulli：**یک آزمایش، دو نتیجه.

```math
\begin{aligned}
P(X = 1) &= p \\
P(X = 0) &= 1 - p \\
\text{均值} = p, &\quad \text{方差} = p(1-p)
\end{aligned}
```

**Categorical：**یک آزمایش$k$个 نتایج。用于建模 طبقه بندی چند طبقه بندی(softmax 输出)。

```math
\begin{aligned}
& P(X = i) = p_i, \quad \text{其中 } \textstyle\sum_i p_i = 1 \\
& \text{示例：} P(\text{cat}) = 0.7, \quad P(\text{dog}) = 0.2, \quad P(\text{bird}) = 0.1
\end{aligned}
```

**Uniform：**تمام نتایج 等概率― برای استفاده از هر زمان آغاز

```math
\begin{aligned}
\text{离散：} \quad & P(X = k) = 1/n \text{ for } k \in \lbrace 1, \ldots, n \rbrace \\
\text{连续：} \quad & f(x) = 1/(b-a) \text{ for } x \in [a, b]
\end{aligned}
```

**Normal（Gaussian）：**钟形曲线──由 معنی$\mu$) و تفاوت$\sigma^2$) پارامتر شدن

```
f(x) = (1 / sqrt(2*pi*sigma^2)) * exp(-(x - mu)^2 / (2*sigma^2))

Standard normal: mu = 0, sigma = 1
  68% of data within 1 sigma
  95% within 2 sigma
  99.7% within 3 sigma
```

**Poisson：** شمارش حوادث نادر در مناطق ثابت  استفاده می شود برای ساخت و ساز

```math
\begin{aligned}
P(X = k) &= \frac{\lambda^k e^{-\lambda}}{k!} \\
\text{均值} = \lambda, &\quad \text{方差} = \lambda
\end{aligned}
```

### ارزش انتظار شده و تفاوت

ارزش انتظار می رود، متوسط افزایش ارزش نتیجه است.

```math
\begin{aligned}
\text{离散：} \quad & \mathbb{E}[X] = \sum_i x_i \, P(X = x_i) \\
\text{连续：} \quad & \mathbb{E}[X] = \int x \, f(x) \, dx
\end{aligned}
```

تنوع در اندازه گیری میزان انتشار در اطراف متوسط

```math
\begin{aligned}
\mathrm{Var}(X) &= \mathbb{E}[(X - \mathbb{E}[X])^2] = \mathbb{E}[X^2] - (\mathbb{E}[X])^2 \\
\text{标准差} &= \sqrt{\mathrm{Var}(X)}
\end{aligned}
```

در ML، ارزش انتظار می رود به شکل تابع Loss ظاهر می شود.

### توزیع مشترک و مرزی

توزیع مشترک $P(X, Y)$در عین حال دو متغیر تصادفی را توصیف کنید.

نمونه ی PMF مشترک$X$= آب و هوا$Y$= چتر:

| | $Y=0$（不带伞） | $Y=1$（带伞） | Marginal $P(X)$ |
|---|---|---|---|
| $X=0$（晴天） | 0.40 | 0.10 | $P(X=0) = 0.50$ |
| $X=1$（下雨） | 0.05 | 0.45 | $P(X=1) = 0.50$ |
| **Marginal $P(Y)$** | $P(Y=0) = 0.45$ | $P(Y=1) = 0.55$ | 1.00 |

توزیع حاشیه ای می تواند تغییر دیگری را پیدا کند و از بین ببرد:

```math
P(X = x) = \sum_{y} P(X = x, Y = y)
```

در جدول بالا، همایش و همایش ها حاشیه ای هستند.

### چرا توزیع عادی به وجود می آید

نظریه محدودی مرکزی: متوسط ارزش بسیاری از متغیرهای تصادفی مستقل از توزیع مشابه، در مرکز بندی و بر اساس$\sqrt{n}$بعد از انقباض، به توزیع عادی نزدیک می شود، هر چه شکل اولیه باشد، تا زمانی که تفاوت آن محدود باشد.

```
Roll 1 die:  uniform distribution (flat)
Average of 2 dice:  triangular (peaked)
Average of 30 dice: nearly perfect bell curve

这适用于任何 variance 有限的起始 distribution。
```

و اينم دليلش:
- 测量误差近似 مطابق با توزیع عادی (((许多小的独立来源)
- قدرت شبکه عصبی با استفاده از توزیع های عادی
- در میان SGD ها، صدای درجه بندي تقریباً مطابق با توزیع طبیعی است.
- در شرایط محدودی متوسط و تفاوت، توزیع عادی بیشترین توزیع است

### احتمالات ثبت

احتمال اولیه باعث ایجاد مشکلات ارقام می شود. احتمال بسیار کوچک به سرعت به صفر می رسد.

```math
\begin{aligned}
P(\text{sentence}) &= P(\text{word}_1) \cdot P(\text{word}_2) \cdot \ldots \cdot P(\text{word}_n) \\
&= 0.01 \cdot 0.003 \cdot 0.02 \cdot \ldots \\
&\to 0.0 \quad \text{（在约 } \sim 30 \text{ 项后下溢）}
\end{aligned}
```

احتمالات ثبت شده می تواند این مشکل را حل کند.

```math
\begin{aligned}
\log P(\text{sentence}) &= \log P(\text{word}_1) + \log P(\text{word}_2) + \ldots + \log P(\text{word}_n) \\
&= -4.6 + -5.8 + -3.9 + \ldots \\
&\to \text{有限数值（不会下溢）}
\end{aligned}
```

قوانین:
- $\log(a \cdot b) = \log(a) + \log(b)$
- احتمالات ثبت 总是 $\le 0$(چون $0 < P \le 1$)
- 越负 = 越不可能
- از دست دادن کراس انترپی درست است

### Softmax  به عنوان توزیع احتمال

شبکه عصبی 输出原始分数(لۆژی ها) ――Softmax آنها را به توزیع احتمالی موثر تبدیل خواهد کرد―

```
softmax(z_i) = exp(z_i) / sum(exp(z_j) for all j)

Properties:
  - All outputs are in (0, 1)
  - All outputs sum to 1
  - Preserves relative ordering of inputs
  - exp() amplifies differences between logits
```

نرمترین 技巧: در تعارض  قبل از کاهش حداکثر منطق، به منظور جلوگیری از بیش از حد

```
z = [100, 101, 102]
exp(102) = overflow

z_shifted = z - max(z) = [-2, -1, 0]
exp(0) = 1  (safe)

Same result, no overflow.
```

Log-softmax می تواند نرم و نرم را با log ترکیب کند تا ثبات ارقام را بدست آورد.

### نمونه گیری

نمونه گیری 指 از یک توزیع 中抽取随机值──在 ML 中:
- از دست دادن به هر زمان که میخواستم از سلول های عصبی استفاده کنم
- افزایش داده ها 会采样随机变化
- مدل های زبان 会从预测分布中采样下一个标志
- مدل های انتشار 会采样噪音并逐步指责

از توزیع های ارادی 中采样 نیاز به نمونه گیری تغییر برعکس  نمونه گیری رد یا ترمیم ترامیتر کردن


```figure
gaussian-pdf
```

## ساختش

### مرحله 1:概率 پایه

```python
import math
import random

def factorial(n):
    result = 1
    for i in range(2, n + 1):
        result *= i
    return result

def combinations(n, k):
    return factorial(n) // (factorial(k) * factorial(n - k))

def conditional_probability(p_a_and_b, p_b):
    return p_a_and_b / p_b

p_king_given_face = conditional_probability(4/52, 12/52)
print(f"P(King | Face card) = {p_king_given_face:.4f}")
```

### 步骤 2: از صفر پیاده سازی PMF و PDF

```python
def bernoulli_pmf(k, p):
    return p if k == 1 else (1 - p)

def categorical_pmf(k, probs):
    return probs[k]

def poisson_pmf(k, lam):
    return (lam ** k) * math.exp(-lam) / factorial(k)

def uniform_pdf(x, a, b):
    if a <= x <= b:
        return 1.0 / (b - a)
    return 0.0

def normal_pdf(x, mu, sigma):
    coeff = 1.0 / (sigma * math.sqrt(2 * math.pi))
    exponent = -0.5 * ((x - mu) / sigma) ** 2
    return coeff * math.exp(exponent)
```

### 步骤 3: ارزش انتظار می رود و تفاوت

```python
def expected_value(values, probabilities):
    return sum(v * p for v, p in zip(values, probabilities))

def variance(values, probabilities):
    mu = expected_value(values, probabilities)
    return sum(p * (v - mu) ** 2 for v, p in zip(values, probabilities))

die_values = [1, 2, 3, 4, 5, 6]
die_probs = [1/6] * 6
mu = expected_value(die_values, die_probs)
var = variance(die_values, die_probs)
print(f"Die: E[X] = {mu:.4f}, Var(X) = {var:.4f}, SD = {var**0.5:.4f}")
```

### مرحله 4: از توزیع ها

```python
def sample_bernoulli(p, n=1):
    return [1 if random.random() < p else 0 for _ in range(n)]

def sample_categorical(probs, n=1):
    cumulative = []
    total = 0
    for p in probs:
        total += p
        cumulative.append(total)
    samples = []
    for _ in range(n):
        r = random.random()
        for i, c in enumerate(cumulative):
            if r <= c:
                samples.append(i)
                break
    return samples

def sample_normal_box_muller(mu, sigma, n=1):
    samples = []
    for _ in range(n):
        u1 = random.random()
        u2 = random.random()
        z = math.sqrt(-2 * math.log(u1)) * math.cos(2 * math.pi * u2)
        samples.append(mu + sigma * z)
    return samples
```

### 步骤 5: نرمترین و احتمالات ثبت

```python
def softmax(logits):
    max_logit = max(logits)
    shifted = [z - max_logit for z in logits]
    exps = [math.exp(z) for z in shifted]
    total = sum(exps)
    return [e / total for e in exps]

def log_softmax(logits):
    max_logit = max(logits)
    shifted = [z - max_logit for z in logits]
    log_sum_exp = max_logit + math.log(sum(math.exp(z) for z in shifted))
    return [z - log_sum_exp for z in logits]

def cross_entropy_loss(logits, target_index):
    log_probs = log_softmax(logits)
    return -log_probs[target_index]
```

### 步骤 6: تئورم محدودیت مرکزی

```python
def demonstrate_clt(dist_fn, n_samples, n_averages):
    averages = []
    for _ in range(n_averages):
        samples = [dist_fn() for _ in range(n_samples)]
        averages.append(sum(samples) / len(samples))
    return averages
```

### مرحله 7: قابل مشاهده

```python
import matplotlib.pyplot as plt

xs = [mu + sigma * (i - 500) / 100 for i in range(1001)]
ys = [normal_pdf(x, mu, sigma) for x, mu, sigma in ...]
plt.plot(xs, ys)
```

包含 تمام قابل مشاهده شدن کامل در واقع واقع`code/probability.py`

## استفاده کن

با استفاده از NumPy و SciPy، همه چیز فوق می تواند به طور کامل انجام شود:

```python
import numpy as np
from scipy import stats

normal = stats.norm(loc=0, scale=1)
samples = normal.rvs(size=10000)
print(f"Mean: {np.mean(samples):.4f}, Std: {np.std(samples):.4f}")
print(f"P(X < 1.96) = {normal.cdf(1.96):.4f}")

logits = np.array([2.0, 1.0, 0.1])
from scipy.special import softmax, log_softmax
probs = softmax(logits)
log_probs = log_softmax(logits)
print(f"Softmax: {probs}")
print(f"Log-softmax: {log_probs}")
```

تو از صفر اين محتوا رو ساختي. حالا تو ميدوني که کتابخانه رو به چه کاري مي تونيم بکار ببريم.

## تمرین

1. برای توزیع نمایی 实现 نمونه گیری تبدیل معکوس ٬ از طریق نمونه گیری ٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

2. برای دو تا دارای تعصب، یک توزیع مشترک را ایجاد کنید، و از توزیع های مرزی محاسبه کنید و بررسی کنید که آیا این دو تقسیم مستقل هستند.

3. 计算 یک طبقه بندی کننده 5 طبقه بندی از دست دادن انترپی متقابل: آن را خارج کنید logits `[2.0, 0.5, -1.0, 3.0, 0.1]`، شاخص درست کلاس 3... بعد از استفاده از PyTorch`nn.CrossEntropyLoss`پاسخ شما رو تایید کنيد

4.  نوشتن یک تابع، دریافت یک مجموعه از احتمالات ثبت، بازگشت به محتمل ترین ترتیب٬ احتمالات ثبت کل، و همچنین احتمال اولیه قیمت٬ با استفاده از یک جمله 50 کلمه، آزمایش آن، احتمال هر کلمه 0.01٬

### 提示

**练习 1。**از میانگین توزیع`u`، برگرد$-\ln(1 - u) / \lambda$◊ بررسی اینکه آیا متوسط نمونه نزدیک است$1/\lambda$آیا این موضوع در هر منطقه مورد توجه قرار گرفته است؟$\lambda e^{-\lambda x}$

**练习 2。**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             `joint_to_marginals`استفاده`check_independence`فقط هر یک برابر با ضرب دو احتمال کنار است، دو تا از یکدیگر مستقل هستند.

**练习 3。**برای logits  کاربرد`softmax`, دوباره به شاخص 3 ̊ احتمال گرفتن $-\ln$◊ نتیجه باید نزدیک به 0.421 باشد`nn.CrossEntropyLoss`به همان گروه و اهداف مربوطه نتایج داده شده همبستگی دارد.

**练习 4。**برای اضافه کردن احتمال عدد، نباید احتمال اصلی را ضرب کنید. احتمال 50 کلمه هر کدام 0.01 است، احتمال کل نسبت عدد باید 0.01 باشد.$50 \ln(0.01) \approx -230.26$,原始概率为$10^{-100}$

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Sample space | “所有可能性” | 实验中每个可能 outcome 构成的集合 $S$ |
| PMF | “概率函数” | 给出每个离散 outcome 精确概率的函数，所有概率之和为 1 |
| PDF | “概率曲线” | 用于连续变量的 density function。对某个区间积分即可得到概率 |
| Conditional probability | “给定某事的概率” | $P(A \mid B) = P(A \text{ and } B) / P(B)$。Bayesian thinking 和 Bayes' theorem 的基础 |
| Independence | “它们互不影响” | $P(A \text{ and } B) = P(A) \cdot P(B)$。知道一个 event 对另一个没有任何信息增益 |
| Expected value | “平均值” | 所有 outcomes 的概率加权和。Loss function 就是一个 expected value |
| Variance | “分散程度” | 相对 mean 的 squared deviation 的期望。High variance = 噪声大、不稳定的估计 |
| Normal distribution | “钟形曲线” | $f(x) = (1/\sqrt{2\pi\sigma^2}) \cdot \exp(-(x-\mu)^2/(2\sigma^2))$。由于 CLT 而无处不在 |
| Central Limit Theorem | “平均值会变成 normal” | 对任何 variance 有限的来源，许多 independent samples 的 mean 经中心化和缩放后都会收敛到 normal distribution |
| Joint distribution | “两个变量放在一起” | $P(X, Y)$ 描述 $X$ 和 $Y$ outcomes 每一种组合的概率 |
| Marginal distribution | “把另一个变量求和消去” | $P(X) = \sum_y P(X, Y)$。从 joint 中恢复单个变量的 distribution |
| Log probability | “概率的 log” | $\log P(x)$。把乘积变成求和，避免长序列中的数值下溢 |
| Softmax | “把分数变成概率” | $\text{softmax}(z_i) = \exp(z_i) / \sum_j \exp(z_j)$。将实值 logits 映射为有效的 probability distribution |
| Cross-entropy | “Loss function” | $-\sum p_{\text{true}} \cdot \log(p_{\text{predicted}})$。衡量两个 distributions 有多不同。越低越好 |
| Logits | “模型原始输出” | softmax 之前的未归一化分数。命名来自 logistic function |
| Sampling | “抽取随机值” | 按照 probability distribution 生成值。模型生成输出的方式 |

## 延伸阅读

- [3Blue1Brown: But what is the Central Limit Theorem?](https://www.youtube.com/watch?v=zeJD6dqJ5lo)- درباره اینکه چرا متوسط ارزش به طور معمول تبدیل می شود
- [Stanford CS229 Probability Review](https://cs229.stanford.edu/section/cs229-prob.pdf)- 覆盖本文及更多内容精炼参考
- [The Log-Sum-Exp Trick](https://gregorygundersen.com/blog/2020/02/09/log-sum-exp/)- چرا ثبات ارقام مهم است و چگونه آن را تحقق بخشید
