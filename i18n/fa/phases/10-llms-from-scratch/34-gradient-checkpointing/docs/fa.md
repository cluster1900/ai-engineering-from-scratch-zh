# کنترل درجه بندی و بازرس فعال سازی

> 梯度检查点(Gradient Checkpointing) یک تکنیک ذخیره سازی است که تمرین می کند تا در زمان پیشروی انتشار فقط بخش فعال کننده میانجی را حفظ کند، در حالی که در زمان برعکس انتشار، باقیمانده فعال کننده را دوباره محاسبه کند. در این درس، شما با استفاده از NumPy 梯度检查点 را به کار می آورید، با مدل هزینه با یک تخمین ذخیره سازی، تجزیه و تحلیل کنید که کدام بخش ارزش بازبینی دارد.

**Type:** Build
**语言:**پیتون ((با فلش نومیزی، انتخاباتی)
**前置要求:**مرحله 10 درس 04 (پرو آموزش مینی GPT) ، مرحله 10 درس 05 (اسکالینگ و توزیع)
**Time:** ~70 分钟

## 问题

訓練 ترانسفورماتور 会为每一层保存后退 中需要求导的每个操作的输入:注意输入、Q/K/V投影、软max 输出、FFN 输入、规范 输出,以及残存流──对隐藏尺寸为`d`طول دنباله 为`L`、بچ برای `B`در هر طبقه، تقریباً در هر طبقه`12 * B * L * d`个浮点数――

برای`d=8192, L=8192, B=1`در BF16 下 1.6 GB / لایه. در یک مدل 64 لایه فعال شدن ارزش 103 GB است. این هنوز به اندازه میکروباتچ نیست. همچنین هیچ اضافه شده توجه نرم حداکثر میانگین است.`L^2`),更没有计入 Tensor-parallel جزئي نسخۀ

این دو طرفه حساب:BF16 وزنه ها به همراه حالت بهینه سازی ممکن است به 80GB وارد شود، اما ارزش فعال سازی باعث می شود که شما از محدودیت فراتر بروید.

朴實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實實

## 概念

### عقب نشینی  نیاز واقعی چیست

`output = layer(input)`✿ عقب برگردم 想要 `grad_input`و`grad_params`برای محاسبه آنها نیاز به:

- `input`(برای محاسبه در سطح آنلاین)`grad_params = input.T @ grad_output`)
- برخی از مقدار متوسط هدایت فعال (RELU/GELU/softmax)

به جلو مرور کن 会在 اوتوگراد گراف 中自动保存这些内容──每个 `tensor.retain_grad()`و هرکدام از اون ها که نیاز به وارد شدن دارن، یک اقتباس رو نگه می دارن.

### 朴素 تمام چکپوینت

شبکه رو از هم جدا کن`N`个段ments──forward 期间, فقط ذخیره *input*──当后退时 需要中间量时,重新运行该段的前行通过 来物化它们,然后再求导──

نمونه: 32 لایه ترانسفورماتور را به 32 بخش تقسیم کنید، هر بخش یک لایه است.

- حافظه:32 个 لایه ورودی ((小) نسبت به 32 *( هر لایه حجم فعال سازی)
- 额外计算: هر بخش 额外 1 بار پیش، یا هم مجموع FLOPs پیش 约 افزایش 33% است 由于 عقب است 2x پیش، مرحله کامل از 1 + 2 = 3 个单位 به 1 + 1 + 2 = 4 个单位) 

این اولین برنامه Chen et al. 2016 بود: هر`sqrt(L)`层放一个检查点,以平衡 حافظه和计算.$L=64$،就是 8 نقطه بازرسی

### چکپوینت انتخابی (کورتیکانتی 2022)

تمام هزینه های فعال کردن یکسان نیست. توجه نرم است.`B*L*L*heads`,并随序列长度 *二次* 增长。FFN فعال سازی پنهان 是 `B*L*4d`, , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , , ,

چکپینت انتخابی می تواند ارزش فعال هزینه ذخیره سازی را پایین نگه دارد، فقط بخش گران قیمت را دوباره محاسبه می کند.$O(L^2)$حافظه

میگاترون کور به طور کلی به عنوان یک بازتعداد فعال سازی انتخابی استفاده می شود. بیشتر تمرینات مرز 2024+ از آن استفاده می کنند.

### تخلیه

