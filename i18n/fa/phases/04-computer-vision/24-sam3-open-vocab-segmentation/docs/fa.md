# SAM 3 و بخش بندی لغات باز

> 给模型一个文本提示和一张图像,即可获得每个匹配对象的面具──SAM 3 让它变成一个单独的前进通行──

**类型：**استفاده + 构建
**语言：**پیتون
**先修要求：**مرحله 4 درس 07 (U-Net) ، مرحله 4 درس 08 (Mask R-CNN) ، مرحله 4 درس 18 (CLIP)
**时间：**~ 60 دقیقه

## هدف یادگیری

- 区分 SAM(فقط پیام های بصری)、Grounded SAM / SAM 2(detektor + SAM) و SAM 3(از طریق Segmentation Concept Promptable 原生支持文本提示)
- 解释 SAM 3 架构:عمود پشتی مشترک + آشکارساز تصویر + ردیاب ویدیویی مبتنی بر حافظه + سر حضور + طراحی آشکارساز- ردیاب غیر متصل
- استفاده از صورت بوسه`transformers`SAM 3 集成 انجام تشخیص متن-به عنوان پیام رسان  segmentation و ردیابی ویدیو
- 根据 تاخیر ٬ مفهوم پیچیدگی و هدف انتشار، بین SAM 3٬ SAM 2٬YOLO-World و SAM-MI ٬ میان SAM 3٬ SAM 2٬YOLO-World و SAM-MI ٬ میان SAM 3٬ SAM 2٬YOLO-World و SAM-MI ٬ SAM 3٬YOLO-World و SAM-MI ٬ SAM 3٬YOLO-World و SAM-MI ٬ SAM 3٬ SAM 3٬ SAM 2٬ SAM 3٬ SAM 2٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 2٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM 3٬ SAM-M

## 问题

SAM سال 2023 یک مدل است که فقط از یک پرامپت بصری پشتیبانی می کند: شما یک نقطه را کلیک کنید یا یک جعبه را نقاشی کنید، آن را به یک ماسک باز می کند. برای پیدا کردن همه چیز در این عکس، شما نیاز به یک آشکارساز دارید.

SAM 3(Meta,2025 سال 11 月,ICLR 2026) این درجه را فشرده کرده است.**Promptable Concept Segmentation (PCS)**◊结合 2026 年 3 月的 Object Multiplex 更新(SAM 3.1), این می تواند به طور موثر در ویدیو چندین مورد از یک مفهوم را دنبال کند。

این کلاس بر روی تغییر ساختاری است که آن را نشان می دهد. 2D Seg ̊ detect و text-image grounding 已合并到一个模型里.

## 概念

### 三代模型

```mermaid
flowchart LR
    subgraph SAM1["SAM (2023)"]
        A1["Image + point/box prompt"] --> A2["ViT encoder"] --> A3["Mask decoder"]
        A3 --> A4["Mask for that prompt"]
    end
    subgraph GSAM2["Grounded SAM 2 (2024)"]
        B1["Text"] --> B2["Grounding DINO"] --> B3["Boxes"] --> B4["SAM 2"] --> B5["Masks + tracking"]
        B6["Image"] --> B2
        B6 --> B4
    end
    subgraph SAM3["SAM 3 (2025)"]
        C1["Text OR image exemplar"] --> C2["Shared backbone"]
        C3["Image"] --> C2
        C2 --> C4["Image detector + memory tracker<br/>+ presence head"]
        C4 --> C5["All matching masks<br/>+ instance IDs"]
    end

    style SAM1 fill:#e5e7eb,stroke:#6b7280
    style GSAM2 fill:#fef3c7,stroke:#d97706
    style SAM3 fill:#dcfce7,stroke:#16a34a
```

### قابل استفاده از بخش بندی مفاهیم

concept prompt 是一个简短的名词短语`"yellow school bus"``"striped red umbrella"``"hand holding a mug"`) یا یک نمونه تصویر. مدل برای هر مثال متناسب با مفهوم در تصویر می باشد. ماسک های تقسیم بندی را به صورت مثال می گرداند و برای هر مثال متناسب، ID نمونه ی منحصر به فرد را به صورت مثال می گرداند.

این با مدل سام بصری کلاسیک سه نکته متفاوت است:

