# چارچوب عامل 取舍  LangGraph vs CrewAI vs AutoGen vs Agno

> هر چارچوبی در فروش با یک دیمو است، همچنین در فروش با یک اشکال است، همچنین در یک اشکال است، سیستم عامل های دولتی و لایه های سازمانی با یکدیگر مبارزه می کنند.

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 11 · 09 (Function Calling), Phase 11 · 16 (LangGraph)
**Time:** ~45 minutes

## 问题

شما یک وظیفه دارید، نیاز به یک تماس LLM دارد. شاید این یک جریان کار تحقیقاتی باشد. شاید این یک خط تولید و بررسی کد باشد. شاید این یک خط تولید و بررسی کد باشد. شاید این یک دستیار چند دور باشد. می توان از آن ها یک رای می طلبد.

سه روز بعد، شما متوجه می شوید که انتزاع این چارچوب شروع به خربل شدن است. عملاتی به شما نقش می دهد، اما وقتی یک محقق نیاز به یک طرح ساختاری دارد که به نویسنده ارائه دهد، آن را با شما مقایسه می کند. AutoGen به شما یک چت بین عوامل می دهد، اما هیچ حالت مشابهی ندارد. بنابراین نقطه بازرسی شما فقط یک تلخ از دفترچه مکالمه است.

修复方式 بهترین چارچوب را انتخاب نمی کند. بلکه انتزاع اصلی چارچوب را با شکل مسئله شما مطابقت می دهد.

## 概念

![Agent framework 矩阵：核心抽象 vs 问题形状](../assets/framework-matrix.svg)

چهار چارچوبی بر روی چشم انداز سال 2026 تمرکز دارد.

| Framework | 核心抽象 | 最适合 | 最不适合 |
|-----------|----------|--------|----------|
| **LangGraph** | `StateGraph` — typed state、nodes、conditional edges、checkpointer。 | 有显式 state 和 human-in-the-loop interrupts 的 workflows；需要 time-travel debugging 的 production agents。 | 拓扑未知、由 role 驱动的松散 brainstorming。 |
| **CrewAI** | `Crew` — roles（goal、backstory）、tasks、process（sequential 或 hierarchical）。 | 有短线性/层级 plan 的 role-playing 或 persona-driven workflows。 | 超出 crew turn history 的任何 stateful 场景；复杂 branching。 |
| **AutoGen** | `ConversableAgent` pair — 两个或更多 agents 轮流说话，直到满足 exit condition。 | Multi-agent *dialogue*（teacher-student、proposer-critic、actor-reviewer），其中思考从 chat 中涌现。 | 有已知 DAG 的 deterministic workflows；任何需要跨重启 durable state 的场景。 |
| **Agno** | `Agent` — 单个 LLM + tools + memory，可组合成 teams。 | 快速构建 single agents 和 lightweight teams；强 Multimodality 和内置 storage drivers。 | 带 custom reducers 的深度、显式分支 graphs。 |

### 抽象到底是什么意思

خلاصه اصلی یک چارچوب، چیزی است که شما در صفحه سفید در هنگام صحبت از معماری نقاشی می کنید.

- **LangGraph**→ شما یک نمودار را نقاشی می کنید. نودها مرحله ای هستند، حاشیه ها انتقال هستند، هر نقطه ای از اجزای حالت، هر چیزی را تایپ می کنند.
- **CrewAI**شما یک نمودار سازمان را نقاشی می کنید. هر نقش دارای توضیحات شغلی است. مدیر، وظایف روحی است.
- **AutoGen**شما یک Slack DM را نقاشی می کنید. دو عامل به یکدیگر پیام می فرستند. اگر نیاز به مدیر دارید، مدل ذهنی شما چت است.
- **Agno**→ شما یک جعبه جداگانه را نقاشی می کنید، کنارش ابزارها دار است.

### دولت 问题

دولت جایی است که اکثر چارچوب ها در تولید سقوط می کنند.

