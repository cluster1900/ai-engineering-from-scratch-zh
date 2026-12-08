# کلون صدا و تبدیل صدا

> کلون صدا با صدای دیگران می خوانید. در حالی که شما می گویید، صدای خود را به صدای دیگران می نویسید. هر دو به یک موضوع وابسته هستند: هویت سخنران و محتوای تقسیم شده.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 06 (Speaker Recognition), Phase 6 · 07 (TTS)
**Time:** ~75 分钟

## مشکل

در سال 2026، یک بخش از 5 ثانیه از کلیپ صوتی 已经足够用消费级GPU 生成高质量克隆任何声音――ElevenLabs、F5-TTS、OpenVoice v2、VoiceBox 都提供了零射或少射克隆―― این فناوری هم یک福音 است٬ دسترسی TTS、配音、辅助语音٬ نیز یک سلاح است٬诈骗电话、政治 deepfake、IP 盗窃)

دو وظیفه مرتبط:

- **Voice cloning（TTS 侧）：**متن + 5 ثانیه مرجع صدا → صدای صدای
- **Voice conversion（speech 侧）：**صوتی منبع ((A 说 X) + صوتی مرجع B → صوتی B 说 X ✿

هر دو شکل موج را به شکل محتوای، سخنران، پروسودی تقسیم می کنند، دوباره محتوای یک منبع را با سخنران منبع دیگر ترکیب می کنند.

شما در سال 2026 باید با این محدودیت های کلیدی را برآورده کنید:**watermarking 与 consent gates 在 EU（AI Act，2026 年 8 月可执行）和 California（AB 2905，2025 年生效）已是法律要求**✿ خط لوله شما باید یک آبیاری غیر قابل شنیدن را صادر کند٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

## مفهوم

![Voice cloning vs conversion: factorize, swap speaker, recombine](../assets/voice-cloning.svg)

**Zero-shot cloning。**5 ثانیه کلیپ را به یک مدل آموزش دیده توسط هزاران سخنران منتقل کنید.

استفاده کنند:F5-TTS(2024)、تویترTS(2022)、XTTS v2(2024)、OpenVoice v2(2024)。

**Few-shot fine-tuning。**录制目标声音的 5-30 分钟音频──对基模型进行一小时 LoRA fine-tune──质量会从还行跃升到难以区分──Coqui 和 ElevenLabs هم از این مدل پشتیبانی می کنند؛ جامعه نیز برای F5-TTS استفاده خواهد کرد──

**Voice conversion（VC）。**دو نوع روش:

- **Recognition-synthesis。**运行类似 ASR مدل برای提提取 محتوای نمایش (مثلاً پستیر های نرم فونیم ٬PPGs) ، سپس با استفاده از هدف سخنران دربرگیرنده 重新合成──对语言 和口音 更稳健──KNN-VC(2023)、Diff-HierVC(2023) استفاده از این روش──
- **Disentanglement。**訓練 یک خودکد کننده، در فضای پنهان بوتیل گلو 中分离内容、スピーカー 和 prosody。 پیشنهاد زمان جایگزین استرایچرهای گنجانده شده──质量较低但更快──AutoVC(2019)、VITS-VC 变体使用这种方法──

**基于 Neural codec 的 cloning（2024+）。**VALL-E、VALL-E 2、NaturalSpeech 3、VoiceBox  به عنوان آڈیو 视为来自SoundStream / EnCodec 离散 توکن ها,在代克 توکن ها 上训练大型autoregressive 或流相匹配模型──短提示 上的质量可与ElevenLabs 相比──

### 伦理部分، نه اضافه

**Watermarking。**PerTh (Perth) و SilentCipher (SilencCipher) (۲۰۲۴) در صوتی در یک فضای غیر قابل تشخیص قرار می گیرند.

**Consent gates。**باید هر محصول کلان شده را با ثبت رضایت قابل تأیید 配对 我, روهیت, در تاریخ 24-26-2022, مجاز به استفاده از این صدا برای هدف X  ذخیره در ثبت آشکار دستکاری

**Detection。**AASIST、RawNet2 和 Wav2Vec2-AASIST هم دستگاه تشخیص دهنده ارائه می دهند٬ ASVspoof 2025 چالش  نتایج منتشر شده نشان می دهد، دستگاه های تشخیص دهنده پیشرفته 针对 ElevenLabs、VALL-E 2 و Bark 输出 EER为 0.82.3%٬

### شماره ها (۲۲۶)

| Model | Zero-shot? | SECS (target sim) | WER (intel.) | Params |
|-------|-----------|--------------------|--------------|--------|
| F5-TTS | Yes | 0.72 | 2.1% | 335M |
| XTTS v2 | Yes | 0.65 | 3.5% | 470M |
| OpenVoice v2 | Yes | 0.70 | 2.8% | 220M |
| VALL-E 2 | Yes | 0.77 | 2.4% | 370M |
| VoiceBox | Yes | 0.78 | 2.1% | 330M |

SECS > 0.70 برای اکثر مخاطبان معمولاً با صدای هدف دشوار است.


```figure
sp-voice-factorize
```

## آن را بسازید

### مرحله اول: با استفاده از تشخیص- سنتز 分解(`main.py`中的 فقط کد دمو)

```python
def clone_pipeline(ref_audio, text, target_embedder, tts_model):
    speaker_emb = target_embedder.encode(ref_audio)
    mel = tts_model(text, speaker=speaker_emb)
    return vocoder(mel)
```

مفهوم بسیار ساده است.`tts_model`و کدر بلندگو 中。

### مرحله دوم: با استفاده از F5-TTS کلون صفر شوت بساز

```python
from f5_tts.api import F5TTS
tts = F5TTS()
wav = tts.infer(
    ref_file="rohit_5s.wav",
    ref_text="The quick brown fox jumps over the lazy dog.",
    gen_text="Please add milk and bread to my list.",
)
```

نقل متن متن باید کاملا با آڈیو مطابقت داشته باشد؛ عدم مطابقت باعث تخریب موازی می شود.

### مرحله 3: با استفاده از KNN-VC انجام تبدیل صدا

```python
import torch
from knnvc import KNNVC  # 2023 model, https://github.com/bshall/knn-vc
vc = KNNVC.load("wavlm-base-plus")
out_wav = vc.convert(source="my_voice.wav", target_pool=["alice_1.wav", "alice_2.wav"])
```

KNN-VC 运行 WavLM,为源与目标池 提取 per-frame ایمبیڈنگ, سپس هر چارچوب منبع 替换为池中的最近邻居──非参数方法,使用一分钟目标语句 即可工作──

### مرحله 4: 嵌入 آبی نشان

```python
from silentcipher import SilentCipher
sc = SilentCipher(model="2024-06-01")
payload = b"consent_id:abc123;ts:1745353200"
watermarked = sc.embed(wav, sr=24000, message=payload)
detected = sc.detect(watermarked, sr=24000)   # returns payload bytes
```

≈32 بیت بار مفید، در MP3 دوباره کد گذاری و صدای خفیف ≈ بعد هنوز قابل بررسی است

### مرحله 5: دروازه رضایت

```python
def cloned_inference(text, ref_audio, consent_record):
    assert verify_signature(consent_record), "Signed consent required"
    assert consent_record["speaker_id"] == hash_speaker(ref_audio)
    wav = tts.infer(ref_file=ref_audio, gen_text=text)
    wav = watermark(wav, payload=consent_record["id"])
    return wav
```

## ازش استفاده کن

سال 2026:

| Situation | Pick |
|-----------|------|
| 5 秒 zero-shot clone，open-source | F5-TTS 或 OpenVoice v2 |
| 商业生产 cloning | ElevenLabs Instant Voice Clone v2.5 |
| Voice conversion（rewriting） | KNN-VC 或 Diff-HierVC |
| Many-speaker fine-tune | StyleTTS 2 + speaker adapter |
| Cross-lingual cloning | XTTS v2 或 VALL-E X |
| Deepfake detection | Wav2Vec2-AASIST |

## دام ها

- **Reference transcript 未对齐。**F5-TTS 和类似模型要求参考文本与参考音频 完全匹配,包括标点──
- **Reference 有混响。**اکو ميخواد کلون رو نابود کنه
- **情绪不匹配。**
- **Language leakage。**کلون انگلیسی زبان 后让模型说法语,通常仍会带着口音; استفاده از مدل های میان زبانی XTTS、VALL-E X) ⋅
- **没有 watermark。**از سال 2026 تا 8 ماه، در اتحادیه اروپا غیرقانونی است.

