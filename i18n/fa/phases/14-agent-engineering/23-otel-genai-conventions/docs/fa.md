# OpenTelemetry GenAI 语义约定

> SIG GenAI OpenTelemetry (بازپرداخت در ماه آوریل 2024) طرح استاندارد تلتمیتری عامل را تعریف کرد.

**Type:** 学习 + 构建
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 · 13 (LangGraph), Phase 14 · 24 (Observability Platforms)
**Time:** ~60 分钟

## هدف یادگیری
- توضیح دسته بندی های GenAI: مدل/مشتری、عامل、 ابزار
- 区分 `invoke_agent`مشتری و دامنه های داخلی و همچنین موقعیت های مناسب آنها
- 列出顶层 GenAI صفات:نام ارائه دهنده٬ مدل درخواست٬ شناسه منبع داده٬
- 解释 قرارداد ضبط محتوا: انتخاب`OTEL_SEMCONV_STABILITY_OPT_IN`、وصیه مرجع خارجی¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

## 问题
هر فروشنده نام های دامنه خود را ایجاد می کند. تیم های عملیات در نهایت باید برای هر چارچوب، داشبورد های جداگانه ای را بسازند.

## 概念
### دسته بندی های اسپان

1. **Model / client spans.**覆盖原始 LLM کال ها。 توسط ارائه دهنده SDKs ((Anthropic、OpenAI、Bedrock) و آداپتورهای مدل چارچوب 发出。
2. **Agent spans.** `create_agent`(سازنده ساخت) و`invoke_agent`(运行代理 时)
3. **Tool spans.**هر بار درخواست ابزار یک؛ از طریق رابطه پدر و مادر-بچه  ارتباط به مدت عامل

### نام مامور اسپان

- اسم اسپان: اگر已命名,则为 `invoke_agent {gen_ai.agent.name}`؛ سقوط`invoke_agent`
- نوع اسپان:
  - **CLIENT** برای خدمات مامورین دور (OpenAI Assistants API٬Bedrock Agents)
  - **INTERNAL** با استفاده از چارچوب های عامل در فرآیند ((LangChain、CrewAI、Local ReAct) 

### ویژگی های کلیدی

- `gen_ai.provider.name` `anthropic``openai``aws.bedrock``google.vertex`
- `gen_ai.request.model` شناسه مدل
- `gen_ai.response.model` 解析后的模型(可能因路由而不同于请求)。
- `gen_ai.agent.name` شناسه عامل
- `gen_ai.operation.name` `chat``completion``invoke_agent``tool_call`
- `gen_ai.data_source.id`براي استفاده از "راگ" پرسيدم که چه جريان و يا فروشگاهي هست

اینترروپک٬آزور AI انفرنس٬AWS Bedrock٬OpenAI همه در کنوانسیون های فنی مشخص هستند٬

### ضبط محتوا

默认规则: ابزارها 默认 نباید 捕获输入/输出──捕获 通过以下方式选择:

- `gen_ai.system_instructions`
- `gen_ai.input.messages`
- `gen_ai.output.messages`

推的生产模式:将内容存储在外部(S3、你的日志店),在跨度上记录引用(指标ID,而不是散文) .

### ثبات

截至2026年 3月, بیشتر کنوانسیون ها هنوز تجربی هستند.

```
OTEL_SEMCONV_STABILITY_OPT_IN=gen_ai_latest_experimental
```

Datadog v1.37+ 会将 GenAI صفات 原生映射到其 LLM مشاهده شیما。 دیگر پس زمینه ها(Grafana、Honeycomb、Jaeger) پشتیبانی از صفات خام。

### این روش خیلی ساده است

- **在 spans 中捕获完整 prompts。**اطلاعات PII٬ راز٬ داده های مشتری٬ به عملیات وارد می شوند٬ قابل خواندن٬ باید در خارج ذخیره شود٬
- **没有 `gen_ai.provider.name`。**نسبت 缺失时، داشبورد های چند ارائه دهنده 会失效。
- **没有 parent links 的 spans。**会产生孤立的工具范围――始终传播背景――
- **没有设置 stability opt-in。**بعد از اون بالا رفتن، مي تونيم اسم تو رو دوباره عوض کنيم


```figure
ae-genai-span-tree
```

## ساختش
`code/main.py`实现 یک متوافق GenAI کنوانسیون های stdlib مدت انتشار:

- 带 GenAI schema ویژگی های `Span`
- 带 `start_span`、تواضعات سرسبز`Tracer`
- يه مامور با اسطوره اجرا ميکنه و ميگه:`create_agent``invoke_agent`(داخل) ٬ در هر ابزار ٬ برای تماس های LLM`chat`طول و عرض:
- یک حالت ضبط محتوا، پیام ها را ذخیره می کند و در طول طول تاریخ، شناسایی های ثبت شده را می کند.

运行它:

```
python3 code/main.py
```

输出: یک درخت شامل تمام ویژگی های ضروری GenAI و همچنین یک "خزنۀ خارجی" که مرجع محتوای انتخاب شده را نشان می دهد.

## استفاده کن
- **Datadog LLM Observability**(v1.37+) ویژگی های نمایش原生
- **Langfuse / Phoenix / Opik**(درسه 24)  آٹو ابزار 生态
- **Jaeger / Honeycomb / Grafana Tempo** ردیابی خام OTel؛ از ویژگی های GenAI 构建 داشبوردها。
- **Self-hosted** استفاده از پردازنده GenAI 运行 OTel Collector。

## تحویلش بده
`outputs/skill-otel-genai.md`接入现有代理,并带有内容捕获默认和外部引用存储.

## تمرین
1. استفاده کنید`invoke_agent`(داخلي) + هر ابزار در طول ابزار شما درس 01 ReAct حلقه
2. در حالت "تنها مرجع" 中添加内容捕获:پرامپ:写入 SQLite,span attributes 只携带行 IDs──
3. 阅读 `gen_ai.data_source.id`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
4.  تنظیم `OTEL_SEMCONV_STABILITY_OPT_IN=gen_ai_latest_experimental`,并验证 ویژگی های شما نمی شود توسط جمع آوری کننده دوباره نام گذاری شده
5. 构建 یک داشبورد: فقط از ویژگی های GenAI ببینید "چه خطا ابزار با چه مدل هایی مرتبط است"

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| GenAI SIG | "OpenTelemetry GenAI group" | 定义 schema 的 OTel working group |
| invoke_agent | "Agent span" | 表示一次 agent run 的 span name |
| CLIENT span | "Remote call" | 调用 remote agent service 的 span |
| INTERNAL span | "In-process" | in-process agent run 的 span |
| gen_ai.provider.name | "Provider" | anthropic / openai / aws.bedrock / google.vertex |
| gen_ai.data_source.id | "RAG source" | retrieval 命中了哪个 corpus/store |
| Content capture | "Prompt logging" | 对 messages 的 opt-in capture；prod 中存储在外部 |
| Stability opt-in | "Preview mode" | 用于固定 experimental conventions 的 env var |

## 延伸阅读
- [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) 规范
- [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/) 默认提供 GenAI اسپان
- [AutoGen v0.4 (Microsoft Research)](https://www.microsoft.com/en-us/research/articles/autogen-v0-4-reimagining-the-foundation-of-agentic-ai-for-scale-extensibility-and-robustness/) 内置 OTel اسپان
- [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview) W3C زمینه ردیابی 传播
