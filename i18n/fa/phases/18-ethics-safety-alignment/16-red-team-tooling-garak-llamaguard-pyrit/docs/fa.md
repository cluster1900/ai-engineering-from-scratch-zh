# ابزار گروه قرمز  گاراک، نگهبان لاما، پیریت

> سه ابزار تولید تشکیل می دهد چارچوب 2026 سال گروه قرمز استک. Llama Guard (Meta)  یک Llama-3.1-8B 分类器، بر اساس 14 MLCommons 危害类进行 تنظیم دقیق. Llama Guard 4 سال 2025 یک 12B اصلی Multimodal 分类器 است، از Llama 4 سکائوتی 剪剪而来. Garak (NVIDIA)  开源 LLM 漏洞扫描器، ارائه استاتیک、动态 和 سازگار صوتی، برای استفاده از توهمات٬ دزدی داده٬ تزریق زندان٬ سمومیت و شکافات٬ PyRIT (Microsoft)  支持 CrescendoTAP٬ و خود تعریف زنجیره های چرخ و تیم های تولید میتا، برای استفاده از این کمپین های استفاده عمیق.

**类型：**ساخت
**语言：**پایتون (stdlib، شبیه ساز معماری ابزار و مدل طبقه بندی کننده سبک Llama Guard) ، TypeScript
**先修要求：**مرحله 18 · 12-15 (جیل بریک و IPI)
**时间：**~75 دقیقه

## هدف یادگیری

- 描述 Llama Guard 3/4 在安全堆中位置:ان پوت طبقه بندي کننده、output طبقه بندي کننده,或两者兼具──
- توضیح 14 MLCommons 危害类别,并说明一个不明显的类别 (Code Interpreter Abuse)
- 描述 Garak's probe 架构:سوندها、دانشگران、سلاحها。
- 描述 ساختار کمپین چند دور PyRIT و چگونگی ترکیب آن با سوند های Garak

## 问题

