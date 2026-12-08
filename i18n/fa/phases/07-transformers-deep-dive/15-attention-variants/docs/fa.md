# توجه کنید 变体  پنجره ای، فرسایش، فرسایش

> توجه کامل یک دایره است. هر توکن می تواند هر توکن را ببیند. و حافظه برای آن هزینه می کند.

**Type:** Build
**Languages:** Python, Rust
**先修要求:**مرحله 7 · 02 (خود توجه) ، مرحله 7 · 03 (مختلف سر) ، مرحله 7 · 12 (KV Cache / Flash Attention)
**Time:** ~60 minutes

## 问题

توجه کامل در طول پروسه هزینه حافظه است$O(N^2)$، حساب هزینه هم هست$O(N^2)$❖ براي يک لاما با متن 128K 3 70B، يعني هر سطر 160 ميليارد توجه داره، دوباره به 80 سطر اضافه ميشه$O(N^2)$فعال کردن در حافظه، اما نمی تواند هزینه حسابداری را تغییر دهد.

سه نوع تغییر در تغییر توجه:

1. **Sliding window attention (SWA).**هر توکن فقط به توکن های همسایه در پنجره ثابت، به جای پیش فرض کامل، حضور دارد.$O(N \cdot W)$، از جمله$W$...در پنجره بزرگ... ...جمه 2/3...
2. **Sparse / block attention.**فقط انتخاب شده`(i, j)`برای این کار، تعویض شده است؛ باقیمانده ی موقعیت به طور ضروری به عنوان صفر وزن است.
3. **Differential attention.**استفاده از پروژه Q/K مستقل 计算两张 Attention map,再相减――消除将把权重泄漏到前几个代币的 注意沉──Microsoft's DIFF Transformer(2024)。

اینها می توانند به اشتراک بگذارند. یک مدل مرزی 2026 سال معمولا با استفاده از آنها ترکیب می شود: اکثر لایه ها SWA-1024 هستند، هر پنج لایه یک لایه جهانی کامل توجه است، تعداد کمی از سر های فرقی برای حل بازرسی وجود دارد.

## 概念

### توجه پنجره های پرتاب (SWA)

موقعیت$i$از هر سوال فقط منتظر باش$[i - W, i]$(SWA علت) یا $[i - W/2, i + W/2]$(دو طرفه) 中的位置──窗口外的标志 会在分数矩阵中得到 $-\infty$

```
full causal:           sliding window (W=4):
positions 0-7          positions 0-7, W=4
    0 1 2 3 4 5 6 7        0 1 2 3 4 5 6 7
0 | x                0 |  x
1 | x x              1 |  x x
2 | x x x            2 |  x x x
3 | x x x x          3 |  x x x x
4 | x x x x x        4 |    x x x x
5 | x x x x x x      5 |      x x x x
6 | x x x x x x x    6 |        x x x x
7 | x x x x x x x x  7 |          x x x x
```

برای$N = 8192$و$W = 1024$, نمره ماتریکس  توقع 1024 × 8192  غیر صفر  کاهش یافته 8 × 

**KV cache 会随 SWA 缩小。**هر طبقه فقط بايد به تازگي نگاه داشته باشه$W$个 Token of K 和 V── برای یک شبیه به Gemma-3配置(1024 پنجره,128K زمینه),KV cache 会降低 128×──

**质量成本。**纯SWA Transformer 难以处理长距离检索――修复方法:在SWA 层间交错 层――Gemma 3 使用 5:1 SWA:全球――Mistral 7B 使用因果性-SWA 堆,信息通过重叠窗向前流每层都将有效感受野扩展$W$، از طریق`L`طبقه بعد، مدل ميتونه به سمت عقب بياد`L × W`个标签――

### توجه کم / مسدود

预先选择一个 `N × N`الگوی کم خیسیت:

- **Local + strided (OpenAI sparse transformer).**تا آخر حضور داشته باش$W$نماد، دوباره اضافه کردن به هر قسمت`stride`موقعیت نماد$O(N \cdot \sqrt{N})$计算 همزمان گرفتن اطلاعات محلی و فاصله طولانی
- **Longformer / BigBird.**پنجره محلی + مقدار کمی توکن های جهانی`[CLS]`), این توکن ها به تمام توکن ها، همچنین توسط تمام توکن ها به اشتراک گذاشته می شوند + لینک های تصادفی-سپرس.
- **Native Sparse Attention (DeepSeek, 2025).** یاد بگیر چیکار میکنی`(Q, K)`بلاک 重要; در سطح هسته 跳过零 بلاک。兼容 FlashAttention。

توجه کمکی یک مهندسی هسته ای است داستان٬ ریاضیات بسیار ساده است٬ ماتریس نمره ماسک ؛ حاصل از از  零条目加载入 SRAM٬ FlashAttention-3 و FlexAttention API سال 2026 让自定义稀有模式 成为PyTorch یک توانایی مشابه٬

### توجه متمایز (ترانسفارمر DIFF، 2024)

