# بهینه سازی

> آموزش شبکه عصبی، اساساً به دنبال حداقل نقطه در دره است.

**Type:** Build
**Language:**پیتون
**Prerequisites:** Phase 1, Lessons 04-05 (Derivatives, Gradients)
**Time:** ~75 minutes

## هدف یادگیری
- از صفر به دست آوردن کاهش گرادینت وانیل٬ همراه با حرکت، و همچنین آدم
- مقایسه عملکرد روزنبروک بالا از بهینه سازی 收表现,并解释为什么 آدم会为每一个重量自适应调整学习率
- 区分 مخلوط با غیر مخلوط زمین شناسی از دست دادن,并解释 نقطه سیله در بلند维空间中的作用
- 配置 برنامه های یادگیری سرعت ((خطای تجزیه٬سرکخوری٬حرارتی) برای ارتقاء ثبات آموزش

## 问题
شما یک تابع از دست دادن دارید. به شما می گوید که مدل اشتباه دارد. شما دارای درجه بندی هستید. آنها به شما می گویند که این امر باعث می شود از دست دادن بدتر شود.

بهترین روش ساده: حرکت در جهت برعکس به سمت درجه بندی است. با استفاده از یک عدد به نام نرخ یادگیری، سرعت یادگیری را کاهش می دهد. این کاهش درجه بندی است و واقعاً موثر است. اما نرخ یادگیری بسیار زیاد است. شما به طور مستقیم از سراسر دره عبور می کنید و بین دو طرف به عقب می روید.

هر بهینه ساز در آموزش عمیق، به یک سوال پاسخ می دهد: چگونه سریعتر و قابل اعتمادتر به پایین دره برسیم؟

## 概念
### بهینه سازی چه معنایی دارد

بهینه سازی در جستجوی مقدار ورودی می باشد که می تواند باعث کاهش یا حداکثر شدن تابع شود. در یادگیری ماشین، این تابع وزن مدل است.

```
minimize L(w) where:
  L = loss function
  w = model weights (could be millions of parameters)
```

### نشت درجه ای (وانیل)

                                                                                                                                                                                                                                                              

```math
w = w - \text{lr} \cdot \text{gradient}
```

اینه که یه خط کامل

```mermaid
graph TD
    A["* Starting point (high loss)"] --> B["Moving downhill, against the gradient"]
    B --> C["Approaching minimum"]
    C --> D["o Minimum (low loss)"]
```

### سرعت یادگیری: مهم ترین پارامتر

سرعت یادگیری کنترل می کند.

```mermaid
graph LR
    subgraph TooLarge["Too Large (lr = 1.0)"]
        A1["Step 1"] -->|overshoot| A2["Step 2"]
        A2 -->|overshoot| A3["Step 3"]
        A3 -->|diverging| A4["..."]
    end
    subgraph TooSmall["Too Small (lr = 0.0001)"]
        B1["Step 1"] -->|tiny step| B2["Step 2"]
        B2 -->|tiny step| B3["Step 3"]
        B3 -->|10,000 steps later| B4["Minimum"]
    end
    subgraph JustRight["Just Right (lr = 0.01)"]
        C1["Start"] --> C2["..."] --> C3["Converged in ~100 steps"]
    end
```

هیچ فرمولی وجود ندارد که می تواند به طور مستقیم نرخ یادگیری درست را ارائه دهد. شما نیاز به آزمایش برای پیدا کردن آن دارید.

### SGD vs دسته vs دسته کوچک

کاهش گرادینت وانیل در مرحله بعدی، در کل مجموعه داده ها به عنوان درجه بندی محاسبه می شود. این به عنوان کاهش گرادینت دسته بندی نامیده می شود.

کاهش گرادینتی استوکاستیک (SGD) در یک نمونه ی منحصر به فرد محاسبه می شود.

کاهش گرادینت دسته کوچک 折中处理。先在一个小批量 (32、64、128、256 个样本) 上计算 Gradient,然后更新。 این در واقع روش واقعی استفاده شده در میان همه افراد است。

| Variant | Batch size | Gradient quality | Speed per step | Noise |
|---------|-----------|-----------------|---------------|-------|
| Batch GD | 整个 dataset | 精确 | 慢 | 无 |
| SGD | 1 个样本 | 噪声很大 | 快 | 高 |
| Mini-batch | 32-256 | 良好估计 | 均衡 | 中等 |

SGD و صدای در میان دسته کوچک اشکال ندارد. این به فرار از سطوح پایین حداقل محلی و نقاط صندلی کمک می کند.

### حرکت: توپ کوچکی که به سمت کوه پایین می چرخد

کاهش گرادینت وانیل فقط به گرادینت فعلی نگاه کنید. اگر گرادینت به شکل نوسانات باشد، پیشرفت بسیار کند خواهد بود.

```math
\begin{aligned}
v &= \beta \cdot v + \text{gradient} \\
w &= w - \text{lr} \cdot v
\end{aligned}
```

类比是: یک توپ به سمت کوه زیر چرخد. آن را نمی کند در هر کمبوم بالا و متوقف و دوباره شروع شود. آن را در جهت های هماهنگ سرعت جمع آوری و خنثی لرزه.

```mermaid
graph TD
    subgraph Without["Without Momentum (zigzag, slow)"]
        W1["Start"] -->|left| W2[" "]
        W2 -->|right| W3[" "]
        W3 -->|left| W4[" "]
        W4 -->|right| W5[" "]
        W5 -->|left| W6[" "]
        W6 --> W7["Minimum"]
    end
    subgraph With["With Momentum (smooth, fast)"]
        M1["Start"] --> M2[" "] --> M3[" "] --> M4["Minimum"]
    end
```

`beta`(معمولاً 0.9) کنترل حفظ اطلاعات تاریخی زیادی دارد.

### آدم: نرخ یادگیری سازگار

وزن های مختلف نیاز به نرخ های یادگیری متفاوت دارد. بعضی از آنها باید به اندازه ی کمی وزن بیشتری کسب کنند. در نهایت، اگر آنها به اندازه ی زیادی وزن داشته باشند، باید به اندازه ی کمی وزن بیشتری کسب کنند.

آدم ((تقدير زمان سازنده) براي هر وزن دو تا چيز ديگه داره:

1. اولين لحظه$m$):درست متوسط در حال اجرا در درجه بندی ها (مانند حرکت)
2. لحظه دوم$v$):درجات مربع درجات متوسط

