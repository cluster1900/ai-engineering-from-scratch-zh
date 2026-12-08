# 构建完整视觉管道  کیپستون

> سیستم دید مرحله تولید یک زنجیره از مدل ها و قوانین تشکیل شده است و از طریق قرارداد داده ها به هم متصل می شود.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 4 Lessons 01-15
**Time:** ~120 minutes

## هدف یادگیری
- طراحی یک لوله دید در سطح تولید، برای بررسی اشیاء، برای دسته بندی های آن، و تولید ساختار یافته JSON، در عین حال پردازش تمام مسیرهای شکست خورده
- میخوام که دستگاه شناسایی رو بگیره
- برای پایپلائی پایپلائی  انجام بنچمارک،并识别第一个瓶️ معمولاً اول پیش پردازش، سپس آشکارساز)
- 发布 یک سرویس حداقل FastAPI، پذیرش بارگذاری تصویر،运行管道،并返回带有分类的检测结果

## 问题
单个视觉模型 很有用;视觉产品是由它们组成的链条。零售货架审计是检测器 加产品分类器 再加价格-OCR管道。自动驾驶是2D检测器 加3D检测器加段机加跟踪器加规划器。医疗预查是分类器加区域分类器加临床医生 UI。

این لینک ها را به هم متصل کنید، درست است که الگوی اولیه ML و بخش کلیدی محصول را تشخیص دهید. هر رابط بین مدل ها منبع خطا جدید است. هر تغییر هماهنگی، هر نرمال سازی، هر تغییر اندازه ماسک، می تواند نقطه شکست خاموشی باشد.

این پایپستون  ساخت حداقل استفاده قابل استفاده: تشخیص + طبقه بندی + ساختاری خروجی + لایه خدمت.

## 概念
### خط لوله

```mermaid
flowchart LR
    REQ["HTTP request<br/>+ image bytes"] --> LOAD["Decode<br/>+ preprocess"]
    LOAD --> DET["Detector<br/>(YOLO / Mask R-CNN)"]
    DET --> CROP["Crop + resize<br/>each detection"]
    CROP --> CLS["Classifier<br/>(ConvNeXt-Tiny)"]
    CLS --> AGG["Aggregate<br/>detections + classes"]
    AGG --> SCHEMA["Pydantic<br/>validation"]
    SCHEMA --> RESP["JSON response"]

    REQ -.->|error| RESP

    style DET fill:#fef3c7,stroke:#d97706
    style CLS fill:#dbeafe,stroke:#2563eb
    style SCHEMA fill:#dcfce7,stroke:#16a34a
```

七个阶段── دو مرحله مدل 开销很大;另外五个阶段则是错误 最常出现的地方──

### استفاده از Pydantic 定义 قرارداد داده

هر مرز مدل به یک نوع بندی تبدیل می شود. این باعث می شود که شکست خاموشی به شکست آشکار تبدیل شود.

```
Detection(
    box: tuple[float, float, float, float],   # (x1, y1, x2, y2), absolute pixels
    score: float,                              # [0, 1]
    class_id: int,                             # from detector's label map
    mask_rle: Optional[str],                   # RLE string if present
)

PipelineResult(
    image_id: str,
    detections: list[Detection],
    classifications: list[Classification],
    inference_ms: float,
)
```

وقتی که دیتکتور برگشت`(cx, cy, w, h)`نه`(x1, y1, x2, y2)`وقتی تایید پایدانتک شکست می خورد، شما بلافاصله مشکل را پیدا می کنید، نه اینکه به دنبال یک محصول پایین بروید، بلکه به طور خاموش به منطقه خالی برگردید.

### 延迟花在哪里

تقریباً هر خط خط دید را برآورده می کنم

1. **Preprocessing 通常是最大的单个模块。**解码 JPEG、转换颜色空间、size, اینها همه با CPU بسته هستند و به راحتی نادیده گرفته می شوند.
2. **Detector 主导 GPU 时间。**70-90 درصد از GPU  زمان صرف در تشخیص پیش رفتن بالا
3. **Postprocessing（NMS、RLE encode/decode）在 GPU 上便宜，在 CPU 上昂贵。**یکتا باید با هدف واقعی محیط کاری کنید

