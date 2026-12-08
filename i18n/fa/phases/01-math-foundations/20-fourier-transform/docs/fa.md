# فرور ترانسفورم

> هر سيگنال يه توده ي موج هاي سينوس هست.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 1, Lessons 01-04, 19 (complex numbers)
**Time:** ~90 分钟

## هدف یادگیری
- از صفر تحقق DFT،并用 $O(N \log N)$از "کوولي-توکي" FFT تاییدش کرد
- درک معادلات فرکانس: از سیگنال 中提取幅、相 和 طیف قدرت
- 应用 convolution theorem, از طریق ضرب FFT  اجرای convolution
- به طور کامل فوري فرکانس تجزیه با ترانسفورمتر کد گذاری موقعیت و CNN پیچ لایه ها  تماس بگیرید

## 问题
یک段音频录音 یک سری از ارزش های اندازه گیری فشار است که با تغییر زمان می باشد. سهم قیمت یک سری از ارزش های متعدد است که با توجه به ترتیب آسمان است. تصویر یک شبکه از شدت پیکسل ها در فضا است. اینها داده های حوزه زمان است. شما می بینید که یک شاخص به طور مداوم در حال تغییر است.

اما بسیاری از الگوها در حوزه زمان نا قابل مشاهده هستند. این سیگنال صوتی، صدا خالص یا تراز است. آیا این قیمت چرخه هفتگی وجود دارد؟ آیا این تصویر بافت تکراری دارد؟ این سوالات مربوط به محتوای فرکانس است، در حالی که دامنه زمان آن را پنهان می کند.

فروری ترفند می کند داده ها را از دامنه زمان  به دامنه فرکانس تبدیل می کند。 آن یک سیگنال را دریافت می کند و آن را به امواج سینوس فرکانس های مختلف تجزیه می کند。 هر امواج سینوس دارای یک امپلیتوید (قوت) و یک مرحله (حالت) است。 فروری ترفند می کند در عین حال به شما این دو را می گوید。

این برای ML بسیار مهم است، زیرا تفکر دامنه فرکانس 随处可见。 شبکه های عصبی کنولسیون 执行 convolution، در حالی که convolution در دامنه فرکانس در میان این ضرب است。 ترانسفورم کوڈنگ موضعی با استفاده از فرکانس تجزیه برای نشان دادن موقعیت٬ مدل های صوتی٬ تشخیص سخن٬ تولید موسیقی) پردازش طیف سنجی، یا هم است نمایش های فرکانس صدای٬ مدل های سری زمان٬ جستجوی الگوهای دوره ای٬ درک فرکانس فوری، اجازه دهید شما آماده برای پردازش این مشکلات و لغت مورد نیاز٬٬

## 概念
### تعریف DFT

给定 $N$نمونه ها$x[0], x[1], \ldots, x[N-1]$,فوریتر متمایز تبدیل می شود$N$个 تعادل فرکانس $X[0], X[1], \ldots, X[N-1]$:

```math
X[k] = \sum_{n=0}^{N-1} x[n] \, e^{-2\pi i k n/N} \qquad \text{其中 } k = 0, 1, \ldots, N-1
```

هر یک$X[k]$. شهر يه عدد پیچیده ـه$\lvert X[k] \rvert$با فرکانس$k$≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ ≈ $A$و واقعاً در کناره قرار گرفت$k$اونم از اونم که اونم از اونم$\lvert X[k] \rvert = AN/2$، پس باید از$N/2$才能读出 amplitude.$\angle X[k]$نشان دادن تعدد از مرحله تعویض شده

关键洞见:$e^{-2\pi i k n/N}$. يه تا فرکانس$k$旋转的phasor──DFT 计算 سیگنال و $N$个等间隔频率 中每一个的相关性――如果信号在频率中$k$بالا شامل انرژی، ارتباط بسیار بزرگ است.

### معنی هر عدد

**$X[0]$: DC component。**این مجموع تمام نمونه ها است، با میانگین 成比例.

```math
X[0] = \sum_{n=0}^{N-1} x[n] \, e^0 = \text{全部 samples 之和}
```

**$X[k]$ for $1 \le k \le N/2$: positive frequencies。** $X[k]$نشان دادن هر$N$نمونه ها 中 $k$个周期的频率――$k$越大,تفرق 越高  نوسان 越快)

