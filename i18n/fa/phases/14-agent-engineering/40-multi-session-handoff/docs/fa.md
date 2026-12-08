# انتقال چند جلسه

> جلسه باید به پایان برسد. 工作还没有结束. بسته هاندف یک آرتیفاکت است. آن را به عنوان یک ساعت است.

**类型:**ساخت
**语言:**پایتون (stdlib) ، تایپ اسکریپت
**先修:**مرحله 14 · 34 (تغییر گزارش) ، مرحله 14 · 38 (تحقق) ، مرحله 14 · 39 (مراجع)
**时间:**~ 50 دقیقه

## هدف یادگیری

- هر بسته ي تحويل رو بشناسيد که بايد 7 قسمت داشته باشيد
- از آثار دستکاری در میز کار 生成 handover، نه دست نوشته说明文字
- به صورت خلاصه از بازخورد های بزرگ
- 让下一个会议的第一动作具有确定性――

## 问题

جلسه پایان یافت. اجنتی گفت: "خوب، ما پیشرفت کردیم". جلسه بعدی باز شد. جلسه بعدی پرسید: "ما آخرین توقف کجا داریم؟" پاسخ اولین عامل را ندیدیم.

هزینه های بد تحویل، در هر جلسه در طول چرخه زندگی وظیفه ادامه دارد پرداخت شود.

## 概念

```mermaid
flowchart LR
  State[agent_state.json] --> Generator[generate_handoff.py]
  Verdict[verification_report.json] --> Generator
  Review[review_report.json] --> Generator
  Feedback[feedback_record.jsonl] --> Generator
  Generator --> Handoff[handoff.md + handoff.json]
  Handoff --> Next[Next Session]
```

### هر دست دادن هفت تا بخش داره

| Field | 它回答的问题 |
|-------|---------------------|
| `summary` | 一段话说明完成了什么 |
| `changed_files` | 一眼看清 diff |
| `commands_run` | 实际执行过什么 |
| `failed_attempts` | 尝试过什么，以及为什么没有成功 |
| `open_risks` | 下个 session 可能踩到什么坑，附 severity |
| `next_action` | 下个 session 采取的第一个具体步骤 |
| `verdict_pointer` | 指向 verification + review reports 的路径 |

`next_action`字段是承重字段──一个包含所有内容但缺少`next_action`گزارش وضعیت، نه گزارش دادن

### دست دادن به دست آوردن است، نه نوشتن

دست نوشته دست دادن،就是在困难日子里会被跳过的手 دادن. ژنراتور 读取工作桌文物并输出包.

### 两种形式: قابل خواندن انسان و قابل خواندن ماشین

`handoff.md`供人类 阅读。`handoff.json`供下一个代理 加载──两者来自同一来源文物──如果它们出现分歧,以 JSON 为准──

### گزارش بازخورد 裁剪

 کامل `feedback_record.jsonl`شاید صدها تا رکورد وجود داشته باشد. فقط آخرین K را همراهی کنید. و همچنین هر رکورد خروج بدون صفر.

### 留下干净 حالت

handoff 描述工作; clean state 让工作可恢复──它们不是同一件事──如果下一个会议 开机时面对的是半截截差、代理 忘了临时文件、游离分支,以及尚未真正运行就报错的测试,那么再完美`handoff.md`همچنین هیچ ارزش ندارد. یک عامل بعدی ۱۰ دقیقه را صرف تمیز کردن یک جلسه می کند. چیزی که در آن باقی مانده است، به جای ادامه ساخت، هزینه در هر جلسه در چرخه زندگی ماموریت افزایش می یابد.

بنابراین جلسه نه در زمان عملکرد می تواند اجرا شود، بلکه در سطح کار در ژنراتور می تواند خلاصه شود، جلسه بعدی می تواند در حالت اعتماد به نفس پایان یابد.

| Check | Clean means | Dirty blocks because |
|-------|-------------|----------------------|
| Working tree | 每个变更都已 commit，或明确 stash 并附带说明 | 半截 diff 会被下一个 agent 看成有意图的工作 |
| Temp artifacts | 没有 `*.tmp`、scratch dirs、debug prints 或留下的注释块 | 游离文件会污染 diff 和下一个 agent 的 mental model |
| Tests | 绿色，或红色但在 `open_risks` 中命名了失败 | 沉默的红色 test 是下一个 session 会踩进去的陷阱 |
| Feature board | `feature_list.json` status 反映真实状态（Phase 14 · 36） | 过期 board 会把下一个 session 派去做已经完成的工作 |
| Branch | 位于预期 branch，没有 detached HEAD，没有 orphan branches | 错误 branch 会让下一个 session 的第一个 commit 落到错误位置 |

مرحله پاکسازی`clean_state.json`, در میان آنها لیست مسائلی مسدود شده است;空列表是手机生成器 写包 前要断言的前置条件――建立在脏树上的手机不是手机,而是转发混乱── دو اثر 成对出现: تمیز کردن 证明工作桌可以安全离开,handoff 证明下一个会议 知道从哪里开始──


```figure
wb-handoff-packet
```

## ساختش

`code/main.py`实现 شد:

- یک بارگر، می خواهد وضعیت، قضاوت، بررسی و بازخورد را به یک واحد تبدیل کند`WorkbenchSnapshot`
- یک`generate_handoff(snapshot) -> (markdown, payload)`函数。
- یک فیلتر، انتخاب آخرین K 条 نظرات ورودی اضافه تمام غیر صفر خروج
- يه نمایشي در کنار اسطوره نوشته شده`handoff.md`و`handoff.json`

运行它:

```
python3 code/main.py
```

