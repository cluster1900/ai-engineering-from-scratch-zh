# نظریه اطلاعات

> نظریه اطلاعات  اندازه گیری تعجب―  عملکردهای از دست دادن 建立在之之上―

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 1, Lesson 06 (Probability)
**Time:** ~60 分钟

## هدف یادگیری

- از صفر محاسبه انتروپی٬ انتروپی کراس و انحراف KL، و توضیح رابطه بین آنها
- 推导为什么 حداقل کردن از دست دادن انترپی متقابل 等价在最大化 log-probability
- 计算 ویژگی ها و اطلاعات متقابل بین هدف، برای ترتیب اهمیت ویژگی
- 将混乱 解释为语言模型 从中选择的有效词汇库大小

## 问题

هر مدل طبقه بندی در تمرین شما در میان همه قرار می گیرد`CrossEntropyLoss()` شما در هر مقاله زبان مدل  در مقالات می بینید  پیچیدگی شما در VAEs٬ جوش و RLHF می بینید که KL تفاوت است.

نظریه اطلاعات به شما ارائه می دهد استدلال عدم قطعیت ٬ فشرده سازی و زبان پیش بینی٬ کلاود شانون در سال 1948 آن را اختراع کرد، برای حل مسائل ارتباطی٬ نتایج اثبات، آموزش شبکه عصبی٬ همچنین یک مشکل ارتباطی: مدل 正试图通过 آموخته شده وزن 组成 

این درس از صفر به هر فرمولی می پردازد، اجازه دهید ببینید که از کجا آمده و چرا موثر هستند.

## 概念

### 信息量(سررسي)

وقتی اتفاقی که ممکن نیست اتفاق بیفتد، اطلاعات بیشتری را همراهی می کند.

概率为$p$حجم اطلاعات مربوط به این حادثه:

```math
I(x) = -\log(p(x))
```

استفاده از دو تا به عنوان یک لقب حاصل می شود. استفاده از یک لقب طبیعی حاصل می شود.

```
Event              Probability    Surprise (bits)
Fair coin heads    0.5            1.0
Rolling a 6        0.167          2.58
1-in-1000 event    0.001          9.97
Certain event      1.0            0.0
```

معلومه که اتفاقي داره اتفاق ميفته

### انتروپیا (در میانگین میزان)

انتروپیا یک توزیع است که انتظارات همه نتایج ممکن را تحت تاثیر قرار می دهد.

```math
H(P) = -\sum_{x} p(x) \log(p(x))
```

公平硬币对二元变量 具有最大的 ентропия:1位──偏置硬币(99% 正面) دارای انترپی پایین:0.08位──你已经知道会发生什么,因此每次抛几乎不会告诉你任何信息──

```math
\begin{aligned}
\text{公平硬币：} \quad & H = -(0.5 \log_2(0.5) + 0.5 \log_2(0.5)) = 1.0 \text{ bit} \\
\text{偏置硬币：} \quad & H = -(0.99 \log_2(0.99) + 0.01 \log_2(0.01)) = 0.08 \text{ bits}
\end{aligned}
```

انتروپيا تقسيمي را اندازه مي گيرد. در اين قسمت عدم قطعيت قابل تحديد هست.

### کراس-انترپی (شما هر روز استفاده از عملکرد از دست دادن)

انترپی متقابل  اندازه گیری در توزیع استفاده$Q$برای کده ی واقعی از توزیع$P$در واقع، عجب بودن متوسط

```math
H(P, Q) = -\sum_{x} p(x) \log(q(x))
```

$P$.این توزیع واقعی است$Q$.اين پيش بيني هاي مدل توست$Q$با$P$کاملاً مطابقت داره، انترپيا کراس مثل انترپياست. هر چيزي که با هم مطابقت نداشته باشه، باعث ميشه که بزرگ بشه.

در طبقه بندی،$P$این یک متری گرم است که احتمال کلاس واقعی را به 1، سایر تمام ها به 0 می رساند.

