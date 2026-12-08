# خود نظارت بر دید  SimCLR، DINO، MAE

> برچسب ها:                                                                                                                                                                                                                                                              

**类型：**学习 + 构建
**语言：**پیتون
**先修要求：**مرحله 4 درس 04 ((صنفی تصویر) ، مرحله 4 درس 14 ((VIT)
**时间：**حدود 75 دقیقه

## هدف یادگیری

- 理三大 خود نظارت خانواده  متناقض SimCLR) 、مامعلم/معلم DINO) 、 بازسازی ماسک شده MAE)  并说明每种在优化什么
- از صفر به صفر از دست دادن InfoNCE، توضیح دهید چرا اندازه دسته 512 قابل اجرا و اندازه دسته 32 خواهد بود شکست
- توضیح اینکه چرا 75% مقادیر ماسک گذاری MAE به طور تصادفی تعیین نشده و همچنین تفاوت آن با 15% در متن BERT
- استفاده از نقاط بازرسی DINOv2 یا MAE ImageNet  انجام بازرس خطی و بازرسی صفر شوت

## 问题

بر روی ImageNet نظارت شده 1.3 میلیون张 دارای تصاویر علامت گذاری شده است، بر اساس تخمین هزینه علامت گذاری 10 میلیون دلار است.

یادگیری خود نظارت شده همان پاسخ است. یک آموزش مدرن خود نظارت شده در LAION یا JFT 上 آموزش, در fine-tune 后 می تواند به یا بالاتر از نظارت شده ImageNet 准确率.

概念 تغییر است: پیش نویس وظیفه  模型 آموزش دیده برای انجام وظایف                                                                                                                                                                                                                                                       

## 概念

### سه خانواده

```mermaid
flowchart LR
    A["Contrastive<br/>SimCLR, MoCo, CLIP"] --> AT["positive pairs<br/>(same image, 2 augs)<br/>pulled together,<br/>negatives pushed apart"]
    B["Teacher-student<br/>DINO, BYOL, iBOT"] --> BT["student predicts<br/>teacher's output;<br/>teacher is EMA of student"]
    C["Masked reconstruction<br/>MAE, BEiT, SimMIM"] --> CT["mask 75% of patches;<br/>reconstruct pixel or<br/>token targets"]

    style A fill:#dbeafe,stroke:#2563eb
    style B fill:#fef3c7,stroke:#d97706
    style C fill:#dcfce7,stroke:#16a34a
```

### یادگیری متناقض (SimCLR)

取一张图像,应用两次随机增强,获得两个视图.将将二者送进同一个编码加投影头. 减少一个损失.含义是:  两种嵌入式 应该接近,并且 这个嵌入式 应该远离批量中所有其他图像的嵌入式──

```
Loss for positive pair (z_i, z_j) among 2N views per batch:

   L_ij = -log( exp(sim(z_i, z_j) / tau) / sum_k in batch \ {i} exp(sim(z_i, z_k) / tau) )

sim = cosine similarity
tau = temperature (0.1 standard)
```

این همان InfoNCE از دست دادن است. این نیاز به هر مثبت وجود دارد بسیاری از منفی, بنابراین اندازه دسته بندی مهم است. SimCLR نیاز به 512-8192 است.

### معلم-مدرسه ((DINO)

دو ساختار شبکه مشابه: دانش آموز و معلم.  معلم است دانش آموز  وزن متغیر متغیر EMA) 

```
loss = CE( student_output(view_1),  teacher_output(view_2) )
     + CE( student_output(view_2),  teacher_output(view_1) )

teacher_weights = m * teacher_weights + (1 - m) * student_weights   (m ≈ 0.996)
```

چرا سقوط نمی کند 成预测一个常量:输见的老师被集中了(减去每个维度的平均值)并磨练了(除以较小温度) ・中心化 防止某个维度占主导; 磨练 防止输出崩为统一──

DINOv2  مقیاس بندی پایه است,DINOv2 در 142M 张 تصویر های مرتب شده 上训练――所得特征是当前零射视觉检索和密集预测的 SOTA――

### بازسازی مخفي شده ((MAE)

ماسک یک ViT  75٪ از پیچ های وارد شده است. تنها 25٪ از آن ها را می توان دید. یک decoder کوچک  دریافت کدرها  خروجی و همچنین توکن های ماسک در موقعیت های پوشیده شده، آموزش دیده شده است تا پیکسل های پیچ های پوشیده شده را بازسازی کند.

```
Encoder:  visible 25% of patches -> features
Decoder:  features + mask tokens at masked positions -> reconstructed pixels
Loss:     MSE between reconstructed and original pixels on masked patches only
```

