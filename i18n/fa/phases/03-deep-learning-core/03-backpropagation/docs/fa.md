# از صفر به عقب گسترش

> پس از گسترش، یادگیری یک الگوریتم ممکن است. بدون آن، شبکه عصبی فقط یک تولید کننده ارقام تصادفی گران قیمت است.

**Type:** Build
**Languages:** Python, Rust, Julia
**Prerequisites:** Lesson 03.02 (Multi-Layer Networks)
**Time:** ~120 minutes

## هدف یادگیری
- 实现 یک موتور خود گرا مبتنی بر ارزش، آن را می سازد نمودار محاسباتی، و از طریق نوع توپولوژیکی  محاسبه درجه
- استفاده از قاعده زنجیره ای 推导 اضافه کردن٬ ضرب و ضرب و گذر عقب نشینی sigmoid
- فقط با استفاده از شما از صفر تحقق Backpropagation موتور، در XOR و طبقه بندی دایره بالا آموزش یک شبکه چند لایه
- 识别深层 sigmoid network 中的消失梯度 问题,并解释为什么 Gradient 会指数级缩小

## 问题
شبکه شما یک لایه پنهان دارد که شامل 768 ورودی و 3072 ورودی است. این مقدار وزن ۲،۳۵۹،۲۹۶ است. این مقدار وزن اشتباه پیش بینی شده است. این مقدار وزن چیست که باعث این اشتباه شده است. هر وزن به معنای انجام ۲۳۰ میلیون بار عبور به جلو است.

روش ساده این است: یک وزن بگیرید، آن را به راحتی یک نقطه مختل کنید، دوباره یک بار Forward Pass اجرا کنید، اندازه گیری از دست دادن یا بالا رفتن یا پایین رفتن است. این باعث می شود این وزن درجه بندی شود. سپس هر وزن در شبکه این کار را انجام می دهد.

پس از گسترش  حل این مشکل بود. یک بار به جلو عبور، یک بار به عقب عبور، همه درجه بندی ها محاسبه شده اند. کلید اصلی قانون زنجیره ای در حساب است. به طور سیستماتیک به نمودار محاسباتی اعمال می شود.

## 概念
### قانون زنجیره ای، به شبکه اعمال می شود

شما در مرحله اول، درس پنجم در قانون زنجیره ای دیده اید.$y = f(g(x))$پس$\frac{dy}{dx} = f'(g(x)) \cdot g'(x)$✿ شما در کنار مشتقات

در شبکه عصبی،链条 از ورودی تا ترتیب عملیات از دست دادن است. هر لایه از وزن استفاده، اضافه کردن تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، تغییر، و تغییر، تغییر، و تغییر، و تغییر، و تغییر، و تغییر، و تغییر، و تغییر، و تغییر، و تغییر، و تغییر، و تغییر، و یا تغییر، و یا تغییر، و یا تغییر، و یا تغییر، و یا تغییر، و یا تغییر، و یا تغییر، و یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا تغییر، یا یا تغییر، یا تغییر، یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا یا

### نمودار های محاسباتی

هر بار Forward Pass شهر یک نمودار را ایجاد می کند. هر گره یک عملیات است.

```mermaid
graph LR
    x["x"] --> mul["*"]
    w["w"] --> mul
    mul -- "z1 = w*x" --> add["+"]
    b["b"] --> add
    add -- "z2 = z1 + b" --> sig["sigmoid"]
    sig -- "a = sigmoid(z2)" --> loss["Loss"]
    y["target"] --> loss
```

پیشگام: ارزش از چپ به راست流动。$x$و$w$ تولید$z_1 = w x$✿ اضافه کردن$b$ بدست آور$z_2$✿ سگمید فعال سازی می دهد$a$△ استفاده از عملکرد ضایعات$a$با هدف$y$مقایسه

