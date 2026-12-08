# "پایتورچ" وارد

> تو با استفاده از "بست" و "کوهش" موتور درست کردی. حالا می خوای از اون ماشین که واقعاً میخوای یاد بگیری.

**Type:** Build
**Languages:** Python
**Prerequisites:** Lesson 03.10 (Build Your Own Mini Framework)
**Time:** ~75 minutes

## هدف یادگیری
- استفاده از PyTorch  nn.Module、nn.Sequential 和 autograd 构建并训练 شبکه عصبی
- استفاده از PyTorch Tensor、GPU 加速,以及标准训练循环(zero_grad、forward、loss、backward、step)
- تبدیل مینی فریم ورک 组件 را به پاسخگو PyTorch و غیره
- در پروفایل یک وظیفه و مقایسه چارچوب خالص پایتون با سرعت آموزش PyTorch

## 问题
شما یک چارچوب کوچک قابل کار دارید. لایه های خطی، RELU، drop-out، batch norm، Adam، DataLoader، یک چرخه تمرین.

اما در همان مشکل، این نیز 500 برابر سریع تر از PyTorch است.

شما می توانید از این سیستم عامل استفاده کنید تا از یک نمونه استفاده کنید. Python می تواند یک بار از یک نمونه استفاده کند. Python Torch می تواند همان عملیات را به هسته های C ++ / CUDA بهینه شده تقسیم کند و به GPU خود کار کند. در یک بلاک NVIDIA A100، Python Torch یک ResNet-50 را آموزش می دهد.

速度 نیست تنها تفاوت. 您的框架 没有GPU 支持. 没有自动区分. 您为每个模块写回来了. 没有序列化. 没有分布式训练. 没有混合精度. 除了打印 语句,没有办法调试渐进流.

PyTorch ٬ تمام این کمبودها را پر کرده است٬ و آن را حفظ کرده است٬ کاملا همان مدل ذهنی که شما ساخته اید: ماژول٬ جلو٬ پارامتر٬ عقب٬ اصلاح کننده٬ مرحله٬ مفهوم یک对应٬ زبان شناسی تقریبا یکسان٬ تفاوت در این است که، PyTorch٬ ۱۰ سال سیستم مهندسی بسته بندی شده در همان رابط طراحی شده توسط شما از صفر٬ پس منظر٬

## 概念
### چرا پیتورچ برنده شد

2015 سال,TensorFlow  نیاز به شما در حال اجرا هر چیزی است قبل از تعریف یک نمودار محاسباتی جامد.

PyTorch در سال 2017 منتشر شد، با استفاده از الگوی مختلف: اجرای مشتاق.`y = model(x)`会真的立刻计算 y,而不是给稍后才会计算 y 的图表 添加一个节点──这意味着标准Python调试工具都能工作──print() 能工作──pdb 能工作──前进通过 里 if/else 能工作──

تا سال 2020، بازار پاسخ داده است. سهم پیتورچ در مقالات تحقیقاتی ML از 7٪ (۲۰۱۷) به بیش از 75٪ افزایش یافته است.

نکته مهم این بخش: تجربه توسعه دهنده به رشد خواهد رسید. یک 10 درصد آهسته، اما به سرعت 50 درصد از چارچوب را خراب می کند.

### تنسورها

تنسور یک عدد متعدد است که دارای سه ویژگی کلیدی است: شکل، نوع و دستگاه.

```python
import torch

x = torch.zeros(3, 4)           # shape: (3, 4), dtype: float32, device: cpu
x = torch.randn(2, 3, 224, 224) # batch of 2 RGB images, 224x224
x = torch.tensor([1, 2, 3])     # from a Python list
```

**Shape**表示维度──scalar 的形 是 (), ویکتور 是 (n,), ماتریکس 是 (m, n),一批图片 是 (بخش, کانال, ارتفاع, عرض)。

**Dtype**کنترل دقت و حافظه

| dtype | Bits | Range | Use case |
|-------|------|-------|----------|
| float32 | 32 | ~7 位十进制数字 | 默认训练 |
| float16 | 16 | ~3.3 位十进制数字 | Mixed precision |
| bfloat16 | 16 | 与 float32 相同的范围，精度更低 | LLM 训练 |
| int8 | 8 | -128 到 127 | Quantized inference |

