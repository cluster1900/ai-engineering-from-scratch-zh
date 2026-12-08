# 模型演示界面: از تابع تا کاربرد قابل اشتراک گذاری

> 模型演示 یک بخش دارد:输入、模型调用和输出―― در قبل از اشتراک گذاری لینک، ابتدا برای هر بخش محدودیت تعیین کنید――

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 11 · 13（构建生产级 LLM 应用）、Phase 17 · 08（推理指标）、Phase 17 · 19（AI 网关）
**Time:** ~90 分钟

## هدف یادگیری

- 写出演示的输入、模型调用和输出约定,并为每部分设定限制──
- با استفاده از یک کتابخانه استاندارد یک برنامه HTTP ایجاد کنید که شامل یک صفحه HTML باشد، یک نقطه JSON و یک نقطه ارسال رویداد سرور.
- 根据 هزینه از پایین تا بالا واردات تایید،并返回 قادر به اطلاع کاربران از گام بعدی عملیات JSON 错误――
- استفاده از هر سطل دستورات مشتری، حداکثر مقدار روزانه و دستورات بازدید قابل انتخاب، حفاظت از نمایش عمومی
- 编写不保留输入文本和客户端地址的请求日志──
- مقایسه نمایش استاندارد با دو نسخه چارچوب، و اشاره کرد که نمایش باید به عنوان سیگنال محصول ارتقا یابد.

## 问题

مدل شما در دفترچه ی یادداشت شما اجرا می شود. حالا یک بازرس می خواهد 10 نوع ورودی را امتحان کند. یک مشتری می خواهد یک بار در تلفن همراه شما نتایج را بررسی کند.

notebook 单元格 بدون محدودیت ورودی، همچنین هیچ پیشرفت نشان نمی دهد.

- کاربر یک فایل ۴۰ هزار تا را به اشتراک گذاشت.
- یک اسکرین در یک دقیقه 500 درخواست ارسال می شود. هر درخواست یک بار یک مدل پرداخت را شروع می کند.
- صفحه هشت ثانیه هیچ محتوا ای نشان نداد، پس کاربر دوباره به چهار بار کلیک کرد.
- 服务器日志 هر ورودی را حفظ می کند، از جمله ورودی که شامل شماره حساب مشتری است.

 نمایش رابط با استفاده از مقدار کمی کد به طور قابل پیشگیری از این اشکال است.

## 概念

### نمایش یه قراریه

هر نمایش سه بخش دارد. واردات محتوای ارسال شده توسط کاربر است. مدل استفاده از واردات به عنوان خروجی تبدیل می شود.

قبل از اينکه صفحه ي تدوين رو بنويسيد، اول اين پيام رو بنويسيد:

| 部分 | 需要回答的问题 | 本课的答案 |
|------|--------------------|-----------------------|
| 输入 | 什么类型、多大、允许哪些字符？ | 长度为 1 到 500 个字符的字符串，不含控制字符 |
| 模型调用 | 一次调用需要多久、成本多少？ | 一个不到一毫秒即可运行完毕、没有调用费用的玩具关键词模型 |
| 输出 | 成功和失败时，用户分别看到什么？ | 标签、分数和回复，或带有操作提示的 JSON 错误 |

نوت بوک  هیچ محدودیتی برای این سه بخش تعیین نکرده است.

```mermaid
flowchart LR
  Page[HTML form] --> Size[Body size check]
  Size --> Token[Access token check]
  Token --> Bucket[Token bucket per client]
  Bucket --> Valid[Input validation]
  Valid --> Cap[Daily usage cap]
  Cap --> Model[Model call]
  Model --> Reply[JSON reply or token events]
  Size -.->|413| Err[JSON error with a hint]
  Token -.->|401| Err
  Bucket -.->|429| Err
  Valid -.->|422| Err
  Cap -.->|503| Err
```

 بررسی به ترتیب از پایین تا بالا اجرا می شود.  درخواست بی اثر در اولین بررسی که به تصویب نرسیده متوقف می شود، بنابراین تقریباً منابع سرور را مصرف نمی کند.

### در مدل运行 قبل از آزمایش

براوزر می تواند قبل از ارسال هر محتوا واردات را بررسی کند.`maxlength`و`required`属性,无需网络调用就能向用户提供反──这些检查只能帮助遵守规则的用户──任何客户端都可以绕过页面发送请求,所以服务器必须重复每一个检查──

بررسی سرور بر اساس هزینه از پایین تا بالا:

1. 读取 `Content-Length`در خواندن درخواست قبل از رد کردن بیش از حد درخواست شده
2. 解析 JSON درخواست ها。 رد کردن درخواست ها。
3. 检查字段──拒绝空文本、超长文本和控制字符──
4. فقط از طریق درخواست کل بررسی، می توان یک مدل مورد استفاده استفاده قرار داد.