رد:درست از راست به چپ$\partial L/\partial a$شروع کردن                                                                                                                                                                                                                                                              $\partial a/\partial z_2$(تولید سیگمائید)$\partial L/\partial z_2$✿ جدا شدن$\partial L/\partial b$(این به اندازه$\partial L/\partial z_2$، چون$z_2 = z_1 + b$) و $\partial L/\partial z_1$بعدش$\partial L/\partial w = \partial L/\partial z_1 \cdot x$،$\partial L/\partial x = \partial L/\partial z_1 \cdot w$

در طول زمان گذر برگشت هر گراف تنها یک وظیفه دارد: دریافت درجه گراینت از مسیر بالا، ضربش به مشتق محلی خود، سپس به مسیر پایین منتقل شود.

### پیش رو و عقب

```mermaid
graph TB
    subgraph Forward["Forward Pass"]
        direction LR
        f1["Input x"] --> f2["z = Wx + b"]
        f2 --> f3["a = sigmoid(z)"]
        f3 --> f4["Loss = (a - y)^2"]
    end
    subgraph Backward["Backward Pass"]
        direction RL
        b4["dL/dL = 1"] --> b3["dL/da = 2(a-y)"]
        b3 --> b2["dL/dz = dL/da * a(1-a)"]
        b2 --> b1["dL/dW = dL/dz * x\ndL/db = dL/dz"]
    end
    Forward --> Backward
```

پیشروی می شود به هر مقدار متوسط ذخیره می شود:z、a、 هر لایه ورودی.

### در حال حرکت در شبکه

براي يک شبکه سه لايه، هر لايه رو به يک سطح مي بينيم

```mermaid
graph RL
    L["Loss"] -- "dL/da3" --> L3["Layer 3\na3 = sigmoid(z3)"]
    L3 -- "dL/dz3 = dL/da3 * sigmoid'(z3)" --> L2["Layer 2\na2 = sigmoid(z2)"]
    L2 -- "dL/dz2 = dL/da2 * sigmoid'(z2)" --> L1["Layer 1\na1 = sigmoid(z1)"]
    L1 -- "dL/dz1 = dL/da1 * sigmoid'(z1)" --> I["Input"]
```

در هر سطحی، درجه ای که با مشتق سیگمائید ضرب می شود، مشتق سیگمائید است.$a(1 - a)$, حداکثر ارزش 0.25 است$a = 0.5$时) ・深入三层后, درجه حداقل多已经乘以 $0.25^3 = 0.0156$❖ در عمق:$0.25^{10} = 0.000001$

### کاهش درجه بندی

این است که گرادینت ناپدید می شود. ستونۀ سیگمائید می تواند تولید را به 0 و 1 کاهش دهد. مشتق آن همیشه کمتر از 0.25 است.

```
sigmoid(z):     Output range [0, 1]
sigmoid'(z):    Max value 0.25 (at z = 0)

After 5 layers:   gradient * 0.25^5 = 0.001x original
After 10 layers:  gradient * 0.25^10 = 0.000001x original
```

این است که چرا شبکه سیگمائید عمیق تقریباً غیرممکن است آموزش داده شود. راه حل های اصلاحی - ReLU و تغییرات آن - موضوع درس 4 است.

### 推导 شبکه دو لایه ی Gradient

در زیر یک مثال ریاضی خاص: شبکه های دارای ورودی$x$、带 sigmoid ٬ لایه پنهان ٬带 sigmoid ٬ و همچنین MSE Loss

گذرنامه جلو:
```math
\begin{aligned}
z_1 &= W_1 x + b_1 \\
a_1 &= \text{sigmoid}(z_1) \\
z_2 &= W_2 a_1 + b_2 \\
a_2 &= \text{sigmoid}(z_2) \\
L &= (a_2 - y)^2
\end{aligned}
```

