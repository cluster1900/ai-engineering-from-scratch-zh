# از零构建 ترانسفورماتور  Capstone 项目

> 十三节课――一个模型――不走捷径――

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 7 · 01 到 13。不要跳过。
**Time:** 约 120 分钟

## 问题

شما هر مقاله ای را خوانده اید. شما توجه را به دست آورده اید. چند سر را جدا کرده اید. کد بندی های موقعیت، کدگذاری و کدهای بلاک، BERT و GPT از دست دادن، MoE، KV کش. اکنون اجازه دهید آنها در یک کار واقعی همکاری کنند.

این سنگ پایه: در یک مدل سازی زبان سطح شخصیت  وظیفه 端 تا آخر آموزش یک ترانسفورماتور کوچک فقط برای کادر سازی ️ خواندن شیکسپیر ️ تولید شیکسپیر جدید ️ تولید می کند ️ کافی است، می توان در 10 دقیقه در لپ تاپ آموزش بالا را به پایان رساند ️ همچنین کافی است درست باشد، فقط به مجموعه داده های بزرگتر تبدیل و تمرین طولانی تری انجام دهید، می توانید یک LM واقعی را بدست آورید

این درسی از nanoGPT🏼 نیست اصلی  کارپاتی 2023  آموزش های نانوGPT هر دانش آموز حداقل یک بار یک بار یک برنامه مرجع را بنویسد٬ ما از شکل آن استفاده می کنیم و محتوای مورد بحث در این دوره را دوباره سازماندهی می کنیم٬

## 概念

![Transformer-from-scratch block diagram](../assets/capstone.svg)

架构标注如下:

```
input tokens (B, N)
   │
   ▼
token embedding + positional embedding  ◀── Lesson 04 (RoPE option)
   │
   ▼
┌──── block × L ────────────────────┐
│  RMSNorm                          │  ◀── Lesson 05
│  MultiHeadAttention (causal)      │  ◀── Lesson 03 + 07 (causal mask)
│  residual                         │
│  RMSNorm                          │
│  SwiGLU FFN                       │  ◀── Lesson 05
│  residual                         │
└────────────────────────────────── ┘
   │
   ▼
final RMSNorm
   │
   ▼
lm_head (tied to token embedding)
   │
   ▼
logits (B, N, V)
   │
   ▼
shift-by-one cross-entropy            ◀── Lesson 07
```

### ما چه معامله ای داریم

- `GPTConfig` 统一配置 تمام پارامترهای هیپرامیترهای محلی
- `MultiHeadAttention` علت ٬ دسته بندی شده،并带有可选的闪光风格路径 `scaled_dot_product_attention`)
- `SwiGLUFFN` 现代 FFN。
- `Block` پیش از استاندارد، با بقای 包裹注意 + FFN。
- `GPT` گنجانده شدنها٬ بلوک های جمع شده٬ سر LM٬ تولید
- استفاده از لوله آموزش AdamW、cosine LR、 gradent clipping
- شکسپير در كتابش نشان دهنده سطحي

### ما چه چیزی رو نمی دهیم

- RoPE  درس 04 已从概念上实现──这里为了简单使用学到的位置嵌入式──练习会要求你换成 RoPE──
-  هر مرحله نسل به طور کامل به عنوان پیش فرض بالا دوباره توجه را محاسبه کنید.
- توجه فلاش  PyTorch 2.0+ 会在输入匹配时自动发送;我们使用 `F.scaled_dot_product_attention`
- MoE  هر بلوک استفاده از یک FFN٬ شما در درس 11 دیده اید MoE٬

### 目标指标

در لپ تاپ مک M2 بالا، یک GPT چهار لایه 4 سر d_model=128 در`tinyshakespeare.txt`上训练2000 مرحله:

- خسارت تمرین در حدود 6 دقیقه از حدود 4.2 تا 1.5
- 采样输出 به نظر می رسد با شکل شیکسپیئر:古风词汇、换行,以及像 ROMEO:
- ضایعات و ضایعات در این حجم/بودج


```figure
n5-block-stack
```

## ساختش

本课使用 PyTorch──安装 `torch`(تعمیرات مرکزي کار همکار)`code/main.py`❖ 脚本会处理:

- اگر گمشدن ها`tinyshakespeare.txt`(یا خواندن本地副本)
- توکنيزر کار بايت سطح
- 90/10 از قطب/مربع تقسیم شده
- در حلقات آموزش bf16 autocast در سخت افزار پشتیبانی شده استفاده کنید.
- 訓練 تکمیل بعد از نمونه گیری

### مرحله 1: داده ها

```python
text = open("tinyshakespeare.txt").read()
chars = sorted(set(text))
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for c, i in stoi.items()}
encode = lambda s: [stoi[c] for c in s]
decode = lambda xs: "".join(itos[x] for x in xs)
```

65 个唯一字符──极小的词汇──适合4byte vocab_size──没有BPE,也没有代码器 麻烦──

