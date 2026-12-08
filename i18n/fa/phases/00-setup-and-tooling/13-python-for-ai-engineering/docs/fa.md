# 面向 AI 工程的 پایتون

> بیشتر کد های این دوره از یک گروه از Python استفاده می کنند. قبل از اینکه در دوره های بعدی ریاضی و مدل به آنها وابسته باشند، ابتدا آنها را در اینجا بدست آورید.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** 开发环境、Python 环境
**Time:** ~120 分钟

## هدف یادگیری

- 阅读课程代码中最常见的习惯用法,从解包和f字符串到数据类与推导式──
-  پیدا کردن سه نوع خطا که گزارش نمی دهد اما نتایج اشتباه را به وجود می آورد Python  مشکل: اشتراک گذاری لیست  قابل تغییر پیش فرض و تولید کننده های تمام شده 
-  فقط با استفاده از پایگاه استاندارد، ساخت CSV با JSON 加载器٬ همراه با تقسیم داده های دانه های همراه، و همچنین تولید کننده کمی کلان٬
- با استفاده از خالص پایتون  نوشتن نقطه积、 متوسط ارزش و استاندارد差 محاسبه، و اندازه گیری سرعت و میزان حافظه.
- توضیح دهید چرا چرخه ی خالص پایتون از ارزش های عددی کندتر است و همچنین چگونه NumPy 广播 چرخه را به کد های بعد از تهیه منتقل می کند.

## 问题

در کلاس های بعد از این مرحله با استفاده از پایتون معمولی برای انجام حساب و مدل ریاضی، در 541 فایل پایتون در کلاس، 276 واردات شد.`dataclasses`                                                                                                                                                                                                                                                              `random.seed`یا ایجاد`random.Random`生成器── اگر با این عادت ها آشنا نیستید، وقتی می خواهید ریاضی را درک کنید، مشغول به درک زبان هستید──

پایتون نیز برخی از آنها را دارد که اطلاعات غلط را نمی دهد٬ بلکه منجر به نتایج غلط می شود٬ دو نام می تواند به یک لیست اشاره کند، بنابراین با تغییر یک نام، لیست را تغییر می دهد٬ همچنین محتوای نام دیگری را تغییر می دهد٬ متذکر به مقدار خود را در میان چندین بار استفاده می کند٬٬ تولید کننده یک بار به بعد از خالی می شود، بنابراین دوره تمرین دوم به داده ها نمی رسد، از دست دادن نیز تغییر نمی کند٬٬

آخرین مشکل سرعت است. در کامپیوترهای آزمایش ما، چرخه ی خالص پایتون برای محاسبه یک میلیون نقطه ی فلو، حدود ۳۰ میلی ثانیه نیاز دارد.

## 概念

### 课程代码使用哪些写法

ما استفاده می کنیم`ast`模块解析了 `phases/*/*/code/`در میان تمام 541 فایل پایتون است. آمار زیر حداقل یک بار از فایل های ساختار مناسب استفاده شده است. آمار از نوشتن این کلاس در روز است. با اضافه شدن کلاس جدید تغییر می کند.

| 结构 | 文件数 | 占比 |
|-----------|-------|-------|
| 函数定义 | 541 | 100% |
| `if __name__ == "__main__":` | 529 | 98% |
| f 字符串 | 517 | 96% |
| 元组解包 | 448 | 83% |
| 类 | 379 | 70% |
| 列表推导式 | 375 | 69% |
| 函数类型标注 | 342 | 63% |
| 生成器表达式 | 326 | 60% |
| 切片 | 314 | 58% |
| `lambda` | 175 | 32% |
| `try` 与 `except` | 120 | 22% |
| `with` 语句 | 96 | 18% |
| 字典推导式 | 93 | 17% |
| 使用 `yield` 的生成器函数 | 14 | 3% |

وضعیت واردات نشان می دهد که کدام یک از مهمترین استانداردها هستند. در 541 پرونده، 340 مورد از آنها در نظر گرفته شده است.`from __future__ import annotations`开头,276 个导入 `dataclasses``math``random`و`json`模块分别出现在187、175和126 文件中──`collections`در حال حاضر در 70 پرونده ظاهر شده`itertools`فقط در 4 پرونده ظاهر شده

没有课程调用 `map()`یا`filter()`این کار را انجام داده است. بیش از 140 پرونده مورد استفاده قرار گرفته است.`sorted``min``max`یا`.sort`时使用了 `key=`函数──本课会 بیشترین زمان را در این لیست ها با استفاده از عادت های قبلی می گذرانند.

### 名称引用对象

در پایتون، متغیر نامی است که به یک شی اشاره می کند. ارزش نامی به یک شی متصل می شود، نه به یک شی که به یک شی نقل می شود. هنگامی که دو نام به یک لیست اشاره می کنند، از طریق تغییر نامی که انجام می شود، دو نام قابل مشاهده هستند. اعداد،字符串 و عناصر قابل تغییر هستند. بنابراین این قانون به آنها مشکلی نمی دهد. لیست،字典 و مجموعه قابل تغییر است، بنابراین نیاز به نسخه مستقل در زمان ایجاد副本 است.

### 列表保存指针,数组保存数值

لیست پایتون به طور مستقیم مقدار ذخیره سازی نیست، بلکه شاخص ذخیره سازی است، هر شاخص به یک شی کامل پایتون اشاره می کند. در 64 بیت CPython، هر شاخص 8 بیت است.`float`对象占 24 字节──NumPy 的 `float64`اعداد و ارقام 8 字节 اصلی را در یک کلوپ内存 ذخیره می کنند.

```mermaid
graph LR
    subgraph PY["Python list of 3 floats"]
        L["list object<br/>3 pointers, 8 bytes each"] --> F1["float object<br/>24 bytes"]
        L --> F2["float object<br/>24 bytes"]
        L --> F3["float object<br/>24 bytes"]
    end
    subgraph NP["NumPy float64 array of 3 values"]
        A["one data block<br/>3 values, 8 bytes each"]
    end
```

列表循环处理每一个元素时必须做很多工作――解释器逐条执行字节码指令――对于每一个元素,它沿线指针找到对象,检查每个操作数的类型,再调用浮点乘法代码,并创建一个Python 浮点对象以保存结果――

NumPy برای یک عملیات با ارزش اولیه، انجام همان عملیات را انجام می دهد. این فقط برای کل انیمیشن یک بار نوع داده را بررسی می کند، برای هر عنصر ایجاد پیتون برای اشیاء نمی کند.`(x - mean) / std`,再由库执行循环──本课的向量函数也遵循这个原则: هر تابع فقط یک عملیات数组 را انجام می دهد، پس از آن می توان آن را به یک بار NumPy 调用

