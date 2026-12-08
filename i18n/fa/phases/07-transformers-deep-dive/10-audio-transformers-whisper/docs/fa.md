# ترانسفورماتور های صوتی  معماری همس

> صدا فرکانس است 随着 زمان  تغییر شکل دادن به تصویرها。 همس زدن یک طیف می خورد و در متن می آید٬

**Type:** Learn
**Languages:** Python, Rust
**Prerequisites:** Phase 7 · 05 (Full Transformer), Phase 7 · 08 (Encoder-Decoder), Phase 7 · 09 (ViT)
**Time:** ~45 分钟

## مشکل

در Whisper (OpenAI، Radford و همکاران 2022) پیش از آن، پیشرفته ترین تشخیص خودکار صدا (ASR) به معنای wav2vec 2.0 و HuBERTخود نظارت شده ویژگی استخراج کنندگان اضافه شده با سر دقیق مرتب شده است.

وسهر کرد سه تا کار

1. **Train on everything。**از اینترنت گرفته شده 680,000 ساعت آدیوی ضعیف برچسب، پوشش 97 زبانها.
2. **Multi-task single model。**یک دیکودر از طریق توکن های کار 联合训练 نقل و نقل 翻訳 声 فعالیت تشخیص 语言 ID 和 زمان بندی ✿
3. **标准 encoder-decoder transformer。**کدرها استفاده از طیف نامه های Log-mail。 decoder 以 autoregressive 方式生成 نمادهای متن。 بدون vocoder، بدون CTC، بدون HMM。

结果:Whisper large-v3 نسبت به تلفظ ها٬ شور و صدا و بدون هیچ گونه اطلاعات مشخص شده 语言都很稳健──تا سال 2026، این در حال حاضر در هر دستیار صوتی منبع باز و اکثر دستیار صوتی تجاری است.

## مفهوم

![Whisper pipeline: audio → mel → encoder → decoder → text](../assets/whisper.svg)

### مرحله 1  نمونه مجدد + پنجره

آڈیو 为 16 kHz── کلیپ/پاد تا 30 ثانیه── حساب کردن طیف سنجی: 80 个 melbin,10 ms step → 约 3,000 فریم × 80 ویژگی──这是Whisper 看到的输入图片──

### مرحله 2  ستون خمینی

دو لایه کنوژن 3، هسته 3، مرحله 2، 3000 فریم را به 1500 کاهش می دهد

### مرحله 3  کدگر

یک کدگر 24 لایه (چوشتر) ترانسفارمر، پردازش 1500 مرحله زمان.

### مرحله 4  decoder

یک دیکوتر ترانسفارمر ۲۴ لایه است. این از توکن های خودروی در لغات BPE تولید می شود. این لغت مجموعه فوق العاده ای از لغات GPT-2 است و شامل تعداد کمی از توکن های ویژه خاص صوتی می شود.

### مرحله 5  توکن های وظیفه

ديكودر سریع از توکن هاي کنترل شروع ميکنه، به مدل بگو چيکار کنه:

```
<|startoftranscript|>  <|en|>  <|transcribe|>  <|0.00|>
```

یا

```
<|startoftranscript|>  <|fr|>  <|translate|>   <|0.00|>
```

模型就是按这种约定训练的──你通过前 控制任务──这相当于2026年指示调整,只是应用在演讲上──

### مرحله 6  output