توجه معمول دارای یک توجه عمیق است 问题:softmax 强制每一行求和为 1, بنابراین کسانی که نمی خواهند به طور خاص به هر محتوای توکن شرکت کنند، وزن را به اولین توکن (یا چند توکن) می کنند.

توجه تفاوت 通过计算**两张**نقشه توجه و کاهش در حل این مشکل:

```math
\begin{aligned}
A_1 &= \mathop{\mathrm{softmax}}(Q_1 K_1^T / \sqrt{d}) \\
A_2 &= \mathop{\mathrm{softmax}}(Q_2 K_2^T / \sqrt{d}) \\
\text{DiffAttn} &= (A_1 - \lambda \cdot A_2) V
\end{aligned}
```

در میان آنها$\lambda$است که یک مقیاس یادگیری بدست می آید (معمولا 0.50.8)。A1 捕捉真内容权重;A2 捕捉 sink。相减会抵消 sink,把权重重新分配给相关代币。

 گزارش نتایج ((Microsoft 2024): پیچیدگی  کاهش 510%, در طول تمرین مشابه 延长 1.52×,针 در چمن 检索更敏。

### 变体对比

| Variant | Compute | KV cache | Quality vs full | Production use |
|---------|---------|----------|-----------------|----------------|
| Full attention | $O(N^2)$ | $O(N)$ per layer | baseline | 每个模型的默认层 |
| SWA (window 1024) | $O(N \cdot W)$ | $O(W)$ per layer | -0.1 ppl，搭配 global layers 效果好 | Gemma 2/3, Phi-3-Long |
| Local + strided sparse | $O(N \cdot \sqrt{N})$ | mixed | 类似 SWA | OpenAI sparse transformer, Longformer |
| BigBird (local + global + random) | $O(N)$ approx | mixed | 在 2× context 下匹配 full | early long-context BERT |
| Native Sparse (DeepSeek-V3.2) | $O(N \cdot \text{active fraction})$ | $O(N)$ | within 0.05 ppl | DeepSeek-V3.2, 2025 |
| Differential | $O(2 \cdot N^2)$ | $O(2N)$ | -5 to -10% ppl | DIFF Transformer, early 2026 models |


```figure
gqa-kv-sharing
```

## ساختش

见 `code/main.py` ما یک مقارن ماسک علت وجوانی را به دست آوردیم، در ترتیب بازی ها در صف نمایش کامل SWA ✓ محلی + متسلسل و توجه فرقی

### 步骤 1: ماسک کامل علت وجوانی (بنیادی)

```python
def causal_mask(n):
    return [[0.0 if j <= i else float("-inf") for j in range(n)] for i in range(n)]
```

از خط پایه درس 07 ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬

### 步骤 2: ماسک علتانه پنجره ای

```python
def swa_mask(n, window):
    M = [[float("-inf")] * n for _ in range(n)]
    for i in range(n):
        lo = max(0, i - window + 1)
        for j in range(lo, i + 1):
            M[i][j] = 0.0
    return M
```

یک پارامتر`window`✿ حالا`window >= n`时,会恢复 کامل علت وجو توجه.`window = 1`هر توکن فقط به خودشون توجه کنه

### 步骤 3: ماسک کم کم محلی + قدم

```python
def strided_mask(n, window, stride):
    M = [[float("-inf")] * n for _ in range(n)]
    for i in range(n):
        lo = max(0, i - window + 1)
        for j in range(lo, i + 1):
            M[i][j] = 0.0
        for j in range(0, i + 1, stride):
            M[i][j] = 0.0
    return M
```

پنجره هاي محلي زياد از شروع به شروع هر قسمت`stride`موقعیت نماد: با افزایش تعداد لایه های اضافی، حسابی به مرحله ثبت افزایش می یابد.

### مرحله 4: توجه متمایز

```python
def diff_attention(Q1, K1, Q2, K2, V, lam):
    A1 = softmax_causal(Q1 @ K1.T / sqrt_d)
    A2 = softmax_causal(Q2 @ K2.T / sqrt_d)
    return (A1 - lam * A2) @ V
```

两次注意通过,用学习得到的混合系数相减──在代码中,我们比较单一注意与差异性注意的注意-沉热地图,并观察沉缩──

### 步骤 5: اندازه های KV cache

در$N = 131072$◎ چاپ هر لایه از هر متغیر اندازه حافظه٬ SWA و نادر 变体会 کاهش 10100×٬ عوض 会翻倍―― باید آگاهانه پرداخت حساب حافظه خود٬

## استفاده کن

مدل تولید 2026 سال:

```python
from transformers import AutoModelForCausalLM
# Gemma 3 mixes SWA (window=1024) and global layers at 5:1.
model = AutoModelForCausalLM.from_pretrained("google/gemma-3-27b-it")
# print(model.config.sliding_window, model.config.layer_types)
```

PyTorch 2.5+ 中的 FlexAttention  قبول یک عملکرد ماسک:

```python
from torch.nn.attention.flex_attention import flex_attention, create_block_mask

def swa_pattern(b, h, q_idx, kv_idx):
    return (q_idx - kv_idx < 1024) & (q_idx >= kv_idx)

mask = create_block_mask(swa_pattern, B=batch, H=heads, Q_LEN=n, KV_LEN=n)
out = flex_attention(q, k, v, block_mask=mask)
```

این به عنوان خود تعریف هسته تریتون ترجمه می شود. برای الگوی معمول، سرعت در 10٪ از FlashAttention-3 است و عملکرد ماسک یک کالای پایتون است.

**何时选择哪一种：**

- **Pure full attention** هر لایه برای حداکثر حدود 16K مناسب است، یا بررسی کیفیت بسیار مهم است.
- **SWA + global mix** 长 context ((>32K) ، آموزش و نتیجه گیری 受内存限制──2026年 32K 以上的默认选择──
- **Sparse block attention** خود تعریف کرنل、 خود تعریف الگوی¬保留给专门工作负载(检索、音频)
- **Differential attention**  هر گونه آلودگی توجه به آب می تواند باعث آسیب شود

## تحویلش بده

见 `outputs/skill-attention-variant-picker.md`◊ این مهارت خواهد بود بر اساس طول زمینه هدف, نیاز به جستجو و همچنین آموزش / پروفایل محاسبات نتیجه گیری, برای مدل جدید انتخاب یک توپولوژی توجه

## تمرین

1. **Easy.**运行 `code/main.py`❖ تایید`window=4`SWA 会把每一行中最近的4 个标签 之外的所有内容置零――验证 `window=n`会-bit-identically 复现 کامل علت توجه
2. **Medium.**در درس 07 ، انجامش`window=1024`...در "تین شاکسپیر" آموزش 1000 قدم... ...در مقایسه با توجه کامل، از دست دادن ارزش
3. **Hard.**در مدل در حال حاضر، مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل مدل
4. **Hard.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             $\lambda$در یک کار بازیافت مصنوعی (به عنوان یک سوزن، 2000 个 个 个 个 个) آموزش داده می شود. در شرایط متناسب با عوامل، دقت بازیافت را در مقایسه با خط اصلی توجه واحد اندازه گیری می کند.

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Sliding window attention (SWA) | "Local attention" | 每个 query attend 到最近 $W$ 个 Token；KV cache 缩小到 $O(W)$。 |
| Effective receptive field | "模型能向后看多远" | 在一个窗口为 $W$ 的 $L$ 层 SWA stack 中，最多 $L \times W$ 个 Token。 |
| Longformer / BigBird | "Local + global + random" | Sparse pattern，包含少量始终 attend 的 global tokens；早期 long-context 方法。 |
| Native Sparse Attention | "DeepSeek's kernel trick" | 学习 block-level sparsity；在保持质量的同时，在 kernel 层面跳过零 block。 |
| Differential attention | "Two maps, one subtracts" | DIFF Transformer：从第一张 Attention map 中减去学习得到的 $\lambda$ 倍第二张 Attention map，以抵消 attention sinks。 |
| Attention sink | "权重泄漏到 token 0" | Softmax normalization 强制行求和为 1；信息量不足的 query 会把权重倾倒到位置 0。 |
| FlexAttention | "Mask-as-Python" | PyTorch 2.5+ API，可将任意 mask function 编译成 FlashAttention 形状的 kernel。 |
| Layer type mix | "5:1 SWA-to-global" | 在 stack 中交错 sparse 和 full Attention 层，以更低内存保持质量。 |

## 延伸阅读

- [Beltagy, Peters, Cohan (2020). Longformer: The Long-Document Transformer](https://arxiv.org/abs/2004.05150) 经典的滑窗 + جهانی-چیزکن 论文。
- [Zaheer et al. (2020). Big Bird: Transformers for Longer Sequences](https://arxiv.org/abs/2007.14062) محلی + جهانی + تصادفی
- [Child et al. (2019). Generating Long Sequences with Sparse Transformers](https://arxiv.org/abs/1904.10509) الگوی محلی + خط در OpenAI
- [Gemma Team (2024). Gemma 2: Improving Open Language Models at a Practical Size](https://arxiv.org/abs/2408.00118) 1:1 SWA: مخلوط جهانی
- [Gemma Team (2025). Gemma 3 technical report](https://arxiv.org/abs/2503.19786) window=1024  5 mix,如今是教科书式默认配置──
- [Ye et al. (2024). Differential Transformer](https://arxiv.org/abs/2410.05258) DIFF ترانسفورماتور 论文。
- [Yuan et al. (2025). Native Sparse Attention](https://arxiv.org/abs/2502.11089) DeepSeek-V3.2  توجه به کم کم
- [PyTorch — FlexAttention blog and docs](https://pytorch.org/blog/flexattention/) استفاده کنید در میان ماسک-به عنوان-دعتوانی نمونه API مراجعه کنید.
