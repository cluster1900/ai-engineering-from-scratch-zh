# اصلاح و پروفایل

> بدترین اشکال هوش مصنوعی نمی تواند سقوط کند. آنها به صورت سکوت در داده های کثیف آموزش می دهند و یک منحنی زیان خوب را گزارش می دهند.

**类型：**ساخت و ساز
**语言：**پیتون
**先修要求：**درس 1 ((محيط عمیق) ، پایه های PyTorch 熟悉度
**时间：**~ 60 دقیقه

## هدف یادگیری

- استفاده از شرایط`breakpoint()`و`debug_print`در راه آموزش بررسی شکل های تنسور، انواع و ارزش های NaN
- استفاده کنید`cProfile``line_profiler`و`tracemalloc`پروفایل  تمرین چرخه، پیدا کردن گوشه های بطری
- 检测常见 اشکال هوش مصنوعی: عدم مطابقت شکل  NaN loss DATA leakage و tensors دستگاه اشتباه
-  تنظیم TensorBoard 来可视化损失 منحنیات 体重 هیستograms و گرادینت توزیع

## 问题

روش شکست کد AI متفاوت از کد معمولی است. برنامه وب با دنباله های ستک سقوط خواهد شد. حلقه آموزش اشتباه تنظیم خواهد شد. 8 ساعت اجرا می شود. 200 دلار GPU وقت را می سوزاند. سپس یک مدل با میانگین پیش بینی هر ورودی تولید می شود.`.detach()`، یا برچسب ها فشای به ویژگی های 

شما به ابزار هاي ديگابيگ نياز داريد، و وقتي که اين خاموشي ها شکست مي خورند وقت و حسابتون رو تلف ميکنيد قبل از اينکه آنها رو دستگير کنيد.

## 概念

تخريب هوش مصنوعی به سه طبقه تقسیم شده است:

```mermaid
graph TD
    L3["3. Training Dynamics<br/>Loss curves, gradient norms, activations"] --> L2
    L2["2. Tensor Operations<br/>Shapes, dtypes, devices, NaN/Inf values"] --> L1
    L1["1. Standard Python<br/>Breakpoints, logging, profiling, memory"]
```

اکثر مردم به طور مستقیم به سطح سوم میپرند اما ۸۰ درصد از اشکال هوش مصنوعی در سطح اول و دوم هستند.


```figure
s0-flame-hot
```

## ساختش

### قسمت اول: چاپ کردن اشکال زدایی (((是的,它有效)

چاپ کردن اشکال زدایی اغلب به نظر می رسد اما نباید چنین باشد. برای کد تنسور، یک بیانیه چاپی با هدف، معمولاً از یک دستگاه ترمیم مرحله ای برتر است، زیرا شما نیاز به دیدن شکل ها، انواع و محدوده های ارزش دارید.

```python
def debug_print(name, tensor):
    print(f"{name}: shape={tensor.shape}, dtype={tensor.dtype}, "
          f"device={tensor.device}, "
          f"min={tensor.min().item():.4f}, max={tensor.max().item():.4f}, "
          f"mean={tensor.mean().item():.4f}, "
          f"has_nan={tensor.isnan().any().item()}")
```

در هر عملیاتی که مشکوک باشد، بعد از استفاده از آن، بعد از پیدا کردن خطا، حذف این پرینت ها، ساده است.

### بخش دوم: Python Debugger ((pdb 和 breakpoint)

در کار هوش مصنوعی، Debugger داخلی مورد ارزیابی قرار گرفته است.`breakpoint()`放入训练循环,并交互式检查 Tensors──

```python
def training_step(model, batch, criterion, optimizer):
    inputs, labels = batch
    outputs = model(inputs)
    loss = criterion(outputs, labels)

    if loss.item() > 100 or torch.isnan(loss):
        breakpoint()

    loss.backward()
    optimizer.step()
```

وقتی که دیبگگر  توقف می کند، دستورات مفید:

- `p outputs.shape`检查 شکل ها
- `p loss.item()`查看 ارزش خسارت
- `p torch.isnan(outputs).sum()`统计 نانو
- `p model.fc1.weight.grad`检查 گرادینت ها
- `c`ادامه بده`q`退出

این یک حالت است که به نظر می رسد در زمان متوقف نمی شود برای تمرینات ۱۰ هزار مرحله ای، این نکته مهم است.

### بخش سوم: ثبت نام پایتون

وقتی شما در حال تنظیم اطلاعات خود هستید، از ثبت اطلاعات استفاده کنید تا بیانات چاپ را جایگزین کنید.

```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.FileHandler("training.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

logger.info("Starting training: lr=%.4f, batch_size=%d", lr, batch_size)
logger.warning("Loss spike detected: %.4f at step %d", loss.item(), step)
logger.error("NaN loss at step %d, stopping", step)
```

ثبت نام  ارائه زمان مهر ٬ سطوح شدت و محصول فایل٬ وقتی تمرین در سه صبح به طور کامل انجام می شود، شما می خواهید فایل ثبت نام را به جای محصول نهایی صفحه نمایش، به طور کامل حذف کنید٬

### بخش چهارم: برای بخش زمان

知道时间花在哪里, اولین قدم بهبود است.

```python
import time

class Timer:
    def __init__(self, name=""):
        self.name = name

    def __enter__(self):
        self.start = time.perf_counter()
        return self

    def __exit__(self, *args):
        elapsed = time.perf_counter() - self.start
        print(f"[{self.name}] {elapsed:.4f}s")

with Timer("data loading"):
    batch = next(dataloader_iter)

with Timer("forward pass"):
    outputs = model(batch)

with Timer("backward pass"):
    loss.backward()
```

常见发现: بارگذاری داده ها 60٪ از زمان تمرین را در اختیار دارد.`num_workers > 0`، نه اينکه يه گپيوتر سريع تر رو عوض کني

### بخش 5: cProfile 和 line_profiiler

وقتی که نیاز به اطلاعات بیشتری نسبت به تایمرهای دستی دارید:

```bash
python -m cProfile -s cumtime train.py
```

این هر تماس عملکرد را نشان می دهد و در زمان جمع بندی 排序―― اگر باید به صورت جداگانه پروفایل:

```bash
pip install line_profiler
```

```python
@profile
def train_step(model, data, target):
    output = model(data)
    loss = F.cross_entropy(output, target)
    loss.backward()
    return loss

# Run with: kernprof -l -v train.py
```

### بخش ۶: پروفایل حافظه

#### استفاده از tracemalloc 查看 CPU حافظه

```python
import tracemalloc

tracemalloc.start()

# your code here
model = build_model()
data = load_dataset()

snapshot = tracemalloc.take_snapshot()
top_stats = snapshot.statistics("lineno")
for stat in top_stats[:10]:
    print(stat)
```

#### استفاده از حافظه_پروفیلر 查看 CPU حافظه

```bash
pip install memory_profiler
```

```python
from memory_profiler import profile

@profile
def load_data():
    raw = read_csv("data.csv")       # watch memory jump here
    processed = preprocess(raw)       # and here
    return processed
```

استفاده کن`python -m memory_profiler your_script.py`运行,以查看逐行 حافظه استفاده

#### استفاده از PyTorch 查看 حافظه GPU

```python
import torch

if torch.cuda.is_available():
    print(torch.cuda.memory_summary())

    print(f"Allocated: {torch.cuda.memory_allocated() / 1e9:.2f} GB")
    print(f"Cached: {torch.cuda.memory_reserved() / 1e9:.2f} GB")
```

وقتی که با او ملاقات می کنی یادم نمیاد

1. کم کردن اندازه دسته ((( همیشه اولین بار که باید امتحان کرد)
2. استفاده کنید`torch.cuda.empty_cache()`释放 حافظه ذخیره شده
3. برای واسطه های بزرگ استفاده`del tensor`, بعد از آن调用`torch.cuda.empty_cache()`
4. استفاده از دقت مخلوط`torch.cuda.amp`) می شود استفاده از حافظه  کاهش نصف
5. برای مدل های بسیار عمیق استفاده از تفتیش گرادینتی

### بخش 7: 常见AI حشرات و چگونگی گرفتن آنها

#### شکل نامتناسب

. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .`[batch, features]`، اما مدل 期望 `[batch, channels, height, width]`

```python
def check_shapes(model, sample_input):
    print(f"Input: {sample_input.shape}")
    hooks = []

    def make_hook(name):
        def hook(module, inp, out):
            in_shape = inp[0].shape if isinstance(inp, tuple) else inp.shape
            out_shape = out.shape if hasattr(out, "shape") else type(out)
            print(f"  {name}: {in_shape} -> {out_shape}")
        return hook

    for name, module in model.named_modules():
        hooks.append(module.register_forward_hook(make_hook(name)))

    with torch.no_grad():
        model(sample_input)

    for h in hooks:
        h.remove()
```

با استفاده از یک نمونه دسته 运行一次──它会映射模型中每一次形状转变──

#### خسارت

از دست دادن نانو نشان می دهد که چیزی از بین رفته است.

- نرخ یادگیری خیلی بالا
- خسارت سفارشی 中除以零
- برای صفر یا منفی
- RNN 中 گرادینت 爆炸

```python
def detect_nan(model, loss, step):
    if torch.isnan(loss):
        print(f"NaN loss at step {step}")
        for name, param in model.named_parameters():
            if param.grad is not None:
                if torch.isnan(param.grad).any():
                    print(f"  NaN gradient in {name}")
                if torch.isinf(param.grad).any():
                    print(f"  Inf gradient in {name}")
        return True
    return False
```

#### دزدیدن اطلاعات

مدل شما در مجموعه تست بالا به 99 درصد دقت رسیده.

```python
def check_data_leakage(train_set, test_set, id_column="id"):
    train_ids = set(train_set[id_column].tolist())
    test_ids = set(test_set[id_column].tolist())
    overlap = train_ids & test_ids
    if overlap:
        print(f"DATA LEAKAGE: {len(overlap)} samples in both train and test")
        return True
    return False
```

همچنین باید چک کردن لیک زمانی: using futur data预测过去── تقسیم پیش از پیش بر اساس زمان 排序──

#### دستگاه اشتباه

تنسورهای مختلف در دستگاه های مختلف (CPU vs GPU) باعث خطا زمان اجرا می شوند. اما گاهی اوقات یک تنسور خاموش در CPU می ماند، و همه چیز دیگر در GPU است. تمرین فقط به سرعت می رود.

```python
def check_devices(model, *tensors):
    model_device = next(model.parameters()).device
    print(f"Model device: {model_device}")
    for i, t in enumerate(tensors):
        if t.device != model_device:
            print(f"  WARNING: tensor {i} on {t.device}, model on {model_device}")
```

### بخش 8: TensorBoard 基础

اونسوربورد میگه چه اتفاقی در طول تمرین افتاده

```bash
pip install tensorboard
```

```python
from torch.utils.tensorboard import SummaryWriter

writer = SummaryWriter("runs/experiment_1")

for step in range(num_steps):
    loss = train_step(model, batch)

    writer.add_scalar("loss/train", loss.item(), step)
    writer.add_scalar("lr", optimizer.param_groups[0]["lr"], step)

    if step % 100 == 0:
        for name, param in model.named_parameters():
            writer.add_histogram(f"weights/{name}", param, step)
            if param.grad is not None:
                writer.add_histogram(f"grads/{name}", param.grad, step)

writer.close()
```

شروعش کن:

```bash
tensorboard --logdir=runs
```

بايد توجه داشته باشيم:

- **Loss 不下降**: نرخ یادگیری بسیار پایین یا معماری مدل
- **Loss 剧烈震荡**شرح یادگیری خیلی بالا
- **Loss 变成 NaN**: عدم ثبات عددی ((见上的 NaN 部分)
- **Train loss 下降，val loss 上升**اضافه کردن:
- **Weight histograms 坍缩到零**گرادین های ناپدید می شوند
- **Gradient histograms 爆炸**: نیاز به برش گرادینتی

### بخش 9: کد بازساز VS

برای ارتباط با دیبگینگ، استفاده کنید`launch.json`配置 VS کد:

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "Debug Training",
            "type": "debugpy",
            "request": "launch",
            "program": "${file}",
            "console": "integratedTerminal",
            "justMyCode": false
        }
    ]
}
```

点击 gutter 设置 breakpoints。 استفاده از متغیرها صفحه 检查 Tensor properties──Debug Console 让你在执行中途运行任意Python表达式──

این برای بررسی خط های پیش پردازش داده ها به صورت مرحله ای بسیار مفید است، مخصوصا وقتی می خواهید هر تحول را ببینید.

## استفاده کن

زیر زیر جریان کار دیبگینگ می تواند بیشتر اشکال هوش مصنوعی را ضبط کند:

1. **训练前**:用 نمونه دسته 运行 `check_shapes` آزمایش ورودی و ابعاد خروجی  مطابق انتظار است
2. **前 10 步**: برای از دست دادن  محصول و گرادینت استفاده `debug_print` تایید وجود ندارد NaN, و ارزش ها در محدوده منطقی
3. **训练期间**: ثبت از دست دادن٬ نرخ یادگیری و گرادینتها٬ استفاده از TensorBoard 可视化٬
4. **出问题时**: در نقطه شکست قرار دادن`breakpoint()`◊交互式检查 Tensors
5. **针对性能**:计时数据加载、前进、后退通行――若接近 OOM,则配置内存――

## تحویلش بده

运行 اسکریپت ابزار تنظیم خطا:

```bash
python phases/00-setup-and-tooling/12-debugging-and-profiling/code/debug_tools.py
```

查看 `outputs/prompt-debug-ai-code.md`، یکی از آنها کمک به تشخیص اشکال خاص AI است.

## تمرین

1. 运行 `debug_tools.py`, خواندن هر بخش از محصول٬ تغییر مدل خرده گيري  معرفی یک NaN 提示: در گذرگاه جلو 中除以零) ، مشاهده کشنده  گرفتن آن٬
2. استفاده کنید`cProfile`پروفایل یک حلقه آموزش،并识别慢 ترین عملکرد
3. استفاده کنید`tracemalloc`找出数据加载管道 中哪一行分配了最多的内存──
4. برای یک تمرین ساده تنظیم TensorBoard، مدل را شناسایی کنید یا نه
5. در چرخه آموزش استفاده`breakpoint()`◊ تمرین از prompt debugger  بررسی شکل های تنسور٬ دستگاه ها و ارزش های گرادینت٬

### 提示

**练习 1。**运行 `python3 phases/00-setup-and-tooling/12-debugging-and-profiling/code/debug_tools.py`, خواندن هر عملکرد نمایش درآمدی .`demo_nan_detection`مدل وسط، تولیدش را از صفر جدا کند، دوباره اجرا شود.`detect_nan`باید با شماره خطای موجود هشدار داده شود

**练习 2。**استفاده کن`python -m cProfile -s cumtime your_script.py`运行循环, یا استفاده`cProfile.Profile()`بسته بندیش رو چک کن`cumtime`列顶部的行; در میان آنها属于你自己代码和耗时最大的函数,就是最慢的函数──

**练习 3。**像 `demo_memory_tracking`به همین ترتیب، در کدهای داده بارگذاری قبل از استفاده`tracemalloc.start()`, بعد از استفاده`tracemalloc.take_snapshot()`✿ چاپ`snapshot.statistics("lineno")[:5]`اولین خط به نمایش می گذارد بیشترین پرونده ها و شماره های توزیع شده در حافظه.

**练习 4。**هر دوران به کار مي رود`SummaryWriter` ثبت آموزش و تلفات تایید، بازپرداخت `tensorboard --logdir=runs`اگر خسارت تمرین ادامه دارد و خسارت اثبات افزایش یابد، نشان دهید که مدل بیش از حد مناسب است

**练习 5。**.`breakpoint()`در دایره ای درون`loss.backward()`بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش، بعدش،`(Pdb)`提示符处打印 `x.shape``x.device`و`next(model.parameters()).grad`, دوباره واردش`c`ادامه بده قدم بعد
