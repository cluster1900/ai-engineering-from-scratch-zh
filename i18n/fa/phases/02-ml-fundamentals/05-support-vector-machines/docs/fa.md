# ماشین های ویکتور پشتیبانی

> در میان دو دسته بزرگ ترین خیابان را پیدا کنید.

**Type:** Build
**Language:**پیتون
**先修要求：**مرحله 1 ((درسه های 08 بهینه سازی، 14 استاندارد و فاصله، 18 بهینه سازی مخلوط)
**Time:** ~90 分钟

## هدف یادگیری
- استفاده از خستگی پیچ و فرمول اولیه بالا از گرادینت پایین رفتن، از صفر تحقق یک SVM خطی
-  توضیح اصول حداکثر مارژین،并 از آموزش خوب مدل شناسایی بردار های پشتیبانی
- مقایسه کرکره های خطی، چندگانه و RBF، و توضیح ترفند کرکره  چگونه از نمایش های بلند بلند جلوگیری کنیم
-  ارزیابی توسط پارامتر C  کنترل بین عرض مارژین و اشتباهات طبقه بندی 

## 问题
شما دو دسته از نقاط داده دارید، نیاز به یک خط مستقیم دارید یا یک خط بالا (هایپرپلین) برای جدا کردن آنها دارید. ممکن است خطوط زیادی وجود داشته باشد که می توانید انجام دهید. کدام یک را انتخاب کنید؟

选择边缘 最大的那一条──边缘是决定边界与两侧最近数据点之间的距离──宽的边缘意味着分类者更有信心,并且能更好地概括到未见数据──

این intuition به ماشین های ویکتور پشتیبانی منجر شد، که یکی از بهترین الگوریتم های ریاضیات در ML است. SVM ها قبل از یادگیری عمیق، یک روش طبقه بندی غالب بودند و در میان مسائل کوچک داده ها، و همچنین نیاز به اصول و درک کامل، هنوز بهترین انتخاب هستند.

SVM ها  مستقیما به مرحله اول متصل می شوند: بهینه سازی یک شکل است. (درسی 18) ، مارجن با استفاده از معیارها برای اندازه گیری (درسی 14) ، در حالی که ترفند هسته ای از محصولات نقطه ای استفاده می کند، در واقع در شرایط محاسبه فضای بالا، مرز های غیر خطی را پردازش می کند.

## 概念
### بزرگترین طبقه بندی کننده

برچسب های مشخصی$y_i \in \lbrace -1, +1 \rbrace$و متریزهای ویژگی$x_i$از داده های خطی جدا شده، ما می خواهیم یک سطح فوق العاده پیدا کنیم$w^T x + b = 0$از کلاس جدا شدن

$x_i$فاصله تا سطح بالا:

```math
\text{距离} = \frac{\lvert w^T x_i + b \rvert}{\lVert w \rVert}
```

برای حق با$y_i (w^T x_i + b) > 0$◊ مارجن دو برابر فاصله نقطه نزدیک از سطح بالا تا نقطه ی دیگر است.

```mermaid
graph LR
    subgraph Margin
        direction TB
        A["w^T x + b = +1"] ~~~ B["w^T x + b = 0"] ~~~ C["w^T x + b = -1"]
    end
    D["+ class points"] --> A
    E["- class points"] --> C
    B --- F["Decision boundary"]
```

مشکل بهینه سازی:

```math
\begin{aligned}
\text{最大化} \quad & \frac{2}{\lVert w \rVert} \quad \text{（间隔宽度）} \\
\text{约束为} \quad & y_i (w^T x_i + b) \ge 1 \quad \text{对于所有 } i
\end{aligned}
```

等价地(کم کردن $\lVert w \rVert^2$بهتر است بهینه سازی شود):

```math
\begin{aligned}
\text{最小化} \quad & \frac{1}{2} \lVert w \rVert^2 \\
\text{约束为} \quad & y_i (w^T x_i + b) \ge 1 \quad \text{对于所有 } i
\end{aligned}
```

این یک برنامه مربع خم است٬ این تنها راه حل جهانی دارد٬ درست در مرز های مرزی قرار دارد٬ در میان آن ها$y_i (w^T x_i + b) = 1$) همۀ متری پشتیبانی هستند. آنها تنها نقطه ای هستند که تعیین کننده مرز تصمیم گیری است.

