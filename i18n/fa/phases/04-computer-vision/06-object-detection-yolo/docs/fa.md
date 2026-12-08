# 目标检测  از صفر تحقق یولو

> تشخیص این است طبقه بندی + بازگشت، در هر مکان نقشه ویژگی اجرا، سپس با استفاده از سرکوب غیر حداکثر 清理结果。

**类型：**ساخت و ساز
**语言：**پیتون
**前置要求：**مرحله 4 درس 03 (CNNs) ، مرحله 4 درس 04 (صنفی تصویر) ، مرحله 4 درس 05 (تعلیم انتقال)
**时间：**حدود 75 دقیقه

## هدف یادگیری

- توضیح شبکه و لنگر طراحی چگونه تشخیص را به پیش بینی کثافت تبدیل کنیم
- 计算 box  بین تقاطع اتحادیه،并从零实现 سرکوب غیر حداکثر
- در نخاع پیش از آموزش ساخت یک حداقل YOLO 风格 سر، شامل طبقه بندی √ شی و بازپسین جعبه از دست دادن
- 读懂一行检测测测量(精度@0.5, یادآوری, mAP@0.5, mAP@0.5:0.95),并判断下一步应该调整哪个按

## 问题

طبقه بندی 会说 این张图是一个狗──检测会说在像素 (112, 40, 280, 210) 处有一个狗,在 (400, 180, 560, 310) 处有一个猫,画面中没有其他东西──这个结构性变化预测数量可变的带标签盒,而不是每张图一个标签是每个自动驾驶系统,每个监控产品,每个文档布局解析器和每个工厂视觉产线的依赖能力.

تشخیص نیز جایی است که در بینشی تمام فرآیندها در یک زمان ظاهر می شوند. شما می خواهید جعبه را درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست

