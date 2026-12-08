# نماینده های صدا:پیپکت و LiveKit

> عوامل صوتی یک کلاس اول و درجه تولید در سال 2026 هستند. Pipecat ارائه می دهد خط لوله مبتنی بر چارچوب پایتون.

**Type:** Learn
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 · 01 (Agent Loop), Phase 14 · 12 (Workflow Patterns)
**Time:** ~60 minutes

## هدف یادگیری
- 描述 پیپکت 基于 frame 的管道:DOWNSTREAM( منبع→سینک) و UPSTREAM(کنترول)
- در حال حاضر، این شرکت در حال انجام فعالیت های خود را در زمینه ی تولید و تولید تولید تولیدات است.
- توضیح دو کلاس عامل صدا LiveKit Agents (MultimodalAgent, VoicePipelineAgent) و موقعیت های مناسب آنها
- 总结 2026 سال تولید محیط تاخیر پیش بینی و همچنین این پیش بینی ها چگونه به انتخاب ساخت و ساز منجر می شود.

## 问题
اجنتی صدا نیست یک حلقه متن خارج از TTS. تاخیر بودجه بسیار سخت است.

## 概念
### پیپکت (pipecat-ai/pipecat)

- 基于 Python framework 
- `Frame`→ `FrameProcessor`زنجیره ای
- دو جهت جریان:
  - **DOWNSTREAM** منبع → سنگم  صوتی وارد، TTS خارج)
  - **UPSTREAM** بازخورد و کنترل  لغو  متریک  بارج-این)
- `PipelineTask`از طریق حوادث`on_pipeline_started``on_pipeline_finished``on_idle_timeout`) و برای استفاده از متریک/تراسیم/RTVI مشاهده کنندگان  مدیریت چرخه زندگی

لوله های معمولی:

```
VAD (Silero) → STT → LLM (context alternates user/assistant) → TTS → transport
```

حمل و نقل: روزانه ✓ LiveKit ✓ SmallWebRTCTransport ✓ FastAPI WebSocket ✓ WhatsApp ✓

جریان های پیپکت  افزایش مکالمات ساختار یافته (آلهای دولت) ―― Pipecat Cloud 是 زمان اجرا مدیریت شده٬٬

### LiveKit (livekit/agents)

- 通过 WebRTC مدل های هوش مصنوعی  به کاربران متصل شود
- 核心概念:`Agent``AgentSession``entrypoint``AgentServer`
- دو کلاس عامل صدا:
  - **MultimodalAgent**  از طریق OpenAI برنامه های زمان واقعی یا مشابهی پردازش مستقیم صوتی
  - **VoicePipelineAgent** STT → LLM → TTS کاسکات؛ ارائه کنترل در سطح متن
- 通过 مدل ترانسفورمتر 实现 تشخیص چرخش معنوی
- اصل زندگی MCP 集成──
- از طریق SIP  پشتیبانی از تلفن:
- 通过 LiveKit Inference 提供 50+ مدل، بدون نیاز به کلید های API؛ از طریق افزونه ها نیز می توان به 200+ مدل متصل شد.

### پلتفرم های تجاری

Vapi( بهینه سازی پس از تکنولوژی پیشرفته (~450~600ms) و Retell(180 بار آزمون تماس در میان پایان تا در میان پایان ~600ms) ساخت بر روی این برنامه ها.

### این روش خیلی ساده است

- **没有 barge-in handling。**استفاده کننده قطع؛کارگری ادامه صحبت میکند.
- **忽略 STT confidence。**低信心 نوسخه ها 被当成事实送入 LLM──应基于信心做门,或请求确认──
- **TTS mid-sentence cutoff。**وقتی که خط لوله در میان محاوره ها از بین می رود، TTS باید این را بداند، وگرنه باید صدا را قطع کند.
- **忽略 latency budget。**هر جزء 50 تا 200ms رو افزایش میده.

### تاخیر های معمول 2026

- VAD:2060ms
- STT جزئي:100250ms
- LLM 首个 توکن:150400ms
- اولین صدا TTS: 100200ms
- RTT حمل و نقل: 3080ms

端到端 450600ms 属于高级体验──8001200ms 很常见──任何> 1500ms 经验都会感觉已经坏了──


```figure
voice-pipeline
```

## ساختش
`code/main.py`یک خط لوله بازی مبتنی بر چارچوب است که شامل:

- `Frame`انواع:آدیو,ترانسکریپت,متن,تتس_آدیو,کنترول)
- 带有 `process(frame)``Processor`رابط
- یک پنج مرحله خط لوله ((VAD → STT → LLM → TTS → حمل و نقل) ، به منظور پردازشگرهای اسکریپت ‬
- يه قاب لغو UPSTREAM براي نشان دادن بارج-این

运行它:

```
python3 code/main.py
```

تا به حال، این برنامه ها به طور معمول ادامه پیدا کرده و یک بار هم TTS در حال توقف در حال بازپسین است.

## استفاده کن
- **Pipecat**با کنترل کامل پردازنده های سفارشی Python-first قابل اتصال ارائه دهندگان
- **LiveKit Agents**براي اولين عمليات وب آر تي سي و تلفن استفاده ميکنه
- **Vapi / Retell**به خاطر استفاده از اجننت های صداي میزبان تیم وب آر تی سی
- **OpenAI Realtime / Gemini Live**استفاده شده برای صدا مستقیم

## تحویلش بده
`outputs/skill-voice-pipeline.md`搭建一个Pipecat 形态的语音管道 脚手架,包含 VAD + STT + LLM + TTS + حمل و نقل,以及运输船

## تمرین
1. 给你的玩具管线 添加测量观察:统计每阶段每秒的框架 数量──延迟在哪里累积?
2. 实现 اعتماد-گیت STT:低于值时,请求 میشه اینو تکرار کنی؟
3. 添加语义转检:简单规则  اگر نقل قول 以 "?" 结尾,则视为结束转
4. 阅读 Pipecat's transport docs──把 stdlib transport 替换为 SmallWebRTCTransport config(stub)。
5. در همان سوال بالا اندازه گیری OpenAI Realtime با STT+LLM+TTS کاسکاد٬ کنترل سطح متن  چه مقدار تاخیر هزینه را به همراه آورد؟

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Frame | "Event" | pipeline 中有类型的数据单元（audio、transcript、text、control） |
| Processor | "Pipeline stage" | 带有 process(frame) 的 handler |
| DOWNSTREAM | "Forward flow" | 从 source 到 sink：audio in，speech out |
| UPSTREAM | "Feedback flow" | Control：cancel、metrics、barge-in |
| VAD | "Voice activity detection" | 检测用户何时正在说话 |
| Semantic turn detection | "Smart end-of-turn" | 基于 model 判断用户已经说完 |
| MultimodalAgent | "Direct audio agent" | Audio in，audio out；中间没有 text |
| VoicePipelineAgent | "Cascade agent" | STT + LLM + TTS；text-level control |

## 延伸阅读
- [Pipecat docs](https://docs.pipecat.ai/getting-started/introduction)                                                 
- [LiveKit Agents docs](https://docs.livekit.io/agents/) WebRTC + صداهای اولیه
- [Vapi](https://vapi.ai/) سیستم عامل مدیریت شده صدا
- [Retell AI](https://www.retellai.com/) صدا مدیریت شده،بند مارک تاخیر