```math
H(P, Q) = -\log(q(\text{true\_class}))
```

این است که طبقه بندی کامل از دست دادن کرس-انترپی 公式―― حداکثر کردن احتمال پیش بینی درست کلاس――

### KL تفاوت (مسافت بین توزیع ها)

تفاوت KL 衡量使用 $Q$نه$P$چند تا تعجب اضافه اي به همراه خواهد داشت

```math
\begin{aligned}
D_{KL}(P \,\|\, Q) &= \sum_{x} p(x) \log(p(x) / q(x)) \\
&= H(P, Q) - H(P)
\end{aligned}
```

انترپی کراس اینترپی به علاوه کلوارژن است. به دلیل اینترپی توزیع واقعی در طول تمرین، اینترپی کراس اینترپی را به حداقل رسانی می رساند.

تفاوت KL 不是对称的:$D_{KL}(P \Vert Q) \ne D_{KL}(Q \Vert P)$✿این یک متریک واقعی فاصله نیست✿

### اطلاعات متقابل

اطلاعات متقابل  اندازه گیری می دانند که یک متغیر 能 به شما یک متغیر دیگر بگوید 多少信息。

```math
\begin{aligned}
I(X; Y) &= H(X) - H(X \mid Y) \\
&= H(X) + H(Y) - H(X, Y)
\end{aligned}
```

اگه$X$و$Y$独立, اطلاعات متقابل 为零. 知道其中 یک به شما هیچ اطلاعات دیگری نمی گوید. اگر آنها کاملا مرتبط باشند, اطلاعات متقابل مانند انتروپی یک متغیر است.

در انتخاب ویژگی ها، اطلاعات متقابل بین ویژگی و هدف ها بالا، به این معنی است که این ویژگی دارای اطلاعات متقابل است.

### انتروپی مشروط

$H(Y \mid X)$衡量观察到$X$بعد، درباره$Y$هنوزم چند تا عدم قطعيت باقي مانده

```math
H(Y \mid X) = H(X,Y) - H(X)
```

دو طرف:
- اگه$X$完全决定 $Y$پس$H(Y \mid X) = 0$✿ میدونم$X$درباره ی$Y$                                                                                                                                                                                                                                                              $X$= درجه حرارت درجه حرارت$Y$= درجه حرارت و درجه حرارت
- اگه$X$برای$Y$هيچ اطلاعاتي نداره، پس$H(Y \mid X) = H(Y)$✿ میدونم$X$完全不会 کاهش عدم اطمینان شما. مثال:$X$= 抛硬币结果$Y$= هوا فردا

انتروپی مشروط 始终非负,并且永远不超过 $H(Y)$:

```math
0 \le H(Y \mid X) \le H(Y)
```

در یادگیری ماشین، انتروپی مشروط در درختان تصمیم در میان وجود دارد. در هر تقسیم، الگوریتم می تواند انتخاب کند.$H(Y \mid X)$کمترین ویژگی$X$، یعنی از برچسب ها حذف$Y$آخرین ویژگی عدم اطمینان:

### انتروپ مشترک

$H(X,Y)$آره$X$و$Y$انتروپيه توزیع مفاصل

```math
H(X,Y) = -\sum_{x} \sum_{y} p(x,y) \log(p(x,y))
```

关键性质:

```math
H(X,Y) \le H(X) + H(Y)
```

وقتی$X$و$Y$独立时等号成立──如果它们共享信息, 联合 Entropy 就小于各自的 Entropy 之和──这个缺失的 Entropy 正是相互信息──

```mermaid
graph TD
    subgraph "Information Venn Diagram"
        direction LR
        HX["H(X)"]
        HY["H(Y)"]
        MI["I(X;Y)<br/>Mutual<br/>Information"]
        HXgY["H(X|Y)<br/>= H(X) - I(X;Y)"]
        HYgX["H(Y|X)<br/>= H(Y) - I(X;Y)"]
        HXY["H(X,Y) = H(X) + H(Y) - I(X;Y)"]
    end

    HXgY --- MI
    MI --- HYgX
    HX -.- HXgY
    HX -.- MI
    HY -.- MI
    HY -.- HYgX
    HXY -.- HXgY
    HXY -.- MI
    HXY -.- HYgX
```