### مرحله 2: مدل

参见 `code/main.py`◊ این بلوک است درس 05  استاندارد نوشتن  پیش از استاندارد ◊ RMSNorm ◊ SwiGLU ◊ علت MHA ◊ 4/4/128 تعداد پارامتر: حدود 800K ◊

### مرحله 3: حلقه آموزش

随机取一批长度为 256 个的标记窗口――前面――转变-by-one-cross-entropy―― عقب――AdamW step――Log――重复――

```python
for step in range(max_steps):
    x, y = get_batch("train")
    logits = model(x)
    loss = F.cross_entropy(logits.view(-1, vocab_size), y.view(-1))
    loss.backward()
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    opt.step()
    opt.zero_grad()
```

### مرحله 4: نمونه

给定一个提示,反复前进, از top-p logits 中 نمونه,پاینده,然后继续──500 توکن 后停止──

### 步骤 5: خروجی را بخوانید

دو هزار مرحله بعد

```
ROMEO:
Away and mild will not thy friend, that thou shalt wit:
The chief that well shame and hath been his friends,
...
```

این شکسپیر نیست اما شکل شکسپیر دارد برای حدود 800K پارامتر و لپ تاپ بالا 6 دقیقه تمرین، این موفقیت مشخصه

## استفاده کن

این سنگ پایه یک معماری مرجع است. برای گسترش آن به یک چیز واقعی، سه جهت دارد:

1. **更换 tokenizer。**استفاده از BPE`tiktoken.get_encoding("cl100k_base")`)― اندازه تلفنی از 65 تا حدود 50،000 می رود.
2. **在更大的 corpus 上训练。**استفاده کنید`OpenWebText`یا`fineweb-edu`(HuggingFace) ―― در单张 A100 上用10B توکن 训练一个125M-پارام GPT 大约需要24小时――
3. **添加 RoPE + KV cache + Flash Attention。**تمرینات زیر به شما کمک می کند تا هر یک از آنها را به پایان برسید.

در نهایت یک GPT 125M-پارامتر را دریافت می کنم، می توان جریان تولید کرد. این مدل مرزی نیست. اما همان مسیر کد                                                                                                                                                                                                                                               

## تحویلش بده

参见 `outputs/skill-transformer-review.md`◊ این مهارت به منظور بررسی یک تحولگر از ابتدا به اجرا در مورد درست بودن بخش 13

## تمرین

1. **Easy.**运行 `code/main.py`❖ تایید مدل آموزش شما آخرین مرحله اعتبارسنجی از دست دادن ≠ 2.0 ❖`max_steps`از 2000 تا 5000 دلار کاهش ارزش بهبود پیدا می کند یا خیر؟
2. **Medium.**استفاده از RoPE  جایگزین یادگیری موقعیت های داخلی ٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬`MultiHeadAttention`内部对 Q 和 K 应用旋转──训练并验证 值损失 至少同样低──
3. **Medium.**در حلقه نمونه گیری KV cache را اجرا کنید. در حالت دارای cache و بدون cache 500 توکن تولید کنید.
4. **Hard.**给 مدل 添加第二头,用来预测下一个多个代币(MTP  Multi-Token Prediction from DeepSeek-V3);;联合训练;; آیا این کمک می کند؟
5. **Hard.**با استفاده از 4 متخصص MoE  جایگزین هر بلوک در میان واحد FFN── روتر + top-2 روٹنگ── در شرایط تطابق پارامترهای فعال، مشاهده کنید که چگونه ضایعات وال تغییر می کند──

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|-----------------|-----------------------|
| nanoGPT | “Karpathy 的 tutorial repo” | 最小化的 decoder-only transformer training code，约 300 LOC；canonical reference。 |
| tinyshakespeare | “标准 toy corpus” | 约 1.1 MB 文本；自 2015 年以来几乎每个 character-LM tutorial 都使用它。 |
| Tied embeddings | “共享 input/output matrix” | LM head weight = token embedding matrix 的转置；节省 parameters，并提升质量。 |
| bf16 autocast | “Training precision trick” | 用 bf16 运行 forward/back，在 fp32 中保留 optimizer state；自 2021 年以来成为标准做法。 |
| Gradient clipping | “阻止 spikes” | 将 global grad norm 限制在 1.0；防止 training blowups。 |
| Cosine LR schedule | “2020+ 默认选择” | LR 先线性上升（warmup），然后按 cosine 形状衰减到峰值的 10%。 |
| MFU | “Model FLOP Utilization” | 实际达到的 FLOPs / 理论峰值；2026 年 40% dense、30% MoE 已经很强。 |
| Val loss | “Held-out loss” | 在 model 从未见过的数据上计算 Cross-Entropy；overfit detector。 |

## 延伸阅读

- [The Annotated Transformer (Harvard NLP)](https://nlp.seas.harvard.edu/annotated-transformer/) 经典的 تشریح شده اجرا
