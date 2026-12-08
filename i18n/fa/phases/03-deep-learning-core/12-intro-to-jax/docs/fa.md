# JAX داخل

> PyTorch 会修改テンসরها──TensorFlow 会构建 نمودارها──JAX 会编译纯函数──最后这一点会改变你思考的方法──

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 03 Lessons 01-10，基础 NumPy
**Time:** ~90 分钟

## هدف یادگیری

- استفاده از JAX √√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√√
- توضیح تفاوت های کلیدی طراحی بین جهش مشتاق PyTorch و مدل کامپونسی کامپونسی JAX
- 应用 jit 编译和 vmap ویکتورسازی,相比朴素Python 加速训练循环
- در JAX آموزش یک شبکه ساده، و به صورت آشکار مدیریت وضعیت با روش های پیتورچ در مقابل

## 问题

شما قبلاً ميدونيد چطوري توي پيترچ شبکه عصبي بسازيم.`nn.Module`,调用 `.backward()`، اجازه دهید بهینه سازی پیش از این ادامه یابد.

اما DNA PyTorch در یک محدودیت قرار دارد: در پایتون مشتاقانه زمین به فرد ردیابی عملیات می کند.`tensor + tensor`هر مرحله ی آموزش به طور جداگانه شروع می شود. هر مرحله ی آموزش به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به طور کامل به.

گوگل DeepMind با JAX آموزش می دهد Gemini.Anthropic با JAX آموزش می دهد Claude.These are not small scale operations, but one of the largest Neural Network on Earth. آنها JAX را انتخاب کردند، چون این چرخه آموزش شما را به عنوان یک برنامه کامپیکشن می کند، نه یک رشته از پایتون.

JAX با سه نوع ابرقدرت NumPy: خودکار微分、JIT 编译到XLA、 خودکار ویکتور化── شما یک تابع پردازش نمونه ی واحد را编写 می کنید٬ JAX به شما یک تابع قادر به پردازش دسته بندی٬ محاسبه درجه بندی٬ برای کار کردن در دستگاه ها و در چندین دستگاه ها،编译 می کند٬ همه اینها نیازی به تغییر در عملکرد اولیه ندارند٬

## 核心概念

### JAX 哲学

JAX یک چارچوب تابع است.`.backward()`روش:

| PyTorch | JAX |
|---------|-----|
| 带状态的 `nn.Module` 类 | 纯函数：`f(params, x) -> y` |
| `loss.backward()` | `jax.grad(loss_fn)(params, x, y)` |
| Eager execution | 通过 XLA 进行 JIT 编译 |
| `for x in batch:` 手动循环 | `jax.vmap(f)` 自动 Vectorization |
| `DataParallel` / `FSDP` | `jax.pmap(f)` 自动并行 |
| 可变的 `model.parameters()` | arrays 组成的不可变 pytree |

این یک نوع انتخاب نیست. این یک نوع تنظیم کننده است. JIT 编译要求纯函数:相同输入总是产生相同输出,没有副作用.

### -جکس: اون طبقه ي فوق رو که مي تونم ازش استفاده کنم

JAX در اکسپلیرر دوباره NumPy API را اجرا کرد:

```python
import jax.numpy as jnp

a = jnp.array([1.0, 2.0, 3.0])
b = jnp.array([4.0, 5.0, 6.0])
c = jnp.dot(a, b)
```

نام تابع مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه: مشابه:: مشابه: مشابه::: مشابه:: مشابه:: مشابه:: مشابه::: مشابه:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::

یک تفاوت کلیدی:آرایه های جی اکس غیر قابل تغییر هستند.`a[0] = 5`و بايد بنویسم:`a = a.at[0].set(5)`.در هفته اول به نظر مياد که اين چيزا عوض شده و بعدش مي فهمي که اين چيزا عوضي نيست`grad``jit`و`vmap`این نوع تبدیل می تواند سبب گردآوری شود.

### jax.grad: تابع فارمولا Autodiff

