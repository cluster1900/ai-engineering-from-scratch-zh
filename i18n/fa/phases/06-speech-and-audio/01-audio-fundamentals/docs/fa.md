# 音频基础  波形、采样、Fourier Transform

> شکل های موج سیگنال خام هستند٬ طیف ها شکل نمایش هستند٬ ویژگی های میل برای شکل ML مناسب هستند٬ هر یک از خطوط لوله ASR و TTS مدرن از این مرحله عبور می کنند٬ و مرحله اول این است که نمونه گیری و Fourier را درک کنید٬

**类型：**学习
**语言：**پایتون، تایپ اسکریپت
**前置要求：**مرحله 1 · 06 (وکتورها و ماتریکها) ، مرحله 1 · 14 (概率分布)
**时间：**45 دقیقه

## 问题

麦克风会产生 یک سیگنال فشار در مقابل زمان. 您的神经网络 消耗器. 它们之间有一套约定, 一旦违反,就会产生无声的bug:模型 训练看起来正常但 WER 翻倍,或 TTS 发布后带有声,或语音克隆系统 记得麦克风而不是说话人.

هر خطا در سیستم های گفتاری به یکی از سه مشکل برمی گردد:

1. داده ها با چه نرخ نمونه ای ثبت شده، مدل انتظار چه چیزی دارد؟
2. سیگنال یا نه عرفی؟
3. شما در حال انجام نمونه های خام هستید، یا در حال انجام نمایش فرکانس؟

اگر این کارها را انجام دهید، بقیه بخش های مرحله 6 قابل پردازش هستند. حتی اگر به اشتباه صحبت کنید، حتی Whisper-Large-v4 هم نتیجه ی کثیف پیدا خواهد کرد.

## 概念

![Waveform, sampling, DFT, and frequency bins visualized](../assets/audio-fundamentals.svg)

**Waveform。** `[-1.0, 1.0]`یک بعدی فرش شناور. به ترتیب شماره نمونه.`t = n / sr`❖ یک کلیپ 16 kHz,10 ثانیه یک کلیپ است که شامل 160,000 تکه شناور است

**Sampling rate (sr)。**هر ثانیه چند نمونه...

| Rate | Use |
|------|-----|
| 8 kHz | Telephony、legacy VOIP。Nyquist 在 4 kHz，会损失辅音。ASR 中应避免。 |
| 16 kHz | ASR 标准。Whisper、Parakeet、SeamlessM4T v2 都使用 16 kHz。 |
| 22.05 kHz | 较旧 models 的 TTS vocoder training。 |
| 24 kHz | 现代 TTS（Kokoro、F5-TTS、xTTS v2）。 |
| 44.1 kHz | CD audio、music。 |
| 48 kHz | Film、pro audio、high-fidelity TTS（VALL-E 2、NaturalSpeech 3）。 |

**Nyquist-Shannon。** `sr`نرخ نمونه می تواند به طور مشخص بالاترین حد را نشان دهد`sr/2`...فریکوانسها`sr/2`边界是 *نیکست فرکانس*。高于نیکست انرژی会被 *aliased*,也就是折叠到更低的频率中,并污染信号──下样式 前始终需要低通过过──

**Bit depth。**16-bit PCM ((موقعه int16, محدوده ±32,767)) است.`soundfile`اینجوریه که میخوایم ببینیم، ولی آشکار می شه`[-1, 1]`در میان آرایه های float32

**Fourier Transform。**任意有限信号 都是不同频率的sinusoids 之和──对 `N`个 نمونه 计算 `N`个 پیچیده ی معادلات،也就是每个频率bin 一个.`bin k`映射到频率 `k · sr / N`Hz──Magnitude= این فرکانس بالا، طول آن، زاویه= مرحله

**FFT。**فرور سریع ترانسفر:当 `N`2 时, برای استفاده از DFT `O(N log N)`الگوریتم٬ هر کتابخانه صوتی 底层都使用FFT٬16 kHz٬ 下 1024 نمونه FFT 会给出512 个可用频箱,覆盖08 kHz,解析为15.6 Hz٬

**Framing + window。**ما نمی خواهیم برای کل کلپ FFT انجام دهیم. ما آن را به * فریم های بالای خود (با استفاده از 25 ms، 10 ms) تقسیم می کنیم. هر فریم را به تابع پنجره (Hann、Hamming) بر می داریم تا از بین بردن فرج غیرمسلسل، سپس برای هر فریم FFT انجام دهیم. این است که فرج فوریه کوتاه مدت (STFT) را تغییر دهیم.


```figure
mel-scale
```

## ساختش

### 步骤 1: خواندن کلیپ و رسم شکل موج

`code/main.py`فقط استفاده کن`wave`ماژول، برای حفظ دموکراسی 无依赖―― تولید محیط زیست شما استفاده می کنید `soundfile`یا`torchaudio.load`(两者都回归)`(waveform, sr)`دوتا:

```python
import soundfile as sf
waveform, sr = sf.read("clip.wav", dtype="float32")  # shape (T,), sr=int
```

### مرحله 2: از اصل اولي که موج سينوس را ترکیب مي کند

```python
import math

def sine(freq_hz, sr, seconds, amp=0.5):
    n = int(sr * seconds)
    return [amp * math.sin(2 * math.pi * freq_hz * i / sr) for i in range(n)]
```

