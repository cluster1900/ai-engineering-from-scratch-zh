# دید زمان واقعی  边缘部署

> نتیجه گیری کناری یک مدل 90٪ دقیق است که در دستگاه هایی که فقط 2 جی بی رام دارند با 30 فپسی کار می کند.

**Type:** Learn + Build
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 04 (Image Classification), Phase 10 Lesson 11 (Quantization)
**Time:** ~75 minutes

## هدف یادگیری
- 测量任意 PyTorch model 的推理延迟、峰值 حافظه 和吞吐量,并读懂 FLOPs / params / latency 之间的权衡
- استفاده از PyTorch از بعد از آموزش مقداری سازی مدل دید را به INT8 اندازه گیری کنید،并验证 دقت از دست دادن < 1٪
- 导出到ONNX,并使用ONNX Runtime 或 TensorRT 编译;说出三种最常见的导出失败原因及其修复方式
- 解释在边缘 约束下何时选择 MobileNetV3、EfficientNet-Lite、ConvNeXt-Tiny یا MobileViT

## 问题
مدل دید مرحله آموزش معمولا یک نقطه شناور است 巨兽──100M پارامترها٬ هر بار به جلو 10 GFLOP٬2 GB VRAM٬ اینها نمی توانند به دستگاه های تلفن همراه٬ دستگاه های اطلاعات و سرگرمی خودرو٬ دستگاه های صنعتی یا هواپیما٬ تحویل یک سیستم دید، به این معنی که باید توانایی پیش بینی مشابه را به بودجه ی 100 برابر کوچک قرار دهد٬

√ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √

در این درس ابتدا آموزش اندازه گیری را ایجاد کنید، سپس این سه حلق را توضیح دهید. هدف این نیست که هر زمان اجرا کناری را به پایان برساند، بلکه این است که بدانید چه اهرم هایی وجود دارد و چگونه هر اهرم را تأیید کنید که واقعا به آنچه فکر می کنید انجام داده اید.

## 概念
### سه بودجه

```mermaid
flowchart LR
    M["Model"] --> LAT["Latency<br/>ms per image"]
    M --> MEM["Memory<br/>peak MB"]
    M --> PWR["Power<br/>mJ per inference"]

    LAT --> SHIP["Ship / no-ship<br/>decision"]
    MEM --> SHIP
    PWR --> SHIP

    style LAT fill:#fecaca,stroke:#dc2626
    style MEM fill:#fef3c7,stroke:#d97706
    style PWR fill:#dbeafe,stroke:#2563eb
```

- **Latency**:p50、p95、p99¬ فقط گزارش p50(یا متوسط) به سیستم های زمان واقعی پوشیده می شود
- **Peak memory**: حداکثر ارزش دستگاه هایی که قبلا دیده ایم، نه متوسط ثابت است.
- **Power / energy**: با استفاده از CPU / GPU استفاده می شود * زمان نزدیک به¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

کناره گیری بستگی به یک واحد (نمونه، تاخیر، حافظه، دقت) دارد 表── هر واحد باید در دستگاه هدف بالا اندازه گیری شود، نه در ایستگاه کار بالا──

### نظم اندازه گیری

هر بار که پروفایل کناری رو میدید باید به 3 قاعده عمل کرد:

1. در اندازه گیری قبل از استفاده از 5-10 بار گدا پیش گذر**Warm up**مدل:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
2. در بلوک زمان بندی 前后用 `torch.cuda.synchronize()` **Synchronise**بار کاری GPUها٬否则你测到的是 ارسال هسته، نه اجرای هسته٬
3. اندازه ورودی ها**Fix**به وضوح تولید٬ 224×224 بالا تاخیر نیست٬ 512×512 بالا تاخیر٬

### FLOPs  به عنوان نماینده

FLOPs (به انگلیسی: FLOPs) یک پروکسی لانتسی ارزان قیمت است که با دستگاه های غیر مرتبط است. اما به عنوان یک مدل FLOPs به طور کامل به عنوان یک ساعت دیواری اشتباه می شود.

规则: با استفاده از FLOPs انجام جستجوی معماری، با استفاده از تاخیر در دستگاه تصمیمات انتشار.

### مقدار بندی 一段话说明

استفاده از INT8  جایگزین FP32 وزنه ها و فعال سازی ها.  اندازه مدل  کاهش 4x، عرض باند حافظه  کاهش 4x، در حال حاضر در حال حاضر در هسته های INT8  کاهش 2-4x  تمام مدرن موبایل SoC٬所有带 Tensor Cores NVIDIA GPU)  وظایف دید بالا از دست دادن دقت معمولا 0.1-1 个百分点، با استفاده از پس از آموزش کمیت گذاری جامد 即可达到──

类型:

- **Dynamic** وزن ها را به INT8 اندازه گیری کنید، فعال سازی به FP محاسبه کنید.
- **Static (post-training)** 量化 وزن ها و تنظیم کالیبراسیون های کوچک 上校准 kích hoạt范围──比动态 快得多──
- **Quantisation-aware training (QAT)** در طول تمرین شبیه سازی کوانتاسیون، اجازه دهید مدل 学会适应它―― دقت بهترین، اما نیاز به داده های برچسب شده――

