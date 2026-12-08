# بازرس: مدیر ساخت و ساز و نشانگر جدا

> 写代码的代理 不能给它打分──评论家是第二循环,使用不同的系统提示、不同的目标,并且对构建者 产生的所有内容只读访问权限──之间的间隔,是大部分可靠性所在──

**Type:** Build
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 · 38 (Verification Gate)
**Time:** ~55 分钟

## هدف یادگیری
- توضیح بده چرا یه مامور نمیتونه به طور قابل اعتماد کار خودش رو بررسی کنه
- 构建一个审查员代理 循环,它消费构建器文物,并输出结构化审查报告――
- 编写一个评论员条目,根据具体维度评分,而不是凭感觉――
- قرار دادن بازرس به میز کار، اجازه دادن به بازبینی مصنوعی

## 问题
شما اجازه دهید یک عامل یک خطا را اصلاح کند. آن چهار پرونده را ویرایش کرد، آزمایش را اجرا کرد، و گزارش را تکمیل کرد.`passed: true`دو روز بعد متوجه شدي که اين اصلاحات نصف اشتباهه و نه درست

پذیرش ضروری است، اما به اندازه کافی نیست. بررسی کننده می پرسد قبول نمی تواند این سوال را مطرح کند: آیا این مسئله را درست حل کرده است؟ آیا این موضوع بدون توضیح دامنه را گسترش داده است؟ آیا این فرضیه را که باید مورد سوال قرار گیرد ثبت کرده است؟ آیا این اجازه می دهد تا میز کار در جلسه بعدی قابل دسترسی باشد؟

## 概念
```mermaid
flowchart LR
  Builder[Builder Agent] --> Artifacts[diff + state + feedback + verdict]
  Artifacts --> Reviewer[Reviewer Agent]
  Reviewer --> Rubric[reviewer_checklist.md]
  Reviewer --> Report[review_report.json]
  Report --> Human[Human Sign-Off]
```

### عنوان بازرس

پنج ابعاد، هر ابعاد از صفر تا دو است

| Dimension | Question |
|-----------|----------|
| Problem fit | 这个变更是否解决了任务所陈述的问题，而不是相近的问题？ |
| Scope discipline | 编辑是否限制在 contract 内，或者 contract 的扩展是否是有意为之？ |
| Assumptions | 所有隐藏 assumptions 是否都写在了某个可 review 的地方？ |
| Verification quality | acceptance command 是否真的证明了目标，还是只证明了一个更弱的版本？ |
| Handoff readiness | 下一个 session 是否能从当前状态干净地接手？ |

总分 10 分──低于 7 分是软失败;低于 5 分,或任一维度为 0 分,是硬失败──

### بازرس نقش مستقل است نه مدل مستقل

شما می توانید با مدل مشابه با سازنده استفاده کنید 运行评论器──关键约束是角色分离: سیستم های مختلف prompt、输入 های مختلف、对差 没有写权──姿态的变化就是信号的变化──

### بازنگری 不能编辑 تفاوت

بررسی کننده 读取 diff、state、feedback、verdict。 آن را یک گزارش نوشت。 آن را اصلاح نمی کند diff。 اگر گزارش می گوید修复这个,下一轮建设者转去做修复;reviewer 回到 review。混合角色会破坏这个段间隔。

### نسبت به عنوان بازرس با دروازه تأیید

دروازه(فاز 14 · 38) بررسی قطعیت facts: قبول یا نه اجرا٬ قوانین یا نه منظور٬ دامنه یا نه نگه داشتن٬ بررسی کننده انجام قطعیت قضاوت: آیا این کار درست است٬ آیا اسناد ثبت٬ هاندوف یا نه قابل استفاده٬ هر دو مورد نیاز٬


```figure
wb-builder-marker
```

## ساختش
`code/main.py`实现:

