# سی ان ان  لنت به رزنت

> در سه دهه گذشته هر CNN مهم، اساساً همان نمونه ی غیر خطی است، دوباره یک ایده جدید را اضافه می کند.

**Type:** 学习 + 构建
**Languages:** Python
**先修要求：**مرحله 3 درس 11 (PyTorch) ، مرحله 4 درس 01 (بنیادی تصویر) ، مرحله 4 درس 02 (تغییر از ابتدا)
**Time:** ~75 分钟

## هدف یادگیری
-  ردیابی LeNet-5 -> AlexNet -> VGG -> آغاز -> مجموعه ساخت و ساز ResNet,并说明每个家庭贡献的单一新想法
- در PyTorch LeNet-5 ٬ یک بلوک سبک VGG و همچنین یک بلوک اساسی ResNet را اجرا کنید، هر کدام در 40 خط کنترل می شوند
- توضیح بده چرا اتصال های باقی مانده می توانند شبکه ی 1000 لایه ای را که نمی توان آموزش داد به حالت پیشرفته تبدیل کنند
- 阅读一个现代脊柱 (ResNet-18, ResNet-50), و查看源码前预测 شکل خروجی آن、قطاع گیرنده 和 شمارش پارامتر

## 问题
در سال 2011، بهترین تصنیفگر ImageNet با دقت بالای 5 مورد در حدود 74 درصد بود. در سال 2012 AlexNet به 85 درصد رسید. در سال 2015 ResNet به 96 درصد رسید. هیچ داده جدید وجود ندارد. هیچ نسل جدید GPU وجود ندارد. ارتقاء از ایده های معماری است. یک مهندس بینایی که می تواند کار کند باید بداند که کدام ایده از کدام مقاله است. زیرا هر کامپوینت تولیدی که در سال 2026 منتشر می شود، همگی از این اجزای است. همچنین به این دلیل که این ایده ها به طور مداوم در حال انتقال هستند: کنس های گروهی از CNN به ترانسفورماتورها، ارتباطات باقیمانده از ResNet به هر LLM موجود در حال حاضر، استاندارد سازی دسته بندی در مدل های انتشار وجود دارد.

按顺序学习这些网络也能让你避免一个常见错误: در شبکه در اندازه LeNet 就能解决问题时,直接使用最大可用模型――MNIST 不需要ResNet――了解每个家庭的规模曲线,能告诉你应该落在曲线的位置――

## 概念
###  تغییر چشم انداز  چهار ایده

```mermaid
timeline
    title Four ideas, four families
    1998 : LeNet-5 : Conv + pool + FC for digits, trained on CPU, 60k params
    2012 : AlexNet : Deeper + ReLU + dropout + two GPUs, won ImageNet by 10 points
    2014 : VGG / Inception : 3x3 stacks (VGG), parallel filter sizes (Inception)
    2015 : ResNet : Identity skip connections unlock 100+ layer training
```

در دیدگاه کلاسیک، هیچ چیز مهم تر از این چهار بار حرکت نیست.

### LeNet-5 (1998)

شناسه انگشت یان لکن٬ ۶۰٬۰۰۰ پارامتر٬ دو بلوک کنو پول٬ دو لایه کاملاً متصل٬ فعال سازی تان٬ تعریف می کند هر مدل CNN:

```
input (1, 32, 32)
  conv 5x5 -> (6, 28, 28)
  avg pool 2x2 -> (6, 14, 14)
  conv 5x5 -> (16, 10, 10)
  avg pool 2x2 -> (16, 5, 5)
  flatten -> 400
  dense -> 120
  dense -> 84
  dense -> 10
```

آنچه دنیای مدرن می گوید CNN، یعنی تغییر شکل و کاهش نمونه گیری دوباره یک سر طبقه بندی کوچک، در اصل، سطح بیشتری است. کانال های بزرگتر، فعال سازی بهتر، LeNet.

### AlexNet (2012)

سه تغییر در شبکه تصویر را شکستند:

1. استفاده کن**ReLU**替代 tanh──Gradients 不再消失──训练速度提升六倍──
2. در سر کاملاً متصل 中使用 **Dropout**✿ تنظیم شدن تبدیل به یک لایه شده است نه به یک تکنیک
3. **Depth and width**❖ پنج لایه کنو، سه لایه کثیف، پارامتر 60M، در دو بلوک GPU بالا آموزش،并把模型 تقسیم به دو بلوک卡上――

