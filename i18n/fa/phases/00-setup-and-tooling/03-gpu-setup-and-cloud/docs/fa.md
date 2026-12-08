# تنظیم GPU و ابر

> در CPU بالا آموزش برای یادگیری بدون مشکل.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 0, Lesson 01
**Time:** ~45 分钟

## هدف یادگیری
- استفاده کنید`nvidia-smi`و پیتورچ CUDA API 验证本地 GPU قابل استفاده
- Google Colab با GPU T4 برای آزمایش های مبتنی بر ابر رایگان
- نسبت به شاخص ضرب ماتریکس CPU و GPU بالا، سرعت اندازه گیری
- استفاده از fp16  تجربه قانون تخمین بزرگ ترین مدل VRAM در میان ظرفیت

## 问题
در مراحل 1-3، اکثر درس ها در CPU به خوبی اجرا می شوند. اما هنگامی که شروع به آموزش CNNs  ترانسفورمرها یا LLMs کنید، به سرعت GPU نیاز دارید.

شما سه گزینه دارید: GPU محلی, GPU ابر, یا Google Colab

## 概念
```
Your options:

1. Local NVIDIA GPU
   Cost: $0 (you already have it)
   Setup: Install CUDA + cuDNN
   Best for: Regular use, large datasets

2. Google Colab (free tier)
   Cost: $0
   Setup: None
   Best for: Quick experiments, no GPU at home

3. Cloud GPU (Lambda, RunPod, Vast.ai)
   Cost: $0.20-2.00/hr
   Setup: SSH + install
   Best for: Serious training, large models
```


```figure
s0-gpu-dispatch
```

## ساختش
### 选项 1:本地 GPU NVIDIA

检查你是否有:

```bash
nvidia-smi
```

نصب با CUDA از PyTorch. در لینوکس، چرخ默认 已自带 CUDA. در ویندوز، لطفا از انتخاب pytorch.org در نسخه های زیر CUDA نصب دستور.

```bash
pip install torch torchvision torchaudio
```

بعد از اين از PyTorch بگي ميشه گپيو رو ببينيد؟

```python
import torch

print(f"CUDA available: {torch.cuda.is_available()}")
print(f"CUDA version: {torch.version.cuda}")
if torch.cuda.is_available():
    print(f"GPU: {torch.cuda.get_device_name(0)}")
    print(f"Memory: {torch.cuda.get_device_properties(0).total_memory / 1e9:.1f} GB")
```

### گزینه دوم: گوگل کولاب

1. پیش از[colab.research.google.com](https://colab.research.google.com)
2. زمان اجرا > نوع زمان اجرا را تغییر دهید > GPU T4
3. 运行 `!nvidia-smi` انجام آزمایش

به دفترچه های يادداشت در این دوره ارسال می شود

### گزینه 3: گپتوپ های ابر

برای لامپدا لابراتوارها٬ RunPod یا Vast.ai:

```bash
ssh user@your-gpu-instance

pip install torch torchvision torchaudio
python -c "import torch; print(torch.cuda.get_device_name(0))"
```

### هيچ گپيوي نداره

بیشتر درس ها می توانند در CPU بالا اجرا شوند.

```python
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"Using: {device}")
```

## 动手构建:GPU در مقابل CPU 基准测试

```python
import torch
import time

size = 5000

a_cpu = torch.randn(size, size)
b_cpu = torch.randn(size, size)

start = time.time()
c_cpu = a_cpu @ b_cpu
cpu_time = time.time() - start
print(f"CPU: {cpu_time:.3f}s")

if torch.cuda.is_available():
    a_gpu = a_cpu.to("cuda")
    b_gpu = b_cpu.to("cuda")

    torch.cuda.synchronize()
    start = time.time()
    c_gpu = a_gpu @ b_gpu
    torch.cuda.synchronize()
    gpu_time = time.time() - start
    print(f"GPU: {gpu_time:.3f}s")
    print(f"Speedup: {cpu_time / gpu_time:.0f}x")
```

## تمرین
1. 运行 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走向 走
2. اگه گپيو نداري، توي گوگل کولاب بربياد و مقایسهش کني
3.  بررسی کنید که چقدر حافظه گپيو دارید، و تخمین بزنید که بیشترین مدل را که می توانید در آن گنجانید

### 提示

**练习 1。**اولین راه اندازی  ساخت کد آن بخش، ثبت CPU 时间、GPU 时间以及加速比所在行── دوباره راه اندازی یک بار؛ اولین راه اندازی  GPU شامل شروع و افت، بنابراین باید نتایج دوم را مقایسه کنید──

**练习 2。**در Colab 中 انتخاب Runtime > تغییر نوع runtime > GPU, دوباره把基准测试粘贴到一个单元格――先在另一个单元格运行 `!nvidia-smi`تنها زمانی که این GPU را نشان می دهد، نتایج تست پایه فقط معنی دار است.

**练习 3。**按 `code/gpu_check.py`در مورد "منظور"`torch.cuda.get_device_properties(0).total_memory / 1e9`读取总显存──将以字节为单位的显存除以 2,得到 fp16 参数估值,再留出余量,因为激活值和 CUDA 上下文也将占用显存──

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| CUDA | "GPU programming" | NVIDIA 的 parallel computing platform，让你能在 GPU 上运行代码 |
| VRAM | "GPU memory" | GPU 上的 Video RAM，与 system RAM 分开。限制 model size。 |
| fp16 | "Half precision" | 16-bit floating point，使用 fp32 一半的内存，accuracy loss 很小 |
| Tensor Core | "Fast matrix hardware" | 用于 matrix multiplication 的专用 GPU cores，比常规 cores 快 4-8 倍 |
