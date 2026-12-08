# تنظیم

> مدل شما در داده های آموزش به 99 درصد می رسد، اما در داده های آزمون تنها 60 درصد است.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Lesson 03.06 (Optimizers)
**Time:** ~75 minutes

## هدف یادگیری
- از صفر تحقق با مقیاس بازگردانده کاهش وزن L2 کاهش وزن دسته عادی سازی لایه عادی سازی و RMSNorm
-  اندازه گیری شکاف دقت آزمون قطار،并 از طریق تنظیم  تجربی تشخیص بیش از حد مناسب
- توضیح اینکه چرا ترانسفورمر استفاده از LayerNorm و نه BatchNorm و چرا LLM مدرن بیشتر ترجیح می دهد RMSNorm
- بر اساس شدت بیش از حد مناسب، کاربرد صحیح تنظیم 技术组合

## 问题
یک شبکه عصبی به اندازه کافی پارامتر می تواند هر مجموعه داده را به یاد داشته باشد. این فرضیه نیست. Zhang et al. (2017) از طریق استفاده از یک شبکه استاندارد آموزش داده شده با برچسب های随机 نشان داده شده است. این شبکه ها در توزیع برچسب های کاملا随机 به تقریباً صفر رسیده اند.

این مسئله بیش از حد مناسب است، و مدل بزرگتر است، این مشکل جدی تر است. GPT-3 دارای 175 میلیارد پارامتر است.

 تفاوت بین عملکرد تمرین و عملکرد آزمون، شکاف بیش از حد مناسب است。 هر تکنولوژی در این کلاس از زاویه های مختلف به این شکاف حمله می کند。Dropout ادار به شبکه می کند که به هیچ یک از عصب های فردی وابسته نباشد。 کاهش وزن  جلوگیری از تغییر وزن بیش از حد٬٬ استاندارد سازی دسته بندی 会平滑 损失 منظر، اجازه می دهد تا بهینه ساز حداقل های ساده تر٬ قابل استفاده عمومی تر را پیدا کند٬ استاندارد سازی لایه انجام دهد، اما می تواند در محل عادی سازی دسته بندی  ناکامی انجام شود٬٬ اما می تواند در محل عادی سازی دسته بندی                                                                                                                                                                                             

## 概念
### طیف بیش از حد مناسب

هر مدل در یک موقعیت قرار دارد از زیرنویسنده (از طریق ساده، غیر قابل ضبط) تا بیش از حد پیچیده (از طریق گرفتن صدای) ٬ اما تنظیم کننده از طریق بیش از حد مناسب است.

```mermaid
graph LR
    Under["Underfitting<br/>Train: 60%<br/>Test: 58%<br/>模型过于简单"] --> Good["Good Fit<br/>Train: 95%<br/>Test: 92%<br/>泛化良好"]
    Good --> Over["Overfitting<br/>Train: 99.9%<br/>Test: 65%<br/>记住了噪声"]

    Dropout["Dropout"] -->|"向左推"| Over
    WD["Weight Decay"] -->|"向左推"| Over
    BN["BatchNorm"] -->|"向左推"| Over
    Aug["Data Augmentation"] -->|"向左推"| Over
```

### ترک

ساده ترین روش تنظیم کردن، اما بهترین توضیح دارد.$p$هر زمان که هر عصب از خارجش میاد به صفر میاد

```math
\text{output} = \text{activation}(z) \cdot \text{mask} \quad \text{其中 }\text{mask}[i] \sim \text{Bernoulli}(1 - p)
```

وقتی$p = 0.5$در هر مرحله از پیش رفتن، نیمی از مغز را به صفر می اندازد. شبکه باید از بیان اضافی یاد بگیرد، زیرا نمی تواند پیش بینی کند که کدام مغز قابل استفاده است. این باعث می شود که انسجام، یعنی مغز وابسته به وجود نورون های دیگر باشد.

