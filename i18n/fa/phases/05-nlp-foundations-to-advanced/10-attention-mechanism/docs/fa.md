# مکانیسم توجه  突破

> دیکوتر نه دوباره با یک خلاصه فشرده می کند بلکه شروع به بررسی کل منبع می کند.

**Type:** Build
**Languages:** Python, TypeScript
**先修要求：**مرحله 5 · 09(مدن های تسلسل به تسلسل)
**Time:** ~45 分钟

## 问题

درس 09 از یک بار شکست در نهایت. یک کدر GRU کدگر در بازی کپی کردن در ماموریت آموزش داده شده است، دقت 5 ساعته 89٪، دقت 80 ساعته نزدیک به هر زمان است. دلیل ساختاری است، نه تمرین خطا: کدر 提取到的每一点 信息都必须塞进一个固定大小的隐藏状态,而解码器再看不到别的东西.

بهادناو٬چوا و بنگیو در سال 2014 یک مقاله منتشر کرد. نه تنها به حالت کدگذاری نهایی به کدگر بپردازید، بلکه به حالت هر کدگر نگاه داشته باشید. در هر مرحله کدگر، محاسبه افزایش وزن حالت کدگر، از جمله وزن نشان می دهد که کدگر اکنون نیاز به دیدن کدگر  موقعیت دارد.`i`多少? این اضافه شده متوسط است که در زمینه و آن را در هر مرحله از decoder تغییر می کند.

این ایده کامل است. ترانسفارمرها آن را گسترش داده اند. توجه به خود آن را به یک دنباله تک اعمال می کنند. توجه چند سر و آن را اجرا می کنند. اما نسخه 2014 شکسته است. هنگامی که شما آن را دارید، تبدیل به ترانسفارمرها مهندسی است، نه تغییر مفهوم.

## 概念

![Bahdanau attention: decoder queries all encoder states](../assets/attention.svg)

در هر مرحله ی دیکوتر`t`:

1. استفاده کنید یک دیکودر حالت پنهان`s_{t-1}` به عنوان **query**
2. با هر کدر رو به حالت پنهان نگه داريم`h_1, ..., h_T`打分── هر کدگر 位置 یک مقیاس──
3. به نمره ها نرم تر و با وزن توجه تر`α_{t,1}, ..., α_{t,T}`، آنها به طور کلی به عنوان یک هستند
4. متور متن`c_t = Σ α_{t,i} * h_i`◊نویسنده ها می گویند ◊
5. کلاهبردار 接收 `c_t`اضافه کردن یک توکن خروجی، تولید کردن یک توکن بعدی

加权平均才是重点. وقتی یک decoder نیاز به "Je" دارد، می تواند "Je" را در حالت کدگذاری بالا قرار دهد.

## شکل ها ((بهترین جای آدم)

اين اولین باره که همه ي توجه ها رو اجرا ميکنن

| Thing | Shape | Notes |
|-------|-------|-------|
| Encoder hidden states `H` | `(T_enc, d_h)` | 如果是 BiLSTM，`d_h = 2 * d_hidden` |
| Decoder hidden state `s_{t-1}` | `(d_s,)` | 一个 vector |
| Attention score `e_{t,i}` | scalar | 每个 encoder 位置一个 |
| Attention weight `α_{t,i}` | scalar | 对所有 `i` 做 softmax 之后 |
| Context vector `c_t` | `(d_h,)` | 与一个 encoder state 的 shape 相同 |

**Bahdanau（additive）score。** `e_{t,i} = v_α^T * tanh(W_a * s_{t-1} + U_a * h_i)`

- `s_{t-1}`شکلش هم هست`(d_s,)`،`h_i`شکلش هم هست`(d_h,)`
- `W_a`شکلش هم هست`(d_attn, d_s)``U_a`شکلش هم هست`(d_attn, d_h)`
- شکل آنها در صورت داخلی اضافه شده است.`(d_attn,)`
- `v_α`شکلش هم هست`(d_attn,)`❖ با`v_α`محصول داخلي را به يک مقیاس کوچک كنيم**这就是 `v_α` 的作用。**این جادویی نیست. این یک پروژکتور توجه-کم تبدیل به پروژکتور نمره مقیاس است.

**Luong（multiplicative）score。**سه تا تغییر:

- `dot`.`e_{t,i} = s_t^T * h_i`❖ تقاضا`d_s == d_h`✿硬性约束✿ اگه کدارت دو طرفه باشه، از اونجا پرتاب کن
- `general`.`e_{t,i} = s_t^T * W * h_i`، از جمله`W`شکلش هم هست`(d_s, d_h)`❖ جابجایی از حجمه ها و غیره
- `concat`به طور خلاصه به طور معمول به صورت Bahdanau استفاده می شود.

