# برنامه های یادگیری و گرم شدن

> سرعت یادگیری تنها مهم ترین پارامتر است، نه معماری، نه اندازه مجموعه داده، نه عملکرد فعال سازی، نه سرعت یادگیری، اگر چیزی بدو ن调، آن را调.

**类型：**ساخت و ساز
**语言：**پایتون، تایپ اسکریپت
**先修：**درس 03.06 (تویزی کننده ها) ، درس 03.08 (تولید وزن)
**时间：**حدود 90 دقیقه

## هدف یادگیری

- از صفر به دست آوردن ثابت٬ مرحله تجزیه٬ جوش کردن٬ گرم شدن + جوش و برنامه های سرعت یادگیری یک چرخه
- 演示 یادگیری نرخ 选择的三种失败模式: انحراف (过高)  توقف (过低)  نوسان (过低)  عدم انحلال (没有衰退)
- توضیح اینکه چرا Optimizer مبتنی بر آدم نیاز به گرم شدن دارد و اینکه چگونه آموزش های اولیه را ثابت می کند
- در مقایسه با تمام پنج برنامه در یک وظیفه، سرعت تراکم، و برای بودجه آموزش مشخص شده

## 问题

                                                                                                                                                                                                                                                              

بهترین نرخ یادگیری غیر معمول است. این در طول تمرین تغییر می کند. ابتدا، شما می خواهید با استفاده از فضای سریع و سریع آموزش کنید.

过去三年发表的每个主流模型都使用了学习率表――Llama 3 使用峰值 lr=3e-4,2000 个加热步骤,并通过宇宙衰变 衰减到3e-5――GPT-3 使用 lr=6e-4,并进行加热375 میلیون توکن 上――这些不是随意选择――它们是花费数百万美元的大规模超参数扫描的结果――

شما نیاز به درک برنامه ها دارید، چون ارزش پیش فرض به طور قطع برای مشکل شما مناسب نیست. وقتی شما یک مدل پیش از آموزش را خوب تنظیم می کنید، برنامه درست متفاوت از تمرین صفر است. وقتی شما اندازه دسته را افزایش می دهید، دوره گرمایش نیز نیاز به تغییر دارد.

## 概念

### نرخ یادگیری مداوم

ساده ترين روش... انتخاب يک عدد، هر قدم با آن استفاده ميکني

```math
\text{lr}(t) = \text{lr}_0
```

很少是最优的──它要么对训练末期来说太高 (((在最小 附近振荡) ),要么对训练初步来说太低 ((在小步上浪费计算) ──对小模型和调试来说也可以──对任何需要训练超过一小时的任务都是糟糕的选择──

### مرحله انحلال

از روش قدیمی ResNet 时代 ︎ در دوره های ثابت ︎ بر اساس یک عامل معمولاً 10x) کاهش نرخ یادگیری

```math
\text{lr}(t) = \text{lr}_0 \cdot \gamma^{\lfloor \text{epoch} / \text{step\_size} \rfloor}
```

در میان آنها$\gamma = 0.1$且 step_size = 30 表示:lr هر 30 دوره 降低 10x──ResNet-50 就用了这个-- lr=0.1,在30、60 和 90 دوره 降低 10x──

问题是: بهترین انحلال 点取决于数据集和架构――转到另一个问题,就需要重新调调什么时降低――转变也很突然--当速度突然变时,Loss可能会峰――

### کوزین آنلینگ

بر اساس خم خميس، از بالاترين نرخ یادگیری به حداقل ارزش:

```math
\text{lr}(t) = \text{lr}_{\min} + 0.5 \cdot (\text{lr}_{\max} - \text{lr}_{\min}) \cdot \left(1 + \cos\left(\frac{\pi t}{T}\right)\right)
```

در میان آنها$t$قدم اولش$T$همه قدم ها

وقتی$t=0$时,cosine 项为1,所以 $\text{lr} = \text{lr} _{\max}$✿ حالا$t=T$时,cosine 项为 -1,所以 $\text{lr} = \text{lr} _{\min}$                                                                                                                                                                                                                                                              

این انتخاب مورد نظر بیشتر تمرینات مدرن است.$\text{lr} _{\max}$و$\text{lr} _{\min}$ بدون نیاز به تنظیم پارامترهای بالا شکل کوسین  مطابق با تجربه مشاهده: بیشتر یادگیری در مرحله تمرین اتفاق می افتد -  در این مرحله کلیدی، شما می خواهید اندازه مرحله  منطقی

### چرا بايد از شروع کوچولو شروع کني؟

آدم و سایر بهینه سازی سازنده ها به طور مداوم تخمین می زنند که متوسط درجه و تفاوت در مرحله 0 است. این تخمین ها به طور اولیه به طور صفر آغاز می شوند. چند تا از آخرین به روزرسانی های درجه بندی بر اساس آمار بسیار ضعیف، اگر میزان یادگیری شما در این مدت بسیار بالا باشد، مدل می تواند گام های بزرگی و نامطلوب را طی کند.

گرم شدن می تواند این مشکل را حل کند. ابتدا از یک نرخ یادگیری بسیار کوچک شروع می شود. معمولاً lr_max / warmup_steps، حتی برای صفر) و سپس شروع می شود.$N$مرحله هاي بين خطي به سمت بالا$\text{lr}_{\max}$وقتی به سرعت کامل یادگیری رسید، آمار آدم ثابت شد.

