# کاهش شروع سرد LLM بدون سرور

> در دنیای واقعی بدون سرور، این گرم شدن نیست بلکه قطع برق است. تاثیر می گذارد در پنج طبقه: تصاویر نوید پیش از تخم ریزی شده: AWS بالا: بوتلروکت، دو حجم آرش) ، جریان مدل اصلی NVIDIA Run:ai مدل Streamer, vLLM`min_workers=1`)、درسته بارگذاری(سرور بی سرورLLM NVMe→DRAM→HBM لوله،خودی  کاهش 10-200x) ،外加一个额外的第六种模式:传输输输输入 Token(KB) بجای KV کش(GB) مهاجرت زنده.

**Type:** Learn
**Languages:** Python (stdlib, toy cold-start path simulator), TypeScript
**前置要求：**مرحله 17 · 02 (اقتصاد پلت فرم های تعبیر) ، مرحله 17 · 03 (توسکال خودپردازنده GPU)
**Time:** ~60 minutes

## هدف یادگیری
- 列举五层缓解冷启动, و در هر سطحی یک ابزار یا الگوی را بیان کنید.
- 将 70B مدل 总冷启动时间 计算为 (مدد گره) + (وزن دانلود) + (وزن بارگذاری به HBM) + (محرک آغاز) 之和。
- توضیح چرا مهاجرت زنده 传输输输入 Token(KB) به جای KV cache(GB) ،以及代价是什么(حساب مجدد)
- گفت: "بايد با گپيوي هاي بيکار معامله کنيم" و "بايد با گپيوي هاي بيکار معامله کنيم"`min_workers > 0`تبدیل به حد مطلوب SLA

## 问题
در طول شب به صفر می رسد. صبح به هشت دقیقه افزایش ترافیک.

1. بخش کارپنتر یک گپ گپ:45-60s
2. ظرف کشش یکتا با وزنهای 30 گیگابایت تصویر:120-300s
3. موتور وزن ها را تا HBM:45-120s بار می کند، بستگی به اندازه مدل و سرعت ذخیره سازی دارد.
4. vLLM یا TRT-LLM ابتداء CUDA گرافها٬ KV cache pool٬ Tokenizer:10-30s٬

总计:220-510s ((大约 3-8 分钟) بعدش فقط یه رمز بازمی گردم. SLA تو 2s است.`min_workers=1`), مشکل به نظر می رسد ناپدید شده است, اما حالا شما باید برای یک GPU بیکار 24x7 付费.

کاهش شروع سرد یک روش است که در حالی که در حال نزدیک شدن به بازخورد همیشه در حال حفظ اقتصاد بدون سرور است.

## 概念
### لایه 1  预置节点镜像(پوشه بوتل)

در AWS، معماری دو حجم Bottlerocket، OS را با داده های جدا می کند. با استفاده از تصویر کانتینر پیش از پیش کشیده شده برای حجم داده ها، یک عکس فوری را انجام می دهد. در شما.`EC2NodeClass`در حال حاضر در NVMe محلی، مرحله 2 و مرحله 3 بخشی از آن ناپدید می شود.

GCP 上的等价方案:带有预备容器层的自定义VM图像──Azure 上:采用相同的模式的管理磁盘快照──

### لایه 2  مدل جریان (Run:ai Model Streamer)

نه منتظر کامل بارگذاری فایل 完再回答 اولین درخواست، بلکه به صورت تدریجی وزن ها به حافظه GPU جریان خواهد یافت و در اولین بلاک ترانسفورماتور 常驻后立即开始处理──NVIDIA Run:ai Model Streamer 在 vLLM 2026 中原生提供──支持 S3、GCS 和 محلی NVMe──通过将 I/O و تنظیمات کامپیوتر 重叠,大型模型的重量载时间大约减半──

### لایه 3  عکس های حافظه GPU (Modal)

Modal در اولین بار بارگذاری 后对 GPU حالت ((وزنها、CUDA گرافها、KV منطقه حافظه) انجام چک پوائنٹ。 بعد از شروع مجدد 直接 deserialize تا HBM,比重新初始化快 10x。 این نزدیک ترین در 2 ثانیه بوت یک گرم GPU。 تجارت کردن: عکس های کوتاه 绑定 per GPU-topology, بنابراین اگر کارپنتر شما را به SKU مختلف منتقل می کند, شما نیاز به باز کردن چک پوائنٹ。

### لایه 4  استخر های گرم (min_workers=1)

حداقل روش کاهش: نگه داشتن یک نسخه 始终 آماده ٬ هزینه یک GPU است نرخ ساعت 24x7٬٬ برای مدل های کوچک به این حسابداری می گویند  خیلی بد است٬ شما هر ساعت پرداخت می کنید$0.85-$1.50 تا از شروع سرد 30s جلوگیری کند) ، به مدل های بزرگ 则更友好(每小时支付 $4 تا از شروع سرد 5 دقیقه جلوگیری کند) ・سبزنهای گرم 变得必需 SLA حد: معمولاً مدل 70B+ 上 TTFT P99 < 60s。

### لایه 5  بارگذاری طبقه بندی شده (ServerlessLLM)

ServerlessLLM ذخیره سازی را به عنوان یک سلسله مراتب:NVMe(快但大)、DRAM(中等但可分层)、HBM(小但即时)。وزن 预先 load 到 DRAM;按需载到HBM。 گزارش کاغذی, نسبت به دیسک ساده به HBM, تاخیر بار سرد 降低 10-200x。 پذیرش تولید  هنوز در اوایل, اما در حال حاضر با ادغام vLLM وجود دارد。

