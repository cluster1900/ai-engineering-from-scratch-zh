# متن به حرف (TTS)  از تاکترون تا F5 و کوکورو

> ASR 将语音反转为文本;TTS 将文本反转为语音──2026 年的技术分为三部分: متن → توکن, توکن → mel, mel → موج شکل──هر بخش دارای یک مدل默认 برای عملکرد در لپ تاپ های رایانه ای٬٬

**Type:** Build
**Languages:** Python, TypeScript
**先修要求:**مرحله 6 · 02 (اسپکتروگرام و Mel) ، مرحله 5 · 09 (Seq2Seq) ، مرحله 7 · 05 (ترانسفارمر کامل)
**Time:** ~75 minutes

## 问题

شما یک字符串:"لطفا به من یادآوری کنید که گیاهان را در ساعت 6 بعد از ظهر آبیارم". شما نیاز به یک سه ثانیه ای است که به طور طبیعی به نظر برسد، آیا پروسودی درست است، با استفاده از صوتی درست برای "بات" ارسال شود و می تواند در CPU بالای 300 ms در جریان باشد، به منظور پشتیبانی از دستیار语音 در زمان واقعی.

لوله لوله مدرن TTS به نظر می رسد به این شکل:

1. **Text frontend。**规范化文本(日期、数字、电子邮件),转换为 Phoneme یا زیرکلمه نشان,预测 prosody 特征。
2. **声学模型。**متن → طیف سنجی میل: تاکوترون 2 (2017) ، FastSpeech 2 (2020) ، VITS (2021) ، F5-TTS (2024) ، Kokoro (2024)
3. **Vocoder。**Mel → شکل موجها:¬WaveNet (2016) ، WaveRNN ، HiFi-GAN (2020) ، BigVGAN (2022) و همچنین صداهای کدک عصبی 2024+

تا سال 2026، با ظهور مدل های انتشار و تطابق جریان، تقسیم صوت + vokoder نامعلوم می شود. اما مدل های ذهنی سه بخش در حال آزمایش هنوز وجود دارد.

## 概念

![Tacotron, FastSpeech, VITS, F5/Kokoro side-by-side](../assets/tts.svg)

**Tacotron 2 (2017)。**Seq2seq:char-embedding → کدگر BiLSTM → توجه حساس به محل → کدگر LSTM autoregressive 输出 mel frames──慢(AR),长文本上不稳定──仍被作为基线引用──

**FastSpeech 2 (2020)。**غیر خودکشی―پیش بینی کننده طول مدت 输出每 Phoneme 获得多少 mel frame──1-pass,比 تاکوترون 快 10×──损失一些自然度(monotonic alignment),但到处都在使用──

**VITS (2021)。**通过 فرکانس نتیجه گیری 将 کدر + مدّت مبتنی بر جریان + vocoder HiFi-GAN 端到端联合训练。质量高,单模型。20222024年主导开源 TTS。变体:YourTTS(متعدد سخنران صفر شات)、XTTS v2(2024,Coqui)。

**F5-TTS (2024)。**基于流相对应的 Diffusion Transformer──自然 prosody, با استفاده از 5 秒参考音频 انجام کلون صدا صفر شات──2026 年开源 TTS 排行榜顶尖──335M پارامس──

**Kokoro (2024)。**小型(82M)、可在 CPU 上运行、实时使用场景下一流的 انگلیسی TTS──封闭词表、仅英文、apache-2.0──

