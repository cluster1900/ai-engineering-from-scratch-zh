# آگو و ماسترا: تولید زمان اجرا

> Agno (Python) 和 Mastra (TypeScript) یک تولید در سال 2026 است. 组合. Agno 目标是微秒级 Agent 实例化和无状态 FastAPI backend.

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 14 · 01 (Agent Loop), Phase 14 · 13 (LangGraph)
**Time:** ~45 minutes

## هدف یادگیری
- 识别 اهداف عملکرد Agno و همچنین این اهداف در چه شرایطی مهم هستند
- گفتار سه ابتدایی از ماستر  عوامل٬ ابزار٬ جریان کار  و همچنین آداپتورهای سرور پشتیبانی شده است٬
- توضیح اینکه چرا بدون وضعیت٬ پس زمینه FastAPI در مقیاس جلسه، راه تولید Agno است.
- 根据给定堆 选择 Agno یا Mastra(Python-first vs TypeScript-first) 👇

## 问题
LangGraph、AutoGen、CrewAI هم از چارچوب سنگین استفاده می کنند. می خواهند تا زمانی که یک حلقه عامل، باید سریع باشد و در زمان اجرا من، گروه کار را انتخاب کند. هر دو با استفاده از یک بخش از فرمت های اولیه در عوض سرعت اولیه و همچنین با محوطه اطراف، با هم ارتباط بیشتری دارند.

## 概念
### آگو