درک توزیع، برای بهینه سازی به یک لیست اولویت بندی

### حالت شکست

- **Empty detections** 返回空列表,不要崩──记录 log──
- **Out-of-bounds boxes** برش پیش کلیپ تا اندازه تصویر
- **Tiny crops** برای طبقه بندی کننده                                                                                                                                                                                                                                                            
- **Corrupt upload** 返回带有具体错误代码 的 400 پاسخ، نه 500 ⋅
- **Model load failure** در راه اندازی خدمات 失败، نه در اولین درخواست 时失败

تولید درجه لوله خواهد رسیدگی به هر وضعیت، به جای نوشتن یک عمومی `try/except`...فشل رو پنهان کن هر شکست يه کد و جواب داره

### دسته بندی

خدمات درجه تولید 会服务多个客户──跨请求 对检测和分类 进行批发 可以成倍提升吞吐量──代价是: انتظار دسته 填满会带来额外延迟──典型设置:最多收集20ms 请求,合并成批,处理,再发送响应──`torchserve`و`triton`این نکته را پشتیبانی می کند. حمل قابل پیش بینی خدمات کوچک معمولاً خود را به طور خودکار انجام می دهند.


```figure
v4-vision-pipeline
```

## ساختش
### مرحله ی ۱: قراردادهای داده

```python
from pydantic import BaseModel, Field
from typing import List, Optional, Tuple

class Detection(BaseModel):
    box: Tuple[float, float, float, float]
    score: float = Field(ge=0, le=1)
    class_id: int = Field(ge=0)
    mask_rle: Optional[str] = None


class Classification(BaseModel):
    detection_index: int
    class_id: int
    class_name: str
    score: float = Field(ge=0, le=1)


class PipelineResult(BaseModel):
    image_id: str
    detections: List[Detection]
    classifications: List[Classification]
    inference_ms: float
```

کد پنج ثانیه، می تونم برای هر خط خط خط سختي استفاده کنم

### مرحله 2: یک نوع لوله کوچک

```python
import time
import numpy as np
import torch
from PIL import Image

class VisionPipeline:
    def __init__(self, detector, classifier, class_names,
                 device="cpu", min_crop=32):
        self.detector = detector.to(device).eval()
        self.classifier = classifier.to(device).eval()
        self.class_names = class_names
        self.device = device
        self.min_crop = min_crop

    def preprocess(self, image):
        """
        image: PIL.Image or np.ndarray (H, W, 3) uint8
        returns: CHW float tensor on device
        """
        if isinstance(image, Image.Image):
            image = np.asarray(image.convert("RGB"))
        tensor = torch.from_numpy(image).permute(2, 0, 1).float() / 255.0
        return tensor.to(self.device)

    @torch.no_grad()
    def detect(self, image_tensor):
        return self.detector([image_tensor])[0]

    @torch.no_grad()
    def classify(self, crops):
        if len(crops) == 0:
            return []
        batch = torch.stack(crops).to(self.device)
        logits = self.classifier(batch)
        probs = logits.softmax(-1)
        scores, cls = probs.max(-1)
        return list(zip(cls.tolist(), scores.tolist()))

    def run(self, image, image_id="anonymous"):
        t0 = time.perf_counter()
        tensor = self.preprocess(image)
        det = self.detect(tensor)

        crops = []
        detections = []
        valid_indices = []
        for i, (box, score, cls) in enumerate(zip(det["boxes"], det["scores"], det["labels"])):
            x1, y1, x2, y2 = [max(0, int(b)) for b in box.tolist()]
            x2 = min(x2, tensor.shape[-1])
            y2 = min(y2, tensor.shape[-2])
            detections.append(Detection(
                box=(x1, y1, x2, y2),
                score=float(score),
                class_id=int(cls),
            ))
            if (x2 - x1) < self.min_crop or (y2 - y1) < self.min_crop:
                continue
            crop = tensor[:, y1:y2, x1:x2]
            crop = torch.nn.functional.interpolate(
                crop.unsqueeze(0),
                size=(224, 224),
                mode="bilinear",
                align_corners=False,
            )[0]
            crops.append(crop)
            valid_indices.append(i)

        class_preds = self.classify(crops)

        classifications = []
        for valid_idx, (cls_id, cls_score) in zip(valid_indices, class_preds):
            classifications.append(Classification(
                detection_index=valid_idx,
                class_id=int(cls_id),
                class_name=self.class_names[cls_id],
                score=float(cls_score),
            ))

        return PipelineResult(
            image_id=image_id,
            detections=detections,
            classifications=classifications,
            inference_ms=(time.perf_counter() - t0) * 1000,
        )
```