输出: چاپ شده دستبند و دو سند روی دیسک

## مدل در تولید واقعی

کد کلی کلوید و OpenCode به صورت جداگانه برنامه های مختلف را ارائه می دهند؛ بسته های ساختاری در این سه مورد قرار دارند.

**Compaction 策略各不相同；packet schema 不变。**کدکس CLI POST /v1/ پاسخ ها/ کمپیکت یک نقطه AES غیر شفاف در سمت سرور است ؛`_summary`کـود کـود در زمینه                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      

**Fresh-session handoff 不是 compaction。**Compaction 延长一个会议;handoff 干净地关闭一个会议,并启动下一个── Hermes Issue #20372 的框架(2026 年 4 月) 是对的: هنگامی که فشرده سازی در محل 开始降低质量时,Agent 应写一个紧缩的交付,结束会议,并在新文中恢复──包装 让这种转换变得便宜──错误做法是直压到质量崩;修复方式是为早期的干净的交付 预留预算──

**每个 branch 和 topic 只保留一个 active handoff。**هماهنگی چند عامل بیشتر به خاطر دست دادن های قدیمی است نه به خاطر مدل های بد`branch``last_known_good_commit`و همچنین`active | superseded | archived`یکی از`status`✿ دست دادن های ثابت می شوند؛ تنها آن که فعال است در یک جلسه بعدی حرکت می کند٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

**在 50-75% context 之前收尾，不要等到撞墙。**دست نوشته مدل playbook ((CLAUDE.md + HANDOVER.md) گزارش می دهد، در جلسه در کنتکس بودجه 50-75%  پایان، نه 95٪ 时, تاثیر بهترین است.

## استفاده کن

حالت تولید:

- **Session-end hook。**زمان اجرا در کاربر 时触发生成器`outputs/handoff/<session_id>/`
- **PR template。**نشان دادن ژنراتور همچنین می تواند به عنوان یک سازمان روابط عمومی باشد.
- **Cross-agent handoff。**با استفاده از یک محصول ساخت (Claude Code) ، با استفاده از دیگری ادامه دهید (Codex)

بسته 小、规则、生成成本低──省下来的成本会随着每次会议 复利增长──

##  منتشرش کن

`outputs/skill-handoff-generator.md`ميخوام يه ژنراتور راه هاي ارتيفاكت هاي پروژه مناسب رو تولید کنم`handoff.json`برنامه

## تمرین

1. 添加一个 `assumptions_to_validate`字段,暴露构建者记录过,但评论员评分没有超过1的每个假设.
2. برای شکست دادن و عبور کردن استفاده کنید از روش های مختلف برای کوتاه کردن خلاصه ی بازخورد.
3. 加入一个 问题为人列表――一个问题进入包,而不是进入聊天消息的值是什么?
4. 让发电机 具有无效性:运行两次产生相同的包――要成立,需要什么内容保持稳定?
5. 添加一个 下一个会话预备条例节,精确列出 下一个会话 在行动前必须加载的文物

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|------------------------|
| Handoff packet | “Session summary” | 携带七个字段的生成 artifact，同时包含 markdown 和 JSON |
| Next action | “首先做什么” | 启动下一个 session 的一个具体步骤 |
| Feedback trim | “Log summary” | 最后 K 条 records 加上每个非零 exit |
| Status report | “我们做了什么” | 缺少 `next_action` 的文档；有用，但不是 handoff |
| Verdict pointer | “Receipt” | 指向 verification + review reports 的路径，用于 traceability |

## 延伸阅读

- [Anthropic，面向 long-running agents 的有效 harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- [OpenAI Agents SDK handoffs](https://platform.openai.com/docs/guides/agents-sdk/handoffs)
- [Codex Blog，Codex CLI Context Compaction：架构、配置、管理长会话](https://codex.danielvaughan.com/2026/03/31/codex-cli-context-compaction-architecture/) POST /v1/ پاسخ ها/ کمپیکت و بازگشت محلی
- [Justin3go，Shedding Heavy Memories：Context Compaction in Codex, Claude Code, OpenCode](https://justin3go.com/en/posts/2026/04/09-context-compaction-in-codex-claude-code-and-opencode)                                                                                                                                                                                                                                                              
- [JD Hodges，Claude Handoff Prompt：如何跨 Sessions 保持 Context (2026)](https://www.jdhodges.com/blog/ai-session-handoffs-keep-context-across-conversations/) CLAUDE.md + HANDOVER.md،50-75% بودجه زمینه ای
- [Mervin Praison，Managing Handoffs in Multi-Agent Coding Sessions：Fresh Context Without Losing Continuity](https://mer.vin/2026/04/managing-handoffs-in-multi-agent-coding-sessions-fresh-context-without-losing-continuity/) سیستم های توزیع شده 视角
- [Hermes Issue #20372 — compression 变得有风险时自动 fresh-session handoff](https://github.com/NousResearch/hermes-agent/issues/20372)
- [Hermes Issue #499 — Context Compaction Quality Overhaul](https://github.com/NousResearch/hermes-agent/issues/499) دستورات کدوکس CLI 中面向交付
- [Microsoft Agent Framework，Compaction](https://learn.microsoft.com/en-us/agent-framework/agents/conversations/compaction)
- [OpenCode，Context Management and Compaction](https://deepwiki.com/sst/opencode/2.4-context-management-and-compaction)
- [LangChain，Context Engineering for Agents](https://www.langchain.com/blog/context-engineering-for-agents)
- مرحله 14 · 34  ژنراتور 读取的状态文件
- مرحله 14 · 38  بسته 指向的 تایید حکم
- مرحله 14 · 39  打包进包包进
