# API ها و کلید ها

> هر API AI کار می کند: ارسال درخواست، دریافت پاسخ.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 0, Lesson 01
**Time:** ~30 分钟

## هدف یادگیری
- استفاده از متغیرهای محیط و`.env`فایل های امنیتی ذخیره سازی کلید های API
- همزمان با استفاده از SDK آنترپایتون و خام HTTP  شروع یک تماس API LLM
- مقایسه با فرمت های درخواست/پاسخ مبتنی بر SDK و HTTP خام، برای دیبگینگ
- شناسایی و پردازش خطاهای رایج API، از جمله محدودیت های تأیید و نرخ

## 问题
از مرحله 11 شروع می کنید، شما از API های LLM استفاده می کنید ((Anthropic、OpenAI、Google) ◦ در مرحله 13-16، شما از عوامل این API ها در حلقه ها استفاده می کنید٬ شما نیاز به دانستن کلید های API دارید٬ چگونه کار می کنند٬ چگونه آنها را به طور ایمن ذخیره می کنند، و همچنین چگونه اولین تماس API خود را شروع می کنید٬

## 概念
```mermaid
sequenceDiagram
    participant C as Your Code
    participant S as API Server
    C->>S: HTTP Request (with API key)
    S->>C: HTTP Response (JSON)
```

هر تماس API داره:
1. یک نقطه پایان (URL)
2. یک کلید API ((اعتماد)
3. یک درخواست بدن ((توی چه میخوای)
4. یک بدن پاسخگویی (شما چه می گیرید)


```figure
s0-secret-inject
```

## ساختش
### 步骤 1: کلید های API ذخیره سازی ایمن

绝不要把API کلید 放进代码――使用环境变量――

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
export OPENAI_API_KEY="sk-..."
```

یا استفاده کنید`.env`فایل (((تضمينش کن`.gitignore`):

```
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
```

### 步骤 2: اولین API 调用 (پایتون)

```python
import os

import anthropic

client = anthropic.Anthropic()

MODEL = os.environ.get("LLM_MODEL", "claude-sonnet-5")

response = client.messages.create(
    model=MODEL,
    max_tokens=256,
    messages=[{"role": "user", "content": "What is a neural network in one sentence?"}]
)

print(response.content[0].text)
```

`LLM_MODEL`برای انتخاب مدل ID Anthropic، ارزش مرموز این است که Sonnet 别名――其他供应商 (OpenAI、Google 等) نیز از یک کلید و یک مدل ID 模式 پیروی می کند، اما هر کدام دارای SDK٬ پایان نقطه و طرح درخواست/ پاسخ هستند.

### مرحله 3: اولین بار API 调用 (TypeScript)

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const MODEL = process.env.LLM_MODEL ?? "claude-sonnet-5";

const response = await client.messages.create({
  model: MODEL,
  max_tokens: 256,
  messages: [{ role: "user", content: "What is a neural network in one sentence?" }],
});

console.log(response.content[0].text);
```

### 步骤 4: HTTP خام (بدون SDK)

```python
import os
import urllib.request
import json

url = "https://api.anthropic.com/v1/messages"
headers = {
    "Content-Type": "application/json",
    "x-api-key": os.environ["ANTHROPIC_API_KEY"],
    "anthropic-version": "2023-06-01",
}
body = json.dumps({
    "model": os.environ.get("LLM_MODEL", "claude-sonnet-5"),
    "max_tokens": 256,
    "messages": [{"role": "user", "content": "What is a neural network in one sentence?"}],
}).encode()

req = urllib.request.Request(url, data=body, headers=headers, method="POST")
with urllib.request.urlopen(req) as resp:
    result = json.loads(resp.read())
    print(result["content"][0]["text"])
```

این چیزی است که SDK ها در پشت سر انجام می دهند. درک تماس های خام HTTP به کمک به دیبگ کردن.

## استفاده کن
对于本课程:

| API | When you need it | Free tier |
|-----|-----------------|-----------|
| Anthropic (Claude) | Phases 11-16（agents, tools） | 注册赠送 $5 credit |
| OpenAI | Phase 11（comparison） | 注册赠送 $5 credit |
| Hugging Face | Phases 4-10（models, datasets） | Free |

شما الان نیازی به تمام تنظیمات ندارید.

## تحویلش بده
این درس میخونه:
- `outputs/prompt-api-troubleshooter.md`- تشخیص اشتباهات API

## تمرین
1.  بدست آوردن یک کلید API انسان،并发起 اولین تماس API خود را
2. 尝试 خام HTTP 版本,并将响应 قالب با SDK 版本 مقایسه
3. 故意使用错误的API کلید,并阅读错误消息

### 提示

**练习 1。**در Anthropic Console در کليد ساخت، طبق دستورات درس واردش ميکنيم`ANTHROPIC_API_KEY`، بعدش کار ميکنه`code/first_api_call.py`                                                                                                                                                                                                                                                              

**练习 2。** `code/first_api_call.py`دو تابع در میان فقط متن و عدد نماد چاپ می شوند.`call_with_sdk()`中添加 `print(response)`، در`call_raw_http()`中添加 `print(result)`,再运行脚本查看两份完整响应──比较字段名称:原始 JSON 中的 `content``usage`و`stop_reason`字段,会被SDK 转换为对象属性──

**练习 3。**فقط در يک پايان در ميان خواهد بود`ANTHROPIC_API_KEY`设置为虚假值,再次运行脚本──在输出中找到 HTTP 状态码和错误类型;认证失败会返回 401 状态码──

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| API key | "Password for the API" | 一个唯一字符串，用于标识你的 account 并授权 requests |
| Rate limit | "They're throttling me" | 每分钟/每小时最大 requests 数量，用于防止滥用并确保公平使用 |
| Token | "A word"（在 API 语境中） | 一个 billing unit：input 和 output Tokens 会被分别计数并收费 |
| Streaming | "Real-time responses" | 逐词获取 response，而不是等待完整 response |