پيتورچ قرار داد درجه بندي به تنسورها وصل بشه`.grad`) 上。JAX 把 Gradient 附着到函数上。

```python
import jax

def f(x):
    return x ** 2

df = jax.grad(f)
df(3.0)
```

`jax.grad` دریافت یک تابع،并 بازگشت به یک تابع جدید حساب گرادینت.`.backward()`调用──没有存储在 tensor 上的计算图──渐变──只是另一个你可以调用、组合或JIT 编译的函数──

می تواند هر چه را همگام کند:

```python
d2f = jax.grad(jax.grad(f))
d2f(3.0)
```

دو مرحلهٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔٔ`grad`✿✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿`torch.autograd.functional.hessian`. ، اما بعدش اضافه شد

约束是:`grad`فقط برای تابع های خالص کاربرد دارد. در داخل تابع نباید چاپی داشته باشد.

### . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

```python
@jax.jit
def train_step(params, x, y):
    loss = loss_fn(params, x, y)
    return loss

fast_step = jax.jit(train_step)
```

اولین بار که از این تابع استفاده می شود، جاکس این تابع را ردیابی می کند: آن را ثبت می کند که چه عملیاتاتی رخ داده است، اما واقعاً آنها را اجرا نمی کند. سپس این ردیابی را به XLA (Accelerated Linear Algebra) می دهد. این یعنی گوگل به سمت TPUs و GPUs می پردازد. XLA به طور کامل به دنبال عملیات می کند و از بین می برد نسخه های اضافی از حافظه و کد های دستگاه های بهینه سازی شده را تولید می کند.

后续调用会完全跳过Python──编译后代码会以C++ 速度在加速器上运行──

منظره ی کمک کننده:
- 訓練步骤(相同计算重复数千次)
- (مجموعه مشابه، تفاوت در输入)
- هر یک از تابع های مشابهی که در قالب یک عدد استفاده می شود

صحنه های مضر:
- 带有依赖值 Python کنترل جریان تابع `if x > 0`, از جمله x است ردیابی صف)
- یک次性计算 (编译开销超过运行时间)
- 调试(تراسیون 会隐藏真实执行过程)

کنترل جریان محدود کردن واقعا وجود داره`jax.lax.cond`替代 `if/else``jax.lax.scan`替代 `for`循环── اینها گزینه ای نیستند بلکه هزینه های مرتب کردن هستند──

### vmap: خودکشی متری

شما یک تابع را برای پردازش یک نمونه ی تکالیفی نوشتید:

```python
def predict(params, x):
    return jnp.dot(params['w'], x) + params['b']
```

`vmap`می خواهم آن را برای پردازش یک دسته از عملکرد:

```python
batch_predict = jax.vmap(predict, in_axes=(None, 0))
```

`in_axes=(None, 0)`معنیش اینه: در کنار نرو`params`انجام دادن دسته بندی`x`                                                                                                                                                                                                                                                              `for`循环──没有重塑──没有手动传递批量──JAX 会找出批量──维度,并对整个计算进行向量化──

این زبان زبان نیست.`vmap`در حال تولید کد متریزه ای که با سرعت 10-100x سریع تر از پایتون اجرا می شود.`jit`و`grad`组合:

```python
per_example_grads = jax.vmap(jax.grad(loss_fn), in_axes=(None, 0, 0))
```

模样本 Gradient――一行代码―― 在 PyTorch 中,如果没有黑客,几乎不可能做到――

### pmap:跨设备 موازی داده ها

```python
parallel_step = jax.pmap(train_step, axis_name='devices')
```

`pmap`会把函数复制到所有可用设备 (GPU/TPU) 上,并切分批――在函数内部,`jax.lax.pmean`و`jax.lax.psum`会跨设备同步 درجه بندی

استفاده گوگل`pmap`(و جانشينش)`shard_map`) عبر هزاران تراشه TPU v5e  آموزش دوقلوها。编程模型是:编写单设备版本,用 `pmap`بسته بسته، تکمیل شده

