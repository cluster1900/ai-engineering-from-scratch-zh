# چشم انداز لغت باز  CLIP

> یک کدگر تصویر و یک کدگر متن را شروع به تمرین کنید، برای قرار دادن در فضای مشترک با همان نقطه، این کل تکنیک است.

**Type:** Build + Use
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 14 (ViT), Phase 4 Lesson 17 (Self-Supervised)
**Time:** ~45 分钟

## هدف یادگیری

- توضیح معماری دو برج CLIP و هدف آموزش متناقض
- استفاده از CLIP پیش از آموزش (یا SigLIP) برای انجام طبقه بندی صفر شوت، بدون نیاز به هر آموزش خاص وظیفه
- از صفر تا تحقق طبقه بندی صفر:سرکش کلاس کد ٬ محاسبه شباهت کوسین ٬
- 区分 CLIP、SigLIP、OpenCLIP و مدل های دید LLaVA/LLaMA هر کدام در سال 2026 برای چه استفاده می شوند

## 问题

传统分类器是闭词库: یک مدل 1000 کلاس ImageNet تنها می تواند 1000 برچسب پیش بینی کند. هر دسته جدید نیاز به داده های برچسب شده و دوباره آموزش داده می شود.

CLIP(Radford et al., OpenAI 2021) نشان می دهد که در آموزش های 400 میلیون (تصاویر، عنوان) از وب، می توان یک مدل را بدست آورد که می تواند در نتیجه گیری از هر دسته بندی مجموعه ای باشد، اما این دسته بندی ها فقط با استفاده از زبان طبیعی توصیف می شوند.

این نوع قابلیت انتقال صفر شوت就是 هر سیستم دید مدرن از نقطه بازرسی خانواده CLIP 开始的原因──检测(Grounding DINO、OWL-ViT)  phân کشن  CLIPSeg、SAM)  بازیابی٬ اعتدال محتوا、VLMs و تولید متن به تصویر در قالب CLIP ساخته شده است 之之上──

## 概念

### دو برج

```mermaid
flowchart LR
    IMG["Image"] --> IENC["Image encoder<br/>(ViT-L/14)"] --> IEMB["Image embedding<br/>(1024,)"]
    TXT["Caption"] --> TENC["Text encoder<br/>(transformer)"] --> TEMB["Text embedding<br/>(1024,)"]
    IEMB --> SIM["Cosine similarity"]
    TEMB --> SIM

    style IENC fill:#dbeafe,stroke:#2563eb
    style TENC fill:#fef3c7,stroke:#d97706
    style SIM fill:#dcfce7,stroke:#16a34a
```

دو کدگر 最后都会通过投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到相同的嵌入维度 投影到 L2正常化并计算共计算共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共共

###  هدف

给定一个包含 $N$个 (تصویر، عنوان) زوج های  batch,构建一个 $N \times N$ماتریس شباهتها، آموزش دو کدر، باعث می شود که دو جفت دیگنالی (در دو جفت متوازی) شباهت بالایی داشته باشند، در حالی که غیر دیگنالی (در دو جفت متوازی) شباهت کمتری داشته باشند.

```
sim_matrix = image_embeddings @ text_embeddings.T / tau

loss_i2t = cross_entropy(sim_matrix,       targets=arange(N))
loss_t2i = cross_entropy(sim_matrix.T,     targets=arange(N))
loss = (loss_i2t + loss_t2i) / 2
```

این همتایی است، چون تصویر به متن و متن به تصویر بازیافت باید قابل استفاده باشد.`tau`(در درجه حرارت) معمولا به عنوان پارامتر مقیاس زده می شود، ابتداء 0.07

### . بهتره از دست دادن

