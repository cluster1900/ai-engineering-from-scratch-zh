# مدل های باز: 架构讲解

> شما در کلاس چهارم از صفر ساخت یک مدل GPT-2 کوچک. در سال 2026 پیشروی مدل های باز  تعلق به یک خانواده است، فقط دارای پنج تا تغییرات خاص. با استفاده از RMSNorm 取代 LayerNorm. با استفاده از SwiGLU 取代 GELU. با استفاده از RoPE 取代 آموخته شده موقعیت. با استفاده از GQA یا MLA 取代 کامل MHA. با استفاده از مخلوط کارشناسان. شما در حال حاضر در حال حاضر 95 درصد از آنها را در ریاضیات است.

**Type:** Learn
**Languages:** Python (stdlib), Rust
**Prerequisites:** Phase 10, Lessons 04, 05, 12 (Pre-training, Scaling, Inference)
**Time:** ~45 minutes

## هدف یادگیری
- 阅读 Llama 3、Mistral、Mixtral、Gemma 2、Qwen 2.5 和 DeepSeek-V3 的配置.
- توضیح هر مدل نسبت به GPT-2 تغییرات ساختاری کوچک انجام شده، و از اصل اصلی توضیح دلیل
-  فقط بر اساس تنظیم  محاسبه هر مدل باز                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    
- در زمان مشخصی تاخیر٬ حافظه و قابلیت  محدود، برای هدف قرار دادن انتخاب مناسب مدل باز

## 问题
در کلاس چهارم، شما 350 صف نمپی نوشتید، یک مدل شکل GPT-2 دریافت کردید. لاما 3 405B دارای یک گزارش فنی 200 صفحه است. حسی شما ممکن است آنها را گونه های مختلف تصور کند. در واقع این 200 صفحه توصیف یک جسم یکسان نیست. فقط پنج تا شش حرکت دارد که به طور مشخص تغییر می کند.

این درس یک تفاوت است. برای هر مدل باز اصلی خانواده، ما دقیقاً آن را نسبت به GPT-2 لیست خواهیم کرد.

 منافع واقعی این است که: وقتی Meta  Llama 5 را منتشر می کند یا DeepSeek  V4 را منتشر می کند، شما نیازی به مدل های ذهنی جدید ندارید.  شما به config نگاه می کنید، ببینید که چه تعداد از دانش آموزان در حال حرکت هستند و سپس می دانید که تاثیرات پایین چیست.

## 概念
### هسته ی تغییر ناپذیر

تمام مدل های باز باز باز را به اشتراک گذاشته ایم:

- نماد ادغام ماتریکس ((سائز صوتی x پوشیده_dim)
- N 个 decoder blocks 的堆叠:نورم٬خود توجه٬بقايا٬نورم٬MLP٬بقايا٬
- آخرین استاندارد 和投影到 vocab_size 的 خطی سر (معمولا با ضمیمه های با وزن بسته)
- ماسک علتي، زيرين علامت از دست دادن کراس انترپي

این شکلیه. بقیه ی اونا رو میره.

### شش دکمه واقعاً موثر

در تمام مدل های پیش روانه باز سال های 2024-2026، شش طرح طراحی تکرار شده است:

1. **Normalization.**LayerNorm -> RMSNorm
2. **Positional encoding.**مطمئناً آموخته شده -> RoPE(加上变体:YaRN、NTK)
3. **Activation.**GELU -> SwiGLU( یا GeGLU)
4. **Attention head sharing.**MHA -> GQA -> MQA -> MLA。
5. **Dense vs sparse MLP.**کثافت -> مخلوط کارشناسان
6. **Pre-norm placement.**保持 پیش از نورم.

其他一切(تاریخ نرخ یادگیری٬گوهی داده٬حجم دسته٬مدت زمینه) متعلق به پیکربندی آموزش است، نه به ساختارها٬٬

### دکمه 1: RMSNorm

LayerNorm 会减减平均值、除以 std、缩放并平移──RMSNorm فقط حفظ缩放:

```math
\mathop{\mathrm{RMSNorm}}(x) = \frac{x}{\sqrt{\mathop{\mathrm{mean}}(x^2) + \epsilon}} \cdot \gamma
```

没有均值消除──没有偏见──每个代币少一次 matmul──Zhang and Sennrich (2019) 认为它在机器翻译上可以匹配LayerNorm,同时快 10%──所有现代开放模型都使用它──

代价:没有──收益:小幅吞吐量 提升,代码更简单──

### دکمه دوم: RoPE

گنجانده شدن موقعیت های آموخته شده در GPT-2 یک 1024 槽位的查找表―― کنتکس 1025 就超出表的末端――模型不能外推到训练长度之外――

در سال 2021، هر Q و K ویکتور به صورت متناسب با ابعاد چرخش به جای قرار خواهد گرفت. در این حالت هیچ چیزی برای یادگیری وجود ندارد و به اندازه کافی مصرف نمی شود. با استفاده از تکنیک مقیاس بندی، یک مدل در 8K می تواند به طور خلاصه به 128K حرکت کند و به طور متوسط دقت را از دست بدهد.

```
q_rotated = rotate(q, angle(pos))
k_rotated = rotate(k, angle(pos))
score = q_rotated . k_rotated
```

هر یک از لاما٬ میسترال٬ کوئین٬ دبیک و جیمما٬ استفاده می کنند RoPE٬ Gemma 2 استفاده می کنند

### دکمه سوم: SwiGLU

MLP GPT-2`x -> gelu(xW1 + b1) -> (...)W2 + b2`✿SwiGLU(Shazeer 2020) با فعال کردن محصول بسته شده 替换:

```math
\mathop{\mathrm{SwiGLU}}(x) = (xW_1) \cdot \mathop{\mathrm{sigmoid}}(xW_1) \cdot xV
```

两个并行投影,而不是一个, توسط سوئیس فعال کردن 进行门.实证上,它在每参数困难上更强. 拉马2 采用它,随后大家都跟进.`ff_dim = 4 * hidden`,SwiGLU استفاده کنید`ff_dim = (2/3) * 4 * hidden = 8/3 * hidden`

### گره چهارم: اشتراک گذاری توجه

GPT-2 استفاده **Multi-Head Attention (MHA)**هر سر يه پروژکتور Q ٬K ٬V خودش رو داره

**Multi-Query Attention (MQA, Shazeer 2019)**در میان تمام سرها  اشتراک گذاری یک K و یک V ٬ KV cache 按 num_heads 缩小, در مدل معمولی این 12x تا 32x ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ 

**Grouped-Query Attention (GQA, Ainslie et al. 2023)**راه حل وسط:$G$组 Q heads 共享一个K 和一个V──Llama 3 8B 使用 GQA,包含 32 个Q heads 和 8 个KV heads($G=8$، پس نسبت به MHA کامل ، KV cache  کوچک شده 4x

**Multi-Head Latent Attention (MLA, DeepSeek 2024)**K و V را به کم درجه مشترک در حالت پنهان فشرده کنید، دوباره به سر فشار دهید 投影回去── آن را به طور بیشتر کاهش می دهد KV حافظه، در حالی که توانایی بیان هر سر را حفظ می کند──DeepSeek-V2 و V3 بستگی به آن دارد تا عملکرد طولانی مدت را تحقق دهد──

| Scheme | KV Heads | KV Cache | Accuracy |
|--------|----------|----------|----------|
| MHA    | num_heads | full | 最好 |
| GQA    | num_groups (G < num_heads) | num_heads / G 缩减 | 接近 MHA |
| MQA    | 1 | num_heads 缩减 | 小幅损失 |
| MLA    | latent, per-head decompression | 小于 MQA | 接近 MHA |

برای هر مدل بیش از 13B، GQA یا MLA در واقع ضروری هستند.

### گره 5: مخلوط کردن کارشناسان

MLP کثیف برای هر توکن  فعال کردن تمام عناصر。 MoE MLP در هر بلوک دارای K 个 کارشناسان و همچنین یک روتر است، برای هر توکن  انتخاب برتر k کارشناسان (معمولا بهترین دو) ✿ تنها وزن این کارشناسان در مورد این توکن  اجرا عبور جلو✿

```
router_logits = xW_r
indices, weights = top_k(router_logits, k=2)
output = sum_i weights[i] * expert[indices[i]](x)
```

جذابیت این است که: شما می توانید 64 ٪ از هر یک از 7B بزرگ است، بنابراین کل参数 بسیار زیاد است، اما هر توکن فقط 2 از آن ها را اجرا می کند، بنابراین هر توکن محاسبه می کند که 7B را متناسب کند.

```mermaid
graph LR
    I["Token hidden state"] --> R["Router\n(linear -> softmax)"]
    R --> T["Top-k selection"]
    T --> E1["Expert 1\n(MLP)"]
    T --> E2["Expert 2\n(MLP)"]
    T --> EN["Expert 64\n(MLP, unused)"]
    E1 --> S["Weighted sum"]
    E2 --> S
    S --> O["Output"]

    style EN fill:#eeeeee,stroke:#999,color:#999
    style E1 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style E2 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style R fill:#1a1a2e,stroke:#e94560,color:#fff
```

优点: همان محاسبات 更多参数 更多强容量 缺点: حافظه متخصص  هنوز هم باید در جایی قرار گیرد  بنابراین خدمت 需要比密等价模型更多的VRAM)  路由器的负载均衡 很难,而且在调整期间 调整路由器 本身就是一个研究领域

### دکمه 6: قبل از نورم باقی می ماند

ابتدا ترانسفورمر در هر زیرپوشه  پس از استفاده از استاندارد لایه ٬ از GPT-2 تا کنون، هر مدل باز آن را در هر زیرپوشه قرار داده است.

### تفاوت مدل به مدل

در زیر این جدول تمام مطالب را مشخص می کند.

| Model | Year | Total Params | Active Params | Norm | Activation | Position | Attention | MoE | Context |
|-------|------|-------------|---------------|------|-----------|----------|-----------|-----|---------|
| GPT-2 Small | 2019 | 124M | 124M | LayerNorm | GELU | Learned | MHA (12 heads) | no | 1k |
| Llama 3 8B | 2024 | 8B | 8B | RMSNorm | SwiGLU | RoPE | GQA (32/8) | no | 128k |
| Llama 3 70B | 2024 | 70B | 70B | RMSNorm | SwiGLU | RoPE | GQA (64/8) | no | 128k |
| Llama 3 405B | 2024 | 405B | 405B | RMSNorm | SwiGLU | RoPE | GQA (128/16) | no | 128k |
| Mistral 7B | 2023 | 7.2B | 7.2B | RMSNorm | SwiGLU | RoPE | GQA | no | 32k |
| Mixtral 8x7B | 2023 | 47B | 13B | RMSNorm | SwiGLU | RoPE | GQA | yes (8 experts, top-2) | 32k |
| Gemma 2 9B | 2024 | 9B | 9B | RMSNorm (pre+post) | GeGLU | RoPE + sliding | GQA | no | 8k |
| Qwen 2.5 72B | 2024 | 72B | 72B | RMSNorm | SwiGLU | RoPE (YaRN) | GQA (64/8) | no | 128k |
| DeepSeek V2 236B | 2024 | 236B | 21B | RMSNorm | SwiGLU | RoPE | MLA | yes (160 experts, top-6) | 128k |
| DeepSeek V3 | 2024 | 671B | 37B | RMSNorm | SwiGLU | RoPE | MLA | yes (256 experts, top-8) | 128k |
| Spark-X2.5 4B | 2026 | 4.1B | 4.1B | RMSNorm | GeGLU | RoPE + sliding (3:1) | GQA (16/4)，门控输出 | 否 | 1M |

扫描这些列──RMSNorm 是通用──SwiGLU 或其GeGLU 近亲是通用──RoPE 是通用──7B 以上 GQA 是通用,除非被 MLA 替代──MoE 是最高端模型的差异点──

### خواندن یک config.json

تنظیم Llama 3 8B:

```
{
  "hidden_size": 4096,
  "intermediate_size": 14336,
  "num_hidden_layers": 32,
  "num_attention_heads": 32,
  "num_key_value_heads": 8,
  "max_position_embeddings": 131072,
  "rope_theta": 500000.0,
  "rms_norm_eps": 1e-5,
  "vocab_size": 128256
}
```

هر بخش به خاطر چيزي که قبلاً به دست آورده بودي
در این ترتیب جدید، برخی از بخش های تغییر شکل محاسبه را اضافه کرده اند، بنابراین ماشین حساب در زمان وجود این بخش ها آنها را می خواند:

- `head_dim`وقتی که اینقدر نیست`hidden_size / num_attention_heads`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`head_dim`برای 256، بنابراین پروژکتور Q آن 3584 x 4096 است نه فوادون.
- `tie_word_embeddings`:LM head 是否复用嵌入矩阵──Llama 3 8B 不共享两者,因此如果只计算一次嵌入,就会漏掉525M参数──
- `layer_types`و`sliding_window`چه لایه هایی به متن کامل می پردازند، چه لایه هایی فقط به آخرین توکن های W می پردازند.

- `hidden_size`: ابعاد ادغام
- `intermediate_size`: MLP پوشیده اندازه ((3.5x پوشیده -- SwiGLU 数学)
- `num_hidden_layers`: عمق سنگ
- `num_attention_heads`: سرای ق
- `num_key_value_heads`: سرای KV ((GQA) 』
- `max_position_embeddings`: طول زمینه آموزش
- `rope_theta`: فرکانس پایه RoPE。 میتا آن را از مقیاس 10k به 500k، برای استخراج در زمینه طولانی استفاده می کند。
- `rms_norm_eps`: ثبات عددی
- `vocab_size`: توکن ها

فقط با این، می توانید کل مقدار参数٬ KV کش و حافظه فعال کردن اوج را محاسبه کنید٬`code/main.py`

### بودجه حافظه فعال سازی

در پس از چند میلیارد عنصر، فعال سازی ها می توانند حافظه آموزش را هدایت کنند.

```
activation_mem ~ batch_size * seq_len * hidden_size * num_layers * bytes_per_element
```

对于Llama 3 8B,在批 1、seq 8192、BF16、32 لایه、隐藏 4096 时: فقط فعال سازی ها 就约需要8GB(使用检查点),不使用则约40GB──这是闪点注意和环环注意 重要原因:它们重写注意计算,让激活 能够放下──

### بودجه KV Cache

对于最大背景下下的推断:

```
kv_cache = 2 * num_layers * num_kv_heads * head_dim * max_seq_len * bytes_per_element
```

Llama 3 8B در 128-K زمینه BF16٬ سر_dim = پنهان / num_heads = 128 时:
`2 * 32 * 8 * 128 * 131072 * 2 = 17.2 GB`هر دنباله

وزن 8B در BF16 16 GB است. KV حافظه ی 128K در یک سری از وزن ها نیز بزرگتر است. این باعث افزایش GQA、MLA و KV حافظه ی کمی می شود.

در بالا فرضیه هر یک از سطوح به دنباله کامل ذخیره می شود.

```
kv_cache = 2 * num_kv_heads * head_dim * bytes_per_element
           * (full_layers * max_seq_len + sliding_layers * min(W, max_seq_len))
```

Spark-X2.5 4B هر لایه ای که به تمام توجه توجه توجه دارد$W = 512$):36 لایه ها شامل 9 لایه کامل و 27 لایه حرکت پذیر هستند. در یک زمینه با علامت BF16، هر ردیف به طور کامل به 38.7 GB نیاز دارد.

### وقتی هر مدل برنده می شود

- **单张 80GB GPU，无 MoE**لاما 3 8B、میسترال 7B、جمه 2 9B٬ ساده است، ابزار گسترده٬
- **单节点（8x80GB），大 capacity**:Llama 3 70B、Qwen 2.5 72B― بالاترین ظرفیت باز
- **最大的 open capability，可接受 MoE 复杂度**: DeepSeek V3、Mixtral 8x22B── هر قابلیت فعال FLOP 最佳──
- **Long-context 需求**:Llama 3 ((برابر مقیاس RoPE  به 128k رسید)
- **Low-latency serving**:Gemma 2 9B(چندوی پرتاب 降低 حساب در زمینه طولانی)
- **较小内存预算下的长上下文**:Spark-X2.5 4B مانند مدل های هیبریدی پنجره های شیفت، تنها چهار تا از لایه ها  تحمل کامل زمینه 开销


```figure
rmsnorm-vs-layernorm
```

## ساختش
کد 本课的代码是一个计算器.给定任意 config.json,它将按组件划分参数,最大背景,下面的 KV缓存,SwiGLU MLP ratio,以及一个关于架构的简短判断,

```python
config = {
    "hidden_size": 4096, "intermediate_size": 14336,
    "num_hidden_layers": 32, "num_attention_heads": 32,
    "num_key_value_heads": 8, "vocab_size": 128256,
    "max_position_embeddings": 131072,
}
```

脚本会逐字段遍历架构,计算嵌入、注意(带 GQA کاهش, و پیکربندی 设置时使用显式 `head_dim`)、MLP(带 SwiGLU یا GeGLU گسترش)、طبق های لایه، و همچنین不与嵌入 共享权重时的 LM سر 参数。 سپس آن را به طور مشخص طول زمینه 层次计算 KV کش، خواهد بود کشش لایه های پنجره های شیفت در پنجره های خود را محدود,并打印 خلاصه。

对于密集型,总参数与公开参数完全一致:Llama 3 8B为 8,030,261,248,Gemma 2 9B为 9,241,705,984,Spark-X2.5 4B为 4,112,079,360。Qwen 2.5 72B 相差 819,200,这是练习1的内容──

实现见 `code/main.py`

## استفاده کن
运行计算器,使用脚本捆绑的 Llama 3 8B、Mistral 7B、Mixtral 8x7B 和 DeepSeek V3 پیکربندی ها。 مقایسه با تجزیه ی پارامترها。 توجه به مجموع پارامترهای مدل های MoE بسیار بیش از حد کثافت دارد، اما تعداد پارامترهای فعال 往往更小。 توجه به کیش KV DeepSeek V3 虽然总参数更多,却小于 کیش KV Llama 3 405B --这是 MLA 的效果──

 بعدی مقایسه Gemma 2 9B 和 Spark-X2.5 4B。 برای این دو مدل،脚本都会 پرینت نیاز واقعی KV کش، و همچنین فرض کنید که تمام لایه ها تمام توجه را به KV کش نیاز دارند。 Gemma 2 در زمینه 8k 按 1:1 交换 استفاده از دو طبقه، بنابراین میزان صرفه جویی زیاد نیست。 Spark-X2.5 در زمینه 1M 采用 3:1 比例和 512-توکن پنجره، بنابراین نیاز به کش کاهش می یابد تا چهار分之一。

سپس به هر مدل محلی که دارید وارد کنید، خلاصه را بخوانید و تصمیم بگیرید که آیا آن برای GPU شما مناسب است.

## تحویلش بده
本课会生成 `outputs/skill-open-model-picker.md` تعیین یک هدف تعین (GPU type,VRAM,text length,latency budget) و یک تصویر وظیفه (Chat,code,reasoning,long-context) ، آن یک مدل باز، یک طرح کوانتاسیون در کلاس 11 و یک دسته نتیجه گیری در کلاس 12 را پیشنهاد می کند و به طور واضح شش طرح را توضیح می دهد.

## تمرین
1. از HuggingFace 阅读 Qwen 2.5 72B پیکربندی. از صفر محاسبه مجموع参数.

2. DeepSeek V3 با استفاده از 256 متخصص، استفاده از 8 رویتینگ برتر، محاسبه فعال کارشناسان نسبت به کل کارشناسان، مقایسه با 8 از میان 2 از Mixtral 8x7B از کم است.

3. 计算 Llama 3 405B در زمینه 128k 下 با استفاده از FP8 و BF16 时的 KV کش٬ FP8 نصف مقدار BF16 است٬ در یک واحد 8xH100 节点上٬ 张 80GB = 总计 640GB,减重内存),

4. Gemma 2 交替使用全注意 和滑走窗-注意层──当一半层 使用 4096 - توکن滑走窗而不是全文文时,写出 KV缓存的数学公式──在 8k کل文脈下能节省多少内存?

5. در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حال حاضر، در حال حاضر، در حال حاضر، در حال حال حال حال حاضر، در حال حاضر، در حال حاضر، در حال حاضر، در حال حال حال حاضر، در حال حال حاضر، در حال حال حال حال حال حال حال حال حال حال حال حال حال حال، در حال حال حال حال، در حال حال حال، در حال حال حال حال حال حال، در حال حال حال

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| RMSNorm | “没有均值的 LayerNorm” | 只按 root mean square 进行 normalize，并使用 learned scale -- 更便宜且可与 LayerNorm 相比 |
| RoPE | “Rotary positions” | 将每个 Q 和 K Vector 按 2D pairs 旋转，角度取决于 position -- 结合 scaling 技巧可外推到训练长度之外 |
| SwiGLU | “新的 MLP activation” | 带 Swish 的 gated linear unit：`(xW1) * sigmoid(xW1) * xV` -- 是每个 2024+ open model 的标准配置 |
| GQA | “中间路线 attention” | Grouped-Query Attention：G 组 Q heads 共享一个 K 和一个 V head -- 在避免 MQA accuracy 损失的同时缩小 KV cache |
| MLA | “DeepSeek 的 attention” | Multi-Head Latent Attention：将 K/V 压缩到共享 low-rank latent，再按 head 解压 -- 大模型中最小的 KV cache |
| MoE | “Sparse experts” | Mixture of Experts：每个 block 有 N 个 MLPs，router 为每个 Token 选择 top-k -- 巨大的 total params，较小的 active params |
| Top-k routing | “每个 Token 选择 k 个 experts” | Router 为每个 expert 计算分数，并激活最高的 k 个 -- 典型 k 从 2（Mixtral）到 8（DeepSeek） |
| YaRN | “拉伸 RoPE” | Yet another RoPE extension -- 通过插值 rotary angles，在 inference 时将 context 从 8k 扩展到 128k+ |
| Sliding-window attention | “不要 attend to everything” | 每个 Token 只 attend 到最近 $W$ 个 Tokens -- 将 attention cost 限制为每 Token $O(W)$，用于 Gemma 2 和早期 Mistral |
| Active params | “每个 Token 实际运行的部分” | 对于 MoE models，指每个 Token 会经历 forward pass 的参数量（远小于 total params）-- 决定 per-token FLOPs |

## 延伸阅读
- [Dubey et al., 2024 -- "The Llama 3 Herd of Models"](https://arxiv.org/abs/2407.21783)-- چنده Llama 3 خانواده ساختار و آموزش
- [DeepSeek-AI, 2024 -- "DeepSeek-V3 Technical Report"](https://arxiv.org/abs/2412.19437)-- MLA 加 کمک کننده بدون ضرر توازن بار 加 671B MoE
- [Jiang et al., 2024 -- "Mixtral of Experts"](https://arxiv.org/abs/2401.04088)-- 经典 MoE مدل باز 论文
- [Su et al., 2021 -- "RoFormer: Enhanced Transformer with Rotary Position Embedding"](https://arxiv.org/abs/2104.09864)-- RoPE 论文
- [Shazeer, 2020 -- "GLU Variants Improve Transformer"](https://arxiv.org/abs/2002.05202)-- SwiGLU、GeGLU 及相关方法
- [Ainslie et al., 2023 -- "GQA: Training Generalized Multi-Query Transformer Models"](https://arxiv.org/abs/2305.13245)-- GQA 论文
- [Gemma 2 Team, 2024 -- "Gemma 2: Improving Open Language Models at a Practical Size"](https://arxiv.org/abs/2408.00118)-- هیبرید توجه کامل+زنده
- [Qwen Team, 2024 -- "Qwen 2.5 Technical Report"](https://arxiv.org/abs/2412.15115)-- توسعه زمینه ی ی آر این و دستورات آموزش در زمینه ی طولانی