### پیتر: ساختار داده عمومی

JAX 操作是 pytrees:由列,tuples,dicts 和 arrays 嵌套组合而成的结构──你的模型参数就是一个 pytree:

```python
params = {
    'layer1': {'w': jnp.zeros((784, 256)), 'b': jnp.zeros(256)},
    'layer2': {'w': jnp.zeros((256, 128)), 'b': jnp.zeros(128)},
    'layer3': {'w': jnp.zeros((128, 10)),  'b': jnp.zeros(10)},
}
```

هر جاکس 转换:`grad``jit``vmap`، تو ميدوني چطوري از اينجوري برمي گردي`jax.tree.map(f, tree)`میدونم`f`应用到每个叶子上. این روش بهینه سازی یک بار تمام پارامتر ها را به روز می کند:

```python
params = jax.tree.map(lambda p, g: p - lr * g, params, grads)
```

 هیچ`.parameters()`روش:                                                                                                                                                                                                                                                              

### 函数式 vs 面向对象

PyTorch وضع ذخیره شده در داخل object:

```python
class Model(nn.Module):
    def __init__(self):
        self.linear = nn.Linear(784, 10)

    def forward(self, x):
        return self.linear(x)
```

JAX استفاده از تابع خالص حالت آشکار:

```python
def predict(params, x):
    return jnp.dot(x, params['w']) + params['b']
```

پارام ها منتقل می شوند. هیچ چیز ذخیره نمی شود. هیچ چیز تغییر نمی کند. این به هر تابع اجازه می دهد تا قابل آزمایش باشد.

### JAX 生态

جکس به تو ابتدایی ها می دهد

| Library | Role | Style |
|---------|------|-------|
| **Flax** (Google) | Neural Network layers | 带显式状态的 `nn.Module` |
| **Equinox** (Patrick Kidger) | Neural Network layers | 基于 Pytree，Pythonic |
| **Optax** (DeepMind) | Optimizers + LR schedules | 可组合的 Gradient transforms |
| **Orbax** (Google) | Checkpointing | 保存/恢复 pytrees |
| **CLU** (Google) | Metrics + logging | 训练循环工具 |

Optax استانداردی Optimizer 库.

```python
optimizer = optax.chain(
    optax.clip_by_global_norm(1.0),
    optax.adam(learning_rate=1e-3),
)
```

### چطوره با جاکس، چطوره با پيتورچ

| Factor | JAX | PyTorch |
|--------|-----|---------|
| TPU support | 一等支持（Google 同时构建了两者） | 社区维护（torch_xla） |
| GPU support | 良好（通过 XLA 使用 CUDA） | 同类最佳（原生 CUDA） |
| Debugging | 困难（tracing + compilation） | 简单（eager，逐行） |
| Ecosystem | 偏研究（Flax、Equinox） | 庞大（HuggingFace、torchvision 等） |
| Hiring | 小众（Google/DeepMind/Anthropic） | 主流（到处都是） |
| Large-scale training | 更优（XLA、pmap、mesh） | 良好（FSDP、DeepSpeed） |
| Prototyping speed | 较慢（函数式开销） | 较快（修改然后运行） |
| Production inference | TensorFlow Serving、Vertex AI | TorchServe、Triton、ONNX |
| Who uses it | DeepMind (Gemini)、Anthropic (Claude) | Meta (Llama)、OpenAI (GPT)、Stability AI |

پاسخ صادقانه این است: مگر اینکه شما دلایل خاصی برای استفاده از JAX داشته باشید، یا با PyTorch استفاده کنید.

### تعداد تصادفی JAX

JAX  هیچ حالت همه جا ندارد. هر عملیاتی که انجام می دهد نیاز به کلید PRNG مشخص دارد:

```python
key = jax.random.PRNGKey(42)
key1, key2 = jax.random.split(key)
w = jax.random.normal(key1, shape=(784, 256))
```

