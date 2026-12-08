# امنیت  رازها API کلید 轮换 审核 سوابق  Guardrails

> 通过集中式 vault(HashiCorp Vault、AWS Secrets Manager、Azure Key Vault) حذف رازها 蔓延。绝不要把凭证存放在配置文件、VCS 中的 env files、spreadsheets 里。 اولویت استفاده از نقش های IAM، نه کلید های جامد;CI/CD استفاده از OIDC。AI-gateway الگوی است 2026 سال رابطه راه حل:app → دروازه → ارائه دهنده مدل، دروازه در زمان اجرا از دروازه 拉取证凭──在库 中轮换后, تمام برنامه ها会在几分钟内获取更新,也不需要部署, نیاز به حفظ 专业有新承诺── روتاسیون سیاست ≤90 روز; هر بار تنها در محل TruffleHog / GBA / GBA / GPCP 扫描 Vero-O:C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C `api.openai.com``api.anthropic.com`به عنوان مثال، برای جلوگیری از همه موارد خارج از کشور، عوامل محرک حادثه سال ۲۰۲۶: حمله به زنجیره تامین ورسل، از طریق شکستن مدارک CI / CD ، هزاران سرویس مشتری را افشا کرد.

**Type:** Learn
**Languages:** Python (stdlib, toy PII-scrubber + audit-log writer), TypeScript
**Prerequisites:** Phase 17 · 19 (AI Gateways), Phase 17 · 13 (Observability)
**Time:** ~60 minutes

