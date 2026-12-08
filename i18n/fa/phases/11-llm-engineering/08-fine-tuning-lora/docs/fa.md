# استفاده از LoRA & QLoRA  انجام تنظیم دقیق

> برای یک مدل 7B انجام کامل تنظیم سازی نیاز به 56GB VRAM دارد. شما اینقدر ندارید. اکثر شرکت ها نیز چنین تعداد زیادی ندارند. LoRA 通过 آموزش کمتر از 1٪ از پارامترها، اجازه می دهد تا شما بتوانید در 6GB با یک مدل تنظیم کنید. این یک توافق نیست.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 10, Lesson 06 (Instruction Tuning / SFT)
**Time:** ~75 minutes
**Related:**مرحله 10 از صفر讲解 SFT/DPO لوپ.

## هدف یادگیری
- 通过将低排适配矩阵(A 和 B) وارد لایه های توجه مدل پیش از آموزش برای تحقق LoRA
- 计算 LoRA 相比 کامل تنظیم دقیق 参数节省:rank $r$$d_{\text{model}}$در طول زمان، تمرین کردن$2 \cdot r \cdot d$个参数، بجای $d^2$
- استفاده از QLoRA(4 بایت پایه کوانتزی + آداپتورهای LoRA)فاین تیون یک مدل،使其适配消费级GPU حافظه
- مقایسه وزن LoRA 合并回 پایه مدل استفاده برای تعین،并 مقایسه با آداپتورهای با آداپتورهای بدون

## 问题
شما یک مدل پایه دارید. اما SFT دارای مشکل هزینه است.

تنظیم کامل 会更新 مدل در میان هر یک از پارامترها。 لاما 3 8B دارای 80 میلیارد پارامترها。 در fp16، هر پارامترها 2 بایت است。 فقط وزن بارگذاری نیاز به 16GB。 در طول تمرین، شما نیز نیاز به گرادیانتها(16GB)、ادام را بهینه سازی می کند(momentum + variance 需要 32GB) و همچنین فعال سازیها。 مجموع: یک مدل 8B تقریبا نیاز به 56GB VRAM。

A100 80GB 勉强能装下──两张 A100 در ارائه دهندگان ابر 上每小时花费 $3-4。用 50,000 个样本训练 3 个 epochs 需要 6-10 小时。每次实验就是 $30-40٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

اگه به لامای 3 70B گسترش بده، رقمی به شدت خراب میشه. فقط وزن ها به 140 گیگابایت نیاز داره.

یک مشکل عمیق تر هم وجود دارد. تمام تنظیمات دقیق، هر وزن یک مدل را تغییر می دهد. اگر شما در داده های پشتیبانی مشتری، تنظیمات دقیق را تغییر دهید، ممکن است توانایی کلی مدل را از بین ببرد. این را فراموشی فاجعه بار می نامند.

شما به یک روش نیاز دارید: آموزش کمتر از پارامترها استفاده کمتر از حافظه و نمی تواند مدل را خراب کند دانش موجود

## 概念
### لورا: سازگاری کم رتبه

ادوارد هو و همکاران مایکروسافت در ماه ژوئن سال 2021 LoRA را منتشر کردند. بینش مقاله این است: بروزرسانی وزن در طول تنظیم دقیق  دارای رتبه پایین داخلی. شما نیازی به بروزرسانی یک ماتریس وزن 4096x4096 در میان تمام 1670،000 پارامترها نیست.

数学如下── یک لایه خطی استاندارد 计算:

```math
y = Wx
```

در میان آنها$W$یه نفر$d_{\text{out}} \times d_{\text{in}}$برای 4096x4096 پروژکتور توجه، این یعنی 16،777,216 个参数

لورا 结 $W$,并添加一个低排分解:

```math
y = Wx + BAx
```

در میان آنها$B$آره$(d_{\text{out}} \times r)$،$A$آره$(r \times d_{\text{in}})$✿ رتبه$r$远小于 $d$-- معمولا 8 ٬16 یا 32 ٬

 برای لایه بالا 4096x4096 $r=16$:
