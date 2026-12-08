# متریکهای تعبیر  TTFT、TPOT、ITL、Goodput、P99

> 五个指标决定一次推断部署 是否正常工作──TTFT 是预填 加队加网络──TPOT((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((

**Type:** 学习
**Languages:** Python（stdlib，玩具版 percentile calculator 和 goodput reporter）, TypeScript
**Prerequisites:** Phase 17 · 04（vLLM Serving Internals）
**Time:** 约 60 分钟

## هدف یادگیری
- 精确定义 TTFT、TPOT、ITL、E2E、roughput 和 goodput,并指出每个指标测量组件──
- توضیح اینکه چه معنی دارد برای خدمات LLM برای آمار اشتباه و همچنین چگونه برای خواندن P50/P90/P99
- 构建 یک SLO چند محدودیت ((مثلا TTFT<500 ms و TPOT<15 ms و E2E<2 s) ،并根据此计算 goodput──
- در این باره در مورد دو ابزار مرجعی که در یک زمان کار می کنند، در مورد TPOT قضاوت نمی کنند، توضیح می دهد که چرا.

## 问题
 تولید ما 15,000 توکن در هر ثانیه است. 那又怎么样؟ اگر 40٪ از درخواست های پایان تا پایان بیش از 2 ثانیه باشد، کاربر جلسه را ترک کرده است.

تعبیر دارای چندین تاخیر 轴، هر轴 از ناکامی هر روش متفاوت است. پیش فرض محدود به محاسبه است،并随 سریع طول  گسترش. decode محدود به حافظه است،并随 دسته بندی  گسترش.

## 概念
### TTFT  زمان برای اولین توکن

`TTFT = queue_time + network_request + prefill_time`

وقتی پرامپت ها 很长时,预填占主导──在 H100 上运行的 Llama-3.3-70B FP8 中, یک پرامپت 32k نیاز به 800 ms خالص پرامپت دارد──排列时间是负载下调度器行为──网络请求是包含 TLS的电线时间──TTFT 是用户在任何内容流 返回之前看到的延迟──

### TPOT / ITL  تاخیر بین توکن ها

مثل يه مقدار اسم هاي زيادي داره`TPOT`(زمان هر توکن خروجی)`ITL`(متناظر بین توکن ها)`decode latency per token`تا هم همین چیزی بود. تا هم اولین توکن بود. تا هم بعد از آن، تا هم زمان پخش شد.

`TPOT = (decode_forward_time + scheduler_overhead) / tokens_produced`

در یک همراه با پر کردن پیشکش شده Llama-3.3-70B H100 استیک بالا، TPOT متوسط ≈ 7 ms.

### تاخیر E2E

`E2E = TTFT + TPOT * output_tokens + network_response`

对于长输出(>500 توکن),E2E توسط TPOT 主导──对于带长提示的短输出,E2E توسط TTFT 主导──报告按输出长度分组的 E2E──

### درایو

`throughput = total_output_tokens / elapsed_time`

聚合指标―― بهت میگه کارکرد ناوگان―― نمیتونم بهت بگم که حالت سلامتی تنها درخواست شده ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ ـ

### خوب بود  شما واقعا نگران شاخص

`goodput = fraction of requests meeting (TTFT <= a) AND (TPOT <= b) AND (E2E <= c)`

SLO یک محدودیت چندگانه است. تنها زمانی که هر محدودیت برآورده می شود، یک درخواست فقط خوب است. بهترین نتیجه این است. برخی از مقالات و داشبورد ها به میزان خوبی تولید می کنند.

تا سال 2026، Goodput به عنوان ارائه شده MLPerf Inference v6.0 و همچنین ارائه دهندگان پلت فرم AI  داخلی SLA ردیابی در حال استفاده است.

### چرا این مطلب را اشتباه می شماریم؟

توزیع تاخیر LLM در یک دسته از کدهای پاکت، اگر یک درخواست طولانی از تکمیل قبلی باشد، ممکن است TPOT 500 توکن در حدود 7 ms باشد، در حالی که TPOT 20 توکن در حدود 60 ms باشد. متوسط TPOT 9 ms است.

始终报告三元组(P50、P90、P99) ◦ برای تجربه کاربر،P99 تنها شاخصی است که باید بهینه سازی کنید٬٬

### شماره مرجع  TRT-LLM 上的 Llama-3.1-8B-Instruct,2026

- متوسط TTFT: 162 ms
- متوسط TPOT: 7.33 ms
- متوسط E2E: 1,093 ms
- P99 TPOT: 取决于 پیکربندی پر کردن قطعه ای، معمولا بین 10-25 ms تغییر می کند.

اینها نقاط مرجع منتشر شده توسط NVIDIA هستند. آنها با اندازه مدل نمایش داده می شوند.

### دام اندازه گیری

دو ابزار مرجع مورد استفاده در سال 2026 در یک زمان مشابه در مقایسه با TPOT نتایج متفاوتی را ارائه می دهند:

- **NVIDIA GenAI-Perf**: در ITL 计算中排除 TTFT──ITL از توکن 2 开始──
- **LLMPerf**:包含 TTFT──ITL از توکن 1 开始──

 برای یک TTFT برای 500 ms ٬ 100 توکن خروجی ٬ کل کد گذاری برای 700 ms  گزارش`ITL = 700/99 = 7.07 ms`,LLMPerf  گزارش`ITL = 1200/100 = 12.00 ms`✿ ابزار انتخاب می کند که اعداد را تغییر دهد✿

始终说明使用了哪个工具──始终发布定义──

### ساخت یک SLO

مدل 70B چت مصرف کننده در سال 2026:

- TTFT P99 <= 800 ms¬
- TPOT P99 <= 25 ms。
- برای <300-Token 输出,E2E P99 <= 3 ثانیه
- هدف تولید خوب >=99%

SLO های شرکت می توانند TTFT را به شدت دریافت کنند (۲۰۰ تا ۴۰۰ ms) و E2E را گسترش دهند.

### چگونه اندازه گیری کنیم

- 运行真流量 یا واقعی مصنوعی `--mean-input-tokens 800 --stddev-input-tokens 300 --mean-output-tokens 150`)
- هدف اجرا معیار 2x هم زمان بالا است.
- 运行 30-50 بار تکرار،对合并样本取百分点――
- 发布时包含 ابزار نام٬ نسخه ابزار٬ مدل٬ سخت افزار٬ رقابت٬ توزیع فوری٬


```figure
throughput-latency
```

## استفاده کن
`code/main.py`یک ماشین حساب خوب تولید می کند، توزیع تاخیر مصنوعی تولید می کند، SLO را اعمال می کند،并 محاسبه خوب تولید می کند.

.[Inside an LLM Serving GPU](https://aiengineeringfromscratch.com/inside-an-llm-serving-gpu?users=1)دستگاه نشان می دهد که هر یک از توکن های نویڈیا L4 در هر مرحله از تولید از کجا می آید. یک مرحله از رمزگذاری برای خواندن وزن 16.41 جی بی / ثانیه، در 300 جی بی / ثانیه حداقل نیاز به 54.7 ms است.

## تحویلش بده
本课会生成 `outputs/skill-slo-goodput-gate.md`◊ به یک بار کاری و SLO تعیین می شود، این یک دستور کار معیاری برای CI / CD را تولید می کند، با استفاده از گودپوت و نه تولید برای انتشار دروازه.

## تمرین
1. 运行 `code/main.py` تولید با 1 درصد ذره پکیک توزیع شده  وقتی شما P99 TPOT را از 30 ms  تنگ به 15 ms 时، خوب بودن  چگونه تغییر می کند؟
2. 某 فروشنده 引用 Llama 3.3 70B H100 上 15,000 توک/س──在相信之前,应提出哪三个问题?
3. چرا از قبل از توليد قطعه اي مي توان از P99 TPOT محافظت کرد اما نمی توان از TPOT متوسط محافظت کرد؟
4. برای دستیار صوتی  ساخت یک SLO مصرف کننده ((اولین توکن شنیده می شود، نه خوانده می شود)
5. 阅读LLMPerf README 和 GenAI-Perf دوکس.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| TTFT | “time to first token” | Queue + network + prefill；在长 prompts 下由 prefill 主导 |
| TPOT | “time per output token” | 首个 Token 之后每个 Token 的 memory-bound decode 成本 |
| ITL | “inter-token latency” | 在大多数工具中与 TPOT 相同（不是全部，见 GenAI-Perf） |
| E2E | “end to end” | TTFT + TPOT * output_len；再加上 response-side network |
| Throughput | “tok/s” | Fleet efficiency；没有 latency percentiles 时没有意义 |
| Goodput | “SLO-met rate” | 同时满足每个 SLO constraint 的请求比例 |
| P99 | “tail” | 百分之一最差情形 latency；用户体验指标 |
| SLO multi-constraint | “the joint” | 三个 latency bounds 的 AND；只要违反任意一个，请求就失败 |
| GenAI-Perf vs LLMPerf | “the tool trap” | 工具对 ITL 是否包含 TTFT 的定义不一致 |

## 延伸阅读
- [NVIDIA NIM — LLM Benchmarking Metrics](https://docs.nvidia.com/nim/benchmarking/llm/latest/metrics.html) TTFT、ITL、TPOT 权威定义──
- [Anyscale — LLM Serving Benchmarking Metrics](https://docs.anyscale.com/llm/serving/benchmarking/metrics) 替代定义与测量配方──
- [BentoML — LLM Inference Metrics](https://bentoml.com/llm/inference-optimization/llm-inference-metrics) واقعا در حال اجرا بالا از اندازه گیری کاربردی
- [LLMPerf](https://github.com/ray-project/llmperf) بر اساس معیار منبع باز ری
- [GenAI-Perf](https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/client/src/c++/perf_analyzer/genai-perf/README.html) ابزار معیار NVIDIA
- [MLPerf Inference](https://mlcommons.org/benchmarks/inference-datacenter/) صنعت پذیرفته شده  بر اساس معیار خوب بودن