پس از گذشت (پیری از پس رفتن)
```math
\begin{aligned}
\frac{\partial L}{\partial a_2} &= 2(a_2 - y) \\
\frac{\partial a_2}{\partial z_2} &= a_2 (1 - a_2) \\
\frac{\partial L}{\partial z_2} &= \frac{\partial L}{\partial a_2} \cdot \frac{\partial a_2}{\partial z_2} = 2(a_2 - y) \cdot a_2 (1 - a_2) \\[6pt]
\frac{\partial L}{\partial W_2} &= \frac{\partial L}{\partial z_2} \cdot a_1 \\
\frac{\partial L}{\partial b_2} &= \frac{\partial L}{\partial z_2} \\[6pt]
\frac{\partial L}{\partial a_1} &= \frac{\partial L}{\partial z_2} \cdot W_2 \\
\frac{\partial a_1}{\partial z_1} &= a_1 (1 - a_1) \\
\frac{\partial L}{\partial z_1} &= \frac{\partial L}{\partial a_1} \cdot \frac{\partial a_1}{\partial z_1} \\[6pt]
\frac{\partial L}{\partial W_1} &= \frac{\partial L}{\partial z_1} \cdot x \\
\frac{\partial L}{\partial b_1} &= \frac{\partial L}{\partial z_1}
\end{aligned}
```

هر درجه ای از ضایعات و بازپرداخت های محلی است.


```figure
backprop-vanishing
```

## ساختش
### 步骤 1: Node ارزش

هر عدد در حساب ما به یک ارزش تبدیل می شود. آن را ذخیره داده های خود را, درجه بندی, و همچنین چگونه آن را ایجاد شده است.

```python
class Value:
    def __init__(self, data, children=(), op=''):
        self.data = data
        self.grad = 0.0
        self._backward = lambda: None
        self._children = set(children)
        self._op = op

    def __repr__(self):
        return f"Value(data={self.data:.4f}, grad={self.grad:.4f})"
```

هنوز هیچ عملکرد گریادینت وجود ندارد`_children`به دنبال تولید این ارزش است که ارزش دیگر، پس از آن ما می توانیم به نمودار را به گونه توپولوژیک.

### 步骤 2: 带 عملکرد عقب نشینی

هر عملیه یک ارزش جدید ایجاد می کند و درجه بندی را تعریف می کند.

```python
def __add__(self, other):
    other = other if isinstance(other, Value) else Value(other)
    out = Value(self.data + other.data, (self, other), '+')

    def _backward():
        self.grad += out.grad
        other.grad += out.grad

    out._backward = _backward
    return out

def __mul__(self, other):
    other = other if isinstance(other, Value) else Value(other)
    out = Value(self.data * other.data, (self, other), '*')

    def _backward():
        self.grad += other.data * out.grad
        other.grad += self.data * out.grad

    out._backward = _backward
    return out
```

برای اضافه کردن:$\partial(a+b)/\partial a = 1$،$\partial(a+b)/\partial b = 1$ بنابراین دو ورودی به طور مستقیم در نتیجه تولید می شوند Gradient

برای ضرب:$\partial(ab)/\partial a = b$،$\partial(ab)/\partial b = a$ هر ورودی به مقدار ورودی دیگری برآورد می شود  ضرب به درجه خروجی

`+=`很关键──一个值可能会被多个操作使用──它的渐进是来自所有路径的渐进 之和──

### 步骤 3: سیگمائید و از دست دادن

```python
import math

def sigmoid(self):
    x = self.data
    x = max(-500, min(500, x))
    s = 1.0 / (1.0 + math.exp(-x))
    out = Value(s, (self,), 'sigmoid')

    def _backward():
        self.grad += (s * (1 - s)) * out.grad

    out._backward = _backward
    return out
```

مشتق سیگمائید:$\text{sigmoid}(x) \cdot (1 - \text{sigmoid}(x))$ما در گذرگاه پيش رو حساب کرده ايم$\text{sigmoid}(x) = s$✿ استفاده مجدد از آن٬٬ نیازی به کار اضافی ندارد٬

```python
def mse_loss(predicted, target):
    diff = predicted + Value(-target)
    return diff * diff
```

