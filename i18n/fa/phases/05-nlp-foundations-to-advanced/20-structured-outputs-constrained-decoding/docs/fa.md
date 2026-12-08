# تولیدات ساختاری و رمزگذاری محدود

> به LLM درخواست JSON。 اغلب اوقات JSON دریافت می شود。 در محیط تولید، اکثر就是问题所在。

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 17 (Chatbots), Phase 5 · 19 (Subword Tokenization)
**Time:** ~60 minutes

## 问题

یک طبقه بندی به طرف LLM 提示:بازگردان یکی از {مثبت، منفی، خنثی}. 模型返回: احساسات مثبت است  این بررسی بسیار مطلوب است زیرا مشتری صریحاً اعلام می کند که آنها ...──

آزادی شکل تولید نه یک قرارداد است.

در سال 2026 راهکار سه طبقه وجود دارد.

1. **Prompting。**درخواست خوب. فقط شی JSON را برگردانید.  در مدل های مرز بالا حدود 80٪ موثر است، در مدل های کوچکتر کمتر.
2. **原生 structured output APIs。**OpenAI `response_format`、استفاده از ابزار انسان شناسی、طریقه JSON جیمینی٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
3. **Constrained decoding。**در هر مرحله تولید، تغییرات در لوگیت ها، اجازه دهید مدل* نمی تواند* از توکن های بی اثر خارج شود.

این درس برای هر سه نفر است که به طور مستقیم، و توضیح می دهد که چه زمانی باید استفاده شود.

## 概念

![Constrained decoding masking invalid tokens at each step](../assets/constrained-decoding.svg)

**Constrained decoding 如何工作。**در هر مرحله تولید، LLM در یک لغت کامل می باشد (حدود 100k توکن) یک وکتور لوگیت تولید می کند. یک *پروسیسر لوگیت* در میان مدل و نمونه سازی واقع می شود.

تحقق سال 2026:

- **Outlines。**به عنوان یک ماشین حالت محدود به صورت JSON یا Regex ترجمه شود. هر توکن می تواند$O(1)$查询 معتبر-Next-token。 مبتنی بر FSM، بنابراین طرح های تکراری  نیاز به مسطح کردن。
- **XGrammar / llguidance。**موتورهای گرائمری بدون زمینه٬ پردازش JSON Schema٬ حل کد 开销接近零٬ OpenAI در تولید ساختاری خود در سال 2025 实现中提到了 الگوئیدانس٬
- **vLLM guided decoding。**通过 خاکستری  XGrammar یا lm-format-enforcer 后端内置 `guided_json``guided_regex``guided_choice``guided_grammar`
- **Instructor。**基于 Pydantic's arbitrary LLM wrapper──验证失败时重试──跨供应商,但不会修改逻辑,依赖重试+结构化输出意识提示──

### نتیجه ی ضد مستقیم