| 未通过的检查 | HTTP 状态 | 错误代码 |
|--------------|-------------|------------|
| 没有 `Content-Length` 请求头 | 411 Length Required（需要长度） | `length_required` |
| `Content-Length` 不是数字 | 400 Bad Request（错误请求） | `bad_length` |
| 请求体超过 4,096 字节 | 413 Content Too Large（内容过大） | `body_too_large` |
| 尚未收到 `Content-Length` 指定的字节数，请求体就停止传输 | 408 Request Timeout（请求超时） | `request_timeout` |
| 内容类型不是 JSON | 415 Unsupported Media Type（不支持的媒体类型） | `unsupported_media_type` |
| 请求体不是 JSON 对象 | 400 Bad Request（错误请求） | `bad_json` |
| 文本缺失、为空、过长或含有控制字符 | 422 Unprocessable Content（无法处理的内容） | `missing_text`、`empty_text`、`text_too_long`、`control_characters` |

RFC 9110 تعریف این حالت کد و نامها

نمونه بخشی از طراحی ورودی است. نمونه به کاربران نشان می دهد که ورودی مناسب چیست. همچنین اجازه دهید که معاینان فقط یک بار کلیک کنند تا بتوانند آزمایش کنند. برای هر نوع ورودی، یک نمونه را انتخاب کنید.

### 让用户知道模型正在工作

模型调用可能需要几秒钟. اگر بدون رد، کاربر نمی تواند تفاوت بین مدل کند و آسیب دیده صفحه را تشخیص دهد.

صفحه این کلاس چهار نوع عکس را ارائه می دهد:

- درخواست در زمان اجرا ممنوع است ارسال بر اساس
- 显示 شده زمان، هر 100 میلی ثانیه تازه می شود
- اولین نشانه تا وقتی که رسید، اولین نشانه را نشان داد
- لطفاً تمومش کن، تمام مدتش رو نشان بده

در یادگیری[推理指标](../../08-inference-metrics-goodput/)时,首代币 时间(TTFT) یک شاخص سرور است.

### شکل ارسال و خروج

语言模型个别代币 生成回复. اگر سرور منتظر باشد تا آخرین تاکن ارسال شود، کاربر باید منتظر کل فرآیند تولید باشد.

服务器发送事件(سرور ارسال رویدادها،SSE) است که استاندارد شکل این رفتار را تحقق بخشید.`text/event-stream` هر اتفاق توسط یک گروه`event:`و`data:`行组成,并以一个空行结束──WHATWG HTML 标准 تعریف این قالب──

```text
event: token
data: {"index":0,"text":"Label:"}

event: token
data: {"index":1,"text":" positive."}

event: done
data: {"label":"positive","score":1.0,"tokens":11}
```

浏览器提供用于 SSE 的 `EventSource`接口, اما فقط ارسال می کند GET درخواست.GET درخواست خواهد شد وارد و وارد URL, و Web  سرور و代理会 URL را به نوشتن بازدید日志.`fetch()`و`response.body.getReader()`读取响应,并自行解析事件格式──

流式响应存在单次 JSON 回复没有问题: سرور در اولین توکن 之前就发送了状态码200―― اگر مدل بعد از آن شکست خورد، سرور نمی تواند دوباره تغییر حالت کد کند―― بنابراین، سرور در جریان یک ارسال خواهد کرد`error`事件,由页将该事件显示为错误――

در ساخت[生产级 LLM 应用](../../../11-llm-engineering/13-production-app/)时,框架替你通过SSE 发送代币――本课写同样的协议,让你能够看到服务器发送的每一行――

###  نوشتن اطلاعات اشتباه کاربر قادر به انجام این عمل

误信息 دارای دو وظیفه است: به کاربر بگویید چه اتفاقی افتاده و به کاربر بعدی بگویید چه کاری باید انجام دهد. برای کسانی که با سیستم آشنا نیستند، ردیابی کامل هیچ یک از آنها را انجام نمی دهد.

هر خطا در این نمایش از ساختار JSON یکسان استفاده می کند:

```json
{
  "error": {
    "code": "text_too_long",
    "message": "The text has 812 characters. The limit is 500.",
    "hint": "Shorten the text to 500 characters or fewer.",
    "request_id": "a8f3c2b435e3"
  }
}
```

- `code`در حال حاضر، این یک نوع از سیستم عامل است.
- `message`陈述事实,并附上用户需要的数值──
- `hint` یک کاربر را به اجرا بگذارید
- `request_id`به گزارش کاربر مرتبط به یک日志 ثبت کنید

