# همس زدن  معماری و تنظیم دقیق

> Whisper یک ترانسفورمتر ژله ای ژله ای 30 ثانیه ای است که در 680k ساعت آموزش دیده است.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 04 (ASR), Phase 5 · 10 (Attention), Phase 7 · 05 (Full Transformer)
**Time:** ~75 分钟

## مشکل

Whisper توسط OpenAI در ماه سپتامبر سال 2022 منتشر شد، اولین مدل ASR برای تحویل شکل کالاها بود: آڈیو را پیوند دهید، متن دریافت کنید، پشتیبانی از 99 زبان، برای صدای قوی، قابل استفاده در لپ تاپ. تا سال 2024، OpenAI نسخه های بزرگ V3 و Turbo را منتشر کرده است. تا سال 2026، Whisper از نقل پادکست به دستیاران صوتی و به پایه های پیش فرض زیرنویس های یوتیوب است.

اما همسفر نیست که همیشه در جعبه سیاه استفاده شود. تغییر دامنه می تواند آن را بکشاند.

1. اون در داخل اون هست
2. چطور درست به اون پخش و پخش صداي طولانی رو بده؟
3. چه وقت خوب است و چطور خوب است؟

## مفهوم

![Whisper encoder-decoder, tasks, chunked inference, fine-tune](../assets/whisper.svg)

**Architecture。**标准 ترانسفورماتور کدگر-دکودر

- ورودی: 30 ثانیه طیف نامه ی log-mail، 80 میلیمتر، 10 ms hop → 3000 فریمها
- کدگر:conv-downsample (خطای 2) + `N`بلوک های ترانسفورماتور... به لایه های بزرگ... ۳: ۳۲... ۱۲۸۰... ۲۰ سر...
- کدگر:带 causal selfattn + برای تولید کدگر انجام crossattn `N`بلوک های ترانسفورماتورها٬
- محصول: پوشش 51،865 توکن از توکن های BPE

در big-v3 1.55B پارامترها وجود دارد.

**Prompt format。**Whisper یک پیامک توسط دیکوتر است در میان نماد های ویژه  کنترل مدل چند وظیفه:

```
<|startoftranscript|><|en|><|transcribe|><|notimestamps|> Hello world.<|endoftext|>
```

- `<|en|>`: زبان برچسب;指明音频中所言的语言──省略时 Whisper 会先检测语言──
- `<|transcribe|>`یا`<|translate|>`:task tag;以源语言转写语音,或将其翻译为英文文本。
- `<|notimestamps|>`:跳过字级时刻标签 ((更快) 』

سریع اجازه دهید یک مدل بتواند کارهای زیادی را انجام دهد.`<|en|>`改成 `<|fr|>`، آن را به فرانسه ترجمه می کند

**30-second window。**همه چیز در 30 ثانیه ثابت می شود. کلیپ های طولانی تر نیاز به شکستن دارند. کلیپ های کوتاه تر نیاز به پدیدار دارند. ویندوز نیست که در حال پخش است. این دلیل وجود WhisperX است.

**Log-mel normalization。** `(log_mel - mean) / std`، از جمله آمار از Whisper  خود آموزش کورپوس. شما باید از Whisper پیش پردازش استفاده کنید.`whisper.audio.log_mel_spectrogram`), بجای `librosa.feature.melspectrogram`

### انواع در سال 2026

| Variant | Params | Latency (A100) | WER (LibriSpeech-clean) |
|---------|--------|----------------|------------------------|
| Tiny | 39M | 1× realtime | 5.4% |
| Base | 74M | 1× | 4.1% |
| Small | 244M | 1× | 3.0% |
| Medium | 769M | 1× | 2.7% |
| Large-v3 | 1.55B | 2× | 1.8% |
| Large-v3-turbo | 809M | 8× | 1.58% |
| Whisper-Streaming (2024) | 1.55B | streaming | 2.0% |

### تنظیم دقیق

جریان کار کنونیکی سال 2026:

1. 收集 10100 小时目标领域 صوتی,并配有一致的抄录──
2. استفاده کنید`transformers.Seq2SeqTrainer`،带`generate_with_loss`تماس مجدد
3. پارامتر-ثابت: در لایه های توجه`q_proj``k_proj``v_proj`上使用LORA,可将GPU حافظه 降低4×,WER 代价 <0.3──
4. اگه فقط 10 ساعت باشه، کدر رو منجمد کن
5. استفاده از Whisper  خودتون Tokenizer 和 فورمات فوری;绝不要替换 Tokenizer。

社区结果: در 20 ساعت طب پرتاب بالا تنظیم متوسط، می کند WER بالا طب پرتاب بالا از 12٪  کاهش به 4.5%


```figure
sp-asr-attention
```

## آن را بسازید

### مرحله اول: 直接运行 همس

```python
import whisper
model = whisper.load_model("large-v3-turbo")
result = model.transcribe(
    "clip.wav",
    language="en",
    task="transcribe",
    temperature=0.0,
    condition_on_previous_text=False,  # prevents runaway repetition
)
print(result["text"])
for seg in result["segments"]:
    print(f"[{seg['start']:.2f}–{seg['end']:.2f}] {seg['text']}")
```

شما باید همیشه کلیدهای پیش فرض را پوشش دهید:`temperature=0.0`(نمونه گیری 默认是 0.0 → 0.2 → 0.4 ... زنجیره برگشت)`condition_on_previous_text=False`(مصیبت هالوسیناسیون در رده بندی رو به رو) و`no_speech_threshold=0.6`(دستشکن سکوت)

### مرحله دوم: شکل طولانی قطعه ای