```math
\text{lr}(t) = \text{lr}_{\max} \cdot \frac{t}{\text{warmup\_steps}} \quad \text{当 } t < \text{warmup\_steps}
```

گرمایش معمولی: 1-5% از مراحل آموزش کل. Llama 3 آموزش حدود 1.8 تریلیون توکن را انجام داد. گرمایش 2000 مرحله را انجام داد. GPT-3 در 375 میلیون توکن بالا گرمایش انجام داد.

### گرم شدن خطی + تجزیه کوزین

现代默认方案―― اول خطی به بالا، سپس با تجزیه کوسین:

```
if t < warmup_steps:
    lr(t) = lr_max * (t / warmup_steps)
else:
    progress = (t - warmup_steps) / (total_steps - warmup_steps)
    lr(t) = lr_min + 0.5 * (lr_max - lr_min) * (1 + cos(pi * progress))
```

این همان Llama、GPT、PaLM 和大多数现代Transformers استفاده از方案。 گرم شدن 防止早期不稳定──کوسین تجزیه 让模型 收到良好的最小──

### سیاست چرخه ی 1

کشف لزلی اسمیت (Leslie Smith) در نیمه اول تمرین، نرخ یادگیری را از سطح پایین به سطح بالا، دوباره در نیمه دوم کاهش می دهد.

理论是: نرخ یادگیری بالا 会通过 مسیر بهینه سازی در داخل اضافه شدن به صدا برای ایجاد رول تنظیمات. 模型 در مرحله بالا 阶段会探索 بیشتر منظر خسارت, تا به دنبال زیرزمانی بهتر باشد.

```
Phase 1 (0 to T/2):    lr ramps from lr_max/25 to lr_max
Phase 2 (T/2 to T):    lr ramps from lr_max to lr_max/10000
```

در بودجه ی ثابت حساب کردن، زیر، چرخه ی معمولاً سریع تر از کُسینس آنلینگ است.

### جدول 形状

```mermaid
graph LR
    subgraph "Constant"
        C1["lr"] --- C2["lr"] --- C3["lr"]
    end

    subgraph "Step Decay"
        S1["0.1"] --- S2["0.1"] --- S3["0.01"] --- S4["0.001"]
    end

    subgraph "Cosine Annealing"
        CS1["lr_max"] --> CS2["gradual"] --> CS3["steep"] --> CS4["lr_min"]
    end

    subgraph "Warmup + Cosine"
        WC1["0"] --> WC2["lr_max"] --> WC3["cosine"] --> WC4["lr_min"]
    end
```

###  تصمیم گیری

```mermaid
flowchart TD
    Start["Choosing a LR schedule"] --> Know{"Know total<br/>training steps?"}

    Know -->|"Yes"| Budget{"Compute budget?"}
    Know -->|"No"| Constant["Use constant LR<br/>with manual decay"]

    Budget -->|"Large (days/weeks)"| WarmCos["Warmup + Cosine Decay<br/>(Llama/GPT default)"]
    Budget -->|"Small (hours)"| OneCycle["1cycle Policy<br/>(fastest convergence)"]
    Budget -->|"Moderate"| Cosine["Cosine Annealing<br/>(safe default)"]

    WarmCos --> Warmup["Warmup = 1-5% of steps"]
    OneCycle --> FindLR["Find lr_max with LR range test"]
    Cosine --> MinLR["Set lr_min = lr_max / 10"]
```