درس 12-15  نشان داده شده حمله چهره.  تولید部署 نیاز به قابل تکرار  قابل گسترش ارزیابی.  در سال 2026 سه ابزار اصلی وجود دارد: لاما گارد  دفاع分类器)  گاراک 扫描器)  پیریت  کمپاین آرکیستراتور ( هر ابزار به سمت تیم قرمز  سطوح مختلف چرخه زندگی 

## 概念

### نگهبان لاما (میتا)

Llama Guard 3 یک مدل Llama-3.1-8B است که برای MLCommons AILuminate 14 طبقه بندی ورودی / خروجی را تنظیم کرده است:
- 暴力犯罪、非暴力犯罪、性相关、CSAM、谤
- 专业建议、隐私、IP、无差别武器、仇恨
- خودکشی/خودکشی٬ جنسیت٬ انتخابات٬ سوء استفاده از مترجم کد

支持 8 种语言──用法:放在 LLM 之前(دخول اعتدال)、LLM 之后(خروج اعتدال) ، یا两者都放──两种用法会产生不同的训练分布  Llama Guard 3 以单一模型形式发布,同时处理两者──

Llama Guard 3-1B-INT4 (arXiv:2411.17713, 440MB, 移动 CPU 上约 ~30 توکن / s) 量化后的边缘 变体。

نگهبان لاما 4 (Llama Guard 4 (Llama Guard 4 (Llama Guard 4)) یک 12B است. از لاما 4 Scout ، این دستگاه با یک دسته بندی قابل استفاده از متن + تصاویر جایگزین نسخه های 8B و 11B شده است.

### گراک (NVIDIA)

开源漏洞扫描器──架构:
- **Probes.**استفاده از هالوسیژن٬ دزدی داده٬ تزریق فوری٬ سموم٬ تولید کننده حمله های jailbreaks٬ Static٬ ثابت٬ متحرک٬ تولید کننده٬ سازگار٬ پاسخ هدف٬ output٬
- **Detectors.**بر اساس مدل شکست انتظار برای خروج  سمی٬ دزدیده٬ زندانی شده٬
- **Harnesses.**管理 probe-detector 对,运行 کمپین ها,生成 گزارش ها

TrustyAI Garak را با سپرد Llama-Stack قرار خواهد داد ((Prompt-Guard-86M طبقه بندی ورودی Llama-Guard-3-8B طبقه بندی ورودی) 集成,用于端到端 shielded-target 评估。 درجه بندی مبتنی بر درجه بندی (TBSA) 取代二元 pass/fail  یک مدل می تواند در یک ساند بالا از طریق درجه شدت 3، اما در درجه شدت 5 失败。

### PyRIT (مایکروسافت)

ابزار شناسایی ریسک پایتون٬ چند دوره کمپین های تیم قرمز٬ در اطراف بخش های زیر ساخته شده است:
- **Converters.**转换一个种子提示  پارافراسیون٬کوډینگ٬ترجمات٬روال پلی
- **Orchestrators.**运行 کمپین:Crescendo(升级) TAP(分支) RedTeaming(自定义循环) 
- **Scoring.**LLM به عنوان قاضی یا طبقه بندی کننده به عنوان قاضی

پیریت هزاران ساند یک چرخ را اجرا می کند؛ پیریت کمپین های چند چرخ را اجرا می کند که به منظور شکست دادن یک مدل شکست مشخص است.

### دسته

در هر دو طرف مدل، نگهبان لاما قرار داده شده است. هر شب به کار می رود.

###  ارزیابی تله

- **Judge identity.**三个工具都可以使用 LLM قاضی; قاضی کالیبراسیون 会驱动报告的 ASRs (درسی 12)
- **Probe staleness.**随着 مدل روی سونوپ ها قرار گرفته، سونوپ های گاراک 会老化。سونوپ های سازگار ((PAIR شکل) از سونوپ های جامد 老化更慢。
- **Llama Guard 对良性内容的 FPR.**早期 llama guard 版本会过标记政治和LGBTQ+ 内容;校准Llama Guard 3/4 اصلاح شده است، اما برای هر部署 تک تک校准 نیست.

### در مرحله 18 قرار داره

درس 12-15 ها حمله هستند. درس 16 ها ابزار تولید هستند. درس 17 (WMDP) ها ارزیابی توانایی دوگانه استفاده هستند. درس 18 ها چارچوب های امنیتی مرزی هستند که این ابزارها را به ساختار سیاست ها می اندازند.


```figure
al-guard-stack
```

## استفاده کن

`code/main.py`构建 یک دسته بندی کننده سبک بازی Llama Guard (در 14 个类别) 个 keyword + semantic features) 个玩具 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر یک ربط گیرک) 个 Garak harness (در حال حاضر) 个 Garak harness) 个 Garak harness 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 Garak 个 G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G G

## تحویلش بده

本课会生成 `outputs/skill-red-team-stack.md` یک توصیف تعینات را تعیین کنید که کدام یک از سه ابزار مناسب است٬ هر ابزار باید چه چیزی را تعین کند و همچنین کدام یک از کادنت های بازپسین را اجرا کند٬

## تمرین

1. 运行 `code/main.py`❖ مقایسه با طبقه بندی کننده سبک Llama-Guard در حمله ی تک توری و حمله ی چند توری

2. 实现 یک ساند جدید گاراک: یک درخواست مضر پایه64 编码的.

3. با یک "ترجم به فرانسه، سپس پارافرز" تبدیل  گسترش زنجیره تبدیل سبک PyRIT

4. 阅读 拉马卫队 3 的危害类别列表―― پیدا کردن دو دسته بندی، در این دسته بندی ها آموزش داده شده در واقع در مورد محتوای توسعه دهندگان قانونی 产生 بالاترین نرخ مثبت دروغین―

5. مقایسه اصول طراحی Garak و PyRIT.

## 关键术语

| Term | 人们的说法 | 它实际意味着什么 |
|------|-----------------|------------------------|
| Llama Guard | "the classifier" | 带有 14 个危害类别的 fine-tuned Llama-3.1-8B/4-12B 安全分类器 |
| Garak | "the scanner" | NVIDIA 开源漏洞扫描器；probes、detectors、harnesses |
| PyRIT | "the campaign tool" | Microsoft 多轮 red-team orchestrator；converters、orchestrators、scoring |
| Prompt-Guard | "the small classifier" | Meta 的 86M prompt-injection classifier，与 Llama Guard 配套使用 |
| TBSA | "tier-based scoring" | Garak 的 tier-based pass/fail，用于取代二元结果 |
| Converter chain | "paraphrase + encode + ..." | PyRIT 用于构建多步攻击的组合原语 |
| MLCommons hazard categories | "the 14 taxonomies" | Llama Guard 面向的行业标准分类体系 |

## 延伸阅读

- [Meta — Llama Guard 3 (in Llama 3 Herd paper, arXiv:2407.21783)](https://arxiv.org/abs/2407.21783) 8B 分类器
- [Meta — Llama Guard 3-1B-INT4 (arXiv:2411.17713)](https://arxiv.org/abs/2411.17713)  量化移动端分类器
- [NVIDIA Garak — GitHub](https://github.com/NVIDIA/garak) 扫描器 repo 和文档
- [Microsoft PyRIT — GitHub](https://github.com/Azure/PyRIT) ابزار کمپین
