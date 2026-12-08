# دروازه های هوش مصنوعی  LiteLLM、Portkey、Kong AI Gateway、Bifrost

> دروازه 位于你的应用和模型供应商 之间──核心功能是供应商路由、fallback、retries、rate limiting、secret references、observability、guardrails──2026 سال بازار分化:**LiteLLM**این سیستم عامل MIT OSS، پشتیبانی از 100+ ارائه دهنده، OpenAI سازگار است، اما در حدود 2000 RPS 时会崩(8 GB حافظه، با انتشار معیار، شکست های کاسکادی در میان ظاهر شده است) ؛ بهترین مناسب برای پایتون 、<500 RPS、dev/prototyping‬**Portkey**定位为控制平面(گاردریل ها、PII ویرایش、پشایش jailbreak、آudit trails) ،2026 سال 3 月转为Apache 2.0 open source,latency overhead 为 20-40 ms,production tier 为$49/mo。**Kong AI Gateway** 基于 Kong Gateway 构建 — Kong 在相同 12 CPUs 上的自有 benchmark：比 Portkey 快 228%，比 LiteLLM 快 859%；定价 $100/مودل/ماه ((پلاس لیور حداکثر 5 个) ؛ اگر قبلا در حال استفاده از کانگ هستید، مناسب برای کسب و کار است。**Bifrost**(ماکسيم آي)  بازتجربه اتوماتيك، پشتیبانی از بازپرداخت قابل تعيين، OpenAI 429 时 سقوط به انسان**Cloudflare / Vercel AI Gateways** مدیریت شده٬صفر عملیات٬اولیای اولیه٬استقرار اقامت داده ها به عنوان میزبان خود؛Portkey 和 Kong 处于中间位置،提供 OSS + مدیریت اختیاری٬

**Type:** Learn
**Languages:** Python (stdlib, toy gateway-routing simulator)
**前置要求:**مرحله 17 · 01 (پلتفرم های مدیریت LLM) ، مرحله 17 · 16 (مودل روتینگ)
**Time:** ~60 minutes

## هدف یادگیری
- 列举七个核心 gateway 功能 路由,倒退,退行,حدوده های نرخ,سرّها, قابل مشاهده, محافظ)
- چهار دروازه 2026 خواهد بود (LiteLLM、Portkey、Kong AI、Bifrost) تا سقف مقیاس و موارد استفاده قرار می گیرد.
- 引用 کنگ معیار ((相比 پورتکی 228٪ ،相比 لایتایلایم 859٪) ،并解释为什么对 >500 RPS 很重要――
- در شرایط اقامت داده و بودجه عملیات، خود میزبان یا مدیریت شده را انتخاب کنید.

## 问题
شما نیاز به شکست دارید اگر OpenAI  برگردد 429, سعی کنید Anthropic) ✓ یک فروشگاه اعتبارات واحد٬ یک قابل مشاهده بودن، و همچنین محدودیت های نرخ برای مستاجر.

در لایه اپلیکیشن 重新实现这些,会让每个服务与每个提供商 合.

## 概念
### هفت ویژگی اصلی

