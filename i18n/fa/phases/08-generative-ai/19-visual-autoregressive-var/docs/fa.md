# مدل سازی خودکار بازخورد بصری (VAR): پیش بینی مقیاس بعدی

> انتشار مدل در زمان 代采样 (代采样) 去噪步骤)  VAR در مقیاس 代采样، یعنی ابتدا پیش بینی یک 1x1 توکن، دوباره پیش بینی 2x2، سپس 4x4, تا تا نهایی رزوشن، هر اندازه با اندازه گیری قبلی را مشروط است. در مقاله سال 2024 نشان می دهد که VAR در تولید تصاویر مطابق با قوانین مقیاس بندی سبک GPT است، و در همان بودجه محاسبه شکست خورده DiT.本课会 ساخت مکانیزم هسته ای خود.

**Type:** Build
**Languages:** Python (with PyTorch)
**Prerequisites:** Phase 7 Lesson 03 (Multi-Head Attention), Phase 8 Lesson 06 (DDPM)
**Time:** ~90 minutes

## 问题

Autoregressive 生成之所以主导语言建模,是因为它能预测地扩展:更多计算、更多参数、更低困惑、更好的输出──2024 سال پیش,图像生成主要有两类 AR 尝试:PixelRNN/PixelCNN(逐像素) و DALL-E 1 / Parti / MuseGAN(在VQ-VAE رموز 上逐代币) ⋅

هر دو در ایجاد ترتیب مشکل دارند. تصاویر و توکن ها در شبکه 2D مرتب شده اند، اما مدل های AR باید با استفاده از ترتیب 1D راستر به آنها دسترسی داشته باشند.

VAR 通过改变生成对象来解决生成顺序问题──VAR نه در فضا به طور جداگانه پیش بینی图像图像图像, بلکه با افزایش مداوم در رزوشن پیش بینی整张图像──步骤 1: پیش بینی یک 1x1 Token(整体图像摘要)──步骤 2: پیش بینی یک 2x2 Token 网格(更粗的特征)──步骤 3: پیش بینی یک 4x4 网格──步骤 K: پیش بینی نهایی (H/8) x(W/8) 网格──

هر اندازه ای توجه به تمام اندازه های قبلی را می کند (در 尺度序列上因果), و در اندازه خود در هم می رود.

## 概念

### VQ-VAE Tokenizer چند مقیاس

VAR  نیاز به یک **multi-scale discrete Tokenizer**✿ برای تصویر$x$، این یک سری از تراشه های تراشه ای را تولید می کند که به تدریج در آن وضوح افزایش می یابد:

```
x -> encoder -> latent f
f -> tokenize at 1x1: token grid z_1 of shape (1, 1)
f -> tokenize at 2x2: token grid z_2 of shape (2, 2)
...
f -> tokenize at (H/p)x(W/p): token grid z_K of shape (H/p, W/p)
```

هر یک$z_k$استفاده از همان کد بوک (معمولا 4096-16384) ٬ توکنیزاسیون در هر مقیاس نه مستقل از یکدیگر است بلکه برای ایجاد باقیمانده در هر مقیاس آموزش دیده است.$f$:

```math
f \approx \mathop{\mathrm{upsample}}(\mathop{\mathrm{embed}}(z_1), \text{target\_size}) + \cdots + \mathop{\mathrm{upsample}}(\mathop{\mathrm{embed}}(z_K), \text{target\_size})
```

این یک**residual VQ**变体――尺度 $k$捕获尺度 $1 \ldots k-1$遗漏的内容──decoder 接收所有尺度嵌入的和并生成图像──

VQ Tokenizer چند مقیاس فقط یک بار آموزش می دهد، مانند VQGAN، سپس تمام تولیدات از طریق خود را به کار می برند.

### پیش بینی در مقیاس بعدی

生成模型 یک ترانسفورماتور است، همه نمره های قبلی را می بیند و نمره بعدی را پیش بینی می کند.

ساختار تسلسل ورودی:
```
[START, z_1 tokens, z_2 tokens, z_3 tokens, ..., z_K tokens]
```