**$X[N/2]$: Nyquist frequency。**اینم$N$个样本 能表示的最高频率――超过这个频率,就会出现

**$X[k]$ for $N/2 < k < N$: negative frequencies。**برای سیگنال های با ارزش واقعی$X[N-k] = \overline{X[k]}$ فرکانس های منفی عکس های مثبت هستند.$N/2 + 1$个系数 中──

### DFT معکوس

DFT معکوس شده از تعادل های فرکانس 重建原始信号:

```math
x[n] = \frac{1}{N} \sum_{k=0}^{N-1} X[k] \, e^{2\pi i k n/N} \qquad \text{其中 } n = 0, 1, \ldots, N-1
```

تنها تفاوت آن با DFT پیش رو این است که: نماد Exponent در میان (正) نیست، و یک نماد است.$1/N$فاکتور نرمال سازی

DFT معکوس بازسازی کامل است. هیچ اطلاعاتی را از دست نمی دهد. شما می توانید از دامنه زمان به دامنه فرکانس، دوباره برگردید و بدون ایجاد هیچ نقصی، برگردید.

### FFT: سرعتش رو بالا ميبرم

در تعریف بالا DFT$O(N^2)$:对 $N$个输出系数 中的每一个,都要对 $N$نمونه های ورودی 求和──当 $N$= 1 میلیون، اینجوری میشه$10^{12}$عملیات بعدی

فرور سریع (FFT) 会以$O(N \log N)$计算 همان نتیجه بود.$N$= 1 میلیون زمان، این حدود 20 میلیون عملیات است، نه یک میلیون بار. این باعث می شود که تجزیه و تحلیل فرکانس قابل اجرا باشد.

