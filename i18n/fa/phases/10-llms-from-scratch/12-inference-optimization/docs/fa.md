# تعبیر 优化

> دو مرحله نتیجه گیری LLM را تعریف می کند. پیش از تکمیل و پردازش پرامپت شما - محاسبات محدود.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 10, Lessons 01-08 (Transformer architecture, attention)
**Time:** ~120 分钟

## هدف یادگیری

- 实现 KV-cache، برای از بین بردن تخلفات اضافی در طول تولید Token
- توضیح پیش تکمیل و مرحله رمزگذاری نتیجه گیری LLM و چرا این دو با بطری های مختلف (مجموعه های محدود به کامپیوتر و حافظه)
- 实现 دسته بندی مداوم 和 PagedAttention 概念، برای حداکثر استفاده از GPU در درخواست
- مقایسه نتیجه گیری 优化技术 KV-cache  تخفیف تخفیف  توجه فلاش) و تولید / تاخیر 取舍

## 问题

شما در 4xA100 GPUs بالا نشر Llama 3 70B。 یک کاربر تنها می تواند حدود 50 توکن در ثانیه دریافت کند٬ احساس خیلی سریع٬ سپس 100 کاربر همزمان به نقطه پایان دسترسی می یابند٬ از طریق تولید ٬ به 3 توکن / ثانیه / کاربر٬ شما به صورت ماهانه 25،000 دلار GPU ٬ ارائه پاسخ سرعت در مقایسه با افراد با نوشتن نیز کند٬٬

مدل خود بین یک کاربر و ۱۰۰ کاربر تغییر نکرده است. وزن مشابهی، معماری مشابهی، ریاضیات مشابهی. تغییر این است که چگونه شما کار می کنید. نتیجه گیری ساده می تواند 90 درصد از محاسبه GPU قابل استفاده را از دست بدهد. یک کاربر انتظار نشان 47 کل اسلات را در اختیار خواهد داشت. در حالی که یک بس حافظه GPU بین این دو کاربر خالی است. در عین حال، یک کاربر جدید می تواند با استفاده از محاسبات مفید از این بخش را پر کند.

این مقیاس بندی نیست. این برنامه ریزی است. این مسئله است. این تکنیک در این کلاس - KV کیشینگ, مسلسل دسته بندی, PagedAttention, تخفیف های پیش فرض, پیش فرض کیشینگ - درست است که هر ماه 25 هزار دلار نتیجه گیری می شود.

vLLM در 4xA100-80GB بالا در خدمت Llama 3 70B 时,在低并发下达到约 50 توکن/ ثانیه/ کاربر,并通过 دسته بندی مداوم 和 PagedAttention 在 100 个并发请求 تحت حفظ 15-25 TPS/ کاربر.

## 概念

### پیش پر کردن در مقابل کدن

هر نتیجه گیری LLM درخواست دو مرحله مختلف دارد.

**Prefill**处理整个输入快速――所有代币都已知,因此注意可以在完整序列上并行计算――这是一个大型矩阵乘法--GPU核心会保持忙碌――瓶是计算:你的硬件每秒能提供多少FLOPS──A100可达到312 TFLOPS (BF16)──在单张 A100 上,70B 模型对 4,096-代币快速做做预填 约需要400ms──

**Decode**یک بار تولید یک توکن خروجی است. هر توکن جدید به تمام توکن های قبلی شرکت می کند، اما هر بار به جلو فقط یک توکن تولید می کند. اندازه ماتریس های وزن با زمان پر کردن یکسان است. اما شما با یک متریک و نه ماتریس می توانید آنها را حمل کنید. هسته های GPU در مرحله مایکرو ثانیه تکمیل می شوند و سپس منتظر دسته بعدی وزن از حافظه تا رسیدن به بوتل است.

```mermaid
graph LR
    subgraph "Prefill (compute-bound)"
        P1["All prompt tokens"] --> P2["Parallel attention"]
        P2 --> P3["Full matmul utilization"]
    end

    subgraph "Decode (memory-bound)"
        D1["One token at a time"] --> D2["Sequential generation"]
        D2 --> D3["Waiting on memory reads"]
    end

    P3 --> D1
```

**ops:byte ratio**(همچنين به شدت ریاضی می نامند) این نوع از روش را نقاشی کرده است.

```
ops:byte ratio = FLOPs per token / bytes read from memory
```

در دسته ۴۰۹۶ توکن انجام پیش پر کردن ٫٫٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

核心洞察:*decode به حافظه وابسته است، چون شما خواندن کل مدل فقط برای تولید یک توکن*。 هر بهینه سازی زیر، یا کاهش خواندن محتوا، یا افزایش هر بار خواندن پردازش توکن دسته، یا کاملا اجتناب از خواندن。

### KV Cache

در توجه، هر پرسشی از هر توکن به هر توکن قبلی توجه می کند. بدون ذخیره سازی، تولید توکن N نیاز به محاسبه مجدد دارد. پیش بینی های کلیدی و ارزش توکن N-1 ٬ توکن 1 در تولید توکن 2 پیش بینی می شود، سپس تولید توکن 3 بار دیگر، تولید توکن 4 بار دیگر. تا 1000 بار، توکن 1 را پیش بینی کرده اید. 999 بار.

