# KV Cache، توجه فلاش و بهینه سازی پیشنهاد

> آموزش هموار و محدود FLOP است.

**Type:** Build
**Languages:** Python, Rust
**先修要求：**مرحله 7 · 02 (خود توجه) ، مرحله 7 · 05 (ترانسفارمر کامل) ، مرحله 7 · 07 (GPT)
**Time:** ~75 minutes

## 问题

یک دیکوتر ساده ی خود بازگشت$N$个代币 需要做 $O(N^2)$工作: هر مرحله در پیش بینی کامل دوباره توجه را محاسبه می کند. برای پاسخ یک 4K-توکن، این به معنی 16 میلیون بار توجه را محاسبه می کند، که اکثر آنها تخفیف هستند. هر حالت پنهان از توکن های پیش بینی شده زمانی که محاسبه شده است مشخص است. شما فقط نیاز به ایجاد سوال از توکن های جدید دارید.

علاوه بر این، توجه به طور ذاتی نیز به نقل و حمل مقدار زیادی داده ها می پردازد. توجه استاندارد به صورت فیزیکی یک ماتریس نمره N×N ٬ N×d نرم حداکثر تولید٬ N×d تولید نهایی ٬ برای تعداد خواندن و نوشتن HBM بسیار زیاد است. برای N≥2K، توجه به طور اولیه به حافظه محدود می شود، نه به FLOP محدود.

دو اصلاحات ارائه شده توسط Dao et al. ، از پیشبرد به پیشبرد سریع:

1. **KV cache。**存储 هر token قبلی K و V ویکتورها ٬ توجه هر token جدید ٬ یک سوال در مورد محاسبه کلید های ذخیره سازی ٬ است.$O(N^2)$降到 $O(N)$
2. **Flash Attention。**به توجه به محاسبه تایلینگ، کامل N×N ماتریکس  هرگز وارد HBM نمی شود. تمام نرم ماکس + ماتمول در SRAM تکمیل شده است. در A100 بالا سرعت ساعت دیواری به 24×؛ در حمایت از FP8 H100 به 510×.

تا سال 2026، هر دو از آنها در حال حاضر در حال استفاده هستند. هر یک از آنها در حال استفاده از فلاش است.

## 核心概念

![KV cache growth and Flash Attention tiling](../assets/kv-cache-flash-attn.svg)

### KV مخزن ریاضی

هر لایه کلاهبرداری هر توکن تمام سرای KV

```
bytes_per_token_per_layer = 2 * n_kv_heads * d_head * dtype_size
                          ^
                          K and V
```

برای یک مدل 7B، 32 لایه٬32 سر تمام برای K و V استفاده می شود

```
per token per layer = 2 * 32 * 128 * 2 = 16384 bytes (16 KiB)
per token (32 layers) = 512 KiB
per 32K context = 16 GiB
```

