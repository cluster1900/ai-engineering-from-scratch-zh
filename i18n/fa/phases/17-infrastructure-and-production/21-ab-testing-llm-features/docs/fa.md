# آزمون A/B LLM 功能  GrowthBook、Statsig و با احساس مسائل

> 传统 A/B Testing不是为不确定性 LLM 构建的. 关键区别:evals 回答模型能完成这项工作吗? A/B tests 回答用户意意吗?两者都必不可少;靠氛围检查 发布已结束.**Statsig**(سال 2025 سال 9 月 توسط OpenAI 以 1.1B $ 收购)  آزمایش های دنباله دار CUPED 一体化**GrowthBook** منبع باز 、خازن بومی 、بایسی + فرکانس + دنباله دار  موتور 、CUPED、SRM  بررسی ٬ بنجامینی-هچبرگ + بونفرونی 校正── انتخاب شما بستگی به اینکه آیا ترجیح داده شده است و یا نه ٬

**Type:** Learn
**Languages:** Python (stdlib, toy sequential test simulator), TypeScript
**Prerequisites:** Phase 17 · 13 (Observability), Phase 17 · 20 (Progressive Deployment)
**Time:** ~60 minutes

## هدف یادگیری
- 区分 evals(模型能完成这项工作吗) و آزمایشات A/B
- 列举三个可测试轴线(快点、模型、参数),并为每个轴线选择指标──
- توضیح CUPED、تخت های دنباله دار 和 اصلاحات مقایسه چندگانه بنیامین-هچبرگ
- 基于仓库-SQL 姿态和企业收购立场,在Statsig或 GrowthBook 之间做选择

## 问题
شما دستکاری را اصلاح کنید یک سیستم سریع است. احساس بهتر است. شما آن را منتشر کرده اید. نرخ تبدیل تغییر مانند صدا. شما مقصر شاخص. یا شما یک مدل جدید را منتشر کرده اید. اما نرخ تبدیل تغییر نکرده است. آیا مدل قدیمی شده است یا تغییر بسیار کوچک است که نمی توان آن را بررسی کرد؟ شما نمی دانید، چون شما A / B را انجام نداده اید.

Evals پاسخ می دهد که آیا مدل می تواند در یک مجموعه با برچسب ها وظایف را انجام دهد. آنها پاسخ نمی دهند که آیا کاربر ترجیح می دهد از آن ها استفاده کند. تنها یک آزمایش آنلاین کنترل شده می تواند به این سوال پاسخ دهد.

## 概念
### آزمایشات Evals در مقابل آزمایشات A/B

**Evals** 离线、带标签集合、法官( Rubric、LLM-as-judge یا人工)  پاسخ: در این توزیع ثابت،输出是否正确/ 有帮助/安全؟

**A/B test** 在线、真实用户、随机分配──回答: آیا تغییرات جدید باعث افزایش شاخص های کلیدی سطح کاربر شده است؟

两者都需要──Evals 在曝光前捕捉回归;A/B 在上线后确认产品影响──

### چه چیزی را آزمایش کنید

1. **Prompt engineering** 措辞、系统-prompt 结构、示例──指标: نرخ موفقیت وظایف、用户留存、成本/请求──
2. **Model selection** GPT-4 در مقابل GPT-3.5-Turbo در مقابل Llama-OSS──指标: دقت(任务) + هزینه/تطلب + تاخیر P99──多目标──
3. **Generation parameters** درجه حرارت top-p max_tokens  شاخص: وظیفه مشخص

### CUPED  方差降低

آزمایشات کنترل شده با استفاده از داده های پیش از آزمایش. در مقایسه با زمان بعد، پیش بازگشت به زمان قبل.

实现:Statsig و GrowthBook تمام شده است.

### آزمایشات دنباله دار

经典 A/B 假设固定样本量──序列测试(peek-and-decide) 在重复查看时控制错误阳性率──始终有效的序列程序──mSPRT、Howard's confidence sequences) 让你在明确赢家出现时提前停止──

### وزن بیشتر

در 95% اعتماد زیر اجرا 20 تست A / B، به دلیل تصادف یک مثبت نادرست ایجاد می شود.

### عدم مطابقت نسبت نمونه SRM 

hash تخصیص کاربر را به طور خودکار به متغیر توزیع می کند. اگر 50/50 切分实际得到 47/53,说明某处坏SRM چک会标记它.

### Statsig vs GrowthBook

