# روش های نمونه گیری

> نمونه گیری یک روش است برای کشف امکان فضایی.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 1, Lessons 06-07 (Probability, Bayes' Theorem)
**Time:** ~120 minutes

## هدف یادگیری
-  فقط با استفاده از اعداد تصادفی یکسانی، از صفر برای تحقق برعکس CDF 、 رد و اهمیت نمونه گیری
- برای مدل زبان نمره سازی دمای ,top-k 和 top-p ( هسته)
- توضیح ترفند بازتوسطه و اینکه چرا می تواند نمونه گیری در VAEs را انجام دهد
- 运行 متروپولیس-هستینگ MCMC، از دسته بندی هدف در میان نمونه گیری

## 问题
یک مدل زبان  تکمیل به پردازش پرامپت شما، یک ویکتور تولید می کند که شامل 50،000 Logit است.

اگر همیشه انتخاب احتمال بالا ترین توکن باشد، هر پاسخ کاملا یکسان خواهد بود. مشخص٬ یک调٬ بدون علاقه. اگر کاملاً یکسانی باشد، output به یک乱码 تبدیل خواهد شد. پاسخ بین این دو انتهای واقع می شود، اما این موقعیت توسط نمونه گیری کنترل می شود.

نمونه گیری نه تنها برای تولید متن استفاده می شود. تقویت یادگیری از طریق مسیرهای نمونه گیری برای ارزیابی گرادین های سیاست.

هر سیستم هوش مصنوعی تولید کننده یک سیستم نمونه گیری است. استراتژی نمونه گیری تصمیم به تولید کیفیت، تنوع و قابل کنترل است. این دوره از صفر ساخت هر روش اصلی نمونه گیری، از اعداد تصادفی یکسانی آغاز می شود تا فناوری LLM مدرن و مدل های تولید کننده.

## 概念
### چرا نمونه گیری مهم است

نمونه گیری در هوش مصنوعی و یادگیری ماشین در چهار نقش اساسی انجام می شود:

**Generation.**مدل های زبان٬ مدل های انتشار و GAN ها از طریق نمونه گیری  تولید تولید٬ الگورتھم نمونه گیری٬ کنترل مستقیم خلاقیت٬ ارتباط و تنوع٬ دمای٬ top-k و نمونه گیری هسته ای٬ مهندسان روزانه٬ تنظیم می کنند٬

**Training.**نمونه گیری از نمونه گیری از نوع درجه ای در حال کاهش استوکاستیک. نمونه گیری از نوع کوچک. نمونه گیری از نوع درجه ای در حال توقف استفاده از نورون ها.

**Estimation.**بسیاری از مقادیر در ML راه حل شکل بسته ای ندارند. انتظارات در توزیع داده ها. عملکرد تقسیم بندی مدل مبتنی بر انرژی. نتیجه گیری های بیزیایی. شواهد در میان. تخمین مونت کارلو از طریق نمونه ها به طور متوسط به تمام این مقادیر نزدیک می شود.

**Exploration.**الگوریتم های MCMC در نتیجه گیری بایزی در بررسی توزیع های بعدی هستند. استراتژی های تکاملی در بررسی اختلالات پارامترهای نمونه گیری در بررسی و بهره برداری.

چالش اصلی این است که شما فقط می توانید مستقیما از نمونه گیری ساده در توزیع ساده (یکی شکل) استفاده کنید. برای تمام توزیع های دیگر، شما به یک روش نیاز دارید، نمونه های ساده را به نمونه های توزیع هدف تبدیل کنید.

### نمونه گیری تصادفی یکسانی

هر روش نمونه گیری از اینجا شروع می شود.$[0, 1)$در میان تولید مقدار، هر یک از آنها دارای احتمالات مشابه است.

```
U ~ Uniform(0, 1)

P(a <= U <= b) = b - a    for 0 <= a <= b <= 1

Properties:
  E[U] = 0.5
  Var(U) = 1/12
```

باید از$n$个项目 的离散集合中均样本,生成 $U$و برگشت$\lfloor n U \rfloor$ باید از منطقه ی ادامه$[a, b]$中 نمونه گیری,计算 $a + (b - a) U$

关键洞察: یک عدد تصادفی یکتا شامل تولید یک نمونه از توزیع هرچیزی است.

### روش CDF معکوس (معمولاً نمونه گیری تبدیل معکوس)

عملکرد توزیع جمعی (CDF) 会把数值映射到概率:

```
F(x) = P(X <= x)

Properties:
  F is non-decreasing
  F(-inf) = 0
  F(+inf) = 1
  F maps the real line to [0, 1]
```

CDF معکوس 会把概率映射回数值―― اگر$U \sim \text{Uniform}(0, 1)$پس$X = F^{-1}(U)$از هدف توزیع اطاعت کنید

```
Algorithm:
  1. Generate u ~ Uniform(0, 1)
  2. Return F_inverse(u)

Why it works:
  P(X <= x) = P(F_inverse(U) <= x) = P(U <= F(x)) = F(x)
```

**Exponential distribution 示例：**

```
PDF: f(x) = lambda * exp(-lambda * x),   x >= 0
CDF: F(x) = 1 - exp(-lambda * x)

Solve F(x) = u for x:
  u = 1 - exp(-lambda * x)
  exp(-lambda * x) = 1 - u
  x = -ln(1 - u) / lambda

Since (1 - U) and U have the same distribution:
  x = -ln(u) / lambda
```

وقتی می تونی از فرم بسته اش بنویسی$F^{-1}$时, این روش می تواند به طور کامل باشد. برای توزیع عادی, CDF برعکس شکل بسته وجود ندارد, بنابراین ما از روش های دیگر استفاده می کنیم.

**离散版本：**برای توزیع های متمایز، CDF را به عنوان مجموعه ی جمعی، تولید کنید.$U$، و بعد جمع جمعي رو پيدا کن$U$اولین شاخصه... اینم درس 06`sample_categorical`روش کار

### نمونه گیری رد

وقتی نمیتونی CDF رو برگردونی، اما میتونی در شرایطی متفاوت از یک عدد ثابت، هدف PDF را ارزیابی کنی، نمونه گیری رد کردن در دسترس است.

```
Target distribution: p(x)  (can evaluate, possibly unnormalized)
Proposal distribution: q(x)  (can sample from)
Bound: M such that p(x) <= M * q(x) for all x

Algorithm:
  1. Sample x ~ q(x)
  2. Sample u ~ Uniform(0, 1)
  3. If u < p(x) / (M * q(x)), accept x
  4. Otherwise, reject and go to step 1

Acceptance rate = Z/M, where Z is the integral of p(x)
                (Z = 1, so the rate is 1/M, when p is normalized)
```

بسته شده$M$越紧, پذیرش نرخ 越高.在低维度 (۱-۳) 中, رد نمونه گیری 效果很好.

**示例：从 truncated normal 中 sampling。**در محدوده کوتاه بالا استفاده از طرحی یکسره.$M$                                                                                                                                                                                                                                                              

**示例：从 semicircle 中 sampling。**در مستطيل محدوده در طرح متناظر. اگر نقطه در نیمه دایره داخل باشد، پس قبول شود.$\pi$                                                                                                                                                                                                                                                              $\pi/4$

### نمونه گیری اهمیت

بعضی وقتا نیازی به توزیع هدف نیست$p(x)$نمونه ها... شما نیاز به تخمین دارید$p(x)$انتظارات و انتظارات شما از يک منطقه ديگه است$q(x)$نمونه ها

```
Goal: estimate E_p[f(x)] = integral of f(x) * p(x) dx

Rewrite:
  E_p[f(x)] = integral of f(x) * (p(x)/q(x)) * q(x) dx
            = E_q[f(x) * w(x)]

where w(x) = p(x) / q(x)  are the importance weights.

Estimator:
  E_p[f(x)] ~ (1/N) * sum(f(x_i) * w(x_i))    where x_i ~ q(x)
```

این در یادگیری تقویت بسیار مهم است. در PPO (تویزیم سیاست نزدیک) ، شما در سیاست های قدیمی هستید.$\pi_{\text{old}}$به دنبال دنبال راه های مختلف است اما امیدوارم سیاست های جدید را بهینه سازی کنیم$\pi_{\text{new}}$✿ وزن مهم$\pi_{\text{new}}(a \mid s) / \pi_{\text{old}}(a \mid s)$✿PPO 会剪这些重量,防止新政策 偏离旧政策 太远──

تفاوت تخمینگر نمونه گیری اهمیت بستگی به $q$با$p$...در درجه مشابهی$q$با$p$ بسیار متفاوت، تعداد کمی از نمونه ها وزن زیادی دریافت می کنند و تخمین های اصلی را ارائه می دهند.

```math
\mathbb{E}_p[f(x)] \approx \frac{\sum_i w_i \, f(x_i)}{\sum_i w_i}
```

### تخمین مونت کارلو

تخمین مونت کارلو از طریق نمونه های تصادفی 求平均来近似积分──قانون اعداد بزرگ 保证其收──

```
Goal: estimate I = integral of g(x) dx over domain D

Method:
  1. Sample x_1, ..., x_N uniformly from D
  2. I ~ (Volume of D / N) * sum(g(x_i))

Error: O(1 / sqrt(N))   regardless of dimension
```

误差率与维度无关. به همین دلیل در میان شرایطی که امکان پذیر نیست یکپارچه سازی مبتنی بر شبکه انجام شود، روش مونت کارلو غالب است.

**估计 pi：**

```
Sample (x, y) uniformly from [-1, 1] x [-1, 1]
Count how many fall inside the unit circle: x^2 + y^2 <= 1
pi ~ 4 * (count inside) / (total count)
```

**估计期望：**

```
E[f(X)] ~ (1/N) * sum(f(x_i))    where x_i ~ p(x)

The sample mean converges to the true expectation.
Variance of the estimator = Var(f(X)) / N
```

### زنجیره مارکوف مونت کارلو (MCMC):متروپولیس-هستینگز

MCMC  ساخت یک زنجیره مارکوف، توزیع ثابت آن را هدف توزیع $p(x)$بعد از گذشت چند مرحله نمونه هاي داخل زنجیره اي از$p(x)$نمونه ها

```
Target: p(x)  (known up to a normalizing constant)
Proposal: q(x'|x)  (how to propose the next state given the current state)

Metropolis-Hastings algorithm:
  1. Start at some x_0
  2. For t = 1, 2, ..., T:
     a. Propose x' ~ q(x'|x_t)
     b. Compute acceptance ratio:
        alpha = [p(x') * q(x_t|x')] / [p(x_t) * q(x'|x_t)]
     c. Accept with probability min(1, alpha):
        - If u < alpha (u ~ Uniform(0,1)): x_{t+1} = x'
        - Otherwise: x_{t+1} = x_t
  3. Discard first B samples (burn-in)
  4. Return remaining samples
```

对于对称性 پیشنهادها$q(x' \mid x) = q(x \mid x')$),ratio 会简化为 $p(x')/p(x)$این الگوریتم اصلی متروپولیسه

**为什么有效。**قانون قبوليت تضمین تعادل مفصل: در$x$نه حرکت کرد$x'$احتمال، به عنوان در$x'$نه حرکت کرد$x$احتمال توازن مفصل معنی دارد$p(x)$این توزیع ثابت زنجیره ای است.

**实践注意事项：**
- سوختن: در زنجیره  رسیدن به تعادل  قبل از از اینکه نمونه های اولیه را از دست بدهید
- رقیق: هر隔$k$个样本保留一个,以减少自相
- مقیاس پیشنهادات:太小会让链 移动缓慢( پذیرش بالا، اکتشاف کند) ؛太大会让大多数 پیشنهادات被拒绝 (( پذیرش پایین، در محل قرار گرفته)
- 高维中 بهترین نرخ پذیرش پیشنهاد گاوسیان ۰٫۲۳۴

### نمونه گیری گیبز

نمونه گیری گیبز یک MCMC خاص توزیع چند متغیر است. این یک بار در تمام ابعاد حرکت نمی کند، بلکه هر بار از توزیع مشروط یک متغیر را تازه می کند.

```
Target: p(x_1, x_2, ..., x_d)

Algorithm:
  For each iteration t:
    Sample x_1^{t+1} ~ p(x_1 | x_2^t, x_3^t, ..., x_d^t)
    Sample x_2^{t+1} ~ p(x_2 | x_1^{t+1}, x_3^t, ..., x_d^t)
    ...
    Sample x_d^{t+1} ~ p(x_d | x_1^{t+1}, x_2^{t+1}, ..., x_{d-1}^{t+1})
```

نمونه گیری گیبز  نیاز به شما می تواند از هر توزیع مشروط $p(x_i \mid x_{-i})$نمونه گیری میان... برای بسیاری از مدل ها این خیلی مستقیم است:
- شبکه های بیزی:شرط ها از ساختار نمودار
- مخلوط های گاوسی: شرایط
- مدل های ایسینگ: هر اسپین مشروط فقط به همسایه های خود بستگی دارد

نرخ پذیرش 总是 1 ((هر پیشنهاد پذیرفته می شود) ، زیرا از نمونه گیری مشروط دقیق به طور خودکار تعادل دقیق را برآورده می کند.

**局限。**وقتی متغیرها با ارتفاع مرتبط هستند، مخلوط نمونه گیری گیبز بسیار کند است، زیرا یک بار یک متغیر را به روز می کند، حرکت های بزرگ دیگالانی را در توزیع انجام نمی دهد.

### نمونه گیری دمای (برای LLM)

مدل های زبان 会为 لغت 中每个 token 输出 logits $z_1, \ldots, z_V$✿ نرمترین می تواند آنها را به احتمال تبدیل کند✿ درجه حرارت می تواند نرمترین باشد

```
p_i = exp(z_i / T) / sum(exp(z_j / T))

T = 1.0: standard softmax (original distribution)
T -> 0:  argmax (deterministic, always picks highest logit)
T -> inf: uniform (all tokens equally likely)
T < 1.0: sharpens the distribution (more confident, less diverse)
T > 1.0: flattens the distribution (less confident, more diverse)
```

**为什么有效。**استفاده کن$T < 1$به جز این که در این مورد می توان تفاوت بین این دو نقطه را افزایش داد.$z_1 = 2$و$z_2 = 1$، استفاده$T = 0.5$بعدش رو از دست ميدم$z_1/T = 4$و$z_2/T = 2$بعد از نرمترین حداکثر، Token با بالاترین منطق، سهم احتمال بیشتری را به دست می آورد.

**实践中：**
- $T = 0.0$: طمعي رمزنگاري، بهترين مناسب فايست فايست
- $T = 0.3\text{-}0.7$:略有创造性, مناسب برای تولید کد
- $T = 0.7\text{-}1.0$:平衡,适合一般对话
- $T = 1.0\text{-}1.5$: نوشتن خلاقانه٬ طوفان مغزی
- $T > 1.5$به هر حال، معمولاً کم استفاده می شود.

دمای نمی تواند تغییر کند. این تغییر به هر مقدار احتمالي نماد تقسیم می شود.

### نمونه گیری از بالای ک

نمونه گیری بالا-ک خواهد بود مجموعه کاندیداها را به احتمال بالا محدود کند$k$个 توکن، سپس دوباره归归化،并从该受限集合中采样.

```
Algorithm:
  1. Compute softmax probabilities for all V tokens
  2. Sort tokens by probability (descending)
  3. Keep only the top k tokens
  4. Renormalize: p_i' = p_i / sum(p_j for j in top-k)
  5. Sample from the renormalized distribution

k = 1:  greedy decoding
k = V:  no filtering (standard sampling)
k = 40: typical setting, removes long tail of unlikely tokens
```

Top-k 会防止模型选择极低概率的标志 (拼写错误、无意义内容), این标志 (标志) در میان تقسیم لغت وجود دارد.$k$تاكنون ثابت است.$k = 40$هنوز اجازه می دهد 39 تا جایگزین باشد.$k = 40$به طور منطقی انتخاب می کنم.

### نمونه برداری از بالای (نوکلیوس)

نمونه گیری بالا-p 会动态调整候选集合大小――.$p$集合最小的令子

```
Algorithm:
  1. Compute softmax probabilities for all V tokens
  2. Sort tokens by probability (descending)
  3. Find smallest k such that sum of top-k probabilities >= p
  4. Keep only those k tokens
  5. Renormalize and sample

p = 0.9:  keeps tokens covering 90% of probability mass
p = 1.0:  no filtering
p = 0.1:  very restrictive, nearly greedy
```

وقتی مدل بسیار مشخص است، نمونه گیری هسته ای خواهد ماند بسیار کمی از توکن ها ((ممکن است 2-3) 🏻 وقتی مدل نامشخص است، آن را خواهد ماند بسیاری ((ممکن است 200) 🏻🏻 این خود تطبیق رفتار نمونه گیری هسته ای معمولا به عنوان دلیل از بالا-k 生成 بهتر در متن است。

**常见组合：**
- دمای 0.7 + بالا-p 0.9: تنظیمات عمومی خوب
- درجه حرارت 0.0 (طمع): بهترین مناسب برای تعیین وظایف
- دمای 1.0 + بالا 50:Fan et al. (2018) 原论文设置

top-k 和 top-p می توان组合── اول استفاده top-k، دوباره در مجموع باقی مانده استفاده top-p──

### ترفند بازسازي (برای استفاده از VAEs)

روش یادگیری Variable Autoencoders (VAEs) این است: واردات را به یک توزیع در فضای غش، از این توزیع نمونه گیری کنید، سپس نمونه را به عقب برگردانید.

```
Standard sampling (not differentiable):
  z ~ N(mu, sigma^2)

  The randomness blocks gradient flow.
  d/d_mu [sample from N(mu, sigma^2)] = ???
```

ترفند بازسازي ميگيره به طور تصادفي از پارامتر جدا بشه

```
Reparameterized sampling:
  epsilon ~ N(0, 1)          (fixed random noise, no parameters)
  z = mu + sigma * epsilon   (deterministic function of parameters)

  Now z is a deterministic, differentiable function of mu and sigma.
  d(z)/d(mu) = 1
  d(z)/d(sigma) = epsilon

  Gradients flow through mu and sigma.
```

این کار موثر است، چون$\mathcal{N}(\mu, \sigma^2)$با$\mu + \sigma \cdot \mathcal{N}(0, 1)$具有相同分布──关键洞察是:把随机性移动到一个无参数源$\epsilon$), سپس نمونه را به عنوان تبدیل قابل توجهی از پارامتر نشان دهید.

**在 VAE training loop 中：**
1. کدرها برای هر ورودی 输出 $\mu$و$\log(\sigma^2)$
2. نمونه$\epsilon \sim \mathcal{N}(0, 1)$
3. 计算 $z = \mu + \sigma \epsilon$
4. رمزگشایی$z$以 بازسازی ورودی
5. 穿过步骤 4、3、2、1  انجام بازگشت

بدون ترفند اصلاحات، VAE ها نمی توانند با تمرینات استاندارد Backpropagation استفاده کنند.

### Gumbel-Softmax ((可微的 نمونه گیری دسته بندی)

ترفند بازسازی برای توزیع مداوم (گوسین) ٬ برای توزیع های دسته بندی جدا شده، ما به روش دیگری نیاز داریم٬٬ برای نمونه گیری دسته بندی Gumbel-Softmax٬ نزدیک بودن قابل توجهی را ارائه می دهد٬٬

**Gumbel-Max trick（不可微）：**

```
To sample from a categorical distribution with log-probabilities log(p_1), ..., log(p_k):
  1. Sample g_i ~ Gumbel(0, 1) for each category
     (g = -log(-log(u)), where u ~ Uniform(0, 1))
  2. Return argmax(log(p_i) + g_i)

This produces exact categorical samples.
```

**Gumbel-Softmax（可微近似）：**

```
Replace the hard argmax with a soft softmax:
  y_i = exp((log(p_i) + g_i) / tau) / sum(exp((log(p_j) + g_j) / tau))

tau (temperature) controls the approximation:
  tau -> 0:  approaches a one-hot vector (hard categorical)
  tau -> inf: approaches uniform (1/k, 1/k, ..., 1/k)
  tau = 1.0: soft approximation
```

Gumbel-Softmax 会产生 متمایز نمونه 连续松──输出是概率 ویکتور(رمی یک گرم) ، نه سخت یک گرم──Gradients 会穿过软max 流动── در گذرگاه پیش در تمرین، شما می توانید با استفاده از تخمین دهنده "راست از طریق":پیش گذر استفاده از سخت argmax، اما عقب گذر استفاده از نرم Gumbel-Softmax گرادینتها──

**应用：**
- متغیرهای مخفی متمایز بین VAEs
- جستجوی معماری عصبی (选择离散 عملیات)
- مکانیسم های سخت توجه
- 带 متمایز اقدامات  تقویت یادگیری

### نمونه گیری لایه بندی شده

نمونه گیری استاندارد مونت کارلو ممکن است به دلیل تصادفی در فضای نمونه در فضای خالی باقی بماند.

```
Standard Monte Carlo:
  Sample N points uniformly from [0, 1]
  Some regions may have clusters, others gaps

Stratified sampling:
  Divide [0, 1] into N equal strata: [0, 1/N), [1/N, 2/N), ..., [(N-1)/N, 1)
  Sample one point uniformly within each stratum
  x_i = (i + u_i) / N   where u_i ~ Uniform(0, 1),  i = 0, ..., N-1
```

در مقایسه با استاندارد مونت کارلو، تفاوت نمونه گیری طبقه بندی شده همیشه کمتر یا مشابه است:

```
Var(stratified) <= Var(standard Monte Carlo)

The improvement is largest when f(x) varies smoothly.
For piecewise-constant functions, stratified sampling is exact.
```

**应用：**
- ادغام عددی ((قریب مونت کارلو)
- تقسیم داده های آموزش (تا اطمینان حاصل شود که هر فول در میان تعادل کلاس)
- 带 stratification اهمیت نمونه گیری (组合两种技术)
- NeRF (به نام میدان های نورال تابش) 沿 اشعه دوربین استفاده از نمونه گیری لایه ای

### ارتباط با مدل های انتشار

مدل های انتشار 通过 فرآیند نمونه گیری 生成图像── فرآیند جلو 会在 $T$步中向图像添加高斯噪音,直到它变成纯噪音──逆过程 学习指责,逐步恢复原始图像──

```
Forward process (known):
  x_t = sqrt(alpha_t) * x_{t-1} + sqrt(1 - alpha_t) * epsilon
  where epsilon ~ N(0, I)

  After T steps: x_T ~ N(0, I)  (pure noise)

Reverse process (learned):
  x_{t-1} = (1/sqrt(alpha_t)) * (x_t - (1 - alpha_t)/sqrt(1 - alpha_bar_t) * epsilon_theta(x_t, t)) + sigma_t * z
  where z ~ N(0, I)

  Each denoising step is a sampling step.
```

ارتباط با روش این کلاس:
- هر مرحله رد کننده از ترفند اصلاح استفاده می کند
- برنامه شور$\lbrace \alpha_t \rbrace$ کنترل یک نوع خنک کننده دمایی
- آموزش استفاده از تخمین مونت کارلو 来近似 ELBO (دليل در پایین حد)
- نمونه گیری اجداد در میان مدل های انتشار یک زنجیره مارکوف است.

 کل فرآیند تولید تصویر نمونه گیری تکراری است: از صدا شروع، در هر مرحله، بر اساس مدل انکار آموخته شده، نمونه یک نسخه کمی از صدا است.


```figure
monte-carlo-pi
```

## ساختش
### 步骤 1: نمونه گیری CDF یکسانی و معکوس

```python
import math
import random

def sample_uniform(a, b):
    return a + (b - a) * random.random()

def sample_exponential_inverse_cdf(lam):
    u = random.random()
    return -math.log(u) / lam
```

生成 10,000 نمونه نمایی،并验证平均值为 $1/\lambda$

### 步骤 2: نمونه گیری رد

```python
def rejection_sample(target_pdf, proposal_sample, proposal_pdf, M):
    while True:
        x = proposal_sample()
        u = random.random()
        if u < target_pdf(x) / (M * proposal_pdf(x)):
            return x
```

استفاده از نمونه گیری رد از توزیع معمولی کوتاه شده 中抽样──通过对样品 绘制 histogram 来验证形状──

### 步骤 3: نمونه گیری اهمیت

```python
def importance_sampling_estimate(f, target_pdf, proposal_pdf, proposal_sample, n):
    total = 0
    for _ in range(n):
        x = proposal_sample()
        w = target_pdf(x) / proposal_pdf(x)
        total += f(x) * w
    return total / n
```

با استفاده از طرحی یکسانی  تخمین توزیع عادی 下 $\mathbb{E}[X^2]$◊ با پاسخ معلوم$\mu^2 + \sigma^2$) مقایسه

### 步骤 4: تخمین مونت کارلو از pi

```python
def monte_carlo_pi(n):
    inside = 0
    for _ in range(n):
        x = random.uniform(-1, 1)
        y = random.uniform(-1, 1)
        if x*x + y*y <= 1:
            inside += 1
    return 4 * inside / n
```

### مرحله 5: میترپولیس-هستینگز MCMC

```python
def metropolis_hastings(target_log_pdf, proposal_sample, proposal_log_pdf, x0, n_samples, burn_in):
    samples = []
    x = x0
    for i in range(n_samples + burn_in):
        x_new = proposal_sample(x)
        log_alpha = (target_log_pdf(x_new) + proposal_log_pdf(x, x_new)
                     - target_log_pdf(x) - proposal_log_pdf(x_new, x))
        if math.log(random.random()) < log_alpha:
            x = x_new
        if i >= burn_in:
            samples.append(x)
    return samples
```

از توزیع بیمودالی (با ترکیب دو گاسین) در میان نمونه گیری٬ مسیر زنجیره قابل مشاهده٬

### مرحله 6: نمونه گیری گیبز

```python
def gibbs_sampling_2d(conditional_x_given_y, conditional_y_given_x, x0, y0, n_samples, burn_in):
    x, y = x0, y0
    samples = []
    for i in range(n_samples + burn_in):
        x = conditional_x_given_y(y)
        y = conditional_y_given_x(x)
        if i >= burn_in:
            samples.append((x, y))
    return samples
```

### 步骤 7: نمونه گیری دمای

```python
def softmax(logits):
    max_l = max(logits)
    exps = [math.exp(z - max_l) for z in logits]
    total = sum(exps)
    return [e / total for e in exps]

def temperature_sample(logits, temperature):
    scaled = [z / temperature for z in logits]
    probs = softmax(scaled)
    return sample_from_probs(probs)
```

展示 درجه حرارت 如何改变一组 علامت های Logit 的输出分布──

### 步骤 8: نمونه گیری از بالا و بالا

```python
def top_k_sample(logits, k):
    indexed = sorted(enumerate(logits), key=lambda x: -x[1])
    top = indexed[:k]
    top_logits = [l for _, l in top]
    probs = softmax(top_logits)
    idx = sample_from_probs(probs)
    return top[idx][0]

def top_p_sample(logits, p):
    probs = softmax(logits)
    indexed = sorted(enumerate(probs), key=lambda x: -x[1])
    cumsum = 0
    selected = []
    for token_idx, prob in indexed:
        cumsum += prob
        selected.append((token_idx, prob))
        if cumsum >= p:
            break
    sel_probs = [pr for _, pr in selected]
    total = sum(sel_probs)
    sel_probs = [pr / total for pr in sel_probs]
    idx = sample_from_probs(sel_probs)
    return selected[idx][0]
```

### 步骤 9: ترفند اصلاح

```python
def reparam_sample(mu, sigma):
    epsilon = random.gauss(0, 1)
    return mu + sigma * epsilon

def reparam_gradient(mu, sigma, epsilon):
    dz_dmu = 1.0
    dz_dsigma = epsilon
    return dz_dmu, dz_dsigma
```

演示 gradients می توانند از طریق نمونه های بازسازی شده عبور کنند 流动، اما نمی توانند از طریق نمونه های مستقیم عبور کنند 流动

### قدم 10: گامبر - نرم

```python
def gumbel_sample():
    u = random.random()
    return -math.log(-math.log(u))

def gumbel_softmax(logits, temperature):
    gumbels = [math.log(p) + gumbel_sample() for p in logits]
    return softmax([g / temperature for g in gumbels])
```

展示 کاهش دمای  چگونه اجازه دهید تولید نزدیک به یک گرم ویکتور

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             `code/sampling.py`وسط

## استفاده کن
استفاده از NumPy و SciPy 时,production 版本如下:

```python
import numpy as np

rng = np.random.default_rng(42)

exponential_samples = rng.exponential(scale=2.0, size=10000)
print(f"Exponential mean: {exponential_samples.mean():.4f} (expected 2.0)")

from scipy import stats
normal = stats.norm(loc=0, scale=1)
print(f"CDF at 1.96: {normal.cdf(1.96):.4f}")
print(f"Inverse CDF at 0.975: {normal.ppf(0.975):.4f}")

logits = np.array([2.0, 1.0, 0.5, 0.1, -1.0])
temperature = 0.7
scaled = logits / temperature
probs = np.exp(scaled - scaled.max()) / np.exp(scaled - scaled.max()).sum()
token = rng.choice(len(logits), p=probs)
print(f"Sampled token index: {token}")
```

برای MCMC های بزرگ، استفاده از کتابخانه های خاص:
- PyMC: استفاده از مدل سازی کامل بیزی NUTS (HMC سازگار)
- emcee:برگشت نمونه گیری MCMC
- NumPyro/JAX:MCMC با سرعت GPU

تو از ابتدا اين روش ها رو ساختي. حالا ميدوني اين تماس هاي کتابخانه رو در چه كار انجام مي ده.

## تمرین
1. برای توزیع کمکی 实现 نمونه گیری CDF معکوس ٬ CDF 是$F(x) = 0.5 + \arctan(x)/\pi$◊ تولید 10،000 نمونه،并把 هیستوگراف با واقعی PDF 画在一起――注意重尾

2. استفاده از نمونه گیری رد، از طریق یونیفورم ((0, 1) پیشنهاد از بتا ((2, 5) توزیع 生成 نمونه ها。把 پذیرفته شده نمونه ها با واقعی بتا PDF 画在一起。 نرخ پذیرش تئوری چیست؟

3. با استفاده از مونت کارلو، با استفاده از 1000، 10000 و 100،000 نمونه تخمین زده می شود$\sin(x)$از صفر تا$\pi$积分―― مقایسه هر درجه اشتباهات―― تایید اشتباهات بر اساس $O(1/\sqrt{N})$缩放――

4. 实现 Metropolis-Hastings، از یک توزیع 2D در نمونه گیری، از جمله $p(x, y)$متناسب با $\exp(-(x^2 y^2 + x^2 + y^2 - 8x - 8y) / 2)$◊ نقشه برداری از نمونه ها و مسیر زنجیره ای٬٬ سعی کنید انحرافات استاندارد پیشنهادی متفاوت٬٬

5. 构建一个完整的文本生成演示:给定一个包含10个词及logits的词汇,使用 (a) لالچی、(ب) حرارت=0.7、((c) top-k=3、((d) top-p=0.9 生成长度为20 Token 的序列──比较 5 次运行中输出的多样性──

### 提示

**练习 1。**از$u = F(x)$解出 $x$، بدست آور$x = \tan(\pi(u - 0.5))$◊ متوسط نمونه های چک نزدیک به 0 و حدود 6 درصد از نمونه های انجام شده$\lvert x \rvert > 10$,其理论概率为$1 - (2/\pi)\arctan(10)$

**练习 2。**بتا ((2, 5)                                       $30x(1-x)^4$✿ در تعداد زیادی$x = 1/5$处求出最大值,并将该值作为 `rejection_sample`$M$◊ نرخ پذیرش نظری$1/M$, نسبت آن را با نمونه پیشنهادی پذیرفته مقایسه کنید.

**练习 3。**精确值为 2――对每一个$n$调用 `monte_carlo_integral(math.sin, 0, math.pi, n)`,并 استفاده از چند گونه تخم مرغ تکرار هر آزمایش .$n$增大10倍时,平均误差应减小约 $\sqrt{10} \approx 3.2$倍――

**练习 4。**写出目标密度的对数,即 $-(x^2 y^2 + x^2 + y^2 - 8x - 8y)/2$، و به من منتقل کرد`metropolis_hastings_2d`◊ ثبت هر پیشنهاد استاندارد اختلاف در برابر پاسخ: استاندارد差很小时几乎接受每一步,但移动缓慢; استاندارد差很大时几乎拒绝每一步.

**练习 5。**کدگذاری طمع آمیز در هر مرحله انتخاب بیشترین منطق را نشان می دهد.`temperature_sample``top_k_sample`و`top_p_sample`◊ بخل در تمام 5 بار اجرا باید یک سری تولید کند، بنابراین آمار تعداد سری های مختلف تولید شده توسط هر روش برای اندازه گیری تنوع است.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Sampling | “抽取随机值” | 按照 probability distribution 生成数值。所有 generative AI 背后的机制 |
| Uniform distribution | “所有值同等可能” | $[a, b]$ 中每个值都有相同 probability density $1/(b-a)$。所有 sampling methods 的起点 |
| Inverse CDF | “概率变换” | $F^{-1}(U)$ 会把 uniform sample 转换成来自任意已知 CDF 分布的 sample。精确且高效 |
| Rejection sampling | “提出并接受/拒绝” | 从简单 proposal 中生成，按 target/proposal ratio 成比例的概率接受。精确但浪费 samples |
| Importance sampling | “重新加权 samples” | 使用来自 $q(x)$ 的 samples，通过用 $p(x)/q(x)$ 加权每个 sample，估计 $p(x)$ 下的期望。RL 中 PPO 的核心 |
| Monte Carlo | “平均 random samples” | 将积分近似为 sample averages。误差 $O(1/\sqrt{N})$，与维度无关 |
| MCMC | “会收敛的 random walk” | 构造一个 Markov chain，使其 stationary distribution 是目标分布。Metropolis-Hastings 是基础算法 |
| Metropolis-Hastings | “接受上坡，有时接受下坡” | 提出 moves，基于 density ratio 接受。Detailed balance 确保收敛到目标分布 |
| Gibbs sampling | “一次一个 variable” | 在固定其他 variables 的情况下，从每个 variable 的 conditional distribution 中更新。Acceptance rate 为 100% |
| Temperature | “置信度旋钮” | 在 softmax 前用 $T$ 除以 logits。$T<1$ 使分布更尖锐（更自信），$T>1$ 使分布更平坦（更多样） |
| Top-k sampling | “保留最好的 $k$ 个” | 除概率最高的 $k$ 个 Token 外全部置零，重新归一化，然后 sampling。候选集合大小固定 |
| Nucleus sampling (top-p) | “保留可能性高的那些” | 保留累计概率超过 $p$ 的最小 Token 集合。候选集合大小自适应 |
| Reparameterization trick | “把随机性移到外部” | 写成 $z = \mu + \sigma \epsilon$，其中 $\epsilon \sim \mathcal{N}(0,1)$。让 sampling 可微。VAE training 的关键 |
| Gumbel-Softmax | “软 categorical sampling” | 使用 Gumbel noise + 带 temperature 的 softmax，对 categorical sampling 做可微近似 |
| Stratified sampling | “强制覆盖” | 把 sample space 分成 strata，并从每个 stratum 中 sampling。方差总是低于 naive Monte Carlo |
| Burn-in | “预热期” | 在 chain 达到其 stationary distribution 之前丢弃的初始 MCMC samples |
| Detailed balance | “可逆性条件” | $p(x) T(x \to y) = p(y) T(y \to x)$。这是 $p$ 成为 Markov chain stationary distribution 的充分条件 |
| Diffusion sampling | “迭代 denoising” | 从 noise 开始，并应用学到的 denoising steps 来生成数据。每一步都是 conditional sampling operation |

## 延伸阅读
- [Holbrook (2023): The Metropolis-Hastings Algorithm](https://arxiv.org/abs/2304.07010)- درباره آموزش های دقیق بنیاد MCMC
- [Jang, Gu, Poole (2017): Categorical Reparameterization with Gumbel-Softmax](https://arxiv.org/abs/1611.01144)- 原始 گامبر-سفت ماکس 论文
- [Holtzman et al. (2020): The Curious Case of Neural Text Degeneration](https://arxiv.org/abs/1904.09751)- نمونه گیری هسته ای (در بالا)
- [Kingma & Welling (2014): Auto-Encoding Variational Bayes](https://arxiv.org/abs/1312.6114)- 介绍 ترفند بازتعدیل VAE 论文
- [Ho, Jain, Abbeel (2020): Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239)- DDPM نمونه گیری را با تولید تصاویر مرتبط خواهد کرد