RFC 9457  معیاری اشکال خطای API HTTP را تعریف کرده است، به عنوان جزئیات مشکل نامیده می شود.

### امنیت اشتراک گذاری نمایش عمومی

Openlink will change the population of people who can send requests. برای هر نوع خطر یک روش کنترل طراحی می شود:

| 风险 | 本演示中的控制措施 | 面向更多受众的控制措施 |
|------|----------------------|-------------------------------|
| 单个客户端发送过多请求 | 每客户端一个令牌桶，配合 429 和 `Retry-After` | 登录后按用户限流 |
| 陌生人发现链接 | `Authorization` 请求头中的可选访问令牌 | 通过身份提供方实现单点登录 |
| 总成本无限增长 | 每日用量上限，配合 503 和 `Retry-After` | 模型提供方的支出限制和告警 |
| 输入非常大或异常 | 请求体大小限制、文本长度限制、控制字符检查 | 输入与输出的内容审核 |
| 日志保留私人输入 | 只记录输入长度和客户端的带密钥哈希 | 日志保留期限与访问控制 |

اجازه دهید بطری با استفاده از دو عدد استفاده کند. ظرفیت تعیین می کند که یک مشتری بیشترین قدرت را برای ارسال چند درخواست دارد. سرعت تکمیل تعیین می کند که سرعت درخواست طولانی مدت چیست. هر درخواست یک حکم استفاده می کند.

```text
tokens = min(capacity, tokens + refill_rate * seconds_since_last_request)
accept the request if tokens >= 1, then subtract 1
```

桶为空时,服务器 برگشت `429 Too Many Requests`RFC 6585 定义 شده است حالت کد 429,并允许服务器附带 `Retry-After`响应头──本演示始终添加该响应头,给出距离下一个令牌可用还需要等待的数秒.

演示 با استفاده از آدرس IP مشتری به عنوان کلید تکه. در پشت طرف نماینده، هر درخواست از آدرس نمایندگی است، بنابراین همه کاربران یک تکه را به اشتراک می گذارند. در این زمان، باید از عنوان درخواست تنظیمات نماینده خود آدرس مشتری را بخوانید.

در یادگیری[AI 网关](../../19-ai-gateways/)时,网关按租户执行限流――演示也需要同样的控制,只是规模较小――限流控制单个客户端,但没有控制总量――百个客户端即使都没有超越各自的限制,仍然可能尽全预算――使用量上限统计一天内所有模型调用,并在达到固定数次后拒绝调用新调用――

روز و واردات نیز نیاز به دقت پردازش شده است.`http.server`处理器 می کند IP آدرس و درخواست را به عنوان یک خطای استاندارد نوشتن. اگر واردات در URL قرار گیرد، واردات نیز به日志 وارد می شود. این نمایش جایگزین این日志 می شود. هر درخواست فقط یک رکورد می نویسد که شامل مسیر، کد وضعیت، کد خطا، تاخیر و طول واردات است. آدرس مشتری به همراه کلید hash تبدیل می شود. به این معنی که با استفاده از hash ارزش رمز محرمانه محاسبه می شود، شما نیازی به ذخیره کردن آدرس را در بر اساس درخواست آمار مشتری ندارید.

告诉 کاربر چه اطلاعاتی را حفظ کرده اید                                                                                                                                                                                                                                                           

### 演示何时成为产品

نمایش از طریق یک فرآیند ارائه خدمات، به مردم شناخته شده و کوتاه مدت صحبت می کند.

- هر کسي که خارج از تيم اون رو هر هفته ميکنه
- کسی هدف قابل استفاده را مطرح کرده یا گزارش خدمات را قطع کرده.
- کاربر درخواست ثبت نام 保存结果或查看历史──
- هزینه های ماژول هفتگی به یک پروژه در بودجه تبدیل می شوند.
- 输入包含 تحت قرارداد یا قانون بسته شده داده ها

| 属性 | 演示 | 产品 |
|----------|------|---------|
| 用户 | 已知人群，短时会话 | 未知人群，每日使用 |
| 状态 | 无 | 账户、历史、已保存的结果 |
| 可用性 | 尽力而为，单进程 | 书面目标、副本、值班责任人 |
| 成本控制 | 一个每日用量上限 | 每用户配额和计费 |
| 可观测性 | 每请求一条日志 | 链路跟踪、指标和告警 |

در این زمینه، باید به تکنولوژی تولید در برنامه های LLM در سطح تولید منتقل شود. این فناوری به افزایش هویت واقعی، مدل های ذخیره سازی، ردیابی لینک و ردیابی هزینه های هر کاربر کمک می کند.

```figure
demo-token-bucket
```

## 动手构建

