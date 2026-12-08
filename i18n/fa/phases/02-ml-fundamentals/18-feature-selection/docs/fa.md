# انتخاب ویژگی

> 更多 ویژگی ها并非更好──正确的特征 才更好──

**Type:** Build
**Language:**پیتون
**先修要求：**مرحله 2، درس 01-09، 08
**Time:** ~75 分钟

## هدف یادگیری
- از صفر پیاده سازی روش های فیلتر (~ حد اختلاف ∼ اطلاعات متقابل) ∼ روش بسته بندی (~ RFE) و روش های داخلی (~ L1 ∼ اهمیت درخت) ، سپس در تمرین به انتخاب جلو پیوست
- توضیح اینکه چرا اطلاعات متقابل می تواند ارتباط را درک کند
- مقایسه L1 تنظیمات (باید انتخاب) با RFE (باید انتخاب) ،并评估 آنها
-  ساختن یک لوله انتخاب ویژگی های ترکیبی از روش های مختلف، و نشان دادن آن در داده های نگه داشته شده و بهبود اثرات عمومی سازی

## 问题
شما 500 تا ویژگی دارید. مدل شما تمرین کند و اغلب بیش از حد مناسب است. و هیچ کس نمی تواند توضیح دهد که چه چیزی آموخته است. شما به طور مداوم ویژگی های بیشتری را اضافه می کنید.

این است که لعن ابعاد واقعی است. با توجه به ویژگی های افزایش مقدار، حجم فضای ویژگی ها به شدت گسترش می یابد. فاصله بین نقاط داده به طور کمال تبدیل شده است.

انتخاب ویژگی ها است. 解药. 剥离噪音. 移除冗余. 保留那些真正携带目标信息的特性. 结果是: 训练更快. 概括更好.

هدف استفاده از تمام اطلاعات موجود نیست، بلکه استفاده از اطلاعات درست است.

## 概念
### ویژگی انتخاب

هر نوع انتخاب ویژگی ها از سه دسته زیر است:

```mermaid
flowchart TD
    A[Feature Selection Methods] --> B[Filter Methods]
    A --> C[Wrapper Methods]
    A --> D[Embedded Methods]

    B --> B1["Variance Threshold"]
    B --> B2["Mutual Information"]
    B --> B3["Chi-squared Test"]
    B --> B4["Correlation Filtering"]

    C --> C1["Recursive Feature Elimination"]
    C --> C2["Forward Selection"]
    C --> C3["Backward Elimination"]

    D --> D1["L1 / Lasso Regularization"]
    D --> D2["Tree-based Importance"]
    D --> D3["Elastic Net"]
```

**Filter methods**استفاده از آمار اندازه گیری مستقل برای هر ویژگی 打分──它们不使用模型──速度快,但会错失功能相互作用──

**Wrapper methods**訓練模型 来评估 فرعی ویژگیها──它们 با استفاده از عملکرد مدل 作为分数──结果更好,但成本更高,因为需要多次重新训练模型──

**Embedded methods**در فرآیند آموزش مدل، ویژگی های انتخاب شده است. L1 تنظیم می کند وزن را به صفر منتقل می کند. درختان تصمیم گیری بر اساس مفیدترین ویژگی ها تقسیم می شوند. انتخاب در زمان تنظیم اتفاق می افتد نه به عنوان یک مرحله جداگانه.

### حد اختلاف

ساده ترین فیلتر: اگر یک ویژگی بین نمونه ها تقریباً تغییر نکند، تقریباً هیچ اطلاعاتی را در خود ندارد.

考虑 یک ویژگی، در 1000 نمونه وجود دارد 999 نمونه هستند 0.0 ∙.

```math
\text{方差}(x) = \text{均值}\bigl((x - \text{均值}(x))^2\bigr)
```

设置一个门️例如0.01)──抛弃每个变量 低于这个门的特性──这会在完全不看目标变量的情况下移除常数或近常数的特性──

استفاده از منظر: به عنوان مرحله پیش پردازش قبل از روش های دیگر، تقریباً به طور کم هزینه ویژگی های بی فایده ای را به دست می آورد.

حدود: یک ویژگی ممکن است تفاوت زیاد داشته باشد، اما هنوز هم صدا خالص است.

### اطلاعات متقابل

