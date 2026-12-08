# بخش بندی نمونه  ماسک R-CNN

> به رادرس سریعتر R-CNN اضافه شده به یک شاخه ماسک کوچک، به بخش بندی نمونه ها رسید.

**Type:** Build + Learn
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 06 (YOLO), Phase 4 Lesson 07 (U-Net)
**Time:** ~75 minutes

## هدف یادگیری
- 端到端追踪 ماسک R-CNN 架构:پیچبون、FPN、RPN、RoIAlign、گوشی
- از صفر به طور کامل RoIAlign را به کار ببرید،并 توضیح دهید چرا RoIPool دیگر مورد استفاده قرار نمی گیرد
- استفاده از مشعل دید`maskrcnn_resnet50_fpn_v2`مدل پیش آموزش 生成 تولید کیفیت ماسک نمونه،并正确读取它的输出格式
- 通过 جایگزینی جعبه و سر ماسک،并保持 ستون فقرات 结, در مجموعه داده های کوچک خود تعریف شده

## 问题
بخش بندی سیمانیکی برای هر کلاس  یک ماسک را می دهد. بخش بندی نمونه برای هر شی یک ماسک را می دهد، حتی اگر دو شی تعلق داشته باشد به یک کلاس. اعداد و ارقام، تعداد افراد، ردیابی، و همچنین اندازه گیری اشیاء.

ماسک R-CNN (He et al., 2017) 通过把实例分割重新表述为检测-plus-a-mask来解决这个问题―― این طراحی بسیار ساده است، تا به پنج سال بعد، تقریبا هر نمونه تقسیم بندی مقاله ای از ماسک R-CNN است، و پیاده سازی مشعل دید تا به امروز هنوز هم یک انتخاب متذکر در تولید مجموعه داده های کوچک است.

مشکل در طراحی این است که چگونه از یک جعبه پیشنهاد در میان یک منطقه خاص اندازه گیری شده را برش دهیم، در حالی که نقطه ی گوشه ی جعبه با مرز های پیکسل ها با هم مطابقت ندارد؟ این مرحله اشتباه است، در هر جا از دست دادن نقطه ی صفر می شود.

## 概念
### معماری

```mermaid
flowchart LR
    IMG["Input"] --> BB["ResNet<br/>backbone"]
    BB --> FPN["Feature<br/>Pyramid Network"]
    FPN --> RPN["Region<br/>Proposal<br/>Network"]
    FPN --> RA["RoIAlign"]
    RPN -->|"top-K proposals"| RA
    RA --> BH["Box head<br/>(class + refine)"]
    RA --> MH["Mask head<br/>(14x14 conv)"]
    BH --> NMS["NMS"]
    MH --> NMS
    NMS --> OUT["boxes +<br/>classes + masks"]

    style BB fill:#dbeafe,stroke:#2563eb
    style FPN fill:#fef3c7,stroke:#d97706
    style RPN fill:#fecaca,stroke:#dc2626
    style OUT fill:#dcfce7,stroke:#16a34a
```

باید پنج بخش رو درک کنم:

1. **Backbone** در ImageNet 上 آموزش ResNet-50 یا ResNet-101── تولید مرحله 为 4、8、16、32 ویژگی نقشه های سطح ٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
2. **FPN (Feature Pyramid Network)** اتصال های بالا و پایین + جانبی، اجازه دهید هر سطح دارای ویژگی های C کانال های است.
3. **RPN (Region Proposal Network)** یک سر مخزن کوچک، در هر موقعیت لنگر 上预测 آیا اینجا یک شی وجود دارد؟以及我该如何精细盒?──每张图像产生约1000 پیشنهادات──
4. **RoIAlign** از سطح FPN هرچیز بالا از جعبه هرچیز بالا 中采样固定大小(مثلا 7x7) ویژگی پیچها── استفاده از نمونه گیری بیلینر،不做量化──
5. **Heads** 两层 box head,用于精细盒并选择类;再加一个小型 conv head,为每一个提案 输出一个 `28x28`ماسک دوگانه

### چرا RoIAlign نه RoIPool

اولین R-CNN سریع با استفاده از RoIPool، آن را به یک جعبه پیشنهاد تقسیم می کند، در هر سلول بیشترین ویژگی را می گیرد، و تمام محور را به کل عدد می گرداند. این گردآوری می تواند نقشه ویژگی را با هماهنگی پیکسل ورودی انجام دهد.

