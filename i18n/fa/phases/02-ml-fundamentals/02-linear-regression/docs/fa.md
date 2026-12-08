# بازپسین خطی

> بازپسین خطی می تواند بهترین خط مستقیم را در داده های شما نشان دهد. این یک دنیای یادگیری ماشین است.

**Type:** Build
**Languages:** Python, Rust, Julia
**Prerequisites:** Phase 1 (Linear Algebra, Calculus, Optimization), Phase 2 Lesson 1
**Time:** ~90 minutes

## هدف یادگیری

- 推导 متوسط خطای مربع 的 درجه ای کاهش 更新规则,并从零实现线性回归
- از لحاظ پیچیدگی و منظر مناسب در مقایسه با درجه پایین و معادله عادی
- 构建带特性 استاندارد سازی مدل بازپسین خطی متعدد,并解释学到的重量
- توضیح بازگشت پله (L2 تنظیم)  چگونه از طریق مجازات وزن های بزرگتر برای جلوگیری از بیش از حد مناسب

## 问题

شما یک مجموعه داده دارید: فضای خانه و قیمت خرید آن. شما می توانید بر اساس قیمت پیش بینی فضای خانه جدید، تخمین بزنید. شما می توانید با چشم انداز بالا، تخمین بزنید. اما شما به یک فرمول نیاز دارید. شما به یک خط مستقیم از داده های مناسب نیاز دارید تا بتوانید هر گونه فضای را وارد کنید و قیمت پیش بینی کنید.

بازپسین خطی به شما این خط را می دهد. مهمتر از همه، این حلقه آموزش کامل ML را معرفی می کند: مدل تعریف کنید، عملکرد هزینه تعریف کنید، پارامترهای بهینه سازی کنید. هر الگوریتم ML از الگوی مشابه پیروی می کند. در ساده ترین موارد، شما در همه جا این الگوی را شناسایی می کنید.

این فقط برای مسائل ساده کاربرد ندارد. ریگریشن خطی در سیستم های تولید برای پیش بینی تقاضا استفاده می شود. تجزیه و تحلیل آزمون A / B، مدل سازی مالی و همچنین پایه هر کار ریگریشن است.

## 概念

### مدل

بازپسین خطی 假设 ورودی ($x$) نسبت به تولید ($y$)  بین دو گروه رابطه جنسی وجود دارد:

```math
y = wx + b
```

- `w`(وزن/نحرف):当 $x$增加 1 时$y$ تغییر چقدر
- `b`(تاهيج/قاطع):当 $x = 0$时،$y$∆ ارزش

برای چندین ورودی (تخصیص) ، آن را گسترش می دهد به عنوان:

```math
y = w_1 x_1 + w_2 x_2 + \cdots + w_n x_n + b
```

یا نوشت به شکل ویکتور:$y = w^T x + b$

目标: پیدا کردن$w$و$b$        $y$در تمام نمونه هاي آموزش بالا تا حد امکان به حقيقت نزدیک ميشه$y$

### عملکرد هزینه (خطای متوسط مربع)

如何衡量尽可能接近? شما نیاز به یک عدد واحد برای نشان دادن پیش بینی وجود دارد اشتباهات زیادی.

```math
\text{MSE} = \frac{1}{n} \sum (y_{\text{预测值}} - y_{\text{实际值}})^2
```

چرا باید مربع باشد؟ دو دلیل وجود دارد. اول، این مجازات برای اشتباهات بزرگ بالاتر از اشتباهات کوچک است.

عملکرد هزینه ها یک شکل شکل می گیرد.$w$و تعصب$b$,MSE 曲面看起来像一个碗凸抛物面) 碗底就是MSE 最小的位置──训练就是找到这个底部──

### کاهش تدریجی

در حالي که در حالي که در حالي که در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه در حاليکه دريکه در حاليکه دريکه در حاليکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريکه دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دريک دري

```mermaid
flowchart TD
    A[Initialize w and b randomly] --> B[Compute predictions: y_hat = wx + b]
    B --> C[Compute cost: MSE]
    C --> D[Compute gradients: dMSE/dw, dMSE/db]
    D --> E[Update parameters]
    E --> F{Cost low enough?}
    F -->|No| B
    F -->|Yes| G[Done: optimal w and b found]
```

درجه بندي ها دو تا چيز به شما ميگن: هر پارامتر بايد به سمت كدام جهت حرکت كند و چه مقدار حرکت كند.

برای$\hat{y} = wx + b$از MSE:

```math
\begin{aligned}
\frac{\partial \text{MSE}}{\partial w} &= \frac{2}{n} \sum (\hat{y} - y) \, x \\
\frac{\partial \text{MSE}}{\partial b} &= \frac{2}{n} \sum (\hat{y} - y)
\end{aligned}
```

更新规则:

```math
\begin{aligned}
w &= w - \text{learning\_rate} \cdot \frac{\partial \text{MSE}}{\partial w} \\
b &= b - \text{learning\_rate} \cdot \frac{\partial \text{MSE}}{\partial b}
\end{aligned}
```

سرعت یادگیری  کنترل步长──太大:会过最小值并发散──太小: آموزش 会耗时很久──典型起始值:0.01、0.001 或 0.0001──

### معادله نرمال ( closed式解)

به ویژه برای بازپسین خطی، یک فرمول مستقیم می تواند در شرایط بدون هیچ代گی بهترین وزنه ها را بدهد:

```math
w = (X^T X)^{-1} X^T y
```

از طریق تلاش در مقابل ماتریکس، یک مرحله از راه رفتن$w$◊ آن را بسیار مناسب برای مجموعه داده های کوچک. برای مجموعه داده های بزرگ (چند میلیون خط یا هزاران ویژگی) ، بیشتر توصیه می شود کاهش درجه، زیرا معکوسیت معکوس در ویژگی های اعداد$O(n^3)$

### بازگشت خطی چندگانه

برای ویژگی های مختلف، مدل تغییر می کند:

```math
y = w_1 x_1 + w_2 x_2 + \cdots + w_n x_n + b
```

یک تمام شیوه کار یکسان:MSE تابع هزینه است، درجه پایین بودن در عین حال تمام وزنه ها را به روز می کند. تنها تفاوت این است که شما مناسب یک فرش فرعی هستید نه یک خط.

مقیاس بندی ویژگی ها در اینجا بسیار مهم است. اگر محدوده یک ویژگی 0 تا 1 باشد، دیگری 0 تا 1,000,000 باشد، گرادینت نزول بسیار دشوار است، زیرا سطح هزینه ها طول می کشد.

### بازپسین چندگانه

اگر رابطه ای خطی نیست چطور؟ شما هنوز می توانید از طریق ایجاد ویژگی های چندگانه برای استفاده از بازپسین خطی:

```math
y = w_1 x + w_2 x^2 + w_3 x^3 + b
```