شکل 2 در مقاله هنوز هم تقسیم GPU را نشان می دهد، یعنی دو جریان موازی. این موازی سازی راه حل در سطح سخت افزار است، نه ساختار. اما سه ایده بالا هنوز در هر مدل مورد استفاده شما وجود دارد.

### VGG (2014)

VGG پرسید یک سوال: اگر فقط از 3x3 پیچیدگی استفاده کنیم و به طور مداوم عمیق تر شویم، چه اتفاقی می افتد؟

```
stack:   conv 3x3 -> conv 3x3 -> pool 2x2
repeat:  16 or 19 conv layers
```

两个3x3 conv 看到的输入面与一个5x5 conv 相似,但参数更少 ($2 \cdot 9 \cdot C^2 = 18C^2$vs $25 \cdot C^2$), و در میان اضافی یک ReLU。VGG قرار دادن این مشاهده به یک ساختار کامل٬ سادگی آن، یعنی یک بلوک نوع 反复堆叠، اجازه دهید آن را به عنوان نقطه مرجع تمام ساختار بعدی٬

代价: 138M پارامتر، آموزش آهسته، انفراسشن 昂贵

### آغاز (2014,同年)

پاسخ گوگل به سوال "من باید از چه اندازه هسته ای استفاده کنم؟" این است:

```mermaid
flowchart LR
    IN["Input feature map"] --> A["1x1 conv"]
    IN --> B["3x3 conv"]
    IN --> C["5x5 conv"]
    IN --> D["3x3 max pool"]
    A --> CAT["Concatenate<br/>along channel axis"]
    B --> CAT
    C --> CAT
    D --> CAT
    CAT --> OUT["Next block"]

    style IN fill:#dbeafe,stroke:#2563eb
    style CAT fill:#fef3c7,stroke:#d97706
    style OUT fill:#dcfce7,stroke:#16a34a
```

هر شاخه شهر تخصصی شده است: 1x1 برای مخلوط کردن کانال، 3x3 برای بافت محلی، 5x5 برای الگوهای بزرگتر، جمع بندی با ویژگی های تغییر تغییر تغییر؛ کنکات کردن 让下层选择任何有用的 شاخه.

### مشکل تخریب

تا سال 2015، VGG-19 能工作، و VGG-32 不能──深度 باید کمک کند، اما بعد از حدود 20 لایه، از دست دادن تمرین و از دست دادن آزمون ها تغییر کرده است── این بیش از حد مناسب نیست── این بهینه سازی کننده نمی تواند وزن های مفید را پیدا کند، زیرا درجه بند ها در هر لایه به طور ضربتی به طور کوچک می شوند──

```
Plain deep network:
  y = f_L( f_{L-1}( ... f_1(x) ... ) )

Gradient wrt early layer:
  dL/dW_1 = dL/dy * df_L/df_{L-1} * ... * df_2/df_1 * df_1/dW_1

Each multiplicative term has magnitude roughly (weight magnitude) * (activation gain).
Stack 100 of them with gains < 1 and the gradient is effectively zero.
```

VGG 能在19层工作,是因为批量标准 (تقريبا همزمان منتشر) اجازه دهید فعال سازی ها اندازه خوبی را حفظ کنند.

### ResNet (2015)

اون، ژانگ، رن، آفتاب... يه راه حل براي همه چيز رو پيشنهاد کردند

```math
\begin{aligned}
\text{标准块：} \quad & y = F(x) \\
\text{残差块：} \quad & y = F(x) + x
\end{aligned}
```

`+ x`نشان دادن لایه 总能通过把 `F(x)`推到零来选择什么都不做── یک شبکه رزنت 1000 لایه ای در حال حاضر با یک لایه متفاوت نیست٬ زیرا هر بلوک اضافی یک سوراخ فرار معمولی دارد٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

```mermaid
flowchart LR
    X["Input x"] --> F["F(x)<br/>conv + BN + ReLU<br/>conv + BN"]
    X -.->|identity skip| PLUS(["+"])
    F --> PLUS
    PLUS --> RELU["ReLU"]
    RELU --> OUT["y"]

    style X fill:#dbeafe,stroke:#2563eb
    style PLUS fill:#fef3c7,stroke:#d97706
    style OUT fill:#dcfce7,stroke:#16a34a
```