هر رابطی از نوع بندی شده است. هر مسیر شکست، تصمیم گیری مشخصی برای پردازش دارد.

### مرحله 3: اتصال یک آشکارساز و یک طبقه بندی کننده

```python
from torchvision.models.detection import maskrcnn_resnet50_fpn_v2
from torchvision.models import convnext_tiny

# Use ImageNet-pretrained weights for a realistic pipeline without training
detector = maskrcnn_resnet50_fpn_v2(weights="DEFAULT")
classifier = convnext_tiny(weights="DEFAULT")
class_names = [f"imagenet_class_{i}" for i in range(1000)]

pipe = VisionPipeline(detector, classifier, class_names)

# Smoke test with a synthetic image
test_image = (np.random.rand(400, 600, 3) * 255).astype(np.uint8)
result = pipe.run(test_image, image_id="demo")
print(result.model_dump_json(indent=2)[:500])
```

### 步骤 4: سرویس FastAPI

```python
from fastapi import FastAPI, UploadFile, HTTPException
from io import BytesIO

app = FastAPI()
pipe = None  # initialised on startup

@app.on_event("startup")
def load():
    global pipe
    detector = maskrcnn_resnet50_fpn_v2(weights="DEFAULT").eval()
    classifier = convnext_tiny(weights="DEFAULT").eval()
    pipe = VisionPipeline(detector, classifier, class_names=[f"c{i}" for i in range(1000)])

@app.post("/detect")
async def detect_endpoint(file: UploadFile):
    if file.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=400, detail="unsupported image type")
    data = await file.read()
    try:
        img = Image.open(BytesIO(data)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="cannot decode image")
    result = pipe.run(img, image_id=file.filename or "upload")
    return result.model_dump()
```

استفاده کنید`uvicorn main:app --host 0.0.0.0 --port 8000`运行。 استفاده `curl -F 'file=@dog.jpg' http://localhost:8000/detect`测试――

### مرحله 5: بنچ مارک این خط لوله

```python
import time

def benchmark(pipe, num_runs=20, image_size=(400, 600)):
    img = (np.random.rand(*image_size, 3) * 255).astype(np.uint8)
    pipe.run(img)  # warm up

    stages = {"preprocess": [], "detect": [], "classify": [], "total": []}
    for _ in range(num_runs):
        t0 = time.perf_counter()
        tensor = pipe.preprocess(img)
        t1 = time.perf_counter()
        det = pipe.detect(tensor)
        t2 = time.perf_counter()
        crops = []
        for box in det["boxes"]:
            x1, y1, x2, y2 = [max(0, int(b)) for b in box.tolist()]
            x2 = min(x2, tensor.shape[-1])
            y2 = min(y2, tensor.shape[-2])
            if (x2 - x1) >= pipe.min_crop and (y2 - y1) >= pipe.min_crop:
                crop = tensor[:, y1:y2, x1:x2]
                crop = torch.nn.functional.interpolate(
                    crop.unsqueeze(0), size=(224, 224), mode="bilinear", align_corners=False
                )[0]
                crops.append(crop)
        pipe.classify(crops)
        t3 = time.perf_counter()
        stages["preprocess"].append((t1 - t0) * 1000)
        stages["detect"].append((t2 - t1) * 1000)
        stages["classify"].append((t3 - t2) * 1000)
        stages["total"].append((t3 - t0) * 1000)

    for stage, times in stages.items():
        times.sort()
        print(f"{stage:12s}  p50={times[len(times)//2]:7.1f} ms  p95={times[int(len(times)*0.95)]:7.1f} ms")
```

