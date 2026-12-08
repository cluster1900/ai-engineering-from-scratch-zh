# آژانس کوڈنگ مستقل 版图(2026)

> SWE-bench Verified در عرض 3 سال از 4٪ به 80.9٪ ارتقا یافت. همین کلاود سونت 4.5 در SWE-agent v1 به 43.2٪ امتیاز، در Cline خود مختار به 59.8٪ امتیاز دارد. امروزه در اطراف مدل ها و مدل ها به همان اندازه مهم است. OpenHands (که پیش از آن به نام OpenDevin شناخته می شود) فعال ترین سیستم عامل مجوز MIT است. این سیستم عامل در حال اجرا در پیتون است. این سیستم عامل در جعبه شن و ماسه ای عمل می کند. نه در JSON.

**类型：**学习
**语言：**Python(stdlib,CodeAct در مقابل JSON ابزار تماس
**先修要求：**مرحله 14 · 07(استفاده از ابزار) ، مرحله 15 · 01 ((مواد افق دراز)
**时间：**حدود 45 دقیقه

## 问题

 بهترین                                                                                                                                                                                                                                                              

بین سال های 2022 تا 2026, این حوزه تشخیص استفادینگ  لایه بازیافت  برنامه نویس  sandbox  ویرایش-تحقق حلقه  قالب بازخورد                                                                                                                                                                                                                                         

伴随的问题 است معیار 和会掩盖退步──SWE-bench Verified 已接近和,而易任务尾(500 个任务中有 161 个只需要 ≤2 行) 会拉高顶部分数──真实世界质量更适合在SWE-bench Pro(10+ 行修改)

## 概念

### 用一段话 درک کردن بنچ سوئی

SWE-bench(Jimenez et al.) انتخاب با پیچ های واقعی حقیقت اصلی از مسائل GitHub,并要求代理 生成一个补丁,让测试套件 通过──SWE-bench Verified(OpenAI,2024) یک مجموعه 500 任务由人工选,移除含糊和损坏的任务──SWE-bench Pro 是更难的后后版本  任务要求 10+ 行修改,目前边境代理获得分为2359%──

### 2022 → 2026 曲线 واقعا توضیح داده چی

- **2022**: مدل های تحقیقاتی در اصل SWE-بینچ بالا حدود 4%
- **2024**:GPT-4 + کفش سبک دیوین حدود 14٪
- **2025**کلوډ 3.5/3.7 سونت در Aider و SWE-agent 中 ارتقا به 4055% 区间
- **2026**:Claude Sonnet 4.5 و رقبای مرز در SWE-بینچ تایید شده تا به 7080%+─

این  تراز از سه منبع: بهتر مدل پایه  بهتر استفادینگ  CodeAct  بازتاب  چکمه های چکنده) و همچنین معیار های بهتر  تایید شده  حذف صدا)

### CodeAct در مقابل JSON 工具调用

OpenHands(All-Hands-AI,arXiv:2407.16741, پیشرو برای OpenDevin) یک ساختاری خاص را انجام داد: نه اجازه دهید مدل از طریق host 解码并执行 JSON tool calls، بلکه اجازه دهید مدل از طریق کد Python، و توسط هسته سبک Jupyter در sandbox اجرا شود.

权衡如下:

- **JSON tool calls**: هر عمل یک نوبت است؛ آسان برای بررسی؛ ترکیب محدود؛ بطور خودکار امن تر است، زیرا هر تماس از طریق تایید کننده آشکار است.
- **CodeAct**: یک عمل می تواند یک برنامه کامل باشد; دارای ترکیب پذیری; نیاز به sandbox سخت شده است(OpenHands استفاده از دور کردن Docker); حالت شکست شامل sandbox اجرا زمان 允许的任何行为。

两种架构都已用于生产──CodeAct 在开放平台中占主导(OpenHands、smolagents)──JSON ابزار تماس در خدمات مدیریت中仍然占主导(Anthropic Managed Agents、OpenAI Assistants),因为 ارائه دهنده 控制执行者──

### 2026 版图中的 منصب ها

| Scaffold | License | Execution model | Notable property |
|---|---|---|---|
| OpenHands (OpenDevin) | MIT | Docker 中的 CodeAct | 最活跃的 open platform；event-stream 可 replay |
| SWE-agent | MIT | Agent-Computer Interface (ACI) | 第一个端到端 SWE-bench scaffold |
| Aider | Apache-2 | local repo 中 edit-via-diff | Minimal scaffold，regression stability 强 |
| Cline | Apache-2 | 带 tool policy 的 VS Code agent | Sonnet 4.5 上得分最高的 open scaffold |
| Devin (Cognition) | Proprietary | Managed VM + planner | 第一个“AI software engineer”产品类别 |
| Claude Code | Proprietary | Permission modes + routines | Lesson 10 会详细讲解 agent loop |

### چرا کفش ها رو برن

