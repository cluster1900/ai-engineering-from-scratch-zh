# AutoGen v0.4: مدل بازیگر و چارچوب عامل

> AutoGen v0.4 (Microsoft Research، ژانویه 2025) در اطراف مدل بازیگر 重新设计了代理orkestration.

**类型：**学习 + 构建
**语言：**پایتون (stdlib) ، تایپ اسکریپت
**先修：**مرحله 14 · 01 (لوپ عامل) ، مرحله 14 · 12 (نمونه های جریان کار)
**时间：**حدود 75 دقیقه

## هدف یادگیری

- 描述 بازیگر مدل:کارگر  به عنوان بازیگر، پیام یگانه IPC، هر بازیگر 独立隔离故障―
- در این مقاله در مورد 3 سطح API AutoGen v0.4 صحبت می شود:Core,AgentChat,Extensions و کاربرد های آن ها.
- توضیح اینکه چرا ارسال پیام و مدیریت پیام ها باعث جداسازی خطا و طبیعی می شود
- در پایتون برای تحقق یک زمان اجرا بازیگر stdlib،并将一个双代理代码审查流移植到其上.

## 问题

بیشتر چارچوب های عامل هم هستند: یک عامل  تولید محتوا، یک عامل  مصرف محتوا، اجرا در یک تماس استیک در میان.

پاسخ AutoGen v0.4 این است: مدل بازیگرها. هر بازیگر یک بازیگر است که دارای جعبه ورودی خصوصی است. پیام تنها روش ارتباطی است. زمان اجرا و تحویل و مدیریت آن را حل می کند.

## 概念

### بازیگران

یک بازیگر 拥有:

- خصوصی وجود دارد.
- یک جعبه ی پست رسانی
- يه بازيگر:`receive(message) -> effects`، از جمله اثرات می تواند  پاسخ  ارسال به بازیگران دیگر  اسپان بازیگران جدید                                                                                                                                                                                                                                                    

دو تا بازیگر نمیتونن حافظه رو به اشتراک بگذارند. فقط میتونن پیام بفرستند.

### AutoGen v0.4 中的三个API层

آتوژن v0.4 و اين رابط رو به سه طبقه تقسیم کنه:

1. **Core.**چارچوب بازیگران سطح پایین`AgentRuntime``Agent``Message``Topic`✿ تبادل پیام های متوافق،حوادث محور
2. **AgentChat.**面向任务的高层API(替代 v0.2 的 ConversableAgent)`AssistantAgent``UserProxyAgent``RoundRobinGroupChat``SelectorGroupChat`
3. **Extensions.**集成:OpenAI、انترپک、آزور、اسازیات٬ حافظه٬

### چرا اين مهمه؟

در v0.2 模型中,同步调用 `agent_a.chat(agent_b)`تا وقتي که مامور بازنگردنه`send(agent_b, msg)`میخوام پیام رو وارد جعبه ی ورودی ی agent_b کنم، پس فوراً برمی گردم.

- **Fault isolation.**عامل B سقوط نمی کند باعث سقوط عامل A شود، زمان اجرا 会捕获 B's handler 中的失败,并决定 چگونه به کارگیری (log,retry, dead-letter)
- **自然并发。**خیلی پیام ها می توانند در حال اجرا باشند. بازیگر و ارسال کننده خود را به صندوق ورودی خود ارسال می کنند.
- **面向分布式。**هر چه بازیگر در حال اجرا باشه یا در میزبانی دیگری باشه، صندوق ورودی + حمل و نقل هم همان جزییات است.

### 拓

- **RoundRobinGroupChat.**عامل به عنوان یک گردشگر ثابت
- **SelectorGroupChat.**نماینده انتخاب کننده 根据 زمینه مکالمه 选择下一位。
- **Magentic-One.**استفاده شده برای مرور وب٬ اجرای کد٬ مدیریت فایل٬ تیم مرجع چند نماینده٬ ساخته شده در AgentChat 之上٬

### قابل مشاهده