```math
\begin{aligned}
m &= \beta_1 \cdot m + (1 - \beta_1) \cdot \text{gradient} \\
v &= \beta_2 \cdot v + (1 - \beta_2) \cdot \text{gradient}^2 \\[4pt]
\hat{m} &= m / (1 - \beta_1^t) \quad \text{偏差校正} \\
\hat{v} &= v / (1 - \beta_2^t) \quad \text{偏差校正} \\[4pt]
w &= w - \text{lr} \cdot \hat{m} / (\sqrt{\hat{v}} + \epsilon)
\end{aligned}
```

از`sqrt(v_hat)`️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️

默认 هیپر پارامتر:`lr=0.001, beta1=0.9, beta2=0.999, epsilon=1e-8`این ارزش های متمایز برای اکثر مشکلات تاثیرگذار نیستند

### برنامه های نرخ یادگیری

定向学习率是一种折中──早期训练,你希望步子大一些,以便快速取得进展──训练后期,你希望步子小一些,以便在最小的附近精调──

برنامه های معمول:

| Schedule | Formula | Use case |
|----------|---------|----------|
| Step decay | $\text{lr} = \text{lr} \cdot \text{factor}$，每 $N$ 个 epochs 更新 | 简单，手动控制 |
| Exponential decay | $\text{lr} = \text{lr}_0 \cdot \text{decay}^t$ | 平滑降低 |
| Cosine annealing | $\text{lr} = \text{lr} _{\min} + 0.5 \cdot (\text{lr} _{\max} - \text{lr} _{\min}) \cdot (1 + \cos(\pi t / T))$ | Transformers，现代训练 |
| Warmup + decay | 线性上升，然后 decay | 大模型，防止早期不稳定 |