این روابط:
- $H(X,Y) = H(X) + H(Y \mid X) = H(Y) + H(X \mid Y)$
- $I(X;Y) = H(X) - H(X \mid Y) = H(Y) - H(Y \mid X)$
- $H(X,Y) = H(X) + H(Y) - I(X;Y)$

### اطلاعات متقابل ((عمق غوطه)

اطلاعات متقابل$I(X;Y)$量化知道一个变量会减少对另一个变量多少不确定性――

```math
\begin{aligned}
I(X;Y) &= H(X) - H(X \mid Y) \\
&= H(Y) - H(Y \mid X) \\
&= H(X) + H(Y) - H(X,Y) \\
&= \sum_{x} \sum_{y} p(x,y) \log\left(\frac{p(x,y)}{p(x) \, p(y)}\right)
\end{aligned}
```

جنس:
- $I(X;Y) \ge 0$هميشه وجود داره. نگاه کردن به چيزي هرگز باعث نمي شه اطلاعاتت رو از دست بدي.
- فقط همین الان$X$و$Y$استقلال$I(X;Y) = 0$
- $I(X;Y) = I(Y;X)$                                                                                                                                                                                                                                                              
- $I(X;X) = H(X)$ یک متغیر با خود به اشتراک گذاشتن تمام اطلاعات

**用于 feature selection 的 mutual information。**در ML، ویژگی هایی که شما می خواهید برای هدف داشته باشید دارای مقدار اطلاعات است. اطلاعات متقابل به شما یک روش با اصول برای ترتیب ویژگی ها ارائه می دهد:

1. برای هر ویژگی$X_i$,计算 $I(X_i; Y)$، از جمله$Y$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
2. 按MI امتیاز 排序 ویژگی ها
3. 保留前 $k$ویژگی های...

این برای هر رابطه ای بین ویژگی و هدف: خطی، غیر خطی، یکمنی یا دیگر روابط کاربرد دارد. ارتباط شخصی تنها می تواند روابط خطی را ضبط کند.

| Method | Detects | Computational cost | Handles categorical? |
|--------|---------|-------------------|---------------------|
| Pearson correlation | Linear relationships | $O(n)$ | No |
| Spearman correlation | Monotonic relationships | $O(n \log n)$ | No |
| Mutual information | 任意 statistical dependency | $O(n \log n)$ with binning | Yes |

### نرم کردن برچسب و کراس انترپی

标准 طبقه بندی استفاده از اهداف سخت:[0, 0, 1, 0]── احتمالات کلاس واقعی = 1,其他全部 = 0──

```math
\text{soft\_target} = (1 - \epsilon) \cdot \text{hard\_target} + \epsilon / \text{num\_classes}
```

وقتی$\epsilon = 0.1$و 4 کلاس وجود داره:
- هدف سخت: [0, 0, 1, 0]
- هدف نرم: [0.025, 0.025, 0.925, 0.025]

از تئوری اطلاعات 视角看, برچسب نرم کردن  افزایش انتروپی توزیع هدفها。 انتروپی هدف های سخت و داغ به طور کلی به طور غیر یقینی است٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

