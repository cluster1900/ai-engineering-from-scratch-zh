# عملیات تنسور

> تنسورها زبان مشترک بین داده و یادگیری عمیق هستند. هر تصویر، هر جمله، هر درجه ای از طریق آنها حرکت می کند.

**Type:** Build
**Languages:** Python, TypeScript
**前置要求：**مرحله 1، درس 01 (حسابی خطی) ،02 (وکتورها، ماتریس ها و عملیات)
**Time:** ~90 分钟

## هدف یادگیری
- از صفر به صفر یک کلاس تنسور، پشتیبانی از شکل٬ گام٬ تغییر شکل٬ انتقال و عملیات هوشمند عنصر
- 应用 پخش 规则, در صورت عدم تکرار داده ها برای تنسورهای شکل های مختلف  انجام عملیات
- برای محصولات نقطه ای٬ ضربات ماتریکس٬ محصولات خارجی و عملیات دسته بندی 编写总数 表达式
-  ردیابی توجه چند سر هر مرحله دقیق شکل تنسور

## 问题
تو ساختي يه ترانسفورم... گذرگاه پيش رو به نظر مياد خيلي صاف...`RuntimeError: mat1 and mat2 shapes cannot be multiplied (32x768 and 512x768)`✿ تو着这些形状✿ 你试着转换✿ ✿ ✿ ✿`Expected 4D input (got 3D input)`تو يه چيز ديگه هم خراب شده

اشکال اشتباهات رایج ترین اشکال در کد یادگیری عمیق هستند. آنها در مفهوم دشوار نیست. هر عملیات یک قرارداد شکل دارد. اما به سرعت بر روی آن ها قرار می گیرد. یک ترانسفورمر چندین شکل تغییر شکل و انتقال و پخش را به هم می رساند. یک محور اشتباه می کند. اشتباه در سطح ارتباط است. بدتر از همه، برخی اشکال اشتباه می کنند. آنها به طور کلی اشتباه نمی کنند. آنها به عنوان یک محور اشتباه پخش می شوند. یا در محور اشتباه، به طور خاموش نتیجه ی کثیف تولید می کنند.

ماتریس ها 处理两组事物之间的成对关系――真数据无法放进两个维度―― یک دسته از 32张 224x224 RGB تصاویر یک تنسور 4D است:`(32, 3, 224, 224)`✿ با 12 سر خود توجه هم 4D:`(batch, heads, seq_len, head_dim)`◊ شما نیاز به یک ساختار داده ای دارید که بتواند به هر ابعاد و ابعاد دیگری گسترش یابد و عملیات آن را در تمام ابعاد قابل تنظیم قرار دهد.

## 概念
### تنسور چيست؟

تنسور یک عدد متعدد از اعداد و ابعاد با یک نوع داده متحد است که به عنوان عدد داده های یک عدد شناخته می شود.**rank**(یا **order**)― هر ابعاد یک است**axis****shape**يه تپل هست، از هر محور بالا بالا

```mermaid
graph LR
    S["Scalar<br/>rank 0<br/>shape: ()"] --> V["Vector<br/>rank 1<br/>shape: (3,)"]
    V --> M["Matrix<br/>rank 2<br/>shape: (2,3)"]
    M --> T3["3D Tensor<br/>rank 3<br/>shape: (2,2,2)"]
    T3 --> T4["4D Tensor<br/>rank 4<br/>shape: (B,C,H,W)"]
```

总元素数 = تمام اندازه ها 乘积――形`(2, 3, 4)`包含 $2 \cdot 3 \cdot 4 = 24$个元素――

### شکل های تنسور در میان یادگیری عمیق

طبق معمول، انواع مختلف داده ها به شکل های خاص تنسور نمایش داده می شوند.

```mermaid
graph TD
    subgraph Vision
        V1["(B, C, H, W)<br/>32, 3, 224, 224"]
    end
    subgraph NLP
        N1["(B, T, D)<br/>16, 128, 768"]
    end
    subgraph Attention
        A1["(B, H, T, D)<br/>16, 12, 128, 64"]
    end
    subgraph Weights
        W1["Linear: (out, in)<br/>Conv2D: (out_c, in_c, kH, kW)<br/>Embedding: (vocab, dim)"]
    end
```