### متری پشتیبانی:关键的少数点

```mermaid
graph TD
    subgraph Classification
        SV1["Support Vector（+ class）<br>y(w'x+b) = 1"] --- DB["Decision Boundary<br>w'x+b = 0"]
        DB --- SV2["Support Vector（- class）<br>y(w'x+b) = 1"]
    end
    O1["其他 + points<br>（不影响 boundary）"] -.-> SV1
    O2["其他 - points<br>（不影响 boundary）"] -.-> SV2
```

بیشتر نقاط آموزشی بدون نیاز به ویکتورهای پشتیبانی مهم هستند. به همین دلیل است که SVM ها در زمان پیش بینی حافظه موثر هستند: شما فقط به ویکتورهای پشتیبانی ذخیره سازی نیاز دارید نه کل مجموعه آموزشی.

تعداد ویکتورهای پشتیبانی نیز نشان دهنده خطای عمومی سازی است. نسبت به اندازه مجموعه داده ها، ویکتورهای پشتیبانی کمتر است و عمومی سازی بهتر است.

### مارژین نرم: استفاده از پارامتر C 处理噪声

داده های واقعی بسیار کمی کاملا قابل جداسازی هستند. برخی نقاط ممکن است در یک طرف خطای مرز، یا در درون مرز قرار بگیرند.

```math
\begin{aligned}
\text{最小化} \quad & \frac{1}{2} \lVert w \rVert^2 + C \sum_i \xi_i \\
\text{约束为} \quad & y_i (w^T x_i + b) \ge 1 - \xi_i \\
& \xi_i \ge 0 \quad \text{对于所有 } i
\end{aligned}
```

متغیر لاقن$\xi_i$衡量点 $i$违反 الهامش $C$ کنترل این معامله:

| $C$ value | Behavior |
|---------|----------|
| Large $C$ | 对 violations 施加重罚。margin 窄，misclassifications 更少。Overfits |
| Small $C$ | 允许更多 violations。margin 宽，misclassifications 更多。Underfits |

$C$                  $C$= بيشتر منظم شدن$C$= 更多 تنظیمات

### خستگی های خستگی:SVM

SVM مارجن نرم می تواند برای بهینه سازی بدون محدودیت نوشته شود:

```math
\text{最小化} \quad \frac{1}{2} \lVert w \rVert^2 + C \sum_i \max(0, 1 - y_i (w^T x_i + b))
```

项 $\max(0, 1 - y_i f(x_i))$این است که در حال از دست دادن بازنویسی است. وقتی نقطه ای درست در طبقه بندی شده و در کنار مرز قرار دارد، آن را برای صفر می گیرد.

```
单个点的 Hinge loss：

loss
  |
  | \
  |  \
  |   \
  |    \
  |     \_______________
  |
  +-----|-----|-------->  y * f(x)
       0     1

当 y*f(x) >= 1 时为 zero loss（正确分类，位于 margin 外）。
当 y*f(x) < 1 时为 linear penalty。
```

مقایسه با خسارت های لجستیک

```math
\begin{aligned}
\text{Hinge：} \quad & \max(0, 1 - y f(x)) && \text{在间隔处硬截断} \\
\text{Logistic：} \quad & \log(1 + \exp(-y f(x))) && \text{平滑，永不精确为零}
\end{aligned}
```

