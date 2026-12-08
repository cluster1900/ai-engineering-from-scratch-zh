# AI SRE  چند عامل 事件响应、رن بوک、预测性检测

> AI SRE از طریق RAG با استفاده از داده های زیرساخت مبتنی بر داده ها (→日志、رن بوک、服务拓) LLM ها، از تحقیقات متحرک٬ اسناد ثبت و هماهنگی مرحله است. مدل ساختاری سال 2026 مدل چند عامل است.  ارگان های تخصصی 日志、 شاخص٬ ران بوک) توسط سرپرست 协调؛AI ارائه فرضیه و پرسشی، تأیید بشر نیاز به تصمیم گیری دارد.

**Type:** Learn
**Languages:** Python (stdlib, toy multi-agent incident triage simulator), TypeScript
**Prerequisites:** Phase 17 · 13 (Observability), Phase 17 · 24 (Chaos Engineering)
**Time:** ~60 minutes

## هدف یادگیری
- 画出多代理 AI SRE 架构图:نظیر + ماموران تخصصی ((日志、指标、走行簿) + دروازه تایید انسانی
- توضیح اینکه چرا دامنه خود اصلاح بسیار تنگ است، و نه بسیار گسترده است.
- گفتار با ارزیابی متناقض 模式(NewBird Hawkeye): دو مدل一致 = 置信;不一致 = افزایش
- 引用 MIT 89% تشخیص زودرس  نتایج، و همچنین محدودیت عملیاتی: هیچ عملیاتی ندارد

## 问题
یک مهندس در حال تماس در صبح 3 دقیقه به اطلاع رسانی رسید: چاپ کردن میان نرخ خطا بسیار بالا بود.  آنها در حال بررسی Datadog、Loki、三 runbooks、deploy log──30 دقیقه بعد، فهمیدند که علت اصلی این است که KV cache spike باعث VLLM OOM٬ آنها دوباره شروع پاد؛ خطا ناپدید میشود٬

تا سال 2026، این نوع تحقیقات را می توان به صورت خودکار انجام داد. بر اساس خدمات جمع آوری日志, ارتباط به طور اخیر در حال اجرا, مطابقت با runbooks, اینها همه RAG + ابزار استفاده است. یک عامل تحت نظارت می تواند اولین گذران را انجام دهد, و به طور مصنوعی در حال افتتاح Datadog, پیش از ارائه یک فرضیه.

完全 خودمختار اصلاح یک مشکل دیگر است.  پودل راه اندازی مجدد: امنیت.  مجموعه GPU: اگر سیاست اجازه دهد: امنیت.

## 概念
### معماری چند عامل

```
          Incident
             │
             ▼
        Supervisor
        /    |    \
       ▼     ▼     ▼
  Log agent  Metric agent  Runbook agent
       │     │     │
       └─────┴─────┘
             │
             ▼
        Hypothesis + evidence
             │
             ▼
        Human approval
             │
             ▼
        Action (narrow set)
```

نظارتگر حادثه را به زیرسوالها تقسیم می کند.

### دامنه اصلاحات خودکار

**Safe (narrow)**:بازپوشاندن پود٬بازپوشاندن تعینات خاص٬ در محدوده مقیاس داخلی که قبلاً تایید شده٬ فعال کردن پرچم ویژگی های قبل از تایید شده٬

**Not safe (broad)**: تغییر توپولوژی سرویس, تغییر محدودیت منابع, انتشار کد جدید, تغییر IAM, تغییر پایگاه داده ها,

هر کسی که بخورد و فراموشش کند، همه در تعهدات زیاد هستند. با افزایش هوش مصنوعی، جمع بندی امنیت گسترش می یابد. اما مرزها واقعی هستند.

### 对抗性评估 (نوی برید هاکی)

 دو مدل مستقل تجزیه و تحلیل یک حادثه است.  اگر آنها با علت اصلی  توافق کنند، اعتماد بالاتر است. اگر آنها با یکدیگر متفق نباشند، با دو فرضیه قابل مشاهده به انسان افزایش می یابد.

### حافظه عملیاتی

团队人员流动是传统SRE的隐形杀手 部落知识 会流失──AI SRE خواهد کرد runbooks + post-mortems 存入 متری DB;agents 会在每一个新事件中检索──当新工程师加入时,AI 拥有完整历史──

### پیش بینی پیش از وقوع حادثه

MIT 2025 مطالعه: در مجموعه آزمون ها، بر اساس تاریخ تاریخ تاریخ √√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√

现实检查:没有动作的预测只是仪表板――操作问题是:当我们预测到时,要做什么?预防性排水?

### محصولات در سال 2026

- **Datadog Bits AI** Datadog 内部的托管 SRE copilot──
- **Azure SRE Agent** از آزور بومی
- **NeuBird Hawkeye** ارزیابی متناقض + حافظه عملیاتی
- **PagerDuty AIOps** تشکيل + تخفیف
- **Incident.io Autopilot** فرمانده حادثه + هماهنگی

### کتابهای اجرا به عنوان کد

کتابهای اجرا از کنفلوشن  صفحه توسعه یافته برای دارای ساختار بخش ((آزمایش٬ فرضیه٬ تایید٬ عمل) نسخه بندی نشان دادن٬ کتابهای اجرا ساختاری  میتواند بازیافت بهتر RAG ارائه دهد٬ هر زمان AI-SRE راه اندازی شود٬ باید ابتدا کتابهای اجرا غیر ساختاری را به قالب ساختاری تبدیل کند٬

### شماره هایی که باید به یاد داشته باشی

- تشخیص اولیه MIT:89% از قطع برق,10-15 دقیقه زمان پیشرو
- دسته بندی چند عامل:سرپرست +(日志、指标、runbooks) + انسان
- تنظیم خودکار ایمن: بازخوردن پود٬ بازخوردن در مقیاس
- ارزیابی متناقض: دو مدل مستقل؛ توافق = اعتماد


```figure
i4-incident-agents
```

## استفاده کن
`code/main.py`模拟多代理 triage:log agent 找到错误,metric agent 找到 CPU spike,runbook agent 匹配到已知问题――监督者对假设 排序――

## تحویلش بده
本课会生成 `outputs/skill-ai-sre-plan.md` بر اساس حجم تماس های فعلی، حجم حادثه، رشد تیم، طراحی یک طرح AI SRE

## تمرین
1. 运行 `code/main.py`اگر عوامل ترازو و متریک با هم مطابقت نداشته باشند چطور؟
2. برای خدمات شما تعریف سه اقدام ایمن خود اصلاح.
3. 编写一个结构化 runbook template:sections、required fields、verification commands──
4. .آيا اين سيستم شما چيست؟
5. 论证 یک 3 人团队 باید در سال 2026 استفاده از AI SRE، یا انتظار کنید.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| AI SRE | “agent for on-call” | LLM-backed incident investigation + coordination |
| Supervisor agent | “the orchestrator” | 将 incidents 拆分为 sub-queries 的顶层 agent |
| Specialized agent | “domain agent” | 拥有 tool access（日志、指标、runbooks）的 sub-agent |
| Auto-remediation | “AI fixes it” | 狭窄的预先批准 action；不是宽泛的 re-architecture |
| Operational memory | “vector runbooks” | vector DB 中用于 RAG 的 post-mortems + runbooks |
| Adversarial eval | “two-model check” | 独立分析；agreement = confidence |
| NeuBird Hawkeye | “the adversarial one” | 具备 adversarial-eval + memory pattern 的产品 |
| Bits AI | “Datadog's SRE agent” | Datadog 托管的 AI SRE |
| Pre-incident prediction | “early detection” | outage prediction 的 10-15 分钟 lead time |

## 延伸阅读
- [incident.io — AI SRE Complete Guide 2026](https://incident.io/blog/what-is-ai-sre-complete-guide-2026)
- [InfoQ — Human-Centred AI for SRE](https://www.infoq.com/news/2026/01/opsworker-ai-sre/)
- [DZone — AI in SRE 2026](https://dzone.com/articles/ai-in-sre-whats-actually-coming-in-2026)
- [Datadog Bits AI](https://www.datadoghq.com/product/bits-ai/)
- [NeuBird Hawkeye](https://www.neubird.ai/)
- [awesome-ai-sre](https://github.com/agamm/awesome-ai-sre)