### مخلوط با غیر مخلوط

عملکرد مخروط  هیچ حداقل محلی بد نیست: هر حداقل محلی حداقل جهانی است. برای وجود حداقل عملکرد مخروط، نرخ یادگیری  کافی کوچک است.$f(x) = x^2$این نوع مربع هم خم و حداقل هم منحصر به فرد است.

عملکردهای از دست دادن شبکه عصبی غیر متناوب هستند. آنها دارای بسیاری از حداقل های محلی هستند.

```mermaid
graph LR
    subgraph Convex["Convex: One valley, one answer"]
        direction TB
        CV1["High loss"] --> CV2["Global minimum"]
    end
    subgraph NonConvex["Non-convex: Multiple valleys, saddle points"]
        direction TB
        NC1["Start"] --> NC2["Local minimum"]
        NC1 --> NC3["Saddle point"]
        NC1 --> NC4["Global minimum"]
    end
```

در عمل، حداقل های محلی در شبکه های عصبی بالا بسیار کمی مشکل واقعی هستند. اکثر حداقل های محلی ارزش از دست دادن آنها به حداقل جهانی نزدیک است.

### تصویربرداری از منظر از دست رفته

از دست دادن یک تابع از تمام وزن است. برای یک مدل که دارای 100 میلیون وزن است، منظره از دست دادن در 1,000,000,000 维空间 وجود دارد. ما از طریق انتخاب دو جهت تصادفی در فضای وزن، و در امتداد این جهت ها، از دست دادن یک سطح 2D برای مشاهده می کنیم.

```mermaid
graph TD
    HL["High loss region"] --> SP["Saddle point"]
    HL --> LM["Local minimum"]
    SP --> LM
    SP --> GM["Global minimum"]
    LM -.->|"shallow barrier"| GM
    style HL fill:#ff6666,color:#000
    style SP fill:#ffcc66,color:#000
    style LM fill:#66ccff,color:#000
    style GM fill:#66ff66,color:#000
```

حداقل های تیز 泛化较差── حداقل های صاف 泛化较好── این نیز یکی از دلایل افزایش سرعت در دقت آزمون نهایی 上经常优于 آدم است: صدای آن از توقف مدل در حداقل های تیز جلوگیری می کند──


```figure
gradient-descent
```

## ساختش
### 步骤 1: یک عملکرد آزمون تعریف کنید

عملکرد روزنبروک یک معیار بهینه سازی کلاسیک است. حداقل آن در واقع (1, 1), در یک دره تنگ و پیچیده قرار دارد. به راحتی پیدا می شود اما به سختی در مسیر آن حرکت می کند.

```math
f(x, y) = (1 - x)^2 + 100 \cdot (y - x^2)^2
```

```python
def rosenbrock(params):
    x, y = params
    return (1 - x) ** 2 + 100 * (y - x ** 2) ** 2

def rosenbrock_gradient(params):
    x, y = params
    df_dx = -2 * (1 - x) + 200 * (y - x ** 2) * (-2 * x)
    df_dy = 200 * (y - x ** 2)
    return [df_dx, df_dy]
```

### 步骤 2: کاهش گرادینت وانیل

```python
class GradientDescent:
    def __init__(self, lr=0.001):
        self.lr = lr

    def step(self, params, grads):
        return [p - self.lr * g for p, g in zip(params, grads)]
```

### 步骤 3: SGD با حرکت

```python
class SGDMomentum:
    def __init__(self, lr=0.001, momentum=0.9):
        self.lr = lr
        self.momentum = momentum
        self.velocity = None

    def step(self, params, grads):
        if self.velocity is None:
            self.velocity = [0.0] * len(params)
        self.velocity = [
            self.momentum * v + g
            for v, g in zip(self.velocity, grads)
        ]
        return [p - self.lr * v for p, v in zip(params, self.velocity)]
```

### مرحله 4: آدم

