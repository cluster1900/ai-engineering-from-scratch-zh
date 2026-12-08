# بازیافت تصویر و یادگیری متریک

> سیستم بازیافت به ترتیب فاصله در فضای درون جایگذاری به ترتیب برنامه های کاندیداتی است. یادگیری متریکی یک رشته ی ساخت این فضا است که باعث می شود فاصله به معنای آنچه شما می خواهید بیان کند.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 14 (ViT), Phase 4 Lesson 18 (CLIP)
**Time:** ~45 minutes

## هدف یادگیری
-  توضیح سهگانه ٬ متناقض و تلفات یادگیری متریک مبتنی بر پروکسی،并为给定数据集选择合适的方法
- 正确实现 L2 استاندارد شدن و شبیه سازی کوسین،并审计 "هم شی" و "هم کلاس" بازیافت تفاوت
- 构建 شاخص FAISS, با استفاده از متن و تصویر جستجو آن,并为 ماندگار استفسار مجموعه 报告 recall@K
- ميخوام با استفاده از "دينو" و "سيگل" از بين بردارم و از بين برم برم برم

## 问题
بازیافت در تولید سیستم های تصویری وجود ندارد: تشخیص تکراری, جستجوی عکس برعکس, جستجوی تصویری, "تعرف مجدد محصولات مشابهی پیدا کنید"), شناسایی مجدد چهره, شناسایی مجدد شخص مورد نظارت, تطابق سطح نمونه ای در تجارت الکترونیک.

دو تصمیم طراحی تصمیم گیری در کل سیستم تعیین می کند. ایمبدن، یا به این معنی است که از طریق چه مدل تولید شده است. شاخص، یا به این معنی است که چگونه در صحنه مقیاس بندی نزدیک ترین همسایه را پیدا کنید. تا سال 2026، هر دو مورد به طور تجاری مورد استفاده قرار گرفته است.

این نوع شکل گیری یادگیری متریکی است. این یک رشته کوچک و بلند است.

## 概念
### بازیافت در یک نگاه

```mermaid
flowchart LR
    Q["Query image<br/>or text"] --> ENC["Encoder"]
    ENC --> EMB["Query embedding"]
    EMB --> IDX["FAISS index"]
    CAT["Catalogue images"] --> ENC2["Encoder (same)"] --> IDX_BUILD["Build index"]
    IDX_BUILD --> IDX
    IDX --> RANK["Top-k nearest<br/>by cosine / L2"]
    RANK --> OUT["Ranked results"]

    style ENC fill:#dbeafe,stroke:#2563eb
    style IDX fill:#fef3c7,stroke:#d97706
    style OUT fill:#dcfce7,stroke:#16a34a
```

### چهار خانواده از دست دادن

| Loss | Requires | Pros | Cons |
|------|----------|------|------|
| **Contrastive** | (anchor, positive) + negatives | 简单，可用于任何 pair label | 没有大量 negatives 时收敛较慢 |
| **Triplet** | (anchor, positive, negative) | 直观；可直接控制 margin | Hard-triplet mining 成本高 |
| **NT-Xent / InfoNCE** | Pairs + batch-mined negatives | 可扩展到大 batch | 需要大 batch 或 momentum queue |
| **Proxy-based (ProxyNCA)** | 仅 class labels | 快速、稳定、无需 mining | 在小数据集上可能 overfit 到 proxies |

برای اکثر موارد تولید، ابتدا از ستون فقرات پیش آموزش دیده شروع کنید؛ فقط زمانی که گنجانده شده در مجموعه آزمون شما کم است، دوباره به تنظیمات یادگیری متریک اضافه کنید.

### خسارت سه برابر به طور رسمی

```math
L = \max\left(0, \lVert f(a) - f(p) \rVert^2 - \lVert f(a) - f(n) \rVert^2 + \text{margin}\right)
```

لنگر بنداز`a`拉近 مثبت `p`، اون رو از سمت منفی ببر`n`,并使用 `margin`确保间隔──三图结构 می تواند به هر گونه ترتیب مشابهی گسترش یابد──

استخراج: سه نفره آسان`n`از اينجا رفته`a`很远) 贡献零 خسارت; فقط سه نفره سخت 才能教会模型── نیمه سخت استخراج`n`بي`p`بیشتر اما هنوز در حاشیه داخل) برنامه 2016 FaceNet است و تا به امروز هنوز غالب است.

### شباهت کوسین در مقابل L2

دو متریک، دو دسته:

- **Cosine**: ویکتور 之间的角── نیاز به L2 استاندارد ادغام──
- **L2**: فاصله یوکلیدی: میتوان برای استفاده خام یا عادی سازی شده استفاده کرد، اما معمولا با L2 استاندارد + L2 مربع همراه است.