让MAE 有效的关键设计选择:

- **75% mask ratio** 很高──迫使编码器 学习语义特征; 重建 25% 会接近 معمولی(相邻像素的相关性太强, تا اینکه CNN 都能轻松完成)。
- **Asymmetric encoder/decoder**                                                                                                                                                                                                                                                              
- **Pixel-space reconstruction target** هدف مشخص شده BET ساده تر است و در ViT 上效果 بهتر است.

پس از تمرین، کدگر را رها کردم.

### چرا 75 درصد و نه 15 درصد؟

ماسک BERT 15% از توکن ها٬ ماسک MAE 75%٬ تفاوت در چگالی اطلاعات٬

- زبان طبیعی هر نماد  بسیار بالا  پیش بینی 15٪ نماد  هنوز هم سخت است، چون هر موقعیت پوشیده دارای بسیاری از تکمیل قابل قبول هستند 
- یک دامنه همسایه ی یک پیچ نقاب پوشیده معمولاً می تواند تقریباً دقیقاً پیکسل های یک پیچ نقاب پوشیده را تعیین کند.

۷۵٪  کافی بالا، به طوری که فضای ساده را خارج از محل نمی توان به انجام وظایف؛ کدگر باید محتوای تصویر را نشان دهد.

### ارزیابی از سوی یک آزمایش خطی

پس از آموزش، استاندارد ارزیابی این است**linear probe**:结 کدگر، بر اساس برچسب های ImageNet 训练一个单层线性分类器――报告 top-1 دقت――

