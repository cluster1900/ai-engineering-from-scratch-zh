# کیش سریع و کیش کنست

> سیستم شما به سرعت 4000 توکن دارد. توکن های RAG شما به طور همزمان 20000 توکن دارد. هر بار از شما بخواهید که هر دو را به طور همزمان ارسال کنید. شما نیز برای هر دو پرداخت می کنید.

**Type:** Build
**Languages:** Python, TypeScript
**前置要求:**مرحله 11 · 01 (هندسنگ سریع) ، مرحله 11 · 05 (هندسنگ زمینه) ، مرحله 11 · 11 (خزنه و هزینه)
**Time:** ~60 分钟

## 问题

يه مامور کودينگ در هر دوري از مکالمه به کلاود ارسال ميکنه يه پيغام 15 هزار توکن$3/M input tokens 计算，二十轮仅 input 成本就是 $0.90 این شامل هیچ پیام واقعی کاربر نیست.

شما نمی توانید در شرایطی که کیفیت را تحت تاثیر قرار ندهد، سریع ترین زمان را کوتاه کنید. شما نمی توانید از ارسال آن به هر مدل ای که در آن نیاز دارید اجتناب کنید. تنها راهکار این است که:

این روش به عنوان کیش سریع است. آنتروپک آن را در ماه آگوست سال 2024 معرفی کرد و در سال 2025 یک ساعت طولانی مدت TTL را معرفی کرد. OpenAI آن را در اواخر سال خودکاری کرد. گوگل با Gemini 1.5 به طور کلی به عنوان یک ویژگی مشابه به عنوان یک ویژگی ارائه می دهد.

## 概念

![Prompt caching: 写入一次，读取便宜](../assets/prompt-caching.svg)

**机制。**وقتی پیشگویی یک درخواست با پیشگویی در درخواست اخیر مطابقت دارد، ارائه دهنده به طور مستقیم از KV-کاشی که یک بار قبل از آن اجرا شده است استفاده می کند، به جای رمزگذاری مجدد این توکن ها.

**2026 年的三种 provider 风格。**

| Provider | API 风格 | 命中折扣 | 写入溢价 | 默认 TTL | 最小可缓存 |
|---------|-----------|--------------|---------------|-------------|---------------|
| Anthropic | 在 content blocks 上显式使用 `cache_control` markers | input 费用减免 90% | 25% surcharge | 5 分钟（可扩展到 1 小时） | 1,024 tokens (Sonnet/Opus), 2,048 (Haiku) |
| OpenAI | 自动 prefix detection | input 费用减免 50% | 无 | 最多 1 小时（best-effort） | 1,024 tokens |
| Google (Gemini) | 显式 `CachedContent` API | 按存储计费；读取约为正常价格的 25% | 每 token·hour 收取存储费 | 用户设置（默认 1 小时） | 4,096 tokens (Flash), 32,768 (Pro) |

**不变量。**سه تا فقط پیشگام ذخیره می شود. اگر بین درخواست ها هر یک از توکن ها متفاوت باشد، پس از اولین توکن های مختلف، همه چیز از دست می رود. بخش ثابت در بالای صفحه، بخش قابل تغییر در پایین صفحه.

### به صورت دوستانه

```
[system prompt]          <-- 缓存这个
[tool definitions]       <-- 缓存这个
[few-shot examples]      <-- 缓存这个
[retrieved documents]    <-- 如果会复用就缓存，否则不要
[conversation history]   <-- 缓存到上一轮为止
[current user message]   <-- 永远不要缓存（每次都不同）
```

违反这个顺序 放用户消息 放系统提示 上方,或者把动态检索 在几次中间缓存就永远不会命中.

### تخفیف

25٪ 写入溢价 (Anthropic)  5 分钟 TTL) در اولین بار خواندن در زمان توان بازگشت به کتاب است، زیرا حافظه پیش فرض شده است که در حال خواندن است.


```figure
prompt-cache-hit
```

## ساختش

### 步骤 1: استفاده از نشانگرهای آشکار Anthropic prompt caching

```python
import anthropic

client = anthropic.Anthropic()

SYSTEM = [
    {
        "type": "text",
        "text": "You are a senior Python reviewer. Follow the rubric exactly.\n\n" + RUBRIC_15K_TOKENS,
        "cache_control": {"type": "ephemeral"},
    }
]

def review(code: str):
    return client.messages.create(
        model="claude-opus-4-7",
        max_tokens=1024,
        system=SYSTEM,
        messages=[{"role": "user", "content": code}],
    )
```

`cache_control`مارکر  بگو اینتراپیک خواهد بود این بلاک  ذخیره 5 دقیقه.

**Response usage fields:**

```python
response = review(code_a)
response.usage
# InputTokensUsage(
#     input_tokens=120,
#     cache_creation_input_tokens=15023,   # paid at 1.25x
#     cache_read_input_tokens=0,
#     output_tokens=340,
# )

response_b = review(code_b)
response_b.usage
# cache_creation_input_tokens=0
# cache_read_input_tokens=15023           # paid at 0.1x
```