### 列表保存全部元素,生成器 هر بار ذخیره کردن یک

列表推导式会在执行下一行之前构建全部元素──生成器则在调用者每次请求下一个元素时,才构建一个元素── ذخیره سازی در لیست با افزایش تعداد عناصر; مهم نیست که عناصر زیادی وجود داشته باشد, ذخیره سازی در تولید کننده تقریباً تغییر نمی کند──

دستگاه تولید فقط می تواند یک بار از طریق... بعد از آخرین عنصر، هر درخواست هر لحظه به سمت حرکت می رسد.`StopIteration`، پس دومين بار ازش عبور کرد`for`循环拿不到任何元素──训练代码每轮都会读取一次数据集,因此必须为每轮创建新生成器──

در کد درس، عملکرد تولید کننده به ندرت وجود دارد، اما بارنده های داده که از برنامه های یادگیری عمیق استفاده می کنند، اجزای قابل پیشگیری از داده ها هستند، بنابراین این ایده در هر چرخه آموزشی وجود دارد.

```figure
s0-list-vs-generator
```

## عادت های لازم برای یادگیری

هر کود بلاک در این بخش می تواند به طور مستقل اجرا شود.`python3`运行──代码块需要Python 3.11或最新版本,这是我们在开发环境课程中安装的版本──

### 1. √ ارزش ظرف و تحلیل

پایتون دارای چهار دستگاه داخلی است. لطفاً موقعیت های مناسب خود را درک کنید.

| 类型 | 示例 | 有序 | 可变 | 在课程中的典型用途 |
|------|---------|---------|------------|---------------------------|
| `list` | `[0.5, 1.2]` | 是 | 是 | 样本、损失、权重 |
| `tuple` | `(32, 784)` | 是 | 否 | 形状、固定记录、字典键 |
| `dict` | `{"lr": 0.01}` | 按插入顺序 | 是 | 配置、词表、JSON 行 |
| `set` | `{"cat", "dog"}` | 否 | 是 | 唯一 token、重叠检查 |

کدهای زیر نشان می دهد که ارزش های ارجاعی لیست را تکرار نمی کنند.

```python
weights = [0.5, -1.2, 3.0]
alias = weights
alias[0] = 99.0
print(weights)

independent = list(weights)
independent[1] = 0.0
print(weights, independent)

grid = [[0] * 3] * 2
grid[0][0] = 1
print(grid)

grid = [[0] * 3 for _ in range(2)]
grid[0][0] = 1
print(grid)
```

```text
[99.0, -1.2, 3.0]
[99.0, -1.2, 3.0] [99.0, 0.0, 3.0]
[[1, 0, 0], [1, 0, 0]]
[[1, 0, 0], [0, 0, 0]]
```

اظهار نظر`[[0] * 3] * 2`创建 یک لیست سطحی بیرونی، دو مورد از آن به یک لیست سطحی داخلی اشاره دارد. 推导式则为每一行创建新内层列表.

解包在一行中将序列元素赋予多个名称──带星号的名称收集剩余元素──f 字符串将表达的值嵌入字符串,也可以在冒号之后指定格式──

```python
shape = (32, 784)
batch_size, n_features = shape
first, *middle, last = [1, 2, 3, 4, 5]
x, y = 1.0, 3.0
x, y = y, x

config = {"lr": 0.01, "epochs": 5}
config["seed"] = 7
tokens = ["the", "cat", "sat", "on", "the", "mat"]
vocab = set(tokens)

print(batch_size, n_features, first, middle, last, x, y)
print(config.get("momentum", 0.9), "cat" in vocab, len(vocab))
print(f"lr={config['lr']:.0e} loss={0.123456:.3f} n={60_000:,} {batch_size=}")
```

```text
32 784 1 [2, 3, 4] 5 3.0 1.0
0.9 True 5
lr=1e-02 loss=0.123 n=60,000 batch_size=32
```

键不存在时`dict.get`返回默认值──无论集合大小如何,集合上的 `in`زمان لازم برای چک کردن همه تقریباً یکسان است.`{batch_size=}`形式 همزمان چاپ اسم و ارزش، به کمک调试──

切片 `a[start:stop:step]`包含 `start`, doesn't include `stop`◊ منفی شاخص از آخر شروع شمارش ◊ قطعات لیست یک لیست جدید است، بنابراین برای قطعات لیست بزرگ، تمام شاخص های در محدوده قطعات نسخه برداری می باشد.

```python
tokens = ["<s>", "the", "cat", "sat", "on", "the", "mat", "</s>"]
print(tokens[1:-1])
print(tokens[:3], tokens[-3:])
print(tokens[::2])
print(tokens[::-1][:2])
windows = [tokens[i:i + 3] for i in range(len(tokens) - 2)]
print(len(windows), windows[0])
```

```text
['the', 'cat', 'sat', 'on', 'the', 'mat']
['<s>', 'the', 'cat'] ['the', 'mat', '</s>']
['<s>', 'cat', 'on', 'mat']
['</s>', 'mat']
6 ['<s>', 'the', 'cat']
```

### 2. 推导式

推导式通过 یک عبارت، از اشیاء قابل ساخت فهرست٬字典 یا مجموعه٬ خواندن آن به حساب ریاضیاتی توصیف شده نزدیک است٬

```python
scores = [0.91, 0.42, 0.77, 0.15, 0.66]
labels = [1 if s >= 0.5 else 0 for s in scores]
high = [s for s in scores if s > 0.6]
squares = {i: i * i for i in range(4)}
lengths = {len(word) for word in ["a", "bb", "cc", "ddd"]}
sum_sq = sum(s * s for s in scores)

matrix = [[1, 2, 3], [4, 5, 6]]
transposed = [list(column) for column in zip(*matrix)]
flat = [v for row in matrix for v in row]

print(labels, high, squares, lengths, round(sum_sq, 4))
print(transposed, flat)
```

```text
[1, 0, 1, 0, 1] [0.91, 0.77, 0.66] {0: 0, 1: 1, 2: 4, 3: 9} {1, 2, 3} 2.0555
[[1, 4], [2, 5], [3, 6]] [1, 2, 3, 4, 5, 6]
```

آخرين`if`فقط بخش هایی از عناصر رو نگه داری`for`بیان پیش رو می تواند بیان مشروط باشد، یعنی`a if condition else b`✿ دوتا`for`ترتیب اجرا از 子句, با دو چرخه嵌套 یکسان.