این هنوز هم بازپسین خطی است، چون مدل نسبت به وزنه ها ($w_1, w_2, w_3$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .$x$ویژگی های غیر خطی:

چند متعدد بالاتر می تواند به منحنی پیچیده تر مناسب باشد، اما همچنین دارای ریسک بیش از حد مناسب است. چند متعدد درجه 10 در هر نقطه از مجموعه داده عبور می کند، اما پیش بینی در داده های جدید بسیار ضعیف است.

### امتیاز R مربع

مسا بهت ميگه که اشتباه ميکنه اما اين رقم بستگی داره$y$≈ ≈ R- مربع ($R^2$)  ارائه یک شاخص اندازه گیری غیر وابسته به مقیاس:

```math
\begin{aligned}
R^2 &= 1 - \frac{\text{残差平方和}}{\text{相对均值的离差平方和}} \\
&= 1 - \frac{SS_{\text{res}}}{SS_{\text{tot}}}
\end{aligned}
```

- $R^2 = 1.0$:完美预测
- $R^2 = 0.0$مدل نیست در مقایسه با هر بار پیش بینی معنی بهتر
- $R^2 < 0.0$:نمونه 比预测 متوسط 更差

### تنظیم 预览 (رجای ریج)

وقتی ویژگی های زیادی دارید، مدل ممکن است با توزیع وزن های بزرگتر برای اضافه شدن.

```math
\text{代价} = \text{MSE} + \lambda \sum w_i^2
```

惩罚项会抑制 وزن های بزرگتر― هایپر پارامتر$\lambda$ کنترل权衡:$\lambda$越高,重量 越小,规律化 越强. 后课程将深入讲解这一点.

```figure
linear-regression-fit
```

## ساخت و ساز

### 步骤 1: تولید نمونه داده

```python
import random
import math

random.seed(42)

TRUE_W = 3.0
TRUE_B = 7.0
N_SAMPLES = 100

X = [random.uniform(0, 10) for _ in range(N_SAMPLES)]
y = [TRUE_W * x + TRUE_B + random.gauss(0, 2.0) for x in X]

print(f"Generated {N_SAMPLES} samples")
print(f"True relationship: y = {TRUE_W}x + {TRUE_B} (+ noise)")
print(f"First 5 points: {[(round(X[i], 2), round(y[i], 2)) for i in range(5)]}")
```

### 步骤 2: استفاده از کاهش درجه ای از صفر به تحقق بازگشت خطی

```python
class LinearRegression:
    def __init__(self, learning_rate=0.01):
        self.w = 0.0
        self.b = 0.0
        self.lr = learning_rate
        self.cost_history = []

    def predict(self, X):
        return [self.w * x + self.b for x in X]

    def compute_cost(self, X, y):
        predictions = self.predict(X)
        n = len(y)
        cost = sum((pred - actual) ** 2 for pred, actual in zip(predictions, y)) / n
        return cost

    def compute_gradients(self, X, y):
        predictions = self.predict(X)
        n = len(y)
        dw = (2 / n) * sum((pred - actual) * x for pred, actual, x in zip(predictions, y, X))
        db = (2 / n) * sum(pred - actual for pred, actual in zip(predictions, y))
        return dw, db

    def fit(self, X, y, epochs=1000, print_every=200):
        for epoch in range(epochs):
            dw, db = self.compute_gradients(X, y)
            self.w -= self.lr * dw
            self.b -= self.lr * db
            cost = self.compute_cost(X, y)
            self.cost_history.append(cost)
            if epoch % print_every == 0:
                print(f"  Epoch {epoch:4d} | Cost: {cost:.4f} | w: {self.w:.4f} | b: {self.b:.4f}")
        return self

    def r_squared(self, X, y):
        predictions = self.predict(X)
        y_mean = sum(y) / len(y)
        ss_res = sum((actual - pred) ** 2 for actual, pred in zip(y, predictions))
        ss_tot = sum((actual - y_mean) ** 2 for actual in y)
        return 1 - (ss_res / ss_tot)


print("=== Training Linear Regression (Gradient Descent) ===")
model = LinearRegression(learning_rate=0.005)
model.fit(X, y, epochs=1000, print_every=200)
print(f"\nLearned: y = {model.w:.4f}x + {model.b:.4f}")
print(f"True:    y = {TRUE_W}x + {TRUE_B}")
print(f"R-squared: {model.r_squared(X, y):.4f}")
```

### 步骤 3: معادله عادی ( closed式解)

```python
class LinearRegressionNormal:
    def __init__(self):
        self.w = 0.0
        self.b = 0.0

    def fit(self, X, y):
        n = len(X)
        x_mean = sum(X) / n
        y_mean = sum(y) / n
        numerator = sum((X[i] - x_mean) * (y[i] - y_mean) for i in range(n))
        denominator = sum((X[i] - x_mean) ** 2 for i in range(n))
        self.w = numerator / denominator
        self.b = y_mean - self.w * x_mean
        return self

    def predict(self, X):
        return [self.w * x + self.b for x in X]

    def r_squared(self, X, y):
        predictions = self.predict(X)
        y_mean = sum(y) / len(y)
        ss_res = sum((actual - pred) ** 2 for actual, pred in zip(y, predictions))
        ss_tot = sum((actual - y_mean) ** 2 for actual in y)
        return 1 - (ss_res / ss_tot)


print("\n=== Normal Equation (Closed-Form) ===")
model_normal = LinearRegressionNormal()
model_normal.fit(X, y)
print(f"Learned: y = {model_normal.w:.4f}x + {model_normal.b:.4f}")
print(f"R-squared: {model_normal.r_squared(X, y):.4f}")
```

### 步骤 4: بازگشت خطی چندگانه

```python
class MultipleLinearRegression:
    def __init__(self, n_features, learning_rate=0.01):
        self.weights = [0.0] * n_features
        self.bias = 0.0
        self.lr = learning_rate
        self.cost_history = []

    def predict_single(self, x):
        return sum(w * xi for w, xi in zip(self.weights, x)) + self.bias

    def predict(self, X):
        return [self.predict_single(x) for x in X]

    def compute_cost(self, X, y):
        predictions = self.predict(X)
        n = len(y)
        return sum((pred - actual) ** 2 for pred, actual in zip(predictions, y)) / n

    def fit(self, X, y, epochs=1000, print_every=200):
        n = len(y)
        n_features = len(X[0])
        for epoch in range(epochs):
            predictions = self.predict(X)
            errors = [pred - actual for pred, actual in zip(predictions, y)]
            for j in range(n_features):
                grad = (2 / n) * sum(errors[i] * X[i][j] for i in range(n))
                self.weights[j] -= self.lr * grad
            grad_b = (2 / n) * sum(errors)
            self.bias -= self.lr * grad_b
            cost = self.compute_cost(X, y)
            self.cost_history.append(cost)
            if epoch % print_every == 0:
                print(f"  Epoch {epoch:4d} | Cost: {cost:.4f}")
        return self

    def r_squared(self, X, y):
        predictions = self.predict(X)
        y_mean = sum(y) / len(y)
        ss_res = sum((actual - pred) ** 2 for actual, pred in zip(y, predictions))
        ss_tot = sum((actual - y_mean) ** 2 for actual in y)
        return 1 - (ss_res / ss_tot)


random.seed(42)
N = 100
X_multi = []
y_multi = []
for _ in range(N):
    size = random.uniform(500, 3000)
    bedrooms = random.randint(1, 5)
    age = random.uniform(0, 50)
    price = 50 * size + 10000 * bedrooms - 1000 * age + 50000 + random.gauss(0, 20000)
    X_multi.append([size, bedrooms, age])
    y_multi.append(price)


def standardize(X):
    n_features = len(X[0])
    means = [sum(X[i][j] for i in range(len(X))) / len(X) for j in range(n_features)]
    stds = []
    for j in range(n_features):
        variance = sum((X[i][j] - means[j]) ** 2 for i in range(len(X))) / len(X)
        stds.append(variance ** 0.5)
    X_scaled = []
    for i in range(len(X)):
        row = [(X[i][j] - means[j]) / stds[j] if stds[j] > 0 else 0 for j in range(n_features)]
        X_scaled.append(row)
    return X_scaled, means, stds


y_mean_val = sum(y_multi) / len(y_multi)
y_std_val = (sum((yi - y_mean_val) ** 2 for yi in y_multi) / len(y_multi)) ** 0.5
y_scaled = [(yi - y_mean_val) / y_std_val for yi in y_multi]

X_scaled, x_means, x_stds = standardize(X_multi)

print("\n=== Multiple Linear Regression (3 features) ===")
print("Features: house size, bedrooms, age")
multi_model = MultipleLinearRegression(n_features=3, learning_rate=0.01)
multi_model.fit(X_scaled, y_scaled, epochs=1000, print_every=200)

print(f"\nWeights (standardized): {[round(w, 4) for w in multi_model.weights]}")
print(f"Bias (standardized): {multi_model.bias:.4f}")
print(f"R-squared: {multi_model.r_squared(X_scaled, y_scaled):.4f}")
```

### 步骤 5: بازپسین چندگانه

```python
class PolynomialRegression:
    def __init__(self, degree, learning_rate=0.01):
        self.degree = degree
        self.weights = [0.0] * degree
        self.bias = 0.0
        self.lr = learning_rate

    def make_features(self, X):
        return [[x ** (d + 1) for d in range(self.degree)] for x in X]

    def predict(self, X):
        features = self.make_features(X)
        return [sum(w * f for w, f in zip(self.weights, row)) + self.bias for row in features]

    def fit(self, X, y, epochs=1000, print_every=200):
        features = self.make_features(X)
        n = len(y)
        for epoch in range(epochs):
            predictions = [sum(w * f for w, f in zip(self.weights, row)) + self.bias for row in features]
            errors = [pred - actual for pred, actual in zip(predictions, y)]
            for j in range(self.degree):
                grad = (2 / n) * sum(errors[i] * features[i][j] for i in range(n))
                self.weights[j] -= self.lr * grad
            grad_b = (2 / n) * sum(errors)
            self.bias -= self.lr * grad_b
            if epoch % print_every == 0:
                cost = sum(e ** 2 for e in errors) / n
                print(f"  Epoch {epoch:4d} | Cost: {cost:.6f}")
        return self

    def r_squared(self, X, y):
        predictions = self.predict(X)
        y_mean = sum(y) / len(y)
        ss_res = sum((actual - pred) ** 2 for actual, pred in zip(y, predictions))
        ss_tot = sum((actual - y_mean) ** 2 for actual in y)
        return 1 - (ss_res / ss_tot)


random.seed(42)
X_poly = [x / 10.0 for x in range(0, 50)]
y_poly = [0.5 * x ** 2 - 2 * x + 3 + random.gauss(0, 1.0) for x in X_poly]

x_max = max(abs(x) for x in X_poly)
X_poly_norm = [x / x_max for x in X_poly]
y_poly_mean = sum(y_poly) / len(y_poly)
y_poly_std = (sum((yi - y_poly_mean) ** 2 for yi in y_poly) / len(y_poly)) ** 0.5
y_poly_norm = [(yi - y_poly_mean) / y_poly_std for yi in y_poly]

print("\n=== Polynomial Regression (degree 2 vs degree 5) ===")
print("True relationship: y = 0.5x^2 - 2x + 3")

print("\nDegree 2:")
poly2 = PolynomialRegression(degree=2, learning_rate=0.1)
poly2.fit(X_poly_norm, y_poly_norm, epochs=2000, print_every=500)
print(f"  R-squared: {poly2.r_squared(X_poly_norm, y_poly_norm):.4f}")

print("\nDegree 5:")
poly5 = PolynomialRegression(degree=5, learning_rate=0.1)
poly5.fit(X_poly_norm, y_poly_norm, epochs=2000, print_every=500)
print(f"  R-squared: {poly5.r_squared(X_poly_norm, y_poly_norm):.4f}")

print("\nDegree 2 fits the true curve well. Degree 5 fits training data slightly better")
print("but risks overfitting on new data.")
```

### 步骤 6: بازگشت ریدج (L2 تنظیم)

```python
class RidgeRegression:
    def __init__(self, n_features, learning_rate=0.01, alpha=1.0):
        self.weights = [0.0] * n_features
        self.bias = 0.0
        self.lr = learning_rate
        self.alpha = alpha

    def predict_single(self, x):
        return sum(w * xi for w, xi in zip(self.weights, x)) + self.bias

    def predict(self, X):
        return [self.predict_single(x) for x in X]

    def fit(self, X, y, epochs=1000, print_every=200):
        n = len(y)
        n_features = len(X[0])
        for epoch in range(epochs):
            predictions = self.predict(X)
            errors = [pred - actual for pred, actual in zip(predictions, y)]
            mse = sum(e ** 2 for e in errors) / n
            reg_term = self.alpha * sum(w ** 2 for w in self.weights)
            cost = mse + reg_term
            for j in range(n_features):
                grad = (2 / n) * sum(errors[i] * X[i][j] for i in range(n))
                grad += 2 * self.alpha * self.weights[j]
                self.weights[j] -= self.lr * grad
            grad_b = (2 / n) * sum(errors)
            self.bias -= self.lr * grad_b
            if epoch % print_every == 0:
                print(f"  Epoch {epoch:4d} | Cost: {cost:.4f} | L2 penalty: {reg_term:.4f}")
        return self


print("\n=== Ridge Regression (L2 Regularization) ===")
print("Same data as multiple regression, with alpha=0.1")
ridge = RidgeRegression(n_features=3, learning_rate=0.01, alpha=0.1)
ridge.fit(X_scaled, y_scaled, epochs=1000, print_every=200)
print(f"\nRidge weights: {[round(w, 4) for w in ridge.weights]}")
print(f"Plain weights: {[round(w, 4) for w in multi_model.weights]}")
print("Ridge weights are smaller (shrunk toward zero) due to the L2 penalty.")
```


## استفاده کن

حالا با استفاده از یک روش کوچک یاد بگیرید که همین کار را انجام دهید، این همان روش است که شما در تولید واقعاً از آن استفاده می کنید.

```python
from sklearn.linear_model import LinearRegression as SklearnLR
from sklearn.linear_model import Ridge
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import numpy as np

np.random.seed(42)
X_sk = np.random.uniform(0, 10, (100, 1))
y_sk = 3.0 * X_sk.squeeze() + 7.0 + np.random.normal(0, 2.0, 100)

X_train, X_test, y_train, y_test = train_test_split(X_sk, y_sk, test_size=0.2, random_state=42)

lr = SklearnLR()
lr.fit(X_train, y_train)
y_pred = lr.predict(X_test)

print("=== Scikit-learn Linear Regression ===")
print(f"Coefficient (w): {lr.coef_[0]:.4f}")
print(f"Intercept (b): {lr.intercept_:.4f}")
print(f"R-squared (test): {r2_score(y_test, y_pred):.4f}")
print(f"MSE (test): {mean_squared_error(y_test, y_pred):.4f}")

poly = PolynomialFeatures(degree=2, include_bias=False)
X_poly_sk = poly.fit_transform(X_train)
X_poly_test = poly.transform(X_test)

lr_poly = SklearnLR()
lr_poly.fit(X_poly_sk, y_train)
print(f"\nPolynomial degree 2 R-squared: {r2_score(y_test, lr_poly.predict(X_poly_test)):.4f}")

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

ridge = Ridge(alpha=1.0)
ridge.fit(X_train_scaled, y_train)
print(f"Ridge R-squared: {r2_score(y_test, ridge.predict(X_test_scaled)):.4f}")
print(f"Ridge coefficient: {ridge.coef_[0]:.4f}")
```

تفاوت در این است که: سکیت-لرنینگ 会处理 کناره گیری موارد ≠ ارقام ثبات و بهینه سازی عملکرد ⋅ تولید در استفاده از کتابخانه ⋅ از ابتدا  نسخه برای درک آنچه اتفاق افتاده است ⋅

## 交付

本课会产出:
- `outputs/skill-regression.md`- یک مهارت، برای استفاده بر اساس مسئله انتخاب مناسب بازگشت

## تمرین

1. 实现 گرادینت دسته بندی ٬ سدستک گرادینت (SGD) و سدست مینی گرادینت دسته بندی ٬ در همان مجموعه داده ها مقایسه ٬ سرعت ٬ کدام محصول سریع ترین است؟ کدام منحنی هزینه ترین است؟
2. از تابع مکعب ($y = ax^3 + bx^2 + cx + d + \text{噪声}$) 生成数据──拟合度1、3 و 10 از چند متغیرها── مقایسه آموزش$R^2$و آزمون$R^2$تا چه حد اضافه شدن زمان مشخص شده؟
3. 实现 ریگریسیون لاسو ((L1 تنظیم:$\text{惩罚项} = \alpha \sum \lvert w_i \rvert$)― در آموزش اطلاعات قیمت خانه های متعدد. ■ مقایسه با چه وزنهایی که به صفر تبدیل می شوند و همچنین تفاوت با ریج. ■ چرا L1 راه حل های کمیاب را تولید می کند و L2 نمی کند؟

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Linear regression | “在数据中画一条线” | 找到 weight $w$ 和 bias $b$，使 $wx+b$ 与真实 $y$ 值之间的平方差之和最小 |
| Cost function | “model 有多差” | 一个将 model parameters 映射为单一数字的函数，用于衡量 prediction error，并由 optimization 最小化 |
| Mean squared error | “平方误差的平均值” | $\frac{1}{n} \sum (\text{预测值} - \text{实际值})^2$，对大误差施加不成比例的惩罚 |
| Gradient descent | “往下坡走” | 使用偏导数，沿着降低 cost function 的方向迭代调整 parameters |
| Learning rate | “步长” | 控制每一步 Gradient Descent 中 parameters 改变量的标量 |
| Normal equation | “直接求解” | 闭式解 $w = (X^T X)^{-1} X^T y$，无需迭代即可得到最优 weights |
| R-squared | “拟合有多好” | model 所解释的 $y$ 方差比例，范围从负无穷到 1.0 |
| Feature scaling | “让 features 可比较” | 将 features 转换到相近范围（例如 zero mean、unit variance），使 Gradient Descent 更快收敛 |
| Regularization | “惩罚复杂度” | 向 cost function 添加一个会缩小 weights 的项，以防止 overfitting |
| Ridge regression | “L2 regularization” | 向 MSE 添加 $\lambda \sum w_i^2$ 惩罚项的 linear regression |
| Polynomial regression | “用线性数学拟合曲线” | 对 polynomial features ($x, x^2, x^3, \ldots$) 做 linear regression，对 weights 仍然是线性的 |
| Overfitting | “记住 training data” | 使用过于复杂的 model，以至于拟合了 training data 中的噪声，并在新数据上失效 |

## 延伸阅读

- [An Introduction to Statistical Learning (ISLR)](https://www.statlearning.com/)-- 免费 PDF,第3章和第6章涵盖 لینر بازگشت و تنظیم،并包含实用 R نمونه
- [The Elements of Statistical Learning (ESL)](https://hastie.su.domains/ElemStatLearn/)-- 免费 PDF, ISLR بیشتر ریاضی, برای ریج و لاسو دارای پردازش عمیق تر
- [Stanford CS229 Lecture Notes on Linear Regression](https://cs229.stanford.edu/main_notes.pdf)-- یادداشت اندرو نگ، از اصل اولیات توجیه معادله طبیعی و نزول درجه ای
- [scikit-learn LinearRegression documentation](https://scikit-learn.org/stable/modules/linear_model.html)-- لینرریگریسیون、 ریج、 لاسو و ElasticNet
