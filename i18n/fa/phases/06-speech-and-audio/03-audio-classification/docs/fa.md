# طبقه بندی صوتی  از MFCC بالا از k-NN تا AST و BEATs

> از狗叫 VS 警笛到这是哪种语言,都属于音频分类──特征是 mels──架构每十年都会变化──评估仍然是AUC、F1 和按类回忆──

**类型：**ساخت و ساز
**语言：**پایتون، تایپ اسکریپت
**先修要求：**مرحله 6 · 02 (اسپکتروگرام و Mel) ، مرحله 3 · 06 (CNN) ، مرحله 5 · 08 (CNN و RNN برای متن)
**时间：**~75 دقیقه

## 问题

شما یک 10 ثانیه صوتی فیلم را دریافت کردید. شما می دانید: 它是什么? 城市声音(警笛、电钻、狗) 语音命令( بله/نه/stop) 语言 ID(en/es/ar) 说话人情绪(愤怒/中立), یا محیط صوتی(室内/室外, بابل) 👇 همه اینها* صوتی طبقه بندی هستند، در سال 2026،基线架构已经成熟:log-mel → CNN یا Transformer → softmax。

مشکل اصلی این نیست که شبکه، بلکه داده ها، و همچنین مجموعه داده های صوتی وجود دارد که در حال تغییر در دامنه های شدید است.

## 概念

![Audio classification ladder: k-NN on MFCCs to AST to BEATs](../assets/audio-classification.svg)

**MFCC 上的 k-NN（1990 年代基线）。**按片段展平 MFCC,计算它与带标签样本库的共数相似性,返回最高K的多数票――在干净的小数据集(Speech Commands、ESC-50) 上出乎意料地强──不需要GPU 即可运行──

**log-mels 上的 2D CNN（2015-2019）。**.`(T, n_mels)`در بیشتر رقابت های ۲۰۲۶، این هنوز هم یک خط اصلی است.

**Audio Spectrogram Transformer, AST（2021-2024）。**برای یادگیری تحت نظارت، این یک SOTA است که از طریق AudioSet استفاده می شود.

**BEATs 和 WavLM-base（2024-2026）。**در چند میلیون ساعت صوتی، خود نظارت بر پیش آموزش انجام دهید. با استفاده از 1-10٪ از داده های مورد نیاز خود را در اصل نظارت کنید. در ماموریت های شما، تا سال 2026، این نقطه ی پیش فرض غیر صوتی است.

**Whisper-encoder 作为冻结 backbone（2024）。**取 Whisper 的编码器,去掉 decoder,接一个线性分类器──在语言ID 和简单事件分类 上接近 SOTA,并且不需要音频增强──这是免费午餐基线──

### 类别 عدم تعادل فقط یک چالش واقعی است

ESC-50:50 类,每类 40 个片段 平衡、简单。UrbanSound8K:10 类,10:1 不平衡。AudioSet:632 类,存在100,000:1长尾──有效技术包括:

- 訓練時均衡 نمونه گیری ()
- مخلوط:将两片段(及其标签) 线性插值作为增强──
- SpecAugment:随机遮盖时间和频率带――简单,但关键――

###  ارزیابی

- کلاس های چندگانه است: دستورات گفتاری: دقت بالا-1٬ دقت بالا-5٬
- 多类多标签(AudioSet、UrbanSound-style):درحالت متوسط (mAP)
- 严重不平衡:به هر کلاس بازپس گرفتن + ماکرو F1。

بايد بدوني که در سال 2026 چه اتفاقي افتاده

| Benchmark | Baseline | SOTA 2026 | Source |
|-----------|----------|-----------|--------|
| ESC-50 | 82% (AST) | 97.0% (BEATs-iter3) | BEATs paper (2024) |
| AudioSet mAP | 0.485 (AST) | 0.548 (BEATs-iter3) | HEAR leaderboard 2026 |
| Speech Commands v2 | 98% (CNN) | 99.0% (Audio-MAE) | HEAR v2 results |


```figure
mfcc-pipeline
```

## ساختش

### 步骤1:فقط سازی

```python
def featurize_mfcc(signal, sr, n_mfcc=13, n_mels=40, frame_len=400, hop=160):
    mag = stft_magnitude(signal, frame_len, hop)
    fb = mel_filterbank(n_mels, frame_len, sr)
    mels = apply_filterbank(mag, fb)
    log = log_transform(mels)
    return [dct_ii(frame, n_mfcc) for frame in log]
```

### 步骤 2: خلاصه طول ثابت

```python
def summarize(mfcc_frames):
    n = len(mfcc_frames[0])
    mean = [sum(f[i] for f in mfcc_frames) / len(mfcc_frames) for i in range(n)]
    var = [
        sum((f[i] - mean[i]) ** 2 for f in mfcc_frames) / len(mfcc_frames) for i in range(n)
    ]
    return mean + var
```

简单但很强:跨时间的平均 +变量 会为13coef MFCC 得到一个26dim 固定嵌入式――瞬间运行完成――直到2017年,它在ESC-50上仍然能击败SOTA NN基线――

### 步骤 3:k-NN

