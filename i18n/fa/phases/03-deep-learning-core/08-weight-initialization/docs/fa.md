# وزن شروع کردن و تمرین ثبات

> شروع کردن اشتباه شده، آموزش اصلاً نمی تواند شروع شود. شروع کردن به شروع شده، 50 طبقه نیز می تواند مثل 3 طبقه آموزش ساده باشد.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Lesson 03.04 (Activation Functions), Lesson 03.07 (Regularization)
**Time:** ~90 minutes

## هدف یادگیری
- 实现 صفر、 تصادفی、Xavier/Glorot 和 Kaiming/He ابتدایی 策略,并测量它们对50层中激活幅度的影响
- 推导为什么Xavier init 使用 Var(w) = 2/(fan_in + fan_out) ، و Kaiming 使用 Var(w) = 2/fan_in
- 演示 صفر ابتدایی  مسئله,并解释为什么 فقط با مقیاس تصادفی هنوز کافی نیست
- 将正确的初始化 策略匹配到激活函数:sigmoid/tanh 使用 Xavier,ReLU/GELU 使用 Kaiming

## 问题
تمام وزن ها را به صفر شروع کنید. هر نورون یک تابع مشابه را محاسبه می کند. همان درجه را دریافت می کند و به همان شیوه تازه می شود. بعد از 10 هزار دوره، لایه پنهان 512 نورون شما هنوز فقط 512 نسخه از یک نورون است.

آنها را ابتداء کنید بسیار بزرگ است. فعال سازی ها در سراسر شبکه پدید می آیند. تا لایه 10، مقدار آنها به 1e15 می رسد. تا لایه 20، آنها به بی نهایت می رسند.

از توزیع استاندارد طبیعی، ابتداء تصادفی برای 3 لایه موثر است. تا 50 لایه، سیگنال به صفر یا انفجار به بی نهایت کاهش می یابد.

ابتدایی وزن در یادگیری عمیق مورد کمترین ارزیابی قرار است. معماری می تواند مقالات داشته باشد. بهینه سازان می توانند مقالات داشته باشند. ابتدایی معمولاً فقط یک یادداشت را دریافت می کنند. اما اگر اینجا اشتباه باشد، همه چیز دیگر مهم نیست. شبکه شما قبل از شروع تمرین مرده است.

## 概念
### مشکل هم تراز

هر نورون در یک لایه دارای ساختار مشابهی است: با استفاده از وزن ها  ضرب ورودی، اضافه بر تحریف، فعال سازی کاربردها٬٬ اگر همه وزن ها از همان ارزش شروع شوند٬ صفر در حالت نهایی باشد٬ هر نورون به همان مقدار تولید محاسبه می شود٬ در زمان پخش مجدد٬ هر نورون به همان درجه دریافت می کند٬ در مرحله بروزرسانی٬ هر نورون به همان مقدار تغییر می کند٬

شما گیر کرده اید. شبکه دارای صدها پارامتر است، اما همه آنها با هم حرکت می کنند. این را همتایی می نامند، و ابتدایی تصادفی روش خشونت آمیز آن است. هر نورون از موقعیت های مختلف در فضای وزن شروع می شود، بنابراین هر نورون ویژگی های متفاوتی را یاد می گیرد.

اما تصادفی هم کافی نیست. * مقیاس تصادفی* شبکه را تعیین می کند که آیا می تواند آموزش دهد.

### گسترش تنوع از طریق لایه ها

考虑一个具有风扇_in 个输入的单层:

```math
z = w_1 x_1 + w_2 x_2 + \cdots + w_n x_n
```

اگه هر وزن باشه$w_i$همه از تفاوت ها$\mathrm{Var}(w)$توزیع و هر ورودی$x_i$تفاوت$\mathrm{Var}(x)$,则输出变量 为:

```math
\mathrm{Var}(z) = \text{fan}_{\text{in}} \cdot \mathrm{Var}(w) \cdot \mathrm{Var}(x)
```

اگه$\mathrm{Var}(w) = 1$و$\text{fan}_{\text{in}} = 512$,则输出差是输入差的512倍──经过10层:$512^{10} = 1.2 \times 10^{27}$‫ سیگنال تو انفجار کرده

