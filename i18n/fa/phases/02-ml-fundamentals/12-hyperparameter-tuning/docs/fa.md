# تنظیم های هیپر پارامتر

> پارامترهای بالا، قبل از شروع تمرین، شما می خواهید به طور منظم حرکت کنید.

**Type:** Build
**Language:**پیتون
**Prerequisites:** Phase 2, Lesson 11 (Ensemble Methods)
**Time:** ~90 分钟

## هدف یادگیری
- از صفر تحقق جستجو در شبکه٬ جستجوی تصادفی و بهینه سازی بیزیایی، و مقایسه بهره وری نمونه گیری آنها
- توضیح اینکه چرا وقتی مقدار موثر بیشتر پارامترهای هیپرامیتر پایین تر است، جستجوی تصادفی بهتر از جستجوی شبکه است
- استفاده از مدل جایگزین و عملکرد جذب  ساخت بهینه سازی بیزیایی  چرخه برای هدایت جستجو
- طراحی یک نوع تنظیم های فرامیتر  استراتژی، از طریق مناسب اعتبارسنجی متقابل  اجتناب از اعتبارسنجی مجموعه  بیش از حد مناسب

## 问题
√ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √$5^6 = 15{,}625$种组合―― هر تمرین 10 ثانیه طول می کشد―― تمام تلاش ها یکبار و یکبار طول می کشد ۴۳ ساعت زمان محاسبه――

جستجوی شبکه مستقیم ترین روش است، همچنین بزرگترین و بدترین روش است. جستجوی تصادفی با استفاده از مقدار محاسبه کمتر می تواند بهتر باشد. بهینه سازی بیزیایی از طریق یادگیری از ارزیابی گذشته، نتیجه نیز بهتر خواهد بود.

## 概念
### پارامتر ها در مقابل پارامتر های بالا

پارامتر ها در فرآیند آموزش یادگیری حاصل می شوند (وزن، تعصب، حد بندی)

| Hyperparameter | 控制什么 | 典型范围 |
|---------------|-----------------|---------------|
| Learning rate | 每次更新的步长 | 0.001 到 1.0 |
| Number of trees/epochs | 训练时长 | 10 到 10,000 |
| Max depth | 模型复杂度 | 1 到 30 |
| Regularization ($\lambda$) | 防止过拟合 | 0.0001 到 100 |
| Batch size | Gradient 估计噪声 | 16 到 512 |
| Dropout rate | 被丢弃的 neurons 比例 | 0.0 到 0.5 |

### جستجو در شبکه

جستجوی شبکه می تواند هر مجموعه ای از ارزش های مشخص را ارزیابی کند.

```
Grid for 2 hyperparameters:

  learning_rate: [0.01, 0.1, 1.0]
  max_depth:     [3, 5, 7]

  Evaluations: 3 x 3 = 9 combinations

  (0.01, 3)  (0.01, 5)  (0.01, 7)
  (0.1,  3)  (0.1,  5)  (0.1,  7)
  (1.0,  3)  (1.0,  5)  (1.0,  7)
```

جستجوی شبکه دارای یک نقص اساسی است: اگر یک پارامتر فوق العاده مهم باشد و دیگری غیر مهم باشد، اکثر ارزیابی ها ضایع می شوند.

### جستجوی تصادفی

جستجوی تصادفی نه از شبکه در میان ارزش ها است بلکه از توزیع در میان نمونه های هیپرامیترها است.

```mermaid
flowchart LR
    subgraph Grid Search
        G1[3 unique learning rates]
        G2[3 unique max depths]
        G3[9 total evaluations]
    end

    subgraph Random Search
        R1[9 unique learning rates]
        R2[9 unique max depths]
        R3[9 total evaluations]
    end
```