اول اين باعث عصباني ميشه اما اين تضمین ميکنه که ميتونه از بين دستگاه ها و از بين سازمانده بشه و اين از طرف PyTorch است`torch.manual_seed`در چند GPU  تنظیم شده تحت قابلیت تضمین نیست


```figure
batchnorm-effect
```

## ساختش

### 步骤1: تنظیم و داده

ما با استفاده از JAX و Optax در MNIST آموزش یک 3 لایه MLP٬784 个输入، دو دسته با 256 و 128 لایه پنهان از نورون ها٬10 个输出类别٬

```python
import jax
import jax.numpy as jnp
from jax import random
import optax

def get_mnist_data():
    from sklearn.datasets import fetch_openml
    mnist = fetch_openml('mnist_784', version=1, as_frame=False, parser='auto')
    X = mnist.data.astype('float32') / 255.0
    y = mnist.target.astype('int')
    X_train, X_test = X[:60000], X[60000:]
    y_train, y_test = y[:60000], y[60000:]
    return X_train, y_train, X_test, y_test
```

### 步骤 2: شروع کردن پارامتر

没有类──只有一个返回 pytree 的函数:

```python
def init_params(key):
    k1, k2, k3 = random.split(key, 3)
    scale1 = jnp.sqrt(2.0 / 784)
    scale2 = jnp.sqrt(2.0 / 256)
    scale3 = jnp.sqrt(2.0 / 128)
    params = {
        'layer1': {
            'w': scale1 * random.normal(k1, (784, 256)),
            'b': jnp.zeros(256),
        },
        'layer2': {
            'w': scale2 * random.normal(k2, (256, 128)),
            'b': jnp.zeros(128),
        },
        'layer3': {
            'w': scale3 * random.normal(k3, (128, 10)),
            'b': jnp.zeros(10),
        },
    }
    return params
```

او- شروع، دست动完成── سه کلید PRNG از یک دانه در میان تقسیم  بیرون── هر وزن 都是嵌套 dict 中的不可变阵列──

### 步骤 3: گذرگاه پیش رو

```python
def forward(params, x):
    x = jnp.dot(x, params['layer1']['w']) + params['layer1']['b']
    x = jax.nn.relu(x)
    x = jnp.dot(x, params['layer2']['w']) + params['layer2']['b']
    x = jax.nn.relu(x)
    x = jnp.dot(x, params['layer3']['w']) + params['layer3']['b']
    return x

def loss_fn(params, x, y):
    logits = forward(params, x)
    one_hot = jax.nn.one_hot(y, 10)
    return -jnp.mean(jnp.sum(jax.nn.log_softmax(logits) * one_hot, axis=-1))
```

纯函数――پاراموز 输入, پیش بینی 输出――没有 `self`، حالت ذخیره سازی نداره`loss_fn`از صفر محاسبه: نرم حداکثر ٬log٬منفي متوسط٬

### 步骤 4:JIT-آموز شده  آموزش مرحله

```python
@jax.jit
def train_step(params, opt_state, x, y):
    loss, grads = jax.value_and_grad(loss_fn)(params, x, y)
    updates, opt_state = optimizer.update(grads, opt_state, params)
    params = optax.apply_updates(params, updates)
    return params, opt_state, loss

@jax.jit
def accuracy(params, x, y):
    logits = forward(params, x)
    preds = jnp.argmax(logits, axis=-1)
    return jnp.mean(preds == y)
```

`jax.value_and_grad`در زماني که از دست دادن به دست دادن به دست آوردن ارزش و درجه`@jax.jit`بعد از اولین استفاده، هر مرحله آموزش دیگر با پایتون تماس نمی گیرد.

### مرحله 5: چرخه آموزش