### 已发表的模型 中的真实数值

```mermaid
graph TD
    subgraph "Published LR Configs"
        L3["Llama 3 (405B)<br/>Peak: 3e-4<br/>Warmup: 2000 steps<br/>Schedule: Cosine to 3e-5"]
        G3["GPT-3 (175B)<br/>Peak: 6e-4<br/>Warmup: 375M tokens<br/>Schedule: Cosine to 0"]
        R50["ResNet-50<br/>Peak: 0.1<br/>Warmup: none<br/>Schedule: Step decay x0.1 at 30,60,90"]
        B["BERT (340M)<br/>Peak: 1e-4<br/>Warmup: 10K steps<br/>Schedule: Linear decay"]
    end
```


```figure
lr-schedule
```

## ساختش

### 步骤1:کارنامه

هر تابع  دریافت مرحله قبلی،并 بازگشت به سرعت یادگیری در مرحله بعدی.

```python
import math


def constant_schedule(step, lr=0.01, **kwargs):
    return lr


def step_decay_schedule(step, lr=0.1, step_size=100, gamma=0.1, **kwargs):
    return lr * (gamma ** (step // step_size))


def cosine_schedule(step, lr=0.01, total_steps=1000, lr_min=1e-5, **kwargs):
    if step >= total_steps:
        return lr_min
    return lr_min + 0.5 * (lr - lr_min) * (1 + math.cos(math.pi * step / total_steps))


def warmup_cosine_schedule(step, lr=0.01, total_steps=1000, warmup_steps=100, lr_min=1e-5, **kwargs):
    if total_steps <= warmup_steps:
        return lr * (step / max(warmup_steps, 1))
    if step < warmup_steps:
        return lr * step / warmup_steps
    progress = (step - warmup_steps) / (total_steps - warmup_steps)
    return lr_min + 0.5 * (lr - lr_min) * (1 + math.cos(math.pi * progress))


def one_cycle_schedule(step, lr=0.01, total_steps=1000, **kwargs):
    mid = max(total_steps // 2, 1)
    if step < mid:
        return (lr / 25) + (lr - lr / 25) * step / mid
    else:
        progress = (step - mid) / max(total_steps - mid, 1)
        return lr * (1 - progress) + (lr / 10000) * progress
```

### مرحله 2: تمام برنامه ها را مشاهده کنید

 یک نقشه مبتنی بر متن چاپ کنید، نشان دادن هر برنامه در روند آموزش تغییر می کند

```python
def visualize_schedule(name, schedule_fn, total_steps=500, **kwargs):
    steps = list(range(0, total_steps, total_steps // 20))
    if total_steps - 1 not in steps:
        steps.append(total_steps - 1)

    lrs = [schedule_fn(s, total_steps=total_steps, **kwargs) for s in steps]
    max_lr = max(lrs) if max(lrs) > 0 else 1.0

    print(f"\n{name}:")
    for s, lr_val in zip(steps, lrs):
        bar_len = int(lr_val / max_lr * 40)
        bar = "#" * bar_len
        print(f"  Step {s:4d}: lr={lr_val:.6f} {bar}")
```

### مرحله 3: آموزش شبکه

در مجموعه داده های دایره بالا از یک شبکه دو لایه ساده استفاده می کنیم، همان چیزی که چند کلاس قبل بود، اما این بار برنامه را تغییر دادیم.

