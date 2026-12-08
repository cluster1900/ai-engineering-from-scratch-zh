# بهینه سازی کننده ها

> گرادینت نزول به شما می گوید که باید به کدام سمت حرکت کنید. این هیچ گونه توضیح نمی دهد که باید به چه اندازه حرکت کنید.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Lesson 03.05 (Loss Functions)
**Time:** ~75 minutes

## هدف یادگیری

- با استفاده از پایتون از صفر به دنبال کردن SGD ٬ همراه با حرکت SGD ٬ آدم و آدم و آدم و بهینه سازی کننده ها
- توضیح اصلاح تعصب آدم  چگونه تعویض آموزش مراحل اولیه در مرحله صفر آغاز زمان تخمین
- نشان دادن چرا آدم با تنظیم L2 در همان ماموریت، توانایی عمومی سازی بهتری دارد
- برای ترانسفورماتورها، CNN ها، GAN ها و تنظیمات دقیق  انتخاب مناسب بهینه سازی و متغیر هایپرماتری

## 问题

شما قبلاً درجه بندی را محاسبه کرده اید. می دانید که ۴٫۷۲۱ وزن باید به طور متوسط 0.003 کاهش یابد تا کاهش خسارت را کاهش دهد. اما یکم 0.003 چیست؟ با چه شکلی کاهش می یابد؟ آیا مرحله اول و مرحله ی ۱۰۰۰ باید مقدار مشابهی را حرکت دهند؟

وانیلا گرادینت در هر مرحله به هر پارامتر  استفاده از همان نرخ یادگیری:$w = w - \text{lr} \cdot \text{gradient}$ این سه مشکل را ایجاد می کند، اجازه دهید آموزش شبکه عصبی در عمل بسیار دردناک شود

اولین، تندبند. منظر از دست دادن  خیلی کم شبیه یک ظرف صاف است. آن را بیشتر شبیه یک خط و طولانی و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و تنگ و است.

دوم، برای تمام پارامترها استفاده از همان نرخ یادگیری اشتباه است. برخی از وزنها نیاز به تجدید عمده دارند. آنها نیز در مرحله اولیه ی کم مناسب هستند.

سوم، نقاط سدرل. در فضای بالا، منظره از دست دادن وجود دارد یک بخش بزرگ از منطقه های صاف، که در آن Gradient نزدیک به صفر. SGD وانیل با سرعت Gradient به سرعت این مناطق را بالا می برد. این سرعت در واقع نزدیک به صفر است. مدل به نظر می رسد که در یک منطقه صاف است.

آدم  حل این سه مشکل. برای هر پارامتر  حفظ دو متوسط اجرا - gradient متوسط (حرک، پردازش振荡) و gradient متوسط مربع (درست سازگاری، پردازش اندازه های مختلف) ٬ دوباره با استفاده از چند مرحله پیش از اصلاح تحسینی، ارائه می دهد یک استفاده از فرضی هایپرماترها در حال پردازش 80% ٬ یک بهینه سازی ساده برای مشکلات.

## 概念

### کاهش درجه ای استوکاستیک (SGD)

最简单的优化器――在微批上计算 渐变,并朝相反方向前进一步――

```math
w = w - \text{lr} \cdot \text{gradient}
```

stochastic نشان می دهد که شما از داده های هر زمان استفاده می کنید تا از درجه بندی استفاده کنید، نه از مجموعه داده های کامل.

نرخ یادگیری منحصر به فرد است. بسیار بالا: از دست دادن انتشار. بسیار پایین: تمرین می تواند زمان زیادی را صرف کند. بهترین ارزش بستگی به معماری، داده ها، اندازه دسته و همچنین مراحل فعلی آموزش دارد.

### حرکت

از نوع کوههای کوچک استفاده می شود، اما درست است. شما فقط به درجه ی پیش رو نمی روید، بلکه به سرعت خود را حفظ می کنید تا درجه ی گذشته را جمع کنید.

