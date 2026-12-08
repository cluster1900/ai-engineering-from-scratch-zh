# کلوید آژانت SDK: سوگنتس و فروشگاه جلسات

> کلاود آژانت SDK است کلاود کد استفاده از کود کد است.

**Type:** 学习 + 构建
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 · 01 (Agent Loop), Phase 14 · 10 (Skill Libraries)
**Time:** ~75 分钟

## هدف یادگیری
- 解释 تفاوت بین SDK مشتری انسان ((API خام) و SDK کلاود عامل ((شکل زره)
- 描述 زیرنویس:موازنه و تعزلی زمینه، و همچنین何时使用它们──
- گفتار سطح ذخیره سازی جلسه Python SDK`append`،`load`،`list_sessions`،`delete`،`list_subkeys`) و`--session-mirror`تاثیرش
- 实现 یک هنیز stdlib, حاوی ابزار های داخلی ٬ همراه با زمینه های جداگانه ٬ خنجر های چرخه عمر و فروشگاه جلسات

## 问题
API LLM خام فقط یک بار به شما یک سفر دور می دهد.

## 概念
### SDK مشتری در مقابل SDK عامل

- **Client SDK (`anthropic`).**API پیام های خام... خودت مسئول حلقه، ابزار و حالت...
- **Agent SDK (`claude-agent-sdk`).**اجرای ابزار داخلی٬ ارتباطات MCP٬ هوک٬ زایمان زیربنایی٬ فروشگاه جلسات٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

### ابزار های داخلی

SDK 开箱附附10+ ابزار:فایل خواندن/از نوشتن,ظل,گرپ,گلوب,بخستن وب و غیره.

### فرش های زیر

انسان شناسی دو کاربرد داشته:

1. **Parallelization.**并发运行独立工作── برای هر یک از این 20 ماژول فایل آزمون را پیدا کنید 是 20 个 موازی وظیفه فرعی──
2. **Context isolation.**افراد زیرنویس از پنجره های زمینه خود استفاده می کنند؛ تنها نتایج به نوازنده بازمی گردد. بودجه سازنده حفظ می شود.

موارد جدید در حال حاضر در Python SDK:`list_subagents()``get_subagent_messages()`, برای خواندن نقل نامه های زیرنویسها

### فروشگاه جلسات

با پروتکل تایپ اسکریپت:

- `append(session_id, message)` 添加一个转
- `load(session_id)` 恢复 مکالمه
- `list_sessions()` 枚举──
- `delete(session_id)` 带有对 subagent جلسات کاسکاد
- `list_subkeys(session_id)` 列出 کلید های زیرنویس

`--session-mirror`(بندر CLI) در جریان متن می شود در هنگام پخش عکس خود را به فایل های خارجی، آسان تر برای دیبگ.

### هک ها

مي توني از اين دسته ها استفاده کني:

- `PreToolUse`،`PostToolUse` دروازه یا تماس های ابزار حسابرسی
- `SessionStart`،`SessionEnd` راه اندازی و تخریب
- `UserPromptSubmit` در مدل  مشاهده اطلاعات کاربر  قبل از عمل
- `PreCompact` 在文本紧缩 之前运行。
- `Stop` خروج مامور 时 تمیز کردن
- `Notification` هشدار های کانال جانبی 

هک ها یک روش عمل و رفتاری متقابل است (در مرحله 14، مرجع برنامه درسی) و روش های مشابه برای اضافه کردن رفتار متقابل است.

### زمینه ردیابی W3C

调用方上活跃的 OTel اسپانس 会通过 W3C ردیابی زمینه سرپرستی 传播到 CLI فرعی فرآیند。 کل چند فرآیند ردیابی 会在你的后台中显示为一个 ردیابی。

### کلاود ماموران را مدیریت کرد

میزبانی شده 替代方案`managed-agents-2026-04-01`)―کار طولانی مدت در حال همگام سازی ٬ کیش سریع داخلی ٬ کمپیکشن داخلی٬٬ کنترل 换取 زیرساخت های مدیریت شده٬٬