单个产出的 MSE:$(\text{predicted} - \text{target})^2$ما از معایب برآورد می کنیم تا به یک ارزش منفی اضافه شود.

### مرحله 4: گذرگاه عقب

نوع توپولوژیکی  اطمینان حاصل کنید که ما به ترتیب درست از گره ها پردازش می کنیم ٬ گره ای از یک گره تا قبل از اینکه از طریق آن گسترش یابد کاملاً جمع می شود٬٬

```python
def backward(self):
    topo = []
    visited = set()

    def build_topo(v):
        if v not in visited:
            visited.add(v)
            for child in v._children:
                build_topo(child)
            topo.append(v)

    build_topo(self)
    self.grad = 1.0
    for v in reversed(topo):
        v._backward()
```

از دست دادن شروع شد درجه = 1.0$dL/dL = 1$)― در طول نمودار بعد از ترتیب برعکس در سراسر٬ هر گره`_backward`ميخوام به بچه هاش بدم

### 步骤 5: لایه و شبکه

```python
import random

class Neuron:
    def __init__(self, n_inputs):
        scale = (2.0 / n_inputs) ** 0.5
        self.weights = [Value(random.uniform(-scale, scale)) for _ in range(n_inputs)]
        self.bias = Value(0.0)

    def __call__(self, x):
        act = sum((wi * xi for wi, xi in zip(self.weights, x)), self.bias)
        return act.sigmoid()

    def parameters(self):
        return self.weights + [self.bias]


class Layer:
    def __init__(self, n_inputs, n_outputs):
        self.neurons = [Neuron(n_inputs) for _ in range(n_outputs)]

    def __call__(self, x):
        out = [n(x) for n in self.neurons]
        return out[0] if len(out) == 1 else out

    def parameters(self):
        params = []
        for n in self.neurons:
            params.extend(n.parameters())
        return params


class Network:
    def __init__(self, sizes):
        self.layers = []
        for i in range(len(sizes) - 1):
            self.layers.append(Layer(sizes[i], sizes[i + 1]))

    def __call__(self, x):
        for layer in self.layers:
            x = layer(x)
            if not isinstance(x, list):
                x = [x]
        return x[0] if len(x) == 1 else x

    def parameters(self):
        params = []
        for layer in self.layers:
            params.extend(layer.parameters())
        return params

    def zero_grad(self):
        for p in self.parameters():
            p.grad = 0.0
```

یک نورون  دریافت ورودی، محاسبه وزن جمع + تعصب، سپس استفاده از sigmoid。权重初始化按 $\sqrt{2/n_{\text{inputs}}}$缩放, برای جلوگیری از اشباع سیگمائید در شبکه عمیق تر.`parameters()`روش می تواند تمام ارزش های قابل یادگیری را جمع کند تا بتوانیم آنها را به روز کنیم.

### مرحله 6: در آموزش XOR بالا

```python
random.seed(42)
net = Network([2, 4, 1])

xor_data = [
    ([0.0, 0.0], 0.0),
    ([0.0, 1.0], 1.0),
    ([1.0, 0.0], 1.0),
    ([1.0, 1.0], 0.0),
]

learning_rate = 1.0

for epoch in range(1000):
    total_loss = Value(0.0)
    for inputs, target in xor_data:
        x = [Value(i) for i in inputs]
        pred = net(x)
        loss = mse_loss(pred, target)
        total_loss = total_loss + loss

    net.zero_grad()
    total_loss.backward()

    for p in net.parameters():
        p.data -= learning_rate * p.grad

    if epoch % 100 == 0:
        print(f"Epoch {epoch:4d} | Loss: {total_loss.data:.6f}")

print("\nXOR Results:")
for inputs, target in xor_data:
    x = [Value(i) for i in inputs]
    pred = net(x)
    print(f"  {inputs} -> {pred.data:.4f} (expected {target})")
```

观察 Loss 下降── از هر زمان پیش بینی به درست XOR تولید، کاملا توسط Backpropagation  محاسبه درجه بندی و در جهت درست حرکت می کند٬

