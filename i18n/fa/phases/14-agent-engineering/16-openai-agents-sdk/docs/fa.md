# SDK های OpenAI: تحویل دادن، نگهبانان، ردیابی

> OpenAI Agents SDK مبتنی بر پاسخ API ساخت Lightweight کلاس چند عامل چارچوب است.`transfer_to_<agent>`ابزارها٬ گاردریل 会在输入或输出 上触发٬ ردیابی 默认开启٬

**Type:** Learn + Build
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 · 01 (Agent Loop), Phase 14 · 06 (Tool Use)
**Time:** ~75 minutes

## هدف یادگیری
- پنج تا از ابتدایی های OpenAI Agents SDK رو توضیح بده
- توضیح دادن: چرا آنها به عنوان ابزار ساخته شده اند 模型 ببینید نام 形状是什么,以及文本 如何转移──
- 区分 ورودی محافظ٬ ورودی محافظ و ورودی محافظ ابزار؛ توضیح `run_in_parallel`با حالت مسدود کردن
- با استفاده از stdlib 实现 یک با دست دادن + guardrails + span-style ردیابی اجرا وقت

## 问题
无法干净 مندوبین آژانس ها سرانجام همه مطالب را در یک پرامپت قرار می دهند. 无防护的代理 ها PII را تحویل می دهند.

## 概念
### پنج نوع ابتدایی

