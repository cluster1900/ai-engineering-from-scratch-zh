# مامور مهندسی کامپرنچ: چرا مدل قدرت قوی هنوز شکست خورده

>  فقط دارای مدل قوی کافی نیست  یک عامل قابل اعتماد  نیاز به یک میز کار: دستورالعمل ها٬ وضعیت٬ دامنه٬ بازخورد٬ تأیید٬ بررسی و تحویل٬ حذف این موارد، حتی اگر مدل مرزی نیز به کار ناشناس می شود٬

**Type:** Learn + Build
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 · 01 (Agent Loop), Phase 14 · 26 (Failure Modes)
**Time:** ~45 minutes

## هدف یادگیری
- 区分模型能力与执行可靠性
- هفت سطح پليس کاري که توسط مامور تصميم گرفته شده است
- در یک ماموریت کوچک ، فقط سریع و با کار میز راهنمایی شده
-  محصول یک حالت شکست  گزارش، هر سطح از دست دادن  نقشه به علائم ایجاد شده آن 

## 问题
شما یک مدل مرز را وارد ریپو واقعی می کنید، اجازه دهید آن را به ثبت واردات اضافه کنید. آن چهار فایل را باز می کند، کد منطقی را می نویسد، موفقیت را اعلام می کند، سپس متوقف می شود. شما آزمایش را اجرا می کنید. دو مورد شکست خورده است.

模型不是不懂Python──它是不懂这个工作──它不知道什么才算完成──它不懂哪里允许写入──哪些测试有权威性,也不知道下一次会议 应该如何接手──

این یک خطا مدل نیست. این یک خطا میز کاری است. سطح اطراف یک عامل. بخش لازم از آن از دست می رود. نمی توان یک بار تولید را به یک کار قابل اطمینان و قابل بازیابی تبدیل کرد.

## 概念
میز کاری در دوران ماموریت بسته شده است.

| Surface | 它承载什么 | 缺失时的失败 |
|---------|------------|--------------|
| Instructions | 启动规则、禁止动作、完成定义 | Agent 猜测交付意味着什么 |
| State | 当前任务、已触碰文件、blockers、下一步动作 | 每个 session 都从零开始 |
| Scope | 允许文件、禁止文件、验收标准 | 修改泄漏到无关代码 |
| Feedback | 捕获进 loop 的真实命令输出 | Agent 在 400 上宣布成功 |
| Verification | Tests、lint、smoke run、scope check | “看起来不错”进入 main |
| Review | 由不同角色执行的第二遍检查 | Builder 批改自己的作业 |
| Handoff | 改了什么、为什么改、还剩什么 | 下一个 session 重新发现一切 |

میز کاری 独立于模型──你可以替换模型并保留这些表面──你不能替换表面 还保持可靠性──

```mermaid
flowchart LR
  Task[Task] --> Scope[Scope Contract]
  Scope --> State[Repo Memory]
  State --> Agent[Agent Loop]
  Agent --> Feedback[Runtime Feedback]
  Feedback --> Verify[Verification Gate]
  Verify --> Review[Reviewer]
  Review --> Handoff[Handoff]
  Handoff --> State
```

این حلقه در فایل های دولت بسته شده است نه در تاریخچه چت بالا. چت آسان است.

### میز کاری و مهندسی سریع

به ما بگویید که چه کاری می خواهید. به ما بگویید که چگونه ما باید از زمان به زمان کار کنیم.

### نسبت به میز کار با چارچوب

