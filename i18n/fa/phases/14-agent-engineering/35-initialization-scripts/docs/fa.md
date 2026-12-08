# اسکرین اولیه ایجنت

> هر جلسه شروع سرد باید هزینه ای پرداخت کند. آژانس می خواهد پرونده های مشابهی را بخواند، دوباره تلاش می کند و دوباره مسیر مشابهی را پیدا می کند.

**Type:** Build
**Languages:** Python (stdlib), TypeScript
**先修要求：**مرحله 14 · 32 (کمترین سطح کار) ، مرحله 14 · 34 (تکبیر گزارش)
**Time:** ~45 分钟

## هدف یادگیری
- 识别代理 نباید در هر جلسه تکرار و تکرار کار انجام شود.
- 构建 یک سکریپ init مشخصی برای بررسی زمان اجرا٬ وابستگی ها و سلامت ریپو
- 持久化查查结果,让代理 读取它,而不是重新运行检查──
- وقتی که شروع به شکست می شود، باید در حال شکست باشد و تنها موقعیت جستجو را فراهم کند.

## 问题
打开一个会议――Agent 猜测 Python version――Guess test command――为了找到入口点,列出 repo root 五次――尝试进口一个未安装的包――询问用户配置文件 在哪里――等到它真正开始编辑时,已经有十万代币花在本应由一个脚本完成的设置工作 上――

修复方式是使用一个初始化脚本:它在代理做任何事之前运行,并写入一个供代理 启动时读取的 `init_report.json`

## 概念
```mermaid
flowchart TD
  Start[Session Start] --> Init[init_agent.py]
  Init --> Probes[probe runtime / deps / paths / env / tests]
  Probes --> Report[init_report.json]
  Report --> Decision{healthy?}
  Decision -- yes --> Agent[Agent Loop]
  Decision -- no --> Halt[fail loud, halt, surface to human]
```

### متن شروع شده

| Probe | 为什么重要 |
|-------|------------|
| Runtime versions | 错误的 Python 或 Node version 意味着悄无声息的错误版本 bug |
| Dependency availability | 缺失的 package 如果到后面才发现，成本会是现在捕获它的十倍 |
| Test command | Agent 必须知道如何 verify；如果 command 缺失，workbench 就坏了 |
| Repo paths | Hard-coded paths 会漂移；一次性解析并固定下来 |
| Environment variables | 缺失 `OPENAI_API_KEY` 是一个 failure surface，而不是 runtime mystery |
| State + board freshness | 崩溃 session 留下的陈旧 state 是一个 footgun |
| Last-known-good commit | 作为 session 结束时 handoff diff 的锚点 |

### 快速显然失败,并集中在一个失败的地方

آزمایش شکست به معنای توقف و ارائه به انسان است. نباید بگوید: "آژانت به خود می گوید".

### بی قدرت

连续运行两次──第二次除刷新时标之外应是无-op──Idempotency 让你可以将脚本连接到CI、hooks 或预任务 slash命令──

### قوانین ابتدایی در مقابل قوانین راه اندازی

قوانین (فاز 14 · 33) 描述行动前必须满足什么―― ابتدا این است که این قوانین را ایجاد کنید؛


```figure
wb-init-probes
```

## ساختش
`code/main.py`تحقق يافته`init_agent.py`:

- پنج تا سوند: نسخه ی پایتون`importlib.util.find_spec`列出的依赖性、测试命令解析性、要求环境 Vars、状态文件新鲜性──
- هر بارگوشي برگرده`(name, status, detail)`
- 脚本写入包含完整探测组 的 `init_report.json`، و در هر ساند سختي بلوک  شکست خورده به حالت غیر صفر بيرون اومده

运行它:

```
python3 code/main.py
```

脚本会打印探测表,写入 `init_report.json`, در مسیر خوش بالا به حالت صفر بازگشت, یا در شکست به حالت غیر صفر بازگشت و لیست شکست خورده است.

## مدل تولید در صحنه واقعی

سه روش می تواند تفاوت بین اسکریپت و رسم و ریتوم مفید را ایجاد کند.