PyTorch استفاده NCHW(کانل اول) ・TensorFlow 默认使用 NHWC(کانل آخر) ・ عدم تطابق طرح ها 会导致静默变慢或报错。

### نحوه کار طرح حافظه

آرایه دو بعدی در حافظه یک بخش از یک بایت های یک بعدی است.**Strides**بهتون بگم که چند تا عنصر رو بايد از هر محور بعد تر رد کنيم

```mermaid
graph LR
    subgraph "Row-major (C order)"
        R["a b c d e f<br/>strides: (3, 1)"]
    end
    subgraph "Column-major (F order)"
        C["a d b e c f<br/>strides: (1, 2)"]
    end
```

نقل داده های غیر متحرک.**non-contiguous**-- عناصر در یک خط در حافظه دیگر با هم همسایه نیستند.

### قوانین پخش

پخش اجازه می دهد تا شما در صورت عدم تکرار داده ها، به تنسورهای شکل های مختلف  انجام عملیات ٬ از سمت راست به شکل های مشابه٬٬ دو ابعاد در مرحله ای یا یکی از آنها برای 1 时兼容٬ ابعاد کمتر در سمت چپ با استفاده از 1 填充٬٬

```
Tensor A:     (8, 1, 6, 1)
Tensor B:        (7, 1, 5)
Padded B:     (1, 7, 1, 5)
Result:       (8, 7, 6, 5)
```

### انیسم: عملیات تنسور عمومی

جمع بندی آئنشتین با استفاده از حروف نشان دادن هر محور٬ در حال حاضر ورودی اما در حال حاضر ورودی محورهای در میان خواهد شد مورد نیاز و٬ در هر دو طرف محورهای ظاهر خواهد شد حفظ٬٬

```mermaid
graph LR
    subgraph "matmul: ik,kj -> ij"
        A["A(I,K)"] --> |"sum over k"| C["C(I,J)"]
        B["B(K,J)"] --> |"sum over k"| C
    end
```

关键模式:`i,i->`(نتایج نقطه)`i,j->ij`(محصول خارجی)`ii->`(آثر)`ij->ji`(ترانسپوز)`bij,bjk->bik`(بچ ماتمل)`bhtd,bhsd->bhts`(درستهاي توجه)


```figure
tensor-broadcast
```

## ساختش
代码 در واقع`code/tensors.py` هر مرحله از آن ها به دنبال تحقق می رود.

### 步骤 1:Tensor  ذخیره سازی و مراحل

تنسور  ذخیره یک 平                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      

```python
class Tensor:
    def __init__(self, data, shape=None):
        if isinstance(data, (list, tuple)):
            self._data, self._shape = self._flatten_nested(data)
        elif isinstance(data, np.ndarray):
            self._data = data.flatten().tolist()
            self._shape = tuple(data.shape)
        else:
            self._data = [data]
            self._shape = ()

        if shape is not None:
            total = reduce(lambda a, b: a * b, shape, 1)
            if total != len(self._data):
                raise ValueError(
                    f"Cannot reshape {len(self._data)} elements into shape {shape}"
                )
            self._shape = tuple(shape)

        self._strides = self._compute_strides(self._shape)

    @staticmethod
    def _compute_strides(shape):
        if len(shape) == 0:
            return ()
        strides = [1] * len(shape)
        for i in range(len(shape) - 2, -1, -1):
            strides[i] = strides[i + 1] * shape[i + 1]
        return tuple(strides)
```

برای شکل`(3, 4)`، قدم ها هم`(4, 1)`-- پیشروی یک خط 4 عنصر را پرتاب کرد، پیشروی یک خط 1 عنصر را پرتاب کرد

### 步骤 2: تغییر شکل، فشار دادن، حذف کردن فشار دادن

شکل تغییر شکل، اما تغییر عنصر ترتیب نیست.`-1`让某一个维度自动推断其大小──

```python
t = Tensor(list(range(12)), shape=(2, 6))
r = t.reshape((3, 4))
r = t.reshape((-1, 3))
```

Squeeze 会移除大小为 1 的轴――Unsqueeze 会插入一个――Unsqueezing对广播 至关重要 -- یک ویکتور تحيز `(D,)`اضافه شدن به دسته`(B, T, D)`بالا زمان، نیاز به فشار دادن به `(1, 1, D)`

