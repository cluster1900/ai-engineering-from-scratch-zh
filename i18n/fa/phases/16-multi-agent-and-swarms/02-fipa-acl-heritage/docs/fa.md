# انتقال FIPA-ACL و قوانین سخنرانی

> قبل از MCP، قبل از A2A، FIPA-ACL بود. سال 2000، بنیاد برای عوامل فیزیکی هوشمند (FIPA، سال 2005 به عنوان کمیته استاندارد انجمن کامپیوتر IEEE تبدیل شد) یک زبان ارتباطی عامل را تأیید کرد که شامل بیست زبان عملکردی، دو زبان محتوا و همچنین یک گروه پروتکل های تعامل: قرارداد شبکه، اشتراک / اطلاع رسانی، زمانی که درخواست می شود.

**Type:** 学习
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 16 · 01（Why Multi-Agent）
**Time:** ~60 分钟

## 问题

در سال 2026، حوزه ی پروتکل عامل بسیار پرجمع است: برای ابزار MCP، برای A2A از عوامل، برای ACP از حسابرسی شرکت، برای ANP از اعتماد به نفس غیر متمرکز، برای NLIP از محتوای زبان طبیعی، به علاوه CA-MCP و بیش از بیست پیشنهاد تحقیقاتی. هر گونه پیشنهاد خود را بنیادین اعلام می کنند.

诚实地看,大多数都在重新发现一棵非常具体的、已经有二十年历史的决策树──奥斯丁(1962) و Searle(1969) نظریه گفتار عمل 给我们表现为行动──KQML(1993) آن را به پروتکل سیم تبدیل کرد──FIPA-ACL(2000年批准) به استاندارد سازی درجه مرجع داده: بیست زبان عملکردی٬ محتوا SL0/SL1، و همچنین پروتکل های تعامل برای قرارداد شبکه و اشتراک اطلاعیه٬ JADE 和 JACK 是 جاوا 参考平台٬ این تلاش در سال 2010 بعد به بازار رسید، زیرا اونتولوژی 开销太重, و وب در حال کسب جایگاه غالب است٬٬

وقتی می بینی که MCP`tools/call`وقتی چرخه عمر وظایف A2A یا ذخیره کنتکس مشترک CA-MCP را مشاهده می کنید، یک نوع نرم تر از تصمیم گیری FIPA JSON-مبنای تکرار می بینید. درک این بخش به شما دو چیز می گوید: چه نوآوری های جدید در واقع دوباره ایجاد شده اند و همچنین مشخصات جدید که می تواند دوباره کشف کند چه مواردی از شکست های قدیمی است.

## 概念

### 用一段话 درک کردارهای گفتار

اوستن متوجه شد که برخی از جمله ها در توصیف جهان نیست، بلکه در تغییر جهان است. من قول می دهم.   درخواست می کنم.  من اعلام می کنم. او این را بیانات عملکردی می نامد.

### ۲۱ عملکردی FIPA (جزای لیست)

| Performative | Intent |
|---|---|
| `inform` | “我告诉你 P 为真” |
| `request` | “我请求你执行 X” |
| `query-if` | “P 是否为真？” |
| `query-ref` | “X 的值是什么？” |
| `propose` | “我提议我们执行 X” |
| `accept-proposal` | “我接受该 proposal” |
| `reject-proposal` | “我拒绝该 proposal” |
| `agree` | “我同意执行 X” |
| `refuse` | “我拒绝执行 X” |
| `confirm` | “我确认 P 为真” |
| `disconfirm` | “我否认 P” |
| `not-understood` | “你的 message 无法 parse” |
| `cfp` | “针对 X 发出 proposals 征集” |
| `subscribe` | “当 X 变化时通知我” |
| `cancel` | “取消正在进行的 X” |
| `failure` | “我尝试了 X，但失败了” |

完整列表在 `fipa00037.pdf`(FIPA ACL Message Structure) 中──重点 نیست که آن را به یاد داشته باشید، بلکه هر یک از این مطالب، در نهایت با پروتکل LLM مطابقت دارد.

### 规范的 پیام FIPA-ACL

```
(inform
  :sender       agent1@platform
  :receiver     agent2@platform
  :content      "((price IBM 83))"
  :language     SL0
  :ontology     finance
  :protocol     fipa-request
  :conversation-id   conv-42
  :reply-with   msg-17
)
```

七个字段承载 پروتکل پاکت؛ یک字段(`content`) بار فایدال را تحمل کنید. باقی بخش درست است که هر بار به پروتکل JSON اضافه کنید.

### دو پلتفرم قدیمی

**JADE**(Java Agent DEvelopment framework,19992020s) استفاده از گسترده ترین زمان اجرا مطابق با FIPA.

**JACK**(برنامه های FIPA) تاکید بر BDI در 之之上的 FIPA messages (برنامه های FIPA)

两者都在网堆 吞掉多代理使用案例 后走向衰落──MCP 和 A2A 是2026 سال اجرا 容器──

### فايپا چرا از دست داد؟

