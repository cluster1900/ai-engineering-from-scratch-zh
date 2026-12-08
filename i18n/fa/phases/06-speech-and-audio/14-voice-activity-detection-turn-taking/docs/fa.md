# تشخیص فعالیت صوتی و تبدیل  Silero、Cobra و Flush Trick

> موفقیت هر نماینده صوتی بستگی به دو قضاوت دارد: آیا کاربر اکنون در صحبت است، و یا آنها در صحبت کامل شده اند؟ VAD  پاسخ به سوال اول:

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 11（Real-Time Audio），Phase 6 · 12（Voice Assistant）
**Time:** ~45 分钟

## 问题

در هر 20ms از سه قضاوت مختلف انجام می شود:

1. **这一帧是 speech 吗？** VAD──二元判断,逐进行──
2. **用户是否开始了新的 utterance？** تشخیص شروع
3. **用户是否说完了？** نشان دادن پایان

朴素答案(عده انرژی) 在任何噪音下都会失败:交通声、键盘声、人群杂声。 پاسخ سال 2026: Silero VAD(开放、深度学习 训练) + مدل تشخیص نوبت ((سمانیک انتشالا) + 基于 VAD 校准的沉默──

## 概念

![VAD 级联：energy → Silero → turn-detector → flush trick](../assets/vad-turn-taking.svg)

### سه طبقه VAD 级联

**Tier 1: energy gate。**بهترین هزینه: -40 dBFS برای RMS  ارزش  ارزش  می تواند بیش از  صوتی آشکار است، اما هر چیزی بیش از  ارزش  صوتی است.

**Tier 2: Silero VAD**(۲۰۲۰-۲۰۲۶، MIT) ・1M پارامترها。 در 6000+ زبان ها 上 тренинг。 در یک رشته CPU واحد 上، هر 30 ms قطعه 运行完成。5% FPR 下 TPR 为 87.7%。

**Tier 3: semantic turn detector。**مدل تشخیص نوبت LiveKit ((2024-2026) یا طبقه بندی کوچک خودتون.

### 关键参数 و ارزش های متضمن

- **Threshold。**Silero 输出 احتمال;在 &gt; 0.5(默认) یا &gt; 0.3( حساس) 时分类为语音──值越低,首词被截断越少,但错正面越多──
- **Minimum speech duration。**拒绝短于250ms سخنرانی, معمولاً این سرفه یا شور صندلی است.
- **Silence hangover（end-pointing）。**بعد از VAD بازگشت به 0 ، منتظر باشید 500-800 ms دوباره اعلام پایان نوبت.
- **Pre-roll buffer。**در VAD 触发前保留 300-500 ms صوتی... جلوگیری از قطع تماس

### "فلايش ترفند" ((کيوتاى 2025)

مدل های STT به جریان می رسند با تاخیر پیش بینی می شوند.**向 STT 发送 flush signal**، اجباری فوری درآمدی.STT به طور 4x زمان واقعی پردازش، بنابراین 500 ms بفر حدود 125 ms به طور کامل تکمیل می شود.

端到端:125 ms VAD + flush STT = 对话式延迟――

### 2026 VAD نسبت به

| VAD | TPR @ 5% FPR | Latency | License |
|-----|--------------|---------|---------|
| WebRTC VAD（Google，2013） | 50.0% | 30 ms | BSD |
| Silero VAD（2020-2026） | 87.7% | ~1 ms | MIT |
| Cobra VAD（Picovoice） | 98.9% | ~1 ms | commercial |
| pyannote segmentation | 95% | ~10 ms | MIT-ish |

سیلرو یک انتخاب متفق صحیح است. کوبرا یک سیستم تولید انرژی تنها در سال 2026 قرار ندارد.


```figure
sp-vad-cascade
```

## ساختش

### مرحله 1: دروازه انرژی

```python
def energy_vad(chunk, threshold_dbfs=-40.0):
    rms = (sum(x * x for x in chunk) / len(chunk)) ** 0.5
    dbfs = 20.0 * math.log10(max(rms, 1e-10))
    return dbfs > threshold_dbfs
```

### 步骤 2: Silero VAD در پیتون

```python
from silero_vad import load_silero_vad, get_speech_timestamps

vad = load_silero_vad()
audio = torch.tensor(waveform_16k, dtype=torch.float32)
segments = get_speech_timestamps(
    audio, vad, sampling_rate=16000,
    threshold=0.5,
    min_speech_duration_ms=250,
    min_silence_duration_ms=500,
    speech_pad_ms=300,
)
for s in segments:
    print(f"{s['start']/16000:.2f}s - {s['end']/16000:.2f}s")
```

### 步骤 3: ماشین حالت نوبت

```python
class TurnDetector:
    def __init__(self, silence_hangover_ms=500, min_speech_ms=250):
        self.state = "idle"
        self.speech_ms = 0
        self.silence_ms = 0
        self.silence_hangover_ms = silence_hangover_ms
        self.min_speech_ms = min_speech_ms

    def update(self, is_speech, chunk_ms=20):
        if is_speech:
            self.speech_ms += chunk_ms
            self.silence_ms = 0
            if self.state == "idle" and self.speech_ms >= self.min_speech_ms:
                self.state = "speaking"
                return "START"
        else:
            self.silence_ms += chunk_ms
            if self.state == "speaking" and self.silence_ms >= self.silence_hangover_ms:
                self.state = "idle"
                self.speech_ms = 0
                return "END"
        return None
```

### مرحله 4: فلاش ترفند

```python
def flush_on_end(stt_client, audio_buffer):
    stt_client.send_audio(audio_buffer)
    stt_client.send_flush()
    return stt_client.recv_transcript(timeout_ms=150)
```

STT(Kyutai、Deepgram、AssemblyAI) باید flush را پشتیبانی کند، این روش فقط موثر است。

## استفاده کن

| Situation | VAD choice |
|-----------|-----------|
| 开放、快速、通用 | Silero VAD |
| 商业 call center | Cobra VAD |
| On-device（phone） | Silero VAD ONNX |
| Research / diarization | pyannote segmentation |
| 零依赖 fallback | WebRTC VAD（legacy） |
| 需要 turn-ending 质量 | Silero + LiveKit turn-detector 分层 |

 تجربه قانون: مگر اینکه واقعا بی اختیار باشی، در غیر این صورت همیشه تنها به انرژی وابسته VAD انتشار نده

## 陷

- **Fixed threshold。**.در محیط آرام قابل استفاده , در محیط بد شکست خورده , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه , یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در دستگاه ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در حالت ، یا در غیر ممکن است .
- **Silence hangover 太短。**500-800 ms بهترین بخش مکالمه ی گفتگوی است.
- **Hangover 太长。**感觉迟──用目标用户做A/B test──
- **没有 pre-roll buffer。**%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
- **忽略 semantic endpointing。**Hmm، بذار فکر کنم... 包含长停顿──用户讨厌思路中途被打断──使用LiveKit的转检器或类似方案──

##  منتشرش کن

保存为 `outputs/skill-vad-tuner.md`◊ برای یک کار بار  انتخاب مدل VAD٬ حد٬ انتقال٬ پیش رول و استراتژی تشخیص نوبت

## تمرین

1. **Easy。**运行 `code/main.py`∼模拟 گفتار + سکوت + گفتار + سرفه 序列,并测试三层 VAD──
2. **Medium。**نصب کردن`silero-vad`,处理一段 5 分钟录音,调优门,同时最小化首词截断和误触发――报告精度/回忆――
3. **Hard。**构建一个小型转变检测器:Silero VAD + 基于最近10个字的嵌入式的3层 MLP(使用句子转变器) ――在手工标注的转变数据集 上练――以10% F1 击败Silero-only。

## 关键术语

| Term | 人们怎么说 | 实际含义 |
|------|-----------------|-----------------------|
| VAD | Voice detector | 逐帧二元判断：这是 speech 吗？ |
| Turn detection | End-pointing | VAD + silence-hangover + semantic endpoint。 |
| Silence hangover | Wait-after-speech | 宣布 turn end 前等待的时间；500-800 ms。 |
| Pre-roll | Pre-speech buffer | 在 VAD 触发前保留 300-500 ms audio。 |
| Flush trick | Kyutai hack | VAD → flush-STT → 125 ms，而不是 500 ms delay。 |
| Semantic endpoint | “他们是真的想停下吗？” | 查看 words 的 ML classifier，而不只是看 silence。 |
| TPR @ FPR 5% | ROC point | 标准 VAD benchmark；Silero 为 87.7%，WebRTC 为 50%。 |

## 延伸阅读

- [Silero VAD](https://github.com/snakers4/silero-vad) 开放 VAD 参考实现
- [Picovoice Cobra VAD](https://picovoice.ai/products/cobra/) 商业准确率领导者
- [Kyutai — Unmute + flush trick](https://kyutai.org/stt) 低于 200 ms 工程技巧──
- [LiveKit — turn detection](https://docs.livekit.io/agents/logic/turns/)                                                                                                                                                                                                                                                              
- [WebRTC VAD](https://webrtc.googlesource.com/src/) اصل میراثها
- [pyannote segmentation](https://github.com/pyannote/pyannote-audio) روزرسانی 级 بخش بندی