圆括号创建生成器表达式──在 `sum(s * s for s in scores)`در وسط`sum`هر بار که یک مقدار مربع را بخوان، پایتون نمی تواند لیست بسازد.`zip(*matrix)`در میان، ستاروگ ها هر خط را به عنوان یک عنصر مستقل وارد می کنند،`zip`به عنوان یک عنصر در همان موقعیت با هم...

### 3. 函数、参数与闭包

默认值让参数变为可选. 关键字实参在调用时明确指定形参名称. 参数列表中单独的.`*`، به عنوان یک پارامتر بعدی قرار می گیرد که فقط از طریق کلید واژه ها وارد شود.

```python
def clip(value, low=0.0, high=1.0):
    return max(low, min(high, value))


def train(data, *, lr=0.01, epochs=3):
    return f"{len(data)} samples, lr={lr}, epochs={epochs}"


def make_scaler(factor):
    def scale(values):
        return [v * factor for v in values]
    return scale


print(clip(1.7), clip(-3.0, low=-1.0), clip(0.4, high=0.3))
print(train([1, 2, 3], lr=0.1))
to_percent = make_scaler(100)
print(to_percent([0.25, 0.5]))
```

```text
1.0 -1.0 0.3
3 samples, lr=0.1, epochs=3
[25.0, 50.0]
```

استفاده فقط از کلید واژه ها`train(data, 0.1, 3)`اینجوری میشناسن`TypeError`◊调用者 باید نوشته شود`lr=0.1`، بنابراین دو عدد ارزش نمی خواهد در خارج از محل تغییر.

内部函数 `scale`استفاده کنید از ایجادش در میان تابع`factor`✿ تا وقتي که`scale`هنوز هست، پایتون به خاطرش باقی می ماند`factor` نگه داشتن تابع متغیرات سازنده به عنوان بسته نامیده می شود.

`lambda`در واقع، این کد در حال استفاده است.`key=`函数,第 8 部分会介绍这种用法──

Python در اجرا`def`语句时, فقط یک بار ارزش默认 محاسبه کنید. هر بار که از ارزش默认 استفاده می کنید، همه چیز همان موضوع است.

```python
def add_bad(item, bucket=[]):
    bucket.append(item)
    return bucket


def add_good(item, bucket=None):
    if bucket is None:
        bucket = []
    bucket.append(item)
    return bucket


add_bad("a")
print(add_bad("b"))
add_good("a")
print(add_good("b"))
```

```text
['a', 'b']
['b']
```

列表、字典或集合的默认值应使用 `None`, و در داخل تابع ایجاد اشیاء جدید.

### 4. 类与数据类

`@dataclass`装饰器根据带类型标注的字段,生成 `__init__``__repr__`و`__eq__`✿ تنظیم`frozen=True`后,对象创建后不可修改, می توان با استفاده از یک کایبنوش یا وارد مجموعه شده بود.

```python
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Example:
    features: tuple[float, ...]
    label: int


@dataclass
class TrainConfig:
    lr: float = 0.01
    epochs: int = 5
    hidden: list[int] = field(default_factory=lambda: [64, 32])

    def describe(self):
        return f"lr={self.lr} epochs={self.epochs} hidden={self.hidden}"


ex = Example((1.5, 2.0), 1)
print(ex)
print(ex == Example((1.5, 2.0), 1), len({ex, Example((1.5, 2.0), 1)}))
print(TrainConfig(epochs=10).describe())
try:
    ex.label = 0
except AttributeError as err:
    print(type(err).__name__)
```

```text
Example(features=(1.5, 2.0), label=1)
True 1
lr=0.01 epochs=10 hidden=[64, 32]
FrozenInstanceError
```

`field(default_factory=...)`برای هر مثال یک لیست جدید ارائه می شود. این مسئله را حل می کند که به عنوان یک بخش سوم از بخش داده ها مشابه با ارزش های متمایز مشترک است.

特殊方法将类与Python 语法连接起来──`len(ds)`调用 `__len__`،`ds[2]`调用 `__getitem__`

```python
class SquaresDataset:
    def __init__(self, n):
        self.n = n

    def __len__(self):
        return self.n

    def __getitem__(self, index):
        if not 0 <= index < self.n:
            raise IndexError(index)
        return index, index * index


ds = SquaresDataset(4)
print(len(ds), ds[2])
print(list(ds))
```

```text
4 (2, 4)
[(0, 0), (1, 1), (2, 4), (3, 9)]
```

حتی هیچ`__iter__`روش`list(ds)`内部 `for`循环也能工作──Python 依次使用 0、1、2 等索引调用 `__getitem__`تا وقتي که رسيدم`IndexError`✿ نقشه برداری از داده های PyTorch نیز از دو روش مشابه استفاده می شود:`__len__`و`__getitem__`

### 5. 代器与生成器

کـاـدـیـهـیـه که میـتـهـدـدـه`for`循环接受对象――`iter()`از میان گرفتن 代器`next()`به 代器 درخواست یک عنصر. 代器 بدون عناصر بیشتر، می تواند触发.`StopIteration``for`循环替你调用 `next()`و با هم ملاقات کرد`StopIteration`时停止――

```python
numbers = [10, 20, 30]
it = iter(numbers)
print(next(it), next(it), next(it))
try:
    next(it)
except StopIteration:
    print("no more items")


def countdown(n):
    while n > 0:
        yield n
        n -= 1


gen = countdown(3)
print(type(gen).__name__)
print(list(gen))
print(list(gen))
```

```text
10 20 30
no more items
generator
[3, 2, 1]
[]
```

函数体中包含 `yield`تابع یک تابع تولید کننده است. به جای اجرای هر کد در تابع، به یک عامل تولید کننده باز می گردد.`next()`تا آخر کار می کنم`yield`، نه توقف کرد اونجا`list(gen)`براي اولين بار استفاده از توليدگر تمام شده

دستگاه تولیدی می تواند به صورت جداگانه فایل ها را بخواند.

```python
import os
import tempfile


def read_rows(path):
    with open(path, encoding="utf-8") as fh:
        header = fh.readline().rstrip("\n").split(",")
        for line in fh:
            yield dict(zip(header, line.rstrip("\n").split(",")))


with tempfile.TemporaryDirectory() as tmp:
    path = os.path.join(tmp, "rows.csv")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("x,label\n")
        fh.writelines(f"{i * 0.5},{i % 2}\n" for i in range(5))
    rows = read_rows(path)
    print(next(rows))
    print(sum(1 for _ in rows))
```

```text
{'x': '0.0', 'label': '0'}
4
```

`read_rows`هر بار فقط يه خط از پرونده ها توي حافظه نگه داشته ميشه`read_rows`◊ برای مثال کوتاه، اینجا مستقیماً بر روی逗号切分.`csv`模块。

