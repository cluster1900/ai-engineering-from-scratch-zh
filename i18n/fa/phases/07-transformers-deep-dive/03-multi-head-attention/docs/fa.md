# توجه چند سر

> یک سر توجه یک بار یادگیری یک رابطه. هشت سر یادگیری هشت نوع.

**类型：**ساخت و ساز
**语言：**پیتون
**前置知识：**مرحله 7 · 02 ((خود توجه از ابتدا)
**时间：**~75 دقیقه

## 问题

单个自我注意头会计算一个注意矩阵――这个矩阵 捕捉一种关系,通常是能够在当前训练信号上最小化损失的那种关系――如果你的数据里主题verb agreement、co-reference、长距离演讲 和语法分断全部纠在一起,单个头会把它们抹在单一的软最大分布中,丢掉一半信号――

مقاله Vaswani سال 2017  داده شده اصلاح راه:并行运行多个注意力功能,每个都有自己的Q、K、V投影,然后把输出拼接起来──每个头都在维度为$d_{\text{model}} / n_{\text{heads}}$                                                                                                                                                                                                                                                              

توجه چند سر در سال 2026 تمام ترانسفارمر ها است. تنها بحث در مورد استفاده از چند سر و همچنین کلید ها و ارزش ها است.

## 概念

![Multi-head attention splits, attends, concatenates](../assets/multi-head-attention.svg)

**Split。**شکلش رو`(N, d_model)``X`△分别 پروژکتور تا شکل`(N, d_model)`از "ک" "ک" "و" "شکل"`(N, n_heads, d_head)`، از جمله$d_{\text{head}} = d_{\text{model}} / n_{\text{heads}}$❖ انتقال به`(n_heads, N, d_head)`

**并行 Attend。**در هر سر در مقیاس نقطه محصول توجه. هر سر  تولید`(N, d_head)`  این سر ها در فضای مختلف ادغام کار می کنند و در محاسبات توجه در طول زندگی با یکدیگر ارتباط برقرار نمی کنند

**Concatenate 并 project。**سر ها رو جمع مي کنم`(N, d_model)`و بعدش به شکل`(d_model, d_model)`ماتریکس خروجی آموخته شده`W_o``W_o`در حال انجام مکالمه های مخلوط

**为什么有效。**هر سر می تواند تخصصی باشد، و نیازی به دیگر سر ها نیست 争抢表征预算―― مطالعات صوتی سال 20192024 نشان می دهد نقش های مختلف سر: سر موقعیت٬ به سر توکن قبلی توجه می کند٬ سر کپی٬ سر نهاد های نامگذاری٬ سر های ادغام٬ آنها مکانیسم زیر یادگیری در زمینه را تشکیل می دهند.

**2026 年的变体谱系：**

| Variant | Q heads | K/V heads | Used by |
|---------|---------|-----------|---------|
| Multi-head (MHA) | N | N | GPT-2, BERT, T5 |
| Multi-query (MQA) | N | 1 | PaLM, Falcon |
| Grouped-query (GQA) | N | G (e.g. N/8) | Llama 2 70B, Llama 3+, Qwen 2+, Mistral |
| Multi-head latent (MLA) | N | compressed to low-rank | DeepSeek-V2, V3 |

GQA یک برنامه مدرن است، چون می تواند مطابق باشد.$N/G$KV-Cache حافظه را کاهش می دهد، در حالی که تقریباً کیفیت کامل را حفظ می کند.


```figure
multihead-split
```

## ساختش

### مرحله 1: توجه به ذهن ما از ذهن تک سر به ذهن تقسیم شده

取 درس 02 里的 `SelfAttention`، با یکبار تقسیم / کنکات 包起来`code/main.py`实现: 逻辑如下:

```python
def split_heads(X, n_heads):
    n, d = X.shape
    d_head = d // n_heads
    return X.reshape(n, n_heads, d_head).transpose(1, 0, 2)  # (heads, n, d_head)

def combine_heads(H):
    h, n, d_head = H.shape
    return H.transpose(1, 0, 2).reshape(n, h * d_head)
```

يه بار دوباره شکل گرفت و يه بار ترانسپوز کرد`nn.MultiheadAttention`.کار بعدی

### 步骤 2: بر اساس سر 运行 توجه به محصول

هر سر تا به قطعه خودشون از "Q、K、V" دست ميگيره.

```python
def mha_forward(X, W_q, W_k, W_v, W_o, n_heads):
    Q = X @ W_q
    K = X @ W_k
    V = X @ W_v
    Qh = split_heads(Q, n_heads)         # (heads, n, d_head)
    Kh = split_heads(K, n_heads)
    Vh = split_heads(V, n_heads)
    scores = Qh @ Kh.transpose(0, 2, 1) / np.sqrt(Qh.shape[-1])
    weights = softmax(scores, axis=-1)
    out = weights @ Vh                    # (heads, n, d_head)
    concat = combine_heads(out)
    return concat @ W_o, weights
```

در سخت افزار واقعی،`Qh @ Kh.transpose(...)`یه نفر`bmm`✿GPU ✿ ✿ ✿ ✿ ✿ ✿`(heads, N, d_head) × (heads, d_head, N) -> (heads, N, N)`اونم يه دسته ي ي تک تک ميده.

### 步骤 3: گروه بندی توجه 变体

只有关键和值预测 会改变──Q 获得 `n_heads`个群;K 和 V 获得 `n_kv_heads < n_heads`个群,并被重复以匹配:

```python
def gqa_project(X, W, n_kv_heads, n_heads):
    kv = split_heads(X @ W, n_kv_heads)       # (kv_heads, n, d_head)
    repeat = n_heads // n_kv_heads
    return np.repeat(kv, repeat, axis=0)      # (n_heads, n, d_head)
```

در نتیجه، این می تواند حافظه را حفظ کند، چون KV فقط ذخیره می کند.`n_kv_heads`份副本،而不是 `n_heads`份──Llama 3 70B استفاده 64 个查询头 和 8 个 KV头,也就是 8×的缓存缩减──

### مرحله 4: هر سر رو امتحان کن تا بفهمي چي شده

در یک جمله کوتاه با استفاده از 4 سر 运行 MHA。 برای هر سر، چاپ `(N, N)`ماتریکس توجه٬ شما به صورت تصادفی حتی در ابتدایی ها هم به صورت تصادفی متوجه می شوید٬ شما همچنین به صورت تصادفی ساختار مختلف را انتخاب می کنید٬ این بخش یک سیگنال است، بخش یک همتای چرخش در فضای کودک٬

## استفاده کن

در PyTorch 中,一行版本:

```python
import torch.nn as nn

mha = nn.MultiheadAttention(embed_dim=512, num_heads=8, batch_first=True)
```

GQA PyTorch 2.5+ 中的:

```python
from torch.nn.functional import scaled_dot_product_attention

# scaled_dot_product_attention auto-dispatches Flash Attention on CUDA.
# For GQA, pass Q of shape (B, n_heads, N, d_head) and K,V of shape
# (B, n_kv_heads, N, d_head). PyTorch handles the repeat.
out = scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=True)
```

**多少个 heads？**قوانین تجربی مدل های تولید از سال 2026:

| Model size | d_model | n_heads | d_head |
|------------|---------|---------|--------|
| Small (~125M) | 768 | 12 | 64 |
| Base (~350M) | 1024 | 16 | 64 |
| Large (~1B) | 2048 | 16 | 128 |
| Frontier (~70B) | 8192 | 64 | 128 |

`d_head`تقریباً همیشه در 64 یا 128 قرار دارد. این یک واحد از حجم محتوا است. کمتر از 32 واحد.$\sqrt{d_{\text{head}}}$؛ بالاتر از 256, شما می خواهید از دست دادن بسیاری از مزایای تخصص های کوچک.

## تحویلش بده

见 `outputs/skill-mha-configurator.md`◊ این مهارت خواهد بود بر اساس پارامتر بودجه ◊ طول دنباله و هدف انتشار، برای جدید ترانسفورمتر ◊ پیشنهاد سر شمارش ◊ kv سر شمارش و استراتژی پروژکتور ◊

## تمرین

1. **简单。**取 `code/main.py`در میان MHA، در ثابت `d_model=64`در این صورت`n_heads`از 1 تا 16 تغییر می کند. در کار کپی مصنوعی، بالا به یک مدل یک لایه کوچک نقاشی می شود.
2. **中等。**实现 MQA(تمام سر های جستجو 共享一个 KV سر) ―― اندازه گیری پارامتر شمارش 相比全 MHA 下降了多少――计算推断 时 N=2048 下 KV-缓存尺寸 缩小了多少――
3. **困难。**实现 یک نسخه کوچک 版本 Multi-head Latent Attention:把 K,V 压缩到级别-`r`در زمان توجه، فشار را در حافظه KV ذخیره کنید`r`تا چه اندازه زمان، حافظه پیشگیری می شود به 1/8 کامل MHA پایین تر، در حالی که کیفیت هنوز در تایید مردم 1 بیت از درون؟

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Head | “一个单独的 attention circuit” | 一个维度为 $d_{\text{head}} = d_{\text{model}} / n_{\text{heads}}$ 的 Q/K/V projection，拥有自己的 attention matrix。 |
| d_head | “Head dimension” | Per-head hidden width；在 production 中几乎总是 64 或 128。 |
| Split / combine | “Reshape tricks” | Attention 前后的 `(N, d_model) ↔ (n_heads, N, d_head)` reshape+transpose。 |
| W_o | “Output projection” | Concatenating heads 之后应用的 `(d_model, d_model)` matrix；heads 在这里混合。 |
| MQA | “One KV head” | Multi-Query Attention：单个共享 K/V projection。KV cache 最小，但有一些质量损失。 |
| GQA | “The default since Llama 2” | `n_kv_heads < n_heads` 的 Grouped-Query Attention；通过重复来匹配 Q。 |
| MLA | “DeepSeek 的技巧” | Multi-head Latent Attention：K,V 被压缩到 low-rank latent，并在 attend time 解压。 |
| Induction head | “in-context learning 背后的 circuit” | 一对 heads，检测之前的出现位置，并复制其后跟随的内容。 |

## 延伸阅读

- [Vaswani et al. (2017). Attention Is All You Need §3.2.2](https://arxiv.org/abs/1706.03762) 原始的多头规范──
- [Shazeer (2019). Fast Transformer Decoding: One Write-Head is All You Need](https://arxiv.org/abs/1911.02150) MQA 论文。
- [Ainslie et al. (2023). GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/abs/2305.13245) 如何在训练后把MHA 转换为GQA──
- [DeepSeek-AI (2024). DeepSeek-V2 Technical Report](https://arxiv.org/abs/2405.04434) MLA و چرا این کار در حافظه کش است
- [Olsson et al. (2022). In-context Learning and Induction Heads](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html) از دیدگاه مکانیستی  نگاه به سر 实际做了什么――
