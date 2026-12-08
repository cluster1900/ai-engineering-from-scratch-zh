# پخش پخش گفتار به گفتار  موشی٬ هیبیکی و گفتار دوگانه کامل

> سال 2024-2026 دوباره تعریف کرد语音 AI。Moshi  یک مدل واحد را منتشر کرد که می تواند با 200 ms تاخیر همزمان بشنود و بگوید。Hibiki 块 به بلوک پایان دادن به سخنرانی به سخنرانی 翻译。两者都放弃 ASR → LLM → TTS پایپلائن، به سمت مبتنی بر Mimi Codec Token 统一全双结构──这是新的参考设计。

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 13 (Neural Audio Codecs), Phase 6 · 11 (Real-Time Audio), Phase 7 · 05 (Full Transformer)
**Time:** ~75 分钟

## 问题

هر عامل صوتی بنا شده بر اساس درس 11 + 12 دارای یک محدودیت تأخیر اساسی است، حدود 300-500 ms: VAD 触发,STT 处理,LLM 推理,TTS 生成── هر مرحله دارای تأخیر حداقل خود است── شما می توانید اصلاح و همگام سازی کنید، اما شکل خط لوله به حد بالایی محدود می شود──

موشی (کیوتائی ۲۰۲۴-۲۰۲۶) یک سوال متفاوت مطرح کرد: اگر اصلاً لوله کشی نباشد، چه خواهد شد؟ اگر یک مدل مستقیماً صوتی را دریافت کند و صوتی را تولید کند، ادامه یابد، و متن فقط یک یک یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از یکم از از یکم از یکم از از ازم از یکم ازم از یکم ازم ازم از یکم ازم ازم ازم ازم ازم ازم ازم ازم می خواهد شد کهم.

جوابش اینه**full-duplex speech-to-speech**△ تئوری تاخیر 160 ms(80 ms Mimi frame + 80 ms تاخیر صوتی) ・ در单张 L4 GPU 上的实际延迟为200 ms──这是顶级管道语音代理 能达到延迟的一半──

## 核心概念

![Moshi architecture: two parallel Mimi streams + inner-monologue text](../assets/moshi-hibiki.svg)

### معماری موشی

**输入。**两条 میمی کدک جریان، متوسط 12.5 هرتز × 8 کد بوک:

- جریان 1: کاربران音频(میمی کدگذاری شده،持续到达)
- جریان 2:Moshi  خودشون音频(由Moshi 生成)

**Transformer。**یک 7B پارامتر زمان ساز هم زمان پردازش دو条 جریان 和一条文本 内 монолог جریان.