از دست دادن هیج  تولید راه حل های نادر است ((فقط متری پشتیبانی 有非零贡献) ―― از دست دادن منطقی استفاده از تمام نقاط داده―، این باعث می شود SVM در زمان پیش بینی بهتر حافظه-ثابت¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

### 用 گرادینت نزول  آموزش خطی SVM

شما می توانید از کاهش پیچ و جو استفاده کنید به علاوه تنظیم L2 بالا از نزول گرادینت برای آموزش SVM خطی، بدون نیاز به حل QP محدود:

```math
\begin{aligned}
& L(w, b) = \frac{\lambda}{2} \lVert w \rVert^2 + \frac{1}{n} \sum_i \max(0, 1 - y_i (w^T x_i + b)) \\[6pt]
& \text{关于 } w \text{ 的梯度：} \\
& \quad \text{若 } y_i (w^T x_i + b) \ge 1\text{:} \quad \frac{\partial L}{\partial w} = \lambda w \\
& \quad \text{若 } y_i (w^T x_i + b) < 1\text{:} \quad \frac{\partial L}{\partial w} = \lambda w - y_i x_i \\[6pt]
& \text{关于 } b \text{ 的梯度：} \\
& \quad \text{若 } y_i (w^T x_i + b) \ge 1\text{:} \quad \frac{\partial L}{\partial b} = 0 \\
& \quad \text{若 } y_i (w^T x_i + b) < 1\text{:} \quad \frac{\partial L}{\partial b} = -y_i
\end{aligned}
```

این را فرمول اولیه می نامند.$O(n \cdot d)$، از جمله$n$تعداد نمونه ها$d$برای حجم، اسپرس، و همچنین حجم و حجم داده ها، این بسیار سریع است.

### دو شکل و ترفند هسته

مشکل SVM                                                                                                                                                                                                                                                              

```math
\begin{aligned}
\text{最大化} \quad & \sum_i \alpha_i - \frac{1}{2} \sum_{i,j} \alpha_i \alpha_j y_i y_j (x_i \cdot x_j) \\
\text{约束为} \quad & 0 \le \alpha_i \le C \\
& \sum_i \alpha_i y_i = 0
\end{aligned}
```

دوتا فقط مربوط به محصولات نقطه ای بین نقاط داده است$x_i \cdot x_j$✿ این یک کلید است ✿ با کاراکتر هسته$K(x_i, x_j)$√ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √

```math
\begin{aligned}
\text{线性核：} \quad & K(x, z) = x \cdot z \\
\text{多项式核：} \quad & K(x, z) = (x \cdot z + c)^d \\
\text{RBF（高斯核）：} \quad & K(x, z) = \exp(-\gamma \lVert x - z \rVert^2)
\end{aligned}
```

هسته RBF داده ها را به فضای بی نهایت بعدی نقشه برداری می کند. فضای ورودی در نقطه نزدیک، ارزش هسته آن نزدیک به 1 است.

```mermaid
graph LR
    subgraph "Input Space（不可 separable）"
        A["2D 中的 data points<br>circular boundary"]
    end
    subgraph "Feature Space（可 separable）"
        B["更高维中的 data points<br>linear boundary"]
    end
    A -->|"Kernel trick<br>K(x,z) = phi(x).phi(z)"| B
```

در حالت ورود به فضای بالا، محاسبه محصول نقطه در فضای بالا.$D$维中 درجه$d$هسته چندگانه، فضای مشخصی$O(D^d)$ولی$K(x, z)$می تونم$O(D)$时间内计算――

### SVM برای بازپسین (SVR)

بازپسین ویکتور پشتیبانی در اطراف داده ها به یک عرض مناسب است.$\epsilon$نقطه ای در داخل لوله دارای ضرر صفر است.

```math
\begin{aligned}
\text{最小化} \quad & \frac{1}{2} \lVert w \rVert^2 + C \sum_i (\xi_i + \xi_i^*) \\
\text{约束为} \quad & y_i - (w^T x_i + b) \le \epsilon + \xi_i \\
& (w^T x_i + b) - y_i \le \epsilon + \xi_i^* \\
& \xi_i, \xi_i^* \ge 0
\end{aligned}
```

$\epsilon$پارامتر  کنترل عرض لوله¬¬توب 越宽 = متورهای پشتیبانی 越少 = مناسب 更平滑──توب 越窄 = متورهای پشتیبانی 越多 = مناسب 更紧。

### چرا SVM ها به یادگیری عمیق می پردازند و چه زمانی هنوز هم می توانند موفق شوند؟

SVM از اواخر دهه 1990 تا اوایل سال 2010 تسلط بر ML داشت. یادگیری عمیق به دلایل مختلفی از آنها فراتر رفت:

| Factor | SVMs | Deep learning |
|--------|------|---------------|
| Feature engineering | 需要它 | 学习 features |
| Scalability | kernel 为 $O(n^2)$ 到 $O(n^3)$ | 使用 SGD 时每个 epoch 为 $O(n)$ |
| Image/text/audio | 需要 handcrafted features | 从 raw data 学习 |
| Large datasets (>100k) | 慢 | 扩展良好 |
| GPU acceleration | 收益有限 | 巨大加速 |

در این صحنه ها هنوز هم برنده هستند:
- مجموعه داده های کوچک ((۰۰ تا پایین هزاران نمونه)
- 高维 داده های کمیاب (→ ویژگی های TF-IDF 的文本)
- وقتی نیاز به ریاضیات دارید
- وقتی زمان آموزش باید به حداقل برسید
- طبقه بندی دوگانه ساختار مرزهای مشخصی
- تشخیص غیر معمول (SVM یک کلاس)


```figure
svm-margin
```

## ساختش
### 步骤 1: از دست دادن گره و گرادینت

基础―― محاسبه یک دسته از زباله های بسته  و گرادینت آن――

```python
def hinge_loss(X, y, w, b):
    n = len(X)
    total_loss = 0.0
    for i in range(n):
        margin = y[i] * (dot(w, X[i]) + b)
        total_loss += max(0.0, 1.0 - margin)
    return total_loss / n
```

### 步骤 2: SVM خطی از طریق کاهش گرادیان

通过 حداقل کردن کاهش نرمال شدن بازنواز 来训练──不需要QP solver──

```python
class LinearSVM:
    def __init__(self, lr=0.001, lambda_param=0.01, n_epochs=1000):
        self.lr = lr
        self.lambda_param = lambda_param
        self.n_epochs = n_epochs
        self.w = None
        self.b = 0.0

    def fit(self, X, y):
        n_features = len(X[0])
        self.w = [0.0] * n_features
        self.b = 0.0

        for epoch in range(self.n_epochs):
            for i in range(len(X)):
                margin = y[i] * (dot(self.w, X[i]) + self.b)
                if margin >= 1:
                    self.w = [wj - self.lr * self.lambda_param * wj
                              for wj in self.w]
                else:
                    self.w = [wj - self.lr * (self.lambda_param * wj - y[i] * X[i][j])
                              for j, wj in enumerate(self.w)]
                    self.b -= self.lr * (-y[i])

    def predict(self, X):
        return [1 if dot(self.w, x) + self.b >= 0 else -1 for x in X]
```

### 步骤 3: عملکرد هسته

实现 کرکره های خطی、عدد متعدد 和 RBF

```python
def linear_kernel(x, z):
    return dot(x, z)

def polynomial_kernel(x, z, degree=3, c=1.0):
    return (dot(x, z) + c) ** degree

def rbf_kernel(x, z, gamma=0.5):
    diff = [xi - zi for xi, zi in zip(x, z)]
    return math.exp(-gamma * dot(diff, diff))
```

### 步骤 4: شناسایی مرزهای و متورهای پشتیبانی

訓練 بعد، شناسایی کدام نقاط بردار پشتیبانی هستند،并计算 عرض مارجن

```python
def find_support_vectors(X, y, w, b, tol=1e-3):
    support_vectors = []
    for i in range(len(X)):
        margin = y[i] * (dot(w, X[i]) + b)
        if abs(margin - 1.0) < tol:
            support_vectors.append(i)
    return support_vectors
```

完整实现和所有示范 见 `code/svm.py`

## استفاده کن
استفاده از سکیت-علم:

```python
from sklearn.svm import SVC, LinearSVC, SVR
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

clf = Pipeline([
    ("scaler", StandardScaler()),
    ("svm", SVC(kernel="rbf", C=1.0, gamma="scale")),
])
clf.fit(X_train, y_train)
print(f"Accuracy: {clf.score(X_test, y_test):.4f}")
print(f"Support vectors: {clf['svm'].n_support_}")
```

مهم: آموزش SVM  之前始终要 مقیاس ویژگی های شما ⋅SVMs نسبت به شدت ویژگی ها حساس هستند، چون مارژین 取决于 $\lVert w \rVert$، و ویژگی های مقیاس ناپذیر می تواند ساختار هندسی منحرف شود.

对于大数据集,使用 `LinearSVC`(فرومول اولیه، هر دوره 为 $O(n \cdot d)$، به$n$线性) بجای `SVC`(دو شکل)$O(n^2)$تا$O(n^3){}$):

```python
from sklearn.svm import LinearSVC

clf = Pipeline([
    ("scaler", StandardScaler()),
    ("svm", LinearSVC(C=1.0, max_iter=10000)),
])
```

## تمرین
1. 生成 یک مجموعه داده های دو بعدی خطی جدا شده است. آموزش شما LinearSVM,并识别 پشتیبانی ویکتورها.

2. در یک مجموعه داده های سر و صدا بالا$C$از 0.001 تا 1000 تغییر می کند$C$ارزش 绘制 تصمیم گیری مرزها。观察 از مرز گسترده (((غیر مناسب) تا مرز تنگ (((بالای مناسب) 过渡。

3. 创建一个类界限 为圆形(非线性) 的数据集――展示线性 SVM 会失败――计算RBF هسته ماتریکس,并展示类别在内核诱导特征空间中变得分离性――

4. در یک مجموعه داده بالا مقایسه از دست دادن پیچ با از دست دادن لجستیک آموزش یک SVM خطی و بازپسین لجستیک آموزش داده می شود تعداد نقاط آموزشی در هر مدل به حد تصمیم گیری کمک می کند

5. 实现 SVR ((هلاک حساسیت اپسایلون) ✿$y = \sin(x) + \text{噪声}$◊ نقشه پیش بینی 周围的epsilon tube,并突出显示支持向量(tube 外的点)

## 关键术语
| Term | What it actually means |
|------|----------------------|
| Support vectors | 最接近 decision boundary 的 training points。唯一决定 hyperplane 的点 |
| Margin | decision boundary 与最近 support vectors 之间的距离。SVMs 会最大化它 |
| Hinge loss | $\max(0, 1 - y f(x))$。正确分类且位于 margin 外时为零。否则为 linear penalty |
| C parameter | margin width 与 classification errors 之间的 trade-off。Large $C$ = narrow margin，small $C$ = wide margin |
| Soft margin | 通过 slack variables 允许 margin violations 的 SVM formulation。处理 non-separable data |
| Kernel trick | 在不显式映射到高维 feature space 的情况下，计算该空间中的 dot products |
| Linear kernel | $K(x, z) = x \cdot z$。等价于标准 dot product。用于 linearly separable data |
| RBF kernel | $K(x, z) = \exp(-\gamma \Vert x-z \Vert^2)$。映射到 infinite dimensions。学习任意 smooth boundary |
| Polynomial kernel | $K(x, z) = (x \cdot z + c)^d$。映射到 polynomial combinations 的 feature space |
| Dual formulation | SVM problem 的重写形式，只依赖数据点之间的 dot products。支持 kernels |
| SVR | Support Vector Regression。围绕数据拟合 epsilon-tube。tube 内的点具有 zero loss |
| Slack variables | $\xi_i$：衡量一个点违反 margin 的程度。正确分类且位于 margin 外的点为零 |
| Maximum margin | 选择能够最大化到每个类别最近点距离的 hyperplane 的原则 |

## 延伸阅读
- [Vapnik: The Nature of Statistical Learning Theory (1995)](https://link.springer.com/book/10.1007/978-1-4757-3264-1)- 关于SVM و یادگیری آماری
- [Cortes & Vapnik: Support-vector networks (1995)](https://link.springer.com/article/10.1007/BF00994018)- کاغذ اصلی SVM
- [Platt: Sequential Minimal Optimization (1998)](https://www.microsoft.com/en-us/research/publication/sequential-minimal-optimization-a-fast-algorithm-for-training-support-vector-machines/)- 让 SVM آموزش 变得实用 SMO الگوریتم
- [scikit-learn SVM documentation](https://scikit-learn.org/stable/modules/svm.html)- شامل جزئیات اجرای
- [LIBSVM: A Library for Support Vector Machines](https://www.csie.ntu.edu.tw/~cjlin/libsvm/)- 大多数 پیاده سازی SVM  پشت کتابخانه C ++