```python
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

        self.m = [
            self.beta1 * m + (1 - self.beta1) * g
            for m, g in zip(self.m, grads)
        ]
        self.v = [
            self.beta2 * v + (1 - self.beta2) * g ** 2
            for v, g in zip(self.v, grads)
        ]

        m_hat = [m / (1 - self.beta1 ** self.t) for m in self.m]
        v_hat = [v / (1 - self.beta2 ** self.t) for v in self.v]

        return [
            p - self.lr * mh / (vh ** 0.5 + self.epsilon)
            for p, mh, vh in zip(params, m_hat, v_hat)
        ]
```

### 步骤 5: اجرا و مقایسه

```python
def optimize(optimizer, func, grad_func, start, steps=5000):
    params = list(start)
    history = [params[:]]
    for _ in range(steps):
        grads = grad_func(params)
        params = optimizer.step(params, grads)
        history.append(params[:])
    return history

start = [-1.0, 1.0]

gd_history = optimize(GradientDescent(lr=0.0005), rosenbrock, rosenbrock_gradient, start)
sgd_history = optimize(SGDMomentum(lr=0.0001, momentum=0.9), rosenbrock, rosenbrock_gradient, start)
adam_history = optimize(Adam(lr=0.01), rosenbrock, rosenbrock_gradient, start)

for name, history in [("GD", gd_history), ("SGD+M", sgd_history), ("Adam", adam_history)]:
    final = history[-1]
    loss = rosenbrock(final)
    print(f"{name:6s} -> x={final[0]:.6f}, y={final[1]:.6f}, loss={loss:.8f}")
```

预期输出:آدم 收最快──带动的 SGD 路径更平滑── وانیل GD در دره تنگدست پیشرفت کند٬

## استفاده کن
در عمل، از PyTorch یا JAX Optimizers استفاده کنید. آنها گروه های پارامترها را پردازش می کنند.

```python
import torch

model = torch.nn.Linear(784, 10)

sgd = torch.optim.SGD(model.parameters(), lr=0.01, momentum=0.9)
adam = torch.optim.Adam(model.parameters(), lr=0.001)
adamw = torch.optim.AdamW(model.parameters(), lr=0.001, weight_decay=0.01)

scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(adam, T_max=100)
```

经验法则:

- از آدم (در ابتدا) شروع شد.
- وقتی شما نیاز به بهترین دقت نهایی دارید و می توانید هزینه های ترمیم بیشتری را تحمل کنید، به SGD حرکت کنید
- به سمت ترانسفورماتورها استفاده کن آدم
- برای تمرینات بیش از چند دوره، همیشه از برنامه ی نرخ یادگیری استفاده کنید.
- اگر تمرین غیر مستحکم باشد، سرعت یادگیری را کاهش دهید. اگر تمرین کند باشد، آن را افزایش دهید.

## تحویلش بده
本课会产出一个用于选择合适优化器的提示──见 `outputs/prompt-optimizer-guide.md`

کلاس های بهینه سازی که در این ساخت ساخته شده اند در مرحله 3 دوباره ظاهر می شوند، و ما از صفر آموزش یک شبکه عصبی خواهیم داشت.

## تمرین
1. **Learning rate sweep.**در تابع روزنبروک 上 استفاده از نرخ یادگیری [0.0001, 0.0005, 0.001, 0.005, 0.01] 运行 وانیل گرادینت کاهش。 برای هر نرخ یادگیری,在 5000 步后绘图或打印最终损失──找到仍能收的最大学习率──

2. **Momentum comparison.**در تابع روزنبروک 上 استفاده از ارزش های پمنتوم [0.0, 0.5, 0.9, 0.99] 运行带动态的 SGD──跟踪每一步的损失──哪个动态值 收最快?哪个会超越?

3. **Saddle point escape.**定义函数 $f(x, y) = x^2 - y^2$(اصل نقطه در یک نقطه سیله) 〜 از (0.01, 0.01) 开始── مقایسه وانیل GD、带动态 SGD 和 آدم¬¬¬

