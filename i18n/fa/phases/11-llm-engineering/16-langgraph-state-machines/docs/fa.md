# ماشین های دولتی LangGraph  Agent

> دست نوشته ی ReAct یک حلقه است`while True`◊ با استفاده از LangGraph 写的 ReAct loop یک نمودار است، شما می توانید به آن نقطه کنترل ٬ قطع ٬ شاخه، و زمان سفر انجام دهید٬٬ عامل خود را تغییر نمی دهد، تغییر است که در آن بسته در خارج از آن استفاده می شود٬٬

**Type:** Build
**Languages:** Python
**前置要求:**مرحله 11 · 09 (دعوت به عملکرد) ، مرحله 11 · 14 (پروتوکول زمینه مدل)
**Time:** ~75 minutes

## 问题

شما یک عامل تماس عملکردی را منتشر می کنید. پیش از آن سه چرخه کار عادی انجام می شود، سپس یک مشکل وجود دارد: مدل 尝试调调用 یک ابزار بازگشت 500، کاربر در میان ماموریت تغییر نظر می کند، یا عامل بدون تایید انسانی تصمیم می گیرد برای بازگشت سفارش خود را.`while True:`لوپ بدون هوک. شما نمی توانید آن را متوقف کنید، نمی توانید برگردید، نمی توانید از آن جدا شوید. اگر مدل زمانی ابزار دیگری را انتخاب کرد، چگونه می شود؟

هنگامی که شما این نکته را ببینید، مرحله بعدی بسیار واضح است. عامل در حال حاضر یک دستگاه دولت است: سیستم فوری加 پیام تاریخچه،加 منتظر تماس ابزار،再加 بعدی عمل.

LangGraph هم چنین کتابخانه ای برای این نوع تجمعی ارائه می دهد. این یک چارچوب عامل در مفهوم LangChain نیست.

## 概念

![LangGraph StateGraph: nodes, edges, and the checkpointer](../assets/langgraph-stategraph.svg)

یک`StateGraph`سه تا چيز هست

1. **State.**یک دیکت تایپ شده ([[Dict تایپ شده]] یا مدل پایدانتک) ، در نمودار در جریان می باشد. هر گره ای حالت کامل را دریافت می کند و به یک بروزرسانی جزئی باز می گردد.`operator.add`,默认则覆盖
2. **Nodes.**عملکردهای پایتون`state -> partial_state` هر گره یک مرحله جدا شدن است: دعوت به مدل  راه اندازی ابزار جمع🏼
3. **Edges.**گره ها  بین انتقالها。 حواشی جامد 指向固定位置。 حواشی مشروط 接收一个路由器函数 `state -> next_node_name`، اجازه دهید نمودار می تواند بر اساس مدل محصول تقسیم شود

شما این نمودار را مرتب می کنید. شما با یک حالت اولیه و`thread_id`هر مرحله اجرا به طور دائم به صورت يک`(thread_id, checkpoint_id)`براي نقطه ي بازرسي مهم

### چهار نوع فوق قدرت

**Checkpointing.**هر زمان انتقال گره ها می شود حالت جدید را به دست آورد.`thread_id`دوباره استفاده از نمودار 即可恢复. نمودار از موقعیتی که متوقف شده است ادامه دارد.

**Interrupts.**استفاده کن`interrupt_before=["human_review"]`标记一个节点,执行 会在该节点 运行前停止――状态 会被持久化――你的API向用户 返回等待批准──之后对同一个 `thread_id`发起带有 `Command(resume=...)`در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر در حال حاضر`interrupt()`接口,并将内存检查点保存器命名为 `InMemorySaver`;下文使用的 `MemorySaver`هم يه جورايي از اسم هاي قديمي هست

**Streaming.** `graph.stream(state, mode="updates")`در دلتاس ايالت ها اتفاق مي افتد`mode="messages"`会stream مدل گره ها 内部 LLM توکن ها`mode="values"`به صورت کامل عکس می دهد. شما می توانید انتخاب کنید که کدام یک را در UI نشان دهید.