- یک`ReviewerInputs`کلاس داده ها، به استفاده از بازرس 读取的文物──
- یک امتیاز دهنده rubric، هر dimension یک تابع. هر تابع هستند مشخصی و برای کلاس استفاده از stub درجه.
- یک`review_report.json`نویسنده، حاوی پنج分数٬总分和判决`pass``soft_fail``hard_fail`)
- دو مورد دمو: یک تغییر خالص، و یک تغییر درست، مشکل اشتباه

运行:

```
python3 code/main.py
```

输出: دو گزارش بررسی 写入磁盘, و در کنسول نمایش یک张维度分数表

## مدل تولید در صحنه واقعی

证据如下:Cloudflare در سیستم بررسی کد هوش مصنوعی در ماه آوریل سال 2026 ، در 30 天内跨 5,169  repos、48,095  merge درخواست 运行 131,246 بار بررسی٬ بررسی 完成时间中位数为 3 分 39 秒── حداکثر هفت بازرس متخصص ((امنیت٬ عملکرد٬ کیفیت کد٬ اسناد٬ مدیریت انتشار٬ موافقت٬ کد مهندسی)) در بررسی هماهنگ کننده 下并行运行، توسط هماهنگ کننده مدل 去重发现 并判断严重¬¬¬ درجه بالا 仅保留 هماهنگ کننده؛ متخصصان 运行在更便宜的层上.

چهار الگوی برای انجام عملیات بزرگ

**Specialist pool, not one big reviewer.**برای repos های انفرادی برای مثال، یک با 5 维 Rubric Reviewer 足够── یک بار که کد پایه دارای سطوح امنیتی-کریتیکی、کارایی-کریتیکی 和 doc،就分成 فوری 更小的专家──协调员做去重;专家 从不运行完整 rubric──模型层分离也自然形成:便宜的专家,昂贵的协调员──

