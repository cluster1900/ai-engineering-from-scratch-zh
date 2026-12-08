# از صفر تحقق توجه به خود

> خود توجه مکانیزم ((خود توجه) اجازه دهید هر توکن در یک سری از توکن ها را ببینید و اهمیت خود را تعیین کنید: هر کلمه می پرسد چه کسی برای من مهم است؟并学习答案。 در این درس، شما فقط با استفاده از NumPy از صفر برای تحقق نقطه محصول مقیاس بندی و خود توجه چند سر، شامل سوال، کلید، ارزش، طرح و همچنین ماسک عللۀ¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

**类型：**ساخت و ساز
**语言：**پیتون
**先修要求：**مرحله 3 (مرکز یادگیری عمیق) ، مرحله 5 درس 10 (ترتیب به ترتیب)
**时间：**~ 90 دقیقه

## هدف یادگیری

- 仅使用 NumPy از صفر实现 مقیاس بندی توجه به خود محصول شامل جستجو / کلید / ارزش 投影和 softmax 加权求和
- 构建 چند سر توجه 层, برای جدا کردن سر, محاسبه并行 توجه,并拼接结果
-  ردیابی توجه ماتریس  چگونه نشان  رابطه ,并解释为什么除以 $\sqrt{d_k}$می تواند از نرم شدن 和 جلوگیری کند
- 应用 علت وجوانی ماسکینگ,将双向关注 转换为autoregressive(decoder-style) توجه

## 问题

RNN ها یک بار پردازش یک توکن است. تا زمانی که شما به 50 توکن رسیدید، اطلاعات از 1 توکن 50 بار فشرده شده است. فاصله طولانی وابسته به یک حالت پنهان ثابت در یک بوتل است.

مقاله Bahdanau توجه در سال 2014 نشان می دهد چگونه درک کنیم: اجازه دهید یک کادر باز به هر کادر نگاه کند و تعیین کند که کدام موقعیت برای مراحل فعلی مهم است. اما هنوز هم در RNN بالا قرار دارد. مقاله "اهتمام تنها چیزی است که شما نیاز دارید" در سال 2017 یک سوال بسیار شدیدتر را مطرح کرد: اگر توجه تنها مکانیسم است؟ هیچ تکرار نیست.

توجه به خود  اجازه دهید که هر موقعیت در یک سری در یک مرحله ی یکپارچه به هر موقعیت دیگر دسترسی داشته باشد ٬ این دلیل است که ترانسفورماتورها ٬ سریع٬ قابل گسترش و غالب هستند٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

## 概念

### دسته بندی های جستجو در پایگاه داده

توجه را به یک سوال نرم در پایگاه داده تصور کنید:

```
Traditional database:
  Query: "capital of France"  -->  exact match  -->  "Paris"

Attention:
  Query: "capital of France"  -->  similarity to ALL keys  -->  weighted blend of ALL values
```

هر توکن سه متری تولید می کند:
- **Query (Q)**من دنبال چه چیزی هستم؟
- **Key (K)**:                                                                                                                                                                                                                                                               
- **Value (V)**اگه انتخاب بشه، چه اطلاعاتي مي دم؟

یک سوال با تمام کلید ها در نتیجه امتیاز توجه پیدا خواهد کرد.

### Q、K、V 计算

هر توکن که در آن قرار گرفته است از طریق سه ماتریس وزن مورد مطالعه قرار گیرد:

```
Input embeddings (sequence of n tokens, each d-dimensional):

  X = [x1, x2, x3, ..., xn]       shape: (n, d)

Three weight matrices:

  Wq  shape: (d, dk)
  Wk  shape: (d, dk)
  Wv  shape: (d, dv)

Projections:

  Q = X @ Wq    shape: (n, dk)      each token's query
  K = X @ Wk    shape: (n, dk)      each token's key
  V = X @ Wv    shape: (n, dv)      each token's value
```

از نظر دید، برای یک نماد:

```
             Wq
  x_i ------[*]------> q_i    "What am I looking for?"
       |
       |     Wk
       +----[*]------> k_i    "What do I contain?"
       |
       |     Wv
       +----[*]------> v_i    "What do I offer?"
```

### ماتریک توجه

وقتی تمام توکن ها رو بدست میاری، نمره های توجه و توجه یک ماتریس شکل میگیرن:

```
Scores = Q @ K^T    shape: (n, n)

              k1    k2    k3    k4    k5
        +-----+-----+-----+-----+-----+
   q1   | 2.1 | 0.3 | 0.1 | 0.8 | 0.2 |   <- how much q1 attends to each key
        +-----+-----+-----+-----+-----+
   q2   | 0.4 | 1.9 | 0.7 | 0.1 | 0.3 |
        +-----+-----+-----+-----+-----+
   q3   | 0.2 | 0.6 | 2.3 | 0.5 | 0.1 |
        +-----+-----+-----+-----+-----+
   q4   | 0.9 | 0.1 | 0.4 | 1.7 | 0.6 |
        +-----+-----+-----+-----+-----+
   q5   | 0.1 | 0.3 | 0.2 | 0.5 | 2.0 |
        +-----+-----+-----+-----+-----+

Each row: one token's attention over the entire sequence
```

یک بار یک سوال را ببینید چگونه همه کلید ها را مرور کنید: هر یک از آنها به هر یک از نشانه ها داده می شود 打分,softmax, امتیازات را به وزن تبدیل کنید, و متور زمینه، یعنی مقدار اضافه شده را ترکیب کنید.

```figure
attention-matrix
```

### چرا بايد اينو بکشيم؟

محصولات نقطه ای با اندازه$d_k$增大―― اگر $d_k = 64$,دست محصولات ممکن است به چند دهه برسد,  نرمترین  فشار به درجه  گم شدن منطقه $\sqrt{d_k}$

```math
\text{缩放后的分数} = \frac{Q K^T}{\sqrt{d_k}}
```

این مقدار را در محدوده ی گرادیانت های مفید می توان در نرمترین حد نگه داشت.

### نرم ماکس نمره ها را به وزن تبدیل خواهد کرد

Softmax 会将原始分数 转换为概率分布在每一行:

```
Raw scores for q1:   [2.1, 0.3, 0.1, 0.8, 0.2]
                            |
                         softmax
                            |
Attention weights:   [0.52, 0.09, 0.07, 0.14, 0.08]   (sums to ~1.0)
```

حالا، هر توکن یک گروه وزن دارد، که نشان می دهد باید تا حد زیادی به هر توکن دیگر شرکت کند.

### ارزش ها

هر نماد نهایی از تمام متریزهای ارزش اضافه شده و:

```
output_i = sum( attention_weight[i][j] * v_j  for all j )

For token 1:
  output_1 = 0.52 * v1 + 0.09 * v2 + 0.07 * v3 + 0.14 * v4 + 0.08 * v5
```

### 完整流程

```mermaid
flowchart LR
  X["X (input)"] --> Q["Q = X · Wq"]
  X --> K["K = X · Wk"]
  X --> V["V = X · Wv"]
  Q --> S["Q · Kᵀ / √dk"]
  K --> S
  S --> SM["softmax"]
  SM --> WS["weighted sum"]
  V --> WS
  WS --> O["output"]
```

یک行公式:

```math
\text{Attention}(Q, K, V) = \mathop{\mathrm{softmax}}\left( \frac{Q K^T}{\sqrt{d_k}} \right) V
```

```figure
softmax-attention-scaling
```

## ساختش

```figure
iso-machine {"machine":"self-attention"}
```

### مرحله 1: از صفر به دست آوردن Softmax

Softmax 会将原始logits 转换为概率―为了数值稳定性,先减最大值―

```python
import numpy as np

def softmax(x):
    shifted = x - np.max(x, axis=-1, keepdims=True)
    exp_x = np.exp(shifted)
    return exp_x / np.sum(exp_x, axis=-1, keepdims=True)

logits = np.array([2.0, 1.0, 0.1])
print(f"logits:  {logits}")
print(f"softmax: {softmax(logits)}")
print(f"sum:     {softmax(logits).sum():.4f}")
```

### 步骤 2: توجه به نقطه محصول

核心函数──接收 Q、K、V ماتریس،并返回 توجه output 和 وزن ماتریس──

```python
def scaled_dot_product_attention(Q, K, V):
    dk = Q.shape[-1]
    scores = Q @ K.T / np.sqrt(dk)
    weights = softmax(scores)
    output = weights @ V
    return output, weights
```

### مرحله 3: کلاس خود توجه

یک ماژول کامل مراقبتی از خود، شامل استفاده از مقیاس بندی اولیه Wq、Wk、Wv وزن ماتریس های شبیه Xavier

```python
class SelfAttention:
    def __init__(self, d_model, dk, dv, seed=42):
        rng = np.random.default_rng(seed)
        scale = np.sqrt(2.0 / (d_model + dk))
        self.Wq = rng.normal(0, scale, (d_model, dk))
        self.Wk = rng.normal(0, scale, (d_model, dk))
        scale_v = np.sqrt(2.0 / (d_model + dv))
        self.Wv = rng.normal(0, scale_v, (d_model, dv))
        self.dk = dk

    def forward(self, X):
        Q = X @ self.Wq
        K = X @ self.Wk
        V = X @ self.Wv
        output, weights = scaled_dot_product_attention(Q, K, V)
        return output, weights
```

### مرحله 4: در یک جمله اجرا

برای یک جمله ایجاد ادغام های ساختگی،并 مشاهده وزن توجه

```python
sentence = ["The", "cat", "sat", "on", "the", "mat"]
n_tokens = len(sentence)
d_model = 8
dk = 4
dv = 4

rng = np.random.default_rng(42)
X = rng.normal(0, 1, (n_tokens, d_model))

attn = SelfAttention(d_model, dk, dv, seed=42)
output, weights = attn.forward(X)

print("Attention weights (each row: where that token looks):\n")
print(f"{'':>6}", end="")
for token in sentence:
    print(f"{token:>6}", end="")
print()

for i, token in enumerate(sentence):
    print(f"{token:>6}", end="")
    for j in range(n_tokens):
        w = weights[i][j]
        print(f"{w:6.3f}", end="")
    print()
```

### 步骤 5: استفاده از نقشه گرما ASCII قابل مشاهده توجه

به عنوان توجه وزن 映射为字符,快速获得视觉结果.

```python
def ascii_heatmap(weights, tokens, chars=" ░▒▓█"):
    n = len(tokens)
    print(f"\n{'':>6}", end="")
    for t in tokens:
        print(f"{t:>6}", end="")
    print()

    for i in range(n):
        print(f"{tokens[i]:>6}", end="")
        for j in range(n):
            level = int(weights[i][j] * (len(chars) - 1) / weights.max())
            level = min(level, len(chars) - 1)
            print(f"{'  ' + chars[level] + '   '}", end="")
        print()

ascii_heatmap(weights, sentence)
```

## استفاده کن

پایتورچ`nn.MultiheadAttention`انجام درست چیزی است که ما تازه ساخته ایم، علاوه بر این شامل تقسیم چند سر و پیش بینی خروجی:

```python
import torch
import torch.nn as nn

d_model = 8
n_heads = 2
seq_len = 6

mha = nn.MultiheadAttention(embed_dim=d_model, num_heads=n_heads, batch_first=True)

X_torch = torch.randn(1, seq_len, d_model)

output, attn_weights = mha(X_torch, X_torch, X_torch)

print(f"Input shape:            {X_torch.shape}")
print(f"Output shape:           {output.shape}")
print(f"Attention weight shape: {attn_weights.shape}")
print(f"\nAttn weights (averaged over heads):")
print(attn_weights[0].detach().numpy().round(3))
```

关键区别: توجه چند سر 会并行运行多个注意功能,每个都有自己的Q、K、V投影,大小为$d_k = d_{\text{model}} / n_{\text{heads}}$، سپس نتیجه را تکرار کنید. این باعث می شود که مدل بتواند همزمان در انواع مختلف روابط شرکت کند.

## تحویلش بده

本课会产出:
- `outputs/prompt-attention-explainer.md`- یک کلاس از طریق داده ها جستجو برای توضیح توجه سریع

## تمرین

1. 修改 `scaled_dot_product_attention`، اجازه دهید آن را به یک ماتریس ماسک انتخاب کنید، قبل از نرمmax  برخی موقعیت ها برای منفی تنظیم می شوند.
2. از صفر به دست آوردن توجه چند سر:将 Q、K、V 拆分为`n_heads`个块,在每个块上运行注意,拼接,并通过最终重矩阵 Wo 投影
3.  دو جمله متفاوت با طول یکسان را بردارید، آنها را به یک مثال خود توجه وارد کنید، و الگوهای توجه آنها را مقایسه کنید.

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------------|----------------------|
| Query (Q) | “问题 Vector” | 输入的一个学习投影，表示这个 Token 正在寻找什么信息 |
| Key (K) | “标签 Vector” | 一个学习投影，表示这个 Token 包含什么信息，并会与 queries 进行匹配 |
| Value (V) | “内容 Vector” | 一个学习投影，携带会基于 attention scores 被聚合的实际信息 |
| Scaled dot-product attention | “Attention 公式” | $\mathop{\mathrm{softmax}}(QK^T / \sqrt{d_k}) V$ - 缩放可以防止高维中的 softmax 饱和 |
| Self-attention | “Token 看自己和其他 Token” | Q、K、V 都来自同一序列的 Attention，让每个位置都能 attend 到其他每个位置 |
| Attention weights | “关注程度” | 位置上的概率分布，由 scaled dot products 上的 softmax 产生 |
| Multi-head attention | “并行 Attention” | 使用不同 projections 运行多个 attention functions，然后拼接结果，以获得更丰富的 representations |

## 延伸阅读

- [Attention Is All You Need (Vaswani et al., 2017)](https://arxiv.org/abs/1706.03762)- اصل ترانسفارمر 论文
- [The Illustrated Transformer (Jay Alammar)](https://jalammar.github.io/illustrated-transformer/)- بهترین توضیح قابل مشاهده برای ساخت کامل
- [The Annotated Transformer (Harvard NLP)](https://nlp.seas.harvard.edu/annotated-transformer/)- 带解释的逐行 PyTorch 实现
