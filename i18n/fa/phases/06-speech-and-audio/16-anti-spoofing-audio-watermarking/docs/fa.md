# 语音反欺骗与音频水印  ASVspoof 5, AudioSeal, WaveVerify

> سرعت بالای سیستم های صوتی در تولید سال 2026 به وسیله دفاعی به سرعت فراتر رفته است. دو چیز نیاز دارد: یک دستگاه آزمایش صوتی واقعی و یک دستگاه آزمایش صوتی جعلی (AASIST، RawNet2) و یک آبیاری که می تواند فشرده و ویرایش شود (AudioSeal) ، هر دو باید به اینترنت برسد، در غیر این صورت باید به اینترنت استفاده نکنید.

**Type:** Build
**Languages:** Python, TypeScript
**先修要求：**مرحله 6 · 06 (تعرف بر سخنرانان) ، مرحله 6 · 08 (کلون صدا)
**Time:** ~75 minutes

## 问题

سه دسته دفاع مرتبط:

1. **Anti-spoofing / deepfake detection.**给定一段音频, آیا این مصنوعی است یا واقعی؟ASVspoof معیارها(ASVspoof 2019 → 2021 → 5)
2. **Audio watermarking.**در تولید صوتی频中Embedding signal unintelligible,检测器 بعد می توان آن را提取──AudioSeal(Meta) و WavMark 是开放选项──
3. **Authenticated provenance.**برای صوتی فایل ها و متاداتا  انجام واژگان افزوده شده.

تشخیص 处理不配合的对抗者── watermarking 处理合规性,AI 生成的音频应被识别为此类音频──2026年两者都必需──

## 概念

![Anti-spoofing vs watermarking vs provenance — 三层防御](../assets/spoofing-watermark.svg)

### ASVspoof 5  معیار 2024-2025

مقایسه با نسخه قبلی, بزرگترین تغییر:

- **Crowdsourced data**(不是录音棚干净数据) 现实条件――
- **~2000 speakers**(قبل از حدود 100)
- **32 个 attack algorithms.**TTS + تبدیل صدا + اختلال در مقابل
- **Two tracks.**اقدامات ضد (CM) 独立检测;面向生物识别系统的 ساختگی-مضبوط ASV (SASV) ⋅

ASVspoof 5 上 上的 state-of-the-art: ~7.23% EER。 مقارن با ASVspoof قدیمی 2019 LA:0.42% EER。真实世界部署:预计野外片段上 EER 为 5-10%。

### AASIST و RawNet2  检测模型家族

**AASIST**(2021,持续更新到2026) ・ 在 طیف خاصیت 上使用图表注意──当前是 ASVspoof 5 مقابله 任务的SOTA──

**RawNet2.**基于 خام waveform convolutional front-end + TDNN backbone──简单的基线;经过细调 之后仍有竞争力──

**NeXt-TDNN + SSL features.**2025 变体:ECAPA-style + WavLM ویژگی های + از دست دادن فوکال.

### آڈیو سیال  2024 سال默认 آبی نشان

Meta **AudioSeal**(۲۰۲۴ سال 1 月,v0.2 سال 12 月) ✿

- **Localized.**以 16 kHz 采样分辨率 ((1/16000s) از هر نقطه آب
- **Generator + detector jointly trained.**ژنراتور 学会 ایمبدن غیر قابل شنوایی سیگنال; دیتکتور 学会在增强中 后找到它──
- **Robust.**能经受 MP3 / AAC 压缩、EQ、速度 تغییر ±10%、噪音混合 +10 dB SNR。
- **Fast.**رادتر به صورت 485× زمان واقعی 运行;比 WavMark 快 1000×。
- **Capacity.**16 بایت فایدل (۱۶ بایت) ((可编码 مدل ID٬ نسل زمان مهر٬ کاربر ID)

### WavMark

AudioSeal 之前的开放基线──شبکه عصبی قابل برگشت،32 بیت/ ثانیه──问题:

- هم زماني با نیروی خام 很慢──
-  可被高斯噪音或MP3 压缩移除──
- . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

### WaveVerify ((2025 سال 7 月)

解决 AudioSeal's weaknesses,especially temporal manipulations(reversal, speed)  استفاده از مبتنی بر FiLM's generator + Mixture-of-Experts detektor──在标准攻击上与 AudioSeal 竞争;能处理时间编辑──

### کمبود در استفاده از مخالفان

از آدیومارک بنچ: "در زیر تغییر سرعت، تمام آبی نشان ها دقت بازیابی بیت را زیر 0.6 نشان می دهند، که نشان دهنده حذف تقریبا کامل است". **Pitch-shift 是通用攻击。**سال 2026 هیچ آبیاری نمی تواند به طور کامل مقاومت کند.

### C2PA / ابتکار مصداقیت محتوا

نه ML 技术، بلکه یک قالب آشکار است.                                                                                                                                                                                                                                                          


```figure
v4-audio-watermark
```

## ساختش

### مرحله اول: یک دستگاه ساده ی تشخیص دهنده ویژگی های طیف (spectral feature detector)

```python
def spectral_rolloff(spec, percentile=0.85):
    cum = 0
    total = sum(spec)
    if total == 0:
        return 0
    threshold = total * percentile
    for k, v in enumerate(spec):
        cum += v
        if cum >= threshold:
            return k
    return len(spec) - 1

def is_suspicious(audio):
    spec = magnitude_spectrum(audio)
    rolloff = spectral_rolloff(spec)
    return rolloff / len(spec) > 0.92
```

گفتار مصنوعی معمولا دارای انرژی بسیار بالا است.

### 步骤 2: AudioSeal ایمبید + تشخیص

```python
from audioseal import AudioSeal
import torch

generator = AudioSeal.load_generator("audioseal_wm_16bits")
detector = AudioSeal.load_detector("audioseal_detector_16bits")

audio = load_wav("generated.wav", sr=16000)[None, None, :]
payload = torch.tensor([[1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0]])
watermark = generator.get_watermark(audio, sample_rate=16000, message=payload)
watermarked = audio + watermark

result, decoded_payload = detector.detect_watermark(watermarked, sample_rate=16000)
# result: float in [0, 1] — probability of watermark presence
# decoded_payload: 16 bits; match against embedded payload
```

### 步骤 3: ارزیابی  EER

```python
def eer(real_scores, fake_scores):
    thresholds = sorted(set(real_scores + fake_scores))
    best = (1.0, 0.0)
    for t in thresholds:
        far = sum(1 for s in fake_scores if s >= t) / len(fake_scores)
        frr = sum(1 for s in real_scores if s < t) / len(real_scores)
        if abs(far - frr) < best[0]:
            best = (abs(far - frr), (far + frr) / 2)
    return best[1]
```

### مرحله 4: تولید

```python
def safe_tts(text, voice, clone_reference=None):
    if clone_reference is not None:
        verify_consent(user_id, clone_reference)
    audio = tts_model.synthesize(text, voice)
    audio_with_wm = audioseal_embed(audio, payload=build_payload(user_id, model_id))
    manifest = c2pa_sign(audio_with_wm, user_id, timestamp=now())
    return audio_with_wm, manifest
```

هر بار تولید می شود شامل: 1) آبی نشان، 2) دستخط شده اعلامیه، 3) مطابق با دفتر چک نگه داری