```
RoIPool:
  box (34.7, 51.3, 98.2, 142.9)
  round -> (34, 51, 98, 142)
  split grid -> round each cell boundary
  misalignment accumulates at every step

RoIAlign:
  box (34.7, 51.3, 98.2, 142.9)
  sample at exact float coordinates using bilinear interpolation
  no rounding anywhere
```

RoIAlign 能在 COCO 上免费提升 3-4 个点的 ماسک AP──现在每个重视位置检测器都会使用它,包括YOLOv7 Seg、RT-DETR、Mask2Former──

### RPN در یک پاراگراف

در هر موقعیت نقشه ویژگی، جعبه های لنگر K 个不同尺寸和形状的放置. برای هر لنگر 预测一个对象性分数,以及一个回归抵消,用来将 لنگر تبدیل به بیشتر贴合对象的盒. با توجه به امتیاز نگه داشتن حدود 1000 جعبه, در IoU 0.7 下应用 NMS, سپس نگه داشتن جعبه های زیر را به سر. RPN با استفاده از خود را کوچک از دست دادن 训练, ساختار آن با YOLO از دست دادن درسی 6 مشابه, فقط دو کلاس است.

### سر ماسک

برای هر پیشنهاد، ماسک سر یک FCN بسیار کوچک است: چهار کنو 3x3`28x28`قرار گیری 下生成 `num_classes`个输出 道―― فقط با کلاس پیش بینی شده به کانال های مربوطه نگاه می دارد؛ دیگر کانال ها 会被忽视──

با استفاده از نمونه ماسک 28x28 به پیشنهاد اندازه پیکسل اولیه، به صورت دوگانه استفاده کنید.

### خسارت ها

ماسک آر-سي ان ان 5 دسته از خسارت ها رو داره

```math
L = L_{\text{rpn\_cls}} + L_{\text{rpn\_box}} + L_{\text{box\_cls}} + L_{\text{box\_reg}} + L_{\text{mask}}
```

- `L_rpn_cls`،`L_rpn_box` موضوعیت پیشنهادات RPN + جعبه بازگشت
- `L_box_cls` طبقه بندی کننده اصلی 上针对 (C+1) کلاس ها (含背景)
- `L_box_reg` تصفیه جعبه سر بالا L1 
- `L_mask` 28×28 ماسک خروجی 上 上的 فی پیکسل دوگانه عبور انتروپی

هر ضرر دارای وزن متضمن خود است؛ اجرای مشعل بینی آنها را به عنوان استدلال سازنده نشان می دهد.

### فرمت تولید

`torchvision.models.detection.maskrcnn_resnet50_fpn_v2`返回一个字符列表,每张图像对应一个字符:

```
{
    "boxes":  (N, 4) in (x1, y1, x2, y2) pixel coordinates,
    "labels": (N,) class IDs, 0 = background so indices are 1-based,
    "scores": (N,) confidence scores,
    "masks":  (N, 1, H, W) float masks in [0, 1] — threshold at 0.5 for binary,
}
```

ماسک 已是全像分辨率──28×28 سر خروجی 已在内部完成upsample──


```figure
cv3-roialign-sampling
```

## ساختش
### 步骤 1: از نو راه اندازی

این بخش از ماسک R-CNN، با استفاده از کد درک شده از استفاده از متن ساده تر توضیح داده شده است.

```python
import torch
import torch.nn.functional as F

def roi_align_single(feature, box, output_size=7, spatial_scale=1 / 16.0):
    """
    feature: (C, H, W) single-image feature map
    box: (x1, y1, x2, y2) in original image pixel coordinates
    output_size: side of the output grid (7 for box head, 14 for mask head)
    spatial_scale: reciprocal of the feature map stride
    """
    C, H, W = feature.shape
    x1, y1, x2, y2 = [c * spatial_scale - 0.5 for c in box]
    bin_w = (x2 - x1) / output_size
    bin_h = (y2 - y1) / output_size

    grid_y = torch.linspace(y1 + bin_h / 2, y2 - bin_h / 2, output_size)
    grid_x = torch.linspace(x1 + bin_w / 2, x2 - bin_w / 2, output_size)
    yy, xx = torch.meshgrid(grid_y, grid_x, indexing="ij")

    gx = 2 * (xx + 0.5) / W - 1
    gy = 2 * (yy + 0.5) / H - 1
    grid = torch.stack([gx, gy], dim=-1).unsqueeze(0)
    sampled = F.grid_sample(feature.unsqueeze(0), grid, mode="bilinear",
                            align_corners=False)
    return sampled.squeeze(0)
```

