# روش های جمع آوری

> یک گروه دانش آموزان ضعیف، اگر درست هم باشند، یک دانش آموز قوی خواهند شد.

**Type:** Build
**Language:**پیتون
**Prerequisites:** Phase 2, Lesson 10 (Bias-Variance Tradeoff)
**Time:** ~120 分钟

## هدف یادگیری

- از صفر تحقق AdaBoost و افزایش گرادینت,并 توضیح افزایش  چگونه به ترتیب کاهش تعصب
-  ساخت یک مجموعه بسته بندی، و نشان دادن به مدل های مرتبط به دنبال چگونگی کاهش تفاوت در شرایط عدم افزایش تعصب
- از هر روش به سمت بخش خطا  نقطه نظر مقایسه با بسته بندی  تقویت و انباشت
-  ارزیابی تنوع مجموعه,并 توضیح دهد چرا با اضافه شدن بیشتر دانش آموزان ضعیف مستقل, دقت رای اکثریت افزایش خواهد یافت

## 问题

单个决策树 训练速度快且易解释,但会过于适合. 单个线性模型 在复杂边界上会过于适合. 您可以花几天时间设计完美的模型架构. 或,您可以组合一批不完美的模型,得到一个比它们任何单个模型都更好的结果.

روش های جمع آوری درست این کار را انجام می دهند. آنها در داده های جدول بالا برنده شدن در رقابت با قابلیت اطمینان ترین تکنیک، پشتیبانی از اکثر تولید سیستم های ML هستند و به طور زنده نشان می دهند که تاثیر واقعی تعادل تفاوت های متغیر است.

## 概念

### چرا گروه ها موثر هستند

فرض کن که تو داري$N$طبقه بندی مستقل، دقت هر یک از آنها$p > 0.5$◊ دقت رای اکثریت 为:

```math
P(\text{多数预测正确}) = \sum_{k > N/2} \binom{N}{k} p^k (1-p)^{N-k}
```

 برای 21 طبقه بندی درستگی ٪ 60 در درجه بندی، دقت اکثریت رای حدود 74٪ است.

关键要求是 **diversity**اگر همه مدل ها اشتباهات مشابهی را مرتکب شوند، ترکیب آنها هیچ کمکی ندارد

- مختلف از آموزش子集(کارت)
- ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆ ∆
- 顺序式 اصلاح خطا(توسعه دادن)
- 不同的模型家族(پاك کردن)

### جمع آوری باگ (باگ)

با استفاده از نمونه های مختلف بوترپ در آموزش، با استفاده از نمونه های مختلف در هر مدل آموزش، تنوع ایجاد می شود.

```mermaid
flowchart TD
    D[Training Data] --> B1[Bootstrap Sample 1]
    D --> B2[Bootstrap Sample 2]
    D --> B3[Bootstrap Sample 3]
    D --> BN[Bootstrap Sample N]

    B1 --> M1[Model 1]
    B2 --> M2[Model 2]
    B3 --> M3[Model 3]
    BN --> MN[Model N]

    M1 --> V[Average or Majority Vote]
    M2 --> V
    M3 --> V
    MN --> V

    V --> P[Final Prediction]
```

نمونه بوترپ از نمونه های اولیه است که از داده های اولیه گرفته شده است، اندازه و اندازه مشابه با داده های اولیه است. در هر بوترپ حدود 63.2% نمونه های منحصر به فرد ظاهر می شوند.

بسته بندی در شرایط تقریبا بدون افزایش تعصب تفاوت را کاهش می دهد. هر درخت جداگانه به نمونه بوتستراپ خود اضافه می شود، اما اضافه شدن هر درخت متفاوت است، بنابراین نیاز به متوسط مقاومت در برابر سر و صدا دارد.