اطلاعات متقابل 衡量知道 ویژگی $X$ارزش آن در حد زیادی نسبت به هدف کاهش می یابد.$Y$...آمیت ناآمیت بودن

```math
I(X; Y) = \sum_x \sum_y p(x, y) \cdot \log \frac{p(x, y)}{p(x) \cdot p(y)}
```

اگه$X$و$Y$独立,则 $p(x, y) = p(x) \cdot p(y)$، بنابراین log 项为零،$I(X; Y) = 0$$X$能 بهت بیشتر درباره اش بگم $Y$اطلاعات، اطلاعات متقابل

نسبت به ارتباط، اطلاعات متقابل می تواند روابط غیرمسلط را درک کند. یک ویژگی ممکن است ارتباط با هدف صفر باشد، اما اطلاعات متقابل بسیار بالا است، زیرا ارتباط ممکن است مربع یا دوره ای باشد.

برای ویژگی های مداوم، ابتدا به دقت بنویسید 成 tins (بنیاد های موجود بر اساس هیستogram) ・ تعداد tins تاثیر می گذارد بر نتایج تخمین:bines 太少会丢失信息,bines 太多会增加噪音――常见选择:$\sqrt{n}$قانون "بینز" یا "سترگز"$1 + \log_2 n$)

```mermaid
flowchart LR
    A[Feature X] --> B[Discretize into Bins]
    B --> C["Compute Joint Distribution p(x,y)"]
    C --> D["Compute MI = sum p(x,y) * log(p(x,y) / p(x)p(y))"]
    D --> E["Rank Features by MI Score"]
    E --> F[Select Top K]
```

### حذف ویژگی مکرر (RFE)

RFE یک روش بسته بندی است. از مدل استفاده می کند.

1. استفاده از همه ویژگی ها  آموزش مدل
2. 按 اهمیت به ویژگی ها 排名(نمادها خطی استفاده کنید معادلات، درختان استفاده کنید کاهش آلودگی)
3. 移除最不重要特征 (زیاترین ویژگی مهم)
4. 重复، تا باقی مانده انتظارات تعداد ویژگی ها

```mermaid
flowchart TD
    A["Start: All N Features"] --> B["Train Model"]
    B --> C["Rank Feature Importances"]
    C --> D["Remove Least Important"]
    D --> E{"Features == Target Count?"}
    E -->|No| B
    E -->|Yes| F["Return Selected Features"]
```

RFE تعاملات ویژگی ها را در نظر می گیرد، زیرا مدل در عین حال تمام ویژگی های باقیمانده را می بیند.

成本: شما نیاز به آموزش مدل $N - \text{目标}$بعدی٬ برای ۵۰۰ ویژگی٬ هدف برای ۱۰، این ۴۹۰ تمرین است٬ برای مدل های گران قیمت، این کار بسیار کند٬ می توان از طریق هر مرحله چندین ویژگی را برای سرعت بخشید٬ مثلاً ۱۰٪ از پایین هر چرخه را حذف کرد.

### L1 (لاسسو) تنظیم

L1 تنظیم کردن 会把重的绝对值加入 Loss تابع:

```math
\text{损失} = \text{prediction\_error} + \alpha \cdot \sum \lvert w_i \rvert
```

ویژگی های کنترل الفا 参数 被剪枝的激进程度──الفا 越高,越多重会精确变成零──

چرا به طور دقیق به صفر می پردازیم؟L1 مجازات در فضای وزن یک منطقه محدود شکل ایجاد می کند. بهترین حل معمولاً در گوشه ی این شکل قرار می گیرد. جایی که یک یا چند وزن به طور منظم به طور منظم به طور منظم به طور منظم به طور منظم به شکل صفر تبدیل می شود.

این انتخاب ویژگی های داخلی است: مدل در طول تمرین کدام ویژگی ها باید نادیده گرفته شوند.

