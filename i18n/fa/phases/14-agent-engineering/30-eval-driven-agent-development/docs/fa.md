# Eval 驱动的代理 开发

> راهنمای انسان شناسی: از یک راه ساده شروع کنید، با ارزیابی کامل آنها را بهینه سازی کنید و فقط در زمان نیاز چندین مرحله ای را به سیستم عامل اضافه کنید. ارزیابی آخرین مرحله نیست.

**Type:** Learn + Build
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 全部内容。
**Time:** ~60 分钟

## هدف یادگیری
- در این بخش، در حال بررسی سه سطح ارزیابی است که نشان دهنده استیتیک است، تولید آنلاین و کاربرد آن است.
- توضیح ارزیابی کننده- بهینه سازنده                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       
- وصف بهترین شیوه های ۲۰۲۶:اگزین ها و کد ها در کنار هم، در CI در جریان عمل،并 به عنوان دروازه روابط عمومی قرار می گیرند.
- هر کلاس از مرحله 14 به مورد ارزیابی تولید شده متصل می شود.

## 问题
عوامل می توانند از طریق دیمو عبور کنند. آنها در تولید با شیوه ای که نمی توان پیش بینی کرد شکست می خورند. معیارها پاسخ می دهند که آیا این مدل دارای ظرفیت گسترده ای است؟

## 概念
### سه طبقه ارزیابی

1. **Static benchmarks** برای استفاده از کد SWE-bench Verified (درسی 19) 、 برای برای مرور در صفحه WebArena/OSWorld (درسی 20) 、 برای استفاده از GAIA عمومی)  برای استفاده از ابزار BFCL V4 (درسی 06)  برای استفاده از میان مدل مقایسه و بازپسین گاتینگ (درسی 06)  برای استفاده از:

2. **Custom offline evals**                                                                                                                                                                                                                                                              
   - LLM به عنوان قاضی ((Langfuse、فینکس、اوپیک  درس 24)
   - اجرا مبتنی بر ((运行 پیچ,检查测试)
   - بر اساس مسیرهای عمل، ترتیب های عمل با طلا در مقایسه با OSWorld-Human نشان می دهد که عوامل برتر طلا 1.4-2.7x)

3. **Online evals** 生产:
   - تکرار جلسه ((لنگفوز)
   - گارد ريل 触发的告警 (درسی ۱۶٬۲۱)
   - 单步成本 / 延迟跟踪 (درسی ۲۳ در طول زمان)

### ارزیابی کننده- بهینه ساز (Anthropic)

 مدار:

1. پیشنهاد کننده 生成输出
2. ارزیابی کننده  انجام قضاوت¬¬
3. 反复 تا زماني که ارزیابی کننده از دستش بره

این یک خود تصفیه پس از تعمیم است.

### 2026 بهترین شیوه ها

- با همبستگی با کد قرار دهید
- در هر PR بالا از طریق CI 运行
- 根据 ارزیابی امتیاز دروازه همگرا می شود (مثلاً  نسبت به اصلی)
- هر ريل نگهباني به يه پرونده ي تحليل داده شده
- هر条学到的规则 (ردش و تفکر و قوانین یادگیری جریان کار) همه به یک مورد شکست کشیده شده است.

### مرحله 14 رو به کار مي گيرم

در مرحله 14 بیشتر کلاس ها موارد ارزیابی را تولید می کنند.

| Lesson | 它生成的 Eval case |
|--------|------------------------|
| 01 Agent Loop | Budget-exhausted、infinite-loop guard |
| 02 ReWOO | 当 tool 失败时，Planner 能正确 replans |
| 03 Reflexion | 学到的 reflections 会在 retry 时应用 |
| 05 Self-Refine/CRITIC | Judge 通过 refined output |
| 06 Tool Use | Argument coercion 生效；unknown tools 被拒绝 |
| 07-10 Memory | Retrieval citations 与 sources 匹配；stale facts 失效 |
| 12 Workflow Patterns | 每种 pattern 都产生正确输出 |
| 13 LangGraph | Resume 精确复现 state |
| 14 AutoGen Actors | DLQ 捕获 crashed handlers |
| 16 OpenAI Agents SDK | Guardrail 在正确输入上触发 |
| 17 Claude Agent SDK | Subagent results 返回 orchestrator |
| 19-20 Benchmarks | SWE-bench Verified score、WebArena success rate、OSWorld efficiency |
| 21 Computer Use | Per-step safety 捕获 injected DOM |
| 23 OTel | Spans 发出 required attributes |
| 26 Failure Modes | Detectors 标记 known failures |
| 27 Prompt Injection | PVE 拒绝 poisoned retrievals |
| 28 Orchestration | Supervisor 路由到正确 specialist |
| 29 Runtime Shapes | DLQ 处理 N% failure |

اگه مجموعه ارزیابی شما برای هر خط آماده یک پرونده باشه، شما در حال پوشش دادن هسته مرحله 14 هستید.

### Eval 驱动开发会在哪里失败

- **没有 baseline。**没有最后的知名好的评价 无法解读──库存基线──
- **LLM-judge 没有 grounding。**قاضیان هم توهم می کنند.
- **过拟合 evals。**برای ارزیابی 优化会偏离生产实用性――دوپوزای تغییر
- **Flaky evals。**موارد غیرقابل اطمینان باعث بروز هشدارهای غلط می شود


```figure
ae-eval-three-layers
```

## ساختش
`code/main.py`یه هرنس ارزیابی است:

- 带 دسته بندی های ((برچ مارک٬ سفارشی٬ آنلاین)
- يه مامور به عنوان يه اسکرينت تحت آزمون هست
- حلقه ارزیابی کننده- بهینه ساز: پیشنهاد کنید٬ قضاوت کنید٬ تا عبور کنید یا حداکثر دورها را به دست آورید٬
- دروازه CI:汇总 گذر نرخ + با بازپسین خط پایه

运行它:

```
python3 code/main.py
```

输出: هر پرونده از دست دادن/فاش شدن٬ پرچم بازگشت٬ حکم دروازه CI٬

## استفاده کن
- در مورد ارزیابی در repo مشابه با کد عامل نوشته شود.
- از طریق CI در هر PR 上运行它们.
- در زمان بازپسین، اجازه دهید که شکست بخورید.
- در حال تغییر در زمان
- هر شکست تولیدي به يه پرونده جديد مرتبط ميشه

## تحویلش بده
`outputs/skill-eval-suite.md`برای یک محصول عامل 构建三层 eval suite,包含 CI gate 和 بازگشت ردیابی

## تمرین
1. يه پرونده ي تصويري که موفق به تصويريش نشده رو بنويس
2. برای دامنه شما یک عنوان شامل سه ابعاد (واقع،نمایش، دامنه) را بسازید.
3. به سویت ارزیابی  وارد CI شود  در >=5% بازگشت 
4. 添加轨迹-کارآمدتی متریک:کارگری 相比 طلا轨迹 走过多少步?
5. هر کلاس از مرحله 14 را به یک مورد ارزیابی در سوئت خود بازتاب کنید.

## 关键术语
| Term | 人们常说 | 实际含义 |
|------|----------------|------------------------|
| Static benchmark | “Off-the-shelf eval” | SWE-bench、GAIA、AgentBench、WebArena、OSWorld |
| Custom offline eval | “Domain eval” | 面向你的产品形态的 LLM-as-judge / exec / trajectory |
| Online eval | “Production eval” | Session replay、guardrail alerts、cost/latency tracking |
| Evaluator-optimizer | “Propose-judge-refine” | 迭代直到 judge 通过 |
| CI gate | “Merge blocker” | 在 eval regression 时让 build 失败 |
| Baseline | “Last-known-good” | 用于检测 regression 的 reference score |
| Trajectory efficiency | “Steps over gold” | Agent step count 除以 human expert minimum |

## 延伸阅读
- [Anthropic, Building Effective Agents](https://www.anthropic.com/research/building-effective-agents)  از ساده شروع، با ارزیابی 优化
- [OpenAI, SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/) 精选 معیار
- [Berkeley Function Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html) معیار استفاده از ابزار
- [Langfuse docs](https://langfuse.com/) 实践中的 ارزیابی ها + تکرار جلسه
