# 实时音频处理

> لوله های دسته بندی  پردازش یک فایل٬ لوله های زمان واقعی باید در آینده 20 میلی ثانیه باشد٬ قبل از اینکه قبل از آن پردازش شود٬ هر AI مکالمه٬ استودیو پخش و ربات تلفن توسط این بودجه تاخیر تصمیم گیری می شود٬

**类型：**ساخت و ساز
**语言：**پیتون
**先修：**مرحله 6 · 02(اسپکتروگرام) 、 مرحله 6 · 04(ASR) 、 مرحله 6 · 07(TTS)
**时间：**حدود 75 دقیقه

## 问题

شما می خواهید یک حس تازه فعال دستیار صدا.  تاخیر زمان گیری مکالمه انسان حدود 230 ms است.  خاموشی به پاسخ.  بیش از 500 ms. 会感觉机械.  بیش از 1500 ms. 会感觉坏掉.  2026 سال کامل.**hear → understand → respond → speak**بودجه چرخه:

| 阶段 | 预算 |
|-------|--------|
| Mic → buffer | 20 ms |
| VAD | 10 ms |
| ASR (streaming) | 150 ms |
| LLM (first token) | 100 ms |
| TTS (first chunk) | 100 ms |
| Render → speaker | 20 ms |
| **Total** | **~400 ms** |

موشی (کیوتای، 2024)  به 200 ms کامل دوگونی شده است٬ GPT-4o در زمان واقعی (2024) 约为 ~320 ms٬ 2022 سال انتشار لوله های کاسکده 2500 ms٬ این 10× 改进来自三种技术:(1) 全链路流,(2) استفاده از نتایج جزئی لوله های غیر همبستگی,(3) نسل قطع شده٬

## 概念

![包含 ring buffer、VAD gate 和 interruption 的 streaming audio pipeline](../assets/real-time.svg)

**Frame / chunk / window。**صدا در زمان واقعی 以固定大小的块流动──常见选择:20 ms(16 kHz 下 320 نمونه)──下游 همه چیز باید با این节奏 همراه باشد──

**Ring buffer。**固定大小的圆形缓冲──生产线 写入新框架,消费线 读取──避免在热路中分配内存──大小 ≈ حداکثر تاخیر × نمونه نرخ;2 ثانیه 16 kHz حلقه = 32,000 نمونه──

**VAD (Voice Activity Detection)。**وقتی没人说话时,关闭下游工作──Silero VAD 4.0 (2024) در هر فریم 30 ms CPU 运行时间 <1 ms──`webrtcvad`این یک راه حل جایگزین قدیمی تر است.

**Streaming ASR。**随着 صوتی رسیدن و تولید نقل و نقل جزئی 模型──Parakeet-CTC-0.6B در حالت پخش (NeMo, 2024) 下, با 320 ms تاخیر   رسیدن به 25% WER──Whisper-Streaming (Macháček et al., 2023) Whisper 切成块, 在 ~2s تاخیر 下实现近流──

**Interruption。**وقتی دستیار در حال صحبت کردن است، شما باید (a) 检测 barge-in، (b) 停止 TTS، (ج) 丢弃剩余的 LLM output―― همه اینها باید در 100ms داخل تکمیل شود، در غیر این صورت کاربر احساس می کند تا دستیار 听不见――

**WebRTC Opus transport。**20ms فریم، 48 kHz، خود تطبیق بایت ریت 8128 kbps── این یک مرورگر و استاندارد موبایل──LiveKit、Daily.co、Pion ── 2026 سال ساخت برنامه های صدا است.

**Jitter buffer。**بسته های شبکه ممکن است تصادفی یا تاخیر به رسیدن باشد. بفر جیتر 会重排并平滑;太小 → 可听的间隙,太大 →延迟──典型值为6080 ms──

### 常见坑

- **Thread contention。**GIL + مدل های سنگین Python ممکن است اجازه دهد تا موضوع صوتی 饥饿―― استفاده از کتابخانه صوتی C-callback (آداپتور صوتی PortAudio) ،并让 Python 远离热路――
- **Sample-rate conversion latency。**در لوله در حال انجام نمونه برداری 520 ms افزایش خواهد یافت. یا از قبل نمونه برداری سنگین، یا از طریق نمونه گیری مجدد با تاخیر صفر استفاده می شود.`soxr_hq`)
- **TTS priming。**حتی مانند Kokoro مانند TTS سریع، اولین درخواست نیز دارای 100200ms گرم شدن بود.
- **Echo cancellation。**没有AEC,TTS output 会重新进入mic,并触发 ASR 识别bot 自己的声音──WebRTC AEC3 است منبع باز پیش فرض──

```figure
nyquist-aliasing
```

## 动手构建

### 步骤 1: بازنواز حلق

```python
import collections

class RingBuffer:
    def __init__(self, capacity):
        self.buf = collections.deque(maxlen=capacity)
    def write(self, frame):
        self.buf.extend(frame)
    def read(self, n):
        return [self.buf.popleft() for _ in range(min(n, len(self.buf)))]
    def level(self):
        return len(self.buf)
```