- **Ontology 开销。**FIPA 要求使用 مشترک اونولوژی 来 parse `content`就 ontologies 达成一致 یک فرآیند استاندارد سازی چندین ساله است.
- **没人使用的 formal semantics。**SL ((زبان معنوی) شرایط سختی حقیقت را ارائه می دهد، اما اکثر سیستم های تولید از محتوای آزاد استفاده می کنند،并忽略形式主義。
- **Tooling lock-in。**JADE فقط از جاوا پشتیبانی می کند؛ جیاک یک محصول تجاری است.
- **internet 赢下了 stack。**REST، سپس JSON-RPC، سپس gRPC، جایگزین انتقال ACL شد.

### LLM 复兴是 FIPA-lite

مقایسه با FIPA`request`با یک MCP`tools/call`:

```
(request                                {
  :sender  agent1                         "jsonrpc": "2.0",
  :receiver tool-server                   "method":  "tools/call",
  :content "(lookup stock IBM)"           "params":  {"name":"lookup_stock",
  :ontology finance                                   "arguments":{"symbol":"IBM"}},
  :conversation-id c42                    "id": 42
)                                        }
```

همان پاکت، ترکیب متفاوت¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

بررسی سال 2025 Liu et al. A Survey of Agent Interoperability Protocols: MCP, ACP, A2A, ANP, arXiv:2505.02279) به وضوح این مقاله را نشان می دهد:MCP به اقدامات گفتاری با استفاده از ابزار، A2A به اقدامات گفتاری با عوامل، ACP به اقدامات گفتاری با مسیر بازرسی، ANP به اقدامات گفتاری با تمدید هویت غیرمتمرکز.

### مستقیم زمین توضیحات تجارت

**FIPA 给了你、而现代 specs 放弃的东西：**

- معنوی رسمی: می تونید ثابت کنید`inform`به معنی فرستنده 相信 محتوا
- تو نيازي نيست دوباره بحث کني که بايد يه کار ديگه داشته باشيم يا نه`cancel`؟
- نماد تعامل پروتکل چند دهه: قرارداد شبکه٬ اشتراک گذاری٬ اطلاع رسانی٬ پیشنهاد٬ قبول و دارای خواص درستی شناخته شده است٬

**现代 specs 给了你、而 FIPA 没有的东西：**

- با تمام ابزار مدرن兼容 JSON-توارید مفید
- LLM ها  بدون نیاز به آنتولوژی دست کد 即可解释的自然语言内容──
- حمل و نقل وب استیک ((HTTP、SSE、WebSocket) ]]
- از طریق MCP`server/discover`با کارت A2A کارگزار  قابلیت شناسایی

بیشتر از معنای هدف، تغییر برای دستیابی آسانتر.

### پروتکل های تعامل که ارزش انتقال دارند

FIPA با 15 پروتکل تعامل همراه است. از جمله سه مورد برای سیستم های چند عامل LLM:

1. **Contract Net Protocol (CNP)。**مدیر 发出 `cfp`(دعوت به ارائه پیشنهادات)`propose`响应;مدیر 接受/拒绝──这是规范的任务市场模式(فاز 16 · 16 مذاکره)
2. **Subscribe/Notify。**اشتراکگر 发送 `subscribe`؛ ناشر در موضوع 变化时发送 `inform` اینه که هر روز سال 2026
3. **Request-When。**当条件 Y 成立时执行 X──带 پیش شرط ها 带 تاخیر عمل──2026 سال                                                                                                                                                                                                                                                  

هر یک از آنها می تواند به وضوح به خطوط جدید پیام ها، رای گیری های HTTP + و یا پخش SSE نمایش داده شود.

### بعد از اونولوژي از دست دادن

 بدون اونتولوژی مشترک، عوامل از محتوای زبان طبیعی ملاقات می کنند 推断含义―2026 سال有文档记录的失败模式 是**semantic drift**: دو عامل با یک کلمه`"customer"`) نشان می دهد که مفهوم های کمی متفاوت وجود دارد، نماینده گیرنده به طرز اشتباه تفسیر می کند، و هیچ تأیید کننده طرح نمی تواند آن را بگیرد.

路线 走完整 ontology 路线 缓解措施:

- `content`上的 JSON Schema: در رشته 层 رد ساختاری خطا
- نوع آثار هنری ((A2A): رد خطا
- پاکت 中的显式表演: حتی اگر محتوای زبان طبیعی باشد، همچنین می تواند قصد 明确无歧义――

### 2026 مشخصات 映射到 گفتار عمل میراث

| Modern spec | FIPA analog | What it keeps | What it drops |
|---|---|---|---|
| MCP `tools/call` | `request` | explicit intent、correlation id | formal semantics、ontology |
| MCP `resources/read` | `query-ref` | explicit intent、correlation id | formal semantics |
| A2A Task lifecycle | contract-net + request-when | async lifecycle、state transitions | formal completeness guarantees |
| A2A streaming events | subscribe/notify | async push | typed-predicate subscription |
| CA-MCP shared context | blackboard（Hayes-Roth 1985） | multi-writer shared memory | logical consistency model |
| NLIP | natural-language content | LLM-native | schema |

از بالا تا پایین خواندن این صفحه، مدل این است: حفظ ساختار اولیه، رها کردن فرمالیت، اجازه LLM 掩盖歧义──


```figure
sw-contract-net
```

## ساختش

`code/main.py`实现 یک مترجم خالص FIPA-ACL است. ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️  ️ ️  ️ ️  ️ ️ ️ ️ ️ ️ ️ ️ ️   ️ ️  ️   

- 将五条 MCP-style 和 A2A-style پیام ها 编码为 FIPA-ACL
- به شکل مشابهی FIPA-ACL
- استفاده کنید`cfp``propose``accept-proposal``reject-proposal`، بین یک مدیر و سه داوطلب یک معامله معامله کن کنتراتی شبکه ای انجام بده

运行:

```
python3 code/main.py
```

输出 یک بخش از ردیابی در کنار هم است، نشان دادن هر یک از پیام های مدرن 2026 JSON 形式 و FIPA-ACL 形式، سپس نشان دادن یک بار در سفر دور از پیشنهاد قرارداد-شبکه است.

## استفاده کن

`outputs/skill-fipa-mapper.md`این یک مهارت است که می تواند مشخصات هر عامل پروتکل را مطالعه کند و نقشه برداری FIPA-ACL را تولید کند. قبل از استفاده از پروتکل جدید، با آن پاسخ دهید:`inform`؟

## تحویلش بده

فايپا-ACL رو برگردونيد. فهرست چکش رو برگردونيد.

- هربار مطلبي که ميخواي به ذهنم برسيد، چه چيزي هست؟
- آیا برای درخواست پاسخ و لغو استفاده می شود؟
- آیا زبان محتوای آشکار وجود دارد ((JSON-RPC٬ متن ساده٬ آرتیفکت تایپ شده ساختار یافته) ؟
- پروتکل های تعامل درجه اول هستند، یا شما در حال راه اندازی مجدد قرارداد شبکه هستید؟
- وقتی دو عامل به معنی محتوا تفاوت وجود داره چه اتفاقی میفته؟

قبل از اينکه هر پروتکل جديد رو تحویل بدم، اول اين پنج تا سوال رو ثبت کن

## تمرین

1. 运行 `code/main.py` مشاهده کدگذاری سفر برگشت و برگشت  شناسایی عملکرد FIPA برای پاسخ`tools/call``resources/read`و ایجاد وظایف A2A
2. با یه نفر`cancel`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             `cancel`چه نوع پرونده هاي شکستگويي که در حال حل شدنش نيست؟
3. 阅读 ساختار پیام ACL FIPA(http://www.fipa.org/specs/fipa00037/）第4.14.3 节── انتخاب یک عملکردی که در کلاس زیر پوشش داده نشده است،并 توصیف آن از آنالوگ مدرن JSON-RPC──
4. 阅读 Liu et al., arXiv:2505.02279──分别针对 MCP、A2A、ACP、ANP,列出它们保留和放弃的FIPA执行家族──
5. براي خودت در سيستم`request`عملکردی`content`字段 طراحی یک حداقل JSON-Schema. در مقایسه با زبان طبیعی خالص، این طرح چه چیزی به شما داده و چه هزینه ای به همراه آورده است؟

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Speech act | “一种会做事的 utterance” | Austin/Searle：把 utterances 视为 actions。ACL 的理论源头。 |
| FIPA | “那个老 XML 东西” | Foundation for Intelligent Physical Agents。2000 年标准化了 ACL；2005 年成为 IEEE Computer Society 的标准委员会。 |
| ACL | “Agent Communication Language” | FIPA 的 envelope format：performative + content + metadata。 |
| Performative | “那个动词” | 一条 message 的 intent class：`inform`、`request`、`propose`、`cfp` 等。 |
| KQML | “FIPA 的前身” | Knowledge Query and Manipulation Language（1993）。更简单，范围更窄。 |
| Ontology | “共享词汇表” | 对 content language 所谈论概念的 formal definition。 |
| SL0 / SL1 | “FIPA content languages” | Semantic Language levels 0 and 1，即 formal content language family。 |
| Contract Net | “Task market” | Manager 发出 cfp；bidders propose；manager accepts。规范的 interaction protocol。 |
| Interaction protocol | “Messages 的模式” | 一组具有已知 correctness 的 performatives 序列：request-when、subscribe-notify 等。 |

## 延伸阅读
- [Liu et al. — A Survey of Agent Interoperability Protocols: MCP, ACP, A2A, ANP](https://arxiv.org/html/2505.02279v1) به مشخصات مدرن با میراث FIPA  ارتباط ایجاد شده مقررات 2025 بررسی
- [FIPA ACL Message Structure Specification (fipa00037)](http://www.fipa.org/specs/fipa00037/) قالب پاکت تایید شده 2000 سال
- [FIPA Communicative Act Library Specification (fipa00037)](http://www.fipa.org/specs/fipa00037/) 完整的 پرفارمیشن کاتالوگ
- [MCP specification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) `request`-بله .`query-ref`                                                                                                                                                                                                                                                              
- [A2A specification](https://a2a-protocol.org/latest/specification/) قرارداد-شبکه و اشتراک-بخوردن  جدید نماینده-برابر 等价格形式
