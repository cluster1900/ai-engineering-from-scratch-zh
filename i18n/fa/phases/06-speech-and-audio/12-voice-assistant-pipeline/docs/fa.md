# 构建语音助手 خط لوله  مرحله 6 Capstone

> همه مطالب درس 01-11 را به هم متصل کنید. یک دستیار صوتی را بسازید که به آن گوش دهد.

**Type:** 构建
**Languages:** Python, TypeScript
**先修要求:**مرحله 6 · 04, 05, 06, 07, 11; مرحله 11 · 09 (دعوت به عملکرد)
**Time:** ~120 分钟

## 问题

构建一个端到端助手:

1. 捕获麦克风输入 ((16 kHz مونو)
2. 检测用户语音的开始/结束──
3.  ادامه پخش 转写。
4. به یک مدرک تحصیلی که می توان از ابزارها استفاده کرد
5. ميخوام متن هاي LLM رو به TTS پخش کنم
6. به کاربران پخش می کنیم
7. اگر کاربر در راه برگشت قطع شود، توقف کند.

لیتینسی  هدف: در لپ تاپ CPU، از کاربر گفت گفت کامل شروع، 800 ms 内输出 اولین TTS بایت صوتی. کیفیت  هدف:不漏词、不在静音时幻觉出字幕、不发生语音克隆 泄漏、不让快速注射成功──

## 概念

![语音助手 pipeline: mic → VAD → STT → LLM+tools → TTS → speaker](../assets/voice-assistant.svg)

### 七个组件

1. **Audio capture。**میک → 16 kHz mono → 20 ms chunks── معمولا در Python استفاده می شود `sounddevice`, تولید محیط استفاده از اصل زنده AudioUnit/ALSA/WASAPI
2. **VAD（Lesson 11）。**Silero VAD @ حد 0.5,منطق 250ms, خاموشی 500ms, ارسال "ابتدا" و "نهایت" سیگنال
3. **流式 STT（Lesson 4-5）。**پخش پویا-سریمنگ٬پراکیت-TDT یا دیپگرام نووا-3٬API)٬ بخشی از نسخه های نهایی٬
4. **带 tool calling 的 LLM。**GPT-4o / Claude 3.5 / Gemini 2.5 Flash。 ابزار استفاده از JSON schema。 توکن های جریان。
5. **Streaming TTS（Lesson 7）。**Kokoro-82M (بهترین مدل باز) یا کارتیزیا Sonic (بهترین مدل باز)
6. **Playback。**سخنران خارج؛ 低带宽网络使用 oppus-encode。
7. **Interruption handler。**اگر VAD در زمان پخش TTS 触发, توقف پخش,取消 LLM, restart STT

### سه حالت شکست رو تجربه میکنی

1. **First-word clip。**VAD 启动晚一拍──用户的"هی" 丢失──起始门 用0.3而不是0.5──
2. **Mid-response interrupt confusion。**استفاده کننده  ادامه تولید  استفاده کننده 
3. **Silence hallucination。**Whisper 在静音 گرم کردن قاب 上输出 "از دیدن تشکر"──始终使用 VAD-gate──

### 2026 تولید دسته های مرجع

| Stack | Latency | License | Notes |
|-------|---------|---------|-------|
| LiveKit + Deepgram + GPT-4o + Cartesia | 350-500 ms | commercial API | 2026 行业默认方案 |
| Pipecat + Whisper-streaming + GPT-4o + Kokoro | 500-800 ms | mostly open | 对 DIY 友好 |
| Moshi (full-duplex) | 200-300 ms | CC-BY 4.0 | Single-model；不同架构，lesson 15 |
| Vapi / Retell (managed) | 300-500 ms | commercial | 最快上线；定制能力有限 |
| Whisper.cpp + llama.cpp + Kokoro-ONNX | offline | open | 隐私 / edge |


```figure
v4-voice-latency
```

## ساخت و ساز

### 步骤 1: 带 chunking 的 میکرو ضبط(پسیدوکوید)

```python
import sounddevice as sd

def mic_stream(chunk_ms=20, sr=16000):
    q = queue.Queue()
    def cb(indata, frames, time, status):
        q.put(indata.copy().flatten())
    with sd.InputStream(channels=1, samplerate=sr, blocksize=int(sr * chunk_ms/1000), callback=cb):
        while True:
            yield q.get()
```

### مرحله 2: بازداشت مجدد

