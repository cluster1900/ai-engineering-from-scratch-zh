# آزمون بار LLM API  چرا k6 و Locust 会说谎

> 传统 load testers不是 برای پاسخ های جریان 可变输出长度 Token 级 метриک یا GPU 和而设计的──大多数团队将被两个陷咬住──GIL 陷:Locust 的Token 级测量在Python GIL 下运行代号化,在高并发时会与请求生成 竞争;Token backlog 随后会提高报告的代号间延迟  瓶在您的客户端,而不是服务器──快速一致性陷:循环中的相同提示只测试代号分布上点;真流量有可变长度和多种前置配合──LLMPerf`--mean-input-tokens`+ `--stddev-input-tokens`修复这一点──2026年工具映射:LLM 专用工具(GenAI-Perf、LLMPerf、LLM-Locust、guidellm) برای استفاده از Token 级准确性؛**k6 v2026.1.0**+ **k6 Operator 1.0 GA（2025 年 9 月）** جریان آگاه 、Kubernetes بومی، از طریق CRDs TestRun/PrivateLoadZone انجام توزیع 测试, بهترین مناسب برای CI / CD دروازه ها; Vegeta 用于 Go ثابت نرخ اشباع; Locus 2.43.3 只有配合 LLM-Locusth تمدید 才适用于 پخش.

**Type:** Build
**Languages:** Python (stdlib, toy realistic-prompt generator + latency collector), TypeScript
**前置要求：**مرحله 17 · 08 (متریک های فرضی) ، مرحله 17 · 03 (توسکال خودپذیرش GPU)
**Time:** ~75 minutes