KV cache  ذخیره سازی کلید و ارزش تمام توکن های قبلی ٬ تولید توکن N 时, شما فقط کلید و ارزش توکن N را محاسبه می کنید, سپس آنها را با توکن های 1 تا N-1 ذخیره کرده K / V 拼拼音起来──

```mermaid
graph TD
    subgraph "Without KV Cache"
        A1["Token 5: recompute K,V for tokens 1-4"]
        A2["Token 6: recompute K,V for tokens 1-5"]
        A3["Token 7: recompute K,V for tokens 1-6"]
    end

    subgraph "With KV Cache"
        B1["Token 5: compute K5,V5, read K1-4,V1-4 from cache"]
        B2["Token 6: compute K6,V6, read K1-5,V1-5 from cache"]
        B3["Token 7: compute K7,V7, read K1-6,V1-6 from cache"]
    end
```

**KV cache 的 memory 公式：**

```
KV cache size = 2 * num_layers * num_kv_heads * head_dim * seq_len * bytes_per_param
```

对于Llama 3 70B ((80 لایه、8 KV سر با GQA、head_dim=128、BF16):

```
per token: 2 * 80 * 8 * 128 * 2 bytes = 327,680 bytes = 320 KB
at 4,096 tokens: 320 KB * 4,096 = 1.28 GB
at 128K tokens: 320 KB * 131,072 = 40 GB
```

یک مکالمه 128K در یک Llama 3 70B خواهد شد 40 GB KV حافظه مصرف - 半张 A100 حافظه.

### دسته بندی مداوم

دسته بندی جامد 会 منتظر یک دسته N 个 درخواست است که به دست آید، آنها را با هم پردازش کند،并等到*全部* تکمیل شود تا درخواست جدید را بپذیرد. اگر یک درخواست نیاز به 500 توکن دارد، دیگری نیاز به 10،短请求完成后还需要置 490 مرحله رمزگذاری.

دسته بندی مداوم (که همچنین به عنوان دسته بندی سطح تکرار نامیده می شود) در هر درخواست انجام شده بلافاصله درخواست جدید را وارد دسته بندی می کند. هر مرحله رمزگذاری، گروه را دوباره ارزیابی می کند.

```mermaid
sequenceDiagram
    participant GPU
    participant R1 as Request 1 (50 tokens)
    participant R2 as Request 2 (10 tokens)
    participant R3 as Request 3 (30 tokens)
    participant R4 as Request 4 (waiting)

    Note over GPU: Static batching
    GPU->>R1: Process batch [R1, R2, R3]
    Note over R2: R2 done at step 10
    Note over R2: Wasting 40 steps...
    Note over R3: R3 done at step 30
    Note over R3: Wasting 20 steps...
    GPU->>R4: Finally start R4 at step 50

    Note over GPU: Continuous batching
    GPU->>R1: Process batch [R1, R2, R3]
    Note over R2: R2 done at step 10
    GPU->>R4: Insert R4 at step 11
    Note over R3: R3 done at step 30
```

ارتقاء تولید بستگی به تغییر طول تولید دارد. در طول زمان، دسته بندی مداوم با دسته بندی ثابت برابر است.

### صفحه توجه

هر درخواست KV حافظه یک قطعه حافظه متصل است. با درخواست رسیدن و ترک، شکاف حافظه - مثل شکاف رام در سیستم عامل. یک درخواست 4K-توکن نیاز به 1.28 GB متصل است. حتی اگر مجموعی 2 GB رایگان باشد، شما نیز ممکن است 1.28 GB *مسلسل* نداشته باشید. شما می خواهید حافظه را تلف کنید یا درخواست را رد کنید.

PagedAttention(از vLLM) حافظه مجازی سبک OS 应用于 KV cache。 آن را برای هر درخواست یک بلوک متصل به اشتراک گذاری نیست، بلکه به اندازه ی ثابت "صفحات" ((معمولاً هر صفحه 16 توکن) ٬ صفحات می توانند در هر مکان حافظه GPU فیزیکی قرار بگیرند٬ جدول صفحه قرار می دهد موقعیت های منطقی هر درخواست 映射到物理页位置٬٬

```mermaid
graph TD
    subgraph "Contiguous allocation"
        C1["Request A: 2GB block"]
        C2["[free: 0.5GB]"]
        C3["Request B: 1GB block"]
        C4["[free: 1.5GB -- but fragmented]"]
    end

    subgraph "PagedAttention"
        P1["Page pool: 256 pages of 16 tokens each"]
        P2["Request A: pages 3,7,12,45,88..."]
        P3["Request B: pages 1,4,9,22,67..."]
        P4["No fragmentation, no waste"]
    end
```

PagedAttention همچنین پشتیبانی از پیشگوهای مشترک **copy-on-write**◊ اگر 50 درخواست به اشتراک گذاری در یک سیستم پرامپت، این سیستم پرامپت KV صفحه های فقط یک بار ذخیره شده است، و توسط 50 درخواست مشترک引用 شده است.

vLLM  گزارش می گوید، از طریق PagedAttention می توان تقریباً صفر از ضایعات حافظه را به دست آورد ((حدود 4٪) در حالی که اختصاص ساده به حدود 60-80٪ است)).

### رمزنگاری مفروض

کد گذاری کندی است چون این یک تکه است -- شما یک توکن را تولید می کنید، آن را به عقب می گذارید، دوباره به یک بعدی بازمی گردید. اما اگر می توانید به صورت ارزان حدس بزنید که 5 توکن بعدی را انجام دهید، پس یک بار آنها را تایید کنید؟

کدگذاری مفکوری با استفاده از یک کوچک و سریع**draft model**生成 K 个 کاندیداتیکن ها٬**target model**سپس در یک گذرگاه پیشروی واحد تمام K 个 کاندیداها را پردازش می کند.

```mermaid
graph LR
    D["Draft model (1B)"] -->|"Generate 5 tokens<br/>~5ms"| C["Candidates: the cat sat on the"]
    C --> T["Target model (70B)"]
    T -->|"Verify all 5 in one pass<br/>~70ms"| V{"Match?"}
    V -->|"4 of 5 match"| A["Accept 4 tokens in 75ms<br/>vs 280ms sequential"]
    V -->|"Mismatch at pos 5"| R["Reject token 5<br/>Resample from target"]
```

سرعتش مشخصه**acceptance rate**-- پیش بینی مدل طرح با فرکانس تطابق هدف ٬ استفاده از Llama 3 8B برای Llama 3 70B در تهیه طرح ٬ در زبان طبیعی نرخ پذیرش معمول 70-85% است٬٬ این به سرعت دو تا سه برابر ترسیم رمزگذاری تبدیل می شود٬٬

سه روش رمزنگاري مفكري:

| Method | Draft source | Acceptance rate | Overhead |
|--------|-------------|-----------------|----------|
| Draft-target (Leviathan et al.) | 独立小模型 | 70-85% | Draft model memory |
| EAGLE (Li et al.) | Target 上的轻量 head | 75-90% | ~1% extra parameters |
| N-gram lookup | Token n-gram table | 40-60% | 可忽略 |

**EAGLE**در حالت پنهان مدل هدف 之上训练一个小型autoregressive head──它使用目标模型 倒数第二层功能来预测下一个代币的嵌入式──因为它操作的是目标模型 自身的表示式(而不是独立模型的),所以能以极极少的额外内存 获得更高的接受率──EAGLE-2 增加动态草稿树,可根据文本调整候选人数量──

**N-gram speculative decoding**维护来自当前文本或预构建 corpus n-gram ادامه جدول. اگر طرح مطابق با همان گفتگو که در میان این گفتگو پیش از آن رخ داده است، آن را با صفر شبکه عصبی overhead 触发.

رمزگذاری حدس زدایی ریاضیات دقیق است * - 输出分布与目标模型的分布完全相同――它不是近似―― مراحل تأیید 确保 هر توکن پذیرفته شده دارای مدل هدف اصلی است٬ احتمال واقعی توزیع٬

### پیشگویی ذخیره سازی

许多请求共享相同的前──Chatbot system prompt──RAG context block──Few-shot example set──没有前缓存时,每个请求都会从头重新计算这些共享代币的KV缓存──

پیش پیشگویی کیش کردن  ذخیره KV کیش پیشگویی های مشترک، و در درخواست بین تکرار استفاده میشود。 هنگامی که درخواست جدید با پیشگویی شناخته شده تا به حال، سیستم می تواند کپی کند (یا نقل و نقل) کاش شده KV ورودی،并仅计算 KV انفرادی صفتها。

برای تمام درخواست های مشترک سیستم 2,000 توکن فوری، پیش فرض کیشینگ خواهد حذف هر درخواست حدود 400ms از پیش بینی. در 100 درخواست / ثانیه، این در هر ثانیه صرفه جویی 40 ثانیه GPU محاسبه -- بیش از یک GPU از کار است.

استفاده از درخت رادیکس (radix tree) استفاده کنید تا پیش فرض را به صورت پیش فرض ذخیره کنید، بر اساس محتوای توکن ها، پیش فرض ها، هر گونه تطابق با پیش فرض ذخیره شده در درخواست هر گونه رایگان دریافت می شود.

### موتورهای انفراسونیکی

三个引擎 主导 تولید LLM خدمت:

| Engine | Key innovation | Best for |
|--------|---------------|----------|
| vLLM | PagedAttention、continuous batching | 通用 serving、最高兼容性 |
| SGLang | RadixAttention（prefix caching）、structured generation | Multi-turn chatbots、constrained decoding |
| TensorRT-LLM | NVIDIA kernel fusion、FP8 quantization | NVIDIA hardware 上的最大 single-GPU throughput |

**vLLM**این پشتیبانی از گسترده ترین مدل است که می تواند در هر فروشنده GPU (NVIDIA、 AMD、Intel) اجرا شود و از طریق PagedAttention + Batching مداوم 实现强 throughput。OpenAI-compatible API به این معنی است که می توانید آن را به عنوان جایگزین هر تماس API OpenAI مستقیماً متصل کنید。

**SGLang**建立在与 vLLM 相似的基础上, اما افزایش RadixAttention برای پیش فرض پیش فرض, و همچنین برای استفاده از زبان خاص دامنه برنامه های LLM ساختاری. اگر بار کاری شما شامل مکالمات چند نوبت, استفاده از ابزار یا محدود کردن کدگذاری است, JSON output, نسل هدایت شده توسط rexx),SGLang 往往能通过 پیش فرض استفاده مجدد 比 vLLM 快 2-5 倍.