**一个值得点名的 Bahdanau / Luong gotcha。**Bahdanau 使用 `s_{t-1}`(生成当前 کلمه *之前* 的解码状态) ――Long 使用 `s_t`(تولید* پس* از حالت) ―― آنها را با هم ترکیب کنید تا گرادیان خطا بسیار دشوار ایجاد شود٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬


```figure
attention-heatmap
```

## ساختش

### 步骤 1: اضافه کردن

```python
import numpy as np


def additive_attention(decoder_state, encoder_states, W_a, U_a, v_a):
    projected_dec = W_a @ decoder_state
    projected_enc = encoder_states @ U_a.T
    combined = np.tanh(projected_enc + projected_dec)
    scores = combined @ v_a
    weights = softmax(scores)
    context = weights @ encoder_states
    return context, weights


def softmax(x):
    x = x - np.max(x)
    e = np.exp(x)
    return e / e.sum()
```

بر اساس اون صورتي که روي شلوار مياد`encoder_states`شکلش هم هست`(T_enc, d_h)``projected_enc`شکلش هم هست`(T_enc, d_attn)``projected_dec`شکلش هم هست`(d_attn,)`، و پخش ميکنه`combined`شکلش هم هست`(T_enc, d_attn)``scores`شکلش هم هست`(T_enc,)``weights`شکلش هم هست`(T_enc,)``context`شکلش هم هست`(d_h,)`. می تونم منتشر کنم

### مرحله 2: لونگ نقطه و عمومی

```python
def dot_attention(decoder_state, encoder_states):
    scores = encoder_states @ decoder_state
    weights = softmax(scores)
    return weights @ encoder_states, weights


def general_attention(decoder_state, encoder_states, W):
    projected = W.T @ decoder_state
    scores = encoder_states @ projected
    weights = softmax(scores)
    return weights @ encoder_states, weights
```

هر یک از آنها سه خط است. این دلیل است که کاغذ لونگ می تواند برقرار شود.

### مرحله 3: یک مثال کامل از ارزش های عددی

