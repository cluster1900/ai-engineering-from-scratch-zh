# ارزیابی صوتی  WER、MOS、UTMOS、MMAU、FAD 和开放排行榜

> 无法衡量东西,就无法发布. 本课为每种音频任务命名 2026年的指标:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:ASR:S:S:S:S:S:S:S:S:S:S:S:S:S:S:S:S:S

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 04, 06, 07, 09, 10; Phase 2 · 09 (Model Evaluation)
**Time:** ~60 minutes

## 问题

هر وظیفه صوتی دارای چندین شاخص است، هر شاخص اندازه گیری ابعاد مختلف است. با استفاده از شاخص اشتباه، شما یک مدل در داشبورد را منتشر می کنید که به نظر می رسد عالی است، اما در محیط تولید عملکرد بسیار ضعیف است.

| Task | Primary | Secondary |
|------|---------|-----------|
| ASR | WER | CER · RTFx · first-token latency |
| TTS | MOS / UTMOS | SECS · WER-on-ASR-round-trip · CER · TTFA |
| Voice cloning | SECS (ECAPA cosine) | MOS · CER |
| Speaker verification | EER | minDCF · FAR / FRR at operating point |
| Diarization | DER | JER · speaker confusion |
| Audio classification | top-1 · mAP | macro F1 · per-class recall |
| Music generation | FAD | CLAP · listening panel MOS |
| Audio language model | MMAU-Pro | LongAudioBench · AudioCaps FENSE |
| Streaming S2S | latency P50/P95 | WER · MOS |

## 概念

![Audio evaluation matrix — metrics vs tasks vs 2026 leaderboards](../assets/eval-landscape.svg)

### ASR 指标

**WER (Word Error Rate)。** `(S + D + I) / N`✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿`jiwer`یا OpenAI`whisper_normalizer`◊&lt;5% = 朗读语音 به سطح بشر برسد

**CER (Character Error Rate)。**相同公式,字符级别. برای استفاده از صوتی زبان ((ماندارین、 کانتونیزی)) ، چون کلمات در این زبان ها ممکن است تفاوت داشته باشند.

**RTFx (inverse real-time factor)。**هر ساعت دیواری 秒处理的音频秒数――越高越好―― پاراکیت-TDT 达到3380×―― همس-بزرگ-v3 约为 ~30×――

**First-token latency。**از音频输入到第一个转录 时间――对流 至关重要――Deepgram Nova-3:~150 ms――

### TTS 指标

**MOS (Mean Opinion Score)。**1-5  的人工评分──黄金标准,但速度慢──每个样本收集 20+ 听众,每个模型 100+样本──

**UTMOS (2022-2026)。**訓練 شده MOS 预测器──在标准基准上与人工 MOS 相关性约为 ~0.9──F5-TTS:UTMOS 3.95; زمینی حقیقت:4.08──

**SECS (Speaker Encoder Cosine Similarity)。**استفاده برای کلون صداها.

**WER-on-ASR-round-trip。**در TTS 输出上运行 Whisper,并相对输入文本计算 WER──用于捕捉可理解度回退──2026 SOTA: English test sets 上 &lt;2% WER(Mandarin test sets 改为报告 CER) ⋅

**TTFA (time-to-first-audio)。**端到端延迟── کوکورو-82M: ~100 ms; F5-TTS: ~1 ثانیه

### کلون صدا 专用指标

**SECS + MOS + CER**作为三元组──SECS 高但MOS 低的克隆,说明音色正确但不自然;反过来则说明声音自然但说话人不对──

### تایید سخنرانان

**EER (Equal Error Rate)。**نرخ پذیرش نادرست 等等等 值 نرخ رد نادرست. ECAPA 在 VoxCeleb1-O 上:0.87%

**minDCF (min Detection Cost)。**در نقطه عملیاتی مشخص (معمولا FAR=0.01) هزینه های اضافی در FAR=0.01)

### آبهام

**DER (Diarization Error Rate)。** `(FA + Miss + Confusion) / total_speaker_time` 漏检语音 + 误报语音 + 说话人混,每项都是一个占比──AMI جلسات:DER ~10-20% 是现实水平──piannote 3.1 + دقت-2 تجاری:在录制良好的音频上 &lt;10% DER──

**JER (Jaccard Error Rate)。**DER را جایگزین کنید.