موقعیت ادغام هم زمان کدگذاری مقیاس شاخص و مکان فضایی در مقیاس. توجه در مقیاس ترتیب به علت است، در مقیاس داخلی به بلوک  انجام: مقیاس$k$موقعیت$(i, j)$توجه به اندازه$1 \ldots k$همه نمره ها، از جمله اندازه$k$هر موقعیت در یک مقیاس بدون ترتیب و هیچ علت در مقیاس داخلی وجود ندارد، بنابراین همه موقعیت در یک مقیاس یک پیش بینی می شود.

訓練 خسارت: در هر اندازه $k$, تا تمام نمرات قبل از اندازه گیری نمرات پیش بینی$z_k$△ برای کد های VQ جدا شده استفاده از از دست دادن آنترپی کراس △ ساختار مشابه با GPT، فقط در اینجا  دنباله  به دنباله ساختاری مقیاس تبدیل شده است △

### 生成

推理时:
```
generate z_1 = sample from p(z_1)                    # 1 token
generate z_2 = sample from p(z_2 | z_1)              # 4 tokens in parallel
generate z_3 = sample from p(z_3 | z_1, z_2)         # 16 tokens in parallel
...
decode: f = sum of embed-and-upsample scales 1..K
image = VAE_decoder(f)
```

وقتی$K = 10$个尺时,生成需要10次 变压器前传. 个尺时,生成需要10次 变压器前传. 个尺时,生成整个尺度,而不是在尺度内逐个代币自归. 对于 256x256 图像,这大约是10次通过,而DiT是28-50次.

### چرا Next-Scale برنده شدن از Next-Token

سه تا مزیت ساختاری:
1. **从粗到细符合自然图像统计规律。**قوانین مربوط به اندازه نمایش داده شده از طریق هوش و تصویر: ساختار با فرکانس پایین ثابت و قابل پیش بینی؛ جزئیات با فرکانس پایین تحت شرایط است.
2. **尺度内并行生成。**برخلاف GPT 风格 Token AR,VAR یک مرحله تولید یک اندازه از Token ⋅ موثر تولید طول است به اندازه های متعدد، نه اندازه های خطی ⋅
3. **没有生成顺序偏置。**نمره k از نمره k می تواند کل اندازه k-1 را ببیند؛ هیچ تعویض سمت چپ یا بالا وجود ندارد، نمی تواند به انجام تعهدات قبل از اینکه نمره اولیه در طول زمان زیر استفاده شود، مجبور شود.

### قانون مقیاس بندی

تیان و همکارانش  ثابت کردن VAR در ImageNet FID  پیروی از قانون قدرت در حال مقیاس منحنی، درست مانند GPT یک طرح. 参数 یا محاسبه مقدار دو برابر، می تواند به طور قابل اعتماد اجازه دهد تا خطا کاهش نصف.  این اولین مانند زبان مدل به طور واضح نشان می دهد که چنین رفتار مقیاس تصویر تولید مدل. نتیجه VAR مقیاس  پیش بینی می تواند توسط مقدار محاسبه پیش بینی، نه به هر ساختار وابسته به تجربه حدس زدن.

### ارتباط با انتشار

VAR و Diffusion با یک داستان فشرده سازی داده مشترک: هر دو مسئله تولید را به مجموعه ای از مشکلات ساده تر تقسیم می کنند.

- پخش: تدریجی اضافه کردن صدا، یادگیری حذف مرحله
- VAR: تدریجی افزایش در رزولوشن, یادگیری پیش بینی بعدی مقیاس.

آنها در خطوط مختلف از یک مشکل مشابه هستند. هر دو از آنها توزیع شرایط قابل پردازش ایجاد می کنند. در تجربه، VAR 推理更快(pass 更少,尺度内全并行), و در کلاس-مشروط ImageNet 上匹配或胜过 DiT.


```figure
gx-var-next-scale
```

## ساختش

در`code/main.py`وسط، شما خواهید:
1. در ترکیب تصویر DATA(2D حلقه های گاوسی) بر روی ساخت یک کوچک **multi-scale VQ Tokenizer**
2. آموزش یک**VAR-style Transformer**تاکن پیش بینی مقیاس بعدی
3. 通过调用变压器 4 次(4 个尺度)并解码来采样。
4. 验证 مطابق مقیاس ترتیب آموزش می دهد تولید در مقیاس و در مقیاس اجرا شود.