**Bias mitigation as design requirement, not optimization.**قاضیان LLM 会表现出四类稳定偏见(Adnan Masood,2026年 4 月):偏见 موقعیت ((GPT-4 在 (A,B) 与 (B,A) 排序上约40%不一致) 变态偏见(更长输出有约15% امتیاز افراط زر) 自我偏好( قاضیان 偏好同一模型家族的输出) 权威性( قاضیان 会高估对知名作者的引用) 缓解方式:同时评估两种排序,只计算一致获胜;使用明确奖励简洁度 1-4 مقیاس;跨模型家庭 轮换 قاضیان;评分前移除作者姓名.

**Calibration set, not vibes.** آماده کردن مجموعه ای شامل 10-20 وظیفه تاریخی٬ و دارای مجموعه ای از حکم های صحیح شناخته شده٬ هر تغییر سریع  پس از همه اجرا بازرس٬ اگر مطابقت با سابقه تاریخی کمتر از 80٪ باشد، rubric در حال انتشار بازرس٬ پیش نیاز به اصلاح٬ هر تیم در نهایت دوباره کشف این نکته را؛ بهترین راه برای شروع به انجام این کار٬

**Hybrid norm with the gate.**دروازه تایید(فاز 14 · 38) پردازش بررسی تعیین کننده ((قبل کردن یا نه اجرا٬ تست ها یا نه از طریق٬ دامنه یا نه حفظ)٬ بررسی کننده  پردازش واژه های معاینه (((این که آیا درست است یا نه)) ، فرضیه ها یا نه ثبت٬ هاندوف یا نه قابل استفاده)٬ راهنمایی های انسان شناسی ۲۰۲۶ 明确 تاکید بر این تقسیم بندی: نگذار بازرس 重做 gate 已证明的事。

## استفاده کن
الگوهای تولید:

- **Claude Code subagents.**بررسی کننده زیرنویس در ساختاری 关闭任务后运行.
- **OpenAI Agents SDK handoffs.**سازنده در زمان تکمیل وظیفه اش دستش را به بازرس می دهد. بازرس می تواند با لیست یافته ها اش را به انسان بدهد.
- **Two-model pairing.**تعمیر کننده 运行在更快、更便宜的模型 上。 بررسی کننده 运行在更强的模型 上, استفاده از更小文本, تمرکز قضاوت。

وقتی انسان ها نمی توانند هر بررسی را به صورت شخصی انجام دهند، دوین چشم بیرون می آید.

## تحویلش بده
`outputs/skill-reviewer-agent.md`生成一个项目专用评论员条目、一个连接构建器文物的评论员代理 stub,以及与验证门的集成,让人工评论从书面报告开始,而不是从空白页开始――

## تمرین
1. 添加第六个与你的产品域相关维度――说明为什么它没有现有五维度吸收――
2. استفاده از دو نوع مختلف از سیستم درخواست ها (ترس 、verbose) را انجام می دهد بررسی کننده. کدام نوع تولید می کند گزارش انسانی؟
3. برای هر اندازه اضافه`confidence`◊ در کمترین سطح اعتماد  0.6 时، از انتشار گزارش انکار شد
4. 构建 یک مجموعه کالیبراسیون: 10 个带有已知正确判决的历史任务 close-outs 对它们运行审查者 它在哪里与历史记录不一致?
5. 添加一个请求更多证据 供应: بررسی کننده می تواند در评分前要求构建者 运行某特定测试――合适的后退是什么,才能避免循环?

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Reviewer rubric | “Checklist” | 五维 0-2 评分，每个维度都有一个书面问题 |
| Soft fail | “Needs revisions” | 总分低于 7；builder 获得需要处理的 findings |
| Hard fail | “Reject” | 总分低于 5，或任一维度为 0；暂停并呈现给 human |
| Role separation | “Different prompt” | 同一个 model 可以承担两个角色；关键约束是 inputs 和 posture |
| Confidence floor | “Don't ship low-signal reports” | 当 rubric 不确定时，拒绝输出 verdict |

## 延伸阅读
- [OpenAI Agents SDK handoffs](https://platform.openai.com/docs/guides/agents-sdk/handoffs)
- [Anthropic Claude Code subagents](https://docs.anthropic.com/en/docs/agents-and-tools/claude-code/sub-agents)
- [Cloudflare, Orchestrating AI Code Review at Scale](https://blog.cloudflare.com/ai-code-review/) 7 个专家 +协调员 架构,30 天 131k 次 اجرا
- [Agent-as-a-Judge: Evaluating Agents with Agents (OpenReview / ICLR)](https://openreview.net/forum?id=DeVm3YUnpj) معیار DevAI،366 نیاز به راه حل های سلسله مراتبی
- [Adnan Masood, Rubric-Based Evaluations and LLM-as-a-Judge: Methodologies, Biases, Empirical Validation](https://medium.com/@adnanmasood/rubric-based-evals-llm-as-a-judge-methodologies-and-empirical-validation-in-domain-context-71936b989e80) 4 نوع تعصب و راه حل
- [MLflow, LLM-as-a-Judge Evaluation](https://mlflow.org/llm-as-a-judge) با استفاده از ابزار تولید از جداسازی سازنده/مقدر
- [LangChain, How to Calibrate LLM-as-a-Judge with Human Corrections](https://www.langchain.com/articles/llm-as-a-judge) جریان کار تنظیم شده برای کالیبریشن
- [Evidently AI, LLM-as-a-judge: a complete guide](https://www.evidentlyai.com/llm-guide/llm-as-a-judge)
- [Arize, LLM as a Judge — Primer and Pre-Built Evaluators](https://arize.com/llm-as-a-judge/)
- مرحله 14 · 05  خود تصحیح و انتقاد
- مرحله 14 · 30  توسعه عامل Eval-driven (جنیتر مجموعه کالیبریشن)
- مرحله 14 · 38  بازرس 读取的验证网
- مرحله 14 · 40  گزارش بازرس 输入的交付包