SigLIP ((Zhai et al., 2023) با استفاده از sigmoid در هر جفت  جایگزین softmax:

```math
\begin{aligned}
\text{loss} &= \mathop{\mathrm{mean}}\limits_{\text{配对}} \log\left(1 + \exp(-y_{ij} \cdot \text{sim}_{ij})\right) \\
y_{ij} &= \begin{cases} +1 & \text{若匹配} \\ -1 & \text{否则} \end{cases}
\end{aligned}
```

Per-pair Loss 移除 CLIP نیاز به استاندارد سازی سطح دسته بندی.

### طبقه بندی صفر شات

给定一个训练好的CIP:

1. برای هر کلاس،组合一个提示:"یک عکس از یک {کلاس}"
2. با کدگر متن کدگذاری تمام پیام های کلاس -> `T`شکل (C, d)
3. تصویر آزمون کدگذاری -> `I`شکل (۱) ، (د)
4. شباهت = `I @ T.T`شکل (۱، ج)
5. Argmax -> کلاس پیش بینی شده

مهندسی سریع بسیار مهم است. OpenAI برای ImageNet 80 قالب سریع منتشر کرده است. تصویر از یک {} یک عکس مبهم از یک {} یک طرح از یک {} یک طرح از یک {} یک طرح از هر کلاس.

### استفاده از مدل های سبک CLIP در سال 2026

- **Zero-shot classification**直接使用。
- **Image retrieval** یک بار性 کدگذاری تمام تصاویر, در نتیجه 时 ایمبده استرشی
- **Text-conditioned detection**DINO OWL-ViT را در زمین قرار می دهد کلپ برج متن 包装在探测器 周围
- **Text-conditioned segmentation**CLIPSeg;SAM 通过 CLIP استفاده از ورودی های پیامک فوری
- **VLMs**LLaVA、Qwen-VL、InternVL خواهد شد CLIP-خاندان دید کدر 接入 LLM。
- **Text-to-image gen**Difusion مستحکم DALL-E 3 以 CLIP متن نصب شده 为条件――

وقتی فضای داخلی مشترک داشته باشید، هر کاری که در زبان انجام می شود به فاصله محاسبه می شود.


```figure
clip-contrastive
```

## ساختش

### مرحله 1: یک مدل دو برج بسیار کوچک

واقعا CLIP یک ترانسفورماتور ViT + است. در این دوره، برج ها بر اساس ویژگی های پیشگیری کوچک MLP هستند، بنابراین سیگنال های آموزشی در CPU نیز می توانند مشاهده شوند.

```python
import torch
import torch.nn as nn
import torch.nn.functional as F


class TwoTower(nn.Module):
    def __init__(self, img_in=128, txt_in=64, emb=64):
        super().__init__()
        self.image_proj = nn.Sequential(nn.Linear(img_in, 128), nn.ReLU(), nn.Linear(128, emb))
        self.text_proj = nn.Sequential(nn.Linear(txt_in, 128), nn.ReLU(), nn.Linear(128, emb))
        self.logit_scale = nn.Parameter(torch.ones([]) * 2.6592)  # ln(1/0.07)

    def forward(self, img_feats, txt_feats):
        i = F.normalize(self.image_proj(img_feats), dim=-1)
        t = F.normalize(self.text_proj(txt_feats), dim=-1)
        return i, t, self.logit_scale.exp()
```

两个投影、共享-dim output、学习温度──形与真实CLIP API 相同──

### 步骤 2: خسارت قابل توجهی

```python
def clip_loss(image_emb, text_emb, logit_scale):
    N = image_emb.size(0)
    sim = logit_scale * image_emb @ text_emb.T
    targets = torch.arange(N, device=sim.device)
    l_i = F.cross_entropy(sim, targets)
    l_t = F.cross_entropy(sim.T, targets)
    return (l_i + l_t) / 2
```

همت همگامى٬ بالاترين مقیاس منطقى٬ نرمتر و با اعتماد به نفس بیشتر٬ اما دارای ریسک نامستقيم٬

### 步骤 3: طبقه بندی کننده صفر شات

```python
@torch.no_grad()
def zero_shot_classify(model, image_feats, class_text_feats, class_names):
    """
    image_feats:      (N, img_in)
    class_text_feats: (C, txt_in)   one averaged embedding per class
    """
    i = F.normalize(model.image_proj(image_feats), dim=-1)
    t = F.normalize(model.text_proj(class_text_feats), dim=-1)
    sim = i @ t.T
    pred = sim.argmax(dim=-1)
    return [class_names[p] for p in pred.tolist()]
```

هر مرحله یک خط است. این روش دقیق صفر شوت است که در نقطه بازرسی CLIP تولید استفاده می شود.

### مرحله 4: بررسی بهداشت

```python
torch.manual_seed(0)
model = TwoTower()

img = torch.randn(8, 128)
txt = torch.randn(8, 64)
i, t, scale = model(img, txt)
loss = clip_loss(i, t, scale)
print(f"batch size: {i.size(0)}   loss: {loss.item():.3f}")
```

برای مدل شروع به کار، خسارت باید نزدیک باشد`log(N) = log(8) = 2.08`این هنوز به هدف متقابل انترپی ساختار آموخته نشده است

## استفاده کن

OpenCLIP یک انتخاب مشترک برای سال 2026 است:

```python
import open_clip
import torch
from PIL import Image

model, _, preprocess = open_clip.create_model_and_transforms("ViT-B-32", pretrained="laion2b_s34b_b79k")
tokenizer = open_clip.get_tokenizer("ViT-B-32")

image = preprocess(Image.open("dog.jpg")).unsqueeze(0)
text = tokenizer(["a photo of a dog", "a photo of a cat", "a photo of a car"])

with torch.no_grad():
    image_features = model.encode_image(image)
    text_features = model.encode_text(text)
    image_features = image_features / image_features.norm(dim=-1, keepdim=True)
    text_features = text_features / text_features.norm(dim=-1, keepdim=True)
    probs = (100.0 * image_features @ text_features.T).softmax(dim=-1)

print(probs)
```

SigLIP 更新, در مقیاس کوچک آموزش بهتر, و بیشتر مناسب به کار جدید:`google/siglip-base-patch16-224`✿ چهره های خوشگله هم زمان ارائه دوتا✿

## تحویلش بده

本课会产出:

- `outputs/prompt-zero-shot-class-picker.md` یک پرامپت، برای استفاده در کلاس های مشخص 列表 و دامنه 时، برای قالب های کلاس طراحی CLIP صفر شوت 👇
- `outputs/skill-image-text-retriever.md` یک مهارت، با استفاده از هر نقطه چک CLIP  ایجاد شاخص گنجاندن تصویر، پشتیبانی از سوال با متن و سوال با تصویر。

## تمرین

1. **（Easy）**استفاده از پیش آموزش OpenCLIP ViT-B/32 و CIFAR-10 上 با استفاده از 80 قالب فوری مجموعه انجام صفر شوت طبقه بندی.
2. **（Medium）**در همان کار CIFAR-10 上比较单模板("تصاویر یک {}") با ۸۰ قالب متوسط ادغامات――量化差距并解释为什么 قالب 有帮助――
3. **（Hard）**构建一个零镜像检索索索引: با استفاده از CLIP ۱۰۰۰张图像嵌入,构建 FAISS索引, با استفاده از自然语言描述进行查询.

## 关键术语

| Term | 人们怎么说 | 它实际意味着什么 |
|------|----------------|----------------------|
| Two-tower | "Dual encoder" | 独立的 image 和 text encoders，末端是 shared-dim projection head |
| Zero-shot | "No task-specific training" | 在 inference 时分类到仅由文本描述的 classes；不接触 labels |
| Temperature / logit_scale | "tau" | 在 softmax 前缩放 similarity matrix 的 learned scalar |
| Prompt template | "A photo of a {}" | 包裹 class names 的自然语言包装器；平均多个 templates 会提升 zero-shot accuracy |
| CLIP | "Image+text model" | 2021 年的 OpenAI model；2026 年该领域的通用语汇 |
| SigLIP | "Sigmoid CLIP" | 将 softmax 替换为 per-pair sigmoid；在小 batch 下训练更好 |
| OpenCLIP | "Open reproduction" | 社区在 LAION 上训练的 CLIP variants；open-source pipelines 的 production default |
| VLM | "Vision-language model" | CLIP-family encoder 加上 LLM，训练用来回答关于 images 的问题 |

## 延伸阅读

- [CLIP：从自然语言监督中学习可迁移视觉模型（Radford et al., 2021）](https://arxiv.org/abs/2103.00020)
- [SigLIP：用于 Language-Image Pre-Training 的 Sigmoid Loss（Zhai et al., 2023）](https://arxiv.org/abs/2303.15343)
- [OpenCLIP](https://github.com/mlfoundations/open_clip) پایگاه کد جامعه
- [DINOv2 vs CLIP vs MAE：features comparison](https://huggingface.co/blog/dinov2)包含并排 استفاده از موارد HF راهنمای
