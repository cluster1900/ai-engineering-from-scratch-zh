# 激活函数

> بدون غیر خطی، شبکه ی ۱۰۰ لایه ی شما فقط یک ضرب دقیق ماتریکس است.

**Type:** Build
**Languages:** Python
**Prerequisites:** Lesson 03.03 (Backpropagation)
**Time:** ~75 分钟

## هدف یادگیری

- از صفر تحقق sigmoid、tanh、ReLU、Leaky ReLU、GELU、Swish 和 softmax  و مشتق های آن
- 通过测量不同激活在10+ 层中的激活大小, تشخیص ناپدید شدن مشکل گرادینت
- 检测 ReLU شبکه در میان نورون های مرده،并 توضیح دهد چرا GELU می تواند از این حالت شکست جلوگیری کند
- برای تعیین معماری ((ترانسفارمر٬CNN٬RNN٬ پرت خروجی) انتخاب صحیح تابع فعال سازی

## 问题

دو تحول خطی را جمع کرده:$y = W_2(W_1 x + b_1) + b_2$❖ ازش استفاده کن:$y = W_2 W_1 x + W_2 b_1 + b_2$. فقط اينه$y = Ax + c$ یک تحول خطی واحد٬ هر چه چند لایه خطی را جمع کنید، نتیجه آن ها  به ضرب ماتریکس یک بار کوچک می شود٬٬ شبکه ۱۰۰ لایه شما با یک لایه ٬ دارای توانایی نمایش یکسان است٬٬٬

این یک شکاری تئوری نیست. به معنای شبکه خطی عمیق است. در واقع نمی توان XOR را یاد گرفت. نمی توان مجموعه داده های اسپرالی را تقسیم کرد. نمی توان چهره های افراد را تشخیص داد.

عملکردهای فعال سازی 打破线性── آنها از طریق تابع غیر خطی 扭曲 هر سطحی از خروجی، اجازه دهید شبکه 能够曲 تصمیم گیری مرزها、 نزدیک به هر عملکرد،并真正学习── اما اگر انتخاب اشتباه فعال سازی، گرادینت های شما خواهد ناپدید به صفر (در شبکه های عمیق sigmoid) 爆到无穷大 (با هیچ احتیاطی آغاز غیر محدود فعال سازی) ، یا نورون های شما خواهد بود دائمی مرگ ((با وجود بیشتر منفی تعصب ReLU) ─ انتخاب عملکرد فعال سازی به طور مستقیم تصمیم گیری شبکه شما در آیا می توانید یادگیری──

## 概念

### چرا غیر خطی ضروری است

ضرب ماتریکس 是可组合的──先用 ماتریکس $A$乘以 یک ویکتور، دوباره استفاده از ماتریکس $B$乘以结果,等价于直接乘以 $AB$ یعنی جمع شدن ده لایه خطی که در ریاضیات برابر با یک لایه خطی با ماتریکس بزرگ است تمام این پارامترها، تمام این عمق ها ضایع شده.

下面是证明―― یک لایه خطی 计算 $f(x) = Wx + b$✿ دوتا را هم جمع می کنند:

```math
\begin{aligned}
\text{第 1 层：} \quad h &= W_1 x + b_1 \\
\text{第 2 层：} \quad y &= W_2 h + b_2
\end{aligned}
```

代入:

```math
\begin{aligned}
y &= W_2 (W_1 x + b_1) + b_2 \\
y &= (W_2 W_1) x + (W_2 b_1 + b_2) \\
y &= A x + c
\end{aligned}
```

یک层――在层之间插入 غیر خطی فعال کردن$g()$:

```math
\begin{aligned}
h &= g(W_1 x + b_1) \\
y &= W_2 h + b_2
\end{aligned}
```

الان الان الان هم شکسته شده$W_2 g(W_1 x + b_1) + b_2$不能再简化为单线性转换――网络可表示非线性函数――每增加一层带激活的层,都会增加表示能力――

### سیگمائید

اولین عملکرد فعال کردن شبکه عصبی

```math
\text{sigmoid}(x) = \frac{1}{1 + e^{-x}}
```

输出范围:(0, 1)──平滑、可微، خواهد شد هر عدد واقعی به ارزش مشابه احتمال نقشه برداری شده است──

مشتق:

```math
\text{sigmoid}'(x) = \text{sigmoid}(x) \cdot (1 - \text{sigmoid}(x))
```

حداکثر ارزش این مشتق 0.25 است، در حال حاضر$x = 0$ در پراکندگی عقب، gradients 会逐层相乘──十层 sigmoid معنی gradient 最多会被 0.25 连续乘十次:

```math
0.25^{10} = 0.000000953674
```

این مشکل گرادینتی ناپدید می شود. در لایه های اولیه گرادینتی ها بسیار کوچک شده اند، وزن تقریباً تازه نمی شود. شبکه به نظر می رسد در یادگیری.

另一个问题:sigmoid 输出始终为正(0到 1), این بدان معنی است که وزن در گرادیان بالا 总是同号―― این باعث می شود که در روند نزول گرادیان شکل لرزه ای در جریان باشد.

### تَن

نسخه اصلی sigmoid

```math
\tanh(x) = \frac{e^x - e^{-x}}{e^x + e^{-x}}
```

输出范围: ((-1, 1)──以零为中心, 可以消除之字形问题──

مشتق:

```math
\tanh'(x) = 1 - \tanh(x)^2
```

بزرگترین مشتق در$x = 0$时为 1.0比sigmoid 好四倍――但消失梯度问题 仍然存在――对于很大的正输入或负输入,衍生会趋近零――十层仍然会压碎梯度,只是没有那么激烈――

### -بله .

واحد خطی اصلاح شده: نادر و هینتون در سال 2010 به یادگیری عمیق گسترش یافت. این تابع به خودی خود به فوکوشیما 1969 برمی گردد.

```math
\text{relu}(x) = \max(0, x)
```

输出范围:$[0, \infty)$◊ مشتق 非常简单:

```math
\text{relu}'(x) = \begin{cases} 1 & \text{当 } x > 0 \\ 0 & \text{当 } x \le 0 \end{cases}
```

برای ورود درست، هیچ گرادینتی ناپدید نمی شود. گرادینتی درست است که به طور مستقیم به گذشته منتقل می شود.

اما یک حالت شکست دارد: مشکل عصبی مرده. اگر ورودی وزن شده یک سلول عصبی همیشه منفی باشد، تولید آن همیشه صفر، درجه بندی همیشه صفر است، بنابراین هرگز به روز نخواهد شد.

### رلو

اعصاب مرده، ساده ترین راه ترمیم

```math
\text{leaky\_relu}(x) = \begin{cases} x & \text{当 } x > 0 \\ \alpha x & \text{当 } x \le 0 \end{cases}
```

در میان آنها$\alpha$یک عدد معمولی کوچک است که معمولاً 0.01 است. نصف منفی دارای منحنیتی کوچک به جای صفر است. بنابراین نورون های مرده هنوز هم می توانند سیگنال گرادینت را دریافت کنند و فرصتی برای بهبود داشته باشند.

### GELU:现代默认选择

واحد خطی خطی غوسین٬ توسط Hendrycks 和 Gimpel در سال 2016 ارائه شده٬٬ برت٬ GPT و همچنین اکثر ترانسفارمرهای مدرن٬ فعال سازی متذکر است٬

```math
\text{gelu}(x) = x \cdot \Phi(x)
```

در میان آنها$\Phi(x)$این یک تابع توزیع مشترک توزیع استاندارد است.

```math
\text{gelu}(x) \approx 0.5 \cdot x \cdot \left(1 + \tanh\left(\sqrt{2/\pi} \cdot (x + 0.044715 \cdot x^3)\right)\right)
```

GELU در حال سفت شدن است، اجازه می دهد تا مقدار منفی کمتری داشته باشد، و یک احتمال توضیح داده شده است: این در نظر گرفته از هر ورودی در توزیع گاوسی است که به احتمال زیاد به افزایش آن منجر می شود. این گیتینگ سفت در معماری ترانسفورمتر از ReLU بهتر است، زیرا جریان گرادینت بهتری را ارائه می دهد و به طور کامل از مشکل نورون های مرده جلوگیری می کند.

### سوئیس / سیلو

توسط رامچاندران و همکاران در سال 2017 از طریق جستجوی خودکار فعال سازی خود بند شده را کشف کنید.

```math
\text{swish}(x) = x \cdot \text{sigmoid}(x)
```

شکل سوئیس اینه$x \cdot \text{sigmoid}(x)$گوگل از طریق جستجوی خودکار در فضای فعالیت فعال سازی، یک شبکه عصبی را در طراحی بخشی از شبکه عصبی پیدا کرد.

GELU مانند GELU، آن را ساده سازی، غیر ساده سازی،并允许较小的负值──差异很微妙:Swish استفاده sigmoid 作为门,而 GELU استفاده Gaussian CDF── در عمل، عملکرد تقریبا یکسان──Swish استفاده EfficientNet 和 برخی از مدل های دید──GELU 则主导语言模型──

### نرم حداکثر: output فعال سازی

استفاده نمی شود برای لایه های پنهان٬ Softmax نمرات خام را به اشتراک می گذارد٬

```math
\text{softmax}(x_i) = \frac{e^{x_i}}{\sum_j e^{x_j}}
```

هر خروجی بین 0 تا 1 است. همه خروجی ها و 1 است. این باعث می شود که آن را به عنوان یک فعال سازی نهایی استاندارد طبقه بندی چند طبقه بندی تبدیل شود. بیشترین منطق احتمال بالا را به دست می آورد، اما با argmax متفاوت است، نرمmax قابل اعتماد است و اطلاعات نسبتا قابل اعتماد را حفظ می کند.

###  شکل نسبت

```mermaid
graph LR
    subgraph "Activation Functions"
        S["Sigmoid<br/>Range: (0,1)<br/>两端饱和"]
        T["Tanh<br/>Range: (-1,1)<br/>以零为中心"]
        R["ReLU<br/>Range: [0,inf)<br/>Dead neurons"]
        G["GELU<br/>Range: ~(-0.17,inf)<br/>平滑 gating"]
    end
    S -->|"Vanishing gradient"| Problem["Deep networks<br/>无法训练"]
    T -->|"程度较轻但<br/>仍会消失"| Problem
    R -->|"Gradient = 1<br/>当 x > 0"| Solution["Deep networks<br/>训练很快"]
    G -->|"处处平滑的 gradient"| Solution
```

### جریان درجه بندی نسبت به

```mermaid
graph TD
    Input["Input Signal"] --> L1["Layer 1"]
    L1 --> L5["Layer 5"]
    L5 --> L10["Layer 10"]
    L10 --> Output["Output"]

    subgraph "Layer 1 的 Gradient"
        SigGrad["Sigmoid: ~0.000001"]
        TanhGrad["Tanh: ~0.001"]
        ReluGrad["ReLU: ~1.0"]
        GeluGrad["GELU: ~0.8"]
    end
```

### چه وقت با چه نوع فعال سازی

```mermaid
flowchart TD
    Start["你在构建什么？"] --> Hidden{"Hidden layers<br/>还是 output？"}

    Hidden -->|"Hidden layers"| Arch{"Architecture?"}
    Hidden -->|"Output layer"| Task{"Task type?"}

    Arch -->|"Transformer / NLP"| GELU["使用 GELU"]
    Arch -->|"CNN / Vision"| ReLU["使用 ReLU 或 Swish"]
    Arch -->|"RNN / LSTM"| Tanh["使用 Tanh"]
    Arch -->|"Simple MLP"| ReLU2["使用 ReLU"]

    Task -->|"Binary classification"| Sigmoid["使用 Sigmoid"]
    Task -->|"Multi-class classification"| Softmax["使用 Softmax"]
    Task -->|"Regression"| Linear["使用 Linear（无 activation）"]
```

```figure
softmax-temperature
```

## 动手构建

### 步骤 1: تحقق تمام عملکردهای فعال سازی  و مشتقات آن

هر تابع یک شناور را دریافت و به یک شناور بازمی گردد. هر تابع مشتق، همان درج و بازگشت گرادیانت را دریافت می کند.

```python
import math

def sigmoid(x):
    x = max(-500, min(500, x))
    return 1.0 / (1.0 + math.exp(-x))

def sigmoid_derivative(x):
    s = sigmoid(x)
    return s * (1 - s)

def tanh_act(x):
    return math.tanh(x)

def tanh_derivative(x):
    t = math.tanh(x)
    return 1 - t * t

def relu(x):
    return max(0.0, x)

def relu_derivative(x):
    return 1.0 if x > 0 else 0.0

def leaky_relu(x, alpha=0.01):
    return x if x > 0 else alpha * x

def leaky_relu_derivative(x, alpha=0.01):
    return 1.0 if x > 0 else alpha

def gelu(x):
    return 0.5 * x * (1 + math.tanh(math.sqrt(2 / math.pi) * (x + 0.044715 * x ** 3)))

def gelu_derivative(x):
    phi = 0.5 * (1 + math.erf(x / math.sqrt(2)))
    pdf = math.exp(-0.5 * x * x) / math.sqrt(2 * math.pi)
    return phi + x * pdf

def swish(x):
    return x * sigmoid(x)

def swish_derivative(x):
    s = sigmoid(x)
    return s + x * s * (1 - s)

def softmax(xs):
    max_x = max(xs)
    exps = [math.exp(x - max_x) for x in xs]
    total = sum(exps)
    return [e / total for e in exps]
```

### مرحله 2: نمودار درجه در کجا مرگ

در 100 个间隔点 (از -5 تا 5) ، gradient محاسبه شده است. یک هیستogram متن چاپ کنید و gradient هر فعال سازی را در جایی که نزدیک به صفر است نشان دهید.

```python
def gradient_scan(name, derivative_fn, start=-5, end=5, n=100):
    step = (end - start) / n
    near_zero = 0
    healthy = 0
    for i in range(n):
        x = start + i * step
        g = derivative_fn(x)
        if abs(g) < 0.01:
            near_zero += 1
        else:
            healthy += 1
    pct_dead = near_zero / n * 100
    print(f"{name:15s}: {healthy:3d} healthy, {near_zero:3d} near-zero ({pct_dead:.0f}% dead zone)")

gradient_scan("Sigmoid", sigmoid_derivative)
gradient_scan("Tanh", tanh_derivative)
gradient_scan("ReLU", relu_derivative)
gradient_scan("Leaky ReLU", leaky_relu_derivative)
gradient_scan("GELU", gelu_derivative)
gradient_scan("Swish", swish_derivative)
```

### 步骤 3: ناپدید شدن درجه بندی 实验

استفاده از سیگمائید با ReLU، اجازه دهید یک سیگنال از طریق N 层 پیشروی-پاس باشد.

```python
import random

def vanishing_gradient_experiment(activation_fn, name, n_layers=10, n_inputs=5):
    random.seed(42)
    values = [random.gauss(0, 1) for _ in range(n_inputs)]

    print(f"\n{name} through {n_layers} layers:")
    for layer in range(n_layers):
        weights = [random.gauss(0, 1) for _ in range(n_inputs)]
        z = sum(w * v for w, v in zip(weights, values))
        activated = activation_fn(z)
        magnitude = abs(activated)
        bar = "#" * int(magnitude * 20)
        print(f"  Layer {layer+1:2d}: magnitude = {magnitude:.6f} {bar}")
        values = [activated] * n_inputs

vanishing_gradient_experiment(sigmoid, "Sigmoid")
vanishing_gradient_experiment(relu, "ReLU")
vanishing_gradient_experiment(gelu, "GELU")
```

### 步骤 4: نورون مرده 检测器

شبکه ای را ایجاد کنید، ورودی تصادفی وارد آن شود، تعداد سلول های عصبی از آن فعال نشده است.

```python
def dead_neuron_detector(n_inputs=5, hidden_size=20, n_samples=1000):
    random.seed(0)
    weights = [[random.gauss(0, 1) for _ in range(n_inputs)] for _ in range(hidden_size)]
    biases = [random.gauss(0, 1) for _ in range(hidden_size)]

    fire_counts = [0] * hidden_size

    for _ in range(n_samples):
        inputs = [random.gauss(0, 1) for _ in range(n_inputs)]
        for neuron_idx in range(hidden_size):
            z = sum(w * x for w, x in zip(weights[neuron_idx], inputs)) + biases[neuron_idx]
            if relu(z) > 0:
                fire_counts[neuron_idx] += 1

    dead = sum(1 for c in fire_counts if c == 0)
    rarely_fire = sum(1 for c in fire_counts if 0 < c < n_samples * 0.05)
    healthy = hidden_size - dead - rarely_fire

    print(f"\nDead Neuron Report ({hidden_size} neurons, {n_samples} samples):")
    print(f"  Dead (never fired):     {dead}")
    print(f"  Barely alive (<5%):     {rarely_fire}")
    print(f"  Healthy:                {healthy}")
    print(f"  Dead neuron rate:       {dead/hidden_size*100:.1f}%")

    for i, c in enumerate(fire_counts):
        status = "DEAD" if c == 0 else "WEAK" if c < n_samples * 0.05 else "OK"
        bar = "#" * (c * 40 // n_samples)
        print(f"  Neuron {i:2d}: {c:4d}/{n_samples} fires [{status:4s}] {bar}")

dead_neuron_detector()
```

### مرحله 5: آموزش در مقابل سیگمائید vs رِلو vs ژلو

در مجموعه داده های دایره (圆内点 = کلاس 1 ،圆外 = کلاس 0) ، با استفاده از سه نوع مختلف فعال سازی تمرین با یک شبکه دو لایه است.

```python
def make_circle_data(n=200, seed=42):
    random.seed(seed)
    data = []
    for _ in range(n):
        x = random.uniform(-2, 2)
        y = random.uniform(-2, 2)
        label = 1.0 if x * x + y * y < 1.5 else 0.0
        data.append(([x, y], label))
    return data


class ActivationNetwork:
    def __init__(self, activation_fn, activation_deriv, hidden_size=8, lr=0.1):
        random.seed(0)
        self.act = activation_fn
        self.act_d = activation_deriv
        self.lr = lr
        self.hidden_size = hidden_size

        self.w1 = [[random.gauss(0, 0.5) for _ in range(2)] for _ in range(hidden_size)]
        self.b1 = [0.0] * hidden_size
        self.w2 = [random.gauss(0, 0.5) for _ in range(hidden_size)]
        self.b2 = 0.0

    def forward(self, x):
        self.x = x
        self.z1 = []
        self.h = []
        for i in range(self.hidden_size):
            z = self.w1[i][0] * x[0] + self.w1[i][1] * x[1] + self.b1[i]
            self.z1.append(z)
            self.h.append(self.act(z))

        self.z2 = sum(self.w2[i] * self.h[i] for i in range(self.hidden_size)) + self.b2
        self.out = sigmoid(self.z2)
        return self.out

    def backward(self, target):
        error = self.out - target
        d_out = error * self.out * (1 - self.out)

        for i in range(self.hidden_size):
            d_h = d_out * self.w2[i] * self.act_d(self.z1[i])
            self.w2[i] -= self.lr * d_out * self.h[i]
            for j in range(2):
                self.w1[i][j] -= self.lr * d_h * self.x[j]
            self.b1[i] -= self.lr * d_h
        self.b2 -= self.lr * d_out

    def train(self, data, epochs=200):
        losses = []
        for epoch in range(epochs):
            total_loss = 0
            correct = 0
            for x, y in data:
                pred = self.forward(x)
                self.backward(y)
                total_loss += (pred - y) ** 2
                if (pred >= 0.5) == (y >= 0.5):
                    correct += 1
            avg_loss = total_loss / len(data)
            accuracy = correct / len(data) * 100
            losses.append(avg_loss)
            if epoch % 50 == 0 or epoch == epochs - 1:
                print(f"    Epoch {epoch:3d}: loss={avg_loss:.4f}, accuracy={accuracy:.1f}%")
        return losses


data = make_circle_data()

configs = [
    ("Sigmoid", sigmoid, sigmoid_derivative),
    ("ReLU", relu, relu_derivative),
    ("GELU", gelu, gelu_derivative),
]

results = {}
for name, act_fn, act_d_fn in configs:
    print(f"\n=== Training with {name} ===")
    net = ActivationNetwork(act_fn, act_d_fn, hidden_size=8, lr=0.1)
    losses = net.train(data, epochs=200)
    results[name] = losses

print("\n=== Final Loss Comparison ===")
for name, losses in results.items():
    print(f"  {name:10s}: start={losses[0]:.4f} -> end={losses[-1]:.4f} (improvement: {(1 - losses[-1]/losses[0])*100:.1f}%)")
```


## استفاده کن

PyTorch همزمان با دو فرم و ماژول عملکردی، تمام این عملکردها را ارائه می دهد:

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

x = torch.randn(4, 10)

relu_out = F.relu(x)
gelu_out = F.gelu(x)
sigmoid_out = torch.sigmoid(x)
swish_out = F.silu(x)

logits = torch.randn(4, 5)
probs = F.softmax(logits, dim=1)

model = nn.Sequential(
    nn.Linear(10, 64),
    nn.GELU(),
    nn.Linear(64, 32),
    nn.GELU(),
    nn.Linear(32, 5),
)
```

لایه های پنهان در میان ترانسفورمتر:GELU。CNN:ReLU。 طبقه بندی: output layer:softmax。regression:无(linear)。概率:sigmoid──就是这样──先从这些默认值开始──只有你有证据时才改变它们──

RNNs و LSTMs برای حالت پنهان استفاده از tanh، برای دروازه استفاده از sigmoid، اما اگر امروز از صفر ساخت، شما احتمالا RNNs استفاده نمی کند. اگر شبکه RLU شما نورون ها در حال مرگ است، به GELU تغییر دهید.

## 交付成果

本课会产出:
- `outputs/prompt-activation-selector.md` یک پرامپت قابل تکرار، به شما کمک می کند برای هر معماری  انتخاب درست فعالیت فعال سازی

## تمرین

1. 实现 Parametric ReLU (PReLU) ، که یکی از آنها مهلکی منفی است $\alpha$یک پارامتر قابل یادگیری است. در مجموعه داده های دایره ای، آن را آموزش داده و با ثابت کردن ReLU در مقایسه با.

2. آزمایش گرادینتی ناپدید شدن را از 10 لایه به 50 لایه تغییر دهید.

3. 实现 ELU (یگانۀ خطی تعرضی):$\text{elu}(x) = x$اگر$x \gt 0$،$\alpha (e^x - 1)$اگر$x \le 0$در همان شبکه، نرخ نورون های مرده اش نسبت به ReLU بالا میره

4.  ساخت یک مانیتور سلامتی درجه بندی، در طول تمرین اجرا: در هر دوره  محاسبه متوسط درجه درجه بندی هر لایه٬ در هر لایه  درجه بندی  کمتر از 0.001 یا بیش از 100  

5. 修改训练对比, با استفاده از مجموعه داده XOR در درس 01, نه دایره ها.

## 关键术语

| Term | 人们怎么说 | 它实际是什么意思 |
|------|----------------|----------------------|
| Activation function | “非线性部分” | 应用于每个 neuron 输出的函数，用于打破线性，使 network 能够学习 nonlinear mappings |
| Vanishing gradient | “Gradients 在 deep networks 中消失” | 当 activation 的 derivative 小于 1 时，gradients 会通过 layers 指数级缩小，使早期 layers 无法训练 |
| Exploding gradient | “Gradients 爆炸” | 当有效乘数超过 1 时，gradients 会通过 layers 指数级增长，导致训练不稳定 |
| Dead neuron | “停止学习的 neuron” | 输入永久为负的 ReLU neuron，会产生零输出和零 gradient |
| Sigmoid | “把值压缩到 0-1” | logistic function $1/(1+e^{-x})$，历史上很重要，但会在 deep networks 中导致 vanishing gradients |
| ReLU | “把负数裁剪为零” | $\max(0, x)$——通过保留 gradient magnitude 让 deep learning 变得实用的 activation |
| GELU | “transformer activation” | Gaussian Error Linear Unit，一种平滑 activation，会根据输入为正的概率对输入加权 |
| Swish/SiLU | “Self-gated ReLU” | $x \cdot \text{sigmoid}(x)$，通过 automated search 发现，用于 EfficientNet |
| Softmax | “把分数变成概率” | 将 logits 的 Vector 归一化为 probability distribution，其中所有值都在 (0,1) 内且总和为 1 |
| Leaky ReLU | “不会死亡的 ReLU” | $\max(\alpha x, x)$，其中 $\alpha$ 很小（0.01），通过允许较小的 negative gradients 来防止 dead neurons |
| Saturation | “sigmoid 的平坦部分” | activation 的 derivative 趋近于零的区域，会阻断 gradient flow |
| Logit | “softmax 之前的原始分数” | 应用 softmax 或 sigmoid 之前，final layer 的未归一化输出 |

## 延伸阅读

- نیر و هینتون، "وحدات خطی اصلاح شده ماشین آلات محدود بلزمان را بهبود می بخشد" (2010)  معرفی ReLU 并促成深度网络 训练的论文
- هندریکس و گیمپل، "یگانۀ خط خطی خطی غوسین (GELU) " (2016)  پیشنهاد شد بعد تبدیل به ترانسفورماتور 默认选择的激活函数
- رامچاندران و همکارانش، " جستجوی عملکردهای فعال سازی " (2017)  استفاده از جستجوی خودکار  کشف سوئیس, نمایش فعال سازی  طراحی می تواند خودکار شود
- گلورت و بنگیو، "فهامیدن مشکل آموزش شبکه های عصبی عمیق" (2010)  تشخیص غائب شدن / انفجار گرادینتهای 并提出 Xavier inicialization 的论文
- رفيق خوب، بنگيو، کورویل، "تعلّم عمیق" فصل 6.3 (https://www.deeplearningbook.org/) درباره واحدهای پنهان و عملکردهای فعال سازی