### طبقه بندی صوتی

برچسب های متعدد: تمام طبقه بندی**mAP (mean Average Precision)**✿AudioSet:BEATs-iter3 为 0.548 mAP✿

互斥 چند طبقه:**top-1、top-5 accuracy**✿ دستورات صحبت v2:99.0% top-1 ✿Audio-MAE)✿

类别 عدم تعادل:**macro F1**+ **per-class recall**◊ گزارش در هر کلاس، دقت کلی汇 会掩盖哪些类型失败――

### نسل موسیقی

**FAD (Fréchet Audio Distance)。**▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ 

**CLAP Score。**استفاده از CLAP Embedding 的文本-音频对齐分数──&gt; 0.3 = 合理对齐──

**Listening panel MOS。**برای مصرف درجه موسیقی هنوز هم در نظر گرفته شده است. Suno v5 در Suno  خود را به عنوان یک معیار انتخاب بالا به دست آورد ELO 1293  این عدد سازنده است.

### معیار زبان صوتی

**MMAU (Massive Multi-Audio Understanding)。**10 هزار تا صدا

**MMAU-Pro。**1800 个困难条目,四类: گفتار / صدا / موسیقی / چند صداها──4 选 1 的随机水平为25%──Gemini 2.5 Pro 总体约 ~60%;所有模型 在多音上约 ~22%──

**LongAudioBench。**احتمالاً ساعت ها قبل از این که از این موضوع سوال کنم

**AudioCaps / Clotho。**عنوان کردن معیارها:¬SPICE、CIDER、FENSE 指标──

### پخش از حرف به حرف

**Latency P50 / P95 / P99。**از کاربر گفتار پایان تا اولین قابل شنیدن پاسخ دیوار ساعت 时间──Moshi:200 ms;GPT-4o Realtime:300 ms──

**WER / MOS**برای تولید استفاده می شود

**Barge-in responsiveness。**از زمان استفاده تا زمان توقف دستیار. هدف: 150 ms.

### 2026 排行榜

| Leaderboard | Tracks | URL |
|------------|--------|-----|
| Open ASR Leaderboard (HF) | English + multilingual + long-form | `huggingface.co/spaces/hf-audio/open_asr_leaderboard` |
| TTS Arena (HF) | English TTS | `huggingface.co/spaces/TTS-AGI/TTS-Arena` |
| Artificial Analysis Speech | TTS + STT, ELO from paired votes | `artificialanalysis.ai/speech` |
| MMAU-Pro | LALM reasoning | `mmaubenchmark.github.io` |
| SpeakerBench / VoxSRC | Speaker recognition | `voxsrc.github.io` |
| MMAU music subset | Music LALM | (within MMAU) |
| HEAR benchmark | Self-supervised audio | `hearbenchmark.com` |


```figure
sp-wer-align
```

## ساخت و ساز

### مرحله ی اول: با تنظیم کردن WER

```python
from jiwer import wer, Compose, ToLowerCase, RemovePunctuation, Strip

transform = Compose([ToLowerCase(), RemovePunctuation(), Strip()])
score = wer(
    truth="Please turn on the lights.",
    hypothesis="please turn on the light",
    truth_transform=transform,
    hypothesis_transform=transform,
)
# ~0.17
```

### 步骤 2:TTS WER سفر برگشت

```python
def ttr_wer(tts_model, asr_model, texts):
    errors = []
    for txt in texts:
        audio = tts_model.synthesize(txt)
        recog = asr_model.transcribe(audio)
        errors.append(wer(truth=txt, hypothesis=recog))
    return sum(errors) / len(errors)
```

### مرحله 3: برای کلان کردن صدا SECS

```python
from speechbrain.inference.speaker import EncoderClassifier
sv = EncoderClassifier.from_hparams("speechbrain/spkrec-ecapa-voxceleb")

emb_ref = sv.encode_batch(load_wav("reference.wav"))
emb_clone = sv.encode_batch(load_wav("cloned.wav"))
secs = torch.nn.functional.cosine_similarity(emb_ref, emb_clone, dim=-1).item()
```

### مرحله 4: FAD برای تولید موسیقی

```python
from frechet_audio_distance import FrechetAudioDistance
fad = FrechetAudioDistance()
score = fad.get_fad_score("generated_folder/", "reference_folder/")
```

### مرحله 5: برای تایید EER سخنرانان (با درس 6)

