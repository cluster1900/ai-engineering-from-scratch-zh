# پیگیری وضعیت گفتگویی

> 我想要一家北边的便宜餐厅......其实改成中等价位......再加上意大利── 三轮对话,三次状态更新──DST 会让插槽价值 dict 保持同步,这样预订才能正确执行──

**类型：**ساخت
**语言：**پایتون، تایپ اسکریپت
**先修要求：**مرحله 5 · 17 (چاتبات ها) ، مرحله 5 · 20 (خروج های ساختار یافته)
**时间：**حدود 75 دقیقه

## 问题

در سیستم مکالمه در سمت ماموریت، هدف کاربر به یک مجموعه از سلاتی ها برای:`{cuisine: italian, area: north, price: moderate}`◊ هر دور از سخنرانی کاربر می تواند یک سلاٹ جدید، تغییر یا حذف شود.

تنها اگر یک سلاٹ از خطا، سیستم就可能订错餐厅、安排错航班,或扣错卡──DST یک مرکز کلیدی بین محتوای گفته شده توسط کاربر و محتوای عملی انجام شده است.

چرا حتی تا سال 2026، اگر مدرک لیسانس داشته باشیم، هنوز مهم است:

- برای حوزه های حساس به قوانین (Banking, Health, Aviation) نیاز به مقدار مشخصی دارد، نه به شکل آزاد تولید.
- عوامل استفاده از ابزار در حال استفاده از API ها هنوز نیاز به حل حل حل هستند.
- خیلی سخت تر از اینه که بدونه:

现代 لوله: کلاسیک DST 概念 + استخراج کننده های LLM + محافظهای ساختاری خروجی

## 概念

![DST: dialog history → slot-value state](../assets/dst.svg)

**任务结构。**یک طرح  تعریف دامنه ها (استوداری، هتل، تاکسی) و همچنین سلاط آنها (طبخ، منطقه، قیمت، مردم)

**两种 DST 形式。**

- **Classification。**برای هر (slot, candidate_value) برای预测 بله/نه.
- **Generation。**给定对话,将插槽值生成为自由文本.

**Metric。**دقت هدف مشترک (JGA)  * هر یک از * اسلات ها درست در حال تغییر است

**Architectures。**

1. **Rule-based (slot regex + keyword)。**برای حوزه های تنگ، پایه ی قوی است.
2. **TripPy / BERT-DST。**استفاده از نسل مبتنی بر کپی کدگذاری BERT.
3. **LDST (LLaMA + LoRA)。**استفاده از دامنه-slot پرسپورتنگ ‬ آموزش-تلاش LLM‬ در MultiWOZ 2.4 上 تا ChatGPT 级质量‬
4. **Ontology-free (2024–26)。**跳过 schema; مستقیماً生成 نام های اسلات و ارزش ها.
5. **Prompt + structured output (2024–26)。**استفاده از طرح پیدانتیک + رمزگذاری محدود LLM──5 行代码,可用于生产──

### 经典失败模式

- **跨轮 Co-reference。**بذار با اولين گزینه بمانيم. 需要解析是哪一个选择──
- **Overwrite vs append。**کاربری گفت: "ایتاڵی اضافه کنین".
- **Implicit confirmations。**باشه، خوبه، اين نشان ميده که سفارشات سیستم رو قبول کردي؟
- **Correction。**در واقع ساعت 7 شب باشه. 必须更新时间,同时不清空其他 slots。
- **对上一条系统话语的 Coreference。**آره، اون یکی.


```figure
n5-slot-tracker
```

## ساختش

### مرحله 1: استخراج کننده اسلات مبتنی بر قانون

见 `code/main.py`◊Regex + مترادفات لغات می تواند پوشش دهد 70% از حوزه های تنگ:

```python
CUISINE_SYNONYMS = {
    "italian": ["italian", "pasta", "pizza", "italy"],
    "chinese": ["chinese", "chow mein", "noodles"],
}


def extract_cuisine(utterance):
    for canonical, synonyms in CUISINE_SYNONYMS.items():
        if any(syn in utterance.lower() for syn in synonyms):
            return canonical
    return None
```

در خارج از استاندارد کلمه表 بسیار ضعیف است.

### 步骤 2: حالتی که در حال بروز رسانی است

```python
def update_state(state, utterance):
    new_state = dict(state)
    for slot, extractor in SLOT_EXTRACTORS.items():
        value = extractor(utterance)
        if value is not None:
            new_state[slot] = value
    for slot in NEGATION_CLEARS:
        if is_negated(utterance, slot):
            new_state[slot] = None
    return new_state
```

سه تا تغییر:

- 永远不要重置用户没有触碰的槽──
- 显式否定(نه مهم نیست آشپزخانه) باید پاک空。
- user rectification ((واقعا...) باید پوشش شود نه اضافه شده

### مرحله 3: استفاده از ساختار صادرات LLM 驱动 DST

```python
from pydantic import BaseModel
from typing import Literal, Optional
import instructor

class RestaurantState(BaseModel):
    cuisine: Optional[Literal["italian", "chinese", "indian", "thai", "any"]] = None
    area: Optional[Literal["north", "south", "east", "west", "center"]] = None
    price: Optional[Literal["cheap", "moderate", "expensive"]] = None
    people: Optional[int] = None
    day: Optional[str] = None


def llm_dst(history, llm):
    prompt = f"""You track the slot values of a restaurant booking across turns.
Dialogue so far:
{render(history)}

Update the state based on the latest user turn. Output only the JSON state."""
    return llm(prompt, response_model=RestaurantState)
```

معلم + پيدانتيك تضمین شده که موظفيت حالت رو بدست آورده...

### مرحله 4: ارزیابی JGA

```python
def joint_goal_accuracy(predicted_states, gold_states):
    correct = sum(1 for p, g in zip(predicted_states, gold_states) if p == g)
    return correct / len(predicted_states)
```

校准: سیستم در چه مقدار درصد از نوبت ها بالا می تواند تمام سلاط را انجام دهد؟ برای MultiWOZ 2.4,2026 سال سیستم برتر 80-83% است.

### مرحله 5: پردازش اصلاح

```python
CORRECTION_CUES = {"actually", "no wait", "on second thought", "change that to"}


def is_correction(utterance):
    return any(cue in utterance.lower() for cue in CORRECTION_CUES)
```

检测到修正时,覆盖最后更新的槽,而不是追加. 没有LLM 帮助很难对对.

## 陷

- **Full-history regeneration cost。**让LLM هر یک دور都 دوباره تولید حالت,总代币 成本是 $O(n^2)$ محدود کردن تاریخ یا مجموعی از دوران اول
- **Schema drift。**بعد اضافه کردن سلايت هاي جديد، باعث خرابي داده هاي آموزش هاي قديمي ميشه.
- **Case sensitivity。** ایتالیایی  ایتالیایی  ایتالیایی   تا همه جا باید عادی شود
- **Implicit inheritance。**اگر کاربر قبلاً برای 4 نفر مشخص شده باشد، درخواست جدید متفاوت زمان نباید افراد را پاک کند.
- **Free-form vs closed-set。**名称、时间和地址 نیاز به سلاٹس آزاد شکل دارد؛ آشپزخانه ها و مناطق بسته هستند.

## استفاده کن

سال 2026:

| Situation | Approach |
|-----------|----------|
| 窄领域（一个或两个 intents） | Rule-based + regex |
| 宽领域，有 labeled data | LDST（在 MultiWOZ-style data 上使用 LLaMA + LoRA） |
| 宽领域，无 labels，prod-ready | LLM + Instructor + Pydantic schema |
| Spoken / voice | ASR + normalizer + LLM-DST |
| Multi-domain booking flow | 带 per-domain Pydantic models 的 Schema-guided LLM |
| 合规敏感 | Rule-based primary，带确认流程的 LLM fallback |

## تحویلش بده

保存为 `outputs/skill-dst-designer.md`:

```markdown
---
name: dst-designer
description: 设计一个 dialogue state tracker —— schema、extractor、update policy、evaluation。
version: 1.0.0
phase: 5
lesson: 29
tags: [nlp, dialogue, task-oriented]
---

给定一个用例（domain、languages、vocab openness、compliance needs），输出：

1. Schema。Domain list、每个 domain 的 slots、每个 slot 的 open vs closed vocabulary。
2. Extractor。Rule-based / seq2seq / LLM-with-Pydantic。说明理由。
3. Update policy。Regenerate-whole-state / incremental；correction handling；negation handling。
4. Evaluation。在 held-out dialogue set 上的 Joint Goal Accuracy、slot-level precision/recall、最困难 slot 上的 confusion。
5. Confirmation flow。何时明确要求用户确认（destructive actions、low-confidence extractions）。

对于合规敏感 slots，如果没有 rule-based secondary check，拒绝 LLM-only DST。拒绝任何无法在用户 correction 时回滚 slot 的 DST。标记没有 version tags 的 schemas。
```

## تمرین

1. **Easy。**در`code/main.py`中为 3 个 slots (طبخ، منطقه، قیمت) ساخت یک ردیاب دولتی مبتنی بر قوانین.
2. **Medium。**در یک مجموعه داده بالا استفاده از مربی + پیدانتیک + یک LLM کوچک
3. **Hard。**در عین حال، این دو را به طور همزمان به طور کامل به کار می برند: اصول اولیه، و زمان انتشار قواعد، کمتر از 2 و اعتماد به نفس کمتر در زمان استفاده از LLM fallback.

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| DST | Dialogue state tracking | 在对话 turns 之间维护 slot-value dict。 |
| Slot | 用户意图单元 | Backend 需要的具名参数（cuisine, date）。 |
| Domain | 任务领域 | Restaurant, hotel, taxi —— slots 的集合。 |
| JGA | Joint Goal Accuracy | 每个 slot 都正确的 turns 所占比例。全对才算对。 |
| MultiWOZ | Benchmark | Multi-domain WOZ dataset；标准 DST evaluation。 |
| Ontology-free DST | 无 schema | 直接生成 slot names 和 values，没有固定列表。 |
| Correction | “Actually...” | 覆盖之前已填 slot 的 turn。 |

## 延伸阅读

- [Budzianowski et al. (2018). MultiWOZ — A Large-Scale Multi-Domain Wizard-of-Oz](https://arxiv.org/abs/1810.00278) 经典 معیار
- [Feng et al. (2023). Towards LLM-driven Dialogue State Tracking (LDST)](https://arxiv.org/abs/2310.14970) 面向 DST  LLaMA + LoRA تنظیم دستورالعمل ها
- [Heck et al. (2020). TripPy — A Triple Copy Strategy for Value Independent Neural Dialog State Tracking](https://arxiv.org/abs/2005.02877) DST مبتنی بر کپی 主力方法。
- [King, Flanigan (2024). Unsupervised End-to-End Task-Oriented Dialogue with LLMs](https://arxiv.org/abs/2404.10753)  بر اساس ام ام بدون نظارت
- [MultiWOZ leaderboard](https://github.com/budzianowski/multiwoz) 经典 نتایج DST。