YOLO(You Only Look Once, Redmon et al. 2016) یک طرح است که از طریق conv net یک بار به جلو عبور می کند 让所有这些实时运行起来; 同样结构决策至今仍然是现代探测器 ((YOLOv8, YOLOv9, YOLO-NAS, RT-DETR)

## 概念

### تشخیص  به عنوان پیش بینی کثافت

طبقه بندی کننده هر张图输出 C 个数字――YOLO 风格探测器 每张图输出 `(S x S x (5 + C))`个数字,其中 S است اندازه شبکه فضایی.

```mermaid
flowchart LR
    IMG["Input 416x416 RGB"] --> BB["Backbone<br/>(ResNet, DarkNet, ...)"]
    BB --> FM["Feature map<br/>(C_feat, 13, 13)"]
    FM --> HEAD["Detection head<br/>(1x1 convs)"]
    HEAD --> OUT["Output tensor<br/>(13, 13, B * (5 + C))"]
    OUT --> DEC["Decode<br/>(grid + sigmoid + exp)"]
    DEC --> NMS["Non-max suppression"]
    NMS --> RESULT["Final boxes"]

    style IMG fill:#dbeafe,stroke:#2563eb
    style HEAD fill:#fef3c7,stroke:#d97706
    style NMS fill:#fecaca,stroke:#dc2626
    style RESULT fill:#dcfce7,stroke:#16a34a
```

هر یک`S * S`سلول شبکه 会预测 `B`个盒──对每个盒:

- 4 个数字描述几何信息:`tx, ty, tw, th`
- 1 个数字是对象性分数: آیا یک شی در مرکز این سلول قرار دارد؟
- C 个数字是类概率――

کل تعداد هر سلول:`B * (5 + C)`❖ برای VOC، اگر`S=13, B=2, C=20`، این هر سلول 50 عدد است

### چرا شبکه ها و لنگرها لازم هست؟

朴素逆转会为每一个对象 预测绝对坐标形式的 `(x, y, w, h)`◊ این برای شبکه conv دشوار است، زیرا تصویر平移 نباید همه پیش بینی ها را به طور平移 یکسان انجام دهد ◊ هر شی در فضا تعیین شده است ◊ شبکه از طریق تقسیم هر جعبه حقیقت اصلی به سلول های شبکه ای که در مرکز آن قرار دارند تا این مشکل را حل کنند. تنها آن سلول مسئول این شی است ◊

لنگرها  حل مسئله دوم٬3x3 conv  بسیار دشوار از سلول ویژگی های 16 پیکسل میدان گیرنده در داخل بازپسین خارج از یک جعبه 500 پیکسل گسترده٬ به همین دلیل، ما در هر سلول  پیش تعریف `B`个先验盒形( ancors),并从每个 ancor 预测小的 delta──模型学习选择正确的 ancor 并微调它,而不是从零回归──

```
Anchor box priors (example for 416x416 input):

  small:   (30,  60)
  medium:  (75,  170)
  large:   (200, 380)

At each grid cell, every anchor emits (tx, ty, tw, th, obj, c_1, ..., c_C).
```

آشکارساز مدرن معمولا از FPN استفاده می کند، در رزولوشن های مختلف 上 با استفاده از مجموعه های مختلف لنگر浅层高分辨率 نقشه ها 上放小 anchors,深层低分辨率 نقشه ها 上放大

### 解码 پیش بینی ها

اصیل`tx, ty, tw, th`آنها همنوشتهای جعبه نیستند؛ آنها اهداف بازپسین هستند که باید در نقشه برداری قبل از تغییر انجام شود:

```math
\begin{aligned}
\text{中心 } x &= (\sigma(t_x) + \text{cell}_x) \cdot \text{stride} \\
\text{中心 } y &= (\sigma(t_y) + \text{cell}_y) \cdot \text{stride} \\
\text{宽度} &= \text{anchor}_w \cdot \exp(t_w) \\
\text{高度} &= \text{anchor}_h \cdot \exp(t_h)
\end{aligned}
```

`sigmoid`تمرکز را در سلول محدود کنید`exp`让宽可以从 ancor自由缩小而不会发生符号翻转.`stride`قرار دادن هماهنگی شبکه 缩放回像素── این کدگذاری 步骤 از v2 تا کنون در هر نسخه ی YOLO  همه یکسان است──

### اینو

تشخیص در میان اندازه گیری دو جعبه متریک عمومی مشابهی:

```math
\mathrm{IoU}(A, B) = \frac{\mathop{\mathrm{area}}(A \cap B)}{\mathop{\mathrm{area}}(A \cup B)}
```

$\mathrm{IoU} = 1$کاملاً یکسان است$\mathrm{IoU} = 0$نشان دادن هیچ تعدد ندارد: پیش بینی و جعبه حقیقت اصلی$\mathrm{IoU} \ge 0.5$)― دو پیش بینی بین دو پیش بینی NMS استفاده می شود برای وزن

### سرکوب غیر حداکثر

در لنگر های همسایه بالا شبکه conv آموزش معمولا برای یک شی مشابه  پیش بینی تعدد جعبه٬ NMS حفظ اعتماد به نفس بالاترین پیش بینی، و حذف هر پیش بینی دیگر IoU بالاتر از  ارزش٬

```
NMS(boxes, scores, iou_threshold):
    sort boxes by score descending
    keep = []
    while boxes not empty:
        pick the top-scoring box, add to keep
        remove every box with IoU > iou_threshold to the picked box
    return keep
```

典型值: کشف اشیاء 中为 0.45──近期探测器 会用 `soft-NMS``DIoU-NMS`替代标准NMS، یا مستقیما یادگیری سرکوب (RT-DETR) ، اما هدف ساختاری یکسان است.

### خسارت

خسارت یولو هم سه تا خسارت وزن دارد

```math
\begin{aligned}
L = {} & \lambda_{\text{coord}} \cdot L_{\text{box}}(\text{pred}, \text{target}, \text{where obj}=1) \\
+ {} & \lambda_{\text{obj}} \cdot L_{\text{obj}}(\text{pred}, 1, \text{where obj}=1) \\
+ {} & \lambda_{\text{noobj}} \cdot L_{\text{obj}}(\text{pred}, 0, \text{where obj}=0) \\
+ {} & \lambda_{\text{cls}} \cdot L_{\text{cls}}(\text{pred}, \text{target}, \text{where obj}=1)
\end{aligned}
```