```python
import sys

as_list = [i * i for i in range(1_000_000)]
as_generator = (i * i for i in range(1_000_000))
print(sys.getsizeof(as_list), sys.getsizeof(as_generator))
print(sum(as_list) == sum(as_generator))
```

در 64 سایت CPython بالا، گزارش لیست حدود 8 MB، تولید کننده حدود 200 字节。`sys.getsizeof`فقط فهرست خود را نشان می دهد، تعداد کامل اشیاء نیز از اضافی内存 استفاده می کنند.`tracemalloc` اندازه گیری حداکثر واقعی، ما در دوره های آزمون و تحلیل عملکرد استفاده کرده ایم.

### 6. 上下文 مدیر و غیر معمول

`with`语句先执行准备代码,再运行语句体,最后执行清理代码──即使语句体抛出异常,清理也会执行──`open()` object file returned (عبارۀ پرونده بازگردانده شده) یک مدیر زیرنویس مسئول بسته شدن پرونده است.

در دوره تحليل عملکردي، ما يه خطي نوشتيم`__enter__`و`__exit__``Timer`类──`contextlib.contextmanager`装饰器 می تواند از تولید کننده ایجاد شود و از نوع اشیاء استفاده شود.`yield`之前的代码负责准备,`finally`块 مسئول تصفیه

```python
import time
from contextlib import contextmanager


@contextmanager
def timer(label):
    start = time.perf_counter()
    try:
        yield
    finally:
        print(f"{label}: {(time.perf_counter() - start) * 1000:.1f} ms")


def parse_label(text):
    try:
        return int(text)
    except ValueError:
        raise ValueError(f"label must be an integer, got {text!r}") from None


with timer("sum of squares"):
    total = sum(i * i for i in range(200_000))

print(parse_label("3"))
try:
    parse_label("cat")
except ValueError as err:
    print("rejected:", err)
```

```text
sum of squares: 9.4 ms
3
rejected: label must be an integer, got 'cat'
```

زماني که روي دستگاهت اندازه ميگي فرق ميکنه`except`子句中,写明预期的具体异常,例如 `ValueError`یا`KeyError`                                                                                                                                                                                                                                                              `except:`هم مي تونم دستگير بشم`KeyboardInterrupt`، بنابراین Ctrl + C ممکن است نمی تواند از شامل چرخه آن جلوگیری کند.`from None`

### 7. 类标签、模块与主程序保护

类标告诉读者函数接受什么、返回什么──Python 运行代码时不会检查这些标签──mypy 等类标查器会在代码运行前读取它们──

```python
from __future__ import annotations

from collections.abc import Iterable, Sequence


def mean(values: Sequence[float]) -> float:
    if not values:
        raise ValueError("mean() needs at least one value")
    return sum(values) / len(values)


def count_tokens(docs: Iterable[str]) -> int:
    return sum(len(doc.split()) for doc in docs)


def main() -> None:
    print(mean([1.0, 2.0, 4.0]))
    print(count_tokens(["the cat sat", "on the mat"]))
    print(mean.__annotations__)


if __name__ == "__main__":
    main()
```

```text
2.3333333333333335
6
{'values': 'Sequence[float]', 'return': 'float'}
```

استفاده کنید`from __future__ import annotations`时,Python هر علامت را به عنوان یک字符串 ذخیره می کند, همانطور که آخرین خط نشان داده شده است.`Sequence`هرچیزی حمایت کنه`len()`و اشیاء شاخص، به عنوان مثال فهرست یا گروه`Iterable`هرچی که میشه تعریف کنید`for`循环接受对象── بسیاری از اسناد آموزشی از `typing`导入这些相同名称,也同样有效.

هر یک`.py`پرونده ها یه کدوم از اونها هستن`python3 file.py`运行文件时,پایتون 将其 `__name__`设置为 `"__main__"`؛ یک پرونده دیگر وارد آن شد`__name__`则是模块名称──保护条件 تنها در اولین مورد مورد مورد استفاده قرار می گیرد`main()` بنابراین،`code/tests/`آزمون هاي متوسط مي تونن وارد بشه`main.py`و به نمایش نمیذاره

### 8. 文件、JSON、CSV و排序

`pathlib.Path`استفاده کن`/`拼接路径,并能通过一次调用读取或写入整个文件──请始终指定 `encoding="utf-8"`، چون کد گذاری بطور متضاد به سیستم عامل بستگی داره

```python
import csv
import json
import tempfile
from pathlib import Path

rows = [
    {"text": "great movie", "label": 1, "score": 0.93},
    {"text": "boring plot", "label": 0, "score": 0.12},
    {"text": "fine acting", "label": 1, "score": 0.58},
]

with tempfile.TemporaryDirectory() as tmp:
    json_path = Path(tmp) / "reviews.json"
    json_path.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    from_json = json.loads(json_path.read_text(encoding="utf-8"))

    csv_path = Path(tmp) / "reviews.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=["text", "label", "score"])
        writer.writeheader()
        writer.writerows(rows)
    with csv_path.open(newline="", encoding="utf-8") as fh:
        from_csv = list(csv.DictReader(fh))

print(from_json == rows)
print(from_csv[0])

by_score = sorted(rows, key=lambda r: r["score"], reverse=True)
print([r["text"] for r in by_score])
print(max(rows, key=lambda r: r["score"])["text"])
print([r["text"] for r in sorted(rows, key=lambda r: (-r["label"], r["text"]))])
```

```text
True
{'text': 'great movie', 'label': '1', 'score': '0.93'}
['great movie', 'fine acting', 'boring plot']
great movie
['fine acting', 'great movie', 'boring plot']
```

JSON 会将数值保留为数值──CSV 返回的每个字段都是字符串,因此你必须转换各字段──根据`csv`文档的要求,打开 CSV文件时应指定 `newline=""`

`key=`函数 به پایتون برگردد و با ارزش هر عنصر مقایسه کند.`sorted``min`و`max`همه تابع های مشابه را پذیرفته می شود. وومجموعه کلیدها ابتدا با ترتیب اول، فقط با استفاده از مقدار دوم در مرحله و غیره استفاده می کنند.

### 9. 计数、分组与代工具

این دو ماژول ارائه داده های منظم و بدون فرهنگ لغت و ابزار نسل می دهد.

