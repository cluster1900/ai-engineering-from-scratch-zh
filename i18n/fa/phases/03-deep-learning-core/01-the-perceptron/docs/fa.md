# پرسپترون

> درکترون اتوم شبکه عصبی است. وقتی از آن خلاص میشی، وزن می بینی، تعصب می بینی و تصمیم می گیری.

**类型：**ساخت و ساز
**语言：**پایتون، زنگ، جولیا
**先修要求：**مرحله 1 ((جهبر خطی 直觉)
**时间：**~ 60 دقیقه

## هدف یادگیری
- با استفاده از پایتون از صفر به انجام یک Perceptron، شامل قانون به روز رسانی وزن و تابع فعال سازی مرحله
- توضیح اینکه چرا تک Perceptron فقط می تواند خطی جدا کننده را حل کند مشکل، و نمایش XOR شکست
- از طریق ساخت OR、NAND 和 AND گيتهاي ساخت يک پرسپرتون چند لایه اي براي حل XOR
- استفاده از فعال سازی sigmoid و backpropagation  آموزش یک شبکه دو لایه، به خود یادگیری XOR

## 问题
شما قبلاً متوجه محصول وکتور و نقطه شده اید. می دانید که ماتریکس ورودی ها را به ورودی ها تبدیل می کند. اما ماشین چگونه باید از چه نوع تحول استفاده کند؟

Perceptron پاسخ به این سوال داد. این ساده ترین ماشین یادگیری است: برخی از ورودی ها را دریافت می کند، وزن را ضرب می کند، به اضافه تعصب می کند، سپس یک تصمیم دوگانه را می گیرد. سپس تنظیم مجدد می کند. این گونه است. هر شبکه عصبی که در تاریخ ساخته شده است، اساساً این ایده را یک لایه جمع می کند.

درک درک، یعنی درک کردن در کد یادگیری تا آخر چیست:

## 概念
### یک نورون، یک تصمیم

یک پرسپترون$n$个输入,将每个输入 乘以一个重量,求和,加偏,然后把结果传入一个激活函数.

```mermaid
graph LR
    x1["x1"] -- "w1" --> sum["Σ(wi*xi) + b"]
    x2["x2"] -- "w2" --> sum
    x3["x3"] -- "w3" --> sum
    bias["bias"] --> sum
    sum --> step["step(z)"]
    step --> out["output (0 or 1)"]
```

تابع مرحله ای 非常直接: اگر مقدار وزن شده 加 bias $\ge 0$,则输出为 1――否则,输出为 0――

```math
\text{step}(z) = \begin{cases} 1 & \text{当 } z \ge 0 \\ 0 & \text{当 } z < 0 \end{cases}
```

این یک طبقه بندی کننده خطی است. وزن و تعصب یک خط تعریف می کند.

### مرز تصمیم گیری

برای دو ورودی، پرسپترون در فضای دو بعدی یک خط را در نظر گرفته است:

```
  x2
  ┤
  │  Class 1        /
  │    (0)          /
  │                /
  │               / w1·x1 + w2·x2 + b = 0
  │              /
  │             /     Class 2
  │            /        (1)
  ┼───────────/──────────── x1
```

线一侧所有点输出 为 0;;另一侧所有点输出 为 1;; تمرین فرآیند حرکت این خط تا زمانی که آن را می تواند به درستی از این کلاس ها جدا شود;;

### قانون یادگیری

قانون یادگیری Perceptron خیلی ساده است:

```
For each training example (x, y_true):
    y_pred = predict(x)
    error = y_true - y_pred

    For each weight:
        w_i = w_i + learning_rate * error * x_i
    bias = bias + learning_rate * error
```

اگر پیش بینی درست باشد$\text{error} = 0$،هیچ چیز تغییر نمی کند. اگر پیش بینی 0 باشد اما باید 1 باشد، وزنه ها افزایش می یابد. اگر پیش بینی 1 باشد اما باید 0 باشد، وزنه ها کاهش می یابد. نرخ یادگیری.

### مشکل XOR

. مسئله در اینجاست . به این دروازه های منطق نگاه کن

```
AND gate:           OR gate:            XOR gate:
x1  x2  out         x1  x2  out         x1  x2  out
0   0   0           0   0   0           0   0   0
0   1   0           0   1   1           0   1   1
1   0   0           1   0   1           1   0   1
1   1   1           1   1   1           1   1   0
```

و 和 OR جدا قابل خطی است: می توانید یک خط را بکشید،把 0 和 1 分开。XOR 则不是──没有任何一条直线能把 [0,1] 和 [1,0] 与 [0,0] 和 [1,1] 分开──

```
AND (separable):        XOR (not separable):

  x2                      x2
  1 ┤  0     1            1 ┤  1     0
    │     /                 │
  0 ┤  0 / 0              0 ┤  0     1
    ┼──/──────── x1         ┼──────────── x1
       line works!          no single line works!
```

این یک محدودیت اساسی است. یک فرد فقط می تواند یک مشکل خطی جدا کننده را حل کند. مینسکی و پپر در سال 1969 این را ثابت کرد، و این تقریبا باعث توقف تحقیقات شبکه عصبی برای یک دهه شد.

解决办法:把Perceptron 堆叠成层――多层感知tron می تواند از طریق دو تصمیم خطی 组合成 یک تصمیم غیر خطی برای حل XOR――


```figure
perceptron-boundary
```

## ساختش
### 步骤1: کلاس Perceptron

```python
class Perceptron:
    def __init__(self, n_inputs, learning_rate=0.1):
        self.weights = [0.0] * n_inputs
        self.bias = 0.0
        self.lr = learning_rate

    def predict(self, inputs):
        total = sum(w * x for w, x in zip(self.weights, inputs))
        total += self.bias
        return 1 if total >= 0 else 0

    def train(self, training_data, epochs=100):
        for epoch in range(epochs):
            errors = 0
            for inputs, target in training_data:
                prediction = self.predict(inputs)
                error = target - prediction
                if error != 0:
                    errors += 1
                    for i in range(len(self.weights)):
                        self.weights[i] += self.lr * error * inputs[i]
                    self.bias += self.lr * error
            if errors == 0:
                print(f"Converged at epoch {epoch + 1}")
                return
        print(f"Did not converge after {epochs} epochs")
```

### مرحله 2: در دروازه های منطق 上 آموزش

```python
and_data = [
    ([0, 0], 0),
    ([0, 1], 0),
    ([1, 0], 0),
    ([1, 1], 1),
]

or_data = [
    ([0, 0], 0),
    ([0, 1], 1),
    ([1, 0], 1),
    ([1, 1], 1),
]

not_data = [
    ([0], 1),
    ([1], 0),
]

print("=== AND Gate ===")
p_and = Perceptron(2)
p_and.train(and_data)
for inputs, _ in and_data:
    print(f"  {inputs} -> {p_and.predict(inputs)}")

print("\n=== OR Gate ===")
p_or = Perceptron(2)
p_or.train(or_data)
for inputs, _ in or_data:
    print(f"  {inputs} -> {p_or.predict(inputs)}")

print("\n=== NOT Gate ===")
p_not = Perceptron(1)
p_not.train(not_data)
for inputs, _ in not_data:
    print(f"  {inputs} -> {p_not.predict(inputs)}")
```

### 步骤 3: مشاهده XOR 失败

```python
xor_data = [
    ([0, 0], 0),
    ([0, 1], 1),
    ([1, 0], 1),
    ([1, 1], 0),
]

print("\n=== XOR Gate (single perceptron) ===")
p_xor = Perceptron(2)
p_xor.train(xor_data, epochs=1000)
for inputs, expected in xor_data:
    result = p_xor.predict(inputs)
    status = "OK" if result == expected else "WRONG"
    print(f"  {inputs} -> {result} (expected {expected}) {status}")
```

اون هرگز به هم نزديک نمي شه. اين تنها دليل ي پرسپترون نيست که ميتونه از XOR ياد بگيره.

### مرحله 4: با دو لایه حل کنید

技巧是:$\text{XOR} = (x_1 \text{ OR } x_2) \text{ AND NOT } (x_1 \text{ AND } x_2)$◊组合三个 Perceptron:

```mermaid
graph LR
    x1["x1"] --> OR["OR neuron"]
    x1 --> NAND["NAND neuron"]
    x2["x2"] --> OR
    x2 --> NAND
    OR --> AND["AND neuron"]
    NAND --> AND
    AND --> out["output"]
```

```python
def xor_network(x1, x2):
    or_neuron = Perceptron(2)
    or_neuron.weights = [1.0, 1.0]
    or_neuron.bias = -0.5

    nand_neuron = Perceptron(2)
    nand_neuron.weights = [-1.0, -1.0]
    nand_neuron.bias = 1.5

    and_neuron = Perceptron(2)
    and_neuron.weights = [1.0, 1.0]
    and_neuron.bias = -1.5

    hidden1 = or_neuron.predict([x1, x2])
    hidden2 = nand_neuron.predict([x1, x2])
    output = and_neuron.predict([hidden1, hidden2])
    return output


print("\n=== XOR Gate (multi-layer network) ===")
for inputs, expected in xor_data:
    result = xor_network(inputs[0], inputs[1])
    print(f"  {inputs} -> {result} (expected {expected})")
```

چهار حالت کاملا درست است. به طور مرتب به لایه ها جمع می شود. می توان به طور جداگانه به حد تصمیم گیری محدود کرد.

### مرحله 5: آموزش یک شبکه دو لایه

مرحله 4 手动连接了重量── این برای XOR موثر است، اما برای شما که قبلاً نمی دانید که وزن صحیح است٬ مشکل واقعی وزن مناسب نیست٬ راه حل:把步骤函数 替换为 sigmoid,并通过 backpropagation خودکشی در حال یادگیری وزن٬

```python
class TwoLayerNetwork:
    def __init__(self, learning_rate=0.5):
        import random
        random.seed(0)
        self.w_hidden = [[random.uniform(-1, 1), random.uniform(-1, 1)] for _ in range(2)]
        self.b_hidden = [random.uniform(-1, 1), random.uniform(-1, 1)]
        self.w_output = [random.uniform(-1, 1), random.uniform(-1, 1)]
        self.b_output = random.uniform(-1, 1)
        self.lr = learning_rate

    def sigmoid(self, x):
        import math
        x = max(-500, min(500, x))
        return 1.0 / (1.0 + math.exp(-x))

    def forward(self, inputs):
        self.inputs = inputs
        self.hidden_outputs = []
        for i in range(2):
            z = sum(w * x for w, x in zip(self.w_hidden[i], inputs)) + self.b_hidden[i]
            self.hidden_outputs.append(self.sigmoid(z))
        z_out = sum(w * h for w, h in zip(self.w_output, self.hidden_outputs)) + self.b_output
        self.output = self.sigmoid(z_out)
        return self.output

    def train(self, training_data, epochs=10000):
        for epoch in range(epochs):
            total_error = 0
            for inputs, target in training_data:
                output = self.forward(inputs)
                error = target - output
                total_error += error ** 2

                d_output = error * output * (1 - output)

                saved_w_output = self.w_output[:]
                hidden_deltas = []
                for i in range(2):
                    h = self.hidden_outputs[i]
                    hd = d_output * saved_w_output[i] * h * (1 - h)
                    hidden_deltas.append(hd)

                for i in range(2):
                    self.w_output[i] += self.lr * d_output * self.hidden_outputs[i]
                self.b_output += self.lr * d_output

                for i in range(2):
                    for j in range(len(inputs)):
                        self.w_hidden[i][j] += self.lr * hidden_deltas[i] * inputs[j]
                    self.b_hidden[i] += self.lr * hidden_deltas[i]
```

```python
net = TwoLayerNetwork(learning_rate=2.0)
net.train(xor_data, epochs=10000)
for inputs, expected in xor_data:
    result = net.forward(inputs)
    predicted = 1 if result >= 0.5 else 0
    print(f"  {inputs} -> {result:.4f} (rounded: {predicted}, expected {expected})")
```

با مرحله 4 دو تفاوت مهم وجود دارد. اول، سیگمائید جایگزین تابع مرحله شده است، چون مسطح است، بنابراین درجه بندی وجود دارد.`train`方法把错误从输出 Backpropagation到隐藏层,并按每一个重量调整它们.

این راه به درس 03 است.`d_output`و`hidden_deltas`در ریاضیات پشت سر، قانون زنجیره ای را در نمودار شبکه اعمال می کنیم.

## استفاده کن
شما تازه از صفر ساخت تمام محتواها در یک واردات وجود دارد:

```python
from sklearn.linear_model import Perceptron as SkPerceptron
import numpy as np

X = np.array([[0,0],[0,1],[1,0],[1,1]])
y = np.array([0, 0, 0, 1])

clf = SkPerceptron(max_iter=100, tol=1e-3)
clf.fit(X, y)
print([clf.predict([x])[0] for x in X])
```

پنج خط تو 30 خط`Perceptron`کلاس انجام همان کار است. نسخه اسکلرن به بررسی های کنورژانس اضافه کرده است. چندین نوع از عملکردهای از دست دادن و همچنین پشتیبانی از ورودی کمیاب، اما چرخه اصلی کاملا یکسان است.

تفاوت واقعی در مقیاس ظاهر می شود.

- تابع مرحله ای 会变成 sigmoid、ReLU یا دیگر فعال سازی ساده
- وزن 会通过 عقب گسترش 自动学习(درس 03)
- لایه ها می شوند عمیق تر: 3٬10٬100+ لایه
- همان اصل هنوز هم برقرار است: هر لایه از سطح قبلی در میان محصولات جدید ایجاد می شود

فقط ميتوني يه خط مستقيم رو رسم کني.

## تحویلش بده
本课会产出:
- `outputs/skill-perceptron.md`- يه مهارت، توضیح بده که چه وقت به معماری چند لایه و چند لایه نیاز داره

## تمرین
1. در دروازه NAND ((دروازه جهانی، هر مدار منطقی می تواند توسط NAND ساخته شود) آموزش یک Perceptron٬ آزمایش وزن و تعصب آن٬ تشکیل یک مرزهای تصمیم گیری موثر٬
2. 修改 Perceptron کلاس،使其在每个时代跟随决策界限($w_1 x_1 + w_2 x_2 + b = 0$)― 打印在 AND gate 训练期间这条线如何移动──
3. 构建 یک 3 input Perceptron: فقط در 3 input در میان حداقل 2 个为 1 时才输出 1 (ظاهری رای عملکرد) ⋅ آیا آن را خطی جدا می شود؟ چرا؟

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Perceptron | “一个假的 neuron” | 一个 linear classifier：inputs 与 weights 的 dot product，加上 bias，再通过 step function |
| Weight | “一个 input 有多重要” | 一个 multiplier，用来缩放每个 input 对 decision 的贡献 |
| Bias | “threshold” | 一个 constant，用来平移 decision boundary，让 Perceptron 即使在 inputs 为零时也能触发 |
| Activation function | “压缩数值的东西” | 一个在 weighted sum 之后应用的 function：Perceptron 使用 step function，现代 networks 使用 sigmoid/ReLU |
| Linearly separable | “你能在它们之间画一条线” | 一个 dataset，其中单个 hyperplane 可以完美分离 classes |
| XOR problem | “Perceptron 做不到的那件事” | single-layer networks 无法学习 non-linearly-separable functions 的证明 |
| Decision boundary | “classifier 发生切换的位置” | 将 input space 分成两个 classes 的 hyperplane $w \cdot x + b = 0$ |
| Multi-layer perceptron | “一个真正的 Neural Network” | 按 layers 堆叠的 Perceptron，其中每一层的 output 会输入到下一层 |

## 延伸阅读
- فرانک روزنبلات، پرسپترون: یک مدل احتمالی برای ذخیره سازی اطلاعات و سازماندهی در مغز
- منسکی و پپر، پرسپترون(1969) -- این کتاب ثابت کرد که XOR نمی تواند توسط شبکه های یک لایه حل شود، و باعث توقف تحقیقات پرسپترون برای یک دهه شد
- مایکل نیلسن، شبکه های عصبی و یادگیری عمیق، فصل 1http://neuralnetworksanddeeplearning.com/）--                                                                                                                                                                                                                                                              
