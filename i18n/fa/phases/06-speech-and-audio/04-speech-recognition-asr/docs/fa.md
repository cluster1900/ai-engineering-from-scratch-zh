# تشخیص گفتار (ASR)  CTC, RNN-T, توجه

> 语音识别 در هر مرحله از زمان به صورت صوتی طبقه بندی، دوباره توسط یک درک انگلیسی و静音 مدل تسلسل آنها را به هم متصل کنید CTC、RNN-T 和 توجه است که به سه روش برای تحقق آن.

**Type:** 构建
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 02 (Spectrograms & Mel), Phase 5 · 08 (用于文本的 CNNs & RNNs), Phase 5 · 10 (Attention)
**Time:** ~45 分钟

## 问题

شما یک 10 ثانیه ٬16 kHz ٬فصل صوتی دارید٬ شما می خواهید یک字符串 بدست آورید٬ "روش های آشپزخانه را روشن کنید٬"٬ چالش در ساختار است٬ صوتی ها٬ نمی توانند با یک حرف در یک حرف در یک حرف باشند٬ تنها کلمه "خوب" ممکن است 200 ms طول بکشد٬ همچنین ممکن است 1200 ms طول بکشد٬ صوتی ها به حرف ها اضافه می شوند٬ توقف می کنند٬ برخی از صوتی ها از دیگر صوتی ها بزرگتر هستند٬ تعداد نمایانات را نمی توان پیش بینی کرد٬

سه روش رسمی می تواند این مشکل را حل کند:

1. **CTC (Connectionist Temporal Classification)。**输出每的代币 概率, شامل یک خاص * خالی*。在解码时折叠重复项和空──非自归,速度快──wav2vec 2.0、MMS 使用它──
2. **RNN-T (Recurrent Neural Network Transducer)。**شبکه مشترک در شرایط یک کدر  و Token قبلی پیش بینی یک Token بعدی.
3. **Attention encoder-decoder。**کدگر 将音频压缩为隐藏状态,decoder 通过交叉服务自归生成 Token──Whisper、SeamlessM4T 使用它──

تا سال 2026، آزمایش های پاک کننده Upper SOTA به 1.4% (Parakeet-TDT-1.1B، NVIDIA) و 1.58% (Whisper-Large-v3-turbo) برسد.

## 概念

![三种 ASR 形式：CTC、RNN-T、attention-encoder-decoder](../assets/asr-formulations.svg)

**CTC 直觉。**让 کدرها 输出 `T`个级分布, پوشش`V+1`个标记(V 个字符 + خالی) ⋅对于长度为 `U < T`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             `y`، هر جور که بغل بشه`y`对齐都算数――CTC loss 会对所有这样的对齐求和――Inference:逐 argmax,折叠重复项,移除空中――

优点:非自归、可流式处理、零前──缺点:* فرض استقلال مشروط*, یعنی هر预测 یکدیگر مستقل، بنابراین هیچ مدل زبان داخلی ندارد。可通过光束搜索或浅融合 接入外部LM 来修正。

**RNN-T 直觉。**添加一个 *predictor*网络 来嵌入 历史,并添加一个 *joiner*,将预测器状态与编码器 组合成一个覆盖 `V+1`      `+1`این امر قابل پردازش است، زیرا هر مرحله فقط به گذشته و گذشته بستگی دارد.

优点:可流式处理 + 内部 LM。缺点: آموزش پیچیده تر و بیشتر مصرفی内存(شبکه از دست دادن 3D); هسته های از دست دادن RNN-T 本身就是一个完整的库类──

**Attention encoder-decoder。**کدرس (۳۲ لیوان ترانسفارمر) پردازش لاگ میل (۳۲ لیوان ترانسفارمر) عبور به کدرس (۳۲ لیوان ترانسفارمر) 输出,并自归归生成 Token。没有对齐约束,注意可以查看音频中的任意位置──除非限制注意(چت شده Whisper-Streaming, 2024),否则不可流式处理──

