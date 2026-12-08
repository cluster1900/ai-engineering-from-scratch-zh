# انتقال یادگیری و تنظیم دقیق

> 别人已经花了上百万GPU 小时,教会一个神经网络 识别边缘、纹理和物体部件是什么样子――在你训练自己的模型之前,你应该借这些功能――

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 03 (CNNs), Phase 4 Lesson 04 (Image Classification)
**Time:** ~75 minutes

## هدف یادگیری
- 区分 ویژگی استخراج و تنظیم دقیق،并根据 اندازه مجموعه داده ها٬ فاصله دامنه و بودجه محاسبه 选择合适方法
- به صورت پیش از آموزش ستون فقرات، جایگزین سر طبقه بندی، و در 20 行 فقط سر آموزش  دریافت پایه قابل استفاده
- با استفاده از نرخ یادگیری تبعیض آمیز  لایه های تدریجی را تجزیه کنید، تا میزان بروزرسانی ویژگی های عمومی اولیه کمتر از ویژگی های خاص وظیفه دوره بعدی باشد
- 诊断三类常见失败: بلوک های غیر منجمد بالا LR 过高导致 ویژگی های انحراف٬ مجموعه داده های کوچک بالا آمار BN سقوط، و همچنین فراموشی فاجعه بار

## 问题
در ImageNet آموزش یک ResNet-50 حدود 2000 ساعت GPU نیاز دارد. کمی از تیم ها قادر به انجام این بودجه برای هر یک از وظایف آن هستند. تقریباً تمام تیم های آن واقعاً یک ستون فقرات پیش از آموزش هستند و سر جدید را اضافه می کنند. این سر در چند صد یا چند هزار تصویر خاص با این کار آموزش دیده است.

این یک راه است. هیچ یک از این شبکه های تلویزیونی که در ImageNet آموزش دیده اند، اولین بلاک آن، کنو به فلترهای شهری می پردازد. چند بلوک بعد، بافت ها و الگوهای ساده را یاد می گیرند. چند بلوک وسط، بخش های شیری را یاد می گیرند.

انتقال خوب انجام دهید سه خطا در انتظار شما وجود دارد: با استفاده از نرخ یادگیری بیش از حد بالا  تخریب ویژگی های پیش از آموزش؛ 结过多 منجر به کمبود اطلاعات مدل؛ اجازه دهید آمار اجرا BatchNorm 漂移 به یک مجموعه داده کوچک به بالا، و بقیه شبکه عصبی هرگز از این مجموعه داده ها یاد گرفته چیزی نیست.

## 概念
### خصوصیت های تیتینگ در مقابل تنظیم دقیق

دو نوع روش، بستگی به اینکه چه ویژگی های پیش از آموزش و چه مقدار داده داری دارد.

```mermaid
flowchart TB
    subgraph FE["Feature extraction — backbone frozen"]
        FE1["Pretrained backbone<br/>(no gradient)"] --> FE2["New head<br/>(trained)"]
    end
    subgraph FT["Fine-tuning — end-to-end"]
        FT1["Pretrained backbone<br/>(tiny LR)"] --> FT2["New head<br/>(normal LR)"]
    end

    style FE1 fill:#e5e7eb,stroke:#6b7280
    style FE2 fill:#dcfce7,stroke:#16a34a
    style FT1 fill:#fef3c7,stroke:#d97706
    style FT2 fill:#dcfce7,stroke:#16a34a
```

经验法则:

| Dataset size | Domain distance | Recipe |
|--------------|-----------------|--------|
| < 1k images | 接近 ImageNet | 冻结 backbone，只训练 head |
| 1k-10k | 接近 | 冻结前 2-3 个 stages，fine-tune 其余部分 |
| 10k-100k | 任意 | 使用 discriminative LR 进行 end-to-end fine-tune |
| 100k+ | 远 | Fine-tune 全部参数；如果 domain 足够远，考虑从零训练 |

 نزدیک به ImageNet大致 به معنای داشتن محتوای شبیه به اشیاء تصاویر طبیعی RGB¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

