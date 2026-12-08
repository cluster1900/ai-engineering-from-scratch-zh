# Logistik Geri Dönüş

> Lojiistik geri dönüş S eğri içine bir düz çizgi getirecek, olasılık ile evet veya hayır sorusuna cevap verecektir.

**类型：**Yapım
**语言：**Python, Rust, Julia
**先修要求：**2. Fase 1-2 Ders (ML nedir, Düzsel Geri Dönüş)
**时间：**90 dakika kadar .

## Öğrenme hedefi

- SIGMOID işlevi ve ikili çapraz entropi kaybı sıfırdan lojistik geri dönüşü gerçekleştirmek
- 計算并解释 二元分類 中的精度、召回、F1 skor 和混亂矩阵
-  açıklama neden MSE sınıflandırmaya uygun değil, ve neden ikili çapraz entropi konveks maliyet yüzeyini oluşturacak
- 构建用于多类分类的软max回归模型,并评估门调调的权衡

## 问题

想根据瘤大小预测它是恶性还是良性──你试用线性回归──它会输出0.3、1.7 或 -0.5 这样的数字──这些数字是什么意思?1.7 是非常恶性吗?-0.5 是非常良性吗?

Logistik gerileme  bu sorunu çözdü. Aynı 线性组合 ($wx + b$), sonra sigmoid işlevi ile, herhangi bir sayı (0, 1) 范围内 olarak sıkıştırılır.

Bu uygulamada kullanılan en yaygın algoritmalardan biridir. Bu isim, kullanılan lojistik (sigmoid) işleviyle ilgili değildir.

## 核心概念

### Neden Düzsel Geri Dönüşüm Sınıflandırmaya Uygun Olmuyor ?

假设根据学习时长预测通过/未通过(1/0) ・・・Hattı gerileme 会拟合一条穿过数据的直线:

```
hours:  1   2   3   4   5   6   7   8   9   10
actual: 0   0   0   0   1   1   1   1   1   1
```

線性拟合可能会在第1 小时给出 -0.2,在第10 小时给出 1.3── bu değerlerin olasılığı yoktur──0, daha düşük olurlar, 1'den daha yüksek olurlar── daha da kötüsü, bir dışlayıcılık (örneğin, birisi 50 saat öğrendi) tüm 条直线ı çekerek sahiplerinin tahminlerini değiştirir──

Sınıflama 需要一个满足以下条件的函数:
- 输出 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          
- 产生清晰的转变 (Karar sınırları)
- Çevreye uzaklaştırılmayacak

### Sigmoid Fonksiyonu

Sigmoid fonksiyonu aynen böyle yapılıyor:

```math
\sigma(z) = \frac{1}{1 + e^{-z}}
```

Seks:
- - Evet .$z$Çok büyük bir sayı.$\sigma(z)$ Yaklaşık 1
- - Evet .$z$Çok büyük bir zararı var.$\sigma(z)$ yakın 0
- - Evet .$z = 0$时,$\sigma(z) = 0.5$
- 输出始终位于 0 ve 1 arasında
- Bu işlev                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           

Onun türevleri 具有方便的形式:$\sigma'(z) = \sigma(z) (1 - \sigma(z))$ This makes Gradient 计算更高效──

### Logistik Geri Dönüş = Düzsel Model + Sigmoid

模型先计算  model önce hesap$z = wx + b$(Linear regresyon ile aynı) ve sonra sigmoid uygulamak:

```mermaid
flowchart LR
    X[Input features x] --> L["Linear: z = wx + b"]
    L --> S["Sigmoid: p = 1/(1+e^-z)"]
    S --> D{"p >= 0.5?"}
    D -->|Yes| P[Predict 1]
    D -->|No| N[Predict 0]
```

输出 $p$Açıklandı$P(y=1 \mid x)$,即输入属于类 1 的概率──çevirim sınırı 位于 $wx + b = 0$Bu durumda sigmoid 0.5 olarak çıkıyor.

### Biner çapraz entropik kaybı

Çekimsiz maliyet yüzeyini oluşturacak MSE, birçok yerel minimum bulunmaktadır.

```math
\text{损失} = -\frac{1}{n} \sum \left( y \log(p) + (1-y) \log(1-p) \right)
```

Neden işe yarıyor:
- - Evet .$y=1$Ve$p$接近 1 时:$\log(1) = 0$, bu yüzden kaybı 接近 0(正确,低成本)
- - Evet .$y=1$Ve$p$接近 0 时:$\log(0)$接近负无穷, bu yüzden kaybı 很大(错误,高成本)
- - Evet .$y=0$Ve$p$接近 0 时:$\log(1) = 0$, bu yüzden kaybı 接近 0(正确,低成本)
- - Evet .$y=0$Ve$p$接近 1 时:$\log(0)$接近负无穷, bu yüzden kaybı 很大(错误,高成本)

