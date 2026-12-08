# طیف ها، مقیاس مل و ویژگی های صوتی

> 梅尔频谱图 (Mel spectrogram) 图像:横轴为时间、纵轴为频率,并且频率分盒根据梅尔刻度, 梅尔尺度) 分分,以贴合人耳对高音的感知. 对于数梅尔频谱图是语音和音频模型最常用的固定前端,不过也有部分模型直接从原始波形学习,因此前端必须与下游模型匹配.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 01 (Audio Fundamentals)
**Time:** ~45 分钟

## 问题

يه کليپ 10 ثانيه 16 کيلو هرتز رو بردار اين 160 هزار تا فلوت است`[-1, 1]`، و تقریبا با برچسب "گوز زدن سگ" یا "کلمه گربه" 完全不相关―― شکل موج خام 包含信息, اما شکل مدل 很难轻松提取── دو فونیم مشابه حتی فقط به فاصله 100 ms, نمونه خام نیز کاملا متفاوت خواهد بود.

طیف سنجی  حل این مشکل می کند. این به طور کلی به جزئیات زمان که درک انسان نادیده می گیرد (مینیکرو ثانیه) محدود می شود و ساختار توجه درک را حفظ می کند (که کدام فرکانس ها انرژی دارند و چگونه این انرژی ها در پنجره زمانی حدود 1025 ms تغییر می کنند).

طیف فرکانسی مل  پیشرفت بیشتر. انسان با توجه به تعداد، ارتفاع درک: 100 هرتس در مقابل 200 هرتس در برابر 1000 هرتس در مقابل 2000 هرتس است.

## 概念

![Waveform to STFT to mel spectrogram to MFCC ladder](../assets/mel-features.svg)

**STFT (Short-Time Fourier Transform).**برای هر فریم، FFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HFT، HF، HFT، HFT، HF، HFT، HF، H`(n_frames, n_freq_bins)`‫این طیف توست

**Log-magnitude.**اندازه خام 跨越 5-6 个量级──使用 `log(|X| + 1e-6)`یا`20 * log10(|X|)`برای فشرده سازی دامنه پویا. هر خط تولید از حجم تراشه استفاده می کند نه حجم خام.

**Mel scale.**تردد در میان Hz`f`از طریق$m = 2595 \cdot \log_{10}(1 + f / 700)$映射到 mel `m`◊ این نقشه در 1 kHz زیر: ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊                                                                                                                                                                                                      

**Mel filterbank.**یک گروه در مقیاس mel بالا و بالا از فاصله های ردیف فیلترهای مثلث. هر فیلتر مجموعه وزن شده ففت های همسایه است.

**Log-mel spectrogram.** `log(mel_spec + 1e-10)`✿ ✿ Whisper ✿ Parakeet ✿ SeamlessM4T ✿ 2026 سال عمومی استفاده از آڈیو در حال حاضر

**MFCCs.**取 log-mail spectrogram,应用 DCT(نوع دوم) ، حفظ 13 个系数──它将去相关功能并进一步缩小──大约2015年之前一直是主导功能,之后基于原始log-mels的CNNs/Transformers 赶到了上来──它仍然用于扬声器识别(x-vectors, ECAPA) 

**Resolution trade.**FFT بزرگتر = رزولوشن فرکانس بهتر، اما رزولوشن زمان کمتر──25 ms / 10 ms 是 صوتی-ML 默认值;音乐使用 50 ms / 12.5 ms; انتقال تشخیص(گرنج ها، پلاسیو) استفاده 5 ms / 2 ms──


```figure
spectrogram-window
```

## ساختش

### مرحله 1: برای شکل

```python
def frame(signal, frame_len, hop):
    n = 1 + (len(signal) - frame_len) // hop
    return [signal[i * hop : i * hop + frame_len] for i in range(n)]
```

یک کلیپ 10 ثانیه 16 کیلو هرتز`frame_len=400, hop=160`时会产生 998 个框