**Device**تصمیم گیری در مورد وقوع در کجا

```python
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
x = torch.randn(3, 4, device=device)
x = x.to("cuda")
x = x.cpu()
```

هر عملیاتی که انجام مید تمام تنسور ها در یک دستگاه قرار دارند. این یکی از اشتباهات پیتورچ است که مبتدی ها با آن مواجه می شوند.`RuntimeError: Expected all tensors to be on the same device`◊ روش اصلاحی این است که تمام مطالب را به یک دستگاه منتقل کنید.

**Reshaping**این یک عملیات زمانی است که متاداتا را تغییر می دهد نه داده ها.

```python
x = torch.randn(2, 3, 4)
x.view(2, 12)      # reshape to (2, 12) -- must be contiguous
x.reshape(6, 4)    # reshape to (6, 4) -- works always
x.permute(2, 0, 1) # reorder dimensions
x.unsqueeze(0)     # add dimension: (1, 2, 3, 4)
x.squeeze()        # remove size-1 dimensions
```

### آتوگراد

شما می توانید از هر ماژول استفاده کنید تا به عقب برگردید. این سیستم به شما می خواهد که هر عملکرد را به یک نمودار آسیکل هدایت شده در یک نمودار محاسباتی ثبت کنید. سپس به عقب از طریق این نمودار، به طور خودکار به حساب می آید.

```mermaid
graph LR
    x["x (leaf)"] --> mul["*"]
    w["w (leaf, requires_grad)"] --> mul
    mul --> add["+"]
    b["b (leaf, requires_grad)"] --> add
    add --> loss["loss"]
    loss --> |".backward()"| add
    add --> |"grad"| b
    add --> |"grad"| mul
    mul --> |"grad"| w
```

با فرمت شما تفاوت کلیدی:PyTorch استفاده از خودکار مبتنی بر نوار استفاده می شود. هر عملیاتی در طول گذراندن به یک صفحه اضافه می شود.`.backward()`ميخوام اين نوار رو دوباره پخش کنم

```python
x = torch.randn(3, requires_grad=True)
y = x ** 2 + 3 * x
z = y.sum()
z.backward()
print(x.grad)  # dz/dx = 2x + 3
```

3 قواعد:

1. فقط با هم`requires_grad=True`دکمه پا پا به شدت در حال جمع شدن است
2. 默认会累积 هر بار عقب رفتن 前调用 `optimizer.zero_grad()`
3. `torch.no_grad()`会禁用 ردیابی درجه بندی (در زمان ارزیابی استفاده)

### nn.مودول

`nn.Module`در PyTorch در هر شبکه عصبی 组件的基类──你已经在课10中构建过这个抽象──PyTorch نسخه اضافه کرد به ثبت خودکار پارامترها٬ کشف ماژول های مکرر٬ مدیریت دستگاه ها و حالت دستور سریالیزاسیون──

```python
import torch.nn as nn

class MLP(nn.Module):
    def __init__(self, input_dim, hidden_dim, output_dim):
        super().__init__()
        self.layer1 = nn.Linear(input_dim, hidden_dim)
        self.relu = nn.ReLU()
        self.layer2 = nn.Linear(hidden_dim, output_dim)

    def forward(self, x):
        x = self.layer1(x)
        x = self.relu(x)
        x = self.layer2(x)
        return x
```

وقتی که تو هستی`__init__`در وسط یه`nn.Module`یا`nn.Parameter`وقتی که ارزشش رو به دست میاد، پی تورچ میخواد خودش ثبتش کنه`model.parameters()`به جمع آوری هر پارامتر ثبت شده باز می گردیم. به همین دلیل دیگر نیازی به جمع آوری وزن های دستی مانند یک چارچوب کوچک ندارید.

عناصر ساختمانی هسته ای:

| Module | What it does | Parameters |
|--------|-------------|------------|
| nn.Linear(in, out) | $Wx + b$ | in*out + out |
| nn.Conv2d(in_ch, out_ch, k) | 2D convolution | in_ch*out_ch*k*k + out_ch |
| nn.BatchNorm1d(features) | Normalize activations | 2 * features |
| nn.Dropout(p) | Random zeroing | 0 |
| nn.ReLU() | $\max(0, x)$ | 0 |
| nn.GELU() | Gaussian error linear | 0 |
| nn.Embedding(vocab, dim) | Lookup table | vocab * dim |
| nn.LayerNorm(dim) | Per-sample normalization | 2 * dim |