در GPU بالا، تشخیص 20-40 ms، در این زمان پیش پردازش + طبقه بندی در مقایسه با سهم شروع به اهمیت بیشتر است.

## استفاده کن
تولید مدل نهایی می شود به همان ساختار اضافه شده:

- **Model versioning** 始终在回应中记录 مدل نام 和 وزن هاش。
- **Per-request trace IDs** 记录 هر مرحله از هر درخواست زمان بندی، بنابراین می توانید پاسخ کند و مرحله 关联起来
- **Fallback path** اگر تایم آوید طبقه بندی کننده باشد، بازنگردن بدون تشخیص طبقه بندی، به جای اینکه کل درخواست را شکست دهد.
- **Safety filters** NSFW / PII filter 在分类 之后、响应 离开服务 之前运行。
- **Batch endpoint** یک `/detect_batch`, URL تصویر را قبول کنید 列表 برای پردازش عمده

برای تولید خدمت`torchserve``Triton Inference Server`و`BentoML`开箱即可处理批发,版本,测量和健康检查.`FastAPI`适合原型 和小规模产品──

## تحویلش بده
本课会产出:

- `outputs/prompt-vision-service-shape-reviewer.md` یک پیامک، برای بررسی خدمات دید 代码中的 قرارداد / پاسخ شکل 违规,并指出第一个破裂 bug──
- `outputs/skill-pipeline-budget-planner.md` یک مهارت، به تاخیر و تولید هدف مشخص، برای هر مرحله لوله، بودجه زمان تقسیم، و مشخص کنید که کدام مرحله اولین زمان از بودجه فراتر می رود.

## تمرین
1. **(Easy)**در هر مجموعه داده های باز 10 张 تصویر 上运行管道―― گزارش متوسط زمان هر مرحله، و همچنین تعداد تشخیص هر 张 تصویر تقسیم بندی
2. **(Medium)**بهشون بده`Detection`添加面具输出字段,并将其编码为 RLE──验证 حتی اگر تصویر ۱۰ شی باشد, JSON نیز در 1MB زیر باشد──
3. **(Hard)**در طبقه بندی کننده پیش اضافه کردن یک میکرو-باتچر: بیشترین جمع آوری محصول 10 ms، با یک تماس GPU برای همه آنها طبقه بندی، سپس به درخواست  بازگشت نتایج.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Pipeline | “系统” | 由 preprocessing、inference 和 postprocessing step 组成的有序链条，每一对 step 之间都有类型化 interface |
| Data contract | “schema” | 每个 stage 的 input 和 output 都必须符合的 Pydantic / dataclass 定义；在边界处捕获 integration bug |
| Preprocessing | “model 之前” | 解码、颜色转换、resizing、normalising；通常是最大的 CPU 时间消耗点 |
| Postprocessing | “model 之后” | NMS、mask resize、threshold、RLE encode；在 GPU 上便宜，在 CPU 上昂贵 |
| Microbatcher | “先收集再 forward” | 在固定窗口内等待多个 request，然后运行一次 batched forward pass 的 aggregator |
| Trace ID | “Request id” | 每个 request 的标识符，会在每个 stage 记录，因此 slow request 可以端到端追踪 |
| Failure code | “命名错误” | 每类 failure 都有具体 error code，而不是泛化的 500；支持 client retry logic |
| Health check | “Readiness probe” | 一个低成本 endpoint，用于报告 service 是否可以响应；loadbalancer 依赖它 |

## 延伸阅读
- [Full Stack Deep Learning — Deploying Models](https://fullstackdeeplearning.com/course/2022/lecture-5-deployment/)                                                                                                                                                                                                                                                              
- [BentoML docs](https://docs.bentoml.com) 支持 دسته بندی, نسخه و معیار های چارچوب خدمت
- [torchserve docs](https://pytorch.org/serve/) PyTorch 官方 کتابخانه خدمت
- [NVIDIA Triton Inference Server](https://developer.nvidia.com/triton-inference-server) 支持 دسته بندی و خدمات تولید بالا مدل های متعدد