**Time-travel.** `graph.get_state_history(thread_id)`返回 کامل چک پوند log──把任意之前的 `checkpoint_id`به من بگو`graph.invoke`,你就能从那个点叉──它很适合调试如果模型当时选择工具B 会怎样?),也适合回归测试,用于重播生产痕迹──

### کاهش دهنده ها فقط تمرکز دارند

هر میدان ایالتی یک مخفف دارد. بیشتر موارد:`operator.add`، پیام های جدید می شوند اضافه شده، نه جایگزین. کنار های موازی می شوند از طریق کاهش دهنده ترکیب می شوند.`messages`و تو فراموش کردي`Annotated[list, add_messages]`، دومین جلسه خاموش می شود، شما نصف چرخه محتوا را از دست می دهید.

### نمودار چهار گره ReAct

یک عامل تولید ReAct توسط چهار گره و دو لبه تشکیل شده است:

1. `agent` 用当前 پیام تاریخچه 调用 LLM。 برگردان پیام دستیار ((其中可能包含 tool_calls) 』
2. `tools` 执行最后一条 دستیار پیام 中所有 tool_calls,并把 tool results 作为 tool messages添加进去──
3. از`agent`یک خط مشروط: اگر آخرین پیام یک تماس با ابزار باشد، مسیر به`tools`،否则到`END`
4. از`tools`برگرد`agent`                                                                                                                                                                                                                                                              

همینطور است. شما با استفاده از حدود 40 行代码،就能获得完整 ReAct loop (فکر → عمل → مشاهده → فکر → ...) ، در عین حال دارای چکپوائنٹنگ、قطعات و پخش است.

### StateGraph vs ارسال (فانوات)

`Send(node_name, state)`允许一个节点发送并行子图―― مثال: آژانس تصمیم می گیرد در عین حال جستجو 三个检索器――每个 `Send`این روش در صورت عدم استفاده از ابتدایی های رشته ای برای نشان دادن الگوی کارساز-کارگر است.

### زیرنویس

یک نمودار مرتب می تواند به عنوان نمودار دیگر در میان گره ها باشد. نمودار بیرونی یک گره ی واحد است. نمودار داخلی دارای حالت و نقاط کنترل خود است. این همان راهی است که تیم برای ساخت عوامل کارگزار نظارت می کند. نمودار نظارت کننده مسیر هدف کاربر را به یک زیرگراف کارگزار دامنه می رساند.


```figure
l5-state-graph-ledger
```

## ساختش

### 步骤 1: حالت و گره ها

```python
from typing import Annotated, TypedDict
from langchain_core.messages import AnyMessage, HumanMessage, AIMessage
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode
from langgraph.checkpoint.memory import MemorySaver

class State(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]

def agent_node(state: State) -> dict:
    response = llm.invoke(state["messages"])
    return {"messages": [response]}

def should_continue(state: State) -> str:
    last = state["messages"][-1]
    return "tools" if getattr(last, "tool_calls", None) else END

tool_node = ToolNode(tools=[search_web, read_file])

graph = StateGraph(State)
graph.add_node("agent", agent_node)
graph.add_node("tools", tool_node)
graph.set_entry_point("agent")
graph.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
graph.add_edge("tools", "agent")

app = graph.compile(checkpointer=MemorySaver())
```

`add_messages`این اجازه می دهد لیست پیام ها جمع شوند و نه کاهش دهنده پوشش. فراموش کنید که این رایج ترین خطا LangGraph است.

### 步骤 2: با یک رشته اجرا کنید

```python
config = {"configurable": {"thread_id": "user-42"}}
for event in app.stream(
    {"messages": [HumanMessage("find the Anthropic headquarters address")]},
    config,
    stream_mode="updates",
):
    print(event)
```

هر تازه کاری یک فرمان بود`{node_name: state_delta}` فرونتند شما می تواند این جریان ها را به UI منتقل کند، اجازه دهید کاربران ببینند agent در حال فکر کردن است... در حال استفاده از جستجو_web... دریافت نتیجه... در حال پاسخ دادن 

### مرحله 3: 添加 انسان در حلقه قطع

标记一个节点,让执行在运行之前暂停.

```python
app = graph.compile(
    checkpointer=MemorySaver(),
    interrupt_before=["tools"],  # pause before every tool call
)

state = app.invoke({"messages": [HumanMessage("delete the production database")]}, config)
# state["__interrupt__"] is set. Inspect proposed tool calls.
# If approved:
from langgraph.types import Command
app.invoke(Command(resume=True), config)
# If denied: write a rejection message and resume
app.update_state(config, {"messages": [AIMessage("Blocked by human reviewer.")]})
```

حالت٬ نقطه چک و رشته ها٬ در طول وقفه٬ دوام دارد٬ به جز زمان اجرا٬ هیچ چیز تنها در حافظه وجود ندارد٬

### مرحله 4: با استفاده از مسافرت زمان

```python
history = list(app.get_state_history(config))
for snapshot in history:
    print(snapshot.values["messages"][-1].content[:80], snapshot.config)

# Fork from a prior checkpoint
target = history[3].config  # three steps back
for event in app.stream(None, target, stream_mode="values"):
    pass  # replay from that point forward
```

.`None`作为输入 传入,会从给定的检查点重播;传入一个值,则会在恢复前将其作为更新添加到该检查点状态上.

### مرحله 5: جایگزینی نقطه بازرسی برای محیط تولید

```python
from langgraph.checkpoint.postgres import PostgresSaver

with PostgresSaver.from_conn_string("postgresql://...") as checkpointer:
    checkpointer.setup()
    app = graph.compile(checkpointer=checkpointer)
```

SQLite、Redis 和 Postgres هم ارائه شده است`MemorySaver`برای تستها استفاده کنید هر چیزی که نیاز به بازخورد داشته باشد باید از فروشگاه واقعی استفاده شود

##  مهارت

> شما عوامل رو براي گراف ها ساختيد، نه براي گراف ها`while True`حلقه ها

در استفاده از LangGraph  قبل از، ابتدا یک 60 ثانیه طراحی:

1. **命名 nodes。**هر تصمیم یا عمل جانبی که تاثیر می گذارد، یک گره است.
2. **声明 state。**استفاده از حداقل TypedDict،并为每个列表字段 配减机──不要把一切都塞进`messages`;把 وظایف خاص زمینه های`plan`、 یکی `budget`یه ديدار`retrieved_docs`لیست) ارتقا به سطح بالا
3. **画出 edges。**علاوه بر اینکه مرحله بعدی بستگی به محصول مدل دارد، در غیر این صورت از حالت ثابت استفاده می شود.
4. **一开始就选择 checkpointer。**تست ها استفاده می کنند`MemorySaver`, دیگر صحنه ها با Postgres / Redis / SQLite ⋅ در شرایط بدون نقطه چک ارسال نکنید ⋅ بدون نقطه چک ، بدون رزومه ، بدون وقفه ، بدون سفر زمان
5. **在 tools 运行前决定 interrupts，而不是运行后。**تاییدات باید در حاشیه گانه تاثیر جانبی قرار گیرد تا بتوانید قبل از تأثیر آن را لغو کنید؛ اعتبار باید در حاشیه بعد از تولید مدل قرار گیرد تا بتوانید با هزینه پایین تماس های بد را رد کنید.
6. **默认 stream。**استفاده`mode="updates"`, مدل گره ها  داخلی استریم سطح توکن استفاده کنید `mode="messages"`,صورهاي کامل دوران دوران`mode="values"`