只有包含对象的细胞 才会贡献 box-regression 和分类损失──不含对象的细胞 只贡献对象性损失──教模型保持沉默`lambda_noobj`معمولاً کمتر از 0.5 است، زیرا اکثر سلول ها خالی هستند، در غیر این صورت باعث می شوند کل تلفات شود.

现代变体会把 MSE box loss 换成 CIoU / DIoU(直接优化 IoU), با استفاده از از دست دادن فوکال 处理类失衡,并用质量焦失平衡对象性──三组件结构保持不变──

### متریک های تشخیص

دقت نمی تواند مستقیما به تشخیص منتقل شود.

- **Precision@IoU=0.5** در پیش بینی های مثبت، مقدار زیادی از واقعیت ها درست است.
- **Recall@IoU=0.5**در میان اشیاء واقعی، ما تا حالا چند تا چیز پیدا کرده ایم
- **AP@0.5**                                                                                                                                                                                                                                                              
- **mAP@0.5:0.95** در حد 0.5, 0.55, ..., 0.95                                                                                                                                                                                                                                                          

چهار باید گزارش شود. اگر یک آشکارساز در mAP@0.5 بالا بسیار قوی باشد، اما در mAP@0.5:0.95 بالا بسیار ضعیف باشد، مشخصه ی定位大致正确但不够紧؛ با استفاده از یک بازخورد باکس بهتر کاهش یابد.


```figure
object-detection-nms
```

## ساختش

### مرحله 1:

整节课的核心工具──作用于两个 `(x1, y1, x2, y2)`格式的盒阵列──

```python
import numpy as np

def box_iou(boxes_a, boxes_b):
    ax1, ay1, ax2, ay2 = boxes_a[:, 0], boxes_a[:, 1], boxes_a[:, 2], boxes_a[:, 3]
    bx1, by1, bx2, by2 = boxes_b[:, 0], boxes_b[:, 1], boxes_b[:, 2], boxes_b[:, 3]

    inter_x1 = np.maximum(ax1[:, None], bx1[None, :])
    inter_y1 = np.maximum(ay1[:, None], by1[None, :])
    inter_x2 = np.minimum(ax2[:, None], bx2[None, :])
    inter_y2 = np.minimum(ay2[:, None], by2[None, :])

    inter_w = np.clip(inter_x2 - inter_x1, 0, None)
    inter_h = np.clip(inter_y2 - inter_y1, 0, None)
    inter = inter_w * inter_h

    area_a = (ax2 - ax1) * (ay2 - ay1)
    area_b = (bx2 - bx1) * (by2 - by1)
    union = area_a[:, None] + area_b[None, :] - inter
    return inter / np.clip(union, 1e-8, None)
```

برگردم بيرون`(N_a, N_b)`از دوگانه IoU ماتریکس٬ باید با یک جعبه واقعی اصلی مقایسه کنید، یک سری از آنها را به شکل کامل کنید`(1, 4)`

### 步骤 2: سرکوب غیر حداکثر

```python
def nms(boxes, scores, iou_threshold=0.45):
    order = np.argsort(-scores)
    keep = []
    while len(order) > 0:
        i = order[0]
        keep.append(i)
        if len(order) == 1:
            break
        rest = order[1:]
        ious = box_iou(boxes[[i]], boxes[rest])[0]
        order = rest[ious <= iou_threshold]
    return np.array(keep, dtype=np.int64)
```

确定性实现,排序带来 `O(N log N)`پیچیدگی و همگی در یک ورودی مشابه`torchvision.ops.nms`رفتارهاي

### 步骤 3: کدگذاری و رمزگذاری جعبه

در هماهنگی پیکسل و شبکه  ریگریسیون واقعی `(tx, ty, tw, th)`اهداف 之间转换――