```python
t = Tensor(list(range(6)), shape=(1, 3, 1, 2))
s = t.squeeze()
v = Tensor([1, 2, 3])
u = v.unsqueeze(0)
```

### 第3 步: انتقال و تغییر

انتقال 交换 دو محورها。Permute 重新排序 تمام محورها。 این همان روش انتقال بین NCHW و NHWC است。

```python
mat = Tensor(list(range(6)), shape=(2, 3))
tr = mat.transpose(0, 1)

t4d = Tensor(list(range(24)), shape=(1, 2, 3, 4))
perm = t4d.permute((0, 2, 3, 1))
```

بعد از انتقال یا تغییر، تنسور در حافظه غیر متقابل است.`view`会在非连接性テンসর 上失败 -- 使用 `reshape`، یا اول استفاده کنید`.contiguous()`

### 步骤 4: عملیات و کاهش بر اساس عناصر

عناصر با توجه به عملات ((ضاف، ضرب، معایب) به طور مستقل به هر عنصر اعمال می شود،并保持 شکل 不变── کاهشات ((جمع، متوسط، حداکثر) یک یا چند محور را خم می کند──

```python
a = Tensor([[1, 2], [3, 4]])
b = Tensor([[10, 20], [30, 40]])
c = a + b
d = a * 2
s = a.sum(axis=0)
```

میانگین جهانی جمع آوری در CNN:`(B, C, H, W).mean(axis=[2, 3])` تولید`(B, C)`◊NLP 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中 中`(B, T, D).mean(axis=1)` تولید`(B, D)`

### 步骤 5: پخش با NumPy

`tensors.py`در وسط`demo_broadcasting_numpy()`عملکرد ظهور کرد مدل اصلی

```python
activations = np.random.randn(4, 3)
bias = np.array([0.1, 0.2, 0.3])
result = activations + bias

images = np.random.randn(2, 3, 4, 4)
scale = np.array([0.5, 1.0, 1.5]).reshape(1, 3, 1, 1)
result = images * scale

a = np.array([1, 2, 3]).reshape(-1, 1)
b = np.array([10, 20, 30, 40]).reshape(1, -1)
outer = a * b
```

通过 پخش  محاسبه فاصله دوگانه:将 `(M, 2)`شکل مجدد`(M, 1, 2)`،将 `(N, 2)`شکل مجدد`(1, N, 2)`,相减、平方、沿着 آخرین محور 求和、取平方根── نتیجه این است:`(M, N)`

### مرحله 6: عملیات انیسم

`demo_einsum()`و`demo_einsum_gallery()`عملکردها به تدریج هر گونه الگوی معمول را نشان می دهند.

```python
a = np.array([1.0, 2.0, 3.0])
b = np.array([4.0, 5.0, 6.0])
dot = np.einsum("i,i->", a, b)

A = np.array([[1, 2], [3, 4], [5, 6]], dtype=float)
B = np.array([[7, 8, 9], [10, 11, 12]], dtype=float)
matmul = np.einsum("ik,kj->ij", A, B)

batch_A = np.random.randn(4, 3, 5)
batch_B = np.random.randn(4, 5, 2)
batch_mm = np.einsum("bij,bjk->bik", batch_A, batch_B)
```

هزینه محاسبه یک انقباض مقدار تمام اندازه های شاخص است$B=32$$I=128$$J=64$$K=128$`bij,bjk->bik`:$32 \cdot 128 \cdot 64 \cdot 128 = 33{,}554{,}432$دو ضرب اضافه می شود

### 步骤 7: مکانیسم توجه از طریق واحد

`demo_attention_einsum()`عملکرد 端到端实现 شده توجه چند سر

```python
B, H, T, D = 2, 4, 8, 16
E = H * D

X = np.random.randn(B, T, E)
W_q = np.random.randn(E, E) * 0.02

Q = np.einsum("bte,ek->btk", X, W_q)
Q = Q.reshape(B, T, H, D).transpose(0, 2, 1, 3)

scores = np.einsum("bhtd,bhsd->bhts", Q, K) / np.sqrt(D)
weights = softmax(scores, axis=-1)
attn_output = np.einsum("bhts,bhsd->bhtd", weights, V)

concat = attn_output.transpose(0, 2, 1, 3).reshape(B, T, E)
output = np.einsum("bte,ek->btk", concat, W_o)
```

هر مرحله یک عملیات تنسر است: پروژکتور (برابر یکسوم) 执行 matmul) √head spliting (برابر یکسوم)  تغییر شکل + انتقال) √ توجه امتیازات (برابر یکسوم) 执行 batch matmul) √ وزن شده (برابر یکسوم) 执行 batch matmul) √head merging (برابر یکسوم) 转pose + تغییر شکل) √ output projection (برابر یکسوم 执行 matmul) ◦

