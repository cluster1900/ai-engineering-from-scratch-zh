# Kubernetes 上的 GPU Autoscaling  کارپنتر، برنامه نویس KAI، برنامه ریزی گروه

> در واقع، این یک مرحله است. در واقع، این یک مرحله است. در واقع، این یک مرحله است. در واقع، این مرحله از یک مرحله است. در واقع، این مرحله از یک مرحله است. در واقع، این مرحله از یک مرحله از یک مرحله از یک مرحله از یک مرحله از یک مرحله از یک مرحله از یک مرحله از یک مرحله از یک مرحله از یک مرحله از یک مرحله از یک مرحله است.`DCGM_FI_DEV_GPU_UTIL`در این مرحله، شما می توانید از حافظه KV استفاده کنید تا حافظه شما هرگز به اندازه گیری پایین نمی رسد.`WhenEmptyOrUnderutilized`策略، چون در فرآیند تحلیلی، کار GPU اجرا شده را متوقف می کند.

**Type:** Learn
**Languages:** Python (stdlib, toy queue-depth autoscaler simulator), TypeScript
**前置要求：**مرحله 17 · 02 (اقتصاد پلت فرم های تعبیر) ، مرحله 17 · 04 (vLLM خدمت داخلی)
**Time:** ~75 minutes

## هدف یادگیری
- 画出三层自动扩展 架构 节点供给、帮规划、应用层),并说出每层使用的工具──
- توضیح بده چرا`DCGM_FI_DEV_GPU_UTIL`در حال حاضر، HPA 信号 اشتباه است.
-  توصیف برنامه ریزی گروه و همچنین برنامه ریز KAI 防止的部分分配失败模式 (۸ GPU در میان ۷ 个空等待)
- گفت ملاقات پایان کار GPU کار کارپنتر konsolidation 策略`WhenEmptyOrUnderutilized`),并说明方案 جایگزین امنیتی 2026 سال.

## 问题
تو تو تیم تو در Kubernetes 上 یک خدمات LLM منتشر کرد.`DCGM_FI_DEV_GPU_UTIL`作为信号――业务时间内服务一直卡在100%利用率――HPA 从不扩大 它已经认为你满载了――你手动增加一副本;TTFT 降落来了――HPA 仍然不扩容――这个信号在骗你――

علاوه بر این، شما از Cluster Autoscaler استفاده می کنید 管理节点――凌晨2点来了一个 1M-Token prompt؛ cluster صرف 3 دقیقه برای تامین节点، درخواست超时――

علاوه بر این، شما یک مورد نیاز را در میان دو قطعه استفاده از مدل 70B 8 GPUs:: کلستر وجود دارد 7 GPUs خالی، توزیع شده در 3 قطعه، نیز کمتر از 1 个.

سه لایه، سه الگوی مختلف شکست. مدل اتوماتیک هوشیار GPU در سال 2026 غیر فعال HPA است.

## 概念
### لایه 1  节点供给 (کارپینت)

کارپنتر  مراقب قاب های منتظر و در حدود 45-60 ثانیه به قطعات عرضه می کند`NodePool`约束动态选择实例类型  اگر پوډ شما نیاز به 8 H100 داشته باشد و در میان کلستر هیچ یک از نقاط تطابق وجود ندارد، کارپنتر به جای گسترش یک گروه موجود به طور مستقیم به یک نقطه می پردازد.

**consolidation 陷阱**: کارپینتر 默认的`consolidationPolicy: WhenEmptyOrUnderutilized`برای مجموعه GPU بسیار خطرناک است. برای GPU پودل در حال اجرا است، از پودل به نمونه ای که ارزان تر و مناسب تر است منتقل می شود. برای کارفرمای نتیجه گیری، این به معنای درخواست در حال اجرا و بارگذاری مجدد مدل 70B در پودل جدید است.

تنظیمات امنیتی GPU pool:

```yaml
disruption:
  consolidationPolicy: WhenEmpty
  consolidateAfter: 1h
```

اجازه دادن کارپنتر در یک ساعت پس از تثبیت به کارش ادامه دهد اما به طور کامل کارش رو از دست می دهد