یک بار برنامه نویسی یک مسیر افق دراز است (درسی 1)

1. **Retrieval**: پیدا کردن فایل های درست برای خواندن در حال حل این مشکل است.
2. **Verifier loop**:运行测试、读取堆积痕迹、再试,在SWE-bench 上能带来10+ 分差──
3. **Failure containment**: از خطا می توان sandbox را به عقب گرد کرد 能防止损失累积──有验证循环 和没有验证循环的同样模型,看起来像两个不同的产品──

### شاخص 和与 واقعی توزیع

OpenHands 作者和 Epoch AI 都指出 SWE-bench Verified 存在轻松尾:500 个任务中161 个只需要12 行修饰。高分部分由这个尾 驱动。SWE-bench Pro 限为10+ 行修改,即使在边界系统中,分数也只有2359%──你的生产分布几乎肯定更接近Pro,而不是 Verified。

معنی انتخاب عامل این است: در پشتيباني خود شما، به دنبال انجام یک مجموعه مشابه Pro است.


```figure
a5-scaffold-delta
```

## استفاده کن

`code/main.py`در یک توزیع کاری کوچک مشخص بالا مقایسه دو استقرار بازیگر:

1. یک**JSON tool-call**هر دوري، يک عمل انجام بده
2. یک**CodeAct**هر عمل مي تونه يه بخش کوچولو از اسفند پايتون رو منتشر کنه

两者都使用 stub 模型(قواعد تعیین کننده) ، بنابراین مقایسه می شود تا اسکارفولد را با مدل质量隔离离开――输见显示 CodeAct اسکارفولد با استفاده از کمتر دور می شود 解决更多任务,代价是每个动作的爆炸半径 更大――

## تحویلش بده

`outputs/skill-scaffold-audit.md` کمک به شما در اتخاذ طرح های ارائه شده در مورد کدهای عامل  قبل از انجام حسابرسی: کیفیت بازیافت ٬ وجود تایید کننده٬ جداسازی جعبه شن و ماسا، و همچنین مناسب بودن معیار به توزیع٬

## تمرین

1. 运行 `code/main.py` در مجموعه ی وظایف مشابه بالا، هر استقرار چقدر دور نیاز دارد؟ شعاع انفجار هر استقرار چیست؟

2. 阅读OpenHands paper(arXiv:2407.16741)。 این مقاله 认为 CodeAct 在复杂任务上优于 JSON tool calls。 پیدا کردن کاغذ 承认一个失败模式,并写一句说明该模式 什么时候会在生产中占主导──

3. از پس زمینه ی خطا های شما 中 انتخاب یک نیاز به دو فایل  تغییر 10+ 行的任务── تخمین گذاری مدل مرز در (a) JSON ابزار تماس و (b) CodeAct 下的端到端成功概率──说明差距的理由──

4. SWE-bench Verified 161 فایل واحد وجود دارد 12 行任务

5. 阅读  معرفی SWE-بینچ Verified(OpenAI) ―― توضیح برای جابجایی روش های خاص وظایف مبهم،并说出一种策略 会漏掉的类别──

## 关键术语

| Term | 人们的说法 | 它实际意味着什么 |
|---|---|---|
| SWE-bench | “Coding benchmark” | 带有 ground-truth patches 和 test suites 的真实 GitHub issues |
| SWE-bench Verified | “Cleaned subset” | 500 个经过人工筛选的任务，存在 easier-tail |
| SWE-bench Pro | “Harder subset” | 10+ 行修改；frontier 得分为 23–59% |
| CodeAct | “Code-as-action” | Agent 发出 Python；Jupyter-style kernel 在 sandbox 中执行 |
| JSON tool call | “Function calling” | 每个 action 都是执行前经过验证的 structured JSON payload |
| Scaffold | “Agent framework” | 围绕基础模型的 retrieval + planner + executor + verifier loop |
| ACI (Agent-Computer Interface) | “SWE-agent's format” | 为 LLM ergonomics 设计的 command set，而不是 human shells |
| Verifier loop | “Test-and-retry” | 运行 tests、读取 output、修订 patch；最大的非模型可靠性收益 |

## 延伸阅读

- [Jimenez et al. — SWE-bench](https://www.swebench.com/) اصل معیار و روش¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- [OpenAI — Introducing SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/) زیر مجموعه ی تنظیم شده ی چگونه ساخت شده ی
- [Wang et al. — OpenHands: An Open Platform for AI Software Developers](https://arxiv.org/abs/2407.16741) CodeAct 架构和 رویداد جریان 设计。
- [Epoch AI — SWE-bench leaderboard](https://epoch.ai/benchmarks) 实时追踪的分数──
- [Anthropic — Measuring agent autonomy](https://www.anthropic.com/research/measuring-agent-autonomy) چارچوب بندی قابلیت اطمینان از عوامل کدگذاری افق دراز