```python
def encode(box_xyxy, cell_x, cell_y, stride, anchor_wh):
    x1, y1, x2, y2 = box_xyxy
    cx = 0.5 * (x1 + x2)
    cy = 0.5 * (y1 + y2)
    w = x2 - x1
    h = y2 - y1
    off_x = np.clip(cx / stride - cell_x, 1e-6, 1 - 1e-6)
    off_y = np.clip(cy / stride - cell_y, 1e-6, 1 - 1e-6)
    tx = np.log(off_x / (1 - off_x))
    ty = np.log(off_y / (1 - off_y))
    tw = np.log(w / anchor_wh[0] + 1e-8)
    th = np.log(h / anchor_wh[1] + 1e-8)
    return np.array([tx, ty, tw, th])


def decode(tx_ty_tw_th, cell_x, cell_y, stride, anchor_wh):
    tx, ty, tw, th = tx_ty_tw_th
    cx = (sigmoid(tx) + cell_x) * stride
    cy = (sigmoid(ty) + cell_y) * stride
    w = anchor_wh[0] * np.exp(tw)
    h = anchor_wh[1] * np.exp(th)
    return np.array([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2])


def sigmoid(x):
    return 1.0 / (1.0 + np.exp(-x))
```

测试:کوید یک مرکز سخت در داخل سلول قرار دارد، دوباره کدگذاری کنید، شما باید بتوانید در محدوده خطا نقطه ای، جعبه اصلی را بدست آورید.`encode`"把中心 offset 存为 logit" یعنی "`decode`中 `sigmoid`برعکس کلیپ نگه داشتن لۆژیت محدود است مرکز درست در کنار سلول`1e-6`个细胞――下面的 `assign_targets` ذخیره سازی مشابه logits، بنابراین سر در `decode`...تدريب در فضاي مطلوب

### مرحله 4: يک کمترین سر یولو

نقشه ي خاصيت بالا يک مخزن 1x1، شکل جديد`(B, S, S, num_anchors, 5 + C)`

```python
import torch
import torch.nn as nn

class YOLOHead(nn.Module):
    def __init__(self, in_c, num_anchors, num_classes):
        super().__init__()
        self.num_anchors = num_anchors
        self.num_classes = num_classes
        self.conv = nn.Conv2d(in_c, num_anchors * (5 + num_classes), kernel_size=1)

    def forward(self, x):
        n, _, h, w = x.shape
        y = self.conv(x)
        y = y.view(n, self.num_anchors, 5 + self.num_classes, h, w)
        y = y.permute(0, 3, 4, 1, 2).contiguous()
        return y
```

شکل:`(N, H, W, num_anchors, 5 + C)`✿ آخرین اندازه ذخیره`[tx, ty, tw, th, obj, cls_0, ..., cls_{C-1}]`

### 步骤 5:مهمیت اصلی حقیقت

براي هر جعبه ي حقيقتي که هست، تصميم بگير`(cell, anchor)`مسئولش هست

```python
def assign_targets(boxes_xyxy, classes, anchors, stride, grid_size, num_classes):
    num_anchors = len(anchors)
    target = np.zeros((grid_size, grid_size, num_anchors, 5 + num_classes), dtype=np.float32)
    has_obj = np.zeros((grid_size, grid_size, num_anchors), dtype=bool)

    for box, cls in zip(boxes_xyxy, classes):
        x1, y1, x2, y2 = box
        cx, cy = 0.5 * (x1 + x2), 0.5 * (y1 + y2)
        gx, gy = int(cx / stride), int(cy / stride)
        bw, bh = x2 - x1, y2 - y1

        ious = np.array([
            (min(bw, aw) * min(bh, ah)) / (bw * bh + aw * ah - min(bw, aw) * min(bh, ah))
            for aw, ah in anchors
        ])
        best = int(np.argmax(ious))
        aw, ah = anchors[best]

        off_x = np.clip(cx / stride - gx, 1e-6, 1 - 1e-6)
        off_y = np.clip(cy / stride - gy, 1e-6, 1 - 1e-6)
        target[gy, gx, best, 0] = np.log(off_x / (1 - off_x))
        target[gy, gx, best, 1] = np.log(off_y / (1 - off_y))
        target[gy, gx, best, 2] = np.log(bw / aw + 1e-8)
        target[gy, gx, best, 3] = np.log(bh / ah + 1e-8)
        target[gy, gx, best, 4] = 1.0
        target[gy, gx, best, 5 + cls] = 1.0
        has_obj[gy, gx, best] = True
    return target, has_obj
```

