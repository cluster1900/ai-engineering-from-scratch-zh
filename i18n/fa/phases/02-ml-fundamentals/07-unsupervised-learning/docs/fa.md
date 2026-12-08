# یادگیری بدون نظارت

> 没有标签,没有老师――算法自发发现结构――

**类型:**ساخت و ساز
**语言:**پایتون، تایپ اسکریپت
**前置条件:**مرحله اول ((نوردها و فاصله ها٬ احتمال و توزیع ها)٬ مرحله دوم درس 1-6
**时间:**~ 90 دقیقه

## هدف یادگیری

- از ابتدا به دنبال K-Means、DBSCAN و مدل های مخلوط گاوسی، و مقایسه آنها
- استفاده از نمره صورت و روش لمب  ارزیابی خوشه 质量,并选择最优 K
- توضیح DBSCAN 何時優于 K-Means,并识别哪种算法能处理非球形集群 和外形
- استفاده از روش دسته بندی برای ساخت خط لوله تشخیص ناهنجاری برای نشان دادن نقطه ای از حالت عادی

## 问题

تا کنون، هر بخش از ML  کلاس ها فرض داده های همراه با برچسب: این ورودی است، این درست است. در دنیای واقعی، هزینه برچسب ها بسیار بالا است.

یادگیری ناآگاه در صورتی که به او اطلاع داده نشود که به دنبال چه چیزی باشد، الگوی را پیدا می کند. آن را می سازد که نقاط داده مشابهی را تقسیم کند، ساختار پنهان را پیدا کند و ناهنجاری را نشان دهد. اگر یادگیری ناآگاه مانند یادگیری با پاسخ از مواد آموزشی باشد، یادگیری ناآگاه به داده های اولیه نگاه می کند تا الگوی خود را نشان دهد.

 مسئله این است که: بدون برچسب، شما نمی توانید مستقیماً اندازه گیری کنید درست یا اشتباه.

## 核心概念

### دسته بندی:把相似的事物分到一起

دسته بندی می کند هر نقطه داده را به یک گروه تقسیم کند، تا نقاط در گروه مشابهی بین یکدیگر نسبت به نقاط در گروه دیگر بیشتر شبیه باشند.

```mermaid
flowchart LR
    A[Raw Data] --> B{Choose Method}
    B --> C[K-Means]
    B --> D[DBSCAN]
    B --> E[Hierarchical]
    B --> F[GMM]
    C --> G[Flat, spherical clusters]
    D --> H[Arbitrary shapes, noise detection]
    E --> I[Tree of nested clusters]
    F --> J[Soft assignments, elliptical clusters]
```

### K-معنى: راه اصلي

K-به این معنی که داده ها را به طور مناسب به K 个群 تقسیم می کند. هر یک از آنها دارای یک مرکز است.

الگوریتم لوید:

1. 随机选择 K 个点作为初始中心点
2. به هر نقطه داده به مرکزي نزدیک تر اختصاص ميده
3. هر مرکز را دوباره محاسبه کنید به طور متوسط نقطه توزیع شده
4. 重复步骤 2-3 تا نتیجه توزیع تغییر نکند

目标函数 () اندازه گیری کل فاصله مربع هر نقطه تا مرکز آن. K-Means 会最小化这个值,但只能找到局部最小值.

### 选择 K

دو نوع روش:

**Elbow method：**برای$K = 1, 2, 3, \ldots, n$运行 K-Means。 رسم جرات با K 关系图──寻找,也就是继续增加集群时 时 inertia 不再显著下降的位置──

**Silhouette score：**برای هر نقطه، اندازه گیری آن را به اندازه مشابه خود را cluster$a$) نسبت به سایر گروه های اخیر$b$) چگونه:$(b - a) / \max(a, b)$، دامنه از -1 ((分错群) تا +1 ((分错群) 划分良好)  برای همه نقطه های اخذ متوسط دریافت کل بخش های تعداد

### DBSCAN: گروه بندی مبتنی بر چگالی

K-به معنی فرضیه کلسٹر است که شکل گلوله ای دارد،并 شما را مجبور می کند پیش از انتخاب K―DBSCAN این دو فرضیه را انجام ندهند― این کلسٹر را به شکل منطقه ای نادر جدا می کند٬

دو عنصر:
- **eps**: نصف قطر
- **min_samples**: کمترین تعداد نقاط مورد نیاز برای تشکیل منطقه

سه طبقه:
- **Core point**: در eps  فاصله حداقل وجود دارد min_samples 个点
- **Border point**در محدوده ي نقطه ي اصليي قرار دارد، اما خود نقطه ي اصلي نيست
- **Noise point**نه نقطه اصلی و نه نقطه مرزی.

DBSCAN 会把彼此位于eps 范围内的核心点 连接到同一集群──边界点 会加入附近的核心点 所在的集群──噪音点不属于任何集群──

优点:能发现任意形状的集群,自动确定集群 数量,识别异差点:难以处理密度差较大的集群――

### گروه بندی سلسله مراتبی

构建嵌套集群的树(دندروگرام)

جمع بندی ((自底向上):
1. از هر نقطه همشون همشون همشون
2. 合并两个最近的集群
3. تکرار، تا وقتي که فقط يه دسته باقي ميره
4. در سطح انتظار، از این دسته بندی، K 个 را بدست می آوریم

فاصله نزدیک بین گروه ها را می توان به این شکل اندازه گیری کرد:
- **Single linkage**: کمترین فاصله بین دو خوشه در میان هر دو نقطه
- **Complete linkage**: حداکثر فاصله بین هر دو نقطه
- **Average linkage**: میانگین فاصله بین تمام نقاط
- **Ward's method**: منجر به افزایش حداقل تفاوت مجموعی در ترکیب

### مدل های مخلوط گاس (GMM)

K-معانی 给出硬分配: هر نقطه به طور واقع متعلق به یک خوشه می باشد.

GMM فرض داده ها توسط K 个 Gaussian توزیع ترکیبی تولید، هر توزیع دارای متوسط و متغیر خود است.

- **E-step**: محاسبه هر نقطه متعلق به هر احتمال گاوسی
- **M-step**: به روز رسانی هر گاوسیان ≈ متوسط ≈covariance و وزن مخلوط، به حداکثر رساندن احتمال داده

GMM می تواند کلسٹر دور شکل را بسازد، نه تنها K-Means آن گونه کلسٹر است، بلکه می تواند به طور طبیعی کلسٹر های تعدد را پردازش کند.

### 何時使用何种方法

| Method | Best for | Avoid when |
|--------|----------|------------|
| K-Means | 大型数据集、球形 cluster、已知 K | 形状不规则、存在 outlier |
| DBSCAN | K 未知、任意形状、outlier detection | 密度差异大、维度非常高 |
| Hierarchical | 小型数据集、需要 dendrogram、K 未知 | 大型数据集（$O(n^2)$ memory） |
| GMM | 重叠 cluster、需要软分配 | 非常大的数据集、维度过多 |

### استفاده از دسته بندی انجام تشخیص انومالی

دسته بندی کردن تشخیص غیر طبیعی:
- **K-Means**از هر نقطه ي مركزي فاصله داره
- **DBSCAN**طبق تعریف، نقطه صدا، این یک ناهنجاری است
- **GMM**در تمام گاوسیان احتمال پایین بودن خیلی پایین است


```figure
kmeans-step
```

## ساختش

### مرحله ی اول: از ابتدا به دست آوردن K-Means

```python
import math
import random


def euclidean_distance(a, b):
    return math.sqrt(sum((ai - bi) ** 2 for ai, bi in zip(a, b)))


def kmeans(data, k, max_iterations=100, seed=42):
    random.seed(seed)
    n_features = len(data[0])

    centroids = random.sample(data, k)

    for iteration in range(max_iterations):
        clusters = [[] for _ in range(k)]
        assignments = []

        for point in data:
            distances = [euclidean_distance(point, c) for c in centroids]
            nearest = distances.index(min(distances))
            clusters[nearest].append(point)
            assignments.append(nearest)

        new_centroids = []
        for cluster in clusters:
            if len(cluster) == 0:
                new_centroids.append(random.choice(data))
                continue
            centroid = [
                sum(point[j] for point in cluster) / len(cluster)
                for j in range(n_features)
            ]
            new_centroids.append(centroid)

        if all(
            euclidean_distance(old, new) < 1e-6
            for old, new in zip(centroids, new_centroids)
        ):
            print(f"  Converged at iteration {iteration + 1}")
            break

        centroids = new_centroids

    return assignments, centroids
```

### 步骤 2: روش دست و پای و نمره صورت

```python
def compute_inertia(data, assignments, centroids):
    total = 0.0
    for point, cluster_id in zip(data, assignments):
        total += euclidean_distance(point, centroids[cluster_id]) ** 2
    return total


def silhouette_score(data, assignments):
    n = len(data)
    if n < 2:
        return 0.0

    clusters = {}
    for i, c in enumerate(assignments):
        clusters.setdefault(c, []).append(i)

    if len(clusters) < 2:
        return 0.0

    scores = []
    for i in range(n):
        own_cluster = assignments[i]
        own_members = [j for j in clusters[own_cluster] if j != i]

        if len(own_members) == 0:
            scores.append(0.0)
            continue

        a = sum(euclidean_distance(data[i], data[j]) for j in own_members) / len(own_members)

        b = float("inf")
        for cluster_id, members in clusters.items():
            if cluster_id == own_cluster:
                continue
            avg_dist = sum(euclidean_distance(data[i], data[j]) for j in members) / len(members)
            b = min(b, avg_dist)

        if max(a, b) == 0:
            scores.append(0.0)
        else:
            scores.append((b - a) / max(a, b))

    return sum(scores) / len(scores)


def find_best_k(data, max_k=10):
    print("Elbow method:")
    inertias = []
    for k in range(1, max_k + 1):
        assignments, centroids = kmeans(data, k)
        inertia = compute_inertia(data, assignments, centroids)
        inertias.append(inertia)
        print(f"  K={k}: inertia={inertia:.2f}")

    print("\nSilhouette scores:")
    for k in range(2, max_k + 1):
        assignments, centroids = kmeans(data, k)
        score = silhouette_score(data, assignments)
        print(f"  K={k}: silhouette={score:.4f}")

    return inertias
```

### مرحله 3: از ابتدا به DBSCAN

```python
def dbscan(data, eps, min_samples):
    n = len(data)
    labels = [-1] * n
    cluster_id = 0

    def region_query(point_idx):
        neighbors = []
        for i in range(n):
            if euclidean_distance(data[point_idx], data[i]) <= eps:
                neighbors.append(i)
        return neighbors

    visited = [False] * n

    for i in range(n):
        if visited[i]:
            continue
        visited[i] = True

        neighbors = region_query(i)

        if len(neighbors) < min_samples:
            labels[i] = -1
            continue

        labels[i] = cluster_id
        seed_set = list(neighbors)
        seed_set.remove(i)

        j = 0
        while j < len(seed_set):
            q = seed_set[j]

            if not visited[q]:
                visited[q] = True
                q_neighbors = region_query(q)
                if len(q_neighbors) >= min_samples:
                    for nb in q_neighbors:
                        if nb not in seed_set:
                            seed_set.append(nb)

            if labels[q] == -1:
                labels[q] = cluster_id

            j += 1

        cluster_id += 1

    return labels
```

### 步骤 4: مدل مخلوط گاسین (algoritma EM)

```python
def gmm(data, k, max_iterations=100, seed=42):
    random.seed(seed)
    n = len(data)
    d = len(data[0])

    indices = random.sample(range(n), k)
    means = [list(data[i]) for i in indices]
    variances = [1.0] * k
    weights = [1.0 / k] * k

    def gaussian_pdf(x, mean, variance):
        d = len(x)
        coeff = 1.0 / ((2 * math.pi * variance) ** (d / 2))
        exponent = -sum((xi - mi) ** 2 for xi, mi in zip(x, mean)) / (2 * variance)
        return coeff * math.exp(max(exponent, -500))

    for iteration in range(max_iterations):
        responsibilities = []
        for i in range(n):
            probs = []
            for j in range(k):
                probs.append(weights[j] * gaussian_pdf(data[i], means[j], variances[j]))
            total = sum(probs)
            if total == 0:
                total = 1e-300
            responsibilities.append([p / total for p in probs])

        old_means = [list(m) for m in means]

        for j in range(k):
            r_sum = sum(responsibilities[i][j] for i in range(n))
            if r_sum < 1e-10:
                continue

            weights[j] = r_sum / n

            for dim in range(d):
                means[j][dim] = sum(
                    responsibilities[i][j] * data[i][dim] for i in range(n)
                ) / r_sum

            variances[j] = sum(
                responsibilities[i][j]
                * sum((data[i][dim] - means[j][dim]) ** 2 for dim in range(d))
                for i in range(n)
            ) / (r_sum * d)
            variances[j] = max(variances[j], 1e-6)

        shift = sum(
            euclidean_distance(old_means[j], means[j]) for j in range(k)
        )
        if shift < 1e-6:
            print(f"  GMM converged at iteration {iteration + 1}")
            break

    assignments = []
    for i in range(n):
        assignments.append(responsibilities[i].index(max(responsibilities[i])))

    return assignments, means, weights, responsibilities
```

### مرحله 5: تولید داده های تست و اجرا تمام محتوا

```python
def make_blobs(centers, n_per_cluster=50, spread=0.5, seed=42):
    random.seed(seed)
    data = []
    true_labels = []
    for label, (cx, cy) in enumerate(centers):
        for _ in range(n_per_cluster):
            x = cx + random.gauss(0, spread)
            y = cy + random.gauss(0, spread)
            data.append([x, y])
            true_labels.append(label)
    return data, true_labels


def make_moons(n_samples=200, noise=0.1, seed=42):
    random.seed(seed)
    data = []
    labels = []
    n_half = n_samples // 2
    for i in range(n_half):
        angle = math.pi * i / n_half
        x = math.cos(angle) + random.gauss(0, noise)
        y = math.sin(angle) + random.gauss(0, noise)
        data.append([x, y])
        labels.append(0)
    for i in range(n_half):
        angle = math.pi * i / n_half
        x = 1 - math.cos(angle) + random.gauss(0, noise)
        y = 1 - math.sin(angle) - 0.5 + random.gauss(0, noise)
        data.append([x, y])
        labels.append(1)
    return data, labels


if __name__ == "__main__":
    centers = [[2, 2], [8, 3], [5, 8]]
    data, true_labels = make_blobs(centers, n_per_cluster=50, spread=0.8)

    print("=== K-Means on 3 blobs ===")
    assignments, centroids = kmeans(data, k=3)
    print(f"  Centroids: {[[round(c, 2) for c in cent] for cent in centroids]}")
    sil = silhouette_score(data, assignments)
    print(f"  Silhouette score: {sil:.4f}")

    print("\n=== Elbow Method ===")
    find_best_k(data, max_k=6)

    print("\n=== DBSCAN on 3 blobs ===")
    db_labels = dbscan(data, eps=1.5, min_samples=5)
    n_clusters = len(set(db_labels) - {-1})
    n_noise = db_labels.count(-1)
    print(f"  Found {n_clusters} clusters, {n_noise} noise points")

    print("\n=== GMM on 3 blobs ===")
    gmm_assignments, gmm_means, gmm_weights, _ = gmm(data, k=3)
    print(f"  Means: {[[round(m, 2) for m in mean] for mean in gmm_means]}")
    print(f"  Weights: {[round(w, 3) for w in gmm_weights]}")
    gmm_sil = silhouette_score(data, gmm_assignments)
    print(f"  Silhouette score: {gmm_sil:.4f}")

    print("\n=== DBSCAN on moons (non-spherical clusters) ===")
    moon_data, moon_labels = make_moons(n_samples=200, noise=0.1)
    moon_db = dbscan(moon_data, eps=0.3, min_samples=5)
    n_moon_clusters = len(set(moon_db) - {-1})
    n_moon_noise = moon_db.count(-1)
    print(f"  Found {n_moon_clusters} clusters, {n_moon_noise} noise points")

    print("\n=== K-Means on moons (will fail to separate) ===")
    moon_km, moon_centroids = kmeans(moon_data, k=2)
    moon_sil = silhouette_score(moon_data, moon_km)
    print(f"  Silhouette score: {moon_sil:.4f}")
    print("  K-Means splits moons poorly because they are not spherical")

    print("\n=== Anomaly detection with DBSCAN ===")
    anomaly_data = list(data)
    anomaly_data.append([20.0, 20.0])
    anomaly_data.append([-5.0, -5.0])
    anomaly_data.append([15.0, 0.0])
    anomaly_labels = dbscan(anomaly_data, eps=1.5, min_samples=5)
    anomalies = [
        anomaly_data[i]
        for i in range(len(anomaly_labels))
        if anomaly_labels[i] == -1
    ]
    print(f"  Detected {len(anomalies)} anomalies")
    for a in anomalies[-3:]:
        print(f"    Point {[round(v, 2) for v in a]}")
```

## استفاده کن

با استفاده از سکیت-لرن، همان الگوریتم می تواند یک行完成:

```python
from sklearn.cluster import KMeans, DBSCAN, AgglomerativeClustering
from sklearn.mixture import GaussianMixture
from sklearn.metrics import silhouette_score as sklearn_silhouette

km = KMeans(n_clusters=3, random_state=42).fit(data)
db = DBSCAN(eps=1.5, min_samples=5).fit(data)
agg = AgglomerativeClustering(n_clusters=3).fit(data)
gmm_model = GaussianMixture(n_components=3, random_state=42).fit(data)
```

از ابتدا نسخه های انجام شده به طور دقیق نشان می دهد که این کتابخانه ها در محاسبه چیست. K-Means در میان توزیع و دوباره محاسبه.

## تحویلش بده

این کلاس از K-Means و DBSCAN و GMM حاصل شده است.

## تمرین

1. 实现 K-Means++ ابتدایی: نه به طور تصادفی مرکز را انتخاب کنید، بلکه به طور تصادفی اولین مرکز را انتخاب کنید، سپس هر مرکز را با احتمال مناسب فاصله مربع مرکز نزدیک ترین مرکز انتخاب کنید.
2. به عنوان یک لیست پوشه های مشترک در سطح مختلف به اشتراک بگذارید،并 با K-Means 结果比较。
3.  ساخت یک لوله تشخیص ناهنجاری ساده: در یک داده DBSCAN و GMM اجرا می شود، نشان دو روش هر دو به عنوان نقطه های خارج از حد شناخته می شود:                                                                                                                                                                                                                                          

## 关键术语

| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Clustering | “把相似的事物分组” | 将数据划分为若干子集，使组内相似度高于组间相似度，并由特定距离度量来衡量 |
| Centroid | “cluster 的中心” | 分配给某个 cluster 的所有点的均值；K-Means 将其用作 cluster 的代表 |
| Inertia | “cluster 有多紧凑” | 每个点到其所属 centroid 的平方距离之和；越低表示越紧凑 |
| Silhouette score | “cluster 分离得有多好” | 对每个点计算 $(b - a) / \max(a, b)$，其中 $a$ 是平均 cluster 内距离，$b$ 是最近 cluster 的平均距离 |
| Core point | “稠密区域中的点” | 在 DBSCAN 中，eps 距离内至少有 min_samples 个邻居的点 |
| EM algorithm | “软 K-Means” | Expectation-Maximization：迭代计算成员概率（E-step）并更新 distribution 参数（M-step） |
| Dendrogram | “cluster 的树” | 一种树状图，展示 hierarchical clustering 中 cluster 被合并的顺序以及合并时的距离 |
| Anomaly | “一个 outlier” | 不符合预期模式的数据点，在 DBSCAN 中被识别为 noise，或在 GMM 中被识别为低概率点 |

## 延伸阅读

- [Stanford CS229 - Unsupervised Learning](https://cs229.stanford.edu/notes2022fall/main_notes.pdf)- اندرو نگ در مورد گروه بندی و یادداشت های سخنرانی EM
- [scikit-learn Clustering Guide](https://scikit-learn.org/stable/modules/clustering.html)- برای تمام الگوریتم های دسته بندی، نمونه های قابل مشاهده وجود دارد
- [DBSCAN original paper (Ester et al., 1996)](https://www.aaai.org/Papers/KDD/1996/KDD96-037.pdf)-  پیشنهاد کردن گروه بندی مبتنی بر چگالی