优势: فقط یک بار تمرین کنید،能处理 متراکم ویژگی ها (( انتخاب یکی از آنها را并把其他置零) ،内置于大多数 مدل خطی 实现中。

محدودیت: فقط برای مدل های خطی قابل استفاده است.

### اهمیت ویژگی درختان

درختان تصمیم گیری  و مجموعه های آن ([[ جنگل های تصادفی]]  gradient boosting) 会自然地对特征 排名──每个分割都会减少杂质(分类 使用 Gini 或 Entropy,Regression 使用 variance)──产生更大的杂质减少的特征 更重要──

برای چی؟$T$درختان جنگل تصادفی:

```math
\text{重要性}(\text{特征}_j) = \frac{1}{T} \sum_{\text{所有树}} \; \sum_{\text{所有基于此特征划分的节点：} \text{特征}_j} (\text{n\_samples} \cdot \text{impurity\_decrease})
```

این برای هر ویژگی یک نمره اهمیت عادی را می دهد.

توجه: اهمیت درختان به صورت مشخصه های بسیاری از ارزش های منحصر به فرد دارد.

### اهمیت تغییر

یک نوع روش مدل-آگنوستیک:

1.  آموزش مدل و بررسی داده ها 上 ثبت عملکرد خط پایه
2. برای هر ویژگی: به طور منظم تغییر ارزش آن، کاهش عملکرد اندازه گیری
3. 下降越大, این ویژگی 越重要

اگر یک ویژگی را تغییر دهید، عملکرد را آسیب نمی رساند، نشان دهید که مدل به آن بستگی ندارد.

اهمیت تغییر  اجتناب از تعصب کاردینالیتی اهمیت درختان مبتنی بر است٬ اما آن را کند: هر ویژگی نیاز به یک بار کامل ارزیابی و باید بارها تکرار برای به دست آوردن ثبات٬

### جدول مقایسه

| Method | Type | Speed | Nonlinear | Feature Interactions |
|--------|------|-------|-----------|---------------------|
| Variance threshold | Filter | 非常快 | 否 | 否 |
| Mutual information | Filter | 快 | 是 | 否 |
| Correlation filter | Filter | 快 | 否 | 否 |
| RFE | Wrapper | 慢 | 取决于 model | 是 |
| L1 / Lasso | Embedded | 快 | 否（linear） | 否 |
| Tree importance | Embedded | 中等 | 是 | 是 |
| Permutation importance | Model-agnostic | 慢 | 是 | 是 |

### نمودار جریان تصمیم گیری

```mermaid
flowchart TD
    A[Start: Feature Selection] --> B{How many features?}
    B -->|"< 50"| C["Start with variance threshold + mutual information"]
    B -->|"50-500"| D["Variance threshold, then L1 or tree importance"]
    B -->|"> 500"| E["Variance threshold, then mutual info filter, then RFE on survivors"]

    C --> F{Using linear model?}
    D --> F
    E --> F

    F -->|Yes| G["L1 regularization for final selection"]
    F -->|No - trees| H["Tree importance + permutation importance"]
    F -->|No - other| I["RFE with your model"]

    G --> J[Validate: compare selected vs all features]
    H --> J
    I --> J

    J --> K{Performance improved?}
    K -->|Yes| L["Ship with selected features"]
    K -->|No| M["Try different method or keep all features"]
```


```figure
f3-feature-prune
```

## ساختش
### 步骤 1: تولید داده های مصنوعی با ساختار ویژگی شناخته شده

```python
import numpy as np


def make_feature_selection_data(n_samples=500, seed=42):
    rng = np.random.RandomState(seed)

    x1 = rng.randn(n_samples)
    x2 = rng.randn(n_samples)
    x3 = rng.randn(n_samples)
    x4 = x1 + 0.1 * rng.randn(n_samples)
    x5 = x2 + 0.1 * rng.randn(n_samples)

    informative = np.column_stack([x1, x2, x3, x4, x5])

    correlated = np.column_stack([
        x1 * 0.9 + 0.1 * rng.randn(n_samples),
        x2 * 0.8 + 0.2 * rng.randn(n_samples),
        x3 * 0.7 + 0.3 * rng.randn(n_samples),
        x1 * 0.5 + x2 * 0.5 + 0.1 * rng.randn(n_samples),
        x2 * 0.6 + x3 * 0.4 + 0.1 * rng.randn(n_samples),
    ])

    noise = rng.randn(n_samples, 10) * 0.5

    X = np.hstack([informative, correlated, noise])
    y = (2 * x1 - 1.5 * x2 + x3 + 0.5 * rng.randn(n_samples) > 0).astype(int)

    feature_names = (
        [f"info_{i}" for i in range(5)]
        + [f"corr_{i}" for i in range(5)]
        + [f"noise_{i}" for i in range(10)]
    )

    return X, y, feature_names
```

ما می دانیم حقیقت اصلی: ویژگی های 0-4 اطلاعات است و 3 و 4 نسخه های مرتبط با 0 و 1 است ، ویژگی های 5-9 با ویژگی های اطلاعاتی مرتبط است ، ویژگی های 10-19 صداهای خالص است. روش انتخاب خوبی باید 0-4 را بالاترین سطح قرار دهد ، 10-19 را پایین ترین سطح قرار دهد.

### 步骤 2: حد اختلاف

```python
def variance_threshold(X, threshold=0.01):
    variances = np.var(X, axis=0)
    mask = variances > threshold
    return mask, variances
```

### 步骤 3: اطلاعات متقابل (متفصّل)

```python
def discretize(x, n_bins=10):
    min_val, max_val = x.min(), x.max()
    if max_val == min_val:
        return np.zeros_like(x, dtype=int)
    bin_edges = np.linspace(min_val, max_val, n_bins + 1)
    binned = np.digitize(x, bin_edges[1:-1])
    return binned


def mutual_information(X, y, n_bins=10):
    n_samples, n_features = X.shape
    mi_scores = np.zeros(n_features)

    y_vals, y_counts = np.unique(y, return_counts=True)
    p_y = y_counts / n_samples

    for f in range(n_features):
        x_binned = discretize(X[:, f], n_bins)
        x_vals, x_counts = np.unique(x_binned, return_counts=True)
        p_x = dict(zip(x_vals, x_counts / n_samples))

        mi = 0.0
        for xv in x_vals:
            for yi, yv in enumerate(y_vals):
                joint_mask = (x_binned == xv) & (y == yv)
                p_xy = np.sum(joint_mask) / n_samples
                if p_xy > 0:
                    mi += p_xy * np.log(p_xy / (p_x[xv] * p_y[yi]))
        mi_scores[f] = mi

    return mi_scores
```

### 步骤 4: حذف ویژگی تکراری

```python
def simple_logistic_importance(X, y, lr=0.1, epochs=100):
    n_samples, n_features = X.shape
    w = np.zeros(n_features)
    b = 0.0

    for _ in range(epochs):
        z = X @ w + b
        pred = 1.0 / (1.0 + np.exp(-np.clip(z, -500, 500)))
        error = pred - y
        w -= lr * (X.T @ error) / n_samples
        b -= lr * np.mean(error)

    return w, b


def rfe(X, y, n_features_to_select=5, lr=0.1, epochs=100):
    n_total = X.shape[1]
    remaining = list(range(n_total))
    rankings = np.ones(n_total, dtype=int)
    rank = n_total

    while len(remaining) > n_features_to_select:
        X_subset = X[:, remaining]
        w, _ = simple_logistic_importance(X_subset, y, lr, epochs)
        importances = np.abs(w)

        least_idx = np.argmin(importances)
        original_idx = remaining[least_idx]
        rankings[original_idx] = rank
        rank -= 1
        remaining.pop(least_idx)

    for idx in remaining:
        rankings[idx] = 1

    selected_mask = rankings == 1
    return selected_mask, rankings
```

### 步骤 5: انتخاب ویژگی L1

```python
def soft_threshold(w, alpha):
    return np.sign(w) * np.maximum(np.abs(w) - alpha, 0)


def l1_feature_selection(X, y, alpha=0.1, lr=0.01, epochs=500):
    n_samples, n_features = X.shape
    w = np.zeros(n_features)
    b = 0.0

    for _ in range(epochs):
        z = X @ w + b
        pred = 1.0 / (1.0 + np.exp(-np.clip(z, -500, 500)))
        error = pred - y

        gradient_w = (X.T @ error) / n_samples
        gradient_b = np.mean(error)

        w -= lr * gradient_w
        w = soft_threshold(w, lr * alpha)
        b -= lr * gradient_b

    selected_mask = np.abs(w) > 1e-6
    return selected_mask, w
```

### 步骤 6: اهمیت درخت (درخت تصمیم ساده)

```python
def gini_impurity(y):
    if len(y) == 0:
        return 0.0
    classes, counts = np.unique(y, return_counts=True)
    probs = counts / len(y)
    return 1.0 - np.sum(probs ** 2)


def best_split(X, y, feature_idx):
    values = np.unique(X[:, feature_idx])
    if len(values) <= 1:
        return None, -1.0

    best_threshold = None
    best_gain = -1.0
    parent_gini = gini_impurity(y)
    n = len(y)

    for i in range(len(values) - 1):
        threshold = (values[i] + values[i + 1]) / 2.0
        left_mask = X[:, feature_idx] <= threshold
        right_mask = ~left_mask

        n_left = np.sum(left_mask)
        n_right = np.sum(right_mask)

        if n_left == 0 or n_right == 0:
            continue

        gain = parent_gini - (n_left / n) * gini_impurity(y[left_mask]) - (n_right / n) * gini_impurity(y[right_mask])

        if gain > best_gain:
            best_gain = gain
            best_threshold = threshold

    return best_threshold, best_gain


def tree_importance(X, y, n_trees=50, max_depth=5, seed=42):
    rng = np.random.RandomState(seed)
    n_samples, n_features = X.shape
    importances = np.zeros(n_features)

    for _ in range(n_trees):
        sample_idx = rng.choice(n_samples, size=n_samples, replace=True)
        feature_subset = rng.choice(n_features, size=max(1, int(np.sqrt(n_features))), replace=False)

        X_boot = X[sample_idx]
        y_boot = y[sample_idx]

        tree_imp = _build_tree_importance(X_boot, y_boot, feature_subset, max_depth)
        importances += tree_imp

    total = importances.sum()
    if total > 0:
        importances /= total

    return importances


def _build_tree_importance(X, y, feature_subset, max_depth, depth=0):
    n_features = X.shape[1]
    importances = np.zeros(n_features)

    if depth >= max_depth or len(np.unique(y)) <= 1 or len(y) < 4:
        return importances

    best_feature = None
    best_threshold = None
    best_gain = -1.0

    for f in feature_subset:
        threshold, gain = best_split(X, y, f)
        if gain > best_gain:
            best_gain = gain
            best_feature = f
            best_threshold = threshold

    if best_feature is None or best_gain <= 0:
        return importances

    importances[best_feature] += best_gain * len(y)

    left_mask = X[:, best_feature] <= best_threshold
    right_mask = ~left_mask

    importances += _build_tree_importance(X[left_mask], y[left_mask], feature_subset, max_depth, depth + 1)
    importances += _build_tree_importance(X[right_mask], y[right_mask], feature_subset, max_depth, depth + 1)

    return importances
```

### 步骤 7: تمام روش ها را اجرا کنید و مقایسه کنید

代码文件会在同一合成数据集上运行全部五种方法,并打印一个比较表,显示每个方法选择了哪些功能――

## استفاده کن
استفاده از scikit-learn 时,انتخاب ویژگی ها 已内置到管eline 中:

```python
from sklearn.feature_selection import (
    VarianceThreshold,
    mutual_info_classif,
    RFE,
    SelectFromModel,
)
from sklearn.linear_model import Lasso, LogisticRegression
from sklearn.ensemble import RandomForestClassifier

vt = VarianceThreshold(threshold=0.01)
X_filtered = vt.fit_transform(X)

mi_scores = mutual_info_classif(X, y)
top_k = np.argsort(mi_scores)[-10:]

rfe_selector = RFE(LogisticRegression(), n_features_to_select=10)
rfe_selector.fit(X, y)
X_rfe = rfe_selector.transform(X)

lasso_selector = SelectFromModel(Lasso(alpha=0.01))
lasso_selector.fit(X, y)
X_lasso = lasso_selector.transform(X)

rf = RandomForestClassifier(n_estimators=100)
rf.fit(X, y)
importances = rf.feature_importances_
```

این ها از ابتدا به طور دقیق نشان می دهند که هر چیزی که در هر روش اتفاق می افتد، اتفاق می افتد.`var(X, axis=0)`نه کاربرد ماسک. اطلاعات متقابل در جدول حوادث است. در میان آمار مشترک و فرکانس های مرزی. RFE یک حلقه تمرین، رتبه بندی، برش شاخه است. L1 با قدم های درجه بندی گرافیک با حد نرم است.

به عنوان مثال، استفاده از تخمین تراکم k-NN به جای باینینگ) 、 سرعت (C 实现) و ادغام لوله ها

