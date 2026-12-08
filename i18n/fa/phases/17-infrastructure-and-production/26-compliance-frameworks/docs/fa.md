# مطابقت  SOC 2 ✓ HIPAA ✓ GDPR ✓ PCI-DSS ✓ EU AI Act ✓ ISO 42001

> برای قراردادهای شرکت های سال 2026، پوشش چند چارچوبی، یک راه اساسی است.**EU AI Act**از سال 2024 تا سال 2024: از روز 1 آگوست تا سال 4؛ بیشتر از تعهدات با ریسک بالا از سال 2026 تا سال 5 اجرا می شود.**Colorado AI Act**:2026 سال 6 月 30 日生效( توسط SB25B-004 از 2026 سال 2 月延期)  به سیستم های با ریسک بالا  انجام ارزیابی تاثیر،并赋予申诉AI تصمیمات.**SOC 2 Type II**: در واقع B2B AI 要求(fintech  نیاز به نوع II، نه نوع I)**GDPR**: بزرگترین جریمه ویژه AI ثبت شده در هولند DPA در سال 2024 در ماه سپتامبر برای Clearview AI در حدود 30.5 میلیون یورو؛ تضمین ایتالیا در ماه دسامبر 2024 در مورد OpenAI در حدود 15 میلیون یورو است.**HIPAA**:受医疗保健约束  没有BAA,不能将PHI 发送到外部AI服务**PCI-DSS**:AI-interaction-layer 覆盖 نیاز به تنظیم + قرارداد، به طور خودکار برآورده نمی شود**ISO 42001**:新兴 AI گورننس 标准,正与ISO 27001 一起成为越来越常见的采购要求.参考资料:OpenAI 维持 SOC 2 نوع 2、ISO/IEC 27001:2022、ISO/IEC 27701:2019、GDPR/CCPA/HIPAA (BAA) /FERPA، و همچنین PCI-DSS-Framing از اجزای پرداخت ChatGPT.

