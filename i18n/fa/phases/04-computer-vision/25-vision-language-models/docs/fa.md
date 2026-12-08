# مدل های زبان بینایی  ViT-MLP-LLM 模式

> کدگر بینایی تصاویر را به توکن ها تبدیل خواهد کرد. پروژکتور MLP این توکن ها را به فضای گنجانده LLM نقشه برداری خواهد کرد. مدل زبان: تکمیل باقی مانده کار: این مدل: ViT-MLP-LLM: این ساختار مشترک تمام تولیدات کلاس VLM در سال 2026 است.

**类型：**学习 + 使用
**语言：**پیتون
**前置要求：**مرحله 4 درس 14 (ViT) ، مرحله 4 درس 18 (CLIP) ، مرحله 7 درس 02 (خود توجه)
**时间：**~75 دقیقه

## هدف یادگیری

- توضیح دهید که چگونه ساخت و ساز ViT-MLP-LLM را توضیح دهید
- از نظر اندازه گیری، طول زمینه و عملکرد معیار  از نظر Qwen3-VL ¦InternVL3.5 ¦LLaVA-Next و GLM-4.6V
- توضیح DeepStack: چرا ویژگی های ViT چند سطحی نسبت به یک ویژگی آخرین سطحی بیشتر می توانند به هماهنگی زبان دید نزدیک تر شوند
- در محیط تولید با استفاده از نرخ خطا متقابل (CMER)  اندازه گیری توهم VLM، و بر اساس این سیگنال اقدام کنید

## 问题

CLIP (فاز ۴ درس 18) برای تصاویر و متن فراهم کردن فضای ادغام مشترک، این کافی است تا از طبقه بندی صفر شوت و بازیافت پشتیبانی کند.

مدل های زبان دید (VLMs)  Qwen3-VL、InternVL3.5、LLaVA-Next、GLM-4.6V  خواهد شد CLIP-خاندانی تصویر کدگر 接到一个完整语言模型 上。模型看到一张图像加一个问题,然后生成答案── تا سال 2026 年,VLMs منبع باز در مرجع مرجع چندرجی (MMMU, MMBench, DocVQA, ChartQA, MathVista, OSWorld) 上已经可以比肩甚至超过GPT-5 和 Gemini-2.5-Pro──

این مجموعه سه قطعه است که در آن می توان به عنوان یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک مدل و یک است.

## 概念

### ViT-MLP-LLM 架构

```mermaid
flowchart LR
    IMG["Image<br/>(H x W x 3)"] --> ViT["Vision encoder<br/>(ViT, CLIP-L,<br/>SigLIP, DINOv3)"]
    ViT --> FEATS["Image tokens<br/>(N, d_vit)"]
    FEATS --> PROJ["Projector<br/>(2-4 layer MLP<br/>or Q-former)"]
    PROJ --> VTOK["Image tokens<br/>in LLM space<br/>(N, d_llm)"]
    TXT["Text prompt"] --> TOK["LLM tokenizer"]
    TOK --> TTOK["Text tokens<br/>(M, d_llm)"]
    VTOK --> CONCAT["Interleave<br/>or concat"]
    TTOK --> CONCAT
    CONCAT --> LLM["Decoder LLM<br/>(Qwen3, LLaMA, etc.)"]
    LLM --> OUT["Text answer"]

    style ViT fill:#dbeafe,stroke:#2563eb
    style PROJ fill:#fef3c7,stroke:#d97706
    style LLM fill:#dcfce7,stroke:#16a34a
```