**Last-known-good commit anchoring.**                                                                                                                                                                                                                                                              `LKG`فایل  انجام جستجو. اگر تفاوت  بیش از بودجه باشد، شروع را رد کنید و از انسان بخواهید که خط پایه جدید را تایید کنید. این دقیقاً روش بررسی کد هوش مصنوعی Cloudflare برای استفاده از عوامل بررسی محدود است. هر جلسه بررسی به همان آخرین زمان شناخته شده است.

**Lock files with TTL.**پس از اينکه اولين بار موفق شد`prereqs.lock`◊ بعد از انجام کار در N 小时内信任该锁(默认 24h),并跳过昂贵的探测器.

**No network, no LLM, no surprises in the hot path.**تحقیقات اولیه یک لوله کشی است. استفاده از LLM برای طبقه بندی شکست، یا بازدید از خدمات خارجی برای بررسی مجوز تحقیقات است. این یک جریان کار است. اگر یک تحقیقات در مدت زمان خشک بیش از سه ثانیه باشد، آن را به عنوان بوی میز کار، و یا آن را به سمت شروع یا ذخیره نتایج آن منتقل می کند.

## استفاده کن
در تولید:

- **Claude Code hooks.** `pre-task`هک 调用 init سکریپت، و شکست خورده بود و از شروع کردن عامل رد کرد
- **GitHub Actions.** `setup-agent`کار 运行 init سکریپتی؛ کار مامور بستگی داره
- **Docker entrypoint.**کنتینر عامل در زمان اجرا عامل اجرایی 之前运行 init script;失败时呈现日志──

این اسکریپت قابل انتقال است، زیرا از هیچ چارچوب خاصی استفاده نمی کند.

## تحویلش بده
`outputs/skill-init-script.md`مکاتب و بررسی های پروژه، تنظیمات و بررسی های پروژه، تولیدات و پروژه های خاص`init_agent.py`، و همچنین یک جریان کاری اطلاعات مربوطه قبل از هر مرحله ای از عملگر

## تمرین
1. 添加一个探测器,用来不同 当前提交 和最后的已知-好提交; اگر变更超过50文件,就拒绝启动――
2. ‫از فیلمنامه یه متن استفاده کن`prereqs.lock`پرونده، و قفل شده 超過七天时拒启
3. 添加一个 `--fix`پرچم، خودآگاه نصب و عدم وجود وابستگی های توسعه دهنده، اما تایید نشده و تغییر نمی کند.
4. . از تابع هاي سخت کد شده به ثبت نام يامل منتقل ميکنيم
5. برای هر ساند، بودجه زمان افزایشی...

## 关键术语
| Term | 人们会怎么说 | 它实际意味着什么 |
|------|--------------|------------------|
| Probe | “一个 check” | 返回 `(name, status, detail)` 的确定性函数 |
| Init report | “Setup output” | 与 state 放在一起、写有 probe results 的 JSON |
| Idempotent | “可以安全重新运行” | 连续两次运行会生成除 timestamp 外完全相同的 reports |
| Fail loud | “不要吞掉” | 停止并呈现给 human；没有 silent fallback |
| Setup tax | “Bootstrap cost” | Agent 每个 session 为重新发现显而易见信息所花费的 Token |

## 延伸阅读
- [Anthropic, Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- [GitHub Actions, composite actions for setup](https://docs.github.com/en/actions/sharing-automations/creating-actions/creating-a-composite-action)
- [microservices.io, GenAI 开发平台：guardrails](https://microservices.io/post/architecture/2026/03/09/genai-development-platform-part-1-development-guardrails.html) پیش فرض + CI 检查作为 init
- [Augment Code, How to Build Your AGENTS.md (2026)](https://www.augmentcode.com/guides/how-to-build-agents-md) انتظارات اولیه
- [Codex Blog, Codex CLI Context Compaction](https://codex.danielvaughan.com/2026/03/31/codex-cli-context-compaction-architecture/) شروع جلسه به عنوان شروع کمپیکشن
- مرحله 14 · 33                                                                                                                                                                                                                                                             
- مرحله 14 · 34                                                                                                                                                                                                                                                             
- مرحله 14 · 38  سکریپ init  ارائه دروازه تایید
- مرحله 14 · 40  消费 init گزارش آخرین خبر خوب