هر عدد از موقعیت نمونه دو خطی است. هیچ گرد و غبار و کمیت و گرادیانتی از دست داده نمی شود.

### 步骤 2: با RoIAlign torchvision مقایسه کنید

```python
from torchvision.ops import roi_align

feature = torch.randn(1, 16, 50, 50)
boxes = torch.tensor([[0, 10, 20, 100, 90]], dtype=torch.float32)  # (batch_idx, x1, y1, x2, y2)

ours = roi_align_single(feature[0], boxes[0, 1:].tolist(), output_size=7, spatial_scale=1/4)
theirs = roi_align(feature, boxes, output_size=(7, 7), spatial_scale=1/4, sampling_ratio=1, aligned=True)[0]

print(f"shape ours:   {tuple(ours.shape)}")
print(f"shape theirs: {tuple(theirs.shape)}")
print(f"max|diff|:    {(ours - theirs).abs().max().item():.3e}")
```

در`sampling_ratio=1`و`aligned=True`时,两者能在 `1e-5`...به هم مطابقت داره

### 步骤 3: بارگذاری ماسک R-CNN پیش از آموزش

```python
import torch
from torchvision.models.detection import maskrcnn_resnet50_fpn_v2, MaskRCNN_ResNet50_FPN_V2_Weights

model = maskrcnn_resnet50_fpn_v2(weights=MaskRCNN_ResNet50_FPN_V2_Weights.DEFAULT)
model.eval()
print(f"params: {sum(p.numel() for p in model.parameters()):,}")
print(f"classes (including background): {len(model.roi_heads.box_predictor.cls_score.out_features * [0])}")
```