```math
\begin{aligned}
m_t &= \beta \, m_{t-1} + \text{gradient} \\
w &= w - \text{lr} \cdot m_t
\end{aligned}
```

Beta (معمولا 0.9) کنترل نگه داشتن اطلاعات تاریخی$\beta = 0.9$时,momentum 大致= متوسط 10 درجه اخیر$1 / (1 - 0.9) = 10$)

چرا این می تواند تذبذب را اصلاح کند: به سمت یک جهت گرادینس ها جمع می شوند. جهت های تکراری و تکراری گرادینس ها با یکدیگر مقابله می کنند. در این خط تنگ و تنگ در دره، هر قدم تغییر و کاهش می یابد.

واقعاً: در شرایط بسیار بد، به صورت انحصاری از SGD استفاده کنید ممکن است نیاز به 10،000 قدم داشته باشید.$\beta = 0.9$) در یک مشکل معمولا نیاز به 3000 تا 5000 قدم دارد.

### RMSProp

اولین راهکار واقعی موثر در هر پارامتر نرخ یادگیری سازگار ◊ توسط Hinton 在 Coursera 课程中提出 شده است

```math
\begin{aligned}
s_t &= \beta \, s_{t-1} + (1 - \beta) \cdot \text{gradient}^2 \\
w &= w - \text{lr} \cdot \frac{\text{gradient}}{\sqrt{s_t} + \epsilon}
\end{aligned}
```

$s_t$دنبال کنید متوسط اجرا گرادیانت مربع. ادامه داشتن پارامترهای گرادیانت بزرگتر با یک عدد بزرگتر (معدل یادگیری موثر کوچکتر) می شود.

این تمام پارامترها را با استفاده از همان نرخ یادگیری حل کرد. یکی از آنها به شدت به سرعت به وزن می رسد. یکی فقط به وزن بسیار کوچک می رسد.

Epsilon (معمولاً به عنوان 1e-8) در یک پارامتر  تا به حال به روز نشده است تا از حذف به صفر جلوگیری شود.

### آدم: پمپنتم + RMSProp

آدم دو نوع فکر را با هم ترکیب کرد. برای هر پارامتر دو متوسط متحرک نمایی را حفظ کرد:

```math
\begin{aligned}
m_t &= \beta_1 m_{t-1} + (1 - \beta_1) \cdot \text{gradient} && \text{（一阶矩：均值）} \\
v_t &= \beta_2 v_{t-1} + (1 - \beta_2) \cdot \text{gradient}^2 && \text{（二阶矩：方差）}
\end{aligned}
```

**Bias correction**در مرحله اول،$m_1 = (1 - \beta_1) \cdot \text{gradient}$✿ حالا$\beta_1 = 0.9$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .$0.1 \cdot \text{gradient}$-- 小了十倍── moving average 还没有预热── تعصب اصلاح 会进行补偿:

```math
\begin{aligned}
\hat{m} &= \frac{m_t}{1 - \beta_1^t} \\
\hat{v} &= \frac{v_t}{1 - \beta_2^t}
\end{aligned}
```

第1 步且$\beta_1 = 0.9$时:$\hat{m} = m_1 / (1 - 0.9) = m_1 / 0.1 =$实际 Gradient──第 100 步时:$(1 - 0.9^{100})$≈=1.0، بنابراین اصلاح ≈ ناپدید می شود. ≈=10 قدم به بعد، اصلاح تعصبی برای مرحله اول بسیار مهم است.

更新公式:

```math
w = w - \text{lr} \cdot \frac{\hat{m}}{\sqrt{\hat{v}} + \epsilon}
```

آدم 默认值:$\text{lr} = 0.001$،$\beta_1 = 0.9$،$\beta_2 = 0.999$،$\epsilon = 10^{-8}$                                                                                                                                                                                                                                                              $\beta_2$✿ تقریباً همیشه تغییر نمی کنه$\beta_1$یا$\epsilon$

### آدم و: 正确处理 کاهش وزن

