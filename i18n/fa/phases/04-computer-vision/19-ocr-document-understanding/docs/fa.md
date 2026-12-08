# درک OCR و اسناد

> OCR یک خط لوله سه مرحله ای است  检查文字框、识别字符,然后排布它们──每个现代 OCR系统都会重新排序这些阶段,或将它们合并──

**类型：**学习 + 使用
**语言：**پیتون
**先修要求：**مرحله 4 درس 06 (تشخیص) ، مرحله 7 درس 02 (خود توجه)
**时间：**45 دقیقه

## هدف یادگیری

- 追踪经典 OCR خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط
- برای آموزش OCR به ترتیب  تحقق CTC(تصفیه زمانی ارتباط گر)
- استفاده از PaddleOCR یا EasyOCR  برای تجزیه و تحلیل اسناد تولید، بدون نیاز به آموزش
- 区分 OCR、布局解析和文件理解,并为每个任务选择正确工具

## 问题

充满文本的图像 无处不在:收据,发票,ID,扫描书籍,表单,白板,标牌,截图.

این حوزه به سه سطح مهارت تقسیم شده است:

1. **OCR proper**:把像素 转换成文本──
2. **Layout parsing**:把 OCR output 分组为区域 (تاریخ، متن، جدول، سر)
3. **Document understanding**: از طرح 中提取 رشته های ساختاری (("فاکتور_کل = $42.50")

هر طبقه روش های کلاسیک و روش های مدرن دارد، و من می خواهم از تصویر بین متن و حجم کل دریافتی که نیاز دارم تفاوت بیشتری داشته باشم، از آنچه اکثر تیم ها می دانند.

## 概念

### 经典 لوله

```mermaid
flowchart LR
    IMG["Image"] --> DET["Text detection<br/>(DB, EAST, CRAFT)"]
    DET --> BOX["Word/line<br/>bounding boxes"]
    BOX --> CROP["Crop each region"]
    CROP --> REC["Recognition<br/>(CRNN + CTC)"]
    REC --> TXT["Text strings"]
    TXT --> LAY["Layout<br/>ordering"]
    LAY --> OUT["Reading-order text"]

    style DET fill:#dbeafe,stroke:#2563eb
    style REC fill:#fef3c7,stroke:#d97706
    style OUT fill:#dcfce7,stroke:#16a34a
```

- **Text detection**生成按行或按词的四边形
- **Recognition**هر منطقه را به ارتفاع ثابت برش دهید، CNN + BiLSTM + CTC را اجرا کنید تا دنباله کاراکتر تولید شود.
- **Layout**重建 خواندن ترتیب (((文字为自上而下、从左到右;阿拉伯语、日语则不同)

### 用一段话 درک CTC

تشخیص OCR از نقشه ویژگی های طول ثابت پیدا می شود 生成可变长度序列──CTC(Graves et al., 2006)让你无需字符级对齐 就能训练它──模型在每时间步骤上输出一个覆盖(语音+空白) توزیع;CTC loss 会对所有对齐做边缘化,这些对齐在合并重复并移除空白 后会返原为目标文献──

```
raw output: "h h h _ _ e e l l _ l l o _ _"
after merge repeats and remove blanks: "hello"
```

CTC دلیل عملکرد CRNN در سال 2015 است، همچنین هنوز در 2026 بیشتر مدل های تولید OCR آموزش می دهد.

### 现代 مدل های آخر به آخر

- **Donut**(Kim et al., 2022)  یک کدر ViT + یک کدر متن;读取图像并直接输出 JSON──没有文字探测器,没有布局模块──
- **TrOCR** با استفاده از VT + ترانسفورماتور Decoder OCR خط سطح
- **Qwen-VL-OCR / InternVL** برای وظایف OCR مدل های کامل زبان دید را اصلاح کنید؛ در 2026 سال اسناد پیچیده بالا دقت بهترین¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- **PaddleOCR** بسته تولید کامل 中的经典 DB + CRNN لوله; هنوز هم منبع باز است 主力。

مدل های آخر به آخر نیاز به اطلاعات و محاسبه بیشتری دارند، اما از جمع آوری خطای خطای چند مرحله ای عبور کرده اند.

### تجزیه طرح

对于结构化文档,运行布局模型(LayoutLMv3,或在DocLayNet数据集上训练的探测器),为每个地区 标注标签:标题,段落,图,表,脚注。

对于表格,使用 **Key-Value extraction**مدل ها (((面向视觉丰富文档的唐纳,面向平凡扫描的布局LMv3) ――它们接收图像+检测文本+位置,并预测结构化键值对――

### متریک ارزیابی

- **Character Error Rate (CER)** فاصله لیونشتین / طول مرجع٬越低越好٬ هدف تولید:干净 اسکن 上 < 2%٬
- **Word Error Rate (WER)** سطح کلمه 上 همان شاخص
- **structured fields 上的 F1** برای وظایف کلیدی ارزش استفاده می شود؛ اندازه گیری`{invoice_total: 42.50}`آیا واقعاً وجود دارد؟
- **JSON 上的 Edit distance** برای تجزیه و تحلیل اسناد از پایان به پایان استفاده می شود؛ کاغذ نمک  فاصله ویرایش درختان عادی را معرفی کرد。


```figure
cv3-ctc-collapse
```

## ساختش

### 步骤 1: CTC Loss + طمع decoder

```python
import torch
import torch.nn as nn
import torch.nn.functional as F


def ctc_loss(log_probs, targets, input_lengths, target_lengths, blank=0):
    """
    log_probs:      (T, N, C) log-softmax over vocab including blank at index 0
    targets:        (N, S) int targets (no blanks)
    input_lengths:  (N,) per-sample time steps used
    target_lengths: (N,) per-sample target length
    """
    return F.ctc_loss(log_probs, targets, input_lengths, target_lengths,
                      blank=blank, reduction="mean", zero_infinity=True)


def greedy_ctc_decode(log_probs, blank=0):
    """
    log_probs: (T, N, C) log-softmax
    returns: list of index sequences (blanks removed, repeats merged)
    """
    preds = log_probs.argmax(dim=-1).transpose(0, 1).cpu().tolist()
    out = []
    for seq in preds:
        decoded = []
        prev = None
        for idx in seq:
            if idx != prev and idx != blank:
                decoded.append(idx)
            prev = idx
        out.append(decoded)
    return out
```

`F.ctc_loss`در زمان استفاده از اجرای CuDNN با کارایی بالا، decoder بخیل ساده تر از جستجو قطعه است، معمولا با مقایسه با CER در حدود ۱٪ در داخل است.

### 步骤 2: شناسه کوچک CRNN

با استفاده از خط OCR حداقل CNN + BiLSTM

```python
class TinyCRNN(nn.Module):
    def __init__(self, vocab_size=40, hidden=128, feat=32):
        super().__init__()
        self.cnn = nn.Sequential(
            nn.Conv2d(1, feat, 3, 1, 1), nn.BatchNorm2d(feat), nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(feat, feat * 2, 3, 1, 1), nn.BatchNorm2d(feat * 2), nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(feat * 2, feat * 4, 3, 1, 1), nn.BatchNorm2d(feat * 4), nn.ReLU(inplace=True),
            nn.MaxPool2d((2, 1)),
            nn.Conv2d(feat * 4, feat * 4, 3, 1, 1), nn.BatchNorm2d(feat * 4), nn.ReLU(inplace=True),
            nn.MaxPool2d((2, 1)),
        )
        self.rnn = nn.LSTM(feat * 4, hidden, bidirectional=True, batch_first=True)
        self.head = nn.Linear(hidden * 2, vocab_size)

    def forward(self, x):
        # x: (N, 1, H, W)
        f = self.cnn(x)                # (N, C, H', W')
        f = f.mean(dim=2).transpose(1, 2)  # (N, W', C)
        h, _ = self.rnn(f)
        return F.log_softmax(self.head(h).transpose(0, 1), dim=-1)  # (W', N, vocab)
```

درآمدی با ارتفاع ثابت (CCN) می شود به ۱.

### مرحله 3: OCR مصنوعی

生成白底黑字符串, برای استفاده از پایان تا پایان آزمایش دود. هر字符 تبدیل به یک ردیف شش根 است, با دو进制拼出它在词典中索引.`a`و`x`، از دست دادن ، توقف

```python
import numpy as np

GLYPHS = "0123456789abcdefghijklmnopqrstuvwxyz"

def synthetic_line(text, height=32, char_width=16):
    W = char_width * len(text)
    img = np.ones((height, W), dtype=np.float32)
    for i, c in enumerate(text):
        x = i * char_width
        code = GLYPHS.find(c) + 1
        for bit in range(6):
            if code >> bit & 1:
                y = 4 + 4 * bit
                img[y:y + 3, x + 2:x + char_width - 2] = 0.0
    return img


def build_batch(strings, vocab):
    H = 32
    W = 16 * max(len(s) for s in strings)
    imgs = np.ones((len(strings), 1, H, W), dtype=np.float32)
    target_lengths = []
    targets = []
    for i, s in enumerate(strings):
        imgs[i, 0, :, :16 * len(s)] = synthetic_line(s)
        ids = [vocab.index(c) for c in s]
        targets.extend(ids)
        target_lengths.append(len(ids))
    return torch.from_numpy(imgs), torch.tensor(targets), torch.tensor(target_lengths)


vocab = ["_"] + list("0123456789abcdefghijklmnopqrstuvwxyz")
imgs, targets, lengths = build_batch(["hello", "world"], vocab)
print(f"images: {imgs.shape}   targets: {targets.shape}   lengths: {lengths.tolist()}")
```

واقعاً مجموعه داده های OCR می تواند فونت ها، صدا، چرخش، بلور و رنگ را اضافه کند.

### مرحله 4: طرح آموزش

```python
model = TinyCRNN(vocab_size=len(vocab))
opt = torch.optim.Adam(model.parameters(), lr=1e-3)

for step in range(400):
    strings = ["abc" + str(step % 10)] * 4 + ["xyz" + str((step + 1) % 10)] * 4
    imgs, targets, target_lens = build_batch(strings, vocab)
    log_probs = model(imgs)  # (W', 8, vocab)
    input_lens = torch.full((8,), log_probs.size(0), dtype=torch.long)
    loss = ctc_loss(log_probs, targets, input_lens, target_lens, blank=0)
    opt.zero_grad(); loss.backward(); opt.step()
```

در این داده های ساده مصنوعی، از دست دادن باید در 400 مرحله از دو رقمی به حدود 0.3 کاهش یابد.`code/main.py`در مجموعه رشته های خود 上运行 همان چرخه، سپس کد سه رشته آزمون

## استفاده کن

三条 تولید 路径:

- **PaddleOCR** 成熟、快速、多语言──一行用法:`paddleocr.PaddleOCR(lang="en").ocr(image_path)`
- **EasyOCR** زبان بومی پایتون 多语言  ستون فقرات پایتون
- **Tesseract** 经典方法; در مدل ها نشان دادن مشکل اسناد اسکن قدیمی 上仍然有用。

برای تجزیه و تحلیل کامل اسناد، استفاده از Donut یا VLM:

```python
from transformers import DonutProcessor, VisionEncoderDecoderModel

processor = DonutProcessor.from_pretrained("naver-clova-ix/donut-base-finetuned-cord-v2")
model = VisionEncoderDecoderModel.from_pretrained("naver-clova-ix/donut-base-finetuned-cord-v2")
```

برای دریافتها و ارسال ها و همچنین فرم های قابل تکرار، شکل های خوب و دقیق، برای هر سند یا استدلال OCR، مانند Qwen-VL-OCR VLM است.

## تحویلش بده

本课产 出:

- `outputs/prompt-ocr-stack-picker.md` یک پرامپت، بر اساس نوع سند٬ زبان و ساختار٬ انتخاب Tesseract / PaddleOCR / Donut / VLM-OCR٬
- `outputs/skill-ctc-decoder.md` یک مهارت، از نوشتن طمع و کدهای CTC جستجو در شعاع، به شامل نورمال سازی طول

## تمرین

1. **（简单）**در رشته های عددی تصادفی 5 رقمی بالا آموزش 500 مرحله کوچکCRNN.
2. **（中等）**استفاده از جستجوی شعاع (((شعاع_بایت=5) جایگزین رمزگذاری طمع آمیز.
3. **（困难）**در 20 张收据上使用PaddleOCR,提取线条,并针对 {item_name, price} زوج与手工标注地面真相 计算 F1。

## 关键术语

| Term | 人们怎么说 | 实际含义 |
|------|----------------|----------------------|
| OCR | “Text from pixels” | 将 image regions 转换为 character sequences |
| CTC | “Alignment-free loss” | 无需 per-timestep labels 即可训练 sequence model 的 Loss；对 alignments 做 marginalise |
| CRNN | “Classic OCR model” | Conv feature extractor + BiLSTM + CTC；这个 2015 baseline 仍用于 production |
| Donut | “End-to-end OCR” | ViT encoder + text decoder；直接从 image 输出 JSON |
| Layout parsing | “Find regions” | 在 document 中检测并标注 Title/Table/Figure/Paragraph regions |
| Reading order | “Text sequence” | 将 recognised regions 排列成 sentence；对拉丁文字很简单，对 mixed layouts 并不简单 |
| CER / WER | “Error rates” | character 或 word granularity 上的 Levenshtein distance / reference length |
| VLM-OCR | “LLM that reads” | 为 OCR tasks 训练或提示的 vision-language model；当前在复杂 documents 上是 SOTA |

## 延伸阅读

- [CRNN (Shi et al., 2015)](https://arxiv.org/abs/1507.05717) 原始 CNN+RNN+CTC معماری
- [CTC (Graves et al., 2006)](https://www.cs.toronto.edu/~graves/icml_2006.pdf) کاغذ اصلی CTC;密集包含算法思想
- [Donut (Kim et al., 2022)](https://arxiv.org/abs/2111.15664) 无 OCR 的文档理解变压器
- [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) 开源生产级 OCR