重新计算的替代方案: در پیش و عقب 之间把激活值传到CPU RAM――它需要PCIe带宽;当空带宽的收益高于重现化 成本时很有用――混合策略很常见: برخی لایه های چک پوائنٹ, برخی دیگر تخفیف――

FSDP2 خواهد شد تخلیه 作为一等选项提供──当GPU受记忆 限制,但CPU-GPU انتقال 还有余量时,

### مدل هزینه را دوباره محاسبه کنید

هر`k`.مرحله ي بازرسي`L`层时,朴素 چکپوائنٹنگ  FLOPs:

```
flops_fwd_normal = L * f_layer
flops_bwd_normal = 2 * L * f_layer
flops_total_normal = 3 * L * f_layer

flops_fwd_ckpt = L * f_layer
flops_recompute = L * f_layer  # one extra forward per layer in the segment
flops_bwd_ckpt = 2 * L * f_layer
flops_total_ckpt = 4 * L * f_layer
overhead = 4 / 3 - 1 = 0.33 = 33%
```

با استفاده از چک پوائنٹنگ انتخابی، شما فقط هسته توجه را دوباره محاسبه می کنید، نه کل لایه:

```
flops_recompute_selective = L * f_attention ~= L * f_layer * 0.15
overhead_selective = (3 + 0.15) / 3 - 1 = 0.05 = 5%
```

### مدل ذخیره حافظه

حجم فعال کردن هر لایه:`A`✿ برای`L`层، حافظه فعال سازی:`L * A`

