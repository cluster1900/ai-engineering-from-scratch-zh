# مدل ابتدایی چند عامل

> هر چارچوب چند عامل منتشر شده در سال 2026  AutoGen、LangGraph、CrewAI、OpenAI Agents SDK、Microsoft Agent Framework  都是四维设计空间中的一个点──四个原始,仅此而已:agent、handoff、shared state、orchestrator──本课从零构建它们,在四个上运行一个玩具系统,然后将每个主流框架映射到同一组坐标轴上,让你能用一段话读懂任何新发布版本──

**Type:** Learn
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 (Agent Engineering), Phase 16 · 01 (Why Multi-Agent)
**Time:** ~60 minutes

## 问题
هر شش ماه یک چارچوب چند عامل جدید منتشر می شود. آتوژن سال 2023، CrewAI سال 2024، LangGraph سال 2024 و OpenAI Swarm سال 2024، Google ADK سال 4 تا 2025، Microsoft Agent Framework RC ماه 2 تا 2026 هر بیانیه مطبوعاتی خود را به عنوان یک انتزاع درست ادعا می کند.

اگر سعی کنید به طور جداگانه یاد بگیرید، شما می توانید به شدت خسته شوید. API ها به نظر متفاوت می رسند.

نه اینگونه نیست، چهار نوع ابتدایی است، یک بار می توان با یک عبارت هر چارچوب جدید را فهمید.

## 概念
### چهار تا از ابتدایی ها

1. **Agent** یک سیستم فوری اضافه یک لیست ابزارها。 بدون حالت؛ هر بار اجرا می شود از سیستم خود فوری 和当前 پیام تاریخچه 开始。
2. **Handoff**   انتقال ساختار کنترل از یک عامل به دیگر عامل ٬ می تواند به تماس ابزار عامل جدید بازگردد، یا می تواند به دنبال یک خط نمودار شرایطی باشد٬
3. **Shared state** 任何能被多个代理 读取(有时也能写入) 的数据结构──信息池、黑板、键值存储、矢量内存──
4. **Orchestrator** تصمیم گیری 下一个由谁发言的角色──选项包括:显式图表(确定性)、LLM سخنران-انتخاب کننده(soft)、上一位 سخنران的 handoff call(OpenAI Swarm),或排列上的安排器(swarm architecture)。

این است که فضای طراحی کامل است. هر چارچوب برای هر محور انتخاب شده است. بقیه فقط یک سطح زبان است.

### چگونه هر چارچوب 2026 نقشه به آن

| Framework | Agent | Handoff | Shared state | Orchestrator |
|-----------|-------|---------|--------------|--------------|
| OpenAI Swarm / Agents SDK | `Agent(instructions, tools)` | tool returns Agent | caller's problem | the LLM's next handoff call |
| AutoGen v0.4 / AG2 | `ConversableAgent` | speaker-selector on GroupChat | message pool | selector function (LLM or round-robin) |
| CrewAI | `Agent(role, goal, backstory)` | `Process.Sequential / Hierarchical` | Task outputs chained | manager LLM or static order |
| LangGraph | node function | graph edge + condition | `StateGraph` reducer | the graph, deterministic |
| Microsoft Agent Framework | agent + orchestration patterns | pattern-specific | thread / context | pattern-specific |
| Google ADK | agent + A2A card | A2A task | A2A artifacts | host decides |

سطح اختلافات به نظر می رسد بسیار بزرگ است.

### چرا این مهم است

وقتی که یه بار با یه فرمت اولیه مقایسه میکنیم، یه لیست چک کوتاه میشه