## -باده

保存为 `outputs/skill-voice-cloner.md`◊ طراحی یک دروازه با رضایت + آبی نشان + هدف کیفیت کلون یا لوله تبدیل ◊

## تمرینات

1. **Easy。**运行 `code/main.py`△ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △ △
2. **Medium。**استفاده از کلون OpenVoice v2 صدای خودتون٬ مرجع اندازه گیری با کلون  میان SECS٬ از طریق Whisper 测量 CER٬
3. **Hard。**برای 20 کلون  کاربرد آبی SilentCipher، آنها را از طریق 128 kbps MP3 کدگذاری + کدگذاری، دوباره بررسی و بار مفید٬ گزارش دقت بیت٬

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Zero-shot clone | 5 秒就够了 | Pretrained model + speaker embedding；不需要训练。 |
| PPG | Phonetic posteriorgram | 用作 language-agnostic content rep 的 per-frame ASR posteriors。 |
| KNN-VC | Nearest-neighbor conversion | 将每个 source frame 替换为 nearest target-pool frame。 |
| Neural codec TTS | VALL-E style | EnCodec/SoundStream tokens 上的 AR model。 |
| Watermark | Inaudible signature | 嵌入 audio 中的 bits，可经受 re-encode。 |
| SECS | Cloning fidelity | target 与 clone 的 speaker embeddings 之间的 cosine。 |
| AASIST | Deepfake detector | Anti-spoof model；检测 synthesized speech。 |

## خواندن بیشتر

- [Chen et al. (2024). F5-TTS](https://arxiv.org/abs/2410.06885) کلون کردن منبع باز SOTA صفر شوت 
- [Baevski et al. / Microsoft (2023). VALL-E](https://arxiv.org/abs/2301.02111)و[VALL-E 2 (2024)](https://arxiv.org/abs/2406.05370) TTS عصب-کودک
- [Qian et al. (2019). AutoVC](https://arxiv.org/abs/1905.05879)  بر اساس تغییر شکل صداها
- [Baas, Waubert de Puiseau, Kamper (2023). KNN-VC](https://arxiv.org/abs/2305.18975)  بر اساس بازیافت VC
- [SilentCipher (2024) — Audio Watermarking](https://github.com/sony/silentcipher) 生产可用32 بایت آبیاری صوتی
- [ASVspoof 2025 results](https://www.asvspoof.org/) رقابت تسلیحات آشکارگر و سنتزایر,2026 سال更新。