جستجوی شعاع ((بایت 5)配合 log-prob حدبها`<|notimestamps|>`هر 0.02 ثانیه از صداي به صورت زماني مياد

### اندازه های همس

| Model | Params | Layers | d_model | Heads | VRAM (fp16) |
|-------|--------|--------|---------|-------|-------------|
| Tiny | 39M | 4 | 384 | 6 | ~1 GB |
| Base | 74M | 6 | 512 | 8 | ~1 GB |
| Small | 244M | 12 | 768 | 12 | ~2 GB |
| Medium | 769M | 24 | 1024 | 16 | ~5 GB |
| Large | 1550M | 32 | 1280 | 20 | ~10 GB |
| Large-v3 | 1550M | 32 | 1280 | 20 | ~10 GB |
| Large-v3-turbo | 809M | 32 | 1280 | 20 | ~6 GB（4-layer decoder） |

بزرگ-v3-turbo(2024) خواهد شد decoder از 32 لایه  کاهش به 4。解码 سرعت سریع 8×،WER بازگشت به کمتر از 1 个点。 این decode سرعت باز کردن 正是 Whisper-turbo 在 2026 سال تبدیل به عوامل صدا در زمان واقعی 默认选择的原因。

### همس زدن

- ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ 
- در واقع، این فیلم در زمان واقعی پخش می شود.`faster-whisper``WhisperX`) از طریق VAD + همپوشانی 补上流――
- 没有外部 chunking 时,不支持长形式的背景超过30s──实践中效果很好,因为人类语言在转录中很少需要长远的背景──

### 2026 منظره

| Task | Model | Notes |
|------|-------|-------|
| English ASR | Whisper-turbo, Moonshine | Moonshine 在 edge 上快 4× |
| Multilingual ASR | Whisper-large-v3 | 97 种语言 |
| Streaming ASR | faster-whisper + VAD | 可达到 150 ms latency targets |
| TTS | Piper, XTTS-v2, Kokoro | Encoder-decoder pattern，但形状类似 Whisper |
| Audio + language | AudioLM, SeamlessM4T | Text tokens + audio tokens 在一个 transformer 中 |


```figure
n5-mel-decode
```

## آن را بسازید

见 `code/main.py` ما آموزش نداریم Whisper  ما لوله ی طیف نامه ی لاگ میل + قالب بندی سریع کار نشان داده ایم.

### مرحله اول: ترکیب صدا

تولید یک نمونه 16 kHz , فرکانس 440 Hz , طول موج سینوس 1 ثانیه ,16000 نمونه

### مرحله دوم: طیف نامه ی Log-mail

 کامل میلم طیف  نیاز به FFT.`librosa`:

```python
def frame_signal(x, frame_size=400, hop=160):
    frames = []
    for start in range(0, len(x) - frame_size + 1, hop):
        frames.append(x[start:start + frame_size])
    return frames
```

فدراسیون = 25 ms,hop = 10 ms── با Whisper                                                                                                                                                                                                                                                       

### مرحله 3: تا 30 ثانیه

*سسسپر* *سسسپر* *سسسفر* *سسسفر* *سفر* *سفر* *سفر* *سفر* *سفر* *سفر* *سفر* *سفر* *سفر* *سفر* *سفر* *سفر* *سفر* *سفر***********************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************

### مرحله 4: ساخت توکن های فوری

```python
def whisper_prompt(lang="en", task="transcribe", timestamps=True):
    tokens = ["<|startoftranscript|>", f"<|{lang}|>", f"<|{task}|>"]
    if not timestamps:
        tokens.append("<|notimestamps|>")
    return tokens
```

اینم سطح کنترل کامل کار... یک پیش بند 4 توکن...

## ازش استفاده کن

```python
import whisper
model = whisper.load_model("large-v3-turbo")
result = model.transcribe("meeting.wav", language="en", task="transcribe")
print(result["text"])
print(result["segments"][0]["start"], result["segments"][0]["end"])
```

بيشتر از اين:

```python
from faster_whisper import WhisperModel
model = WhisperModel("large-v3-turbo", compute_type="int8_float16")
segments, info = model.transcribe("meeting.wav", vad_filter=True)
for s in segments:
    print(f"{s.start:.2f} - {s.end:.2f}: {s.text}")
```

**2026 年何时选择 Whisper：**

- استفاده از یک مدل برای ساخت ASR چند زبانی
- برای 杂、多样音频的稳健转录──
- تحقیق / نمونه اولیه ASR最快起点──

**何时选择别的方案：**

- لبه بالا از پخش دیرینتی فوق العاده پایین موسم در همان کیفیت پایین بهتر از همس
- 需要 <200 ms 的实时对话 AI使用专用流媒体 ASR──
- روزنامه سازی سخنران  همس نمی کنه این کار را می کنه 接上 pyannote。

