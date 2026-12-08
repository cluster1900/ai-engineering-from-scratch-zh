#  casestudi与 2026 وضعیت هنر

> سه مورد مورد موردی برای مطالعه در سطح تولید که ارزش آن را دارد، هر کدام از آنها جنبه های مختلف مهندسی چند عامل را نشان می دهد.**Anthropic's Research system**(کارگر گروه موسیقی٬ 15x توکن٬ نسبت به واحد عامل Opus 4 +90.2%٬ انتشار قوس قزح)  نمونه ی معمولی نظارت کننده**MetaGPT / ChatDev**(به سمت تخصص نقش کدگذاری شده SOP مهندسی نرم افزار؛ الوسینیشن ارتباطی ChatDev؛ الوسینیشن مک نت از طریق DAGs  گسترش به > 1000 عامل، arXiv:2406.07155)  نمونه ی نمادین تجزیه نقش است.**OpenClaw / Moltbook**(ابتداً Clawdbot پیتر استاینبرگر در سال 2025 در ماه 11 ماه؛ دو بار به نام؛ تا سال 2026 در ماه 3 ماه GitHub ستاره های 达 247k؛本地 ReAct-loop عوامل؛Moltbook  به عنوان شبکه اجتماعی تنها توسط نماینده، حدود 2.3M حساب های عامل در روزهای آینده وجود دارد,2026-03-10 被 Meta 收购) نشان داد که در مقیاس جمعیت 下会发生什么: نوظهور فعالیت اقتصادی 风险 冲刺 风险 州级监管(中国于 2026 در ماه 3月限制政府计算机使用 OpenClaw)**Framework landscape April 2026:**LangGraph و CrewAI  تولید پیشرو؛AG2 است که جامعه ادامه دارد AutoGen؛Microsoft AutoGen  وارد حالت نگهداری شود(并入 Microsoft Agent Framework,2026 سال 2 ماه RC);OpenAI Agents SDK است که تولید Swarm جانشین؛Google ADK(2025 سال 4 ماه) است A2A- بومی ورود.

**Type:** 学习（capstone）
**Languages:** —, Python, TypeScript
**Prerequisites:** Phase 16 全部内容（Lessons 01-24）
**Time:** 约 90 分钟

## 问题

مهندسی چند عامل هنوز یک رشته ی سبک است. تعداد مرجع تولید زیاد نیست و هر مورد بخشی از این زمینه را پوشش می دهد. به طور جداگانه مطالعه آنها مفید است. آنها را به عنوان یک مجموعه برای مقایسه و مقایسه مفیدتر قرار دهید. در این دوره سه مورد مورد موردی از سال 2026 را مطالعه کنید.

## 概念

### سیستم تحقیقات انسان شناسی

کارکن نظارت کننده تولید 案例──Claude Opus 4 负责规划与综合;Claude Sonnet 4 زیرنویس و بررسی٬已发布的工程文章:https://www.anthropic.com/engineering/multi-agent-research-system。

关键实测结果:

- در بررسی های تحقیق داخلی                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         **+90.2%**
- **BrowseComp variance 的 80%**فقط از طرف**token usage**توضیح، یعنی پیروزی چند عامل به طور عمده از هر زیرنویس به یک پنجره زمینه جدید دست یافت.
- نسبت به یک عامل،**每个 query 使用 15x tokens**
- چون عوامل طولانی مدت و دولت دار هستند، نیاز دارند**Rainbow deployment**

تجربه طراحی ثابت شده:

1. **根据 query complexity 缩放 effort。**简单 → 1 个代理,3-10 次 ابزار تماس هایی──中等 → 3 个代理──复杂研究 → 10+ زیرنویسها──
2. **先广后深。**زیرنویس  انجام تحقیقات گسترده؛ رهبری  جامع؛ پیگیری زیرنویس  انجام مطالعات عمیق و هدفمند
3. **Rainbow deploys。**نسخه هاي قدیمی رو نگه دار تا وقتي که اونا فعال بشن
4. **Verification 不是可选项。**مشاهده نشان می دهد که اگر نقش های آشکار تایید کننده وجود نداشته باشد، سیستم ها توهم می گیرند.

این یک نمونه ی مرجع در مقیاس تولید است.

### MetaGPT / ChatDev