1. **Vision encoder** 预训练 ViT(CLIP-L/14、SigLIP、DINOv3, یا ویرانت دقیق)
2. **Projector** یک小模块 ((2-4 层 MLP، یا Q-former) ، می تواند نشانه های دید را به ابعاد گنجانده شدن LLM映射 کند.
3. **LLM** مدل زبان فقط از طریق کد کدرسانی ((Qwen3、Llama、Mistral、GLM、InternLM) ・・・按序读取视觉+文字代币,并生成文本。

در اصل سه بخش بالا می تواند آموزش داده شود. در عمل، کدر بینایی و LLM، بیشتر آن ها منجمد می شوند، فقط پروژکتور را آموزش می دهند، بنابراین می توان با هزینه پایین سیگنال های چند میلیارد پارامتر را تحمل کرد.

### "پایز"

پروژکتور معمولی تنها با استفاده از لایه آخر ViT استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک استک

### سه مرحله آموزش

现代 VLMs 分阶段 آموزش:

1. **Alignment** منجمد ViT و LLM。 فقط در جفتان تصویر-تکلیف 上训练投影机──教会投影机 将视觉空间 映射到语言空间──
2. **Pre-training** 解所有部分── در مقیاس بزرگ交错图像-文字数据(500M+ زوج) 上训练──构建模型的视觉知识──
3. **Instruction tuning** 在精选的(图像,问题,答案) 三元组上细节调──教会对话行为 和任务格式── 这一步将视觉意识的LM变成可用的助手──

اکثر LoRA fine-tunes با استفاده از مجموعه داده های کوچک نشان داده شده در مرحله 3 انجام می شود.

### 模型家族比较(2026 سال اول)

| Model | Params | Vision encoder | LLM | Context | Strengths |
|-------|--------|----------------|-----|---------|-----------|
| Qwen3-VL-235B-A22B (MoE) | 235B (22B active) | custom ViT + DeepStack | Qwen3 | 256K | 综合 SOTA，GUI agent |
| Qwen3-VL-30B-A3B (MoE) | 30B (3B active) | custom ViT + DeepStack | Qwen3 | 256K | 更小的 MoE 替代方案 |
| Qwen3-VL-8B (dense) | 8B | custom ViT | Qwen3 | 128K | 生产环境 dense 默认选择 |
| InternVL3.5-38B | 38B | InternViT-6B | Qwen3 + GPT-OSS | 128K | MMBench / MMVet 表现强 |
| InternVL3.5-241B-A28B | 241B (28B active) | InternViT-6B | Qwen3 | 128K | 可与 GPT-4o 竞争 |
| LLaVA-Next 72B | 72B | SigLIP | Llama-3 | 32K | 开放，易于 fine-tune |
| GLM-4.6V | ~70B | custom | GLM | 64K | Open-source，OCR 强 |
| MiniCPM-V-2.6 | 8B | SigLIP | MiniCPM | 32K | 适合边缘部署 |

### عوامل بصری

Qwen3-VL-235B در OSWorld بالا به سطح بالای عملکرد جهانی رسید، OSWorld در حال پیشرفت است**visual agents**مدل ها برای ارزیابی GUI قابل اجرا استفاده می شود. مدل ها برای دیدن صفحه نمایش، درک UI، و انجام اقدامات را می توانند انجام دهند.

### 能力 + RoPE 变体

وLM ها باید بدانند که چیزی در ویدیو اتفاق افتاده**什么时候**✿Qwen3-VL از T-RoPE ((تکامل موقعیت چرخش موقتی)**基于文本的时间 alignment**,也就是将显式时刻标签文字代币与视频框架交错――模型看`<timestamp 00:32>`فريم، پرامپ، تا بتونم زمان رو در نظر بگيرم

### هماهنگی 问题

爬取数据集 12% از زوج های تصویر-متن 包含并未完全由图像支的描述── با استفاده از این آموزش داده VLM 会学会幻觉化,也就是编制物体、误读数字、虚构关系── در محیط تولید، این بزرگترین مدل شکست است٬

اسکای ورک وارد شد**Cross-Modal Error Rate (CMER)**تا دنبالش برم:

```
CMER = fraction of outputs where the text confidence is high but the image-text similarity (via a CLIP-family checker) is low
```

CMER بالا به معنای این است که مدل با اطمینان می گوید که محتوای مورد بررسی تصویر نیست. CMER را نظارت می کند و آن را به عنوان KPI تولید می داند. در انتشار آنها میزان توهم را حدود 35 درصد کاهش می دهد.

### استفاده از LoRA / QLoRA  تنظیم دقیق انجام دهید

برای 70B VLM انجام کامل تنظیم  فراتر از محدوده توانایی اکثر تیم ٬ در توجه + لایه های پروژکتور ٬ استفاده از LoRA ٬ رتبه 16-64 ، یا استفاده از QLoRA با وزن پایه 4 بیت ، می تواند به یک张 A100 / H100 ٬ هزینه: 5,000-50,000 个样本 ،$100-$5,000  محاسبه هزینه، 2-10 小时训练时间──

### استدلال فضایی هنوز ضعیف است

当前 VLMs در مقادیر منطق فضایی ((ی فوق-ی پایین、 چپ- راست、 شمارش٬ فاصله) بر روی امتیاز 50-60% است.


```figure
v4-vlm-projector
```

## ساختش

### مرحله 1: پروژکتور

اين قسمت معمول ترين تمرینات شماست.

```python
import torch
import torch.nn as nn


class Projector(nn.Module):
    def __init__(self, vit_dim=768, llm_dim=4096, hidden=4096):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(vit_dim, hidden),
            nn.GELU(),
            nn.Linear(hidden, llm_dim),
        )

    def forward(self, x):
        return self.net(x)
```

输入 یک `(N_patches, d_vit)`تنسور نمادى٬输出是`(N_patches, d_llm)`✿LLM میگه هر خطی رو به عنوان یه علامت دیگه استفاده کنم

### مرحله 2: 端到端组装 ViT-MLP-LLM

در زیر حداقل VLM است.`transformers`اینجا مفهوم طراحی است.

```python
class MinimalVLM(nn.Module):
    def __init__(self, vit, projector, llm, image_token_id):
        super().__init__()
        self.vit = vit
        self.projector = projector
        self.llm = llm
        self.image_token_id = image_token_id  # placeholder token in text prompt

    def forward(self, image, input_ids, attention_mask):
        # 1. vision features
        vision_tokens = self.vit(image)                     # (B, N_patches, d_vit)
        vision_embeds = self.projector(vision_tokens)       # (B, N_patches, d_llm)

        # 2. text embeddings
        text_embeds = self.llm.get_input_embeddings()(input_ids)  # (B, M, d_llm)

        # 3. replace image placeholder tokens with vision embeds
        merged = self._merge(text_embeds, vision_embeds, input_ids)

        # 4. run LLM
        return self.llm(inputs_embeds=merged, attention_mask=attention_mask)

    def _merge(self, text_embeds, vision_embeds, input_ids):
        out = text_embeds.clone()
        expected = vision_embeds.size(1)
        for b in range(input_ids.size(0)):
            positions = (input_ids[b] == self.image_token_id).nonzero(as_tuple=True)[0]
            if len(positions) != expected:
                raise ValueError(
                    f"batch item {b} has {len(positions)} image tokens but vision_embeds has {expected} patches."
                    " Every sample in the batch must be pre-padded to the same number of image placeholder tokens.")
            out[b, positions] = vision_embeds[b]
        return out
```

文本中 `<image>`توکن های جای دار می شوند به تصویر واقعی جایگزین شوند، LLaVA、Qwen-VL و InternVL استفاده از آنها هم همان مدل هستند.

### مرحله 3: CMER  محاسبه

یک مقدار سبک از حمل و نقل

```python
import torch.nn.functional as F


def cross_modal_error_rate(image_emb, text_emb, text_confidence, sim_threshold=0.25, conf_threshold=0.8):
    """
    image_emb, text_emb: embeddings of image and generated text (normalised internally)
    text_confidence:     mean per-token probability in [0, 1]
    Returns:             fraction of high-confidence outputs with low image-text alignment
    """
    image_emb = F.normalize(image_emb, dim=-1)
    text_emb = F.normalize(text_emb, dim=-1)
    sim = (image_emb * text_emb).sum(dim=-1)        # cosine similarity
    high_conf_low_sim = (text_confidence > conf_threshold) & (sim < sim_threshold)
    return high_conf_low_sim.float().mean().item()
```

به عنوان KPI تولید CMER ٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI تولید KPI٬ به عنوان KPI، به عنوان KPI تولید KPI٬ به عنوان KPI، به عنوان KPI تولید KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به عنوان KPI، به

### 步骤 4: طبقه بندی کننده VLM بازی

نمایش پروژکتور  可以训练的── ساختگی ViT ویژگی输入; یک توکن کوچک سبک LLM 预测类别──

```python
class ToyVLM(nn.Module):
    def __init__(self, vit_dim=32, llm_dim=64, num_classes=5):
        super().__init__()
        self.projector = Projector(vit_dim, llm_dim, hidden=64)
        self.head = nn.Linear(llm_dim, num_classes)

    def forward(self, vision_tokens):
        projected = self.projector(vision_tokens)
        pooled = projected.mean(dim=1)
        return self.head(pooled)
```

شما می توانید در ترکیب ((صفحه، کلاس) زوج بالا استفاده نمی شود تا 200 مرحله 拟合它, این کافی است به توضیح طرح پروژکتور است موثر.

## استفاده کن

تولیدات سال 2026 با استفاده از VLMs

- **Hosted API** OpenAI Vision、Anthropic Claude Vision、Google Gemini Vision٬零 زیرساخت، خطر فروشنده وجود دارد٬
- **Open-source self-host** 通过 `transformers`و`vllm`استفاده از Qwen3-VL یا InternVL3.5── کنترل کامل، پیش期投入更高──
- **在领域数据上 fine-tune** 加载 Qwen2.5-VL-7B یا LLaVA-1.6-7B, در 5k-50k خود تعریف نمونه بر روی انجام LoRA, استفاده `vllm`یا`TGI`服务。

```python
from transformers import AutoProcessor, AutoModelForVision2Seq
import torch
from PIL import Image

model_id = "Qwen/Qwen3-VL-8B-Instruct"
processor = AutoProcessor.from_pretrained(model_id)
model = AutoModelForVision2Seq.from_pretrained(model_id, torch_dtype=torch.bfloat16, device_map="auto")

messages = [{
    "role": "user",
    "content": [
        {"type": "image", "image": Image.open("plot.png")},
        {"type": "text", "text": "What does this chart show?"},
    ],
}]
inputs = processor.apply_chat_template(messages, add_generation_prompt=True, tokenize=True, return_dict=True, return_tensors="pt").to("cuda")
generated = model.generate(**inputs, max_new_tokens=256)
answer = processor.decode(generated[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True)
```

`apply_chat_template`پنهان شده`<image>`نشان دادن جای گیرنده؛ مدل خواهد بود در داخل پردازش ادغام.

## تحویلش بده

本课会产出:

- `outputs/prompt-vlm-selector.md` در شرایط مشخص دقت, تاخیر, طول زمینه و بودجه انتخاب Qwen3-VL / InternVL3.5 / LLaVA-Next / API。
- `outputs/skill-cmer-monitor.md` 生成代码, با استفاده از نرخ خطا متقابل برای تولید درجه VLM پایان نقطه, اضافه کردن ابزار, طبق داشبورد های پایان نقطه, و همچنین آستانه هشدارها,,

## تمرین

1. **（简单）**در پنج张图像上, با استفاده از هر گونه VLM 跑三个 پرامپٹ (() این چیست؟、 شمارش اشیاء、 توصیف صحنه)
2. **（中等）**در حوزه هدف 500张带 زیرنویس 图像上, با استفاده از LoRA(در رتبه 16) دقیق Qwen2.5-VL-3B یا LLaVA-1.6-7B── مقایسه با صفر شات و دقیق تنظیم کردن سبک MMBench──
3. **（困难）**برای این کار، باید یک برنامه ای از برنامه های طراحی سایت را در اختیار داشته باشید که به شما کمک کند تا بتوانید با آن ها ارتباط برقرار کنید.

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| ViT-MLP-LLM | “VLM pattern” | Vision encoder + projector + language model；每个 2026 年 VLM 都如此 |
| Projector | “桥梁” | 2-4 层 MLP（或 Q-former），将 vision tokens 映射到 LLM embedding space |
| DeepStack | “Qwen3-VL feature trick” | stack 多层级 ViT features，而不是只使用最后一层 |
| Image token | “<image> placeholder” | text stream 中的 special token，会被 projected vision embeddings 替换 |
| CMER | “Hallucination KPI” | Cross-Modal Error Rate；当 text confidence 高但 image-text similarity 低时，该值较高 |
| Visual agent | “会点击的 VLM” | 通过 tool calls 操作 GUI（OSWorld、mobile、web）的 VLM |
| Q-former | “固定数量的 token bridge” | BLIP-2 风格的 projector，产出固定数量的 visual query tokens |
| Alignment / pre-training / instruction tuning | “三个阶段” | 标准 VLM 训练 pipeline |

## 延伸阅读

- [Qwen3-VL Technical Report (arXiv 2511.21631)](https://arxiv.org/abs/2511.21631)
- [InternVL3.5 Advancing Open-Source Multimodal Models (arXiv 2508.18265)](https://arxiv.org/html/2508.18265v1)
- [LLaVA-Next series](https://llava-vl.github.io/blog/2024-05-10-llava-next-stronger-llms/)
- [BentoML: Best Open-Source VLMs 2026](https://www.bentoml.com/blog/multimodal-ai-a-guide-to-open-source-vision-language-models)
- [MMMU: Multi-discipline Multimodal Understanding benchmark](https://mmmu-benchmark.github.io/)
- [VLMs in manufacturing (Robotics Tomorrow, March 2026)](https://www.roboticstomorrow.com/story/2026/03/when-machines-learn-to-see-like-experts-the-rise-of-vision-language-models-in-manufacturing/26335/)