**Random Forests**با وجود مکانیسم اضافی بسته بندی: در هر تقسیم، فقط به زیر مجموعه ویژگی های هر گونه توجه کنید. این امر باعث می شود تنوع بیشتری بین درختان ایجاد شود. ویژگی های نمادی کاندیدایی، تعداد در میان طبقه بندی است.`sqrt(n_features)`و همچنین در دوره بازپسین`n_features / 3`

### تقویت کردن (顺序式 خطا اصلاح)

افزایش 按顺序训练模型──每个新模型都关注之前模型预测错误的例子──

```mermaid
flowchart LR
    D[Data with weights] --> M1[Model 1]
    M1 --> E1[Find errors]
    E1 --> W1[Increase weights on errors]
    W1 --> M2[Model 2]
    M2 --> E2[Find errors]
    E2 --> W2[Increase weights on errors]
    W2 --> M3[Model 3]
    M3 --> F[Weighted sum of all models]
```

افزایش  کاهش تعصب٬ هر مدل جدید می تواند خطاهای سیستماتیک مجموعه را درست کند٬ پیش بینی نهایی، مجموعه وزن شده همه مدل ها است که مدل های بهتر در آن وزن بیشتری را به دست می آورند٬

وزن در این است که اگر چرخ های زیادی اجرا شود، تقویت ممکن است بیش از حد مناسب باشد، زیرا به صورت مداوم برای مثال های سخت تر مناسب می شود، و برخی از آنها ممکن است فقط سر و صدا باشد.

### AdaBoost

AdaBoost (توسعه سازنده) اولین الگوریتم تقویت عملی است.

算法:

```
1. Initialize sample weights: w_i = 1/N for all i

2. For t = 1 to T:
   a. Train weak learner h_t on weighted data
   b. Compute weighted error:
      err_t = sum(w_i * I(h_t(x_i) != y_i)) / sum(w_i)
   c. Compute model weight:
      alpha_t = 0.5 * ln((1 - err_t) / err_t)
   d. Update sample weights:
      w_i = w_i * exp(-alpha_t * y_i * h_t(x_i))
   e. Normalize weights to sum to 1

3. Final prediction: H(x) = sign(sum(alpha_t * h_t(x)))
```

مدل های اشتباه کمتر به نمره های اشتباه طبقه بندی شده وزن بیشتری می گیرند، اجازه دهید مدل بعدی تمرکز کند.

### افزایش تدریجی

افزایش درجه بندی به تابع هر گونه از دست دادن افزایش می یابد. این یک تغییر در نمونه ها نیست، بلکه اجازه می دهد که هر مدل جدید با باقی مانده های مجموعه فعلی مطابقت داشته باشد.

```
1. Initialize: F_0(x) = argmin_c sum(L(y_i, c))

2. For t = 1 to T:
   a. Compute pseudo-residuals:
      r_i = -dL(y_i, F_{t-1}(x_i)) / dF_{t-1}(x_i)
   b. Fit a tree h_t to the residuals r_i
   c. Find optimal step size:
      gamma_t = argmin_gamma sum(L(y_i, F_{t-1}(x_i) + gamma * h_t(x_i)))
   d. Update:
      F_t(x) = F_{t-1}(x) + learning_rate * gamma_t * h_t(x)

3. Final prediction: F_T(x)
```

برای خسارت خطای مربع، پسماند های ساختگی، پسماند های واقعی هستند:$r_i = y_i - F_{t-1}(x_i)$ هر درخت در واقع در حال سازگاری با یک مجموعه قبلی است

