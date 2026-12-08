# دامنه قرارداد و مرز وظایف

> مدل نمی داند کار در کجا پایان می یابد. قرارداد دامنه یک فایل در هر کار است که برای توضیح کار از کجا شروع می شود و چگونه باید بازگردانده شود. این قرارداد از تمایل به بررسی به بررسی تبدیل می شود.

**类型:**ساخت
**语言:**پایتون (stdlib) ، تایپ اسکریپت
**先修:**مرحله 14 · 32 (کمترین زمان کار) ، مرحله 14 · 33 (قواعد به عنوان محدودیت)
**时间:**~ 50 دقیقه

## هدف یادگیری

-  نوشتن یک قرارداد دامنه، اجازه دهید نماینده در شروع ماموریت خواندن،并让验证 کننده در پایان ماموریت خواندن
- 指定 فایل های مجاز٬ فایل های ممنوع٬ معیارهای پذیرش٬ برنامه برگشت و محدودیت های تایید٬
- 实现 یک بررسی دامنه، با قرارداد متفاوت است و نقض قرارداد را مشخص می کند.
- 让范围爬可见、自动化和可审查──

## 问题

مأموریت این است که یک خطا ورود را اصلاح کنید. تفاوت ها با مسیر ورود تماس گرفته اند. کمک کننده ایمیل، راننده پایگاه داده، README و اسکریپت انتشار. هر بار که تماس گرفته اند، یک دلیل منطقی وجود دارد.

Scope creep یکی از ناامنی ترین حالت های نظارت در کار است، زیرا یک عامل به طور صادقانه هر مرحله را روایت می کند. راه اصلاحی سریع تر نیست. راه اصلاحی این است که قرارداد را روی دیسک قرار دهد و آنچه را که وعده داده شده است نشان دهد و با چک نتایج را با وعده مقایسه کند.

## 概念

```mermaid
flowchart LR
  Task[Task] --> Contract[scope_contract.json]
  Contract --> Agent[Agent Loop]
  Agent --> Diff[final diff]
  Diff --> Checker[scope_checker.py]
  Contract --> Checker
  Checker --> Verdict{in scope?}
  Verdict -- yes --> Verify[Verification Gate]
  Verdict -- no --> Block[block + open question]
```

### دامنه قرارداد در این زمینه چه چیزی دارد

| Field | Purpose |
|-------|---------|
| `task_id` | 链接到 board 上的 task |
| `goal` | reviewer 可以验证的一句话 |
| `allowed_files` | agent 可以写入的 globs |
| `forbidden_files` | agent 即使意外也不得触碰的 globs |
| `acceptance_criteria` | 证明完成的 test commands 或 assertion lines |
| `rollback_plan` | 如果需要 halt，operator 可以执行的一段说明 |
| `approvals_required` | scope 外需要明确 human sign-off 的 actions |

 هیچ`forbidden_files`قرارداد هم نیمکت است.

### استفاده از گلوب ها، نه مسیرهای خام

واقعاً به حساب مياد`app/**/*.py`،`tests/test_signup*.py`), چنین جلسه ای  بین اتفاق می افتد 时不会让合同 失效.

### رول بیک بخشی از دامنه است

列出如何滚回会迫使合同作者思考可能出什么问题――不能滚回的合同是不应批准的合同――

### بررسی دامنه ها

写出 diff――checker 读取 diff、允许球、禁止球,以及任何已运行的接受命令的列表―― هر نقض 都是一个带标签的发现,验证网关可以拒绝它――

### دامنه دو نوع ارتفاع: لیست ویژگی ها و قرارداد وظایف

قرارداد دامنه یک کار است. این کار کل پروژه را محدود نمی کند. عامل می تواند در مورد مشکل ورودی کامل باقی بماند. در قرارداد، اما دور بعدی دوباره تصمیم گیری پروژه نیز نیاز به تنظیمات صفحه، تغییر حالت تاریک و همچنین روتر مجدد نوشتن. قرارداد از این زمان هیچ پرسشی نشده است. دامنه این پروژه چیست.

دومين ارتفاع به خودتون نياز داره:`feature_list.json`                                                                                                                                                                                                                                                              `status`برای`todo`ویژگی، آن را بردارید`id`写入 Active Scope Contract,并被禁止在同一会议中启动第二个功能. 一次只做一个功能.  不再是提示里代理可以绕过过去的一句话,而一个写在磁盘上的值,也是门可以执行检查.