**OpenAI TTS-1-HD, ElevenLabs v2.5, Google Chirp-3。**商业 state of the art──ElevenLabs v2.5 的 احساسات برچسب ها ((([همسنگ] ، "[خنده]") و صداهای شخصیت ها 在 2026 年 主导 аудио بوک تولید──

### Vocoder 演进

| Era | Vocoder | Latency | Quality |
|-----|---------|---------|---------|
| 2016 | WaveNet | 仅 offline | 发布时的 SOTA |
| 2018 | WaveRNN | ~realtime | good |
| 2020 | HiFi-GAN | 100× realtime | 接近人类 |
| 2022 | BigVGAN | 50× realtime | 可泛化到不同 speakers/langs |
| 2024 | SNAC, DAC (neural codecs) | 与 AR models 集成 | 离散 Token，比特效率高 |

تا سال 2026، اکثر مدل های "TTS" از متن تا مدل آخر موج شکل هستند؛ طیف میل یک نمایش داخلی است.

###  ارزیابی

- **MOS (Mean Opinion Score)。**. هنوز هم استاندارد طلاست . خیلی آهسته
- **CMOS (Comparative MOS)。**A-vs-B 偏好── هر条 نوتاسیون فواصل اعتماد 更紧──
- **UTMOS, DNSMOS。**无参考 عصبی MOS پیش بینی کنندگان 用于排行榜
- **CER (Character Error Rate) via ASR。**به عنوان یک پروکسی برای درک، از طریق Whisper، محاسبه و ورودی متن CER استفاده کنید.
- **SECS (Speaker Embedding Cosine Similarity)。**کلون صدا 质量。

کتابی از آزمون های پاک و تمیز بالا از سال 2026

| Model | UTMOS | CER (via Whisper) | Size |
|-------|-------|-------------------|------|
| Ground truth | 4.08 | 1.2% | — |
| F5-TTS | 3.95 | 2.1% | 335M |
| XTTS v2 | 3.81 | 3.5% | 470M |
| VITS | 3.62 | 3.1% | 25M |
| Kokoro v0.19 | 3.87 | 1.8% | 82M |
| Parler-TTS Large | 3.76 | 2.8% | 2.3B |


```figure
sp-tts-stack
```

## ساختش

### 步骤 1: واردات را تلفنیز کنید

```python
from phonemizer import phonemize
ph = phonemize("Hello world", language="en-us", backend="espeak")
# 'həloʊ wɜːld'
```

Phoneme is a general use bridge. اجتناب از وارد کردن متن خام به کیفیت سطح VITS.

### 步骤 2:运行 Kokoro(2026 CPU 默认)

```python
from kokoro import KPipeline
tts = KPipeline(lang_code="a")  # "a" = American English
audio, sr = tts("Please remind me to water the plants at 6 pm.", voice="af_bella")
# audio: float32 tensor, sr=24000
```

离线运行,单文件,82M پارامس

### مرحله 3: استفاده از کلون صدا 运行 F5-TTS

```python
from f5_tts.api import F5TTS
tts = F5TTS()
wav = tts.infer(
    ref_file="my_voice_5s.wav",
    ref_text="The quick brown fox jumps over the lazy dog.",
    gen_text="Please remind me to water the plants.",
)
```

传入一个 5 ثانیه参考片段及其转录;F5 会克隆 prosody 和 timbre。

### مرحله 4: از صفر پیاده سازی صداگر HiFi-GAN

خیلی بزرگ، نمیتونم توی اسکریپت آموزش بذارم، ولی شکلش اینه:

```python
class HiFiGAN(nn.Module):
    def __init__(self, mel_channels=80, upsample_rates=[8, 8, 2, 2]):
        super().__init__()
        # 4 upsample blocks, total 256x to go from mel-rate to audio-rate
        ...
    def forward(self, mel):
        return self.blocks(mel)  # -> waveform
```

訓練:عكس گرا بودن (تفرقه گر در پنجره های کوتاه) + بازسازی طیف فرعی Mel Loss + ویژگی های مطابقت Loss──已商品化使用 `hifi-gan`ننديا-نيمو، پليس هاي کنترل پيش از آموزش داده شده

### 步骤 5: خط لوله کامل (پسیدو کد)

```python
text = "Please remind me at 6 pm."
phones = phonemize(text)
mel = acoustic_model(phones, speaker=alice)      # [T, 80]
wav = vocoder(mel)                                # [T * 256]
soundfile.write("out.wav", wav, 24000)
```

## استفاده کن

سال ۲۰۲۶:

| Situation | Pick |
|-----------|------|
| 实时 English voice assistant | Kokoro (CPU) 或 XTTS v2 (GPU) |
| 从 5 s reference 进行 voice cloning | F5-TTS |
| 商业 character voices | ElevenLabs v2.5 |
| Audiobook narration | ElevenLabs v2.5 或 XTTS v2 + fine-tune |
| Low-resource language | 在 5–20 h target-lang data 上训练 VITS |
| Expressive / emotion tags | ElevenLabs v2.5 或 StyleTTS 2 fine-tune |

تا سال 2026:**F5-TTS 代表质量，Kokoro 代表效率**✿ مگر اینکه تو یک مورخ هستی، انتخاب نکن تاکوترون✿

## 陷

- **没有 text normalizer。**"دکتر اسمیت" 读作 "دکتر" 还是"Drive"؟"2026" 读作 "۲۲۶" 还是"۲ صفر ۲۶"?
- **OOV proper nouns。**"گومار" → "گيو-ماير"؟ براي توکن هاي نامعلوم 配备 fallback grapheme-to-phoneme model──
- **Clipping。**تولید Vocoder  بسیار کمی برش، اما نتیجه 时 mel مقیاس بندی نابرابری ممکن است بیش از ± 1.0──始终使用 `np.clip(wav, -1, 1)`
- **Sample-rate mismatch。**Kokoro 输出 24 kHz; your downstream pipeline 期望 16 kHz → نمونه مجدد,否则会出现

## تحویلش بده

保存为 `outputs/skill-tts-designer.md`◊ برای یک صدای مشخص٬ تاخیر و زبان هدف  طراحی یک لوله TTS٬

## تمرین

1. **Easy。**运行 `code/main.py` از لغات بازی 构建 Phoneme لغت, تخمین مدت هر Phoneme,并印一个假的"mel" جدول بندی
2. **Medium。**安装 Kokoro,分别使用语音 `af_bella`و`am_adam`合成同一句话──比较音频持续和主观质量──
3. **Hard。**录制一段你自己的5秒参考片段――使用F5-TTS کلون 它――报告引用和克隆输出 之间SECS――

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Phoneme | 声音单位 | 抽象声音类别；English 中有 39 个（ARPABet）。 |
| Duration predictor | 每个 Phoneme 持续多久 | Non-AR model output；每个 Phoneme 的整数 frames。 |
| Vocoder | Mel → waveform | 将 mel-spec 映射到 raw samples 的 Neural net。 |
| HiFi-GAN | 标准 vocoder | 基于 GAN；主导 2020–2024。 |
| MOS | 主观质量 | 来自 human raters 的 1–5 mean opinion score。 |
| SECS | Voice-clone metric | target 和 output speaker Embedding 之间的 cosine similarity。 |
| F5-TTS | 2024 开源 SOTA | Flow-matching Diffusion；zero-shot cloning。 |
| Kokoro | CPU English leader | 82M-param model，Apache 2.0。 |

## 延伸阅读

- [Shen et al. (2017). Tacotron 2](https://arxiv.org/abs/1712.05884) خط پایه بعد از 2 ثانیه
- [Kim, Kong, Son (2021). VITS](https://arxiv.org/abs/2106.06103) 端到端 مبتنی بر جریان
- [Chen et al. (2024). F5-TTS](https://arxiv.org/abs/2410.06885) 当前开源 سوتا♪
- [Kong, Kim, Bae (2020). HiFi-GAN](https://arxiv.org/abs/2010.05646) در سال 2026 هنوز در حال انتشار استفاده از vocoder。
- [Kokoro-82M on HuggingFace](https://huggingface.co/hexgrad/Kokoro-82M) 2024 TTS انگلیسی سازگار با پردازنده