```python
from collections import Counter, defaultdict, deque
from itertools import chain, islice, product

labels = ["cat", "dog", "cat", "bird", "cat", "dog"]
counts = Counter(labels)
print(counts.most_common(2))

positions = defaultdict(list)
for i, label in enumerate(labels):
    positions[label].append(i)
print(dict(positions))

recent = deque(maxlen=3)
for loss in [2.0, 1.5, 1.2, 1.1, 0.9]:
    recent.append(loss)
print(list(recent), round(sum(recent) / len(recent), 3))

print(list(product([0.1, 0.01], [16, 32])))
print(list(chain([1, 2], [3], [4, 5])))
print(list(islice(range(100), 5, 10)))
```

```text
[('cat', 3), ('dog', 2)]
{'cat': [0, 2, 4], 'dog': [1, 5], 'bird': [3]}
[1.2, 1.1, 0.9] 1.067
[(0.1, 16), (0.1, 32), (0.01, 16), (0.01, 32)]
[1, 2, 3, 4, 5]
[5, 6, 7, 8, 9]
```

`Counter`统计标签、 टोकن 等可哈希元素──第一次使用新键时,`defaultdict(list)`به عنوان یک لیست خالی ایجاد می شود، بنابراین، چرخه تقسیم بندی بدون نیاز به بررسی وجود کلید وجود دارد.`deque(maxlen=3)`وقتی عنصر چهارم اضافه می شود، قدیمی ترین عنصر را حذف می کند و به همین ترتیب یک پنجره حرکت برای حفظ ارزش از دست دادن اخیر ایجاد می کند.`enumerate`برای هر عنصر ارائه شده است.

`product`تمام مجموعه ی واردات تولید شده، یعنی شبکه ی فوق پارامتر`chain`می تونم از اول تا آخر از بعد`islice`می توان از هر دستگاهی از جمله تولید کننده استفاده کرد.`islice`

### 10. چرا چرخه ارقام خیلی کند است

`dis`模块打印解释器执行某函数时运行的字节码指令──

```python
import dis


def dot(a, b):
    total = 0.0
    for x, y in zip(a, b):
        total += x * y
    return total


dis.dis(dot)
```

از`FOR_ITER`تا به دستور آن پرتاب شود، برای هر عنصر یک بار اجرا می شود.

در چرخه در مرحله اجرا هرچه کمتر باشد، سرعتش بیشتر می شود.`sum``map`و`zip`等内置函数 با استفاده از C 编写――动手构建部分会在纯Python中测量这种效果; با استفاده از现成工具部分则将整个循环转入NumPy。

## 动手构建

现在构建后续课程需要的组件──完整版位于 `code/main.py`، از`code/tests/test_main.py`测试──下方 هر کود بلاک می تواند به طور مستقل اجرا شود──

### مرحله اول: نوع ثبت و بارنده مجموعه داده

بارنده CSV یا JSON 文件 را برای یک ساختار مشابه:浮点特征元组، اضافه کردن یک عدد کامل برچسب ها.

```python
import csv
import json
import tempfile
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Record:
    features: tuple[float, ...]
    label: int


def row_to_record(row, names, label_field="label"):
    if label_field not in row:
        raise ValueError(f"row has no {label_field!r} field: {row}")
    if set(row) != {*names, label_field}:
        raise ValueError(f"row fields {list(row)} do not match {[*names, label_field]}")
    return Record(tuple(float(row[name]) for name in names), int(row[label_field]))


def load_records(path, label_field="label"):
    path = Path(path)
    if path.suffix == ".json":
        rows = json.loads(path.read_text(encoding="utf-8"))
    elif path.suffix == ".csv":
        with path.open(newline="", encoding="utf-8") as fh:
            rows = list(csv.DictReader(fh))
    else:
        raise ValueError(f"unsupported file type: {path.suffix!r}")
    if not rows:
        return []
    names = [key for key in rows[0] if key != label_field]
    return [row_to_record(row, names, label_field) for row in rows]


with tempfile.TemporaryDirectory() as tmp:
    csv_path = Path(tmp) / "data.csv"
    csv_path.write_text("x1,x2,label\n1.5,60,1\n1.8,82.5,0\n", encoding="utf-8")
    json_path = Path(tmp) / "data.json"
    json_path.write_text('[{"x1": 1.5, "x2": 60, "label": 1}]', encoding="utf-8")
    print(load_records(csv_path))
    print(load_records(json_path))
```

```text
[Record(features=(1.5, 60.0), label=1), Record(features=(1.8, 82.5), label=0)]
[Record(features=(1.5, 60.0), label=1)]
```

اولین صف مشخص کردن ویژگی نام و ترتیب آن`DictReader`و`json.loads`نگه داشتن ترتیب کلید در فایل،字典 نیز نگه داشتن ترتیب وارد کردن کلید. JSON 标准 بدون تعریف ترتیب کلید مورد نظر، بنابراین `row_to_record`按照 اولین خط مشخص شده در ترتیب، با نام خواندن هر خط.  برچسب های گمشده، ویژگی های گمشده یا اضافی، یا نوع فایل نامعلوم، با خبر ها منتشر می شود. `ValueError`، اجازه دهید پرونده های بی فایده در زمان شروع کار متوقف شود.`main.py`هم ارائه شده`save_records`برای نوشتن دو شکل مشابه

### مرحله دوم: تقسیم بندی مجموعه تمرینات و آزمون های تخم

```python
import random


def train_test_split(items, test_fraction=0.2, seed=0):
    if not 0.0 < test_fraction < 1.0:
        raise ValueError(f"test_fraction must be between 0 and 1, got {test_fraction}")
    if len(items) < 2:
        raise ValueError(f"need at least 2 items to split, got {len(items)}")
    order = list(range(len(items)))
    random.Random(seed).shuffle(order)
    n_test = min(max(1, round(len(items) * test_fraction)), len(items) - 1)
    test = [items[i] for i in order[:n_test]]
    train = [items[i] for i in order[n_test:]]
    return train, test


items = list(range(10))
print(train_test_split(items, seed=1))
print(train_test_split(items, seed=1) == train_test_split(items, seed=1))
print(train_test_split(items, seed=2)[1])
print(items)
```

```text
([9, 7, 5, 3, 0, 4, 1, 2], [6, 8])
True
[5, 9]
[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
```

`random.Random(seed)`创建私有随机数生成器──`random.seed(seed)`دوباره همه ی ماژول های مشترک را در یک ژنراتور کلی قرار دهید، بنابراین یک بار در کتابخانه های دیگر استفاده کردن می تواند ترتیب شما را تغییر دهد.`random.seed`,96 个创建`random.Random`❖ 新代码中应使用私有生成器──

函数打乱 یک لیست شاخص است، بنابراین وارد کردن لیست باقی می ماند.`ValueError`◊ در هر مرحله ای از یادگیری داده ها، از جمله استاندارد سازی، باید داده ها را تقسیم کرد.