برای اکثر شبکه های مدرن، دو مورد برابر هستند:`||a|| = ||b|| = 1`时،`||a - b||^2 = 2 - 2 cos(a, b)`△ انتخاب با شما پیوند 训练一致的约定;混用会改变 " نزدیک ترین " معنی

### یادآوری

معیار بازیافت:

```
recall@K = fraction of queries where at least one correct match is in the top K results
```

و گزارش را تکرار کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: اگر یادآوری کنید: که: راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه راه

برای تشخیص تکراری، دقت بیشتر مهم است، زیرا هر مثبت نادرست، خطا های قابل مشاهده کاربر است. برای جستجوی بصری، یادآوری، K یک سیگنال محصول است.

### FAISS در یک پاراگراف

جستجوی شباهت فیس بوک AI٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

- `IndexFlatIP`-`IndexFlatL2` نیروی خام٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
- `IndexIVFFlat` 划分为K 个细胞, فقط به دنبال تعداد کمی از سلول های نزدیک باشید.
- `IndexHNSW` بر اساس نمودار، برای تعداد زیادی از سوالات سریع ترین، اندازه شاخص  بزرگتر

برای 100k متری، شما ممکن است فکر در شبیه سازی کوسین بالا استفاده `IndexFlatIP` برای 10 میلی متر استفاده`IndexIVFFlat`◊ برای 100M+،结合量化 محصول`IndexIVFPQ`)

### بازیافت سطح نمونه در مقابل سطح دسته

دو اسم مشابه اما خیلی متفاوت:

- **Category-level** "在我的目录 中找猫──" شباهت شرایطی در کلاس؛ Clip / DINOv2 Embeddings 效果很好──
- **Instance-level** " در کتالوگ من در جستجوی* این محصول*¬"  نیاز به انجام تفاوت های جزئی بین اشیاء مشابه در یک دسته بندی؛

در انتخاب مدل، همیشه اول سوال کنید که کدام یک را حل می کنید.


```figure
metric-embedding
```

## ساختش
### مرحله 1: خسارت سه گانه

```python
import torch
import torch.nn.functional as F

def triplet_loss(anchor, positive, negative, margin=0.2):
    d_ap = F.pairwise_distance(anchor, positive, p=2)
    d_an = F.pairwise_distance(anchor, negative, p=2)
    return F.relu(d_ap - d_an + margin).mean()
```

یک行── برای L2-نورمال شده یا خام ادغام شده استفاده می شود──

### 步骤 2: استخراج نیمه سخت

给定一批嵌入和 برچسب ها، برای هر لنگر 找到最难的半硬负面――

```python
def semi_hard_negatives(emb, labels, margin=0.2):
    dist = torch.cdist(emb, emb)
    same_class = labels[:, None] == labels[None, :]
    diff_class = ~same_class
    N = emb.size(0)

    positives = dist.clone()
    positives[~same_class] = float("-inf")
    positives.fill_diagonal_(float("-inf"))
    pos_idx = positives.argmax(dim=1)

    semi_hard = dist.clone()
    semi_hard[same_class] = float("inf")
    d_ap = dist[torch.arange(N), pos_idx].unsqueeze(1)
    semi_hard[dist <= d_ap] = float("inf")
    neg_idx = semi_hard.argmin(dim=1)

    fallback_mask = semi_hard[torch.arange(N), neg_idx] == float("inf")
    if fallback_mask.any():
        hardest = dist.clone()
        hardest[same_class] = float("inf")
        neg_idx = torch.where(fallback_mask, hardest.argmin(dim=1), neg_idx)
    return pos_idx, neg_idx
```

هر لنگر در کلاس سخت ترین مثبت را دریافت می کند، و همچنین یک منفی نیمه سخت در مقایسه با مثبت، اما در حاشیه.

### مرحله 3: یادآوری

```python
def recall_at_k(query_emb, gallery_emb, query_labels, gallery_labels, k=1):
    sim = query_emb @ gallery_emb.T
    _, top_k = sim.topk(k, dim=-1)
    matches = (gallery_labels[top_k] == query_labels[:, None]).any(dim=-1)
    return matches.float().mean().item()
```

در L2 استاندارد شده ادغام ها بالا بر اساس محصول داخلی 取 top-k، برابر به مطابق cosine 取 top-k. گزارش حداقل یک درست همسایه از نظر متوسط سوال.

### 步骤 4: جمع کردن آن