## استفاده کن
### سکرتچ در مقابل NumPy

| Operation | Scratch (Tensor class) | NumPy |
|---|---|---|
| Create | `Tensor([[1,2],[3,4]])` | `np.array([[1,2],[3,4]])` |
| Reshape | `t.reshape((3,4))` | `a.reshape(3,4)` |
| Transpose | `t.transpose(0,1)` | `a.T` or `a.transpose(0,1)` |
| Squeeze | `t.squeeze(0)` | `np.squeeze(a, 0)` |
| Sum | `t.sum(axis=0)` | `a.sum(axis=0)` |
| Einsum | N/A | `np.einsum("ij,jk->ik", a, b)` |

### سکریچ در مقابل پیتورچ

```python
import torch

t = torch.tensor([[1, 2, 3], [4, 5, 6]], dtype=torch.float32)
t.shape
t.stride()
t.is_contiguous()

t.reshape(3, 2)
t.unsqueeze(0)
t.transpose(0, 1)
t.transpose(0, 1).contiguous()

torch.einsum("ik,kj->ij", A, B)
```

PyTorch  افزوده شده است autograd、GPU پشتیبانی 和 بهینه سازی BLAS هسته های。 سیمانیک شکل است همان。 اگر شما درک نسخه از کرک، اشتباهات شکل PyTorch در حال تبدیل به قابل خواندن¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

### هر لایه شبکه عصبی یک عملیات تنسر است

| Operation | Tensor Form | Einsum |
|---|---|---|
| Linear layer | `Y = X @ W.T + b` | `"bd,od->bo"` + bias |
| Attention QKV | `Q = X @ W_q` | `"btd,dh->bth"` |
| Attention scores | `Q @ K.T / sqrt(d)` | `"bhtd,bhsd->bhts"` |
| Attention output | `softmax(scores) @ V` | `"bhts,bhsd->bhtd"` |
| Batch norm | `(X - mu) / sigma * gamma` | element-wise + broadcast |
| Softmax | `exp(x) / sum(exp(x))` | element-wise + reduction |

## تحویلش بده
در این دوره دو مطلب قابل تکرار وجود دارد:

1. **`outputs/prompt-tensor-shapes.md`**-- یک دستور سیستماتیک برای رفع نامتناسبات شکل تنسور٬ شامل هر گونه عملیات معمول٬ ماتمل٬ نشریات٬ گربه٬ خطی٬ کنو2د٬ باتچنورم٬ نرمماکس٬ جداول تصمیم گیری و همچنین یک جدول جستجوی درست٬

2. **`outputs/prompt-tensor-debugger.md`**-- یک پرامپت ترفند به تدریج، وقتی خطای شکل شما را متوقف می کند، می توانید به هر دستیار هوش مصنوعی در میان بگذارید.

## تمرین
1. **Easy -- Reshape round-trip.**取一个形 为 `(2, 3, 4)`اون اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر اونر`(6, 4)`، دوباره شکلش رو عوض کن`(24,)`، بعد دوباره عوض شد`(2, 3, 4)`❖ از طریق چاپ داده های فلیتی 验证 هر مرحله از عناصر ترتیب داده شده است٬

2. **Medium -- Implement broadcasting.**برای`Tensor`کلاس 扩展一个 `broadcast_to(shape)`روش،将大小为 1 ابعاد  گسترش به شکل هدف ٬ سپس تغییر `_elementwise_op`, make it in operation pre automatic broadcast--- استفاده از اشکال `(3, 1)`و`(1, 4)` انجام تست، نتیجه باید رخ دهد `(3, 4)`

3. **Hard -- Build einsum from scratch.**实现 یک پایه`einsum(subscripts, *tensors)`حداقل حمایت:قطه محصول`i,i->`)、مترس ضرب`ij,jk->ik`)、 محصول خارجی`i,j->ij`) و انتقال`ij->ji`)― تجزیه و تحلیل رشته زیرنویس، شناسایی شاخص های قرارداد،并遍历所有 شاخص های ترکیب.`np.einsum`در مقابل

