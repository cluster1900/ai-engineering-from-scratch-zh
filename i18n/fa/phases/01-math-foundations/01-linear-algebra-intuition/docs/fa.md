# الجبر خطی 直觉

> هر مدل هوش مصنوعی فقط با کلاه های زیبا در ماتریکس ریاضی می باشد.

**类型：**学习
**语言：**پایتون، جولیا
**先修要求：**مرحله 0
**时间：**~ 60 دقیقه

## هدف یادگیری

- در پایتون از صفر实现 ویکتور و ماتریکس 运算 (اضافه نقطه، محصول، ماتریکس ضرب)
- از نظر چندان از نقطه نظر توضیح دادن نقطه محصول٬ پروژکتور و فرآیند گرام-شمیدت در انجام چه
- استفاده از کاهش ردیف 判断一组 مستقل خطی وکتور  ランک 和 پایه
- به الجبر خطی  مفهوم مرتبط با آنها در AI کاربرد: گنجانده شدن  توجه امتیاز و LoRA

## 问题

打开任意一篇 ML论文──在第一页之内,你就会看到矢量、矩阵、点产品和变化──没有线性代数直觉时,这些只是符号──有它,你就能看到神经网络 实际上在做什么-- 在空间中移动点──

شما نیازی به ریاضی دان نیستید. شما نیاز به دیدن این عملیات در هندسه دارید و سپس آن ها را به صورت کد خود بنویسید.

## 概念

### متری ها هم هستند

ویکتور فقط یک لیست ارقام است. اما این ارقام دارای معنی هستند. آنها یک جای قرار در فضا هستند.

**2D Vector [3, 2]：**

| x | y | 点 |
|---|---|-------|
| 3 | 2 | 这个 Vector 从原点 (0,0) 指向平面上的 (3, 2) |

این ویکتور اندازه اش چیست؟$\sqrt{3^2 + 2^2} = \sqrt{13}$، جهت بالا و سمت راست

در AI، ویکتور همه چیز را نشان می دهد:
- یک کلمه → یک کلمه شامل 768 عدد متری است (این در فضای 含义)
- یک تصویر → یک ویکتور تشکیل شده از میلیون ها تصویر
- یک کاربر → یک ویکتور انتخاب کننده

### ماتریس ها تحولات هستند

ماتریکس می تواند یک ویکتور را به ویکتور دیگر تبدیل کند. می تواند چرخش کند، کوچک شود، دراز بکشد یا طرح کند.

```mermaid
graph LR
    subgraph Before
        A["点 A"]
        B["点 B"]
    end
    subgraph Matrix["Matrix 乘法"]
        M["M（transformation）"]
    end
    subgraph After
        A2["点 A'"]
        B2["点 B'"]
    end
    A --> M
    B --> M
    M --> A2
    M --> B2
```

در AI، ماتریکس مدل:
- وزن شبکه عصبی → 将输入 转换为输出的矩阵
- نمره توجه → تصمیم گیری درباره ی آنچه که میترس
- ادغام → 将词映射到 متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریکس متریک متریکس متریک متریکس متریک متریکس متریک متریک متریکس متریک متریک متریکس متریک متریک متریکس متریک متریک متریکس متریک متریک متریک متریکس متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک متریک مت مت متریک مت مت مت مت مت مت مت مت مت مت مترک مترک مترک مترک مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت مت

### نقطه محصول 衡量相似性

دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری که از دو متری است به شما می گوید.

```math
\begin{aligned}
a \cdot b &= a_1 \times b_1 + a_2 \times b_2 + \cdots + a_n \times b_n \\[4pt]
\text{方向相同：} \quad a \cdot b &> 0 \quad \text{（相似）} \\
\text{相互垂直：} \quad a \cdot b &= 0 \quad \text{（无关）} \\
\text{方向相反：} \quad a \cdot b &< 0 \quad \text{（不相似）}
\end{aligned}
```

این دقیقاً روش موتورهای جستجو و سیستم های پیشنهاد و کار RAG است - پیدا کردن قطعات محصول بالاتر وکتورها

### استقلال خطی

اگر در مجموع هیچ یک از ویکتورها را نمی توان به ترکیب ویکتور های دیگر نوشت، پس این ویکتورها به طور خطی مستقل هستند.$v_1, v_2, v_3$مستقل، آنها یک فضای 3D را پوشش می دهند. اگر یکی از آنها ترکیب دیگری از ویکتور ها باشد، آنها فقط یک سطح را پوشش می دهند.

