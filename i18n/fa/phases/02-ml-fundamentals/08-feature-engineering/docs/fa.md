# مهندسی ویژگی و انتخاب

> يه ویژگی خوب به 1000 نقطه داده رسيد

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 1（Statistics for ML、Linear Algebra）、Phase 2 Lessons 1-7
**Time:** ~90 分钟

## هدف یادگیری

- 实现数值变换(استانداردیزاسیون٬من-ماکس مقیاس بندی٬لگ تبدیل٬بینینگ) ،并解释 هر گونه روش مناسب
- برای ویژگی های دسته بندی 构建 یک لیبل داغ ٬ و کد هدف،并识别 کد هدف 风险
- از零 ساخت یک ویکتور TF-IDF,并 توضیح دهد چرا در متن طبقه بندی 中优于原始词频
- 应用基于过器  ویژگی های انتخاب                                                                                                                                                                                                                                                          

## 问题

شما یک مجموعه داده دارید. شما یک الگوریتم را انتخاب کرده اید. شما آن را آموزش داده اید. نتایج عمومی است. شما یک الگوریتم پیچیده تر را امتحان کرده اید. نتایج هنوز هم عمومی است. شما یک هفته را صرف تنظیم پارامترهای بالا می کنید. تنها افزایش های مرزی است.

بعد کسی داده های اولیه را به ویژگی بهتری تبدیل کرد، یک بازپسین ساده و منطقی به شما شکست داد.

این حالت اغلب اتفاق می افتد. در ML کلاسیک، نحوه نمایش داده از الگورتھم انتخاب مهم تر است. یک مدل شامل تصاویر مربع و تعداد اتاق خواب، هر چه پیچیده تر باشد، هر دو می توانند یک خط خام را به عنوان یک مدل وارد کنند.

مهندسی ویژگی ها فرآیند تبدیل داده های اولیه به قالب نمایش است، که باعث می شود مدل ها به راحتی مدل را پیدا کنند. انتخاب ویژگی ها فرآیند ویژگی هایی است که فقط افزایش صدا را به جای افزایش سیگنال می گذارد.

## 概念

### ویژگی خط لوله

```mermaid
flowchart LR
    A[Raw Data] --> B[Handle Missing Values]
    B --> C[Numerical Transforms]
    B --> D[Categorical Encoding]
    B --> E[Text Features]
    C --> F[Feature Interactions]
    D --> F
    E --> F
    F --> G[Feature Selection]
    G --> H[Model-Ready Data]
```

### ویژگی 数值

اعداد اولیه بسیار کمی می توانند به طور مستقیم برای مدل استفاده شوند.

**Scaling：**بگذارید ویژگی 放到相同范围内,让基于距离的算法(K-Means、KNN、SVM) برابری در مورد تمام ویژگی ها باشد.

**Log transform：**压缩右偏分布(收入、人口、词频) ;;把乘法关系转换为加法关系

**Binning：**به عنوان یک کلاس به عنوان یک کلاس تبدیل خواهد شد. رابطه بین ویژگی و هدف غیر خطی است اما در تقسیم بندی بسیار مفید است.

**Polynomial features：**创建 $x^2$$x^3$$x_1 x_2$● اجازه دهید مدل های خطی بتوانند روابط غیر خطی را ضبط کنند، قیمت تولید بیشتر ویژگی ها

### ویژگی های دسته بندی

مدل نیاز به اعداد دارد.

**One-hot encoding：**برای هر دسته ایجاد یک دو بعدی در دسته بندی کنید. رنگ = قرمز / آبی / سبز به سه دسته تبدیل می شود: قرمز  آبی  سبز.

**Label encoding：**برای هر دسته بندی نقشه برداری به یک عدد کامل: قرمز=0、 آبی=1、 سبز=2── آن را به ترتیب اشتباه معرفی می کند.

**Target encoding：**استفاده از این دسته برای تغییر اندازه هدف برای هر دسته. بسیار قوی است، اما خطرناکی است.