جمع کردن توضیح: یک وجود دارد$N$个神经元并使用中断的网络会创建 $2^N$个可能的子网络 (تمام شبکه های عصبی)  استفاده از ترک کردن 训练近似于同时训练所有$2^N$个子网络,每个都在不同的迷你批上训练――测试时,你使用所有神经元(无布),并将输出按 $(1 - p)$缩放، به عنوان انتظارات در طول آموزش مناسب.$2^N$个子网络的预测平均 个模型得到一个巨大的集团――

实践中,缩放会在训练期间应用,而不是测试期间应用(انورست درود):

```math
\begin{aligned}
\text{训练时：} \quad & \text{output} = \text{activation}(z) \cdot \text{mask} / (1 - p) \\
\text{测试时：} \quad & \text{output} = \text{activation}(z) \quad \text{（无需改动）}
\end{aligned}
```

اینجوری بهتره چون هیچ نیازی نیست که از امتحان بریم

默认比例:Transformer 使用 p = 0.1,MLPs 使用 p = 0.5,CNNs 使用 p = 0.2-0.3──更高的 dropup = 更强的规范化 = 更高的不适应风险──

### کاهش وزن (تعدیل L2)

به عنوان مالکیت وزن مربع اضافه کردن خسارت:

```math
\text{total\_loss} = \text{task\_loss} + \frac{\lambda}{2} \sum_i w_i^2
```

درجه بندی تنظیمات$\lambda w$ یعنی در هر مرحله، هر وزن به اندازه ی تناسب با حجم آن به صفر کاهش می یابد.

چرا این به گسترش کمک می کند: مدل بیش از حد وزن دارد، باعث افزایش صدای داده های تمرین می شود. کاهش وزن باعث می شود وزن کمتر باشد و ظرفیت موثر مدل را محدود کند و آن را به ویژگی های پایدار و قابل گسترش، نه به خاطر آوردن جزئیات تصادفی، تحت تاثیر قرار دهد.

$\lambda$هیپرامیتر  کنترل强度―نتیجه:

- ترانسفورماتور بالا از AdamW استفاده 0.01
- استفاده از 1e-4
- 严重 overfit 的模型使用 0.1

如课06 所讨论: کاهش وزن 和 L2 تنظیم در SGD 中等价,但在亚当中不等价.

### نرمال سازی دسته

در ابتدا در سطح کوچک با یکپارچه سازی آن، تولید هر لایه را به سطح بعدی منتقل می کند.

برای یک دسته از فعال سازی ها:

```math
\begin{aligned}
\mu &= \frac{1}{B} \sum_i x_i && \text{（批次均值）} \\
\sigma^2 &= \frac{1}{B} \sum_i (x_i - \mu)^2 && \text{（批次方差）} \\
\hat{x} &= \frac{x_i - \mu}{\sqrt{\sigma^2 + \epsilon}} && \text{（归一化）} \\
y &= \gamma \hat{x} + \beta && \text{（缩放和平移）}
\end{aligned}
```

گاما و بتا پارامتر های قابل یادگیری هستند، اجازه دهید شبکه در بهترین شرایط ممکن است این نرمال سازی را رد کند. بدون آنها، شما مجبور خواهید شد که هر لایه از خروجی به صفر متوسط، واحد فواد تبدیل شود، و این لزوما چیزی نیست که شبکه می خواهد.

**Training vs inference split:**در دوران آموزش$\mu$و$\sigma$از زمان استفاده از بازی های کوچک قبلی، میانگین های عملیاتی در طول تمرین شما را محاسبه می کند.

BatchNorm چرا موثر است هنوز بحث وجود دارد. مقالۀ اصلی ادعا می کند که "تبدیل کوویریات داخلی" را کاهش می دهد. با بروز اولیه لایه ها، توزیع ورودی لایه ها تغییر می کند.