الگوریتم Cooley-Tukey (((شترین FFT) استفاده تقسیم و فتح:

1. میخوام سیگنال رو به نمونه های حتی و عجیب انڈیکس شده تقسیم کنم
2. به حساب هر نصف DFT برگردیم
3. استفاده از "فاکتورهای دوگانه"$e^{-2\pi i k/N}$合并 دو DFT نیمه اندازه

```math
\begin{aligned}
X[k] &= E[k] + e^{-2\pi i k/N} \, O[k] && \text{其中 } k = 0, \ldots, N/2 - 1 \\
X[k + N/2] &= E[k] - e^{-2\pi i k/N} \, O[k] && \text{其中 } k = 0, \ldots, N/2 - 1 \\[6pt]
\text{其中 } E &= \text{偶数索引 samples 的 DFT} \\
O &= \text{奇数索引 samples 的 DFT}
\end{aligned}
```

اين همتيه به معني هر مرحله ي انجام بازپسين$O(N)$کار و کار$\log_2(N)$层――总计:$O(N \log N)$

```mermaid
graph TD
    subgraph "8-point FFT (Cooley-Tukey)"
        X["x[0..7]<br/>8 samples"] -->|"split even/odd"| E["Even: x[0,2,4,6]"]
        X -->|"split even/odd"| O["Odd: x[1,3,5,7]"]
        E -->|"4-pt FFT"| EK["E[0..3]"]
        O -->|"4-pt FFT"| OK["O[0..3]"]
        EK -->|"combine with twiddle factors"| XK["X[0..7]"]
        OK -->|"combine with twiddle factors"| XK
    end
    subgraph "Complexity"
        C1["DFT: O(N^2) = 64 multiplications"]
        C2["FFT: O(N log N) = 24 multiplications"]
    end
```

در این مرحله، رادکس 2 FFT در طول سیگنال به 2 می رسد.`dft`، بنابراین برای سرعت، سیگنال ها معمولاً صفر تا دو بعدی می شوند`numpy.fft`FFT در مخزن استفاده از مخلوط رادیکس  الگوریتم می تواند هر طول، اما در طول فقط حاوی عنصر کوچک ترین است.

### تجزیه و تحلیل طیف

**power spectrum**آره$\lvert X[k] \rvert^2$، یعنی مقدار مربع هر تعادل فرکانس...

**phase spectrum**آره$\angle X[k]$,也就是每个频率的相对应──对于大多数分析任务, شما به طیف برق اهمیت می دهید,并会忽略相──

```math
\begin{aligned}
\text{频率 } k \text{ 处的 Power：} \quad P[k] &= |X[k]|^2 = \mathop{\mathrm{Re}}(X[k])^2 + \mathop{\mathrm{Im}}(X[k])^2 \\
\text{频率 } k \text{ 处的 Phase：} \quad \phi[k] &= \mathop{\mathrm{atan2}}(\mathop{\mathrm{Im}}(X[k]), \mathop{\mathrm{Re}}(X[k]))
\end{aligned}
```

### قطع فریکوئنسی

قطعنامه فرکانس DFT  بستگی به نمونه ها دارد 数量 $N$و نرخ نمونه گیری$f_s$

```math
\begin{aligned}
\text{bin } k \text{ 对应的频率：} \quad & f_k = k \cdot f_s / N \\
\text{频率分辨率：} \quad & \Delta f = f_s / N \\
\text{最高频率：} \quad & f_{\max} = f_s / 2 \quad \text{(Nyquist)}
\end{aligned}
```

برای تشخیص دو فرکانس بسیار نزدیک، شما نیاز به نمونه های بیشتری دارید. برای گرفتن فرکانس های بالا، شما نیاز به نرخ نمونه گیری بالاتر دارید.

### نظریه پیچیدگی

این یکی از مهمترین نتایج پردازش سیگنال است و مستقیماً با سی ان ان ارتباط دارد.

**time domain 中的 convolution 等于 frequency domain 中的 pointwise multiplication。**

```math
\begin{aligned}
& x * h = \text{IFFT}(\text{FFT}(x) \cdot \text{FFT}(h)) \\[4pt]
& \text{其中 } * \text{ 表示 convolution，} \cdot \text{ 表示 element-wise multiplication}
\end{aligned}
```

چرا اين مهمه؟

- 两个长度为 $N$و$M$ سیگنال های مستقیم  نیاز به کنولوشن $O(NM)$عملیاتها
- 基于 FFT  نیاز به کنسول$O(N \log N)$:transform 两者、倍数、转换回──
- برای هسته های بزرگ، کنولوشن FFT 会快得多――
- این چیزی است که در لایه های کنولوشن با میدان های بزرگ گیرنده اتفاق می افتد.

توجه:DFT  محاسبه کنسول دایره است ((سلسل به اطراف می شود) ・・・ برای کنسول خطی ((( بدون احاطه) ، لطفا در محاسبه پیش دو سیگنال صفر-پاد تا طول خواهد بود$N + M - 1$

```mermaid
graph LR
    subgraph "Time Domain"
        TA["Signal x[n]"] -->|"convolve (slow: O(NM))"| TC["Output y[n]"]
        TB["Filter h[n]"] -->|"convolve"| TC
    end
    subgraph "Frequency Domain"
        FA["FFT(x)"] -->|"multiply (fast: O(N))"| FC["FFT(x) * FFT(h)"]
        FB["FFT(h)"] -->|"multiply"| FC
        FC -->|"IFFT"| FD["y[n]"]
    end
    TA -.->|"FFT"| FA
    TB -.->|"FFT"| FB
    FD -.->|"same result"| TC
```

### پنجره

DFT 假设 سیگنال 是周期 的,也就是把 $N$个样本 视为一个无限重复信号的周期――如果信号的起点和终点不是同一个值,就会在边界产生不连续性,并表现为虚假的高频内容――这称为光谱泄漏――

پنجره در محاسبه DFT پیش خواهد شد سیگنال 两端 减到零, به این ترتیب کاهش خروجی.

پنجره های معمول:

| Window | Shape | Main lobe width | Side lobe level | Use case |
|--------|-------|----------------|-----------------|----------|
| Rectangular | 平坦（无 window） | 最窄 | 最高 (-13 dB) | 当 signal 在 N 个 samples 中正好 periodic 时 |
| Hann | Raised cosine | 中等 | 低 (-31 dB) | 通用 spectral analysis |
| Hamming | Modified cosine | 中等 | 更低 (-42 dB) | Audio processing、speech analysis |
| Blackman | Triple cosine | 宽 | 非常低 (-58 dB) | 当 side lobe suppression 至关重要时 |

```math
\begin{aligned}
\text{Hann window:} \quad & w[n] = 0.5 \left(1 - \cos\frac{2\pi n}{N-1}\right) \\
\text{Hamming window:} \quad & w[n] = 0.54 - 0.46 \cos\frac{2\pi n}{N-1}
\end{aligned}
```

در DFT  قبل از آن، پنجره با سیگنال انجام ضربات با عناصر به پنجره استفاده می شود:`X = DFT(x * w)`

### خواص DFT

| Property | Time Domain | Frequency Domain |
|----------|-------------|-----------------|
| Linearity | $ax + by$ | $aX + bY$ |
| Time shift | $x[n - k]$ | $X[f] e^{-2\pi i f k/N}$ |
| Frequency shift | $x[n] e^{2\pi i f_0 n/N}$ | $X[f - f_0]$ |
| Convolution | $x * h$ | $X \cdot H$ (pointwise) |
| Multiplication | $x \cdot h$ (pointwise) | $X * H$ (circular convolution, scaled by $1/N$) |
| Parseval's theorem | $\sum \lvert x[n] \rvert^2$ | $\frac{1}{N} \sum \lvert X[k] \rvert^2$ |
| Conjugate symmetry (real input) | $x[n]$ real | $X[k] = \overline{X[N-k]}$ |

نظریه پارسوال نشان می دهد که کل انرژی در دو حوزه یکسان است.

### ارتباط با کد بندی موقعیت

原始 ترانسفارمر استفاده از کد بندی موقعیت سینوسایدی:

```math
\begin{aligned}
PE(pos, 2i) &= \sin\left(pos / 10000^{2i/d_{\text{model}}}\right) \\
PE(pos, 2i+1) &= \cos\left(pos / 10000^{2i/d_{\text{model}}}\right)
\end{aligned}
```

هر دو ابعاد$(2i, 2i+1)$در طول طول طول و عرض، طول و عرض از طول 0.1 تا پایین است.

این ویژگی های کلیدی را ارائه می دهد:

- **Uniqueness:**هر دو موقعیت هم با هم کدگذاری نمیشن
- **Bounded values:**و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و گناه و و گناه و گناه و گناه و گناه و گناه و گناه و گناه و و گناه و گناه و گناه و و گناه و گناه و و و و گناه و گناه و و و و و و گناه و گناه و گناه و و گناه و گناه و گناه و و و و و گناه و گناه و و و و و و و و و و و و و و و و و گناه و و و و و گناه و گناه$[-1, 1]$... داخل
- **Relative position:**موقعیت$p+k$کدگذاری می تواند به عنوان موقعیت نشان داده شود$p$处编码的线性函数――模型 可以学习关注相对位置――

### ارتباط با سی ان ان

لایه کنولسیون از طریق یک سیگنال یا تصویر بالا滑动 یک فیلتر یاد گرفته شده (کرنل) ، خواهد شد به ورودی استفاده شود.

بر اساس نظریه کنولوشن، این برابر به:
1. برای وارد کردن  اجرای FFT
2. برای هسته  اجرای FFT
3. در دامنه فرکانس در میان ضرب
4. برای انجام نتایج IFFT

标准 CNN 实现 استفاده از کنولوشن مستقیم (((برای هسته های کوچک 3x3 更快) 👇 اما برای هسته های بزرگ یا کنولوشن جهانی، روش های مبتنی بر FFT به طور قابل توجهی سریع تر است. برخی از معماری ها (((به عنوان مثال FNet) کاملا با FFT 替代 توجه، در$O(N \log N)$و نه$O(N^2)$پیچیدگی 下 دستیابی به دقت رقابت

### طیف ها و فرورتر کوتاه مدت

 FFT می تواند محتوای فرکانس کل سیگنال را ارائه دهد، اما نمی تواند به شما بگوید این فرکانس ها چه زمانی ظاهر می شوند.

فرجام فوریه کوتاه مدت (STFT) 通过 در پنجره های همپوشانی سیگنال ها FFT را برای حل این مشکل محاسبه کنید. نتیجه این است که طیف: یک نمایش 2D است که یک محور آن زمان است، محور دیگر فرکانس است.

```
STFT procedure:
1. Choose a window size (e.g., 1024 samples)
2. Choose a hop size (e.g., 256 samples -- 75% overlap)
3. For each window position:
   a. Extract the windowed segment
   b. Apply a Hann/Hamming window
   c. Compute FFT
   d. Store the magnitude spectrum as one column of the spectrogram
```

طیف ها نمایش استاندارد ورودی مدل های صوتی ML هستند.

### نامگذاری

اگر سیگنال ها 含高于 $f_s/2$فرکانس های (فریکوئنسی نیکوست) ، به سرعت$f_s$نمونه گیری می تواند کپی های نامگذاری شده تولید کند. یک سیگنال 90 هرت از نمونه گیری 100 هرتز به نظر می رسد که کاملا مشابه سیگنال 10 هرتز است. تنها با نمونه ها نمی توان آنها را تشخیص داد.

```
Example:
  True signal: 90 Hz sine wave
  Sampling rate: 100 Hz
  Apparent frequency: 100 - 90 = 10 Hz

  The samples from the 90 Hz signal at 100 Hz sampling rate
  are identical to the samples from a 10 Hz signal.
  No amount of math can recover the original 90 Hz.
```

این است که چرا تبدیل کننده های آنالوگ به دیجیتال شامل فیلترهای ضد الیانس می شوند، در نمونه گیری پیش از انتقال به فرکانس های Nyquist. در ML، هنگامی که فیلترهای مناسب کم گذری در مورد نقشه های ویژگی کاهش نمونه گیری، نامزدی ظاهر می شود. برخی از معماری ها از لایه های جمع بندی ضد الیانس استفاده می کنند تا این مشکل را حل کنند.

### صفر-پادینگ نمی تواند رزولوشن را افزایش دهد

یک اشتباه رایج این است: در FFT پیش از سیگنال  انجام صفر-پادینگ 会提升频率解析──它不会──零-پادینگ 只是在现有频率桶之间插值,让频谱看起来更平滑──但它无法揭示原始样品中不存在的频率细节──

وضوح فرکانس واقعي فقط به زمان مشاهدات بستگی داره$T = N / f_s$باید تفاوت رو تشخیص بده$\Delta f$دو تا فرکانس، حداقل لازم داری$T = 1 / \Delta f$秒的数据──不管多么多做零补,都无法改变这个基本的限制──


```figure
fourier-synthesis
```

## ساختش
### 步骤 1: DFT از ابتدا

$O(N^2)$DFT  مستقیماً از تعریف می آید.

```python
import math

class Complex:
    ...

def dft(x):
    N = len(x)
    result = []
    for k in range(N):
        total = Complex(0, 0)
        for n in range(N):
            angle = -2 * math.pi * k * n / N
            w = Complex(math.cos(angle), math.sin(angle))
            xn = x[n] if isinstance(x[n], Complex) else Complex(x[n])
            total = total + xn * w
        result.append(total)
    return result
```

### 步骤 2: DFT معکوس

ساختار مشابه، معادل 为正،并除以$N$

```python
def idft(X):
    N = len(X)
    result = []
    for n in range(N):
        total = Complex(0, 0)
        for k in range(N):
            angle = 2 * math.pi * k * n / N
            w = Complex(math.cos(angle), math.sin(angle))
            total = total + X[k] * w
        result.append(Complex(total.real / N, total.imag / N))
    return result
```

### 步骤 3: FFT (کولی-تکی)

FFT تکراری 要求长度为 2 的──拆分为 genap 和 odd,递归, سپس با استفاده از عوامل تدویدل 合并──

```python
def fft(x):
    N = len(x)
    if N <= 1:
        return [x[0] if isinstance(x[0], Complex) else Complex(x[0])]
    if N % 2 != 0:
        return dft(x)

    even = fft([x[i] for i in range(0, N, 2)])
    odd = fft([x[i] for i in range(1, N, 2)])

    result = [Complex(0)] * N
    for k in range(N // 2):
        angle = -2 * math.pi * k / N
        twiddle = Complex(math.cos(angle), math.sin(angle))
        t = twiddle * odd[k]
        result[k] = even[k] + t
        result[k + N // 2] = even[k] - t
    return result
```

### 步骤 4: کمک کننده های تجزیه و تحلیل طیف

```python
def power_spectrum(X):
    return [xk.real ** 2 + xk.imag ** 2 for xk in X]

def convolve_fft(x, h):
    N = len(x) + len(h) - 1
    padded_N = 1
    while padded_N < N:
        padded_N *= 2

    x_padded = x + [0.0] * (padded_N - len(x))
    h_padded = h + [0.0] * (padded_N - len(h))

    X = fft(x_padded)
    H = fft(h_padded)

    Y = [xk * hk for xk, hk in zip(X, H)]

    y = idft(Y)
    return [y[n].real for n in range(N)]
```

## استفاده کن
در واقع، با استفاده از FFT های numpy، از کتابخانه های C بسیار بهینه شده پشتیبانی می شود.

```python
import numpy as np

signal = np.sin(2 * np.pi * 5 * np.arange(256) / 256)
spectrum = np.fft.fft(signal)
freqs = np.fft.fftfreq(256, d=1/256)

power = np.abs(spectrum) ** 2

positive_freqs = freqs[:len(freqs)//2]
positive_power = power[:len(power)//2]
```

برای پنجره ها و تحلیل های فراوانی:

```python
from scipy.signal import windows, stft

window = windows.hann(256)
windowed = signal * window
spectrum = np.fft.fft(windowed)
```

 برای کنولوشن:

```python
from scipy.signal import fftconvolve

result = fftconvolve(signal, kernel, mode='full')
```

برای طیف ها:

```python
from scipy.signal import stft

frequencies, times, Zxx = stft(signal, fs=sample_rate, nperseg=256)
spectrogram = np.abs(Zxx) ** 2
```

شکل طیف ماتریکس (n_frequencies, n_time_frames) است. هر یک از خطوط یک پنجره زمان است.

## تحویلش بده
运行 `code/fourier.py`生成 `outputs/prompt-spectral-analyzer.md`

## تمرین
1. **Pure tone identification。**创建 یک سیگنال که شامل یک موج سینوسی واحد با فرکانس ناشناخته است ((1 تا 50 هرتز 之间) با نمونه گیری 128 هرتز 1 ثانیه استفاده کنید.

2. **FFT vs DFT verification。**生成一个长度为64的随机信号――同时计算 DFT($O(N^2){}$) و FFT。 تایید تمام معادلات در 1e-10 以内匹配。 در طول 256、512、1024 و 2048 سیگنال ها 上分别计时两个函数。 رسم DFT زمان و FFT زمان تناسب。

3. **Convolution theorem proof by example。**创建信号 x = [1, 2, 3, 4, 0, 0, 0, 0] 和 فیلتر h = [1, 1, 1, 0, 0, 0, 0, 0]──直接计算它们的圆形卷曲 (圈圈)──然后通过FFT 计算(转换、乘、逆转变)──验证结果匹配──现在通过适当的零执行线形卷曲──

4. **Windowing effects。**创建 یک سیگنال، آن است 10 هرتز و 12 هرتز ((( بسیار نزدیک) دو امواج سینوس از و٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

5. **Positional encoding analysis。**为 d_model = 128 和 max_pos = 512 生成 سینوسوائیدل موقعیت کد گذاری¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬$(p_1, p_2)$, محاسبه آنها کد گذاری از نقطه محصول ∙ توضیح نقطه محصول تنها بستگی دارد$\lvert p_1 - p_2 \rvert$، بدون وابستگی به موقعیت های مطلق... با افزایش فاصله، نقطه محصول چه اتفاقی می افتد؟

### 提示

**练习 1。**در يک ثانيه از اين رو به 128 بار ميگي$k$برای$k$Hz، بنابراین برای فرکانس عدد کامل، شاخص بیشترین ارزش بین بین 1 تا 63 این است که این فرکانس باشد.`generate_signal`و`magnitude_spectrum` پس از اضافه شدن صدا، بررسی کنید که آیا حداکثر ارزش هنوز هم در همان سطل قرار دارد، در حالی که ارزش سایر سطل ها افزایش یافته است

**练习 2。**استفاده از 2 次长度, چون `fft`会将信号对半拆分――对全部系数 检查 `max(abs(a - b))`◊ زمان مصرفی نسبت به$N / \log_2 N$增长。

**练习 3。**برای پیچ و پیچ دایره ای، دست حساب$n$= 0 、1 、2 时的$y[n] = \sum_k h[k] x[(n-k) \bmod 8]$,并比较`convolve_direct`و`convolve_fft`طول پیچ خطی 4 + 3 - 1 = 6 است، بنابراین ابتدا طول 8 را بررسی کنید که آیا کافی است یا خیر.

**练习 4。**استفاده کنید`hann_window``hamming_window``apply_window`و`power_spectrum`، و آمار 9 تا 13 هرتز بین چند نقطه از اوج های جدا شده وجود دارد. 10 هرتز و 12 هرتز در 1 ثانیه به طور مناسبی تمام چرخه ها را تکمیل می کنند، بنابراین بدون اضافه کردن پنجره ممکن است به نظر برسد بهترین.

**练习 5。**استفاده کنید`positional_encoding(pos, 128)`计算 هر کد گذاری──比较位置 (0, 10) 的点 product 和位置 (100, 110) 的点 product: تفاوت هر دو باید در حدود 1e-10 以内 باشد. سپس یک $p_1$, نقشه برداری نقطه محصول 随 $\lvert p_1 - p_2 \rvert$变化的曲线――

## 关键术语
| Term | What it means |
|------|---------------|
| DFT (Discrete Fourier Transform) | 将 $N$ 个 time-domain samples 转换为 $N$ 个 frequency-domain coefficients。每个 coefficient 都是与该 frequency 上 complex sinusoid 的 correlation |
| FFT (Fast Fourier Transform) | 用于计算 DFT 的 $O(N \log N)$ algorithm。Cooley-Tukey algorithm 递归拆分 even/odd indices |
| Inverse DFT | 从 frequency coefficients 重建 time-domain signal。公式与 DFT 相同，但 exponent sign 相反，并带有 $1/N$ scaling |
| Frequency bin | DFT output 中的每个 index $k$ 表示 frequency $k f_s/N$ Hz。"bin" 是离散的 frequency slot |
| DC component | $X[0]$，zero-frequency coefficient。与 signal mean 成比例 |
| Nyquist frequency | $f_s/2$，在 sampling rate $f_s$ 下可表示的最大 frequency。高于它的 frequencies 会 alias |
| Power spectrum | $\lvert X[k] \rvert^2$，每个 frequency coefficient 的 squared magnitude。显示 energy 在 frequencies 上的分布 |
| Phase spectrum | $\angle X[k]$，每个 frequency component 的 phase offset。在 analysis 中通常会忽略 |
| Spectral leakage | 将 non-periodic signal 当作 periodic 处理导致的虚假 frequency content。可通过 windowing 减少 |
| Window function | 在 DFT 前应用的 tapering function（Hann、Hamming、Blackman），用于减少 spectral leakage |
| Twiddle factor | FFT butterfly computation 中用于合并 sub-DFTs 的 complex exponential $e^{-2\pi i k/N}$ |
| Convolution theorem | time domain 中的 convolution 等于 frequency domain 中的 pointwise multiplication。它是 signal processing 和 CNNs 的基础 |
| Circular convolution | signal 会 wrap around 的 convolution。这是 DFT 自然计算的内容 |
| Linear convolution | 没有 wraparound 的标准 convolution。通过在 DFT 前 zero-padding 实现 |
| Parseval's theorem | 总 energy 在 Fourier transform 中保持不变。$\sum \lvert x[n] \rvert^2 = \frac{1}{N} \sum \lvert X[k] \rvert^2$ |
| Aliasing | 当 sampling rate 不足时，高于 Nyquist 的 frequencies 表现为较低 frequencies |

## 延伸阅读
- [Cooley & Tukey: An Algorithm for the Machine Calculation of Complex Fourier Series (1965)](https://www.ams.org/journals/mcom/1965-19-090/S0025-5718-1965-0178586-1/)-  تغییر کامپیوتر 论文
- [3Blue1Brown: But what is the Fourier Transform?](https://www.youtube.com/watch?v=spUNpyF58BY)-  درباره بهترین راه حل های قابل مشاهده تحول فوریه
- [Lee-Thorp et al.: FNet: Mixing Tokens with Fourier Transforms (2021)](https://arxiv.org/abs/2105.03824)- در ترانسفورماتور ها در مورد خود توجه
- [Smith: The Scientist and Engineer's Guide to Digital Signal Processing](http://www.dspguide.com/)- 免费在线教材,深入覆盖 FFT, پنجره سازی و تجزیه و تحلیل طیف
- [Vaswani et al.: Attention Is All You Need (2017)](https://arxiv.org/abs/1706.03762)- از فرکانس فوريور تجزیه شده است  ارسال شده سینوسوائید کد گذاری موقعیت
- [Radford et al.: Whisper (2022)](https://arxiv.org/abs/2212.04356)- استفاده از طیف های مرادی  به عنوان نمایشگر ورودی تشخیص صحبت
