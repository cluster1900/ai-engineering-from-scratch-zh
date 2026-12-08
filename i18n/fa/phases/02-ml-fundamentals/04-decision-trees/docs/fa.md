# درختان تصمیم گیری و جنگل های تصادفی

> درخت تصمیم گیری فقط یک نقشه ی فرآیند است اما جنگل که از درختان زیادی تشکیل شده است یکی از قدرتمندترین ابزار ML است.

**类型：**ساخت
**语言：**پایتون، تایپ اسکریپت
**先修要求：**مرحله اول ((درسه های ۹ نظریه اطلاعات، ۶ احتمال)
**时间：**حدود 90 دقیقه

## هدف یادگیری

- 实现 نجس شدن Gini  انتروپی و اطلاعات بدست آوردن  محاسبه، برای پیدا کردن بهترین تقسیم درخت تصمیم
- از零构建一个决策树分类器,并加入预剪切 控制(最大深度、min样本)
- استفاده از نمونه گیری بوترپ و ویژگی تصادفی سازی  ساخت جنگل تصادفی،并 توضیح دهد چرا می تواند تفاوت را کاهش دهد
- مقایسه اهمیت ویژگی MDI با اهمیت permutation،并识别 MDI

## 问题

شما داده های جدولی دارید. در این حالت، یک ویژگی وجود دارد که شما می خواهید به آن ها پیش بینی کنید. شما می توانید به طور مستقیم به یک شبکه عصبی برسید. اما برای داده های جدولی، مدل های مبتنی بر درخت (درخت های تصمیم گیری، جنگل های تصادفی، درختان افزوده شده) ، ادامه بهتر از یادگیری عمیق است.

چرا؟ درخت  بدون نیاز به پیش پردازش 就能处理混合特征 类型(عددی 和 دسته بندی)  آنها بدون نیاز به ویژگی مهندسی 就能处理非线性关系── آنها دارای تفسیر هستند: شما می توانید درخت را ببینید، دقیقا ببینید یک پیش بینی است که چگونه به وجود می آید── در حالی که جنگل های تصادفی با درختان بسیاری  متوسط، به اندازه متوسط در مجموعه داده های بالا  مقاومت بسیار قوی دارند──

در این درس از تقسیم تکراری استفاده می شود از صفر ساخت درختان تصمیم گیری، سپس بر روی آن ساخت جنگل تصادفی. شما می توانید معیارهای تقسیم را تحقق دهید.

## 核心概念

### درخت تصمیم چیکار میکنی

درخت تصمیم گیری 通过 طرح یک سری سوال ها، فضای ویژگی را به یک منطقه مربع تقسیم کنید.

```mermaid
graph TD
    A["Age < 30?"] -->|Yes| B["Income > 50k?"]
    A -->|No| C["Credit Score > 700?"]
    B -->|Yes| D["Approve"]
    B -->|No| E["Deny"]
    C -->|Yes| F["Approve"]
    C -->|No| G["Deny"]
```

هر گره داخلی با یک حد استفاده می کند 测试某特性―― هر گره برگ پیش بینی می کند―― برای طبقه بندی یک نقطه داده جدید، شما از ریشه شروع می کنید، در امتداد شاخه ها پیشروی می کنید، تا به یک برگ برسید――

درخت از بالا به پایین  طرز ساخت: در هر گره، بهترین ویژگی و حد را انتخاب کنید

### معیارهای تقسیم بندی: ناپاکی را اندازه گیری کنید

در هر گره، ما یک گروه نمونه داریم. ما می خواهیم آنها را تقسیم کنیم تا گره های کودک تولید شده تا حد ممکن خالص باشند.

**Gini impurity** اندازه گیری این است که: اگر طبق توزیع کلاس این گره  به یک برچسب 贴 نمونه انتخاباتی داده شود، احتمال اینکه به اشتباه طبقه بندی شود٬

```math
\text{基尼}(S) = 1 - \sum_k p_k^2 \quad \text{其中 } p_k \text{ 是集合 } S \text{ 中类别 } k \text{ 的占比。}
```

برای نودهای خالص (((همه متعلق به یک کلاس هستند) ،Gini = 0。 برای تقسیم دوگانه کلاس های 50/50،Gini = 0.5。越低越好。

```
Example: 6 cats, 4 dogs

Gini = 1 - (0.6^2 + 0.4^2) = 1 - (0.36 + 0.16) = 0.48
```

**Entropy**衡量节 中的信息量(混乱程度) ―― مرحله 1 درس 09 已覆盖。

```math
\text{熵}(S) = -\sum_k p_k \log_2(p_k)
```

对于纯节点,entropy = 0;;对于50/50 دوگانه تقسیم,entropy = 1.0;;越低越好;;

```
Example: 6 cats, 4 dogs

Entropy = -(0.6 * log2(0.6) + 0.4 * log2(0.4))
        = -(0.6 * -0.737 + 0.4 * -1.322)
        = 0.442 + 0.529
        = 0.971 bits
```

**Information gain** بعد از تقسیم                                                                                                                                                                                                                                                             

```math
\begin{aligned}
& IG(S, \text{特征}, \text{阈值}) = \text{不纯度}(S) - \text{weighted\_avg}(\text{不纯度}(S_{\text{左子节点}}), \text{不纯度}(S_{\text{右子节点}})) \\[4pt]
& \text{其中，权重是每个子节点的样本占比。}
\end{aligned}
```

هر گره بالا الگوریتم طمع: سعی کنید هر ویژگی و هر احتمال حد. انتخاب اطلاعات به دست آوردن بزرگترین.`(feature, threshold)`组合:

### تقسیم 如何工作

对于当前节点上包含 $n$ویژگی های$m$نمونه های 个 نمونه های 个 نمونه های 个 نمونه:

1. برای هر ویژگی$j$($j = 1$تا$n$):
   - به عنوان ویژگی$j$برای نمونه ها
   - به عنوان یک حد در هر نقطه وسط بین ارزش های مختلف
   - 计算 هر حد اطلاعات
2.  انتخاب اطلاعات دستاورد بالاترین ویژگی و حد
3. 将数据 تقسیم به سمت چپ (نمایش <= حد) و سمت راست (نمایش > حد)
4. برای هر فرزند

این نوع طمع نمی تواند بهترین درخت را به دست آورد. اما در عمل، تقسیم طمع بسیار خوب است.

### 停止条件

اگر بدون شرایط توقف، درخت رشد می کند تا هر برگ خالص باشد، یا دوباره نمایه ای از آن را جدا کند، معمولاً تا هر برگ تنها یک نمونه تقسیم می شود. این به طور کامل داده های آموزشی را به خاطر می آورد و بسیار متفاوت است.

**Pre-pruning**تا وقتي که در درخت بودم تموم شد
- حداکثر عمق:当 tree  达到 تعیین عمق 时停止分裂
- حداقل نمونه ها در هر برگ: اگر نمونه های یک گره کمتر باشد$k$,则停止
- حداقل اطلاعات: اگر بهترین تقسیم برای نجس بهبود کمتر از یک حد، متوقف شود
- حداکثر گره های برگ: محدود کردن کل تعداد برگ ها

**Post-pruning**اول درخت کامل رو تولید کن بعد دوباره برگرد و برش کن
- پیچیدگی هزینه[استفاده کنید]: اضافه کردن یک با برگ ها تعداد به طور کامل به صورت مجازات.
- کاهش خطا کاستن: اگر حذف یک زیر درخت نمی تواند خطا اعتبار افزایشی را افزایش دهد، آن را حذف کنید

پیش از کاستن ساده تر و سریع تر است. بعد از کاستن معمولا درختان بهتری تولید می کند، زیرا این به زودی نمی تواند شاخه های مفید را که ممکن است به بعد از آن تقسیم شوند متوقف کند.

### با استفاده از درختان تصمیم گیری بازپسین

 برای بازگشت، پیش بینی برگ ها میانگین ارزش های هدف در میان این برگ ها است.

**Variance reduction**替代 اطلاعات بدست آوردن:

```math
VR(S, \text{特征}, \text{阈值}) = \text{Var}(S) - \text{weighted\_avg}(\text{Var}(S_{\text{左子节点}}), \text{Var}(S_{\text{右子节点}}))
```

选择使变化 降低最多的分区―― Tree 会把输入空间 划分为多个区域,并预测在每个区域中一个常数 (平均值) 

### جنگل های تصادفی: نیروی مجموعه

单棵决策树 具有高变化──数据中的微小变化可能产生完全不同的树木──随机森林 通过许多树木 寻求平均来解决这个问题──

```mermaid
graph TD
    D["Training Data"] --> B1["Bootstrap Sample 1"]
    D --> B2["Bootstrap Sample 2"]
    D --> B3["Bootstrap Sample 3"]
    D --> BN["Bootstrap Sample N"]
    B1 --> T1["Tree 1<br>(random feature subset)"]
    B2 --> T2["Tree 2<br>(random feature subset)"]
    B3 --> T3["Tree 3<br>(random feature subset)"]
    BN --> TN["Tree N<br>(random feature subset)"]
    T1 --> V["Aggregate Predictions<br>(majority vote or average)"]
    T2 --> V
    T3 --> V
    TN --> V
```

دو نوع تصادفی بودن درختان تنوع دارند

**Bagging（bootstrap aggregating）：**هر درخت در یک نمونه بوترپ قرار دارد. آموزش بالا، یعنی نمونه هایی که از داده های آموزش به دست آمده است.

**Feature randomization：**در هر تقسیم، فقط به یک زیر مجموعه ویژگی های تصادفی توجه کنید.$\sqrt{n_{\text{特征}}}$✿ برای بازگشت، ✿$n_{\text{特征}}/3$ این باعث می شه تمام درختان در یک ویژگی غالب در بالا تقسیم شوند

关键洞见: برای بسیاری از درختان غیر مرتبط 求平均, می تواند در شرایط عدم افزایش تعصب تفاوت را کاهش دهد  هر درخت جداگانه ممکن است به طور کلی نشان دهد, اما مجموعه 很强

### اهمیت ویژگی ها

جنگل های تصادفی 天然 ارائه نمره های اهمیت ویژگی های بیشتر:

**Mean Decrease in Impurity (MDI)：**برای هر ویژگی، به طور کلی همه درختان در تمام نقاط استفاده از این ویژگی  کاهش آلودگی ناشی از                                                                                                                                                                                                                                                    

```math
\text{重要性}(\text{特征}_j) = \sum_{\text{使用特征 } j \text{ 划分的节点}} \frac{n_{\text{节点样本数}}}{n_{\text{总样本数}}} \cdot \text{impurity\_decrease}
```

این روش بسیار سریع است، اما به ویژگی های کاردینیالتی بالا و همچنین دارای بسیاری از نقاط تقسیم احتمالی می پردازد.

**Permutation importance**روش دیگری است: با توجه به ارزش های یک ویژگی، دقت مدل را اندازه گیری کنید، مقدار آن کاهش یافته است.

### درخت 何時胜过 عصبیه شبکه

درختان و جنگل ها در داده های جدول بالا معمولاً از شبکه های عصبی برتر هستند.

| Factor | Trees | Neural networks |
|--------|-------|----------------|
| Mixed types (numeric + categorical) | 原生支持 | 需要 encoding |
| Small datasets (< 10k rows) | 表现良好 | 容易 overfit |
| Feature interactions | 通过 splitting 找到 | 需要 architecture design |
| Interpretability | 完全透明 | Black box |
| Training time | 分钟级 | 小时级 |
| Hyperparameter sensitivity | 低 | 高 |

وقتی داده ها دارای ساختار فضایی یا دنباله دار هستند، تصاویر، متن، صوتی)


```figure
decision-tree-depth
```

## ساختش

### 步骤 1: غشای گنی و انترپی

از صفر ساخت این دو معیار تقسیم، و تایید آنها برای چه تقسیم ها یک قضاوت خوب تقسیم است.

```python
import math

def gini_impurity(labels):
    n = len(labels)
    if n == 0:
        return 0.0
    counts = {}
    for label in labels:
        counts[label] = counts.get(label, 0) + 1
    return 1.0 - sum((c / n) ** 2 for c in counts.values())

def entropy(labels):
    n = len(labels)
    if n == 0:
        return 0.0
    counts = {}
    for label in labels:
        counts[label] = counts.get(label, 0) + 1
    return -sum(
        (c / n) * math.log2(c / n) for c in counts.values() if c > 0
    )
```

### 步骤 2: پیدا کردن بهترین تقسیم

尝试 هر ویژگی و هر حد.

```python
def information_gain(parent_labels, left_labels, right_labels, criterion="gini"):
    measure = gini_impurity if criterion == "gini" else entropy
    n = len(parent_labels)
    n_left = len(left_labels)
    n_right = len(right_labels)
    if n_left == 0 or n_right == 0:
        return 0.0
    parent_impurity = measure(parent_labels)
    child_impurity = (
        (n_left / n) * measure(left_labels) +
        (n_right / n) * measure(right_labels)
    )
    return parent_impurity - child_impurity
```

### 步骤 3: ساختار تصمیمات کلاس درخت

تقسیم مکرر٬ پیش بینی و ردیابی اهمیت ویژگی ها٬`_build`در واقع، در این درخت، در واقع، در این درخت، در واقع، در این درخت، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع،

```python
import random

class DecisionTree:
    def __init__(self, max_depth=None, min_samples_split=2,
                 min_samples_leaf=1, criterion="gini",
                 max_features=None):
        self.max_depth = max_depth
        self.min_samples_split = min_samples_split
        self.min_samples_leaf = min_samples_leaf
        self.criterion = criterion
        self.max_features = max_features
        self.tree = None
        self.feature_importances_ = None

    def fit(self, X, y):
        self.n_features = len(X[0])
        self.feature_importances_ = [0.0] * self.n_features
        self.n_samples = len(X)
        self.tree = self._build(X, y, depth=0)
        total = sum(self.feature_importances_)
        if total > 0:
            self.feature_importances_ = [
                fi / total for fi in self.feature_importances_
            ]

    def predict(self, X):
        return [self._predict_one(x, self.tree) for x in X]

    def _build(self, X, y, depth):
        if len(set(y)) == 1:
            return {"leaf": True, "value": y[0]}

        if self.max_depth is not None and depth >= self.max_depth:
            return self._make_leaf(y)

        if len(y) < self.min_samples_split:
            return self._make_leaf(y)

        best_feature, best_threshold, best_gain = self._best_split(X, y)

        if best_feature is None or best_gain <= 0:
            return self._make_leaf(y)

        left_X, left_y, right_X, right_y = self._split_data(
            X, y, best_feature, best_threshold
        )

        if len(left_y) < self.min_samples_leaf or len(right_y) < self.min_samples_leaf:
            return self._make_leaf(y)

        weight = len(y) / self.n_samples
        self.feature_importances_[best_feature] += weight * best_gain

        return {
            "leaf": False,
            "feature": best_feature,
            "threshold": best_threshold,
            "left": self._build(left_X, left_y, depth + 1),
            "right": self._build(right_X, right_y, depth + 1),
        }

    def _make_leaf(self, y):
        counts = {}
        for label in y:
            counts[label] = counts.get(label, 0) + 1
        return {"leaf": True, "value": max(counts, key=counts.get)}

    def _best_split(self, X, y):
        best_feature = None
        best_threshold = None
        best_gain = -1.0

        if self.max_features == "sqrt":
            k = max(1, int(math.sqrt(self.n_features)))
            feature_indices = random.sample(range(self.n_features), k)
        elif isinstance(self.max_features, int):
            if self.max_features < 1:
                raise ValueError("max_features must be at least 1 when given as an integer")
            k = min(self.max_features, self.n_features)
            feature_indices = random.sample(range(self.n_features), k)
        else:
            feature_indices = list(range(self.n_features))

        for feature_idx in feature_indices:
            values = sorted(set(X[i][feature_idx] for i in range(len(X))))
            if len(values) <= 1:
                continue

            for i in range(len(values) - 1):
                threshold = (values[i] + values[i + 1]) / 2.0
                left_y = [y[j] for j in range(len(X)) if X[j][feature_idx] <= threshold]
                right_y = [y[j] for j in range(len(X)) if X[j][feature_idx] > threshold]

                if len(left_y) < self.min_samples_leaf or len(right_y) < self.min_samples_leaf:
                    continue

                gain = information_gain(y, left_y, right_y, self.criterion)
                if gain > best_gain:
                    best_gain = gain
                    best_feature = feature_idx
                    best_threshold = threshold

        return best_feature, best_threshold, best_gain

    def _split_data(self, X, y, feature, threshold):
        left_X, left_y, right_X, right_y = [], [], [], []
        for i in range(len(X)):
            if X[i][feature] <= threshold:
                left_X.append(X[i])
                left_y.append(y[i])
            else:
                right_X.append(X[i])
                right_y.append(y[i])
        return left_X, left_y, right_X, right_y

    def _predict_one(self, x, node):
        if node["leaf"]:
            return node["value"]
        if x[node["feature"]] <= node["threshold"]:
            return self._predict_one(x, node["left"])
        return self._predict_one(x, node["right"])
```

### 步骤 4: ساخت کلاس RandomForest

نمونه گیری بوترپ٬ تصادفی کردن ویژگی ها و رای گیری اکثریت

```python
class RandomForest:
    def __init__(self, n_trees=100, max_depth=None,
                 min_samples_split=2, max_features="sqrt",
                 criterion="gini"):
        self.n_trees = n_trees
        self.max_depth = max_depth
        self.min_samples_split = min_samples_split
        self.max_features = max_features
        self.criterion = criterion
        self.trees = []

    def fit(self, X, y):
        n = len(X)
        for _ in range(self.n_trees):
            indices = [random.randint(0, n - 1) for _ in range(n)]
            X_boot = [X[i] for i in indices]
            y_boot = [y[i] for i in indices]
            tree = DecisionTree(
                max_depth=self.max_depth,
                min_samples_split=self.min_samples_split,
                max_features=self.max_features,
                criterion=self.criterion,
            )
            tree.fit(X_boot, y_boot)
            self.trees.append(tree)

    def predict(self, X):
        all_preds = [tree.predict(X) for tree in self.trees]
        predictions = []
        for i in range(len(X)):
            votes = {}
            for preds in all_preds:
                v = preds[i]
                votes[v] = votes.get(v, 0) + 1
            predictions.append(max(votes, key=votes.get))
        return predictions
```

完整实现及所有 کمک کننده روش ها 见 `code/trees.py`

## استفاده کن

استفاده از سکیت-علم، آموزش جنگل تصادفی فقط نیاز به سه خط:

```python
from sklearn.ensemble import RandomForestClassifier
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split

X, y = load_iris(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=42)

rf = RandomForestClassifier(n_estimators=100, random_state=42)
rf.fit(X_train, y_train)
print(f"Accuracy: {rf.score(X_test, y_test):.4f}")
print(f"Feature importances: {rf.feature_importances_}")
```

در عمل، درختان افزایش درجه (XGBoost、LightGBM、CatBoost) معمولاً قوی تر از جنگل های تصادفی هستند، زیرا آنها به ترتیب درختان را می سازند، هر درخت در اشتباهات در مقابل درختان درست می شود. اما جنگل های تصادفی راحت تر از اشتباهات تشکیل می شوند و تقریباً نیازی به تنظیم های پارامتر ندارند.

## تحویلش بده

本课会产出 `outputs/prompt-tree-interpreter.md`، این یک برنامه برای توضیح تقسیم درخت تصمیم گیری برای افراد مرتبط با کسب و کار است. به آن وارد شده است ساختار درخت آموزش دیده (عمق، ویژگی ها، حد تقسیم، دقت) ، این مدل را به قواعد معمول، اهمیت ویژگی ها، تدوین، علامت اضافه شدن یا لیک، و پیشنهاد اقدام بعدی به آن می پردازد. هر زمان که شما نیاز به کسی برای تفسیر مدل مبتنی بر درخت دارید، می توانید از آن استفاده کنید.

## تمرین

1. در یک مجموعه داده های 2D شامل 3 کلاس بالا آموزش درخت تصمیم گیری واحد.

2. برای درختان بازپسین 实现 تقسیم کاهش تفاوت ∙为 200 个点生成 $y = \sin(x) + \text{噪声}$,并拟合你的回归树──将树的零碎- ثابت پیش بینی ها با واقعی曲线 همراه رسم──

3. 构建包含1、5、10、50 和 200 درخت جنگل تصادفی٬ نقاشی دقیق آموزش و دقت آزمایش 随着 درختان تعداد تغییرات منحنی٬ مشاهده دقت آزمایش خواهد شد به مرحله پلیج، اما نمی خواهد پایین بیاید٬ جنگلهای  مقاومت بیش از حد)٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

4. در 5 مجموعه داده متفاوت، نقص جینی را با انتروپی مقایسه کنید.

5. 实现 اهمیت پرموتاسیون―― در یک مجموعه داده 上将它与MDI اهمیت مقایسه، یکی از ویژگی ها شور تصادفی است، اما دارای کاردینالیتی بالا است――MDI 会把噪音功能排得很高――Permutacion importance 不会――

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Decision tree | “用于 predictions 的流程图” | 一种通过学习一系列 if/else splits，将 feature space 划分为矩形区域的 model |
| Gini impurity | “node 有多混杂” | 在某个 node 上 misclassify 一个 random sample 的概率。0 = pure，0.5 = binary 情况下的最大 impurity |
| Entropy | “node 中的混乱程度” | node 上的信息量。0 = pure，1.0 = binary 情况下的最大 uncertainty。来自 information theory |
| Information gain | “split 有多好” | split 后 impurity 的降低量。用于选择 splits 的 greedy criterion |
| Pre-pruning | “提前停止 tree” | 通过设置 max depth、min samples 或 min gain thresholds，提前停止 tree growth |
| Post-pruning | “事后修剪 tree” | 先生成完整 tree，再移除不会提升 validation performance 的 subtrees |
| Bagging | “在随机 subsets 上训练” | Bootstrap aggregating。在不同的有放回 random sample 上训练每个 model |
| Random forest | “一堆 trees” | Decision trees 的 ensemble，每棵 tree 都在 bootstrap sample 上训练，并在每次 split 使用 random feature subsets |
| Feature importance (MDI) | “哪些 features 重要” | 每个 feature 贡献的总 impurity decrease，在所有 trees 和 nodes 上求和 |
| Permutation importance | “打乱后检查” | 随机打乱某个 feature 的 values 时 accuracy 的下降量。对于 noisy features，比 MDI 更可靠 |
| Variance reduction | “info gain 的 regression 版本” | Information gain 的 regression tree 对应形式。选择使 target variance 降低最多的 split |
| Bootstrap sample | “带重复的 random sample” | 从原始 dataset 中有放回抽取得到的 random sample。大小相同，但包含 duplicates |

## 延伸阅读

- [Breiman: Random Forests (2001)](https://link.springer.com/article/10.1023/A:1010933404324)- اصلي جنگل تصادفي
- [Grinsztajn et al.: Why do tree-based models still outperform deep learning on tabular data? (2022)](https://arxiv.org/abs/2207.08815)-  درباره درختان در مقابل شبکه های عصبی در وظایف جدول بالا انجام دقیق مقایسه
- [scikit-learn Decision Trees documentation](https://scikit-learn.org/stable/modules/tree.html)- 带视觉化工具 的实践指南
- [XGBoost: A Scalable Tree Boosting System (Chen & Guestrin, 2016)](https://arxiv.org/abs/1603.02754)- 主导 Kaggle                                                                                                                                                                                                                                                             
