# کاهش ابعاد

> ساختار داده های بالا وجود دارد. باید از زاویه درست آن را مشاهده کنید.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 1, Lessons 01（Linear Algebra Intuition）、02（Vectors, Matrices & Operations）、03（Eigenvalues & Eigenvectors）、06（Probability & Distributions）
**Time:** ~90 分钟

## اهداف یادگیری

- از صفر پیاده سازی PCA:مرکز داده ها ٬ محاسبه ماتریس همبستگی ٬ خود ساخت، و انجام پروژه
- استفاده شرح تفاوت تناسب و روش لمب  انتخاب عناصر اصلی
- مقایسه PCA、t-SNE و UMAP در 2D با اثرات ارقام MNIST قابل مشاهده، و توضیح وزن آنها
- استفاده با RBF هسته هسته PCA تقسیم از استاندارد PCA  قابل پردازش ساختار داده های غیر خطی

## مشکل

شما یک نمونه از هر مجموعه داده ای دارید که شامل 784 ویژگی است. شاید این مقدار پیکسل های ارقامی دست نوشته باشد. شاید این سطوح بیان ژن باشد. شاید این علائم رفتار کاربر باشد.

اما این 784 ویژگی بیشتر از آنها ضایع هستند. اطلاعات واقعی در سطح بسیار کوچک وجود دارد. یک "7" دست نوشته شده به 784 عدد مستقل برای توصیف نیاز ندارد.

کاهش ابعاد، سطح کوچکتر را پیدا می کند. این داده های 784 بعدی شما را به 2 یا 10 یا 50 ابعاد فشرده می کند و در عین حال ساختار مهم را حفظ می کند.

## مفهوم

### لعنت ابعاد

高维空间不符合直觉―― با افزایش ابعاد، سه چیز از دست می دهد――

**距离变得没有意义。**در سطح بالا، فاصله بین دو نقطه تصادفی به همان مقدار می رسد. اگر هر نقطه از هر نقطه دیگر به فاصله متفاوت باشد، جستجوی نزدیک ترین همسایه، نتیجه گیری نخواهد کرد.

```
Dimension    Avg distance ratio (max/min between random points)
2            ~5.0
10           ~1.8
100          ~1.2
1000         ~1.02
```

**体积集中在角落。** $d$维 واحد هیپرکوب$2^d$个角── در 100 维, تقریبا تمام حجم ها در کونگادری, دور از مرکز هستند.

**你需要指数级更多的数据。**برای حفظ تراکم نمونه در یک فضا از 2D تا 20D به معنی نیاز دارید$10^{18}$倍的数据―― شما همیشه داده های کافی نخواهید داشت―― کاهش ابعاد باعث می شود که تراکم داده ها به محدوده قابل پردازش بازگردد―

### PCA: مسیرهای مهم را پیدا کنید

تجزیه و تحلیل اصلی اجزای (PCA) می تواند بزرگترین تغییر داده را پیدا کند.

算法:

```
1. Center the data        (subtract the mean from each feature)
2. Compute covariance     (how features move together)
3. Eigendecomposition     (find the principal directions)
4. Sort by eigenvalue     (biggest variance first)
5. Project               (keep top k eigenvectors, drop the rest)
```

چرا از خود ترکیب استفاده کنیم؟ ماتریس همتایی هم متراکی و مثبت نیمه مشخص است. متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریسه ی خود متریزه است.

```mermaid
graph LR
    A["Original data (2D)\nData spread in both\nx and y directions"] -->|"PCA rotation"| B["After PCA\nPC1 captures the elongated spread\nPC2 captures the narrow spread\nDrop PC2 and you lose little info"]
```