## هدف یادگیری
- 列举四种秘密管理反模式 (این ها چهار الگوی ضد مدیریت مخفی هستند) 列举四种秘密管理反模式 (این ها چهار الگوی ضد مدیریت مخفی هستند) 列举四种秘密管理反模式 (این ها چهار الگوی ضد مدیریت مخفی هستند) 列举四种秘密管理反模式 (این ها چهار الگوی ضد مدیریت مخفی است) 列举四种秘密管理反模式 (این ها چهار الگوی ضد مدیریت مخفی است) 列举四种反模式 (این ها چهار الگوی ضد مدیریت مخفی است) 列举四种反模式 (این ها چهار الگوی ضد مدیریت مخفی است) 列举四种反模式 (این ها چهار الگوی جایگزین است) 列举四种反模式 (این ها یک الگوی جایگزین است)
- توضیح نماد کشش گيت-دروازه-از قفسه چرا استاندارد توليدي 2026 است
- 实现 یکتا با توکن های ثابت ((همین ارزش → همین جای) از PII scrubber,让语义得以保留。
- در مورد حادثه زنجیره تامین ورسل در سال 2026 و آموزش های مربوط به بهداشت مدارک CI/CD

## 问题
يه کارآموزی با کليد API ارسال کرد`.env` آنها به سرعت آن را حذف کردند. اما این کلید ها وارد تاریخچه گیت شده اند.  GitGuardian Scan آن را ضبط کرده است. و روند چرخش شما در Slack است.  اطلاع تیم.  بروزرسانی 40 فایل پیکربندی.  بازتعمیر تمام خدمات.  8 ساعت بعد، نیمی از خدمات شما به صورت آنلاین هستند. نیمی دیگر هنوز در انتظار انتشار پنجره ها هستند.

علاوه بر اين، دستورات كاربردي شامل است. شماره س س س من 123-45-6789.

علاوه بر این، پود LLM در کلستر EKS شما می تواند به هر میزبان اینترنت دسترسی داشته باشد. کسی از طریق جستجوی DNS داده ها را به دامنه کنترل شده توسط حمله کننده منتقل می کند. هیچ چیز مانع آن نمی شود.

امنیت خدمات LLM 必須处理这三类矢量,并能在事后证明这一点── والت پشتیبانی شده اعتبارها──PII scrubbing──网络输出过──审计日志 作为证据链──

## 概念
### 集中式 vault + IAM-role pull

**Vault**: HashiCorp Vault، مدیر اسرار AWS، Azure Key Vault، مدیر اسرار GCP٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

**IAM role**: اپلیکیشن/گیتهایت 通过IAM هویت 进行认证,而不是static key──Vault 在代币 生命周期内返回秘密──

**The AI-gateway pattern**دروازه در زمان درخواست از قفسه`OPENAI_API_KEY`在库中轮换;下一次请求拿到新钥──无需重新部署──

### سیاست گردش ≤ 90 روز

تمام کلید های API٬ توکن های ریشه والت٬ مدارک CI/CD٬ هرچه امکان داشته باشد، به طور خودکار چرخش٬ چرخش دستی٬ نیاز به ثبت و پیگیری٬

### اسکن مخفی

- **TruffleHog**对 commits 做 regex + entropy 检测。
- **GitGuardian** تجارت، نرخ دقت بالا
- **Gitleaks** OSS, در CI 中运行。

هر بار که انجامش بدم، اگه اطلاعاتي رو بازيابي کني، از پي آر بازيابي مي کني

### حالت عدم اعتماد صفر

- تمام حساب ها باید MFA فعال شوند
- 通过 SAML/OIDC استفاده از SSO。
- RBAC (Role-based) یا ABAC (Attribute-based) برای دسترسی به دانه های نازک استفاده می شود.
- توکن های کوتاه مدت ((以小时计,而不是天)
- حالت دستگاه   فقط اجازه می دهد تا دستگاه های بدن رمزگذاری دیسک را فعال کند

### شسته کردن PII / PHI

در سریع تر از زیرنویس خود خارج شوید:

1. شناختن شرکت ها ((سپاسی NER、پرسیدیو、تجاری)
2. 屏蔽匹配到的实体:`"My SSN is 123-45-6789"`→ `"My SSN is [SSN_TOKEN_A3F]"`
3. توکن سازی سازگار ((مجموعه ی رویکرد): همان ارزش 映射到同一位持有者,让LLM保留关系──
4. 可选: برای پاسخ LLM انجام نقشه برداری برعکس

فیلترهای Regex جامد می توانند الگوهای اساسی را ضبط کنند.

### محافظ های ورودی + ورودی

ورودی: جلوگیری از jailbreaks¬ ممنوعیت موضوعات؛ به گفته کاربر انجام نرخ-حد.

محصول: با استفاده از regex scrub 泄露的秘密(نمونه های کلیدی API٬ زمینه های رد در میان نمونه های ایمیل) ، با استفاده از طبقه بندی کننده 检测政策违规――

### لیست سفید خروج شبکه

خدمات LLM 位于专用子网:
- لیست سفید:`api.openai.com``api.anthropic.com`、قطرات آخر ویکتور DB٬قطرات آخر والت٬
- همه چیز دیگه: قطره
- DNS 通过 فقط اجازه دارین حل کنند  اجتناب از DNS تونل کردن از خارج شدن)

### دفترچه حسابرسی

هر بار تماس LLM از دفترچه نامتعدی، شامل:
- . زماني
- کاربر / مستاجر
- به خاطر حریم خصوصی، نماد خام را ثبت نکن)
- مدل + نسخه
- تعداد نمره ها
- هزینه
- جواب هاش
- هر سفري که از راه دوري انجام ميده

根据 مقررات 保留(SOC 2 1 سال,HIPAA 6 سال)

### حادثه ورسل 2026

حمله زنجیره تامین: شناسایی داده های CI/CD که به شدت شکست خورده است  انتشار هزاران سرویس مشتری

### باید شماره ی یادت باشه

- سیاست گردش:≤ 90 روز¬¬
- هر بار انجامش بده
- ورسل 2026:CI/CD 凭据被泄露 → 数千个客户环境 泄露
- نگه داشتن دفترچه بازرسی:SOC 2 = 1 سال،HIPAA = 6 سال


```figure
i4-vault-rotation
```

## استفاده کن
`code/main.py`实现 یک اسکرور PII با توکن های ثابت و همچنین یک دفترچه حسابرسی فقط

## تحویلش بده
本课生成 `outputs/skill-llm-security-plan.md` بر اساس دامنه قانونی و وضعیت فعلی، برنامه ریزی مهاجرت خزانه­های خزانه­های، سکرور­ها، ورود­ها، دفتر­های بازرسی­ها

## تمرین
1. 运行 `code/main.py`◊ ارسال دو نقل قول از همان SSN ◊ تایید دو دریافت یک جای گیرنده
2. برای استفاده از OpenAI + Anthropic + Weaviate در برنامه های کاربردی vLLM-on-EKS طراحی سیاست خروج شبکه
3. شما در تاریخچه ی گیت یک کلید را پیدا کردید.
4. دفترچه حسابرسی شما هر روز رشد 10 گیگابایت است.
5. 论证 ریورس توکناسیون (把真实值替换回 LLM پاسخ) آیا ارزش پیچیدگی آن را دارد یا اینکه جای دارندگان را قابل مشاهده بهتر سازد.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Vault | "secrets store" | 集中式 credential management service |
| IAM role | "identity-based auth" | app assume 的 role；返回 short-lived creds |
| OIDC for CI/CD | "cloud-issued tokens" | CI 中没有 static keys — 通过 OIDC 建立 identity |
| TruffleHog / GitGuardian / Gitleaks | "secret scanners" | commit-time secret detection |
| RBAC / ABAC | "access control" | Role-based vs attribute-based |
| PII scrubbing | "data masking" | 移除敏感 entities 或对其 tokenization |
| Consistent tokenization | "stable placeholders" | Same value → same token each time |
| Mesh approach | "Mesh tokenization" | 保留语义的 tokenization pattern |
| Egress whitelist | "outbound allowlist" | 只有允许的 domains 可访问 |
| Audit log | "immutable history" | 用于 compliance 的 append-only record |

## 延伸阅读
- [Doppler — Advanced LLM Security](https://www.doppler.com/blog/advanced-llm-security)
- [Portkey — Manage LLM API keys with secret references](https://portkey.ai/blog/secret-references-ai-api-key-management/)
- [Datadog — LLM Guardrails Best Practices](https://www.datadoghq.com/blog/llm-guardrails-best-practices/)
- [JumpServer — Secrets Management Best Practices 2026](https://www.jumpserver.com/blog/secret-management-best-practices-2026)
- [Microsoft Presidio](https://github.com/microsoft/presidio) شناسایی و ناشناس سازی PII
- [HashiCorp Vault docs](https://developer.hashicorp.com/vault/docs)