1. **Provider routing** OpenAI Anthropic Gemini خود میزبانی شده 等 را در یک API  پسین قرار دهید
2. **Fallback** 遇到429、5xx یا ناکامی کیفیت 时,在别处重试──
3. **Retries** بازپرداخت نمایی، تلاش های وجود دارد
4. **Rate limits** 按租客 钥匙 模型
5. **Secret references** 运行时从库 拉取凭证(绝不放在app中)
6. **Observability** ویژگی های OTel + GenAI ((فاز 17 · 13) + نسبت هزینه ها。
7. **Guardrails** ویرایش PII٬ تشخیص jailbreak٬ فیلترهای موضوع مجاز

### LiteLLM  MIT OSS، پایتون

- 100+ ارائه دهنده ✓ سازگار با OpenAI ✓ تنظیمات روتر ✓ بازپسین ✓ قابل مشاهده ی اساسی
- در کنگ بینچ مارک در حدود 2000 RPS 时崩; 8 GB حافظه زیر، در بار مداوم پایین رخ می دهد شکست های کاسکادیگ
- 最适合: برنامه پایتون ٬<500 RPS٬dev/staging gateways٬ تجربی روٹنگ٬
- هزینه:OSS برای $0 وجود دارد سطح رایگان ابر

### موقعیت خط کنترل Portkey 

- 截至2026 年 3 月为Apache 2.0 OSS──Gardrails、PII ویرایش、جایل بریک تشخیص、آudit مسیرها──
- هزینه تاخیر هر درخواست 20-40 ms است.
- سطح تولید 49 دلار در ماه، شامل نگه داشتن + SLA
- 最适合: نیاز به بند بند محافظ + مشاهده ی صنایع تنظیم شده

### دروازه هوش مصنوعی کنگ  بازی مقیاس

- 基于 Kong Gateway 构建(成熟 API gateway 产品,lua+OpenResty)
- کنگ خود دارای مقايسه در برابر 12 CPU بالا: نسبت به پورتکی 快 228٪ ، نسبت به لایت لیم 快 859٪
- قیمت: 100 دلار/ماه مدل،پلاس لیور حداکثر 5 个
- بهترین مناسب: قبلا در حال استفاده کنگ؛> 1000 RPS؛ مایل به خرید مجوز

### بیفروز (ماکسیم AI)

- تکرار خودکار، پشتیبانی از پشتیبان قابل تنظیم
- OpenAI 429 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时 时
- .دختر جدیدتر؛ تجارتي

### دروازه هوش مصنوعی Cloudflare / دروازه هوش مصنوعی ورسل

- مدیریت شده٬صفر عملیات٬اولای اولیه و مشاهده ای٬
- بهترین مناسب: در Cloudflare / Vercel بالا از برنامه های جاوا اسکریپت سرویس دهنده ایج
- در ريل ها و محدودهاي نرخ در نظر گرفتن

### خود میزبان در مقابل مدیریت

اقامت داده ها یک عامل تعیین کننده است. مراقبت های بهداشتی و امور مالی 默认 خود میزبان.

### بودجه تاخیر

- لایت لیم: هزینه های معمولی 5-15 ms
- پورتکلي: سر 20-40 ميس
- کنگ: سرش رو 3 تا 8ms
- Cloudflare/Vercel: overhead 为 1-3 ms

تاخیر دروازه به طور مستقیم TTFT را افزایش می دهد. برای TTFT P99 < 100 ms SLA، انتخاب کنگ یا Cloudflare. برای P99 < 500 ms، هر چیزی ممکن است.

### موضوع معنوی محدودیت نرخ

简单的 توکن-باکت 可支到中度规模──多租户 需要滑窗 + انفجار تخفیف + هر租户层次──LiteLLM 内置 توکن-باکت;Kong 内置滑窗;Portkey 内置层次──

### Gateway + قابل مشاهده + رویتینگ ترکیب

مرحله 17 · 13(بصیرت) + 16 ((مودل رویتینگ) + 19 ((گیت) در تولید در طبقه ی یکسانی قرار دارند.

### شماره هایی که باید به یاد داشته باشی

- لایت للم: حدود 2000 رپس 崩,8 گیگابایت حافظه
- پورتکی: 20-40 ms overhead؛ از سال 2026 3 月起 Apache 2.0
- کانگ:比 پورتکی 快 228٪،比 لایتایلایم 快 859٪
- قیمت کانگ: 100 دلار/ماه/ماه،پلاس لیور حداکثر 5 个
- Cloudflare/Vercel:edge 上 1-3 ms overhead


```figure
mx-gateway-fallback
```

## استفاده کن
`code/main.py`模拟 3 个提供商 在 429/5xx 注射 下的网关路由与倒退――报告延迟、回复率 和倒退率――

## تحویلش بده
本课产 出 `outputs/skill-gateway-picker.md`❖ تعیین مقیاس٬ops موضع٬امتثال٬بژد تاخیر، انتخاب یک دروازه٬

## تمرین
1. 运行 `code/main.py`配置 OpenAI→Anthropic→خود میزبانی شده  در 5% نرخ خطا ارائه دهنده  نرخ انتظار ضربه چیست؟
2. SLA شما TTFT P99 < 320 ms است و مدل خودتون در P99 پایین 300 ms است.
3. یک مشتری مراقبت های بهداشتی  نیاز به خود میزبان + PII ویرایش + حسابرسی  انتخاب Portkey OSS یا هم Kong 
4. مقایسه LiteLLM با Kong: تیم باید در چه سقف RPS حرکت کند؟
5. برای چندین مستاجر SaaS  طراحی سیاست محدودیت نرخ: سطح رایگان ¦ سطح آزمایشی ¦ سطح پرداخت شده ٬ انتخاب تکه-بکت یا پنجره سلایدی؟

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Gateway | “API broker” | 位于 apps 和 providers 之间的 process |
| LiteLLM | “the MIT one” | Python OSS，100+ providers，2K RPS 时崩溃 |
| Portkey | “guardrails gateway” | Control plane + observability，Apache 2.0 |
| Kong AI Gateway | “the scale one” | 基于 Kong Gateway 构建，benchmark leader |
| Bifrost | “Maxim's gateway” | Retries + Anthropic fallback recipe |
| Cloudflare AI Gateway | “edge managed” | Edge-deployed managed gateway，zero-ops |
| PII redaction | “data scrub” | 发送到 model 前进行 Regex + NER mask |
| Jailbreak detection | “prompt injection guard” | 对 user input 的 Classifier |
| Audit trail | “regulated log” | 每次 LLM call 的 immutable record |
| Token-bucket | “simple rate limit” | 基于 refill 的 rate limiter |
| Sliding-window | “precise rate limit” | Time-windowed rate limiter；fairness 更好 |

## 延伸阅读
- [Kong AI Gateway Benchmark](https://konghq.com/blog/engineering/ai-gateway-benchmark-kong-ai-gateway-portkey-litellm)
- [TrueFoundry — AI Gateways 2026 Comparison](https://www.truefoundry.com/blog/a-definitive-guide-to-ai-gateways-in-2026-competitive-landscape-comparison)
- [Techsy — Top LLM Gateway Tools 2026](https://techsy.io/en/blog/best-llm-gateway-tools)
- [LiteLLM GitHub](https://github.com/BerriAI/litellm)
- [Portkey GitHub](https://github.com/Portkey-AI/gateway)
- [Kong AI Gateway docs](https://docs.konghq.com/gateway/latest/ai-gateway/)
