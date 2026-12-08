# خدمات LLM چند منطقه ای با KV Cache Location

> برای نتیجه گیری های LLM با缓存، توازن بار ربین دور و دراز مضر است. یک درخواست اگر در نقطه ی پیش فرض آن قرار نداشته باشد، باید به طور کامل پیش بینی شود. در حدود 800 ms، و پیشبینی 80 ms. تا سال 2026، مدل تولید روتر هوشیار به پیشبینی است.

**Type:** Learn
**Languages:** Python (stdlib, toy prefix-cache-aware router simulator), TypeScript
**Prerequisites:** Phase 17 · 04 (vLLM Serving), Phase 17 · 06 (SGLang RadixAttention)
**Time:** ~60 minutes

## هدف یادگیری
- توضیح اینکه چرا توازن بار را به صورت گرد و غبار می تواند نتیجه گیری缓存 را خراب کند،并量化 TTFT 惩罚――
- 画出 cache-aware router:输入(KV-cache events) 算法(پیش فرض-hash match)  Tie-breaker(استفاده از GPU)
- گفت که 32% از LLM DR 失败驱动因素(缺失 Tokenizer 文件 / کوانتیزاسیون پیکربندی) ،并陈述三文件 DR چک لیست。
- 区分商业跨区域 产品(Bedrock CRI、GKE Multi-Cluster Gateway) با رویت KV آگاه

## 问题
你的服务运行在美国东部-1、美国西部-2 和欧西部-1──你在前面放了一个ALB,并使用圆林──生产中的预写缓存击率 降至8%──TTFT P50 增加至三倍──你的VLLM日志 显示每个请求都在支付完整预填 成本──

دور روبن برای خدمات بی حالت بهترین است. نتیجه گیری LLM 根据设计就是有状态:KV cache 编码了模型 已经看的一切.

علاوه بر این، تیم شما یک برنامه DR دارد. شما وزن مدل را به S3 در حال ذخیره سازی هستید. خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط

رشته های رشته ی رشته ی متعدد منطقه ای که خدمات خود را به دست می آورند، "کیش" (Cache) (problems) (روuting) (problems) (Route) (problems) (problems) (Route) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems) (problems)) (problems) (problems)) (problems) (problems) (problems) ()) ().

## 概念
### راه اندازی با آگاهی از کیش

لطفاً همراه با سرعت رسیدن. روتر به پیشگویی hash کنید (مثلاً 512 توکن قبل) ؛ از هر نسخه سوال می کند:  آیا شما این پیشگویی را در کیش دارید؟ 🏼 پاسخ در تقسیم و驱逐 بلوک 时,通过 pub/sub channel 发布 KV-cache events。 روتر 选择匹配的复制品; اگر هیچ تطابقی نداشته باشد,就回到基于 GPU- مفید Tie-breaker。

**vLLM Router**(Rust,2026 تولید-پاک):订阅 `kv.cache.block_added`events,维护 پیشگویی هاش → شاخص نقل،用 $O(1)$به دنبالش رويد.

**llm-d router**: مشابه مدل،Kubernetes-مبنایی.

**SGLang RadixAttention**(فاز 17 · 06)                                                                                                                                                                                                                                                            

### اعداد

