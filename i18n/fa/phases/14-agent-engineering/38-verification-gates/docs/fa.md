# دروازه های تأیید

> نماینده نمی تواند کار خود را برای تکمیل نشان دهد. دروازه تایید خواهد خواند دامنه قرارداد. گزارش گزارش بازخورد و قوانین و تفاوت، و به یک سوال پاسخ دهد: آیا این کار واقعاً انجام شده است؟ اگر دروازه بگوید که انجام نشده است، پس هر چه گفت و گفت، انجام نشده است.

**Type:** Build
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 · 33 (Rules), Phase 14 · 36 (Scope), Phase 14 · 37 (Feedback)
**Time:** ~55 分钟

## هدف یادگیری
-                                                                                                                                                                                                                                                               
- گزارش قانون، گزارش دامنه، گزارش بازخورد و تفاوت ها به یک حکم تبدیل می شود.
-                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              `verification_report.json`
- تا وقتي که هيچ شکستي در مورد شدت بلوک وجود داشته باشه، بدون استثنا از انجام اين کار رد ميشه

## 问题
عوامل 太容易宣称成功──三种失败形态最常见:

-  به نظر می رسد اشتباه نیست. مدل خودش را متفاوت می خواند، سپس تشخیص می دهد که درست است.
- 测试通过了──说得很自信──但没有测试实际运行的记录──
-  رضایت از پذیرش  معیار پذیرش به اندازه کافی آسان توضیح داده می شود تا هر چیزی که به عنوان انجام شده باشد، تمام شود.

راه حل اصلاح کردن workbench یک دروازه تأییدیه است، آن را می خواند 代理 已生成的文物并作出判断── دروازه 是确定性的── دروازه 受版本控制 管理── دروازه 接入 CI──agent 无法它──

## 概念
```mermaid
flowchart TD
  Diff[Diff] --> Gate[verify_agent.py]
  Scope[scope_report.json] --> Gate
  Rules[rule_report.json] --> Gate
  Feedback[feedback_record.jsonl] --> Gate
  Gate --> Verdict[verification_report.json]
  Verdict --> Pass{passed?}
  Pass -- yes --> Review[Reviewer Agent]
  Pass -- no --> Refuse[refuse done + surface to human]
```

### دروازه 检查什么

| Check | Source artifact | Severity |
|-------|-----------------|----------|
| 所有 acceptance commands 都已运行 | `feedback_record.jsonl` | block |
| 所有 acceptance commands 都以零退出码结束 | `feedback_record.jsonl` | block |
| Scope check 没有 forbidden writes | `scope_report.json` | block |
| Scope check 没有 off-scope writes | `scope_report.json` | block or warn |
| 所有 block-severity rules 都通过 | `rule_report.json` | block |
| feedback 中没有 `null` exit codes | `feedback_record.jsonl` | block |
| Touched files 匹配 `scope.allowed_files` | both | warn |

`warn`پیدا کردن 会给判决 添加注释`block`پیدا کردن 会阻止 `passed: true`

### 确定性، نه احتمال性

برای مجموعه ای از آثار هنری مشابه، هر بار باید حکم مشابهی را تولید کند.

### یک گزارش، یک مسیر

هر کاري که انجام بشه، دروازه شهر يه کاري ميکنه`verification_report.json`, نوشتن`outputs/verification/<task_id>.json`✿CI 消费同一个路──使用不同路的多个门 会分叉真理源──

### 无例外拒绝

یافته های شدت بلاک نمی توانند توسط عامل رد شوند. آنها فقط توسط انسان رد می شوند و باید ثبت شوند.`override_reason`و`overridden_by`آدرس کاربر: ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽ ▽


```figure
wb-gate-sequence
```

## ساختش
`code/main.py`实现:

- هر بارنده وارد کننده آثار هنری، همه در استوب محلی، این کلاس را شامل می کند.
- یک`verify(task_id, artifacts) -> VerdictReport`عملکرد خالص
- یک پرینتر، نشان دادن نتایج هر چک و موفقیت نهایی
- سه سناریوی وظیفه ی دمو: پاک شدن گذر، غیبت در محدوده، عدم پذیرش

运行它:

```
python3 code/main.py
```

输出: سه گزارش حکم، هرکدوم به نوشته کنار نگهداري شده

## مدل تولید در صحنه واقعی

پنج الگويي که دروازه رو از يه شغل ديگه اي بلند ميکنن

**Defense-in-depth，而不是 single gate。**کُک پیش از تعهد → چک وضعیت CI → کُک پیش از ابزار authz → کُک قبل از ادغام٬ هر یک لایه هستند قطعی، بنابراین ناکامی در یک لایه می تواند به دست آید٬ کُک قبل از تعهد می تواند از دست رفته باشد٬ زیرا با مهارت های طرف مدل متفاوت است٬ و وابسته به عامل نیست٬ به دستورالعمل ها پیروی می کند٬ کُک تایید در CI واقع در سطح ٬ کُک قبل از ادغام واقع می شود٬