优点:离线 ASR 质量最高,易用标准 seq2seq 工具训练――缺点: خود بازگشت تاخیر با طول تولید به تناسب درست; بدون ساخت و ساز غیر قابل پردازش――

### WER: یک رقم

**Word Error Rate**= $(S + D + I) / N$، از جمله$S$= عوض$D$= حذف$I$= وارد شدن$N$= حوالۀ متن لغت تعداد.٬ آن را به درجه应词 Levenshtein ویرایش فاصله٬越低越好٬ WER بالاتر از 20٪ معمولا غیر قابل استفاده؛ کمتر از 5٪ برای خواندن و خواندن语音 برای رسیدن به سطح انسانی٬٬٬

| Model | LibriSpeech test-clean | LibriSpeech test-other | Size |
|-------|------------------------|------------------------|------|
| Parakeet-TDT-1.1B | 1.40% | 2.78% | 1.1B params |
| Whisper-Large-v3-turbo | 1.58% | 3.03% | 809M |
| Canary-1B Flash | 1.48% | 2.87% | 1B |
| Seamless M4T v2 | 1.7% | 3.5% | 2.3B |

این همه بر اساس کدگر-دکودر یا RNN-T٬ خالص CTC 系统 ((wav2vec 2.0) در آزمایش پاک بالا حدود 1.8-2.1%٬


```figure
ctc-collapse
```

## ساختش

### 步骤1: طمع CTC رمزگذاری

```python
def ctc_greedy(frame_logits, blank=0, vocab=None):
    # frame_logits: list of per-frame probability vectors
    preds = [max(range(len(p)), key=lambda i: p[i]) for p in frame_logits]
    out = []
    prev = -1
    for p in preds:
        if p != prev and p != blank:
            out.append(p)
        prev = p
    return "".join(vocab[i] for i in out) if vocab else out
```

两条规则:折叠连续重复项,丢弃空白.`a a _ _ a b b _ c`→ `a a b c`

### 步骤 2: CTC

```python
def ctc_beam(frame_logits, beam=8, blank=0):
    import math
    beams = [([], 0.0)]  # (tokens, log_prob)
    for p in frame_logits:
        log_p = [math.log(max(pi, 1e-10)) for pi in p]
        candidates = []
        for seq, lp in beams:
            for t, lpt in enumerate(log_p):
                new = seq[:] if t == blank else (seq + [t] if not seq or seq[-1] != t else seq)
                candidates.append((new, lp + lpt))
        candidates.sort(key=lambda x: -x[1])
        beams = candidates[:beam]
    return beams[0][0]
```

生产环境使用带 LM fusion                                                                                                                                                                                                                                                           

### 步骤 3:WER

```python
def wer(ref, hyp):
    r, h = ref.split(), hyp.split()
    dp = [[0] * (len(h) + 1) for _ in range(len(r) + 1)]
    for i in range(len(r) + 1):
        dp[i][0] = i
    for j in range(len(h) + 1):
        dp[0][j] = j
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            cost = 0 if r[i - 1] == h[j - 1] else 1
            dp[i][j] = min(
                dp[i - 1][j] + 1,
                dp[i][j - 1] + 1,
                dp[i - 1][j - 1] + cost,
            )
    return dp[len(r)][len(h)] / max(1, len(r))
```

### مرحله 4: در مورد Whisper  انجام نتیجه گیری

```python
import whisper
model = whisper.load_model("large-v3-turbo")
result = model.transcribe("clip.wav")
print(result["text"])
```

این یک خط از بهترین ASR عمومی در سال 2026 است.

### مرحله 5: استفاده از Parakeet یا wav2vec 2.0

```python
from transformers import pipeline
asr = pipeline("automatic-speech-recognition", model="nvidia/parakeet-tdt-1.1b")
for chunk in streaming_audio():
    print(asr(chunk, return_timestamps=True))
```

پخش ASR  نیاز به بخش های کودهار توجه 和 حالت حمل و نقل; استفاده پشتیبانی از آن库(用于 Parakeet 的 NeMo,或带 `chunk_length_s``transformers`خط لوله) 

## استفاده کن

سال 2026:

| Situation | Pick |
|-----------|------|
| 英语、离线、最高质量 | Whisper-large-v3-turbo |
| 多语言、鲁棒 | SeamlessM4T v2 |
| Streaming、低延迟 | Parakeet-TDT-1.1B 或 Riva |
| Edge、移动端、<500 ms 延迟 | Whisper-Tiny quantized 或 Moonshine (2024) |
| Long-form | 带 VAD-based chunking 的 Whisper (WhisperX) |
| 特定领域（医疗、法律） | Fine-tune wav2vec 2.0 + domain LM fusion |

## سال 2026 هنوز هم به چاه توليدي مياد

- **没有 VAD。**در静音上运行 همس 会产生幻觉 ((("از تماشا کردن ممنونم!")
- **字符 vs 词 vs subword WER。**در نرمال سازی (小写、去标点) * بعد* گزارش词级 WER。
- **Language ID drift。**Whisper's Automatic LID می تواند بخش های صدای را به زبان ژاپنی یا ویلس منتقل کند؛ زمانی که زبان را تعیین می کنید، مجبور شوید.`language="en"`
- **长片段不做 chunking。*** * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * *`chunk_length_s=30, stride=5`

## تحویلش بده

保存为 `outputs/skill-asr-picker.md`◊ برای تعیین هدف تعینات انتخاب مدل٬ استراتژی رمزگذاری٬ شکنی و ترکیب LM٬

## تمرین

1. **Easy。**运行 `code/main.py` به CTC ساخت دستکاری  محصول برای رمزگذاری طمع،并计算 در مقایسه با WER متن مرجع
2. **Medium。**درست اجرا کردن مرحله 2 در میان جستجوی شعاع درخت پیشوین (نظرت به قانون ترکیب خالی)
3. **Hard。**در[LibriSpeech test-clean](https://www.openslr.org/12)上 استفاده `whisper-large-v3-turbo`△ حساب کردن △ 100 条 بیانات WER♦ با اعداد منتشر شده مقایسه♦

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| CTC | blank-token loss | 对所有 frame-to-token 对齐做 marginal；非 AR。 |
| RNN-T | streaming loss | CTC + next-token predictor；处理词序。 |
| Attention enc-dec | Whisper-style | Encoder + cross-attending decoder；最佳离线质量。 |
| WER | 你报告的数字 | 词级 `(S+D+I)/N`。 |
| Blank | 空白 | CTC 中表示“此帧无发射”的特殊 Token。 |
| LM fusion | 外部 language model | 在 beam search 期间加入加权 LM log-probs。 |
| VAD | 静音门控 | Voice activity detector；裁剪非语音。 |

## 延伸阅读

- [Graves et al. (2006). Connectionist Temporal Classification](https://www.cs.toronto.edu/~graves/icml_2006.pdf) CTC 论文。
- [Graves (2012). Sequence Transduction with RNNs](https://arxiv.org/abs/1211.3711) RNN-T 论文。
- [Radford et al. / OpenAI (2022). Whisper: Robust Speech Recognition via Large-Scale Weak Supervision](https://arxiv.org/abs/2212.04356) سال 2022 مقالات قنونیک 论文;v3-turbo 扩展 منتشر شده در سال 2024
- [NVIDIA NeMo — Parakeet-TDT card](https://huggingface.co/nvidia/parakeet-tdt-1.1b) 2026 Open ASR Leaderboard 榜首──
- [Hugging Face — Open ASR Leaderboard](https://huggingface.co/spaces/hf-audio/open_asr_leaderboard) 覆盖 25+ مدل 