L2 تنظیم 会向损失 中添加 $\lambda w^2$◊ در SGD وانیل، این برابر به کاهش وزن است$\lambda w$در آدم، این رابطه با قیمت ها غیرفعال خواهد شد.

洞见的洛什基洛夫 و هاتر: وقتی L2 را به خسارت اضافه کنید، سپس اجازه دهید آدم 处理 درجه بندی 时,عدد یادگیری سازنده نیز کاهش می یابد اصطلاح تنظیمات.

آدمW 通过 Adam Update  بعد از اینکه مستقیم به وزن  اعمال کاهش وزن برای اصلاح این مشکل:

```math
w = w - \text{lr} \cdot \frac{\hat{m}}{\sqrt{\hat{v}} + \epsilon} - \text{lr} \cdot \lambda w
```

اصطلاح کاهش وزن$\text{lr} \cdot \lambda w$) توسط عامل سازگاری آدم کاهش نمی یابد. هر پارامتر به همان نسبت کاهش می یابد.

این به نظر می رسد مانند یک جزئیۀ کوچک. نمی رسد. آدم و در تقریبا تمام وظایف خود را در مقایسه با آدم + L2 تنظیم سازی دریافت به یک راه حل بهتر. این است که در PyTorch مورد استفاده برای آموزش ترانسفارمرها, انتشار مدل ها و اکثر معماری های مدرن است.

### نرخ یادگیری: مهمترین هائپر پارامتر

```mermaid
graph TD
    LR["Learning Rate"] --> TooHigh["Too high (lr > 0.01)"]
    LR --> JustRight["Just right"]
    LR --> TooLow["Too low (lr < 0.00001)"]

    TooHigh --> Diverge["Loss explodes<br/>NaN weights<br/>Training crashes"]
    JustRight --> Converge["Loss decreases steadily<br/>Reaches good minimum<br/>Generalizes well"]
    TooLow --> Stall["Loss decreases slowly<br/>Gets stuck in suboptimal minimum<br/>Wastes compute"]

    JustRight --> Schedule["Usually needs scheduling"]
    Schedule --> Warmup["Warmup: ramp from 0 to max<br/>First 1-10% of training"]
    Schedule --> Decay["Decay: reduce over time<br/>Cosine or linear"]
```

اگر فقط یک پارامتر را تنظیم کنید، آن را تنظیم کنید نرخ یادگیری. نرخ یادگیری 10 برابر تغییر می کند، تصمیم گیری بیشتر از هر معماری که می کنید مهم است.

- SGD: lr = 0.01 تا 0.1
- آدم/آدمW: lr = 1e-4 تا 3e-4
- مدل های پیش از آموزش: lr = 1e-5 تا 5e-5
- ارتفاع نرخ یادگیری: در مراحل 1-10%

### بهینه سازی نسبت به

```mermaid
flowchart LR
    subgraph "Optimization Path"
        SGD_P["SGD<br/>Oscillates across valley<br/>Slow but finds flat minima"]
        Mom_P["SGD + Momentum<br/>Smoother path<br/>3x faster than SGD"]
        Adam_P["Adam<br/>Adapts per-parameter<br/>Fast convergence"]
        AdamW_P["AdamW<br/>Adam + proper decay<br/>Best generalization"]
    end
    SGD_P --> Mom_P --> Adam_P --> AdamW_P
```

### هر نوع بهینه سازی چی وقت برنده شدن

```mermaid
flowchart TD
    Task["What are you training?"] --> Type{"Model type?"}

    Type -->|"Transformer / LLM"| AdamW["AdamW<br/>lr=1e-4, wd=0.01-0.1"]
    Type -->|"CNN / ResNet"| SGD_M["SGD + Momentum<br/>lr=0.1, momentum=0.9"]
    Type -->|"GAN"| Adam2["Adam<br/>lr=2e-4, beta1=0.5"]
    Type -->|"Fine-tuning"| AdamW2["AdamW<br/>lr=2e-5, wd=0.01"]
    Type -->|"Don't know yet"| Default["Start with AdamW<br/>lr=3e-4, wd=0.01"]
```