### عملکردهای از دست دادن و بهینه سازی

نسخه آماده تولید از تمام مطالب ساخته شده توسط PyTorch

**Loss functions**(از طرف`torch.nn`):

| Loss | Task | Input |
|------|------|-------|
| nn.MSELoss() | Regression | 任意 shape |
| nn.CrossEntropyLoss() | Multi-class classification | Logits（不是 softmax） |
| nn.BCEWithLogitsLoss() | Binary classification | Logits（不是 sigmoid） |
| nn.L1Loss() | Regression（robust） | 任意 shape |
| nn.CTCLoss() | Sequence alignment | Log probabilities |

توجه:`CrossEntropyLoss`内部组合了 `LogSoftmax`+ `NLLLoss` وارد کردن به لۆژی های خام، نه تولیدات نرمماکس 

**Optimizers**(از طرف`torch.optim`):

| Optimizer | When to use | Typical LR |
|-----------|-------------|-----------|
| SGD(params, lr, momentum) | CNNs、调优良好的 pipelines | 0.01--0.1 |
| Adam(params, lr) | 默认起点 | 1e-3 |
| AdamW(params, lr, weight_decay) | Transformers、fine-tuning | 1e-4--1e-3 |
| LBFGS(params) | Small-scale、second-order | 1.0 |

### چرخه آموزش

هر دور آموزش PyTorch به همان 5 مرحله ای عمل می کند.

```mermaid
sequenceDiagram
    participant D as DataLoader
    participant M as Model
    participant L as Loss fn
    participant O as Optimizer

    loop Each Epoch
        D->>M: batch = next(dataloader)
        M->>L: predictions = model(batch)
        L->>L: loss = criterion(predictions, targets)
        L->>M: loss.backward()
        O->>M: optimizer.step()
        O->>O: optimizer.zero_grad()
    end
```

规范模式:

```python
for epoch in range(num_epochs):
    model.train()
    for inputs, targets in train_loader:
        inputs, targets = inputs.to(device), targets.to(device)
        optimizer.zero_grad()
        outputs = model(inputs)
        loss = criterion(outputs, targets)
        loss.backward()
        optimizer.step()
```

دوچرخه دسته بندی 内部五行── آموزش GPT-4、Stable Diffusion 和 LLaMA 的也是这五行── معماری 会变──数据 会变──这五行不会变──

### مجموعه داده ها و DataLoader

پایتورچ`Dataset`یک کلاس انتزاعی با دو روش:`__len__`و`__getitem__``DataLoader`در آن بسته بندی دسته بندی  مخلوط کردن و بارگذاری داده های چند فراینده

```python
from torch.utils.data import Dataset, DataLoader

class MNISTDataset(Dataset):
    def __init__(self, images, labels):
        self.images = images
        self.labels = labels

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, idx):
        return self.images[idx], self.labels[idx]

loader = DataLoader(dataset, batch_size=64, shuffle=True, num_workers=4)
```

`num_workers=4`۴ فرآیند را شروع می کنیم و در عین حال GPU ها در حال تمرین هستند. در بار کاری متصل به دیسک ها، فقط این کار می تواند سرعت تمرین را دو برابر کند.

### آموزش GPU

مدل را به GPU منتقل کنید:

```python
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model = model.to(device)
```

این می شود به هر پارامتر و بازنده منتقل به GPU... سپس در طول تمرین هر دسته حرکت:

```python
inputs, targets = inputs.to(device), targets.to(device)
```

**Mixed precision**会在现代 GPU(A100、H100、RTX 4090) 上把内存使用减半、吞吐量翻倍:前/后使用浮动16 运行,同时主权保持在浮动32:

```python
from torch.amp import autocast, GradScaler

scaler = GradScaler()
for inputs, targets in loader:
    with autocast(device_type="cuda"):
        outputs = model(inputs)
        loss = criterion(outputs, targets)
    scaler.scale(loss).backward()
    scaler.step(optimizer)
    scaler.update()
    optimizer.zero_grad()
```

### نسبت:Mini Framework vs PyTorch vs JAX