### 文本 ویژگی

**Count vectorizer：**统计每个词在文档中出现的次数――猫坐在床上会变成 {the: 2, cat: 1, sat: 1, on: 1, mat: 1}──

**TF-IDF：**اصطلاح فرکانس-عكس فرکانس سندها٬ براساس تفاوت بین کلمات در اسناد٬ به عنوان مثال the

```math
\begin{aligned}
\text{TF}(\text{word}, \text{doc}) &= \frac{\text{词在文档中的出现次数}}{\text{文档总词数}} \\
\text{IDF}(\text{word}) &= \log \frac{\text{文档总数}}{\text{包含该词的文档数}} \\
\text{TF-IDF} &= \text{TF} \cdot \text{IDF}
\end{aligned}
```

### 缺失值

داده های واقعی به صورت خالی وجود دارد.

- **Drop rows：** فقط در زمان عدم وجود داده کمتر و به صورت زمان استفاده
- **Mean/median imputation：**简单,能保持特征的中心(وسط نسبت به خارج از محدوده 更稳健), اما می کند تغییر آن, و همه پر کردن ارزش را به یک اوج جمع می کند, بنابراین شکل توزیع تغییر می کند
- **Mode imputation：**با توجه به ویژگی های دسته بندی
- **Indicator column：**در فرض کردن  قبل از اضافه کردن یک دو进制列 was_this_missing── این واقعیت از دست دادن داده ها در خود ممکن است دارای مقدار اطلاعات باشد
- **Forward/backward fill：**با استفاده از داده های زمان

### تعامل ویژگی

بعضی اوقات رابطه ای در میان ترکیب وجود دارد.$\text{BMI} = \text{体重} / \text{身高}^2$ 有预测力── تعاملات ویژگی ها 会放大功能空间, بنابراین باید از علم حوزه انتخاب صحیح را ترکیب کنید──

### انتخاب ویژگی

ویژگی 越多 همیشه بهتر نیست. 无关 Feature Will increase noise, improve training time,并可能导致 بیش از حد مناسب است.

**Filter methods（pre-model）：**
- ارتباط: انتقال یکدیگر به شدت مرتبط ویژگی (冗余)
- اطلاعات متقابل: اندازه گیری دانستن یک ویژگی می تواند میزان عدم اطمینان در مورد هدف را کاهش دهد
- حد اختلاف: انتقال تقریباً تغییر نمی کند ویژگی