- **LangGraph.**حالت تایپ شده`TypedDict`یا مدل پیدانتیک) 、در هر زمینه کاهش دهنده、 یک نقطه چک مشابه ((SQLite/Postgres/Redis) ✿)
- **CrewAI.**دولت`context`فیلدی 以字符串形式 در میان وظایف 流动, یا از طریق `output_pydantic`结构化传递──开箱没有耐用的每个机组商店; اگر机组人员 必须在重启后生存,你需要自己接上──
- **AutoGen.**حالت هم تاریخچه چت و هر چیزی که توسط کاربر تعریف شده است`context`❖ نقل متن مکالمه می تواند دوام داشته باشد. حالت هر گونه جریان کار نمی تواند دوام داشته باشد، مگر اینکه شما آداپتورهای نوشتن را داشته باشید.
- **Agno.**درایورهای ذخیره سازی 内置 ((SQLite、Postgres、Mongo、Redis、DynamoDB) ، از طریق `storage=`تا`Agent`上  جلسات مکالمه و خاطرات کاربر 会自动持久化──.

### شاخه بندی 问题

هر مامور فوق العاده اي که داره شاخه مياره مهمه که چه کسي برگرده

- **LangGraph** توسط شما تصمیم گرفته شده، از طریق حواشی مشروط٬ روتینگ هم با نام شاخه های Python عمل٬ شاخه ها هم با یک چیز مشابه در نمودار مرتب شده٬ چک پوائنتر 会记录采取哪条 شاخه٬
- **CrewAI** حالت سلسله مراتبی توسط مدیر تصمیم گیری می کند؛ حالت دنباله دار توسط شما در زمان ساخت تصمیم گیری می کند.
- **AutoGen** نمایندگان 通过 چت تصمیم گیری میکنند٬٬ شاخه بندی از  下一个发言者中涌现──`GroupChatManager`选择 next speaker; شما می توانید دست نوشته `speaker_selection_method`اما به طور متذکر توسط LLM                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     
- **Agno** نماینده 通过下一步调用哪个工具来决定──团队有协调员/路由器/合作者模式;超出这些分支是开发者的责任──

### مشاهده بودن 问题

- **LangGraph** از طریق LangSmith یا هر صادر کننده OTel استفاده کنید OpenTelemetry. هر انتقال گره ها هم زمان ردیابی می باشد. نقاط چک هم زمان ردیابی قابل بازیابی است.
- **CrewAI** از سال 2025 آغاز یک等 حمایت از OpenTelemetry;集成 Langfuse、Phoenix、Opik、AgentOps。
- **AutoGen** 通过 `autogen-core`集成 OpenTelemetry;AgentOps 和 Opik دارای اتصالها هستند.
- **Agno** 内置 `monitoring=True`پرچم 加 صادرکنندگان OpenTelemetry؛

### هزینه و تاخیر

چهار چارچوب می توانند هزینه های اضافی را برای هر تماس افزایش دهند.`GroupChatManager`همینطوره. فقط تو میگی`llm.invoke`‫توکین های محلی گل٬٬ مسیر واحد عامل اَگنو 很薄──

وقتی هزینه هر بار راه اندازی مهم است، اولویت انتخاب رویت صریح است`speaker_selection_method`), نه مسیر انتخاب شده توسط LLM

### قابلیت همکاری

- **LangGraph** **LangChain**ابزارها٬ بازیافت کنندگان٬ LLMs٬ یک نوع آداپتور MCP٬ ابزارها  به عنوان سرورهای MCP 导入)٬
- **CrewAI** ابزارها 继承自 `BaseTool`ابزار های لانگ چین٬ ابزار های لامایندکس و ابزار MCP می توانند به طور کامل در دسترس باشند.`allow_delegation=True`...فرد از خدمه به خدمه
- **AutoGen**→ `FunctionTool`包装任何Python قابل تماس; có MCP آداپتور.
- **Agno**→ `@tool`دکوراتور یا زیرکلاس BaseTool;آداپتور MCP;آداپتور ها می توانند در میان عوامل و تیم ها اشتراک گذاری شوند.

##  مهارت

> شما می توانید با یک جمله توضیح دهید که چرا یک چارچوب مناسب برای یک عامل است.

构建前 چک لیست:

1. **画出形状。**این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این نمودار است؟ آیا این است؟ آیا این است؟
2. **决定谁来 branching。**شاخه سازی تصمیم گرفته توسط توسعه دهنده → LangGraph──مدیر-عامل تصمیم گرفته شده → CrewAI سلسله مراتبی──چات-ظهور شده → AutoGen──تاول-دعوت تصمیم گرفته → Agno──
3. **检查 state budget。**آیا نیاز به ادامه از نقطه چک دارید؟ سفر زمان؟ انسان در وسط اجرا قطع می کند؟ اگر بله، LangGraph یک انتخاب متذکر است؛ جلسات کنونی  پوشش وضعیت محدوده مکالمه
4. **检查 cost budget。**مسیر انتخاب شده توسط LLM هر دوره از توکن های اضافی می باشد. اگر یک نماینده هر روز هزاران بار کار کند، اولویت انتخاب رویت صریح است.
5. **为 framework overhead 做预算。**هر چارچوبی وابسته به دیگری است. اگر وظیفه فقط دو بار LLM تماس و یک ابزار باشد، نوشتن 30 خط ساده پایتون؛ بدون هیچ چارچوبی از هیچ چارچوبی ارزان تر است.

در این حالت، شما می توانید نمودار، نمودار، چت یا جعبه ای را نقاشی کنید، قبل از اینکه از چارچوبی که می توانید استفاده کنید، رد کنید. همچنین از انتخاب یک چارچوبی که شما را به دنبال نیازهای واقعی و مدل دولت خود در مقابل چارچوبی که می توانید انتخاب کنید، رد کنید.

## تصمیم گیری