- SimCLR ResNet-50: حدود 71٪(2020)
- DINO ViT-S/16: حدود 77٪
- MAE ViT-L/16: حدود 76٪
- DINOv2 ViT-g/14: حدود 86% ((2023)

یک بررسی خطی، اندازه گیری خالص از کیفیت ویژگی است؛ تنظیمات دقیق معمولا 2-5 امتیاز افزایش می یابد، اما همچنین در اثر آموزش مجدد سر قرار می گیرد.


```figure
data-augmentation
```

## ساختش

### 步骤1:خط لوله افزایش دو منظره

```python
import torch
import torchvision.transforms as T

two_view_train = lambda: T.Compose([
    T.RandomResizedCrop(96, scale=(0.2, 1.0)),
    T.RandomHorizontalFlip(),
    T.ColorJitter(0.4, 0.4, 0.4, 0.1),
    T.RandomGrayscale(p=0.2),
    T.ToTensor(),
])


class TwoViewDataset(torch.utils.data.Dataset):
    def __init__(self, base):
        self.base = base
        self.aug = two_view_train()

    def __len__(self):
        return len(self.base)

    def __getitem__(self, i):
        img, _ = self.base[i]
        v1 = self.aug(img)
        v2 = self.aug(img)
        return v1, v2
```

هر یک__getitem__返回 دو دیدگاه افزوده از همان تصویر; 没有需要标签──

### 步骤 2: از دست دادن اطلاعات

```python
import torch.nn.functional as F

def info_nce(z1, z2, tau=0.1):
    """
    z1, z2: (N, D) L2-normalised embeddings of paired views
    """
    N, D = z1.shape
    z = torch.cat([z1, z2], dim=0)  # (2N, D)
    sim = z @ z.T / tau              # (2N, 2N)

    mask = torch.eye(2 * N, dtype=torch.bool, device=z.device)
    sim = sim.masked_fill(mask, float("-inf"))

    targets = torch.cat([torch.arange(N, 2 * N), torch.arange(0, N)]).to(z.device)
    return F.cross_entropy(sim, targets)
```

调用前先对 ایمبیدن ها  انجام L2 عادی شدن`tau=0.1`                                                                                                                                                                                                                                                              

### 步骤 3: بررسی بهداشت InfoNCE

```python
z1 = F.normalize(torch.randn(16, 32), dim=-1)
z2 = z1.clone()
loss_same = info_nce(z1, z2, tau=0.1).item()
z2_random = F.normalize(torch.randn(16, 32), dim=-1)
loss_random = info_nce(z1, z2_random, tau=0.1).item()
print(f"InfoNCE with identical pairs:  {loss_same:.3f}")
print(f"InfoNCE with random pairs:     {loss_random:.3f}")
```

مشابه زوج ها  باید کم تر از دست دادن داشته باشند  در دسته بزرگ و در دمای پایین پایین به 0 نزدیک می شوند$\log(2N-1) \approx \log(31) \approx 3.4$، براي 16 جفت دسته

### 步骤 4: ماسک گذاری سبک MAE

```python
def random_mask_indices(num_patches, mask_ratio=0.75, seed=0):
    g = torch.Generator().manual_seed(seed)
    n_keep = int(num_patches * (1 - mask_ratio))
    perm = torch.randperm(num_patches, generator=g)
    visible = perm[:n_keep]
    masked = perm[n_keep:]
    return visible.sort().values, masked.sort().values


num_patches = 196
visible, masked = random_mask_indices(num_patches, mask_ratio=0.75)
print(f"visible: {len(visible)} / {num_patches}")
print(f"masked:  {len(masked)} / {num_patches}")
```

简单、快速, و برای یک دانه مشخص تعیین کننده است.

## استفاده کن

DINOv2 استانداردهای تولید سال 2026:

```python
import torch
from transformers import AutoImageProcessor, AutoModel

processor = AutoImageProcessor.from_pretrained("facebook/dinov2-base")
model = AutoModel.from_pretrained("facebook/dinov2-base")
model.eval()

# Per-image embeddings for zero-shot retrieval
with torch.no_grad():
    inputs = processor(images=[pil_image], return_tensors="pt")
    outputs = model(**inputs)
    embedding = outputs.last_hidden_state[:, 0]  # CLS token
```

所得 768-dim Embedding                                                                                                                                                                                                                                                           

برای تصویر-متن ادغام،SigLIP یا OpenCLIP در مورد برنامه های مقابله، برای تنظیم دقیق سبک MAE،`timm`همه ي پستهاي بازرسي مديريت خدمات را فراهم كرده اند

## تحویلش بده

本课会产出:

- `outputs/prompt-ssl-pretraining-picker.md` یک پرامپت، بر اساس اندازه مجموعه داده ها٬ محاسبه و کار زیرمطری را انتخاب کنید SimCLR / MAE / DINOv2。
- `outputs/skill-linear-probe-runner.md` یک مهارت، برای کدگر منجمد + مجموعه داده های برچسب گذاری شده 编写线性探测评估――

## تمرین

1. **（Easy）**验证: برای هر طرح خوبی، کاهش دمای باعث کاهش InfoNCE می شود. برای هر طرح تصادفی، کاهش دمای باعث افزایش و کاهش از دست می شود.`tau in [0.05, 0.1, 0.2, 0.5]`در مقابل خسارت
2. **（Medium）**实现 یک بازخورد مرکز سبک DINO  نمایش اگر مرکز نباشد، دانش آموز در چند دوره در سقوط به عنوان متری مقدار است.
3. **（Hard）**استفاده از درس 10 در میان TinyUNet  به عنوان ستون فقرات، در CIFAR-100 上 آموزش MAE。 گزارش 10、50 و 200 دوره زمان دقت لاینر-ساند。 نشان دادن در همان زیر مجموعه 1000 تصویر 上،MAE-پیش آموزش لاینر-ساند 优于 از نو نظارت بر لاینر-ساند。

## 关键术语

| Term | 人们的说法 | 实际含义 |
|------|----------------|----------------------|
| Self-supervised | “Label-free” | 一种 pretext task，用于从无标注数据中产生有用 representations |
| Pretext task | “假任务” | SSL 期间使用的 objective（reconstruct patches、match views）；pretraining 后会被丢弃 |
| Linear probe | “Frozen encoder + linear head” | 标准 SSL 评估：只在 frozen features 之上训练一个 linear classifier |
| InfoNCE | “Contrastive loss” | 对 cosine similarities 做 softmax；positive pair 是目标类别，所有其他项都是 negatives |
| EMA teacher | “Moving-average teacher” | 权重是 student 的 exponential moving average 的 teacher；BYOL、MoCo、DINO 使用它 |
| Mask ratio | “隐藏的 patches 百分比” | MAE 期间被 mask 的 patches 比例；vision 为 75%，text 为 15% |
| Representation collapse | “Constant output” | SSL 失败模式：encoder 对所有输入输出一个常量 Vector；通过 centring、sharpening 或 negatives 防止 |
| DINOv2 | “生产级 SSL backbone” | Meta 2023 年的 self-supervised ViT；2026 年最强的通用 image features |

## 延伸阅读

- [SimCLR (Chen et al., 2020)](https://arxiv.org/abs/2002.05709) یادگیری متناقض 参考
- [DINO (Caron et al., 2021)](https://arxiv.org/abs/2104.14294) 带动态,中心, تیز کردن معلم- دانش آموز
- [MAE (He et al., 2022)](https://arxiv.org/abs/2111.06377) 面向 ViT                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       
- [DINOv2 (Oquab et al., 2023)](https://arxiv.org/abs/2304.07193) خود نظارت بر وی تی  گسترش به درجه تولید