### لایه 2  برنامه ریزی گروه ها

KAI برنامه نویس ((项目原名 "Karp",后改名)处理默认 kube-scheduler 不处理的事情:

**Gang scheduling** تمام یا بدون تمام تنظیمات مکانی.  نیاز به 8 گپپو پود توزیع شده است، یا 8 با هم شروع می شود، یا یک با هم شروع نمی شود.

**拓扑感知** 知道哪些GPU共享 NVLink、哪些位于同一架、哪些之间有InfiniBand──并根据此放置 pod──DeepSeek-V3 67B تنسور-موازي کار بار 必须留在一个NVLink域内;KAI Scheduler会遵守这一点──

**分层队列** چندین تیم با اولویت و کوتا  رقابت با یک مجموعه GPU  نیاز اضطراری تولید تیم A تنها در شرایط اولویت  قوانین اجازه می دهد، تنها توسط تیم B آموزش شغل 抢占

KAI  به عنوان برنامه نویس ثانویه با برنامه نویس یک شروع به کار می کند; شما از طریق یادداشت ها  اجازه دهید بار کاری استفاده از آن باشد.

### لایه 3  应用层信号

**HPA 陷阱**:`DCGM_FI_DEV_GPU_UTIL` آن اندازه گیری GPU در هر زمان فاصله در حال کار است یا نه.  100% بهره برداری ممکن است به 10 درخواست و یا ممکن است 100 درخواست باشد.

بدتر از اون، vLLM و موتور مشابهه که قبل از اينکه حافظه کش KV رو به دست بياره`--gpu-memory-utilization`)― حتی اگر فقط یک درخواست باشد، استفاده از حافظه نیز نزدیک به ۹۰ درصد باقی می ماند― HPA مبتنی بر حافظه هرگز کاهش نخواهد یافت―

**2026 年替代信号**:

- 队列深度( انتظار انتظار برای درخواست های قبل از تکمیل)
- استفاده از KV cache (%) به بلاک های یک ردیف فعال اختصاص داده شده است مثال)
- هر نسخه از P99 TTFT
- خوب بود، هر ثانیه تمام درخواست های SLO را برآورده می کنم.

NVIDIA Dynamo Planner 和 llm-d Workload Variant Autoscaler 会消费这些信号并扩缩复制──它们将完全取代用于 LLM خدمت HPA──

### چه وقت با چه

| Scale decision | Tool |
|----------------|------|
| 添加/移除节点 | Karpenter |
| 调度 multi-GPU job | KAI Scheduler |
| 添加/移除 replica | Dynamo Planner / llm-d WVA（或基于队列深度的自定义 HPA） |
| 选择 GPU type | Karpenter NodePool |
| 抢占 low-priority | KAI Scheduler queues |

### پر کردن/شکستن کدهای پیش فرض به صورت تجزیه شده می تواند همه چیز را پیچیده تر کند

اگر از طریق انجام انجام پیش پر کردن/کد کردن تقسیم شده (فاز 17 · 17) ، شما دو نوع پود خواهید داشت و آنها دارای محرک مقیاس بندی متفاوت هستند: پود پر کردن بر اساس شدت افزایش ظرفیت، پود کد کردن بر اساس فشار کیش KV 扩缩容量.llm-d آنها را به طور مستقل به عنوان HPA در هر نقش نشان می دهد.`Services`✿ سعی نکنم یه HPA جداگانه رو در مقابل دو نفر بذارم

### شروع سرد اينجا هم مهمه

کاهش شروع سرد (فاز 17 · 10) ، نقطه فراهم کردن زمان به تبدیل به کاربر قابل مشاهده دیر جایی است.`min_workers=1`), یا در کاربرد استفاده از کنترل نقطه به سبک مدال

### باید شماره ی یادت باشه