### 第3 步: تولیدی کوچک

```python
from itertools import islice


def batches(items, batch_size, drop_last=False):
    if batch_size < 1:
        raise ValueError(f"batch_size must be at least 1, got {batch_size}")
    return _batch_iter(iter(items), batch_size, drop_last)


def _batch_iter(iterator, batch_size, drop_last):
    while True:
        batch = list(islice(iterator, batch_size))
        if not batch or (drop_last and len(batch) < batch_size):
            return
        yield batch


print(list(batches(range(10), 4)))
print(list(batches(range(10), 4, drop_last=True)))
squares = (i * i for i in range(7))
print([len(b) for b in batches(squares, 3)])

for epoch in range(2):
    sizes = [len(b) for b in batches(range(10), 4)]
    print(f"epoch {epoch}: {sizes}")
```

```text
[[0, 1, 2, 3], [4, 5, 6, 7], [8, 9]]
[[0, 1, 2, 3], [4, 5, 6, 7]]
[3, 3, 1]
epoch 0: [4, 4, 2]
epoch 1: [4, 4, 2]
```

`islice`از دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران دوران`batch_size`个元素――`batches`فقط نیاز دارم`iter()`در نتیجه، در حال پذیرش لیست ها، اسناد و سایر تولید کنندگان، زمانی که طول کل تعداد کل دسته های کوچک نیست، آخرین دسته کوچک تر می شود.`drop_last=True`ميخوام اين دسته رو از اينجا برم

این کار را به دو تابع تقسیم می کند، چون عملکرد تولید کننده در اولین بار است.`next()`之前不会 اجرا کردن کد... اگه چک رو داخل ژنراتور قرار بدم،`batches(data, 0)`会不报错地返回,错误要到训练循环内才出现.`batches()`، چون تولید کننده فقط یک بار عنصرش را ارائه می دهد

### 第4 步: ریاضیات و استاندارد سازی در مقیاس

```python
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def mean(values):
    if not values:
        raise ValueError("mean() needs at least one value")
    return sum(values) / len(values)


def std(values):
    mu = mean(values)
    return math.sqrt(sum((v - mu) ** 2 for v in values) / len(values))


def make_standardizer(rows):
    columns = list(zip(*rows))
    means = [mean(c) for c in columns]
    scales = [s if s > 0 else 1.0 for s in (std(c) for c in columns)]

    def standardize(row):
        return [(v - m) / s for v, m, s in zip(row, means, scales, strict=True)]

    return standardize


print(dot([1.0, 2.0, 3.0], [4.0, 5.0, 6.0]))
values = [2.0, 4.0, 4.0, 4.0, 5.0, 5.0, 7.0, 9.0]
print(mean(values), std(values))

train_rows = [(1.0, 100.0), (2.0, 300.0), (3.0, 500.0)]
standardize = make_standardizer(train_rows)
print([[round(v, 3) for v in standardize(r)] for r in train_rows])
print([round(v, 3) for v in standardize((4.0, 700.0))])
```

```text
32.0
5.0 2.0
[[-1.225, -1.225], [0.0, 0.0], [1.225, 1.225]]
[2.449, 2.449]
```

 تنظیم `strict=True`后, دو طول طول طول متفاوت,`zip`میذارم بیرون`ValueError`✿ بدونش،`zip`وقتی که واردات کوتاه تر تموم شد متوقف شد و بدون صدا به اشتباه برگشت.`strict`参数 نیاز به پایتون 3.10 یا نسخه جدید دارد.

`std`از`n`، بنابراین به عنوان یک استاندارد عمومی متفاوت، با`statistics.pstdev`یکجه: با استفاده از نمونه تخمین در مورد میزان انتشار بزرگتر کل بدن، باید جدا شود.`n - 1`

`make_standardizer`یک بسته است. فقط از تمرینات محاسبه یک بار متوسط و استاندارد تفاوت، دوباره توسط.`standardize`保存这些统计量──将同一个函数应用于测试行,测试数据就不会影响统计量──常量列的标准差为0,因此标准化器对它使用1作为缩小因子──

### 第5 步:完整运行

`code/main.py`این مجموعه از دو مجموعه به 400 فایل متصل می شود و برای CSV و JSON ذخیره می شود و سپس دو فایل را بارگذاری می کند. سپس به یک استاندارد ساز مناسب در مجموعه آموزش، و با استفاده از 48 دسته بندی دسته بندی های طبقه بندی،

Recent质心分类器保存每个类的平均特征向量,并预测平均值距离输入最近类的`fit_centroids`به هر دسته اضافه شده است، بنابراین نیازی به قرار دادن کل تمرینات به حافظه نیست.`predict`استفاده کنید`key=`函数 از `min()`، تا آخرین کیفیت قلب پیدا کنم

```bash
python3 phases/00-setup-and-tooling/13-python-for-ai-engineering/code/main.py
```

```text
Python for AI engineering: a standard-library toolkit
data     400 records, CSV and JSON load back unchanged: True
split    320 train, 80 test, records in both: 0
batches  size 48: [48, 48, 48, 48, 48, 48, 32]
scale    train feature means after standardizing: [0.0, 0.0]
model    nearest-centroid test accuracy: raw 0.86, standardized 0.89
speed    dot product of 200,000 floats, best of 5:
           index loop         6.60 ms
           zip generator      5.93 ms
           map + mul          2.89 ms
memory   peak bytes to sum 100,000 squares:
           list              4,000,616
           generator               472
```

تفاوت مقیاس دو ویژگی بسیار زیاد است. میزان انتشار ویژگی دوم ده برابر اولین است و بنابراین فاصله اولیه را تحت تاثیر قرار می دهد و نرخ دقت در زمان استاندارد سازی کمتر است. سرعت و مقدار حافظه شما با این تفاوت است.

### 第6 步: اندازه گیری سرعت و حافظه

```python
import operator
import random
import time
import tracemalloc


def dot_index_loop(a, b):
    total = 0.0
    for i in range(len(a)):
        total += a[i] * b[i]
    return total


def dot_zip(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def dot_map(a, b):
    return sum(map(operator.mul, a, b))


def best_time(fn, *args, repeat=5):
    times = []
    for _ in range(repeat):
        start = time.perf_counter()
        fn(*args)
        times.append(time.perf_counter() - start)
    return min(times)


def peak_bytes(fn):
    tracemalloc.start()
    try:
        fn()
        return tracemalloc.get_traced_memory()[1]
    finally:
        tracemalloc.stop()


rng = random.Random(0)
a = [rng.random() for _ in range(1_000_000)]
b = [rng.random() for _ in range(1_000_000)]
for fn in (dot_index_loop, dot_zip, dot_map):
    print(f"{fn.__name__:15} {best_time(fn, a, b) * 1000:7.2f} ms")

print(peak_bytes(lambda: sum([i * i for i in range(100_000)])))
print(peak_bytes(lambda: sum(i * i for i in range(100_000))))
```