```json
{
  "project": "knowledge-base",
  "active": "import-pdf",
  "features": [
    { "id": "import-pdf",   "status": "in_progress", "goal": "import a PDF into the library",        "done_when": "pytest tests/test_import.py && a sample PDF appears in the library view" },
    { "id": "full-text-search", "status": "todo",     "goal": "search document text and rank hits",   "done_when": "query returns ranked results with snippets" },
    { "id": "cite-answers", "status": "todo",         "goal": "answers carry source citations",        "done_when": "every answer renders at least one clickable citation" }
  ]
}
```

| Field | Purpose |
|-------|---------|
| `active` | 当前 session 唯一允许触及的 feature；为空时表示选择一个并设置它 |
| `features[].id` | scope contract 的 `task_id` 指向的稳定 slug |
| `features[].status` | `todo`、`in_progress`、`done`、`blocked`；同一时间最多一个 `in_progress` |
| `features[].goal` | reviewer 能验证的一句话 |
| `features[].done_when` | 将 `in_progress` 翻转为 `done` 的 acceptance line |

两条规则让这个列表成为承重结构,而不是装饰.`at most one in_progress`این نامتغیر 本身就是启动 چک(فاز 14 · 33): اگر لیست 里出现两个, جلسه 会拒启动, تا زمانی که انسان 解决。 دوم, لیست ویژگی ها یک فایل است, نه یک پیام چت, چون چت 会滚出文脈,而文件会跨会议、跨代理 持久存在――handoff(فاز 14 · 40) می تواند وضعیت ویژگی را تکمیل کند 写回`done`پس جلسه بعد باز شد و دیدیم که اونم یه هیئت درست و نه یه پیشنهاد دیگه

قرارداد با لیست 通过 حداقل امتیاز 组合,方式与下文描述的融合 相同:任务合同的 `allowed_files`باید در محدوده فعالیت های مورد توجه قرار گیرد، نمی تواند از حد عبور کند.


```figure
wb-scope-bounce
```

## ساختش

`code/main.py`实现:

- `scope_contract.json`schema(JSON Schema 的子集, گلوب آرایه ها)
- یک پارسر متفاوت، خواهد شد با دستگیری فایل ها  لیست و اجرا دستورات  لیست تبدیل به `RunSummary`
- یک`scope_check`، بر اساس قرارداد  برگشت`(violations, in_scope, off_scope)`
- دو نمایش: یکی در محدوده نگه داشتن، دیگری در حال رخ دادن

运行:

```
python3 code/main.py
```

输出: قرارداد 两个运行  هر یک از آنها حکم می دهد و همچنین ذخیره`scope_report.json`

## نمونه های واقعی در تولید

یک تمرین کننده در مورد استفاده از اجنتی پیش از استفاده از قراردادهای دامنه یامل گزارش می دهد که در صورت عدم وجود اجنتی تغییر، نرخ خرگوش در سه هفته از 52 درصد به 21 درصد کاهش می یابد.

**Violation budgets，而不是 binary failures。** `agent-guardrails`(کلود کد٬ کورس٬ ویند سرف٬ کدکس  از طریق MCP استفاده از دروازه ادغام OSS) برای هر کار  ارائه `violationBudget`: در بودجه، اسلایس های محدوده ی سبک می شوند به عنوان هشدارها آشکار می شوند؛ تنها زمانی که بودجه را فراتر می گذارند، دروازه ی ادغام را رد می کنند.`violationSeverity: "error" | "warning"`استفاده شده بود، بودجه تصمیم می گیرد که دروازه مورد استفاده قرار می گیرد یا از استفاده از آن توسط تیمش منع می شود.

**按 path family 做 severity asymmetry。**برای`docs/**`از خارج از محدوده نوشته شده معمولاً`warn`؛对 `scripts/**``migrations/**``config/prod/**`از خارج از محدوده نوشته شده 总是 `block`◊ این عدم همت باید در قرارداد وجود داشته باشد نه در زمان اجرا، زیرا آن به صورت پروژه مشخص است و هر کار تغییر می کند.

**Time 和 network budgets 与 file budgets 并列。** `time_budget_minutes`در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر است.`network_egress`اجازه دادن به  جلوگیری از عامل 访问 به API خارجی وظیفه تعلق ندارد.