Logistik gerileme için, bu Kayıp Fonksiyonu belirgindir, bu nedenle her yerel minimum küresel minimumdur, Gradient düşüş kötü bir极小 değer arasında kalmaz.

### Logistik Geri Dönüşümün Gelişmesi

sigmoid 搭配 biner çapraz entropi 时,Gradient 具有简洁形式:

```math
\begin{aligned}
\frac{\partial L}{\partial w} &= \frac{1}{n} \sum (p - y) \, x \\
\frac{\partial L}{\partial b} &= \frac{1}{n} \sum (p - y)
\end{aligned}
```

Düzsel gerileme ile aynı derecede.$p = \sigma(wx + b)$- Hayır .$p = wx + b$ Sigmoid                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         

```mermaid
flowchart TD
    A[Initialize w=0, b=0] --> B[Forward pass: z = wx+b, p = sigmoid z]
    B --> C[Compute loss: binary cross-entropy]
    C --> D["Compute gradients: dw = (1/n) * sum((p-y)*x)"]
    D --> E[Update: w = w - lr*dw, b = b - lr*db]
    E --> F{Converged?}
    F -->|No| B
    F -->|Yes| G[Model trained]
```

### Karar Sınırı

2D 输入 (İki özellik için), karar sınırı aşağıdaki koşulları karşılamak için düz çizgidir:

```math
w_1 x_1 + w_2 x_2 + b = 0
```

Bir tarafta nokta sınıflandırma olarak 1, diğer tarafta nokta sınıflandırma olarak 0 olarak ‒Logistik gerileme ‒ her zaman ‒ doğrusal karar sınırları oluşturur ‒ eğer ‒曲 sınırları gerekirse, ya polinom özellikleri eklemek ya da doğrusal olmayan model kullanmak―

### Softmax kullanılarak  Çoklu Sınıf sınıflandırması

İkili lojistik gerileme 处理两个类──对$k$个 sınıfları, softmax işlevi kullanın:

```math
\text{softmax}(z_i) = \frac{e^{z_i}}{\sum_j e^{z_j}}
```

Her sınıfın kendi ağırlık vektörü vardır.$z_i$, sonra softmax puanları  toplam ve 1 olasılığı olarak dönüştürür.

Kayıp Fonksiyonu 变为 kategorik çapraz entropi:

```math
\text{损失} = -\frac{1}{n} \sum \sum_k y_k \log(p_k)
```