**通过确定性 check 做 defense，model-judge 只处理细微差别。**ترکیب استاندارد های ترکیبی 2026 Anthropic:可验证 پاداشها (تسلیم های واحد، چک های طرح، کد خروج) پاسخ code 是否解决了问题?LLM rubrics 回答 code 是否可读、安全、符合风格?gate 运行第一类;reviewer(Phase 14 · 39)运行第二类──混用它们会让信号塌──

**签名 override log，而不是 Slack threads。**هر بار که شهر رو رد کنم`outputs/verification/overrides.jsonl`中输出一行,包含:تایمستامپ,کود پیدا کردن,سبب,موقع کاربر,کمیته HEAD فعلی,

**将 coverage floor 作为一等 check。** `coverage_report.json`-موقع اينه که يه نفر وارد بشه`coverage_floor`(به طور پیش فرض 80٪ چک کنید. اگر پوشش آزمایشات کمتر از سطح باشد، یا از سطح یک بار ادغام کمتر از 1 درصد باشد، دروازه شکست می خورد.

**`--strict` mode 会将 warns 提升为 blocks。**برای بخش های باز کردن، روابط عمومی در حال جلوگیری از کشتی یا درگیری پس از حوادث،`--strict`هر هشدار رو به شکست سخت میذارم. این پرچم به اساس اختیاری شاخه نیست.

## استفاده کن
الگوهای تولید:

- **CI step。** `verify_agent`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`passed: true`، حفاظت از ادغام مي خواد رد بشه
- **Pre-handoff hook。**.وقت اجرا مامور در تولید دست دادن سند
- **Manual triage。**وقتی که یک عامل موفق و انسان شک می کند، اپراتورها گزارش می خوانند.

دروازه جریان میز کاری است در وسط حاشیه تصمیم گیری.

## تحویلش بده
`outputs/skill-verification-gate.md`به یک پروژه خاص متصل شوید: چه دستوراتی برای پذیرش وارد می شوند، چه قوانین برای بلوک سختگیرانه هستند، چه نوشته های خارج از محدوده هستند، تحمل می شوند، از دفترچه حسابرسی عبور می کنند، چگونه ذخیره می شوند.

## تمرین
1. 添加一个 `coverage_floor`چک:کمانده تست  باید گزارش پوشش را تولید کند و حداقل به 80٪ برسد.
2. 支持 `--strict`حالت هرکدوم`warn`提升为`block` ثبت حالت سخت 适合作为默认值场景──
3. 让 gate به جز JSON 之外还生成 Markdown خلاصه٬论证 哪些领域应属于总结٬
4. 添加一个 `time_since_last_human_touch`چک:پیچ زدن کلید انسان  پس از 60 ثانیه ویرایش تمام فایل ها، از پرچم های خارج از محدوده آزاد هستند
5. در محصولات شما، عامل واقعی تفاوت در دروازه کار... چند تا یافته واقعی است، چقدر صدا؟ دروازه نیاز دارد در کجا رشد کند؟

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Verification gate | “阻止事情的 check” | 作用于 workbench artifacts 的确定性函数，生成 pass/fail verdict |
| Block severity | “Hard fail” | 会阻止 `passed: true` 并要求签名 override 的 finding |
| Override log | “我们为什么放行它” | 带有 reason 和 user id 的签名条目，由 review 审计 |
| Acceptance command | “证明” | 一个 shell command，其零退出码就是 `done` 的含义 |
| One report path | “Source of truth” | `outputs/verification/<task_id>.json`，由 CI 和 humans 共同消费 |

## 延伸阅读
- [Anthropic, Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- [OpenAI Agents SDK guardrails](https://platform.openai.com/docs/guides/agents-sdk/guardrails)
- [microservices.io, GenAI dev platform: guardrails](https://microservices.io/post/architecture/2026/03/09/genai-development-platform-part-1-development-guardrails.html) پیش از تعهد و دفاع عمیق بین CI
- [ICMD, The 2026 Playbook for Agentic AI Ops](https://icmd.app/article/the-2026-playbook-for-agentic-ai-ops-guardrails-costs-and-reliability-at-scale-1776661990431) دروازه تصویب 阶梯(مصطلح → مجوز → اتومبیل زیر سن)
- [Type-Checked Compliance: Deterministic Guardrails (arXiv 2604.01483)](https://arxiv.org/pdf/2604.01483) Lean 4  به عنوان دروازه گیری تعیین کننده  的上界
- [logi-cmd/agent-guardrails — merge gate 规范](https://github.com/logi-cmd/agent-guardrails) دامنه + دروازه های آزمایش جهش
- [Guardrails AI x MLflow](https://guardrailsai.com/blog/guardrails-mlflow) اعتبارگرهای تعیین کننده  به عنوان CI 评分器
- [Akira, Real-Time Guardrails for Agentic Systems](https://www.akira.ai/blog/real-time-guardrails-agentic-systems) ابزار 调用前/后的 دروازه
- مرحله 14 · 27  دفاع های تزریق سریع ((گیت از زوج مخالف)
- مرحله 14 · 36  این دروازه اجرای دامنه قرارداد
- مرحله 14 · 37                                                                                                                                                                                                                                                             
- مرحله 14 · 39  دروازه دست به طرف بازرس