### چرا یخ زدن اصلاً کار ميکنه

ویژگی های ImageNet که CNN آموخته است به ویژه برای این 1000 دسته بندی طراحی نشده است. آنها به طور خاص برای ویژگی های آماری تصویر طبیعی: لبه های محدودی جهت، بافت ها، الگوهای تعارض، الگوهای اولیه شکل مناسب هستند. این ویژگی های آماری در تقریبا هر دامنه تصویری که انسان می تواند بیان کند بسیار پایدار است. به همین دلیل است که یک مدل آموزش یافته در ImageNet، در CIFAR-10 با شات صفر جدید، فقط یک سر خطی (که ستون فقرات دقیق نیست) را می تواند به 80٪ + دقت برساند.

### نرخ یادگیری تبعیض آمیز

وقتی که شما واقعاً می توانید، لایه های اولیه باید از لایه های دیرتر آموزش داده شوند. لایه های اولیه، ویژگی های عمومی شما را حفظ می کنند. لایه های دیرتر باید ساختار خاص وظایف را به شدت تنظیم کنند.

```
Typical recipe:

  stage 0 (stem + first group): lr = base_lr / 100    (mostly fixed)
  stage 1:                       lr = base_lr / 10
  stage 2:                       lr = base_lr / 3
  stage 3 (last backbone group): lr = base_lr
  head:                          lr = base_lr  (or slightly higher)
```

در PyTorch، این فقط به گروه های پارامتر Optimizer منتقل می شود.

### مشکل BatchNorm

لایه های BN در ImageNet بالا محاسبه شده است`running_mean`و`running_var`بفرها. اگر وظیفه شما دارای توزیع پیکسل های مختلف باشد، مانند نوردهی متفاوت، سنسورهای مختلف، فضای مختلف رنگ، پس این بفر ها، اشتباه هستند.

1. **在 train mode 下 fine-tune BN。**让 BN 随其它部分一起更新运行统计――当任务数据集 中等大小(>= 5k نمونه)
2. **在 eval mode 下冻结 BN。**نگه داشتن آمار ImageNet، فقط تمرین وزنها── وقتی مجموعه داده های شما کوچک تا میانگین متحرک BN می شود 会很杂时,这是正确选择──
3. **用 GroupNorm 替换 BN。**完全移除 حرکت متوسط 问题── برای تشخیص و تقسیم ستون فقرات، چون هر GPU بالا از اندازه دسته 很小──

درست بودن اين کار رو 5 تا 15 درصد کاهش ميده

### طراحی سر

سر طبقه بندی کننده 1-3 لایه خطی است با یک تخلیه انتخابی. هر ستون فقرات مشعل با یک سر متروکه، شما نیاز به جایگزینی آن دارید.

```
backbone.fc = nn.Linear(backbone.fc.in_features, num_classes)          # ResNet
backbone.classifier[1] = nn.Linear(..., num_classes)                    # EfficientNet, MobileNet
backbone.heads.head = nn.Linear(..., num_classes)                       # torchvision ViT
```

对于小数据集,一个单线层通常就足够了──当任务分布和背骨的训练分布 相距更远时,添加隐藏层(线性 -> ReLU -> 脱离 ->线性) 有帮助──

### تجزیه LR طبق لایه

این نسخه ساده تر از LR مدرن است که در میان "BEiT、DINOv2、ViT-B fine-tunes" استفاده می شود.

```math
\text{lr\_layer}_k = \text{base\_lr} \cdot \text{decay}^{L - k}
```

وقتی زوال = 0.75 و L = 12 بلوک ترانسفورماتور 时,第一个块的训练 LR 是头 LR 的 `0.75^11 ≈ 0.04x` برای ترانسفورمرهای دقیق بیشتر از برای CNN مهمتر است؛ برای CNN ها، LR های گروه بندی شده به طور معمول کافی است

### چه چیزی را ارزیابی کنیم