BatchNorm دارای یک محدودیت اساسی است: این بستگی به آمار دسته دارد. وقتی اندازه دسته 为 1 时, متوسط ارزش و تفاوت بدون معنی. وقتی دسته بسیار کوچک است, حجم حجم سر و صدا بسیار زیاد است, عملکرد را آسیب می رساند.

### عادی سازی لایه

در خصوصیت و اندازه یکپارچه سازی، نه در دسته بندی و اندازه یکپارچه سازی. برای نمونه های فردی:

```math
\begin{aligned}
\mu &= \frac{1}{D} \sum_j x_j && \text{（特征均值）} \\
\sigma^2 &= \frac{1}{D} \sum_j (x_j - \mu)^2 && \text{（特征方差）} \\
\hat{x} &= \frac{x_j - \mu}{\sqrt{\sigma^2 + \epsilon}} \\
y &= \gamma \hat{x} + \beta
\end{aligned}
```

$D$این دلیل است که تراکنش کننده با استفاده از LayerNorm و نه BatchNorm، طول مجموعه را می توان تغییر داد، اندازه دسته ها اغلب بسیار کوچک است، حتی در زمان تولید به ۱، و محاسبه بین تمرین و استدلال کاملا یکسان است.

LayerNorm در میان ترانسفورمتر خواهد شد در هر بلوک خود توجه و هر بلوک تغذیه جلو  بعد از آن (Post-LN) ، یا در حال استفاده در آنها قبل از آن (Pre-LN، آموزش زمان بیشتر ثابت)

### RMSNorm

                                                                                                                                                                                                                                                              

```math
\begin{aligned}
\text{rms} &= \sqrt{\frac{1}{D} \sum_j x_j^2} \\
y &= \gamma \cdot \frac{x}{\text{rms}}
\end{aligned}
```

در این موارد، هیچ مقدار متوسط محاسبه شده، هیچ مقدار بتا وجود ندارد. نتیجه مشاهده این است:

LLaMA、LLaMA 2、LLaMA 3、Mistral و اکثر LLM های مدرن با استفاده از RMSNorm به جای LayerNorm٬ در مقیاس میلیاردها پارامتر و تریلیون توکن، این 10% از صرفه جویی بسیار قابل توجه است.

### مقایسه عادی سازی

```mermaid
graph TD
    subgraph "Batch Normalization"
        BN_D["按 BATCH 归一化<br/>针对每个特征"]
        BN_S["Batch: [x1, x2, x3, x4]<br/>Feature 1: 归一化 [x1f1, x2f1, x3f1, x4f1]"]
        BN_P["需要 batch > 32<br/>train vs eval 不同<br/>用于 CNNs"]
    end
    subgraph "Layer Normalization"
        LN_D["按 FEATURES 归一化<br/>针对每个样本"]
        LN_S["Sample x1: 归一化 [f1, f2, f3, f4]"]
        LN_P["与 batch 无关<br/>train vs eval 相同<br/>用于 Transformers"]
    end
    subgraph "RMS Normalization"
        RN_D["类似 LayerNorm<br/>但跳过均值减法"]
        RN_S["只除以 RMS<br/>不居中"]
        RN_P["比 LayerNorm 快 10%<br/>accuracy 相同<br/>用于 LLaMA、Mistral"]
    end
```

###  به عنوان تنظیم اطلاعات افزایش داده

این تغییر مدل نیست، بلکه تغییر داده است. در هنگام حفظ برچسب ها تغییر تمرین وارد کنید:

- تصاویر: محصول تصادفی، فلپ، چرخش، رنگ عصبانی، قطع
- متن: جایگزینی مترادف، ترجمه مجدد، حذف تصادفی
- صدا: زمان کشش، تغییر سرعت، اضافه شدن صدا