اگه$\mathrm{Var}(w) = 0.001$, , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , ,$0.001 \cdot 512 = 0.512$缩小──经过10层:$0.512^{10} = 0.00013$‫ سیگنال تو گم شده

目标: انتخاب$\mathrm{Var}(w)$، تا بتونم$\mathrm{Var}(z) = \mathrm{Var}(x)$✿ شدت سیگنال در هر سطحی ثابت باشد٬

### شروع کردن Xavier/Glorot

Glorot and Bengio (2010) 推导了适用于 sigmoid 和 tanh فعال سازی 的解──为了在前和后的通过 中都保持变异恒定:

```math
\mathrm{Var}(w) = \frac{2}{\text{fan}_{\text{in}} + \text{fan}_{\text{out}}}
```

实践中,وزن از تقسیم زیر 中采样:

```math
w \sim \text{Uniform}(-\text{limit}, \text{limit}) \quad \text{其中 } \text{limit} = \sqrt{\frac{6}{\text{fan}_{\text{in}} + \text{fan}_{\text{out}}}}
```

یا:

```math
w \sim \text{Normal}\left(0, \sqrt{\frac{2}{\text{fan}_{\text{in}} + \text{fan}_{\text{out}}}}\right)
```

این به این دلیل موثر است که سیگمائید و تان در نزدیکی صفر نزدیک است، و فعال سازی های پس از شروع درست در این منطقه واقع شده است.

### آغاز کاری Kaiming/He

ReLU خواهد کشت نیمی از خروجیات (تمام منفی ها به صفر تبدیل می شوند) ―― فعال فان_این 减半، چون به طور متوسط به نظر می رسد نیمی از ورودی ها به صفر گذاشته شده است――Xavier init 没有考虑这一点 -它低估了所需的变异――

او و همکارانش (2015) 调整了公式:

```math
\mathrm{Var}(w) = \frac{2}{\text{fan}_{\text{in}}}
```

وزن از توزیع زیر 中采样:

```math
w \sim \text{Normal}\left(0, \sqrt{\frac{2}{\text{fan}_{\text{in}}}}\right)
```

در مورد 2 استفاده کنید تا تعویض کنید ReLU نصف فعال سازی را 置零 تاثیر می گذارد٬ بدون آن، سیگنال هر لایه را کاهش می دهد حدود 0.5 برابر٬ 50 لایه بعد:$0.5^{50} = 8.8 \times 10^{-16}$این وضعیت را از بین می برد

### شروع کردن ترانسفورماتور

GPT-2 مدل دیگری را معرفی کرد. اتصال های باقیمانده می توانند از هر لایه زیر تولید و واردات آن را افزایش دهند:

```math
x = x + \text{sublayer}(x)
```

هر بار که اضافه بشه تفاوت رو افزایش ميده$N$个残留层,变量会按 $N$成比例增长──GPT-2 会将残存层的重量按$1/\sqrt{2N}$缩放، از جمله $N$این می تواند مقدار سیگنال جمع شده را حفظ کند