```python
def capture_turn(stream, vad, pre_roll_ms=300, silence_ms=500):
    buf, pre, triggered = [], collections.deque(maxlen=pre_roll_ms // 20), False
    silent = 0
    for chunk in stream:
        pre.append(chunk)
        if vad(chunk):
            if not triggered:
                buf = list(pre)
                triggered = True
            buf.append(chunk)
            silent = 0
        elif triggered:
            silent += 20
            buf.append(chunk)
            if silent >= silence_ms:
                return b"".join(buf)
```

### 步骤 3: پخش STT → LLM → TTS

```python
async def turn(audio_bytes):
    transcript = await stt.transcribe(audio_bytes)
    async for token in llm.stream(transcript):
        async for audio in tts.stream(token):
            await speaker.play(audio)
```

### مرحله 4: LLM در حلقه call tool

```python
tools = [
    {"name": "get_weather", "parameters": {"location": "string"}},
    {"name": "set_timer", "parameters": {"seconds": "int"}},
]

async for chunk in llm.stream(user_text, tools=tools):
    if chunk.type == "tool_call":
        result = dispatch(chunk.name, chunk.args)
        continue_streaming(result)
    if chunk.type == "text":
        await tts.stream(chunk.text)
```

### مرحله 5: کنترل قطع

```python
tts_task = asyncio.create_task(tts_loop())
while True:
    chunk = await mic.get()
    if vad(chunk):
        tts_task.cancel()
        await speaker.stop()
        await new_turn()
        break
```

## استفاده

查看 `code/main.py`در این مدل، یک شبیه سازی قابل اجرا وجود دارد که با استفاده از مدل های ستب 串起全部七组件، بنابراین حتی بدون سخت افزار، شما همچنین می توانید لوله را ببینید شکل.

- `silero-vad`(`pip install silero-vad`)
- `deepgram-sdk`یا`openai-whisper`
- `openai`(`gpt-4o`) یا `anthropic`
- `kokoro`یا`cartesia`
- استفاده از I/O`sounddevice`

## 常见陷

- **永久记录 PII。**در اکثر حوزه های قضایی، صداهای کامل به PII تعلق دارند.
- **没有 barge-in。**.کاربری میخواد قطع کنه .کارگزار تو باید حرف زدن رو متوقف کنه
- **阻塞的 TTS。**هم قدم TTS 会阻塞事件循环──使用async یا单独线程──
- **没有 tool-call 错误处理。**ابزارها شکست خورده خواهند بود. باید خطا + دوباره امتحان کنید.
- **过度激进的 hallucination filters。**过过度时,助手会反复说"من نمی توانم کمک کنم با این.";过不足时,它什么都敢说──用持久的设置校准──
- **没有 wake-word 选项。**همیشه گوش دادن به حرف ها است.

## 交付

保存为 `outputs/skill-voice-assistant-architect.md`                                                                                                                                                                                                                                                              

## تمرین

1. **Easy。**运行 `code/main.py` از طریق ماژول های استوب شبیه به یک نوبت کامل از انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهای انتهایان.
2. **Medium。**از قبل ثبت شده`.wav`上的真实 Whisper مدل 替换 STT stub──测量 WER 和 آخر به آخر تاخیر──
3. **Hard。**添加 ابزار تماس:实现 `get_weather`(API هرچیزی) و `set_timer`▽ 让LLM 通过工具 路由,并验证 当用户说"设置5分钟计时器"时,正确函数会触发,且语音回复会确认。

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Turn | 用户 + 助手的一次往返 | 一个由 VAD 界定的用户语音 + 一个 LLM-TTS 回复。 |
| Barge-in | 打断 | 用户在助手说话时开口；助手停止。 |
| Wake word | "Hey assistant" | 短关键词检测器；Porcupine、Snowboy、openWakeWord。 |
| End-pointing | Turn 结束 | VAD + min-silence 决策，用于判断用户已经说完。 |
| Pre-roll | 语音前缓冲 | 保留 VAD 触发前 200-400 ms 的 audio，以避免 first-word clip。 |
| Tool call | 函数调用 | LLM 发出 JSON；runtime dispatch；result 回填到 loop 中。 |

## 延伸阅读

- [LiveKit — 语音 agent quickstart](https://docs.livekit.io/agents/) 生产级参考。
- [Pipecat — 语音 agent examples](https://github.com/pipecat-ai/pipecat) برای ساخت و ساز دوستانه
- [OpenAI Realtime API](https://platform.openai.com/docs/guides/realtime) مدیریت صدای بومی 路径。
- [Kyutai Moshi](https://github.com/kyutai-labs/moshi) دوگلو کامل 参考(درس 15)
- [Porcupine wake-word](https://picovoice.ai/products/porcupine/) بیداری دروازه زدن
- [Anthropic — tool use guide](https://docs.anthropic.com/en/docs/build-with-claude/tool-use) تماس با عملکرد LLM
