# حافظه و حالت پایدار

> تاریخچه چت آسان است. گزارش ها طولانی هستند. در ورکنگ، حالت عامل را در فایل های نسخه ای ذخیره می کند.

**Type:** Build
**Languages:** Python (stdlib + `jsonschema` optional), TypeScript
**Prerequisites:** Phase 14 · 32 (Minimal Workbench)
**Time:** ~60 minutes

## هدف یادگیری
- 定义什么属于 repo حافظه,什么属于聊天历史.
- برای`agent_state.json`و`task_board.json`编写 JSON Schemas。
- ساخت یک مدیر دولتی برای استفاده از حالت اتمایی بارگذاری، تایید، تغییر و دوام
- استفاده از طرح در خراب写入破坏 ورک بنچ  پیش از آن آنها را رد کنید.

## 问题
نماینده  یک جلسه را به پایان رساند. چت  بسته شد. جلسه بعدی  باز کرد و پرسید از کجا شروع شد. مدل گفت:  اجازه دهید من پرونده را بررسی کنم. یادداشت های گذشته را بخوانید. سپس دوباره کار را تکرار کنید. بدتر از آن، دوباره یک پرونده را که به پایان رسیده است، می نویسد، زیرا هیچ کس به او نمی گوید که این پرونده به پایان رسیده است.

راه اصلاح workbench: Repo Memory: state exist repo inside JSON 文件里, according to schema 写入,以原子方式持久化, و در بررسی کد در میان对对差友好。 چت: موقت فیڈ;repo: سیستم ثبت。

## 概念
```mermaid
flowchart LR
  Agent[Agent Loop] --> Manager[StateManager]
  Manager --> Schema[agent_state.schema.json]
  Schema --> Validate{valid?}
  Validate -- yes --> Write[agent_state.json]
  Validate -- no --> Reject[refuse + raise]
  Write --> Manager
```

### 什么属于 repo حافظه

| 属于 | 不属于 |
|---------|-----------------|
| Active task id | 原始 chat transcripts |
| 本 session 触碰过的文件 | Token-level reasoning traces |
| agent 做出的假设 | "The user seemed frustrated" |
| 未解决的 blockers | Sampled completions |
| 下一步 action | Vendor-specific model ids |

判断标准 است: سه ماه بعد در CI 重新运行, آیا این کار مفید است؟ اگر وجود دارد, وارد repo.

### حالت اول طرح

JSON Schema 是契约.没有它,每个代理都会发发发新字段,每个评论员都需要学习一种新形状,每个CI脚本都必须对过去的版本做特殊案例.

schema 覆盖:

- کليد لازم هست
- اجازه میدم`status`ارزش ها
- 禁止的值 ها (مثلاً آرایه ها)`null`)
- محدودیت های الگوی (مهمیت های شناسایی)`T-\d{3,}`)
- استفاده شده در فیلد نسخه مهاجرت

### آتميك نوشته

写入需要能承受部分失败:写入tempfile,fsync,然后重新命名 覆盖 هدف.

### مهاجرت

وقتی schema تغییر می کند, در schema bump 旁边交付一个迁移脚本――状态文件 带有 带有`schema_version`فیلد؛مدیر خواهد رد شد تا ورژن فایل را که نمی تواند منتقل شود، بارگذاری کند.


```figure
wb-state-persist
```

## ساختش
`code/main.py`实现:

- `agent_state.schema.json`و`task_board.schema.json`
- یکتا فقط با استفاده از تایید کننده stdlib (JSON Schema 子集:required、type、enum、pattern、items)
- 带有原子-temp-and-rename 写入的 `StateManager.load``StateManager.update``StateManager.commit`
- يک دمو:变更状态,持久化,重新加载,并证明回路

运行它:

```
python3 code/main.py
```

متن 会写入`workdir/agent_state.json`و`workdir/task_board.json`، در دو نوبت تغییر می کنند و در هر مرحله از حالت تایید چاپ می شوند.

## مدل تولید در صحنه واقعی

چهار روش می تواند حداقل این کلاس را به یک واحد چند عامل قابل تحمل تبدیل کند.

**Atomic temp-and-rename 不是可选项。**یک گزارش خطای پروژه هیو در ماه مارس 2026 این حالت شکست را به وضوح ثبت کرد:`state.json`از طریق`write_text()`写入,并且例外 被捕后静默忽略.部分写入让会议在没有信号的情况下基于损坏状态恢复.`tempfile.mkstemp`, نوشته شده`fsync`،`os.replace`(در POSIX و Windows بالا هم نام های اتمینی هستند)`atomic_write`درست همینطوره

**每个非幂等 tool call 都要有 idempotency keys。**اگر عامل در حال استفاده از ابزار  بعد                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     `pending_calls.jsonl`重试时检查该 ID; اگر وجود داشته باشد،跳过调用并使用缓存结果──Anthropic 和 LangChain 都在2026指南中指出这一点;LangGraph的检查点出于同样的原因持久化等待写──