**TensorRT-LLM**将模型编译成优化NVIDIA GPU kernels――它融合运作(注意+线性+激活在一个内核中),在H100 GPU 上使用FP8,并与NVIDIA Triton Inference Server 集成为进行生产部署――它在NVIDIA硬件 上实现最高单GPU吞吐量,但设置更多,并且只适用于NVIDIA GPUs――

Llama 3 70B 的真实世界数字(4xA100-80GB,BF16):

| Metric | vLLM | SGLang | TensorRT-LLM |
|--------|------|--------|---------------|
| Throughput（1 user） | ~50 TPS | ~55 TPS | ~65 TPS |
| Throughput（100 users） | ~2,500 total TPS | ~3,200 total TPS | ~3,000 total TPS |
| Time to first token | ~400ms | ~300ms（prefix hit） | ~350ms |
| Max context | 128K | 128K | 128K |

### Ops:Byte 框架

شما نمی توانید خودتان را بدون اندازه گیری بهینه سازی کنید. نسبت باایت به شما می گوید که بار کاری به حساب و یا به حافظه محدود است. و این تصمیم می گیرد که چه بهینه سازی هایی واقعا مهم هستند.

```
Compute roof: peak FLOPS of the GPU
Memory roof:  peak bandwidth * ops:byte ratio
```