拒绝发布 بدون چک پوائنتر  拒绝发布在副作用 才打断的 LangGraph  拒绝发布 `messages`field 没有使用 `add_messages`作为减轻剂的 兰格拉夫代理――

## تمرین

1. **Easy.**استفاده از ابزار محاسب و ابزار جستجو وب 实现 بالا چهار گره ReAct نمودار ٬`list(app.get_state_history(config))`حداقل برگرديم به چهار نقطه بازي
2. **Medium.**اضافه کردن یه تا`agent`之前运行的 `planner`گره،并向 حالت 写入结构化的 `plan: list[str]`✿ ✿`agent`قرار دادن برنامه ریزی برای انجام دادن`plan`در بازتاب بازتاب پس از از گم شدن ، کم کردن ، اشتباه ، آزمون باید شکست خورده باشد
3. **Hard.**构建一个监督图,使用 `Send`در سه فرعی`researcher``writer``reviewer`) میان مسیرها. هر زیرگراف دارای حالت و نقطه بازرسی خودش است.`interrupt_before=["writer"]`اجازه بده انسان بتواند اطلاعات تحقیقاتی را تایید کنه.

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| StateGraph | “LangGraph graph” | 你在 compile 前向其中添加 nodes 和 edges 的 builder object。 |
| Reducer | “field 如何 merge” | 当 node 返回某个 field 的 update 时应用的函数 `(old, new) -> merged`；默认是 overwrite，`add_messages` 会 append。 |
| Thread | “一个 conversation ID” | 一个 `thread_id` 字符串，用于限定一个 session 的所有 checkpoints。 |
| Checkpoint | “一个 paused state” | node transition 后完整 graph state 的持久化 snapshot，以 `(thread_id, checkpoint_id)` 为 key。 |
| Interrupt | “暂停等待 human” | `interrupt_before` / `interrupt_after` 会在 node boundary 停止 execution；用 `Command(resume=...)` resume。 |
| Time-travel | “从之前的 step fork” | `graph.invoke(None, config_with_old_checkpoint_id)` 会从该 checkpoint 向前 replay。 |
| Send | “Parallel subgraph dispatch” | node 可以返回的 constructor，用于 spawn N 个 target node 的 parallel executions。 |
| Subgraph | “作为 node 的 compiled graph” | 在另一个 graph 中作为 node 使用的 compiled StateGraph；保留自己的 state scope。 |