فقط يه پرونده هست`code/main.py`,به جز استاندارد库 نیازی به هیچ اعتمادی ندارد.

```bash
python3 code/main.py
```

خود چک می کند که چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک چک

```bash
python3 code/main.py --serve
```

در مرورگر باز شد`http://127.0.0.1:8000`❖ بر روی Ctrl+C 停止服务器✔

### 第1 步: مدل调用

模型 یک ابزار کلیدی کلمه شمارنده است، متن را به صورت راست، منفی یا متوسط نشان می دهد.

```python
def classify(text):
    words = WORD_RE.findall(text.lower())
    positive = sum(1 for word in words if word in POSITIVE)
    negative = sum(1 for word in words if word in NEGATIVE)
    score = (positive - negative) / max(1, positive + negative)
    if score > 0:
        label = "positive"
    elif score < 0:
        label = "negative"
    else:
        label = "neutral"
    return {"label": label, "score": round(score, 3), "positive_cues": positive,
            "negative_cues": negative, "words": len(words)}


def generate(text):
    result = classify(text)
    reply = (
        f"Label: {result['label']}. Positive cues: {result['positive_cues']}. "
        f"Negative cues: {result['negative_cues']}. Words read: {result['words']}."
    )
    parts = reply.split(" ")
    yield parts[0]
    for part in parts[1:]:
        yield " " + part
```

换成真实模型时, فقط باید عوض بشه `generate` در میان آنها قرار دادن API 调用或本地模型──保持函数签名不变:输入字符串,输出代币──验证器、限制和页面都保持不变──

### مرحله دوم: اثبات و پاسخ اشتباه

یک نوع غیر معمول شامل تمام خطا ها است. شامل کد وضعیت HTTP است.

```python
class DemoError(Exception):
    def __init__(self, status, code, message, hint, headers=None):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message
        self.hint = hint
        self.headers = dict(headers or {})


def validate_text(payload, max_chars=MAX_CHARS):
    if "text" not in payload:
        raise DemoError(422, "missing_text", 'The field "text" is missing.', 'Add a "text" field with your input.')
    text = payload["text"]
    if not isinstance(text, str):
        raise DemoError(422, "text_not_string", 'The field "text" is not a string.', "Send the input as a string.")
    text = text.strip()
    if not text:
        raise DemoError(422, "empty_text", "The text is empty.", "Type a sentence or pick an example.")
    if len(text) > max_chars:
        raise DemoError(422, "text_too_long", f"The text has {len(text)} characters. The limit is {max_chars}.",
                        f"Shorten the text to {max_chars} characters or fewer.")
    if CONTROL_RE.search(text):
        raise DemoError(422, "control_characters", "The text contains control characters.",
                        "Remove the hidden characters, then send the text again.")
    return text
```

验证器 ابتدا اولین خالی خالی را حذف می کند. فقط حاوی خالی است.`check_body_size`و`parse_json_body`برای 411、413、415 و 400 حالت استفاده از همان الگوی`error_body`هرچیزی میشد`DemoError`转换为概念部分展示的 JSON 结构──

### 第3 步:令牌桶

```python
class TokenBucket:
    def __init__(self, capacity, refill_per_second, now):
        if capacity < 1:
            raise ValueError("capacity must be at least 1")
        if refill_per_second <= 0:
            raise ValueError("refill_per_second must be positive")
        self.capacity = float(capacity)
        self.refill_per_second = float(refill_per_second)
        self.tokens = float(capacity)
        self.updated = now

    def take(self, now, cost=1.0):
        elapsed = max(0.0, now - self.updated)
        self.tokens = min(self.capacity, self.tokens + elapsed * self.refill_per_second)
        self.updated = now
        if self.tokens >= cost:
            self.tokens -= cost
            return 0.0
        return (cost - self.tokens) / self.refill_per_second
```

`take` در زمان قبول درخواست به 0.0 برگردد؛ در غیر این صورت، فاصله بازگشت از بطری درکنار کافی است که تعداد ثانیه را انتظار داشته باشد.`Retry-After`

`RateLimiter`در`OrderedDict`در هر کليدي يه سطل نگه داريد.`ThreadingHTTPServer`در یک روش مستقل برای پردازش هر درخواست، بنابراین با استفاده از قفل حفاظت از این لغت.`max_clients`时,限流器会移除最久未发发请求的客户端──被移除的客户端 下次请求时,会获得一个装满的桶──将`max_clients` تنظیمات بالاتر از تعداد مشتری فعال مورد انتظار شما است 

