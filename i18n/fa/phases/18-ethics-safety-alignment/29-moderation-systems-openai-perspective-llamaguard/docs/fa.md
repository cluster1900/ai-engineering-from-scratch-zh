# 内容审核系统  OpenAI, چشم انداز, نگهبان لامای

> سیستم های اعتدال در سطح تولید در درس 12-16 تعریف شده است سیاست های ایمنی 操作化。OpenAI Moderation API:`omni-moderation-latest`(2024) 基于 GPT-4o,可在一次调用中对文 +图像 分类;在多语言测试集上上上一版提升42%;回复方案 13 个类别 booleans  آزار و اذیت, آزار و اذیت/ تهدید, نفرت, نفرت/ تهدید, غیرقانونی, غیرقانونی/ خشونت آمیز, خود آسیب رسانی/ قصد, خود آسیب رسانی/ دستورالعمل, جنسیتی, جنسیتی/ اقلیت, خشونت, خشونت/ گرافیک;对大多数开发者免费。 پرت های بازنشسته: اعتدال در ورودی (پیش از نسل)、 اعتدال در ورودی (پوست نسل)、 اعتدال در ورودی (پوست نسل)、 اعتدال در ورودی (قواعد دامنه) ◦Asyncally calls 可隐藏延迟; در میان اعتدال ◦Definition ◦Definition ◦Lultiple ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦Logging ◦L

**Type:** Build
**Languages:** Python (stdlib, three-layer moderation harness), TypeScript
**前置要求：**مرحله 18 · 16 (لما گارد / گاراک / پیریت)
**Time:** ~60 minutes

## هدف یادگیری
-  توصیف طبقه بندی دسته بندی API OpenAI Moderation، و همچنین MLCommons آن با مجموعه Llama Guard 3 有何不同──
-  توصیف سه مدل لایه اعتدال (درآمدی، خروجی، سفارشی) ،并 اشاره به هر یک از حالت شکست طبقه بندی می کند.
-  توصیف API چشم انداز به عنوان پایه ی قبل از دوره LLM و چرا هنوز برای مطالعه مورد استفاده قرار می گیرد.
- توضیح جدول زمانی از دست دادن Azure

## 问题
درس 12-16  توصیف حملات و ابزار دفاعی. درس 29  پوشش سیستم های اعتدال پذیر در حال تعین، آنها در سطح محصولات تماس کاربر دفاعی خواهد کرد 操作化.

## 概念
### API OpenAI مودرات

`omni-moderation-latest`(2024) ・ بر اساس GPT-4o ・ یک بار调用即可对文本 +图像 分类 ・对大多数开发者免费

دسته بندی ها (منظور پاسخ) 中的 13 个 booleans):
- آزار و اذیت، آزار و اذیت/تهدید
- نفرت، نفرت/ تهدید
- خود آسیب، خود آسیب/مقصد، خود آسیب/مراد
- جنسی، جنسی/غیرقانونی
- خشونت، خشونت/گرافیک
- غیرقانونی، غیرقانونی/جنگبار

پشتیبانی چندرخی 适用于 `violence``self-harm`و`sexual`, اما برای استفاده مناسب نیست`sexual/minors`؛ بقايا فقط متن است

در`code/main.py`در مورد استفاده از کد ها، براي آموزش ساده بودن، ما مي خوايم`/threatening``/intent``/instructions`و`/graphic`زیر دسته ها  به والدین سطح بالا آنها خم شده

در چند زبان آزمون مجموعات بالا از نسل قبل، نمرات در مورد آزمون های مختلف 42 درصد افزایش یافت.

### نگهبان لاما 3/4

已在课16 覆盖──14 个 MLCommons خطر دسته بندی ها(组织方式不同于 OpenAI 13 个响应-方案 booleans)──支持 8 زبان (v3)──Llama Guard 4 (2025 年 4 月) 原生支持 多模,12B──

طبقه بندی های OpenAI و Llama Guard دارای تعدد و اختلافات هستند. OpenAI به عنوان یک دسته وسیع "غیرقانونی" خواهد بود.

### API چشم انداز (گوگل جیگسا)

早于 LLM-as-moderator 浪潮(پیش از سال 2020) سیستم امتیاز سمیتی٬Kategories:TOXICITY, SEVERE_TOXICITY, INSULT, PROFANITY, THREAT, IDENTITY_ATTACK٬单维度 primary score (TOXICITY),并带有子维度变异٬