```python
def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a)) or 1e-12
    nb = math.sqrt(sum(x * x for x in b)) or 1e-12
    return dot / (na * nb)

def knn_classify(q, bank, labels, k=5):
    sims = sorted(range(len(bank)), key=lambda i: -cosine(q, bank[i]))[:k]
    votes = Counter(labels[i] for i in sims)
    return votes.most_common(1)[0][0]
```

### مرحله 4: ارتقاء به تلگرام بالا CNN

در PyTorch 中:

```python
import torch.nn as nn

class AudioCNN(nn.Module):
    def __init__(self, n_mels=80, n_classes=50):
        super().__init__()
        self.body = nn.Sequential(
            nn.Conv2d(1, 32, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
            nn.Conv2d(32, 64, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
            nn.Conv2d(64, 128, 3, padding=1), nn.ReLU(),
            nn.AdaptiveAvgPool2d(1),
        )
        self.head = nn.Linear(128, n_classes)

    def forward(self, x):  # x: (B, 1, T, n_mels)
        return self.head(self.body(x).flatten(1))
```

3M 参数──在单张 RTX 4090 上用约10分钟训练 ESC-50──精度80%+──

### 步骤 5:2026 默认方案  تنظیمات دقیق

```python
from transformers import ASTFeatureExtractor, ASTForAudioClassification

ext = ASTFeatureExtractor.from_pretrained("MIT/ast-finetuned-audioset-10-10-0.4593")
model = ASTForAudioClassification.from_pretrained(
    "MIT/ast-finetuned-audioset-10-10-0.4593",
    num_labels=50,
    ignore_mismatched_sizes=True,
)

inputs = ext(audio, sampling_rate=16000, return_tensors="pt")
logits = model(**inputs).logits
```

برای ضربات، از طریق`beats`库使用 `microsoft/BEATs-base`شکل ترانسفورماتور API یکسان است

## استفاده کن

دسته ۲۰۲۶:

| Situation | Start with |
|-----------|-----------|
| Tiny dataset (<1000 clips) | MFCC means 上的 k-NN（你的基线）+ audio augmentation |
| Medium dataset (1K–100K) | BEATs 或 AST fine-tune |
| Large dataset (>100K) | 从头训练或 fine-tune Whisper-encoder |
| Real-time, edge | 40-MFCC CNN，quantized to int8（KWS-style） |
| Multi-label (AudioSet) | BEATs-iter3，配合 BCE loss + mixup + SpecAugment |
| Language ID | MMS-LID, SpeechBrain VoxLingua107 baseline |

قوانین تصمیم گیری:**从冻结 backbone 开始，而不是新模型**✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿

## تحویلش بده

保存为 `outputs/skill-classifier-designer.md`◊ برای طبقه بندی صوتی مشخص 任务选择 معماری、 افزونه¬ استراتژی توازن کلاس و ارزیابی متریک¬

## تمرین

1. **Easy.**运行 `code/main.py`◊ آن را در یک مجموعه داده های مصنوعی 4 کلاس (با صدای مختلف) آموزش k-NN MFCC 基线―― گزارش ماتریس سردرگمی
2. **Medium.**用 [معنى، var، skew، kurtosis] 替换 `summarize`◊ در همان مجموعه داده های مصنوعی بالا، 4 لحظه جمع آوری آیا از معنی + var برنده شده است؟
3. **Hard.**استفاده کنید`torchaudio`, در ESC-50 فولده 1 上 آموزش یک 2D CNN。 گزارش 5 برابر دقت اعتبار عبور。 اضافه کردن مشخصات(ماسک زمان = 20, فریک ماسک = 10)并 گزارش دلتا。

## 关键术语

| Term | 人们的说法 | 实际含义 |
|------|------------|----------|
| AudioSet | 音频领域的 ImageNet | Google 的 2M-clip、632-class weakly-labeled YouTube dataset。 |
| ESC-50 | 小型 Classification benchmark | 50 类 × 40 个环境声音片段。 |
| AST | Audio Spectrogram Transformer | log-mel patches 上的 ViT；2021 SOTA。 |
| BEATs | Self-supervised audio | Microsoft 模型，iter3 截至 2026 年领先 AudioSet。 |
| Mixup | 成对 augmentation | `x = λ·x1 + (1-λ)·x2; y = λ·y1 + (1-λ)·y2`。 |
| SpecAugment | 基于 mask 的 augmentation | 将 spectrogram 的随机时间和频率 band 置零。 |
| mAP | 主要 multi-label metric | 跨类别和阈值的 mean average precision。 |

## 延伸阅读

- [Gong, Chung, Glass (2021). AST: Audio Spectrogram Transformer](https://arxiv.org/abs/2104.01778) ساختار نمایندگی سال 2021 2024
- [Chen et al. (2022, rev. 2024). BEATs: Audio Pre-Training with Acoustic Tokenizers](https://arxiv.org/abs/2212.09058) 2024+ 默认方案
- [Park et al. (2019). SpecAugment](https://arxiv.org/abs/1904.08779) 主流 افزايش صوتی
- [Piczak (2015). ESC-50 dataset](https://github.com/karolpiczak/ESC-50) 延续至今50 درجه معیار
- [Gemmeke et al. (2017). AudioSet](https://research.google.com/audioset/) 632 طبقه ی YouTube؛ هنوز هم استاندارد طلا است.