```python
optimizer = optax.adam(learning_rate=1e-3)

X_train, y_train, X_test, y_test = get_mnist_data()
X_train, X_test = jnp.array(X_train), jnp.array(X_test)
y_train, y_test = jnp.array(y_train), jnp.array(y_test)

key = random.PRNGKey(0)
params = init_params(key)
opt_state = optimizer.init(params)

batch_size = 128
n_epochs = 10

for epoch in range(n_epochs):
    key, subkey = random.split(key)
    perm = random.permutation(subkey, len(X_train))
    X_shuffled = X_train[perm]
    y_shuffled = y_train[perm]

    epoch_loss = 0.0
    n_batches = len(X_train) // batch_size
    for i in range(n_batches):
        start = i * batch_size
        xb = X_shuffled[start:start + batch_size]
        yb = y_shuffled[start:start + batch_size]
        params, opt_state, loss = train_step(params, opt_state, xb, yb)
        epoch_loss += loss

    train_acc = accuracy(params, X_train[:5000], y_train[:5000])
    test_acc = accuracy(params, X_test, y_test)
    print(f"Epoch {epoch + 1:2d} | Loss: {epoch_loss / n_batches:.4f} | "
          f"Train Acc: {train_acc:.4f} | Test Acc: {test_acc:.4f}")
```

10 دوره¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

توجه کنید که چیزی از دست داده نشده`.zero_grad()`، هیچ`.backward()`، هیچ`.step()`△ کل تازه شدن یک بار در یک مجموعه عمل انجام می شود.`train_step`内部。

## استفاده کن

### فلان: گوگل 标准

فلانس رایج ترین شبکه عصبی جاز است`nn.Module`از طریق مدیریت حالت آشکار استفاده می شود:

```python
import flax.linen as nn

class MLP(nn.Module):
    @nn.compact
    def __call__(self, x):
        x = nn.Dense(256)(x)
        x = nn.relu(x)
        x = nn.Dense(128)(x)
        x = nn.relu(x)
        x = nn.Dense(10)(x)
        return x

model = MLP()
params = model.init(jax.random.PRNGKey(0), jnp.ones((1, 784)))
logits = model.apply(params, x_batch)
```

结构与 PyTorch 相同,但 `params`با مدل جدا شده`model.init()`创建 پارامس`model.apply(params, x)`运行前行: 模型对象没有状态:

### شبابر: پایتون 替代方案

Equinox (به انگلیسی: Equinox) توسط پاتریک کیجر (به انگلیسی: Patrick Kidger)

```python
import equinox as eqx

model = eqx.nn.MLP(
    in_size=784, out_size=10, width_size=256, depth=2,
    activation=jax.nn.relu, key=jax.random.PRNGKey(0)
)
logits = model(x)
```

مدل 本身就是一个字树――不需要 `.apply()`◊参数就是 مدل ورق¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

### Optax:可组合 بهینه سازی کننده ها

Optax 将 Gradient transformation و update 解:

```python
schedule = optax.warmup_cosine_decay_schedule(
    init_value=0.0, peak_value=1e-3,
    warmup_steps=1000, decay_steps=50000
)

optimizer = optax.chain(
    optax.clip_by_global_norm(1.0),
    optax.adamw(learning_rate=schedule, weight_decay=0.01),
)
```

کپی گریادینت٬ نرخ یادگیری گرم شدن٬ کاهش وزن:全部组合成一条变化链──每个变化都会看到 Gradient,修改它们,然后传给下一个──没有单体优化器类──

## تحویلش بده

**安装：**

```bash
pip install jax jaxlib optax flax
```

با پشتیبانی از GPU:

```bash
pip install jax[cuda12]
```