- زمان اجرا پایتون، پیش از این فای-داتا
-  هیچ گراف، زنجیره ای یا پیچیده ای   فقط پیتون ساده ای 
- هدف عملکرد در دوک ها: حدود 2μs عامل 实例化、 هر عامل 约3.75KB حافظه٬ حدود 23 ارائه دهنده مدل٬
- 生产路径:无状态、session-scoped FastAPI backend。 هر درخواست هم یک عامل جدید را راه اندازی می کند؛ حالت جلسه 存在 DB 中。
- 原生 چند مدلال ((متن٬تصاویر٬صوتی٬ ویدئو٬فايل) و RAG های عامل

وقتی شما هزاران چرخه زندگی کوتاه در هر ثانیه دارید، این سرعت ها مهم هستند. وقتی یک عامل 10 دقیقه کار می کند، آنقدر مهم نیست.

### ماستر

- تایپ اسکریپت، ساخته شده در ورسل AI SDK 之之之
- سه تا ابتدایی:**Agents****Tools**(مطابق زود)**Workflows**
- مدل یکپارچه روتر  跨 94 个供应商的 3,300+ مدل  2026 年 3 月) 
- ذخیره سازی ترکیبی: حافظه٬ جریان های کاری٬ قابل مشاهده بودن قابل اتصال به پس زمینه های مختلف؛ قابل مشاهده بودن مقیاس بندی 推 ClickHouse。
- اپاچي 2.0، منبع در`ee/`اکنون از مجوز کسب و کار در دسترس است.
- 支持 Express、Hono、Fastify、Koa 服务器 های آداپتور؛ برای Next.js 和 Astro 提供 یکپارچه سازی درجه اول
- 提供 Mastra Studio ((مقامی میزبان:4111) برای دیبگینگ
- 1.0 版本时(2026 年 1 月) 22k+ ستاره های GitHub 、300k+ هر هفته npm دانلودها٬

### موقعیت

两者都不是要成为LangGraph──它们竞争的是:

- **Language fit.**آگو 面向 پایتون-اول 团队; ماسترا 面向 تایپ اسکریپت-اول
- **Runtime ergonomics.**آگو = تقریبا صفر هزینه های عمومی; ماستر = 与 ورسل اکوسیستم 集成。
- **Observability.**两者都集成 لانگفوز/فینکس/اپیک (درسی 24) ، اما استودیو ماسترا اولین طرف است.

### چه وقت هر یک را انتخاب کنیم

- **Agno** پشت سرپناه پایتون  مقدار زیادی از چرخه زندگی کوتاه
- **Mastra** پس زمینه تایپ اسکریپت、Next.js / Vercel تعین٬统一 مدل راه اندازی چند ارائه دهنده٬ ابزار تایپ شده زود٬
- **LangGraph**(درسه 13)  وقتی حالت پایدار و استدلال نمودار آشکار از سرعت اولیه مهم تر است.
- **OpenAI / Claude Agent SDK** وقتی می خوای ارائه دهنده 产品化后的形态时(درس 1617)

### این الگوی خیلی ساده است

- **Perf-for-perf's-sake.**چون 2μs به نظر می رسد که اشتباه نیست اما کارش برای هر درخواست یک بار خیلی آهسته است.
- **Ecosystem lock-in.**ادغام ورسل خوشبو در ورسل بالا شامل عناصر است، در جای دیگر ممکن است شامل عناصر کاهش باشد.
- **Enterprise license confusion.**ماستر`ee/`در حال حاضر این منبع در دسترس است، نه آپاچی 2.0... اگر برنامه ریزی برای فورک دارید، لطفا مجوزها را بخوانید...


```figure
wb-runtime-spawn
```

## ساختش
این درس عمدتاً در رابطه با دو چارچوب است.`code/main.py`中的 کنار هم بازی: یک最小的运行 آژانس、 جریان تولید、 مداوم جلسه流程،实现了两次(一次Agnó شکل،一次Mastra شکل)

运行它:

```
python3 code/main.py
```

دو ساختار متفاوت اما آثار عملکرد برابر را می بینیم.

## استفاده کن
- **Agno** 需要速度和 FastAPI 形态 Python backend
- **Mastra** 拥有多个供应商和工作流原始的TypeScript پس زمینه――
- 两者都提供首方可观看性──两者都集成 兰گفوز──

## تحویلش بده
`outputs/skill-runtime-picker.md`会根据 ستک、بژد تاخیر و شکل عملیاتی،在Agno、Mastra、LangGraph یا SDK ارائه دهنده 中做选择──

## تمرین
1. 阅读Agnon's Docs――把 stdlib ReAct loop(درس 01)移植到Agnon―― چه چیزی ناپدید شده؟ چه چیزی باقی مانده است؟
2. 阅读Mastra's doc──把同一个循环 移植到Mastra── ابزار تایپ کردن در میان چه تغییری رخ داد(Zod vs nothing)?
3. معیار: اندازه گیری ستک شما  نمونه سازی تاخیر ◊ 2μs Agno برای بار کاری شما  مهم است؟
4. اینجاین مهاجرت: اگه همیشه در پایتون کار میکردین CrewAI، به Agno میرفتین و میتونید چی رو خراب کنید؟
5. 阅读 ماستر `ee/`شرایط مجوزها... چه محدودیت هایی بر فورک منبع باز تاثیر می گذارد؟

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Agno | “Fast Python agents” | 无状态、session-scoped 的 Agent Runtime |
| Mastra | “TypeScript agents on Vercel AI SDK” | Agents + Tools + Workflows + Model Router |
| Unified Model Router | “Multi-provider access” | 跨 94 个 providers、面向 3,300+ models 的单一 client |
| Composite storage | “Multiple backends” | Memory/workflows/observability 分别接入不同 store |
| Mastra Studio | “Local debugger” | 用于 introspecting Agents 的 localhost:4111 UI |
| Source-available | “Not OSS” | License 允许阅读 source，但限制 commercial use |

## 延伸阅读
- [Agno Agent Framework docs](https://www.agno.com/agent-framework) 性能目标、FastAPI انضمام
- [Mastra docs](https://mastra.ai/docs) ابتدایی ها  آداپتورهای سرور  مدل روتر
- [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview) نمودار دولتی 替代方案
- [Comet Opik](https://www.comet.com/site/products/opik/) ادغام های ماسترا 引用的 قابل مشاهده مقایسه