46M پارامتر،91 کلاس ((COCO) 』.

### مرحله 4: نتیجه گیری را اجرا کنید

```python
with torch.no_grad():
    x = torch.randn(3, 400, 600)
    predictions = model([x])
p = predictions[0]
print(f"boxes:  {tuple(p['boxes'].shape)}")
print(f"labels: {tuple(p['labels'].shape)}")
print(f"scores: {tuple(p['scores'].shape)}")
print(f"masks:  {tuple(p['masks'].shape)}")
```

شکل تنسور ماسک ها`(N, 1, H, W)`△ 0.5 برای هر شی  دریافت ماسک دوگانه:

```python
binary_masks = (p['masks'] > 0.5).squeeze(1)  # (N, H, W) boolean
```

### 步骤 5: سر ها را برای شمارش کلاس سفارشی عوض کنید

常见的细调配方:复用脊椎、FPN 和 RPN;替换两个分类器头──

```python
from torchvision.models.detection.faster_rcnn import FastRCNNPredictor
from torchvision.models.detection.mask_rcnn import MaskRCNNPredictor

def build_custom_maskrcnn(num_classes):
    model = maskrcnn_resnet50_fpn_v2(weights=MaskRCNN_ResNet50_FPN_V2_Weights.DEFAULT)
    in_features = model.roi_heads.box_predictor.cls_score.in_features
    model.roi_heads.box_predictor = FastRCNNPredictor(in_features, num_classes)
    in_features_mask = model.roi_heads.mask_predictor.conv5_mask.in_channels
    hidden_layer = 256
    model.roi_heads.mask_predictor = MaskRCNNPredictor(in_features_mask, hidden_layer, num_classes)
    return model

custom = build_custom_maskrcnn(num_classes=5)
print(f"custom cls_score.out_features: {custom.roi_heads.box_predictor.cls_score.out_features}")
```

`num_classes`必須包含背景类, بنابراین یک دارای 4 کلاس اشیاء  باید استفاده شود `num_classes=5`

### مرحله 6: چیزی که به آموزش نیاز ندارد را منجمد کنید

در مجموعه داده های کوچک،结脊椎和FPN── فقط اجازه دهید RPN اعتراض + بازگشت و همچنین دو سر یادگیری──

```python
def freeze_backbone_and_fpn(model):
    # torchvision Mask R-CNN packs the FPN inside `model.backbone` (as
    # `model.backbone.fpn`), so iterating `model.backbone.parameters()` covers
    # both the ResNet feature layers and the FPN lateral/output convs.
    for p in model.backbone.parameters():
        p.requires_grad = False
    return model

custom = freeze_backbone_and_fpn(custom)
trainable = sum(p.numel() for p in custom.parameters() if p.requires_grad)
print(f"trainable after freeze: {trainable:,}")
```

در 500 تصویر داده ها، این تفاوت بین دریافت و بیش از حد مناسب است.

## استفاده کن
در حال حاضر، این برنامه در حال انجام است. در حال حاضر، این برنامه در حال انجام است.

```python
def train_step(model, images, targets, optimizer):
    model.train()
    loss_dict = model(images, targets)
    losses = sum(loss for loss in loss_dict.values())
    optimizer.zero_grad()
    losses.backward()
    optimizer.step()
    return {k: v.item() for k, v in loss_dict.items()}
```

`targets`لیست باید شامل هر تصویر در مقابل نوشته باشد، از جمله`boxes``labels`و`masks`(به عنوان`(num_instances, H, W)`مدل در آموزش ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ بازگشت ۵ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒ خسارات ⇒`model.training`تصمیم گیری کن

`pycocotools`شما به دو عدد نیاز دارید تا بتولایی را در سر جعبه یا سر ماسک قضاوت کنید.

## تحویلش بده
本课会产出:

- `outputs/prompt-instance-vs-semantic-router.md` یک پرامپ، خواهد پرسیده سه سوال،并 انتخاب نمونه در مقابل معنوی در مقابل پانوپتیک، و همچنین دقیق شروع مدل.
- `outputs/skill-mask-rcnn-head-swapper.md`يه مهارت تازه اي`num_classes`, برای مدل تشخیص مشعل ارادی 生成 برای تغییر سر

## تمرین
1. **(Easy)**در 100 جعبه تصادفی بالا استفاده کنید`torchvision.ops.roi_align`验证你的RoIAlign──报告最大绝对差值──同时运行RoIPool(پیش از سال 2017 رفتار) ،并显示它在附近边界的盒上会偏离约1-2个特征图像──
2. **(Medium)**در یک مجموعه داده های سفارشی 50 تصویر ((هر دو کلاس: بالون ها، ماهی ها، سوراخ ها، لوگو)`maskrcnn_resnet50_fpn_v2`结脊椎, آموزش 20 دوره, گزارش ماسک AP@0.5
3. **(Hard)**برای مقایسه ماسک R-CNN، سر ماسک را به عنوان 56x56 و نه نسخه 28x28 جایگزین کنید.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Mask R-CNN | “Detection plus masks” | Faster R-CNN + 一个小型 FCN head，为每个 proposal 的每个 class 预测一个 28x28 mask |
| FPN | “Feature pyramid” | top-down + lateral connections，让每个 stride level 都有 C channels 的语义丰富 features |
| RPN | “Region proposer” | 一个小型 conv head，每张图像生成约 1000 个 object/no-object proposals |
| RoIAlign | “No-rounding crop” | 从任意 float-coordinate box 中以 bilinear 方式采样固定大小的 feature grid |
| RoIPool | “Pre-2017 crop” | 与 RoIAlign 用途相同，但会 round box coordinates；已经过时 |
| Mask AP | “Instance mAP” | 使用 mask IoU 而不是 box IoU 计算的 average precision；COCO instance segmentation metric |
| Binary mask head | “Per-class mask” | 为每个 proposal 的每个 class 预测一个 binary mask；只保留 predicted class 的 channel |
| Background class | “Class 0” | 兜底的 “no object” class；真实 classes 的 indices 从 1 开始 |

## 延伸阅读
- [Mask R-CNN (He et al., 2017)](https://arxiv.org/abs/1703.06870) 论文; درباره RoIAlign 的第3节是关键阅读
- [FPN: Feature Pyramid Networks (Lin et al., 2017)](https://arxiv.org/abs/1612.03144) FPN 论文; هر آشکارساز مدرن شهر می شود از آن استفاده
- [torchvision Mask R-CNN tutorial](https://pytorch.org/tutorials/intermediate/torchvision_tutorial.html) چکمه تنظیم دقیق
- [Detectron2 model zoo](https://github.com/facebookresearch/detectron2/blob/main/MODEL_ZOO.md) پیاده سازی های تولید، ارائه تقریبا تمام تشخیص و تقسیم بندی  تغییرات وزنه های آموزش دیده