2K-توکن فوری 上的 TTFT P50،Llama 3.3 70B FP8,H100:
- ضربه کش ((( همان نسخه، پیشگویی مقیم): ~80 ms。
- مخزن گمشده ((پرداخت سرد): ~ 800 ms。

10x 差距── اگر روتر شما بین نسخه ها تا 60-80% از پیش فرض های حافظه را به دست آورد زندگی می کنید، شما در N-replica  ظرفیت  ظرفیت  عملکرد  تک نسخه نزدیک هستید٬ اگر فقط 10٪ باشد، شما به مقیاس ساده نزدیک هستید٬

### خط خطي هاي مختلف وجود داره

RTT بین منطقه:
- US-East-1  US-West-2: ~65 ms。
- US-East-1  eu-west-1: ~75 ms。
- US-East-1  ap-southeast-1: ~ 220 ms。

اگر مسیر ارسال درخواست از us-east-1 送到 ap-southeast-1 节省的预写,节省的预写(800 → 80 ms,即 720 ms) در پرداخت حدود 220 ms RTT 后缩小到约 500 ms; اگر منطقه دور端 让请求排队,或已经驱逐该预写, 这点余量就会消失――GORGO(2026 تحقیق)把这一点显式化:联合最小化`prefill_time + network_latency`، به جای صرفاً حداقل کردن پیش تکمیل. پاسخ معمولاً حفظ مسیر منطقه ای است، مگر اینکه پیش تکمیل کردن، پیش فرض های متعدد MB را در اختیار دارد.

### 商业 "تخميل بين مناطق" اینجا کمک نمی کند

نتیجه گیری بین منطقه AWS Bedrock 会在容量压力期间自动把请求路由到其他地区――它优化可用性,不优化 TTFT,并把推断当作黑盒――GKE Multi-Cluster Gateway 也是一样的:服务级故障over,不感知 KV缓存――

در حال استفاده از این محصولات، شما هنوز هم نیاز به app-layer cache-aware روتر دارید. آنها در حال پردازش از شرق-1 به حال حاضر هستند.

### بهداشت DR:32% پرونده های گمشده 问题

32 درصد از رشته های تحصیلی در سال 2026 شکست خوردند، چون تیم به خاطر وزن خود را ذخیره کرد، اما فراموش کرد:

- `tokenizer.json`یا`tokenizer.model`
- تنظیمات کوانتزیشن`quantize_config.json`、AWQ مقیاس、GPTQ صفر نقطه)
- پیکربندی های خاص مدل ((RoPE مقیاس بندی٬ماسک توجه٬ قالب های چت)
- تنظیم موتور`vllm_config.yaml`、 نمونه گیری از اشکال افترا 、نامبردهای آداپتور LoRA)

修复方式是三文件最小 DR manifest:

1. HF مدل repo 下所有文件(وزن + تنظیمات + توکن)
2. 引擎 مخصوص سرویس ترتیب
3. دفترچه نشریات ((K8s YAML、Dockerfile、لاک وابستگی)

همچنین: هر ماه یک بار تمرینات DR اجرا شود.

### اقامت داده ها یک مشکل واقعی است

مشتری اتحادیه اروپا PHI не может покинуть ЕС. اگر روتر شما با توجه به پیش فرض مطابقت داشته باشد، درخواست ارسال شده به ایالات متحده-شرق-۱ را به بارز ارسال کنید، پس هر چه TTFT به دست آید، شما هم در حال نقض GDPR هستید.

### باید شماره ی یادت باشه

- Cache hit vs miss TTFT 差距: ~10x(2K prompt 上 80 ms vs 800 ms) 👇
- RTT بین منطقه ایالات متحده- اتحادیه اروپا: ~ 75 ms。
- DR شکست: 32٪ 缺失 توکنایزر/توکانیزرهای کوانتومی
- JPMorgan us-east-1 شکست 2024 年 11 月:22 分钟(30 دقیقه SLA)


```figure
cache-aware-router
```

## استفاده کن
`code/main.py`در چند منطقه کار بار 上模拟三种路由策略(round-robin、cache-aware منطقه ای、cache-aware global)

## تحویلش بده
本课产 出 `outputs/skill-multi-region-router.md` مناطق مشخص شده  محدودیت های اقامت و SLA، طرح مسیر

## تمرین
1. 运行 `code/main.py`❖ در 75 ms RTT پایین، طول فوری تا چه زمانی مسیرهای بین منطقه ای می توانند از مسیرهای محلی بیشتر باشند؟
2. نرخ ضربه به حافظه شما از ۷۰ درصد به ۱۲ درصد کاهش می یابد.
3. برای یک در vLLM خدمت ٬ همراه با 5 ٬ آداپتورهای LoRA مدل 70B AWQ-کوانتزیس شده  طراحی DR manifesto٬列出 هر فایل و پیکربندی٬
4. 论证 بیدروک نتیجه گیری بین منطقه ای در مورد وجود TTFT SLO در فنتکن ها یا نه کافی;;引用 به رفتار خاص
5. يه درخواست از باريس شروع شده با پيشگويي "است-1" مطابقت داره.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Cache-aware routing | "smart LB" | 基于 prefix-hash match，把请求路由到持有 KV-cache 的 replica |
| KV-cache events | "cache pub-sub" | Replicas 发布 block add/evict；router 建索引 |
| Prefix hash | "cache key" | 前 N tokens 的 hash，用作 router lookup |
| GORGO | "cross-region routing research" | arXiv 2602.11688；把 network latency 作为显式项 |
| Cross-region inference | "Bedrock CRI" | AWS 产品；availability failover，不感知 TTFT |
| DR manifest | "the backup list" | 恢复所需的每个文件，不只是 weights |
| Data residency | "GDPR boundary" | 关于哪个 region 可以看到 user data 的法律约束 |
| RTT | "round-trip time" | Network latency；75 ms US-EU，220 ms US-APAC |
| LLM-aware LB | "cache-hit LB" | 作为产品类别的 cache-aware router |

## 延伸阅读
- [BentoML — Multi-cloud and cross-region inference](https://bentoml.com/llm/infrastructure-and-operations/multi-cloud-and-cross-region-inference)
- [arXiv — GORGO (2602.11688)](https://arxiv.org/html/2602.11688v1) 带 شبکه تاخیر 项 cross-region KV-cache تکرار استفاده
- [TianPan — Multi-Region LLM Serving Cache Locality](https://tianpan.co/blog/2026-04-17-multi-region-llm-serving-data-residency-routing)
- [AWS Bedrock Cross-Region Inference](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html) اسناد دسترسی به شکست های انتقال داده شده
- [vLLM Production Stack Router](https://github.com/vllm-project/production-stack) منبع روتر آگاه از کیش