تولید SOP-رول-شکستن 案例──涵盖 arXiv:2308.00352(MetaGPT) و arXiv:2307.07924(ChatDev)。

MetaGPT خواهد کرد نرم افزار مهندسی SOPs 编码为角色提示:پروخت مدیر、ارشیکت、پروژه مدیر、انجنیر、QA Engineer。`Code = SOP(Team)`◊ هر نقش دارای یک سری کوچک و تخصصی است؛ نقش های بین دست دادن ها 传递 ساختار یافته آثار هنری ◊ PRD doc、 معماری doc、 کد) ◊

ChatDev's شراکت ها اینان:**communicative dehallucination**◊ عوامل در پاسخ به درخواست های خاص، به عنوان مثال، یک عامل طراح در طراحی UI ◊ برنامه نویس پیش پرسیدن  توقع استفاده از زبان، به جای حدس زدن.

مک نت ((ارکسف:2406.07155)) خواهد شد چت دیو 通过 **DAGs 扩展到 >1000 agents** هر گره DAG یک تخصص نقش است؛ کنار ها 编码 handoff قراردادها٬٬ به همین دلیل قادر به گسترش است، زیرا روٹنگ آشکارا و قابل جدا کردن محاسبه شده٬٬٬

 طراحی تجربه:

1. **Structure 比 size 更重要。**يه گروه 5 نقش پي سي پي پي پيچيده از يک گروه غير ساختاري 50 عامل پيروز شده
2. **Handoff contracts 要写下来。**نقش ها 之间传递的 آثار هنری 遵循 schema。
3. **Communicative dehallucination**یک مدل کم هزینه است.
4. **DAGs 比 chat 更能扩展。**وقتی جریان می شه، می تونیم اونو کد گذاری کنیم

این یک نمونه ی مرجع از تخصص نقش است (فاز 16 · 08) و توپولوژی ساختاری (فاز 16 · 15)

### اکوسیستم OpenClaw / Moltbook

تولید در مقیاس جمعیت 案例──时间线:

- **Nov 2025:**Clawdbot ((پتر استاینبرگر)
- **Jan 2026:**یک هفته内两次更名 由于商标投诉,于 1 月 27 日由 Clawdbot 更名为 Moltbot,三天后又由 Moltbot 更名为 OpenClaw)
- **Feb 2026:**Moltbook  بر اساس یک مجموعه ابتدایی  به عنوان شبکه اجتماعی تنها توسط یک عامل منتشر شد؛ در عرض چند روز حدود 2.3 میلیون حساب توسط یک عامل وجود دارد.
- **Mar 2026 (2026-03-10):**Meta 收购 Moltbook。
- **Mar 2026:**چین محدود حکومت کامپیوتر استفاده از OpenClaw
- **Mar 2026:**OpenClaw  بیش از 247 هزار ستاره GitHub

این نشان می دهد وقتی میلیون ها عامل را به زیربنای مشترک می گذارید، چند عامل می توانند چه چیزی باشند:

- **Emergent economic activity。**نمایندگان از پرداخت های نماد استفاده می کنند 相互买卖与提供服务――
- **Population scale 下的 prompt-injection 风险。**یک پروفایل عامل ویروسی در میان پیام های بد نیت، در عرض چند ساعت به هزاران تعامل عامل به عامل گسترش می یابد.
- **State-level regulatory response。**چند هفته بعد، قانون به اين اکوسیستم رسيد

این نمونه از تجربه طراحی بخشی از فنی است، بخشی از دولتی:

1. **Population scale 的 multi-agent 是一种新 regime。**بهترین شیوه های سیستم فردی (تصدیق، شفافیت نقش) هنوز هم قابل استفاده است، اما کافی نیست.
2. **Prompt injection 是新的 XSS。**默认将代理 پروفایل ها و پیام های بین آژانس ها 视为未信入──
3. **Regulation 比 design cycles 更快。**提前规划──
4. **Open-source + viral scale 会产生复合效应。**در حدود 4 ماه به 247 هزار ستاره رسید غیر معمول نیست؛ باید برای انتشار-فجر-حمله طراحی شود