4. **Hard -- Attention shape tracker.**编写一个函数,输入 `batch_size``seq_len``embed_dim`و`num_heads`,并打印 Multi-Head Attention هر مرحله از شکل دقیق: ورودی、Q/K/V پروژکتور٬ سر تقسیم٬ توجه امتیازات٬ نرم حداکثر وزن٬ وزن شده مجموعه٬ سر ادغام٬ تولید پروژکتور٬ و`demo_attention_einsum()`تولید  انجام آزمایش

### 提示

**练习 1。**استفاده کن`list(range(24))` ساخت تنسور، اجازه دهید هر عنصر موقعیت خود را نشان دهد`reshape`بعد چاپ`flatten().to_list()`، نتایج بررسی هنوز به ترتیب از 0 تا 23...

**练习 2。**فقط در دو اندازه بزرگ و یا یکی از آنها برای 1 ساعت، این اندازه می تواند پخش شود، بنابراین اول این قاعده را بررسی کنید، نه راضی شوید وقتی اشتباهات را با شکل می کنید.`(3, 1)`و`(1, 4)`, نتایج چک`[i][j]`عنصر آیا برابر است؟`a[i][0] + b[0][j]`,并将完整结果与NumPy比较

**练习 3。**按 `->`拆分下标── در حال حاضر در ورودی اما در ورودی نیست، برای نشان دادن نیاز و شاخص، بنابراین در سراسر هر ورودی از هر ورودی است که به موقعیت ورودی اضافه شده است.`np.allclose(mine, np.einsum(...))`测试全部四种情况――

**练习 4。**از اندازه سر`embed_dim // num_heads`شروع،并断言`embed_dim % num_heads == 0`◊ شکل نمره توجه 为 `(batch_size, num_heads, seq_len, seq_len)`بنابراین نتیجه چاپ با این شکل و همچنین`demo_attention_einsum()`打印的形状比较──

## 关键术语
| Term | What people say | What it actually means |
|---|---|---|
| Tensor | “一个 Matrix，但有更多 dimensions” | 一个具有统一 type 以及已定义 shape、strides 和 operations 的多维数组 |
| Rank | “dimensions 的数量” | axes 的数量。一个 Matrix 的 rank 是 2，而不是等于它的 matrix rank |
| Shape | “Tensor 的大小” | 一个 tuple，列出每个 axis 上的大小。`(2, 3)` 表示 2 行、3 列 |
| Stride | “内存如何排列” | 沿每个 axis 前进一个位置需要跳过的元素数量 |
| Broadcasting | “shapes 不同时它也能直接工作” | 一组严格规则：从右对齐，dimensions 必须相等，或其中一个必须是 1 |
| Contiguous | “Tensor 是正常的” | 元素在内存中按逻辑 layout 顺序连续存储，没有间隙或重排 |
| Einsum | “一种花哨的 matmul 写法” | 一种通用记法，可以用一行表达任意 Tensor contraction、outer product、trace 或 transpose |
| View | “和 reshape 一样” | 一个共享相同 memory buffer，但具有不同 shape/stride metadata 的 Tensor。会在 non-contiguous data 上失败 |
| Contraction | “对某个 index 求和” | Tensor 之间共享的 index 被相乘并求和，从而产生更低 rank 结果的一般 operation |
| NCHW / NHWC | “PyTorch vs TensorFlow format” | image tensors 的 memory layout conventions。NCHW 把 channels 放在 spatial dims 之前，NHWC 把它们放在之后 |

## 延伸阅读
- [NumPy Broadcasting](https://numpy.org/doc/stable/user/basics.broadcasting.html)-- 带有可见化示例规范规则
- [PyTorch Tensor Views](https://pytorch.org/docs/stable/tensor_view.html)-- نظريه ها 何時可用、何時会复制
- [einops](https://github.com/arogozhnikov/einops)-- يه جعبه تر از اونتر رو بازسازي ميکنه--
- [The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/)-- قابل مشاهده توجه در جریان شکل های تنسور
- [Einstein Summation in NumPy](https://numpy.org/doc/stable/reference/generated/numpy.einsum.html)-- 带有示例 کامل اسناد ارقام