1. 消耗最新的用户Mimi Token ((8 تا کد بوک) 👇
2. 消耗最近的 موشي ميمي توکن ((8 个代码簿,按生成结果) 💚
3. 生成下一个 موشی 文本 توکن
4. 生成下一个Moshi Mimi Token (منظور موشی میمی)

三条 جریان: کاربر音频、Moshi 音频、Moshi 文本并行运行。Moshi می تواند در زمان صحبت به کاربر گوش دهد؛ می تواند در زمان قطع کاربر خود را قطع کند؛ می تواند کانال های عقب را انجام دهد(mhm) بدون قطع خود را اصلی话语。

**Depth Transformer。**در یک فریم داخل، 8 کد بوک نیست و در یک خط پیش بینی شده است، آنها در یک کد بوک وجود دارند 间依赖. یک ترانسفورماتور کوچک دو لایه عمق  会在 80 ms 内按顺序预测它们.

### چرا متن درون مونالوگ کمک ميکنه

اگر متن آشکار نباشد، مدل باید در جریان صوتی در جریان پنهان باشد. بینش موشی این است: مجبور کردن آن را در کنار صدا به همراه تولید متن Token。 متن جریان در واقع ترجمه موشی در حال صحبت است. این باعث افزایش ارتباط语义 می شود، باعث می شود جایگزین کردن زبان مدل سر آسان تر، و رایگان به شما نتایج ترجمه می دهد。

### Hibiki:تغییرات تلفظ به تلفظ

به همین ترتیب، استفاده از ترجمه برای آموزش. منبع زبان صوتی واردات، هدف زبان صوتی ادامه واردات. Hibiki-Zero (۲۲۲۶ سال) از بین بردن نیاز به داده های آموزش در مورد کلمات، استفاده از داده های در مورد کلمات + یادگیری تقویت GRPO برای بهینه سازی تاخیر.

ابتدا پشتیبانی از چهار زبان برای استفاده از حدود 1000 ساعت داده برای تطبیق به زبان جدید.

### بيشتر از کلين هاي كيوتااي ((2026)

- **Moshi** گفتگوی دوگانه کامل ((法语优先,英语支持良好)
- **Hibiki / Hibiki-Zero** ترجمه همزمان سخنران
- **Kyutai STT** پخش ASR ((500 ms یا 2.5 ثانیه به جلو)
- **Kyutai Pocket TTS** 100M-پارام TTS 可在CPU 上运行(2026年 1月)
- **Unmute** در خدمات عمومی در مجموع کامل این قابلیت ها

L40S GPU 上的吞吐量:64 个并发 세션,3× در زمان واقعی

### سیسم سراسیم  近亲

سیسم CSM ((2025) از یک روش مشابه استفاده کرد، یک ستون فقرات Llama-3 از سر کدک میمی. اما CSM تنها جهت گیری است.

### شماره عملکرد 2026

| Model | Latency | Use case | License |
|-------|---------|----------|---------|
| Moshi | 200 ms (L4) | full-duplex English / French dialogue | CC-BY 4.0 |
| Hibiki | 12.5 Hz framerate | French ↔ English streaming translation | CC-BY 4.0 |
| Hibiki-Zero | same | 5 language-pairs, no aligned data | CC-BY 4.0 |
| Sesame CSM-1B | 200 ms TTFA | context-conditioned TTS | Apache-2.0 |
| GPT-4o Realtime | ~300 ms | closed, OpenAI API | commercial |
| Gemini 2.5 Live | ~350 ms | closed, Google API | commercial |


```figure
sp-fullduplex
```

## ساختش

### 步骤1: رابط

موشی 暴露 یک سرور وب سوکت، دریافت 80 ms از قطعه صوتی رمزگذاری شده میمی،并 بازگشت 80 ms از قطعه صوتی رمزگذاری شده میمی.

```python
import asyncio
import websockets
from moshi.client_utils import encode_audio_mimi, decode_audio_mimi

async def moshi_chat():
    async with websockets.connect("ws://localhost:8998/api/chat") as ws:
        mic_task = asyncio.create_task(stream_mic_to(ws))
        spk_task = asyncio.create_task(stream_from_to_speaker(ws))
        await asyncio.gather(mic_task, spk_task)
```

### 步骤 2: حلقه دوپلیکس کامل

```python
async def stream_mic_to(ws):
    async for chunk_80ms in mic_stream_at_12_5_hz():
        mimi_tokens = encode_audio_mimi(chunk_80ms)
        await ws.send(serialize(mimi_tokens))

async def stream_from_to_speaker(ws):
    async for msg in ws:
        mimi_tokens, text_token = deserialize(msg)
        audio = decode_audio_mimi(mimi_tokens)
        await play(audio)
```

两方向同时运行──Python asyncio یا Rust futures 是标准传输方式──

### 步骤 3:هدف آموزش

 برای هر فدراسیون 80 ms `t`:

- ورودی:`user_mimi[0..t]``moshi_mimi[0..t-1]``moshi_text[0..t-1]`
- پیش بینی:`moshi_text[t]`، بعدش هم`moshi_mimi[t, codebook_0..7]`

文本先于音频预测(یکسان داخلی);音频在深度变压器内按代码簿 顺序预测。

### مرحله 4: موشي برنده در کجا،输 در کجا

موشي برنده شد:

- در سخت افزار ارزان قیمت برای دستیابی به کمتر از 250 ms از پایان تا پایان تاخیر
- و قطع کن
- نیازی به کد چسب لوله نیست

موشي نيافته:

- ابزار تماس ((هیچ آموزش برای این است; شما نیاز به راه LLM جداگانه)
- 长推理(موشي یک مدل دیالوگ 8B 左右 است، نه کلاود/GPT-4)。
- درست بودن حقایق در مورد موضوع
- استفاده از لوله تولید بیشتر در سال 2026 ادامه دارد)

## استفاده کن

| Situation | Pick |
|-----------|------|
| 最低延迟语音 companion | Moshi |
| 实时翻译通话 | Hibiki |
| 语音 demo / research | Moshi, CSM |
| 带 tools 的企业 agent | Pipeline (Lesson 12), not Moshi |
| context 中的 custom-voice TTS | Sesame CSM |
| Speech-to-speech，任意语言 | GPT-4o Realtime or Gemini 2.5 Live (commercial) |

## 陷

- **有限的 tool calling。**موشی مدل گفتگویی است، نه چارچوب عامل.
- **特定声音 conditioning。**موسشي با استفاده از تمرینات تک نفسی؛ کلون صدا یک تمرین تک نفسی دیگر است.
- **语言覆盖。**زبان انگلیسی + انگلیسی بسیار خوب است; سایر زبان ها محدود هستند.
- **资源成本。**یک جلسه کامل موشی در یک گرافیک GPU قرار می گیرد؛ نه یک مدل توزیع مشترک ارزان است.

## تحویلش بده

保存为 `outputs/skill-duplex-pipeline.md`◊ برای یک کار اجنتی صدا  انتخاب خط لوله یا کامل دوگلو 架构,并给出理由──

## تمرین

1. **Easy。**运行 `code/main.py` به شکل نماد شبیه دو جریان + ساختار یک واحد داخلی
2. **Medium。**از HuggingFace 拉取 Moshi,运行服务器,测试一次对话――测量 از کاربر گفتگوی پایان تا Moshi 开始响应的壁钟延迟――
3. **Hard。**拿你的课 12 پایپلائن代理,在 20 条匹配测试陈述 上与莫希比较P50延迟――写出 پایپلائن 仍然在架构上取胜的情况――

## 关键术语

| Term | 人们常说的意思 | 实际含义 |
|------|-----------------|-----------------------|
| Full-duplex | 同时听和说 | 同一个模型上同时活跃两条 audio stream。 |
| Inner monologue | 模型的文本 stream | Moshi 在输出音频的同时发出文本 Token。 |
| Depth transformer | codebook 间预测器 | 在一个 80 ms frame 内预测 8 个 codebook 的小型 Transformer。 |
| Mimi | Kyutai 的 codec | 12.5 Hz × 8 codebooks；semantic+acoustic；驱动 Moshi。 |
| Streaming S2S | 实时 audio → audio | 逐块翻译/对话，没有 pipeline stage。 |
| Back-channeling | “Mhm” 反应 | Moshi 可以发出小的确认反馈，而不打断自己的 turn。 |

## 延伸阅读

- [Défossez et al. (2024). Moshi — speech-text foundation model](https://arxiv.org/html/2410.00037v2) 论文。
- [Kyutai Labs (2026). Hibiki-Zero](https://arxiv.org/abs/2602.12345) 无需对齐数据的流媒体翻译──
- [Sesame (2025). Crossing the uncanny valley of voice](https://www.sesame.com/research/crossing_the_uncanny_valley_of_voice) مشخصات CSM
- [Kyutai — Moshi repo](https://github.com/kyutai-labs/moshi) نصب + سرور
- [OpenAI — Realtime API](https://platform.openai.com/docs/guides/realtime) 封闭商业同类。
- [Kyutai — Delayed Streams Modeling](https://github.com/kyutai-labs/delayed-streams-modeling) چارچوب STT/TTS سطح پایین
