# عملکردهای از دست رفته

> شبکه عصبی شما یک پیش بینی انجام دهد. حقیقت اصلی پاسخ متفاوتی را می دهد.

**Type:** Build
**Languages:** Python
**Prerequisites:** Lesson 03.04 (Activation Functions)
**Time:** ~75 minutes

## هدف یادگیری

- از صفر تحقق MSE ̊بینار کراس انترپی ̊کتابی کراس انترپی و ضایعات متناقض (InfoNCE) و همچنین درجه بندی آنها
- 通过演示 برای تمام نمونه ها پیش بینی 0.5 از مدل شکست، توضیح دهید چرا MSE مناسب طبقه بندی نیست
- برچسب نرم کردن 应用于 عبور اندروپی,并 توصیف چگونگی جلوگیری از بیش از حد اعتماد به نفس پیش بینی
- برای بازگشت ◄ طبقه بندی دوگانه ◄ طبقه بندی چند طبقه و همچنین گنجاندن یادگیری وظیفه انتخاب صحیح عملکرد از دست دادن

## 问题

در مورد طبقه بندی  مدل MSE حداقل شده، با اطمینان نسبت به همه چیز پیش بینی می شود 0.5¬.

عملکرد ضرر تنها شیء بهینه سازی واقعی مدل است. نه دقت. نه نمره F1. نه هیچ متریک مدیر. بهینه سازی کننده درجه بندی عملکرد ضرر را می گیرد و وزن را تنظیم می کند تا این رقم را کوچک کند. اگر عملکرد ضرر چیزی را که واقعاً به شما اهمیت می دهد درک نکند، مدل به حداقل هزینه ریاضی برای برآورده کردن آن پیدا می کند، اما این روش تقریباً همیشه مورد نظر شما نیست.

در اینجا یک مثال خاص وجود دارد. شما یک طبقه بندی دوگانه دارید. وظایف. دو دسته، 50/50 تقسیم بندی. شما از MSE به عنوان یک ضرر استفاده می کنید. مدل برای هر ورودی از هر پیش بینی 0.5 است. متوسط MSE 0.25 است. این حداقل مقدار است که در شرایطی که هیچ چیز یاد نگرفته است ممکن است به آن برسد. این مدل هیچ توانایی تشخیصی ندارد، اما از نظر فنی می گوید که عملکرد ضرر شما را به حداقل رساند. پس از آن به عنوان یک کراس انترپی، یک مدل مجبور می شود پیش بینی را به سمت 0 یا 1 هدایت کند، زیرا -log0.5) = 0.693 بسیار بد است.

وضعیت نیز بدتر خواهد شد. در یادگیری خود نظارت، شما حتی هیچ برچسب ندارید. Contrastive Loss به طور کامل نشان دهنده یادگیری است: چه چیزی شبیه به چه چیزی متفاوت است و چه چیزی متفاوت است و چگونه باید از آن ها استفاده کنیم. Contrastive Loss 写错了, your Embeddings will collapse to one point.

## 概念

### خطای متوسط مربع (MSE)

انتخاب متذکر بازگشت: محاسبه تفاوت مربع بین ارزش پیش بینی و ارزش هدف و در تمام نمونه ها به طور متوسط

```math
\text{MSE} = \frac{1}{n} \sum (y_{\text{pred}} - y_{\text{true}})^2
```

چرا مربع مهم است: این به روش دوم مجازات اشتباهات بزرگ می کند. هزینه اشتباهات 2 4 برابر 1 است. هزینه اشتباهات 10 100 برابر است. این باعث می شود که MSE نسبت به نقاط جداسازی حساس باشد.

ارقام واقعی: اگر مدل شما قیمت خانه را پیش بینی کند، نسبت به اکثر خانه ها تفاوت دارد.$10,000，但对一栋豪宅偏差 $200 هزار دلار، MSE ميخواد تلاش کنه که يه خونه بزرگ رو درست کنه، ممکنه 99 تا خونه ديگه رو خراب کنه

MSE نسبت به ارزش پیش بینی درجه بندی:

```math
\frac{\partial \text{MSE}}{\partial y_{\text{pred}}} = \frac{2}{n} (y_{\text{pred}} - y_{\text{true}})
```

این در مورد بازگشت به عقب ماندگی یک ویژگی است، در مورد طبقه بندی یک مشکل است، شما می خواهید به پاسخ های مطمئن اما اشتباه مجازات شاخصی را انجام دهید، نه مجازات خطی)

### از دست دادن کرس-انترپی

عملکرد خسارت طبقه بندی٬ این از نظریه اطلاعات -- 衡量差 بین توزیع احتمال پیش بینی و توزیع واقعی٬

**Binary Cross-Entropy (BCE):**

```math
\text{BCE} = -\left(y \log(p) + (1 - y) \log(1 - p)\right)
```

در میان آنها$y$"ایست"$p$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

چرا؟$-\log(p)$تاثیر:当真标签是 1 且你预测 $p = 0.99$时,Loss 是 $-\log(0.99) = 0.01$✿当你预测 ✿$p = 0.01$时,Loss 是 $-\log(0.01) = 4.6$ این تفاوت ۴۶۰ برابر دلیل موثر اینترپی است.

داستان گريدينت هم يه داستان هست

```math
\frac{\partial \text{BCE}}{\partial p} = -\frac{y}{p} + \frac{1-y}{1-p}
```

وقتی$y = 1$و$p$接近零时, درجه ای$-1/p$، به سمت منفی و بی نهایت می روند. مدل یک سیگنال بزرگ برای اصلاح اشتباه می گیرد.$p$接近 1 时, درجه 很小──已经正确了,不需要修改──

**Categorical Cross-Entropy:**

با استفاده از طبقه بندی چند طبقه یک هدف

```math
\text{CCE} = -\sum_i y_i \log(p_i)
```

فقط واقعاً به دست آوردن خسارت ها$y_i$اگه 10 دسته باشه احتمال بدست آوردن درست دسته 0.1 باشه$-\log(0.1) = 2.3$اگر احتمال بدست آوردن کلاس درست 0.9 باشد،$-\log(0.9) = 0.105$❖ مدل می آموزد که کیفیت احتمال را به پاسخ درست متمرکز کند.

### چرا MSE به طبقه بندی نمی رسد

```mermaid
graph TD
    subgraph "Classification 上的 MSE"
        P1["对 class 1 预测 0.5<br/>MSE = 0.25"]
        P2["对 class 1 预测 0.9<br/>MSE = 0.01"]
        P3["对 class 1 预测 0.1<br/>MSE = 0.81"]
    end
    subgraph "Classification 上的 Cross-Entropy"
        C1["对 class 1 预测 0.5<br/>CE = 0.693"]
        C2["对 class 1 预测 0.9<br/>CE = 0.105"]
        C3["对 class 1 预测 0.1<br/>CE = 2.303"]
    end
    P3 -->|"MSE Gradient<br/>在饱和附近<br/>变平"| Slow["修正缓慢"]
    C3 -->|"CE Gradient<br/>在错误答案附近<br/>爆炸"| Fast["修正快速"]
```

وقتی پیش بینی نزدیک به 0 یا 1 时، MSE Gradient 会变平 (به خاطر سیگمائید 和) ◊$-\log$抵消了sigmoid's平面区域, در موقعیت های مورد نیاز به قوی ترین درجه داده شده.

### نرم کردن برچسب

标准 one-hot 标签会会说这是100%类3,其他类别都是0%――这是一个很强的断言――标签滑滑会软化它:

```math
\text{smooth\_label} = (1 - \alpha) \cdot \text{one\_hot} + \frac{\alpha}{\text{num\_classes}}
```

وقتی$\alpha = 0.1$且有 10 个类别时: هدف دیگر [0, 0, 1, 0, ...] نیست، بلکه [0.01, 0.01, 0.91, 0.01,...]。