### لایه 6  مهاجرت زنده (نمونه پاداش)

هنگامی که یک گره غیرضروری است، الگوی سنتی است که شروع سرد کند، یک نسخه دیگر نیست و یک قطار درخواست را تخلیه کند. مهاجرت زنده خواهد کرد Token (کلو باایت) به مقصد مدل بارگذاری شده منتقل شود و به مقصد بر روی KV cache را بازتعدیل کند.

### ریاضیات حومه گرم

 برای سرویس P99 TTFT SLA برای 2s، مشکل این نیست که باید به یک استخر گرم برسید، بلکه باید چند نسخه گرم و چه راه هایی برای دریافت آنها داشته باشید.

- مسیرهای تعاملی با ارزش بالا ((چات زنده ]]`min_workers=1-2`
- مسیرهای پس زمینه دسته بندی شبانه: قبول مقیاس صفر، قابل تحمل 5-10 دقیقه شروع سرد
- سطح برتر: هر مستاجر استفاده `min_workers`و ظرفیت اختصاصی

### اندازه گیری قبل از بهینه سازی

                                                                                                                                                                                                                                                              

| Phase | Time | Mitigation |
|-------|------|-----------|
| Node provision | 50s | Bottlerocket + pre-seeded image, warm pool |
| Image pull | 180s | Pre-seeded data volume (eliminate) |
| Weights to HBM | 75s | Model streamer (halve); GPU snapshot (eliminate) |
| Engine init | 20s | Persistent CUDA graph cache |
| First forward | 3s | Min inherent latency |
| **Total cold** | **328s** | |
| **Total with mitigations** | **~15s** | 22x reduction |

### شماره هایی که باید به یاد داشته باشی

- شروع سرد مودال: 2-4 ثانیه
- با استفاده از گرمایش پیش از گرمایش 时 sub-second
- اولين 70B شروع سرد: 3-8 دقیقه
- ران:ai مدل Streamer: ~ 2x سرعت بار وزن
- بارگذاری بدون سرورLLM:خاموشی 降低 10-200x


```figure
cold-start-pipeline
```

## استفاده کن
`code/main.py`برای کاهش انواع مشکلات در راه شروع سرد 建模―― گزارش کل زمان شروع سرد٬ هزینه های حمام گرم و همچنین میزان درخواست تعادل شکافی حمام گرم

## تحویلش بده
本课会产出 `outputs/skill-cold-start-planner.md` تعیین SLA、مدن و شکل ترافیک، انتخاب کنید چه کاهش هایی باید اضافه شود

## تمرین
1. 运行 `code/main.py` محاسبه نرخ درخواست های تعادل: پس از این نرخ، نرخ گرم تر در SLO کاهش می یابد و پرداخت مالیات شروع سرد بیشتر ارزان تر می شود.
2. شما یک مدل 13B را در اختیار دارید، P99 TTFT SLA برای 3s.
3. پیش بینی بوتل رکت  حذف شد کشیدن تصویر، اما وزن  هنوز هم نیاز به از تصویر بار تا HBM. اگر سرعت خواندن NVMe پشتیبانی از عکس 7 GB / s، محاسبه 70B مدل دیوار ساعت.
4. ارائه دهنده بدون سرور شما  ارائه می دهد عکس های سریع GPU (مودال) ، اما تیم شما رد کرد، دلیل این است که عکس های سریع به طور کامل PII را افشا می کند.
5.  طراحی یک سیاست گرم استخر طبقه بندی شده: کاربران پرداخت شده ٬ کاربران آزمایشی و بار کاری دسته بندی 分别需要多少热复制?展示计算过程──

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Cold start | “the big pause” | Fresh replica 上从 request 到 first token 的时间 |
| Warm pool | “always-on minimum” | `min_workers >= 1`，保持至少一个 replica ready |
| Pre-seeded image | “baked AMI” | Container weights 已预先常驻的 node image |
| Bottlerocket | “AWS node OS” | 支持 dual-volume snapshot 的 AWS container-optimized OS |
| Model streamer | “streaming load” | 将 weights I/O 与 compute setup 重叠 |
| GPU snapshot | “checkpoint to HBM” | 序列化 post-load GPU state；restart 时 deserialize |
| Tiered loading | “NVMe + DRAM + HBM” | Storage tiers 的 hierarchy；按需 load |
| Live migration | “move tokens” | 传输 input（KB），在 destination 上 recompute KV |
| `min_workers` | “warm replicas” | Serverless minimum keep-alive count |
| Scale-to-zero | “full serverless” | Idle 时无 cost；接受完整 cold-start tax |

## 延伸阅读
- [Modal — Cold start performance](https://modal.com/docs/guide/cold-start) مدل 发布 معیار ها و معماری پوائنترها
- [AWS Bottlerocket](https://github.com/bottlerocket-os/bottlerocket) الگوی عکس فوری حجم داده های پیش از زراعت شده
- [NVIDIA Run:ai Model Streamer](https://github.com/run-ai/runai-model-streamer) وزن ها و بارها را با تنظیمات محاسبات 重叠
- [Baseten — Cold-start mitigation](https://www.baseten.co/blog/cold-start-mitigation/) کتاب پیش گرم کردن
- [ServerlessLLM paper (USENIX OSDI'24)](https://www.usenix.org/conference/osdi24/presentation/fu) طراحی بارگذاری طبقه بندی شده¬
- [NVIDIA — Disaggregated LLM Inference on Kubernetes](https://developer.nvidia.com/blog/deploying-disaggregated-llm-inference-workloads-on-kubernetes/) مهاجرت زنده از نشریات تجزیه شده