چارچوب  ارائه زمان اجرا ((LangGraph、AutoGen、Agent SDK)  پکن کار  به یک عامل در آن زمان اجرا ارائه یک محل کار。 هر دو نیاز دارد。 این آهنگ کوچک 讲的是第二。

### از اصول اولیه به جای تاکسونمی های فروشنده به نظر می رسد

در حال حاضر، مقالات زیادی در مورد مهندسی harness وجود دارد. آدی Osmani、OpenAI、Anthropic、LangChain、Martin Fowler、MongoDB、HumanLayer、Augment Code、Thoughtworks、walkinglabs لیست فوق العاده، و همچنین در میان و در حال ادامه در مورد مقالات در مورد harness News در حال بحث هستند. آنها در مورد حدن harness در محدوده  شامل چه چیزی هستند. استفاده از harness واژه ها متفق نیست.

یک بار یک عامل اجرا می شود که زمان، فرآیند و ماشین را عبور کند. برای اینکه قابل اعتماد باشد، به هر سیستم تولیدی نیاز دارید.

| Primitive | 它是什么 | 它为 agent 承载什么 |
|-----------|----------|---------------------|
| Function | 类型化 handler。尽可能保持纯。拥有自己的 inputs 和 outputs。 | 一次 tool call、一次 rule check、一个 verification step、一次模型调用 |
| Worker | 拥有一个或多个 functions 和 lifecycle 的长生命周期进程 | builder、reviewer、verifier、一个 MCP server |
| Trigger | 调用 function 的事件源 | Agent loop tick、HTTP request、queue message、cron、file change、hook |
| Runtime | 决定什么在哪里运行、使用什么 timeouts 和 resources 的边界 | Claude Code 的 process、LangGraph 的 runtime、一个 worker container |
| HTTP / RPC | caller 与 worker 之间的网络线缆 | Tool-call protocol、MCP request、model API |
| Queue | trigger 与 worker 之间的持久 buffer；back-pressure、retry、idempotency | task board、feedback log、review inbox |
| Session persistence | 在 crashes、restarts、model swaps 后仍保留的 state | `agent_state.json`、checkpoints、KV stores、repo 本身 |
| Authorization policy | 谁能以什么 scope 调用什么 function | allowed/forbidden files、approval boundaries、MCP capability lists |

حالا هفت سطح میز کار رو به این ابتدایی ها نقشه برداری کن

- **Instructions** سیاست + متادای عملکردها٬ قوانین هم چک است٬ عملکردها٬ روتر`AGENTS.md`) در سیاست راه اندازی زمان اجرا قرار دارد.
- **State** دوام جلسه٬ زمان اجرا٬ هر مرحله٬ می شود در فروشگاه کلید یافت٬ فایل٬ KV یا DB٬ دوام معنوی٬ مهم، پس زمینه ذخیره سازی٬ مهم نیست٬
- **Scope** سیاست مجوز هر وظیفه  گلوب های مجاز / ممنوع ACL  نیاز به تأییدیه  شبکه مجوز 
- **Feedback** 写入队列的呼唤日志──每次 shell call 都是记录,持久、可重放──
- **Verification** یک تابع―― به ورودی 确定性―― توسط وظیفه نزدیک 触发――失败时关闭――
- **Review** یک کارگر مستقل، برای آثار ساختمانی  دارای مجوز صرف خواندن، برای گزارش های بررسی  دارای مجوز صرف نوشتن 
- **Handoff** از طریق تگ آخر جلسه  ارسال شده است ثبت شده                                                                                                                                                                                                                                                        

حلقه عامل 本身就是一个工人,它消费事件(رساله کاربر、نتایج ابزار、تیمر تیک),调用函数(先是模型,然后是模型选择的工具),写记录(状态、反反),并发发发触发器(تصدیق、 بررسی、赠送)。没有神秘之处;形状与工作处理器相同──

### 流行模式,转换为 ابتدایی

هر نوع الگوی استفاده شده از هرسنگ می تواند به هشت نوع اولیه تقسیم شود.

| Vendor or community pattern | 它实际是什么 |
|------------------------------|--------------|
| Ralph Loop（Claude Code、Codex、agentic_harness book）— 当 agent 试图过早停止时，把原始意图重新注入一个新的 context window | 一个将 task 以干净 context 重新入队的 trigger；session persistence 负责把目标向前传递 |
| Plan / Execute / Verify (PEV) | 三个 workers，每个角色一个，通过 state 和 phases 之间的 queue 通信 |
| Harness-compute separation（OpenAI Agents SDK，April 2026）— 将 control plane 与 execution plane 分开 | 对 control-plane / data-plane 的重新表述。比 agent 标签早几十年就存在 |
| Open Agent Passport（OAP，March 2026）— 在执行前根据声明式 policy 签名并审计每次 tool call | 由 pre-action worker 强制执行的 authorization policy，并带有 signed audit queue |
| Guides and Sensors（Birgitta Böckeler / Thoughtworks）— feedforward rules + feedback observability | Authorization policy + verification functions + observability traces |
| Progressive compaction, 5-stage（Claude Code reverse engineering，April 2026） | 一个 state-management worker，像 cron 一样在 session persistence 上运行，使其保持在 budget 内 |
| Hooks / middleware（LangChain、Claude Code）— 拦截 model 和 tool calls | 包裹 runtime invocation path 的 triggers + functions |
| Skills as Markdown with progressive disclosure（Anthropic、Flue） | 一个 function registry，其中 function metadata 会 just-in-time 加载到 context 中 |
| Sandbox agents（Codex、Sandcastle、Vercel Sandbox） | compute plane：具备隔离 filesystem、network 和 lifecycle 的 runtime |
| MCP servers | 通过稳定 RPC 暴露 functions 的 workers，capability lists 作为 authorization |