حدود کننده قبول یک `clock`参数──测试传入 `FakeClock`، پس بدون انتظار واقعی، زمان رو می تونیم به جلو پیش ببریم`UsageCap`با استفاده از همان مدل ساعت پردازش کل روز: با استفاده از 86,400 ثانیه پنجره ثابت، تعداد دفعات استفاده می شود و در نهایت به فاصله پنجره بعدی باز می گردد و تعداد ثانیه انتظار می شود.

### 第4 步:事件流

```python
def sse_event(event, data):
    payload = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    return f"event: {event}\ndata: {payload}\n\n".encode("utf-8")


def stream_events(text, generate_fn=generate, delay=0.0, sleep=time.sleep):
    count = 0
    try:
        for token in generate_fn(text):
            yield sse_event("token", {"index": count, "text": token})
            count += 1
            if delay:
                sleep(delay)
    except Exception:
        yield sse_event("error", MODEL_ERROR)
        return
    result = classify(text)
    yield sse_event("done", {"label": result["label"], "score": result["score"], "tokens": count})
```

`json.dumps`میخوام توی خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط خط`\n`این دو حرف. بنابراین، هر رویداد تنها یک خط داده است، که شامل تغییر اصلی نیست.

生成器捕获模型故障,并发送 `error`.حوادث، چون سرورها حالت رو ارسال کرده`delay`و`sleep`参数 می تواند سرعت جریان را در نمایش مرورگر کند و در عین حال اجازه دهد آزمایش سریع باشد.

### 第5 步: درخواست پردازنده

`DemoHandler`继承自`BaseHTTPRequestHandler`✿POST  پردازنده بر اساس مفهوم بخش ذکر شده ترتیب اجرا چک:

```python
def do_POST(self):
    app = self.server.app
    request_id = uuid.uuid4().hex[:12]
    client_id = self.client_address[0]
    started = time.perf_counter()
    route = self.path if self.path in self.routes else "other"
    status, code, chars = 200, None, 0
    try:
        declared = self.headers.get("Content-Length")
        try:
            if route == "other":
                raise DemoError(404, "not_found", "This endpoint does not exist.",
                                "Send requests to /api/predict or /api/stream.")
            size = check_body_size(declared, app.config.max_body_bytes)
        except DemoError:
            self.drain(int(declared) if declared and declared.isdigit() else 0)
            raise
        try:
            body = self.rfile.read(size)
        except TimeoutError:
            self.close_connection = True
            raise DemoError(408, "request_timeout", "The request body did not arrive in time.",
                            "Send the request again with the full body.") from None
        app.admit(client_id, self.headers.get("Authorization"))
        text = app.read_text(self.headers.get("Content-Type"), body)
        chars = len(text)
        app.charge()
        if route == "/api/predict":
            self.send_json(200, predict(text), request_id)
        else:
            code = self.send_stream(text, request_id)
    except DemoError as err:
        status, code = err.status, err.code
        self.send_error_json(err, request_id)
    except TimeoutError:
        status, code = 408, "request_timeout"
        self.close_connection = True
    except Exception:
        status, code = 500, "internal_error"
        self.send_error_json(DemoError(500, "internal_error", "The server failed on this request.",
                                       "Try again. Quote the request id if you report the problem."), request_id)
    finally:
        latency_ms = (time.perf_counter() - started) * 1000
        app.log.record(request_id, route, client_id, status, chars, latency_ms, code)
```

`admit`检查访问令牌和令牌桶。`charge` بررسی روزانه حداکثر و در نهایت اجرا، بنابراین فقط درخواست معتبر است که حساب در حد بالا.`finally`块中写入一条日志,包括被拒绝的请求.`route`, مطمئناً راه اصلی نیست، زیرا راه ممکن است شامل استنای سوال در متن کاربر باشد.

چهار نکته که می تواند از بروز نقص های نادیده گرفته شده جلوگیری کند:

- 处理器类上 `timeout = 10`در صورت عدم وجود آن، اعلام ارسال 100 بیت به client ارسال می شود، به طور دائمی یک خط سرور را می گیرد. پردازشگر ارسال 408 JSON از ID درخواست را با خطا، سپس اتصال را می کند.
- `log_message`直接返回,不输出内容── This will remove containing the client's address and requested default日志──
- `drain`آخرین خواندن و از دست دادن داده های 64 کیب در مورد درخواست رد شده RFC 1122 نشان می دهد که در هنگام اتصال با دستگاه اصلی هنوز داده های ناشناخته وجود دارد، TCP می تواند ارسال مجدد شود؛ بنابراین ممکن است 413 回复
- `send_stream` گرفتن `BrokenPipeError`نه، بسته شدن ژنراتورها.

`BaseHTTPRequestHandler`默认使用 HTTP/1.0── بنابراین، سرور در لحظه اتصال بسته می شود، به عنوان نشان دهنده پایان جریان پاسخگویی.