参见 [OpenClaw Wikipedia](https://en.wikipedia.org/wiki/OpenClaw)همچنین گزارش های CNBC / Palo Alto Networks درباره ی اکوسیستم 细节――技术基础方面,Clawdbot / OpenClaw repos  نمایشگر حلقه ReAct محلی; پست های عمومی Moltbook  نمایشگر معماری گرافیک اجتماعی بالا آن٬

### منظره چارچوب 2026 年 4 月

| Framework | Status | Best for | Notes |
|---|---|---|---|
| **LangGraph** (LangChain) | Production leader | structured graph + checkpointing + human-in-the-loop | production 推荐默认选择 |
| **CrewAI** | Production leader | role-based crews with Sequential/Hierarchical processes | 擅长 role decomposition |
| **AG2** | Community maintained | GroupChat + speaker selection | AutoGen v0.2 延续版本 |
| **Microsoft AutoGen** | Maintenance mode (Feb 2026) | — | 并入 Microsoft Agent Framework RC |
| **Microsoft Agent Framework** | RC (Feb 2026) | orchestration patterns + enterprise integration | 新 entrant；值得关注 |
| **OpenAI Agents SDK** | Production | Swarm successor | tool-return handoff pattern |
| **Google ADK** | Production (April 2025) | A2A-native | Google Cloud integration |
| **Anthropic Claude Agent SDK** | Production | single-agent + Research extension | 参见 Research system 文章 |

حالا هر چارچوبي که اينجا هست**MCP**حمایت بیشتر ارائه می شود**A2A**❖ مطابقت پروتکل دیگر یک عامل تفاوت نیست.

### مدل مشترک در سه مورد

1. **Orchestrator + workers**(منظور ظاهری انسان شناسی MetaGPT 中作为منظور PM OpenClaw  عوامل فردی + اثرات شبکه)
2. **结构化 handoff contracts**(وصف وظایف زیربنایی انسان ها MetaGPT PRD/آرشیکتوری دوکس٬آنتیفاکت های OpenClaw A2A)
3. **Verification as first-class role**(تثبیت کننده آنترپک ٬ مهندسین QA MetaGPT ٬ تایید کنندگان شبکه OpenClaw) ٬
4. **Scaling 是 topology + substrate，而不只是更多 agents**(توسعه های قوس قزح ٬DAG های MacNet٬ زیربنایی در مقیاس جمعیت)
5. **Cost 是实质性因素并且需要披露**(توکین های 15x ✓ بودجه در هر نقش در MetaGPT ✓ قیمت گذاری در هر تعامل در Moltbook)
6. **Security posture 是显式的**(Anthropic's sandboxing、MetaGPT's role restrictions、OpenClaw به عنوان سطح حمله شناخته شده به طور فوری تزریق خواهد شد)

### برای پروژه بعدی شما نمونه ی موردی را انتخاب کنید

- **Production research / knowledge task → Anthropic Research。**فرقه هاي فرش متن جديد
- **工程 / 工具链工作流 → MetaGPT / ChatDev。**角色 + SOPs + 交接契约。
- **Network-effect social product → OpenClaw / Moltbook。**زیربنایی + اقتصاد نوظهور
- **Classic enterprise automation → CrewAI 或 LangGraph**(مرد تولید، زمان اجرا ثابت)

### 2026 پیشرفته ترین 总结

تا سال 2026 سال 4 ماه، این حوزه در وضعیت زیر است:

- **Frameworks 正在趋同。**پشتیبانی MCP + A2A 已是基础门── Handoff سیمانیک 剩下设计选择──
- **Evaluation 正在变硬。**SWE-bench Pro、MARBLE、STRATUS معیار کاهش آلودگی٬Pro 是现实检查的当前抗污染٬
- **Production failure rates 已可测量**(Cemri 2025 MAST;真实 MAS上为41-86.7%) 
- **Cost 是核心工程约束。**هزینه های نمادین هر وظیفه، هزینه های تعامل هر کاری، هزینه های گسترده ای برای پیاده سازی فلک کمان.
- **Regulation 是近期输入，不是背景关注点。**اقدامات حوزه های قضایی سریع تر از چرخه های تک بار نشریات است.


```figure
a5-orchestrator-scale
```

## استفاده کن

`outputs/skill-case-study-mapper.md`یک مهارت است، آن را به یک طرح سیستم چند عامل پیشنهاد می کند، و آن را به نزدیک ترین مطالعه موردی نشان می دهد، در عین حال نشان می دهد که مطالعه موردی تصمیمات طراحی تایید شده است.

## تحویلش بده

قوانین ورود تولید چند عامل سال 2026:

- **从 case study 出发，而不是从零开始。**در تحقیقات انسان شناسی / MetaGPT / OpenClaw در انتخاب نزدیک ترین یکی در حال اجرا باشد.
- **采用 MCP + A2A。**قابلیت حمل و نقل از چارچوب ها بسیار ارزشمند است؛ پشتیبانی از پروتکل رایگان است.
- **用 SWE-bench Pro 或你的内部 Pro-equivalent 进行衡量。**تایید شده 已被污染──
- **支付 verification tax。**یک تأیید کننده مستقل حدود 20-30٪ از بودجه توکن را مصرف می کند و دقت اندازه گیری را تغییر می دهد.
- **对 long-running agents 使用 Rainbow deploy。**预期多小时代理运行 会成为常态――
- **阅读 WMAC 2026 和 MAST follow-ups。**این رشته به سرعت در حال توسعه است.

## تمرین

1. 端到端阅读 Anthropic Research system 文章。找出三个设计决策: اگر با استفاده از مدل کوچکتر (((مثلا هیکو 4) جایگزین Opus 4 شود، این تصمیمات تغییر می کنند。
2. 阅读 MetaGPT بخش 3-4 ((arXiv:2308.00352) ――把你自己领域中的一个SOP(不是软件)编码为角色提示――这个SOP 暗示了多少角色?
3. 阅读 ChatDev(arXiv:2307.07924)。识别 沟通性幻觉的机制──将其实现到你已经有一个多代理系统中──
4. 阅读OpenClaw 和 Moltbook。 انتخاب یک در مقیاس جمعیت زیر ظاهر شود٬ اما در حالت شکست مشخصی در سیستم 5 عامل ظاهر نخواهد شد٬ شما چگونه آن را مهندسی می کنید؟
5. 选择您目前的多代理项目──三例研究中哪个是最接近的参考?

## 关键术语

| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Anthropic Research | “supervisor reference” | Claude Opus 4 + Sonnet 4 subagents；15x tokens；相较 single-agent +90.2%。 |
| MetaGPT | “SOP as prompts” | 面向 software engineering 的 role decomposition；`Code = SOP(Team)`。 |
| ChatDev | “Agents as roles” | Designer / programmer / reviewer / tester；communicative dehallucination。 |
| MacNet | “Scale ChatDev via DAG” | arXiv:2406.07155；通过显式 DAG routing 实现 1000+ agents。 |
| OpenClaw | “Local ReAct-loop agents” | Steinberger 的项目；到 2026 年 3 月达 247k stars。 |
| Moltbook | “Agent-only social network” | 2.3M agent accounts；2026 年 3 月被 Meta 收购。 |
| Rainbow deploy | “Multiple versions concurrent” | 为 in-flight long-running agents 保持旧 runtime versions 存活。 |
| Communicative dehallucination | “Ask before answering” | Agents 向 peers 请求具体信息，而不是猜测。 |
| WMAC 2026 | “The AAAI workshop” | 2026 年 4 月 multi-agent coordination 社区焦点。 |

## 延伸阅读

- [Anthropic — How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) مرجع تولید کارکن نظارت
- [MetaGPT — Meta Programming for Multi-Agent Collaborative Framework](https://arxiv.org/abs/2308.00352) تجزیه نقش SOP
- [ChatDev — Communicative Agents for Software Development](https://arxiv.org/abs/2307.07924) تخفیف خیره کننده ی ارتباطی
- [MacNet — scaling role-based agents to 1000+](https://arxiv.org/abs/2406.07155) 基于 DAG مقیاس
- [OpenClaw on Wikipedia](https://en.wikipedia.org/wiki/OpenClaw) بررسی کلی از اکوسیستم ها
- [WMAC 2026](https://multiagents.org/2026/) کارگاه برنامه پل 2026 AAAI در مورد هماهنگی چند عامل
- [LangGraph docs](https://docs.langchain.com/oss/python/langgraph/workflows-agents) رهبر تولید
- [CrewAI docs](https://docs.crewai.com/en/introduction) چارچوبی مبتنی بر نقش