این برای اهمیت هوش مصنوعی است: ماتریس ویژگی های شما باید ستون های مستقل خطی داشته باشد. اگر دو ویژگی کاملا مرتبط باشند، مدل نمی تواند تأثیرات خود را تشخیص دهد. این باعث می شود که در بازپسین چند خطی باشد.

**具体示例：**

```
v1 = [1, 0, 0]
v2 = [0, 1, 0]
v3 = [2, 1, 0]   # v3 = 2*v1 + v2
```

$v_1$و$v_2$دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا دوتا$v_3 = 2 v_1 + v_2$، پس$\lbrace v_1, v_2, v_3 \rbrace$این یک مجموعه وابسته است. این سه متری در سطح xy قرار دارند. هر چه که می توانید آنها را جمع کنید، نمی توانید به [0, 0, 1] برسید.

در مجموعه داده ها: اگر feature_3 = 2*feature_1 + feature_2, شامل feature_3 نمی کند به مدل 带来任何 اطلاعات جدید. بدتر از همه، آن را می کند معادلات عادی تبدیل به تک تک - وزنه ها  هیچ راه حل منحصر به فرد.

### پایه و رتبه

پایه یک گروه از کوچکترین وکتورهای مستقل خطی است که در کل فضا هستند.

پایه استاندارد فضا 3D این است که {1,0,0], [0,1,0], [0,0,1]}♪ اما هر سه متری مستقل در 3D می توانند پایه های معتبر را تشکیل دهند♪ انتخاب پایه ها در انتخاب قرار می گیرند♪

رتبه ماتریکس = تعداد ستون های خطی مستقل = تعداد ردیف های خطی مستقل$\text{rank} < \min(\text{rows}, \text{cols})$، اين ماتريکس يه درجه کمي داره
- این سیستم یه بی نهایت حل داره
- تغییر در گمشدگی اطلاعات
- ماتریکس نمی تواند باز گردد

| 情况 | Rank | 对 ML 的含义 |
|-----------|------|---------------------|
| Full rank $(\text{rank} = \min(m, n))$ | 最大可能值 | 行数不少于列数时（full column rank），least-squares solution 唯一。行数少于列数时，有无穷多个解能精确拟合。 |
| Rank deficient $(\text{rank} < \min(m, n))$ | 低于最大值 | Features 冗余。有无穷多个 weight solutions。需要 regularization。 |
| Rank 1 | 1 | 每一列都是某个 Vector 的缩放副本。所有数据都位于一条线上。 |
| Near rank-deficient（较小的 singular values） | 数值上较低 | Matrix ill-conditioned。极小的 input noise 会造成很大的 output changes。使用 SVD truncation 或 ridge regression。 |

### پیش بینی

 将 ویکتور**a**投影到 ویکتور **b**بالا، مي تونم برم**a**در**b**方向上的分量:

```math
\mathop{\mathrm{proj}}_b(a) = \frac{a \cdot b}{b \cdot b} \, b
```

باقیمانده$(a - \mathop{\mathrm{proj}}_b(a))$با$b$垂直── این تجزیه ارتگونی پایه ی مناسب بودن کمترین مربع ها است──

پروژکتور در ML وجود ندارد:
- بازپسین خطی، مشاهده های کوچک تر تا فاصله فضا ستون -- 解本身就是一个投影
- PCA داده ها را به سمت بیشترین تفاوت در نظر خواهد گرفت
- ترانسفورمرها در میان توجه می شوند که به طرح های کلید ها پاسخ می دهند

```mermaid
graph LR
    subgraph Projection["a 到 b 的 Projection"]
        direction TB
        O["原点"] --> |"b（方向）"| B["b"]
        O --> |"a（原始）"| A["a"]
        O --> |"proj_b(a)"| P["projection"]
        A -.-> |"residual（垂直）"| P
    end
```

**示例：** $a = [3, 4]$،$b = [1, 0]$

$\mathop{\mathrm{proj}}_b(a) = (3 \cdot 1 + 4 \cdot 0) / (1 \cdot 1 + 0 \cdot 0) \cdot [1, 0] = 3 \cdot [1, 0] = [3, 0]$

این پیش بینی از دست دادن y 分量... این ساده ترین شکل کاهش ابعاد است...

### فرآیند گرام-شمیدت

به طور ارادی یک گروه از متری مستقل تبدیل به یک اساس ارثونورمال.

算法:
1. اولين متري رو برداريد و به حالت طبيعي بريم
2. 取第二向量,减减它在第一向量上投射,再正常化
3. 取第三向量,减减它在所有之前向量上的投影,再正常化
4. برای متری های باقی مانده 重复该过程

