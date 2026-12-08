# 处理不平衡数据

> وقتی اطلاعاتت 99 درصد از اونها رو داشته باشی، درست بودن یه دروغه

**类型：**ساخت
**语言：**پیتون
**先修要求：**مرحله 2، درس 01-09 (به خصوص شاخص ارزیابی)
**时间：**حدود 90 دقیقه

## هدف یادگیری

- از صفر تحقق SMOTE،并 توضیح oversampling مصنوعی با کپی تصادفی تفاوت
- استفاده از F1、AUPRC 和 متھیوس همبستگی ضریب  ارزیابی عدم تعادل طبقه بندی کننده، نه استفاده از دقت
- مقایسه وزن کلاس  تنظیم حد و نمونه گیری  استراتژی،并为给定的不平衡比例选择合适方法
-  ساخت یک خط خط داده بی تعادل کامل، با ترکیب SMOTE٬ وزنه های کلاس و بهینه سازی حد

## 问题

شما یک مدل بررسی کلاهبرداری ساختید. آن به دقت 99.9٪ رسیده است. شما خیلی خوشحال هستید. سپس متوجه شدید که این مدل برای هر معامله پیش بینی شده است.

این یک خطا نیست. وقتی فقط 0.1٪ از معاملات در حال فریب است، این یک روش منطقی است.

هر چیزی واقعا مهم است طبقه بندی 场景,都会遇到这种情况―― بیماری تشخیص: ۱% 阳性率――网络入侵:۰.۰۱% 攻击―― ساخت و ساز:۰.۵% 缺陷率――垃圾邮件过:20% 垃圾邮件――流失预测:۵% 流失用户――少数群 越重要,往往越稀少――

دقت شکست می خورد، زیرا همه پیش بینی های درست را به عنوان یکسانی می داند. درست نشان می دهد که یک معامله قانونی و یک فریب درست است. اما گرفتن فریب تنها یک دلیل وجود مدل است. ما نیاز داریم که بتواند به مدل توجه کند به شاخص های کمیاب اما مهم، تکنیک و استراتژی های آموزشی.

## 概念

### چرا دقت شکست خورده

考虑一个包含1000个样本的数据集:990个负,10个正――一个始终预测负的模型:

|  | Predicted Positive | Predicted Negative |
|--|---|---|
| Actually Positive | 0 (TP) | 10 (FN) |
| Actually Negative | 0 (FP) | 990 (TN) |

```math
\text{准确率} = (0 + 990) / 1000 = 99.0\%
```

مدل به دست آوردن صفر بار فریبکاری، صفر بیماری، صفر نقص، اما دقت نشان می دهد 99 درصد، به همین دلیل دقت در مورد مشکلات عدم تعادل بسیار خطرناک است.

### بهتر است

**Precision**= $\text{TP} / (\text{TP} + \text{FP})$ در میان تمام نمونه های مثبت نشان داده شده، واقعاً مثبت چه مقدار وجود دارد؟

**Recall**= $\text{TP} / (\text{TP} + \text{FN})$ در همه نمونه های مثبت واقعی، ما چقدر گرفتیم؟

**F1 Score**= $2 \cdot \text{精确率} \cdot \text{召回率} / (\text{精确率} + \text{召回率})$◊调和平均数―― نسبت به متوسط حسابداری، مجازات دقیق و عدم تعادل میان 极端 ◦

**F-beta Score**= $(1 + \beta^2) \cdot \text{精确率} \cdot \text{召回率} / (\beta^2 \cdot \text{精确率} + \text{召回率})$✿ حالا$\beta > 1$یادت باشه، مهم تر بود$\beta < 1$时,精度 更重要──F2 在欺诈检测中很常见(漏掉欺诈比误报更糟)