دو نوع این بلوک در هر جا قابل مشاهده هستند:

- **BasicBlock**(ResNet-18, ResNet-34): دو تا 3x3 کنوان، پرتاب 跨过二者
- **Bottleneck**(ResNet-50، -101، -152)::1x1 پایین،3x3 وسط،1x1 بالا،پرواز 跨过三者──当频道数 很高时更便宜──

وقتی که skip  باید از نمونه پایین عبور کند (دستیاب=2) 时, مسیر هویت 会被换成一个1x1دستیاب=2 conv,以匹配形――

### چرا بقايه ها معني رو فراتر از چشم انداز ميده

این ایده واقعاً به طبقه بندی تصویر اهمیت نمی دهد. این ایده به تبدیل شبکه های عمیق از Gradients  زنده ماندن  به ابزار مهندسی قابل اعتماد و قابل گسترش است. هر ترانسفورماتور که در مرحله بعدی خواهید خواند، در هر بلوک یک اتصال کامل است.


```figure
pooling
```

## ساختش
### مرحله 1: LeNet-5

یک حداقل و معتبر LeNet. ٬ فعال سازی های میانگین، جمع آوری.٬ تنها پیش روی به سمت مدرن بودن، ما در زیر استفاده هستیم.`nn.CrossEntropyLoss`، نه ارتباطات گوسي اوليه

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

class LeNet5(nn.Module):
    def __init__(self, num_classes=10):
        super().__init__()
        self.conv1 = nn.Conv2d(1, 6, kernel_size=5)
        self.conv2 = nn.Conv2d(6, 16, kernel_size=5)
        self.pool = nn.AvgPool2d(2)
        self.fc1 = nn.Linear(16 * 5 * 5, 120)
        self.fc2 = nn.Linear(120, 84)
        self.fc3 = nn.Linear(84, num_classes)

    def forward(self, x):
        x = self.pool(torch.tanh(self.conv1(x)))
        x = self.pool(torch.tanh(self.conv2(x)))
        x = torch.flatten(x, 1)
        x = torch.tanh(self.fc1(x))
        x = torch.tanh(self.fc2(x))
        return self.fc3(x)

net = LeNet5()
x = torch.randn(1, 1, 32, 32)
print(f"output: {net(x).shape}")
print(f"params: {sum(p.numel() for p in net.parameters()):,}")
```

تولید انتظار می رود: `output: torch.Size([1, 10])`،`params: 61,706`                                                                                                                                                                                                                                                              

### مرحله 2: یک بلاک VGG

یک بلوک قابل استفاده: دو کنوانس 3x3، رلو، نورد دسته، حداکثر حوضچه

```python
class VGGBlock(nn.Module):
    def __init__(self, in_c, out_c):
        super().__init__()
        self.conv1 = nn.Conv2d(in_c, out_c, kernel_size=3, padding=1)
        self.bn1 = nn.BatchNorm2d(out_c)
        self.conv2 = nn.Conv2d(out_c, out_c, kernel_size=3, padding=1)
        self.bn2 = nn.BatchNorm2d(out_c)
        self.pool = nn.MaxPool2d(2)

    def forward(self, x):
        x = F.relu(self.bn1(self.conv1(x)))
        x = F.relu(self.bn2(self.conv2(x)))
        return self.pool(x)

class MiniVGG(nn.Module):
    def __init__(self, num_classes=10):
        super().__init__()
        self.stack = nn.Sequential(
            VGGBlock(3, 32),
            VGGBlock(32, 64),
            VGGBlock(64, 128),
        )
        self.head = nn.Sequential(
            nn.AdaptiveAvgPool2d(1),
            nn.Flatten(),
            nn.Linear(128, num_classes),
        )

    def forward(self, x):
        return self.head(self.stack(x))