## هدف یادگیری
- توضیح دهید که چه چیزی در این زمینه وجود دارد.
- 针对给定目的选择工具:LLMPerf(بازدید اجرا) 、k6 + پخش تمدید (CCGATE) 、 راهنمای (Guidellm) √ مصنوعی در مقیاس بزرگ) 、GenAI-Perf(رجست NVIDIA) ‬
- 设计四种负载模式 (( ثابت、 ریمپ、 اسپک、 سوک) ،并说出每种模式捕捉的失败模式──
- استفاده از نمرات ورودی از میانگین + stddev 构建真实的 توزیع فوری، نه طول ثابت.

## 问题
شما با استفاده از k6 测试 LLM endpoint, تنظیم 500 用户 همزمان.

دو اتفاق افتاد.  اول، k6  ارسال 500 تا از همان پیام ها  درخواست شما-گراشته و پیشگویی کیش  به نظر می رسد که در حال پردازش 500 تا از کد های همزمان است، اما در واقع فقط در حال پردازش یک.

آزمایش بار LLM یک سوال مستقل است.

## 概念
### گيل 陷(لوکست)

Locust استفاده از پایتون و در طرف مشتری 于 GIL 下运行 توکن شدن.高并发时,Tokenizer 会排在请求生成 后面.

修复:LLM-Locust گسترش خواهد شد توکن سازی 移到独立进程, یا با استفاده از ترکیب زبان استفاده کنید

### تعادل سریع

همه آزمایش کنندگان بارگذاری شناخته شده به شما اجازه می دهند یک پرامپت را تنظیم کنید. در آزمایشات چرخه ای 10,000 دفعه، هر بار یک پرامپت کاملاً مشابهی ارسال می شود. سرور هر بار یک پرفکس مشابه را می بیند.

修复: از توزیع سریع 中采样。LLMPerf 使用 `--mean-input-tokens 500 --stddev-input-tokens 150` 长度多样,内容多样.

### چهار نوع بار

1. **Steady-state** 以 ثابت RPS 运行 30-60 分钟――捕捉:بازاریابی عملکرد پایه――
2. **Ramp** در 15 دقیقه RPS از 0 线性 به ارزش هدف افزایش می یابد
3. **Spike** ناگهان به 3-10x RPS افزایش می یابد، ادامه می یابد 2 دقیقه بعد بازیابی می شود.
4. **Soak** حالت ثابت 运行 4-8 小时――捕捉: یادبود دزدیدن  پیوستن در حال حرکت  مشاهده بودن

### 2026 工具映射

**LLMPerf**(Anyscale)  پایتون، اما توکن سازی توسط Rust 支持。Mean/stddev پرامپٹس。Streaming-aware。性能运行的最佳默认选择。

**NVIDIA GenAI-Perf** مرجع NVIDIA ◦ استفاده از Triton مشتری; متریک 覆盖全面。 توجه ITL آن را شامل نمی شود TTFT;LLMPerf  شامل.

**LLM-Locust**(TrueFoundry) 修复 GIL 陷的 Locust تمدید──熟悉的 Locust DSL + پخش متریک──

**guidellm** مقیاس بزرگ ترکیب معیار

**k6 v2026.1.0**+ **k6 Operator 1.0 GA（2025 年 9 月）**:
- "رو، کامپایل، بدون GIL"
- k6 اپراتور استفاده از CRDs TestRun / PrivateLoadZone  انجام آزمایش های توزیع شده بومی Kubernetes
- بهترین مناسب برای CI/CD Gate و SLA Testing

**Vegeta** Go,比 k6 更简单──شبیه HTTP ثابت نرخ──没有LLM- آگاه 能力,但适合网关 / نرخ-حدود آزمون──

**Locust 2.43.3 stock** برای LLM دارای GIL 陷── فقط می تواند با LLM-Locust گسترش استفاده شود

### دروازه SLA در CI

در PR 上运行 k6,并使用:

- در RPS پایه 下各 30-50 بار تکرار شده بود
- دروازه:P50/P95 TTFT、5xx < 5%、TPOT 低于值。
- 违规时让建设 失败――

### واقعاً پخش سریع

از نمونه ی ساخت واقعی جریان (اگر وجود داشته باشد) ، یا از توزیع های عمومی (مانند برای استفاده در چت از پیام های ShareGPT، برای استفاده در کد HumanEval)

### باید شماره ی یادت باشه

- k6 اپراتور 1.0 GA:2025 年 9 月。
- k6 v2026.1.0:متریکهای آگاه از جریان
- 典型 LLMPerf run: در همزمان X 下 100-1000 درخواست ها
- 典型 CI gate: هر PR 30-50 تکرار
- چهار نوع: ثابت, رامپ, اسپک, غوطه


```figure
load-pattern-waves
```

## استفاده کن
`code/main.py`模拟带有真实快速分布的负载测试,测量有效TPOT,并演示均快速陷──

## تحویلش بده
本课生成 `outputs/skill-load-test-plan.md`△ به عنوان یک بار کاری مشخص و SLA 后، انتخاب ابزار و طراحی چهار نوع بارگذاری

## تمرین
1. 运行 `code/main.py` مقایسه یکسانی و توزیع واقعی  تفاوت در کجاست؟
2. برای دروازه CI 编写 k6 اسکریپت: در 100 همزمان 下 TTFT P95 < 800 ms,runtime 5 分钟──
3. آزمون شما در زمان خیس کردن حافظه را به نمایش می گذارد هر ساعت 50 MB رشد می کند.
4. آزمایش اسپیک از 10 RPS تا 100 RPS──اگر کارپنتر + vLLM تولید-پاک 已就位(فاز 17 · 03 + 18) ، انتظار زمان بهبود چقدر است؟
5. GenAI-Perf 在同一服务 上报告 TPOT=6ms;LLMPerf 报告 TPOT=11ms──解释原因──

## 关键术语
| Term | 人们的说法 | 它实际意味着什么 |
|------|----------------|------------------------|
| LLMPerf | "LLM harness" | Anyscale benchmark tool，streaming-aware |
| GenAI-Perf | "NVIDIA tool" | NVIDIA reference harness |
| LLM-Locust | "Locust for LLMs" | 修复 GIL 陷阱的 Locust extension |
| guidellm | "synthetic benchmark" | Large-scale synthetic tool |
| k6 Operator | "K8s k6" | 基于 CRD 的 distributed k6 |
| GIL trap | "Python client overhead" | Tokenization backlog 抬高报告的 latency |
| Prompt-uniformity trap | "single-prompt lie" | 使用相同 prompt 循环命中 cache，抬高 throughput |
| Steady-state | "constant load" | 持续 N 分钟的平坦 RPS |
| Ramp | "linear up" | 在 duration 内从 0 到目标值 |
| Spike | "burst test" | 突然倍增，然后恢复 |
| Soak | "long test" | 用数小时检测 leak |

## 延伸阅读
- [TianPan — Load Testing LLM Applications](https://tianpan.co/blog/2026-03-19-load-testing-llm-applications)
- [PremAI — Load Testing LLMs 2026](https://blog.premai.io/load-testing-llms-tools-metrics-realistic-traffic-simulation-2026/)
- [NVIDIA NIM — Introduction to LLM Inference Benchmarking](https://docs.nvidia.com/nim/large-language-models/1.0.0/benchmarking.html)
- [TrueFoundry — LLM-Locust](https://www.truefoundry.com/blog/llm-locust-a-tool-for-benchmarking-llm-performance)
- [LLMPerf](https://github.com/ray-project/llmperf)
- [k6 Operator](https://github.com/grafana/k6-operator)