نرخ یادگیری ((قصر) کنترل میزان سهم هر درخت ٬ نرخ یادگیری کوچکتر ٬ نیاز به درختان بیشتر ، اما اثرات عمومی بهتر است٬ ٬ نماد取值: 0.01 تا 0.3٬٬

### XGBoost: چرا این است که بر اساس داده های جدول

XGBoost (eXtreme Gradient Boosting) شامل افزایش گرادینت های بهینه سازی شده است، که باعث می شود سرعت آن سریع باشد و به راحتی قابل توجه نباشد:

- **Regularized objective:**برای وزن برگ ها 施加 L1 و L2 مجازات، جلوگیری از یک درخت 过度自信
- **Second-order approximation:**در عین حال با استفاده از مشتقات مرحله اول و مرحله دوم از خسارت، بنابراین تصمیمات تقسیم بهتر را انجام دهید
- **Sparsity-aware splits:**通过 یادگیری بهترین جهت داده های گمشده در هر تقسیم، اصل پردازش ارزش های گمشده
- **Column subsampling:**مثل جنگل های تصادفی، در هر تقسیم بندی، ویژگی های نمونه گیری برای افزایش تنوع
- **Weighted quantile sketch:**در داده های توزیع شده بالا高效 جستجو برای ویژگی های مداوم نقاط تقسیم
- **Cache-aware block structure:** جهت خط های حافظه کش CPU  تنظیم حافظه بهینه

برای داده های جدول، XGBoost (و دنبال کننده آن LightGBM) در حال ادامه بهتر از شبکه عصبی است. این در کوتاه مدت تغییر نخواهد کرد. اگر داده های شما می توانند از طریق ردیف ها و ستون ها در جدول تشکیل شده قرار گیرند، لطفا از افزایش گرادینت شروع کنید.

### جمع بندی (متاهپردیش)

استاکینگ پیش بینی های چند مدل پایه را به عنوان ویژگی های متاهل می کند.

```mermaid
flowchart TD
    D[Training Data] --> M1[Model 1: Random Forest]
    D --> M2[Model 2: SVM]
    D --> M3[Model 3: Logistic Regression]

    M1 --> P1[Predictions 1]
    M2 --> P2[Predictions 2]
    M3 --> P3[Predictions 3]

    P1 --> META[Meta-Learner]
    P2 --> META
    P3 --> META

    META --> F[Final Prediction]
```

میتا-لرنر می آموزد که چه ورودی باید به کدام مدل پایه اعتماد کند. اگر جنگل تصادفی در برخی مناطق عملکرد بهتری داشته باشد و SVM در مناطق دیگر عملکرد بهتری داشته باشد، میتا-لرنر می آموزد که چگونه به آن ها توجه کند.

برای جلوگیری از دزدیدن داده ها، پیش بینی های مدل پایه باید از طریق مجموعه آموزشی بالا از اعتبارسنجی عبور کنند.

### رای دادن

ساده ترین مجموعه... پیش بینی های مستقیم...

- **Hard voting:**برای برچسب های کلاس  رای اکثریت را انتخاب کنید
- **Soft voting:**برای احتمالات پیش بینی شده 求平均, انتخاب متوسط احتمال بالاترین کلاس. معمولا بهتر است, چون از اطلاعات اعتماد استفاده می کند.


```figure
f3-ensemble-average
```

## ساختش

### 步骤 1: تصمیم گیری

`code/ensembles.py`کود وسط از صفر همه چیز را تحقق بخشیده است.

```python
class DecisionStump:
    def __init__(self):
        self.feature_idx = None
        self.threshold = None
        self.polarity = 1
        self.alpha = None

    def fit(self, X, y, weights):
        n_samples, n_features = X.shape
        best_error = float("inf")

        for f in range(n_features):
            thresholds = np.unique(X[:, f])
            for thresh in thresholds:
                for polarity in [1, -1]:
                    pred = np.ones(n_samples)
                    pred[polarity * X[:, f] < polarity * thresh] = -1
                    error = np.sum(weights[pred != y])
                    if error < best_error:
                        best_error = error
                        self.feature_idx = f
                        self.threshold = thresh
                        self.polarity = polarity

    def predict(self, X):
        n = X.shape[0]
        pred = np.ones(n)
        idx = self.polarity * X[:, self.feature_idx] < self.polarity * self.threshold
        pred[idx] = -1
        return pred
```

### مرحله 2: از صفر پیاده سازی AdaBoost

```python
class AdaBoostScratch:
    def __init__(self, n_estimators=50):
        self.n_estimators = n_estimators
        self.stumps = []
        self.alphas = []

    def fit(self, X, y):
        n = X.shape[0]
        weights = np.full(n, 1 / n)

        for _ in range(self.n_estimators):
            stump = DecisionStump()
            stump.fit(X, y, weights)
            pred = stump.predict(X)

            err = np.sum(weights[pred != y])
            err = np.clip(err, 1e-10, 1 - 1e-10)

            alpha = 0.5 * np.log((1 - err) / err)
            weights *= np.exp(-alpha * y * pred)
            weights /= weights.sum()

            stump.alpha = alpha
            self.stumps.append(stump)
            self.alphas.append(alpha)

    def predict(self, X):
        total = sum(a * s.predict(X) for a, s in zip(self.alphas, self.stumps))
        return np.sign(total)
```

### مرحله 3: از صفر به دست آوردن افزایش درجه ای

```python
class GradientBoostingScratch:
    def __init__(self, n_estimators=100, learning_rate=0.1, max_depth=3):
        self.n_estimators = n_estimators
        self.lr = learning_rate
        self.max_depth = max_depth
        self.trees = []
        self.initial_pred = None

    def fit(self, X, y):
        self.initial_pred = np.mean(y)
        current_pred = np.full(len(y), self.initial_pred)

        for _ in range(self.n_estimators):
            residuals = y - current_pred
            tree = SimpleRegressionTree(max_depth=self.max_depth)
            tree.fit(X, residuals)
            update = tree.predict(X)
            current_pred += self.lr * update
            self.trees.append(tree)

    def predict(self, X):
        pred = np.full(X.shape[0], self.initial_pred)
        for tree in self.trees:
            pred += self.lr * tree.predict(X)
        return pred
```

### مرحله 4: مقایسه با خرید

代码会验证 برنامه های ما از ابتدا در حال اجرا هستند یا نه`AdaBoostClassifier`و`GradientBoostingClassifier`به دقت نزدیک، تمام روش ها را می توان مقایسه کرد.

## استفاده کن

### هر زمان از هر روش استفاده کنید

| Method | Reduces | Best for | Watch out for |
|--------|---------|----------|---------------|
| Bagging / Random Forest | Variance | noisy data、features 很多 | 对 bias 没有帮助 |
| AdaBoost | Bias | clean data、简单 base learners | 对 outliers 和 noise 敏感 |
| Gradient Boosting | Bias | tabular data、比赛 | 训练慢，不调参容易 overfit |
| XGBoost / LightGBM | Both | 生产环境 tabular ML | hyperparameters 很多 |
| Stacking | Both | 争取最后 1-2% accuracy | 复杂，存在 meta-learner overfitting 风险 |
| Voting | Variance | 快速组合 diverse models | 只有在模型足够 diverse 时才有帮助 |

### جدول داده های تولید

برای اکثر مشکلات پیش بینی جدول، توصیه می شود که به ترتیب زیر انجام شود:

1. استفاده از متغیرات**LightGBM 或 XGBoost**
2. 调优 n_estimators、علم_درست、 حداکثر_عمق、مینی_وزن_بچه
3. اگر نیاز به افزایش 0.5% نهایی، ساخت یک مجموعه شامل 3-5 مدل های متنوع
4. 全程使用 اعتبارسنجی

اگرچه تحقیقات همچنان ادامه دارد، شبکه عصبی در داده های جدول تقریباً همیشه با افزایش گرادینت 差──TabNet、NODE و همچنین ساختار مشابهی که گاهی نزدیک می شوند، اما بسیار کمی می توانند از XGBoost خوب فراتر روند.

## تحویلش بده

本课会产出 `outputs/prompt-ensemble-selector.md`-- یک کمک به شما برای یک مجموعه داده داده داده داده شده  انتخاب مناسب مجموعه روش روش.  شرح داده های خود را (نوعات اندازه، ویژگی، سطح سر و صدا، تعادل کلاس) و همچنین مشکل شما در حال حل.  این پرامپوت شما را به تکمیل یک لیست چک تصمیم گیری، پیشنهاد یک روش، توصیه شروع به پارامترهای بالا،并提醒 این روش اشتباهات رایج.  نیز خواهد شد.`outputs/skill-ensemble-builder.md`, شامل کامل انتخاب راهنماها

## تمرین

1. 修改 AdaBoost 实现, ردیابی دقت آموزش هر یک از دور پس از  نقشه دقت در مقابل تعداد تخمین دهندگان  آن چه زمانی دریافت؟

2. 通过向归 regression tree 添加随机特征子样本,从零实现一个随机森林──使用 `max_features=sqrt(n_features)`训练 100 درخت 并对预测 求平均――将变量减少与单树比较――

3. در افزایش گرادینت 实现中添加早期停止: هر یک بعد از کاهش اعتبار، اگر连续 10轮没有提升则停止―― در واقع نیاز به چند درخت دارد؟

4. 构建 یک شامل سه مدل پایه است ((رجساسیون لوژیستیک、ک درخت تصمیم گیری٬ نزدیک ترین همسایه ها) و یک مجموعه جمع آوری متالاریگرسیون رجساسیون لوژیستیک٬ با استفاده از 5 بار اعتبارسنجی متالاریجومنتول میتا ویژگیها٬ با هر مدل پایه 单独使用时比较。

5. در یک مجموعه داده بالا با استفاده از پارامترهای پیش فرض XGBoost اجرا شود. دقت آن با gradient از نو افزایش می یابد.

## 关键术语

| Term | 常见说法 | 实际含义 |
|------|----------------|----------------------|
| Bagging | “在 random subsets 上训练” | Bootstrap aggregating：在 bootstrap samples 上训练模型，对 predictions 求平均以降低 variance |
| Boosting | “关注 hard examples” | 按顺序训练模型，每个模型纠正当前 ensemble 的错误，以降低 bias |
| AdaBoost | “重新加权数据” | 通过 sample weight updates 实现 boosting；misclassified points 会在下一个 learner 中获得更高 weight |
| Gradient boosting | “拟合 residuals” | 通过让每个新模型拟合 Loss Function 的 negative Gradient 来实现 boosting |
| XGBoost | “Kaggle 武器” | 带有 regularization、second-order optimization 和系统级加速技巧的 gradient boosting |
| Stacking | “模型叠在模型上” | 将 base models 的 predictions 作为 meta-learner 的 input features |
| Random forest | “许多 randomized trees” | 使用 decision trees 的 bagging，并在每次 split 时加入 random feature subsampling 以增加 diversity |
| Ensemble diversity | “犯不同错误” | 模型的错误必须不相关，ensemble 才能优于单个模型 |
| Out-of-bag error | “免费 validation” | 不在某次 bootstrap draw 中的 samples（约 36.8%）可作为 validation set，无需单独 holdout |

## 延伸阅读

- [Schapire & Freund: Boosting: Foundations and Algorithms](https://mitpress.mit.edu/9780262526036/)-- کتاب های AdaBoost 创建者所著的书
- [Friedman: Greedy Function Approximation: A Gradient Boosting Machine (2001)](https://statweb.stanford.edu/~jhf/ftp/trebst.pdf)-- 原始 gradient تقویت کننده 论文
- [Chen & Guestrin: XGBoost (2016)](https://arxiv.org/abs/1603.02754)-- XGBoost 论文
- [Wolpert: Stacked Generalization (1992)](https://www.sciencedirect.com/science/article/abs/pii/S0893608005800231)-- 原始 论文
- [scikit-learn Ensemble Methods](https://scikit-learn.org/stable/modules/ensemble.html)-- 实用参考