İçlerinden $y_k$Gerçek sınıfı için 1, diğer sınıflara karşı 0 ((bir sıcaktan kodlama)

### Değerlendirme Metrikleri

仅靠精度不够── 95% negatif ∼ 5% olumlu bir veri kümesi için,总是预测 negatif bir model 95% doğruluk elde edebilir, ancak hiçbir işe yaramaz──

**Confusion Matrix**- ...

| | Predicted Positive | Predicted Negative |
|---|---|---|
| Actually Positive | True Positive (TP) | False Negative (FN) |
| Actually Negative | False Positive (FP) | True Negative (TN) |

**Precision**Tüm olumlu tahminler arasında, ne kadar olumlu gerçek var?
```math
\text{精确率} = \frac{TP}{TP + FP}
```

**Recall**(Sensitivite): Tüm gerçek olumlu örnekler arasında, ne kadar yakaladık?
```math
\text{召回率} = \frac{TP}{TP + FN}
```

**F1 Score**:Dikkat ve hatırlamaların uyumlu ortalaması──平衡两个指标──
```math
F_1 = 2 \cdot \frac{\text{精确率} \cdot \text{召回率}}{\text{精确率} + \text{召回率}}
```

 öncelikli öneme alınan durumlar:
- **Precision**:当 false positives 代价高时(spam filtre,你不希望阻止合法电子邮件)
- **Recall**- Hayır. - Hayır. - Hayır.
- **F1**Bir dengeleme ihtiyacın olduğunda:


```figure
logistic-sigmoid
```

## Yapın onu.

### 步骤1: Sigmoid fonksiyonu ve veri üretimi

```python
import random
import math

def sigmoid(z):
    z = max(-500, min(500, z))
    return 1.0 / (1.0 + math.exp(-z))


random.seed(42)
N = 200
X = []
y = []

for _ in range(N // 2):
    X.append([random.gauss(2, 1), random.gauss(2, 1)])
    y.append(0)

for _ in range(N // 2):
    X.append([random.gauss(5, 1), random.gauss(5, 1)])
    y.append(1)

combined = list(zip(X, y))
random.shuffle(combined)
X, y = zip(*combined)
X = list(X)
y = list(y)

print(f"Generated {N} samples (2 classes, 2 features)")
print(f"Class 0 center: (2, 2), Class 1 center: (5, 5)")
print(f"First 5 samples:")
for i in range(5):
    print(f"  Features: [{X[i][0]:.2f}, {X[i][1]:.2f}], Label: {y[i]}")
```

### 步骤 2: Lojiistik Geri dönüşü sıfırdan gerçekleştirmek

```python
class LogisticRegression:
    def __init__(self, n_features, learning_rate=0.01):
        self.weights = [0.0] * n_features
        self.bias = 0.0
        self.lr = learning_rate
        self.loss_history = []

    def predict_proba(self, x):
        z = sum(w * xi for w, xi in zip(self.weights, x)) + self.bias
        return sigmoid(z)

    def predict(self, x, threshold=0.5):
        return 1 if self.predict_proba(x) >= threshold else 0

    def compute_loss(self, X, y):
        n = len(y)
        total = 0.0
        for i in range(n):
            p = self.predict_proba(X[i])
            p = max(1e-15, min(1 - 1e-15, p))
            total += y[i] * math.log(p) + (1 - y[i]) * math.log(1 - p)
        return -total / n

    def fit(self, X, y, epochs=1000, print_every=200):
        n = len(y)
        n_features = len(X[0])
        for epoch in range(epochs):
            dw = [0.0] * n_features
            db = 0.0
            for i in range(n):
                p = self.predict_proba(X[i])
                error = p - y[i]
                for j in range(n_features):
                    dw[j] += error * X[i][j]
                db += error
            for j in range(n_features):
                self.weights[j] -= self.lr * (dw[j] / n)
            self.bias -= self.lr * (db / n)
            loss = self.compute_loss(X, y)
            self.loss_history.append(loss)
            if epoch % print_every == 0:
                print(f"  Epoch {epoch:4d} | Loss: {loss:.4f} | w: [{self.weights[0]:.3f}, {self.weights[1]:.3f}] | b: {self.bias:.3f}")
        return self

    def accuracy(self, X, y):
        correct = sum(1 for i in range(len(y)) if self.predict(X[i]) == y[i])
        return correct / len(y)


split = int(0.8 * N)
X_train, X_test = X[:split], X[split:]
y_train, y_test = y[:split], y[split:]

print("\n=== Training Logistic Regression ===")
model = LogisticRegression(n_features=2, learning_rate=0.1)
model.fit(X_train, y_train, epochs=1000, print_every=200)

print(f"\nTrain accuracy: {model.accuracy(X_train, y_train):.4f}")
print(f"Test accuracy:  {model.accuracy(X_test, y_test):.4f}")
print(f"Weights: [{model.weights[0]:.4f}, {model.weights[1]:.4f}]")
print(f"Bias: {model.bias:.4f}")
```

### 3 adım: Çelişki matrisi ve metrikleri sıfırdan gerçekleştirmek

```python
class ClassificationMetrics:
    def __init__(self, y_true, y_pred):
        self.tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
        self.tn = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 0)
        self.fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
        self.fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)

    def accuracy(self):
        total = self.tp + self.tn + self.fp + self.fn
        return (self.tp + self.tn) / total if total > 0 else 0

    def precision(self):
        denom = self.tp + self.fp
        return self.tp / denom if denom > 0 else 0

    def recall(self):
        denom = self.tp + self.fn
        return self.tp / denom if denom > 0 else 0

    def f1(self):
        p = self.precision()
        r = self.recall()
        return 2 * p * r / (p + r) if (p + r) > 0 else 0

    def print_confusion_matrix(self):
        print(f"\n  Confusion Matrix:")
        print(f"                  Predicted")
        print(f"                  Pos   Neg")
        print(f"  Actual Pos     {self.tp:4d}  {self.fn:4d}")
        print(f"  Actual Neg     {self.fp:4d}  {self.tn:4d}")

    def print_report(self):
        self.print_confusion_matrix()
        print(f"\n  Accuracy:  {self.accuracy():.4f}")
        print(f"  Precision: {self.precision():.4f}")
        print(f"  Recall:    {self.recall():.4f}")
        print(f"  F1 Score:  {self.f1():.4f}")


y_pred_test = [model.predict(x) for x in X_test]
print("\n=== Classification Report (Test Set) ===")
metrics = ClassificationMetrics(y_test, y_pred_test)
metrics.print_report()
```

### 步骤 4: Karar sınırları 分析

```python
print("\n=== Decision Boundary ===")
w1, w2 = model.weights
b = model.bias
print(f"Decision boundary: {w1:.4f}*x1 + {w2:.4f}*x2 + {b:.4f} = 0")
if abs(w2) > 1e-10:
    print(f"Solved for x2:     x2 = {-w1/w2:.4f}*x1 + {-b/w2:.4f}")

print("\nSample predictions near the boundary:")
test_points = [
    [3.0, 3.0],
    [3.5, 3.5],
    [4.0, 4.0],
    [2.5, 2.5],
    [5.0, 5.0],
]
for point in test_points:
    prob = model.predict_proba(point)
    pred = model.predict(point)
    print(f"  [{point[0]}, {point[1]}] -> prob={prob:.4f}, class={pred}")
```

### 5 adım: Softmax kullanın  Multi-class işleme

```python
class SoftmaxRegression:
    def __init__(self, n_features, n_classes, learning_rate=0.01):
        self.n_features = n_features
        self.n_classes = n_classes
        self.lr = learning_rate
        self.weights = [[0.0] * n_features for _ in range(n_classes)]
        self.biases = [0.0] * n_classes

    def softmax(self, scores):
        max_score = max(scores)
        exp_scores = [math.exp(s - max_score) for s in scores]
        total = sum(exp_scores)
        return [e / total for e in exp_scores]

    def predict_proba(self, x):
        scores = [
            sum(self.weights[k][j] * x[j] for j in range(self.n_features)) + self.biases[k]
            for k in range(self.n_classes)
        ]
        return self.softmax(scores)

    def predict(self, x):
        probs = self.predict_proba(x)
        return probs.index(max(probs))

    def fit(self, X, y, epochs=1000, print_every=200):
        n = len(y)
        for epoch in range(epochs):
            grad_w = [[0.0] * self.n_features for _ in range(self.n_classes)]
            grad_b = [0.0] * self.n_classes
            total_loss = 0.0
            for i in range(n):
                probs = self.predict_proba(X[i])
                for k in range(self.n_classes):
                    target = 1.0 if y[i] == k else 0.0
                    error = probs[k] - target
                    for j in range(self.n_features):
                        grad_w[k][j] += error * X[i][j]
                    grad_b[k] += error
                true_prob = max(probs[y[i]], 1e-15)
                total_loss -= math.log(true_prob)
            for k in range(self.n_classes):
                for j in range(self.n_features):
                    self.weights[k][j] -= self.lr * (grad_w[k][j] / n)
                self.biases[k] -= self.lr * (grad_b[k] / n)
            if epoch % print_every == 0:
                print(f"  Epoch {epoch:4d} | Loss: {total_loss / n:.4f}")
        return self

    def accuracy(self, X, y):
        correct = sum(1 for i in range(len(y)) if self.predict(X[i]) == y[i])
        return correct / len(y)


random.seed(42)
X_3class = []
y_3class = []

centers = [(1, 1), (5, 1), (3, 5)]
for label, (cx, cy) in enumerate(centers):
    for _ in range(50):
        X_3class.append([random.gauss(cx, 0.8), random.gauss(cy, 0.8)])
        y_3class.append(label)

combined = list(zip(X_3class, y_3class))
random.shuffle(combined)
X_3class, y_3class = zip(*combined)
X_3class = list(X_3class)
y_3class = list(y_3class)

split_3 = int(0.8 * len(X_3class))
X_train_3 = X_3class[:split_3]
y_train_3 = y_3class[:split_3]
X_test_3 = X_3class[split_3:]
y_test_3 = y_3class[split_3:]

print("\n=== Multi-class Softmax Regression (3 classes) ===")
softmax_model = SoftmaxRegression(n_features=2, n_classes=3, learning_rate=0.1)
softmax_model.fit(X_train_3, y_train_3, epochs=1000, print_every=200)
print(f"\nTrain accuracy: {softmax_model.accuracy(X_train_3, y_train_3):.4f}")
print(f"Test accuracy:  {softmax_model.accuracy(X_test_3, y_test_3):.4f}")

print("\nSample predictions:")
for i in range(5):
    probs = softmax_model.predict_proba(X_test_3[i])
    pred = softmax_model.predict(X_test_3[i])
    print(f"  True: {y_test_3[i]}, Predicted: {pred}, Probs: [{', '.join(f'{p:.3f}' for p in probs)}]")
```

### 步骤 6: Eğitme eşiği ayarlama

```python
print("\n=== Threshold Tuning ===")
print("Default threshold: 0.5. Adjusting the threshold trades precision for recall.\n")

thresholds = [0.3, 0.4, 0.5, 0.6, 0.7]
print(f"{'Threshold':>10} {'Accuracy':>10} {'Precision':>10} {'Recall':>10} {'F1':>10}")
print("-" * 52)

for t in thresholds:
    y_pred_t = [1 if model.predict_proba(x) >= t else 0 for x in X_test]
    m = ClassificationMetrics(y_test, y_pred_t)
    print(f"{t:>10.1f} {m.accuracy():>10.4f} {m.precision():>10.4f} {m.recall():>10.4f} {m.f1():>10.4f}")
```

## Kullan

Şimdi de küçük bir şey öğrenmekle aynı şeyi yap.

```python
from sklearn.linear_model import LogisticRegression as SklearnLR
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
from sklearn.metrics import confusion_matrix, classification_report
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import numpy as np

np.random.seed(42)
X_0 = np.random.randn(100, 2) + [2, 2]
X_1 = np.random.randn(100, 2) + [5, 5]
X_sk = np.vstack([X_0, X_1])
y_sk = np.array([0] * 100 + [1] * 100)

X_tr, X_te, y_tr, y_te = train_test_split(X_sk, y_sk, test_size=0.2, random_state=42)

scaler = StandardScaler()
X_tr_sc = scaler.fit_transform(X_tr)
X_te_sc = scaler.transform(X_te)

lr = SklearnLR()
lr.fit(X_tr_sc, y_tr)
y_pred = lr.predict(X_te_sc)

print("=== Scikit-learn Logistic Regression ===")
print(f"Accuracy:  {accuracy_score(y_te, y_pred):.4f}")
print(f"Precision: {precision_score(y_te, y_pred):.4f}")
print(f"Recall:    {recall_score(y_te, y_pred):.4f}")
print(f"F1:        {f1_score(y_te, y_pred):.4f}")
print(f"\nConfusion Matrix:\n{confusion_matrix(y_te, y_pred)}")
print(f"\nClassification Report:\n{classification_report(y_te, y_pred)}")
```

İlk baştan 实现 生成相同的决策界 和尺度──Scikit-learn 增加了解决器选项──liblinear、lbfgs、saga)、自动规律化、多类策略──one-vs-rest、multinomial) 以及数学的稳定性优化──