چرا این کار می کند: یک تلاش برای عبور از مدل نرم ماکس 输出精确 1.0، نیاز به حرکت منطقی 推向无穷―― این منجر به اعتماد بیش از حد، آسیب به قابلیت عمومی سازی می شود، و باعث می شود مدل به سمت توزیع تغییر کند ضعیف―― لقب نرم کردن هدف را به 0.9 می محدود کند$\alpha = 0.1$时),让logits 保持在合理范围内──GPT 和大多数现代模型都会使用标签滑滑或其等价形式──

### خسارت های متناقض

没有标签.没有类别. فقط输入对和一个问题: آیا آنها شبیه هستند یا متفاوت؟

**SimCLR-style contrastive loss (NT-Xent / InfoNCE):**

取一张图像──创建 دو تقویت视图 收获,旋转,色动)──它们是正对 -它们应该有相似的嵌入──它们在批中的每张其他图像都会形成一个负对──它们应该有不同的嵌入──

```math
L = -\log \frac{\exp(\text{sim}(z_i, z_j) / \tau)}{\sum_k \exp(\text{sim}(z_i, z_k) / \tau)}
```

در میان آنها$\text{sim}()$هم شباهت همزاد$z_i$و$z_j$هم جفت مثبت، هم تلاش و هم پوشش تمام منفی ها$\tau$(درخت)  کنترل درجه ی تقسیم بندی ٬ درجه ی پایین تر = بیشتر سخت منفی = بیشتر شدید تقسیم بندی ٬

واقعاً عدد: اندازه دسته 256 به معنی هر جفت مثبت 255 عدد منفی داره$\tau = 0.07$(SimCLR 默认值) ✿ این ضرر به نظر می رسد که به نسبت شباهت نرم است - این امید دارد که شباهت جفت مثبت در تمام 256 گزینه بالاتر باشد.

**Triplet Loss:**

接收三个输入:نوار مثبت同一类别) 否定不同类别) 

```math
L = \max\left(0, d(\text{anchor}, \text{positive}) - d(\text{anchor}, \text{negative}) + \text{margin}\right)
```

مارژین (معمولا 0.2-1.0) ، حداقل فاصله بین مثبت و منفی وجود دارد. اگر منفی به اندازه کافی دور باشد، از دست دادن صفر است.

### از دست دادن تمرکز

استفاده شده در مجموعه داده های بی تعادل. استاندارد انترپی در برابر تمام نمونه های صحیح.

```math
\text{FL} = -\alpha (1 - p_t)^\gamma \log(p_t)
```

در میان آنها$p_t$احتمالي پيش بيني واقعي$\gamma$控制聚焦程度──当 $\gamma = 0$. . این استاندارده ی انترپی متقابل$\gamma = 2$(默认值)时:

- مثال ساده ($p_t = 0.9$): وزن$= (0.1)^2 = 0.01$✿ اساساً نادیده گرفته می شود✿
- نمونه سخت ($p_t = 0.1$): وزن$= (0.9)^2 = 0.81$✿ کامل ترین درجه ✿

از دست دادن فوکال توسط لین و همکاران مطرح شده است، برای تشخیص اشیاء، 99٪ از مناطق کاندیدایی پس زمینه هستند (نفی های آسان) ◊ بدون از دست دادن فوکال، مدل در نمونه های پس زمینه آسان غرق می شود، همیشه نمی تواند اشیاء را بررسی کند.

### عملکرد خسارت  تصمیم گیری树

```mermaid
flowchart TD
    Start["你的任务是什么？"] --> Reg{"Regression?"}
    Start --> Cls{"Classification?"}
    Start --> Emb{"学习 Embeddings?"}

    Reg -->|"是"| Outliers{"对离群点敏感？"}
    Outliers -->|"是，惩罚离群点"| MSE["使用 MSE"]
    Outliers -->|"否，对离群点鲁棒"| MAE["使用 MAE / Huber"]

    Cls -->|"Binary"| BCE["使用 Binary CE"]
    Cls -->|"Multi-class"| CCE["使用 Categorical CE"]
    Cls -->|"Imbalanced"| FL["使用 Focal Loss"]
    CCE -->|"过度自信？"| LS["添加 Label Smoothing"]

    Emb -->|"Paired data"| CL["使用 Contrastive Loss"]
    Emb -->|"Triplets available"| TL["使用 Triplet Loss"]
    Emb -->|"Large batch self-supervised"| NCE["使用 InfoNCE"]
```