دو نفر در شروع اجرا می کنند که تعداد آنها را دنبال نمی کنند:

- **Pretrained-only accuracy**درست بودن ریخته ریزش سر... این کف شماست...
- **Fine-tuned accuracy** آموزش کامل 后同一个模型的精度──这是你的天花──

اگر خوب تنظیم شده کمتر از آموزش پیش از خود، شما در حال یادگیری یا BN خطا بود.


```figure
transfer-learning
```

## ساختش
### 步骤 1: یک ستون فقرات پیش از آموزش بارگذاری کنید و آن را بررسی کنید

```python
import torch
import torch.nn as nn
from torchvision.models import resnet18, ResNet18_Weights

backbone = resnet18(weights=ResNet18_Weights.IMAGENET1K_V1)
print(backbone)
print()
print("classifier head:", backbone.fc)
print("feature dim:", backbone.fc.in_features)
```

`ResNet18`چهار مرحله هست`layer1..layer4`), 外加一个干 和一个 `fc`هر ستون فقرات طبقه بندی مشعل دارای ساختار مشابهی است.

### 步骤 2: استخراج ویژگی  همه چیز را منجمد کنید، سر را جایگزین کنید

```python
def make_feature_extractor(num_classes=10):
    model = resnet18(weights=ResNet18_Weights.IMAGENET1K_V1)
    for p in model.parameters():
        p.requires_grad = False
    model.fc = nn.Linear(model.fc.in_features, num_classes)
    return model

model = make_feature_extractor(num_classes=10)
trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
frozen = sum(p.numel() for p in model.parameters() if not p.requires_grad)
print(f"trainable: {trainable:>10,}")
print(f"frozen:    {frozen:>10,}")
```

فقط`model.fc`...استراکتور ویژگی های منجمد

### 步骤 3: تنظیم دقیق تبعیض آمیز

یک ابزار برای ساخت گروه های پارامتر با نرخ یادگیری خاص مرحله ای

```python
def discriminative_param_groups(model, base_lr=1e-3, decay=0.3):
    stages = [
        ["conv1", "bn1"],
        ["layer1"],
        ["layer2"],
        ["layer3"],
        ["layer4"],
        ["fc"],
    ]
    groups = []
    for i, names in enumerate(stages):
        lr = base_lr * (decay ** (len(stages) - 1 - i))
        params = [p for n, p in model.named_parameters()
                  if any(n.startswith(k) for k in names)]
        if params:
            groups.append({"params": params, "lr": lr, "name": "_".join(names)})
    return groups

model = resnet18(weights=ResNet18_Weights.IMAGENET1K_V1)
model.fc = nn.Linear(model.fc.in_features, 10)
for p in model.parameters():
    p.requires_grad = True

groups = discriminative_param_groups(model)
for g in groups:
    print(f"{g['name']:>10s}  lr={g['lr']:.2e}  params={sum(p.numel() for p in g['params']):>8,}")
```

`decay=0.3`نشان دادن هر مرحله از سرعت تمرین 30 درصد از مرحله بعدی است.`fc` بدست آور`base_lr`،`layer4` بدست آور`0.3 * base_lr`،`conv1` بدست آور`0.3^5 * base_lr ≈ 0.00243 * base_lr` به نظر خیلی خوب می رسد؛ تجربه آن واقعا موثر است

### 步骤 4: دسته بندی

استفاده کنید برای انجام آمار BN و نه برای انجام وزن های خود

```python
def freeze_bn_stats(model):
    for m in model.modules():
        if isinstance(m, (nn.BatchNorm1d, nn.BatchNorm2d, nn.BatchNorm3d)):
            m.eval()
            for p in m.parameters():
                p.requires_grad = False
    return model
```

در هر دوره شروع کردن`model.train()`بعدش ازش استفاده کن`model.train()`تمام محتوا را به حالت آموزش قطع می کند؛ این تابع فقط به لایه های BN به سمت برعکس قطع می شود.