**将大型 artifacts 与 state 分离。**CSV ها، نسخه های طولانی یا فایل های تولید شده را وارد ذخیره نکنید`agent_state.json`△将文物保存为单独文件(或上传到物体存储),state 中只保留路径──检查点 保持小而快;文物 独立增长──

**Event sourcing 用于 audit，snapshots 用于 resume。**هر جهش به روزنامه اتفاقات اضافه ميشه`state.events.jsonl`); عکس های منظم تا `state.json`✿ خلاصه  خواندن عکس لحظه ای، سپس تکرار عکس لحظه ای ✿ تمام رویدادهای بعد ✿. این می تواند بیشتر دیسک مصرف کند، اما اجازه می دهد تا شما به صورت کلمه ای تصمیمات بازیگر را انجام دهید، این امر در مورد تنظیم کردن مسیرهای بلند مدت به اهمیت می رسد.✿. Postgres در سطح ذخیره سازی با استفاده از WAL آن ✿.

**Schema migrations，否则拒绝加载。** `schema_version`عدد است اتفاق. وقتی مدیر فایل های نسخه ناشناخته را بارگذاری می کند، آن را رد می کند.`tools/migrate_state.py`در هر شروع کاری

## استفاده کن
در تولید:

- **LangGraph checkpointers。**همان ایده، ذخیره سازی متفاوت است. چک پوائنتر وضعیت گرافیک را به SQLite تبدیل می کند. Postgres یا پس زمینه سفارشی.
- **Letta memory blocks。**带结构化方案的持续块 (۴۴ · ۰۸)                                                                                                                                                                                                                                                       
- **OpenAI Agents SDK session store。**پس زمینه های قابل وصل، schema-aware.

## تحویلش بده
`outputs/skill-state-schema.md`会生成对项目特定 JSON Schema (JSON Schema) `StateManager`، و همچنین یک استقرار مهاجرت، مطمئن شوید که دفعه بعدی طرح ضربه نمی خواهد خراب کردن میز کار.

## تمرین
1. 添加一个 `last_human_touch`تایم ستیمپ: رد کردن ویرایش انسان: رد کردن هر کاری که در ۵ ثانیه انجام می شود
2. 扩展 اعتبار دهنده 以支持 `oneOf`، این کار می تواند یک کار ساخت باشد، یا می تواند یک کار بازبینی باشد، و هر دو دارای زمینه های مورد نیاز متفاوت هستند.
3. 添加 `schema_version`فیلد،并编写 از v1 به v2 مهاجرت`blockers`重命名为`risks`)
4. پس زمینه ذخیره سازی را از فایل محلی  به SQLite منتقل کنید`StateManager`API 不变──
5. دو تا مامور رو به مدت 50ميسز به يه پرونده اي که در آن صورت نوشته شده...

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Repo memory | "Notes file" | 按 schema 存储在 repo 的 tracked files 中的 state |
| Schema-first | "Validate inputs" | 先定义契约再写 writer，拒绝漂移 |
| Atomic write | "Just rename" | 写入 temp，fsync，rename，因此 partial failures 无法破坏 |
| Migration | "Schema bump" | 将 vN state 转换为 v(N+1) state 的 script |
| System of record | "Source of truth" | workbench 视为权威的 artifact |

## 延伸阅读
- [JSON Schema specification](https://json-schema.org/specification.html)
- [LangGraph checkpointers](https://langchain-ai.github.io/langgraph/concepts/persistence/)
- [Letta memory blocks](https://docs.letta.com/concepts/memory)
- [Fast.io, AI Agent State Checkpointing: A Practical Guide](https://fast.io/resources/ai-agent-state-checkpointing/) اولین چکپونتینگ طرح 等性
- [Fast.io, AI Agent Workflow State Persistence: Best Practices 2026](https://fast.io/resources/ai-agent-workflow-state-persistence/) کنترل همزمان TTL  منابع رویداد
- [Hive Issue #6263 — non-atomic state.json writes silently ignored](https://github.com/aden-hive/hive/issues/6263) پروژه واقعی 中的 ناکامی حالت
- [eunomia, Checkpoint/Restore Systems: Evolution, Techniques, Applications](https://eunomia.dev/blog/2025/05/11/checkpointrestore-systems-evolution-techniques-and-applications-in-ai-agents/) از OS 历史 应用于 عوامل CR primitives
- [Indium, 7 State Persistence Strategies for Long-Running AI Agents in 2026](https://www.indium.tech/blog/7-state-persistence-strategies-ai-agents-2026/)
- [Microsoft Agent Framework, Compaction](https://learn.microsoft.com/en-us/agent-framework/agents/conversations/compaction) مدیر نقطه بازرسی فروشنده
- مرحله 14 · 08  بلوک های حافظه و محاسبه زمان خواب
- مرحله 14 · 32  本课为其方案化三档最小
- مرحله 14 · 40  از یک طرح 读取的 ارسال بسته