### زمین شناسی از دست رفته

```mermaid
graph LR
    subgraph "Loss Surface 形状"
        MSE_S["MSE<br/>平滑抛物线<br/>单一最小值<br/>易于优化"]
        CE_S["Cross-Entropy<br/>错误答案附近陡峭<br/>正确答案附近平坦<br/>在需要的位置提供强 Gradient"]
        CL_S["Contrastive<br/>许多局部最小值<br/>依赖 batch 组成<br/>Temperature 控制尖锐程度"]
    end
    MSE_S -->|"最适合"| Reg2["Regression"]
    CE_S -->|"最适合"| Cls2["Classification"]
    CL_S -->|"最适合"| Emb2["Representation learning"]
```


```figure
cross-entropy-loss
```

## ساختش

### 步骤 1: MSE  و آن ها

```python
def mse(predictions, targets):
    n = len(predictions)
    total = 0.0
    for p, t in zip(predictions, targets):
        total += (p - t) ** 2
    return total / n

def mse_gradient(predictions, targets):
    n = len(predictions)
    grads = []
    for p, t in zip(predictions, targets):
        grads.append(2.0 * (p - t) / n)
    return grads
```

### 步骤 2:اینترپی دوگانه

log(0)  سوال است که واقعا وجود دارد.$\log(0) = -\infty$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

```python
import math

def binary_cross_entropy(predictions, targets, eps=1e-15):
    n = len(predictions)
    total = 0.0
    for p, t in zip(predictions, targets):
        p_clipped = max(eps, min(1 - eps, p))
        total += -(t * math.log(p_clipped) + (1 - t) * math.log(1 - p_clipped))
    return total / n

def bce_gradient(predictions, targets, eps=1e-15):
    grads = []
    for p, t in zip(predictions, targets):
        p_clipped = max(eps, min(1 - eps, p))
        grads.append(-(t / p_clipped) + (1 - t) / (1 - p_clipped))
    return grads
```

### مرحله 3: 带 Softmax  带 Softmax   带 Softmax  带 Softmax 带 Softmax 带 Softmax 带 Softmax 带 Softmax 带 Softmax 带 Softmax 带 Softmax 带 Softmax 带 Softmax 带 Softmax 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带 带

نرم ماکس به طور اولیه به احتمال تبدیل می شود. سپس ما بر اساس اهداف یک گرم، کرس آنترپی را محاسبه می کنیم.

```python
def softmax(logits):
    max_val = max(logits)
    exps = [math.exp(x - max_val) for x in logits]
    total = sum(exps)
    return [e / total for e in exps]

def categorical_cross_entropy(logits, target_index, eps=1e-15):
    probs = softmax(logits)
    p = max(eps, probs[target_index])
    return -math.log(p)

def cce_gradient(logits, target_index):
    probs = softmax(logits)
    grads = list(probs)
    grads[target_index] -= 1.0
    return grads
```

نرممکس + کرس اینترپی: برای کلاس های واقعی، این فقط یک احتمال پیش بینی است - 1), برای تمام کلاس های دیگر، این فقط یک احتمال پیش بینی است.

### مرحله 4: نرم کردن برچسب

```python
def label_smoothed_cce(logits, target_index, num_classes, alpha=0.1, eps=1e-15):
    probs = softmax(logits)
    loss = 0.0
    for i in range(num_classes):
        if i == target_index:
            smooth_target = 1.0 - alpha + alpha / num_classes
        else:
            smooth_target = alpha / num_classes
        p = max(eps, probs[i])
        loss += -smooth_target * math.log(p)
    return loss
```

### 步骤 5: ضایعات متناقض (InfoNCE)