- آرکستراتور است ، آیا راه را ثابت می کند؟
- حالت مشترک است که تاریخ کامل است ((گروپ چت) ، یا پیش بینی شده است ((استات گراف کم کننده) ؟
- ماموران مي تونن به همديگه کمک کنن، يا فقط مي تونن دستشون رو بگيرن؟

این سه سوال می تواند به یک چارچوب پاسخ دهد که آیا 80٪ از سوالات خاص را پاسخ می دهد. شما دیگر به دنبال بهترین چارچوب چند عامل نیستید.

### بینش بی کشور

به جز حالت مشترک، هر اولیه 都是无状态的──Agent 是 (سرعتی، ابزار) یک تابع──Handoff یک بار یک تابع است٬Orchestrator یک برنامه نویس٬**系统中唯一有状态的东西是 shared state。**همه اشکال جالب اونجا زندگی می کنن: مسمومیت حافظه (درسی 15)

 پنهان کردن چارچوب های دولت مشترک  swarm) خواهد پرس و جو را به تماس گیرنده ارائه داد  تمرکز مدیریت چارچوب های دولت مشترک  LangGraph checkpoint  AutoGen pool) اجازه می دهد که آن را بررسی شود، اما هزینه های هماهنگی  به اجرای دولت مشترک منتقل می شود 

### آناتومی یک ابتدایی

#### مامور

```
Agent = (system_prompt, tools, model, optional_name)
```

没有记忆――没有状态――拥有相同的系统提示和工具的两个代理是可互换的――任何东西看起来像每代理状态的东西,实际上都在共享状态或在交付协议中――

#### انتقال

```
Handoff = (from_agent, to_agent, reason, payload)
```

سه نوع تحقق:

- **Function return** ابزار 返回下一个代理──这是OpenAI Swarm الگوی── عوامل در طرح های ابزار خود را حمل روٹنگ──
- **Graph edge** LangGraph。Edges 是声明式的。LLM 生成一个值;condition 选择下一个节点。
- **Speaker selection** AutoGen GroupChat──کار انتخاب کننده有时它本身也是一次LLM电话)读取池并选择下一位发言者──

#### دولت مشترک

```
SharedState = { messages: [], artifacts: {}, context: {} }
```