1. 提供 prompt: یک پیام فوری 返回 تمام موارد تطابق
2. لغت باز: مفهوم می تواند هر چیزی باشد که با زبان طبیعی توصیف شود.
3. یک بار به چند مورد برگردد، نه هر بار به یک ماسک برگردد

### 关键架构组件

- **Shared backbone**: یک ViT 处理 تصویر٬ سر دیتکتور٬ و ردیاب مبتنی بر حافظه٬ 都从中读取信息٬
- **Presence head**: پیش بینی مفهوم آیا در تصویر وجود دارد؟
- **Decoupled detector-tracker**:تحقق در سطح تصویر و ردیابی در سطح ویدیو استفاده از سر های مستقل، اجتناب از اختلال در یکدیگر
- **Memory bank**:跨 فریم ها  ذخیره سازی هر نمونه ویژگی های، برای ردیابی ویدیو استفاده می شود((با SAM 2 استفاده از مکانیسم مشابه)

### آموزش های بزرگ

SAM 3 در**400 万个 unique concepts**上训练، این مفاهیم توسط یک موتور داده تولید شده، این موتور از طریق AI + 人工审核代标注并修正──新**SA-CO benchmark**شامل 270 هزار مفهوم منحصر به فرد، 50 برابر بیشتر از معیار های قبلی بود. SAM 3 در SA-CO 75-80 درصد از عملکرد انسان را به دست آورد و عملکرد سیستم های موجود را در تصویر + ویدئو PCS بالا به دو برابر افزایش داد.

### SAM 3.1 چندگانه اشیاء

سال ۲۰۲۶ سال ۳ ماه更新:**Object Multiplex** معرفی یک مکانیسم حافظه مشترک، برای استفاده همزمان از چندین نمونه از یک مفهوم مشترک دنبال شده است.  در حال حاضر، دنبال کردن N 个例 به معنای نیاز به N 个独立 حافظه بانکها است.  Multiplex آن را به یک حافظه مشترک فشرده می کند و از هر نمونه استفاده می کند.

### سال 2026 SAM های زمینی هنوز هم صحنه های مهم هستند

- وقتی نیاز به جایگزینی یک آشکارگر لغت باز خاص دارید
- وقتی مجوز SAM 3 (HF 上 گات) رو باز می کنه
- وقتی نیاز به کنترل بیشتر از حد شناسایی SAM 3 دارید
- استفاده شده در تحقیقات / کار ابلاسیون قطعات آشکارگر

لوله های ماژولار هنوز ارزش دارند. برای اکثر کارهای تولید، SAM 3 پاسخ ساده تر است.

### یولو-ورلد در مقابل سام 3

- **YOLO-World**: فقط آشکارگر لغت باز (بدون ماسک) ―― زمان واقعی―
- **SAM 3**: کامل بخش بندی + ردیابی٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

生产场景划分:YOLO-World 适合快速检测-only پایپلائن ها ((روبات ها جهت هدایت سریع),SAM 3 适合任何需要面具或跟踪的场景──

### SAM-MI 效率

SAM-MI(2025-2026) حل کردن گلو بطری کد کد کد SAM──关键思想:

- **Sparse point prompting**: استفاده از مقدار کمی از نکات انتخاب دقیق، نه پرس و جوی کثیف؛ خواهد تماس های decoder  کاهش 96%。
- **Shallow mask aggregation**:将粗略 ماسک پیش بینی ها 合并成一个更清晰的面具――
- **Decoupled mask injection**:decoder 接收预计算的 ماسک ویژگی ها، نه دوباره اجرا شده

结果: در معیار های بلند لغت بالا نسبت به SAM زیرزمینی 约有1.6× سرعت بندی

### قالب سه مدل

همه آنها به ساختار عمومی مشابه می گردند (باکس ها + برچسب ها + امتیازات + ماسک ها + شناسه ها) ، این بسیار مفید است: لوله ی پایین شما نیاز به تقسیم بندی ندارد.


```figure
cv3-open-vocab
```

## ساخت و ساز

### مرحله اول: ساخت سریع

构建一个辅助者,将用户句转换为 SAM 3概念提示列表――这是用户输入的内容和模型消费的内容之间的边界――

```python
def split_concepts(sentence):
    """
    Heuristic splitter for multi-concept prompts.
    Returns list of short noun phrases.
    """
    for sep in [",", ";", "and", "or", "&"]:
        if sep in sentence:
            parts = [p.strip() for p in sentence.replace("and ", ",").split(",")]
            return [p for p in parts if p]
    return [sentence.strip()]

print(split_concepts("cats, dogs and balloons"))
```

SAM 3 هر بار به جلو عبور  قبول یک مفهوم؛ برای سوالات چند مفهوم، چرخه یا دسته بندی آنها.

### 步骤 2: کمک کنندگان پس از پردازش

برای مقایسه محصول خام SAM 3 به فهرست تشخیص های پاک تبدیل شود تا با قرارداد پایپ لاین مرحله 4 درس 16 مطابقت داشته باشد.

```python
from dataclasses import dataclass
from typing import List

@dataclass
class ConceptDetection:
    concept: str
    instance_id: int
    box: tuple          # (x1, y1, x2, y2)
    score: float
    mask_rle: str       # run-length encoded


def rle_encode(binary_mask):
    flat = binary_mask.flatten().astype("uint8")
    runs = []
    prev, count = flat[0], 0
    for v in flat:
        if v == prev:
            count += 1
        else:
            runs.append((int(prev), count))
            prev, count = v, 1
    runs.append((int(prev), count))
    return ";".join(f"{v}x{c}" for v, c in runs)
```

حتی اگر ماسک های با وضوح بالا وجود داشته باشند، RLE نیز می تواند بارهای مفید پاسخ را حفظ کند.

### مرحله 3: رابط تقسیم بندی لغات باز

به صورت متداول به شما می رسد که شما دارید پس زمینه را تغییر دهید.

```python
from abc import ABC, abstractmethod
import numpy as np

class OpenVocabSeg(ABC):
    @abstractmethod
    def detect(self, image: np.ndarray, concept: str) -> List[ConceptDetection]:
        ...


class StubOpenVocabSeg(OpenVocabSeg):
    """
    Deterministic stub used for pipeline testing when real models are not loaded.
    """
    def detect(self, image, concept):
        h, w = image.shape[:2]
        return [
            ConceptDetection(
                concept=concept,
                instance_id=0,
                box=(w * 0.2, h * 0.3, w * 0.5, h * 0.8),
                score=0.89,
                mask_rle="0x100;1x50;0x200",
            ),
            ConceptDetection(
                concept=concept,
                instance_id=1,
                box=(w * 0.55, h * 0.25, w * 0.85, h * 0.75),
                score=0.74,
                mask_rle="0x80;1x40;0x220",
            ),
        ]
```

واقعاً`SAM3OpenVocabSeg`زیرکلاس 会封装 `transformers.Sam3Model`و`Sam3Processor`

### 步骤 4: آغوش دادن صورت SAM 3 用法(参考)

模型 واقعی `transformers`集成:

```python
from transformers import Sam3Processor, Sam3Model
import torch

processor = Sam3Processor.from_pretrained("facebook/sam3")
model = Sam3Model.from_pretrained("facebook/sam3").eval()

inputs = processor(images=pil_image, return_tensors="pt")
inputs = processor.set_text_prompt(inputs, "yellow school bus")

with torch.no_grad():
    outputs = model(**inputs)

masks = processor.post_process_masks(
    outputs.masks, inputs.original_sizes, inputs.reshaped_input_sizes
)
boxes = outputs.boxes
scores = outputs.scores
```

يه بار به همه ي توابع برگردم

### مرحله 5: اندازه گیری SAM 2

یک معیار صادقانه: در لوله واقعی با استفاده از SAM 3 جایگزین SAM 2 زمین چه اتفاقی می افتد؟

- لیتینسی:SAM 3 省掉一次前传 (هیچ آشکارساز مستقل وجود ندارد) ، اما مدل خود را بیشتر وزن می کند؛ معمولاً总体持平或略有速度up。
- دقت:SAM 3 در مفاهیم نادر یا ترکیب`"striped red umbrella"`)                                                                                                                                                                                                                                                               
- انعطاف پذیری: SAM 2 زمین  اجازه می دهد تا شما ردیاب ها را جایگزین کنید ((DINO-X、فلورانس-2、DINO 1.5 زمین) ؛ SAM 3 یک سنگینی است。

结论:SAM 3  2026 سال                                                                                                                                                                                                                                                         

## استفاده

 生产部署模式:

- **Real-time annotation**:SAM 3 + CVAT ∙ ویژگی برچسب به عنوان متن-پرامپت ∙∙标注员选择一个标签名 ∙SAM 3 预标注每个匹配的例──再进行审核和修正──
- **Video analytics**:SAM 3.1 Object Multiplex برای ردیابی چند چیز استفاده می شود؛将框架 输入 حافظه مبتنی بر ردیابی
- **Robotics**:SAM 3 به منظور دستکاری با لغت باز ( Pick up the red cup) ؛ به عنوان برنامه ریزی اولیه 运行。
- **Medical imaging**در مفاهیم پزشکی بالا SAM 3 را خوب تنظیم کرد؛ نیاز به دسترسی در HF بالا

فوق تحلیلی در بسته های پایتون خود SAM 3 را بسته بندی کرده است:

```python
from ultralytics import SAM

model = SAM("sam3.pt")
results = model(image_path, prompts="yellow school bus")
```

با YOLO و SAM 2 استفاده از رابط مشابه

## 交付

本课会产出:

- `outputs/prompt-open-vocab-stack-picker.md`: یک بر اساس تاخیر٬ پیچیدگی مفهوم و مجوز  انتخاب SAM 3 / SAM 2 / YOLO-World / SAM-MI 
- `outputs/skill-concept-prompt-designer.md`: یک将用户话语转换为格式良好的 SAM 3 مفهوم پرامپٹس مهارت تقسیم بندی، مبهم سازی، عقب نشینی)

## تمرین

1. **（Easy）**در 10 张 تصاویر 上运行 SAM 3,并使用你自己选择的概念提示──与同一批图片 上的 SAM 2 + Grounding DINO 1.5 对比──报告每模型错过了哪些概念──
2. **（Medium）**در SAM 3 之之构建一个 点击-to-include / click-to-exclude UI:text prompt 返回候选实例; user点击保留哪些算作积极──将最终概念集合 输出为 JSON──
3. **（Hard）**در مجموعه مفهوم خود تعریف شده (مثلاً 5 نوع قطعات الکترونیکی) ، SAM 3 را به طور دقیق تنظیم کنید، هر نوع 20 张 تصاویر برچسب گذاری شده است.

## 关键术语

| Term | 人们通常怎么说 | 实际含义 |
|------|----------------|----------------------|
| Open-vocabulary segmentation | “Segment by text” | 为自然语言描述的 objects 生成 masks，而不是使用固定 label set |
| PCS | “Promptable Concept Segmentation” | SAM 3 的核心任务：给定一个 noun-phrase 或 image exemplar，segment 所有匹配 instances |
| Concept prompt | “The text input” | 简短名词短语或 image exemplar；不是完整句子 |
| Presence head | “Is it here?” | SAM 3 中的模块，用于在 localisation 之前判断 concept 是否存在于 image 中 |
| SA-CO | “SAM 3 benchmark” | 包含 270K concepts 的 open-vocabulary segmentation benchmark；比以往 open-vocab benchmarks 大 50 倍 |
| Object Multiplex | “SAM 3.1 update” | Shared-memory multi-object tracking；快速联合跟踪多个 instances |
| Grounded SAM 2 | “Modular pipeline” | Detector + SAM 2 级联；当 detector 替换很重要时仍然相关 |
| SAM-MI | “Efficient SAM variant” | Mask Injection，相比 Grounded-SAM 实现 1.6x speedup |

## 延伸阅读

- [SAM 3: Segment Anything with Concepts (arXiv 2511.16719)](https://arxiv.org/abs/2511.16719)
- [SAM 3.1 Object Multiplex (Meta AI, March 2026)](https://ai.meta.com/blog/segment-anything-model-3/)
- [SAM 3 model page on Hugging Face](https://huggingface.co/facebook/sam3)
- [Grounded SAM 2 tutorial (PyImageSearch)](https://pyimagesearch.com/2026/01/19/grounded-sam-2-from-open-set-detection-to-segmentation-and-tracking/)
- [Ultralytics SAM 3 docs](https://docs.ultralytics.com/models/sam-3/)
- [SAM3-I: Instruction-aware SAM (arXiv 2512.04585)](https://arxiv.org/abs/2512.04585)