ظرفیت تعیین حداکثر تاخیر بفرینگ ∙ 16 kHz ∙ 32,000 نمونه = 2 ثانیه ∙

### 步骤 2: دروازه VAD

```python
def simple_energy_vad(frame, threshold=0.01):
    return sum(x * x for x in frame) / len(frame) > threshold ** 2
```

生产环境中替换为 سیلرو VAD:

```python
import torch
vad, _ = torch.hub.load("snakers4/silero-vad", "silero_vad")
is_speech = vad(torch.tensor(frame), 16000).item() > 0.5
```

### 步骤 3: جریان ASR

```python
# Parakeet-CTC-0.6B streaming via NeMo
from nemo.collections.asr.models import EncDecCTCModelBPE
asr = EncDecCTCModelBPE.from_pretrained("nvidia/parakeet-ctc-0.6b")
# chunk_ms=320 ms, look_ahead_ms=80 ms
for chunk in audio_stream():
    partial_text = asr.transcribe_streaming(chunk)
    print(partial_text, end="\r")
```

### 步骤 4: کنترل کننده قطع

```python
class Dialog:
    def __init__(self):
        self.tts_task = None

    def on_user_speech(self, frame):
        if self.tts_task and not self.tts_task.done():
            self.tts_task.cancel()   # barge-in
        # then feed to streaming ASR

    def on_final_user_utterance(self, text):
        self.tts_task = asyncio.create_task(self.reply(text))

    async def reply(self, text):
        async for tts_chunk in llm_then_tts(text):
            speaker.write(tts_chunk)
```

این بستگی به همگام سازی I/O و قابل حذف از پخش TTS دارد.


## استفاده کن

2026 技术:

| 层 | 选择 |
|-------|------|
| Transport | LiveKit (WebRTC) or Pion (Go) |
| VAD | Silero VAD 4.0 |
| Streaming ASR | Parakeet-CTC-0.6B or Whisper-Streaming |
| LLM first-token | Groq, Cerebras, vLLM-streaming |
| Streaming TTS | Kokoro or ElevenLabs Turbo v2.5 |
| Echo cancel | WebRTC AEC3 |
| End-to-end native | OpenAI Realtime API or Moshi |

## 常见陷

- **Buffering 500 ms to be safe。**بفر *就是* کف تاخیر شما
- **Not pinning threads。**بازگشت صدا در اولویت پایین تر از رشته UI 上 = 负载出现故障。
- **TTS chunks too small。**. 200ميس از قطعات ميتونه به آثار صوتي که ميتونن بشنونن
- **No jitter buffer。**واقعا شبکه ها عصبانی هستند، هیچ چیز ساده ای وجود ندارد، اما پاپ ها ظاهر می شوند.
- **Single-shot error handling。**لوله هاي صداي بايد ضد تصادف باشند. استثناي در جلسه قتل هست.

## تحویلش بده

保存为 `outputs/skill-realtime-designer.md`◊ طراحی یک لوله صوتی در زمان واقعی، و برای هر مرحله  ارائه بودجه های خاص تاخیر

## تمرین

1. **Easy。**运行 `code/main.py`◊ شبیه به بازدار حلقه + انرژی VAD ؛ برای یک جریان 10 ثانیه ی ساختگی                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         
2. **Medium。**استفاده کنید`sounddevice`، ساخت یک مرور از طریق حلقه، با 20ms فریم  پردازش میکروفون خود را و در هر فریم  چاپ حالت VAD
3. **Hard。**استفاده کنید`aiortc`构建一个完整双重回声测试:浏览器 → WebRTC → Python → WebRTC →浏览器──用1 kHz脉冲 测量玻璃到玻璃延迟──

## 关键术语

| 术语 | 人们常说 | 实际含义 |
|------|-----------------|-----------------------|
| Ring buffer | circular queue | 用于 audio frames 的固定大小、lock-free（或 SPSC-locked）FIFO。 |
| VAD | Silence gate | 标记 speech 与 non-speech 的 model 或 heuristic。 |
| Streaming ASR | Real-time STT | 随着 audio 到达输出 partial text；bounded lookahead。 |
| Jitter buffer | Network smoother | 对乱序 packets 进行 queue reordering；典型值 60–80 ms。 |
| AEC | Echo cancellation | 减去 speaker-to-mic feedback path。 |
| Barge-in | User interrupt | 系统在 TTS 中途检测到用户说话；必须取消 playback。 |
| Full duplex | Simultaneous both ways | 用户和 bot 可以同时说话；Moshi 是 full duplex。 |

## 延伸阅读

- [Macháček et al. (2023). Whisper-Streaming](https://arxiv.org/abs/2307.14743) پاره شده و نزدیک به جریان است
- [Kyutai (2024). Moshi](https://kyutai.org/Moshi.pdf) دوپلیکس کامل 200 ms تاخیر
- [LiveKit Agents framework (2024)](https://docs.livekit.io/agents/) سازنده سازنده صوتی تولید
- [Silero VAD repo](https://github.com/snakers4/silero-vad) زیر 1 ms VAD،Apache 2.0
- [WebRTC AEC3 paper](https://webrtc.googlesource.com/src/+/main/modules/audio_processing/aec3/) منبع باز 下的 بازگشت لغو