4. **Implement learning rate decay.**برای کلاس GradientDescent 添加 جدول انحلال نمایی:`lr = lr_0 * 0.999^step` مقایسه عملکرد عملکرد Rosenbrock 上 استفاده از زوال با عدم استفاده از زوال

### 提示

**练习 1。**در هر مرحله از یادگیری، برای هر مرحله از ایجاد`GradientDescent(lr=...)`, با`rosenbrock`و`rosenbrock_gradient`یه شروع به انتقال`optimize` وقتی که از بین می رود، خسارت می افزاید یا تبدیل می شود`nan`حداقل ارزش واقع شده$(1, 1)$، خسارت به صفر

**练习 2。**برای هر ارزش ایجاد`SGDMomentum(momentum=m)`، هر گام بعد از دست دادن رو ثبت کن`find_convergence_step`سرعت مقایسه، و از طریق خسارت و تکرار افزایش و کاهش برای شناسایی بیش از هدف وضعیت

**练习 3。**写出梯度 $(2x, -2y)$, اجازه دهید سه دستگاه بهینه سازی از (0.01, 0.01)  شروع به کار کنید.$y$:使 $\lvert y \rvert$变大优化器就是逃离点的优化器──

**练习 4。**در`GradientDescent`中保存 `lr_0`و قدم شمارنده، در `step`内计算 `lr = lr_0 * 0.999 ** step`◊ 打印第0 步和第1000 步的学习率; آن را باید از `lr_0`降到约 $0.37 \times \text{lr}_0$

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Gradient descent | “Go downhill” | 通过减去按 learning rate 缩放后的 Gradient 来更新 weights。最基础的 Optimizer。 |
| Learning rate | “Step size” | 控制每次更新让 weights 移动多远的标量。太大会导致发散。太小会浪费计算。 |
| Momentum | “Keep rolling” | 将过去的 Gradients 累积到一个 velocity Vector 中。抑制震荡，并加速沿一致方向的移动。 |
| SGD | “Random sampling” | Stochastic gradient descent。用随机子集而不是完整 dataset 计算 Gradient。实践中几乎总是指 mini-batch SGD。 |
| Mini-batch | “A chunk of data” | 用于估计 Gradient 的一小部分训练数据（32-256 个样本）。平衡速度与 Gradient 准确性。 |
| Adam | “The default optimizer” | Adaptive Moment Estimation。跟踪每个 weight 的 Gradients 和 squared gradients 的 running averages，从而为每个 weight 提供自己的 learning rate。 |
| Bias correction | “Fix the cold start” | Adam 的 first 和 second moments 初始化为零。Bias correction 在早期步骤中通过除以 $(1 - \beta^t)$ 进行补偿。 |
| Learning rate schedule | “Change lr over time” | 在训练过程中调整 learning rate 的函数。早期大步，后期小步。 |
| Convex function | “One valley” | 任意 local minimum 都是 global minimum 的函数。Gradient descent 总能找到它。Neural Network losses 不是 convex。 |
| Saddle point | “Flat but not a minimum” | Gradient 为零，但在某些方向上是 minimum、在另一些方向上是 maximum 的点。高维空间中很常见。 |
| Loss landscape | “The terrain” | 在 weight space 上绘制出的 Loss function。通过沿两个随机方向切片来可视化。 |
| Convergence | “Getting there” | Optimizer 已到达一个继续更新也无法显著降低 Loss 的点。 |

## 延伸阅读
- [Sebastian Ruder: An overview of gradient descent optimization algorithms](https://ruder.io/optimizing-gradient-descent/)- برای تمام بهینه سازی های اصلی
- [Why Momentum Really Works (Distill)](https://distill.pub/2017/momentum/)- دید دید دید تعامل دینامیک حرکت
- [Adam: A Method for Stochastic Optimization (Kingma & Ba, 2014)](https://arxiv.org/abs/1412.6980)- کاغذ آدم اولیه، آسان و کوتاه
- [Visualizing the Loss Landscape of Neural Nets (Li et al., 2018)](https://arxiv.org/abs/1712.09913)-  نمایش کاغذ تیز در مقابل حداقل های صاف
