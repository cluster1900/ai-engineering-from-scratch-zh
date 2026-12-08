# ردیابی چند جسم و حافظه ویدیویی

> ردیابی است شناسایی 加 ارتباط٬检测 هر یک٬٬ بر اساس شناسه٬ شناسایی های فعلی٬ مطابقت با ردیابی های بالا٬٬

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 06 (YOLO Detection), Phase 4 Lesson 08 (Mask R-CNN), Phase 4 Lesson 24 (SAM 3)
**Time:** ~60 分钟

## هدف یادگیری

- 区分 ردیابی با ردیابی با ردیابی مبتنی بر جستجو,并说出算法家族名称(SORT, DeepSORT, ByteTrack, BoT-SORT, SAM 2 حافظه ردیابی, SAM 3.1 Object Multiplex)
- از صفر به دست آوردن IoU + وظیفه مجارستانی، برای ردیابی با تشخیص کلاسیک
- توضیح بانک حافظه SAM 2 و اینکه چرا این ارتباط با IoU بیشتر می تواند اکسلوشن را پردازش کند
- 读懂三种跟踪指标(MOTA، IDF1, HOTA) ،并为给定用例 选择最重要的一项

## 问题

ديتکتور به تو ميگه که اين چيزها در کجا هستن؟`t`در ميان هر كدام از اين قاب ها`t-1`در میانش یک کشف یک شی هست. بدون این، نمیتونی تعداد اشیا را بشماری. نمیتونی در دوران محصورتی دنبال یک توپ کنی. نمیتونی بدونی که ماشین شماره 4 در جاده 8 ثانیه ایستاده.

ردیابی برای هر محصول در ویدئو بسیار مهم است:تحلیلی ورزشی٬ نظارت٬ رانندگی مستقل٬ تحلیلی ویدئویی پزشکی٬ نظارت بر حیات وحش٬ شمارش کلمات٬ مرکزیت ها مشترک است: هر فریم آشکارگر٬ مدل حرکت٬ فلتر کلام یا مدل غنی تر)٬ مرحله ارتباطی٬ بر اساس الگوریتم مجارستانی IoU / cosine / ویژگی های آموخته شده ، و همچنین چرخه زندگی ردیابی ((ولاد، بروزرسانی، مرگ))٬

سال 2026 دو مدل جدید را به وجود آورد:**SAM 2 memory-based tracking**(用 ویژگی حافظه 替代 motion model association) و **SAM 3.1 Object Multiplex**(برای چندین مثال از مفهوم مشابه اشتراک حافظه)

## 核心概念

### ردیابی با شناسایی

```mermaid
flowchart LR
    F1["Frame t"] --> DET["Detector"] --> D1["Detections at t"]
    PREV["Tracks up to t-1"] --> PREDICT["Motion predict<br/>(Kalman)"]
    PREDICT --> PRED["Predicted tracks at t"]
    D1 --> ASSOC["Hungarian assignment<br/>(IoU / cosine / motion)"]
    PRED --> ASSOC
    ASSOC --> UPDATE["Update matched tracks"]
    ASSOC --> NEW["Birth new tracks"]
    ASSOC --> DEAD["Age unmatched tracks; delete after N"]
    UPDATE --> NEXT["Tracks at t"]
    NEW --> NEXT
    DEAD --> NEXT

    style DET fill:#dbeafe,stroke:#2563eb
    style ASSOC fill:#fef3c7,stroke:#d97706
    style NEXT fill:#dcfce7,stroke:#16a34a
```

هر ردیابی که در سال 2026 با شما روبرو میشه، همه ی این تغییرات رو داره.