```
Input:  v1, v2, v3, ... (linearly independent)

u1 = v1 / |v1|

w2 = v2 - (v2 dot u1) * u1
u2 = w2 / |w2|

w3 = v3 - (v3 dot u1) * u1 - (v3 dot u2) * u2
u3 = w3 / |w3|

Output: u1, u2, u3, ... (orthonormal basis)
```

این است که تجزیه QR  داخلی شیوه کار. Q یک پایه ی ارثونورمال است.
- 求解 خطی سیستم ها ((比 غوسین حذف 更稳定)
- 计算 eigenvalues ((الگوریتم QR)
- بازپسین کمترین مربع ها (standard数值方法)


```figure
eigen-directions
```

## ساختش

### 步骤 1: از صفر实现 متری ((پایتون)

```python
class Vector:
    def __init__(self, components):
        self.components = list(components)
        self.dim = len(self.components)

    def __add__(self, other):
        return Vector([a + b for a, b in zip(self.components, other.components)])

    def __sub__(self, other):
        return Vector([a - b for a, b in zip(self.components, other.components)])

    def dot(self, other):
        return sum(a * b for a, b in zip(self.components, other.components))

    def magnitude(self):
        return sum(x**2 for x in self.components) ** 0.5

    def normalize(self):
        mag = self.magnitude()
        return Vector([x / mag for x in self.components])

    def cosine_similarity(self, other):
        return self.dot(other) / (self.magnitude() * other.magnitude())

    def __repr__(self):
        return f"Vector({self.components})"


a = Vector([1, 2, 3])
b = Vector([4, 5, 6])

print(f"a + b = {a + b}")
print(f"a · b = {a.dot(b)}")
print(f"|a| = {a.magnitude():.4f}")
print(f"cosine similarity = {a.cosine_similarity(b):.4f}")
```

### مرحله 2: از صفر تحقق ماتریس ها (Python)

```python
class Matrix:
    def __init__(self, rows):
        self.rows = [list(row) for row in rows]
        self.shape = (len(self.rows), len(self.rows[0]))

    def __matmul__(self, other):
        if isinstance(other, Vector):
            return Vector([
                sum(self.rows[i][j] * other.components[j] for j in range(self.shape[1]))
                for i in range(self.shape[0])
            ])
        rows = []
        for i in range(self.shape[0]):
            row = []
            for j in range(other.shape[1]):
                row.append(sum(
                    self.rows[i][k] * other.rows[k][j]
                    for k in range(self.shape[1])
                ))
            rows.append(row)
        return Matrix(rows)

    def transpose(self):
        return Matrix([
            [self.rows[j][i] for j in range(self.shape[0])]
            for i in range(self.shape[1])
        ])

    def __repr__(self):
        return f"Matrix({self.rows})"


rotation_90 = Matrix([[0, -1], [1, 0]])
point = Vector([3, 1])

rotated = rotation_90 @ point
print(f"Original: {point}")
print(f"Rotated 90°: {rotated}")
```

### مرحله سوم: چرا این برای هوش مصنوعی مهم است

```python
import random

random.seed(42)
weights = Matrix([[random.gauss(0, 0.1) for _ in range(3)] for _ in range(2)])
input_vector = Vector([1.0, 0.5, -0.3])

output = weights @ input_vector
print(f"Input (3D): {input_vector}")
print(f"Output (2D): {output}")
print("This is what a neural network layer does -- matrix multiplication.")
```

### 步骤 4: جولیا 版本

```julia
a = [1.0, 2.0, 3.0]
b = [4.0, 5.0, 6.0]

println("a + b = ", a + b)
println("a · b = ", a ⋅ b)       # Julia supports unicode operators
println("|a| = ", √(a ⋅ a))
println("cosine = ", (a ⋅ b) / (√(a ⋅ a) * √(b ⋅ b)))

# Matrix-vector multiplication
W = [0.1 -0.2 0.3; 0.4 0.5 -0.1]
x = [1.0, 0.5, -0.3]
println("Wx = ", W * x)
println("This is a neural network layer.")
```

### مرحله 5: از صفر تحقق استقلال خطی و پروژکتور (Python)

```python
def is_linearly_independent(vectors):
    n = len(vectors)
    dim = len(vectors[0].components)
    mat = Matrix([v.components[:] for v in vectors])
    rows = [row[:] for row in mat.rows]
    rank = 0
    for col in range(dim):
        pivot = None
        for row in range(rank, len(rows)):
            if abs(rows[row][col]) > 1e-10:
                pivot = row
                break
        if pivot is None:
            continue
        rows[rank], rows[pivot] = rows[pivot], rows[rank]
        scale = rows[rank][col]
        rows[rank] = [x / scale for x in rows[rank]]
        for row in range(len(rows)):
            if row != rank and abs(rows[row][col]) > 1e-10:
                factor = rows[row][col]
                rows[row] = [rows[row][j] - factor * rows[rank][j] for j in range(dim)]
        rank += 1
    return rank == n


def project(a, b):
    scalar = a.dot(b) / b.dot(b)
    return Vector([scalar * x for x in b.components])


def gram_schmidt(vectors):
    orthonormal = []
    for v in vectors:
        w = v
        for u in orthonormal:
            proj = project(w, u)
            w = w - proj
        if w.magnitude() < 1e-10:
            continue
        orthonormal.append(w.normalize())
    return orthonormal


v1 = Vector([1, 0, 0])
v2 = Vector([1, 1, 0])
v3 = Vector([1, 1, 1])
basis = gram_schmidt([v1, v2, v3])
for i, u in enumerate(basis):
    print(f"u{i+1} = {u}")
    print(f"  |u{i+1}| = {u.magnitude():.6f}")

print(f"u1 · u2 = {basis[0].dot(basis[1]):.6f}")
print(f"u1 · u3 = {basis[0].dot(basis[2]):.6f}")
print(f"u2 · u3 = {basis[1].dot(basis[2]):.6f}")
```

## استفاده کن

حالا با NumPy همین کار را انجام دهید -- این روش واقعی است که شما در عمل استفاده می کنید:

```python
import numpy as np

a = np.array([1, 2, 3], dtype=float)
b = np.array([4, 5, 6], dtype=float)

print(f"a + b = {a + b}")
print(f"a · b = {np.dot(a, b)}")
print(f"|a| = {np.linalg.norm(a):.4f}")
print(f"cosine = {np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)):.4f}")

W = np.random.randn(2, 3) * 0.1
x = np.array([1.0, 0.5, -0.3])
print(f"Wx = {W @ x}")
```

### استفاده از NumPy  پردازش رتبه、پیش بینی و QR

```python
import numpy as np

A = np.array([[1, 2], [2, 4]])
print(f"Rank: {np.linalg.matrix_rank(A)}")

a = np.array([3, 4])
b = np.array([1, 0])
proj = (np.dot(a, b) / np.dot(b, b)) * b
print(f"Projection of {a} onto {b}: {proj}")

Q, R = np.linalg.qr(np.random.randn(3, 3))
print(f"Q is orthogonal: {np.allclose(Q @ Q.T, np.eye(3))}")
print(f"R is upper triangular: {np.allclose(R, np.triu(R))}")
```

### پیتورچ -- تنسورها دارای متری خودکشی هستند

```python
import torch

x = torch.randn(3, requires_grad=True)
y = torch.tensor([1.0, 0.0, 0.0])

similarity = torch.dot(x, y)
similarity.backward()

print(f"x = {x.data}")
print(f"y = {y.data}")
print(f"dot product = {similarity.item():.4f}")
print(f"d(dot)/dx = {x.grad}")
```

در مورد x، پایتورچ به طور خودکار این نقطه را محاسبه کرده است. هر عملیاتی در شبکه عصبی از این نوع عملیات تشکیل شده است. ماتریکس ضربات، محصولات نقطه ای، طرح ها.

تو تازه از صفر ساختي NumPy رو ساختي که يه خط کد ميتونه انجام بده

## تحویلش بده

本课会产出:
- `outputs/prompt-linear-algebra-tutor.md`-- یک برای کمک به AI کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به کمک به

##  ارتباط

هر چیزی که در این کلاس وجود دارد به بخش های خاص هوش مصنوعی مدرن مرتبط است:

| 概念 | 出现位置 |
|---------|------------------|
| Dot product | Transformers 中的 Attention scores，RAG 中的 cosine similarity |
| Matrix multiply | 每个 Neural Network layer，每个 linear transformation |
| Linear independence | Feature selection，避免 multicollinearity |
| Rank | 判断一个系统是否可解，LoRA（low-rank adaptation） |
| Projection | Linear Regression（投影到 column space）、PCA |
| Gram-Schmidt / QR | Numerical solvers，eigenvalue computation |
| Orthonormal basis | 稳定的 numerical computation，whitening transforms |

LoRA  ارزش توضیح ویژه دارد. به منظور به روز رسانی وزن تقسیم شده به ماتریس های درجه پایین برای LLM های دقیق. با آن به روز رسانی یک ماتریس وزن 4096x4096 است.

## تمرین

1. 实现 `Vector.angle_between(other)`, برگردید به دو متری  بین زاویه 
2. 创建 یک ماتریس مقیاس 2D، ایجاد x-محاسبات 翻倍、y-محاسبات 变为三倍، سپس آن را به ویکتور اعمال کنید [1, 1]
3. 给定 5 个随机类词 矢量 ((维度 50) ، با استفاده از شباهت کوسین 找出最相似的两个
4. 验证 Gram-Schmidt output 确实是正规的: چک هر یک از نقاط تولید شده در 0 و هر ویکتور در 1
5. 创建一个级为 2 的 3x3 ماتریس――使用 `rank()`روش 验证―― سپس توضیح دهید که این ستون ها چه چیزی هستند.
6. 将 ویکتور [1, 2, 3] 投影到 [1, 1, 1] 上──结果在几何上表示什么?

### 提示

**练习 1。**از`cosine_similarity`开始,将结果限制在 -1 到 1 之间,再取反余弦,并将弧度转换为角度――检查 `Vector([1, 0])`و`Vector([0, 1])`نتیجه 90 است، و وزن و نتیجه خودش 0 است.

**练习 2。**اگر دو عامل کوچک کردن را در خط مقابل ماتریکس 2x2 قرار دهید، دو موقعیت باقی مانده پر از 0٬ وارد کردن [1, 1] باید نتیجه [2, 3] باشد.

**练习 3。**计算 5 个向量中每对的余弦相似度 (共 10 对), حداکثر ارزش را حفظ کنید.

**练习 4。**برای سه خطی بدون ارتباط`gram_schmidt`, دوباره برای هر یک برای محاسبه`dot`, برای هر محاسبات`magnitude`。 استفاده مثلا `1e-9`از نظر اینکه تعداد نقاط فلو نمی تواند صفر دقیق را ارائه دهد.

**练习 5。**قرار دادن خط سوم یا سوم برای دو مورد اول، ایجاد یک جهت تکرار`rank()`باید به 2 برگردیم، در این زمان هر سطر به یک صفحه از نقطه اول تبدیل می شود.

**练习 6。** حساب کردن $\frac{a \cdot b}{b \cdot b}$و به$b$, یا调用`project_onto`✿ چک چک余量$a$减去投影) با [1, 1, 1] نقاط جمع

## 关键术语

| 术语 | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Vector | “一个箭头” | 一个数字列表，表示 n-dimensional space 中的点或方向 |
| Matrix | “一个数字表” | 一种 transformation，将 Vectors 从一个空间映射到另一个空间 |
| Dot product | “相乘再求和” | 衡量两个 Vectors 对齐程度的指标 -- similarity search 的核心 |
| Embedding | “某种 AI 魔法” | 一个表示某物含义（词、图像、用户）的 Vector |
| Linear independence | “它们不重叠” | 集合中没有任何 Vector 可以写成其他 Vector 的组合 |
| Rank | “有多少维” | Matrix 中 linearly independent columns（或 rows）的数量 |
| Projection | “影子” | 一个 Vector 在另一个 Vector 方向上的分量 |
| Basis | “坐标轴” | 一组最小的 independent Vectors，它们 span 该空间 |
| Orthonormal | “垂直的单位 Vectors” | 彼此互相垂直且各自长度为 1 的 Vectors |

## 小结

| 公式 | 含义 |
|---------|---------|
| $a \cdot b = \sum_i a_i b_i$ | 点积。它衡量对齐程度，是注意力分数和余弦相似度的核心 |
| $\cos\theta = \frac{a \cdot b}{\lvert a\rvert \lvert b\rvert}$ | 向量之间的夹角。1 表示同向，0 表示正交 |
| $\lvert a\rvert = \sqrt{a \cdot a}$ | 向量的大小（长度） |
| $y = Ax, y_i = \sum_j A_{ij} x_j$ | 矩阵与向量的乘积。神经网络层会对每个输入执行这一运算 |
| $\text{proj}_b a = \frac{a \cdot b}{b \cdot b} b$ | $a$ 在 $b$ 上的投影，即 $a$ 沿 $b$ 方向的部分 |
| $b^\perp = a - \text{proj}_b a$ | $a$ 中垂直于 $b$ 的分量，用于 Gram-Schmidt 正交化 |
| $\text{rank}(A) \leq \min(m,n)$ | 秩，即线性无关列的数量。它决定 $Ax = b$ 是否有解 |
| $\Delta W = BA$，$B$ 为 4096×16，$A$ 为 16×4096 | 低秩更新。LoRA 用两个秩为 16 的因子（131K 个参数）替代一次 4096×4096 的更新（16M 个参数） |
| 标准正交基：$\lvert v_i\rvert = 1, v_i \cdot v_j = 0$ | 稳定、可逆的变换，例如白化和 QR 分解 |