- اصل عناصر: ۴۰۹۶ x ۴۰۹۶ = ۱۶،۷۷،۲۱۶
- LoRA 参数:(4096 x 16) + (16 x 4096) = 65536 + 65536 = 131 072
-  کاهش نسبت: 131،072 / 16،777،216 = 0.78%

شما به طور کامل در حال انجام تمرینات خود هستید.

```mermaid
graph LR
    X["Input x"] --> W["Frozen W (d x d)"]
    X --> A["A (r x d)"]
    A --> B["B (d x r)"]
    W --> Plus["+ (merge)"]
    B --> Plus
    Plus --> Y["Output y"]

    style W fill:#1a1a2e,stroke:#e94560,color:#fff
    style A fill:#0f3460,stroke:#16213e,color:#fff
    style B fill:#0f3460,stroke:#16213e,color:#fff
```

استفاده随机 گاوسین ابتدایی化――B ابتدایی化为零―― این به معنای مشارکت LoRA از零开始 -- مدل از رفتار اولیه شروع به آموزش، سپس به تدریج یادگیری سازگاری――

### فاکتور مقیاس بندی: آلفا

لورا  یک عامل مقیاس را ایجاد کرد $\alpha$, برای کنترل بروزرسانی پایین رتبه در میزان تاثیر تولید:

```math
y = Wx + \frac{\alpha}{r} \cdot BAx
```

وقتی$\alpha = r$时, مقیاس بندی 1x.$\alpha = 2r$(常见默认值) وقتی، مقیاس بندی 2x است. این پارامتر مستقل از نرخ یادگیری پایه است.

实践建议:
- $\alpha = 2 \cdot \text{rank}$                                                                                                                                                                                                                                                              $\alpha = \text{rank}$)
- $\alpha = \text{rank}$提供 1x مقیاس، حفظ اما ثابت
- بيشتر$\alpha$به معنی هر قدم بزرگتر به روز رسانی، ممکن است سریع تر دریافت، و همچنین ممکن است منجر به عدم ثبات

### کجا باید LoRA را بکار ببرید

یک ترانسفورماتور دارای لایه های خطی زیادی است. شما نیازی به اضافه کردن لایه های مختلف ندارید.

| Target Layers | Trainable Params (7B) | Quality |
|--------------|----------------------|---------|
| q_proj only | 4.7M | 好 |
| q_proj + v_proj | 9.4M | 更好 |
| q_proj + k_proj + v_proj + o_proj | 18.9M | 对 attention 最好 |
| All linear (attention + MLP) | 37.7M | 边际收益，参数量 2x |

️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️

### انتخاب رتبه

رتبه$r$ کنترل توانایی بیان سازگاری:

| Rank | Trainable Params (per layer) | Best For |
|------|---------------------------|----------|
| 4 | 32,768 | 简单 classification、sentiment |
| 8 | 65,536 | 单领域 Q&A、summarization |
| 16 | 131,072 | 多领域任务、instruction following |
| 32 | 262,144 | 复杂 reasoning、代码生成 |
| 64 | 524,288 | 大多数任务收益递减 |
| 128 | 1,048,576 | 很少值得使用 |

Hu et al. 表明، برای وظایف ساده،$r=4$已能捕获大部分 از انطباقها$r=8$و$r=16$در واقع، این انتخاب رایج ترین انتخاب است.$r=64$ خیلی کم کیفیت رو بهبود بخشید، و شروع به از دست دادن حافظه LoRA کردم 优势。

### QLoRA: ۴ بیت کوانتزی + LoRA

تیم دیتمرز و همکارانش در دانشگاه واشنگتن در ماه مه سال 2023 QLoRA را منتشر کردند.

این به طور قابل توجهی حافظه را تغییر می دهد:

| Method | Weight Memory (7B) | Training Memory (7B) | GPU Required |
|--------|-------------------|---------------------|-------------|
| Full fine-tune (fp16) | 14GB | ~56GB | 1x A100 80GB |
| LoRA (fp16 base) | 14GB | ~18GB | 1x A100 40GB |
| QLoRA (4-bit base) | 3.5GB | ~6GB | 1x RTX 3090 24GB |

QLoRA دارای سه مشارکت فنی است:

**NF4 (Normal Float 4-bit)**: یک نوع خاص برای وزن شبکه عصبی طراحی شده است نوع جدید داده ها٬ وزن شبکه عصبی به طور معمول مطابق با توزیع طبیعی است٬ NF4 16 سطح کوانتاسیون را قرار می دهد٬ در کوانتلی های توزیع طبیعی استاندارد قرار می دهد٬ برای داده های توزیع شده عادی، این در مفهوم اطلاعات بهترین است٬ در مقایسه با کوانتاسیون یکسره ۴ بیت ((INT4) یا استاندارد Float4 ، اطلاعات کمتری از دست می دهد٬

**Double quantization**: ثابت های کوانتزیشن 本身也占存量──每 64 个重量的块 需要一个 fp32 مقیاس فیکتور(4字节)──对于7B مدل، این مقدار اضافی 0.4GB است──双量化将这些 ثابت ها کوانتيز到fp8,把 Overhead 降至0.1GB──虽然小但会积累──

**Paged optimizers**در طول تمرین، حالت بهینه سازی در طول دوره طولانی مدت (مدد و تغییرات) ممکن است از حافظه GPU فراتر رود. بهینه سازی صفحه ای با استفاده از حافظه یکپارچه NVIDIA، در حافظه GPU 尽量 وقت خود بخود حالت بهینه سازی را به RAM CPU منتقل می کند و در زمان نیاز به صفحه بازگشت.

### سوال کیفیت

 کاهش عنصر یا کمیت پایه خواهد شد از دست داده کیفیت؟

| Method | MMLU (5-shot) | MT-Bench | HumanEval |
|--------|--------------|----------|-----------|
| Full fine-tune (Llama 2 7B) | 48.3 | 6.72 | 14.6 |
| LoRA r=16 | 47.9 | 6.68 | 14.0 |
| QLoRA r=16 (NF4) | 47.5 | 6.61 | 13.4 |
| QLoRA r=64 (NF4) | 48.1 | 6.70 | 14.2 |

لورا در$r=16$时, در اکثریت شاخص های بالا با کامل تنظیم دقیق 相差不到 1%──QLoRA 在 $r=16$وقتي يه کم از صد تا صد تا از دست دادن$r=64$时基本匹配 کامل تنظیم دقیق، در عین حال با استفاده از حافظه کمتر از 90٪

### هزینه های واقعی

در 50،000 个样本上细调لاما 3 8B ((3 دوره):

| Method | GPU | Time | Cost |
|--------|-----|------|------|
| Full fine-tune | 2x A100 80GB | 8 hours | ~$32 |
| LoRA r=16 | 1x A100 40GB | 4 hours | ~$8 |
| QLoRA r=16 | 1x RTX 4090 24GB | 6 hours | ~$5 |
| QLoRA r=16 (Unsloth) | 1x RTX 4090 24GB | 2.5 hours | ~$2 |
| QLoRA r=16 | 1x T4 16GB | 12 hours | ~$4 |

هزینه های QLoRA در GPU های سطح مصرفی تنها به یک وعده ناهار نمی رسد. به همین دلیل است که تنظیمات خوب وزن باز در سال 2023 شروع می شود. به همین دلیل است که هر چارچوب آموزشی در سال 2026 به طور متضمن QLoRA را ارائه می دهد.

### دسته PEFT 2026

| Framework | What it is | Pick when |
|-----------|-----------|-----------|
| **Hugging Face PEFT** | 规范的 LoRA/QLoRA/DoRA/IA3 library | 你想要原始控制权，并且 training loop 已经基于 `transformers.Trainer` |
| **TRL** | HF 的 reinforcement-from-feedback trainers（SFT, DPO, GRPO, PPO, ORPO） | 你在 SFT 后需要 DPO/GRPO；构建在 PEFT 之上 |
| **Unsloth** | forward/backward pass 的 Triton-kernel 重写 | 你想要 2-5x 加速 + 一半 VRAM 且无 accuracy loss；Llama/Mistral/Qwen 系列 |
| **Axolotl** | PEFT + TRL + DeepSpeed + Unsloth 之上的 YAML-config wrapper | 你想要可复现、版本控制的 training runs |
| **LLaMA-Factory** | PEFT + TRL 之上的 GUI/CLI/API | 你想要 zero-code fine-tuning；支持 100+ model families |
| **torchtune** | Native PyTorch recipes，无 `transformers` 依赖 | 你想要最少依赖，且组织已经标准化使用 PyTorch |

经验法则:研究用途或一次性实验 → PEFT──可重复的生产管 line→ 启用 Axolotl→一次性原型→ LLaMA-Factory──

### اداپترهای ادغام

بعد از تمرین، شما دو چیز دارید: مدل پایه و یک آداپتور کوچک LoRA (معمولا 10-100MB)

1. **保持分离**:حمله ای مدل پایه، به آن ها یک آداپتور اضافه شده است.

2. **永久合并**:计算 $W' = W + (\alpha/r) \cdot BA$,并把结果保存为一个新的全模型――合并模型与原始模型大小相同――没有推断过费――没有适配器 需要管理――

اگر سرویس چند وظیفه باشد، اگر یک مدل تخصصی را در اختیار داشته باشد،

استفاده از ترکیب چندین آداپتور  تکنولوژی ادغام پیشرفته:

- **TIES-Merging**(یادف و همکاران 2023): 参数, حل تعارضات علامت, سپس合并―― کاهش آداپتور 之间的干扰――
- **DARE**(Yu et al. 2023): در ادغام قبل از هر زمان که پارامتر های آداپتور را از دست بدهند،并重新缩放剩余部分──组合能力时出人意料地有效──
- **Task arithmetic**: مستقیم اضافه کردن و کاهش وزن آداپترها.

### وقتی که نباید به خوبی تنظیم شود

تنظیم خوب، انتخاب سومه، نه اوليه

**第一：prompt engineering。**写一个更好的系统提示――加入少数投影例――使用链思维――这没有成本,只需几分钟――如果提示已经能达到80%,你可能不需要细调――

**第二：RAG。**اگر مدل نیاز به درک داده های خاص شما دارد، اسناد، پایگاه دانش، کتاگ محصول، بازیافت آن را به وزن می دهد، حتی آسان تر است.

**第三：fine-tuning。**وقتی شما نیاز به مدل دارید 采用 سبک مشخص٬ شکل یا الگوی استدلال، و تحریک کردن 无法实现时使用它. وقتی شما نیاز به یک محصول ساختار یافته متفق دارید 时. وقتی شما نیاز به یک مدل بزرگتر دارید 时.

```mermaid
graph TD
    Start["Need better model behavior?"] --> PE["Try prompt engineering"]
    PE -->|"Works"| Done["Ship it"]
    PE -->|"Not enough"| RAG["Need external knowledge?"]
    RAG -->|"Yes"| RAGBuild["Build RAG pipeline"]
    RAG -->|"No, need style/format change"| FT["Fine-tune with LoRA/QLoRA"]
    RAGBuild -->|"Works"| Done
    RAGBuild -->|"Also need style change"| FT
    FT --> Done

    style Start fill:#1a1a2e,stroke:#e94560,color:#fff
    style Done fill:#0f3460,stroke:#16213e,color:#fff
```


```figure
lora-params
```

## ساختش
ما با استفاده از خالص PyTorch از صفر برای تحقق LoRA. بدون کتابخانه. بدون جادوی. شما لایه LoRA را می سازید.

### 步骤 1: لایه لورا

```python
import torch
import torch.nn as nn
import math

class LoRALayer(nn.Module):
    def __init__(self, in_features, out_features, rank=8, alpha=16):
        super().__init__()
        self.rank = rank
        self.alpha = alpha
        self.scaling = alpha / rank

        self.A = nn.Parameter(torch.randn(in_features, rank) * (1 / math.sqrt(rank)))
        self.B = nn.Parameter(torch.zeros(rank, out_features))

    def forward(self, x):
        return (x @ self.A @ self.B) * self.scaling
```

A استفاده از مقدار پس از انقباض آغاز میشود. B ابتدا به صفر میباشد.

### 步骤 2: لایه خطی پیچیده LoRA

```python
class LinearWithLoRA(nn.Module):
    def __init__(self, linear, rank=8, alpha=16):
        super().__init__()
        self.linear = linear
        self.lora = LoRALayer(
            linear.in_features, linear.out_features, rank, alpha
        )

        for param in self.linear.parameters():
            param.requires_grad = False

    def forward(self, x):
        return self.linear(x) + self.lora(x)
```

لایه خطی اولیه 被结──只有 LoRA 参数(A 和 B) 是可训练的──

### 步骤 3: تزریق LoRA در یک مدل

```python
def inject_lora(model, target_modules, rank=8, alpha=16):
    for param in model.parameters():
        param.requires_grad = False

    lora_layers = {}
    for name, module in model.named_modules():
        if isinstance(module, nn.Linear):
            if any(t in name for t in target_modules):
                parent_name = ".".join(name.split(".")[:-1])
                child_name = name.split(".")[-1]
                parent = dict(model.named_modules())[parent_name]
                lora_linear = LinearWithLoRA(module, rank, alpha)
                setattr(parent, child_name, lora_linear)
                lora_layers[name] = lora_linear
    return lora_layers
```

اول،结模型中的每个参数――然后遍历模型树,找到与你的目标名匹配的线性层,并使用LoRA-包装版替换它们――LoRA A 和 B ماتریس ها تنها参数 قابل آموزش در کل مدل هستند――

### 步骤 4: پارامترهای شمارش

```python
def count_parameters(model):
    total = sum(p.numel() for p in model.parameters())
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    frozen = total - trainable
    return {
        "total": total,
        "trainable": trainable,
        "frozen": frozen,
        "trainable_pct": 100 * trainable / total if total > 0 else 0
    }
```

### مرحله 5: اضافه کردن وزن ها

```python
def merge_lora_weights(model):
    for name, module in model.named_modules():
        if isinstance(module, LinearWithLoRA):
            with torch.no_grad():
                merged = (
                    module.lora.A @ module.lora.B
                ) * module.lora.scaling
                module.linear.weight.data += merged.T
            parent_name = ".".join(name.split(".")[:-1])
            child_name = name.split(".")[-1]
            if parent_name:
                parent = dict(model.named_modules())[parent_name]
            else:
                parent = model
            setattr(parent, child_name, module.linear)
```

合并后,LoRA لایه ها 消失──نموذج با مدل اولیه 大小相同,اعتماد 被进重量──没有推断过费──

### 步骤 6: شبیه سازی QLoRA

```python
def quantize_to_nf4(tensor, block_size=64):
    blocks = tensor.reshape(-1, block_size)
    scales = blocks.abs().max(dim=1, keepdim=True).values / 7.0
    scales = torch.clamp(scales, min=1e-8)
    quantized = torch.round(blocks / scales).clamp(-8, 7).to(torch.int8)
    return quantized, scales

def dequantize_from_nf4(quantized, scales, original_shape):
    dequantized = quantized.float() * scales
    return dequantized.reshape(original_shape)
```

از طریق این، وزن ها به 16 سطح جداسازی در هر بلوک 64 عنصر نمایش داده می شوند تا شبیه سازی 4-bit کوانتزیشن باشد.

### مرحله 7: حلقه آموزش

```python
def train_lora(model, data, epochs=5, lr=1e-3, batch_size=4):
    optimizer = torch.optim.AdamW(
        [p for p in model.parameters() if p.requires_grad], lr=lr
    )
    criterion = nn.MSELoss()

    losses = []
    for epoch in range(epochs):
        epoch_loss = 0.0
        n_batches = 0
        indices = torch.randperm(len(data["inputs"]))

        for i in range(0, len(indices), batch_size):
            batch_idx = indices[i:i + batch_size]
            x = data["inputs"][batch_idx]
            y = data["targets"][batch_idx]

            output = model(x)
            loss = criterion(output, y)

            optimizer.zero_grad()
            loss.backward()
            optimizer.step()

            epoch_loss += loss.item()
            n_batches += 1

        avg_loss = epoch_loss / n_batches
        losses.append(avg_loss)

    return losses
```

### مرحله 8: نمايش کامل

```python
def demo():
    torch.manual_seed(42)
    d_model = 256
    n_classes = 10

    model = nn.Sequential(
        nn.Linear(d_model, 512),
        nn.ReLU(),
        nn.Linear(512, 512),
        nn.ReLU(),
        nn.Linear(512, n_classes),
    )

    n_samples = 500
    x = torch.randn(n_samples, d_model)
    y = torch.randint(0, n_classes, (n_samples,))
    y_onehot = torch.zeros(n_samples, n_classes).scatter_(1, y.unsqueeze(1), 1.0)

    data = {"inputs": x, "targets": y_onehot}

    params_before = count_parameters(model)

    lora_layers = inject_lora(
        model, target_modules=["0", "2"], rank=8, alpha=16
    )

    params_after = count_parameters(model)

    losses = train_lora(model, data, epochs=20, lr=1e-3)

    merge_lora_weights(model)
    params_merged = count_parameters(model)

    return {
        "params_before": params_before,
        "params_after": params_after,
        "params_merged": params_merged,
        "losses": losses,
    }
```

این نمایش  ایجاد یک مدل کوچک، LoRA را به دو لایه وارد کنید، تمرین کنید، و وزن را 合并回去 کنید.

## استفاده کن
در حال حاضر، برای مدل واقعی استفاده کنید LoRA حدود 20 行:

```python
from transformers import AutoModelForCausalLM, AutoTokenizer
from peft import LoraConfig, get_peft_model, TaskType

model = AutoModelForCausalLM.from_pretrained("meta-llama/Llama-3.1-8B")
tokenizer = AutoTokenizer.from_pretrained("meta-llama/Llama-3.1-8B")

lora_config = LoraConfig(
    task_type=TaskType.CAUSAL_LM,
    r=16,
    lora_alpha=32,
    lora_dropout=0.05,
    target_modules=["q_proj", "v_proj"],
)

model = get_peft_model(model, lora_config)
model.print_trainable_parameters()
```

برای QLoRA، اضافه کردن بایت و بایت های کوانتاسیون:

```python
from transformers import BitsAndBytesConfig

bnb_config = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_compute_dtype=torch.bfloat16,
    bnb_4bit_use_double_quant=True,
)

model = AutoModelForCausalLM.from_pretrained(
    "meta-llama/Llama-3.1-8B",
    quantization_config=bnb_config,
    device_map="auto",
)

model = get_peft_model(model, lora_config)
```

همینطور. همین حلقه آموزش. همین خط داده. همین مدل پایه در حال حاضر با 4 بیت وجود دارد.

استفاده از Hugging Face Trainer  آموزش:

```python
from transformers import TrainingArguments, Trainer
from datasets import load_dataset

dataset = load_dataset("tatsu-lab/alpaca", split="train[:5000]")

training_args = TrainingArguments(
    output_dir="./lora-llama",
    num_train_epochs=3,
    per_device_train_batch_size=4,
    gradient_accumulation_steps=4,
    learning_rate=2e-4,
    fp16=True,
    logging_steps=10,
    save_strategy="epoch",
    optim="paged_adamw_8bit",
)

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=dataset,
)

trainer.train()

model.save_pretrained("./lora-adapter")
```

保存的适配器 是 10-100MB──基型 保持不变──你可以在 Hugging Face Hub 上分享适配器,而无需重新分发完整模型──

## تحویلش بده
本课产 出:
- `outputs/prompt-lora-advisor.md`-- یک پیامک، به شما کمک می کند تا برای تعیین ماموریت مشخص LoRA رتبه بندی، ماژول های هدف و هیپر پارامترها
- `outputs/skill-fine-tuning-guide.md`-- یک مهارت، آموزش ماموران  قضاوت چه زمانی و چگونه به طور دقیق تنظیم درخت تصمیم گیری

## تمرین
1. **Rank ablation study。**استفاده از رتبه 2、4、8、16、32 و 64 运行 demo。 رسم خسارت نهایی در مقابل رتبه。 پیدا کردن نقطه کاهش سود، یعنی رتبه 翻倍不再让损失 减半位置。 برای ویژگی های 256-dim 上的简单分类 任务, this should be in r=8-16 附近。

2. **Target module comparison。**修改 inject_lora, make it separate only target layer "0"、 فقط target layer "2"、 فقط target layer "4" و همچنین تمام سه لایه¬ها.

3. **Quantization error analysis。**获取训练模型 在 quantize_to_nf4 / dequantize_from_nf4 前后的重量矩阵――计算 متوسط اشتباه مربع、 حداکثر خطا مطلق، و همچنین ارتباط بین وزن های اصلی و بازسازی شده △尝试 block_size 取值 32、64、128 和 256。

4. **Multi-adapter serving。**در مجموعه های مختلف داده ها (با هم شاخص ها در مقابل شاخص های عجیب) ، دو آداپتور LoRA را آموزش دهید.

5. **Merge vs. unmerged inference。**مقایسه مشابه 100 个输入 上 LoRA مدل 在 merge_lora_weights 前后的输出――验证输出 相同(在 1e-5 浮点容忍内)  سپس مقایسه 两个的推断速度 - 合并 应该稍快,因为它是单次矩阵乘,而不是两次――

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| LoRA | "Efficient fine-tuning" | Low-Rank Adaptation：冻结 base weights，训练两个小 matrices A 和 B，其乘积近似完整 weight update |
| QLoRA | "Fine-tune on a laptop" | Quantized LoRA：以 4-bit NF4 加载 base model，在其上用 fp16 训练 LoRA adapters，从而让 7B fine-tuning 能在 6GB VRAM 中完成 |
| Rank (r) | "How much the model can learn" | A 和 B matrices 的内部维度；控制表达能力与参数量之间的权衡 |
| Alpha | "LoRA learning rate" | 应用于 LoRA output 的 scaling factor；$\alpha/r$ 会缩放 adaptation 对 final output 的贡献 |
| NF4 | "4-bit quantization" | Normal Float 4：一种 4-bit data type，其 quantization levels 位于 normal distribution quantiles 上，对 Neural Network weights 最优 |
| Adapter | "The small trained part" | 作为单独文件保存的 LoRA A 和 B matrices（10-100MB），可以加载到 base model 的任意副本之上 |
| Target modules | "Which layers to LoRA" | 注入 LoRA adapters 的特定 linear layers（q_proj、v_proj 等） |
| Merging | "Bake it in" | 计算 $W + (\alpha/r) \cdot BA$ 并替换原始 weight，从而消除 inference 时的 adapter overhead |
| Paged optimizers | "Don't OOM during training" | 当 GPU memory 耗尽时，将 optimizer states（Adam momentum、variance）offload 到 CPU |
| Catastrophic forgetting | "Fine-tuning broke everything else" | 更新所有 weights 导致 model 丢失先前学到的能力 |

## 延伸阅读
- Hu et al., "LoRA: تنظیم درجه پایین مدل های زبان بزرگ" (2021) -- 介绍低秩分解方法的原始论文,在 GPT-3 175B 上测试, رتبه 低至 4
- Dettmers و همکاران، "QLoRA: Finetuning موثر از مدل های زبان کوانتزیز شده" (2023) --  معرفی NF4、 دوگانه کوانتزی و بهینه سازی صفحه، باعث می شود تنها张 48GB GPU 上 fine-tune 65B 成为可能
- مستندات کتابخانه PEFT (Huggingface.co/docs/peft) -- Hugging Face 生态中 LoRA、QLoRA 及其他参数-ثابت 方法的标准库
- یادو و همکارانش، "TIES-Merging: حل مداخله در هنگام ادغام مدل ها" (2023) -- 在不降低质量情况下组合多个LoRA适配器的技术
- [Rafailov et al., "Direct Preference Optimization: Your Language Model is Secretly a Reward Model" (NeurIPS 2023)](https://arxiv.org/abs/2305.18290)-- DPO 推导;SFT 之后的优先调整阶段,无需奖励模式――
- [TRL documentation](https://huggingface.co/docs/trl/)-`SFTTrainer``DPOTrainer``KTOTrainer`و همچنین با PEFT/bitsandbytes/Unsloth 集成面的官方参考.
- [Unsloth documentation](https://docs.unsloth.ai/)-- هسته های ادغام شده، قابل تنظیم دقیق تولید 翻倍并将 حافظه 减半;TRL 下方的性能层──
- [Axolotl documentation](https://axolotl-ai-cloud.github.io/axolotl/)-- آموزشگاه SFT/DPO/QLoRA چندGPU پیکربندی YAML؛