## 延伸阅读

- [LangGraph documentation](https://langchain-ai.github.io/langgraph/) StateGraph、Reducers、checkpointers 和 interrupts 权威参考──
- [LangGraph concepts: state, reducers, checkpointers](https://langchain-ai.github.io/langgraph/concepts/low_level/) مدل ذهنی استفاده از این کلاس، مستقیماً از منبع رسمی است.
- [LangGraph Persistence and Checkpoints](https://langchain-ai.github.io/langgraph/concepts/persistence/) 关于 Postgres/SQLite/Redis فروشگاه ها٬ چک پوینت نام فضا ها و ترد ID ها٬
- [LangGraph Human-in-the-loop](https://langchain-ai.github.io/langgraph/concepts/human_in_the_loop/) `interrupt_before``interrupt_after``Command(resume=...)`و الگوی حالت ویرایش
- [Yao et al., "ReAct: Synergizing Reasoning and Acting in Language Models" (ICLR 2023)](https://arxiv.org/abs/2210.03629) هر عامل LangGraph هر الگوی را تحقق بخشیده است؛ خواندن آن می تواند به درک زیربنایی از ردیابی استدلال باشد.
- [Anthropic — Building effective agents (Dec 2024)](https://www.anthropic.com/research/building-effective-agents) توضیح باید در何时 انتخاب کنید چه اشکال گرافیک است (چید、روتر、ورکستراتور-کارگران٬ ارزیابی کننده-اپتیماژر)
- مرحله 11 · 09 (دعوت به تابع)  هر نوید عامل LangGraph 复用工具-دعوت اولیه。
- مرحله 11 · 14 (پروتوکول زمینه مدل)  کشف ابزار خارجی، قابل استفاده از آداپتور MCP 接入 LangGraph `ToolNode`
- مرحله 11 · 17 (تبادلات چارچوب عامل)  何时选择 LangGraph,而不是 CrewAI、AutoGen یا Agno。