net = MiniVGG()
x = torch.randn(1, 3, 32, 32)
print(f"output: {net(x).shape}")
print(f"params: {sum(p.numel() for p in net.parameters()):,}")
```

در ورودی اندازه CIFAR 上 استفاده از سه بلوک VGG، یک استخر سازنده، یک لایه خطی― حدود 290k پارامترها― برای CIFAR-10 已经足够―

### مرحله 3: یک ResNet BasicBlock

بلوک اصلی ساخت و ساز ResNet-18 و ResNet-34

```python
class BasicBlock(nn.Module):
    def __init__(self, in_c, out_c, stride=1):
        super().__init__()
        self.conv1 = nn.Conv2d(in_c, out_c, kernel_size=3, stride=stride, padding=1, bias=False)
        self.bn1 = nn.BatchNorm2d(out_c)
        self.conv2 = nn.Conv2d(out_c, out_c, kernel_size=3, stride=1, padding=1, bias=False)
        self.bn2 = nn.BatchNorm2d(out_c)
        if stride != 1 or in_c != out_c:
            self.shortcut = nn.Sequential(
                nn.Conv2d(in_c, out_c, kernel_size=1, stride=stride, bias=False),
                nn.BatchNorm2d(out_c),
            )
        else:
            self.shortcut = nn.Identity()

    def forward(self, x):
        out = F.relu(self.bn1(self.conv1(x)))
        out = self.bn2(self.conv2(out))
        out = out + self.shortcut(x)
        return F.relu(out)
```

لایه های کنوین`bias=False`این یک عادت است که به عنوان یک پارامتر بتا BN، به طور همزمان با تغییر در حرکت و یا تعداد کانال،`shortcut`فقط به یک کنوانسیون واقعی نیاز دارم، در غیر این صورت، این یک هویت بدون عملیات است.

### مرحله 4: یک شبکه کوچک

堆叠四组 BasicBlocks، دریافت یک مناسب برای ورودی های اندازه CIFAR

```python
class TinyResNet(nn.Module):
    def __init__(self, num_classes=10):
        super().__init__()
        self.stem = nn.Sequential(
            nn.Conv2d(3, 32, kernel_size=3, stride=1, padding=1, bias=False),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
        )
        self.layer1 = self._make_group(32, 32, num_blocks=2, stride=1)
        self.layer2 = self._make_group(32, 64, num_blocks=2, stride=2)
        self.layer3 = self._make_group(64, 128, num_blocks=2, stride=2)
        self.layer4 = self._make_group(128, 256, num_blocks=2, stride=2)
        self.head = nn.Sequential(
            nn.AdaptiveAvgPool2d(1),
            nn.Flatten(),
            nn.Linear(256, num_classes),
        )

    def _make_group(self, in_c, out_c, num_blocks, stride):
        blocks = [BasicBlock(in_c, out_c, stride=stride)]
        for _ in range(num_blocks - 1):
            blocks.append(BasicBlock(out_c, out_c, stride=1))
        return nn.Sequential(*blocks)

    def forward(self, x):
        x = self.stem(x)
        x = self.layer1(x)
        x = self.layer2(x)
        x = self.layer3(x)
        x = self.layer4(x)
        return self.head(x)

net = TinyResNet()
x = torch.randn(1, 3, 32, 32)
print(f"output: {net(x).shape}")
print(f"params: {sum(p.numel() for p in net.parameters()):,}")
```

چهار گروه بلاک، هر گروه دو. دوم، سه، چهار گروه آغاز استفاده از مرحله 2. هر بار پایین نمونه 时 کانال شمارش 倍倍. حدود 2.8M پارامتر.

### مرحله 5: مقایسه عملکرد پارامتر به ویژگی

                                                                                                                                                                                                                                                              

```python
def summary(name, net, x):
    y = net(x)
    params = sum(p.numel() for p in net.parameters())
    print(f"{name:12s}  input {tuple(x.shape)} -> output {tuple(y.shape)}  params {params:>10,}")

x = torch.randn(1, 3, 32, 32)
summary("LeNet5",     LeNet5(),       torch.randn(1, 1, 32, 32))
summary("MiniVGG",    MiniVGG(),      x)
summary("TinyResNet", TinyResNet(),   x)
```

برای CIFAR-10 دقت، آموزش چند دوره 后大致需要:LeNet 60%,MiniVGG 89%,TinyResNet 93%

## استفاده کن
`torchvision.models`提供上面所有模型的预训版本──不同家族的电话签名 完全一致, این دقیقا معنی استخراج ستون فقرات──

```python
from torchvision.models import resnet18, ResNet18_Weights, vgg16, VGG16_Weights

r18 = resnet18(weights=ResNet18_Weights.IMAGENET1K_V1)
r18.eval()