**Multi-contract merge semantics（least privilege）。**هنگامی که دو قرارداد دامنه مشابه در زمان استفاده است، مثلاً قرارداد کل پروژه و قرارداد خاص وظیفه، قوانین ادغام عبارتند از:**intersect** `allowed_files`(دو قرارداد باید این مسیر را اجازه بدهند)**union** `forbidden_files`(هرچه که هست ممنوعه)`time_budget_minutes`取最严格值 (من) ،`approvals_required`جمع جمع شده`network_egress`در وسط`None`نشان دادن عدم اجرای،`[]`به همه انکار می کنم`[...]`表示 Allowlist;merge 时,`None`让位于另一侧,两个列表取交集,拒绝-所有 保持否认-所有――把这一点写入合同方案,这样合并就是机械且可审查的――

## استفاده کن

الگوهای تولید:

- **Claude Code slash commands.** `/scope`فرمان 写入合同,并将其固定为会议背景──Subbagents 在行动前读取合同──
- **GitHub PRs.**به عنوان یک فایل JSON به عنوان یک جسم روابط عمومی ارسال شود، یا به عنوان یک اثر ثبت شده.
- **LangGraph interrupts.**نقض دامنه 触发 قطع؛عامل 询问 انسان 是否需要扩大合同,还是代理 需要后退──

قرارداد 随任务 流转――当任务 关闭时,合同 会归档到 `outputs/scope/closed/`

## تحویلش بده

`outputs/skill-scope-contract.md`به عنوان یک توصیف وظیفه، یک قرارداد دامنه، و همچنین یک کاله قابل درک و چکگر عملکرد برای هر عامل در CI ایجاد کنید.

## تمرین

1. 添加一个 `network_egress`فیلدی که اجازه می دهد میزبان های خارجی را اجرا کند
2. 扩展 چک، اجازه دهید آن را برای `docs/**`软失败 对 `scripts/**`硬失败―― توضیح دلیل این عدم همتایی
3. استفاده از قانون ثابت مقرر شده است`goal`زمینه 推导 `allowed_files`اولين پرونده ي کناره اي چه مشكلاتي پيدا ميکنه؟
4. 添加 `time_budget_minutes`و ساعت ديواري رو از دست داد و بعدش رد شد ادامه بده
5. برای یک قرارداد متفاوت دو قرارداد استفاده می شود، اما اگر هر دو مورد مورد استفاده قرار گیرد، معنای واقعی کلمه ترکیب چیست؟

## 关键术语

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Scope contract | “任务 brief” | per-task JSON，列出 allowed/forbidden files、acceptance、rollback |
| Scope creep | “它还 touched 了...” | 同一 task 中发生了 contract 外的文件变更 |
| Rollback plan | “我们可以 revert” | 用于 halt 的一段 operator runbook |
| Approval boundary | “需要 sign-off” | contract 中列出的、需要明确 human approval 的 action |
| Diff check | “Path audit” | 将 touched files 与 contract globs 比较 |

## 延伸阅读

- [LangGraph human-in-the-loop 中断](https://langchain-ai.github.io/langgraph/concepts/human_in_the_loop/)
- [OpenAI Agents SDK tool approval policies](https://platform.openai.com/docs/guides/agents-sdk)
- [logi-cmd/agent-guardrails — merge gates 与 scope validation](https://github.com/logi-cmd/agent-guardrails) بودجه های نقض  سطوح شدت
- [Dev|Journal, Preventing AI Agent Configuration Drift with Agent Contract Testing](https://earezki.com/ai-news/2026-05-05-i-built-a-tiny-ci-tool-to-keep-ai-agent-configs-from-drifting-in-my-repo/) 无 خارجی deps 的 `--strict`حالت
- [Agentic Coding Is Not a Trap (production logs)](https://dev.to/jtorchia/agentic-coding-is-not-a-trap-i-answered-the-viral-hn-post-with-my-own-production-logs-33d9) رسید های مشخصات: 52% → 21٪
- [OpenCode permission globs](https://opencode.ai/docs/agents/) 细粒度 در هر مجوز دامنه
- [Knostic, AI Coding Agent Security: Threat Models and Protection Strategies](https://www.knostic.ai/blog/ai-coding-agent-security) 作为最小特权 一部分的范围
- [Augment Code, AI Spec Template](https://www.augmentcode.com/guides/ai-spec-template) سیستم مرز سه طبقه ((باید/پرسید/ هرگز)
- مرحله 14 · 27  با قفل های دامنه 配套的 دفاعی تزریق فوری
- مرحله 14 · 33  این قرارداد  برای هر کار  مجموعه ای از قوانین تخصصی
- مرحله 14 · 38  چکگر 汇报 دخول دروازه تایید