## -باده

见 `outputs/skill-asr-configurator.md`◊ این مهارت 会为新语音应用 选择ASR مدل、解码参数 和预处理管道。

## تمرینات

1. **Easy。**运行 `code/main.py`❖ تایید 16 kHz、10 ms hop ∙ 1 ثانیه تعداد فریم سیگنال ∙ 100 فریم٬30 ثانیه ∙ 3000 فریم٬
2. **Medium。**استفاده کنید`numpy.fft`ساخت طیف کامل از پیام های ثبت شده`librosa.feature.melspectrogram(n_mels=80)`در اشتباهات عددی
3. **Hard。**实现 محور نتیجه گیری:将音频 切成 10 ثانیه پنجره، 2 ثانیه تداخل، برای هر قطعه 运行 همس،再合并 نقل قولها──测量与 5 分钟播客样本 单次处理相比的字错率──

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Mel spectrogram | “Audio image” | 2D representation：一个轴是 frequency bins，另一个轴是 time frames；每个 cell 是 log-scaled energy。 |
| Log-mel | “Whisper 看到的东西” | 经过 log 的 Mel spectrogram；近似人类对 loudness 的感知。 |
| Frame | “一个 time slice” | 25 ms 的 samples window；以 10 ms stride overlap。 |
| Task token | “speech 的 prompt prefix” | decoder prompt 中类似 `<\|transcribe\|>` / `<\|translate\|>` 的 special tokens。 |
| Voice activity detection (VAD) | “找到 speech” | 在 ASR 前移除 silence 的 gate；大幅降低 cost。 |
| CTC | “Connectionist Temporal Classification” | 用于 alignment-free training 的经典 ASR loss；Whisper 不使用它。 |
| Whisper-turbo | “小 decoder，完整 encoder” | large-v3 encoder + 4-layer decoder；解码快 8×。 |
| Faster-whisper | “生产 wrapper” | CTranslate2 reimplementation；int8 quantization；比 OpenAI reference 快 4×。 |

## خواندن بیشتر

- [Radford et al. (2022). Robust Speech Recognition via Large-Scale Weak Supervision](https://arxiv.org/abs/2212.04356) کاغذ همس
- [OpenAI Whisper repo](https://github.com/openai/whisper) کد مرجع + وزن مدل ها。阅读 `whisper/model.py`در حدود 400 خط از بالا به پایین می توان دید که Conv1D استیم + کدگر + کدگر
- [OpenAI Whisper — `whisper/decoding.py`](https://github.com/openai/whisper/blob/main/whisper/decoding.py) مراحل 56 中 شرحی از بیم جستجو + منطق کار نشان در اینجا;500 行,完全可读。
- [Baevski et al. (2020). wav2vec 2.0: A Framework for Self-Supervised Learning of Speech Representations](https://arxiv.org/abs/2006.11477) پیشگام؛ در برخی مناظر هنوز هم ویژگی های SOTA هستند.
- [SYSTRAN/faster-whisper](https://github.com/SYSTRAN/faster-whisper) بسته بندی تولید،比 مرجع 快 4×。
- [Jia et al. (2024). Moonshine: Speech Recognition for Live Transcription and Voice Commands](https://arxiv.org/abs/2410.15608) 2024 سال ASR دوستانه، شکل شبیه به همس زدن اما کوچکتر
- [HuggingFace blog — "Fine-Tune Whisper For Multilingual ASR with 🤗 Transformers"](https://huggingface.co/blog/fine-tune-whisper) دستور کار دقیق کنونیک، شامل فرای پردازنده طیف های مرادی و پردازش نشان زمان بندی
- [HuggingFace `modeling_whisper.py`](https://github.com/huggingface/transformers/blob/main/src/transformers/models/whisper/modeling_whisper.py) 完整实现 ((اینکودر٬ decoder٬ توجه متقابل٬ نسل) ،与本课的架构图对应──