| Feature | Mini Framework (L10) | PyTorch | JAX |
|---------|---------------------|---------|-----|
| Autodiff | Manual backward() | Tape-based autograd | Functional transforms |
| Execution | Eager（Python loops） | Eager（C++ kernels） | Traced + JIT compiled |
| GPU support | 无 | 有（CUDA、ROCm、MPS） | 有（CUDA、TPU） |
| Speed (MNIST MLP) | ~300s/epoch | ~0.5s/epoch | ~0.3s/epoch |
| Module system | Custom Module class | nn.Module | Stateless functions（Flax/Equinox） |
| Debugging | print() | print()、pdb、breakpoint() | 更难（JIT tracing 会破坏 print） |
| Ecosystem | 无 | Hugging Face、Lightning、timm | Flax、Optax、Orbax |
| Learning curve | 你已经构建过它 | 中等 | 陡峭（functional paradigm） |
| Production use | Toy problems | Meta、OpenAI、Anthropic、HF | Google DeepMind、Midjourney |


```figure
dropout-mask
```

## ساختش
تنها با استفاده از پیتورچ ابتدایی در MNIST بالا آموزش 3 لایه MLP...`torchvision.datasets`◊ خودمون دانلود و تجزیه و تحلیل داده های خام

### 步骤 1: از فایل اصلی

MNIST 以 4 个 gzipped فایل 发布: آموزش تصاویر(60,000 x 28 x 28) ٬ آموزش برچسب ها٬ آزمون تصاویر(10,000 x 28 x 28) ٬ آزمون برچسب ها٬٬ 我们下载它们并解析二进制形式٬

```python
import torch
import torch.nn as nn
import struct
import gzip
import urllib.request
import os

def download_mnist(path="./mnist_data"):
    base_url = "https://storage.googleapis.com/cvdf-datasets/mnist/"
    files = [
        "train-images-idx3-ubyte.gz",
        "train-labels-idx1-ubyte.gz",
        "t10k-images-idx3-ubyte.gz",
        "t10k-labels-idx1-ubyte.gz",
    ]
    os.makedirs(path, exist_ok=True)
    for f in files:
        filepath = os.path.join(path, f)
        if not os.path.exists(filepath):
            urllib.request.urlretrieve(base_url + f, filepath)

def load_images(filepath):
    with gzip.open(filepath, "rb") as f:
        magic, num, rows, cols = struct.unpack(">IIII", f.read(16))
        data = f.read()
        images = torch.frombuffer(bytearray(data), dtype=torch.uint8)
        images = images.reshape(num, rows * cols).float() / 255.0
    return images

def load_labels(filepath):
    with gzip.open(filepath, "rb") as f:
        magic, num = struct.unpack(">II", f.read(8))
        data = f.read()
        labels = torch.frombuffer(bytearray(data), dtype=torch.uint8).long()
    return labels
```

### 步骤 2: تعریف مدل

یک یک MLP سه لایه:784 -> 256 -> 128 -> 10。 فعال سازی RELU。 با استفاده از Droput انجام تنظیمات。 به منظور حفظ ساده، استفاده نمی کند دسته استاندارد。

```python
class MNISTModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(784, 256),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(128, 10),
        )

    def forward(self, x):
        return self.net(x)
```

لایه خروجی 产生 10 个 خام logits(هر ارقام یک) ――不使用软max`CrossEntropyLoss`در داخل کار ميکنيم

تعداد پارامتر:$784 \cdot 256 + 256 + 256 \cdot 128 + 128 + 128 \cdot 10 + 10 = 235{,}146$✿ با توجه به استاندارد های مدرن خیلی کوچک ✿ GPT-2 کوچک 124M دارد ✿ این مدل می تواند در چند ثانیه تمرین را به پایان برساند

### مرحله 3: حلقه آموزش

规范的 پیش-خسارت-پیچھے-خطای 模式

```python
def train_one_epoch(model, loader, criterion, optimizer, device):
    model.train()
    total_loss = 0
    correct = 0
    total = 0
    for images, labels in loader:
        images, labels = images.to(device), labels.to(device)
        optimizer.zero_grad()
        outputs = model(images)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()
        total_loss += loss.item() * images.size(0)
        _, predicted = outputs.max(1)
        correct += predicted.eq(labels).sum().item()
        total += labels.size(0)
    return total_loss / total, correct / total


def evaluate(model, loader, criterion, device):
    model.eval()
    total_loss = 0
    correct = 0
    total = 0
    with torch.no_grad():
        for images, labels in loader:
            images, labels = images.to(device), labels.to(device)
            outputs = model(images)
            loss = criterion(outputs, labels)
            total_loss += loss.item() * images.size(0)
            _, predicted = outputs.max(1)
            correct += predicted.eq(labels).sum().item()
            total += labels.size(0)
    return total_loss / total, correct / total
```