نقطه کنترل کامل (قطعه اندازه 1):只保存 `L * input_volume`(برای استاندارد ترانسفورمتر 约为 `L * 1/10 A`.¬ 节省约`9 * L * A * 1/10`

هر`k`مرحله ي بازرسي`L/k * A`, دوباره به بخش فعال داخل`k-1`层的量――

وقتی`k = sqrt(L)`时, حافظه و هزینه های بازرس`sqrt(L)`缩放، این بهترین وزن لایه های هزینه ی یکسانی است.

### چه وقت نیست که چکپوینت

- مرحله لوله در میان طبقه های داخلی پرواز شده است.
- اگر اولین و آخرین لایه ها بر اساس محاسبه این مرحله هستند، در ترانسفورماتورها بسیار کمی دیده می شوند، پس از بازرسی آنها را مشاهده نکنید.
- 已使用 FlashAttention的注意内核:Flash 已会快速重新计算软max,因此额外的层级检查点叠加收益很小──

### الگوهای پیاده سازی

1. **Function wrapper：**استفاده کن`torch.utils.checkpoint.checkpoint(fn, input)`فقط يه بخش رو بسته بندي کن`input`، در زمان عقب دوباره تمام مطالب ديگر را محاسبه کن

2. **Decorator-based：**لایه ها را به عنوان نقطه بازرسی مشخص کنید؛ مربی در زمان تنظیم تصمیم می گیرد که کدام بخش ها بسته بندی می شوند.

3. **Manual explicit recompute：**خودم编写 پشت سر گذر,调用自定义的 `recompute_forward`, با استفاده از ذخیره ورودی  کاپی کردن به جلو

三者给出的 عملکردی نتیجه 相同── 包装器 是标准习惯用法──

### با TP / PP / FP8 تعامل

- **Tensor parallel：**ورودی های نقطه بازرسی در زمان بازرس باید جمع آوری یا بازپسگیری شوند؛ نیاز به پردازش هزینه های ارتباطی دارد.
- **Pipeline parallel：**نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد نماد
- **FP8 recompute：**محاسبه مجدد  دوران بروزرسانی تاریخچه های amax  باید با مقیاس اولیه پیش رو مطابقت داشته باشد، در غیر این صورت مقیاس FP8 会漂移── اکثر چارچوب ها 会 snapshot scale──


```figure
activation-recompute
```

## ساختش

### 步骤 1: مدل بازی با قطعات

```python
import numpy as np


def linear_forward(x, w, b):
    return x @ w + b


def relu(x):
    return np.maximum(x, 0)


def layer_forward(x, w1, b1, w2, b2):
    h = relu(linear_forward(x, w1, b1))
    return linear_forward(h, w2, b2)


def model_forward(x, params):
    activations = [x]
    h = x
    for w1, b1, w2, b2 in params:
        h = layer_forward(h, w1, b1, w2, b2)
        activations.append(h)
    return h, activations
```

### مرحله 2: نیاز به تمام فعال سازی ها

```python
def model_backward(grad_output, activations, params):
    grads = [None] * len(params)
    g = grad_output
    for i in range(len(params) - 1, -1, -1):
        w1, b1, w2, b2 = params[i]
        x_in = activations[i]
        h_pre = linear_forward(x_in, w1, b1)
        h = relu(h_pre)
        gh = g @ w2.T
        gw2 = h.T @ g
        gb2 = g.sum(axis=0)
        g_pre = gh * (h_pre > 0)
        gx = g_pre @ w1.T
        gw1 = x_in.T @ g_pre
        gb1 = g_pre.sum(axis=0)
        grads[i] = (gw1, gb1, gw2, gb2)
        g = gx
    return g, grads
```

### 步骤 3: چک پوند-هر-ک حافظه

```python
def model_forward_checkpointed(x, params, k=4):
    saved_inputs = [x]
    h = x
    for i, (w1, b1, w2, b2) in enumerate(params):
        h = layer_forward(h, w1, b1, w2, b2)
        if (i + 1) % k == 0:
            saved_inputs.append(h)
    return h, saved_inputs


def model_backward_checkpointed(grad_output, saved_inputs, params, k=4):
    grads = [None] * len(params)
    g = grad_output
    segments = [(j * k, min((j + 1) * k, len(params))) for j in range(len(saved_inputs))]
    for seg_idx in range(len(saved_inputs) - 1, -1, -1):
        start, end = segments[seg_idx]
        if start >= end:
            continue
        x_in = saved_inputs[seg_idx]
        _, seg_acts = model_forward(x_in, params[start:end])
        g, seg_grads = model_backward(g, seg_acts, params[start:end])
        for j, gr in enumerate(seg_grads):
            grads[start + j] = gr
    return g, grads
```

### 步骤 4: مدل هزینه

```python
def checkpoint_cost(n_layers, segment_size, flops_per_layer=1.0):
    fwd = n_layers * flops_per_layer
    recompute = n_layers * flops_per_layer
    bwd = 2 * n_layers * flops_per_layer
    return {
        "fwd": fwd,
        "recompute": recompute,
        "bwd": bwd,
        "total": fwd + recompute + bwd,
        "overhead_vs_no_ckpt": (fwd + recompute + bwd) / (fwd + bwd) - 1.0,
    }


def selective_checkpoint_cost(n_layers, attention_fraction=0.15,
                              flops_per_layer=1.0):
    fwd = n_layers * flops_per_layer
    recompute = n_layers * attention_fraction * flops_per_layer
    bwd = 2 * n_layers * flops_per_layer
    return {
        "fwd": fwd,
        "recompute": recompute,
        "bwd": bwd,
        "total": fwd + recompute + bwd,
        "overhead_vs_no_ckpt": (fwd + recompute + bwd) / (fwd + bwd) - 1.0,
    }
```

### 步骤 5:تقدیر حافظه

```python
def activation_memory_mb(n_layers, hidden=8192, seq=8192,
                        batch=1, bytes_per_value=2):
    per_layer = 12 * batch * seq * hidden * bytes_per_value
    return n_layers * per_layer / 1e6


def memory_after_checkpoint(n_layers, segment_size, hidden=8192,
                           seq=8192, batch=1, bytes_per_value=2):
    n_seg = max(1, n_layers // segment_size)
    saved = (n_seg + segment_size) * 1 * batch * seq * hidden * bytes_per_value
    return saved / 1e6
```

### 步骤 6: اندازه بهینه بخش

```python
def optimal_segment(n_layers):
    return int(round(np.sqrt(n_layers)))
```

### 步骤 7: تصمیم گیری در نقطه بازرسی انتخاب

```python
def should_recompute(layer_type, activation_bytes, recompute_flops_ratio):
    if layer_type == "attention" and activation_bytes > 100 * 1e6:
        return True
    if layer_type == "ffn" and activation_bytes > 500 * 1e6:
        return recompute_flops_ratio < 0.1
    return False
```

## استفاده کن

- **torch.utils.checkpoint**:`from torch.utils.checkpoint import checkpoint`,PyTorch 中的规范包装──它包裹一个函数;只保存输入,然后倒后重新计算──
- **Megatron-Core activation recomputation**: حمایت`selective``full`و`block`روش ها: شیوه های استاندارد آموزش مرز 2024+
- **FSDP2 offload**:FSDP2 中中 `module.to_empty(device="cpu")`配合 `offload_policy`، به جای دوباره محاسبه کردن ، فعال سازی ها رو به CPU منتقل ميکنه
- **DeepSpeed ZeRO-Offload**: برای استفاده از حالت های بهینه سازی و فعال سازی CPU، با چکپینت 互补──

## تحویلش بده

本课会产出 `outputs/prompt-activation-recompute-policy.md`, این یک پرامپت است: آن را دریافت مدل شما تنظیمات (طبقات  پوشیده  دنباله  دسته) و قابل استفاده حافظه GPU,并输出 طبقه به طبقه تنظیم مجدد سیاست (هیچ / انتخابی / کامل / تخلیه)

## تمرین

1. 验证正确性――运行 `model_forward`+ `model_backward`(کاملا فعال شدن)对比 `model_forward_checkpointed`+ `model_backward_checkpointed`(قطعات) ・ گرادینت های پارامتر باید در دقت ماشین آلات 下完全一致。

2. اندازه قطعه 扫描`k`، از 1 تا`L`❖ نقشه برداری FLOP و حافظه٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

3. 实现 چکپینت انتخابی: ذخیره ورودی ماژول توجه، اما نه ذخیره میان میان مقدارها. برای مدل 32 لایه seq=8192، اندازه گیری نسبت به FLOP overhead از چکپینت کامل لایه.

4. 添加脱载──把段输入 保存到一个模拟的 CPU缓冲((一个单独的列表)──将 PCIe带宽作为字节/时间 测量,并找出脱载与重计算之间的破解点──

5. بنچمارک یک تراسمور واقعی PyTorch,分别使用和不使用 `torch.utils.checkpoint`✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿`torch.cuda.max_memory_allocated`) و زمان قدم زدن

## 关键术语
| Term | 人们通常怎么说 | 它实际意味着什么 |
|------|----------------|----------------------|
| Gradient checkpointing | “通过重做 forward 节省 memory” | 只存储 segment inputs；在 backward 期间重新计算中间量，以获得支持 Gradient 的 tensors |
| Activation recomputation | “和 checkpointing 一样” | 同一技术在 HPC 语境下的名称 |
| Segment size (k) | “每个 checkpoint 包含多少层” | 其中间量被丢弃并一起 rematerialized 的层数 |
| Selective checkpointing | “Korthikanti 的技巧” | 只重新计算存储成本高的激活值（attention softmax）；保留低成本的部分 |
| Full checkpointing | “朴素版本” | 在每个 segment 中重新计算每层的中间量 |
| Block checkpointing | “Coarse-grained” | Checkpoint 整个 transformer blocks；粒度最大 |
| FLOP overhead | “compute 税” | 每 step 额外 FLOPs = (recompute FLOPs) / (fwd + bwd FLOPs)；朴素方案 33%，selective 方案 5% |
| Activation offload | “传到 CPU” | 在 forward->backward 之间把 activations 移到 CPU RAM；是 recompute 的替代方案 |
| sqrt-L rule | “经典最优解” | 对于 uniform-cost layers，最优 checkpoint spacing 是 $\sqrt{L}$ 层 |
| Attention-softmax volume | “O(L^2) 问题” | $L^2 \cdot \text{heads} \cdot \text{batch}$ 个浮点数；在长 context 下主导 activation memory |

## 延伸阅读
- [Chen et al., 2016 -- "Training Deep Nets with Sublinear Memory Cost"](https://arxiv.org/abs/1604.06174)-- در اصل شکل گیری در حال بررسی گرادینت
- [Korthikanti et al., 2022 -- "Reducing Activation Recomputation in Large Transformer Models"](https://arxiv.org/abs/2205.05198)-- فعال سازی انتخابی محاسبه مجدد و تحلیل هزینه های شکل گیری
- [Pudipeddi et al., 2020 -- "Training Large Neural Networks with Constant Memory using a New Execution Algorithm"](https://arxiv.org/abs/2002.05645)-- 通过 حالت برگشت بازتاب ماده 实现 یک رویکرد مستقل حافظه
- [Ren et al., 2021 -- "ZeRO-Offload: Democratizing Billion-Scale Model Training"](https://arxiv.org/abs/2101.06840)-- مقیاس پایین فعال کردن تخلیه
- [PyTorch torch.utils.checkpoint docs](https://pytorch.org/docs/stable/checkpoint.html)-- 标准 API
- [Megatron-Core activation recomputation documentation](https://docs.nvidia.com/nemo-framework/user-guide/latest/nemotoolkit/features/memory_optimizations.html)-- انتخابی٬ کامل و حالت بلاک