Llama 3 ((405B پارامتر ها,126 لایه) از یک طرح مشابه استفاده کرد. اگر چنین تراکم و تراکم نباشد، جریان باقیمانده در 126 لایه قرار دارد.

```mermaid
flowchart TD
    subgraph "Zero Init"
        Z1["Layer 1<br/>All weights = 0"] --> Z2["Layer 2<br/>All neurons identical"]
        Z2 --> Z3["Layer 3<br/>Still identical"]
        Z3 --> ZR["Result: 1 effective neuron<br/>regardless of width"]
    end

    subgraph "Xavier Init"
        X1["Layer 1<br/>Var = 2/(fan_in+fan_out)"] --> X2["Layer 2<br/>Signal stable"]
        X2 --> X3["Layer 50<br/>Signal stable"]
        X3 --> XR["Result: Trains with<br/>sigmoid/tanh"]
    end

    subgraph "Kaiming Init"
        K1["Layer 1<br/>Var = 2/fan_in"] --> K2["Layer 2<br/>Signal stable"]
        K2 --> K3["Layer 50<br/>Signal stable"]
        K3 --> KR["Result: Trains with<br/>ReLU/GELU"]
    end
```

### 穿越 50层时                                                                                                                                                                                                                                                            

```mermaid
graph LR
    subgraph "Mean Activation Magnitude"
        direction LR
        L1["Layer 1"] --> L10["Layer 10"] --> L25["Layer 25"] --> L50["Layer 50"]
    end

    subgraph "Results"
        R1["Random N(0,1): EXPLODES by layer 5"]
        R2["Random N(0,0.01): Vanishes by layer 10"]
        R3["Xavier + Sigmoid: ~1.0 at layer 50"]
        R4["Kaiming + ReLU: ~1.0 at layer 50"]
    end
```

### انتخاب اصل درست

```mermaid
flowchart TD
    Start["What activation?"] --> Act{"Activation type?"}

    Act -->|"Sigmoid / Tanh"| Xavier["Xavier/Glorot<br/>Var = 2/(fan_in + fan_out)"]
    Act -->|"ReLU / Leaky ReLU"| Kaiming["Kaiming/He<br/>Var = 2/fan_in"]
    Act -->|"GELU / Swish"| Kaiming2["Kaiming/He<br/>(same as ReLU)"]
    Act -->|"Transformer residual"| GPT["Scale by 1/sqrt(2N)<br/>N = num layers"]

    Xavier --> Check["Verify: activation magnitudes<br/>stay between 0.5 and 2.0<br/>through all layers"]
    Kaiming --> Check
    Kaiming2 --> Check
    GPT --> Check
```


```figure
weight-init-variance
```

## ساختش
### 步骤 1: استراتژی های ابتدایی

هر گونه روش به یک لیست از لیست ها برمی گردد، یک ماتریس دو بعدی که شامل فان_این 列 و فان_آउट 行。

```python
import math
import random


def zero_init(fan_in, fan_out):
    return [[0.0 for _ in range(fan_in)] for _ in range(fan_out)]


def random_init(fan_in, fan_out, scale=1.0):
    return [[random.gauss(0, scale) for _ in range(fan_in)] for _ in range(fan_out)]


def xavier_init(fan_in, fan_out):
    std = math.sqrt(2.0 / (fan_in + fan_out))
    return [[random.gauss(0, std) for _ in range(fan_in)] for _ in range(fan_out)]


def kaiming_init(fan_in, fan_out):
    std = math.sqrt(2.0 / fan_in)
    return [[random.gauss(0, std) for _ in range(fan_in)] for _ in range(fan_out)]
```

### 步骤 2: عملکردهای فعال سازی

ما نیاز به سیگمائید٬ تان و رِلُو داریم تا با استفاده از هر نوع استراتژی آغاز و فعال سازی پیش بینی شده، آزمایش انجام دهیم.

```python
def sigmoid(x):
    x = max(-500, min(500, x))
    return 1.0 / (1.0 + math.exp(-x))


def tanh_act(x):
    return math.tanh(x)


def relu(x):
    return max(0.0, x)
```

### مرحله 3: گذر جلو از طریق 50 لایه

让随机数据 通过 یک شبکه عمیق،并测量平均 kích hoạt every layer.

```python
def forward_deep(init_fn, activation_fn, n_layers=50, width=64, n_samples=100):
    random.seed(42)
    layer_magnitudes = []

    inputs = [[random.gauss(0, 1) for _ in range(width)] for _ in range(n_samples)]

    for layer_idx in range(n_layers):
        weights = init_fn(width, width)
        biases = [0.0] * width

        new_inputs = []
        for sample in inputs:
            output = []
            for neuron_idx in range(width):
                z = sum(weights[neuron_idx][j] * sample[j] for j in range(width)) + biases[neuron_idx]
                output.append(activation_fn(z))
            new_inputs.append(output)
        inputs = new_inputs

        magnitudes = []
        for sample in inputs:
            magnitudes.append(sum(abs(v) for v in sample) / width)
        mean_mag = sum(magnitudes) / len(magnitudes)
        layer_magnitudes.append(mean_mag)

    return layer_magnitudes
```

### مرحله 4: آزمایش

运行所有组合: صفر init、random N(0,1)、random N(0,0.01)、Xavier با sigmoid、Xavier با tanh、Kaiming با ReLU。打印关键层的大小──

```python
def run_experiment():
    configs = [
        ("Zero init + Sigmoid", lambda fi, fo: zero_init(fi, fo), sigmoid),
        ("Random N(0,1) + ReLU", lambda fi, fo: random_init(fi, fo, 1.0), relu),
        ("Random N(0,0.01) + ReLU", lambda fi, fo: random_init(fi, fo, 0.01), relu),
        ("Xavier + Sigmoid", xavier_init, sigmoid),
        ("Xavier + Tanh", xavier_init, tanh_act),
        ("Kaiming + ReLU", kaiming_init, relu),
    ]

    print(f"{'Strategy':<30} {'L1':>10} {'L5':>10} {'L10':>10} {'L25':>10} {'L50':>10}")
    print("-" * 80)

    for name, init_fn, act_fn in configs:
        mags = forward_deep(init_fn, act_fn)
        row = f"{name:<30}"
        for idx in [0, 4, 9, 24, 49]:
            val = mags[idx]
            if val > 1e6:
                row += f" {'EXPLODED':>10}"
            elif val < 1e-6:
                row += f" {'VANISHED':>10}"
            else:
                row += f" {val:>10.4f}"
        print(row)
```

### مرحله 5: نشان دادن همت

ظهور صفر ابتدا به طور کامل سلول های عصبی مشابهی تولید می کند.

```python
def symmetry_demo():
    random.seed(42)
    weights = zero_init(2, 4)
    biases = [0.0] * 4

    inputs = [0.5, -0.3]
    outputs = []
    for neuron_idx in range(4):
        z = sum(weights[neuron_idx][j] * inputs[j] for j in range(2)) + biases[neuron_idx]
        outputs.append(sigmoid(z))

    print("\nSymmetry Demo (4 neurons, zero init):")
    for i, out in enumerate(outputs):
        print(f"  Neuron {i}: output = {out:.6f}")
    all_same = all(abs(outputs[i] - outputs[0]) < 1e-10 for i in range(len(outputs)))
    print(f"  All identical: {all_same}")
    print(f"  Effective parameters: 1 (not {len(weights) * len(weights[0])})")
```

### 步骤 6: گزارش حجم لایه به لایه

打印 kích hoạt magnitudes 在 50层中可视化条形图――

```python
def magnitude_report(name, magnitudes):
    print(f"\n{name}:")
    for i, mag in enumerate(magnitudes):
        if i % 5 == 0 or i == len(magnitudes) - 1:
            if mag > 1e6:
                bar = "X" * 50 + " EXPLODED"
            elif mag < 1e-6:
                bar = "." + " VANISHED"
            else:
                bar_len = min(50, max(1, int(mag * 10)))
                bar = "#" * bar_len
            print(f"  Layer {i+1:3d}: {bar} ({mag:.6f})")
```

## استفاده کن
PyTorch این ها را به عنوان تابع داخلی ارائه می دهد:

```python
import torch
import torch.nn as nn

layer = nn.Linear(512, 256)

nn.init.xavier_uniform_(layer.weight)
nn.init.xavier_normal_(layer.weight)

nn.init.kaiming_uniform_(layer.weight, nonlinearity='relu')
nn.init.kaiming_normal_(layer.weight, nonlinearity='relu')

nn.init.zeros_(layer.bias)
```

وقتی که میخواستی`nn.Linear(512, 256)`时,PyTorch 默认 با استفاده از Kaiming یکپارچه ابتدایی. به همین دلیل اکثر شبکه های ساده فقط کار می کنند - PyTorch 已经做了正确选择. اما وقتی شما معماری سفارشی را می سازید، یا به بیش از 20 لایه می روید، شما نیاز به درک آنچه که در حال انجام است، و ممکن است نیاز به پوشش تنظیمات默认 داشته باشید.

براي ترانسفورماتورها مدل هاي HuggingFace معمولاً درشون مي مونده`_init_weights`方法中处理初期化── GPT-2 实现会按$1/\sqrt{N}$缩放 باقیمانده پیش بینی ها―― اگر از صفر شروع به ساخت ترانسفورماتور کنید، نیاز به خود اضافه کردن این نکته است―

## تحویلش بده
本课会产出:
- `outputs/prompt-init-strategy.md`-- یک شروع کردن وزن برای تشخیص 问题并推正确策略

## تمرین
1. 添加 شروع کردن LeCun$\mathrm{Var} = 1/\text{fan}_{\text{in}}$, برای فعال کردن SELU 设计) ・运行 50 لایه آزمایش، با استفاده از LeCun init + tanh,并与Xavier + tanh对比──

