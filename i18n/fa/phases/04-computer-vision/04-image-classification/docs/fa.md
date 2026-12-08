# طبقه بندی تصویر

> طبقه بندی کننده یک تابع توزیع احتمال از پیکسل ها تا کلاس های بالا است.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 2 Lesson 09 (Model Evaluation), Phase 3 Lesson 10 (Mini Framework), Phase 4 Lesson 03 (CNNs)
**Time:** ~75 minutes

## هدف یادگیری

- در CIFAR-10 بالا ساخت پایپلین طبقه بندی تصویر از انتبه: مجموعه داده ها٬ افزایش٬ مدل٬ حلقه آموزش٬ ارزیابی
- 解释作用 هر组件 ((dataloader、loss、optimizer、scheduler、augmentation) ، و پیش بینی هر یک از آنها چگونه به نظر می رسد
- از صفر تا رسیدن به مخلوط شدن و برش و صاف کردن برچسب، توضیح دهید که چه زمانی ارزش اضافه کردن آنها را دارد
- 阅读 گیج کننده ماتریکس 和 دقیق / بازپس گرفتن جدول در کلاس، با دقت جمع آوری  خارج از اطلاعات تشخیص داده مجموعه داده ها و مدل مدل

## 问题

هر یک از وظایف بصری نهایی، در سطح خاصی به طبقه بندی تصویر اختصاص می یابد. شناسایی، مناطق، طبقه بندی، تقسیم بندی، پیکسل ها، طبقه بندی، بازیافت، طبق ترتیب مشابهی با مرکزهای کلاس. طبقه بندی، یعنی حلقه ی داده ها، سیاست افزایش، از دست دادن، ارزیابی، و در این مرحله می تواند به قابلیت های اصلی تمام وظایف دیگر منتقل شود.

اکثر اشکال طبقه بندی در مدل نیست. آنها در خط خط درمی آیند: خراب شدن استاندارد سازی ٬ بدون تغییر مجموعه آموزشی٬ افزایش برچسب های منحرف شده٬ توسط داده های آموزش داده شده  آلودگی تایید تقسیم٬ پس از دوره 30 ٬ نرخ انتشار یادگیری٬ یک در تنظیمات درست زیر می تواند به 93% CNN در CIFAR-10 برسد، در تنظیمات خراب معمولا فقط می تواند 70-75% را بدست آورد، در حالی که منحنیات از دست دادن به نظر می رسد تمام طول بسیار منطقی است.

اين کلاس دستي ميکنه و تمام لوله ها رو ميسازه، هر قسمتي رو امتحان ميکنه.`torchvision.datasets`هرچیزی که ممکنه در داخل بگ پنهان باشه

## 核心概念

### خط لوله طبقه بندی

```mermaid
flowchart LR
    A["Dataset<br/>(images + labels)"] --> B["Augment<br/>(random transforms)"]
    B --> C["Normalise<br/>(mean/std)"]
    C --> D["DataLoader<br/>(batch + shuffle)"]
    D --> E["Model<br/>(CNN)"]
    E --> F["Logits<br/>(N, C)"]
    F --> G["Cross-entropy loss"]
    F --> H["Argmax<br/>at eval"]
    G --> I["Backward"]
    I --> J["Optimizer step"]
    J --> K["Scheduler step"]
    K --> E

    style A fill:#dbeafe,stroke:#2563eb
    style E fill:#fef3c7,stroke:#d97706
    style G fill:#fecaca,stroke:#dc2626
    style H fill:#dcfce7,stroke:#16a34a
```

هر خطي که در اين چرخه هست ممکنه با بگي باشه.`model(x).softmax()` محاسبه اشتباه درجه بندی.  افزونه ها فقط برای ورودی ها استفاده می شوند، نه برای برچسب ها، به جز مخلوط، زیرا همزمان دو را مخلوط می کند.`optimizer.zero_grad()` باید هر مرحله را یک بار اجرا کند؛ از طریق آن به طور تدریجی جمع می شود، به نظر می رسد که سرعت یادگیری بسیار نامستقیم است. هر یک از این اشکال باعث می شود که منحنی یادگیری تغییر کند، اما اشتباهات را نمی کند.

### انترپی کراس ̊logits با softmax

طبقه بندی کننده 会为每张图像产生 `C`个数字,称为logits. 应用软max 会将它们转换为概率分布:

```math
\mathop{\mathrm{softmax}}(z)_i = \frac{\exp(z_i)}{\sum_j \exp(z_j)}
```

احتمال منفی log cross-entropy 衡量正确 class:

```math
\begin{aligned}
\mathrm{CE}(z, y) &= -\log\left( \mathop{\mathrm{softmax}}(z)_y \right) \\
&= -z_y + \log\left( \sum_j \exp(z_j) \right)
\end{aligned}
```

شکل سمت راست= شکل ثابت عدد`nn.CrossEntropyLoss`در یک آپ می شود که نرممکس + NLL را به طور مستقیم دریافت کند.$\log(\mathop{\mathrm{softmax}}(\mathop{\mathrm{softmax}}(z)))$، اين مقدار بي معنييه

### چرا افزايش موثر است

CNN نسبت به ترجمه  دارای تعصب محرک است (((از اشتراک وزن است) ، اما نسبت به محصولات٬ فلپس٬ رنگ های عصبی یا محصورتی  هیچ گونه تغییر داخلی ندارد٬٬ تنها راه برای ایجاد این تغییرات، این است که به آن اجازه دهد تا بتواند این تغییرات را در پیکسل ها مشاهده کند٬٬ هر تغییر تصادفی در طول تمرین در حال نشان دادن است: این دو تصویر دارای برچسب مشابه هستند٬ یاد بگیرند که می توانند تفاوت را نادیده بگیرند٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

```
Original crop:  "dog facing left"
Flip:           "dog facing right"       <- same label, different pixels
Rotate(+15):    "dog, slight tilt"
Colour jitter:  "dog in warmer light"
RandomErasing:  "dog with patch missing"
```

规则是: افزون 必须保留标签――对数字做切割和旋转可能将6 变成9; برای این مجموعه داده، شما باید از محدوده های چرخش کوچکتر استفاده کنید،并选择尊重 اعداد متغیرات خاص افزایشها――

### مخلوط کردن و برش کردن

معمولا افزايش ميکنه، اما برچسب ها رو نگه داريم**Mixup**و**cutmix**من هم با هم اين موضوع رو حل مي کنم

```
Mixup:
  lambda ~ Beta(a, a)
  x = lambda * x_i + (1 - lambda) * x_j
  y = lambda * y_i + (1 - lambda) * y_j

Cutmix:
  paste a random rectangle of x_j into x_i
  y = area-weighted mix of y_i and y_j
```

چرا این کار مفید است: مدل نه دوباره به یاد آوردن یک هدف داغ، بلکه یادگیری در کلاس ها                                                                                                                                                                                                                                                     

### صاف کردن برچسب

...با هم مخلوط شدن`[0, 0, 1, 0, 0]`به عنوان هدف آموزش، به جای استفاده`[eps/C, eps/C, 1-eps+eps/C, eps/C, eps/C]`، از جمله`eps`این مانند 0.1 است مانند یک مقدار کوچک است که یک هدف داغ با توزیع یکسانی مخلوط است، بنابراین مجموعی هنوز هم برای 1) است.`nn.CrossEntropyLoss(label_smoothing=0.1)`

### ارزیابی خارج از دقت

دقت جمع آوری می تواند عدم تعادل را پنهان کند. اگر همیشه طبق اکثریت را پیش بینی کنید، می توانید 90 درصد را نیز بدست آورید. واقعاً به شما می گویم چه اتفاقی افتاده است.

- **Per-class accuracy** هر کلاس یک عدد؛ بلافاصله نشان دادن عدم عملکرد طبقه بندی
- **Confusion matrix** $C \times C$شبکه، از جمله ردیف$i$کل$j$= کلاس واقعی$i$被预测为 کلاس$j$تعداد: دیآگنال ها درست پیش بینی شده اند، دیآگنال های غیرقابل پیش بینی فقط مدل هستند.
- **Top-1 / Top-5** درست کلاس در اولین 1 یا 5 پیش بینی در;Top-5 برای ImageNet  بسیار مهم است، چون مانند Norwich Terrier و Norfolk Terrier چنین کلاس ها 确实存在差义。
- **Calibration (ECE)** 0.8 اطمینان پیش بینی آیا واقعا 80% از زمان درست است؟ شبکه های مدرن  سیستماتیک بیش از حد مطمئن؛ می تواند با مقیاس گذاری دمای یا اصلاح برچسب استفاده شود 


```figure
receptive-field
```

## ساختش

### 步骤 1: مجموعه داده های مصنوعی مشخص

CIFAR-10 در دیسک قرار دارد. برای اینکه این کلاس قابل تکرار و سریع باشد، ما یک مجموعه داده های مصنوعی ساختیم که شبیه CIFAR باشد. یعنی با ساختار مخصوص کلاس، مدل باید تصاویر 32x32 RGB را یاد بگیریم.

```python
import numpy as np
import torch
from torch.utils.data import Dataset


def synthetic_cifar(num_per_class=1000, num_classes=10, seed=0):
    rng = np.random.default_rng(seed)
    X = []
    Y = []
    for c in range(num_classes):
        centre = rng.uniform(0, 1, (3,))
        freq = 2 + c
        for _ in range(num_per_class):
            yy, xx = np.meshgrid(np.linspace(0, 1, 32), np.linspace(0, 1, 32), indexing="ij")
            r = np.sin(xx * freq) * 0.5 + centre[0]
            g = np.cos(yy * freq) * 0.5 + centre[1]
            b = (xx + yy) * 0.5 * centre[2]
            img = np.stack([r, g, b], axis=-1)
            img += rng.normal(0, 0.08, img.shape)
            img = np.clip(img, 0, 1)
            X.append(img.astype(np.float32))
            Y.append(c)
    X = np.stack(X)
    Y = np.array(Y)
    idx = rng.permutation(len(X))
    return X[idx], Y[idx]


class ArrayDataset(Dataset):
    def __init__(self, X, Y, transform=None):
        self.X = X
        self.Y = Y
        self.transform = transform

    def __len__(self):
        return len(self.X)

    def __getitem__(self, i):
        img = self.X[i]
        if self.transform is not None:
            img = self.transform(img)
        img = torch.from_numpy(img).permute(2, 0, 1)
        return img, int(self.Y[i])
```

هر کلاس دارای رنگ های خاص خود و الگوی فرکانس، دوباره اضافه کردن صداهای گاوسی، مجبور کردن مدل یاد گرفتن سیگنال، نه پیکسل های حافظه.

### 步骤 2:نورمال سازی و افزایش

هر خط خطي چشم دو نوع تحول داره

```python
def standardize(mean, std):
    mean = np.array(mean, dtype=np.float32)
    std = np.array(std, dtype=np.float32)
    def _fn(img):
        return (img - mean) / std
    return _fn


def random_hflip(p=0.5):
    def _fn(img):
        if np.random.random() < p:
            return img[:, ::-1, :].copy()
        return img
    return _fn


def random_crop(pad=4):
    def _fn(img):
        h, w = img.shape[:2]
        padded = np.pad(img, ((pad, pad), (pad, pad), (0, 0)), mode="reflect")
        y = np.random.randint(0, 2 * pad)
        x = np.random.randint(0, 2 * pad)
        return padded[y:y + h, x:x + w, :]
    return _fn


def compose(*fns):
    def _fn(img):
        for fn in fns:
            img = fn(img)
        return img
    return _fn
```

در فصل  پیش از استفاده از بازتاب-پاد، به جای صفر-پاد، چون سیاه مرز یک سیگنال است، مدل 会学会 به شیوه ای بی فایده آن را نادیده بگیرد.

### 步骤 3: مخلوط

در مرحله آموزش 内部混合两张图像 和两个标签── آن را برای تغییر دسته ای انجام می دهد، بنابراین آن را در نزدیکی عبور جلو قرار می دهد، نه در داخل مجموعه داده ها──

```python
def mixup_batch(x, y, num_classes, alpha=0.2):
    if alpha <= 0:
        return x, torch.nn.functional.one_hot(y, num_classes).float()
    lam = float(np.random.beta(alpha, alpha))
    idx = torch.randperm(x.size(0), device=x.device)
    x_mixed = lam * x + (1 - lam) * x[idx]
    y_onehot = torch.nn.functional.one_hot(y, num_classes).float()
    y_mixed = lam * y_onehot + (1 - lam) * y_onehot[idx]
    return x_mixed, y_mixed


def soft_cross_entropy(logits, soft_targets):
    log_probs = torch.log_softmax(logits, dim=-1)
    return -(soft_targets * log_probs).sum(dim=-1).mean()
```

`soft_cross_entropy`این در مورد توزیع نرم لیبل است. وقتی هدف یک گرم است، به حالت یک گرم عادی تبدیل می شود.

### مرحله 4: حلقه آموزش

完整配方: در طول یک بار داده ها، هر دسته 计算 یک بار گرادیان، هر دوره  اجرای یک مرحله برنامه ریزی کننده

```python
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torch.optim import SGD
from torch.optim.lr_scheduler import CosineAnnealingLR

def train_one_epoch(model, loader, optimizer, device, num_classes, use_mixup=True):
    model.train()
    total, correct, loss_sum = 0, 0, 0.0
    for x, y in loader:
        x, y = x.to(device), y.to(device)
        if use_mixup:
            x_m, y_soft = mixup_batch(x, y, num_classes)
            logits = model(x_m)
            loss = soft_cross_entropy(logits, y_soft)
        else:
            logits = model(x)
            loss = nn.functional.cross_entropy(logits, y, label_smoothing=0.1)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        loss_sum += loss.item() * x.size(0)
        total += x.size(0)
        # Training accuracy vs the un-mixed labels `y` is only an approximation
        # when mixup is on (the model saw soft targets, not y). Treat it as a
        # rough progress signal; rely on val accuracy for real performance.
        with torch.no_grad():
            pred = logits.argmax(dim=-1)
            correct += (pred == y).sum().item()
    return loss_sum / total, correct / total


@torch.no_grad()
def evaluate(model, loader, device, num_classes):
    model.eval()
    total, correct = 0, 0
    loss_sum = 0.0
    cm = torch.zeros(num_classes, num_classes, dtype=torch.long)
    for x, y in loader:
        x, y = x.to(device), y.to(device)
        logits = model(x)
        loss = nn.functional.cross_entropy(logits, y)
        pred = logits.argmax(dim=-1)
        for t, p in zip(y.cpu(), pred.cpu()):
            cm[t, p] += 1
        loss_sum += loss.item() * x.size(0)
        total += x.size(0)
        correct += (pred == y).sum().item()
    return loss_sum / total, correct / total, cm
```

هر بار که يه حلقه آموزش رو مي نويسيم بايد پنج تا متغير رو چک کنيم:

1. آموزش پیش调用`model.train()`,مقدره پیش调用 `model.eval()`، این تغییر در ترک و رفتار دسته بندی می کنه
2. در`.backward()`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             `.zero_grad()`
3. 累积 متریک 时使用 `.item()`، این باعث نمی شود نمودار محاسباتی همیشه زنده بماند.
4. ارزیابی 期间使用 `@torch.no_grad()`, حفظ حافظه و زمان , جلوگیری از حوادث کوچک
5. برای اجزای خام انجام argmax، به جای برای softmax انجام argmax، نتیجه همان، کمتر از یک op¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

### مرحله 5: جمع آوری

استفاده上一课的`TinyResNet`، چند دوره را آموزش بده و بعدش ارزیابی کن

```python
from main import synthetic_cifar, ArrayDataset
from main import standardize, random_hflip, random_crop, compose
from main import mixup_batch, soft_cross_entropy
from main import train_one_epoch, evaluate
# TinyResNet comes from the previous lesson (03-cnns-lenet-to-resnet).
# Adjust the import path to wherever you stored the previous lesson's code.
from cnns_lenet_to_resnet import TinyResNet  # example placeholder

X, Y = synthetic_cifar(num_per_class=500)
split = int(0.9 * len(X))
X_train, Y_train = X[:split], Y[:split]
X_val, Y_val = X[split:], Y[split:]

mean = [0.5, 0.5, 0.5]
std = [0.25, 0.25, 0.25]
train_tf = compose(random_hflip(), random_crop(pad=4), standardize(mean, std))
eval_tf = standardize(mean, std)

train_ds = ArrayDataset(X_train, Y_train, transform=train_tf)
val_ds = ArrayDataset(X_val, Y_val, transform=eval_tf)

train_loader = DataLoader(train_ds, batch_size=128, shuffle=True, num_workers=0)
val_loader = DataLoader(val_ds, batch_size=256, shuffle=False, num_workers=0)

device = "cuda" if torch.cuda.is_available() else "cpu"
model = TinyResNet(num_classes=10).to(device)
optimizer = SGD(model.parameters(), lr=0.1, momentum=0.9, weight_decay=5e-4, nesterov=True)
scheduler = CosineAnnealingLR(optimizer, T_max=10)

for epoch in range(10):
    tr_loss, tr_acc = train_one_epoch(model, train_loader, optimizer, device, 10, use_mixup=True)
    va_loss, va_acc, _ = evaluate(model, val_loader, device, 10)
    scheduler.step()
    print(f"epoch {epoch:2d}  lr {scheduler.get_last_lr()[0]:.4f}  "
          f"train {tr_loss:.3f}/{tr_acc:.3f}  val {va_loss:.3f}/{va_acc:.3f}")
```

در مجموعه داده های مصنوعی، در پنج دوره به دقت تایید کامل نزدیک می شود، این دقیقاً تمرکز است: پایپ لاین درست است، مدل می تواند چیزی را یاد بگیرد.

### مرحله 6: Read ماتریس سردرگمی

فقط با دقت نميتونم بهت بگم مدل در کجا شکست خورده؟

```python
def print_confusion(cm, labels=None):
    c = cm.shape[0]
    labels = labels or [str(i) for i in range(c)]
    print(f"{'':>6}" + "".join(f"{l:>5}" for l in labels))
    for i in range(c):
        row = cm[i].tolist()
        print(f"{labels[i]:>6}" + "".join(f"{v:>5}" for v in row))
    print()
    tp = cm.diag().float()
    fp = cm.sum(dim=0).float() - tp
    fn = cm.sum(dim=1).float() - tp
    prec = tp / (tp + fp).clamp_min(1)
    rec = tp / (tp + fn).clamp_min(1)
    f1 = 2 * prec * rec / (prec + rec).clamp_min(1e-9)
    for i in range(c):
        print(f"{labels[i]:>6}  prec {prec[i]:.3f}  rec {rec[i]:.3f}  f1 {f1[i]:.3f}")

_, _, cm = evaluate(model, val_loader, device, 10)
print_confusion(cm)
```

行是真类,列是预测;; در میان کلاس های 3 و 5 出现 شمارش های خارج از خط، به این معنی که مدل 混了这两类,并为定向数据收集或类特定增强提供起点;;

## استفاده کن

`torchvision`تمام مطالب بالا رو به اجزای معمول بسته بندی می کنم. برای واقعی CIFAR-10، تمام لوله فقط چهار خط لازم است.

```python
from torchvision.datasets import CIFAR10
from torchvision.transforms import Compose, RandomCrop, RandomHorizontalFlip, ToTensor, Normalize

mean = (0.4914, 0.4822, 0.4465)
std = (0.2470, 0.2435, 0.2616)
train_tf = Compose([
    RandomCrop(32, padding=4, padding_mode="reflect"),
    RandomHorizontalFlip(),
    ToTensor(),
    Normalize(mean, std),
])
eval_tf = Compose([ToTensor(), Normalize(mean, std)])

train_ds = CIFAR10(root="./data", train=True,  download=True, transform=train_tf)
val_ds   = CIFAR10(root="./data", train=False, download=True, transform=eval_tf)
```

دو نکته باید توجه داشته باشید: معنی / استد**dataset-specific**در واقع، آنها در مجموعه آموزشی CIFAR-10 بر روی حساب شده، نه ImageNet؛ پاد بازتاب سیاست محصول متفق جامعه است. در اینجا، کاپی کردن پیوند تصاویر تصاویر شبکه باعث می شود تا حدود 1٪ از دقت نشت، و این نوع مشکلات معمولا باید به مدل پروفایل شخصی زمانی کشف شود.

## تحویلش بده

本课会产出:

- `outputs/prompt-classifier-pipeline-auditor.md` یک سریال سریع برای آموزش و بررسی در مورد اینکه آیا پنج متغیر بالا را برآورده می کند، و اولین نقض را آشکار می کند.
- `outputs/skill-classification-diagnostics.md` یک مهارت، داده شده ماتریس سردرگمی و نام های کلاس 列表后,总结 per class failures,并提出最有影响的单个修复──

## تمرین

1. **(Easy)**در مجموعه داده های مصنوعی، با استفاده از یک مدل، آموزش های مختلف با اختلاط و بدون اختلاط، هر آموزش پنج دوره است.
2. **(Medium)**实现 Cutout: در هر张 آموزش تصویر 中随机把一个8×8 方块置零,并运行ablation,对比无增长、hflip+crop、hflip+crop+cutout、hflip+crop+mixup。 گزارش دقت هر تنظیمات وال。
3. **(Hard)**构建 CIFAR-100 پایپلائن ((100 کلاس، اندازه ورودی یکسان) ،并复现一次ResNet-34 تمرین اجرا، باعث تفاوت نتایج با دقت منتشر شده در 1% 以内。

## 关键术语

| Term | 人们通常怎么说 | 它实际是什么意思 |
|------|----------------|----------------------|
| Logits | “Raw outputs” | 每张图像对应的 pre-softmax C 维 Vector；cross-entropy 期望接收它们，而不是 softmaxed values |
| Cross-entropy | “The loss” | 正确 class 的 negative log-probability；在一个稳定 op 中结合 log-softmax 和 NLL |
| DataLoader | “The batcher” | 用 shuffling、batching 和（可选）multi-worker loading 包装 dataset；一半 training bugs 都会被怪到它头上 |
| Augmentation | “Random transforms” | training time 的任何 pixel-level transform，只要它保留 label；教会 CNN 它原生不具备的 invariances |
| Mixup / Cutmix | “Mix two images” | 同时混合 inputs 和 labels，让 classifier 学习平滑插值，而不是硬边界 |
| Label smoothing | “Softer targets” | 用 (1-eps+eps/C, eps/C, ...) 替换 one-hot；改善 calibration，并略微提升 accuracy |
| Top-k accuracy | “Top-5” | 正确 class 位于 k 个最高 probability predictions 之中；用于包含真实歧义 classes 的 datasets |
| Confusion matrix | “Where errors live” | C x C table，其中 entry (i, j) 统计 true class i 被预测为 j 的 images 数量；diagonal 是正确项，off-diagonal 告诉你该修什么 |

## 延伸阅读

- [CS231n: Training Neural Networks](https://cs231n.github.io/neural-networks-3/)  هنوز هم در مورد آموزش پایپ لاین
- [Bag of Tricks for Image Classification (He et al., 2019)](https://arxiv.org/abs/1812.01187) تمام تکنیک های کوچک با هم، می تواند باعث شود دقت ResNet بالا از ImageNet  افزایش 3-4 درصد
- [mixup: Beyond Empirical Risk Minimization (Zhang et al., 2017)](https://arxiv.org/abs/1710.09412) مقاله مخلوط اولیه ؛ ۳ صفحه نظریه به علاوه تجربیات متقاعد کننده
- [Why temperature scaling matters (Guo et al., 2017)](https://arxiv.org/abs/1706.04599)اين مقاله ثابت کرد که شبکه هاي مدرن اشتباهي در اندازه گيري وجود داره و با استفاده از يک پارامتر اسکالري اصلاحش کرد