چرا تصادفی 会胜过网 ((برگستر و بنگیو، 2012):

- در اکثر پارامترهای فوق العاده، مقدار موثر بسیار پایین است. برای یک مشکل مشخص، معمولاً تنها ۱ تا ۲ پارامتر از آنها مهم هستند.
- جستجو شبکه می تواند هزینه های تلف شده را در ابعاد غیر ضروری ارزیابی کند.
- در همان بودجه، جستجوی تصادفی، به شدت بیشتر در سطح مهم قرار می گیرد.
- در 60 بار آزمایش تصادفی، اگر بهترین نقطه در فضای جستجو وجود داشته باشد، احتمال پیدا کردن نقطه ای از بهترین نقطه در فاصله 5 درصد وجود دارد.

### بهینه سازی بیزی

جستجوی تصادفی نتایج را نادیده می گیرد. نتیجه یادگیری با نرخ یادگیری بالاتر منجر به تفاوت نمی شود. نه به عمق می آموزد.

```mermaid
flowchart TD
    A[Define search space] --> B[Evaluate initial random points]
    B --> C[Fit surrogate model to results]
    C --> D[Use acquisition function to pick next point]
    D --> E[Evaluate the model at that point]
    E --> F{Budget exhausted?}
    F -->|No| C
    F -->|Yes| G[Return best hyperparameters found]
```

دو عنصر کلیدی:

**Surrogate model:**یک مدل ارزیابی هزینه پایین (معمولا فرآیند گاوسی) ، برای استفاده از عملکرد هدفی نزدیک به گران قیمت، به هر نقطه ای از فضای جستجو ارزش پیش بینی و تخمین بی ثباتی را می دهد.

**Acquisition function:**通过 توازن بهره برداری (→ جستجو در محل های شناخته شده و نزدیک) و اکتشاف (→ جستجو در مناطق با عدم اطمینان بالا) ، تصمیم گیری در مورد مرحله بعدی ارزیابی کجا:

- **Expected Improvement (EI):**ما انتظار داریم این نقطه نسبت به بهترین ارزش فعلی چقدر افزایش یابد؟
- **Upper Confidence Bound (UCB):**预测值加上某倍数不确定性―― UCB بالاتر نشان می دهد که این نقطه دارای پتانسیل است، یا هنوز به طور کامل کشف نشده است――
- **Probability of Improvement (PI):**احتمال این نقطه از بهترین ارزش فعلی چقدر است؟

بهینه سازی بیزی معمولا می تواند با استفاده از جستجوی تصادفی کمتر از 2-5 برابر از موارد ارزیابی برای پیدا کردن پارامترهای بهتر باشد.

### توقف زودرس

نه هر تمرین نیاز به اجرا دارد. اگر یک تعویض در 10 دوره بعد بسیار بد باشد، متوقفش کنید و ادامه دهید.

策略:
- **Patience-based:**اگر از دست دادن اعتبار 连续 N 个时代 没有提升,就停止
- **Median pruning:**اگر متوسط نتایج یک آزمایش نسبت به همان مرحله که آزمایشات انجام شده است کمتر باشد، توقف کنید.
- **Hyperband:**به بسیاری از منابع اختصاص داده شده است، بودجه های کوچک تر را، سپس به تدریج بودجه های بهترین منابع را افزایش می دهد

هیپر باند 尤其有效──它先用1 عصر 启动81配置,保留前三分之一,给它们3 عصر,再保留前三分之一,根据此类推推──相比使用完整预算评估所有配置,这能快10-50倍找到好的配置──

### برنامه ریزی نرخ یادگیری

سرعت یادگیری تقریبا همیشه مهمترین پارامتر است.

| Scheduler | Formula | 何时使用 |
|-----------|---------|-------------|
| Step decay | 每 N 个 epochs 乘以 0.1 | 经典 CNN 训练 |
| Cosine annealing | $\text{lr} \cdot 0.5 \cdot (1 + \cos(\pi t / T))$ | 现代默认选择 |
| Warmup + decay | 先线性增加，再 cosine decay | Transformers |
| One-cycle | 在一个 cycle 内先增加再减少 | 快速收敛 |
| Reduce on plateau | 指标停滞时按因子降低 | 稳妥默认选择 |

### اهمیت هیپر پارامتر

همه پارامترهای هیپرامیترها به همان اندازه مهم نیستند. مطالعات مربوط به جنگل های تصادفی ((Probst و همکاران 2019) و افزایش گرادینت نشان می دهد که یک الگوی متفق است:

**高重要性：**
- نرخ یادگیری (始终优先调)
- تعداد تخمین دهندگان / دوره ها ((استفاده از توقف زودرس، به جای调它)
- قدرت تنظیم

**中等重要性：**
- حداکثر عمق / تعداد لایه ها
- حداقل نمونه ها در هر برگ / کاهش وزن
- نسبت نمونه فرعی

**低重要性：**
- ویژگی های ماکس ((برای جنگل های تصادفی)
- 具体 فعال کردن تابع 的选择
- اندازه دسته ((在合理范围内)

اول مهم است، بقيه حفظ شده است

### استراتژی عملی

```mermaid
flowchart TD
    A[Start with defaults] --> B[Coarse random search: 20-50 trials]
    B --> C[Identify important hyperparameters]
    C --> D[Fine random or Bayesian search: 50-100 trials in narrowed space]
    D --> E[Final model with best hyperparameters]
    E --> F[Retrain on full training data]
```

具体工作流:

1. **从库的默认值开始。**آنها توسط تمرین کنندگان با تجربه انتخاب می شوند، معمولاً تا 80 درصد از نتایج را به دست می آورند.
2. **粗粒度 random search。**استفاده گسترده از آزمایشات 20-50 بار
3. **分析结果。** کدام پارامترهای بالا با عملکرد مرتبط هستند؟                                                                                                                                                                                                                                                         
4. **精细搜索。**در فضای کوچک تر استفاده از بهینه سازی بیزی یا جستجوی تصادفی متمرکز است. 50-100 بار آزمایش.
5. **使用找到的最佳 hyperparameters 在全部训练数据上重新训练。**

### اعتبارسنجی متقابل 集成

در یک تقسیم بندی معتبر بالا调ی هایپرمارتر 有风险. بهترین هایپرمارتر ممکن است به یک طناب معتبر خاص تطابق یابد.

- **Outer loop**( ارزیابی): داده ها را به قطار+ال و تست تقسیم می کند.
- **Inner loop**(调优):将 train+val 拆分为 train 和 val。 جستجوی بهترین پارامترهای هیپر پارامترها。

```mermaid
flowchart TD
    D[Full Dataset] --> O1[Outer Fold 1: Test]
    D --> O2[Outer Fold 2: Test]
    D --> O3[Outer Fold 3: Test]
    D --> O4[Outer Fold 4: Test]
    D --> O5[Outer Fold 5: Test]

    O1 --> I1[Inner 5-fold CV on remaining data]
    I1 --> T1[Best hyperparams for fold 1]
    T1 --> E1[Evaluate on outer test fold 1]

    O2 --> I2[Inner 5-fold CV on remaining data]
    I2 --> T2[Best hyperparams for fold 2]
    T2 --> E2[Evaluate on outer test fold 2]
```

هر فولدی خارجی شهر به طور مستقل بهترین پارامترهای خود را پیدا می کند.

استفاده از گلوله:

```python
from sklearn.model_selection import cross_val_score, GridSearchCV
from sklearn.ensemble import GradientBoostingRegressor

inner_cv = GridSearchCV(
    GradientBoostingRegressor(),
    param_grid={
        "learning_rate": [0.01, 0.05, 0.1],
        "max_depth": [2, 3, 5],
        "n_estimators": [50, 100, 200],
    },
    cv=5,
    scoring="neg_mean_squared_error",
)

outer_scores = cross_val_score(
    inner_cv, X, y, cv=5, scoring="neg_mean_squared_error"
)

print(f"Nested CV MSE: {-outer_scores.mean():.4f} +/- {outer_scores.std():.4f}")
```

این بسیار گران است ((5 طایفه بیرونی x 5 طایفه داخلی x 27 نقطه شبکه = 675 بار مدل مناسب است) ، اما می تواند تخمین قابل اعتماد عملکرد را ارائه دهد.

### نکات عملی

**从 learning rate 开始。**برای روش مبتنی بر گرادیانت، همیشه مهم ترین هیپرامیتر است. نرخ یادگیری بد باعث می شود تمام تنظیمات دیگر از معنی محروم شوند.

**对 learning rate 和 regularization 使用 log-uniform distributions。**تفاوت 0.001 و 0.01 با تفاوت 0.1 و 1.0 به همان اندازه مهم است.

**使用 early stopping，而不是调 n_estimators。**برای تقویت شبکه های عصبی، به عنوان مثال، n_estimators یا epochs 设置得更高، اجازه دهید توقف زودرس تصمیم بگیرد که چه زمانی متوقف شود.

**预算分配。**۶۰ درصد از بودجه اصلاحی را در دو پارامتر فوق مهم مصرف می کنیم. ۴۰ درصد باقی مانده را در تمام پارامترهای دیگر استفاده می کنیم.

**尺度很重要。**永远不要在日志尺度上搜索批量尺度 ((16、32、64 就可以) ◦始终在日志尺度上搜索学习率──让搜索分布匹配超参数 影响模型的方式──

| Model Type | Top Hyperparameters | Recommended Search | Budget |
|-----------|--------------------|--------------------|--------|
| Random Forest | n_estimators, max_depth, min_samples_leaf | Random search，50 次 trials | 低（训练快） |
| Gradient Boosting | learning_rate, n_estimators, max_depth | Bayesian，100 次 trials + early stopping | 中 |
| Neural Network | learning_rate, weight_decay, batch_size | Bayesian 或 random，100+ 次 trials | 高（训练慢） |
| SVM | C, gamma (RBF kernel) | 在 log scale 上 grid，25-50 次 trials | 低（2 个参数） |
| Lasso/Ridge | alpha | 在 log scale 上 1D search，20 次 trials | 很低 |
| XGBoost | learning_rate, max_depth, subsample, colsample | Bayesian，100-200 次 trials + early stopping | 中 |

**拿不准时：**با استفاده از جستجوی تصادفی، آزمایشات تعداد حداقل برای پارامترهای دو برابر تعداد است، مثلاً، شش پارامتر = حداقل 12 بار آزمایشات)


```figure
k-fold-cv
```

## ساختش
### 步骤 1: از صفر به دنبال جستجو در شبکه

`code/tuning.py`کد وسط از صفر به دنبال جستجوی شبکه٬ جستجوی تصادفی و یک بهینه سازی ساده بیزیایی بود.

```python
def grid_search(model_fn, param_grid, X_train, y_train, X_val, y_val):
    keys = list(param_grid.keys())
    values = list(param_grid.values())
    best_score = -float("inf")
    best_params = None
    n_evals = 0

    for combo in itertools.product(*values):
        params = dict(zip(keys, combo))
        model = model_fn(**params)
        model.fit(X_train, y_train)
        score = evaluate(model, X_val, y_val)
        n_evals += 1

        if score > best_score:
            best_score = score
            best_params = params

    return best_params, best_score, n_evals
```

### مرحله 2: از صفر انجام جستجوی تصادفی

```python
def random_search(model_fn, param_distributions, X_train, y_train,
                  X_val, y_val, n_iter=50, seed=42):
    rng = np.random.RandomState(seed)
    best_score = -float("inf")
    best_params = None

    for _ in range(n_iter):
        params = {k: sample(v, rng) for k, v in param_distributions.items()}
        model = model_fn(**params)
        model.fit(X_train, y_train)
        score = evaluate(model, X_val, y_val)

        if score > best_score:
            best_score = score
            best_params = params

    return best_params, best_score, n_iter
```

### 步骤 3: بهینه سازی بائیزی (简化版)

核心思想:将高斯过程 拟合到已观测的(هایپر پارامتر، امتیاز)配对上، سپس با تابع اکسیژن تصمیم گیری بعدی ببینید

```python
class SimpleBayesianOptimizer:
    def __init__(self, search_space, n_initial=5):
        self.search_space = search_space
        self.n_initial = n_initial
        self.X_observed = []
        self.y_observed = []

    def _kernel(self, x1, x2, length_scale=1.0):
        dists = np.sum((x1[:, None, :] - x2[None, :, :]) ** 2, axis=2)
        return np.exp(-0.5 * dists / length_scale ** 2)

    def _fit_gp(self, X_new):
        X_obs = np.array(self.X_observed)
        y_obs = np.array(self.y_observed)
        y_mean = y_obs.mean()
        y_centered = y_obs - y_mean

        K = self._kernel(X_obs, X_obs) + 1e-4 * np.eye(len(X_obs))
        K_star = self._kernel(X_new, X_obs)

        L = np.linalg.cholesky(K)
        alpha = np.linalg.solve(L.T, np.linalg.solve(L, y_centered))
        mu = K_star @ alpha + y_mean

        v = np.linalg.solve(L, K_star.T)
        var = 1.0 - np.sum(v ** 2, axis=0)
        var = np.maximum(var, 1e-6)

        return mu, var

    def _expected_improvement(self, mu, var, best_y):
        sigma = np.sqrt(var)
        z = (mu - best_y) / (sigma + 1e-10)
        ei = sigma * (z * norm_cdf(z) + norm_pdf(z))
        return ei

    def suggest(self):
        if len(self.X_observed) < self.n_initial:
            return sample_random(self.search_space)

        candidates = [sample_random(self.search_space) for _ in range(500)]
        X_cand = np.array([to_vector(c) for c in candidates])
        mu, var = self._fit_gp(X_cand)
        ei = self._expected_improvement(mu, var, max(self.y_observed))
        return candidates[np.argmax(ei)]

    def observe(self, params, score):
        self.X_observed.append(to_vector(params))
        self.y_observed.append(score)
```

GP جایگزین در هر نقطه ای از کاندیداها دو چیز را می دهد: پیش بینی分数(mu) و عدم قطعیت(var) ―― بهبود انتظار می رود 会平衡二者:它偏好模型预测高分的点,或不确定性高的点──早期大多数点有较高的不确定性,因此优化器会进行探索──后期则将集中到最有希望的区域──

### مرحله 4: تمام روش ها را مقایسه کنید

در همان هدف مصنوعی 上运行三种方法并比较. این مقایسه با استفاده از یک بسته بندی ساده، مستقیماً با عملکرد هدف 调用 هر بهینه ساز ((没有模型训练) ، بنابراین API با مدل های بالا 实现 متفاوت است:

```python
def synthetic_objective(params):
    lr = params["learning_rate"]
    depth = params["max_depth"]
    return -(np.log10(lr) + 2) ** 2 - (depth - 4) ** 2 + 10

param_grid = {
    "learning_rate": [0.001, 0.01, 0.1, 1.0],
    "max_depth": [2, 3, 4, 5, 6, 7, 8],
}

grid_best = None
grid_score = -float("inf")
grid_history = []
for combo in itertools.product(*param_grid.values()):
    params = dict(zip(param_grid.keys(), combo))
    score = synthetic_objective(params)
    grid_history.append((params, score))
    if score > grid_score:
        grid_score = score
        grid_best = params

param_dist = {
    "learning_rate": ("log_float", 0.001, 1.0),
    "max_depth": ("int", 2, 8),
}

rand_best = None
rand_score = -float("inf")
rand_history = []
rng = np.random.RandomState(42)
for _ in range(28):
    params = {k: sample(v, rng) for k, v in param_dist.items()}
    score = synthetic_objective(params)
    rand_history.append((params, score))
    if score > rand_score:
        rand_score = score
        rand_best = params

optimizer = SimpleBayesianOptimizer(param_dist, n_initial=5)
bayes_history = []
for _ in range(28):
    params = optimizer.suggest()
    score = synthetic_objective(params)
    optimizer.observe(params, score)
    bayes_history.append((params, score))
bayes_score = max(s for _, s in bayes_history)

print(f"{'Method':<20} {'Best Score':>12} {'Evaluations':>12}")
print("-" * 50)
print(f"{'Grid Search':<20} {grid_score:>12.4f} {len(grid_history):>12}")
print(f"{'Random Search':<20} {rand_score:>12.4f} {len(rand_history):>12}")
print(f"{'Bayesian Opt':<20} {bayes_score:>12.4f} {len(bayes_history):>12}")
```

در زیر همان بودجه، بهینه سازی بیزی معمولاً می تواند سریع ترین امتیاز را پیدا کند، زیرا آن را نمی کند هزینه ها را در مناطق بدی به نظر برسد.

## استفاده کن
### اوپتون در عمل

Optuna است سختگیرانه تنظیم های هیپر پارامتر.

```python
import optuna

def objective(trial):
    lr = trial.suggest_float("learning_rate", 1e-4, 1e-1, log=True)
    n_est = trial.suggest_int("n_estimators", 50, 500)
    max_depth = trial.suggest_int("max_depth", 2, 10)

    model = GradientBoostingRegressor(
        learning_rate=lr,
        n_estimators=n_est,
        max_depth=max_depth,
    )
    model.fit(X_train, y_train)
    return mean_squared_error(y_val, model.predict(X_val))

study = optuna.create_study(direction="minimize")
study.optimize(objective, n_trials=100)

print(f"Best params: {study.best_params}")
print(f"Best MSE: {study.best_value:.4f}")
```

ویژگی های کلیدی Optuna:
- `suggest_float(..., log=True)`برای بهترین تناسب در مقیاس ثبت بالا جستجو ️درسی نرخ ️ تنظیم)
- `suggest_int`با استفاده از تمام اعداد
- `suggest_categorical`برای انتخاب جدا
- 内置 MedianPruner، برای آزمایشات بد استفاده می شود  برای توقف زودرس
- `study.trials_dataframe()`برای تحلیل

### اوپتون با برش

برش 会提前停止 بدون امید آزمایشات، به این ترتیب ذخیره مقدار زیادی حساب:

```python
import optuna
from sklearn.model_selection import cross_val_score

def objective(trial):
    params = {
        "learning_rate": trial.suggest_float("lr", 1e-4, 0.5, log=True),
        "max_depth": trial.suggest_int("max_depth", 2, 10),
        "n_estimators": trial.suggest_int("n_estimators", 50, 500),
        "subsample": trial.suggest_float("subsample", 0.5, 1.0),
    }

    model = GradientBoostingRegressor(**params)
    scores = cross_val_score(model, X_train, y_train, cv=3,
                             scoring="neg_mean_squared_error")
    mean_score = -scores.mean()

    trial.report(mean_score, step=0)
    if trial.should_prune():
        raise optuna.TrialPruned()

    return mean_score

pruner = optuna.pruners.MedianPruner(n_startup_trials=10, n_warmup_steps=5)
study = optuna.create_study(direction="minimize", pruner=pruner)
study.optimize(objective, n_trials=200)
```

`MedianPruner`در میانگین میانگین تمام آزمایش های انجام شده در یک آزمایش کمتر است.`trial.report()` گزارش میانگین شاخص,并调用 `trial.should_prune()`بررسی این محاکمه باید متوقف شود یا نه`n_startup_trials=10` اطمینان حاصل کنید که حداقل 10 آزمایش  کامل انجام شده است، کاستن 才会启动── این معمولا می تواند ۴۰-۶۰٪ کل حجم محاسبه را صرفه جویی کند.

### تونر هاي ساختگي sklearn

برای تجربه سریع، مهارت ها فراهم شده`GridSearchCV``RandomizedSearchCV`و`HalvingRandomSearchCV`:

```python
from sklearn.model_selection import RandomizedSearchCV
from scipy.stats import loguniform, randint

param_dist = {
    "learning_rate": loguniform(1e-4, 0.5),
    "max_depth": randint(2, 10),
    "n_estimators": randint(50, 500),
}

search = RandomizedSearchCV(
    GradientBoostingRegressor(),
    param_dist,
    n_iter=100,
    cv=5,
    scoring="neg_mean_squared_error",
    random_state=42,
    n_jobs=-1,
)
search.fit(X_train, y_train)
print(f"Best params: {search.best_params_}")
print(f"Best CV MSE: {-search.best_score_:.4f}")
```

برای سرعت یادگیری و تنظیم استفاده از دانش`loguniform`△ برای کل تعداد هیپر پارامتر ها استفاده کنید`randint``n_jobs=-1`标志会在所有CPU هسته 上并行.

### تنظیم دگرگونی هایپرمتر 中的常见错误

**通过 preprocessing 产生 data leakage。**اگه تو زمان اعتبارسنجی قبل از زمان اعتبارسنجی کامل در مجموعه داده ها قرار داشته باشی، اطلاعات اعتبارسنجی در تمرین ها منتشر میشن`Pipeline`، تا فقط در حال تمرین باشد

**对 validation set 过拟合。**运行数千 بار آزمایش 实际上等于在验证集上训练――最终性能估计应使用嵌套横验证,或留出一个在调优期间从未触碰的独立测试集――

**搜索范围太窄。**اگر بهترین ارزش شما در مرز فضای جستجو قرار دارد، نشان دهید که دامنه جستجو به اندازه کافی گسترده نیست. بهترین ارزش ممکن است در خارج از محدوده باشد.

**忽略交互效应。**در میان افزایش، نرخ یادگیری و تعداد تخمین دهندگان دارای تعامل قوی است. نرخ یادگیری پایین تر به تخمین دهندگان بیشتری نیاز دارد.

**没有对 iterative models 使用 early stopping。**برای افزایش گرادین و شبکه های عصبی، n_estimators یا epochs  تنظیم برای بالاترین ارزش و استفاده از توقف زودرس است.

## تمرین
1. با استفاده از همان بودجه مجموعی جستجو در شبکه و جستجو تصادفی (مثلا 50 بار ارزیابی) ・ مقایسه بهترین درصد پیدا شده با دانه های مختلف 运行实验 10 بار ・ جستجو تصادفی 赢得了多少次?

2. از صفر برای تحقق هیپر باند آغاز شود، هر آموزش یک دوره آغاز شود، و بودجه آنها را به 3 برابر افزایش دهد.

3. 给 Lesson 11 中的梯度提升 实现添加一个学习率调度器 ()                                                                                                                                                                                                                                                   

4. استفاده کنید در مجموعه داده های واقعی (مثلاً مجموعه داده های سرطان پستان)`optuna.visualization.plot_param_importances(study)`查看哪些超参数最重要―― آیا این مطابق با درجه بندی اهمیت در این کلاس است؟

5. 实现 یک عملکرد ساده در کسب و کار ((تغییر انتظار می رود) ،并演示 اکتشاف در مقابل بهره برداری―― نقشه برداری از مدل جایگزین                                                                                                                                                                                                                                              

## 关键术语
| Term | 人们通常说 | 实际含义 |
|------|----------------|----------------------|
| Hyperparameter | “你选择的一个设置” | 训练前设置的值，用来控制学习过程，不是从数据中学习得到的 |
| Grid search | “尝试每一种组合” | 在指定 parameter grid 上进行穷举搜索。成本呈指数级增长。 |
| Random search | “就是随机采样” | 从分布中采样 hyperparameters。比 grid search 更好地覆盖重要维度。 |
| Bayesian optimization | “智能搜索” | 使用 objective 的 surrogate model 来决定下一步评估哪里，平衡 exploration 和 exploitation |
| Surrogate model | “一个便宜的近似” | 一个模型（通常是 Gaussian process），根据已观测评估来近似昂贵的 objective function |
| Acquisition function | “下一步看哪里” | 通过平衡 expected improvement 和不确定性，为候选点打分。EI 和 UCB 是常见选择。 |
| Early stopping | “停止浪费时间” | 当 validation performance 停止提升时，提前终止训练 |
| Hyperband | “配置的锦标赛分组” | 自适应资源分配：用小预算启动许多 configs，保留最好的并增加它们的预算 |
| Learning rate scheduler | “训练期间改变 lr” | 一个函数，用于在训练过程中调整 learning rate，以获得更好的收敛 |

## 延伸阅读
- [Bergstra & Bengio: Random Search for Hyper-Parameter Optimization (2012)](https://jmlr.org/papers/v13/bergstra12a.html)-- 证明 تصادفی 胜过网 的论文
- [Snoek et al., Practical Bayesian Optimization of Machine Learning Algorithms (2012)](https://arxiv.org/abs/1206.2944)-- با استفاده از بهینه سازی بیزیان ML
- [Li et al., Hyperband: A Novel Bandit-Based Approach (2018)](https://jmlr.org/papers/v18/16-558.html)-- هیپر باند 论文
- [Optuna: A Next-generation Hyperparameter Optimization Framework](https://arxiv.org/abs/1907.10902)-- اوپتونا 论文
- [Probst et al., Tunability: Importance of Hyperparameters (2019)](https://jmlr.org/papers/v20/18-444.html)-- 哪些 هایپر پارامتر  مهم