وقتی ops:byte 较低时(decode、小 batches),你会触及内存带宽 roof──增加更多计算(更高钟、更多核心) هیچ کمک ندارد──你需要减少内存读数(量子化、KV缓存压缩),或增加批量,将读分分到更多有用工作上──

وقتی عملیات:byte 较高时(prefill、大批),你会触及计算顶部──メモリ بیند ویت بهینه سازی 没有帮助──你需要更快的GPUs、内核融合或降低精度 来挤出更多的FLOPS──

| Scenario | ops:byte | Bound | Optimize with |
|----------|----------|-------|---------------|
| Prefill, batch=1 | ~4,096 | Compute | Kernel fusion, FP8 |
| Decode, batch=1 | ~1 | Memory | Quantization, KV compression |
| Decode, batch=32 | ~32 | Memory | Larger batch, continuous batching |
| Decode, batch=256 | ~256 | Transitioning | 两者都重要 |
| Decode, batch=1024 | ~1,024 | Compute | Kernel fusion, tensor parallelism |

A100 بالا از نقطه عبور 大约是 ops:byte = 156(312 TFLOPS / 2 TB/s) ⋅低于 156 时,你是内存绑定的.高于 156 时,你是计算绑定的.


```figure
context-window-slide
```

## ساختش

### مرحله 1: از صفر به Cache KV

ما یک کش کثیر سر KV ساختیم، آن را به طبق لایه٬ سر٬ کلید ذخیره سازی و پیش بینی ارزش، و نمایش حافظه٬ رشد مدل٬

```python
import numpy as np

class KVCache:
    def __init__(self, num_layers, num_heads, head_dim, max_seq_len, dtype=np.float16):
        self.num_layers = num_layers
        self.num_heads = num_heads
        self.head_dim = head_dim
        self.max_seq_len = max_seq_len
        self.dtype = dtype

        self.k_cache = np.zeros(
            (num_layers, num_heads, max_seq_len, head_dim), dtype=dtype
        )
        self.v_cache = np.zeros(
            (num_layers, num_heads, max_seq_len, head_dim), dtype=dtype
        )
        self.seq_len = 0

    def update(self, layer_idx, new_keys, new_values):
        num_new = new_keys.shape[1]
        end = self.seq_len + num_new
        self.k_cache[layer_idx, :, self.seq_len:end, :] = new_keys
        self.v_cache[layer_idx, :, self.seq_len:end, :] = new_values
        return (
            self.k_cache[layer_idx, :, :end, :],
            self.v_cache[layer_idx, :, :end, :]
        )

    def advance(self, num_tokens):
        self.seq_len += num_tokens

    def memory_bytes(self):
        return self.k_cache.nbytes + self.v_cache.nbytes

    def used_bytes(self):
        per_token = 2 * self.num_layers * self.num_heads * self.head_dim * np.dtype(self.dtype).itemsize
        return per_token * self.seq_len
```