对于 Llama 3 70B ((80 层、d_head=128、使用 8 个 KV heads 的 GQA):

```
per token per layer = 2 * 8 * 128 * 2 = 4096 bytes (4 KiB)
per 32K context = 10 GiB
```

این 10 گیگابایت در 32K، تا 128K خواهد شد به 40 گیگابایت رشد، تنها اندازه دسته 1 KV حافظه خواهد بود کل 40 گیگابایت A100.

**GQA 是 KV-cache 的关键收益。**استفاده از 64 KV سر MHA 8x بزرگتر، در 32K زمان حدود 80 GiB.

拖动维度参数,观察缓存大小 如何变化――把序列长度或批量大小 推高,你会看到它多快就超过单张GPU容量――

```figure
kv-cache-sizer
```

### توجه فلاش  تایلینگ 技巧

توجه استاندارد:

```
S = Q @ K^T          (HBM read, N×N, HBM write)
P = softmax(S)       (HBM read, HBM write)
O = P @ V            (HBM read, HBM write)
```

سه بار HBM 往返── در H100، HBM 带宽 3 TB/s است؛ SRAM 30 TB/s است── در مقایسه با نگه داشتن تمام محتوا در تراشه، هر بار HBM 往返都会带来 کاهش سرعت حدود 10 برابر──

توجه فلاش:

```
for each block of Q (tile size ~128 × 128):
    load Q_tile into SRAM
    for each block of K, V:
        load K_tile, V_tile into SRAM
        compute S_tile = Q_tile @ K_tile^T     (SRAM)
        running softmax aggregation             (SRAM)
        accumulate into O_tile                  (SRAM)
    write O_tile to HBM
```

هر تاك فقط يه بار از HBM به عقب ميري$O(N^2)$降到 $O(N)$❖ گذرگاه عقب از گذرگاه جلو در عوض از پس انداز مجدد، به جای اینکه همه آنها را زنده نگه دارد، این یک سود دیگر است.

**数值技巧。**نرمترین سرعت در تایل ها  بین تعمیرات `(max, sum)`، بنابراین در نهایت یکپارچه سازی دقیق است. این شبیه به Flash Attention نیست. محصول محاسبه شده با bit توجه استاندارد یکسان است.

**版本演进：**

| Version | Year | Key change | Speedup on reference hardware |
|---------|------|-----------|-------------------------------|
| Flash 1 | 2022 | Tiled SRAM kernel | A100 上 2× |
| Flash 2 | 2023 | 更好的并行性，causal-first ordering | A100 上 3× |
| Flash 3 | 2024 | Hopper asynchrony、FP8 | H100 上 1.5–2×（~740 TFLOPs FP16） |
| Flash 4 | 2026 | Blackwell 5-stage pipeline、software exp2 | Inference-first（最初仅 forward） |

Flash 4 发布时只支持前进通过――训练仍然使用 Flash 3――Flash 4 的 GQA 和 varlen 支持仍在等中(2026年中)。

### کدگذاری متضاد  另一个延迟优化

廉价模型提出 N 个代币――大模型并行验证全部N 个代币――اگر验证 k 个代币 را پذیرفته باشد، شما با استفاده از 1 بار مدل بزرگ پیشروی 换来 k 次生成―― برای کد و散文،典型 k=35――

در سال 2026:
- **EAGLE 2 / Medusa。**集成式草案头,共享验证器的隐藏状态──23× سرعت,且无质量损失──
- **Speculative decoding with draft model。**در دستگاه های مصرفی سرعت 24x افزایش یافته است
- **Lookahead decoding。**تکرار جکوبی;不需要草案模型──小众但免费──

### دسته بندی مداوم

经典批次推断: انتظار کندترین دنباله 结束, سپس شروع یک دسته جدید.

دسته بندی مداوم ([[ اولین بار در Orca]] منتشر شد، امروزه برای استفاده از vLLM、TensorRT-LLM、SGLang]] استفاده می شود: old request یک完成,就把新请求换成批―― برای نمونه Chatting工作负载,吞吐量提升 510×。

### PagedAttention  قرار دادن KV cache 当作虚拟内存

کاشه KV با بلوک های 16 توکن تقسیم می شود؛ جدول صفحه موقعیت منطقی را به بلوک های فیزیکی نقشه برداری می کند.



```figure
flash-attention-memory
```

## ساختش

```figure
iso-machine {"machine":"kv-cache"}
```

见 `code/main.py`❖ ما تحقق می دهیم:

1. یه ساده$O(N^2)$دکودر افزایشی
2. یک$O(N)$کاویدر KV-کیش شده
3. یک شبیه به الگوریتم سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت سرعت در حال افزایش می افزایش می رسد.

### مرحله 1: KV cache

```python
class KVCache:
    def __init__(self, n_layers, n_heads, d_head):
        self.K = [[[] for _ in range(n_heads)] for _ in range(n_layers)]
        self.V = [[[] for _ in range(n_heads)] for _ in range(n_layers)]

    def append(self, layer, head, k, v):
        self.K[layer][head].append(k)
        self.V[layer][head].append(v)

    def read(self, layer, head):
        return self.K[layer][head], self.V[layer][head]
```

خیلی ساده: در هر سطر، در هر صفحه، به طور مداوم متری K ̊V هر نماد اضافه کنید.

### 步骤 2: نرم ترین

```python
def tiled_softmax_dot(q, K, V, tile=4):
    """Flash-attention-style softmax(qK^T)V with running max/sum."""
    m = float("-inf")
    s = 0.0
    out = [0.0] * len(V[0])
    for start in range(0, len(K), tile):
        k_block = K[start:start + tile]
        v_block = V[start:start + tile]
        scores = [sum(qi * ki for qi, ki in zip(q, k)) for k in k_block]
        new_m = max(m, *scores)
        exp_old = math.exp(m - new_m) if m != float("-inf") else 0.0
        exp_new = [math.exp(sc - new_m) for sc in scores]
        s = s * exp_old + sum(exp_new)
        for j in range(len(out)):
            out[j] = out[j] * exp_old + sum(e * v[j] for e, v in zip(exp_new, v_block))
        m = new_m
    return [o / s for o in out]
```

输出与一次性计算 `softmax(qK) V`يه جفت همديگه، ولي هر لحظه ي کاري که ميخواي انجام بدي فقط يه جفت هست`tile × d_head`بلوک، نه کامل`N × d_head`

### مرحله 3: مقایسه ساده با رمزگذاری ذخیره شده

