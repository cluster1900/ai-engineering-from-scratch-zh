# مقیاس بندی: آموزش توزیع شده ̊FSDP ̊ سرعت عمیق

> مدل 124M شما در یک بلاک GPU آموزش کامل شده است. در حال حاضر آزمایش 70 میلیارد دگرگونی است.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 10, Lesson 04 (Pre-Training a Mini GPT)
**Time:** ~120 minutes

## هدف یادگیری
- 解释三种平行性 (Data、Tensor、Pipeline) و همچنین بر اساس اندازه مدل و اندازه گروه تصمیم گیری در مورد زمان نیاز به استفاده از آنها
- استفاده از PyTorch DDP 实现 آموزش موازی داده ها و در یک مرحله بین چندین بلاک GPU
- 计算给定模型规模的显存预算(وزن + حالت بهینه سازی + گرادیانت + فعال سازی) برای تعیین حداقل نیاز به سخت افزار
- 配置 FSDP یا مراحل ZeRO DeepSpeed، حالت مدل را به چندین بلاک GPU تقسیم کنید، تا ظرفیت بیشتری از مدل های ذخیره شده را داشته باشد

## 问题
یک مدل 7B 参数 با استفاده از FP16 时, فقط وزنه ها نیاز به 14GB── آدم بهینه سازی می شود برای هر参数 اضافی ذخیره دو副本 ((اولین لحظه و دوم لحظه تخمین)── این نیز نیاز به 28GB── در زمان پخش √√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√

یه کدوم از اینویڈیا A100 با 80 گیگابایت ذخیره شده

80GB در میان 56GB است. تنها 24GB باقی مانده است. برای فعال سازی ها، یعنی میانگین محاسبه شده در طول گذراندن به جلو، آنها باید تا پس از گسترش استفاده شوند. برای 2048-توکین ترتیب و 4096 مدل بعدی، فعال سازی های یک لایه حدود 64MB استفاده می شود. 32 لایه به هر نمونه نیاز دارند. 2GB. اندازه دسته برای 8 زمان نیاز به 16GB.

现在试试 70B 参数――仅重:FP16 下 140GB――单块GPU 放不下――你至少需要2块A100(2 x 80GB = 160GB)才能只放下重――加上优化状态和梯度,需要的GPU 远不止这些:最低3+块,实际上通常取决于碎片化策略,需要8-16块――

Llama 3 405B استفاده از 16,384 بلاک NVIDIA H100 GPUs  آموزش。 این آموزش عملیاتی تخمین زده هزینه حدود 1 میلیارد دلار محاسبه 成本。DeepSeek V3 通过 معماری پیچیده تر(مکسور کارشناسان به معنای هر توکن فقط یک بخش کوچک از پارامتر را فعال می کند) و بهره وری آموزش، با حدود 560 میلیون دلار آموزش یک مدل قابل مقایسه。

در این دوره معرفی کنید که آموزش در مقیاس بزرگ ممکن است چهار استراتژی: موازی داده ها٬ موازی تنسور٬ موازی پایپلین و موازی داده های کاملاً شکسته٬ شما ابتدا با استفاده از خالص پایتون 模拟 هر یک از استراتژی ها، درک میکانیسم آن، سپس دوباره با چارچوب آموزش توزیع شده تماس بگیرید٬

## 概念
### چرا باید توزیع شود

در زیر، محاسبه ی زنده ی واقعی مدل است. هر عدد به صورت محاسبه ای به دست آمده است. نه به عنوان یک تخمین.

| Model | Params | Weights (FP16) | Adam States | Gradients (FP16) | Total (no activations) |
|-------|--------|----------------|-------------|------------------|----------------------|
| GPT-2 Small | 124M | 248 MB | 992 MB | 248 MB | 1.5 GB |
| Llama 3 8B | 8B | 16 GB | 64 GB | 16 GB | 96 GB |
| Llama 3 70B | 70B | 140 GB | 560 GB | 140 GB | 840 GB |
| Llama 3 405B | 405B | 810 GB | 3,240 GB | 810 GB | 4,860 GB |

آدم ایالت 这一列才是真正的显存杀手──亚当会为每个参数存储运行平均 (m) 和运行变量 (v),两者都是FP32──对于70B 模型,这就是70B x 4 bytes x 2 = 560GB──只有优化器就需要七块A100──

单块H100 有80GB──Llama 3 405B حداقل نیاز به 61块H100 才能容纳重量、优化器和梯度──加上激活,数量还会继续增加──Meta 使用 16,384块GPU 不是因为他们想这样,而是因为他们必须这样──

### موازی داده ها

آخرین راهبرد ساده توزیع شده بود.                                                                                                                                                                                                                                                           

**优点：**تولید نزدیک به گسترش خطی: N 块 GPU هر مرحله پردازش N 倍数据: ارتباطات فقط به متوسط گرادیانت محدود می شود و می تواند با محاسبه تعکوب شود.

**缺点：**هر بلوک GPU دارای مدل کامل٬ حالت بهینه سازی و گرادیان است٬ برای مدل 70B٬ هر بلوک GPU نیاز به 840GB دارد٬ موازی داده ها به میزان ذخیره سازی یک بلوک GPU کاهش نمی دهد٬ این تنها زمان تمرین را کوتاه می کند٬

**计算：**اندازه دسته موثر = per_gpu_batch_size x N。 برای N=64 بلاک GPU 且 per-GPU batch 为 16, موثر دسته 为 1,024。Llama 3 استفاده از اندازه دسته موثر در هر مرحله 16000000 توکن است。

```mermaid
graph TD
    subgraph DataParallel["Data Parallelism (N=4 GPUs)"]
        B["Full Batch\n(1024 samples)"] --> S["Split"]
        S --> G1["GPU 1\nFull Model Copy\n256 samples"]
        S --> G2["GPU 2\nFull Model Copy\n256 samples"]
        S --> G3["GPU 3\nFull Model Copy\n256 samples"]
        S --> G4["GPU 4\nFull Model Copy\n256 samples"]
        G1 --> AR["AllReduce\nAverage Gradients"]
        G2 --> AR
        G3 --> AR
        G4 --> AR
        AR --> U["Update\n(identical on all GPUs)"]
    end

    style B fill:#1a1a2e,stroke:#e94560,color:#fff
    style G1 fill:#1a1a2e,stroke:#0f3460,color:#fff
    style G2 fill:#1a1a2e,stroke:#0f3460,color:#fff
    style G3 fill:#1a1a2e,stroke:#0f3460,color:#fff
    style G4 fill:#1a1a2e,stroke:#0f3460,color:#fff
    style AR fill:#1a1a2e,stroke:#51cf66,color:#fff
    style U fill:#1a1a2e,stroke:#51cf66,color:#fff
```

### موازی تنسور

یک لایه را به چندین GPU تقسیم کنید. یک بار ضرب ماتریکس به چندین GPU تقسیم می شود.

考虑 feedforward layer 中一个形 为 (8192, 8192) وزن ماتریس ⋅ استفاده از 4-way tensor parallelism ⋅ هر بلوک GPU ⋅ دارای یک (8192, 2048) شارت ⋅ هر بلوک GPU با استفاده از输入乘以自己的 شارت,产生一个部分结果──部分结果会被组合(通过全减或全集)生成完整输出──

**优点：** کاهش وزن هر بلوک GPU 显存占用。 یک مدل 70B 拆分到 8 بلوک GPU 上, به این معنی که هر بلوک GPU  دارای وزن حدود 8.75B 参数 است٬٬

**缺点：**هر لایه بعد از آن نیاز به GPU های سریع 间通信 دارد. هر لایه بعد از آن تمام کاهش می یابد. تاخیر افزایش می یابد. این در NVLink است.

**真实用法：**میگاترون-LM  افتتاح کرد تانسور موازی٬ Llama 3 405B در هر نقطه با استفاده از 8-راه تانسور موازی٬

### موازی خط لوله

按层 拆分模型。GPU 1 运行层 1-8。GPU 2 运行层 9-16。GPU 3 运行层 17-24。GPU 4 运行层 25-32。数据流经管道:GPU 1 计算自己的层并把激活 发送给 GPU 2,GPU 2 计算自己的层 后发送给 GPU 3,依此类推──

**优点：**GPU 间通信极少, فقط انتقال لایه 边界处的激活;相比梯度或重量,这些数据很小.

**缺点：**حباب های لوله ای ⋅ زمانی که GPU 4 در حال محاسبه عبور جلو از دسته کوچک 1 است، GPU 1、2、3 در حال خالی است.

**GPipe and PipeDream**通过把批发 拆成微批 来解决泡 问题──GPU 1 一完成微批发 1 的前进,就开始处理微批发 2──这让不同的管道阶段的计算发生重叠──使用M 个微批发 和 N 个阶段时,泡 降为 (N-1) /M──N=4阶段、M=16微批发时,泡为 3/16 = 18.75% اوقات بیکار――

### FSDP: داده های کاملاً پاره شده در موازی

FSDP ترکیب قابلیت گسترش و قابلیت ذخیره سازی پارلالیسم داده ها را با شیردینگ ترکیب می کند. هر بلوک GPU دیگر کپی کامل مدل را ندارد، بلکه فقط دارای پارامترهای 1/N، گرادینت ها و حالت های بهینه سازی است.

قبل از اينکه يه لايه از اين اتفاقات پيش بياد، FSDP اجرا ميکنه**all-gather**، تمام پارامترهای کامل GPU را جمع آوری کنید  به خاطر ذخیره سازی هر بلاک GPU را. پس از گذراندن به جلو، هر بلاک GPU پارامترهای غیر بومی را رها کند. در طول مدت عقب، همه را دوباره اجرا کنید تا به طور مجدد برای استفاده از پارامترهای ترازح ترازح استفاده کنید. پس از گذراندن به عقب،**reduce-scatter**به قسمت های gradient تقسیم کنید، اجازه دهید هر کلوپ GPU فقط gradients 1/N را ذخیره کند.

**70B 模型在 8 块 GPU 上的计算：**

| Component | Without FSDP | With FSDP |
|-----------|-------------|-----------|
| Weights (FP16) | 140 GB per GPU | 17.5 GB per GPU |
| Adam States (FP32) | 560 GB per GPU | 70 GB per GPU |
| Gradients (FP16) | 140 GB per GPU | 17.5 GB per GPU |
| **Total** | **840 GB per GPU** | **105 GB per GPU** |

 بدون FSDP 时,你无法把70B 模型放进单块80GB GPU. 后使用8块 GPU的FSDP,每块 GPU使用105GB,等等,这仍然放不下. 您至少需要16块 GPU 才能让每块 GPU 低于80GB,或者将FSDP与激活检查点结合使用(后期重新计算激活,而不是存储它们) 

هزینه های ارتباطی بالاتر از موازی داده های وانیل است، زیرا هر لایه قبل از آن همه را به هم جمع آوری می کند.

```mermaid
graph TD
    subgraph FSDP["FSDP: Fully Sharded Data Parallel (4 GPUs)"]
        direction TB
        S["Model: 4 layers, sharded"]

        subgraph GPU1["GPU 1"]
            G1S["Shard: 1/4 params\n1/4 optimizer\n1/4 gradients"]
        end
        subgraph GPU2["GPU 2"]
            G2S["Shard: 1/4 params\n1/4 optimizer\n1/4 gradients"]
        end
        subgraph GPU3["GPU 3"]
            G3S["Shard: 1/4 params\n1/4 optimizer\n1/4 gradients"]
        end
        subgraph GPU4["GPU 4"]
            G4S["Shard: 1/4 params\n1/4 optimizer\n1/4 gradients"]
        end

        AG["All-Gather\n(reconstruct full params\nbefore each layer)"]
        FW["Forward Pass\n(full params temporarily)"]
        RS["Reduce-Scatter\n(distribute gradient shards\nafter backward)"]

        S --> GPU1
        S --> GPU2
        S --> GPU3
        S --> GPU4
        GPU1 --> AG
        GPU2 --> AG
        GPU3 --> AG
        GPU4 --> AG
        AG --> FW
        FW --> RS
    end

    style G1S fill:#1a1a2e,stroke:#0f3460,color:#fff
    style G2S fill:#1a1a2e,stroke:#0f3460,color:#fff
    style G3S fill:#1a1a2e,stroke:#0f3460,color:#fff
    style G4S fill:#1a1a2e,stroke:#0f3460,color:#fff
    style AG fill:#1a1a2e,stroke:#e94560,color:#fff
    style FW fill:#1a1a2e,stroke:#51cf66,color:#fff
    style RS fill:#1a1a2e,stroke:#e94560,color:#fff
```

### ژرو با سرعت عمیق

ZeRO (Zero Redundancy Optimizer) در مفهوم مشابه FSDP است، اما توسط مایکروسافت توسعه یافته است.

| Stage | Shards | Memory Savings | Communication |
|-------|--------|---------------|---------------|
| ZeRO-1 | 仅 Optimizer states | ~4x reduction | 与 data parallel 相同 |
| ZeRO-2 | + Gradients | ~8x reduction | 略多 |
| ZeRO-3 | + Parameters | ~Nx reduction (N GPUs) | 每层 All-gather |

ZeRO-3 等价于 FSDP──命名不同,机制相同──DeepSpeed 证明这个概念后,PyTorch 添加了FSDP 作为原生实现──

DeepSpeed همچنین ZeRO-Offload را معرفی کرد. این برنامه ها با سرعت محاسبه برای تغییر ظرفیت ذخیره سازی استفاده می شود. عملیات های خارج شده به سرعت، اما می توانند GPU را آزاد کنند.

### آموزش دقیق مخلوط

现代训练会同时使用多种浮点格式:

- **Forward pass**:FP16 یا BF16 ((16-bit) ✿显存是FP32的一半✿ ماتمول ها در هسته تنسور بالا运行速度快2倍✿
- **Master weights**:FP32(32 بیت) ―― توسط بهینه سازی 维护، برای استفاده در دوران بروزرسانی وزن 保持 عددی ارزش دقت。
- **Loss scaling**در گذرۀ عقب پیش از دست دادن  ضرب یک عدد ثابت بزرگ، برای جلوگیری از فرادین FP16                                                                                                                                                                                                                                                   

BF16(Brain Float 16) دارای محدوده نمایان مشابه FP32 است، اما دقت کمتری دارد، اما 7 بیت مانتسا است، و FP32 23)。 آن بسیار کمی نیاز به مقیاس پذیری دارد، زیرا می تواند مقدار مشابه را نشان دهد。FP16 دارای 5 بیت نمایان و 10 بیت مانتسا است، می تواند مقدار بیشتری را نشان دهد، اما در سطح حدودی مقدار زیر جریان می یابد。

TPU های گوگل با استفاده از BF16٬ NVIDIA A100 و H100 هم زمان حمایت از FP16 و BF16٬ صنعت اساسا به BF16٬ به دلیل آن از بین بردن مشکلاتی که در مقیاس بندی از دست دادن آورده است٬ تغییر کرده است.

**7B 模型的显存对比：**

| Precision | Weights | Optimizer | Gradients | Total |
|-----------|---------|-----------|-----------|-------|
| FP32 everywhere | 28 GB | 56 GB | 28 GB | 112 GB |
| Mixed (BF16 + FP32 master) | 14 GB | 56 GB | 14 GB | 84 GB |

در این مدل، دقت مخلوط 省 28GB ⋅ حالت بهینه سازی  هنوز هم FP32 را حفظ می کند، این هم بیشتر مصرف ذخیره سازی است.

### میگاترون-LM با موازی 3D

واقعاً آموزش های بزرگ در مجموع سه توازگویی وجود دارد:

- **Data parallelism**跨节点组(扩展 اندازه دسته)
- **Tensor parallelism**در مرحله ي ديگه (در مرحله ي دوم)
- **Pipeline parallelism**跨节点 ((把 دسته های لایه 拆到多台机器)

لاما ۳۴۰۵ بی در ۱۶،۳۸۴ بلاک H100 上:
- هر节点内 8-راه تنسور موازی ((هر节点 8块 GPU)
- 跨节点 16 مسیر موازی لوله کشی ((16 مرحله لوله کشی))
- 余余维度上 128 راه موازی داده ها ((16,384 / 8 / 16 = 128)

این تجزیه 3D ((8 x 16 x 128 = 16,384) = روش گسترش به هزاران بلاک GPU است.

DeepSeek V3 از روش های مختلف استفاده کرده است. معماری متخصص آنها در هر توکن فقط 671B را فعال می کند. 37B را فعال می کند. این بدان معنی است که هر بلوک GPU فقط نیاز به محاسبه دارد.

```mermaid
graph TD
    subgraph ThreeD["3D Parallelism (Llama 3 405B)"]
        direction TB
        subgraph DP["Data Parallel (128-way)\nSplit batch across 128 groups"]
            subgraph PP["Pipeline Parallel (16-way)\nSplit layers across 16 stages"]
                subgraph TP["Tensor Parallel (8-way)\nSplit each layer across 8 GPUs"]
                    G1["GPU 1\nSlice of layers 1-N"]
                    G2["GPU 2\nSlice of layers 1-N"]
                    G8["GPU 8\nSlice of layers 1-N"]
                end
            end
        end
    end

    N1["Total: 8 x 16 x 128 = 16,384 GPUs"]

    style G1 fill:#1a1a2e,stroke:#0f3460,color:#fff
    style G2 fill:#1a1a2e,stroke:#0f3460,color:#fff
    style G8 fill:#1a1a2e,stroke:#0f3460,color:#fff
    style N1 fill:#1a1a2e,stroke:#e94560,color:#fff
```


```figure
paged-kv-cache
```

## ساختش
### 步骤 1: شبیه سازی موازی داده ها

قرار دادن یک دسته 拆到模拟的GPU 上。 هر بلوک GPU در شیش خود 上计算 پیش رفتن。平均gradients(((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((

```python
import numpy as np

def simulate_data_parallelism(data, num_gpus, model_fn):
    batch_size = len(data)
    shard_size = batch_size // num_gpus
    remainder = batch_size % num_gpus

    gpu_losses = []
    gpu_gradients = []

    offset = 0
    for gpu_id in range(num_gpus):
        extra = 1 if gpu_id < remainder else 0
        shard = data[offset:offset + shard_size + extra]
        offset += shard_size + extra

        loss, grad = model_fn(shard)
        gpu_losses.append(loss)
        gpu_gradients.append(grad)

    avg_loss = np.mean(gpu_losses)
    avg_gradient = np.mean(gpu_gradients, axis=0)

    return avg_loss, avg_gradient
```

در عمل، GPU NVIDIA 上会 با استفاده از کتابخانه NCCL، آن را به دست آورد حلقه همه کاهش: هر بلاک GPU قرار دادن خود را 1/N از گرادیان به GPU همسایه، از طرف دیگر همسایه GPU دریافت 1/N، از طریق N-1 步后، هر بلاک GPU 都拥有完整的平均――总通信量:2 x gradient_size x (N-1) /N،当 N 很大时接近 gradient size 的 2 倍――

### 步骤 2: شبیه سازی موازی تنسور

                                                                                                                                                                                                                                                              

```python
def simulate_tensor_parallelism(input_data, weight_matrix, num_gpus):
    d_in, d_out = weight_matrix.shape
    assert d_out % num_gpus == 0, f"d_out {d_out} not divisible by num_gpus {num_gpus}"
    shard_size = d_out // num_gpus

    partial_results = []
    for gpu_id in range(num_gpus):
        start = gpu_id * shard_size
        end = start + shard_size
        weight_shard = weight_matrix[:, start:end]

        partial = input_data @ weight_shard
        partial_results.append(partial)

    full_output = np.concatenate(partial_results, axis=-1)

    direct_output = input_data @ weight_matrix
    error = np.abs(full_output - direct_output).max()

    return full_output, error
```

خطا 应该严格为零((或机器epsilon) ―― تناظر تنسور در ریاضیات دقیق است، نتیجه ای که به وجود می آید با در یک بلوک GPU بالا محاسبه کامل ماتمل 相同──切分沿输出维度 进行, بنابراین هر بلوک GPU تولید ستون های مختلف قطعه, کنکاتیناسیون 会重建 کامل نتایج。

对于列平行线性层面 (切分输出维度),你执行 concatenate──对于列平行 (切分输入维度),你执行 sum── 在变压器 FFN 中,第一个线性扩展) 使用列平行,第二个线性合约) 使用列平行──这样可以避免两层之间一次全减──

### 步骤 3: شبیه سازی موازی لوله

قرار دادن لایه های مدل 拆到虚拟 GPU 上―― نشان دادن مشکل فقرات: مراحل اولیه 会在后续阶段 计算时处于空──

```python
def simulate_pipeline_parallelism(num_layers, num_stages, num_microbatches):
    layers_per_stage = num_layers // num_stages

    timeline = {}
    clock = 0

    for mb in range(num_microbatches):
        for stage in range(num_stages):
            start_time = max(
                timeline.get((stage, mb - 1, "fwd"), (0, 0))[1] if mb > 0 else 0,
                timeline.get((stage - 1, mb, "fwd"), (0, 0))[1] if stage > 0 else 0,
            )
            end_time = start_time + layers_per_stage
            timeline[(stage, mb, "fwd")] = (start_time, end_time)

    last_fwd_end = max(v[1] for v in timeline.values())

    for mb in range(num_microbatches - 1, -1, -1):
        for stage in range(num_stages - 1, -1, -1):
            deps = [last_fwd_end]
            if mb < num_microbatches - 1 and (stage, mb + 1, "bwd") in timeline:
                deps.append(timeline[(stage, mb + 1, "bwd")][1])
            if stage < num_stages - 1 and (stage + 1, mb, "bwd") in timeline:
                deps.append(timeline[(stage + 1, mb, "bwd")][1])
            start_time = max(deps)
            end_time = start_time + layers_per_stage
            timeline[(stage, mb, "bwd")] = (start_time, end_time)

    total_time = max(v[1] for v in timeline.values())
    compute_time = num_microbatches * num_stages * layers_per_stage * 2
    bubble_fraction = 1.0 - compute_time / (total_time * num_stages)

    return timeline, total_time, bubble_fraction
```

استفاده از 4 مرحله و 1 دسته کوچک ٬ بخش فقرات 75% است٬ یعنی هر لحظه چهار بلاک GPU در آن وجود دارد٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

### 步骤 4: محاسب حافظه

计算 نیاز به مشخص شدن در زمان آموزش هر مدل

```python
def memory_calculator(
    params_billions,
    precision_bytes=2,
    optimizer="adam",
    num_gpus=1,
    sharding="none",
    sequence_length=2048,
    batch_size_per_gpu=1,
    hidden_dim=None,
    num_layers=None,
):
    params = params_billions * 1e9

    weight_memory = params * precision_bytes

    if optimizer == "adam":
        optimizer_memory = params * 4 * 2
    elif optimizer == "sgd":
        optimizer_memory = params * 4
    else:
        optimizer_memory = 0

    gradient_memory = params * precision_bytes

    total_no_activation = weight_memory + optimizer_memory + gradient_memory

    if hidden_dim and num_layers:
        activation_per_layer = (
            sequence_length * batch_size_per_gpu * hidden_dim * precision_bytes * 4
        )
        activation_memory = activation_per_layer * num_layers
    else:
        activation_memory = params * precision_bytes * 0.5

    if sharding == "fsdp" or sharding == "zero3":
        weight_memory /= num_gpus
        optimizer_memory /= num_gpus
        gradient_memory /= num_gpus
    elif sharding == "zero2":
        optimizer_memory /= num_gpus
        gradient_memory /= num_gpus
    elif sharding == "zero1":
        optimizer_memory /= num_gpus

    per_gpu_total = weight_memory + optimizer_memory + gradient_memory + activation_memory

    return {
        "params_billions": params_billions,
        "weights_gb": weight_memory / 1e9,
        "optimizer_gb": optimizer_memory / 1e9,
        "gradients_gb": gradient_memory / 1e9,
        "activations_gb": activation_memory / 1e9,
        "per_gpu_total_gb": per_gpu_total / 1e9,
        "total_across_gpus_gb": per_gpu_total * num_gpus / 1e9,
        "fits_on_80gb": per_gpu_total / 1e9 <= 80,
        "num_gpus": num_gpus,
        "sharding": sharding,
    }
```

این ماشین حساب به هر یک از مهندسین ML پاسخ می دهد: میخوام چند تا GPU نیاز دارم؟  وارد کردن اندازه مدل، ببینید آیا می توانید از آن استفاده کنید.

### 步骤 5: شبیه سازی دقیق مخلوط

مقایسه FP32、FP16 و استفاده از آموزش دقیق مخلوط

```python
def mixed_precision_comparison(params_billions):
    params = params_billions * 1e9

    fp32_weights = params * 4
    fp32_optimizer = params * 4 * 2
    fp32_gradients = params * 4
    fp32_total = fp32_weights + fp32_optimizer + fp32_gradients

    fp16_weights = params * 2
    fp16_master = params * 4
    fp16_optimizer = params * 4 * 2
    fp16_gradients = params * 2
    fp16_total = fp16_weights + fp16_master + fp16_optimizer + fp16_gradients

    mixed_weights = params * 2
    mixed_optimizer = params * 4 * 2
    mixed_gradients = params * 2
    mixed_total = mixed_weights + mixed_optimizer + mixed_gradients

    return {
        "fp32_total_gb": fp32_total / 1e9,
        "fp16_with_master_gb": fp16_total / 1e9,
        "mixed_bf16_gb": mixed_total / 1e9,
        "savings_vs_fp32": 1 - mixed_total / fp32_total,
    }
```

برای اکثر مردم، بزرگترین نا امیدی این است: دقت مخلوط نمی تواند به نصف کاهش یابد.

## استفاده کن
### تمام شبیه سازی ها را اجرا کنید

```python
def run_all_demos():
    print("=" * 70)
    print("DATA PARALLELISM SIMULATION")
    print("=" * 70)

    np.random.seed(42)
    data = np.random.randn(64, 32)
    weight = np.random.randn(32, 16)

    def model_fn(batch):
        output = batch @ weight
        loss = np.mean(output ** 2)
        grad = 2 * batch.T @ (batch @ weight) / len(batch)
        return loss, grad

    for n_gpus in [1, 2, 4, 8]:
        loss, grad = simulate_data_parallelism(data, n_gpus, model_fn)
        print(f"  {n_gpus} GPUs: loss={loss:.4f}, grad_norm={np.linalg.norm(grad):.4f}")

    print()
    print("=" * 70)
    print("TENSOR PARALLELISM SIMULATION")
    print("=" * 70)

    x = np.random.randn(4, 8192)
    W = np.random.randn(8192, 8192)

    for n_gpus in [1, 2, 4, 8]:
        output, error = simulate_tensor_parallelism(x, W, n_gpus)
        print(f"  {n_gpus} GPUs: output_shape={output.shape}, max_error={error:.2e}")

    print()
    print("=" * 70)
    print("PIPELINE PARALLELISM SIMULATION")
    print("=" * 70)

    for n_mb in [1, 4, 8, 16, 32]:
        _, total_t, bubble = simulate_pipeline_parallelism(32, 4, n_mb)
        print(f"  {n_mb:2d} micro-batches: total_time={total_t:4d}, bubble={bubble:.1%}")

    print()
    print("=" * 70)
    print("MEMORY CALCULATOR")
    print("=" * 70)

    configs = [
        (7, "none", 1),
        (7, "fsdp", 8),
        (70, "none", 1),
        (70, "fsdp", 8),
        (70, "fsdp", 16),
        (405, "fsdp", 64),
        (405, "fsdp", 128),
    ]

    print(f"  {'Model':>8} {'Sharding':>8} {'GPUs':>5} {'Per-GPU':>10} {'Fits 80GB':>10}")
    print("  " + "-" * 50)
    for params, shard, gpus in configs:
        result = memory_calculator(params, num_gpus=gpus, sharding=shard)
        fits = "Yes" if result["fits_on_80gb"] else "No"
        print(f"  {params:>6}B {shard:>8} {gpus:>5} {result['per_gpu_total_gb']:>8.1f}GB {fits:>10}")

    print()
    print("=" * 70)
    print("MIXED PRECISION COMPARISON")
    print("=" * 70)

    for params_b in [7, 13, 70, 405]:
        result = mixed_precision_comparison(params_b)
        print(f"  {params_b}B: FP32={result['fp32_total_gb']:.0f}GB, "
              f"Mixed BF16={result['mixed_bf16_gb']:.0f}GB, "
              f"Savings={result['savings_vs_fp32']:.0%}")
```

## تحویلش بده
本课会产出 `outputs/prompt-distributed-training-planner.md`یک پرامپت، اندازه مدل و سخت افزار موجود را دریافت می کند، سپس یک برنامه آموزشی توزیع شده کامل را تولید می کند: استراتژی موازی، بودجه حافظه، هزینه های ارتباطی و تولید انتظار می رود.

## تمرین
1. 修改 حافظه کیلکولیتر,加入 فعال کردن چکپوائنٹنگ. 时使用 چکپوائنٹنگ, فقط در هر مرحله K 层存储 فعال کردن. 时, فقط در هر مرحله K 层存储 فعال کردن. 时, فقط در هر مرحله K 层存储. 时, فقط در هر مرحله K 层存储. 时, فقط در هر مرحله K 层存储. 时, فقط در هر مرحله K 层存储. 时, فقط در هر مرحله K 层存储. 时, فقط در هر مرحله K 层存储. 时, فقط در هر مرحله K 层存储. 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 时, 

2. 扩展管道平行模拟,实现 PipeDream 使用的 1F1B(یک پیش، یک عقب) جدول.。对4 مراحل 和 8 میکرو-بچ,比较它与天真时间表的泡泡分量。1F1B جدول باید دارای حافظه اوج کمتر باشد,因为它更早开始回溯过来。

3. 实现 یک شبیه ساز تراکم گرادینت.  نه در هر دسته کوچک 后都 تمام کاهش، بلکه در سطح محلی جمع آوری K 步梯, سپس تمام کاهش  نشان دهید چگونه این ارتباط را کاهش K 倍, در عین حال تولید کاملا یکسان آخرین تراکم.

4. 构建 یک تخمین هزینه¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬$2/hr，H100 at $3.50/ساعت) و استراتژی موازی، تخمین کل هزینه آموزش (USD) ⋅ با استفاده از معلوم هزینه آزمایش:Llama 3 405B 据称成本约 $100M，DeepSeek V3 成本约 $۵.۶ میلی متر

5. در محاسبات حافظه شامل ZeRO-Offload کنید. فرض کنید که هر بخش دارای 512GB RAM CPU و 2TB NVMe باشد. نشان دهید که حالت بهینه سازی را به بعد از CPU، چگونه می توان ۷۰B را از نیاز به ۱۶ بلاک GPU به ۴ بلاک GPU تبدیل کرد.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Data parallelism | “把模型复制到每块 GPU” | 每块 GPU 处理不同的 data shard；每一步之后通过 all-reduce 平均 gradients |
| Tensor parallelism | “把一层拆到多块 GPU 上” | 切分 weight matrices，让每块 GPU 计算 matmul 的一部分；需要高速 NVLink interconnect |
| Pipeline parallelism | “把 layers 拆到多块 GPU 上” | 每块 GPU 运行不同的一组 layers；数据通过 pipeline 流动，并使用 micro-batches 减少 bubbles |
| FSDP | “Shard everything” | Fully Sharded Data Parallel：每块 GPU 持有 1/N 的 weights、gradients 和 optimizer states；计算前执行 all-gather |
| ZeRO | “DeepSpeed 版本的 FSDP” | Zero Redundancy Optimizer，包含 3 个 stages：shard optimizer（Stage 1）、+ gradients（Stage 2）、+ parameters（Stage 3） |
| All-reduce | “在 GPU 之间求平均” | collective operation，让每块 GPU 最终都拥有所有 GPU 输入的 sum（或 average），通常实现为 ring all-reduce |
| All-gather | “从所有 GPU 收集” | collective operation，让每块 GPU 最终都拥有所有 GPU 数据的 concatenation；FSDP 中用于重建完整 parameters |
| Reduce-scatter | “求和并分发” | collective operation，对数据进行 reduce（sum）并把不同 chunks scatter 到不同 GPU；FSDP 中用于 gradient sharding |
| Mixed precision | “用 half precision 训练” | forward/backward 使用 FP16/BF16，optimizer states 使用 FP32；节省约 25% 显存，而不是 50%，因为 optimizer 占主导 |
| Pipeline bubble | “pipeline 中的 idle time” | GPU 等待上一 stage 数据时处于空闲的时间比例；可通过使用更多 micro-batches 降低 |

## 延伸阅读
- [Rajbhandari et al., 2020 -- "ZeRO: Memory Optimizations Toward Training Trillion Parameter Models"](https://arxiv.org/abs/1910.02054)-- 定义三个 مراحل شارت کردن DeepSpeed ZeRO کاغذ
- [Shoeybi et al., 2020 -- "Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism"](https://arxiv.org/abs/1909.08053)-- NVIDIA 面向变压器 的 tensor parallelism
- [Narayanan et al., 2021 -- "Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM"](https://arxiv.org/abs/2104.04473)-- 结合数据、تسensor 和 پایپ لاین
- [Zhao et al., 2023 -- "PyTorch FSDP: Experiences on Scaling Fully Sharded Data Parallel"](https://arxiv.org/abs/2304.11277)-- تحقق FSDP اصلی PyTorch
- [Llama 3 Technical Report](https://arxiv.org/abs/2407.21783)-- 16,384 GPU آموزش 3D موازی 细节
- [DeepSeek-V3 Technical Report](https://arxiv.org/abs/2412.19437)-- معماری MoE  چگونه هزینه آموزش را کاهش دهید یک درجه مقداری