```python
def cosine_similarity(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(x * x for x in b))
    if norm_a < 1e-10 or norm_b < 1e-10:
        return 0.0
    return dot / (norm_a * norm_b)

def contrastive_loss(anchor, positive, negatives, temperature=0.07):
    sim_pos = cosine_similarity(anchor, positive) / temperature
    sim_negs = [cosine_similarity(anchor, neg) / temperature for neg in negatives]

    max_sim = max(sim_pos, max(sim_negs)) if sim_negs else sim_pos
    exp_pos = math.exp(sim_pos - max_sim)
    exp_negs = [math.exp(s - max_sim) for s in sim_negs]
    total_exp = exp_pos + sum(exp_negs)

    return -math.log(max(1e-15, exp_pos / total_exp))
```

### مرحله 6: طبقه بندی بالا از MSE در مقابل Cross-Entropy

استفاده از دو نوع عملکرد از دست دادن  آموزش درس 04 中 中的同一个神经网络(حلقة داده) ――观察交叉 Entropy 收得更快──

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


class LossComparisonNetwork:
    def __init__(self, loss_type="bce", hidden_size=8, lr=0.1):
        random.seed(0)
        self.loss_type = loss_type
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
            self.h.append(max(0.0, z))

        self.z2 = sum(self.w2[i] * self.h[i] for i in range(self.hidden_size)) + self.b2
        self.out = sigmoid(self.z2)
        return self.out

    def backward(self, target):
        if self.loss_type == "mse":
            d_loss = 2.0 * (self.out - target)
        else:
            eps = 1e-15
            p = max(eps, min(1 - eps, self.out))
            d_loss = -(target / p) + (1 - target) / (1 - p)

        d_sigmoid = self.out * (1 - self.out)
        d_out = d_loss * d_sigmoid

        for i in range(self.hidden_size):
            d_relu = 1.0 if self.z1[i] > 0 else 0.0
            d_h = d_out * self.w2[i] * d_relu
            self.w2[i] -= self.lr * d_out * self.h[i]
            for j in range(2):
                self.w1[i][j] -= self.lr * d_h * self.x[j]
            self.b1[i] -= self.lr * d_h
        self.b2 -= self.lr * d_out

    def compute_loss(self, pred, target):
        if self.loss_type == "mse":
            return (pred - target) ** 2
        else:
            eps = 1e-15
            p = max(eps, min(1 - eps, pred))
            return -(target * math.log(p) + (1 - target) * math.log(1 - p))

    def train(self, data, epochs=200):
        losses = []
        for epoch in range(epochs):
            total_loss = 0.0
            correct = 0
            for x, y in data:
                pred = self.forward(x)
                self.backward(y)
                total_loss += self.compute_loss(pred, y)
                if (pred >= 0.5) == (y >= 0.5):
                    correct += 1
            avg_loss = total_loss / len(data)
            accuracy = correct / len(data) * 100
            losses.append((avg_loss, accuracy))
            if epoch % 50 == 0 or epoch == epochs - 1:
                print(f"    Epoch {epoch:3d}: loss={avg_loss:.4f}, accuracy={accuracy:.1f}%")
        return losses
```

## استفاده کن

PyTorch تمام معیارهای عملکرد از دست دادن را ارائه می دهد و ثبات عددی را در خود قرار می دهد:

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

predictions = torch.tensor([0.9, 0.1, 0.7], requires_grad=True)
targets = torch.tensor([1.0, 0.0, 1.0])

mse_loss = F.mse_loss(predictions, targets)
bce_loss = F.binary_cross_entropy(predictions, targets)

logits = torch.randn(4, 10)
labels = torch.tensor([3, 7, 1, 9])
ce_loss = F.cross_entropy(logits, labels)
ce_smooth = F.cross_entropy(logits, labels, label_smoothing=0.1)
```

استفاده کنید`F.cross_entropy`(بدون اینکه`F.nll_loss`加手动软max) ・ آن را به یک عملیاتی با یک مقدار ثابت و ثابت ترکیب می کند.

برای یادگیری متناقض، اکثر تیم ها از تعریف خود استفاده می کنند.`lightly``pytorch-metric-learning`اینگونه: چرخه اصلی همیشه یکسان است: محاسبه به شباهت، بر اساس مثبت و منفی  ایجاد نرم، سپس Backpropagation

## تحویلش بده

