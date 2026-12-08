# گروه چت و انتخاب سخنران

> AutoGen GroupChat و AG2 GroupChat در میان N 个代理 之间共享一场对话;一个选择器 函数(LLM、round-robin یا custom) 选择下一个发言人。 این یک الگوی جدید از مکالمه چند عامل است:این عوامل نمی دانند که خودشان در نمودار حالت tĩnh نقش دارند، آنها فقط به池 اشتراک گذاری واکنش نشان می دهند。 GroupChat در AutoGen v0.2 در AG2 فورک باقی مانده است. AutoGen v0.4 آن را به عنوان مدل بازیگر مبتنی بر رویدادها بازمی نویسد.

**类型：**学习 + 构建
**语言：**پایتون (stdlib) ، تایپ اسکریپت
**前置条件：**مرحله 16 · 04 (نموذج اولیه)
**时间：**~ 60 دقیقه

## 问题

وقتی جریان کار 已知时,静态图表(LangGraph) بسیار مفید است. مکالمه واقعی نیست静态: گاهی کوڈر می پرسد بررسی کننده، گاهی می پرسد محقق، گاهی می پرسد نویسنده.

این دقیقا کاریه که گروه آتوژن چت انجام میده

## 概念

### 形状

```
              ┌─── shared pool ────┐
              │   m1  m2  m3  ...  │
              └─────────┬──────────┘
                        │ (everyone reads all)
      ┌───────┬─────────┼─────────┬───────┐
      ▼       ▼         ▼         ▼       ▼
    Agent A  Agent B  Agent C  Agent D  Selector
                                           │
                                           ▼
                                  "next speaker = C"
```

هر مامور می تواند هر پیام را ببیند. هر دور می تواند یک انتخاب کننده را برای انتخاب سخنگوی بعدی استخدام کند.

### 三种 انتخاب کننده 风格

**Round-robin。**固定循环──确定性──按N 线性扩展,但会忽略上下文: حتی اگر موضوع بررسی قانونی باشد,کودر نیز به نوبت می رسد.

**LLM-selected。**调用 یک LLM,它读取最近的池内容并返回最合适的下一个发言人──具有上下文感知能力,但速度慢:每轮都会增加一次 LLM 调用──AutoGen的默认方式──

**Custom。**یک تابع پایتون، شامل هر منطق شما می خواهید.

### API قابل بحث

```
agent = ConversableAgent(
    name="coder",
    system_message="You write Python.",
    llm_config={...},
)
chat = GroupChat(agents=[coder, reviewer, tester], messages=[])
manager = GroupChatManager(groupchat=chat, llm_config={...})
```

`GroupChatManager`持有选择者──当一个代理──完成一轮后,经理会调用选择者,选择者 返回下一个代理──循环持续到满足终止条件──

### 终止

سه نوع معمول:

- **Max rounds。**برای تعداد بار های کل دور تنظیم کردن سخت بالا
- **"TERMINATE" token。**ماموران ميتونن پيام نگهباني رو بفرستند، مدیر وقتي که اين پيام رو پيدا ميکنه متوقف ميشه
- **Goal-reached check。**یک چک کننده وزن کم هر بار یک بار اجرا می شود و در حال صحبت کردن است

### AutoGen → AG2 分裂، و همچنین Microsoft Agent Framework 合并

در اوایل سال 2025، مایکروسافت شروع به نوشتن مجدد عمده ای در مورد مدل بازیگرهای مبتنی بر رویدادها برای AutoGen (v0.4) کرد.

در ماه فوریه سال 2026، مایکروسافت اعلام کرد که آتوژن به حالت نگهداری، مدل بازیگرهای مبتنی بر رویدادها وارد خواهد شد.**Microsoft Agent Framework**(RC 2026 سال 2 月,现在已与语义核合并) ――GroupChat 概念在两条路中都保留下来;实现细节不同──对于兼容 v0.2 的代码,AG2 是首选上游──

### چی وقت مناسب چت گروه

- **Emergent conversations。**تو نميخواي هر صدراعوي بعدي رو پيش بيني ببيني
- **角色混合任务。**کدگر پرسید محقق پرسید آرکائیو، آرکائیو دوباره پرسید کدگر
- **探索式问题解决。**تصور کنید که طوفان در ذهن شما رخ می دهد، نه اینکه در جریان باشد.

### چه وقت شکست می خورم

- **严格确定性。**انتخاب کننده LLM ممکن است متفق نباشد.
- **Sycophancy cascades。**ماموران به افراد مطمئن مطیع می شوند.
- **Context bloat。**هر عامل می خواهد هر پیام را بخواند؛ 10 دور بعد زمینه می تواند بسیار بزرگ باشد.
- **Hot speakers。**某个代理 因为选择器 偏好它的专长而主导对话――将扬声器平衡作为选择器特征 引入――