## تحویلش بده
本课产 出:
- `outputs/skill-feature-selector.md`-- با استفاده از روش انتخاب ویژگی های درست درخت تصمیم گیری سریع

## تمرین
1. **Forward selection**: تحقق روند برعکس RFE. از صفر ویژگی شروع. هر مرحله اضافه کردن بهترین قابلیت برای بهبود عملکرد مدل. وقتی ویژگی های اضافه شده دیگر به هیچ وجه کمک نمی کند متوقف می شود.

2. **Stability selection**:运行 L1 ویژگی انتخاب 50 بار، هر بار استفاده از داده هر وقت 80% زیرنمون،并 استفاده از کمی متفاوت الفا ارزشها。 آمار هر ویژگی مورد انتخاب فریکوئنسی。 در > 80% اجرا در میان مورد انتخاب شده ویژگی ها استبست از。 خواهد بود ویژگی های پایدار با انتخاب L1 تنها بار اجرا کنید。 کدام یک قابل اعتماد تر است؟

3. **Multicollinearity detection**: محاسبه تمام ویژگی های ماتریس ارتباط. برای تحقق یک تابع، محدودیتی ارتباط داده شده است. برای مثال 0.9، از هر یک از ویژگی های بسیار مرتبط در میان یک ویژگی حذف شده است.