效果与规律化相似: این مقدار مقدار قابل توجهی از مجموعه تمرین را افزایش می دهد، که باعث می شود مدل به یاد گرفتن نمونه های خاص دشوارتر شود.  یک نفر فقط هر تصویر را در شکل اولیه می بیند و یک بار می تواند آن را به یاد داشته باشد.  یک نفر هر تصویر را می بیند.

### توقف زودرس

آخرین ساده ترین تنظیم کننده: وقتی اعتبارسنجی از دست می رود شروع به افزایش می شود وقتی تمرین را متوقف می کند. در عمل، شما در هر دوره با اعتبارسنجی از دست می دهید، بهترین مدل را حفظ کنید و تمرین را ادامه دهید.

### چه زمانی باید چه کاری را انجام دهیم

```mermaid
flowchart TD
    Gap{"Train-test<br/>accuracy gap?"} -->|"> 10%"| Heavy["Heavy regularization"]
    Gap -->|"5-10%"| Medium["Moderate regularization"]
    Gap -->|"< 5%"| Light["Light regularization"]

    Heavy --> D5["Dropout p=0.3-0.5"]
    Heavy --> WD2["Weight decay 0.01-0.1"]
    Heavy --> Aug["Aggressive data augmentation"]
    Heavy --> ES["Early stopping"]

    Medium --> D3["Dropout p=0.1-0.2"]
    Medium --> WD1["Weight decay 0.001-0.01"]
    Medium --> Norm["BatchNorm or LayerNorm"]

    Light --> D1["Dropout p=0.05-0.1"]
    Light --> WD0["Weight decay 1e-4"]
```


```figure
l2-regularization
```

## ساختش
### 步骤 1: ترک (مود قطار و Eval)

```python
import random
import math


class Dropout:
    def __init__(self, p=0.5):
        self.p = p
        self.training = True
        self.mask = None

    def forward(self, x):
        if not self.training:
            return list(x)
        self.mask = []
        output = []
        for val in x:
            if random.random() < self.p:
                self.mask.append(0)
                output.append(0.0)
            else:
                self.mask.append(1)
                output.append(val / (1 - self.p))
        return output

    def backward(self, grad_output):
        grads = []
        for g, m in zip(grad_output, self.mask):
            if m == 0:
                grads.append(0.0)
            else:
                grads.append(g / (1 - self.p))
        return grads
```

### 步骤 2: کاهش وزن L2

```python
def l2_regularization(weights, lambda_reg):
    penalty = 0.0
    for w in weights:
        penalty += w * w
    return lambda_reg * 0.5 * penalty

def l2_gradient(weights, lambda_reg):
    return [lambda_reg * w for w in weights]
```

### 步骤 3: عادی سازی دسته

```python
class BatchNorm:
    def __init__(self, num_features, momentum=0.1, eps=1e-5):
        self.gamma = [1.0] * num_features
        self.beta = [0.0] * num_features
        self.eps = eps
        self.momentum = momentum
        self.running_mean = [0.0] * num_features
        self.running_var = [1.0] * num_features
        self.training = True
        self.num_features = num_features

    def forward(self, batch):
        batch_size = len(batch)
        if self.training:
            mean = [0.0] * self.num_features
            for sample in batch:
                for j in range(self.num_features):
                    mean[j] += sample[j]
            mean = [m / batch_size for m in mean]

            var = [0.0] * self.num_features
            for sample in batch:
                for j in range(self.num_features):
                    var[j] += (sample[j] - mean[j]) ** 2
            var = [v / batch_size for v in var]

            for j in range(self.num_features):
                self.running_mean[j] = (1 - self.momentum) * self.running_mean[j] + self.momentum * mean[j]
                self.running_var[j] = (1 - self.momentum) * self.running_var[j] + self.momentum * var[j]
        else:
            mean = list(self.running_mean)
            var = list(self.running_var)

        self.x_hat = []
        output = []
        for sample in batch:
            normalized = []
            out_sample = []
            for j in range(self.num_features):
                x_h = (sample[j] - mean[j]) / math.sqrt(var[j] + self.eps)
                normalized.append(x_h)
                out_sample.append(self.gamma[j] * x_h + self.beta[j])
            self.x_hat.append(normalized)
            output.append(out_sample)
        return output
```