```python
# whisperx is the 2026 reference for long-form with word-level timestamps
import whisperx
model = whisperx.load_model("large-v3-turbo", device="cuda", compute_type="float16")
segments = model.transcribe("1hour.mp3", batch_size=16, chunk_size=30)
```

WhisperX 添加了 (1) Silero VAD گاتینگ،(2) 通过 wav2vec 2.0 انجام خط بندی در سطح کلمه،(3) 通过 `pyannote.audio`انجام روزانه سازی. این یک کارزار برای تولید نسخه های نسخه ای در سال 2026 است.

### مرحله 3: استفاده از LoRA fine-tune

```python
from transformers import WhisperForConditionalGeneration, WhisperProcessor
from peft import LoraConfig, get_peft_model

model = WhisperForConditionalGeneration.from_pretrained("openai/whisper-large-v3-turbo")
lora = LoraConfig(
    r=16, lora_alpha=32, target_modules=["q_proj", "v_proj"],
    lora_dropout=0.1, bias="none", task_type="SEQ_2_SEQ_LM",
)
model = get_peft_model(model, lora)
# model.print_trainable_parameters()  -> ~3M trainable / 809M total
```

سپس از استاندارد Trainer استفاده کنید.

### مرحله 4: هر طبقه از دانش آموخته شده رو چک کنید

```python
# Grab cross-attention weights during decode to see what the decoder attends to.
with torch.inference_mode():
    out = model.generate(
        input_features=features,
        return_dict_in_generate=True,
        output_attentions=True,
    )
# out.cross_attentions: layer × head × step × src_len
```

با استفاده از نقشه گرما قابل مشاهده، شما می بینید که مراحل کدگر را در چارچوب های کدگر بررسی می کنید تا یک خط خط خط را شکل دهید.

## ازش استفاده کن

دسته ۲۰۲۶:

| Situation | Pick |
|-----------|------|
| 通用 English，offline | 通过 `whisperx` 使用 Large-v3-turbo |
| Mobile / edge | Whisper-Tiny quantized (int8) 或 Moonshine |
| Multilingual long-form | Large-v3 via `whisperx` + diarization |
| Low-resource language | 用 LoRA fine-tune Medium 或 Turbo |
| Streaming（2 s latency） | Whisper-Streaming 或 Parakeet-TDT |
| Word-level timestamps | WhisperX（通过 wav2vec 2.0 forced alignment） |

`faster-whisper`(CTranslate2 backend) در سال 2026 سریعترین زمان اجرا CPU + GPU است، نسبت به وانیل 快 4×،输出 مشابه.

## خطرهایی که هنوز در سال 2026 وجود دارند

- **Hallucinated text on silence。**Whisper 基于字幕 训练,包含 "شکریہ برای تماشا!"、" اشتراک گذاری!"、歌词──调用前始终做 VAD-gate──
- **`condition_on_previous_text` cascade。**يه توهم مياد بعد از پنجره ها آلوده بشه مگر اينکه به تسلطي از قطعات عبور نياز داشته باشي`False`
- **Short-clip padding。**يک 2 ثانیه کليپ تا 30 ثانیه بعد، ممکنه در آخر قسمت حالت تماشايي باشه`pad=False`یا دروازه های VAD
- **Wrong mel stats。**استفاده از کتابچه ها و نه از صدای همسایگی، تقریبا به طور تصادفی تولید می شود.`whisper.audio.log_mel_spectrogram`

## -باده

保存为 `outputs/skill-whisper-tuner.md`◊ برای یک دامنه مشخص طراحی یک "سسسپر" یا "پایپ لاین نتیجه گیری"

## تمرینات

1. **Easy.**运行 `code/main.py`✿ آن را به عنوان یک نشان دهنده سبک همسفر، حساب کردن بودجه شکل رمزگذاری،并打印 10 دقیقه از کلپ برنامه قطعه ✿
2. **Medium.**نصب کردن`faster-whisper`,转写一个10分钟播客,并与人类转录比较WER――尝试`language="auto"`با اجباری`language="en"`
3. **Hard.**استفاده از HF `datasets`, انتخاب یک نوع Whisper 表现吃力的 زبان (مثلاً اردو) ، در 2 ساعت داده ها با استفاده از LoRA fine-tune میدیوم 2 دوره ها,并报告 WER delta。

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| 30-sec window | Whisper 的限制 | 硬性 input cap；对更长 audio 做 chunk。 |
| SOT | Start-of-transcript | `<\|startoftranscript\|>` 启动 decoder prompt。 |
| Timestamps token | Temporal alignment | 每个 0.02 s offset 都是 51k vocab 中的 special token。 |
| Turbo | 快速 variant | 4-decoder layers，快 8×，<1% WER regression。 |
| WhisperX | long-form wrapper | VAD + Whisper + wav2vec alignment + diarization。 |
| LoRA fine-tune | Efficient tuning | 向 attention 添加 low-rank adapters；训练约 0.3% 的 params。 |
| Hallucination | 静音 failure | Whisper 从 noise/silence 中产生流畅 English。 |

## خواندن بیشتر

- [Radford et al. (2022). Whisper paper](https://arxiv.org/abs/2212.04356) معماری اولیه و دستور آموزش
- [OpenAI (2024). Whisper Large-v3-turbo release](https://github.com/openai/whisper/discussions/2363) 4 لایه کدگر، 8× سرعت
- [Bain et al. (2023). WhisperX](https://arxiv.org/abs/2303.00747) شکل طولانی 、خط حرفی ٬دیاریز شده
- [Systran — faster-whisper repo](https://github.com/SYSTRAN/faster-whisper) CTranslate2 پشتیبانی شده،快4×。
- [HuggingFace — Whisper fine-tune tutorial](https://huggingface.co/blog/fine-tune-whisper) لورا کاینونیک / پیاده روی کامل FT