### 步骤 2: پنجره Hann

```python
import math

def hann(N):
    return [0.5 * (1 - math.cos(2 * math.pi * n / (N - 1))) for n in range(N)]
```

در FFT  قبل از هر عنصر به صورت فاز.

### مرحله 3: شدت STFT

```python
def stft_magnitude(signal, frame_len=400, hop=160):
    win = hann(frame_len)
    frames = frame(signal, frame_len, hop)
    return [magnitudes(dft([w * s for w, s in zip(win, f)])) for f in frames]
```

تولید استفاده`torch.stft`یا`librosa.stft`(FFT پشتیبانی شده ٬ متریزه شده) ٬ این حلقه برای آموزش استفاده می شود؛ آن را در`code/main.py`وسط کوتاه بالا

### مرحله 4: فلتر بانک

```python
def hz_to_mel(f):
    return 2595.0 * math.log10(1.0 + f / 700.0)

def mel_to_hz(m):
    return 700.0 * (10 ** (m / 2595.0) - 1)

def mel_filterbank(n_mels, n_fft, sr, fmin=0, fmax=None):
    fmax = fmax or sr / 2
    mels = [hz_to_mel(fmin) + (hz_to_mel(fmax) - hz_to_mel(fmin)) * i / (n_mels + 1)
            for i in range(n_mels + 2)]
    hzs = [mel_to_hz(m) for m in mels]
    bins = [int(h * n_fft / sr) for h in hzs]
    fb = [[0.0] * (n_fft // 2 + 1) for _ in range(n_mels)]
    for m in range(n_mels):
        for k in range(bins[m], bins[m + 1]):
            fb[m][k] = (k - bins[m]) / max(1, bins[m + 1] - bins[m])
        for k in range(bins[m + 1], bins[m + 2]):
            fb[m][k] = (bins[m + 2] - k) / max(1, bins[m + 2] - bins[m + 1])
    return fb
```

در`n_fft=400`وقتي که 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا از اون 80 تا که اون 80 تا از اون 80 تا اون`(80, 201)`ماتریکس`(n_frames, 201)`اندازه STFT به اندازه انتقالش، قابل بدست آوردن است`(n_frames, 80)`از طیف های مل

### مرحله 5: log-mel

```python
def log_mel(mel_spec, eps=1e-10):
    return [[math.log(max(v, eps)) for v in frame] for frame in mel_spec]
```

常见替代方案:`librosa.power_to_db`(دبای استاندارد شده مرجع)`10 * log10(power + eps)`✿ همسری استفاده از کلیپ پیچیده تر + عادی سازی مثال ها ✿`log_mel_spectrogram`)

### مرحله 6: MFCC ها

```python
def dct_ii(x, n_coeffs):
    N = len(x)
    return [
        sum(x[n] * math.cos(math.pi * k * (2 * n + 1) / (2 * N)) for n in range(N))
        for k in range(n_coeffs)
    ]
```

برای هر فریم لوق-میل  استفاده از DCT، حفظ کنید قبل از 13 ٪ کوفیتین.

## استفاده کن

سال 2026:

| Task | Features |
|------|----------|
| ASR (Whisper, Parakeet, SeamlessM4T) | 80 log-mels, 10 ms hop, 25 ms window |
| TTS acoustic model (VITS, F5-TTS, Kokoro) | 80 mels, 5–12 ms hop，用于精细 temporal control |
| Audio classification (AST, PANNs, BEATs) | 128 log-mels, 10 ms hop |
| Speaker embedding (ECAPA-TDNN, WavLM) | 80 log-mels 或 raw-waveform SSL |
| Music (MusicGen, Stable Audio 2) | EnCodec discrete tokens（不是 mels） |
| Keyword spotting | 40 MFCCs，用于 tiny devices |