انتخاب لنگر ها با حقیقت اصلی است  دارای بهترین شکل IoU این یک پروکسی ارزان قیمت است، مطابق با YOLOv2/v3 است.

### مرحله 6: سه خسارت

```python
def yolo_loss(pred, target, has_obj, lambda_coord=5.0, lambda_obj=1.0, lambda_noobj=0.5, lambda_cls=1.0):
    has_obj_t = torch.from_numpy(has_obj).bool()
    target_t = torch.from_numpy(target).float()

    # box-regression loss: only on cells with objects
    box_pred = pred[..., :4][has_obj_t]
    box_true = target_t[..., :4][has_obj_t]
    loss_box = torch.nn.functional.mse_loss(box_pred, box_true, reduction="sum")

    # objectness loss
    obj_pred = pred[..., 4]
    obj_true = target_t[..., 4]
    loss_obj_pos = torch.nn.functional.binary_cross_entropy_with_logits(
        obj_pred[has_obj_t], obj_true[has_obj_t], reduction="sum")
    loss_obj_neg = torch.nn.functional.binary_cross_entropy_with_logits(
        obj_pred[~has_obj_t], obj_true[~has_obj_t], reduction="sum")

    # classification loss on cells with objects
    cls_pred = pred[..., 5:][has_obj_t]
    cls_true = target_t[..., 5:][has_obj_t]
    loss_cls = torch.nn.functional.binary_cross_entropy_with_logits(
        cls_pred, cls_true, reduction="sum")

    total = (lambda_coord * loss_box
             + lambda_obj * loss_obj_pos
             + lambda_noobj * loss_obj_neg
             + lambda_cls * loss_cls)
    return total, {"box": loss_box.item(), "obj_pos": loss_obj_pos.item(),
                   "obj_neg": loss_obj_neg.item(), "cls": loss_cls.item()}
```

چهار وزن از دست دادن، هر آموزش یولو، باید سخت کد، باید پاک کننده باشد.`lambda_coord=5, lambda_noobj=0.5`برای ورق اولی YOLOv1 و تا به امروز هنوز هم ارزش مرموز منطقی است.

### 步骤 7: خط لوله های انفراسونیک

کد اصلی اصلی خروجی، استفاده از sigmoid/exp، بر اساس حد عبارتی 过، سپس اجرای NMS。

```python
def postprocess(pred_tensor, anchors, stride, img_size, conf_threshold=0.25, iou_threshold=0.45):
    pred = pred_tensor.detach().cpu().numpy()
    grid_h, grid_w = pred.shape[1], pred.shape[2]
    num_anchors = len(anchors)

    boxes, scores, classes = [], [], []
    for gy in range(grid_h):
        for gx in range(grid_w):
            for a in range(num_anchors):
                tx, ty, tw, th, obj, *cls = pred[0, gy, gx, a]
                score = sigmoid(obj) * sigmoid(np.array(cls)).max()
                if score < conf_threshold:
                    continue
                cls_idx = int(np.argmax(cls))
                cx = (sigmoid(tx) + gx) * stride
                cy = (sigmoid(ty) + gy) * stride
                w = anchors[a][0] * np.exp(tw)
                h = anchors[a][1] * np.exp(th)
                boxes.append([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2])
                scores.append(float(score))
                classes.append(cls_idx)

    if not boxes:
        return np.zeros((0, 4)), np.zeros((0,)), np.zeros((0,), dtype=int)
    boxes = np.array(boxes)
    scores = np.array(scores)
    classes = np.array(classes)
    keep = nms(boxes, scores, iou_threshold)
    return boxes[keep], scores[keep], classes[keep]
```

این کامل است.

## استفاده کن

`torchvision.models.detection`提供 شده است که دارای یک مفهوم ساختاری است.

