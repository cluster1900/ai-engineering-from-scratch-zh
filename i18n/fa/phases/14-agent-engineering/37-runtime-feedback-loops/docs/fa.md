# حلقه های بازخورد زمان اجرا

> نگاه نمی شود به محصول واقعی فرمان را انجام دهد. عامل فقط می تواند حدس بزند. رنده بازخورد می تواند stdout,stderr,کد خروج و زمان بندی را برای ضبط به خاطر ساختار ثبت کند.

**Type:** Build
**Languages:** Python (stdlib), TypeScript
**先修要求：**مرحله 14 · 32 (کمترین سطح کار) ، مرحله 14 · 35 (اسکریپت ابتدایی)
**Time:** ~50 minutes

## هدف یادگیری
- 区分运行时反与可观度远程测量――
- 构建 یک رنده بازخورد، با آن بسته بندی دستورات پوسته و حفظ مستندات ساختاری
- به طور مشخصی از تولیدات بزرگ جدا شوید، اجازه دهید چرخه در بودجه توکن ها باقی بماند.
- وقتی بازخورد 缺失时, رد کردن ادامه چرخه

## 问题
آژانس می گوید  در حال اجرا تست ها── 下一条消息 می گوید  تمام تست ها به ── در واقع هیچ تست اجرا نشده است.

هر رکورد شامل دستورات است٬ درگیری از stdout و stderr٬ کد خروج٬ مدت زمان دیوار ساعت٬ و همچنین یک خط نوتی آژانس٬ در مرحله بعدی مطالعه اطلاعات٬ دروازه تأیید در پایان ماموریت، خواندن این اطلاعات٬

## 概念
```mermaid
flowchart LR
  Agent[Agent Loop] --> Runner[run_with_feedback.py]
  Runner --> Shell[subprocess]
  Shell --> Capture[stdout / stderr / exit / duration]
  Capture --> Record[feedback_record.jsonl]
  Record --> Agent
  Record --> Gate[Verification Gate]
```

### گزارش بازخورد شامل چه چیزی است

| Field | 为什么重要 |
|-------|----------------|
| `command` | 精确 argv，避免 shell expansion 意外 |
| `stdout_tail` | 最后 N 行，确定性截断 |
| `stderr_tail` | 最后 N 行，与 stdout 分开 |
| `exit_code` | 明确无歧义的成功信号 |
| `duration_ms` | 暴露缓慢探测和失控进程 |
| `started_at` | 用于 replay 的 timestamp |
| `agent_note` | Agent 写下的一行预期说明 |

### قطع شدن مشخصه

50 MB از این روژ میدم و چرخه رو نابود می کنم.`...truncated N lines...`نشانگر؛ این یک قطعیت است، بنابراین همان output总会产生 همان ثبت.

### بازخورد در مقابل تلمتر

تلومتری (فاز 14 · 23,OTel GenAI کنوانسیون) برای اپراتورهای انسانی استفاده می شود 跨时间审查 runs。Feedback برای اولین بار اجرا می شود。 آنها برخی از زمینه ها را به اشتراک می گذارند، اما در فایل های مختلف قرار دارند، حفظ نیز متفاوت است。

### هيچ بازخوردي نداد

اگه دوچرخه ها قبل از گرفتنش از راه خارج بشن، تو اون پرونده ها هست`exit_code: null`و`error: <reason>`✿ حلقات عامل باید رد بشه`null`上 خروج声称成功―― هیچ خروج، هیچ پیشرفت نیست――


```figure
wb-feedback-loop
```

## ساختش
`code/main.py`实现:

- `run_with_feedback(command, agent_note)`:包装 `subprocess.run`, گرفتن توقف/حرکت/خروجی/مدت, قطعیت قطع,并追加到 `feedback_record.jsonl`
- یک بارگر کوچک، JSONL را به لیست پایتون منتقل می کند
- یک دمو،运行三个 فرمان ((نجاح、شکست、بست) ،并印印每个命令的最后条记录――

运行:

```
python3 code/main.py
```

输出: 三条 اطلاعات بازخورد 会追加到 `feedback_record.jsonl`,并 inline 印印每条的最后一条──跨多次重运尾这个文件,你可以看到循环如何积累──

## الگوهای تولید در تولید واقعی

سه الگوي وجود داره که ميتونه راننده رو به سطح بالا ببره

**写入时 redaction，而不是读取时 redaction。**هر گونه تماس با افراد یا سوابق آنها ممکن است رازها را افشا کند.`^Bearer ``password=``api[_-]?key=``AKIA[0-9A-Z]{16}`(آلس)`xox[baprs]-`(Slack)                                                                                                                                                                                                                                                             

**Rotation policy，而不是单个文件。**.`feedback_record.jsonl` محدودیت برای هر فایل 1 MB؛ زمان فراخوانی به `.1``.2`، ترک کرد`.5`✿Agent's loop فقط读取当前文件,因此 زمان اجرا هزینه 有界──CI آرتیفاکت ذخیره سازی ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿

**用于 retry chains 的 parent-command id。**هر ريكوردي داره`command_id`؛ بازنشستگی`parent_command_id`، اشاره به یک تلاش فوق العاده، بررسی کننده  تلاش های ناکام لیست (فاز 14 · 40) و بازرسی دروازه تایید در طول این زنجیره  ردیابی.

## استفاده کن
الگوهای تولید:

- **Claude Code Bash tool。**این ابزار 已经捕获 stdout、stderr、exit 和 Duration──در این کلاس راننده هر محصول عامل است که می تواند از آن استفاده کند.
- **LangGraph nodes。**به هر گره ای از گراف ها وارد شوید، اجازه دهید که ثبت شده باشد
- **CI logs。**به ذخایر آرتیفکت های CI خود پیپ JSONL را وارد کنید؛ بازرس ها می توانند هر دستور را تکرار کنند، بدون نیاز به اجرای مجدد جلسه.

رانر یک بسته بندی نازک است؛ می تواند هر مهاجرت چارچوبی را عبور کند، زیرا آن را در دست دارد شکل رکورد.

## تحویلش بده
`outputs/skill-feedback-runner.md` 会生成 یک پروژه خاص`run_with_feedback.py`, شامل بودجه درست ترونکنگ , متصل به نویسنده JSONL از میز کار , و همچنین عامل هر دور خواندن

## تمرین
1. برای هر رکورد اضافه کنید`cwd`فیلدی که از دستور های مختلف در فهرست های مختلف استفاده می شود، می تواند از هم جدا شود.
2. 添加一个 `redaction`قدم، از هم جدا شدن`^Bearer `یا`password=`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
3. از طریق چرخیدن تا`.1``.2`文件,将 `feedback_record.jsonl`总大小限制为 1 MB──为 دوران سیاست 辩护──
4. 添加 `parent_command_id`، اجازه دهید زنجیره ها را دوباره امتحان کنید 可见: کدام فرمان 产生 بعدی فرمان 消费的输入──
5. به یک TUI کوچک، بالا روشن آخرین خروج غیر صفر.

## 关键术语
| Term | 人们常说 | 实际含义 |
|------|----------------|------------------------|
| Feedback record | “Run log” | 包含 command、output、exit、duration 的结构化 JSONL entry |
| Tail truncation | “Trim the log” | 确定性 head+tail 捕获，让 records 适配 token budget |
| Refuse-on-null | “Block on missing data” | 当 `exit_code` 为 null 时，loop 不得推进 |
| Agent note | “Expectation tag” | Agent 在读取结果前写下的一行预测 |
| Telemetry split | “Two log files” | Feedback 用于下一轮，telemetry 用于 operator |

## 延伸阅读
- [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/)
- [Anthropic, Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- [Guardrails AI x MLflow — deterministic safety, PII, quality validators](https://guardrailsai.com/blog/guardrails-mlflow) به عنوان تست های بازپسین الگوهای ویرایش
- [Aport.io, Best AI Agent Guardrails 2026: Pre-Action Authorization Compared](https://aport.io/blog/best-ai-agent-guardrails-2026-pre-action-authorization-compared/) ابزار پیش / بعد گرفتن
- [Andrii Furmanets, 2026 年的 AI Agents：面向 Tools、Memory、Evals、Guardrails 的实用架构](https://andriifurmanets.com/blogs/ai-agents-2026-practical-architecture-tools-memory-evals-guardrails) قابل مشاهده
- مرحله 14 · 23   تلمتر 侧 OTel GenAI کنوانسیون ها
- مرحله 14 · 24  پلتفرم های مشاهده کننده عامل ((Langfuse، Phoenix، Opik)
- مرحله 14 · 33                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        
- مرحله 14 · 38  读取 JSONL دروازه تایید