## - Söyle.

Bu ders:
- `code/logistic_regression.py`- 0'dan gerçekleştirilen lojistik gerileme, metrik içerir

## 练习

1. 生成一个不是线性分离的数据集 (例如两个同心圆) ⋅训练物流回归并观察它的失败――然后添加多项式特征)$x_1^2, x_2^2, x_1 x_2$)并再训练――展示精度――升级――
2. Üç sınıf softmax modeli için  multi-class karışıklık matrisini gerçekleştirmek── sınıf başına hesaplama, akılda tutmak── hangi sınıfın sınıflandırılması en zor?
3. 0'dan 1'e kadar 100 ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′ ′     ′                                                                

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Logistic regression | “用于 Classification 的 Regression” | 一个 linear model 后接 sigmoid function，用于输出 class probabilities |
| Sigmoid function | “S-curve” | function $1/(1+e^{-z})$，将任意实数映射到 (0, 1) 范围 |
| Binary cross-entropy | “Log loss” | Loss Function $-[y \log(p) + (1-y) \log(1-p)]$，会严厉惩罚自信但错误的预测 |
| Decision boundary | “分界线” | 模型输出概率等于 0.5 的 surface，用于分隔 predicted classes |
| Softmax | “Multi-class sigmoid” | 将 scores 的 Vector 转换为总和为 1 的概率的 function |
| Precision | “选中的有多少是相关的” | $TP / (TP + FP)$，positive predictions 中实际为 positive 的比例 |
| Recall | “相关的有多少被选中” | $TP / (TP + FN)$，actual positives 中被模型正确识别的比例 |
| F1 score | “平衡 Accuracy” | precision 和 recall 的 harmonic mean：$2PR / (P+R)$ |
| Confusion matrix | “错误分解” | 展示每个 class pair 的 TP、TN、FP、FN 计数的表格 |
| Threshold | “cutoff” | 超过该 probability value 时模型预测 class 1（默认 0.5，可调） |
| One-hot encoding | “类别的二进制列” | 将 class $k$ 表示为一个 Vector：除位置 $k$ 为 1 外，其余位置均为 0 |
| Categorical cross-entropy | “Multi-class log loss” | binary cross-entropy 到 $k$ 个 classes 的扩展，使用 one-hot encoded labels |