- کارپنتر 节点供应: حدود 45-60s,对比 Cluster Autoscaler 约 90-120s ((GPU 节点) ⋅
- برنامه ریزی KAI 防止部分分配浪费  7 از 8 陷──
- `DCGM_FI_DEV_GPU_UTIL`作为 HPA 信号:坏掉的; استفاده از سطر قطار در طول یا KV استفاده نرخ.
- کارپنت`WhenEmptyOrUnderutilized`:终止正在运行GPU工作──对推断使用 `WhenEmpty + consolidateAfter: 1h`


```figure
autoscaling
```

## استفاده کن
`code/main.py`در بار کاری GPU انفجار بالا بالا شبیه به یک سه طبقه اتوماتیک است.

## تحویلش بده
本课会生成 `outputs/skill-gpu-autoscaler-plan.md` به عنوان یک توپولوژی کلستر مشخص شود٬ شکل بار کاری و SLO، این یک راه حل سه طبقه اتوماتیک را طراحی می کند٬

## تمرین
1. 运行 `code/main.py`◊ در بار کار پرتابی پایین، HPA چرخه وظیفه بی اساس می تواند چند تا درخواست HPA عمیق قطار را از دست بدهد؟ تفاوت از کجا می آید؟
2. برای یک در H100 SXM5 بالا خدمت Llama 3.3 70B FP8 کلستر طراحی کارپنتر NodePool٬ مشخص `capacity-type``disruption.consolidationPolicy``consolidateAfter`و همچنین یک اجازه دهید بار کاری غیر GPU  نمی تواند تنظیم به این نقاط .
3. گزارش تیم شما در حال انتظار است، زیرا GPU قابل استفاده است اما نمی تواند تنظیم شود. تشخیص کنید که این کارپنتر است یا برنامه ریزی کننده کیهای؟
4. برای تجزیه و تحلیل پود پر کردن پیش بینی  انتخاب یک اتوماتیک 信号,并为解码 پود 选择另一个不同信号――说明两者理由――
5. 计算 `WhenEmptyOrUnderutilized`در یک سرویس 24x7 تولید هزینه: این سرویس به طور متوسط 60 بار در روز درخواست را کاهش می دهد و P99 TTFT > 10s

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Karpenter | "the node provisioner" | Kubernetes 节点 autoscaler；亚分钟级供给 |
| Cluster Autoscaler | "the old scaler" | Kubernetes 节点 autoscaler 的前身；更慢，基于 group |
| KAI Scheduler | "the GPU scheduler" | 用于 gang + topology + queues 的 secondary scheduler |
| Gang scheduling | "all or nothing" | 原子化调度 N 个 pod，或全部延后 |
| Topology awareness | "rack-aware" | 基于 NVLink/IB/rack placement 放置 pod |
| `DCGM_FI_DEV_GPU_UTIL` | "GPU utilization" | Duty-cycle metric；不是 LLM 的 scaling signal |
| Queue depth | "waiting requests" | 对 prefill-bound scaling 正确的 HPA 信号 |
| KV cache utilization | "memory pressure" | 对 decode-bound scaling 正确的 HPA 信号 |
| Consolidation | "Karpenter consolidation" | 终止节点以迁移到更便宜的 instance type |
| `WhenEmpty + 1h` | "safe consolidation" | 不驱逐正在运行 GPU job 的策略 |

## 延伸阅读
- [KAI Scheduler GitHub](https://github.com/kai-scheduler/KAI-Scheduler) 设计文档和配置示例──
- [Karpenter Disruption Controls](https://karpenter.sh/docs/concepts/disruption/) سیاست های تحکیم 语义和 GPU-محفوظ 默认值。
- [NVIDIA — Disaggregated LLM Inference on Kubernetes](https://developer.nvidia.com/blog/deploying-disaggregated-llm-inference-workloads-on-kubernetes/) سیگنال های مقیاس بندی داینامو پلانر
- [Ray docs — KAI Scheduler for RayClusters](https://docs.ray.io/en/latest/cluster/kubernetes/k8s-ecosystem/kai-scheduler.html) ری 集成模式──
- [AWS EKS Compute and Autoscaling Best Practices](https://docs.aws.amazon.com/eks/latest/best-practices/aiml-compute.html) راهنمایی های مدیریت شده مخصوص کوبرنتس
- [llm-d GitHub](https://github.com/llm-d/llm-d) کار بار متغیر Autoscaler 设计。