### چت گروهی در مقابل سرپرست

با هم مثل اوليه ها، تفاوت در ارزش:

- سرپرست: یک نماینده 规划,其他代理 执行;; انتخاب کننده ی 问规划师 接下来做什么;;
- چت گروهی: همه عوامل همسال هستند؛ انتخاب کننده یک عملکرد در مجموعه مشترک است.

两者都使用课 04 中的四个原始语―― 群聊默认使用 LLM-选择管弦乐和全池共享状态――


```figure
swarm-speaker
```

## ساختش

`code/main.py`استفاده از stdlib از صفر برای تحقق یک گروه چت.`TERMINATE`تا پایان این نشانه

این نمایش دو متغیر را به صورت چاپ می کند و همچنین تصمیم گیری انتخاب کننده را به صورت چاپ می کند.

运行:

```
python3 code/main.py
```

## استفاده کن

`outputs/skill-groupchat-selector.md`会为给定任务配置 GroupChat انتخاب: راونډ رابین vs LLM-انتخاب شده vs سفارشی، و همچنین برای استفاده از چه ورزهای انتخاب کننده وارد شده است (ردای پیام های اخیر, تخصص های آژانس, شمارش نوبت)

##  منتشرش کن

فهرست چک:

- **Max rounds cap。**始终需要──典型任务为10-20──
- **Speaker-balance metric。**تعداد دور و دور هر عامل را دنبال کنید، وقتی که عدم تعادل بیش از  ارزش وقت خبر دادن است.
- **Termination token。** `TERMINATE`یا یک عامل تایید کننده خصوصی
- **Projection 或 scoped memory。** 条  بعد از ارسال پیام ها، فقط به هر عامل یک دیدگاه محدودی را به نظر بیاورید تا از انفجاری زمینه جلوگیری شود.
- **Selector logging。**对于LLM-selected 变体,同时记录选择者的 input 和 choice──否则无法调试──

## تمرین

1. 运行 `code/main.py`❖ مقایسه دور روبن با LLM انتخاب شده زیر مکالمه♦ هر گونه زیر کدام عامل است؟
2. در انتخاب کننده در یک مقاله اضافه کنید "ماکس صحبت می کند-در هر عامل" قوانین.
3. 实现 پایان دادن به هدف: وقتی بازبینی کننده  بازگشت "مقرر" 时停止── آن در دوراپ  قبل از تماس 频率 چیست؟
4. 阅读AutoGen stable doc 中关于GroupChat的内容(https://microsoft.github.io/autogen/stable/user-guide/core-user-guide/design-patterns/group-chat.html）。识别 `GroupChatManager`استفاده از انتخاب متذکر
5. 阅读 AG2 repo(https://github.com/ag2ai/ag2），并将其v0.2 GroupChat با v0.4 رویداد محرک  نسخه در مقایسه با v0.4  چه ویژگی های خاص را افزایش داد؟

## 关键术语

| Term | 人们的说法 | 它实际的含义 |
|------|----------------|------------------------|
| GroupChat | "Agents in one chat room" | Shared message pool + selector function。AutoGen / AG2 primitive。 |
| Speaker selection | "Who talks next" | 选择下一个 agent 的函数。Round-robin、LLM-selected 或 custom。 |
| GroupChatManager | "The meeting host" | 拥有 selector 并循环处理轮次的 AutoGen component。 |
| ConversableAgent | "The base agent" | AutoGen base class；一个可以发送和接收 messages 的 agent。 |
| Termination token | "The 'stop' word" | 结束 chat 的 sentinel string（通常是 `TERMINATE`）。 |
| Hot speaker | "One agent dominates" | selector 不断选择同一个 agent 的 failure mode。 |
| Context bloat | "Pool grows unbounded" | 每个 agent 都读取所有先前 message；context 随轮次增长。 |
| Projection | "Scoped view" | 面向角色的共享池视图，用于防止 context bloat。 |

## 延伸阅读

- [AutoGen group chat docs](https://microsoft.github.io/autogen/stable/user-guide/core-user-guide/design-patterns/group-chat.html) اجرای مرجع
- [AG2 repo](https://github.com/ag2ai/ag2) 社区延续的 AutoGen v0.2
- [Microsoft Agent Framework docs](https://microsoft.github.io/agent-framework/) 合并后的继任者,RC 2026 年 2 月
- [AutoGen v0.4 release notes](https://microsoft.github.io/autogen/stable/) بازیگر مدل بازیگر