استفاده از TPU ((گوجل کلاو):

```bash
pip install jax[tpu] -f https://storage.googleapis.com/jax-releases/libtpu_releases.html
```

**性能陷阱：**

- اولین بار که JIT خیلی آهسته استفاده می کنه
- 避免在JIT 内部使用Python循环 穿越JAX arrays──使用`jax.lax.scan`یا`jax.lax.fori_loop`
- `jax.debug.print()`می توان در JIT 内部工作──普通 `print()`نه رفت
- استفاده کنید`jax.profiler`یا TensorBoard پروفایل بسازیم.
- جاکس 默认会预分配 75% حافظه GPU 设置`XLA_PYTHON_CLIENT_PREALLOCATE=false`قابل استفاده

**Checkpointing：**

```python
import orbax.checkpoint as ocp
checkpointer = ocp.PyTreeCheckpointer()
checkpointer.save('/tmp/model', params)
restored = checkpointer.restore('/tmp/model')
```

**本课会产出：**
- `outputs/prompt-jax-optimizer.md`: یک برای انتخاب مناسب JAX بهینه سازی  تنظیم فوری
- `outputs/skill-jax-patterns.md`: یک گنجانده JAX 中 فنکشنل الگوهای مهارت

## تمرین

1. 给 MLP 添加 dropout──在 JAX,dropout 需要一个PRNG键:把键 穿越前进通过,并为每个 dropout layer 分裂──比较使用和不使用 dropup时的测试精度──

2. استفاده کنید`jax.vmap`برای دسته ای که شامل 32张 MNIST تصاویر است  محاسبه به صورت نمونه Gradient  محاسبه به صورت نمونه هر نمونه Gradient Norm  کدام نمونه دارای بیشترین Gradient هستند و چرا؟

3. با یک استفاده عمومی`mlp_forward(params, x)`替换手动前进 函数,使其适用于任意数量的层──使用 `jax.tree.leaves`خودآگاهي در عمق معلومه

4. استفاده و عدم استفاده`@jax.jit`در آموزش مرحله ای.٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

5. از طریق ترکیب`optax.chain(optax.clip_by_global_norm(1.0), optax.adam(1e-3))`实现 گرافیک درجه بندی. 分别使用和不使用 گرافیک درجه بندی. 进行训练.

## 关键术语

| Term | 人们通常怎么说 | 它实际上的意思 |
|------|----------------|----------------------|
| XLA | “让 JAX 变快的东西” | Accelerated Linear Algebra：一个编译器，会融合操作，并从计算图生成优化后的 GPU/TPU kernels |
| JIT | “Just-in-time compilation” | JAX 在第一次调用时 trace 函数，编译到 XLA，然后在后续调用中运行编译后的版本 |
| Pure function | “没有副作用” | 输出只依赖输入的函数：没有全局状态，没有 mutation，没有显式 keys 时没有 randomness |
| vmap | “Auto-batching” | 将处理单个样本的函数转换为处理 batch 的函数，无需重写 |
| pmap | “Auto-parallelism” | 将函数复制到多个设备上，并切分输入 batch |
| Pytree | “arrays 的嵌套 dict” | 任何由 lists、tuples、dicts 和 arrays 组成、JAX 可以遍历和转换的嵌套结构 |
| Tracing | “记录计算” | JAX 用抽象值执行函数来构建计算图，而不计算真实结果 |
| Functional autodiff | “函数的 grad” | 通过转换函数来计算导数，而不是把 Gradient 存储附着到 tensors 上 |
| Optax | “JAX 的 Optimizer 库” | 一个可组合的 Gradient transformations 库：Adam、SGD、clipping、scheduling，可以串联在一起 |
| Flax | “JAX 的 nn.Module” | Google 的 JAX Neural Network 库，在保持状态显式的同时添加 layer 抽象 |

## 延伸阅读

- اسناد JAX: https://jax.readthedocs.io/-- 官方文档,包含关于 Graduate   和 vmap 的优秀教程
- JAX: تحولات قابل ترکیب برنامه های پایتون+نمپی(برادبری و همکارانش، 2018) -- 解释设计哲学的原始论文
- اسناد فلان: https://flax.readthedocs.io/-- Google JAX شبکه عصبی 库
- پاتریک کیجر،Equinox: شبکه های عصبی در JAX از طریق PyTrees قابل تماس و تحولات فیلتر شده(2021)--
- DeepMind,Optax: تبدیل و بهینه سازی گرادینتی ترکیب شده -- 标准 Optimizer 库
- You Don't Know JAX(Colin Raffel, 2020) - یک مقاله درباره ی پشه های JAX   و الگوهای آن، نویسنده ی T5 یکی از نویسندگان