توجه به ارزیابی`torch.no_grad()`تا به طور خودکار از کار می رود، از حافظه استفاده می کند و نتیجه گیری را سرعت می بخشد.تا به طور خودکار از کار نمی رود، پی تورچ یک گراف محاسباتی را ایجاد می کند که اصلا از آن استفاده نمی کنید.

### مرحله 4: همه بخش ها را وصل کنید

```python
def main():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    download_mnist()
    train_images = load_images("./mnist_data/train-images-idx3-ubyte.gz")
    train_labels = load_labels("./mnist_data/train-labels-idx1-ubyte.gz")
    test_images = load_images("./mnist_data/t10k-images-idx3-ubyte.gz")
    test_labels = load_labels("./mnist_data/t10k-labels-idx1-ubyte.gz")

    train_dataset = torch.utils.data.TensorDataset(train_images, train_labels)
    test_dataset = torch.utils.data.TensorDataset(test_images, test_labels)
    train_loader = torch.utils.data.DataLoader(
        train_dataset, batch_size=64, shuffle=True
    )
    test_loader = torch.utils.data.DataLoader(
        test_dataset, batch_size=256, shuffle=False
    )

    model = MNISTModel().to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)

    num_params = sum(p.numel() for p in model.parameters())
    print(f"Device: {device}")
    print(f"Parameters: {num_params:,}")
    print(f"Train samples: {len(train_dataset):,}")
    print(f"Test samples: {len(test_dataset):,}")
    print()

    for epoch in range(10):
        train_loss, train_acc = train_one_epoch(
            model, train_loader, criterion, optimizer, device
        )
        test_loss, test_acc = evaluate(
            model, test_loader, criterion, device
        )
        print(
            f"Epoch {epoch+1:2d} | "
            f"Train Loss: {train_loss:.4f} | Train Acc: {train_acc:.4f} | "
            f"Test Loss: {test_loss:.4f} | Test Acc: {test_acc:.4f}"
        )

    torch.save(model.state_dict(), "mnist_mlp.pt")
    print(f"\nModel saved to mnist_mlp.pt")
    print(f"Final test accuracy: {test_acc:.4f}")
```

10 دوره 后的预期输出:~97.8% دقت آزمون。CPU 上训练时间:~30秒。GPU 上:~5秒。 با استفاده از همان معماری،

## استفاده کن
### 快速对比: مینی فریم ورک vs پیتورچ

| Mini Framework (Lesson 10) | PyTorch |
|---------------------------|---------|
| `model = Sequential(Linear(784, 256), ReLU(), ...)` | `model = nn.Sequential(nn.Linear(784, 256), nn.ReLU(), ...)` |
| `pred = model.forward(x)` | `pred = model(x)` |
| `optimizer.zero_grad()` | `optimizer.zero_grad()` |
| `grad = criterion.backward()` then `model.backward(grad)` | `loss.backward()` |
| `optimizer.step()` | `optimizer.step()` |
| 无 GPU | `model.to("cuda")` |
| 每个 module 都要手写 backward | Autograd 处理所有内容 |

رابط تقریباً کاملاً یکسان است. تفاوت در هر چیزی که در سطح پایین است.

### مدل های ذخیره سازی و بارگذاری

```python
torch.save(model.state_dict(), "model.pt")

model = MNISTModel()
model.load_state_dict(torch.load("model.pt", weights_only=True))
model.eval()
```

始终保存 `state_dict()`(پیرامیتر فرهنگ لغت) ، نه یک شی مدل.

### برنامه ریزی نرخ یادگیری

```python
scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
    optimizer, T_max=10
)
for epoch in range(10):
    train_one_epoch(model, train_loader, criterion, optimizer, device)
    scheduler.step()
```

PyTorch خود را با 15+ برنامه ریزی:StepLR、ExponentialLR、CosineAnnealingLR、OneCycleLR、ReduceLROnPlateau── همه می توانند به یک رابط بهینه سازی متصل شوند──