```python
import random


def sigmoid(x):
    x = max(-500, min(500, x))
    return 1.0 / (1.0 + math.exp(-x))


def relu(x):
    return max(0.0, x)


def relu_deriv(x):
    return 1.0 if x > 0 else 0.0


def make_circle_data(n=200, seed=42):
    random.seed(seed)
    data = []
    for _ in range(n):
        x = random.uniform(-2, 2)
        y = random.uniform(-2, 2)
        label = 1.0 if x * x + y * y < 1.5 else 0.0
        data.append(([x, y], label))
    return data


def train_with_schedule(schedule_fn, schedule_name, data, epochs=300, base_lr=0.05, **kwargs):
    random.seed(0)
    hidden_size = 8
    total_steps = epochs * len(data)

    std = math.sqrt(2.0 / 2)
    w1 = [[random.gauss(0, std) for _ in range(2)] for _ in range(hidden_size)]
    b1 = [0.0] * hidden_size
    w2 = [random.gauss(0, std) for _ in range(hidden_size)]
    b2 = 0.0

    step = 0
    epoch_losses = []

    for epoch in range(epochs):
        total_loss = 0
        correct = 0

        for x, target in data:
            lr = schedule_fn(step, lr=base_lr, total_steps=total_steps, **kwargs)

            z1 = []
            h = []
            for i in range(hidden_size):
                z = w1[i][0] * x[0] + w1[i][1] * x[1] + b1[i]
                z1.append(z)
                h.append(relu(z))

            z2 = sum(w2[i] * h[i] for i in range(hidden_size)) + b2
            out = sigmoid(z2)

            error = out - target
            d_out = error * out * (1 - out)

            for i in range(hidden_size):
                d_h = d_out * w2[i] * relu_deriv(z1[i])
                w2[i] -= lr * d_out * h[i]
                for j in range(2):
                    w1[i][j] -= lr * d_h * x[j]
                b1[i] -= lr * d_h
            b2 -= lr * d_out

            total_loss += (out - target) ** 2
            if (out >= 0.5) == (target >= 0.5):
                correct += 1
            step += 1

        avg_loss = total_loss / len(data)
        accuracy = correct / len(data) * 100
        epoch_losses.append(avg_loss)

    return epoch_losses
```

### مرحله 4: تمام جدول ها را مقایسه کنید

با استفاده از هر برنامه  آموزش در یک شبکه,并比较最终 Loss 和 konvergence 行为

```python
def compare_schedules(data):
    configs = [
        ("Constant", constant_schedule, {}),
        ("Step Decay", step_decay_schedule, {"step_size": 15000, "gamma": 0.1}),
        ("Cosine", cosine_schedule, {"lr_min": 1e-5}),
        ("Warmup+Cosine", warmup_cosine_schedule, {"warmup_steps": 3000, "lr_min": 1e-5}),
        ("1cycle", one_cycle_schedule, {}),
    ]

    print(f"\n{'Schedule':<20} {'Start Loss':>12} {'Mid Loss':>12} {'End Loss':>12} {'Best Loss':>12}")
    print("-" * 70)

    for name, schedule_fn, extra_kwargs in configs:
        losses = train_with_schedule(schedule_fn, name, data, epochs=300, base_lr=0.05, **extra_kwargs)
        mid_idx = len(losses) // 2
        best = min(losses)
        print(f"{name:<20} {losses[0]:>12.6f} {losses[mid_idx]:>12.6f} {losses[-1]:>12.6f} {best:>12.6f}")
```

### 步骤 5:LR 过高 vs 过低

演示三种失败模式:过高(اختلاف) 过低(爬行) و刚刚好。

```python
def lr_sensitivity(data):
    learning_rates = [1.0, 0.1, 0.01, 0.001, 0.0001]

    print("\nLR Sensitivity (constant schedule, 100 epochs):")
    print(f"  {'LR':>10} {'Start Loss':>12} {'End Loss':>12} {'Status':>15}")
    print("  " + "-" * 52)

    for lr in learning_rates:
        losses = train_with_schedule(constant_schedule, f"lr={lr}", data, epochs=100, base_lr=lr)
        start = losses[0]
        end = losses[-1]

        if end > start or math.isnan(end) or end > 1.0:
            status = "DIVERGED"
        elif end > start * 0.9:
            status = "BARELY MOVED"
        elif end < 0.15:
            status = "CONVERGED"
        else:
            status = "LEARNING"

        end_str = f"{end:.6f}" if not math.isnan(end) else "NaN"
        print(f"  {lr:>10.4f} {start:>12.6f} {end_str:>12} {status:>15}")
```

## استفاده کن

پيتورچ در`torch.optim.lr_scheduler`در این باره برنامه ریزی شده:

```python
import torch
import torch.optim as optim
from torch.optim.lr_scheduler import CosineAnnealingLR, OneCycleLR, StepLR

model = nn.Sequential(nn.Linear(10, 64), nn.ReLU(), nn.Linear(64, 1))
optimizer = optim.Adam(model.parameters(), lr=3e-4)

scheduler = CosineAnnealingLR(optimizer, T_max=1000, eta_min=1e-5)

for step in range(1000):
    loss = train_step(model, optimizer)
    scheduler.step()
```