### مرحله 2: استفاده از KV Cache توجه

یک توجه چند سر ساده، در مراحل رمزگذاری با استفاده از KV کش.

```python
def scaled_dot_product_attention(query, keys, values):
    head_dim = query.shape[-1]
    scores = np.matmul(query, keys.transpose(0, 1, 3, 2)) / np.sqrt(head_dim)
    seq_len_q = scores.shape[-2]
    seq_len_k = scores.shape[-1]
    if seq_len_q > 1:
        mask = np.triu(np.ones((seq_len_q, seq_len_k), dtype=np.float32), k=seq_len_k - seq_len_q + 1)
        scores = scores + mask * (-1e9)
    max_scores = np.max(scores, axis=-1, keepdims=True)
    exp_scores = np.exp(scores - max_scores)
    attn_weights = exp_scores / np.sum(exp_scores, axis=-1, keepdims=True)
    return np.matmul(attn_weights, values)


class MultiHeadAttention:
    def __init__(self, d_model, num_heads):
        self.num_heads = num_heads
        self.head_dim = d_model // num_heads
        scale = np.sqrt(2.0 / d_model)
        self.W_q = np.random.randn(d_model, d_model).astype(np.float32) * scale
        self.W_k = np.random.randn(d_model, d_model).astype(np.float32) * scale
        self.W_v = np.random.randn(d_model, d_model).astype(np.float32) * scale
        self.W_o = np.random.randn(d_model, d_model).astype(np.float32) * scale

    def forward(self, x, kv_cache=None, layer_idx=0):
        batch, seq_len, d_model = x.shape
        Q = np.matmul(x, self.W_q).reshape(batch, seq_len, self.num_heads, self.head_dim).transpose(0, 2, 1, 3)
        K = np.matmul(x, self.W_k).reshape(batch, seq_len, self.num_heads, self.head_dim).transpose(0, 2, 1, 3)
        V = np.matmul(x, self.W_v).reshape(batch, seq_len, self.num_heads, self.head_dim).transpose(0, 2, 1, 3)

        if kv_cache is not None:
            K_full, V_full = kv_cache.update(layer_idx, K[0], V[0])
            K = K_full[np.newaxis, :, :, :]
            V = V_full[np.newaxis, :, :, :]
            if seq_len == 1:
                kv_cache.advance(1)

        attn_out = scaled_dot_product_attention(Q, K, V)
        attn_out = attn_out.transpose(0, 2, 1, 3).reshape(batch, -1, d_model)
        return np.matmul(attn_out, self.W_o)
```

### مرحله 3: دسته بندی مداوم 模拟器

این شبیه به دسته بندی جامد و دسته بندی مداوم تفاوت در میان است.

```python
import heapq

class Request:
    def __init__(self, request_id, prompt_tokens, output_tokens, arrival_step):
        self.request_id = request_id
        self.prompt_tokens = prompt_tokens
        self.output_tokens = output_tokens
        self.arrival_step = arrival_step
        self.tokens_generated = 0
        self.start_step = None
        self.end_step = None

    def is_done(self):
        return self.tokens_generated >= self.output_tokens


def simulate_static_batching(requests, batch_size):
    step = 0
    completed = []
    queue = list(requests)
    queue.sort(key=lambda r: r.arrival_step)

    while queue:
        batch = []
        while queue and len(batch) < batch_size:
            r = queue.pop(0)
            r.start_step = max(step, r.arrival_step)
            batch.append(r)

        if batch:
            step = max(step, max(r.start_step for r in batch))
            max_output = max(r.output_tokens for r in batch)
            for r in batch:
                r.tokens_generated = r.output_tokens
                r.end_step = step + max_output
            step += max_output
            completed.extend(batch)

    return completed


def simulate_continuous_batching(requests, batch_size):
    step = 0
    completed = []
    queue = sorted(requests, key=lambda r: r.arrival_step)
    queue_idx = 0
    active = []
    waiting = []

    while queue_idx < len(queue) or active or waiting:
        while queue_idx < len(queue) and queue[queue_idx].arrival_step <= step:
            waiting.append(queue[queue_idx])
            queue_idx += 1

        while waiting and len(active) < batch_size:
            r = waiting.pop(0)
            r.start_step = step
            active.append(r)

        if not active:
            if waiting:
                step += 1
                continue
            elif queue_idx < len(queue):
                step = queue[queue_idx].arrival_step
                continue
            else:
                break

        for r in active:
            r.tokens_generated += 1

        done = [r for r in active if r.is_done()]
        for r in done:
            r.end_step = step + 1
            completed.append(r)
        active = [r for r in active if not r.is_done()]

        step += 1

    return completed


def batching_stats(completed):
    latencies = [r.end_step - r.arrival_step for r in completed]
    total_time = max(r.end_step for r in completed) - min(r.arrival_step for r in completed)
    total_tokens = sum(r.output_tokens for r in completed)
    return {
        "avg_latency": np.mean(latencies),
        "p50_latency": np.median(latencies),
        "p99_latency": np.percentile(latencies, 99),
        "total_time": total_time,
        "throughput": total_tokens / total_time if total_time > 0 else 0,
    }
```