هر یک از عناصر این جدول، عامل هستند 社区 به یک اولیه از نام های معروف در سیستم های توزیع شده رسیده است، سپس به آن نام جدید داده شده است.

### رسید ها واقعا توضیح میدن چی

این نظریه از استفاده از مدل ها در حال حاضر دارای داده های است. ارزش درک کردن است، زیرا این نیز یک استدلال است تا زمانی که انتظار داشته باشید مدل های هوشمند تر در مورد خوب است.

- بنچ ترمینال 2.0  同一个模型, فقط استفاده از تغییر اجازه دهید یک عامل کدگذاری از 30 之外提升到第五名(LangChain,*Anatomy of an Agent Harness*) 
- ورسل   حذف کرد ابزار عاملش 80%؛ نرخ موفقیت از 80% 跳到100%
- هاروی  ماموران حقوقی  فقط از طریق بهینه سازی استفاده 就让 دقت 翻倍以上(MongoDB) 
- 88% از پروژه های آژانس هوش مصنوعی شرکت هنوز قادر به تولید نیستند.
- یک مطالعه مقایسه ای 2025 در سه چارچوب منبع باز محبوب 上 گزارش کرد که حدود 50٪ از کار تکمیل شده است؛ WebAgent در شرایط طولانی مدت پایین از 40-50٪  کاهش به 10٪ در زیر، عمدتا به دلیل حلقه های بی نهایت و از دست دادن اهداف (((در نوشتن های اولیه سال 2026 مورد بحث گسترده ای قرار گرفته است)

نکته این است که امروزه، پروژه های سنگین در اطراف مدل، نه در داخل مدل انجام می شود؛ این بارها را به عنوان یک چیز اولیه انجام می دهند، که هر سیستم تولید همیشه نیاز دارد.

### نوشته های فروشنده 止步的地方

این بخش تو نیاز به مشتری نداری

- *آناطومی یک آژانت هارنس* در لانگ چین به طور مداوم معرفی شده است 组件: پرامپت ها ، ابزارها ، هوک ها ، جعبه های شنو ، آرکیستراسیون ، حافظه ، مهارت ها ، زیرنویسها و همچنین یک حلقه رند زمان خنداکی🏼 آن را به عنوان واحد پیاده سازی کارگران  سیمانیک محرک نامگذاری نمی کند  به عنوان یک نقطه تمرکز مستقل ، یا سیاست مجوز استفاده می کند️ آن را به عنوان یک شی که شما تنظیم می کنید ، به جای یک سیستم شما قرار می دهد🏼
- ادي اوسماني از "آجنت هرنس انجنيري" پيشنهاد کرد`Agent = Model + Harness`چارچوب و الگوی ریتش، اما هیچ توضیح بیشتری در مورد استفاده از آن وجود ندارد.
- اینترپک و OpenAI در مورد سطوح بحث شده است، اما هنوز هم در زمان اجرا خود باقی مانده است. اپریل 2026 خبرگزاری از جداسازی حاسبات سخت در SDK است که اولین تایید قابل کنترل هواپیما / داده-طائرة تقسیم قطعه فروشنده است. این یک ایده اولیه است، چیزی جدید نیست.
- کتاب agentic_harness 将 harness 视为 config object(Jaymin West's *Agentic Engineering*, فصل 6) ، یکی از قوی ترین جمله ها این است که harness مرز امنیتی اصلی در یک سیستم عامل است──
- موضوعات خبر هکر 一直抵达同一个地方── آوریل 2026 موضوع *هارم عامل متعلق به خارج از جعبه شن * فکر می کنم که هارم باید واقع شود 更像是一个处在一切之外、并基于文脈 和用户 授权访问的超级浏览器── این دوباره یک سیاست مجوز در سطح مستقل است٬

شما نیازی به مخالفت با هر یک از این مقالات ندارید، همچنین می توانید نقاط ضعف را ببینید. آنها در نوشتن یک سیستم موجود هستند.`AGENTS.md`色也修不好缺失的队伍──

بنابراین، وقتی در سایر نقاط از harness engineering 时 شنیده اید، آن را به ابتدایی ها ترجمه کنید。 پیام ها و قوانین است سیاست و عملکردها。 سلفولینگ است زمان اجرا。 گاردریل ها است مجوز + تأییدها。 هوک ها است محرکها。 حافظه است دوام جلسه。 رالف لوپ است درخواستها。 ساند باکس ها است هواپیماهای کامپیوتری。 کلمات汇会变化؛ مهندسی نخواهد بود。 ورک بنچ است UX در مقابل عامل؛ و قادر به ایستادگی در زمان بعدی از بازنویس فروشنده، در اصل است عملکردها、کارگران٬ محرکها٬ زمان اجرا٬ صفات٬ دوام و سیاست ها به طور صحیح متصل شده٬٬٬


```figure
wb-seven-surfaces
```

## ساختش
`code/main.py`会把一个微型 repo任务运行两次.第一次是只提示,第二次连接七个表面.

کار repo 刻意设计得很小: به یک فایل تک فاستاپی طرز دستیار 添加输入验证,并写一个通过测试――

运行它:

```
python3 code/main.py
```

输出: دو次运行的隔壁日志,一个总结 `failure_modes.json`و همچنین حکم دادگاهی که در این باره اجرا شد

در بقیه ی این آهنگ کوچک، شما هر سطحی را به عنوان یک آرتیفکت واقعی و قابل تکرار بازسازی می کنید.

## استفاده کن
سه مکان در واقع سطح میز کاری وجود دارد، حتی اگر هیچ کس آنها را چنین نام دهد:

- **Claude Code, Codex, Cursor.** `AGENTS.md`و`CLAUDE.md`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
- **LangGraph, OpenAI Agents SDK.**نقاط بازرسی و فروشگاه های جلسه سطح دولتی هستند.
- **真实 repo 上的 CI。**تست ها٬ لینک ها٬ چک نوع ها٬ تاییدها٬ قالب PR ها٬ تحویلها٬ کده یاران٬ بررسی ها٬

مهندسی کامپنج یک قانون است: این سطوح را به طور آشکار و قابل استفاده قرار دهید، نه اینکه هر تیم خود را دوباره کشف کند.

## تحویلش بده
`outputs/skill-workbench-audit.md`یک مهارت قابل انتقال است که برای بررسی هفت سطح ورک بنک موجود ریپو استفاده می شود و گزارش می دهد که چه چیزی از دست رفته است، چه بخشی از آن دارای است، چه چیزی سالم است، آن را به هر تنظیم کننده ای در کنار خود بگذارید؛ آن را به شما می گوید که چه چیزی را اصلاح کنید.

## تمرین
1. 选择一个你已经运行代理的 repo――把七个表面从0(缺失) 到2(健康)打分――你最弱的表面是什么?
2. 扩展 `main.py`، اجازه دهید فقط به سرعت اجرا و همچنین تولید یک بیانیه موفقیت آمیز  موفقیت آمیز  تایید دروازه تایید خواهد گرفت
3. به محصول خودتون اضافه کنید سطح هشتمین... توضیح دهید چرا نمیتونه به یکی از هفت موردی که هست...
4. با استفاده از یه هالوسین دیگه ای... یه عامل اضافی برای نوشتن فایل های اضافی... دوباره به کار میره...
5. مرحله 14 · 26 در میان پنج صنعت تکرار ظهور حالت شکست نقشه برداری به هفت سطح. هر سطح طراحی برای جذب چه حالت؟

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Workbench | “那套 setup” | 围绕模型设计的 engineered surfaces，使工作可靠 |
| Surface | “一个 doc” 或 “一个 script” | agent 每一轮读取或写入的命名、machine-readable input |
| System of record | “那些 notes” | chat history 消失后 agent 视为 truth 的文件 |
| Definition of done | “Acceptance” | 一个客观、file-backed 的 checklist，agent 无法伪造 |
| Workbench audit | “Repo readiness check” | 在工作开始前遍历七个 surfaces，标记缺失部分 |

## 延伸阅读
این ها را به عنوان نقاط داده، نه قدرت قرار دهید. هر یک از آنها یک طبقه بندی جزئی هستند. در تصمیم گیری در مورد استفاده از یک مفهوم، ابتدا آن را به سمت اولیه ترجمه کنید.

فریم فروشنده:

- [Addy Osmani, Agent Harness Engineering](https://addyosmani.com/blog/agent-harness-engineering/) `Agent = Model + Harness`و الگوی رخت؛ بخش زیرساخت کمتر
- [LangChain, The Anatomy of an Agent Harness](https://blog.langchain.com/the-anatomy-of-an-agent-harness/) 核心 harness 组件: پرامپت ها٬ ابزارها٬ هوک ها٬ ارکیستراسیون٬ سیند باکس ها٬ حافظه٬ مهارت ها٬ زیرنویسها٬ زمان اجرا
- [OpenAI, Harness engineering: leveraging Codex in an agent-first world](https://openai.com/index/harness-engineering/) نظر گروه کودکس در مورد زمان اجرا  سطح اطراف
- [OpenAI, Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) 将代理 لوپ 归约为函数调用 上一个 `while`
- [Anthropic, Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)  سطوح افق دراز در زمان اجرا مشخصی
- [Anthropic, Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps) 应用型设计笔记
- [LangChain Deep Agents harness capabilities](https://docs.langchain.com/oss/python/deepagents/harness) سطح تنظیم زمان اجرا

توضیحات قابل استفاده:

- [Martin Fowler / Birgitta Böckeler, Harness engineering for coding agent users](https://martinfowler.com/articles/harness-engineering.html) راهنمافید فارورد) + سنسورفیدبک)
- [HumanLayer, Skill Issue: Harness Engineering for Coding Agents](https://www.humanlayer.dev/blog/skill-issue-harness-engineering-for-coding-agents)  این مسئله مدل نیست بلکه مسئله تشکیل
- [MongoDB, The Agent Harness: Why the LLM Is the Smallest Part of Your Agent System](https://www.mongodb.com/company/blog/technical/agent-harness-why-llm-is-smallest-part-of-your-agent-system) 证据: 80 تا 100 درصد، 2 برابر دقت، 30 تا 5
- [Augment Code, Harness Engineering for AI Coding Agents](https://www.augmentcode.com/guides/harness-engineering-ai-coding-agents) محدودیت - اولین راه رفتن
- [Sequoia podcast, Harrison Chase on Context Engineering Long-Horizon Agents](https://sequoiacap.com/podcast/context-engineering-our-way-to-long-horizon-agents-langchains-harrison-chase/) نگرانی های زمان اجرا 高于 نگرانی های مدل

书籍、论文 و اجرای مرجع:

- [Jaymin West, Agentic Engineering — Chapter 6: Harnesses](https://www.jayminwest.com/agentic-engineering-book/6-harnesses) درمان طول کتاب،将 harness 视为 مرز امنیتی اولیه
- [preprints.org, Harness Engineering for Language Agents (March 2026)](https://www.preprints.org/manuscript/202603.1756) 将其作为控制 / آژانس / runtime 的学术框架
- [walkinglabs/awesome-harness-engineering](https://github.com/walkinglabs/awesome-harness-engineering)  跨 контекст、 ارزیابی、 قابل مشاهده٬ ورق بندی لیست خواندن
- [ai-boost/awesome-harness-engineering](https://github.com/ai-boost/awesome-harness-engineering)  لیست دیگر که توسط سازماندهی شده است (استفاده از ابزارها، ابزارها، حافظه، MCP، مجوزها)
- [andrewgarst/agentic_harness](https://github.com/andrewgarst/agentic_harness) پیاده سازی مرجع آماده تولید، همراه با حافظه پشتیبانی شده توسط Redis و مجموعه ارزیابی
- [HKUDS/OpenHarness](https://github.com/HKUDS/OpenHarness) داخل قرار دادن یک عامل شخصی

ارزش خواندن اختلافات و عدم توافق آن هاکرها نیوز بحث:

- [HN: Effective harnesses for long-running agents](https://news.ycombinator.com/item?id=46081704)
- [HN: Improving 15 LLMs at Coding in One Afternoon. Only the Harness Changed](https://news.ycombinator.com/item?id=46988596)
- [HN: The agent harness belongs outside the sandbox](https://news.ycombinator.com/item?id=47990675) 主张将 مجاز 作为独立平面

مرجع های متقابل در این برنامه آموزشی:

- مرحله 14 · 23  OpenTelemetry GenAI کنوانسیون ها: ادبیات حسگر ها
- مرحله 14 · 26  七个表面 设计来吸收的故障模式 Catalog
- مرحله 14 · 27  位于 مجوز سیاست اولیه 上的 فوری تزریق دفاع
- مرحله 14 · 29  زمان اجرا تولید ((صفحه٬ رویداد٬cron): در کلاس های اولیه در موقعیت در حال اجرا