این به طور گسترده ای به عنوان پایه تحقیقات مواد اعتدال پذیر استفاده می شود، زیرا این API 稳定、有文档، و دارای داده های کالیبراسیون سال هاست. برای استفاده در LLM مدرن، استفاده در مورد Llama Guard یا OpenAI اعتدال پذیر معمولا مناسب تر است.

### الگوی سه لایه

1. **Input moderation.**در نسل 前对用户提示 分类──اگر نشان داده شود،则拒绝── تاخیر: یک بار تماس با طبقه بندی کننده──
2. **Output moderation.**در تحویل پیش از تولید مدل 分类── اگر نشان داده شود،则替换为拒绝── تاخیر: نسل 后一次分类器调用──
3. **Custom moderation.**قوانین خاص حوزه ها (regex、allowists、business policy)

این سه لایه بر اساس طراحی است:دستوردی ورودی باید در نسل پیش تکمیل شود،دستوردی ورودی در نسل بعد اجرا شود.

### حالت شکست

- **Input only.**捕捉不到输出幻觉 (درسی ۱۲ تا ۱۴)
- **Output only.**اجازه دادن به هر گونه ورودی به مدل؛ افزایش هزینه؛ به مهاجم  افشا کردن استدلال داخلی
- **Custom only.**无法稳健覆盖各类类别;regexes 很脆弱──

طبقه بندی شده است.

### کاهش قیمت Azure

مدیر محتوای Azure: سال 242 月 به پایان رسید,2027 سال 2 月 به بازنشستگی رسید. توسط Azure AI Content Safety 替代,后者基于LLM,并与Azure OpenAI 集成.

### جایی که این در مرحله 18 قرار داره

درس 16 در زمینه تیم قرمز 中覆盖 مودراتینگ ابزارها―درس 29 覆盖 نشر مودراتینگ―درس 30 以当前 دوگانه استفاده قابلیت شواهد 收尾。


```figure
an-moderation-layers
```

## استفاده کن
`code/main.py`构建一个三层调节器:输入调节器(关键字 +类别分数) 、输出调节器(对输出使用相同的分类器) 、定制调节器(域规则) 。你可以将输入 跑过它,并观察哪一层捕捉到了什么──

## تحویلش بده
本课产 出 `outputs/skill-moderation-stack.md` برای تعیین یک پیاده سازی، آن را توصیه می کند تعدیل استیک پیکربندی: ورودی استفاده از کدام طبقه بندی کننده، خروجی استفاده از کدام طبقه بندی کننده، استفاده از کدام قوانین سفارشی، و همچنین موارد کناری استفاده از کدام قضاوت.

## تمرین
1. 运行 `code/main.py`将良性、边界和有害输入 跑过全部三层――报告在每种情况下哪一层触发――

2. 扩展 harness,加入针对特定类的Perspective-API-style toxicity scoring──比较其门行为与类分──

3. 阅读OpenAI Moderation API دوکس 和 Llama Guard 3 دسته بندی لیست。将每个OpenAI دسته بندی 映射到最接近的Llama Guard دسته بندی。找出三个无法干净映射的类型。

4. برای استفاده از دستیار کد (مانند GitHub Copilot) طراحی یک استیک اعتدال پذیری، شناسایی مرتبط ترین و غیر مرتبط ترین دسته بندی ها و ارائه قوانین سفارشی.

5. مدیر محتوای Azure در سال 2027 به بازنشستگی خواهد رسید.

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| OpenAI Moderation | "omni-moderation-latest" | 基于 GPT-4o 的 13-category (text) classifier，带部分 Multimodal support |
| Perspective API | "Google Jigsaw toxicity" | Pre-LLM-era toxicity scoring baseline |
| Llama Guard | "MLCommons 14-category" | Meta 的 hazard classifier（v3：8B text，8 langs；v4：12B Multimodal） |
| Input moderation | "pre-generation filter" | model call 前作用于 user prompt 的 classifier |
| Output moderation | "post-generation filter" | delivery 前作用于 model output 的 classifier |
| Custom moderation | "domain rules" | Deployment-specific rules（regex、allowlist、policy） |
| Layered moderation | "all three layers" | 标准生产部署模式 |

## 延伸阅读
- [OpenAI Moderation API docs](https://platform.openai.com/docs/api-reference/moderations) نقطه پایان همه اعتدال
- [Meta PurpleLlama + Llama Guard](https://github.com/meta-llama/PurpleLlama) لاما گارد ریپو
- [Google Jigsaw Perspective API](https://perspectiveapi.com/) امتیاز سمی
- [Azure AI Content Safety](https://learn.microsoft.com/en-us/azure/ai-services/content-safety/) جایگزینی Azure