```python
def eer(same_scores, diff_scores):
    thresholds = sorted(set(same_scores + diff_scores))
    best = (1.0, 0.0)
    for t in thresholds:
        far = sum(1 for s in diff_scores if s >= t) / len(diff_scores)
        frr = sum(1 for s in same_scores if s < t) / len(same_scores)
        if abs(far - frr) < best[0]:
            best = (abs(far - frr), (far + frr) / 2)
    return best[1]
```

## استفاده

برای هر بار تعین یک استفاده ارزیابی ثابت و در هر مدل 更新时运行.

1. **评分前先规范化。**转小写、去标点、展开数字―― گزارش规范化规则――
2. **报告分布，而不是平均值。**لیتنس 报 P50/P95/P99。 طبقه بندی 报 در هر کلاس یادآوری。MMAU 报 در هر دسته بندی。
3. **运行一个标准公开 benchmark。**حتی اگر اطلاعات تولید شما متفاوت باشد، در Open ASR / TTS Arena / MMAU گزارش بالا نیز می تواند اجازه دهد که بررسی و مقایسه شود.

## 陷

- **UTMOS 外推。**آن را در VCTK 风格干净语音上训练;对杂 / 克隆 / 情绪化音频评分较差.
- **MOS panel 偏差。**20 个 Amazon Mechanical Turk کارگر ≠ 20 个目标用户――如果风险高,就为领域面板 付费――
- **FAD 依赖参考集。**跨 مدل 比较时, باید از همان توزیع مرجع استفاده شود.
- **Aggregate WER。**总体 5% WER 可能掩盖口音语音上的 30% WER──根据人口统计分数 报告──
- **公开 benchmark 饱和。**بیشتر مدل های مرزی در معیار بالا نزدیک به حد بالا هستند.

## 发布

保存为 `outputs/skill-audio-evaluator.md`◊ برای هر مدل صوتی 发布 انتخاب شاخص٬ معیار و گزارش قالب٬

## تمرین

1. **Easy。**运行 `code/main.py`◊ در بازی 输入上计算 WER / CER / EER / SECS / FAD-ish / MMAU-ish
2. **Medium。**构建 یک TTS دور و دور WER هارنس――将你的Kokoro 或 F5-TTS 输出送进 ささやき――对 50 个提示 计算 WER――标记 WER&gt; 10% 的提示――
3. **Hard。**در MMAU-Pro سخنرانی + چندین صوتی 子集 ((هر 50 条目) 上评测你在 Lesson 10 中选择的 LALM── گزارش دقیقیت هر دسته,并与已发布数字比较──

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| WER | ASR 分数 | 规范化后 word 级别的 `(S+D+I)/N`。 |
| CER | Character WER | 用于声调语言或 char-level 系统。 |
| MOS | 人类意见 | 1-5 评分；20+ 听众 × 100 样本。 |
| UTMOS | ML MOS 预测器 | 训练得到的 model；与人工 MOS 相关性约 ~0.9。 |
| SECS | Voice-clone 相似度 | 参考音频与克隆音频之间的 ECAPA cosine。 |
| EER | Speaker verif 分数 | FAR = FRR 的阈值。 |
| DER | Diarization 分数 | (FA + Miss + Confusion) / total。 |
| FAD | Music-gen 质量 | VGGish Embedding 上的 Fréchet distance。 |
| RTFx | 吞吐量 | 每个 wall-clock 秒处理的音频秒数。 |

## 延伸阅读

- [jiwer](https://github.com/jitsi/jiwer) 带规范化工具的 WER/CER库
- [UTMOS (Saeki et al. 2022)](https://arxiv.org/abs/2204.02152) 訓練 شده MOS 预测器
- [Fréchet Audio Distance (Kilgour et al. 2019)](https://arxiv.org/abs/1812.08466) موسیقی-جن 标准。
- [Open ASR Leaderboard](https://huggingface.co/spaces/hf-audio/open_asr_leaderboard) 2026 实时排名──
- [TTS Arena](https://huggingface.co/spaces/TTS-AGI/TTS-Arena) 人工投票 TTS 排行榜。
- [MMAU-Pro benchmark](https://mmaubenchmark.github.io/) استدلال LALM 排行榜
- [HEAR benchmark](https://hearbenchmark.com/) آڈیو معیار SSL