### 步骤 4: عادی سازی لایه

```python
class LayerNorm:
    def __init__(self, num_features, eps=1e-5):
        self.gamma = [1.0] * num_features
        self.beta = [0.0] * num_features
        self.eps = eps
        self.num_features = num_features

    def forward(self, x):
        mean = sum(x) / len(x)
        var = sum((xi - mean) ** 2 for xi in x) / len(x)

        self.x_hat = []
        output = []
        for j in range(self.num_features):
            x_h = (x[j] - mean) / math.sqrt(var + self.eps)
            self.x_hat.append(x_h)
            output.append(self.gamma[j] * x_h + self.beta[j])
        return output
```

### 步骤 5: RMSNorm

```python
class RMSNorm:
    def __init__(self, num_features, eps=1e-6):
        self.gamma = [1.0] * num_features
        self.eps = eps
        self.num_features = num_features

    def forward(self, x):
        rms = math.sqrt(sum(xi * xi for xi in x) / len(x) + self.eps)
        output = []
        for j in range(self.num_features):
            output.append(self.gamma[j] * x[j] / rms)
        return output
```

### مرحله 6: آموزش با و بدون تنظیم

```python
def sigmoid(x):
    x = max(-500, min(500, x))
    return 1.0 / (1.0 + math.exp(-x))


def make_circle_data(n=200, seed=42):
    random.seed(seed)
    data = []
    for _ in range(n):
        x = random.uniform(-2, 2)
        y = random.uniform(-2, 2)
        label = 1.0 if x * x + y * y < 1.5 else 0.0
        data.append(([x, y], label))
    return data


class RegularizedNetwork:
    def __init__(self, hidden_size=16, lr=0.05, dropout_p=0.0, weight_decay=0.0):
        random.seed(0)
        self.hidden_size = hidden_size
        self.lr = lr
        self.dropout_p = dropout_p
        self.weight_decay = weight_decay
        self.dropout = Dropout(p=dropout_p) if dropout_p > 0 else None

        self.w1 = [[random.gauss(0, 0.5) for _ in range(2)] for _ in range(hidden_size)]
        self.b1 = [0.0] * hidden_size
        self.w2 = [random.gauss(0, 0.5) for _ in range(hidden_size)]
        self.b2 = 0.0

    def forward(self, x, training=True):
        self.x = x
        self.z1 = []
        self.h = []
        for i in range(self.hidden_size):
            z = self.w1[i][0] * x[0] + self.w1[i][1] * x[1] + self.b1[i]
            self.z1.append(z)
            self.h.append(max(0.0, z))

        if self.dropout and training:
            self.dropout.training = True
            self.h = self.dropout.forward(self.h)
        elif self.dropout:
            self.dropout.training = False
            self.h = self.dropout.forward(self.h)

        self.z2 = sum(self.w2[i] * self.h[i] for i in range(self.hidden_size)) + self.b2
        self.out = sigmoid(self.z2)
        return self.out

    def backward(self, target):
        eps = 1e-15
        p = max(eps, min(1 - eps, self.out))
        d_loss = -(target / p) + (1 - target) / (1 - p)
        d_sigmoid = self.out * (1 - self.out)
        d_out = d_loss * d_sigmoid

        for i in range(self.hidden_size):
            d_relu = 1.0 if self.z1[i] > 0 else 0.0
            d_h = d_out * self.w2[i] * d_relu
            self.w2[i] -= self.lr * (d_out * self.h[i] + self.weight_decay * self.w2[i])
            for j in range(2):
                self.w1[i][j] -= self.lr * (d_h * self.x[j] + self.weight_decay * self.w1[i][j])
            self.b1[i] -= self.lr * d_h
        self.b2 -= self.lr * d_out

    def evaluate(self, data):
        correct = 0
        total_loss = 0.0
        for x, y in data:
            pred = self.forward(x, training=False)
            eps = 1e-15
            p = max(eps, min(1 - eps, pred))
            total_loss += -(y * math.log(p) + (1 - y) * math.log(1 - p))
            if (pred >= 0.5) == (y >= 0.5):
                correct += 1
        return total_loss / len(data), correct / len(data) * 100

    def train_model(self, train_data, test_data, epochs=300):
        history = []
        for epoch in range(epochs):
            total_loss = 0.0
            correct = 0
            for x, y in train_data:
                pred = self.forward(x, training=True)
                self.backward(y)
                eps = 1e-15
                p = max(eps, min(1 - eps, pred))
                total_loss += -(y * math.log(p) + (1 - y) * math.log(1 - p))
                if (pred >= 0.5) == (y >= 0.5):
                    correct += 1
            train_loss = total_loss / len(train_data)
            train_acc = correct / len(train_data) * 100
            test_loss, test_acc = self.evaluate(test_data)
            history.append((train_loss, train_acc, test_loss, test_acc))
            if epoch % 75 == 0 or epoch == epochs - 1:
                gap = train_acc - test_acc
                print(f"    Epoch {epoch:3d}: train_acc={train_acc:.1f}%, test_acc={test_acc:.1f}%, gap={gap:.1f}%")
        return history
```