رمزگذاری محدود معمولاً نسبت به نسل بدون محدودیت * سریعتر*。 دو دلیل وجود دارد。 اول، آن را کوچک تر می کند بعدی-توکن  جستجو فضا。 دوم، هوشمندانه به اجرا در مورد توکن های اجباری  کاملاً از نسل توکن ها عبور می کند( مانند `{"name": "`مثل اين استفادنگ، هر بايت مشخص شده

### 代价高昂的陷

字段顺序 خیلی مهم است.`answer` قرار دادن `reasoning`پیش از این، مدل قبل از فکر می کند تا یک جواب را انجام دهد.

```json
// BAD
{"answer": "yes", "reasoning": "because ..."}

// GOOD
{"reasoning": "... therefore ...", "answer": "yes"}
```

طرح 字段顺序是逻辑,不是格式──


```figure
constrained-decoder
```

## ساخت و ساز

### مرحله ی اول: از صفر شروع به تولید محدود به حالت رژکس

查看 `code/main.py`در این میان یک فهم مستقل از FSM وجود دارد.

```python
def mask_logits(logits, valid_token_ids):
    mask = [float("-inf")] * len(logits)
    for tid in valid_token_ids:
        mask[tid] = logits[tid]
    return mask


def generate_constrained(model, tokenizer, prompt, fsm):
    ids = tokenizer.encode(prompt)
    state = fsm.initial_state
    while not fsm.is_accept(state):
        logits = model.next_token_logits(ids)
        valid = fsm.valid_tokens(state, tokenizer)
        logits = mask_logits(logits, valid)
        tok = sample(logits)
        ids.append(tok)
        state = fsm.transition(state, tok)
    return tokenizer.decode(ids)
```

تا حالا ما چند تا بخش از دستور زبان رو برآورده کرده ایم`valid_tokens(state, tokenizer)`会计算哪些词汇代币可以推进FSM,同时不离开任何接受路

### 步骤 2: با استفاده از خاکستری  پردازش طرح JSON

```python
from pydantic import BaseModel
from typing import Literal
import outlines


class Review(BaseModel):
    sentiment: Literal["positive", "negative", "neutral"]
    confidence: float
    evidence_span: str


model = outlines.models.transformers("meta-llama/Llama-3.2-3B-Instruct")
generator = outlines.generate.json(model, Review)

result = generator("Classify: 'The wait staff was attentive and the food arrived hot.'")
print(result)
# Review(sentiment='positive', confidence=0.93, evidence_span='attentive ... hot')
```

零 اعتبار خطا¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

### مرحله 3: با مربی انجام ارائه دهنده-آگنوستیک Pydantic

```python
import instructor
from anthropic import Anthropic
from pydantic import BaseModel, Field


class Invoice(BaseModel):
    vendor: str
    total_usd: float = Field(ge=0)
    line_items: list[str]


client = instructor.from_anthropic(Anthropic())
invoice = client.messages.create(
    model="claude-opus-4-7",
    max_tokens=1024,
    response_model=Invoice,
    messages=[{"role": "user", "content": "Extract from: 'Acme Corp $420. Widget, Gizmo.'"}],
)
```

机械不同──Instructor 不接触 logits──它把方案格式化进快速,解析输出,并验证失败 时重试(默认 3 次)──适用于任何提供商──重试会增加延迟和成本──跨提供商 可移植性是它的卖点──

### 步骤 4: APIs اصلی فروشنده

```python
from openai import OpenAI

client = OpenAI()
response = client.responses.create(
    model="gpt-5",
    input=[{"role": "user", "content": "Classify: 'The food was cold.'"}],
    text={"format": {"type": "json_schema", "name": "sentiment",
          "schema": {"type": "object", "required": ["sentiment"],
                     "properties": {"sentiment": {"type": "string",
                                                  "enum": ["positive", "negative", "neutral"]}}}}},
)
print(response.output_parsed)
```

کدگذاری محدود در طرف سرور. برای طرح های پشتیبانی شده، قابلیت اطمینان و طرح های طراحی شده.

## 陷

- **Recursive schemas。**طرح ها می توانند بازگشت را به عمق ثابت صاف کنند.
- **巨大 enums。**10،000 个选项的编译很慢,或会超时――改用:先预测 top-k کاندیداها,再约束到这些候选人――
- **Grammar 过于严格。**强制 `date: "YYYY-MM-DD"`در حالت مثال، مدل نمی تواند برای گمشدن روز به خارج شود`"unknown"` مدل می تواند یک روز را برای پرداخت هزینه ایجاد کند.`null`یا نگهبان
- **过早承诺。**见上段序陷──始终把推理放在前面──
- **没有 schema 的 vendor JSON mode。**纯 JSON模式 只保证有效 JSON,不保证对*你的使用例*有效──始终提供完整的方案──

## استفاده

سال 2026:

| Situation | Pick |
|-----------|------|
| OpenAI/Anthropic/Google model, simple schema | Native vendor structured output |
| Any provider, Pydantic workflow, can tolerate retries | Instructor |
| Local model, need 100% validity, flat schema | Outlines (FSM) |
| Local model, recursive schema | XGrammar or llguidance |
| Self-hosted inference server | vLLM guided decoding |
| Batch processing with retries acceptable | Instructor + cheapest model |

## 交付

保存为 `outputs/skill-structured-output-picker.md`:

```markdown
---
name: structured-output-picker
description: 选择 structured output 方法、schema 设计和 validation plan。
version: 1.0.0
phase: 5
lesson: 20
tags: [nlp, llm, structured-output]
---

给定一个 use case（provider、latency budget、schema complexity、failure tolerance），输出：

1. Mechanism。Native vendor structured output、Instructor retries、Outlines FSM 或 XGrammar CFG。用一句话说明原因。
2. Schema design。字段顺序（reasoning first, answer last）、用于 "unknown" 的 nullable fields、enum vs regex、required fields。
3. Failure strategy。Max retries、fallback model、优雅的 `null` handling、out-of-distribution refusal。
4. Validation plan。Schema compliance rate（目标 100%）、semantic validity（LLM-judge）、field-coverage rate、latency p50/p99。

拒绝任何把 `answer` 或 `decision` 放在 reasoning fields 之前的设计。拒绝使用没有 schema 的 bare JSON mode。标记使用仅支持 FSM 的库处理 recursive schemas 的风险。
```

## تمرین

1. **Easy。**در حالت استفاده از رمزگذاری محدود، یک مدل کوچک با وزن باز (مثلا Llama-3.2-3B) تولید شود.`Review(sentiment, confidence, evidence_span)`◊ در 100 بررسی 上测量能解析为有效 JSON 的比例──
2. **Medium。**استفاده از حالت JSON در یک جسم بالا استفاده می شود.
3. **Hard。**از صفر به یک برای استفاده تلفن شماره (((`\d{3}-\d{3}-\d{4}`) از ریگکس محدود کردن decoder.

## 关键术语

| Term | 人们怎么说 | 实际含义 |
|------|------------|----------|
| Constrained decoding | 强制有效输出 | 在每个生成步骤 mask invalid-token logits。 |
| Logit processor | 执行约束的东西 | 函数：`(logits, state) -> masked_logits`。 |
| FSM | Finite-state machine | 编译后的 grammar 表示；$O(1)$ valid-next-token 查询。 |
| CFG | Context-free grammar | 能处理 recursion 的 grammar；比 FSM 更慢但表达力更强。 |
| Schema field order | 它重要吗？ | 重要，first field 会形成承诺；始终把 reasoning 放在 answer 之前。 |
| Guided decoding | vLLM 对它的称呼 | 同一概念，集成进 inference server。 |
| JSON mode | OpenAI 的早期版本 | 保证 JSON syntax；不保证 schema match。 |

## 延伸阅读

- [Willard, Louf (2023). Efficient Guided Generation for LLMs](https://arxiv.org/abs/2307.09702) خاکستری 论文。
- [XGrammar paper (2024)](https://arxiv.org/abs/2411.15100) 快速 مبتنی بر CFG محدود کردن رمزگذاری
- [vLLM — Structured Outputs](https://docs.vllm.ai/en/latest/features/structured_outputs.html) 推理服务器集成。
- [OpenAI — Structured Outputs guide](https://platform.openai.com/docs/guides/structured-outputs) مرجع API + gotchas。
- [Instructor library](https://python.useinstructor.com/) 跨供应 کنندگان Pydantic + تکرار تلاش ها
- [JSONSchemaBench (2025)](https://arxiv.org/abs/2501.10868) برای 6 چارچوب رمزگذاری محدود  انجام مقایسه 