### 第6 步: صفحه

`render_page`返回一个HTML文档,其中内嵌样式和脚本──页面不载任何外部脚本、字体或图片──脚本按以下方式读取流:

```javascript
const reader = response.body.getReader();
const decoder = new TextDecoder();
let buffer = "";
while (true) {
  const chunk = await reader.read();
  if (chunk.done) { break; }
  buffer += decoder.decode(chunk.value, { stream: true });
  let cut = buffer.indexOf("\n\n");
  while (cut >= 0) {
    const frame = parseFrame(buffer.slice(0, cut));
    buffer = buffer.slice(cut + 2);
    cut = buffer.indexOf("\n\n");
    if (frame.event === "token") { output.textContent += frame.data.text; }
  }
}
```

网络数据块可能在事件中结束.`buffer`تا وقتي که به دستم نمياد

 صفحه استفاده `textContent`写入模型输出,绝不使用 `innerHTML` مدل output is incredible text. ♦ فرض کنید صفحه به عنوان HTML 插入 و تکرار شامل باشد.`onerror`属性元素, 属性就可能在用户浏览器中执行代码──

 سرویس دهنده هم ارسال خواهد شد `default-src 'none'``Content-Security-Policy`响应头―― این استراتژی تنها به یک اسکرینب اندروید و یک سبک اندروید اجازه می دهد و از طریق SHA-256 خود آنها را شناسایی می کند. مرورگر تمام اسکرینب های دیگر را از جمله اسکرینب های حمله کننده را به صفحه وارد می کند، رد می کند.

```python
def csp_hash(source):
    digest = hashlib.sha256(source.encode("utf-8")).digest()
    return "'sha256-" + base64.b64encode(digest).decode("ascii") + "'"
```

### مرحله هفتم: انجامش، و تلاشش رو با اشتباه انجام بده

 شروع سرور، سپس از آخر استفاده کنید `curl`◊ به سرور تازه راه اندازی شده به طور مداوم هفت درخواست ارسال می شود. ظرفیت بطری پنج حکم است، هر دو ثانیه یک حکم را تکمیل می کند:

```bash
for i in 1 2 3 4 5 6 7; do
  curl -s -o /dev/null -w '%{http_code} ' -X POST http://127.0.0.1:8000/api/predict \
    -H 'Content-Type: application/json' -d '{"text": "ok"}'
done
```

```text
200 200 200 200 200 429 429
```

منتظر 10 ثانیه، بعدش ارسال متن خالی

```bash
curl -s -X POST http://127.0.0.1:8000/api/predict \
  -H 'Content-Type: application/json' -d '{"text": ""}'
```

```json
{"error": {"code": "empty_text", "message": "The text is empty.", "hint": "Type a sentence or pick an example.", "request_id": "e3e3599feaea"}}
```

استفاده از关闭输出缓冲 `curl -N`观察事件流:

```bash
curl -N -X POST http://127.0.0.1:8000/api/stream \
  -H 'Content-Type: application/json' -d '{"text": "The screen is bright."}'
```

اگر می خواهید دستور بازدید را درخواست کنید، قبل از راه اندازی سرور تنظیم کنید`DEMO_ACCESS_TOKEN`△ صفحه بعدی یک حکم牌 واردات را نشان می دهد.

```bash
export DEMO_ACCESS_TOKEN="$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))')"
echo "$DEMO_ACCESS_TOKEN"
python3 code/main.py --serve
```

运行测试:

```bash
python3 -m unittest discover -s code/tests -v
```

HTTP 测试在端口 0 上启动服务器, توسط سیستم عامل انتخاب空端口──`tearDown`停止服务器,并 چک کردن اینکه آیا خط آن تمام شده است.

## استفاده از چارچوب

Gradio و Streamlit این دو Python framework می توانند با استفاده از کمتر از کد ساخت و نمایش ها به عنوان مثال زیر استفاده کنند.`main.py`导入约定, بنابراین مدارک و مدل ها ثابت هستند.`main.py`یا تست، نیازی به نصب هر یک از چارچوب های آن نیست.

###  گرد یک گروه عملکرد

Gradio 为一个Python 函数包装 Web 界面──输入和输出组件描述约定,生成器函数发送部分输出──

```python
import os

import gradio as gr

from main import EXAMPLES, MAX_CHARS, DemoError, classify, generate, validate_text


def label_text(text):
    try:
        clean = validate_text({"text": text})
    except DemoError as err:
        raise gr.Error(f"{err.message} {err.hint}")
    label = classify(clean)["label"]
    reply = ""
    for token in generate(clean):
        reply += token
        yield reply, label


demo = gr.Interface(
    fn=label_text,
    inputs=gr.Textbox(label="Text to label", lines=5, max_length=MAX_CHARS),
    outputs=[gr.Textbox(label="Reply"), gr.Textbox(label="Label")],
    examples=list(EXAMPLES),
    flagging_mode="never",
)

if __name__ == "__main__":
    demo.queue(max_size=20).launch(auth=("demo", os.environ["DEMO_PASSWORD"]))
```