- **Before PCA:**ابر داده ها 沿 x و y 两个轴呈对角线扩散
- **After PCA:**坐标系 به دور می رود، باعث می شود PC1 به سمت حداکثر انحرافات باشد ((تراکم گسترش) ، PC2 به سمت حداقل انحرافات باشد ((تراکم گسترش)
- **Dimensionality reduction:** PC2 رو از دست بدهم و داده ها رو به PC1 برسونم

### نسبت تفاوت توضیح داده شده

هر عنصر اصلی بخشی از تنوع کلی را ضبط می کند.

```
Component    Eigenvalue    Explained ratio    Cumulative
PC1          4.73          0.473              0.473
PC2          2.51          0.251              0.724
PC3          1.12          0.112              0.836
PC4          0.89          0.089              0.925
...
```

وقتی که تفاوت توضیح داده شده ی جمع شده  به 0.95  برسد، شما می دانید که این اجزای  ۹۵٪ اطلاعات را ضبط کرده اند.

### انتخاب تعداد اجزای

سه طرح:

1. **Threshold.**نگه داشتن مقدار کافی از اجزای، برای توضیح 90-95% از تفاوت.
2. **Elbow method.**绘制 هر جزء از تفاوت های توضیح داده شده٬ جستجوی نقاط سریع و قابل مشاهده٬
3. **Downstream performance.**استفاده از PCA برای پردازش پیش از انجامش$k$,并测量模型的精度──最佳 $k$ دقت 进入平台期的位置──

### ت-SNE: حفظ محله ها

t-تعمیر همسایه استوکاستیک توزیع شده (t-SNE) برای طراحی قابل مشاهده است.

直觉是: در فضای اولیه، بر اساس فاصله بین نقاط با یکدیگر، توزیع احتمالی محاسبه می شود. نزدیک به نقطه احتمال بالا می رسد. دور به نقطه احتمال پایین می رسد. سپس یک توزیع 2D پیدا می شود که توزیع احتمال مشابه را ایجاد می کند. در 784 طول در میان نقطه همسایه است که در 2D همچنان برای همسایه باقی می ماند.

ویژگی های کلیدی t-SNE:
- غیر خطی: می تواند انواع پیچیده PCA را که قابل پردازش نیست، گسترش دهد.
- ستوکاستیک¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- حيرانگي 参数控制考虑多少邻居(典型范围:5-50)
- 输出中集群  فاصله بین آنها هیچ معنی ندارد٬ فقط集群 ها به طور ذاتی معنی دارند٬
- در مجموعه داده های بزرگ بالا خیلی آهسته است.$O(n^2)$

### UMAP: ساختار جهانی سریعتر و بهتر

روش کار رویکرد و پیش بینی یکنواخت (UMAP) مشابه t-SNE است، اما دو مزیت دارد:
- 更快── استفاده از گراف های نزدیکترین همسایه، به جای محاسبه تمام فاصله های جفتی──
- ساختار جهانی بهتر:  موقعیت های نسبی از کلستر های تولید بیشتر از t-SNE بیشتر معنی دارد.

UMAP در فضای بالا یک نمودار با وزن را بسازید، سپس به دنبال یک طرح پایین سطح باشید و تا جایی که ممکن است این نمودار را حفظ کنید.

关键参数:
- `n_neighbors`: چند همسایه ساختار محلی را تعریف می کنند (شبیه به پیچیدگی)
- `min_dist`: output در میان نقاط جمع شدن بیشتر نزدیک. ارزش های پایین تر تشکیل دهنده خوشه های فشرده تر هستند.

### چه زمانی باید از کدام استفاده شود؟

| Method | Use case | Preserves | Speed |
|--------|----------|-----------|-------|
| PCA | Preprocessing before training | Global variance | Fast (exact), works on millions of samples |
| PCA | Quick exploratory visualization | Linear structure | Fast |
| t-SNE | Publication-quality 2D plots | Local neighborhoods | Slow (< 10k samples ideal) |
| UMAP | 2D visualization at scale | Local + some global structure | Medium (handles millions) |
| PCA | Feature reduction for models | Variance-ranked features | Fast |
| t-SNE / UMAP | Understanding cluster structure | Cluster separation | Medium to slow |

 تجربیات: با استفاده از PCA انجام پردازش پیش از انجام و فشرده سازی داده ها.

### PCA هسته

标准 PCA می تواند فرعی خطی پیدا کند―― آن را به حرکت می دهد و محور شما را از بین می برد٬ اما اگر داده ها در یک متنوع غیر خطی قرار داشته باشد 上怎么办؟ یک دایره در 2D نمی تواند از هر خط مستقیم جدا شود٬ استاندارد PCA نمی تواند کمک کند٬

PCA هسته ای در فضای ویژگی های بالا توسط عملکرد هسته ای  به دنبال شده در فضای کاربردی PCA، بدون حساب کردن به طور آشکار، جایگذاری در این فضا است.

算法:
1. 计算 ماتریس هسته ای $K$، از جمله$K_{ij} = k(x_i, x_j)$
2. در فضای ویژگی ها در میان ماتریس هسته مرکزی
3. برای ماتریس هسته متمرکز خود را ترکیب کنید
4. 顶部 eigenvectors$1/\sqrt{\text{eigenvalue}}$缩放)就是 پیش بینی

常见 عملکرد هسته:

| Kernel | Formula | Good for |
|--------|---------|----------|
| RBF (Gaussian) | $\exp(-\gamma \lVert x - y \rVert^2)$ | 大多数 nonlinear data、smooth manifolds |
| Polynomial | $(x \cdot y + c)^d$ | Polynomial relationships |
| Sigmoid | $\tanh(\alpha x \cdot y + c)$ | Neural network-like mappings |

何時使用内核 PCA و نه استاندارد PCA:

| Criterion | Standard PCA | Kernel PCA |
|-----------|-------------|------------|
| Data structure | Linear subspace | Nonlinear manifold |
| Speed | $O(\min(n^2 d, d^2 n))$ | $O(n^2 d + n^3)$ |
| Interpretability | Components are linear combinations of features | Components lack direct feature interpretation |
| Scalability | Works on millions of samples | Kernel matrix is $n \times n$, memory-limited |
| Reconstruction | Direct inverse transform | Requires pre-image approximation |

مثال کلاسیک: دو دایره متمرکز در دو بعدی: دو دایره در یک دایره دیگر، یک دایره در یک دایره دیگر است. استاندارد PCA می تواند آن دو را به یک خط مشابهی پرژکتور کند. این برای طبقه بندی مفید نیست.

### خطای بازسازی

کم کردن ابعاد شما خوبه؟ 784 ابعاد را به 50 ابعاد فشرده کردی. چه چیزی از دست دادی؟

测量 خطا بازسازی:
1.  将数据投影到$k$维:$X_{\text{reduced}} = X W_k$
2. 重建:$\hat{X} = X_{\text{reduced}} W_k^T$
3. 计算 MSE:$\text{mean}((X - \hat{X})^2)$

برای PCA، خطای بازسازی و تفاوت توضیح داده شده رابطه واضحی دارد:

```math
\begin{aligned}
\text{重建误差} &= \text{未保留的特征值之和} \\
\text{总方差} &= \text{全部特征值之和} \\
\text{损失比例} &= \frac{\text{丢弃的特征值之和}}{\text{全部特征值之和}}
\end{aligned}
```

نسبت تفاوت توضیح داده شده هر عنصر:

```math
\text{explained\_ratio}_k = \frac{\text{eigenvalue}_k}{\sum \text{所有特征值}}
```

اگر به طور تجمعی توضیح داده شود، تفاوت نسبت به اجزای اعداد، می توان منحنی "کعب" یافت.
- 曲线变平的位置(收益递减)
- متغیر تجمعی  عبور از حد شما موقعیت است(معمولا 0.90 یا 0.95)
- عملکرد وظیفه در جریان پایین 进入平台期的位置

اشتباه بازسازی Not only for selection$k$ می توانید آن را برای تشخیص ناهنجاری استفاده کنید: خطا بازسازی  نمایه های بالا، خارق العاده هستند، آنها با زیر فضای آموخته مطابقت ندارند.


```figure
pca-axes
```

## آن را بسازید

### مرحله اول: PCA از ابتدا

```python
import numpy as np

class PCA:
    def __init__(self, n_components):
        self.n_components = n_components
        self.components = None
        self.mean = None
        self.eigenvalues = None
        self.explained_variance_ratio_ = None

    def fit(self, X):
        self.mean = np.mean(X, axis=0)
        X_centered = X - self.mean

        cov_matrix = np.cov(X_centered, rowvar=False)

        eigenvalues, eigenvectors = np.linalg.eigh(cov_matrix)

        sorted_idx = np.argsort(eigenvalues)[::-1]
        eigenvalues = eigenvalues[sorted_idx]
        eigenvectors = eigenvectors[:, sorted_idx]

        self.components = eigenvectors[:, :self.n_components].T
        self.eigenvalues = eigenvalues[:self.n_components]
        total_var = np.sum(eigenvalues)
        self.explained_variance_ratio_ = self.eigenvalues / total_var

        return self

    def transform(self, X):
        X_centered = X - self.mean
        return X_centered @ self.components.T

    def fit_transform(self, X):
        self.fit(X)
        return self.transform(X)
```

### مرحله دوم: آزمایش بر روی داده های مصنوعی

```python
np.random.seed(42)
n_samples = 500

t = np.random.uniform(0, 2 * np.pi, n_samples)
x1 = 3 * np.cos(t) + np.random.normal(0, 0.2, n_samples)
x2 = 3 * np.sin(t) + np.random.normal(0, 0.2, n_samples)
x3 = 0.5 * x1 + 0.3 * x2 + np.random.normal(0, 0.1, n_samples)

X_synthetic = np.column_stack([x1, x2, x3])

pca = PCA(n_components=2)
X_reduced = pca.fit_transform(X_synthetic)

print(f"Original shape: {X_synthetic.shape}")
print(f"Reduced shape:  {X_reduced.shape}")
print(f"Explained variance ratios: {pca.explained_variance_ratio_}")
print(f"Total variance captured: {sum(pca.explained_variance_ratio_):.4f}")
```

### مرحله 3: ارقام MNIST در 2D

```python
from sklearn.datasets import fetch_openml

mnist = fetch_openml("mnist_784", version=1, as_frame=False, parser="auto")
X_mnist = mnist.data[:5000].astype(float)
y_mnist = mnist.target[:5000].astype(int)

pca_mnist = PCA(n_components=50)
X_pca50 = pca_mnist.fit_transform(X_mnist)
print(f"50 components capture {sum(pca_mnist.explained_variance_ratio_):.2%} of variance")

pca_2d = PCA(n_components=2)
X_pca2d = pca_2d.fit_transform(X_mnist)
print(f"2 components capture {sum(pca_2d.explained_variance_ratio_):.2%} of variance")
```

### مرحله 4: مقایسه با sklearn

```python
from sklearn.decomposition import PCA as SklearnPCA
from sklearn.manifold import TSNE

sklearn_pca = SklearnPCA(n_components=2)
X_sklearn_pca = sklearn_pca.fit_transform(X_mnist)

print(f"\nOur PCA explained variance:     {pca_2d.explained_variance_ratio_}")
print(f"Sklearn PCA explained variance: {sklearn_pca.explained_variance_ratio_}")

diff = np.abs(np.abs(X_pca2d) - np.abs(X_sklearn_pca))
print(f"Max absolute difference: {diff.max():.10f}")

tsne = TSNE(n_components=2, perplexity=30, random_state=42)
X_tsne = tsne.fit_transform(X_mnist)
print(f"\nt-SNE output shape: {X_tsne.shape}")
```

### مرحله 5: مقایسه UMAP

```python
try:
    from umap import UMAP

    reducer = UMAP(n_components=2, n_neighbors=15, min_dist=0.1, random_state=42)
    X_umap = reducer.fit_transform(X_mnist)
    print(f"UMAP output shape: {X_umap.shape}")
except ImportError:
    print("Install umap-learn: pip install umap-learn")
```

## ازش استفاده کن

استفاده از PCA به عنوان طبقه بندی کننده  قبلی پیش پردازش:

```python
from sklearn.decomposition import PCA as SklearnPCA
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

X_train, X_test, y_train, y_test = train_test_split(
    X_mnist, y_mnist, test_size=0.2, random_state=42
)

results = {}
for k in [10, 30, 50, 100, 200]:
    pca_k = SklearnPCA(n_components=k)
    X_tr = pca_k.fit_transform(X_train)
    X_te = pca_k.transform(X_test)

    clf = LogisticRegression(max_iter=1000, random_state=42)
    clf.fit(X_tr, y_train)
    acc = accuracy_score(y_test, clf.predict(X_te))
    var_captured = sum(pca_k.explained_variance_ratio_)
    results[k] = (acc, var_captured)
    print(f"k={k:>3d}  accuracy={acc:.4f}  variance={var_captured:.4f}")
```

عملکرد شما در زمان 784 ساعت به مرحله ورود وارد می شود.

## -باده

本课会产出:
- `outputs/skill-dimensionality-reduction.md`- یک مهارت برای انتخاب یک وظیفه مشخص مناسب کاهش ابعاد

## تمرینات

1. 修改 PCA کلاس 以 حمایت `inverse_transform`△ با استفاده از 10、50 و 200 قطعه، ارقام MNIST را دوباره بسازید٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

2. در همان زیر مجموعه MNIST 上运行 t-SNE، پیچیدگی 值分别为 5、30 和 100─ توصیف输出 چگونه تغییر می کند― چرا پیچیدگی به فشرده بودن کلستر تاثیر می گذارد؟

3.  یک مجموعه داده ای که 50 ویژگی دارد٬ اما فقط 5 ویژگی اطلاعاتی دارد`sklearn.datasets.make_classification`生成) ・应用 PCA,并检查 توضیح منحنی متغیر آیا آیا صحیح شناسایی داده در واقع 5 بعدی است.

