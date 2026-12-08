# کد بندی موقعیت  سینوساید، RoPE، ALiBi

> توجه به排列不敏感──没有位置信号 时,猫坐在床上和猫在床上会产生相同输出──三种算法修复它

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 7 · 02 (Self-Attention), Phase 7 · 03 (Multi-Head Attention)
**Time:** ~45 分钟

## مشکل

توجه نقطه محصول به ترتیب حساس نیست.`softmax(Q K^T / √d) V`توسط شباهت های جفتی محاسبه می شود.`X`در این حالت، در حالت درونی هیچ چیز نگران کننده نیست.

این در مدل کیسه کلمات نیست، اما برای زبان، کد، صوتی، ویدیو و هر چیزی که به ترتیب معنی دارد، مرگبار است.

راه اصلاح به نوعی قرار دادن موقعیت در درون گنجانده ها است.

1. **Absolute sinusoidal**(Vaswani 2017)。将 موقعیت `sin/cos`اضافه کردن بالا. ساده. نیاز به یادگیری پارامتر نیست. اما در مورد استخراج خارج از طول تمرین بسیار بد است.
2. **RoPE — Rotary Position Embeddings**(Su 2021) ・ بر اساس موقعیت 成 تناسب زاویه چرخش Q و K متریـــــها٬ مستقیماً در قطر محصول در کد *رشتہ* موقعیت٬ ۲۰۲۶ سال
3. **ALiBi — Attention with Linear Biases**(Press 2022) ・ کاملاً از درون عبور کرد؛ بر اساس فاصله 给注意分加上每头线性罚―长度抽插 极佳。

تا سال 2026، تقریبا تمام مدل های باز مرزها از RoPE استفاده می کنند:Llama 2/3/4、Qwen 2/3、Mistral、Mixtral、DeepSeek-V3、Kimi。 تعداد کمی از مدل های بلند زمینه استفاده می کنند ALiBi یا其现代变体。 مطلق سینوسایدی 已成为历史方案。

## مفهوم

![Sinusoidal absolute vs RoPE rotations vs ALiBi distance bias](../assets/positional-encoding.svg)

### بدون شک

预先计算一个形 为 `(max_len, d_model)`ماتریکس ثابت`PE`:

```math
\begin{aligned}
PE_{(pos, 2i)} &= \sin\left(pos / 10000^{2i / d_{\text{model}}}\right) \\
PE_{(pos, 2i+1)} &= \cos\left(pos / 10000^{2i / d_{\text{model}}}\right)
\end{aligned}
```

سپس در توجه  قبل از اجرا `X' = X + PE[:N]`◊ هر ابعاد دوسیمای متغیر فرکانس است٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬`max_len`بعد شکست می خورم: وقتی مدل فقط موقعیت های 02047 را می بیند، هیچ چیزی به آن نمی گوید موقعیت 2048 چه اتفاقی خواهد افتاد.

### رپی