## استفاده کن
PyTorch به شکل قالب ارائه تمام عادی سازی و تنظیم:

```python
import torch
import torch.nn as nn

model = nn.Sequential(
    nn.Linear(784, 256),
    nn.BatchNorm1d(256),
    nn.ReLU(),
    nn.Dropout(0.3),
    nn.Linear(256, 128),
    nn.BatchNorm1d(128),
    nn.ReLU(),
    nn.Dropout(0.3),
    nn.Linear(128, 10),
)

model.train()
out_train = model(torch.randn(32, 784))

model.eval()
out_test = model(torch.randn(1, 784))
```

`model.train()`-`model.eval()`切换非常关键──它会开/关闭 dropout,并告诉BatchNorm استفاده از آمار دسته بندی و همچنین اجرا آمار──推理前忘记调用 `model.eval()`یکی از رایج ترین اشکال در یادگیری عمیق است. دقت آزمون شما به طور مداوم تغییر می کند، زیرا کاهش در حالت فعال است، در حالی که BatchNorm هنوز از آمار دسته بندی استفاده می کند.

对于Transformer,模式不同:

```python
class TransformerBlock(nn.Module):
    def __init__(self, d_model=512, nhead=8, dropout=0.1):
        super().__init__()
        self.attention = nn.MultiheadAttention(d_model, nhead, dropout=dropout)
        self.norm1 = nn.LayerNorm(d_model)
        self.ff = nn.Sequential(
            nn.Linear(d_model, d_model * 4),
            nn.GELU(),
            nn.Linear(d_model * 4, d_model),
            nn.Dropout(dropout),
        )
        self.norm2 = nn.LayerNorm(d_model)
        self.dropout = nn.Dropout(dropout)

    def forward(self, x):
        attended, _ = self.attention(x, x, x)
        x = self.norm1(x + self.dropout(attended))
        x = self.norm2(x + self.ff(x))
        return x
```

LayerNorm، نه BatchNorm.

## تحویلش بده
本课会产出:
- `outputs/prompt-regularization-advisor.md`-- یک سریع، برای تشخیص بیش از حد مناسب و پیشنهاد استراتژی های منظم درست

## تمرین
1. برای 2D داده ها برای دستیابی به سقوط فضایی: نه رها کردن یک مغز واحد، بلکه رها کردن کل کانال های ویژگی. از طریق ادامه ویژگی ها و مجموعه های دید کانال ها،并 رها کردن کل مجموعه برای شبیه سازی این نقطه. در مجموعه داده های دایره در زیر سایز 32، فاصله آزمون قطار با استاندارد سقوط را مقایسه می کند.