این یک پیاده سازی اسباب بازی است. تمرکز این است که ببینید اندازه ساختاری.

## تحویلش بده

本课会生成 `outputs/skill-var-tokenizer-designer.md`، این یک مهارت برای طراحی Tokenizer چند مقیاس است: اندازه اندازه, اندازه تناسب, اندازه کد بوک, اشتراک گذاری باقی مانده, معماری decoder

## تمرین

1. **尺度数量消融。**استفاده از 4٬6٬8٬10 个尺度训练 VAR٬ اندازه گیری مجدد تعمیرات با Autoregressive pass تعداد رابطه٬ بیشتر尺度 = 更细残留 = 更好质量,但通过更多٬

2. **Codebook size。**訓練 کد بوک اندازه 为 512、4096、16384  Tokenizer ٬ بزرگتر کد بوک ٬ بهتر بازسازی را به همراه می آورد، اما پیش بینی بیشتر دشوار است٬٬ پیدا کردن نقطه ای٬٬

3. **尺度内并行检查。**به آموزش خوب VAR، اندازه گیری آشکار الگوی توجه.

4. **VAR vs DiT scaling。**برای یک وظیفه مشابه با شرایط کلاس ImageNet، در برنامه ریزی با بودجه متناسب VAR و DiT (مثلا 33M、130M、458M) ٬ نقاشی FID در مقابل محاسبه٬ VAR باید در هر اندازه پیشروی DiT باشد، در مقیاس کوچک تکرار نتایج مقالات٬

5. **Text conditioning。**扩展 VAR,让它通过 adaLN 接收文本嵌入(CLIP جمع آوری شده) به عنوان ورودی اضافی شرایط سازی.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| VAR | "Visual AutoRegressive" | 通过在 VQ Token 网格金字塔上进行 next-scale prediction 来生成图像 |
| Next-scale prediction | "Predict coarser, then finer" | 模型以不断增加的分辨率尺度预测 Token，并以所有之前尺度为条件 |
| Multi-scale VQ tokenizer | "Residual VQ" | 生成 K 个分辨率递增 Token 网格的 VQ-VAE，decoder 会对所有尺度求和 |
| Scale k | "Pyramid level k" | K 个分辨率层级之一，从 k=1 的 1x1 到 k=K 的 (H/p)x(W/p) |
| Parallel-within-scale | "One forward per scale" | 尺度 k 的所有 Token 在一次 Transformer pass 中预测，而不是自回归预测 |
| Causal-across-scales | "Scale-ordered attention" | 尺度 $k$ 的 Token 可以 Attention 到尺度 $1 \ldots k$ 的全部内容，但不能 Attention 到尺度 $k+1 \ldots K$ |
| Residual VQ | "Additive tokenization" | 每个尺度的 Token 编码较低尺度留下的 residual；decoder 对所有尺度 Embedding 求和 |
| VAR scaling law | "Image GPT scaling" | FID 随 compute 遵循可预测的 power law，类似语言模型的 perplexity |
| HART | "Hybrid VAR + text" | Text-conditional VAR 变体，将 MaskGIT-style iterative decoding 与 VAR 的尺度结构结合 |
| Scale position embedding | "(scale, row, col) triple" | Positional encoding 同时携带尺度索引和尺度内空间坐标 |

## 延伸阅读
- [Tian et al., 2024 — "Visual Autoregressive Modeling: Scalable Image Generation via Next-Scale Prediction"](https://arxiv.org/abs/2404.02905) VAR 论文,标准参考
- [Peebles and Xie, 2022 — "Scalable Diffusion Models with Transformers"](https://arxiv.org/abs/2212.09748) DiT، انتشار نسبت به خط پایه
- [Esser et al., 2021 — "Taming Transformers for High-Resolution Image Synthesis"](https://arxiv.org/abs/2012.09841) VQGAN,VAR's Tokenizer در مقیاس های متعدد
- [van den Oord et al., 2017 — "Neural Discrete Representation Learning"](https://arxiv.org/abs/1711.00937) VQ-VAE، پایه ی توکن سازی تصاویر
- [Tang et al., 2024 — "HART: Efficient Visual Generation with Hybrid Autoregressive Transformer"](https://arxiv.org/abs/2410.10812) VAR متن شرط بندی