旋转 Q 和 K متریکهای (((نه گنجانده شده) 。对对对维度$(2i, 2i+1)$:

```math
\begin{bmatrix} q'_{2i} \\ q'_{2i+1} \end{bmatrix} = \begin{bmatrix} \cos(pos \cdot \theta_i) & -\sin(pos \cdot \theta_i) \\ \sin(pos \cdot \theta_i) & \cos(pos \cdot \theta_i) \end{bmatrix} \begin{bmatrix} q_{2i} \\ q_{2i+1} \end{bmatrix}
\qquad \theta_i = \text{base}^{-2i / d_{\text{head}}}, \quad \text{base} = 10000 \text{（默认值）}
```

به موقعیت`pos_k`应用相同旋转──dot محصول $q'_m \cdot k'_n$فقط به اين موضوع وابسته ميشه$(m - n)$از این رو میگم:**attention score 只依赖 relative distance**، با وجود چرخش توسط موقعیت های مطلق 

扩展 RoPE: 可以缩放 `base`(NTK- آگاه、YaRN、LongRoPE) ، تا در شرایط غیرتدرب مجدد به شرایط طولانی تر استخراج شود٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

### علیبی

跳过嵌入 技巧──直接给注意点加偏见:

```math
\text{attn\_score}[i, j] = \frac{q_i \cdot k_j}{\sqrt{d}} - m_h \cdot |i - j|
```

در میان آنها$m_h$.در حالى كه به طور خاص به سرش اشاره ميكنم$1 / 2^{8h/H}$)。 توکن های نزدیک  تقویت می شوند؛ توکن های دور  مجازات می شوند。 بدون هزینه آموزش٬٬ درسی نشان می دهد، استخراج طول  بهتر از سینوسایدال، و در طول آموزش اولیه با RoPE 持平。

### سال 2026 چه انتخابي ميکنه

| Variant | Extrapolation | Training cost | Used by |
|---------|---------------|---------------|---------|
| Absolute sinusoidal | 差 | 免费 | original transformer, early BERT |
| Learned absolute | 无 | 很小 | GPT-2, GPT-3 |
| RoPE | 配合 scaling 时很好 | 免费 | Llama 2/3/4, Qwen 2/3, Mistral, DeepSeek-V3, Kimi |
| RoPE + YaRN | 极佳 | fine-tune stage | Qwen2-1M, Llama 3.1 128K |
| ALiBi | 极佳 | 免费 | BLOOM, MPT, Baichuan |

RoPE 胜出، به این دلیل است که می تواند مستقیما توجه را وارد کند و معماری را تغییر ندهد، می تواند موقعیت نسبی را کدگذاری کند و آن را `base`پارامتر های بالا برای تنظیم دقیق کنستکت طولانی ارائه می دهد


```figure
rope-explorer
```

## آن را بسازید

### مرحله اول: کدگذاری سینوسایدی

见 `code/main.py`△4 行计算:

```python
def sinusoidal(N, d):
    pe = [[0.0] * d for _ in range(N)]
    for pos in range(N):
        for i in range(d // 2):
            theta = pos / (10000 ** (2 * i / d))
            pe[pos][2 * i]     = math.sin(theta)
            pe[pos][2 * i + 1] = math.cos(theta)
    return pe
```

در اولین لایه توجه 之前، آن را به ماتریس ادغام بالا اضافه می کند

### مرحله دوم: 应用于 Q、K's RoPE

روپی 会在 Q 和 K 上原地操作──对对对对 dims:

```python
def apply_rope(x, pos, base=10000):
    d = len(x)
    out = list(x)
    for i in range(d // 2):
        theta = pos / (base ** (2 * i / d))
        c, s = math.cos(theta), math.sin(theta)
        a, b = x[2 * i], x[2 * i + 1]
        out[2 * i]     = a * c - b * s
        out[2 * i + 1] = a * s + b * c
    return out
```

关键:对 موقعیت$m$        $n$K  کاربرد یک تابع است. محصول نقطه ای از آنها در هر جفت نقاط فوق یک حاصل می شود.$\cos((m-n) \cdot \theta_i)$因子──Atention 免费学到相对位置──

### مرحله 3: منحنیات ALiBi و تعصب

```python
def alibi_bias(n_heads, seq_len):
    # slope_h = 2 ** (-8 * h / n_heads) for h = 1..n_heads
    slopes = [2 ** (-8 * (h + 1) / n_heads) for h in range(n_heads)]
    bias = []
    for m in slopes:
        row = [[-m * abs(i - j) for j in range(seq_len)] for i in range(seq_len)]
        bias.append(row)
    return bias  # add to attention scores before softmax
```

.`bias[h]`به سرش اضافه شد`h``(seq_len, seq_len)`نمره توجه بالا، بعد نرم

### مرحله 4: 验证 ویژگی رقیب فاصله RoPE

选两个 متری تصادفی `a, b`✿ اول بر اساس`(pos_a, pos_b)`旋转――再按 `(pos_a + k, pos_b + k)`旋转──两个点产品 必须在浮点错误内相等──这个性就是RoPE的全部意义它对绝对的抵消不变,只关乎相对差距──

## ازش استفاده کن

پایتورچ 2.5+ در`torch.nn.functional`中提供 RoPE خدمات استفاده بیشتر تولید`flash_attn`یا`xformers`,RoPE 会在注意内核内应用

```python
from transformers import AutoModel
model = AutoModel.from_pretrained("meta-llama/Llama-3.2-3B")
# model.config.rope_scaling → {"type": "yarn", "factor": 32.0, "original_max_position_embeddings": 8192}
```

**2026 年的 Long-context 技巧：**

- **NTK-aware interpolation。**از 4K  گسترش به 16K + 时,将 `base`重新缩放为`base * (scale_factor)^(d/(d-2))`
- **YaRN。**بیشتر هوشمندانه است که در زمینه های طولانی بالا نگه داشتن انتروپی توجه استفاده می شود.
- **LongRoPE。**مایکروسافت 2024 سال روش، استفاده از جستجوی تکاملی برای هر ابعاد  انتخاب عوامل مقیاس ✿Phi-3-Long استفاده از آن ✿
- **Position interpolation + fine-tuning。**فقط به اندازه فاکتور تمدید  کاهش موقعیت ها، و تنظیم دقیق 15B توکن ها

## -باده

见 `outputs/skill-positional-encoding-picker.md`◊ این مهارت خواهد بود بر اساس طول زمینه هدف٬ نیازها به استخراج و بودجه آموزش، برای مدل جدید استراتژی کد نویسی انتخاب کنید٬

## تمرینات

1. **Easy。**.`max_len=512, d=128`. از مخروط`PE`ماتریکس 绘制为热图──确认随着指数维度 增大,条纹 变宽的图案──
2. **Medium。**实现 مقیاس بندی RoPE آگاه NTK── در طول 256 دنباله بالا آموزش کوچک LM، سپس در طول 1024 上分别测试有规模和无规模的情况──测量困难──
3. **Hard。**در یک ماژول توجه در اجرای ALiBi و RoPE. در طول 512 دنباله ها.

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Positional encoding | “告诉 attention 顺序” | 添加到 embeddings 或 attention 中、用于编码 position 的任意 signal。 |
| Sinusoidal | “最初那个” | 以 geometric frequencies 加到 embeddings 上的 `sin/cos`；不能 extrapolate。 |
| RoPE | “Rotary embeddings” | 按 position-dependent angle 旋转 Q、K；dot product 编码 relative distance。 |
| ALiBi | “Linear bias trick” | 将 $-m \cdot \lvert i-j \rvert$ 加到 attention scores；不需要 embedding，extrapolation 很强。 |
| base | “RoPE 的旋钮” | RoPE 中的 frequency scaler；增大它可在 inference 时扩展 context。 |
| NTK-aware | “一种 RoPE scaling trick” | 重新缩放 `base`，让 context 扩展时 high-frequency dims 不会被挤压。 |
| YaRN | “高级那个” | 保留 attention entropy 的 per-dimension interpolation+extrapolation。 |
| Extrapolation | “能在训练长度之外工作” | position scheme 能否在训练时见过的 `max_len` 之外给出正确输出？ |

## خواندن بیشتر

- [Vaswani et al. (2017). Attention Is All You Need §3.5](https://arxiv.org/abs/1706.03762) 原始 سینوسایدی
- [Su et al. (2021). RoFormer: Enhanced Transformer with Rotary Position Embedding](https://arxiv.org/abs/2104.09864) کاغذ RoPE
- [Press, Smith, Lewis (2021). Train Short, Test Long: Attention with Linear Biases Enables Input Length Extrapolation](https://arxiv.org/abs/2108.12409) علیبی
- [Peng et al. (2023). YaRN: Efficient Context Window Extension of Large Language Models](https://arxiv.org/abs/2309.00071) پیشرفته ترین مقیاس بندی RoPE
- [Chen et al. (2023). Extending Context Window of Large Language Models via Positional Interpolation](https://arxiv.org/abs/2306.15595) Meta's Llama 2 مقاله طولانی متن
- [Ding et al. (2024). LongRoPE: Extending LLM Context Window Beyond 2 Million Tokens](https://arxiv.org/abs/2402.13753) Microsoft 方法,被 Phi-3-Long استفاده,并使用它部分引用──
- [HuggingFace Transformers — `modeling_rope_utils.py`](https://github.com/huggingface/transformers/blob/main/src/transformers/modeling_rope_utils.py) انواع برنامه های مقیاس بندی RoPE (پیش فرض، خطی، دینامیک، YaRN، LongRoPE، Llama-3) در سطح تولید اجرا می شود.