**Wrapper methods（model-based）：**
- L1 تنظیمات ((Lasso):把无关 ویژگی
- حذف ویژگی های تکراری: آموزش ٬ حذف مهمترین ویژگی ٬重复

**为什么 selection 重要：**یک مدل دارای 10 ویژگی خوب، معمولاً یک مدل دارای 10 ویژگی خوب را به دست می آورد و 90 ویژگی صدا را به عنوان یک مدل می دهد.


```figure
feature-scaling
```

## ساختش

### 步骤 1: تغییر ارزش ارقام از صفر

```python
import math


def min_max_scale(values):
    min_val = min(values)
    max_val = max(values)
    if max_val == min_val:
        return [0.0] * len(values)
    return [(v - min_val) / (max_val - min_val) for v in values]


def standardize(values):
    n = len(values)
    mean = sum(values) / n
    variance = sum((v - mean) ** 2 for v in values) / n
    std = math.sqrt(variance) if variance > 0 else 1.0
    return [(v - mean) / std for v in values]


def log_transform(values):
    return [math.log(v + 1) for v in values]


def bin_values(values, n_bins=5):
    min_val = min(values)
    max_val = max(values)
    bin_width = (max_val - min_val) / n_bins
    if bin_width == 0:
        return [0] * len(values)
    result = []
    for v in values:
        bin_idx = int((v - min_val) / bin_width)
        bin_idx = min(bin_idx, n_bins - 1)
        result.append(bin_idx)
    return result


def polynomial_features(row, degree=2):
    n = len(row)
    result = list(row)
    if degree >= 2:
        for i in range(n):
            result.append(row[i] ** 2)
        for i in range(n):
            for j in range(i + 1, n):
                result.append(row[i] * row[j])
    return result
```

### 步骤 2: از صفر انجام کد بندی دسته بندی

```python
def one_hot_encode(values):
    categories = sorted(set(values))
    cat_to_idx = {cat: i for i, cat in enumerate(categories)}
    n_cats = len(categories)

    encoded = []
    for v in values:
        row = [0] * n_cats
        row[cat_to_idx[v]] = 1
        encoded.append(row)

    return encoded, categories


def label_encode(values):
    categories = sorted(set(values))
    cat_to_int = {cat: i for i, cat in enumerate(categories)}
    return [cat_to_int[v] for v in values], cat_to_int


def target_encode(feature_values, target_values, smoothing=10):
    global_mean = sum(target_values) / len(target_values)

    category_stats = {}
    for feat, target in zip(feature_values, target_values):
        if feat not in category_stats:
            category_stats[feat] = {"sum": 0.0, "count": 0}
        category_stats[feat]["sum"] += target
        category_stats[feat]["count"] += 1

    encoding = {}
    for cat, stats in category_stats.items():
        cat_mean = stats["sum"] / stats["count"]
        weight = stats["count"] / (stats["count"] + smoothing)
        encoding[cat] = weight * cat_mean + (1 - weight) * global_mean

    return [encoding[v] for v in feature_values], encoding
```

### 步骤 3: از صفر实现 متن ویژگی

```python
def count_vectorize(documents):
    vocab = {}
    idx = 0
    for doc in documents:
        for word in doc.lower().split():
            if word not in vocab:
                vocab[word] = idx
                idx += 1

    vectors = []
    for doc in documents:
        vec = [0] * len(vocab)
        for word in doc.lower().split():
            vec[vocab[word]] += 1
        vectors.append(vec)

    return vectors, vocab


def tfidf(documents):
    n_docs = len(documents)

    vocab = {}
    idx = 0
    for doc in documents:
        for word in doc.lower().split():
            if word not in vocab:
                vocab[word] = idx
                idx += 1

    doc_freq = {}
    for doc in documents:
        seen = set()
        for word in doc.lower().split():
            if word not in seen:
                doc_freq[word] = doc_freq.get(word, 0) + 1
                seen.add(word)

    vectors = []
    for doc in documents:
        words = doc.lower().split()
        word_count = len(words)
        tf_map = {}
        for word in words:
            tf_map[word] = tf_map.get(word, 0) + 1

        vec = [0.0] * len(vocab)
        for word, count in tf_map.items():
            tf = count / word_count
            idf = math.log(n_docs / doc_freq[word])
            vec[vocab[word]] = tf * idf
        vectors.append(vec)

    return vectors, vocab
```

### مرحله 4: از صفر تحقق فرض افت ارزش

```python
def impute_mean(values):
    present = [v for v in values if v is not None]
    if not present:
        return [0.0] * len(values), 0.0
    mean = sum(present) / len(present)
    return [v if v is not None else mean for v in values], mean


def impute_median(values):
    present = sorted(v for v in values if v is not None)
    if not present:
        return [0.0] * len(values), 0.0
    n = len(present)
    if n % 2 == 0:
        median = (present[n // 2 - 1] + present[n // 2]) / 2
    else:
        median = present[n // 2]
    return [v if v is not None else median for v in values], median


def impute_mode(values):
    present = [v for v in values if v is not None]
    if not present:
        return values, None
    counts = {}
    for v in present:
        counts[v] = counts.get(v, 0) + 1
    mode = max(counts, key=counts.get)
    return [v if v is not None else mode for v in values], mode


def add_missing_indicator(values):
    return [0 if v is not None else 1 for v in values]
```

### 步骤 5: از صفر实现 انتخاب ویژگی

```python
def correlation(x, y):
    n = len(x)
    mean_x = sum(x) / n
    mean_y = sum(y) / n
    cov = sum((xi - mean_x) * (yi - mean_y) for xi, yi in zip(x, y)) / n
    std_x = math.sqrt(sum((xi - mean_x) ** 2 for xi in x) / n)
    std_y = math.sqrt(sum((yi - mean_y) ** 2 for yi in y) / n)
    if std_x == 0 or std_y == 0:
        return 0.0
    return cov / (std_x * std_y)


def mutual_information(feature, target, n_bins=10):
    feat_min = min(feature)
    feat_max = max(feature)
    bin_width = (feat_max - feat_min) / n_bins if feat_max != feat_min else 1.0
    feat_binned = [
        min(int((f - feat_min) / bin_width), n_bins - 1) for f in feature
    ]

    n = len(feature)
    target_classes = sorted(set(target))

    feat_bins = sorted(set(feat_binned))
    p_feat = {}
    for b in feat_bins:
        p_feat[b] = feat_binned.count(b) / n

    p_target = {}
    for t in target_classes:
        p_target[t] = target.count(t) / n

    mi = 0.0
    for b in feat_bins:
        for t in target_classes:
            joint_count = sum(
                1 for fb, tv in zip(feat_binned, target) if fb == b and tv == t
            )
            p_joint = joint_count / n
            if p_joint > 0:
                mi += p_joint * math.log(p_joint / (p_feat[b] * p_target[t]))

    return mi


def variance_threshold(features, threshold=0.01):
    n_features = len(features[0])
    n_samples = len(features)
    selected = []

    for j in range(n_features):
        col = [features[i][j] for i in range(n_samples)]
        mean = sum(col) / n_samples
        var = sum((v - mean) ** 2 for v in col) / n_samples
        if var >= threshold:
            selected.append(j)

    return selected


def remove_correlated(features, threshold=0.9):
    n_features = len(features[0])
    n_samples = len(features)

    to_remove = set()
    for i in range(n_features):
        if i in to_remove:
            continue
        col_i = [features[r][i] for r in range(n_samples)]
        for j in range(i + 1, n_features):
            if j in to_remove:
                continue
            col_j = [features[r][j] for r in range(n_samples)]
            corr = abs(correlation(col_i, col_j))
            if corr >= threshold:
                to_remove.add(j)

    return [i for i in range(n_features) if i not in to_remove]
```

### مرحله 6: کامل خط و نمایش

```python
import random


def make_housing_data(n=200, seed=42):
    random.seed(seed)
    data = []
    for _ in range(n):
        sqft = random.uniform(500, 5000)
        bedrooms = random.choice([1, 2, 3, 4, 5])
        age = random.uniform(0, 50)
        neighborhood = random.choice(["downtown", "suburbs", "rural"])
        has_pool = random.choice([True, False])

        sqft_with_missing = sqft if random.random() > 0.05 else None
        age_with_missing = age if random.random() > 0.08 else None

        price = (
            50 * sqft
            + 20000 * bedrooms
            - 1000 * age
            + (50000 if neighborhood == "downtown" else 10000 if neighborhood == "suburbs" else 0)
            + (15000 if has_pool else 0)
            + random.gauss(0, 20000)
        )

        data.append({
            "sqft": sqft_with_missing,
            "bedrooms": bedrooms,
            "age": age_with_missing,
            "neighborhood": neighborhood,
            "has_pool": has_pool,
            "price": price,
        })
    return data


if __name__ == "__main__":
    data = make_housing_data(200)

    print("=== Raw Data Sample ===")
    for row in data[:3]:
        print(f"  {row}")

    sqft_raw = [d["sqft"] for d in data]
    age_raw = [d["age"] for d in data]
    prices = [d["price"] for d in data]

    print("\n=== Missing Value Handling ===")
    sqft_missing = sum(1 for v in sqft_raw if v is None)
    age_missing = sum(1 for v in age_raw if v is None)
    print(f"  sqft missing: {sqft_missing}/{len(sqft_raw)}")
    print(f"  age missing: {age_missing}/{len(age_raw)}")

    sqft_indicator = add_missing_indicator(sqft_raw)
    age_indicator = add_missing_indicator(age_raw)
    sqft_imputed, sqft_fill = impute_median(sqft_raw)
    age_imputed, age_fill = impute_mean(age_raw)
    print(f"  sqft filled with median: {sqft_fill:.0f}")
    print(f"  age filled with mean: {age_fill:.1f}")

    print("\n=== Numerical Transforms ===")
    sqft_scaled = standardize(sqft_imputed)
    age_scaled = min_max_scale(age_imputed)
    sqft_log = log_transform(sqft_imputed)
    age_binned = bin_values(age_imputed, n_bins=5)
    print(f"  sqft standardized: mean={sum(sqft_scaled)/len(sqft_scaled):.4f}, std={math.sqrt(sum(v**2 for v in sqft_scaled)/len(sqft_scaled)):.4f}")
    print(f"  age min-max: [{min(age_scaled):.2f}, {max(age_scaled):.2f}]")
    print(f"  age bins: {sorted(set(age_binned))}")

    print("\n=== Categorical Encoding ===")
    neighborhoods = [d["neighborhood"] for d in data]

    ohe, ohe_cats = one_hot_encode(neighborhoods)
    print(f"  One-hot categories: {ohe_cats}")
    print(f"  Sample encoding: {neighborhoods[0]} -> {ohe[0]}")

    le, le_map = label_encode(neighborhoods)
    print(f"  Label encoding map: {le_map}")

    te, te_map = target_encode(neighborhoods, prices, smoothing=10)
    print(f"  Target encoding: {({k: round(v) for k, v in te_map.items()})}")

    print("\n=== Text Features ===")
    descriptions = [
        "large modern house with pool",
        "small cozy cottage near downtown",
        "spacious family home with large yard",
        "modern apartment downtown with view",
        "rustic cabin in rural area",
    ]
    cv, cv_vocab = count_vectorize(descriptions)
    print(f"  Vocabulary size: {len(cv_vocab)}")
    print(f"  Doc 0 non-zero features: {sum(1 for v in cv[0] if v > 0)}")

    tf, tf_vocab = tfidf(descriptions)
    print(f"  TF-IDF vocabulary size: {len(tf_vocab)}")
    top_words = sorted(tf_vocab.keys(), key=lambda w: tf[0][tf_vocab[w]], reverse=True)[:3]
    print(f"  Doc 0 top TF-IDF words: {top_words}")

    print("\n=== Polynomial Features ===")
    sample_row = [sqft_scaled[0], age_scaled[0]]
    poly = polynomial_features(sample_row, degree=2)
    print(f"  Input: {[round(v, 4) for v in sample_row]}")
    print(f"  Polynomial: {[round(v, 4) for v in poly]}")
    print(f"  Features: [x1, x2, x1^2, x2^2, x1*x2]")

    print("\n=== Feature Selection ===")
    feature_matrix = [
        [sqft_scaled[i], age_scaled[i], float(sqft_indicator[i]), float(age_indicator[i])]
        + ohe[i]
        for i in range(len(data))
    ]

    print(f"  Total features: {len(feature_matrix[0])}")

    surviving_var = variance_threshold(feature_matrix, threshold=0.01)
    print(f"  After variance threshold (0.01): {len(surviving_var)} features kept")

    surviving_corr = remove_correlated(feature_matrix, threshold=0.9)
    print(f"  After correlation filter (0.9): {len(surviving_corr)} features kept")

    binary_prices = [1 if p > sum(prices) / len(prices) else 0 for p in prices]
    print("\n  Mutual information with target:")
    feature_names = ["sqft", "age", "sqft_missing", "age_missing"] + [f"neigh_{c}" for c in ohe_cats]
    for j in range(len(feature_matrix[0])):
        col = [feature_matrix[i][j] for i in range(len(feature_matrix))]
        mi = mutual_information(col, binary_prices, n_bins=10)
        print(f"    {feature_names[j]}: MI={mi:.4f}")

    print("\n  Correlation with price:")
    for j in range(len(feature_matrix[0])):
        col = [feature_matrix[i][j] for i in range(len(feature_matrix))]
        corr = correlation(col, prices)
        print(f"    {feature_names[j]}: r={corr:.4f}")
```

## استفاده کن

با استفاده از آموزش های کوچک، این تغییرات می تواند لوله های تولید شده را ترکیب کند:

```python
from sklearn.preprocessing import StandardScaler, OneHotEncoder, PolynomialFeatures
from sklearn.impute import SimpleImputer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.feature_selection import mutual_info_classif, VarianceThreshold
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline

numeric_pipe = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler()),
])

categorical_pipe = Pipeline([
    ("encoder", OneHotEncoder(sparse_output=False)),
])

preprocessor = ColumnTransformer([
    ("num", numeric_pipe, ["sqft", "age"]),
    ("cat", categorical_pipe, ["neighborhood"]),
])
```

از نسخه ی صفر به طور کامل نشان می دهد که هر تحول در داخل چه اتفاقی افتاده است. نسخه ی کُک به طور کلی وضعیت مرزی را پردازش می کند.

## تحویلش بده

本课会产出:
- `outputs/prompt-feature-engineer.md`- یک پرامپت برای استفاده از ویژگی طراحی سیستم اطلاعات اولیه

## تمرین

1. به سمت تغییر در مقدار اضافه کردن مقیاس قوی است، استفاده از میانگین و بین کوارتیل محدوده، به جای متوسط و انحراف استاندارد)
2. 实现 کدگذاری هدف یکتا: برای هر خط، محاسبه حذف                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                
3. 构建 یک لوله انتخاب ویژگی های خودکار، با ترکیب حد اختلاف٬ فیلتر کردن ارتباط و رتبه بندی اطلاعات متقابل٬ به مجموعه داده های مسکن،并比较所有 ویژگی با مدل نمایش ویژگی های انتخاب شده٬ استفاده ساده از بازپسین خطی)٬

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Feature engineering | “做新列” | 将原始数据转换为能向模型暴露模式的表示形式 |
| Standardization | “把它变正常” | 减去 mean 并除以 standard deviation，使该 Feature 具有 mean=0 和 std=1 |
| One-hot encoding | “做 dummy variables” | 为每个类别创建一个二进制列，每一行中恰好有一列为 1 |
| Target encoding | “用答案来编码” | 用该类别的平均 target value 替换每个类别，并通过 smoothing 防止 overfitting |
| TF-IDF | “高级词频” | Term Frequency 乘以 Inverse Document Frequency：根据词在语料库中的区分度进行加权 |
| Imputation | “填空” | 用估计值（mean、median、mode 或模型预测值）替换缺失值 |
| Feature selection | “扔掉坏列” | 移除增加噪声或冗余的 Feature，只保留对 target 有信号的 Feature |
| Mutual information | “一个东西能告诉你另一个东西多少信息” | 观察变量 X 后，对变量 Y 的不确定性减少量的度量 |
| Data leakage | “不小心作弊” | 在训练过程中使用了预测时不可用的信息，从而得到虚假乐观的结果 |

## 延伸阅读

- [Feature Engineering and Selection (Max Kuhn & Kjell Johnson)](http://www.feat.engineering/)- 免费在线书籍,覆盖 ویژگی های مهندسی کامل图景
- [scikit-learn Preprocessing Guide](https://scikit-learn.org/stable/modules/preprocessing.html)- تمام استاندارد ها را تغییر می دهد
- [Target Encoding Done Right (Micci-Barreca, 2001)](https://dl.acm.org/doi/10.1145/507533.507538)- درباره کدگذاری هدف از نرم کردن