经验法则:**如果你不是在处理 music，就从 80 log-mels 开始。**هر طرفي که بايد مسئولیت رو تحمل کنه

## سال 2026 هنوز وارد پشه تولید خواهد شد

- **Mel count mismatch.**استفاده از 80 میلیمتر  تمرین، استفاده از 128 میلیمتر نتیجه گیری.
- **Sample-rate mismatch upstream.**در 22.05 kHz  محاسبه شده میله با 16 kHz متفاوت است.
- **dB vs log.***سسسس *توقعات log-mel، نه dB-mel* *کدام خط لوله های HF خودآگاه خواهند شد *کد سفارشی شما *نه*
- **Normalization drift.**訓練时使用每表表正常化,Inference 时使用全球正常化──这是让WER 翻倍的生产错误──
- **Leakage from padding.**برای پایان کلپ، پر کردن صفر در فریم های عقب تولید می شود.

## تحویلش بده

保存为 `outputs/skill-feature-extractor.md`◊ این مهارت خواهد بود برای یک مدل مشخص هدف  انتخاب نوع ویژگی ٬ تعداد ایمیل٬ فریم / هپ و نرمال سازی ◊

## تمرین

1. **Easy.**运行 `code/main.py`△ آن را به یک چرب می گرداند (در فرکانس از 200 → 4000 هرتس) ، و در هر فریم از هر آرگ ماکس می پرینتر می کند.
2. **Medium.**استفاده کنید`{40, 80, 128}`در وسط`n_mels`و`{200, 400, 800}`در وسط`frame_len`重新运行―― محور زمان اندازه گیری بالا در حد بلند بیند برد٬ کدام ترکیب بهترین شکل را حل می کند؟
3. **Hard.**实现 `power_to_db`,并比较 AudioMNIST 上 کوچک طبقه بندی CNN استفاده از زیر输入时的ASR دقت:(a) خام log-mel,(b) 带 `ref=max`از dB-mel, ((ج) MFCC-13 + دلتا + دلتا-دلتا―― گزارش دقت بالا-۱٬

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Frame | 一个 slice | 输入给一次 FFT 的 25 ms waveform chunk。 |
| Hop | Stride | 相邻 frames 之间的 samples；10 ms 是 ASR 默认值。 |
| Window | Hann/Hamming 那类东西 | 逐点 multiplier，将 frame 边缘渐变到零。 |
| STFT | Spectrogram generator | Framed + windowed FFT；产生 time × frequency Matrix。 |
| Mel | Warped frequency | 对数感知 scale；`m = 2595·log10(1 + f/700)`。 |
| Filterbank | 那个 Matrix | 将 STFT 投影到 mel bins 的 triangular filters。 |
| Log-mel | Whisper 的 input | `log(mel_spec + eps)`；在 2026 年已标准化。 |
| MFCC | Old-school feature | log-mel 的 DCT；13 个 coeffs，去相关。 |

## 延伸阅读
- [Davis, Mermelstein (1980). Comparison of parametric representations for monosyllabic word recognition](https://ieeexplore.ieee.org/document/1163420) MFCC 论文。
- [Stevens, Volkmann, Newman (1937). A Scale for the Measurement of the Psychological Magnitude Pitch](https://pubs.aip.org/asa/jasa/article-abstract/8/3/185/735757/) ابتدايي مقیاس ميل
- [OpenAI — Whisper source, log_mel_spectrogram](https://github.com/openai/whisper/blob/main/whisper/audio.py) 阅读 اجرای مرجعیه¬¬
- [librosa feature extraction docs](https://librosa.org/doc/main/feature.html) `mfcc``melspectrogram`و اشاره به پنجره ها
- [NVIDIA NeMo — audio preprocessing](https://docs.nvidia.com/deeplearning/nemo/user-guide/docs/en/main/asr/asr_all.html#featurizers) به منظور تولید در مقیاس لوله مدل های Parakeet + Canary