本课会产出:
- `outputs/prompt-loss-function-selector.md`-- یک پرامپت قابل تکرار، برای انتخاب درست عملکرد از دست دادن
- `outputs/prompt-loss-debugger.md`-- یک تشخیص سریع، برای درمان ضایعات

## تمرین

1. 实现 Huber loss ((سوار L1 loss) ، آن را برای اشتباهات کوچک استفاده MSE، برای اشتباهات بزرگ استفاده MAE。 آموزش یک شبکه عصبی بازگشت 来预测 $y = \sin(x)$در حال حاضر، 5٪ از هدف آموزش در حال اضافه شدن به صدای همراه است.

2.                                                                                                                                                                                                                                                               $\gamma = 2$) در 200 دوره بعد به یاد آوردن اقلیت های کمی

3. 实现带带半硬负矿的三重损失――为 5 个类别生成 2D ایمبیدن 数据――对每一个,找到仍然比积极更远的最硬负面(半硬)――将收情况与随机三重选择进行比较――

4. 运行 MSE vs. cross-entropy نسبت به مقایسه، اما در طول تمرین دنبال هر لایه از Gradient magnitude。 نقشه متوسط Gradient نورم هر دوره。 آزمایش در مدل بیشتر نامشخص دوره های اولیه، cross-entropy خواهد بود تولید بزرگتر Gradient。

5. 实现 KL انحراف از دست دادن,并验证当真实分布是一个热时,最小化 $\mathrm{KL}(\text{true} \Vert \text{predicted})$در واقع، این در حالی است که در حال حاضر، در حال حاضر، در حال بررسی این است که آیا این در حال حاضر در حال انجام است.

## 关键术语

| Term | 人们常说的说法 | 它实际意味着什么 |
|------|----------------|----------------------|
| Loss function | “模型错得有多离谱” | 一个可微函数，将预测和目标映射到 Optimizer 要最小化的标量 |
| MSE | “平均平方误差” | 预测和目标之间平方差的均值；以二次方式惩罚大误差 |
| Cross-entropy | “Classification 的 Loss” | 使用 $-\log(p)$ 衡量预测概率分布和真实分布之间的差异 |
| Binary cross-entropy | “BCE” | 两个类别的 cross-entropy：$-(y \log(p) + (1-y) \log(1-p))$ |
| Label smoothing | “软化目标” | 用软值（例如 0.1/0.9）替换硬 0/1 目标，以防止过度自信并提升泛化能力 |
| Contrastive loss | “拉近，推远” | 一种通过让相似对在 Embedding 空间中更近、非相似对更远来学习表示的 Loss |
| InfoNCE | “CLIP/SimCLR Loss” | 对相似度分数进行 normalized temperature-scaled cross-entropy；将 contrastive learning 视为 Classification |
| Focal loss | “不平衡数据修复方案” | 用 $(1-p_t)^\gamma$ 加权的 cross-entropy，用于降低 easy examples 的权重并聚焦 hard examples |
| Triplet loss | “Anchor-positive-negative” | 在 Embedding 空间中，使 anchor 比 negative 至少按一个 margin 更接近 positive |
| Temperature | “尖锐度旋钮” | 作用在 logits/相似度上的标量除数，用于控制结果分布的峰值程度；越低越尖锐 |

## 延伸阅读

- Lin et al., "خسارت فوکال برای تشخیص اشیاء کثیف" (2017) -- 引入焦失,用于处理对象检测 中的极端类别不平衡(RetinaNet)
- چن و همکارانش، "یک چارچوب ساده برای یادگیری متناقض نمایش های بصری" (SimCLR، 2020) -- استفاده از NT-Xent از دست دادن 定义了现代 متناقض یادگیری 流程
- Szegedy et al., "تغییر معماری ابتدایی" (2016) -- 引入 برچسب نرم کردن 作为正则化技术,如今已成为多数大模型的标准做法
- هینتون و همکارانش، "استفاده از دانش در شبکه عصبی" (2015) -- با استفاده از اهداف نرم و انحراف KL، استفاده از دانش، پایه ی مدل فشرده سازی است