```python
import torch
from torchvision.models.detection import fasterrcnn_resnet50_fpn_v2

model = fasterrcnn_resnet50_fpn_v2(weights="DEFAULT")
model.eval()
with torch.no_grad():
    predictions = model([torch.randn(3, 400, 600)])
print(predictions[0].keys())
print(f"boxes:  {predictions[0]['boxes'].shape}")
print(f"scores: {predictions[0]['scores'].shape}")
print(f"labels: {predictions[0]['labels'].shape}")
```

برای خط های پایپای نتیجه گیری در زمان واقعی`ultralytics`(YOLOv8/v9):`from ultralytics import YOLO; model = YOLO('yolov8n.pt'); model(img)` مدل در داخل پردازش رمزگذاری و NMS، و بازگشت به همان چیزی که شما بر روی آن ساخته شده است`boxes / scores / labels`三元组──

## تحویلش بده

本课会产出:

- `outputs/prompt-detection-metric-reader.md` یک پرسپورت، 把一行 `precision, recall, AP, mAP@0.5:0.95`转换为一个句诊断和最有用的下一个实验――
- `outputs/skill-anchor-designer.md` یک مهارت، به جعبه های واقعی اساسی داده ها، پس از`(w, h)`上运行 k-means,并返回 هر FPN سطح مجموعه لنگر و همچنین انتخاب صحیح لنگر تعداد مورد نیاز پوشش آمار

## تمرین

1. **（简单）**实现 `box_iou`، و 1000 组随机 جعبه جوانه ها بالا و با `torchvision.ops.box_iou`نسبت به                                                                                                                                                                                                                                                              `1e-6`
2. **（中等）**.`yolo_loss`移植为使用 `CIoU`در یک مجموعه داده های مصنوعی 100 تصویر 上展示: در همان دوره 数下,CIoU نسبت به MSE 收到更好最终 mAP@0.5:0.95。
3. **（困难）**实现 نتیجه گیری چند مقیاس: با سه وضوح به یک مدل وارد تصویر، با پیش بینی های جعبه همراه، و در آخر یک بار NMS اجرا شود.

## 关键术语

| Term | 人们怎么说 | 它实际是什么意思 |
|------|----------------|----------------------|
| Anchor | “Box prior” | 每个 grid cell 上的预定义 box shape，network 从中预测 deltas，而不是预测绝对坐标 |
| IoU | “Overlap” | 两个 box 的 Intersection-over-union；detection 中通用的相似度度量 |
| NMS | “Deduplicate” | 贪心算法，保留最高分 predictions，并移除高于阈值的重叠 predictions |
| Objectness | “Is there something here” | 每个 anchor、每个 cell 的 scalar，用于预测是否有 object 的中心落在该 cell 中 |
| Grid stride | “Downsample factor” | 每个 grid cell 对应的 pixels 数；416-px input 配 13-grid head 时 stride 为 32 |
| mAP | “Mean average precision” | precision-recall curve 下方面积的平均值，对 classes 求平均，并且（对 COCO）也对 IoU thresholds 求平均 |
| AP@0.5 | “PASCAL VOC AP” | IoU threshold 0.5 下的 average precision；该 metric 的宽松版本 |
| mAP@0.5:0.95 | “COCO AP” | 在 IoU thresholds 0.5..0.95、步长 0.05 上求平均；严格版本，也是当前社区标准 |

## 延伸阅读

- [YOLOv1: You Only Look Once (Redmon et al., 2016)](https://arxiv.org/abs/1506.02640)  کاغذ پایه گذاری؛ هر یک از این یولو ها به سمت اصلاحات ساختاری است
- [YOLOv3 (Redmon & Farhadi, 2018)](https://arxiv.org/abs/1804.02767) معرفی کاغذ های چند مقیاس FPN سبک سر؛ تا به امروز هنوز هم روشن ترین نمودار وجود دارد
- [Ultralytics YOLOv8 docs](https://docs.ultralytics.com) 当前生产参考; پوشش داده های مجموعه اشکال, افزایش, دستورات آموزش
- [The Illustrated Guide to Object Detection (Jonathan Hui)](https://jonathan-hui.medium.com/object-detection-series-24d03a12f904) برای کامل کشف کننده بهترین چمنچه 导览; برای درک رابطه بین DETR、RetinaNet、FCOS و YOLO بسیار ارزشمند است