## استفاده کن

| Use case | Defense |
|----------|---------|
| 上线 TTS / voice cloning | 每个输出都Embedding AudioSeal（不可协商） |
| Biometric voice unlock | AASIST + ECAPA ensemble；liveness challenge |
| Call-center fraud detection | 对 20% 的来电样本运行 AASIST |
| Podcast authenticity | 上传时进行 C2PA signing，若为 AI-generated 则使用 AudioSeal |
| Research / training detectors | ASVspoof 5 train/dev/eval sets |

## 陷

- **Watermark 从未被 detector 运行检测。**هيچ معناي نداره.
- **Detection 没有 calibration。**در ASVspoof LA 上训练的AASIST会过;真世界准确率下降――针对你的域做校准――
- **Pitch-shift gap.**激进的音速转移 会移除大多数 آبی نشانها―― آماده تشخیص سقوط―
- **Metadata strip-and-rehost.**C2PA                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           
- **把 liveness 当成 detection。**要求用户说一个随机短语──它能阻止重播攻击,但不能阻止实时克隆──

## تحویلش بده

保存为 `outputs/skill-spoof-defender.md`◊ برای ژن صدا 部署 انتخاب مدل تشخیص٬ آبی نشان٬ مانیست منبع و کتاب بازی عملیاتی

## تمرین

1. **Easy.**运行 `code/main.py`。 در صوتی مصنوعی 上使用 آشکارساز بازی + آبنمار بازیچسباندن/ تشخیص
2. **Medium.**نصب کردن`audioseal`, در TTS 输出中درانداستن 16 بیت بار مفید,再重新解码──用噪声破坏音频并测量Bit Recovery Accuracy──
3. **Hard.**در ASVspoof 2019 LA 上 fine-tune 一个 RawNet2 或 AASIST──测量 EER──在一组持续的 F5-TTS 生成片段上测试,观察 OOD کشف 如何退化──

## 关键术语

| Term | 人们怎么说 | 它实际是什么意思 |
|------|-----------------|-----------------------|
| ASVspoof | benchmark | 两年一次的 challenge；2024 = ASVspoof 5。 |
| CM (countermeasure) | Detector | Classifier：真实语音 vs synthetic / converted。 |
| SASV | Speaker verif + CM | 集成的 biometric + spoof detection。 |
| AudioSeal | Meta watermark | Localized，16-bit payload，比 WavMark 快 485×。 |
| Bit Recovery Accuracy | Watermark survival | 攻击后恢复的 payload bits 比例。 |
| C2PA | Provenance manifest | 关于创建 / 作者身份的加密 metadata。 |
| AASIST | Detector family | 基于 graph-attention 的 anti-spoofing SOTA。 |

## 延伸阅读

- [Todisco et al. (2024). ASVspoof 5](https://dl.acm.org/doi/10.1016/j.csl.2025.101825) 当前 بنچمارک
- [Defossez et al. (2024). AudioSeal](https://arxiv.org/abs/2401.17264) 默认 آبیاری
- [Chen et al. (2025). WaveVerify](https://arxiv.org/abs/2507.21150) 面向时代攻击的Moe探测器──
- [Jung et al. (2022). AASIST](https://arxiv.org/abs/2110.01200) ستون فقرات تشخیص SOTA
- [AudioMarkBench (2024)](https://proceedings.neurips.cc/paper_files/paper/2024/file/5d9b7775296a641a1913ab6b4425d5e8-Paper-Datasets_and_Benchmarks_Track.pdf) ارزیابی ثبات¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- [C2PA specification](https://c2pa.org/specifications/specifications/) نمایشگر اصل 格式。
