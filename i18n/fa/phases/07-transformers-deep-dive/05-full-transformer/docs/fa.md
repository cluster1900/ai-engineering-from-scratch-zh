# ترانسفورماتور کامل  کدگر + کدگر

> توجه اصلی است. همه چیز باقی مانده، عادی سازی، تغذیه، توجه متقابل، به شما کمک می کند تا بتوانید آن را به طور عمیق جمع کنید.

**Type:** Build
**Languages:** Python
**先修要求:**مرحله 7 · 02 (خود توجه) ، مرحله 7 · 03 (به خاطر داشتن چند سر) ، مرحله 7 · 04 (تعدیل موقعیت)
**Time:** ~75 minutes

## 问题
单个注意层是特征提取器,不是一个模型――每层一次对语言容量不够――你需要深度,而如果没有正确的管线,深度会失效――

مقاله Vaswani در سال 2017 با شش تصمیم طراحی، یک لایه توجه را به یک بلوک قابل جمع آوری تبدیل کرد. بعد از این هر ترانسفورمتر کدرها تنها (BERT) کدرها تنها (GPT) کدرها-کدرها (T5)  همه به یک ساختار مشابه درآمده اند. تا سال 2026، این بلوک ها کده شده اند. RMSNorm SwiGLU پروست استاندارد RoPE، اما ساختار کاملا یکسان است.

این درس درباره این ساختار است.

## 概念
![Encoder and decoder block internals, wired](../assets/full-transformer.svg)

### 六个组成部分

1. **Embedding + positional signal.**نماد → ویکتورها。پوزيشن 通过 RoPE(现代) یا سینوسایدیال(经典)注入。
2. **Self-attention.**هر موقعیت به هر موقعیت دیگه ای میخواد...
3. **Feed-forward network (FFN).**按 موقعیت 作用的两层 MLP:`W_2 · activation(W_1 · x)`◊ نسبت گسترش متصور 为 4×。
4. **Residual connection.** `x + sublayer(x)`بدونش، درجه ها بعد از 6 طبقه ناپدید میشن
5. **Layer normalization.** `LayerNorm`یا`RMSNorm`(现代) ・ ثابت جریان باقیمانده
6. **Cross-attention (decoder only).**سوال از کدگر، کلید و ارزش از کدگر خروجی

观察一个向量 如何流过单个块:注意在位置之间混合信息,残留 把信号继续向前携带,FFN做变变,而规则 让残留流保持稳定――

```figure
transformer-block
```

### کده ر بلاک ((BERT、T5 کدهر استفاده)

```
x → LN → MHA(self) → + → LN → FFN → + → out
                     ^              ^
                     |              |
                     └── residual ──┘
```

کدر دو طرفه است، بدون ماسک، همه موقعیت ها می توانند همه موقعیت ها را ببینند.

### بلاک دیکودر ((GPT、T5 دیکودر استفاده)

```
x → LN → MHA(masked self) → + → LN → MHA(cross to encoder) → + → LN → FFN → + → out
```

کدگر هر بلوک دارای سه لایه زیر است. در میان آن، توجه عبور شده تنها در مکان کدگر قرار دارد. در معماری خالص فقط کدگر (GPT) ، توجه عبور شده تنها به خود توجه پنهان شده را حفظ می کند.

### پیش از استاندارد در مقابل پس از استاندارد

اصل مقاله:`x + sublayer(LN(x))`vs `LN(x + sublayer(x))`✿ بعد از نورم در سال 2019 یا دور از دست رفته اگر گرم شدن دقیق نباشد، سخت است تمرین کند خیلی عمیق✿✿ قبل از نورم ✿ در زیر لایه * قبل از * استفاده ✿`LN`) در سال 2026 مورد نظر:Llama、Qwen、GPT-3+、Mistral 都使用它──

### بلوک مدرن سازی سال 2026

واسوانی 2017 استفاده شده است LayerNorm + ReLU。现代 ستاک  جایگزین شده است 两者──生产级块 实际看起来是这样:

| Component | 2017 | 2026 |
|-----------|------|------|
| Normalization | LayerNorm | RMSNorm |
| FFN activation | ReLU | SwiGLU |
| FFN expansion | 4× | 2.6×（SwiGLU 使用三个 matrices，总参数量匹配） |
| Position | Sinusoidal absolute | RoPE |
| Attention | Full MHA | GQA（或 MLA） |
| Bias terms | Yes | No |

RMSNorm از میانگین مرکز LayerNorm را حذف کرد ((کم از یک بار تخفیف) ، محاسبه را صرفه جویی کرد و از تجربه به نظر می رسید حداقل به همان اندازه ثابت است.`Swish(W1 x) ⊙ W3 x`) در مقالات Llama、PaLM 和 Qwen 文中稳定优于 ReLU/GELU FFN,ppl 约提升 0.5 个点──

### تعداد پارامتر ها

برای یک`d_model = d`且 FFN گسترش 为 `r`بلاک:

- مسا:`4 · d²`(Q، K، V، O پیش بینی)
- FFN (SwiGLU): `3 · d · (r · d)`≈ ≈`3rd²`
- نورم: 可忽略

وقتی`d = 4096, r = 2.6, layers = 32`(大致对应 Llama 3 8B)`32 · (4·4096² + 3·2.6·4096²) ≈ 32 · (67M + 131M) ≈ 32 · 198M ≈ 6.3B`个块 内参数,再加上约1B的嵌入和输出头(128K لغت × 4096,未绑定) ⋅This接近已发布的8B──真实模型使用GQA(更小的K和V投影) 和更宽的FFN(`r = 3.5`),                                                                                                                                                                                                                                                              


## ساختش
### 步骤 1: بلوک های ساختمانی