### 步骤 7: طبقه بندی دایره

در درس 02، تو برای طبقه بندی دایره دست حرکت می کنی. حالا اجازه بده شبکه خودت یادشون بگیر.

```python
random.seed(7)

def generate_circle_data(n=100):
    data = []
    for _ in range(n):
        x1 = random.uniform(-1.5, 1.5)
        x2 = random.uniform(-1.5, 1.5)
        label = 1.0 if x1 * x1 + x2 * x2 < 1.0 else 0.0
        data.append(([x1, x2], label))
    return data

circle_data = generate_circle_data(80)

circle_net = Network([2, 8, 1])
learning_rate = 0.5

for epoch in range(2000):
    random.shuffle(circle_data)
    total_loss_val = 0.0
    for inputs, target in circle_data:
        x = [Value(i) for i in inputs]
        pred = circle_net(x)
        loss = mse_loss(pred, target)
        circle_net.zero_grad()
        loss.backward()
        for p in circle_net.parameters():
            p.data -= learning_rate * p.grad
        total_loss_val += loss.data

    if epoch % 200 == 0:
        correct = 0
        for inputs, target in circle_data:
            x = [Value(i) for i in inputs]
            pred = circle_net(x)
            predicted_class = 1.0 if pred.data > 0.5 else 0.0
            if predicted_class == target:
                correct += 1
        accuracy = correct / len(circle_data) * 100
        print(f"Epoch {epoch:4d} | Loss: {total_loss_val:.4f} | Accuracy: {accuracy:.1f}%")
```

در اینجا ما از SGD آنلاین استفاده می کنیم - هر نمونه بعد از تغییر وزن، نه جمع آوری دسته کامل. این امر سریع تر شکستن مقایسه را انجام می دهد و از بروز شتاب سیگمائید در منظره کامل از دست دادن جلوگیری می کند.

没有手动调参――网络会自己发现圆形决策界限――这就是反扩散的力量:你定义建筑、损失函数 和数据──算法会找到权重──

## استفاده کن
PyTorch با استفاده از چند خط کد تمام کار های بالا را انجام داد. ایده اصلی کاملا یکسان است.

```python
import torch
import torch.nn as nn

model = nn.Sequential(
    nn.Linear(2, 4),
    nn.Sigmoid(),
    nn.Linear(4, 1),
    nn.Sigmoid(),
)
optimizer = torch.optim.SGD(model.parameters(), lr=1.0)
criterion = nn.MSELoss()

X = torch.tensor([[0,0],[0,1],[1,0],[1,1]], dtype=torch.float32)
y = torch.tensor([[0],[1],[1],[0]], dtype=torch.float32)

for epoch in range(1000):
    pred = model(X)
    loss = criterion(pred, y)
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()

print("PyTorch XOR Results:")
with torch.no_grad():
    for i in range(4):
        pred = model(X[i])
        print(f"  {X[i].tolist()} -> {pred.item():.4f} (expected {y[i].item()})")
```

`loss.backward()`این توئه`total_loss.backward()``optimizer.step()`اینا نوشته های دستت هستن`p.data -= lr * p.grad``optimizer.zero_grad()`این توئه`net.zero_grad()` همان الگوریتم، پیاده سازی صنعتی  PyTorch  مسئول تسریع GPU ✓ دقت مخلوط ✓ چکپوائنت گرافیک و همچنین صدها نوع لایه  اما Backward Pass  همچنان همان قانون زنجیره ای است، در همان نمودار محاسباتی استفاده می شود 

訓練会运行前行通行,然后运行后行通行,再更新权重――Inference فقط运行前行通行――没有 Gradient,没有更新―― این تفاوت مهم است، زیرا نتیجه گیری 才是在生产环境中发生的事情―― وقتی شما از این نوع API استفاده می کنید، شما نتیجه گیری را اجرا می کنید -- Your prompt 向前流经网络,Token from the other side output―― هیچ قدرت تغییر تغییر ندارد―― درک پسپروگاسیون بسیار مهم است، زیرا آن را شکل داده است هر یک از قدرت های شبکه در آن شبکه.

