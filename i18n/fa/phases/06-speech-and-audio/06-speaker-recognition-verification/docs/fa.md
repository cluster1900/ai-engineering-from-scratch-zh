# گفتگوی افراد شناسایی و تایید

> ASR سوال می کند که آنها چه می گویند؟  تشخیص سخنرانان  سوال می کند که چه کسی می گوید؟ شکل ریاضی به نظر می رسد مانند، یعنی گنجاندن و ترکیب، اما هر تصمیم تولید بستگی به اعداد EER واحد دارد.

**类型：**ساخت
**语言：**پایتون، تایپ اسکریپت
**先修要求：**مرحله 6 · 02 (اسپکتروگرام و Mel) ، مرحله 5 · 22 (نمادها گنجانده شدن)
**时间：**45 دقیقه

## 问题

user said a phrase passphrase──you wondered: آیا این همان فرد است که آنها ادعا می کنند است ((*تحقق*: 1) ، یا اولین فرد در بانک ثبت نام شما ((*تعرفه*: 1) ؟ یا اینکه:

2018 سال پیش:GMM-UBM + i-وکتورها。EER 尚可,但对频道转移(手机对笔记本电脑) 和情绪很脆弱。20182022:x-وکتورها◆ با استفاده از حاشیه زاویه 训练的 TDNN脊柱)。2022+:ECAPA-TDNN 和 WavLM-大嵌入式──到2026年,这个领域由三个模型和一个指标主导──

این شاخصه**EER**,即 برابر اشتباه نرخ. . تنظیم تصمیمات خود را ارزش, make False قبول نرخ = False رد نرخ. .交叉点就是 EER. . .

## 概念

![Enrollment + verification pipeline with embedding + cosine + EER](../assets/speaker-verification.svg)

**Pipeline。**ثبت نام:录制目标说话人 530秒音频;计算固定维度 ایمبیدنینگ(ECAPA-TDNN 为 192-d,WavLM-大为 256-d) ・ تایید:获取测试发言的 ایمبیدنینگ;计算 Cosine شباهت;与值比较。

**ECAPA-TDNN（2020，2026 仍占主导）。**تاکید شده توجه کانال، گسترش و جمع آوری - زمان-تأخیر شبکه عصبی٬1D بلاک کنول،带 فشار-تحرک٬ چند سر تمرکز جمع آوری، بعد بعدی یک لایه خطی 得到 192-d──使用Additive Angular Margin loss(AAM-softmax) 在 VoxCeleb 1+2(2,700 个说话人,1.1M 条 发言) 上训练。

**WavLM-SV（2022+）。**استفاده از AAM loss fine-tune 预训练 WavLM- بزرگ ستون فقرات SSL──质量更高但更慢,300+ MB مقابل 15 MB──

**x-vector（baseline）。**تجمع آمار TDNN +  برنامه کلاسیک; در CPU / edge 上 هنوز هم مفید است.

**AAM-softmax。**در فضای زاویه ای در میان مرز اضافه کنید`m`                                                                                                                                                                                                                                                              `cos(θ + m)`△强制类别间 جداسازی زاویه ای٬典型设置为`m=0.2`، مقیاس`s=30`

### امتیاز

- **Cosine**برای مقایسه ثبت نام و آزمون ادغام.
- **PLDA (Probabilistic LDA)。**خواهد گنجانده 投影 به فضای غائب، در میان آن همگام نسبت به همگام با شکل دیگر دارد.
- **Score normalization。** `S-norm`یا`AS-norm`: با استفاده از یک گروه از گروه های مستبد ٪ و std برای هر امتیاز  یکپارچه سازی انجام شود  برای ارزیابی دامنه های مختلف  بسیار مهم است

### بايد بدوني که شماره اش چه بوده؟

| Model | VoxCeleb1-O EER | Params | Throughput (A100) |
|-------|-----------------|--------|-------------------|
| x-vector (classic) | 3.10% | 5 M | 400× RT |
| ECAPA-TDNN | 0.87% | 15 M | 200× RT |
| WavLM-SV large | 0.42% | 316 M | 20× RT |
| Pyannote 3.1 segmentation + embedding | 0.65% | 6 M | 100× RT |
| ReDimNet (2024) | 0.39% | 24 M | 100× RT |

### آبهام

در چند گفتگوی انسان در یک قسمت از فیلم ها قضاوت کنید 谁在什么时候说话── پایپ لاین:VAD → بخش → برای هر بخش انجام ادغام → خوشه ((گروه بندی یا طیف)→ 平滑边界──现代堆:`pyannote.audio`3.1, آن را به بخشیدن به سخنرانان + گنجانده شدن + دسته بندی 封装在一次调用后面──2026 سال AMI 上的 SOTA DER حدود 15٪ است(کم از سال 2022 23٪٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬


```figure
sp-eer-crossover
```

## ساختش
### مرحله ی اول: از آمار MFCC  ساخت بازی ها

```python
def embed_mfcc_stats(signal, sr):
    frames = featurize_mfcc(signal, sr, n_mfcc=13)
    mean = [sum(f[i] for f in frames) / len(frames) for i in range(13)]
    std = [
        math.sqrt(sum((f[i] - mean[i]) ** 2 for f in frames) / len(frames))
        for i in range(13)
    ]
    return mean + std  # 26-d
```

离 SOTA 很远, فقط برای آموزش استفاده می شود`code/main.py`به عنوان داده های بلندگو مصنوعی استفاده کنید

### 步骤 2: شباهت همزاد + حد

```python
def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(x * x for x in b))
    return dot / (na * nb) if na and nb else 0.0

def verify(enroll, test, threshold=0.75):
    return cosine(enroll, test) >= threshold
```

### مرحله 3: از جفت های شباهت  محاسبه EER

```python
def eer(same_scores, diff_scores):
    thresholds = sorted(set(same_scores + diff_scores))
    best = (1.0, 1.0, 0.0)  # (fa, fr, threshold)
    for t in thresholds:
        fr = sum(1 for s in same_scores if s < t) / len(same_scores)
        fa = sum(1 for s in diff_scores if s >= t) / len(diff_scores)
        if abs(fa - fr) < abs(best[0] - best[1]):
            best = (fa, fr, t)
    return (best[0] + best[1]) / 2, best[2]
```

返回 (eer, threshold_at_eer) ◊ دو باید گزارش دهند

### 步骤 4: استفاده از SpeechBrain برای تولید تحقق

```python
from speechbrain.pretrained import EncoderClassifier

clf = EncoderClassifier.from_hparams(source="speechbrain/spkrec-ecapa-voxceleb")

# enroll: average the embeddings of 3-5 clean samples
enroll = torch.stack([clf.encode_batch(load(x)) for x in enrollment_clips]).mean(0)
# verify
score = clf.similarity(enroll, clf.encode_batch(load("test.wav"))).item()
verdict = score > 0.25   # ECAPA typical threshold; tune on your data
```

### 步骤 5: استفاده از پیانو نوت انجام روزانه

```python
from pyannote.audio import Pipeline

pipe = Pipeline.from_pretrained("pyannote/speaker-diarization-3.1")
diarization = pipe("meeting.wav", num_speakers=None)
for turn, _, speaker in diarization.itertracks(yield_label=True):
    print(f"{turn.start:.1f}–{turn.end:.1f}  {speaker}")
```

## استفاده کن
سال 2026:

| Situation | Pick |
|-----------|------|
| Closed-set 1:1 verification, edge | ECAPA-TDNN + cosine threshold |
| Open-set verification, cloud | WavLM-SV + AS-norm |
| Diarization (meetings, podcasts) | `pyannote/speaker-diarization-3.1` |
| Anti-spoofing (replay / deepfake detection) | AASIST or RawNet2 |
| Tiny embedded (KWS + enrollment) | Titanet-Small (NeMo) |

## 陷
- **Channel mismatch。**مدل آموزش در VoxCeleb (ویڈیو وب) ≠ صدا تماس تلفنی──始终在目标频道上评估──
- **短 utterance。**测试音频低于3秒时,EER 会急剧变差──
- **带噪声的 enrollment。**یک ثبت نام شور 会污染 ancor。使用 ≥3 个干净样本并取平均。
- **跨条件固定阈值。**始终在来自目标域的持久的 dev set 上调值──
- **对未归一化 Embedding 使用 Cosine。**پیش از این L2 را عادی سازی کنید، در غیر این صورت شدت 会主导结果。

## تحویلش بده
保存为 `outputs/skill-speaker-verifier.md` انتخاب مدل٬ پروتکل ثبت نام٬ برنامه تنظیم حد و حفاظت از تقلب٬

## تمرین
1. **Easy。**运行 `code/main.py` ساخت سپیکر های مصنوعی ( پروفایل های مختلف صدا) ، ثبت نام و ثبت نام و لیست آزمایشی 100 جفت را بالا محاسبه کنید
2. **Medium。**در 30 条 VoxCeleb1 بیان  5 个扬声器 × 每人 6 条) 上使用SpeechBrain ECAPA──比较Cosine vs PLDA 的 EER──
3. **Hard。**استفاده کنید`pyannote.audio`构建完整注册 → diarize → چک کردن خط لوله──在 AMI dev 设 上评估 DER──

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| EER | 标题指标 | False Accept = False Reject 时的阈值。 |
| Verification | 1:1 | “这是 Alice 吗？” |
| Identification | 1:N | “是谁在说话？” |
| Open-set | 可能未知 | Test set 可以包含未 enrollment 的说话人。 |
| Enrollment | 注册 | 计算说话人的 reference Embedding。 |
| AAM-softmax | Loss | 带 additive angular margin 的 softmax；强制 cluster separation。 |
| PLDA | 经典 scoring | Probabilistic LDA；在 Embedding 之上做 likelihood-ratio scoring。 |
| DER | Diarization metric | Diarization Error Rate，即 miss + false alarm + confusion。 |

## 延伸阅读
- [Snyder et al. (2018). X-Vectors: Robust DNN Embeddings for Speaker Recognition](https://www.danielpovey.com/files/2018_icassp_xvectors.pdf) 经典 عمیق 论文。
- [Desplanques et al. (2020). ECAPA-TDNN](https://arxiv.org/abs/2005.07143) 20202026 سال的主导架构──
- [Chen et al. (2022). WavLM: Large-Scale Self-Supervised Pre-Training for Full Stack Speech Processing](https://arxiv.org/abs/2110.13900) با استفاده از SV و روزرسانی ستون فقرات SSL
- [Bredin et al. (2023). pyannote.audio 3.1](https://github.com/pyannote/pyannote-audio) 生产级日记化 + گنجاندن دسته بندی
- [VoxCeleb leaderboard (updated 2026)](https://www.robots.ox.ac.uk/~vgg/data/voxceleb/) 当前各模型的 EER 排名──