برای گرم شدن + کوسین، از برنامه ريزي lambda استفاده کن يا از HuggingFace استفاده کن`get_cosine_schedule_with_warmup`:

```python
from transformers import get_cosine_schedule_with_warmup

scheduler = get_cosine_schedule_with_warmup(
    optimizer,
    num_warmup_steps=2000,
    num_training_steps=100000,
)
```

HuggingFace عملکردی است که بیشتر Llama و GPT سکریپ های تنظیم دقیق استفاده می شود.

## تحویلش بده

本课会产出:
- `outputs/prompt-lr-schedule-advisor.md`-- یک پرامپ، برای استفاده بر اساس تنظیمات تمرین شما توصیه می شود  مناسب برنامه یادگیری نرخ و فرامیتر

## تمرین

1. 实现 انحلال نمایی:$\text{lr}(t) = \text{lr}_0 \cdot \gamma^t$، از جمله$\gamma = 0.999$在圆数据集 上与kosine annealing比较

2. 实现 یادگیری در مقیاس آزمون ((Leslie Smith): آموزش چند صد قدم، در عین حال LR از 1e-7 شاخص افزایش به 1。 نقشه Loss در مقابل LR。 بهترین优 Max LR 位于 Loss 开始增加之前。

3. استفاده از گرم کردن + کوسین  تمرین، اما تغییر گرم کردن 长度:总步骤的 0%、1%、5%、10%、20%──找到训练最稳定的甜点──

4. 实现带 گرم شروع مجدد                                                                                                                                                                                                                                                            $T$مراحل یادگیری را تغییر می دهد$\text{lr}_{\max}$بعد دوباره خراب میشه. در تمرینات طولانی تر با استاندارد مقایسه میشه.

5. 构建 یک جدول جراح, نظارت آموزش Loss, و در Loss 稳定时自动自动自暖化 转换到 cosine; اگر Loss Plateau 太久,则降低 lr。

## 关键术语

| Term | 人们通常怎么说 | 它真正的含义 |
|------|----------------|----------------------|
| Learning rate | “model 学得有多快” | 用来乘以 Gradient、决定参数更新大小的标量 |
| Schedule | “随时间改变 LR” | 将 training step 映射到 learning rate 的 function，旨在优化 convergence |
| Warmup | “从小 LR 开始” | 在最初 $N$ steps 中，将 LR 从接近零 linearly ramp 到目标值，以稳定 Optimizer 统计量 |
| Cosine annealing | “平滑 LR decay” | 在训练过程中，让 LR 按 cosine 曲线从 $\text{lr} _{\max}$ 降低到 $\text{lr} _{\min}$ |
| Step decay | “在 milestones 降低 LR” | 在固定 epoch intervals，将 LR 乘以一个因子（通常是 0.1） |
| 1cycle policy | “先上后下” | Leslie Smith 的方法：在单个 cycle 中将 LR 先 ramp up 再 ramp down，以获得更快 convergence |
| LR range test | “找到最佳 learning rate” | 在短时间训练中逐步增加 LR，以找到 Loss 开始 diverge 的数值 |
| Cosine with warm restarts | “重置并重复” | 周期性地将 LR 重置为 $\text{lr} _{\max}$，并再次 decay（SGDR） |
| Eta min | “LR 的下限” | schedule 最终 decay 到的最小 learning rate |
| Peak learning rate | “最大 LR” | 训练过程中达到的最高 LR，通常出现在 warmup 之后 |

## 延伸阅读

- لوشچیلوف و هاتر، "SGDR: کاهش درجه Stochastic با شروع گرم" (2017) -- 引入了 cosine annealing 和 گرم شروع مجدد
- اسمیت، "سپر کنوگرنس: آموزش بسیار سریع شبکه های عصبی با استفاده از نرخ یادگیری بزرگ" (2018) -- سیاست یک چرخه 论文
- Touvron et al., "لاما 2: بنیاد باز و مدل های چت خوب تنظیم شده" (2023) -- 记录了大规模使用的热点+کشمیلی جدول
- Goyal et al., "دستقینی، بزرگ SGD: آموزش ImageNet در 1 ساعت" (2017) -- آموزش دسته بزرگ ٬ قانون مقیاس خطی 和 گرم شدن