```figure
optimizer-trajectory
```

## ساختش

### 步骤 1: SGD وانیل

```python
class SGD:
    def __init__(self, lr=0.01):
        self.lr = lr

    def step(self, params, grads):
        for i in range(len(params)):
            params[i] -= self.lr * grads[i]
```

### مرحله 2: 带 Momentum 

```python
class SGDMomentum:
    def __init__(self, lr=0.01, beta=0.9):
        self.lr = lr
        self.beta = beta
        self.velocities = None

    def step(self, params, grads):
        if self.velocities is None:
            self.velocities = [0.0] * len(params)
        for i in range(len(params)):
            self.velocities[i] = self.beta * self.velocities[i] + grads[i]
            params[i] -= self.lr * self.velocities[i]
```

### مرحله سوم: آدم

```python
import math

class Adam:
    def __init__(self, lr=0.001, beta1=0.9, beta2=0.999, epsilon=1e-8):
        self.lr = lr
        self.beta1 = beta1
        self.beta2 = beta2
        self.epsilon = epsilon
        self.m = None
        self.v = None
        self.t = 0

    def step(self, params, grads):
        if self.m is None:
            self.m = [0.0] * len(params)
            self.v = [0.0] * len(params)

        self.t += 1

        for i in range(len(params)):
            self.m[i] = self.beta1 * self.m[i] + (1 - self.beta1) * grads[i]
            self.v[i] = self.beta2 * self.v[i] + (1 - self.beta2) * grads[i] ** 2

            m_hat = self.m[i] / (1 - self.beta1 ** self.t)
            v_hat = self.v[i] / (1 - self.beta2 ** self.t)

            params[i] -= self.lr * m_hat / (math.sqrt(v_hat) + self.epsilon)
```

### مرحله 4: آدم

```python
class AdamW:
    def __init__(self, lr=0.001, beta1=0.9, beta2=0.999, epsilon=1e-8, weight_decay=0.01):
        self.lr = lr
        self.beta1 = beta1
        self.beta2 = beta2
        self.epsilon = epsilon
        self.weight_decay = weight_decay
        self.m = None
        self.v = None
        self.t = 0

    def step(self, params, grads):
        if self.m is None:
            self.m = [0.0] * len(params)
            self.v = [0.0] * len(params)

        self.t += 1

        for i in range(len(params)):
            self.m[i] = self.beta1 * self.m[i] + (1 - self.beta1) * grads[i]
            self.v[i] = self.beta2 * self.v[i] + (1 - self.beta2) * grads[i] ** 2

            m_hat = self.m[i] / (1 - self.beta1 ** self.t)
            v_hat = self.v[i] / (1 - self.beta2 ** self.t)

            params[i] -= self.lr * m_hat / (math.sqrt(v_hat) + self.epsilon)
            params[i] -= self.lr * self.weight_decay * params[i]
```

### مرحله 5: آموزش در مقابل

در کلاس 05، با استفاده از تمام چهار نوع بهینه سازی، یک شبکه دو طبقه را آموزش دهید.