### 步骤 4: پیشگویی Cache

یک کش پیشگویی مبتنی بر trie، برای ذخیره ی ورودی KV از پیشگوهای مشترک استفاده می شود.

```python
class TrieNode:
    def __init__(self):
        self.children = {}
        self.kv_data = None
        self.hit_count = 0


class PrefixCache:
    def __init__(self, max_entries=1000):
        self.root = TrieNode()
        self.max_entries = max_entries
        self.total_entries = 0
        self.hits = 0
        self.misses = 0

    def _walk(self, token_ids):
        node = self.root
        depth = 0
        for tid in token_ids:
            if tid not in node.children:
                break
            node = node.children[tid]
            depth += 1
        return node, depth

    def lookup(self, token_ids):
        node, depth = self._walk(token_ids)
        if depth > 0:
            self.hits += 1
            current = self.root
            for tid in token_ids[:depth]:
                current = current.children[tid]
                current.hit_count += 1
            kv_entries = []
            current = self.root
            for tid in token_ids[:depth]:
                current = current.children[tid]
                if current.kv_data is not None:
                    kv_entries.append(current.kv_data)
            return depth, kv_entries
        self.misses += 1
        return 0, []

    def insert(self, token_ids, kv_per_token):
        node = self.root
        for i, tid in enumerate(token_ids):
            if tid not in node.children:
                if self.total_entries >= self.max_entries:
                    return i
                node.children[tid] = TrieNode()
                self.total_entries += 1
            node = node.children[tid]
            if i < len(kv_per_token):
                node.kv_data = kv_per_token[i]
        return len(token_ids)

    def hit_rate(self):
        total = self.hits + self.misses
        return self.hits / total if total > 0 else 0.0
```

### مرحله 5: تخفیف تخفیف

ما با استفاده از نرخ پذیرش قابل تنظیم شبیه سازی طرح هدف تخفیف

```python
class DraftModel:
    def __init__(self, vocab_size, acceptance_rate=0.8):
        self.vocab_size = vocab_size
        self.acceptance_rate = acceptance_rate

    def generate(self, context, num_tokens):
        tokens = np.random.randint(0, self.vocab_size, size=num_tokens)
        return tokens

    def get_probs(self, context, token):
        probs = np.random.dirichlet(np.ones(self.vocab_size))
        return probs


class TargetModel:
    def __init__(self, vocab_size):
        self.vocab_size = vocab_size

    def get_probs(self, context, tokens=None):
        if tokens is not None:
            return [np.random.dirichlet(np.ones(self.vocab_size)) for _ in tokens]
        return np.random.dirichlet(np.ones(self.vocab_size))


def speculative_decode(draft_model, target_model, context, num_speculative=5,
                       draft_cost=1.0, target_cost=10.0, verify_cost=12.0):
    total_tokens = 0
    total_cost = 0.0
    accepted_counts = []
    context = list(context)

    max_tokens = 100

    while total_tokens < max_tokens:
        draft_tokens = draft_model.generate(context, num_speculative)
        total_cost += draft_cost * num_speculative

        target_probs = target_model.get_probs(context, draft_tokens)
        total_cost += verify_cost

        accepted = 0
        for i, token in enumerate(draft_tokens):
            draft_p = draft_model.get_probs(context + list(draft_tokens[:i]), token)
            target_p = target_probs[i]

            r = np.random.random()
            acceptance_prob = min(1.0, target_p[token] / (draft_p[token] + 1e-10))

            if r < draft_model.acceptance_rate:
                accepted += 1
                context.append(token)
                total_tokens += 1
            else:
                new_token = np.random.choice(draft_model.vocab_size, p=target_p)
                context.append(new_token)
                total_tokens += 1
                break

        accepted_counts.append(accepted)

        if accepted == num_speculative:
            bonus_probs = target_model.get_probs(context)
            bonus_token = np.random.choice(draft_model.vocab_size, p=bonus_probs)
            context.append(bonus_token)
            total_tokens += 1

    sequential_cost = total_tokens * target_cost
    return {
        "total_tokens": total_tokens,
        "speculative_cost": total_cost,
        "sequential_cost": sequential_cost,
        "speedup": sequential_cost / total_cost if total_cost > 0 else 1.0,
        "avg_accepted": np.mean(accepted_counts),
        "acceptance_rate": np.mean(accepted_counts) / num_speculative,
    }


def compare_speculation_strategies(vocab_size=1000, num_trials=20):
    results = {}

    for name, acceptance_rate, spec_tokens in [
        ("Draft-target (8B->70B)", 0.78, 5),
        ("EAGLE", 0.85, 6),
        ("N-gram", 0.50, 4),
        ("No speculation", 0.0, 0),
    ]:
        if spec_tokens == 0:
            results[name] = {
                "speedup": 1.0,
                "acceptance_rate": 0.0,
                "avg_accepted": 0.0,
            }
            continue

        trial_results = []
        for _ in range(num_trials):
            draft = DraftModel(vocab_size, acceptance_rate=acceptance_rate)
            target = TargetModel(vocab_size)
            context = list(np.random.randint(0, vocab_size, size=10))
            result = speculative_decode(draft, target, context, num_speculative=spec_tokens)
            trial_results.append(result)

        results[name] = {
            "speedup": np.mean([r["speedup"] for r in trial_results]),
            "acceptance_rate": np.mean([r["acceptance_rate"] for r in trial_results]),
            "avg_accepted": np.mean([r["avg_accepted"] for r in trial_results]),
        }

    return results
```