حداقل یک پیام 列表──通常更多: آثار ساختاری(CrewAI محصولاتی وظیفه) تایپ زمینه ((LangGraph reducers)  حافظه خارجی ((MCP、 ویکتور DB) 

دو نوع توپولوژی:**full pool**(هر مامور هر خبر رو مي دونه) و**projected**(عملاء مشاهده می کنند در نظر گرفتن دامنه نقش) ―― مجموعه های کامل 简单但扩展性差―― مجموعه های پیش بینی شده می توانند گسترش یابند، اما نیاز به طرح پیش بینی دارد――

#### آرکستراتور

```
Orchestrator = ({state, last_speaker}) -> next_agent
```

چهار طرح:

- **Static** گراف در زمان ساخت  ثابت (گراف طولانی تعیین کننده 、سیکوینسیال کروآئی)
- **LLM-selected** LLM 读取 pool 并选择下一位讲者(AutoGen、CrewAI Hierarchical)
- **Handoff-driven** 当前代理 通过调用 交付工具 来决定(Swarm) 👇
- **Queue-driven** کارگران از صف مشترک 拉取任务; هیچ آشکارا next-speaker ((ساخت های سوارم  ماتریکس) 

### چه تغییرات بین چارچوب ها

وقتی که ابتدایی ها ثابت می شوند، تصمیمات باقیمانده طراحی این است:

- **Memory strategy** چک پوائنتر فوري در مقابل دوامدار
- **Safety boundary** 谁可以批准交付 (مرگ در حال اجرا)
- **Cost accounting** به هر نماینده بودجه ی توکن
- **Observability** ردیابی دست دادن ها، برای بازی مجدد 持久化 حالت

همه اینها در ابتدایی ها قابل اجرا هستند. همه اینها ابتدایی های جدید نیستند.


```figure
a5-primitive-radar
```

## ساختش
`code/main.py`با استفاده از حدود 150 خط استدلب پایتون 实现 چهار ابتدایی  بدون LLM واقعی  هر عامل یک سیاست اسکریپت شده است، بنابراین تمرکز بر حفظ ساختار هماهنگی بالا 

این پرونده صادر شده:

- `Agent` 包含 name、system prompt、tools、policy function ‬درسی داده ها
- `Handoff` 返回新代理的功能──
- `SharedState` جمع پیام های امن در رشته ها
- `Orchestrator` 三个变体:`StaticOrchestrator``HandoffOrchestrator``LLMSelectorOrchestrator`(تسلسله شده)

demo 通過所有三种管弦器类型 运行同一个三代理管道(تحقیق → نوشتن → بررسی) ، و در نهایت چاپ پیام های جمع آوری شده。 می توانید ببینید،输出差异 تنها بستگی به *که انتخاب بعدی*;

运行它:

```
python3 code/main.py
```

预期输出:三次 оркеستراتور اجرا می کند، هر نوع الگوی یک بار.

## استفاده کن
`outputs/skill-primitive-mapper.md`یک مهارت است، آن را خواندن هر کد چند عامل پایگاه یا چارچوب سند، و بازگشت به چهار اولیه نقشه برداری.

## تحویلش بده
در حال استفاده از چارچوب جدید پیش، ابتدا برای آن نقشه برداری اولیه بنویسید. اگر نوشته نشده باشد، نشان دهید که اسناد نامکمل است، یا این چارچوب در حال توسعه است.

                                                                                                                                                                                                                                                              

## تمرین
1. با سیاست های مختلف آژانس ها`code/main.py`三次──观察 نوازنده انتخاب 如何改变哪些代理会运行──
2. 实现第四种管弦仪类型:排队驱动,其中代理 轮询 مشترک دولت 寻找工作.
3. 取 LangGraph سریع شروع (https://docs.langchain.com/oss/python/langgraph/workflows-agents), آن را به چهار ابتدایی بنویسید.
4. 阅读 OpenAI کتاب آشپزی سوار (https://developers.openai.com/cookbook/examples/orchestrating_agents.。 شناسایی سوارم 让四个原始人中哪个最有机,以及它把哪个推给调用者──
5. در این جدول پیدا کردن یک چارچوب کاملا پنهان از دولت مشترک توضیح دهید:

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Agent | “一个带 tools 的 LLM” | 一个 `(system_prompt, tools, model)` triple。无状态。 |
| Handoff | “控制权转移” | 一个结构化 call，命名下一个 agent 和可选 payload。三种实现：function return、graph edge、speaker selection。 |
| Shared state | “Memory” / “context” | multi-agent system 中唯一有状态的部分。Message pool 或 blackboard。 |
| Orchestrator | “Coordinator” | 决定下一个运行者的人或机制。Static graph、LLM selector、handoff-driven，或 queue-driven。 |
| Primitive | “Abstraction” | 每个 framework 都会参数化的四个轴之一。不是 framework feature。 |
| Message pool | “Shared chat history” | Full-history shared state。容易推理，扩展性差。 |
| Projected state | “Scoped view” | 面向特定 role 的 shared state view。可扩展，需要 schema design。 |
| Speaker selection | “下一个谁说话” | 一种 orchestrator pattern，其中一个 function（通常是 LLM）从 group 中选择下一个 agent。 |

## 延伸阅读
- [OpenAI cookbook: Orchestrating Agents — Routines and Handoffs](https://developers.openai.com/cookbook/examples/orchestrating_agents) برای ارسطو به دست آوردن بهترین توضیحات
- [AutoGen stable docs](https://microsoft.github.io/autogen/stable/) گروه چت + انتخاب سخنرانان است که توسط LLM انتخاب شده است
- [LangGraph workflows and agents](https://docs.langchain.com/oss/python/langgraph/workflows-agents) آرکیستراسیون گرافیک و حالت مشترک مبتنی بر کاهش دهنده
- [CrewAI introduction](https://docs.crewai.com/en/introduction) عوامل نقش-هدف-تاریخ پس زمینه، فرآیندهای ترتیب / سلسله مراتبی
- [AG2 (community AutoGen continuation)](https://github.com/ag2ai/ag2) مایکروسافت v0.4 را به تعمیرات منتقل می کند  بعد از تعمیرات هنوز فعال است AutoGen v0.2 