16 kHz 下持续 1 秒的 440 Hz sine(کنسرت A) 16000 个浮──使用16 بایت پی سی ام کدگذاری،通过 `wave.open(..., "wb")`写入♪

### مرحله 3: دست نوشته حساب DFT

```python
def dft(x):
    N = len(x)
    out = []
    for k in range(N):
        re = sum(x[n] * math.cos(-2 * math.pi * k * n / N) for n in range(N))
        im = sum(x[n] * math.sin(-2 * math.pi * k * n / N) for n in range(N))
        out.append((re, im))
    return out
```

`O(N²)` برای `N=256`براي تایید صداي درست نيست ولي براي صداي واقعي نياز نداره`numpy.fft.rfft`یا`torch.fft.rfft`

### مرحله 4: پیدا کردن فرکانس غالب

شاخص اوج بُعد`k_star`映射到频率 `k_star * sr / N`◊ در 440 هرتز سینس 上运行时,应返回位于bin `440 * N / sr`. از اوج

### 步骤 5: نمایش نامگذاری

به شکل 10 kHz 采样 7 kHz سینوس ((نیکست = 5 kHz) ⋅7 kHz`10 − 7 = 3 kHz`◦ اوج FFT 会出现在3kHz──这是经典的代号演示,也是每个DAC/ADC 都配有墙低通过器的原因──

## استفاده کن

سال 2026 شما واقعا می توانید پرداخت کنید:

| Task | Library | Why |
|------|---------|-----|
| 读/写 WAV/FLAC/OGG | `soundfile`（libsndfile wrapper） | 最快、稳定、返回 float32。 |
| Resample | `torchaudio.transforms.Resample` 或 `librosa.resample` | 内置正确的 anti-aliasing。 |
| STFT / Mel | `torchaudio` 或 `librosa` | GPU-friendly；PyTorch ecosystem。 |
| Real-time streaming | `sounddevice` 或 `pyaudio` | Cross-platform PortAudio bindings。 |
| Inspect a file | `ffprobe` 或 `soxi` | CLI、快速、报告 sr/channels/codec。 |

قوانین تصمیم گیری:**先匹配 sample rate，再匹配其他任何东西**✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿

## تحویلش بده

保存为 `outputs/skill-audio-loader.md`◊ این مهارت به شما کمک می کند تا واردات صوتی را بررسی کنید آیا مطابق با انتظار مدل زیر است و اگر مطابق نباشد، نمونه درست را دوباره نمونه کنید.

## تمرین

1. **简单。**در 16 kHz 下合成 1 ثانیه 220 هرت + 440 هرت + 880 هرت 混合音──运行 DFT──确认 در کنسرهای پیش بینی 处有三峰──
2. **中等。**ضبط یک段 48 kHz、3 ثانیه از WAV خودتون 语音── استفاده `torchaudio.transforms.Resample`(带 ضد الیازن) نمونه پایین تا 16 kHz، سپس با استفاده از اعشاریه ساده (((هر سه نمونه 取一个) نمونه پایین تا 16 kHz――对两者做FFT──aliasing 出现在哪里?
3. **困难。**فقط استفاده کنید`math`و مرحله 3 DFT، از صفر ساخت STFT──چشم اندازه 400،پوش 160,چشم پنجره٬٬`matplotlib.pyplot.imshow`绘制 بزرگی ها٬ این است طیف نامه درس ۲٬

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Sample rate | 每秒多少个 samples | ADC 测量 signal 的 frequency，单位为 Hz。 |
| Nyquist | 你可以表示的最大 frequency | `sr/2`；高于它的能量会 alias 回低频。 |
| Bit depth | 每个 sample 的 resolution | `int16` = 65,536 levels；`float32` = `[-1, 1]` 中的 24-bit precision。 |
| DFT | sequences 的 Fourier Transform | `N` samples → `N` 个 complex frequency coefficients。 |
| FFT | 快速 DFT | `O(N log N)` algorithm，要求 `N` = 2 的幂。 |
| Bin | Frequency column | `k · sr / N` Hz；resolution = `sr / N`。 |
| STFT | Spectrogram 的底层机制 | 随时间进行 framed + windowed FFT。 |
| Aliasing | 奇怪的 frequency 幽影 | 高于 Nyquist 的能量镜像到更低 bins。 |

## 延伸阅读

- [Shannon (1949). Communication in the Presence of Noise](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf) نظریه نمونه گیری 背后的论文。
- [Smith — The Scientist and Engineer's Guide to Digital Signal Processing](https://www.dspguide.com/ch8.htm) 免费、经典的DSP 教科书──
- [librosa docs — audio primer](https://librosa.org/doc/latest/tutorial.html) 带代码的实用走廊──
- [Heinrich Kuttruff — Room Acoustics (6th ed.)](https://www.routledge.com/Room-Acoustics/Kuttruff/p/book/9781482260434) برای درک اینکه چرا صداهای دنیای واقعی نه منابع سینوسایدی پاک هستند.
- [Steve Eddins — FFT Interpretation notebook](https://blogs.mathworks.com/steve/2020/03/30/fft-spectrum-and-spectral-densities/) با استفاده از 10 دقیقه تا فرکانس پاک کردن