### 步骤 6: KV Cache حافظه پروفایلر

计算真实模型配置的 KV缓存 حافظه نیازها。

```python
MODEL_CONFIGS = {
    "Llama-3-8B": {
        "num_layers": 32, "num_kv_heads": 8, "head_dim": 128,
        "model_params_b": 8, "gqa": True,
    },
    "Llama-3-70B": {
        "num_layers": 80, "num_kv_heads": 8, "head_dim": 128,
        "model_params_b": 70, "gqa": True,
    },
    "Llama-3-405B": {
        "num_layers": 126, "num_kv_heads": 8, "head_dim": 128,
        "model_params_b": 405, "gqa": True,
    },
    "Mistral-7B": {
        "num_layers": 32, "num_kv_heads": 8, "head_dim": 128,
        "model_params_b": 7, "gqa": True,
    },
    "GPT-4-est": {
        "num_layers": 120, "num_kv_heads": 96, "head_dim": 128,
        "model_params_b": 1800, "gqa": False,
    },
}


def kv_cache_memory(config, seq_len, dtype_bytes=2):
    per_token = 2 * config["num_layers"] * config["num_kv_heads"] * config["head_dim"] * dtype_bytes
    total = per_token * seq_len
    return {
        "per_token_bytes": per_token,
        "per_token_kb": per_token / 1024,
        "total_bytes": total,
        "total_mb": total / (1024 ** 2),
        "total_gb": total / (1024 ** 3),
    }


def memory_budget(config, gpu_memory_gb, model_dtype_bytes=2, kv_dtype_bytes=2):
    model_memory_gb = config["model_params_b"] * 1e9 * model_dtype_bytes / (1024 ** 3)
    overhead_gb = gpu_memory_gb * 0.1
    available_for_kv = gpu_memory_gb - model_memory_gb - overhead_gb

    if available_for_kv <= 0:
        return {"error": "Model does not fit in GPU memory", "model_memory_gb": model_memory_gb}

    per_token = 2 * config["num_layers"] * config["num_kv_heads"] * config["head_dim"] * kv_dtype_bytes
    max_tokens = int(available_for_kv * (1024 ** 3) / per_token)

    return {
        "gpu_memory_gb": gpu_memory_gb,
        "model_memory_gb": round(model_memory_gb, 1),
        "overhead_gb": round(overhead_gb, 1),
        "available_for_kv_gb": round(available_for_kv, 1),
        "max_total_tokens": max_tokens,
        "max_users_at_2k": max_tokens // 2048,
        "max_users_at_4k": max_tokens // 4096,
        "max_users_at_32k": max_tokens // 32768,
    }
```

## استفاده کن

استفاده از vLLM:

```python
from vllm import LLM, SamplingParams

llm = LLM(
    model="meta-llama/Meta-Llama-3-70B-Instruct",
    tensor_parallel_size=4,
    enable_prefix_caching=True,
    max_model_len=8192,
    gpu_memory_utilization=0.9,
)

params = SamplingParams(temperature=0.7, max_tokens=256)
outputs = llm.generate(["Explain inference optimization in one paragraph."], params)
```

استفاده از SGLang انجام پیشگویی پیشگویی + ساختاری خروجی:

```python
import sglang as sgl

@sgl.function
def classify(s, text):
    s += sgl.system("You are a classifier. Output JSON only.")
    s += sgl.user(f"Classify this text: {text}")
    s += sgl.assistant(sgl.gen("result", regex=r'\{"label": "(positive|negative|neutral)"\}'))

runtime = sgl.Runtime(model_path="meta-llama/Meta-Llama-3-70B-Instruct", tp_size=4)
sgl.set_default_backend(runtime)

results = classify.run_batch([
    {"text": "This product is amazing!"},
    {"text": "Terrible experience."},
    {"text": "It was okay I guess."},
])
```

استفاده از TensorRT-LLM:

```python
import tensorrt_llm
from tensorrt_llm.runtime import ModelRunner

runner = ModelRunner.from_dir("./llama-70b-trt-engine/", rank=0)

outputs = runner.generate(
    batch_input_ids=[tokenizer.encode("Explain KV caching.")],
    max_new_tokens=256,
    temperature=0.7,
)
```

## تحویلش بده

本课产 出:
- `outputs/skill-inference-optimization.md`-- یک مهارت برای تشخیص و بهینه سازی LLM نتیجه گیری خدمت

## تمرین