**类型：**学习
**语言：**(Python 可选  موافقت است سیاست + فرآیند، نه کد) ، TypeScript
**前置要求：**مرحله 17 · 25 ((امنیت) ، مرحله 17 · 13 ((ببیننده بودن)
**时间：**حدود 60 دقیقه

## هدف یادگیری

- 列举与LLM محصولات 相关的7 چارچوب 2026،并将每个框架 匹配到一个客户细分――
- 引用 جدول زمانی اجرای قانون هوش مصنوعی اتحادیه اروپا ((2024 سال 8 月生效;2026 سال 8 月执行高风险要求) و دو دسته از جرمانات (上限)
- توضیح اینکه چرا پاکسازی پس از پردازش PII برای GDPR کافی نیست، و اشاره کرد که ویرایش لایه نتیجه گیری در زمان واقعی است.
- وصف نقشه برداری کنترل های بین چارچوب ها (مثلاً کنترل دسترسی) 映射到ISO 27001 A.5.15-5.18 + GDPR ماده 32 + HIPAA §164.312 (a))

## 问题

 نیاز خرید مشتری یک شرکت به SOC 2 نوع II  GDPR  HIPAA BAA  ISO 27001 و همچنین  بیانیه موافقت با قانون AI اتحادیه اروپا                                                                                                                                                                                                                                            

چند فریم ورک  پوشش نیست LLM  مشکل  این یک مشکل سازمانی-SaaS  مشکل است،并叠加 LLM-متمرکز 要求── 2026 سال تیم خرید می خواهد یک ماتریس: هر فریم ورک یک صف، هر کنترل یک صف، نه یک PDF──

## 概念

### 七个框架

| Framework | 范围 | LLM-specific requirement |
|-----------|-------|--------------------------|
| SOC 2 Type II | B2B SaaS baseline | 在 6-12 个月内审计 process controls |
| HIPAA | US healthcare | 需要 BAA；没有签署协议，PHI 不能离开 infrastructure |
| GDPR | EU users | Real-time PII redaction；data subject rights；Article 30 records |
| PCI-DSS | Payment data | AI 接触 payment 时需要 configuration + contracts |
| EU AI Act | Serving EU users | Risk tier classification；high-risk systems：conformity assessment、documentation、logging |
| Colorado AI Act | Serving CO residents | Impact assessments；right to appeal |
| ISO 42001 | AI governance | 新兴；与 ISO 27001 搭配 |

### جدول زمانی قانون هوش مصنوعی اتحادیه اروپا

- سال 2024 سال 8 月 1 日:生效──
- سال 2025 سال 2 月 2 日: شیوه های ممنوعیت هوش مصنوعی 开始执行。
- سال 2026 8 月 2 日: سیستم های با ریسک بالا 开始执行( ارزیابی سازگاری٬ مستند سازی٬ ثبت نام)
- سال 2027: قانون سازي هماهنگ شده

سطوح ریسک:قابل قبول نیست (منظور) ✓ ریسک بالا (امتثال + ثبت) ✓ ریسک محدود (شفافیت) ✓ خطر کم (غیر محدود) ✓ اکثر B2B LLM SaaS ها در زمینه های شغلی، اعتبار، آموزش، اجرای قانون، مهاجرت، خدمات ضروری در معرض خطر بالایی قرار دارند

罚款(مادة 99): نقض تعهدات سیستم با ریسک بالا ((مادة 99))) تا 15 میلیون یورو یا کل سالیۀ کسب و کار جهانی 3٪؛ اعمال ممنوعه هوش مصنوعی ((مادة 99)) تا 35 میلیون یورو یا 7٪؛适用较高者。

### GDPR  ویرایش در زمان واقعی استانداردی

پاکسازی پس از پردازش ((在 LLM 看到之后再编辑 PII) نیست قابل辩护姿态  مدل 已看到了数据──

- در تماس LLM قبل از شناسایی شرکت انجام شود.
- یک致的 टोकانیزاسیون (Mesh approach) حفظ语义。
- 仅存删除提示 + 已同意选择进入原料──

موارد اجرا اخیر:DPA هلندی در ماه سپتامبر 2024 به کلیروئو AI به میزان 30.5 میلیون یورو، بزرگترین جریمه GDPR خاص AI است که تاکنون ثبت شده است؛ Garante ایتالیا در ماه دسامبر 2024 به عنوان 15 میلیون یورو به OpenAI، بزرگترین جریمه خاص LLM است، اگرچه این جریمه در ماه مارس 2026 در شکایت رد شد و تصمیم هنوز در بررسی بیشتر است.

### HIPAA  BAA 不是可选项

没有签署 Business Associate Agreement,你不能将PHI 发送给外部AI服务──三大超级级 LLM平台──Bedrock、Azure OpenAI、Vertex)都提供BAAs──OpenAI直播API 提供BAA──人类直播API 提供BAA──发送PHI 前必须确认──

### SOC 2 نوع II

نوع I: کنترل ها 已设计并记录──
نوع دوم: کنترل ها در 6 تا 12 ماه فعال هستند.

2026 سال خرید B2B 默认要求 نوع II。 نوع I است起点؛ نوع II است门──

常见审计驱动:مدت های دسترسی ((谁看了什么) 、 مدیریت تغییر ((如何部署) 、评估 ریسک ((每季度) 、 پاسخگویی به حوادث ((测试过吗?)  مرحله 17 · 25 中的审计日志 可直接复用──

### نقشه برداری میان چارچوب ها

یک سیاست کنترل دسترسی                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          

| Control | Frameworks |
|---------|-----------|
| Access logging | ISO 27001 A.5.15-5.18、GDPR Art. 32、HIPAA §164.312(a) |
| Change management | ISO 27001 A.8.32、PCI DSS Req. 6、HIPAA breach-notification scope |
| Encryption in transit | ISO 27001 A.8.24、GDPR Art. 32、HIPAA §164.312(e) |
| Secrets management | ISO 27001 A.8.19、PCI DSS Req. 8、SOC 2 CC6.1 |

ابزار های مطابقت (Drata,Vanta,Secureframe) این نوع نقشه برداری را خودکار می کنند.

### ISO 42001  新兴

در سال 2023 منتشر شد. در کنار ISO 27001، این امر به عنوان یک چارچوب برای مدیریت هوش مصنوعی، شامل مدیریت ریسک، کیفیت داده ها، شفافیت، نظارت انسانی است.

### پروفایل OpenAI

OpenAI  حفظ SOC 2 نوع 2 ISO/IEC 27001:2022 ISO/IEC 27701:2019 GDPR/CCPA/HIPAA (BAA) /FERPA و همچنین PCI-DSS قطعات پرداخت ChatGPT 👇

### باید شماره ی یادت باشه

- قانون هوش مصنوعی اتحادیه اروپا 罚款: حداکثر 15 میلیون یورو / 3٪ ((اجازه های با ریسک بالا، ماده 99 ((4)) ؛ حداکثر 35 میلیون یورو / 7٪ ((عملیات ممنوع، ماده 99 ((3)))
- اجرای قانون هوش مصنوعی اتحادیه اروپا با ریسک بالا: 2026 年 8 月 2 日
-  بزرگترین جریمه GDPR خاص AI: €30.5M,Clearview AI(DPA هلندی,2024年9月)
- حداکثر جریمه GDPR مخصوص LLM: €15M,OpenAI(گارانت ایتالیا,2024 年 12 月;2026 年 3 月上诉推翻)
- SOC 2 نوع II  پنجره:6-12 个月的 کنترل های اجرا شده
- قانون هوش مصنوعی کلرادو 生效日期:2026 年 6 月 30 日 ◎ توسط SB25B-004 از 2026 年 2 月延期)


```figure
i4-control-matrix
```

## استفاده کن

`code/main.py`یک جداول برقی نقشه برداری مطابق با Python نوشته شده است  给定一个控制,列出它满足的框架──

## تحویلش بده

本课会生成 `outputs/skill-compliance-matrix.md`△ بخش مشتری و جغرافیا، چارچوب و کنترل های مورد نیاز مشخص شده

## تمرین

1. اولین مشتری شرکت شما نیاز به SOC 2 نوع II، HIPAA BAA، EU AI قانون اعلامیه است.
2. طبق قانون AI اتحادیه اروپا، در مورد سه محصول LLM که فرضیه ای دارند چه تغییراتی در آن رخ می دهد؟
3. شما به طور ناخواسته PHI رو به ارائه دهنده بدون BAA فرستاده بوديد.
4. 论证 ISO 42001 برای یک فروشنده هوش مصنوعی در بازار متوسط برای اینکه در سال 2026 آیا ضروری است
5. به حداقل سه کنترل چارچوبی نقشه برداری کنید.

## 关键术语

| Term | 人们的说法 | 实际含义 |
|------|------------|----------|
| SOC 2 Type II | “audited controls” | Controls 在 6-12 个月内运行，并经过独立 attestation |
| HIPAA BAA | “healthcare contract” | Business Associate Agreement；PHI 必需 |
| GDPR | “EU privacy” | Real-time PII redaction 是 2026 年可辩护标准 |
| EU AI Act | “EU AI rules” | 2026 年 8 月执行 high-risk；€15M / 3%（high-risk obligations）— €35M / 7%（prohibited practices） |
| Colorado AI Act | “US AI state law” | 2026 年 6 月 30 日生效（由 SB25B-004 延期）；impact assessments |
| ISO 42001 | “AI governance” | AI risk + transparency 的新兴 framework |
| ISO 27001 | “security ISMS” | Information Security Management System baseline |
| Conformity assessment | “EU AI doc package” | High-risk requirement：docs、testing、logging |
| Cross-framework mapping | “one control, many frames” | 单个 policy 满足多个 framework controls |

## 延伸阅读

- [OpenAI Security and Privacy](https://openai.com/security-and-privacy/)  به پروفایل انطباق مراجعه کنید
- [GuardionAI — LLM 合规 2026：ISO 42001, EU AI Act, SOC 2, GDPR](https://guardion.ai/blog/llm-compliance-guide-iso-42001-eu-ai-act-soc2-gdpr-2026)
- [Dsalta — SOC 2 Type 2 审计指南 2026：10 个 AI 控制措施](https://www.dsalta.com/resources/ai-compliance/soc-2-type-2-audit-guide-2026-10-ai-powered-controls-every-saas-team-needs)
- [EU AI Act official text](https://eur-lex.europa.eu/eli/reg/2024/1689/oj) منبع اصلی 
- [Colorado AI Act](https://leg.colorado.gov/bills/sb24-205) منبع اصلی 
- [ISO/IEC 42001:2023](https://www.iso.org/standard/81230.html) سیستم مدیریت هوش مصنوعی 标准。