**AUPRC**(خاله زیر منحنی دقت-بازگیره) ―― شبیه AUC-ROC، اما برای عدم تعادل داده ها دارای مقدار اطلاعات بیشتری است―― AUPRC از دسته بندی کننده به نسبت نسبت کلاس مثبت است (((不像ROC 那样是0.5)。 این باعث می شود بهبود آسان تر دیده شود。

**Matthews Correlation Coefficient**= $(\text{TP} \cdot \text{TN} - \text{FP} \cdot \text{FN}) / \sqrt{(\text{TP}+\text{FP})(\text{TP}+\text{FN})(\text{TN}+\text{FP})(\text{TN}+\text{FN})}$◊ دامنه از -1 تا +1٬ تنها زمانی که مدل در هر دو دسته عملکرد خوبی داشته باشد، امتیاز بالا را می دهد٬ حتی اگر تفاوت در اندازه کلاس بسیار زیاد باشد، تعادل را نیز حفظ می کند٬٬

برای مدل های فوق همیشه پیش بینی منفی:$\text{精确率} = 0/0$(未定义,通常设为 0),$\text{召回率} = 0/10 = 0$،$\text{F1} = 0$،$\text{MCC} = 0$  این شاخص ها به درستی نشان می دهد که این مدل بی ارزش است

### نابرابری داده های خط لوله

```mermaid
flowchart TD
    A[Imbalanced Dataset] --> B{Imbalance Ratio?}
    B -->|Mild: 80/20| C[Class Weights]
    B -->|Moderate: 95/5| D[SMOTE + Threshold Tuning]
    B -->|Severe: 99/1| E[SMOTE + Class Weights + Threshold]
    C --> F[Train Model]
    D --> F
    E --> F
    F --> G[Evaluate with F1 / AUPRC / MCC]
    G --> H{Good Enough?}
    H -->|No| I[Try Different Strategy]
    H -->|Yes| J[Deploy with Monitoring]
    I --> B
```

### SMOTE: تکنیک نمونه گیری بیش از حد اقلیت مصنوعی

随时过样本会复制现有少数样本──这能起作用,但有过适合风险,因为模型会反复看到完全相同的点──

SMOTE خواهد ساخت نمونه های اقلیت مصنوعی جدید، این نمونه ها منطقی به نظر می رسند، اما نه副本.

1. برای هر اقلیت$x$، در نمونه های دیگر اقلیت پیدا کردن آن را$k$个最近邻居
2. هر وقت همسایه ای را انتخاب کنی
3. در$x$و در میان همسایه ها یک نمونه جدید ایجاد کنید

公式:`new_sample = x + random(0, 1) * (neighbor - x)`

این در میان نقطه های واقعی کوچک، نمونه هایی را در همان منطقه از فضای ویژگی ایجاد می کند، نه فقط کپی داده های موجود.

```mermaid
flowchart LR
    subgraph Original["Original Minority Points"]
        P1["x1 (1.0, 2.0)"]
        P2["x2 (1.5, 2.5)"]
        P3["x3 (2.0, 1.5)"]
    end
    subgraph SMOTE["SMOTE Generation"]
        direction TB
        S1["Pick x1, neighbor x2"]
        S2["random t = 0.4"]
        S3["new = x1 + 0.4*(x2-x1)"]
        S4["new = (1.2, 2.2)"]
        S1 --> S2 --> S3 --> S4
    end
    Original --> SMOTE
    subgraph Result["Augmented Set"]
        R1["x1 (1.0, 2.0)"]
        R2["x2 (1.5, 2.5)"]
        R3["x3 (2.0, 1.5)"]
        R4["synthetic (1.2, 2.2)"]
    end
    SMOTE --> Result
```

### نمونه گیری 策略对比

**Random Oversampling**: نمونه اقلیت را تکرار کنید، تا تعداد آن بیشتر باشد.
- 优点:简单, هیچ اطلاعات از دست رفته
- 缺点: مکمل重复会导致 بیش از حد مناسب، افزایش زمان تمرین

**Random Undersampling**: از نظر اکثریت نمونه را حذف کنید، تعداد آن را با اقلیت مطابقت دهید.
- 优点: آموزش سریع,简单
- 缺点: از دست دادن اکثریت بالقوه مفید داده ها، تفاوت بیشتر

**SMOTE**: از طریق دخول ارزش ایجاد اقلیت مصنوعی 样本。
- 优点: تولید نقاط داده جدید، در مقایسه با نمونه گیری تصادفی  کاهش بیش از حد مناسب
- 缺点: ممکن است در مرز تصمیم گیری  ایجاد صدا نمونه, نمی شود طبقۀ اکثریت را در نظر گرفت توزیع

| Strategy | Data Changed | Risk | When to Use |
|----------|-------------|------|-------------|
| Oversample | 复制 minority | 过拟合 | 小数据集，中等不平衡 |
| Undersample | 移除 majority | 信息损失 | 大数据集，需要快速训练 |
| SMOTE | 添加 synthetic minority | 边界噪声 | 中等不平衡，有足够 minority 样本用于 k-NN |

### وزن کلاس

به جای تغییر داده، تغییر مدل به روش پردازش اشتباه، به طبقه اقلیت ها غلطه های طبقه بندی شده را به شدت افزایش می دهد.

برای یک نمونه حاوی 950 منفی و 50 مثبت دو ارز:
- کلاس منفی 的权重 = $n_{\text{样本数}} / (2 \cdot n_{\text{负类}}) = 1000 / (2 \cdot 950) = 0.526$
- کلاس مثبت 权重 = $n_{\text{样本数}} / (2 \cdot n_{\text{正类}}) = 1000 / (2 \cdot 50) = 10.0$

کلاس مثبت  بدست آورد 19 倍权重──误分类 错分类 错分类 错分类 错分类 19 负类 错分类 错分类 错分类 错分类 负类 模型被迫关注少数类──

در بازپسین لوژستیکی، این تغییر عملکرد از دست دادن را انجام می دهد:

```math
\text{weighted\_loss} = -\sum \bigl( w_i \cdot [y_i \log(p_i) + (1-y_i) \log(1-p_i)] \bigr)
```

در میان آنها$w_i$取决于样本 $i$

وزن کلاس در انتظار از نمونه گیری بیش از حد در مقایسه با قیمت ریاضی است، اما ایجاد نکات داده جدید ندارد. این باعث می شود آنها سریع تر باشند و از خطر اضافه شدن نمونه های تکراری جلوگیری کنند.

### تنظیم حد

اکثریت طبقه بندی کننده ها به احتمال زیاد می گویند که اگر$P(\text{正类}) \ge 0.5$در حال حاضر، پیش بینی مثبت است، اما 0.5 هر دو نوع است.

流程:
1. 訓練 یک مدل
2. در مجموعه اعتبار بالا بدست آوردن پیش بینی احتمال
3. از 0.0 تا 1.0  扫描值
4. در هر  ارزش محاسبه F1 ((یا شاخص شما را انتخاب کنید)
5. 选择使指标最大的值

```mermaid
flowchart LR
    A[Model] --> B[Predict Probabilities]
    B --> C[Sweep Thresholds 0.0 to 1.0]
    C --> D[Compute F1 at Each]
    D --> E[Pick Best Threshold]
    E --> F[Use in Production]
```

یک مدل ممکن است در مورد یک معامله ی فریبکارانه صادر شود$P(\text{欺诈}) = 0.15$在值 0.5 下, آن را به عنوان غیر فریبنده طبقه بندی می شود在值 0.10 下, آن را به درستی گرفته می شود

### یادگیری با هزینه های پایین

شکل عمومی وزن کلاسها، هزینه های یکپارچه را استفاده نمی کند، بلکه هزینه های طبقه بندی اشتباه خاصی را توزیع می کند:

| | Predict Positive | Predict Negative |
|--|---|---|
| Actually Positive | 0 (correct) | $C_{\text{FN}} = 100$ |
| Actually Negative | $C_{\text{FP}} = 1$ | 0 (correct) |

هزینه ی افتادن یک معامله ی فریبنده از یک اشتباه گزارش شده است.

وقتی می توانید هزینه های واقعی جهان را تخمین بزنید، این بهترین روش است.

###  تصمیم گیری

```mermaid
flowchart TD
    A[Start: Imbalanced Dataset] --> B{How imbalanced?}
    B -->|"< 70/30"| C["Mild: try class weights first"]
    B -->|"70/30 to 95/5"| D["Moderate: SMOTE + class weights"]
    B -->|"> 95/5"| E["Severe: combine multiple strategies"]
    C --> F{Enough data?}
    D --> F
    E --> F
    F -->|"< 1000 samples"| G["Oversample or SMOTE, avoid undersampling"]
    F -->|"1000-10000"| H["SMOTE + threshold tuning"]
    F -->|"> 10000"| I["Undersampling OK, or class weights"]
    G --> J[Train + Evaluate with F1/AUPRC]
    H --> J
    I --> J
    J --> K{Recall high enough?}
    K -->|No| L[Lower threshold]
    K -->|Yes| M{Precision acceptable?}
    M -->|No| N[Raise threshold or add features]
    M -->|Yes| O[Ship it]
```


```figure
class-imbalance
```

## ساختش

### مرحله 1: تولید یک مجموعه داده های نامتوازن

```python
import numpy as np


def make_imbalanced_data(n_majority=950, n_minority=50, seed=42):
    rng = np.random.RandomState(seed)

    X_maj = rng.randn(n_majority, 2) * 1.0 + np.array([0.0, 0.0])
    X_min = rng.randn(n_minority, 2) * 0.8 + np.array([2.5, 2.5])

    X = np.vstack([X_maj, X_min])
    y = np.concatenate([np.zeros(n_majority), np.ones(n_minority)])

    shuffle_idx = rng.permutation(len(y))
    return X[shuffle_idx], y[shuffle_idx]
```

### مرحله 2: از صفر به SMOTE

```python
def euclidean_distance(a, b):
    return np.sqrt(np.sum((a - b) ** 2))


def find_k_neighbors(X, idx, k):
    distances = []
    for i in range(len(X)):
        if i == idx:
            continue
        d = euclidean_distance(X[idx], X[i])
        distances.append((i, d))
    distances.sort(key=lambda x: x[1])
    return [d[0] for d in distances[:k]]


def smote(X_minority, k=5, n_synthetic=100, seed=42):
    rng = np.random.RandomState(seed)
    n_samples = len(X_minority)
    k = min(k, n_samples - 1)
    synthetic = []

    for _ in range(n_synthetic):
        idx = rng.randint(0, n_samples)
        neighbors = find_k_neighbors(X_minority, idx, k)
        neighbor_idx = neighbors[rng.randint(0, len(neighbors))]
        t = rng.random()
        new_point = X_minority[idx] + t * (X_minority[neighbor_idx] - X_minority[idx])
        synthetic.append(new_point)

    return np.array(synthetic)
```

### 步骤 3: نمونه گیری تصادفی بیش از حد و نمونه گیری کمتر

```python
def random_oversample(X, y, seed=42):
    rng = np.random.RandomState(seed)
    classes, counts = np.unique(y, return_counts=True)
    max_count = counts.max()

    X_resampled = list(X)
    y_resampled = list(y)

    for cls, count in zip(classes, counts):
        if count < max_count:
            cls_indices = np.where(y == cls)[0]
            n_needed = max_count - count
            chosen = rng.choice(cls_indices, size=n_needed, replace=True)
            X_resampled.extend(X[chosen])
            y_resampled.extend(y[chosen])

    X_out = np.array(X_resampled)
    y_out = np.array(y_resampled)
    shuffle = rng.permutation(len(y_out))
    return X_out[shuffle], y_out[shuffle]


def random_undersample(X, y, seed=42):
    rng = np.random.RandomState(seed)
    classes, counts = np.unique(y, return_counts=True)
    min_count = counts.min()

    X_resampled = []
    y_resampled = []

    for cls in classes:
        cls_indices = np.where(y == cls)[0]
        chosen = rng.choice(cls_indices, size=min_count, replace=False)
        X_resampled.extend(X[chosen])
        y_resampled.extend(y[chosen])

    X_out = np.array(X_resampled)
    y_out = np.array(y_resampled)
    shuffle = rng.permutation(len(y_out))
    return X_out[shuffle], y_out[shuffle]
```

### 步骤 4: برد وزنهای کلاس

```python
def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-np.clip(z, -500, 500)))


def logistic_regression_weighted(X, y, weights, lr=0.01, epochs=200):
    n_samples, n_features = X.shape
    w = np.zeros(n_features)
    b = 0.0

    for _ in range(epochs):
        z = X @ w + b
        pred = sigmoid(z)
        error = pred - y
        weighted_error = error * weights

        gradient_w = (X.T @ weighted_error) / n_samples
        gradient_b = np.mean(weighted_error)

        w -= lr * gradient_w
        b -= lr * gradient_b

    return w, b


def compute_class_weights(y):
    classes, counts = np.unique(y, return_counts=True)
    n_samples = len(y)
    n_classes = len(classes)
    weight_map = {}
    for cls, count in zip(classes, counts):
        weight_map[cls] = n_samples / (n_classes * count)
    return np.array([weight_map[yi] for yi in y])
```

### 步骤 5: تنظیم حد

```python
def find_optimal_threshold(y_true, y_probs, metric="f1"):
    best_threshold = 0.5
    best_score = -1.0

    for threshold in np.arange(0.05, 0.96, 0.01):
        y_pred = (y_probs >= threshold).astype(int)
        tp = np.sum((y_pred == 1) & (y_true == 1))
        fp = np.sum((y_pred == 1) & (y_true == 0))
        fn = np.sum((y_pred == 0) & (y_true == 1))

        if metric == "f1":
            precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
            recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
            score = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0.0
        elif metric == "recall":
            score = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        elif metric == "precision":
            score = tp / (tp + fp) if (tp + fp) > 0 else 0.0

        if score > best_score:
            best_score = score
            best_threshold = threshold

    return best_threshold, best_score
```

### 步骤 6: ارزیابی تابع

```python
def confusion_matrix_values(y_true, y_pred):
    tp = np.sum((y_pred == 1) & (y_true == 1))
    tn = np.sum((y_pred == 0) & (y_true == 0))
    fp = np.sum((y_pred == 1) & (y_true == 0))
    fn = np.sum((y_pred == 0) & (y_true == 1))
    return tp, tn, fp, fn


def compute_metrics(y_true, y_pred):
    tp, tn, fp, fn = confusion_matrix_values(y_true, y_pred)
    accuracy = (tp + tn) / (tp + tn + fp + fn)
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0.0

    denom = np.sqrt(float((tp + fp) * (tp + fn) * (tn + fp) * (tn + fn)))
    mcc = (tp * tn - fp * fn) / denom if denom > 0 else 0.0

    return {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "mcc": mcc,
    }
```

### مرحله 7: تمام روش ها را مقایسه کنید

```python
X, y = make_imbalanced_data(950, 50, seed=42)
split = int(0.8 * len(y))
X_train, X_test = X[:split], X[split:]
y_train, y_test = y[:split], y[split:]

# Baseline: no treatment
w_base, b_base = logistic_regression_weighted(
    X_train, y_train, np.ones(len(y_train)), lr=0.1, epochs=300
)
probs_base = sigmoid(X_test @ w_base + b_base)
preds_base = (probs_base >= 0.5).astype(int)

# Oversampled
X_over, y_over = random_oversample(X_train, y_train)
w_over, b_over = logistic_regression_weighted(
    X_over, y_over, np.ones(len(y_over)), lr=0.1, epochs=300
)
preds_over = (sigmoid(X_test @ w_over + b_over) >= 0.5).astype(int)

# SMOTE
minority_mask = y_train == 1
X_minority = X_train[minority_mask]
synthetic = smote(X_minority, k=5, n_synthetic=len(y_train) - 2 * int(minority_mask.sum()))
X_smote = np.vstack([X_train, synthetic])
y_smote = np.concatenate([y_train, np.ones(len(synthetic))])
w_sm, b_sm = logistic_regression_weighted(
    X_smote, y_smote, np.ones(len(y_smote)), lr=0.1, epochs=300
)
preds_smote = (sigmoid(X_test @ w_sm + b_sm) >= 0.5).astype(int)

# Class weights
sample_weights = compute_class_weights(y_train)
w_cw, b_cw = logistic_regression_weighted(
    X_train, y_train, sample_weights, lr=0.1, epochs=300
)
probs_cw = sigmoid(X_test @ w_cw + b_cw)
preds_cw = (probs_cw >= 0.5).astype(int)

# Threshold tuning (tune on a validation slice of the training set, not the test set)
val_split = int(0.75 * len(y_train))
X_tr, X_val = X_train[:val_split], X_train[val_split:]
y_tr, y_val = y_train[:val_split], y_train[val_split:]
w_val, b_val = logistic_regression_weighted(
    X_tr, y_tr, compute_class_weights(y_tr), lr=0.1, epochs=300
)
probs_val = sigmoid(X_val @ w_val + b_val)
best_thresh, best_f1 = find_optimal_threshold(y_val, probs_val, metric="f1")
preds_thresh = (probs_cw >= best_thresh).astype(int)
```

代码文件会在一个脚本中运行所有这些内容并打印结果──

## استفاده کن

借助小学学习和不平衡学习, این تکنیک ها همه فقط نیاز به یک خط:

```python
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, f1_score
from sklearn.model_selection import train_test_split
from imblearn.over_sampling import SMOTE
from imblearn.under_sampling import RandomUnderSampler
from imblearn.pipeline import Pipeline

X_train, X_test, y_train, y_test = train_test_split(X, y, stratify=y)

model_weighted = LogisticRegression(class_weight="balanced")
model_weighted.fit(X_train, y_train)
print(classification_report(y_test, model_weighted.predict(X_test)))

smote = SMOTE(random_state=42)
X_resampled, y_resampled = smote.fit_resample(X_train, y_train)
model_smote = LogisticRegression()
model_smote.fit(X_resampled, y_resampled)
print(classification_report(y_test, model_smote.predict(X_test)))

pipeline = Pipeline([
    ("smote", SMOTE()),
    ("model", LogisticRegression(class_weight="balanced")),
])
pipeline.fit(X_train, y_train)
print(classification_report(y_test, pipeline.predict(X_test)))
```

از صفر به صفر به طور واضح نشان می دهد هر نوع از تکنیک ها به طور خاص چه کاری انجام داده اند.

## تحویلش بده

本课会产出:
- `outputs/skill-imbalanced-data.md`-- 片处理不平衡 طبقه بندی  تصمیم گیری

## تمرین

1. **Borderline-SMOTE**: تغییر SMOTE 实现, فقط برای اقلیت نزدیک به مرز تصمیم گیری 点生成 مصنوعی 样本(یعنی کسانی که k- نزدیک ترین همسایه ها شامل اکثریت کلاس 样本的点) ;;

2. **Cost matrix optimization**: تحقق یادگیری حساس به هزینه، که از آن ماتریس هزینه یک پارامتر است. ایجاد یک تابع، دریافت ماتریس هزینه و بازگشت به حداقل رساندن انتظار هزینه. استفاده از نسبت هزینه های مختلف.

3. **Threshold calibration**: تحقق مقیاس بندی فلیٹ (((در مدل اصلی درآمدی، بازگشت لوژیستیک مناسب، برای تولید احتمال پس از تنظیمات)

4. **Ensemble with balanced bagging**: آموزش چندین مدل، هر مدل با استفاده از یک bootstrap متوازن نمونه است.

5. **Imbalance ratio experiment**: یک مجموعه داده های متعادل را بگیرید، و به تدریج نسبت عدم تعادل را افزایش دهید ((50/50、70/30、90/10、95/5、99/1)  برای هر نسبت، به طور جداگانه در شرایط استفاده و عدم استفاده از SMOTE آموزش دهید٬ برای نقشه برداری دو روش نسبت F1 به عدم تعادل٬٬ در چه نسبت، SMOTE شروع به ایجاد تفاوت های معنی دار می کند؟

## 关键术语

| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Class imbalance | “一个类别的样本多得多” | 数据集中类别分布显著偏斜，导致模型偏向 majority class |
| SMOTE | “Synthetic oversampling” | 通过在现有 minority 样本及其 k-nearest minority neighbors 之间插值，创建新的 minority 样本 |
| Class weights | “让 rare class 上的错误代价更高” | 用特定类别的权重乘以 Loss Function，使模型对 minority 误分类施加更重惩罚 |
| Threshold tuning | “移动 decision boundary” | 将 Classification 的概率 cutoff 从默认 0.5 改为能优化目标指标的值 |
| Precision-recall tradeoff | “你不能两者兼得” | 降低阈值会抓住更多 positive（更高 recall），但也会标记更多 false positive（更低 precision），反之亦然 |
| AUPRC | “PR curve 下的面积” | 将 precision-recall curve 汇总为一个数字；当类别严重不平衡时，比 AUC-ROC 信息量更大 |
| Matthews Correlation Coefficient | “平衡指标” | 预测标签与真实标签之间的相关性；只有模型在两个类别上都表现良好时才会产生高分 |
| Cost-sensitive learning | “不同错误的代价不同” | 将现实世界中的误分类成本纳入训练目标，使模型优化总成本，而不是错误数量 |
| Random oversampling | “复制 minority” | 重复 minority class 样本以平衡类别数量；简单，但有过拟合到重复点的风险 |

## 延伸阅读

- [SMOTE: Synthetic Minority Over-sampling Technique (Chawla et al., 2002)](https://arxiv.org/abs/1106.1813)-- 原始 SMOTE 论文، تا امروز هنوز هم در میان یادگیری بی توازن بیشترین ذکر شده است
- [Learning from Imbalanced Data (He & Garcia, 2009)](https://ieeexplore.ieee.org/document/5128907)-- -- کل طرح نمونه گیری جامع٬ روش های حساس به هزینه و سطح الگوریتم
- [imbalanced-learn documentation](https://imbalanced-learn.org/stable/)-- Python 库، ارائه SMOTE 变体、 زیرنسل  استراتژی و لوله 集成
- [The Precision-Recall Plot Is More Informative than the ROC Plot (Saito & Rehmsmeier, 2015)](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118432)-- چه وقت و چرا در مسائل عدم تعادل باید از منحنیات PR استفاده شود نه منحنیات ROC