2. 实现 مقیاس گذاری باقیمانده GPT-2:                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   $1/\sqrt{2N}$△分别在有规模和无规模的情况下运行50层,测量残留大小 增多多快

3. 创建 یک "تحقیق سلامت init" 函数، ابعاد لایه شبکه گیرنده و نوع فعال سازی، سپس پیشنهاد صحیح ابتدایی، و در حال حاضر init خواهد منجر به مشکل زمانی هشدار دادن.

4. استفاده کنید$\text{fan} _{\text{in}} = 16$با$\text{fan} _{\text{in}} = 1024$运行实验──Xavier 和 Kaiming 会适配 fan_in,但随机 init 不会──展示 با تغییر لایه,工和断之间的差距如何扩大──

5. 实现 orthogonal initialisation ((تولید یک ماتریس تصادفی، محاسبه SVD آن، با استفاده از ماتریس orthogonal U) ―― با 50 لایه شبکه های ReLU 中的 Kaiming 进行比较。

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Weight initialization | “随机设置 starting weights” | 选择 initial weight values 的策略，它决定一个 network 是否有可能训练 |
| Symmetry breaking | “让 neurons 变得不同” | 使用 random initialization 确保 neurons 学习不同 features，而不是计算完全相同的函数 |
| Fan-in | “一个 neuron 的 inputs 数量” | incoming connections 的数量，它决定 input variance 如何在 weighted sum 中累积 |
| Fan-out | “一个 neuron 的 outputs 数量” | outgoing connections 的数量，与在 Backpropagation 期间维持 Gradient variance 有关 |
| Xavier/Glorot init | “sigmoid initialization” | $\mathrm{Var}(w) = 2/(\text{fan} _{\text{in}} + \text{fan} _{\text{out}})$，旨在通过 sigmoid 和 tanh activations 保持 variance |
| Kaiming/He init | “ReLU initialization” | $\mathrm{Var}(w) = 2/\text{fan}_{\text{in}}$，考虑了 ReLU 会将一半 activations 置零 |
| Variance propagation | “signals 如何在 layers 中增长或缩小” | 基于 weight scale，逐层分析 activation variance 如何变化的数学分析 |
| Residual scaling | “GPT-2 的 init trick” | 将 residual connection weights 按 $1/\sqrt{2N}$ 缩放，以防止 variance 在 $N$ 个 transformer layers 中增长 |
| Dead network | “什么都训练不了” | 一个因 initialization 不佳而导致所有 Gradients 为 zero 或所有 activations 饱和的 network |
| Exploding activations | “数值走向 infinity” | 当 weight variance 过高时，activation magnitudes 会在 layers 中指数级增长 |

## 延伸阅读
- گلورت و بنگیو، "فهامیدن مشکل آموزش شبکه های عصبی عمیق" (2010) -- 原始 Xavier initialisation 论文,包含变化分析
- او و همکارانش، "گوشی عمیق به اصلاحات" (2015) -- آغاز به کارگیری برای شبکه های ReLU از Kaiming
- رادفورد و همکاران، "نمادها زبان یادگیری چند وظیفه بدون نظارت هستند" (2019) -- GPT-2 论文، که شامل شروع کردن مقیاس گذاری باقیمانده است
- میشکین و ماتاس، "همه چیزی که نیاز دارید یک ابتدایی خوب است" (2016) -- یک روش ابتدایی واحد-فرق لایه، یک روش در مقایسه با حل فاکتور