内置支持OpenTelemetry── هر پیام شهری یک مدت ارسال خواهد شد؛ ابزار تماس 根据 2026 OTel GenAI کنوانسیون های معنوی ((درس 23) حمل `gen_ai.*`ویژگی ها

### حالت: حالت نگهداری

در اوایل سال 2026:AutoGen v0.7.x برای تحقیق و نمونه سازی برای گفتن است ثابت. مایکروسافت توسعه فعال را به Microsoft Agent Framework منتقل می کند.


```figure
actor-mailbox
```

## ساختش

`code/main.py`实现 یک بازیگر زمان اجرا:

- `Message`:带有`sender``recipient``topic``body`                                                                                                                                                                                                                                                              
- `Actor`:带有`receive(message, runtime)`از انتزاع
- `Runtime`:带有共享排队,交付,فایل آیزولیشن
- یک دو بازیگر نمایش:`ReviewerAgent`کد بررسی`ChecklistAgent`运行 چک لیست؛ آنها تا رسیدن به توافق نامه پیام می دهند.

运行:

```
python3 code/main.py
```

ردیابی می تواند نشان دهد که یک بازیگر در جریان پیام رسانی نیست که بازیگر دیگر شکست خورده باشد و همچنین آنها به یک حکم مشترک دست پیدا می کنند.

## استفاده کن

- **AutoGen v0.4/v0.7**(صلاح):适合 تحقیق、 نمونه سازی、 الگوهای چند عامل
- **Microsoft Agent Framework**(پیش نمایش عمومی): آینده روشی; همان طور بازیگر مدل 思想,刷新后的 API。
- **LangGraph swarm topology**(درسه ۱۳): از طریق انتقال ابزار مشترک، یک الگوی مشابه را تحقق بخشید.
- **Custom actor runtime**: وقتی نیاز به حمل و نقل خاصی دارید

## تحویلش بده

`outputs/skill-actor-runtime.md`به عنوان یک کار چند عامل مشخص پیدا کنید. به عنوان یک بازیگر کوچکترین زمان اجرا و یک قالب تیم.

## تمرین

1. 添加死字队:当处理器 抛出异常时,把失败消息 停止放起来为人工检查.
2. 实现 `SelectorGroupChat`: یک بازیگر انتخاب کننده 根据 گفتگویی 选择谁处理下一条条消息。
3. 添加分布式运输:把在进程中的排列 替换为 JSON-over-HTTP سرور,让演员可以运行在独立进程中──
4. برای هر پیام 接入 یک OTel span (یا بدون عملیات)`gen_ai.agent.name``gen_ai.operation.name`
5. 阅读AutoGen v0.4 文章.                                                                                                                                                                                                                                                         `autogen_core`API... از چه چيزاي مهمي در توليد رد شدي؟

## 关键术语

| 术语 | 人们怎么说 | 它实际意味着什么 |
|------|----------------|------------------------|
| Actor | "Agent" | 私有 state + inbox + handler；没有共享 memory |
| Message | "Event" | 类型化 payload；actor 交互的唯一方式 |
| Inbox | "Mailbox" | 每个 actor 的 pending message queue |
| Runtime | "Agent host" | 路由 message 并隔离失败的 event loop |
| Topic | "Channel" | actor 之间命名的 publish-subscribe route |
| Fault isolation | "Let it crash" | 一个 actor 失败不会让其他 actor 崩溃 |
| RoundRobinGroupChat | "固定轮转 team" | Agent 按顺序轮流行动 |
| SelectorGroupChat | "按 context 路由的 team" | Selector 选择下一位 |
| Magentic-One | "参考 team" | 用于 web + code + files 的 multi-agent squad |

## 延伸阅读

- [AutoGen v0.4, Microsoft Research](https://www.microsoft.com/en-us/research/articles/autogen-v0-4-reimagining-the-foundation-of-agentic-ai-for-scale-extensibility-and-robustness/) طراحی مجدد 文章
- [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview) جایگزین شکل نمودار
- [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) خودکشی 默认发射