## تحویلش بده
本课会产出:
- `outputs/prompt-gradient-debugger.md`-- یک پیامک قابل تکرار، برای تشخیص هر مشکل درجه ای در شبکه عصبی

## تمرین
1. 给值类 添加一个 `__sub__`روش$a - b = a + (-1 \cdot b)$.♪ سپس یک را تحقق بخشید`__neg__`روش:                                                                                                                                                                                                                                                              $(a - b)^2$) از دست محاسبه برای مقایسه، تایید درجه بندی در واقع درست است یا نه.

2. 给值 添加一个 `relu`روش ((خروج 为 $\max(0, x)$, مشتق در$x \gt 0$时为1,否则为0) ・ در لایه پنهان با استفاده از ریلو 替换 sigmoid,并再次在 XOR 上训练――比较收速度――你应该会看到训练更快――这是第04课的预告――

3. در ارزش بالا به دست آوردن یک قدرت کامل استفاده می شود`__pow__`روش... با استفاده از آن`mse_loss`بدل به واقعی `(predicted - target) ** 2`اظهار: △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ 

4. 给训练循环 添加梯度剪切:调用 `backward()`之后,把所有 Gradient clip 到 [-1, 1]── آموزش یک شبکه عمیق تر(4+ لایه با sigmoid),并比较有无剪切的损失曲线──这是你对抗爆炸梯度的第一道防线──

5. 构建一个视觉化:在XOR 训练完成后,印网络中每个参数的梯度――找出哪一层的梯度 最小――,这会显示你在概念 部分读到的消失梯度 问题――

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Backpropagation | “Network 学会了” | 一种算法，通过沿 Computational Graph 反向应用 chain rule，为每个权重计算 $\partial L/\partial w$ |
| Computational graph | “Network 结构” | 一个有向无环 graph，其中 node 是 operation，edge 承载 value（forward）和 Gradient（backward） |
| Chain rule | “把 derivative 相乘” | 如果 $y = f(g(x))$，那么 $\frac{dy}{dx} = f'(g(x)) \cdot g'(x)$ -- Backpropagation 的数学基础 |
| Gradient | “最陡上升方向” | Loss 相对于某个 parameter 的 partial derivative -- 告诉你如何改变该 parameter 来降低 Loss |
| Vanishing gradient | “深层 network 学不会” | 当 Gradient 通过带有 sigmoid 这类 saturating activation 的 layer 传播时，会指数级缩小 |
| Forward pass | “运行 network” | 通过顺序应用每一层的 operation，从 input 计算 output，并存储 intermediate value |
| Backward pass | “计算 Gradient” | 反向遍历 Computational Graph，在每个 node 使用 chain rule 累积 Gradient |
| Learning rate | “学习速度” | 一个控制权重更新步长的 scalar：$w_{\text{new}} = w_{\text{old}} - \text{lr} \cdot \text{gradient}$ |
| Topological sort | “正确顺序” | 一种 graph node 排序方式，使每个 node 都出现在其依赖的所有 node 之后 -- 确保 Gradient 在传播前已完全累积 |
| Autograd | “自动微分” | 一个在 forward computation 期间构建 Computational Graph，并自动计算 Gradient 的系统 -- PyTorch 的 engine 做的就是这个 |

## 延伸阅读
- Rumelhart, Hinton & Williams, "تعلیم نمایشگرها با اشتباهات گسترش پس" (1986) -- 这篇论文让 Backpropagation 成为主流,并解锁了多层网络培训
- 3Blue1Brown، سری "شبکه های عصبی" (https://www.youtube.com/playlist?list=PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi) --  درباره ی پس از گسترش و بهترین توضیح در مورد چگونگی جریان شبکه های درجه ای