1. **Agent.**LLM + دستورالعمل + ابزار + کمک های دستی
2. **Handoff.**به یک نماینده دیگه بده.`transfer_to_<agent_name>`ابزار...
3. **Guardrail.**برای ورودی ((فقط اولین عامل) 、خروج ((فقط آخرین عامل) یا درخواست ابزار ((هر ابزار عملکرد) تایید کنید。
4. **Session.**跨 turns ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬
5. **Tracing.**نسل های LLM٬ کال های ابزار٬ کمک ها٬ محافظین

### دست دادن به عنوان ابزار

مدل در لیست ابزارش هست`transfer_to_billing_agent`❖ استفاده از آن به زمان اجرا ارسال سیگنال:

1. 复制 متن مکالمه`nest_handoff_history`بيتا به سقوطش ادامه ميده
2. استفاده از هدف عامل دستورالعمل ابتداء هدف عامل
3. با هدف بازيکن ادامه بدين

این مدل نظارت بر تولید است درس 13 / درس 28)

### رایل های نگهبان

سه نوع:

- **Input guardrails.**در اولین عامل واردات 上运行. در هر تماس LLM قبل از رد کردن درخواست های غیر امن یا فراتر از محدوده.
- **Output guardrails.**در آخرين بازيکن از بازيکن ها، بازيکن هاي اطلاعاتي، نقضات سيستم، پاسخ هاي بدرفتار
- **Tool guardrails.**按 تابع- ابزار 运行──ثبات های معتبر٬ مجوزهای بررسی٬ اجرای حسابرسی٬

حالت:

- **Parallel**(默认) ・گاردریل LLM با اصلی LLM 同时运行。较低尾延迟。如果触发,主要LLM的工作会被丢弃(浪费代币) ・
- **Blocking**(`run_in_parallel=False`.♪ گاردریل LLM پیش运行♪♪ اگه触发, مکيه تماس نمیشه تلف شد Token♪♪

. ساید سه سیم می ریز`InputGuardrailTripwireTriggered`-`OutputGuardrailTripwireTriggered`

### ردیابی

هر دفعه توليد LLM٬ تماس ابزار٬ کمک و نگهباني شهر يک زمان پخش ميکنه٬`OPENAI_AGENTS_DISABLE_TRACING=1`میرم بیرون`add_trace_processor(processor)`会将扩展到您自己的后端,同时也发送到OpenAI的后端.

### جلسات

`Session`◎ تاریخچه مکالمه ها ◎ SQLite、Redis、自定义)`Runner.run(agent, input, session=session)`会自动加载并添加──

### این روش خیلی ساده است

- **Handoff drift.**مامور A دستش رو به مامور B بده، مامور B دستش رو به مامور A بده
- **Guardrail bypass.**محافظ ابزار فقط در ابزار عملکرد بالا触发؛ ابزار内置 (فایل خواننده  وب جلب) نیاز به سیاست جداگانه است.
- **Over-tracing.**در طول دوره ها شامل محتوای حساس است.


```figure
ae-agent-handoff
```

## ساختش
`code/main.py`با استفاده از stdlib 实现 شکل SDK:

- `Agent``FunctionTool``Handoff`(به عنوان ابزار عملکرد 语义带有转移)
- 带输入/输出/ ابزار محافظ٬ هاندف ارسال 和 hop counter 的 `Runner`
- یک فرستنده کوتاه مدت ساده برای نشان دادن شکل ردی
- یک عامل ترسیم، بر اساس سوال کاربران دست به صورت صورت صورتحساب یا پشتیبانی؛ گاردریل می تواند در یک ورودی بالا تاپیک شود.

运行:

```
python3 code/main.py
```

ردیابی نشان داد دو انتقال موفق، یک سفر در راه اندازی و یک درخت در مقایسه با SDK واقعی.

## استفاده کن
- **OpenAI Agents SDK**برای محصولات اول OpenAI استفاده می شود.
- **Claude Agent SDK**(درسی 17) برای محصولات اول کلاود استفاده می شود.
- **LangGraph**(درسه 13) برای استفاده از شرایطی که می خواهید بیان کنید و رزومه پایدار باشید.
- **Custom**به صورت حال شما نیاز به کنترل دقیق دارید (تصاویر)

## تحویلش بده
`outputs/skill-agents-sdk-scaffold.md`یک برنامه SDK ایجنتی، شامل عامل ترسیم٬ هاندوف٬ ورودی/خروجی/آداپتور محافظ٬ فروشگاه جلسات و پردازنده ردیابی٬

## تمرین
1. 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添加 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添 添    添     添      添 添                                                                                                                                                                                                        
2. .`nest_handoff_history`实现为一个选项:在转载前将前文崩 成一个总结──
3. 编写一个阻断输出 guardrail──比较会触发它的提示与通过提示的延迟──
4. .`add_trace_processor` به ثبت کننده JSON متصل شود  به هر زمان ارسال می کند  چه شکل دارد؟
5. 阅读 SDK doc──将你的STDlib玩具端口到 `openai-agents-python`تو کجا هستي که اشتباه ميکني؟

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Agent | "LLM + instructions" | SDK 中的 Agent type；拥有 tools 和 handoffs |
| Handoff | "Transfer" | 模型调用以 delegate 给另一个 agent 的 tool |
| Guardrail | "Policy check" | 对 input / output / tool invocation 的 validation |
| Tripwire | "Guardrail trip" | guardrail 拒绝时抛出的 exception |
| Session | "History store" | runs 之间持久化的 conversation memory |
| Tracing | "Spans" | 覆盖 LLM + tool + handoff + guardrail 的内置 observability |
| Blocking guardrail | "Sequential check" | Guardrail 先运行；trip 时不浪费 Token |
| Parallel guardrail | "Concurrent check" | Guardrail 同时运行；latency 更低，trip 时浪费 Token |

## 延伸阅读
- [OpenAI Agents SDK docs](https://openai.github.io/openai-agents-python/) ابتدایی ها٬ دستکاری ها٬ محافظ ها٬ ردیابی
- [Claude Agent SDK overview](https://platform.claude.com/docs/en/agent-sdk/overview) کلاود 风格的 همتایی
- [Anthropic, Building Effective Agents](https://www.anthropic.com/research/building-effective-agents) 何時真正应该使用手渡
- [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) دامنه SDK های عامل 映射到的标准