استفاده از درس 03 中的小型 `Matrix`کلاس ((برای استقلال تا این پرونده نقل شده است):

- `layer_norm(x, eps=1e-5)` 减去 معنی,除以 std。
- `rms_norm(x, eps=1e-6)`除以 RMS──不减减 معنی──
- `gelu(x)`و`silu(x) * W3 x`(سویگل)
- `ffn_swiglu(x, W1, W2, W3)`
- `encoder_block(x, params)`و`decoder_block(x, enc_out, params)`

 کامل سیم کشی 见 `code/main.py`

### مرحله 2: سیم یک کدگر دو لایه و یک کدگر دو لایه

آنها را جمع کنید.                                                                                                                                                                                                                                                             

```python
def encode(tokens, params):
    x = embed(tokens, params.emb) + sinusoidal(len(tokens), params.d)
    for block in params.encoder_blocks:
        x = encoder_block(x, block)
    return x

def decode(target_tokens, encoder_out, params):
    x = embed(target_tokens, params.emb) + sinusoidal(len(target_tokens), params.d)
    for block in params.decoder_blocks:
        x = decoder_block(x, encoder_out, block)
    return x
```

### مرحله 3: در مثال اسباب بازی 上运行 جلو

输入一个6代号源 和一个5代号目标――验证输出形 是 `(5, vocab)`❖不训练本课关注 معماری، نه از دست دادن

### 步骤 4: 换成 RMSNorm + SwiGLU

استفاده از RMSNorm 和 SwiGLU  جایگزینی LayerNorm 和 ReLU-FFN。 شکل های تایید شده هنوز هم مطابقت دارند。 این است مدرن سازی سال 2026، فقط یک بار نیاز به تغییر عملکرد دارد。

## استفاده کن
پیاده سازی های مرجع PyTorch/TF:`nn.TransformerEncoderLayer``nn.TransformerDecoderLayer`اما اکثر تولیدات در سال 2026 خود را به طور خودکار به کار می برند، زیرا:

- توجه فلاش در توجه داخلی است نه از طریق`nn.MultiheadAttention`
- GQA / MLA 不在 stdlib مرجع 中──
- RoPE、RMSNorm、SwiGLU نیست که از PyTorch استفاده شود.

HF `transformers`بلوک های مرجع روضوحه، ارزش خواندن داره:`modeling_llama.py`. فقط بلوک کاینونیک دیکودر در سال 2026 هست . . . حدود 500 تا

**Encoder vs decoder vs encoder-decoder — 什么时候选择：**

| Need | Pick | Example |
|------|------|---------|
| Classification、embeddings、基于文本的 QA | Encoder-only | BERT, DeBERTa, ModernBERT |
| Text generation、chat、code、reasoning | Decoder-only | GPT, Llama, Claude, Qwen |
| Structured input → structured output（translation、summarization） | Encoder-decoder | T5, BART, Whisper |

Decoder- تنها در وظایف زبان برنده می شود، زیرا آن را آسان ترین است干净地 مقیاس، و همچنین در عین حال پردازش درک و تولید.

## تحویلش بده
见 `outputs/skill-transformer-block-reviewer.md`◊ این مهارت به اساس بررسی تعویض متفق شده سال 2026 یک پیاده سازی بلاک ترانسفورماتور جدید، و نشان دادن بخش از دست دادن آن (پیش از استاندارد، RoPE، RMSNorm، GQA، FFN)

## تمرین
1. **Easy.**统计你的编码_block 在 `d_model=512, n_heads=8, ffn_expansion=4, swiglu=True`时的参数──通过实现该区块并使用 `sum(p.numel() for p in block.parameters())`验证:
2. **Medium.**از پس از نورم 切换到前 نورم 初始化两者,并在随机输入 上测量堆叠 12层后的激活 نورم 应会爆炸; قبل از نورم 应保持有界――
3. **Hard.**در کار کپي کردن اسباب بازي (((复制反转后的 `x`) روی پیاده سازی یک کدگر-دکودر چهار لایه٬ آموزش 100 مرحله٬ گزارش از دست دادن٬ تبدیل به RMSNorm + SwiGLU + RoPEloss آیا کاهش یافته است؟

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Block | “一个 transformer layer” | norm + attention + norm + FFN 的 stack，并包在 residual connections 中。 |
| Residual | “Skip connection” | `x + f(x)` output；让 gradients 能够流过 deep stacks。 |
| Pre-norm | “先 normalize，不是之后” | 现代形式：`x + sublayer(LN(x))`。无需 warmup 技巧也能训练得更深。 |
| RMSNorm | “没有 mean 的 LayerNorm” | 除以 RMS；少一个 op，经验稳定性相同。 |
| SwiGLU | “大家都切换过去的 FFN” | `Swish(W1 x) ⊙ W3 x → W2`。在 LM ppl 上优于 ReLU/GELU。 |
| Cross-attention | “decoder 如何看到 encoder” | Q 来自 decoder、K/V 来自 encoder outputs 的 MHA。 |
| FFN expansion | “中间 MLP 有多宽” | hidden-size 与 d_model 的比率，通常为 4（LayerNorm）或 2.6（SwiGLU）。 |
| Bias-free | “去掉 +b 项” | 现代 stacks 在线性层中省略 biases；ppl 略有提升，model 更小。 |

## 延伸阅读
- [Vaswani et al. (2017). Attention Is All You Need](https://arxiv.org/abs/1706.03762) مشخصات بلاک اولیه
- [Xiong et al. (2020). On Layer Normalization in the Transformer Architecture](https://arxiv.org/abs/2002.04745)چرا قبل از نورم در سطح عمیق بهتر از بعد از نورم است؟
- [Zhang, Sennrich (2019). Root Mean Square Layer Normalization](https://arxiv.org/abs/1910.07467) RMSNorm
- [Shazeer (2020). GLU Variants Improve Transformer](https://arxiv.org/abs/2002.05202) SwiGLU 论文。
- [HuggingFace `modeling_llama.py`](https://github.com/huggingface/transformers/blob/main/src/transformers/models/llama/modeling_llama.py) بلاک کاینونیک 2026 فقط با کد کدری