هر بار`yield`در نتیجه، این تابع در هر مرحله از تمام بازیافت های فعلی به طور کامل تولید می شود.

در اشتراک گذاری لینک قبل از،明确设置 `flagging_mode` حالت默认 نشان دادن نشان دادن  کاربر  زمان فشار، Gradio خواهد وارد و خارج از سیستم CSV 文件  ارزش `"never"`会移除这个按──

`queue(max_size=20)`限制 انتظار در انتظار تعداد درخواست ها. 默认并发限制是每个事件只运行一个调用.                                                                                                                                                                                                                                                   

### هر بار وارد شدن دوباره اجرا ميشه

در هر زمان که کاربر کنترل را تغییر دهد، Streamlit از ابتدا تا آخر دوباره کار می کند.

```python
import streamlit as st

from main import EXAMPLES, MAX_CHARS, DemoError, classify, generate, validate_text

st.title("Toy sentiment demo")
st.caption("Do not paste private data.")

example = st.selectbox("Start from an example", ["", *EXAMPLES])
with st.form("demo"):
    text = st.text_area("Text to label", value=example, max_chars=MAX_CHARS)
    submitted = st.form_submit_button("Run model")

if submitted:
    try:
        clean = validate_text({"text": text})
    except DemoError as err:
        st.error(f"{err.message} {err.hint}")
    else:
        st.write_stream(generate(clean))
        st.write(f"Label: {classify(clean)['label']}")
```

`st.write_stream`直接接受生成器, در هر بلوک داده تا رسیدن وقت نوشتن آن. لطفا استفاده کنید.`@st.cache_resource`√ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √

### رفتار متفقانه ی هر برنامه

| 需求 | 标准库（本课） | Gradio | Streamlit |
|------|--------------------------------|--------|-----------|
| 表单、示例、结果区域 | 自己编写 HTML | `Interface` 根据组件和 `examples` 构建 | 使用 `st.text_area`、`st.selectbox` 等控件 |
| 输入长度限制 | 页面上的 `maxlength` 加服务器检查 | `Textbox` 上的 `max_length` | `st.text_area` 上的 `max_chars` |
| 部分输出 | 自己编写 SSE 和流读取器 | 使用生成器函数，每次 `yield` 替换输出 | `st.write_stream` 配合数据块生成器 |
| 进度显示 | 自己编写计时器 | 输出区域的进度显示，由 `show_progress` 设置 | `st.write_stream` 在每个数据块到达时显示它 |
| 面向用户的错误 | 带有 `code`、`message`、`hint`、`request_id` 的 JSON | `raise gr.Error(...)` 显示消息 | `st.error(...)` 显示消息 |
| 并发 | 每请求一个线程，无上限 | 队列，默认每个事件只运行一个调用 | 每次交互都会为该会话重新运行脚本 |
| 公开链接 | 自己运行服务器和管理域名 | `launch(share=True)` 提供一周后过期的链接 | 自己将应用部署到服务器 |
| 登录 | Bearer 令牌检查 | `launch(auth=...)` 使用用户名和密码 | `st.login()` 配合 OpenID Connect 提供方 |
| 限流与成本上限 | 令牌桶和每日上限 | 自己编写代码，通过请求获取客户端地址 | 自己编写代码 |
| 工具写入磁盘的输入信息 | 日志中只有输入长度 | 被标记的样本写入 CSV 文件，除非设置 `flagging_mode="never"` | 由自己的代码决定 |

框架 در جنبه صفحه بیشترین کار را انجام می دهد: نمایش، نمونه، پیشرفت نمایش و بخش های خروجی. آنها در بخش های عمومی لینک ریسک، کار کمتری را انجام می دهند. در میان سه نسخه، محدودیت، محدودیت هزینه و رازداری در تاریخ شما مسئول هستند. نسخه استاندارد کتابخانه این بخش ها را نشان می دهد، به شما می دهد که هنگام استفاده از چارچوب باید چه چیزی را بررسی کنید.

## تحویلش بده

本课产 出 `outputs/skill-demo-interface-checklist.md` به آن توضیحات یا کد ارائه شده از نمایش مدل را ارائه می دهد، آن را بررسی می کند، 反、 خطا و همچنین اقدامات کنترل لینک عمومی، و نتیجه گیری را از طریق یا غیر از طریق ارائه می دهد.