统计注意 操作数──两种解码器 执行查询-关键 比较次数完全相同:第 `t`قدم باید به جلو باشه`t`个代币做注意, بنابراین کل مقایسه次数为1 + 2 + ... + N = N(N+1)/2。代码运行 N = 10,两种解码器都会打印 55。 برای 100代币 生成,两者都执行 5050 次比较。 KV缓存真正省掉了 K 和 V 的投影计算:没有缓存 时,每一步都必须为完整前重新计算 K 和 V,因此 100-代币 生成会计算 5050 代币 状态;启用缓存 之后,每个代币的 K 和 V 只需计算一次, 同样生成过程只需计算 100 代币 状态.

## استفاده کن

```python
# HuggingFace transformers auto-enables KV cache on decoder-only generate().
from transformers import AutoModelForCausalLM
model = AutoModelForCausalLM.from_pretrained(
    "meta-llama/Llama-3.2-3B",
    attn_implementation="flash_attention_2",  # use FA3 if Hopper
    torch_dtype="bfloat16",
)
# generate() uses KV cache automatically
```

vLLM 生产部署:

```bash
pip install vllm
vllm serve meta-llama/Llama-3.1-70B-Instruct \
    --tensor-parallel-size 4 \
    --max-model-len 32768 \
    --enable-prefix-caching \
    --kv-cache-dtype fp8
```

پیش فرض از درخواست های عبور از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض از پیش فرض است.

## تحویلش بده

见 `outputs/skill-inference-optimizer.md`◊ این مهارت خواهد بود برای پیشنهاد جدید وزارت انتخاب توجه پیاده سازی KV استراتژی کش٬ کوانتزی و رمزگذاری حدس زدن٬

## تمرین

1. **Easy.**运行 `code/main.py` تایید ساده و کادر های زیرنویس شده  تولید output مشابه؛ توجه کنید op-count  تفاوت
2. **Medium.**实现 پیشگویی کیشینگ:给定一个提示 P 和多个完成,先对P 运行一次前进通过来填充KV缓存,然后按每个完成 分支――测量对对每个完成 重新编码 P 的速度――
3. **Hard.**实现一个玩具版 PagedAttention:KV cache 使用固定的16 توکن بلوک,并带有免费列表──当一个序列 完成时,把它的块归回池中──模拟1000 个长度不同的聊天完成──比较它与连续分配的内存碎片情况──

## 关键术语

| Term | 人们的说法 | 它实际上的含义 |
|------|------------|----------------|
| KV cache | “让 decoding 变快的技巧” | 存储每个前缀 token 的 K 和 V；新 queries attend to 它们，而不是重新计算。 |
| HBM | “GPU 主内存” | High Bandwidth Memory；H100 上 80 GB，B200 上 192 GB。带宽约 3 TB/s。 |
| SRAM | “片上内存” | 每个 SM 的高速内存，H100 上每个 SM 约 256 KB。带宽约 30 TB/s。 |
| Flash Attention | “Tiled attention kernel” | 在 HBM 中不物化 N×N 的情况下计算 attention。 |
| Continuous batching | “No-wait batching” | 不清空 batch，直接换出完成的 sequences、换入新的 sequences。 |
| PagedAttention | “vLLM 的核心卖点” | KV cache 以固定 blocks 分配，并通过 page table 管理；消除碎片。 |
| Prefix caching | “复用长 prompts” | 在请求之间缓存共享前缀的 KV；对 agents 来说是重大成本削减。 |
| Speculative decoding | “Draft + verify” | 廉价 draft model 提出 tokens；大模型在一次 pass 中验证 k 个。 |

## 延伸阅读

- [Dao et al. (2022). FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness](https://arxiv.org/abs/2205.14135) فلش 1
- [Dao (2023). FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning](https://arxiv.org/abs/2307.08691) فلش 2..
- [Shah et al. (2024). FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision](https://arxiv.org/abs/2407.08608) فلش 3..
- [FlashAttention-4 release notes (Dao-AILab, 2026)](https://github.com/Dao-AILab/flash-attention) لوله 5 مرحله ی بلیک ویل و نرم افزار-exp2 技巧; Read repo README,了解本课提到的前进发射警告――
- [Kwon et al. (2023). Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) vLLM 论文。
- [Leviathan et al. (2023). Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192) رمزنگاري مشخصات
- [Li et al. (2024). EAGLE: Speculative Sampling Requires Rethinking Feature Uncertainty](https://arxiv.org/abs/2401.15077) 本课引用的综合草案方法的EAGLE-1/2 مقاله
- [Cai et al. (2024). Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads](https://arxiv.org/abs/2401.10774) با قارت به دنبال راهبرد مدوسا
- [vLLM docs — PagedAttention](https://docs.vllm.ai/en/latest/design/kernel/paged_attention.html) 关于16 توکن بلاک و طراحی صفحه میز عمیق کاینونیک