4. **Feature selection pipeline**:把差距门、相互信息过 和 RFE 串成一管道──先移除近零差距特征,然后按相互信息保留50%,再在幸存者上运行 RFE──将该管道与直接在所有特征上运行 RFE比较──管道更快吗?准确性是否相同?

5. **Permutation importance from scratch**: تحقق اهمیت تغییر شکل دادن. برای هر ویژگی، 10 بار ارزش های آن را مخلوط کنید.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Filter method | “独立为 features 打分” | 一种 feature selection 方法，不训练 model，而是使用统计度量对 features 排名，并孤立地评估每个 feature |
| Wrapper method | “用 model 挑 features” | 一种 feature selection 方法，通过训练 model 并使用其 performance 作为 selection criterion 来评估 feature subsets |
| Embedded method | “model 在训练期间选择 features” | 作为 model fitting 一部分发生的 feature selection，例如 L1 regularization 会把 weights 推向零 |
| Mutual information | “一个变量能告诉你关于另一个变量的多少信息” | 给定 $X$ 的知识后，关于 $Y$ 的不确定性减少量的度量，能够捕捉线性和非线性 dependencies |
| Recursive Feature Elimination | “训练、排名、剪枝、重复” | 一种迭代式 wrapper method，会训练 model、移除最不重要的 feature(s)，并重复直到达到 target count |
| L1 / Lasso regularization | “会消灭 features 的 penalty” | 将 weight 绝对值之和加入 Loss Function，这会把不重要 feature 的 weights 推到精确为零 |
| Variance threshold | “移除 constant features” | 丢弃在 samples 之间 variance 低于指定 threshold 的 features，过滤掉不携带信息的 features |
| Feature importance | “哪些 features 最重要” | 表示每个 feature 对 model predictions 贡献程度的分数，可由 split gains（trees）或 coefficient magnitudes（linear）计算 |
| Permutation importance | “shuffle 并测量损害” | 通过随机 shuffle 每个 feature 的 values，并测量由此导致的 model performance 下降来评估 feature importance |
| Curse of dimensionality | “features 太多，data 不够” | 添加 features 会使 feature space 的体积指数级增长，导致 data 稀疏且 distances 失去意义的现象 |

## 延伸阅读
- [An Introduction to Variable and Feature Selection (Guyon & Elisseeff, 2003)](https://jmlr.org/papers/v3/guyon03a.html)-- روش های انتخاب ویژگی ها
- [scikit-learn Feature Selection Guide](https://scikit-learn.org/stable/modules/feature_selection.html)-- 关于过器,包装和嵌入式方法的实用参考,包含代码示例
- [Stability Selection (Meinshausen & Buhlmann, 2010)](https://arxiv.org/abs/0809.2932)-- به ترکیب نمونه گیری و انتخاب ویژگی ها برای دستیابی به نتایج قابل تکرار
- [Beware Default Random Forest Importances (Strobl et al., 2007)](https://bmcbioinformatics.biomedcentral.com/articles/10.1186/1471-2105-8-25)-- ظهور اهمیت درختان 中的 Kardinality bias,并 مطرح کردن اهمیت مشروط  به عنوان یک جایگزین