```python
import torch
import torch.nn as nn
from torch.optim import Adam

class Encoder(nn.Module):
    def __init__(self, in_dim=128, emb_dim=64):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_dim, 128), nn.ReLU(),
            nn.Linear(128, emb_dim),
        )

    def forward(self, x):
        return F.normalize(self.net(x), dim=-1)

torch.manual_seed(0)
num_classes = 6
protos = F.normalize(torch.randn(num_classes, 128), dim=-1)

def sample_batch(bs=32):
    labels = torch.randint(0, num_classes, (bs,))
    x = protos[labels] + 0.15 * torch.randn(bs, 128)
    return x, labels

enc = Encoder()
opt = Adam(enc.parameters(), lr=3e-3)

for step in range(200):
    x, y = sample_batch(32)
    emb = enc(x)
    pos_idx, neg_idx = semi_hard_negatives(emb, y)
    loss = triplet_loss(emb, emb[pos_idx], emb[neg_idx])
    opt.zero_grad(); loss.backward(); opt.step()
```

بعد از چند صد قدم،گروه های گنجانده شدن هر کلاس یکگروه را تشکیل می دهند.

## استفاده کن
تولید سال 2026:

- **DINOv2 + FAISS** 通用 بصری بازیافت.
- **CLIP + FAISS** وقتی سوال می شود
- **Fine-tuned DINOv2 + FAISS** بازیافت در سطح نمونه ها٬ شناخت مجدد چهره٬ مد٬ تجارت الکترونیک٬
- **Milvus / Weaviate / Qdrant**  در اطراف بسته بندی DB ویکتور مدیریت شده FAISS یا HNSW

 برای بازیابی نمونه SOTA،配方是:DINOv2 ستون فقرات، اضافه کردن سر ادغام، در زوج های برچسب گذاری شده با نمونه بالا استفاده از سه تا یا InfoNCE از دست دادن باریک تنظیم، و ایجاد شاخص در FAISS

## تحویلش بده
本课产 出:

- `outputs/prompt-retrieval-loss-picker.md` یک پیامک، برای دریافت تعیین شده 问题选择 triplet / InfoNCE / ProxyNCA。
- `outputs/skill-recall-at-k-runner.md` یک مهارت برای نوشتن干净的回忆@K ارزیابی هارن,包含 قطار/وال/گالری تقسیم 和正确的数据契约──

## تمرین
1. **(Easy)**运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行 运行
2. **(Medium)**添加 ProxyNCA Loss 实现: هر کلاس یک "پراکسی" آموخته شده، در شباهت کوسین بالا انجام استاندارد عبور-انترپی。 مقایسه آن با تلفات سه گانه در داده های اسباب بازی بالا 收 سرعت。
3. **(Hard)**取 1,000 张 ImageNet تصاویری تایید, از طریق HuggingFace با استفاده از DINOv2 生成 ایمبده, ساخت FAISS فلیٹ شاخص,并 گزارش با همان دسته از تصاویر برای سوالات 时的回忆@{1, 5, 10}(应为 1.0),以及以保留 تقسیم 和 ImageNet برچسب ها 作为 ground truth 时的结果.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Metric learning | "Shape the space" | 训练一个 encoder，使其输出空间中的距离反映目标相似度 |
| Triplet loss | "Pull and push" | $L = \max(0, d(a, p) - d(a, n) + \text{margin})$；经典的 metric-learning Loss |
| Semi-hard mining | "Useful negatives" | 比 positive 更远但仍在 margin 内的 negatives；经验上信息量最大 |
| Proxy-based loss | "Class prototypes" | 每个 class 一个 learned proxy；对 similarity-to-proxies 做 cross-entropy；无需 pair mining |
| Recall@K | "Top-K hit rate" | top K 中至少有一个正确结果的查询比例 |
| Instance retrieval | "Find this exact thing" | 细粒度匹配；off-the-shelf features 通常表现不足 |
| FAISS | "The NN library" | Facebook 的 nearest-neighbour 库；支持精确和近似 indexes |
| HNSW | "Graph index" | Hierarchical navigable small world；内存开销小的快速近似 NN |

## 延伸阅读
- [FaceNet: A Unified Embedding for Face Recognition (Schroff et al., 2015)](https://arxiv.org/abs/1503.03832) خسارت سه قطعه / نیمه سخت استخراج 论文
- [In Defense of the Triplet Loss for Person Re-Identification (Hermans et al., 2017)](https://arxiv.org/abs/1703.07737) تنظیم دقیق سه تا 实践指南
- [FAISS documentation](https://github.com/facebookresearch/faiss/wiki) هر شاخص  هر معامله
- [SMoT: Metric Learning Taxonomy (Kim et al., 2021)](https://arxiv.org/abs/2010.06927) 现代 خسارات  و ارتباط آنها