| 问题形状 | 首选 framework | 原因 |
|----------|----------------|------|
| 带 typed state、human approvals、long-running 的 Workflow DAG | LangGraph | 一等 state、checkpointer、interrupts、time-travel。 |
| 有明确 roles 的 research / writing pipeline | CrewAI (sequential) 或 LangGraph subgraphs | 在 CrewAI 中表达 role-per-task 很便宜；当 branching 变复杂时用 LangGraph 扩展。 |
| Proposer-critic 或 teacher-student dialogue | AutoGen | Two-agent chat 是它的原生形状。 |
| 带 tools、sessions、memory 的 single agent | Agno | 设置最薄，内置 storage 和 memory。 |
| 带 reducers 的数千个 parallel fanouts | LangGraph + `Send` | 唯一拥有一等 parallel-dispatch API 的选择。 |
| 快速 prototype，不承诺 framework | Plain Python + provider SDK | 没有 framework 是最快的 framework。 |


```figure
l5-framework-fit
```

## تمرین

1. **Easy.**取同一个任务  research مرکز Anthropic, write a 200 word brief, cite sources  分别使用 LangGraph(四个节点:计划、搜索、写、引用) 和 CrewAI(三个角色:研究员、作家、编辑)实现──报告每次运行代币成本 和代码行数──
2. **Medium.**استفاده از AutoGen ((مطالعین))`GroupChat`加入) و Agno(带 `search_tools`و`write_tools`(a) هزینه هر بار اجرا، (b) ظرفیت ادامه پس از سقوط، (c) توانایی نوشتن مرحله پیش وارد پذیرش انسانی، برای چهار مرحله انجام
3. **Hard.** ساختن یک اسکریپت درخت تصمیم گیری `pick_framework.py`, قبول یک سوال کوتاه توضیح دادن`{has_typed_state, has_roles, has_dialogue, has_parallel_fanout, needs_resume}`),并返回推和一句话 توجیه―― با استفاده از شش مورد طراحی خود را 验证它――

## 关键术语

| Term | 人们怎么说 | 它实际是什么意思 |
|------|------------|------------------|
| Orchestration | “agents 如何协调” | 决定下一个运行哪个 node/role/agent 的 layer。 |
| Durable state | “重启后 resume” | 附着到 checkpoint 或 session store 上、能在 process death 后存活的 state。 |
| LLM-selected routing | “让 model 决定” | planner LLM 每轮选择下一步；灵活，但每次决策都要花 tokens。 |
| Explicit routing | “Developer 决定” | Python function 或 static edge 选择下一步；便宜且可审计。 |
| Crew | “一个 CrewAI team” | roles + tasks + process（sequential 或 hierarchical）绑定成一个 runnable。 |
| GroupChat | “AutoGen 的 multi-agent chat” | N 个 agents 之间由 speaker selector 管理的 conversation。 |
| Team (Agno) | “Multi-agent Agno” | 对一组 agents 使用 route / coordinate / collaborate mode。 |
| StateGraph | “LangGraph 的 graph” | typed-state、node、conditional-edge、checkpointer abstraction。 |

## 延伸阅读

- [LangGraph documentation](https://langchain-ai.github.io/langgraph/) StateGraph、چیک پوائنتر٬قطعات٬سفر در زمان٬
- [CrewAI documentation](https://docs.crewai.com/) خدمه ها٬ جریان ها٬ ماموران٬ وظایف٬ فرآیندهای٬
- [AutoGen documentation](https://microsoft.github.io/autogen/) گفتگوی قابل انجامAgent、گروپ چت、تيمها٬ ابزارها。
- [Agno documentation](https://docs.agno.com/) عامل٬ تیم٬ جریان کار٬ ذخیره سازی٬ حافظه٬
- [Anthropic — Building effective agents (Dec 2024)](https://www.anthropic.com/research/building-effective-agents) با چارچوب 无关的图案库(سرعت زنجیره سازی、روتینگ、موازگیری、کارگران ارکیستراتور٬ ارزیابی کننده- بهینه سازی)
- [Yao et al., "ReAct: Synergizing Reasoning and Acting" (ICLR 2023)](https://arxiv.org/abs/2210.03629)هر چارچوبي که ازش مياد بسته مي شه
- [Wu et al., "AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation" (2023)](https://arxiv.org/abs/2308.08155) کاغذ طراحی آتوژن
- [Park et al., "Generative Agents: Interactive Simulacra of Human Behavior" (UIST 2023)](https://arxiv.org/abs/2304.03442) CrewAI 风格 شخصیت های سکه 建立 روی آن نقش بازی پایه است。
- مرحله 11 · 16 (LangGraph)  本课用来基准的框架──
- مرحله 11 · 19 (تأمل)  یک توان干净映射到LangGraph、但映射到CrewAI会很扭的模式──
- مرحله 11 · 22 (ببیننده بودن تولید)  如何仪器 你选择的任何框架──