**Statsig**:
- توسط OpenAI با ارزش 1.1 میلیارد دلار خریداری شده است
- آزمایشات دنباله دار CUPED  جمعیت های بازداشت شده
- همگونی: پرچم های ویژگی + آزمایش + مشاهده ای
- بهترین مناسب: تیم می خواست محصول را بسته بندی کند و نمی خواست مالکیت OpenAI را داشته باشد.

**GrowthBook**:
- منبع باز (MIT) ؛خازن اصلی (درسته از Snowflake/BigQuery/Redshift 读取)
- 多种引擎:بایسی,تفرق,تسلسل
- CUPED、SRM、Bonferroni、BH اصلاحات。
- خود میزبان یا ابر مدیریت شده
- 最适合:خازن-SQL 团队,数据团队控制指标层,希望使用OSS──

### عدم قطعیت باعث می شود که عملکرد آمار پیچیده شود

به همین ترتیب، نتایج مختلف تولید خواهد شد. محاسبه های قدرت سنتی فرض می شود.

### نتایج واقعی پرونده

- مدل پاداش چت بوت 变体: +70% 对话长度 +30% 留存
- خط های موضوعی بعدی: عملکرد پاداش 优化后 +1% CTR
- Khan Academy Khanmigo: در اطراف تاخیر و نرخ دقت ریاضی وزن دوام ادامه دارد

### عکس: با احساس بالا

هر مهندس ارشد می تواند یک عملکرد را به دلیل احساس بهتر و بدون A/B منتشر کند. بیشتر آنها باعث می شوند که چندین ماه بدون توجه به شاخص محصول، عملکردی به کار گرفته شود.

### باید شماره ی یادت باشه

- Statsig 被 OpenAI 收购: $1.1B,2025 年 9 月。
- کتاب رشد: منبع باز MIT;Bayesian + Frequentist + Sequential
- CUPED 方差降低30-70%
- LLM غیر مشخص → +30-50% 样本量缓冲──


```figure
mx-sequential-test
```

## استفاده کن
`code/main.py`模拟一个带有固定边界和序列边界的序列A/B آزمون――展示序列 如何让你提前停止――

## تحویلش بده
本课生成 `outputs/skill-ab-plan.md`◊ تغییر ویژگی های مشخص شده ٬حمله کاری٬سلسلسل پایه٬ انتخاب سیستم عامل٬ دروازه٬ اندازه نمونه٬

## تمرین
1. 运行 `code/main.py`◊ برای تبدیل 3٪ برای خط پایه ٬ انتظار 5٪ ارتفاع، برای رسیدن به 80٪ قدرت  چقدر مقدار نمونه نیاز است؟
2. برای یک بیمار مراقبت های بهداشتی  نظارت در محل   مشتریان انتخاب Statsig یا GrowthBook
3. طراحی یک A/B,测试 GPT-4 در مقابل GPT-3.5 در هزینه هر بلیط حل شده
4. شما از کانال شما استفاده می کنید، اما A/B نشان می دهد -1.2 درصد تبدیل می شود.
5. 应用 CUPED, استفاده از یک توان توضیح 60% 后期方差的前期covariate(相关系数平方为 0.6) ―― محاسبه موثر-نمایش اندازه افزایش。

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Eval | “offline test” | 对模型能力的带标签集合评估 |
| A/B test | “experiment” | 面向用户的在线随机比较 |
| CUPED | “variance reduction” | 用前期回归来降低方差 |
| Sequential test | “peek-ok test” | 允许提前停止的 always-valid procedure |
| Multiple comparison | “the family error” | 运行许多测试会放大 false positives |
| Bonferroni | “tight correction” | 将 α 除以测试数量 |
| Benjamini-Hochberg | “BH FDR” | false-discovery-rate 控制，较不保守 |
| SRM | “bad split” | Sample ratio mismatch；分配 bug |
| Statsig | “OpenAI owned” | 商业一体化平台，2025 年被收购 |
| GrowthBook | “the OSS one” | MIT warehouse-native 平台 |
| mSPRT | “sequential probability ratio test” | 经典 sequential procedure |

## 延伸阅读
- [GrowthBook — How to A/B Test AI](https://blog.growthbook.io/how-to-a-b-test-ai-a-practical-guide/)
- [Statsig — Beyond Prompts: Data-Driven LLM Optimization](https://www.statsig.com/blog/llm-optimization-online-experimentation)
- [Statsig vs GrowthBook comparison](https://www.statsig.com/perspectives/ab-testing-feature-flags-comparison-tools)
- [Deng et al. — CUPED](https://www.exp-platform.com/Documents/2013-02-CUPED-ImprovingSensitivityOfControlledExperiments.pdf)
- [Howard — Confidence Sequences](https://arxiv.org/abs/1810.08240)