چرا اين کمک ميکنه؟
- 防止 مدل 将 logits 推向极端值 ((在交叉内, 需要完美匹配一个热点目标 需要无限大的 logits)
- 作为规范化: مدل 不能100% اعتماد به نفس
-  بهبود کالیبراسیون:预测概率更好地 منعکس کننده عدم اطمینان واقعی
- 缩小 تمرین رفتار و نتیجه گیری  تفاوت بین رفتار

استفاده از نرم کردن برچسب 变为:

```math
L = (1 - \epsilon) \cdot \text{CE}(\text{hard\_target}, \text{prediction}) + \epsilon \cdot H_{\text{uniform}}(\text{prediction})
```

دوم، مجازات دور از یکسره پیش بینی ها، یعنی مستقیم به اعتماد  انجام منظم سازی.

### چرا کراس انترپی هسته ی از دست دادن طبقه بندی است

سه نگاه، یک نتیجه

**Information Theory 视角。**کراس انترپی  اندازه گیری توزیع از طریق استفاده از مدل شما به جای توزیع واقعی  هزینه های زیادی را صرفه جویی کرد.

**Maximum likelihood 视角。**برای$N$个 کلاس های واقعی 为 $y_i$نمونه های آموزش:

```math
\begin{aligned}
\text{似然} &= \prod_i q(y_i) \\
\text{对数似然} &= \sum_i \log(q(y_i)) \\
\text{负对数似然} &= -\sum_i \log(q(y_i))
\end{aligned}
```

آخرین یک خط این است که از دست دادن انترپی کراس است. حداقل کردن انترپی کراس = حداکثر کردن داده های آموزش در مدل شما. احتمال پایین آن.

**Gradient 视角。**کراس انترپی  درباره منطق Gradient 简单地是(پیش بینی - درست) ٬干净、稳定、计算快速٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

### بیتس در مقابل ناتس

تنها تفاوت در این مورد، تعداد پایین ترین تعداد است.

```
log base 2   -> bits      (information theory tradition)
log base e   -> nats      (machine learning convention)
log base 10  -> hartleys  (rarely used)
```

1 nat = $1/\ln(2)$بایت = 1.4427 بایت。PyTorch 和 TensorFlow 默认使用自然log(nats)。

### گیج و گیج

حيرانگي شاخصي از انترپيا هاي متقاطع است. اين به شما ميگه که مدل غير مشخصه.

```math
\begin{aligned}
\text{Perplexity} &= 2^{H(P,Q)} \quad \text{（使用 bits 时）} \\
\text{Perplexity} &= e^{H(P,Q)} \quad \text{（使用 nats 时）}
\end{aligned}
```

از نظر متوسط، مثل اینکه باید از 50 توکن بعدی انتخاب کنید، از میان متوسط انتخاب کنید.

GPT-2 در معیار های معمول بالا به حدود 30 درجه ی پیچیدگی می رسد.


```figure
entropy-kl
```

## ساختش

### 第1 步:محتوی اطلاعات و انتروپیا

```python
import math

def information_content(p, base=2):
    if p <= 0 or p > 1:
        return float('inf') if p <= 0 else 0.0
    return -math.log(p) / math.log(base)

def entropy(probs, base=2):
    return sum(
        p * information_content(p, base)
        for p in probs if p > 0
    )

fair_coin = [0.5, 0.5]
biased_coin = [0.99, 0.01]
fair_die = [1/6] * 6

print(f"Fair coin entropy:   {entropy(fair_coin):.4f} bits")
print(f"Biased coin entropy: {entropy(biased_coin):.4f} bits")
print(f"Fair die entropy:    {entropy(fair_die):.4f} bits")
```

### 步骤 2: انترپی متقابل و انحراف KL

```python
def cross_entropy(p, q, base=2):
    total = 0.0
    for pi, qi in zip(p, q):
        if pi > 0:
            if qi <= 0:
                return float('inf')
            total += pi * (-math.log(qi) / math.log(base))
    return total

def kl_divergence(p, q, base=2):
    return cross_entropy(p, q, base) - entropy(p, base)

true_dist = [0.7, 0.2, 0.1]
good_model = [0.6, 0.25, 0.15]
bad_model = [0.1, 0.1, 0.8]

print(f"Entropy of true dist:     {entropy(true_dist):.4f} bits")
print(f"CE (good model):          {cross_entropy(true_dist, good_model):.4f} bits")
print(f"CE (bad model):           {cross_entropy(true_dist, bad_model):.4f} bits")
print(f"KL divergence (good):     {kl_divergence(true_dist, good_model):.4f} bits")
print(f"KL divergence (bad):      {kl_divergence(true_dist, bad_model):.4f} bits")
```

### 步骤 3: کراس انترپی به عنوان یک از دست دادن طبقه بندی

```python
def softmax(logits):
    max_logit = max(logits)
    exps = [math.exp(z - max_logit) for z in logits]
    total = sum(exps)
    return [e / total for e in exps]

def cross_entropy_loss(true_class, logits):
    probs = softmax(logits)
    return -math.log(probs[true_class])

logits = [2.0, 1.0, 0.1]
true_class = 0

probs = softmax(logits)
loss = cross_entropy_loss(true_class, logits)

print(f"Logits:      {logits}")
print(f"Softmax:     {[f'{p:.4f}' for p in probs]}")
print(f"True class:  {true_class}")
print(f"Loss:        {loss:.4f} nats")
print(f"Perplexity:  {math.exp(loss):.2f}")
```

### 步骤 4: انترپی متقابل برابر به احتمال منفی ثبت

```python
import random

random.seed(42)

n_samples = 1000
n_classes = 3
true_labels = [random.randint(0, n_classes - 1) for _ in range(n_samples)]
model_logits = [[random.gauss(0, 1) for _ in range(n_classes)] for _ in range(n_samples)]

ce_loss = sum(
    cross_entropy_loss(label, logits)
    for label, logits in zip(true_labels, model_logits)
) / n_samples

nll = -sum(
    math.log(softmax(logits)[label])
    for label, logits in zip(true_labels, model_logits)
) / n_samples

print(f"Cross-entropy loss:      {ce_loss:.6f}")
print(f"Negative log-likelihood: {nll:.6f}")
print(f"Difference:              {abs(ce_loss - nll):.2e}")
```

### مرحله 5: اطلاعات متقابل

```python
def mutual_information(joint_probs, base=2):
    rows = len(joint_probs)
    cols = len(joint_probs[0])

    margin_x = [sum(joint_probs[i][j] for j in range(cols)) for i in range(rows)]
    margin_y = [sum(joint_probs[i][j] for i in range(rows)) for j in range(cols)]

    mi = 0.0
    for i in range(rows):
        for j in range(cols):
            pxy = joint_probs[i][j]
            if pxy > 0:
                mi += pxy * math.log(pxy / (margin_x[i] * margin_y[j])) / math.log(base)
    return mi

independent = [[0.25, 0.25], [0.25, 0.25]]
dependent = [[0.45, 0.05], [0.05, 0.45]]

print(f"MI (independent): {mutual_information(independent):.4f} bits")
print(f"MI (dependent):   {mutual_information(dependent):.4f} bits")
```

## استفاده کن

استفاده از NumPy برای بیان مفهوم مشابه، به همین ترتیب در عمل استفاده می کنید:

```python
import numpy as np

def np_entropy(p):
    p = np.asarray(p, dtype=float)
    mask = p > 0
    result = np.zeros_like(p)
    result[mask] = p[mask] * np.log(p[mask])
    return -result.sum()

def np_cross_entropy(p, q):
    p, q = np.asarray(p, dtype=float), np.asarray(q, dtype=float)
    mask = p > 0
    return -(p[mask] * np.log(q[mask])).sum()

def np_kl_divergence(p, q):
    return np_cross_entropy(p, q) - np_entropy(p)

true = np.array([0.7, 0.2, 0.1])
pred = np.array([0.6, 0.25, 0.15])
print(f"Entropy:    {np_entropy(true):.4f} nats")
print(f"Cross-ent:  {np_cross_entropy(true, pred):.4f} nats")
print(f"KL div:     {np_kl_divergence(true, pred):.4f} nats")
```

تو از صفر ساخت`torch.nn.CrossEntropyLoss()` آنچه در داخل انجام می شود٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

## تمرین

1. 假设英文字母表服从统一分布 (26 个字母) ، انترپیه آن را محاسبه کنید.

2. 某模型对真级为 1 نمونه 输出logits [5.0, 2.0, 0.5]──手算交叉输入输出logits,然后用你的`cross_entropy_loss`عملکرد 验证... چه جور لوگیت هایی باعث صفر از دست دادن می شود؟

3. ثابت کن که تفاوت KL نه هم با هم است. انتخاب دو توزیع$P$و$Q$,计算 $D_{KL}(P \Vert Q)$و$D_{KL}(Q \Vert P)$توضیح بده چرا فرق دارن

4. 构建一个函数,为一段符号预测 序列计算困难――给定一个由 (true_token_index, predicted_logits) زوج 组成的列表,返回该序列的困难――

### 提示

**练习 1。**با استفاده از 26 درجه احتمالي`entropy`، نتیجه باید برای$\log_2 26 \approx 4.70$بایت ها٬ فرکانس واقعی حرف ها متمایز نیست، بنابراین استفاده از فرکانس واقعی باید کمتر باشد٬

**练习 2。**به حساب`softmax`, احتمال دوباره بر روی شاخص 1$-\ln$,并与 `cross_entropy_loss(1, logits)`مقایسه: دو مورد باید نزدیک به 3.06 باشد. تنها زمانی که منطق کلاس 1 از دو مورد دیگر بزرگتر باشد، خسارت به 0 نزدیک می شود.

**练习 3。**استفاده از شکل های مختلف دو تقسیم کوچک، به عنوان مثال$P = [0.9, 0.1]$و$Q = [0.5, 0.5]$، به دو ترتیب استفاده می کنه`kl_divergence`◊ دو ارزش باید متفاوت باشند، زیرا هر جهت توزیع با ارزش افزوده در زمان استفاده از عدد متفاوت است.

**练习 4。**برای هر یک از این حساب ها`cross_entropy_loss(true_token_index, predicted_logits)`,                                `perplexity`✿ استفاده می کنم$V$个标志 上的均 logits 检验:لشکشکاری 必须为 $V$

## 关键术语

| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Information content | “Surprise” | 编码一个事件所需的 bits（或 nats）数量：$-\log(p)$ |
| Entropy | “Randomness” | 一个 distribution 中所有 outcomes 的平均 surprise。衡量不可约 uncertainty。 |
| Cross-entropy | “The loss function” | 使用 model distribution $Q$ 编码来自 true distribution $P$ 的事件时的平均 surprise。 |
| KL divergence | “Distance between distributions” | 使用 $Q$ 而不是 $P$ 所浪费的额外 bits。等于 cross-entropy 减 entropy。不是对称的。 |
| Mutual information | “How related are $X$ and $Y$” | 知道 $Y$ 后，关于 $X$ 的 uncertainty 减少量。为零表示独立。 |
| Softmax | “Turn logits into probabilities” | 取指数并归一化。将任意 real-valued vector 映射为有效 probability distribution。 |
| Perplexity | “How confused the model is” | Cross-entropy 的指数。model 在每一步从中选择的有效 vocabulary size。 |
| Bits | “Shannon's unit” | 使用以 2 为底的 log 衡量的信息。一个 bit 解决一次公平抛硬币。 |
| Nats | “ML's unit” | 使用 natural log 衡量的信息。PyTorch 和 TensorFlow 默认使用。 |
| Negative log-likelihood | “NLL loss” | 对 one-hot labels 来说，与 cross-entropy loss 完全相同。最小化它会最大化正确 predictions 的概率。 |

## 延伸阅读

- [Shannon 1948: A Mathematical Theory of Communication](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf)- اصل مقال، تا امروز هنوز هم آسان خواندن
- [Visual Information Theory (Chris Olah)](https://colah.github.io/posts/2015-09-Visual-Information/)- بهترین توضیح قابل مشاهده برای انترپی و انحراف KL
- [PyTorch CrossEntropyLoss docs](https://pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html)- چارچوب  چگونه محتوای شما را به کار ببرید