- **SORT**(2016): فیلتر Kalman + IoU مجاری。简单、快速,没有外观模型。
- **DeepSORT**(2017): SORT + هر条 آهنگ یک ویژگی ظاهر مبتنی بر CNN ((ReID Embedding)
- **ByteTrack**(2021): به عنوان مرحله دوم، تشخیص های کم اعتماد را به همراهی کنید؛ نیازی به ویژگی های ظاهر نیست، اما در MOT17 بالا به نمایش می آید.
- **BoT-SORT**(2022): بایت + تعویض حرکت دوربین + ReID。
- **StrongSORT / OC-SORT** روش بعدی ByteTrack، دارای حرکت بهتر و ظاهر بهتر است

### 一段话 درک کردن فلتر Kalman

فیلتر کلمن برای هر مسیر حفظ یک حالت با همتای`(x, y, w, h, dx, dy, dw, dh)` در هر لحظه، اول با مدل سرعت ثابت استفاده می کند**predict**حالت و بعدش با تشخیص مناسب**update**◊ هنگام پیش بینی عدم اطمینان                                                                                                                                                                                                                                                            

هر ردیاب کلاسیک در مرحله پیش بینی حرکت با استفاده از فیلتر Kalman قرار دارد.

### الگوریتم مجاری

给定一个 `M x N`متیکس هزینه ها (در ردیف های x تشخیص) ، تلاش برای ایجاد هزینه های کلی ، کمترین یک در یک وظیفه. هزینه ها معمولاً`1 - IoU(track_bbox, detection_bbox)`، یا ویژگی های ظاهر ∙ ∙ ∙ ∙ ∙ ∙ ∙ ∙ ∙$O((M+N)^3)$؛$M, N$اونم 1000 تا اونم`scipy.optimize.linear_sum_assignment`توي پايتون کافي سريع

### ایده های کلیدی ByteTrack

标准 tracker 会丢弃低置信度 کشفات ((< 0.5)。ByteTrack 会保留它们作为 **second-stage candidates**: اول مسیرها را با تشخیص های اعتماد بالا تطابق کنید، سپس مسیرهای نامتناسب را با استفاده از حدودی IoU کمی راحت 尝试匹配低 اعتماد بودن شناسایی کنید.

### ردیابی مبتنی بر حافظه SAM 2

SAM 2 通过维护 فی نمونه ویژگی های فضایی-زمان**memory bank**برای پردازش ویدیو. به عنوان یک پیامک در یک صفحه، آن را به یادآوری کدگذاری می کند. در قسمت بعدی، حافظه با ویژگی های جدید ارتباط برقرار می کند.

没有 Kalman filter,也没有匈牙利任务── 关联 隐含在记忆-注意中──

优点:
- برای پوشش گسترده ای از روبایز 鲁棒(دستوری 会跨多携带实例身份)
- با SAM 3 متن پرامپت ها 结合时支持 开放词库――
- 无需单独的运动模型──

缺点:
- برای ردیابی اشیاء چندگانه به عنوان مثال بایت تراک سریعتر
- بانک حافظه 会增长; پنجره متن 受限──

### SAM 3.1 چندگانه اشیاء

از قبل SAM 2 / SAM 3 ردیابی می شود برای هر مورد نگه دارید مستقل بانک حافظه. 50 اشیاء است که 50 بانک حافظه.**per-instance query tokens**حافظه مشترک: هزینه: در هر زمان، تعداد افراد در این زمینه افزایش می یابد.

چندگوشی ها در سال 2026، ردیابی جمعیت را به عنوان یک انتخاب جدید شناخته شده می کنند: جمعیت کنسرت، کارگران انبار، تقاطع ترافیک.

###  نیاز به یادگیری سه نوع متریک

- **MOTA (Multi-Object Tracking Accuracy)** 1 - (FN + FP + ID سوئیچ) / GT。 بر اساس نوع خطا 加权؛ این یک میترکی است که تشخیص و عدم موفقیت ارتباط را ترکیب می کند。
- **IDF1 (ID F1)** دقت ID و معنی هماهنگ یادآوریها٬ تمرکز بر اندازه گیری هر ردیف اصلی حقیقت در زمان برای حفظ میزان ID آن٬ برای وظایف حساس به سویچ ID بهتر از MOTA٬
- **HOTA (Higher Order Tracking Accuracy)** 分解为 شناسایی دقت (DetA) و ارتباط دقت (AssA) ―― از سال 2020 تاکنون از جامعه استاندارد;最全面──

对于监视 (((کس است چه کسی): گزارش IDF1。对体育分析(عدد گذرنامه ها):HOTA。对一般学术比较:HOTA。


```figure
cv3-track-assoc
```

## ساختش

### مرحله 1: ماتریس هزینه بر اساس IoU

```python
import numpy as np


def bbox_iou(a, b):
    """
    a, b: (N, 4) arrays of [x1, y1, x2, y2].
    Returns (N_a, N_b) IoU matrix.
    """
    ax1, ay1, ax2, ay2 = a[:, 0], a[:, 1], a[:, 2], a[:, 3]
    bx1, by1, bx2, by2 = b[:, 0], b[:, 1], b[:, 2], b[:, 3]
    inter_x1 = np.maximum(ax1[:, None], bx1[None, :])
    inter_y1 = np.maximum(ay1[:, None], by1[None, :])
    inter_x2 = np.minimum(ax2[:, None], bx2[None, :])
    inter_y2 = np.minimum(ay2[:, None], by2[None, :])
    inter = np.clip(inter_x2 - inter_x1, 0, None) * np.clip(inter_y2 - inter_y1, 0, None)
    area_a = (ax2 - ax1) * (ay2 - ay1)
    area_b = (bx2 - bx1) * (by2 - by1)
    union = area_a[:, None] + area_b[None, :] - inter
    return inter / np.clip(union, 1e-8, None)
```

### مرحله 2: آخرین نوع ردیابی

برای ساده بودن،省略 ثابت سرعت Kalman استفاده کنید اینجا استفاده از ساده IoU ارتباط در محیط تولید، Kalman پیش بینی ضروری است.`sort`بسته های پایتون 提供完整版本──

```python
from scipy.optimize import linear_sum_assignment


class Track:
    def __init__(self, tid, bbox, frame):
        self.id = tid
        self.bbox = bbox
        self.last_frame = frame
        self.hits = 1

    def update(self, bbox, frame):
        self.bbox = bbox
        self.last_frame = frame
        self.hits += 1


class SimpleTracker:
    def __init__(self, iou_threshold=0.3, max_age=5):
        self.tracks = []
        self.next_id = 1
        self.iou_threshold = iou_threshold
        self.max_age = max_age

    def step(self, detections, frame):
        if not self.tracks:
            for d in detections:
                self.tracks.append(Track(self.next_id, d, frame))
                self.next_id += 1
            return [(t.id, t.bbox) for t in self.tracks]

        track_boxes = np.array([t.bbox for t in self.tracks])
        det_boxes = np.array(detections) if len(detections) else np.empty((0, 4))

        iou = bbox_iou(track_boxes, det_boxes) if len(det_boxes) else np.zeros((len(track_boxes), 0))
        cost = 1 - iou
        cost[iou < self.iou_threshold] = 1e6

        matched_track = set()
        matched_det = set()
        if cost.size > 0:
            row, col = linear_sum_assignment(cost)
            for r, c in zip(row, col):
                if cost[r, c] < 1.0:
                    self.tracks[r].update(det_boxes[c], frame)
                    matched_track.add(r); matched_det.add(c)

        for i, d in enumerate(det_boxes):
            if i not in matched_det:
                self.tracks.append(Track(self.next_id, d, frame))
                self.next_id += 1

        self.tracks = [t for t in self.tracks if frame - t.last_frame <= self.max_age]
        return [(t.id, t.bbox) for t in self.tracks]
```

60 行── دریافت تشخیص هر فریم، بازگشت هر فریم ردیابی ID──真实系统也会加入Kalman پیش بینی、ByteTrack مرحله دوم دوباره مطابقت، و همچنین ویژگی های ظاهر──

### 步骤 3: آزمایش مسیر مصنوعی

```python
def synthetic_frames(num_frames=20, num_objects=3, H=240, W=320, seed=0):
    rng = np.random.default_rng(seed)
    starts = rng.uniform(20, 200, size=(num_objects, 2))
    velocities = rng.uniform(-5, 5, size=(num_objects, 2))
    frames = []
    for f in range(num_frames):
        dets = []
        for i in range(num_objects):
            cx, cy = starts[i] + f * velocities[i]
            dets.append([cx - 10, cy - 10, cx + 10, cy + 10])
        frames.append(dets)
    return frames


tracker = SimpleTracker()
for f, dets in enumerate(synthetic_frames()):
    tracks = tracker.step(dets, f)
```

سه تا موجود در حرکت مستقیم باید در تمام 20  در حال حفظ هویت خود باشند.

### 步骤 4: متریک سوئیچ شناسه

```python
def count_id_switches(tracks_per_frame, gt_per_frame):
    """
    tracks_per_frame:  list of list of (track_id, bbox)
    gt_per_frame:      list of list of (gt_id, bbox)
    Returns number of ID switches.
    """
    prev_assignment = {}
    switches = 0
    for tracks, gts in zip(tracks_per_frame, gt_per_frame):
        if not tracks or not gts:
            continue
        t_boxes = np.array([b for _, b in tracks])
        g_boxes = np.array([b for _, b in gts])
        iou = bbox_iou(g_boxes, t_boxes)
        for g_idx, (gt_id, _) in enumerate(gts):
            j = iou[g_idx].argmax()
            if iou[g_idx, j] > 0.5:
                t_id = tracks[j][0]
                if gt_id in prev_assignment and prev_assignment[gt_id] != t_id:
                    switches += 1
                prev_assignment[gt_id] = t_id
    return switches
```

این یک متریک ساده شده است: نزدیک به IDF1: آمار یک شی واقعی زمین تغییر داده شده و تعداد مشخص شده ی ردیابی ID.`py-motmetrics`و`TrackEval`وسط

## استفاده کن

ردیاب های تولید در سال 2026:

- `ultralytics` YOLOv8 + 内置 بایت تراک / BOT-SORT`results = model.track(source, tracker="bytetrack.yaml")`✿默认选择✿
- `supervision`(روبو فلو)  بسته بندی های بایت تراک 加注释工具。
- SAM 2 / SAM 3.1  通过 `processor.track()` انجام ردیابی مبتنی بر حافظه
- دسته سفارشی: آشکارساز (YOLOv8 / RT-DETR) + `sort-tracker`-`OC-SORT`-`StrongSORT`

选择方式:

- 30+ فابریکس 下的 پیاده ها / ماشین ها / جعبه ها:**ByteTrack with ultralytics**
- تعداد زیادی از نمونه ها در میان گروه های مردم:**SAM 3.1 Object Multiplex**
- مغشوشي هاي زيادي با ظاهر قابل تشخیص:**DeepSORT / StrongSORT**(ميزه هاي بازيابي)
- ورزش / تعاملات پیچیده:**BoT-SORT**يا دنباله دار هاي آموخته شده ((MOTRv3)

## تحویلش بده

本课会产出:

- `outputs/prompt-tracker-picker.md`   بر اساس نوع صحنه٬ الگوهای محصور و بودجه تاخیر 选择 SORT / ByteTrack / BoT-SORT / SAM 2 / SAM 3.1。
- `outputs/skill-mot-evaluator.md` 编写一个完整的评估带,用于针对地面真相轨迹 评估MOTA / IDF1 / HOTA。

## تمرین

1. **(Easy)**با استفاده از ردیاب مصنوعی بالا، به طور جداگانه 3、10 و 30 شی را اجرا کنید.
2. **(Medium)**در ارتباط 之前加入 ثابت سرعت Kalman پیش بینی قدم──展示短暂(2-3 )
3. **(Hard)**集成 SAM 2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         `transformers`) به عنوان یک پشتیبان ردیاب جایگزین. در یک段 30 ثانیه از کلپ های مردم 上同时运行 SimpleTracker 和 SAM 2,并比较 سانت های سوئیچ شناسه;为 5 个显著人物手动标注 地点真相 ID;;

## 关键术语

| Term | 常见说法 | 实际含义 |
|------|----------------|----------------------|
| Tracking-by-detection | “先 detect 再 associate” | Per-frame detector + 基于 IoU / appearance 的 Hungarian assignment |
| Kalman filter | “Motion predict” | Linear dynamics + covariance，用于平滑 track predictions 和处理 occlusion |
| Hungarian algorithm | “Optimal assignment” | 求解 minimum-cost bipartite matching 问题；`scipy.optimize.linear_sum_assignment` |
| ByteTrack | “低置信度 second pass” | 将未匹配 tracks 重新匹配到低置信度 detections，以恢复短暂 occlusions |
| DeepSORT | “SORT + appearance” | 添加 ReID feature 用于跨帧匹配；更利于保持 ID |
| Memory bank | “SAM 2 trick” | 跨帧存储的 per-instance spatio-temporal features；cross-attention 替代显式 association |
| Object Multiplex | “SAM 3.1 shared memory” | 使用带 per-instance queries 的单一 shared memory，实现快速 many-object tracking |
| HOTA | “现代 tracking metric” | 分解为 detection 和 association accuracy；社区标准 |

## 延伸阅读

- [SORT (Bewley et al., 2016)](https://arxiv.org/abs/1602.00763) 最小 ردیابی با تشخیص 论文
- [DeepSORT (Wojke et al., 2017)](https://arxiv.org/abs/1703.07402) 添加 ویژگی ظاهر
- [ByteTrack (Zhang et al., 2022)](https://arxiv.org/abs/2110.06864) 低置信度 گذر دوم
- [BoT-SORT (Aharon et al., 2022)](https://arxiv.org/abs/2206.14651) تعویض حرکت دوربین
- [HOTA (Luiten et al., 2020)](https://arxiv.org/abs/2009.07736) 分解式 ردیابی متریک
- [SAM 2 video segmentation (Meta, 2024)](https://ai.meta.com/sam2/) ردیابی مبتنی بر حافظه
- [SAM 3.1 Object Multiplex (Meta, March 2026)](https://ai.meta.com/blog/segment-anything-model-3/)