## تحویلش بده
本课会产 دو اثر هنری:

- `outputs/prompt-pytorch-debugger.md` برای تشخیص استفاده می شود 常见 PyTorch  آموزش شکست سریع
- `outputs/skill-pytorch-patterns.md`PyTorch  آموزش مدل مهارت مرجع

## تمرین
1. **添加 batch normalization。**پس از هر لایه خطی (آکتیوشن)`nn.BatchNorm1d`◊ مقایسه دقت آزمون و سرعت آموزش با نسخه ی تنها استفاده شده در آزمون

2. **实现 learning rate finder。**استفاده از شاخص افزایش نرخ یادگیری ((( از 1e-7 تا 1.0) آموزش یک دوره。 نقشه برداری از دست دادن در مقابل LR。 بهترین LR 位于 loss 开始上升之前。 استفاده از آن برای مدل MNIST 选择更好的 LR。

3. **迁移到 GPU 并使用 mixed precision。**در چرخه آموزش در داخل شوید`torch.amp.autocast`و`GradScaler`△ در GPU 上测量使用和不使用混合 دقت 时的吞吐量(نمونه/دقیقه) ・ در A100 上,预期约2x سرعتup。

4. **构建 custom Dataset。**دانلود آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ آهنگ`__getitem__`و`__len__``FashionMNISTDataset(Dataset)`کلاسها٬ آموزش های مشابه MLP و دقت مقایسه ای٬ فشن-MNIST بیشتر دشوار است انتظار انتظار حدود 88٪، نه 98٪٬

5. **用 SGD + momentum 替换 Adam。**استفاده کنید`SGD(params, lr=0.01, momentum=0.9)`آموزش:  مقایسه منحنیات کنورژن:  سپس اضافه کنید`CosineAnnealingLR`برنامه ريزي، ببينم که SGD در دوره 10 چه ميکنه

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Tensor | “一个多维数组” | 一个有类型、device-aware 的数组，每个操作都内置 automatic differentiation 支持 |
| Autograd | “Automatic backprop” | 一个 tape-based 系统，在 forward pass 期间记录操作，然后反向重放它们以计算精确 Gradient |
| nn.Module | “一个 layer” | 任意 differentiable computation block 的基类——注册 parameters、支持 nesting、处理 train/eval modes |
| state_dict | “model weights” | 一个把 parameter names 映射到 Tensor 的 OrderedDict——trained model 的可移植、可序列化表示 |
| .backward() | “计算 Gradient” | 反向遍历 computational graph，为每个带有 requires_grad=True 的 leaf Tensor 计算并累积 Gradient |
| .to(device) | “移动到 GPU” | 递归地把所有 parameters 和 buffers 转移到指定 device（CPU、CUDA、MPS） |
| DataLoader | “data pipeline” | 一个 iterator，会对来自 Dataset 的数据执行 batching、shuffling，并可选地并行化 data loading |
| Mixed precision | “使用 float16” | 使用 float16 forward/backward 提升速度，同时保留 float32 master weights 以保证 numerical stability |
| Eager execution | “立即运行” | 操作在被调用时立即执行，而不是推迟到之后的 compilation step——这是区分 PyTorch 与 TF 1.x 的核心设计选择 |
| zero_grad | “重置 Gradient” | 在下一次 backward pass 前把所有 parameter gradients 置零，因为 PyTorch 默认会累积 Gradient |

## 延伸阅读
- Paszke et al., PyTorch: یک سبک ضروری، کتابخانه یادگیری عمیق با عملکرد بالا (2019)  توضیح PyTorch 设计权衡的原始论文
- آموزش های PyTorch:  یادگیری PyTorch با مثال ها (https://pytorch.org/tutorials/beginner/pytorch_with_examples.html) از Tensor تا nn.Module راه رسمی
- راهنمای تنظیم عملکرد PyTorch (https://pytorch.org/tutorials/recipes/recipes/tuning_guide.html)مختل دقیق¬کارگران DataLoader٬ حافظه ی پینی و سایر بهینه سازی های تولید
- هراس هِ، "آزم کردن یادگیری عمیق"https://horace.io/brrr_intro.html) چرا آموزش GPU 快速 و همچنین استراتژی های بهینه سازی خاص PyTorch