```python
import random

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


class OptimizerTestNetwork:
    def __init__(self, optimizer, hidden_size=8):
        random.seed(0)
        self.hidden_size = hidden_size
        self.optimizer = optimizer

        self.w1 = [[random.gauss(0, 0.5) for _ in range(2)] for _ in range(hidden_size)]
        self.b1 = [0.0] * hidden_size
        self.w2 = [random.gauss(0, 0.5) for _ in range(hidden_size)]
        self.b2 = 0.0

    def get_params(self):
        params = []
        for row in self.w1:
            params.extend(row)
        params.extend(self.b1)
        params.extend(self.w2)
        params.append(self.b2)
        return params

    def set_params(self, params):
        idx = 0
        for i in range(self.hidden_size):
            for j in range(2):
                self.w1[i][j] = params[idx]
                idx += 1
        for i in range(self.hidden_size):
            self.b1[i] = params[idx]
            idx += 1
        for i in range(self.hidden_size):
            self.w2[i] = params[idx]
            idx += 1
        self.b2 = params[idx]

    def forward(self, x):
        self.x = x
        self.z1 = []
        self.h = []
        for i in range(self.hidden_size):
            z = self.w1[i][0] * x[0] + self.w1[i][1] * x[1] + self.b1[i]
            self.z1.append(z)
            self.h.append(max(0.0, z))

        self.z2 = sum(self.w2[i] * self.h[i] for i in range(self.hidden_size)) + self.b2
        self.out = sigmoid(self.z2)
        return self.out

    def compute_grads(self, target):
        eps = 1e-15
        p = max(eps, min(1 - eps, self.out))
        d_loss = -(target / p) + (1 - target) / (1 - p)
        d_sigmoid = self.out * (1 - self.out)
        d_out = d_loss * d_sigmoid

        grads = [0.0] * (self.hidden_size * 2 + self.hidden_size + self.hidden_size + 1)
        idx = 0
        for i in range(self.hidden_size):
            d_relu = 1.0 if self.z1[i] > 0 else 0.0
            d_h = d_out * self.w2[i] * d_relu
            grads[idx] = d_h * self.x[0]
            grads[idx + 1] = d_h * self.x[1]
            idx += 2

        for i in range(self.hidden_size):
            d_relu = 1.0 if self.z1[i] > 0 else 0.0
            grads[idx] = d_out * self.w2[i] * d_relu
            idx += 1

        for i in range(self.hidden_size):
            grads[idx] = d_out * self.h[i]
            idx += 1

        grads[idx] = d_out
        return grads

    def train(self, data, epochs=300):
        losses = []
        for epoch in range(epochs):
            total_loss = 0.0
            correct = 0
            for x, y in data:
                pred = self.forward(x)
                grads = self.compute_grads(y)
                params = self.get_params()
                self.optimizer.step(params, grads)
                self.set_params(params)

                eps = 1e-15
                p = max(eps, min(1 - eps, pred))
                total_loss += -(y * math.log(p) + (1 - y) * math.log(1 - p))
                if (pred >= 0.5) == (y >= 0.5):
                    correct += 1
            avg_loss = total_loss / len(data)
            accuracy = correct / len(data) * 100
            losses.append((avg_loss, accuracy))
            if epoch % 75 == 0 or epoch == epochs - 1:
                print(f"    Epoch {epoch:3d}: loss={avg_loss:.4f}, accuracy={accuracy:.1f}%")
        return losses
```

## استفاده کن

PyTorch Optimizers 会处理 پارامتر گروه بندی ٬ ترازیدن درجه بندی و برنامه ریزی نرخ یادگیری:

```python
import torch
import torch.optim as optim

model = torch.nn.Sequential(
    torch.nn.Linear(784, 256),
    torch.nn.ReLU(),
    torch.nn.Linear(256, 10),
)

optimizer = optim.AdamW(model.parameters(), lr=3e-4, weight_decay=0.01)

scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=100)

for epoch in range(100):
    optimizer.zero_grad()
    output = model(torch.randn(32, 784))
    loss = torch.nn.functional.cross_entropy(output, torch.randint(0, 10, (32,)))
    loss.backward()
    torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
    optimizer.step()
    scheduler.step()
```

模式始终是:zero_grad、forward、loss、backward、(clip)、step、(schedule)。记住这个顺序──弄错它──例如在优化器.step() 之前调用调度器.step()) 是细微 bug 的常见来源──

برای سی ان ان ها، بسیاری از تمرین کنندگان هنوز ترجیح می دهند از SGD با حرکت استفاده کنند (Lr=0.1،momentum=0.9،weight_decay=1e-4) ،并搭配 step یا cosine schedule。SGD می تواند حداقل های ساده تری پیدا کند، اما این معمولاً دارای قابلیت عمومی بهتر است。 برای ترانسفورماتورها و LLMs، AdamW با گرمایش + زوال cosine یک انتخاب عمومی است٬ مگر اینکه دلایل اندازه گیری داشته باشد، در غیر این صورت نباید با توافق در برابر مقاومت باشد。