در IC در این دو بخش بررسی کنید اگر`cache_read_input_tokens`در چند بار درخواست شده است که همیشه برای صفر، توضیح دهید کلید های حافظه شما در حال حرکت است.

### 步骤 2: 一小时 TTL گسترش یافته

对于长时间运行的批次工作,5分默认值会在工作之间过期──设置 `ttl`:

```python
{"type": "text", "text": RUBRIC, "cache_control": {"type": "ephemeral", "ttl": "1h"}}
```

هزینه ی اضافه ی یک ساعت TTL 2x است (به نسبت به خط اصلی  افزایش 50٪، نه 25٪) ، اما برای هر دسته ای که از پیش فرض های تکراری  بیش از 5 بار استفاده کند، به سرعت به آن باز می گردد.

### مرحله 3: OpenAI خودکار ذخیره سازی

OpenAI  نیازی به شما نیست محتوای شما را تنظیم کنید. هر چیزی که بیش از 1,024 توکن باشد و با پیش فرض درخواست های اخیر مطابقت داشته باشد، به طور خودکار دریافت 50% تخفیف می شود.

```python
from openai import OpenAI
client = OpenAI()

resp = client.chat.completions.create(
    model="gpt-5",
    messages=[
        {"role": "system", "content": SYSTEM_PROMPT},   # long and stable
        {"role": "user", "content": user_msg},
    ],
)
resp.usage.prompt_tokens_details.cached_tokens  # the discounted portion
```

همچنین برای کش ها نیز کاربرد دارد. دو چیز می تواند کش OpenAI را خراب کند، اما به آنتروپک آسیب نمی رساند.`user`字段(它被用作缓存键 组成部分),以及重排工具──

### 步骤 4: Gemini 显式 پیشگیری از زمینه

دوقلوها به عنوان یک جسم به شما معرفی می کنند:

```python
from google import genai
from google.genai import types

client = genai.Client()

cache = client.caches.create(
    model="gemini-3.8-flash",
    config=types.CreateCachedContentConfig(
        display_name="rubric-v3",
        system_instruction=RUBRIC,
        contents=[FEW_SHOT_EXAMPLES],
        ttl="3600s",
    ),
)

resp = client.models.generate_content(
    model="gemini-3.8-flash",
    contents=["Review this code:\n" + code],
    config=types.GenerateContentConfig(cached_content=cache.name),
)
```

تا زمانی که کیش زنده باشد، جیمینی به صورت توکن ساعت هزینه ذخیره سازی را دریافت می کند و با نرخ ورودی طبیعی 25 درصد قیمت را می گیرد.

### مرحله 5: در تولید اندازه گیری نرخ ضربه

参见 `code/main.py`, یکی از آنها شبیه به سه ارائه دهنده 记账器,会跟踪 نوشتن / خواندن / گم کردن 计数,并计算 هر 1K درخواست های ترکیب شده بود,, خواهد شد به طور قابل توجهی به نرخ هدف متصل به انتشار  اکثر تولیدات انتروپک 配置在热化 后应看到 >80% خواندن بخشۀ,,

## سال 2026 هنوز به خط خط خط کشیده خواهد شد

- **顶部的动态 timestamps。**سیستم سریع 顶部 `"Current time: 2026-04-22 15:30:02"`✿ هر درخواست رو از دست میدم٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
- **Tool reordering。**به طور مستحکم به ترتیب ترتیب سازی ابزارها تعمیر تعمیر تعمیر مجدد یک بار می تواند هر یک از تصمیمات را خراب کند
- **自由文本近似重复。**"تو کمک کننده ای" در مقابل "تو کمک کننده ای"
- **太小的 blocks。**انسان ها 强制 1,024-Token 下限(هایکو 为 2,048)。
- **盲目的成本 dashboards。**به عنوان "توکن های ورودی" تقسیم می شود به عنوان زیرنویس و زیرنویس.

## استفاده کن

سکه ذخیره سازی سال 2026:

| Situation | Pick |
|-----------|------|
| 拥有稳定 10k+ system prompt 且多轮交互的 agent | Anthropic `cache_control` with 5-min TTL |
| 复用某个 prefix 30+ 分钟的 batch job | Anthropic with `ttl: "1h"` |
| GPT-5 上的 serverless endpoints，无自定义 infra | OpenAI automatic（只需让你的 prefix 稳定且足够长） |
| 对巨大 code/doc corpus 进行多日复用 | Gemini explicit `CachedContent` |
| 跨 provider fallback | 在各 provider 间保持 cacheable prefix layout 完全一致，这样任何命中都可用 |

با پیشگیری از حافظه معنوی (Fase 11 · 11)结合,用于用户消息层:prompt caching 处理 *Token 完全相同*的复用,semantic caching 处理*语义完全相同*的复用。

## تحویلش بده

保存 `outputs/skill-prompt-caching-planner.md`:

```markdown
---
name: prompt-caching-planner
description: 设计对 cache 友好的 prompt layout，并选择合适的 provider caching mode。
version: 1.0.0
phase: 11
lesson: 15
tags: [llm-engineering, caching, cost]
---

给定一个 prompt（system + tools + few-shot + retrieval + history + user）和一个 usage profile（requests per hour, TTL needed, provider），输出：

1. Layout。重排后的 sections，并标记单个 cache breakpoint；解释哪些 sections 是 stable，哪些是 volatile。
2. Provider mode。Anthropic cache_control、OpenAI automatic 或 Gemini CachedContent。根据 TTL 和 reuse pattern 说明理由。
3. Break-even。TTL 内每次写入的预期读取次数；用数学计算说明相对 no-cache 的净成本。
4. Verification plan。CI 断言第二个 identical request 上 cache_read_input_tokens > 0；dashboard 按 cached vs uncached tokens 拆分。
5. Failure modes。列出该设置中 cache 最可能 miss 的三个原因（dynamic timestamp、tool reorder、near-duplicate text），以及你将如何预防每一个。

拒绝交付将 dynamic field 放在 breakpoint 上方的 cache plan。拒绝在没有足以让 2x write premium 回本的 reuse count 时启用 1h TTL。
```

## تمرین

1. **Easy。**取一个针对克劳德的10轮对话,其中包含5000-Token سیستم فوری──先不使用 `cache_control`运行,再使用它运行―― گزارش دو حالت
2. **Medium。**编写一个测试harness:给定提示模板 和请求日志,计算每个供应商的预期 hit rate 和美元节省(Anthropic 5m、Anthropic 1h、OpenAI خودکار、Gemini صریح) 👇
3. **Hard。** ساختن یک بهینه سازی طرح:给定一个提示 和一组标记为 `stable=True/False`در حال حاضر، در حال بررسی، یک نقطه شکافی از یک جاگاه را در بزرگترین موقعیت دوستانه با جاگاه قرار می دهد.

## 关键术语

| Term | 人们的说法 | 它实际的含义 |
|------|-----------------|-----------------------|
| Prompt caching | “让长 prompts 变便宜” | 复用 provider-side KV-cache 来匹配 prefixes；对重复 input tokens 提供 50-90% 折扣。 |
| `cache_control` | “Anthropic marker” | Content-block attribute，用于声明“到这里为止的一切都可缓存”；`{"type": "ephemeral"}`。 |
| Cache write | “支付溢价” | 填充 cache 的第一个请求；Anthropic 按约 1.25x input rate 计费，OpenAI 免费。 |
| Cache read | “折扣” | 后续匹配 prefix 的请求；按 10% (Anthropic)、50% (OpenAI)、约 25% (Gemini) 计费。 |
| TTL | “它存活多久” | cache 保持 warm 的秒数；Anthropic 默认 5m（可扩展 1h），OpenAI best-effort 最多 1h，Gemini 由用户设置。 |
| Extended TTL | “1-hour Anthropic cache” | `{"type": "ephemeral", "ttl": "1h"}`；2x write premium，但对于 batch reuse 值得。 |
| Prefix match | “为什么我的 cache miss 了” | 只有从开头到 breakpoint 的每个 Token 都 byte-identical 时，cache 才会命中。 |
| Context caching (Gemini) | “显式的那个” | Google 的命名型、按存储计费的 cache object；最适合对 large corpora 进行多日复用。 |

## 延伸阅读

- [Anthropic — Prompt caching](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching) `cache_control`、1ساعت TTL、 、 جداول برابر کردن
- [OpenAI — Prompt caching](https://platform.openai.com/docs/guides/prompt-caching) خود حرکت کردن با پیشگویی
- [Google — Context caching](https://ai.google.dev/gemini-api/docs/caching) `CachedContent`API و قیمت ذخیره سازی
- [Anthropic engineering — Prompt caching for long-context workloads](https://www.anthropic.com/news/prompt-caching) 原始发布文章,包含延迟数字──
- مرحله 11 · 05 (انجینر متن)  如何切分 prompt,让缓存可以落地──
- مرحله 11 · 11 (کیشینگ و هزینه)  خواهد به سرعت کیشینگ با پیام های کاربر 上的 سیمانیک کیشینگ 配对。
- [Pope et al., "Efficiently Scaling Transformer Inference" (2022)](https://arxiv.org/abs/2211.05102) پیشگیری سریع 暴露 به مدل حافظه KV-cache کاربر؛ توضیح چرا خواندن پیشگیری پیشگیری شده از دوباره محاسبه便宜约 10×。
- [Agrawal et al., "SARATHI: Efficient LLM Inference by Piggybacking Decodes with Chunked Prefills" (2023)](https://arxiv.org/abs/2308.16369) prefill مرحله ای از میانراه های سریع کیش است؛本文 توضیح می دهد که چرا کیش به شدت کاهش TTFT را تجربه می کند، در حالی که TPOT تحت تاثیر قرار نمی گیرد.
- [Leviathan et al., "Fast Inference from Transformers via Speculative Decoding" (2023)](https://arxiv.org/abs/2211.17192) prompt caching و تخفیف های مفکوری  Flash Attention  MQA/GQA یکبار، همه 折推理成本曲线的杆;阅读本文了解另外三者──