## تمرین

1. .`BUCKET_CAPACITY`设置为 2 ,将 `REFILL_PER_SECOND`设置为1──预测七请求循环的输出,再实际运行并比较──
2. در درخواست ها اضافه شده است`language`字段, فقط قبول کن`"en"`◊ برای هر مقدار دیگری که با آن باز گردد، ۴۲۲  خطا،并添加两个测试――
3. 找出一个玩具模型会错分类的句子,例如" صفحه نمایش خوب نیست. "──将其作为第四个例子,并在页面上添加说明,解释模型的局限性──
4. در دستگاه شما، نمایش به سمت عقب قرار می گیرد.`trust_proxy`选项, فقط از آدرس نمایندگی `X-Forwarded-For`❖编写测试,证明客户端无法自动选择桶的键――
5. .`generate`替换为对流式返回代币的模型 API调用──保持验证器、限制和事件形式不变──对比页面首代币 时间与服务器日志中的延迟──

## 关键术语

| 术语 | 人们常说 | 实际含义 |
|------|-----------------|------------------------|
| 演示约定 | “UI” | 输入限制、模型调用，以及包含错误在内的输出结构 |
| 令牌桶 | “限流器” | 每客户端一个计数器，按固定速率补充，最多达到容量上限；每个请求消耗一个令牌 |
| Retry-After | “稍后再试” | 响应头，指定客户端多久之后，或在哪个日期之后，可以再次尝试 |
| 服务器发送事件 | “流式传输” | 由 `event:` 和 `data:` 行组成的 `text/event-stream` 响应，每个事件后有一个空行 |
| 首 token 时间 | “延迟” | 从发出请求到第一个 token 显示在用户屏幕上的时间 |
| 用量上限 | “预算” | 一个时间窗口内所有客户端合计的模型调用次数上限 |
| 带密钥哈希 | “匿名 ID” | 使用秘密盐值对客户端地址计算 HMAC（基于哈希的消息认证码）；它只是化名，任何持有盐值的人都能检验某个已知地址 |
| 内容安全策略 | “CSP” | 响应头，告诉浏览器页面允许使用哪些脚本、样式和连接 |

## 延伸阅读

- [Python `http.server` 文档](https://docs.python.org/3/library/http.server.html): سرور کلاس ≠ HTTP/1.0 ≠ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ ‡ 
- [WHATWG HTML 标准：服务器发送事件](https://html.spec.whatwg.org/multipage/server-sent-events.html):事件流格式和 `EventSource`接口♪
- [MDN：使用服务器发送事件](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events): نمونه ای از قالب رویداد و API براوزر
- [MDN：使用可读流](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams): چگونه به طور جداگانه مطالعه کنید`fetch()`响应体――
- [MDN：使用 Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch):带 JSON درخواست درخواست ها و پاسخ ها
- [MDN：429 Too Many Requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429)و[MDN：Retry-After](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After): محدود جریان حالت و پاسخ
- [MDN：内容安全策略](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP):内嵌脚本的哈希和 `default-src`دستور
- [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585.html): نو增 HTTP  حالت کد، شامل 429 👇
- [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html):HTTP 语义, شامل 413、415 和 422。
- [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html):问题详情,即 HTTP API 标准 JSON 错误格式――
- [RFC 1122](https://www.rfc-editor.org/rfc/rfc1122.html): نیاز اصلی، شامل بسته شدن هنوز داده های ناشناخته در هنگام اتصال TCP دوباره قرار دادن (§ 4.2.2.13)
- [Gradio：分享应用](https://gradio.app/guides/sharing-your-app): اشتراک گذاری لینک, هویت, API صفحه و محدودیت جریان
- [Gradio：流式输出](https://gradio.app/guides/streaming-outputs): از طریق تابع تولید کننده بخشی از output ارائه می شود.
- [Gradio：Interface](https://gradio.app/docs/gradio/interface):`examples``flagging_mode`و`concurrency_limit`
- [Gradio：使用标记功能](https://gradio.app/guides/using-flagging):: نماد مشخص شده در محل ذخیره سازی روی دیسک
- [Streamlit：基本概念](https://docs.streamlit.io/get-started/fundamentals/main-concepts): دوباره اجرا می شود
- [Streamlit：st.write_stream](https://docs.streamlit.io/develop/api-reference/write-magic/st.write_stream)و[Streamlit：缓存](https://docs.streamlit.io/develop/concepts/architecture/caching): بخش output و همچنین فقط یک بار بارگذاری مدل
- [Streamlit：st.login](https://docs.streamlit.io/develop/api-reference/user/st.login): از طریق OpenID Connect  ارائه شده است