print(f"ResNet-18 params: {sum(p.numel() for p in r18.parameters()):,}")
print(r18.layer1[0])
print()

v16 = vgg16(weights=VGG16_Weights.IMAGENET1K_V1)
v16.eval()
print(f"VGG-16   params: {sum(p.numel() for p in v16.parameters()):,}")
```

ResNet-18 دارای 11.7M پارامترها است. VGG-16 دارای 138M. تصویر شبکه درستگی بالای 1 نزدیک است. (69.8٪ در مقابل 71.6٪).

برای یادگیری انتقال، ساز و ساز همیشه یکسان است: بار پیش از آموزش، یخچال ستون فقرات، جایگزین سر طبقه بندی کننده

```python
for p in r18.parameters():
    p.requires_grad = False
r18.fc = nn.Linear(r18.fc.in_features, 10)
```

三行──现在你拥有一个10级CIFAR分类器,它继承了ImageNet 训练出的表示──

## تحویلش بده
本课会产出:

- `outputs/prompt-backbone-selector.md`: یک پرامپت، بر اساس وظیفه٬ اندازه مجموعه داده ها و بودجه محاسبه  انتخاب مناسب خانواده CNN (LeNet/VGG/ResNet/MobileNet/ConvNeXt)
- `outputs/skill-residual-block-reviewer.md`: یک مهارت,会读取 PyTorch module并标记跳连接 错误(خطوات تغییر 时缺少快捷径、快捷径激活顺序、BN 相对添加位置)

## تمرین
1. **(Easy)**دستکاری در هر مرحله`TinyResNet`پارامترهای`sum(p.numel() for p in net.parameters())`نسبت به پارامتر بودجه  بخش اصلی کجا رفت؟ کنسرو،BN یا سر طبقه بندی؟
2. **(Medium)**实现 بلاک بوتیلاک (1x1 -> 3x3 -> 1x1 با skip) ، و با استفاده از آن یک شبکه به سبک ResNet-50 CIFAR را بسازید.`TinyResNet`در مقابل
3. **(Hard)**از`BasicBlock`در CIFAR-10 上分别训练一个34区块的"平面"网络 和一个34区块的ResNet,各训练 10 epochs――绘制对时代的训练损失――复现

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Backbone | “模型” | 产生 feature map 并馈送给 task head 的 convolutional blocks 堆栈 |
| Residual connection | “Skip connection” | `y = F(x) + x`；通过将 F 设为零，让 Optimizer 学习 identity，从而让任意 depth 可训练 |
| BasicBlock | “两个带 skip 的 3x3 convs” | ResNet-18/34 的 building block：conv-BN-ReLU-conv-BN-add-ReLU |
| Bottleneck | “1x1 down，3x3，1x1 up” | ResNet-50/101/152 block；在高 channel counts 下成本低，因为 3x3 运行在缩减后的 width 上 |
| Degradation problem | “更深反而更差” | 超过约 20 个 plain conv layers 后，training error 和 test error 都会增加；由 residual connections 解决，而不是靠更多数据 |
| Stem | “第一层” | 将 3-channel input 转换为基础 feature width 的初始 conv；ImageNet 通常是 7x7 stride 2，CIFAR 通常是 3x3 stride 1 |
| Head | “分类器” | final backbone block 之后的 layers：adaptive pool、flatten、linear(s) |
| Transfer learning | “Pretrained weights” | 加载在 ImageNet 上训练过的 backbone，并且只在你的 task 上 fine-tune head |

## 延伸阅读
- [Deep Residual Learning for Image Recognition (He et al., 2015)](https://arxiv.org/abs/1512.03385) مقالات ResNet 文;每张图都值得研究
- [Very Deep Convolutional Networks (Simonyan & Zisserman, 2014)](https://arxiv.org/abs/1409.1556) مقاله VGG 文; هنوز هم درک می کنم چرا بهترین مرجع برای 3x3 است
- [ImageNet Classification with Deep CNNs (Krizhevsky et al., 2012)](https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html) AlexNet;终结 دست ساخت ویژگی 时代的论文
- [Going Deeper with Convolutions (Szegedy et al., 2014)](https://arxiv.org/abs/1409.4842) آغاز v1؛ هنوز هم در ترانسفورماتورهای بینایی ظاهر می شود  ایده