برای دیدگاه، استفاده از کمیت گذاری جامد پس از آموزش با استفاده از 5٪ از کار، 95٪ سود می برد.

### تراش و تزریق

- **Pruning** 移除不重要重量 (→ مقادیر) یا کانال (→ ساختار)  برای مدل های بیش از حد پارامتر شده 很有效; برای معماری های بسیار کمپیکت استفاده کنید
- **Distillation** 訓練 یک دانش آموز کوچک 去模仿大师的逻辑──通常能恢复缩小模型 后损失大部分的精度──生产边模型的标准做法──

### زمان اجرا اینفرنس

- **PyTorch eager** 慢,不适合部署―― فقط برای توسعه
- **TorchScript** میراث¬¬已被`torch.compile`و صادرات ONNX 取代
- **ONNX Runtime** زمان اجرا در میان است.٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
- **TensorRT** کامپایلر NVIDIA.                                                                                                                                                                                                                                                          
- **Core ML** زمان اجرا iOS / macOS اپل.`.mlmodel`یا`.mlpackage`
- **TFLite** زمان اجرا اندروید/ARM گوگل`.tflite`
- **OpenVINO** زمان اجرا CPU/VPU اینتل`.xml`+ `.bin`

实践中:export PyTorch -> ONNX -> 为 هدف 选择运行时间。ONNX 是语言 franca。

### انتخاب کننده معماری کناره

| Budget | Model | Why |
|--------|-------|-----|
| < 3M params | MobileNetV3-Small | 到处都能编译，是很好的 baseline |
| 3-10M | EfficientNet-Lite-B0 | TFLite 上每 param 的 accuracy 最好 |
| 10-20M | ConvNeXt-Tiny | accuracy-per-param 最好，且 CPU-friendly |
| 20-30M | MobileViT-S or EfficientViT | 具备 ImageNet accuracy 的 Transformer |
| 30-80M | Swin-V2-Tiny | 如果 stack 支持 window attention |

مگر اینکه دلیل مشخصی برای انجام این کار وجود داشته باشد، در غیر این صورت همه این موارد را به عنوان INT8 محاسبه کنید.


```figure
cnn-param-count
```

## ساختش
### مرحله 1: درست اندازه گیری تاخیر

```python
import time
import torch

def measure_latency(model, input_shape, device="cpu", warmup=10, iters=50):
    model = model.to(device).eval()
    x = torch.randn(input_shape, device=device)
    with torch.no_grad():
        for _ in range(warmup):
            model(x)
        if device == "cuda":
            torch.cuda.synchronize()
        times = []
        for _ in range(iters):
            if device == "cuda":
                torch.cuda.synchronize()
            t0 = time.perf_counter()
            model(x)
            if device == "cuda":
                torch.cuda.synchronize()
            times.append((time.perf_counter() - t0) * 1000)
    times.sort()
    return {
        "p50_ms": times[len(times) // 2],
        "p95_ms": times[int(len(times) * 0.95)],
        "p99_ms": times[int(len(times) * 0.99)],
        "mean_ms": sum(times) / len(times),
    }
```

گرم کن، هم زمان کن، استفاده کن`time.perf_counter()` گزارش درصد ها، نه فقط معنی

### 步骤 2: شمارش پارامتر و FLOP

```python
def parameter_count(model):
    return sum(p.numel() for p in model.parameters())

def flops_estimate(model, input_shape):
    """
    Rough FLOP count for a conv/linear-only model. For production use `fvcore` or `ptflops`.
    """
    total = 0
    def conv_hook(m, inp, out):
        nonlocal total
        c_out, c_in, kh, kw = m.weight.shape
        h, w = out.shape[-2:]
        total += 2 * c_in * c_out * kh * kw * h * w
    def linear_hook(m, inp, out):
        nonlocal total
        total += 2 * m.in_features * m.out_features
    hooks = []
    for m in model.modules():
        if isinstance(m, torch.nn.Conv2d):
            hooks.append(m.register_forward_hook(conv_hook))
        elif isinstance(m, torch.nn.Linear):
            hooks.append(m.register_forward_hook(linear_hook))
    model.eval()
    with torch.no_grad():
        model(torch.randn(input_shape))
    for h in hooks:
        h.remove()
    return total
```

واقعا در مورد پروژه استفاده می شود`fvcore.nn.FlopCountAnalysis`یا`ptflops`آنها می توانند به درستی هر نوع ماژول را پردازش کنند.

### 步骤 3: اندازه گیری ثابت پس از آموزش

```python
def quantise_ptq(model, calibration_loader, backend="x86"):
    import torch.ao.quantization as tq
    model = model.eval().cpu()
    model.qconfig = tq.get_default_qconfig(backend)
    tq.prepare(model, inplace=True)
    with torch.no_grad():
        for x, _ in calibration_loader:
            model(x)
    tq.convert(model, inplace=True)
    return model
```

三个步骤:configure、prepare(插入观察员)、用真实数据校准、转换(فوز + کوانتيز)。`Conv -> BN -> ReLU`-> `ConvBnReLU`),可由 `torch.ao.quantization.fuse_modules`处理♪