### این الگوی خیلی ساده است

- **Subagent over-spawn.**برای 100 وظیفه کوچک 100 سوگنت تولید می شود.
- **Hook creep.**هر تیم هم هک اضافه می کنند؛ زمان شروع 膨胀── هر فصل هک بررسی──
- **Session bloat.**جلسات 持续累积;size 增长──使用 `list_sessions`+ سیاست انقضاء


```figure
ae-subagent-isolation
```

## ساختش
`code/main.py`استفاده از stdlib 实现 شکل SDK:

- `Tool`،`ToolRegistry`, شامل ساخت شده`read_file`،`write_file`،`list_dir`
- `Subagent` محیط خصوصی٬ اجرا جداگانه٬ نتایج بازگشت
- `SessionStore` اضافه کردن٬ بارگذاری٬ لیست٬ حذف٬ لیست_ذیلی کلیدها٬
- `Hooks` `pre_tool_use`،`post_tool_use`،`session_start`،`session_end`
- یک نمایش: عامل اصلی به طور متوازی 3 زیرنویس را تولید می کند، هر یک از آنها جدا شده است، نتایج را جمع آوری می کند، جلسه ادامه دارد.

运行:

```
python3 code/main.py
```

Trace 会 نشان دادن تعزیر زمینه زیرنویس (sub-context isolation)

## استفاده کن
- **Claude Agent SDK**با استفاده از محصولات اول کلاود کد
- **Claude Managed Agents**استفاده شده برای کار غیر هماهنگ طولانی مدت
- **OpenAI Agents SDK**(درسه 16) برای همتایان اول OpenAI استفاده می شود.
- **LangGraph + custom tools**اگه میخوای ماشین دولتی شکل گرافیک باشه

## تحویلش بده
`outputs/skill-claude-agent-scaffold.md`یک برنامه SDK کلاود آژانت، شامل زیرنویسها٬ هوکها٬ فروشگاه جلسات٬ پیوستن به سرور MCP و پخش ردیابی W3C٬

## تمرین
1. 添加一个子弹器,把 20 个任务批 成每组 5 个并行子弹器――衡量乐队员背景尺寸与每任务对比――
2. 实现 یک `PreToolUse`هک،对`write_file`تماس ها  انجام نرخ-حدد (((هر جلسه هر دقیقه 5 بار)
3.  ارتباط`list_subkeys`درخت زيرکشي شده... ...گشتي عميق به نظر مياد چطوره؟
4. اين بازي رو به صورت واقعي بازي کن`claude-agent-sdk`بسته های پایتون... ثبت ابزار چه تغییری خواهد کرد؟
5. 阅读 کلاود مدیریت مامورین دکتر...

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Agent SDK | “Claude Code as a library” | Harness shape：tools、MCP、hooks、subagents、session store |
| Subagent | “Child agent” | Separate context、own budget；results bubble up |
| Session store | “Conversation DB” | Persist、load、list、delete turns，并带 subagent cascade |
| Hook | “Lifecycle callback” | Pre/post tool、session、prompt submit、compact、stop |
| W3C trace context | “Cross-process trace” | Parent span propagates into CLI subprocess |
| Managed Agents | “Hosted harness” | Anthropic-hosted long-running async work |
| `--session-mirror` | “Transcript mirror” | 在 session turns streaming 时将它们写入外部文件 |
| MCP server | “Tool surface” | 附加到 agent 的外部 tool/resource source |

## 延伸阅读
- [Claude Agent SDK overview](https://platform.claude.com/docs/en/agent-sdk/overview) کلوید کد 库形态
- [Anthropic, Building agents with the Claude Agent SDK](https://www.anthropic.com/engineering/building-agents-with-the-claude-agent-sdk)  生产模式
- [Claude Managed Agents overview](https://platform.claude.com/docs/en/managed-agents/overview) میزبان 替代方案
- [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/) همکار