2. به عنوان درس 05 در مورد نرم کردن برچسب ها با ترک درآمدی در این کلاس استفاده کنید. استفاده از چهار تمرین تنظیم: دوتا بدون نیاز، فقط ترک، فقط نرم کردن برچسب ها، دوتا با استفاده از. اندازه گیری هر گونه تنظیمات در نهایت فاصله دقت آزمون قطار.

3. در شبکه دایره ی داده های خود، در لایه پنهان و فعال کردن بین یک لایه BatchNorm اضافه کنید. در نرخ یادگیری 0.01、0.05 و 0.1،分别使用和不使用 BatchNorm 训练――BatchNorm باید در شبکه وانیل 发散的较高学习率 下实现稳定训练――

4. 实现 توقف زودرس: هر دوره 跟踪 آزمون از دست دادن، حفظ بهترین وزن، اگر آزمون از دست دادن 连续 20 دوره 没有改善则停止――运行规律化网络 1000 دوره――报告哪个时代 拥有最佳测试精度,以及你节省了多少时代的计算――

5. در یک شبکه چهار لایه (((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Overfitting | "模型记住了数据" | 当模型的训练表现显著高于测试表现时，表示它学到了噪声而不是信号 |
| Regularization | "防止 overfitting" | 任何约束模型复杂度以改善泛化的技术：dropout、weight decay、normalization、augmentation |
| Dropout | "随机删除神经元" | 训练期间以概率 $p$ 将随机神经元置零，迫使模型学习冗余表示；等价于训练一个 ensemble |
| Weight decay | "L2 penalty" | 每一步通过减去 $\lambda w$ 将所有权重向零收缩；通过权重大小惩罚复杂度 |
| Batch normalization | "按 batch 归一化" | 训练期间使用 batch statistics、推理期间使用 running averages，在 batch 维度上对层输出进行归一化 |
| Layer normalization | "按样本归一化" | 在每个样本内部跨特征归一化；与 batch 无关，用于 batch size 可变的 Transformer |
| RMSNorm | "没有均值的 LayerNorm" | Root mean square normalization；从 LayerNorm 中去掉均值减法，以相同 accuracy 获得 10% 加速 |
| Early stopping | "在 overfit 前停止" | 当 validation loss 不再改善时停止训练；最简单的 regularizer，通常与其他方法一起使用 |
| Data augmentation | "用更少数据生成更多数据" | 变换训练输入（flip、crop、noise）以增加有效数据集大小，并迫使模型学习不变性 |
| Generalization gap | "Train-test split" | 训练表现与测试表现之间的差异；regularization 的目标是最小化这个 gap |

## 延伸阅读
- سریواستافا و همکارانش، "دروپوت: یک راه ساده برای جلوگیری از شبکه های عصبی از بیش از حد مناسب" (2014) -- 原始 dropout 论文,包含 ensemble 解释和大量实验
- Ioffe & Szegedy، "نورمال سازی دسته: تسریع آموزش شبکه عمیق با کاهش تغییر تغییر داخلی" (2015) --  معرفی BatchNorm  و روند آموزش آن، یکی از مورد ذکر ترین مقالات یادگیری عمیق است
- ژانگ و سنریچ، "نورمال سازی لایه مربع ریشه" (2019) -- نشان می دهد RMSNorm 能以更少计算匹配 LayerNorm دقت؛ توسط LLaMA 和 Mistral 采用
- ژانگ و همکارانش، "فهام یادگیری عمیق نیاز به بازبینی عمومی سازی دارد" (2017) -- 里程碑论文,展示 عصبی شبکه می تواند به یاد ماند随时标签, تحدیک سنتی دیدگاه عمومی سازی