## تحویلش بده

本课产 出:
- `outputs/prompt-optimizer-selector.md`-- یک برای استفاده برای معماری انتخاب درست بهینه سازی و سرعت یادگیری تصمیم گیری سریع

## تمرین

1. 实现 حرکت Nesterov, در میان شما در lookhead 位置$w - \text{lr} \cdot \beta v$) به جای موقعیت فعلی محاسبه درجه بندی. در مجموعه داده های دایره ای بالا آن را با وضعیت دریافت حرکت استاندارد مقایسه کنید.

2. 实现 یک برنامه گرمایش نرخ یادگیری: در مراحل 10٪ از تمرینات در مرحله 0 线性 ramp تا max_lr، سپس تجزیه کوسین تا 0 ⋅ مقایسه آدم + گرمایش با آدم بدون گرمایش٬ اندازه گیری در مجموعه داده های دایره بالا به 90٪ دقت نیاز به چند دوره٬

3. در طول تمرینات آدم، میزان یادگیری موثر هر پارامتر را دنبال کنید.$\text{lr} \cdot \hat{m} / (\sqrt{\hat{v}} + \epsilon)$◊ نقشه 10٬50 و بعد از 200 مرحله توزیع نرخ های موثر٬ تمام پارامترها با همان سرعت تازه می شوند؟

4. 实现 گریادینت کلیک کردن (→                                                                                                                                                                                                                                                          

5. در یک شبکه با وزن های بزرگ بالا مقایسه آدم و آدم و٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

## 关键术语

| Term | 人们通常怎么说 | 它实际意味着什么 |
|------|----------------|----------------------|
| Learning rate | “Step size” | Gradient update 上的标量乘数；训练中影响最大的单个 hyperparameter |
| SGD | “Basic gradient descent” | Stochastic Gradient Descent：通过减去 $\text{lr} \cdot \text{gradient}$ 来更新 weights，Gradient 在 mini-batch 上计算 |
| Momentum | “Rolling ball analogy” | 过去 Gradients 的 exponential moving average；削弱振荡，并加速一致方向 |
| RMSProp | “Adaptive learning rate” | 用近期 Gradients 的 running RMS 除以每个 parameter 的 Gradient；均衡 learning rates |
| Adam | “The default optimizer” | 将 momentum（first moment）和 RMSProp（second moment）结合起来，并对初始 steps 进行 bias correction |
| AdamW | “Adam done right” | 带 decoupled weight decay 的 Adam；直接对 weights 应用 regularization，而不是通过 Gradient |
| Bias correction | “Warmup for running averages” | 除以 $(1 - \beta^t)$，用于补偿 Adam 的 moment estimates 的零初始化 |
| Weight decay | “Shrink the weights” | 每一步减去 weight 值的一部分；一种惩罚大 weights 的 regularizer |
| Learning rate schedule | “Changing lr over time” | 在训练期间调整 learning rate 的函数；warmup + cosine decay 是现代默认方案 |
| Gradient clipping | “Capping the gradient norm” | 当 Gradient Vector 的 norm 超过阈值时对其进行缩放；防止 exploding gradient updates |

## 延伸阅读

- Kingma & Ba, Adam: یک روش برای بهینه سازی استوکاستیک (2014) -- 原始 آدم مقاله,包含融合分析 和偏差 اصلاح 推导
- لوشچیلوف و هاتر،  تنظیم کاهش وزن غیر مرتبط (2017)  ثابت کرد تنظیم L2 در آدم با کاهش وزن
- اسمیت،  نرخ یادگیری چرخه ای برای آموزش شبکه های عصبی (2017)  -- معرفی آزمون دامنه LR و برنامه های چرخه ای، کاهش نیاز به تنظیم نرخ یادگیری
- رودر،  یک بررسی کلی از الگوریتم های بهینه سازی درجه پایین  (2016) -- 关于所有优化器 变体的最佳单篇综述,比较清晰,直觉解释也明确