### 提示

**练习 1。**阅读 `PCA`类中 `inverse_transform`,并 برای هر نوع از اجزای اصلی به طور جداگانه مناسب به یک مدل.`reconstruction_error`در زمان افزایش مقدار مواد اصلی، خطا باید کاهش یابد.

**练习 2。**در یک مجموعه داده ها مناسب است`sklearn.manifold.TSNE`سه بار، فقط تغییر می کنه`perplexity`، و همش رو نگه داره`random_state` کم تر از مشکلات فقط به تعداد کمی از همسایه ها توجه می کند، بنابراین گروه های کوچک تر و تنگ تر تشکیل می شود؛ بیشتر از مشکلات به تعداد بیشتری از همسایه ها توجه می کند، بنابراین گروه های بزرگتر و ساده تر تشکیل می شود

**练习 3。**调用 `make_classification(n_features=50, n_informative=5, n_redundant=45)`,拟合 `PCA`,并印累计解释方差──冗余特征是有效特征的线性组合,因此曲线在5主要成分处就接近1.0──然后尝试`n_redundant=0`: باقی مانده 45 ویژگی صدای مستقل است، منحنی به طور مسطح نمی رسد.

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Curse of dimensionality | "Too many features" | 随着维度增长，距离、体积和数据密度都会表现得反直觉。Models 需要指数级更多的数据来补偿。 |
| PCA | "Reduce dimensions" | 旋转你的坐标系，使各轴与 maximum variance 的方向对齐，然后丢弃 low-variance axes。 |
| Principal component | "An important direction" | Covariance matrix 的一个 eigenvector。Feature space 中数据变化最大的方向。 |
| Explained variance ratio | "How much info this component has" | 一个 principal component 捕获的 total variance 比例。对前 $k$ 个 ratios 求和，就能看到 $k$ 个 components 保留了多少信息。 |
| Covariance matrix | "How features correlate" | 一个 symmetric matrix，其中 entry $(i,j)$ 衡量 feature $i$ 和 feature $j$ 如何共同变化。Diagonal entries 是各自的 variances。 |
| t-SNE | "That cluster plot" | 一种 nonlinear 方法，通过保留 pairwise neighborhood probabilities 将高维数据映射到 2D。适合可视化，不适合 preprocessing。 |
| UMAP | "Faster t-SNE" | 一种基于 topological data analysis 的 nonlinear 方法。既保留 local structure，也保留部分 global structure。比 t-SNE 更容易扩展。 |
| Perplexity | "A t-SNE knob" | 控制每个点考虑的有效邻居数量。低 perplexity 聚焦非常 local 的结构。高 perplexity 捕获更宽泛的模式。 |
| Manifold | "The surface the data lives on" | Embedding在更高维空间中的低维表面。一张在 3D 中揉皱的纸是一个 2D manifold。 |

## خواندن بیشتر

- [A Tutorial on Principal Component Analysis](https://arxiv.org/abs/1404.1100)(شلنز) - از零开始清晰推导 PCA
- [How to Use t-SNE Effectively](https://distill.pub/2016/misread-tsne/)(واتنبرگ و همکاران) -  درباره ت-SNE 陷 و شاخص انتخاب
- [UMAP documentation](https://umap-learn.readthedocs.io/)- از نظریه و شیوه ی راهنمای نویسندگان UMAP