### 步骤 5: یک حلقه دقیق تنظیم حداقل از انت به انت

```python
from torch.optim import SGD
from torch.utils.data import DataLoader
from torch.optim.lr_scheduler import CosineAnnealingLR
import torch.nn.functional as F

def fine_tune(model, train_loader, val_loader, device, epochs=5, base_lr=1e-3, freeze_bn=False):
    model = model.to(device)
    groups = discriminative_param_groups(model, base_lr=base_lr)
    optimizer = SGD(groups, momentum=0.9, weight_decay=1e-4, nesterov=True)
    scheduler = CosineAnnealingLR(optimizer, T_max=epochs)

    for epoch in range(epochs):
        model.train()
        if freeze_bn:
            freeze_bn_stats(model)
        tr_loss, tr_correct, tr_total = 0.0, 0, 0
        for x, y in train_loader:
            x, y = x.to(device), y.to(device)
            logits = model(x)
            loss = F.cross_entropy(logits, y, label_smoothing=0.1)
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            tr_loss += loss.item() * x.size(0)
            tr_total += x.size(0)
            tr_correct += (logits.argmax(-1) == y).sum().item()
        scheduler.step()

        model.eval()
        va_total, va_correct = 0, 0
        with torch.no_grad():
            for x, y in val_loader:
                x, y = x.to(device), y.to(device)
                pred = model(x).argmax(-1)
                va_total += x.size(0)
                va_correct += (pred == y).sum().item()
        print(f"epoch {epoch}  train {tr_loss/tr_total:.3f}/{tr_correct/tr_total:.3f}  "
              f"val {va_correct/va_total:.3f}")
    return model
```

از دستورات بالا استفاده کنيد.`ResNet18-IMAGENET1K_V1`از حدود ۷۰ درصد دقت صوتی خطی به ۹۳ درصد افزایش می یابد. اگر فقط سر را تمرین کنید و کاملاً نخاع را حرکت ندهید، دقت در حدود ۸۶ درصد می شود.

### 步骤 6: تخفیف آهسته ای

یک نوع از پایان به پایان هر دوره 解一个阶段的时间表――它以额外的时代为代价缓解特征漂移――

```python
def progressive_unfreeze_schedule(model):
    stages = ["layer4", "layer3", "layer2", "layer1"]
    yielded = set()

    def start():
        for p in model.parameters():
            p.requires_grad = False
        for p in model.fc.parameters():
            p.requires_grad = True

    def unfreeze(epoch):
        if epoch < len(stages):
            name = stages[epoch]
            yielded.add(name)
            for n, p in model.named_parameters():
                if n.startswith(name):
                    p.requires_grad = True
            return name
        return None

    return start, unfreeze
```

در اولین عصر  قبل از یک بار استفاده کنید `start()` در هر دوره 开始时调用 `unfreeze(epoch)`هر زمان که پارامترهای قابل آموزش تغییر می کنند، باید دوباره بهینه سازی را بسازیم، در غیر این صورت پارامترهای منجمد هنوز لحظه های ذخیره شده را نگه می دارند، که باعث اختلال می شوند.

## استفاده کن
برای اکثر وظایف واقعی،`torchvision.models`اضافه کردن کد کافی است. مکانیسم های سنگین تر، تنها زمانی که شما با مشکلات پیش فرض کتابخانه مواجه شوید، مهم است.

```python
from torchvision.models import resnet50, ResNet50_Weights

model = resnet50(weights=ResNet50_Weights.IMAGENET1K_V2)
model.fc = nn.Linear(model.fc.in_features, num_classes)
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-4, weight_decay=1e-4)
```

دو مورد دیگر از معیارهای درجه تولید:

- `timm`提供 حدود 800 个 پیش از آموزش دیده بینایی ستون فقرات,并带一致的API(`timm.create_model("resnet50", pretrained=True, num_classes=10)`برای هر نوع از نواختن های خارج از باغ وحش، این یک انتخاب استاندارد است.
- برای ترانسفورماتورها`transformers.AutoModelForImageClassification.from_pretrained(name, num_labels=N)`به شما می دهد ViT / BEiT / DeiT، و بارگذاری معنوی با مدل های متن مشابه.

## تحویلش بده
本课会产出:

- `outputs/prompt-fine-tune-planner.md` یک پرامپرت، خواهد بود بر اساس اندازه مجموعه داده ها٬ فاصله دامنه و بودجه محاسبه٬ انتخاب استخراج ویژگی٬ پیشرفتی یا پایان به پایان اصلاحی٬
- `outputs/skill-freeze-inspector.md` یک مهارت، به عنوان یک مدل PyTorch مشخص شده، گزارش می دهد که کدام پارامترها قابل آموزش هستند، کدام لایه های BatchNorm در حالت ارزیابی هستند، و همچنین بهینه سازی کننده آیا واقعا به پارامترهای قابل آموزش رسیده است؟

## تمرین
1. **(Easy)**در همان مجموعه داده های مصنوعی CIFAR بالا، می شود`ResNet18`分别作为线性探测器(脊椎结结) 和完整细调 进行训练──并排报告两者精度──解释哪个缺口 说明特征转移 效果好,哪个缺口 说明效果不好──
2. **(Medium)**قصد دارم يه بگ وارد کنم`base_lr = 1e-1`، نه سر بالا. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`discriminative_param_groups`کمک کننده 恢复―― ثبت هر مرحله  شروع发散时的 LR――
3. **(Hard)**选取一个医学图像数据集(例如CheXpert-small、PatchCamelyon 或 HAM10000),比较三种制度:((a) ImageNet-pretrained frozen backbone + linear head;(b) ImageNet-pretrained end-to-end fine-tune;(c) آموزش سکریچ――报告每种方法的精度和计算成本――在什么数据集尺寸下, سکریچ训练 开始具备竞争力?

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Feature extraction | “Freeze and train head” | Backbone parameters 冻结，只有新的 classifier head 接收 Gradient |
| Fine-tuning | “Retrain end-to-end” | 所有 parameters 都 trainable，通常使用比 scratch training 小得多的 LR |
| Discriminative LR | “Smaller LR for early layers” | Optimizer parameter groups，其中 early-stage LR 是 late-stage LR 的一部分 |
| Layer-wise LR decay | “Smooth LR gradient” | 每层 LR 乘以 decay^(L - k)；常见于 transformer fine-tunes |
| Catastrophic forgetting | “The model lost ImageNet” | 过高 LR 在新任务信号被学到之前覆盖了 pretrained features |
| BN statistics drift | “Running mean is wrong” | BatchNorm running_mean/var 是在不同于当前任务的 distribution 上计算的，会悄悄损害 accuracy |
| Linear probe | “Frozen backbone + linear head” | 对 pretrained features 的评估，即 frozen representation 之上最佳 linear classifier 的 accuracy |
| Catastrophic collapse | “Everything predicts one class” | 当 fine-tuning 的 LR 高到在 head 的 Gradient 能稳定之前就破坏 features 时发生 |

## 延伸阅读
- [How transferable are features in deep neural networks? (Yosinski et al., 2014)](https://arxiv.org/abs/1411.1792) این مقاله ویژگی های انتقال پذیری بین لایه های مختلف را اندازه گیری کرد
- [Universal Language Model Fine-tuning (ULMFiT, Howard & Ruder, 2018)](https://arxiv.org/abs/1801.06146) اصل تبعیضگرای LR / روش تخفیف یخچال پیشرفته؛ این افکار می توانند مستقیماً به دیدگاه منتقل شوند
- [timm documentation](https://huggingface.co/docs/timm) 现代 دید پشتوانه 以 و آموزش و تمرین 时精确调整默认的参考
- [A Simple Framework for Linear-Probe Evaluation (Kornblith et al., 2019)](https://arxiv.org/abs/1805.08974) چرا دقت خطی از ساند مهم است و چگونه به درستی گزارش آن را