`best_time` گزارش سریع ترین زمان در چند بار اجرا شده است  سایر برنامه ها در دستگاه تنها زمان مصرفی را افزایش می دهند، بنابراین حداقل ارزش نزدیک ترین هزینه واقعی است`timeit`模块文档 هم همین توصیه را می دهد.

در نصب Python 3.11 در لپ تاپ، چرخه سوئیچ حدود 33ms، نسخه زپ حدود 30ms،`map`版本约14 ms──三者完成相同运算──`map`版本更快,是因为 `map`و`operator.mul`استفاده از C 编写, هر عنصر اجرا از字节码指令更少──内存结果也与图表一致:列表约4 MB,生成器不到1 KB──

## استفاده از ابزار فعلی

### 标准库版本

بیشتر اجزای ساختمانی شما، در کتابخانه استاندارد، نسخه آزمایشی دارند.

| 自己构建的组件 | 标准库 | 说明 |
|-----------|------------------|------|
| `mean`、`std` | `statistics.fmean`、`statistics.pstdev` | 测试会与这些函数比较 |
| `dot` | `math.sumprod` | Python 3.12 或更新版本 |
| `batches` | `itertools.batched` | Python 3.12 或更新版本，返回元组 |
| `best_time` | `timeit.repeat` | 运行期间还会关闭垃圾回收 |
| `peak_bytes` | `tracemalloc` | 相同模块，支持快照和逐行统计 |

```python
import statistics
import sys

values = [2.0, 4.0, 4.0, 4.0, 5.0, 5.0, 7.0, 9.0]
print(statistics.fmean(values), statistics.pstdev(values))

if sys.version_info >= (3, 12):
    import math
    from itertools import batched

    print(math.sumprod([1.0, 2.0, 3.0], [4.0, 5.0, 6.0]))
    print(list(batched(range(10), 4)))
```

```text
5.0 2.0
32.0
[(0, 1, 2, 3), (4, 5, 6, 7), (8, 9)]
```

课程支持 پایتون 3.11, بنابراین `main.py`استفاده از خود تحقق `dot`و`batches` در پایتون 3.11 بالا، این کود بلاک فقط اولین خط را چاپ می کند

### استفاده از مجموعه ی بعد از ترجمه انجام همان حساب ریاضی

NumPy را در محیط مجازی که در برنامه های آموزشی پایتون ایجاد شده است نصب کنید، به عنوان مثال استفاده کنید.`uv pip install numpy`◊ درسی کد و تست نیاز ندارد

```python
import time

import numpy as np

n = 1_000_000
rng = np.random.default_rng(0)
a = rng.random(n)
b = rng.random(n)
a_list, b_list = a.tolist(), b.tolist()

start = time.perf_counter()
slow = sum(x * y for x, y in zip(a_list, b_list))
python_ms = (time.perf_counter() - start) * 1000

start = time.perf_counter()
fast = float(a @ b)
numpy_ms = (time.perf_counter() - start) * 1000

print(f"pure Python {python_ms:8.2f} ms")
print(f"NumPy       {numpy_ms:8.2f} ms")
print(f"difference  {abs(slow - fast):.1e}")
print(a.dtype, a.itemsize, a.nbytes)
```

در تست لپ تاپ کامپیوتر،NumPy استفاده می شود زمانی کمتر از 1 ms، نسخه خالص پایتون  حدود 30 ms.

تعدادش خیلی سریع تر به سه دلیل میره:

- 数组将原始 `float64` ارزش موجود در یک بلوک内存، هر ارزش 8 字节──浮点数列表 هر ارزش نیاز به یک 8 字节指针 و یک 24 字节浮点对象──
- 循环在编译后的代码中运行――NumPy فقط برای کل انیمیشن یک بار از نوع داده بررسی می شود، نه برای هر عنصر برای ایجاد پیتون به اشیاء――
- در حافظه با همبستگی عدد قابل استفاده است.

برای تعداد بسیار کوچک، یک بار استفاده از NumPy  هزینه ثابت ممکن است بیش از یک چرخه کوتاه پایتون باشد. تمرین 4 می تواند NumPy را در دستگاه شما پیدا کند تا حجم داده های سریع تری را آغاز کند.

### 广播

广播让NumPy 能够组合数组 اشکال مختلف بدون نیاز به نوشتن چرخه در کد شما.`make_standardizer`مثل هم

```python
import numpy as np

X = np.array([[1.0, 100.0], [2.0, 300.0], [3.0, 500.0]])
mu = X.mean(axis=0)
sigma = X.std(axis=0)
Z = (X - mu) / sigma
print(X.shape, mu.shape, Z.shape)
print(Z.round(3))

norms = np.sqrt((X ** 2).sum(axis=1, keepdims=True))
print(norms.shape, (X / norms).shape)
```

```text
(3, 2) (2,) (3, 2)
[[-1.225 -1.225]
 [ 0.     0.   ]
 [ 1.225  1.225]]
(3, 1) (3, 2)
```

NumPy از آخرین ابعاد به جلو مقایسه دو شکل. دو ابعاد به اندازه ی یک، یا یکی از آنها به اندازه ی یک، آنها در حال همگامگی هستند.

| `X` 的形状 | 另一个数组的形状 | 结果 |
|--------------|--------------------------|--------|
| `(3, 2)` | `(2,)`，各列均值 | `(3, 2)` |
| `(3, 2)` | `(3, 1)`，使用 `keepdims=True` 的各行范数 | `(3, 2)` |
| `(3, 2)` | `(3,)`，未使用 `keepdims` 的各行范数 | `ValueError` |

آخرین خط یک اشتباه رایج است. تعداد دو عدد با ۳ عدد مقایسه شده است. اما هر دو یک نیستند. اگر می خواهید نتیجه را با مجموعه اصلی ترکیب کنید، لطفاً آن را نگه دارید.`keepdims=True`归约是沿着指定轴将多个值汇总为较小的值,例如求和或计算范数

## تحویلش بده

本课产 出 `outputs/prompt-python-review.md`◊ این به سمت AI و پروژه های داده Python 代码 است. به آن فایل یا تفاوت ارائه می دهد، این به بررسی عادت استفاده از این کلاس و خطا خاموش می شود:

- اشتراک گذاری با متغیر متضمن
- دوهمين دور توليد کننده تمام شده
- دانه های غیر تنظیم شده یا فقط با استفاده از تعداد تصادفی از تمام دانه های محلی
- آمار از مجموعه آزمون
-                                                                                                                                                                                                                                                               

این برای هر مشکل کشف شده گزارش موقعیت، توضیح و روش اصلاح است.

## تمرین

1. 运行 `main.py`در وسط`run_demo(seed=8)`                                                                                                                                                                                                                                                              
2. با استفاده از پایتون`median(values)`◊ استفاده از لیست طول و عرض عجیب و غریب`statistics.median`برای آزمایش
3. 编写 `stream_records(path)`, به عنوان یک ژنراتور از CSV فایل هر بار یک محصول`Record`❖ ایجاد یک فایل حاوی 200 هزار یارد، با استفاده از`tracemalloc`مقایسه`stream_records`و`load_records`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
4. با پاک پایتون و NumPy جدا شده`matvec(matrix, vector)`استفاده`best_time` اندازه گیری به اندازه 4٬64 و 1024 时 دو نوع انجام، پیدا کردن NumPy در دستگاه خود را شروع به اندازه گیری سریعتر.
5. 编写概念部分所述的语法结构扫描机──对 `phases/*/*/code/*.py`در میان هر دو پرونده استفاده می شود`ast.parse`و`ast.walk`, آمار شامل`ast.ListComp``ast.Yield`و`ast.With`تعداد فایل ها،并与表格相比较

### 提示

**练习 1。**از`code/main.py`导入 `run_demo`,分別使用`seed=7`و`seed=8`调用,再通过 `format_report`印两结果―― از تغییرات در ارزش داده های تصادفی؛ تقسیم حجم فقط به `n`و`test_fraction`، به همین خاطر همیشه تغییر نمی کنه

**练习 2。**نسخه ی دو عنصر در میان دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط دو عنصر در طول، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، و متوسط، مقدار متوسط، مقدار متوسط، مقدار متوسط، و متوسط، مقدار متوسط، مقدار متوسط، و متوسط، مقدار متوسط، و متوسط، مقدار متوسط، مقدار متوسط، و متوسط، مقدار متوسط، و متوسط، مقدار.`[3, 1, 2]``[4, 1, 3, 2]`لیست و`statistics.median`در مقایسه، هر دو باید یک مقدار مشابه را ارائه دهند.

**练习 3。**阅读 `code/main.py`در وسط`load_records`،حفظ کنید، اما هر یک را از دست ندهید`Record`اضافه شدن به لیست، بلکه استفاده کردن`yield`产出它―― استفاده کنید`make_dataset(200_000)`配合 `save_records`创建文件,再比较 `peak_bytes(lambda: load_records(path))`و`peak_bytes(lambda: sum(1 for _ in your_generator(path)))` باید در تولید کننده مصرفی داخلی اجسام قابل تنظیم در انتقال باشد، در غیر اینصورت `peak_bytes`量只是生成器的创建――生成器版本应报告小得多的峰值――

**练习 4。**纯 Python 版本以 `dot`برای مثال، برای هر خط یک بار استفاده کنید.`np.array(matrix) @ np.array(vector)`✿ استفاده می کنم`best_time`در مقایسه با زمان، دو نتیجه باید یکسان باشند.

**练习 5。**استفاده کن`Path.read_text`读取每文件,通过 `ast.parse`解析,再用 `any(isinstance(node, ast.ListComp) for node in ast.walk(tree))`检测一种结构―― هر فایل فقط یک بار شمارش می شود، زیرا شکل شکل بخش مفهوم تعداد فایل ها است――

## 关键术语

| 术语 | 人们常说 | 含义 |
|------|----------------|----------------------|
| 可迭代对象 | “可以循环遍历的东西” | `iter()` 接受的对象，例如列表、文件或生成器 |
| 迭代器 | “游标” | `__next__` 方法每次调用返回一个元素，并在结束时抛出 `StopIteration` 的对象 |
| 生成器 | “惰性列表” | 来自 `yield` 函数或生成器表达式的迭代器，按需生成每个元素，且只能遍历一次 |
| 推导式 | “单行循环” | 从可迭代对象构建列表、字典或集合的表达式，可以附带筛选条件 |
| 闭包 | “函数里的函数” | 保留创建它的函数中变量的函数 |
| 数据类 | “结构体” | Python 根据带类型标注的字段，生成 `__init__`、`__repr__` 和 `__eq__` 方法的类 |
| 上下文管理器 | “with 块” | 在 `with` 块开始时运行准备代码、结束时运行清理代码的对象，即使发生异常也会清理 |
| 种子 | “随机数” | 伪随机生成器的起始值；相同种子产生相同序列 |
| 向量化代码 | “快速代码” | 将一个操作应用于整个数组，由编译后的代码执行循环的代码 |
| 广播 | “自动形状匹配” | NumPy 通过重复使用大小为 1 的维度、无需复制数据，来组合不同形状数组的规则 |

## 延伸阅读

- [Python 教程：数据结构](https://docs.python.org/3/tutorial/datastructures.html):列表、元组、集合、字典与推导式──
- [Python 教程：类](https://docs.python.org/3/tutorial/classes.html):作用域、类、代器与生成器──
- [dataclasses](https://docs.python.org/3/library/dataclasses.html): تمام گزینه های آداپتور، شامل`frozen`و`field`
- [collections](https://docs.python.org/3/library/collections.html):`Counter``defaultdict``deque`及其他容器类型──
- [itertools](https://docs.python.org/3/library/itertools.html):`islice``chain``product``batched`, و ترکیب آنها
- [排序技巧](https://docs.python.org/3/howto/sorting.html):فنگشن کلیدی٬ استقرار و چندفنگشن کلیدی٬
- [timeit](https://docs.python.org/3/library/timeit.html)چگونه کد کوچکی را اندازه گیری کنیم و چرا باید حداقل ارزش را گزارش کنیم.
- [random](https://docs.python.org/3/library/random.html):全局生成器`random.Random` نمونه و قابل تکرار بودن
- [PEP 255：简单生成器](https://peps.python.org/pep-0255/):引入`yield`پیشنهاد و دلایل طراحی
- [NumPy：广播](https://numpy.org/doc/stable/user/basics.broadcasting.html): کامل شکل قواعد و نمودار
- [Harris 等，Array programming with NumPy，Nature 585，2020](https://doi.org/10.1038/s41586-020-2649-2): علت طراحی و سرعت تعداد اعداد