1. 修改 KV cache profile, compare FP16 vs FP8 vs INT4 KV cache quantization。 برای زمینه 4K 下的 Llama 3 70B, محاسبه هر گونه تنظیمات در 4xA100-80GB بالا بزرگترین并发用户数。 KV quantization تا INT4  باید حدود اجازه دهد ظرفیت کاربر افزایش 4 برابر。

2. 扩展連続批发 模拟器,以跟踪 GPU استفاده(هر مرحله 被填满的批发槽比例) ・对静态 和连续批发 分别绘制利用时间,其中 50 个请求的输出长度服从Paretone分布(形=1.5 ,规模=20) ・連続批发 应保持>80% استفاده。

3. 实现 یک گروه-پرسش توجه ((GQA) نسخه KV کش، از جمله `num_kv_heads < num_query_heads`◊Llama 3 70B استفاده از 64 个查询头, اما فقط 8 个 KV头――计算对完整多头关注的内存节省(KV缓存尺寸 减少8倍)。

4. 构建一个使用 LRU اخراج پیش پیشگویی缓存──将 max_entries 设置为500,并生成 1,000 个请求,其中 60% 共享 5 个常见前置之一──测量击率 并与无限缓存比较──使用良好的驱逐时,hit rate 应保持在 55% 以上──

5. 扩展 قیاسات رمزگذاری 模拟器,实现 tree-based speculation(EAGLE-2 风格) ―― نه单条 K 个草案 توکن های链, بلکه تولید کاندید درخت ((مثلا هر 3 لایه هر 2 شاخه = 8 个叶片 کاندید) ⋅比较 هر دور تایید 接受的全部代币与线性 قیاسات تفاوت ⋅

## 关键术语

| Term | 人们怎么说 | 它实际意味着什么 |
|------|----------------|----------------------|
| Prefill | "Processing the prompt" | 在所有输入 tokens 上并行计算 attention -- compute-bound，因为完整 matrix multiplication 会让 GPU cores 保持忙碌 |
| Decode | "Generating tokens" | 每次 forward pass 产生一个 token，每次都读取完整 model weights -- memory-bound，因为 compute 会在下一批 weights 到达前完成 |
| KV cache | "Caching attention states" | 存储所有 previous tokens 的 key 和 value projections，使它们不会在每个 decode step 被重新计算 -- 用 memory 换 compute |
| Continuous batching | "Dynamic batching" | 在任何请求完成后立即将新请求插入 running batch，每个 decode iteration 都进行评估，而不是等待整个 batch |
| PagedAttention | "Virtual memory for KV cache" | 用固定大小 pages 而不是 contiguous blocks 分配 KV cache，消除 memory fragmentation，并为 shared prefixes 启用 copy-on-write |
| Speculative decoding | "Draft and verify" | 使用快速 draft model 提出多个 tokens，然后在一次 target model forward pass 中全部验证 -- 数学上精确，2-3 倍 speedup |
| EAGLE | "Self-speculative decoding" | 一种 speculative decoding 变体，在 target model 自身的 hidden states 上训练 lightweight head，相比独立 draft model 获得更高 acceptance rates |
| Prefix caching | "Reusing system prompt KV" | 为 common prefixes（system prompts、few-shot examples）存储已计算的 KV cache entries，并跨请求复用它们以跳过冗余 prefill |
| Ops:byte ratio | "Arithmetic intensity" | Compute operations 与读取的 memory bytes 之比 -- 决定 workload 是 compute-bound（高 ratio）还是 memory-bound（低 ratio） |
| Time to first token | "TTFT" | 从接收请求到产生第一个输出 token 的延迟 -- 对于长 prompts，主要由 prefill time 主导 |

## 延伸阅读

- Kwon et al., " مدیریت حافظه موثر برای مدل زبان بزرگ با PagedAttention خدمت" (2023) -- 介绍 vLLM مقاله مدیریت cache KV صفحه ای,如今它已成为推断服务的行业标准
- لیویاتان و همکارانش، "تفرقه سریع از ترانسفارمر ها از طریق کدگذاری حدس زدنی" (2023) -- مقاله اساسی، اثبات پیش نویس-تحقق حدس زدنی در تحقق 2-3 برابر سرعت در عین حال، تولید خواهد شد توزیع دقیق مدل هدف
- لی و همکارانش، "ایگل: نمونه گیری حدس زدنی نیاز به بازبینی عدم قطعیت ویژگی ها" (2024) -- 通过在目标 مدل 自身特征 上训练头,而不是使用独立草案模型,获得更高接受率
- ژینگ و همکارانش، "SGLang: اجرای موثر برنامه های مدل زبان ساختاری" (2024) -- 介绍 برای استفاده از پیشگویی کیشینگ RadixAttention، و همچنین برای استفاده از برنامه های LLM چند تماس
- ویلیامز و همکاران، "پشت: یک مدل عملکرد بصری با بینش برای معماری های چند هسته ای" (2009) - کاغذ اصلی سقف، شکل گیری شده برای استفاده در استدلال در مورد گلوچه های محاسبات در مقابل حافظه