给定三个编码状态 ((大致对应 "cat"、"sat"、"mat") و همچنین یکی نزدیک ترین حالت اول حالت کدگر، توجه توزیع خواهد شد متمرکز در موقعیت 0。 اگر حالت کدگر 移动到更接近最后一个码器状态,注意就会移动到位置 2。

```python
H = np.array([
    [1.0, 0.0, 0.2],
    [0.5, 0.5, 0.1],
    [0.1, 0.9, 0.3],
])

s_close_to_cat = np.array([0.9, 0.1, 0.2])
ctx, w = dot_attention(s_close_to_cat, H)
print("weights:", w.round(3))
```

```
weights: [0.464 0.305 0.231]
```

اولین خط برنده شدن. سپس حالت کدگر را به حالت کدگر سوم نزدیک تر می کنید. وزن ها را مشاهده کنید. چگونه حرکت می کنند.

### مرحله 4: چرا این پل به سمت ترانسفورماتورها است

把上面的语言翻译成 Q/K/V:

- **Query**= حالت دیکوتر`s_{t-1}`
- **Key**= حالت رمزگشایی (ما با این موضوع مواجه شدیم)
- **Value**= حالت های کدگذاری ((ما زیاد حق طلب و از اشیاء)

در توجه کلاسیک، کلید ها و ارزش ها یک چیز هستند. توجه به خود آنها را جدا می کند: می توانید یک سوال دنباله ای را به خود بگذارید، و به K و V استفاده کنید با استفاده از طرح های مختلف آموخته شده. توجه چند سر با استفاده از طرح های مختلف آموخته شده و آن را اجرا می کند.

ریاضیات یکسان است. شکل ها یکسان است. از توجه به بخشناو تا توجه به محصول نقطه ای در مقیاس، آموزش ها فقط به عنوان یک یادداشت تبدیل می شوند.

## استفاده کن

پیتورچ و TensorFlow مستقیما توجه را جلب می کنند.

```python
import torch
import torch.nn as nn

mha = nn.MultiheadAttention(embed_dim=128, num_heads=8, batch_first=True)
query = torch.randn(2, 5, 128)
key = torch.randn(2, 10, 128)
value = torch.randn(2, 10, 128)

output, weights = mha(query, key, value)
print(output.shape, weights.shape)
```

```
torch.Size([2, 5, 128]) torch.Size([2, 5, 10])
```

این یک لایه توجه ترانسفورماتور است. دسته سوال دارای 5 موقعیت، دسته کلید/قیمت دارای 10 موقعیت، هر کدام 128 بعدی، 8 سر هستند.`output`. سوال های جدید با افزایش زمینه`weights`میتونی 5×10 ماتریس تعادل رو تماشایی کنی

### توجه کلاسیک هنوز مهم است

- آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش: آموزش:
- ترانسفورمرها 放不下 در دستگاه دنباله 任务。
- هر مقاله ای از سال 2014-2017... نمی دونید که بهادناو چه نوشته، میخواین؟
- تجزیه و تحلیل تحریف ذرات کوچک در MT. حتی در مدل های ترانسفورمتر، وزن توجه خام نیز ابزار تفسیر است، اما خواندن آنها نیاز به دانستن آنها چیست.

### توجه وزن به عنوان توضیح

وزن توجه به نظر می رسد قابل توضیح باشد. آنها وزن های بین موقعیت و برای یک هستند. می توانید آنها را به تصویر بکشید.

آنها به نظر نمی رسد که توضیح داده شود. جین و والاس (۱۹۹۹) نشان می دهد که در برخی از وظایف، توزیع توجه می تواند جایگزین شود و به طور هر چه ممکن است جایگزین شود، بدون تغییر پیش بینی های مدل.

##  منتشرش کن

保存为 `outputs/prompt-attention-shapes.md`:

```markdown
---
name: attention-shapes
description: Debug shape bugs in attention implementations.
phase: 5
lesson: 10
---

给定一个损坏的 attention implementation，你需要识别 shape mismatch。输出：

1. 哪个 matrix 的 shape 错了。命名这个 tensor。
2. 它的 shape 应该是什么，从 (d_s, d_h, d_attn, T_enc, T_dec, batch_size) 推导。
3. 一行修复。Transpose、reshape 或 project。
4. 一个捕获 regressions 的测试。通常是：assert `output.shape == (batch, T_dec, d_h)` and `weights.shape == (batch, T_dec, T_enc)` and `weights.sum(dim=-1) close to 1`。

拒绝建议会静默 broadcast 的修复。被 broadcast 隐藏的 bugs 之后会表现为静默 accuracy degradation，这是最糟糕的一类 attention bug。

对于 Bahdanau 混淆，坚持 decoder input 是 `s_{t-1}`（pre-step state）。对于 Luong，是 `s_t`（post-step state）。对于 dot-product，把 query 和 key 之间的 dimension mismatch 标记为新手最常见错误。
```

## تمرین

1. **Easy.**实现 `softmax`ماسک کردن، ایجاد کدگذاری                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        
2. **Medium.**به لونگ بده`general`形式添加 چند سر توجه`d_h` جدا کردن`n_heads`组, هر سر 运行 توجه, سپس کنکاتینات, 验证, تک سر  وضعیت با شما قبل از تحقق هماهنگ,
3. **Hard.**در درس 09 از بازی کپی کنید 任务上训练一个带巴哈达纳우注意的GRU کدگر-decoder――绘制精度与序列长度――与没有注意的基线比较――你应该看到长度增加时差距扩大,这确认关注 抬高瓶──

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Attention | 看东西 | 对 value sequence 做加权平均，weights 由 query-key similarity 计算。 |
| Query, Key, Value | QKV | 三个 projections：Q 发问，K 是要匹配的内容，V 是要返回的内容。 |
| Additive attention | Bahdanau | Feed-forward score: `v^T tanh(W q + U k)`。 |
| Multiplicative attention | Luong dot / general | Score 是 `q^T k` 或 `q^T W k`。更便宜，在大多数任务上 accuracy 相同。 |
| Alignment matrix | 好看的图 | Attention weights 作为 `(T_dec, T_enc)` 网格。读取它可以看到 model attend 到了什么。 |

## 延伸阅读
- [Bahdanau, Cho, Bengio (2014). Neural Machine Translation by Jointly Learning to Align and Translate](https://arxiv.org/abs/1409.0473) این مقاله
- [Luong, Pham, Manning (2015). Effective Approaches to Attention-based Neural Machine Translation](https://arxiv.org/abs/1508.04025) 三种 امتیازگرفتگی 及其比较──
- [Jain and Wallace (2019). Attention is not Explanation](https://arxiv.org/abs/1902.10186) قابل توضیح توجه¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- [Dive into Deep Learning — Bahdanau Attention](https://d2l.ai/chapter_attention-mechanisms-and-transformers/bahdanau-attention.html) استفاده از PyTorch  قابل حمل راه رفتن