### مرحله 4: 导出到ONNX

```python
def export_onnx(model, sample_input, path="model.onnx"):
    model = model.eval()
    torch.onnx.export(
        model,
        sample_input,
        path,
        input_names=["input"],
        output_names=["output"],
        dynamic_axes={"input": {0: "batch"}, "output": {0: "batch"}},
        opset_version=17,
    )
    return path
```

`opset_version=17`این ارزش امنی سال 2026 است.`dynamic_axes`让你可以用任意批量尺寸运行ONNX مدل――

### مرحله 5: مقایسه با رژیم های مختلف

```python
import torch.nn as nn
from torchvision.models import mobilenet_v3_small

def compare_regimes():
    model = mobilenet_v3_small(weights=None, num_classes=10)
    params = parameter_count(model)
    flops = flops_estimate(model, (1, 3, 224, 224))
    lat_fp32 = measure_latency(model, (1, 3, 224, 224), device="cpu")
    print(f"FP32 MobileNetV3-Small: {params:,} params  {flops/1e9:.2f} GFLOPs  "
          f"p50={lat_fp32['p50_ms']:.2f}ms  p95={lat_fp32['p95_ms']:.2f}ms")
```

برای`resnet50``efficientnet_v2_s`و`convnext_tiny`运行同一个函数,你就能得到部署决策所需的比较表──

## استفاده کن
دسته های تولید معمولا دریافت تا سه راه:

- **Web / serverless**:PyTorch -> ONNX -> ONNX Runtime(CPU یا CUDA ارائه دهنده)
- **NVIDIA edge (Jetson, GPU server)**:PyTorch -> ONNX -> TensorRT--- تاخیر بهترین، تلاش مهندسی حداکثر
- **Mobile**:PyTorch -> ONNX -> Core ML (iOS) یا TFLite (Android)

测量方面،`torch-tb-profiler``nvprof`-`nsys`، و همچنین ابزارهای macOS بالا می تواند به طبقه به طبقه تجزیه داده شود.`benchmark_app`و`trtexec`(تنسورRT) می تونم اعداد CLI مستقل رو بدم

## تحویلش بده
本课会产出:

- `outputs/prompt-edge-deployment-planner.md` یک پرامپت، خواهد بود بر اساس دستگاه هدف و تاخیر SLA  انتخاب ستون فقرات  استراتژی کوانتزیشن و زمان اجرا
- `outputs/skill-latency-profiler.md` یک مهارت برای نوشتن کامل اسکریپت بنچ مارک تاخیر، شامل گرم شدن٬ همگام سازی٬ درصد ها و ردیابی حافظه

## تمرین
1. **(Easy)**در CPU بالا با اندازه گیری 224x224 `resnet18``mobilenet_v3_small``efficientnet_v2_s`و`convnext_tiny`                                                                                                                                                                                                                                                              
2. **(Medium)**برای`mobilenet_v3_small`应用 پس از آموزش کوانتاسیون جامد―― گزارش CIFAR-10 یا مشابه مجموعه داده های زیر مجموعه FP32 بالا نسبت به INT8 تاخیر و از دست دادن دقت――
3. **(Hard)**.`convnext_tiny`导出到ONNX,用 `CPUExecutionProvider`از طریق`onnxruntime`运行,并将延迟与 PyTorch مشتاق پایه مقایسه.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Latency | “有多快” | 从 input 到 output 的时间；看 p50/p95/p99 percentiles，而不是 mean |
| FLOPs | “Model size” | 每次 forward pass 的 floating-point ops；compute cost 的粗略 proxy |
| INT8 quantisation | “8-bit” | 用 8-bit integers 替代 FP32 weights/activations；体积约小 4x，速度快 2-4x |
| PTQ | “Post-training quantisation” | 在不 retraining 的情况下量化 trained model；简单，通常足够 |
| QAT | “Quantisation-aware training” | 训练期间模拟 quantisation；accuracy 最好，需要 labelled data |
| ONNX | “中立格式” | 每个主流 inference runtime 都支持的 model exchange format |
| TensorRT | “NVIDIA compiler” | 将 ONNX 编译为面向 NVIDIA GPUs 的 optimised engine |
| Distillation | “Teacher -> student” | 训练 small model 去模仿 big model 的 logits；恢复大部分损失的 accuracy |

## 延伸阅读
- [EfficientNet (Tan & Le, 2019)](https://arxiv.org/abs/1905.11946) مقیاس بندی جامع ساختارهای 高效
- [MobileNetV3 (Howard et al., 2019)](https://arxiv.org/abs/1905.02244) معماری تلفن همراه اول، شامل h-swish و squeeze-excite
- [A Practical Guide to TensorRT Optimization (NVIDIA)](https://developer.nvidia.com/blog/accelerating-model-inference-with-tensorrt-tips-and-best-practices-for-pytorch-users/) 如何真正得到论文中的吞吐量数字
- [ONNX Runtime docs](https://onnxruntime.ai/docs/) اندازه گیری √ بهینه سازی نمودار √ انتخاب ارائه دهنده
