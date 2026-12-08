# از صفر پیش از آموزش یک مینی GPT ((124M 参数)

> GPT-2 Small دارای 1.24 میلیارد پارامتر است. 12 لایه ترانسفورماتور، 12 صفحه توجه و 768 صفحه گنجانده شده است. شما می توانید آن را در یک GPU واحد با چند ساعت از صفر آموزش دهید. اکثر مردم هرگز این کار را نمی کنند. آنها از یک نقطه کنترل پیش از آموزش استفاده می کنند. اما اگر شما یک مورد را به صورت شخصی آموزش نداده اید، شما واقعا نمی دانید که در داخل مدل ای که شما در حال ساخت محصول به آن وابسته هستید چه اتفاقی می افتد.

**类型：**ساخت
**语言：**پایتون ((با نپپی)
**前置要求：**مرحله 10، درس 01-03 ((توکنیزرها٬ ساخت یک توکنیزرها٬ خطوط لوله داده)
**时间：**~ 120 دقیقه

## هدف یادگیری
- از صفر تحقق کامل GPT-2 架构(124M 参数):تکن ها تکن های موقعیت گیرنده تکران کننده بلوک ها و همچنین زبان مدل سر
- استفاده از پیش بینی توکن بعدی و از دست دادن آنترپی متقاطع، در متن زبان مواد آموزش مدل GPT
- 实现带 دمای نمونه گیری با بالا k / بالا p فیلتر
-  نظارت بر منحنیات از دست دادن آموزش,并验证模型学到了连贯的语言模式

## 问题
شما می دانید که ترانسفارمر چیست. شما این عکس ها را دیده اید. شما می توانید توجه کنید و روی صفحه سفید نشان دهید.

این همه به این معنی نیست که شما درک می کنید که وقتی که یک مدل در حال تولید متن است چه اتفاقی افتاده است.

GPT-2 کوچک (با اتصال وزن) دارای 124,438,272 个参数 است. هر参数 از طریق یک حلقه آموزشی اجرا شده است.

اگر تا حالا این همه را به دست خود ساخته نشده اید، شما در حال استفاده از یک جعبه سیاه هستید. شما می توانید از API استفاده کنید. شما می توانید تنظیمات را خوب تنظیم کنید. اما وقتی مشکل می شود، وقتی که یک مدل توهم می کند، تکرار خود را تکرار می کند، از پیروی از دستورالعمل ها انکار می کند. شما درباره مدل ذهنی شما چیزی نمی دانید.

این درس از صفر ساخت GPT-2 Small استفاده می شود. با استفاده از PyTorch استفاده نمی شود. با استفاده از numpy. هر ضرب ماتریکس قابل مشاهده است. هر درجه توسط کد شما محاسبه می شود. شما به درستی می بینید که 1.24 میلیارد عدد چگونه به طور مشترک کار می کنند تا یک کلمه بعدی را پیش بینی کنند.

## 概念
### معماری GPT

GPT یک مدل زبان خودکشی است. به معنای آن است که یک بار یک توکن تولید می کند، هر توکن بر اساس تمام توکن های پیش رو است. این ساختار مجموعه ای از بلوک های دیکودر ترانسفورمتر است.

زیر نمودار کامل محاسبه از ID توکن تا احتمالات توکن بعدی است:

1. ID توکن 输入。 شکل: (بچ_size, seq_len)。
2. نماد ادغام جستجوی。 هر ID 映射到一个 768 维 ویکتور。 شکل: (بچ_size, seq_len, 768)。
3. موقعیت در نظر گرفتن قرار دادن. هر موقعیت ((0, 1, 2, ...)映射到一个 768 维 ویکتور。 شکل 相同。
4. 将 توکن های داخلی + موقعیت های داخلی 相加。
5. از طریق 12 تا بلوک ترانسفورماتور
6. آخرین طبقه ی عادی شدن
7. طرح خطی به اندازه لغت: شکل: (بچ_سائز، seq_len، vocab_size)
8. نرمترین احتمال

این است که کل مدل. هیچ پیچ و جوی نیست. هیچ تکرار نیست. فقط گنجانده شدن. توجه. شبکه های پیشرسانی و قوانین لایه ها.

```mermaid
graph TD
    A["Token IDs\n(batch, seq_len)"] --> B["Token Embeddings\n(batch, seq_len, 768)"]
    A --> C["Position Embeddings\n(batch, seq_len, 768)"]
    B --> D["Add"]
    C --> D
    D --> E["Transformer Block 1"]
    E --> F["Transformer Block 2"]
    F --> G["..."]
    G --> H["Transformer Block 12"]
    H --> I["Layer Norm"]
    I --> J["Linear Head\n(768 -> 50257)"]
    J --> K["Softmax\nNext-token probabilities"]

    style A fill:#1a1a2e,stroke:#e94560,color:#fff
    style B fill:#1a1a2e,stroke:#0f3460,color:#fff
    style C fill:#1a1a2e,stroke:#0f3460,color:#fff
    style D fill:#1a1a2e,stroke:#16213e,color:#fff
    style E fill:#1a1a2e,stroke:#e94560,color:#fff
    style F fill:#1a1a2e,stroke:#e94560,color:#fff
    style H fill:#1a1a2e,stroke:#e94560,color:#fff
    style I fill:#1a1a2e,stroke:#16213e,color:#fff
    style J fill:#1a1a2e,stroke:#0f3460,color:#fff
    style K fill:#1a1a2e,stroke:#51cf66,color:#fff
```

### بلوک ترانسفورماتور

12 个区间中的每个都遵循同样的模式――پیش از استاندارد 架构(GPT-2 استفاده از پیش از استاندارد، نه اصلی ترانسفورماتور 那样的 پس از استاندارد):

1. لایه نورم
2. توجه به خود چند سر
3. اتصال باقی مانده ((把输入加回来)
4. لایه نورم
5. شبکه ارسال اطلاعات (MLP)
6. اتصال باقی مانده ((把输入加回来)

اتصال های باقیمانده 至关重要──没有它们,在后传播过程中,Gradient到达区块 1 时会消失──有它们,Gradient可以通过skip路从损失 直接流向任意层──这就是为什么你可以堆叠12、32,甚至96块(GPT-4传闻使用120个) ⋅

### توجه: 核心机制

توجه به خود 让每个标志 查看前面所有标志,并决定应该关注每个标志 多少──下面是数学形式──

برای هر موقعیت توکن، از ورودی  محاسبه سه متری:
- **Query (Q)**من دنبال چه چیزی هستم؟
- **Key (K)**من چه چيزي رو دربر دارم؟
- **Value (V)**چه چيزي را با خودم ميارم؟

```
Q = input @ W_q    (768 -> 768)
K = input @ W_k    (768 -> 768)
V = input @ W_v    (768 -> 768)

attention_scores = Q @ K^T / sqrt(d_k)
attention_scores = mask(attention_scores)   # causal mask: -inf for future positions
attention_weights = softmax(attention_scores)
output = attention_weights @ V
```

ماسک علتی این است که GPT دارای مکانیسم خاص خودکشی باشد. موقعیت 5 می تواند در موقعیت 0-5 حضور داشته باشد، اما نمی تواند در موقعیت 6、7、8 حضور داشته باشد.

**Multi-head attention**به عنوان یک عنوان، ممکن است یک کلمه را دنبال کنید. یک کلمه دیگر ممکن است یک کلمه را دنبال کنید. یک کلمه دیگر ممکن است یک کلمه را دنبال کنید. یک کلمه دیگر ممکن است یک کلمه را دنبال کنید.

```mermaid
graph LR
    subgraph MultiHead["Multi-Head Attention (12 heads)"]
        direction TB
        I["Input (768)"] --> S1["Split into 12 heads"]
        S1 --> H1["Head 1\n(64 dims)"]
        S1 --> H2["Head 2\n(64 dims)"]
        S1 --> H3["..."]
        S1 --> H12["Head 12\n(64 dims)"]
        H1 --> C["Concat (768)"]
        H2 --> C
        H3 --> C
        H12 --> C
        C --> O["Output Projection\n(768 -> 768)"]
    end

    subgraph SingleHead["Each Head Computes"]
        direction TB
        Q["Q = X @ W_q"] --> A["scores = Q @ K^T / 8"]
        K["K = X @ W_k"] --> A
        A --> M["Apply causal mask"]
        M --> SM["Softmax"]
        SM --> MUL["weights @ V"]
        V["V = X @ W_v"] --> MUL
    end

    style I fill:#1a1a2e,stroke:#e94560,color:#fff
    style O fill:#1a1a2e,stroke:#e94560,color:#fff
    style Q fill:#1a1a2e,stroke:#0f3460,color:#fff
    style K fill:#1a1a2e,stroke:#0f3460,color:#fff
    style V fill:#1a1a2e,stroke:#0f3460,color:#fff
```

از$\sqrt{d_k}$$\sqrt{64} = 8$是 مقیاس بندی.没有它,高维矢量的点产品会变得很大,把软max 推到 Gradient 几乎为零的区域.这是原始的 注意是你需要的纸中的关键洞见之一.

### KV Cache: 推理为什么快

訓練时, شما یک بار کل دنباله را پردازش می کنید.$N$需要为前面所有 $N-1$توجه کنید. برای هر تولید کننده، این است.$O(N^2)$؛ برای طول و عرض$N$.در هر مرحله$O(N^3)$

KV Cache  حل این مشکل بود. برای هر توکن محاسبه K و V  بعد از آن آنها را ذخیره کنید.$N+1$وقتی، شما فقط نیاز به توکن جدید دارید  محاسبه Q،并查找所有 قبل از توکن های زیرنویس K و V.$O(N)$降到 $O(1)$✿حساب نمره توجه هنوز هم هست$O(N)$، چون ميخواي به موقعيت هاي قبل توجه کني اما از انجام ضربات ماتركس زيادي در مورد ورودي اجتناب مي کني

برای 12 لایه و 12 سر GPT-2,KV کش 会为每一个代币存储 2(K + V) x 12 لایه x 12 سر x 64 dims = 18,432 个值。 برای 1024-Token ترتیب، که در FP32 下大约是 75MB。 برای داشتن 128 لایه Llama 3 405B، KV کش یک سری واحد ممکن است بیش از 10GB。 این است که چرا نتیجه گیری طولانی زمینه گیر حافظه 约束。

### پیش از پر کردن در مقابل پاک کردن: دو مرحله

وقتی به LLM میرسید، این کنفرانس به دو مرحله تقسیم می شود.

**Prefill**会并行处理您的整个提示──所有代码都已知,所以模型可以同时计算所有位置的注意──这个阶段是计算绑定GPU 正在在全吞吐量执行矩阵乘法──在A100上,一个1000代码提示的预填大约需要20-50ms──

**Decode**در این مرحله، یک توکن جدید تولید می شود. هر توکن جدید به تمام توکن های قبلی بستگی دارد. این مرحله از حافظه GPU است.

این تفاوت برای سیستم تولید بسیار مهم است. پیشمالی تولید با GPU محاسبه می شود. گسترش می یابد. FLOPS بیشتر = 更快 prefill) Decode throughput  همراه با عرض باند حافظه می شود.

```mermaid
graph LR
    subgraph Prefill["Phase 1: Prefill"]
        direction TB
        P1["Full prompt\n(all tokens known)"]
        P2["Parallel computation\n(compute-bound)"]
        P3["Builds KV Cache"]
        P1 --> P2 --> P3
    end

    subgraph Decode["Phase 2: Decode"]
        direction TB
        D1["Generate token N"]
        D2["Read KV Cache\n(memory-bound)"]
        D3["Append to KV Cache"]
        D4["Generate token N+1"]
        D1 --> D2 --> D3 --> D4
        D4 -.->|repeat| D1
    end

    Prefill --> Decode

    style P1 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style P2 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style P3 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style D1 fill:#1a1a2e,stroke:#e94560,color:#fff
    style D2 fill:#1a1a2e,stroke:#e94560,color:#fff
    style D3 fill:#1a1a2e,stroke:#e94560,color:#fff
    style D4 fill:#1a1a2e,stroke:#e94560,color:#fff
```

### چرخه آموزش

訓練 LLM 就是 بعدی توکن پیش بینی――给定 Token [0, 1, 2, ..., N-1],预测 Token [1, 2, 3, ..., N]――نقصان عملکرد 是模型预测概率分布与真实 بعدی توکن 之间的交叉──

یک مرحله آموزش:

1. **Forward pass**: اجازه دهید دسته از 12 بلاک ها را از طریق تمام بلوک ها استفاده کنید
2. **Compute loss**:logits و هدف توکن ها ((دخول 向后平移一位) بین اینترپی های متقاطع
3. **Backward pass**: استفاده از بازپاشش برای کل 124M 参数计算 درجه بندی
4. **Optimizer step**:更新权重──GPT-2 使用带学习率暖化 和宇宙衰退的亚当──

برنامه ی سرعت یادگیری بیشتر از آنچه تصور می کنید مهم است. GPT-2 در ۲۰۰۰ مرحله ی اول از صفر گرم شدن تا نرخ یادگیری اوج، سپس بر اساس منحنی کوسین کاهش می یابد. از نرخ یادگیری بسیار بالا شروع به ایجاد تفاوت در مدل می شود.

### GPT-2 کوچک: اعداد

| Component | Shape | Parameters |
|-----------|-------|------------|
| Token embeddings | (50257, 768) | 38,597,376 |
| Position embeddings | (1024, 768) | 786,432 |
| Per-block attention ($W_q, W_k, W_v, W_{\text{out}}$) | 4 x (768, 768) | 2,359,296 |
| Per-block FFN (up + down) | (768, 3072) + (3072, 768) | 4,718,592 |
| Per-block LayerNorms (2x) | 2 x 768 x 2 | 3,072 |
| Final LayerNorm | 768 x 2 | 1,536 |
| **Total per block** | | **7,080,960** |
| **Total (12 blocks)** | | **85,054,464 + 39,383,808 = 124,438,272** |

پروژکتور خروجی (logits head) با نماد ادغام نماد اشتراک گذاری وزن. این به عنوان وزن پیوند می نامد. این باعث کاهش 38M 参数 می شود، و عملکرد را افزایش می دهد، زیرا آن را مجبور می کند مدل را به ورودی و خروجی با استفاده از فضای نمایش یکسان استفاده کند.


## ساختش

```figure
iso-machine {"machine":"mini-gpt"}
```
### 步骤 1: ورق ورق

گنجانده شدن توکن ها 50257 个可能 هر یک از توکن ها به یک 768 维 ویکتور映射 می شود.

```python
import numpy as np

class Embedding:
    def __init__(self, vocab_size, embed_dim, max_seq_len):
        self.token_embed = np.random.randn(vocab_size, embed_dim) * 0.02
        self.pos_embed = np.random.randn(max_seq_len, embed_dim) * 0.02

    def forward(self, token_ids):
        seq_len = token_ids.shape[-1]
        tok_emb = self.token_embed[token_ids]
        pos_emb = self.pos_embed[:seq_len]
        return tok_emb + pos_emb
```

ابتداء استفاده از انحراف استاندارد 0.02، از کاغذ GPT-2 مشتق شده است. خیلی بزرگ، ابتداء پیش می رود.

### مرحله 2: خود توجه کردن با ماسک علت

اول تحقق توجه تک سر.

```python
def attention(Q, K, V, mask=None):
    d_k = Q.shape[-1]
    scores = Q @ K.transpose(0, -1, -2 if Q.ndim == 4 else 1) / np.sqrt(d_k)
    if mask is not None:
        scores = scores + mask
    weights = np.exp(scores - scores.max(axis=-1, keepdims=True))
    weights = weights / weights.sum(axis=-1, keepdims=True)
    return weights @ V
```

softmax 实现会在指数化前减减最大值──否则,exp(大_数) 会溢出成无限──这是一个数值稳定性技巧,不会改变输出,因为对于任意常数$c$،$\mathop{\mathrm{softmax}}(x - c) = \mathop{\mathrm{softmax}}(x)$

### مرحله 3: توجه چند سر

به عنوان یک مجموعه ای از 768 维 وارد کنید  تقسیم به 12 سر، هر سر 64 维── هر سر 独立计算 توجه٬ نتایج را به هم متصل کنید،并 پروژه 回 768 维──

```python
class MultiHeadAttention:
    def __init__(self, embed_dim, num_heads):
        self.num_heads = num_heads
        self.head_dim = embed_dim // num_heads
        self.W_q = np.random.randn(embed_dim, embed_dim) * 0.02
        self.W_k = np.random.randn(embed_dim, embed_dim) * 0.02
        self.W_v = np.random.randn(embed_dim, embed_dim) * 0.02
        self.W_out = np.random.randn(embed_dim, embed_dim) * 0.02

    def forward(self, x, mask=None):
        batch, seq_len, d = x.shape
        Q = (x @ self.W_q).reshape(batch, seq_len, self.num_heads, self.head_dim).transpose(0, 2, 1, 3)
        K = (x @ self.W_k).reshape(batch, seq_len, self.num_heads, self.head_dim).transpose(0, 2, 1, 3)
        V = (x @ self.W_v).reshape(batch, seq_len, self.num_heads, self.head_dim).transpose(0, 2, 1, 3)

        scores = Q @ K.transpose(0, 1, 3, 2) / np.sqrt(self.head_dim)
        if mask is not None:
            scores = scores + mask
        weights = np.exp(scores - scores.max(axis=-1, keepdims=True))
        weights = weights / weights.sum(axis=-1, keepdims=True)
        attn_out = weights @ V

        attn_out = attn_out.transpose(0, 2, 1, 3).reshape(batch, seq_len, d)
        return attn_out @ self.W_out
```

این مجموعه عملیات است که توجه چند سر را در اختیار دارد. توجه. توجه. توجه. پایان دادن به این فرآیند: شکل شکل به شکل (بچ، seq_len، 768) تبدیل می شود (بچ، seq_len، 12, 64), دوباره تبدیل می شود (بچ، 12, seq_len، 64).

### مرحله 4: بلاک ترانسفورماتور

یک بلوک کامل ترانسفورم:LayerNorm٬带 بقای توجه چند سر٬LayerNorm٬带 بقای ارسال٬

```python
class LayerNorm:
    def __init__(self, dim, eps=1e-5):
        self.gamma = np.ones(dim)
        self.beta = np.zeros(dim)
        self.eps = eps

    def forward(self, x):
        mean = x.mean(axis=-1, keepdims=True)
        var = x.var(axis=-1, keepdims=True)
        return self.gamma * (x - mean) / np.sqrt(var + self.eps) + self.beta


class FeedForward:
    def __init__(self, embed_dim, ff_dim):
        self.W1 = np.random.randn(embed_dim, ff_dim) * 0.02
        self.b1 = np.zeros(ff_dim)
        self.W2 = np.random.randn(ff_dim, embed_dim) * 0.02
        self.b2 = np.zeros(embed_dim)

    def forward(self, x):
        h = x @ self.W1 + self.b1
        h = np.maximum(0, h)  # GELU approximation: ReLU for simplicity
        return h @ self.W2 + self.b2


class TransformerBlock:
    def __init__(self, embed_dim, num_heads, ff_dim):
        self.ln1 = LayerNorm(embed_dim)
        self.attn = MultiHeadAttention(embed_dim, num_heads)
        self.ln2 = LayerNorm(embed_dim)
        self.ffn = FeedForward(embed_dim, ff_dim)

    def forward(self, x, mask=None):
        x = x + self.attn.forward(self.ln1.forward(x), mask)
        x = x + self.ffn.forward(self.ln2.forward(x))
        return x
```

شبکه feedforward خواهد شد 768 维 ورودی  گسترش به 3,072 维(4x) ، یک غیر خطی را اعمال کنید، سپس به 768 维 برگردید. این الگوی گسترش-قصر را ایجاد کنید. اجازه دهید که مدل در هر موقعیت دارای یک نمایش داخلی وسیع تر باشد. GPT-2 استفاده می شود.

### 步骤 5: مدل GPT کامل

堆叠 12 个 بلاک ترانسفارمر٬ در پیش روی اضافه شدن لایه ایمبیدن، در پشت روی اضافه شدن پروژکتور خروجی٬

```python
class MiniGPT:
    def __init__(self, vocab_size=50257, embed_dim=768, num_heads=12,
                 num_layers=12, max_seq_len=1024, ff_dim=3072):
        self.embedding = Embedding(vocab_size, embed_dim, max_seq_len)
        self.blocks = [
            TransformerBlock(embed_dim, num_heads, ff_dim)
            for _ in range(num_layers)
        ]
        self.ln_f = LayerNorm(embed_dim)
        self.vocab_size = vocab_size
        self.embed_dim = embed_dim

    def forward(self, token_ids):
        seq_len = token_ids.shape[-1]
        mask = np.triu(np.full((seq_len, seq_len), -1e9), k=1)

        x = self.embedding.forward(token_ids)
        for block in self.blocks:
            x = block.forward(x, mask)
        x = self.ln_f.forward(x)

        logits = x @ self.embedding.token_embed.T
        return logits

    def count_parameters(self):
        total = 0
        total += self.embedding.token_embed.size
        total += self.embedding.pos_embed.size
        for block in self.blocks:
            total += block.attn.W_q.size + block.attn.W_k.size
            total += block.attn.W_v.size + block.attn.W_out.size
            total += block.ffn.W1.size + block.ffn.b1.size
            total += block.ffn.W2.size + block.ffn.b2.size
            total += block.ln1.gamma.size + block.ln1.beta.size
            total += block.ln2.gamma.size + block.ln2.beta.size
        total += self.ln_f.gamma.size + self.ln_f.beta.size
        return total
```

توجه به وزن:`logits = x @ self.embedding.token_embed.T`△ پروژکتور خروجی 复用 توکن ایمبیدن ماتریس (Token Embedding Matrix) △转置 (转置) △ This is not just a save省参数的技巧── It means model using the same Vector space to understand Token (Token) △ ایمبیدن ها) و预测 Token (Token) △ output (Token) △

### مرحله 6: حلقه آموزش

برای آموزش واقعی ۱۲۴M، شما نیاز به GPU و PyTorch دارید. این حلقه آموزشی در یک مکانیسم نمایش داده شده که می تواند با استفاده از نمپی ساده اجرا شود. ما از یک مدل کوچک استفاده می کنیم.

```python
def cross_entropy_loss(logits, targets):
    batch, seq_len, vocab_size = logits.shape
    logits_flat = logits.reshape(-1, vocab_size)
    targets_flat = targets.reshape(-1)

    max_logits = logits_flat.max(axis=-1, keepdims=True)
    log_softmax = logits_flat - max_logits - np.log(
        np.exp(logits_flat - max_logits).sum(axis=-1, keepdims=True)
    )

    loss = -log_softmax[np.arange(len(targets_flat)), targets_flat].mean()
    return loss


def train_mini_gpt(text, vocab_size=256, embed_dim=128, num_heads=4,
                   num_layers=4, seq_len=64, num_steps=200, lr=3e-4):
    tokens = np.array(list(text.encode("utf-8")[:2048]))
    model = MiniGPT(
        vocab_size=vocab_size, embed_dim=embed_dim, num_heads=num_heads,
        num_layers=num_layers, max_seq_len=seq_len, ff_dim=embed_dim * 4
    )

    print(f"Model parameters: {model.count_parameters():,}")
    print(f"Training tokens: {len(tokens):,}")
    print(f"Config: {num_layers} layers, {num_heads} heads, {embed_dim} dims")
    print()

    for step in range(num_steps):
        start_idx = np.random.randint(0, max(1, len(tokens) - seq_len - 1))
        batch_tokens = tokens[start_idx:start_idx + seq_len + 1]

        input_ids = batch_tokens[:-1].reshape(1, -1)
        target_ids = batch_tokens[1:].reshape(1, -1)

        logits = model.forward(input_ids)
        loss = cross_entropy_loss(logits, target_ids)

        if step % 20 == 0:
            print(f"Step {step:4d} | Loss: {loss:.4f}")

    return model
```

از دست دادن یک شروع به نزدیک شدن به ln(vocab_size)  نسبت به 256-Token باط سطحی لغت، به این ترتیب ln(256) = 5.55。随机模型会给每个 token 分配相等概率──随着训练推进, Loss 会下降,因为模型学会预测常见模式:如 t 后面的 th、句号后的空格,等等──

در تولید، شما از آدم آپتیماژر استفاده می کنید، همراه با جمع آوری درجه بندی٬ گرم شدن نرخ یادگیری و برش درجه بندی٬ لوله پیشرفت-مخطط-خسارت-بازدید همان چیزی است٬ فقط آپتیماژر 更复杂٬

### 步骤 7: تولید متن

نسل استفاده از آموزش خوب مدل یک بار پیش بینی یک نشان. هر بار پیش بینی از نمونه در توزیع输出 استفاده می شود.

```python
def generate(model, prompt_tokens, max_new_tokens=100, temperature=0.8):
    tokens = list(prompt_tokens)
    seq_len = model.embedding.pos_embed.shape[0]

    for _ in range(max_new_tokens):
        context = np.array(tokens[-seq_len:]).reshape(1, -1)
        logits = model.forward(context)
        next_logits = logits[0, -1, :]

        next_logits = next_logits / temperature
        probs = np.exp(next_logits - next_logits.max())
        probs = probs / probs.sum()

        next_token = np.random.choice(len(probs), p=probs)
        tokens.append(next_token)

    return tokens
```

دمای کنترل 随机性──温度 1.0 使用原始分布──温度 0.5 会让分布更尖(更确定模型更经常选择顶级选择)──温度 1.5 会让分布更平坦(更随机低概率代币 获得更大的机会)──温度 0.0 贪心解码(总是选择最高概率代币)──

`tokens[-seq_len:]`این پنجره ضروری است، زیرا مدل دارای حداکثر طول زمینه است ((GPT-2 为 1024) 👇. هنگامی که از آن عبور می کند، باید قدیمی ترین توکن را از دست بدهیم.

```figure
sampling-decoder
```

## استفاده کن
###  کامل آموزش و تولید دمو

```python
corpus = """The transformer architecture has revolutionized natural language processing.
Attention mechanisms allow the model to focus on relevant parts of the input.
Self-attention computes relationships between all pairs of positions in a sequence.
Multi-head attention splits the representation into multiple subspaces.
Each attention head can learn different types of relationships.
The feedforward network provides nonlinear transformations at each position.
Residual connections enable gradient flow through deep networks.
Layer normalization stabilizes training by normalizing activations.
Position embeddings give the model information about token ordering.
The causal mask ensures autoregressive generation during training.
Pre-training on large text corpora teaches the model general language understanding.
Fine-tuning adapts the pre-trained model to specific downstream tasks."""

model = train_mini_gpt(corpus, num_steps=200)

prompt = list("The transformer".encode("utf-8"))
output_tokens = generate(model, prompt, max_new_tokens=100, temperature=0.8)
generated_text = bytes(output_tokens).decode("utf-8", errors="replace")
print(f"\nGenerated: {generated_text}")
```

در قالب های کوچک و کوچک، تولید متن بیشتر می تواند فقط به نصف متصل باشد. از آموزش متن در برخی از بایت های سطح الگوی یاد گرفته می شود، اما نمی تواند مانند GPT-2 با استفاده از 40GB  آموزش داده و کامل 124M  ساختار پارامتر عمومی شود. تمرکز نمی شود مقدار خروجی. تمرکز این است که شما می توانید هر مرحله را ردیابی کنید: جستجوی امبدن، محاسبات توجه، تبدیل فید فارورده، پروژکتور ورود، نرم ترین و نمونه گیری.

## تحویلش بده
本课会产出 `outputs/prompt-gpt-architecture-analyzer.md` یک نمونه برای تجزیه و تحلیل هر مدل سبک GPT 架构选择的提示──把模型 کارت یا گزارش فنی 交给它,它会解解参数配置、注意设计和规模决策──

## تمرین
1. مدل را برای استفاده از 24 لایه و 16 سر تغییر دهید، نه 12/12.

2. 实现 GELU فعال کردن تابع$(\mathop{\mathrm{GELU}}(x) = x \cdot 0.5 \cdot (1 + \mathop{\mathrm{erf}}(x / \sqrt{2})))$,并替换 feedforward network 中的 ReLU──分别使用两种激活 训练500步,并比较最终损失──

3. 给生成函数 添加 KV cache──在第一次前传后,存储每层的 K 和 V Tensors,并在后续代币中复用它们──测量速度:分别在有缓存和没有缓存的情况下生成 200 代币,并比较墙钟时间──

4. 实现 top-k نمونه گیری (( فقط در نظر گرفتن احتمال بالا ترین k 个 token) و top-p نمونه گیری ((نمایش هسته ای:考虑累计概率超过 p 的最小 token 集合) ⋅ در دمای 0.8 下比较 top-k=50 با top-p=0.95 的输出质量──

5. 构建一个训练损失曲线图案设计者──训练模型1000步,并绘制损失与步骤──识别三个阶段:快速初始下降(学习常见字节)、较慢的中间阶段(学习字节模式) 以及平原(在小语料上过)──无论你训练的是128-dimen模型 还是GPT-4,这条曲线的形状都是一样的──

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Autoregressive | “它一次生成一个词” | 每个输出 Token 都基于所有之前的 Token——模型预测 P(token_n \| token_0, ..., token_{n-1}) |
| Causal mask | “它看不到未来” | 一个由 -infinity 值组成的 upper-triangular Matrix，用于在训练期间阻止 Attention 指向未来 position |
| Multi-head attention | “多种 Attention pattern” | 将 Q、K、V 拆成并行 heads（例如 GPT-2 中 12 个 head，每个 64 dims），让每个 head 学习不同的关系类型 |
| KV Cache | “用于提速的缓存” | 存储来自之前 Token 的已计算 Key 和 Value tensors，以避免 autoregressive generation 期间的冗余计算 |
| Prefill | “处理 prompt” | 第一个 inference 阶段，所有 prompt Token 并行处理——在 GPU FLOPS 上 compute-bound |
| Decode | “生成 Token” | 第二个 inference 阶段，Token 一次生成一个——在 GPU bandwidth 上 memory-bound |
| Weight tying | “共享 embeddings” | 对 input Token embeddings 和 output projection head 使用同一个 Matrix——在 GPT-2 中节省 38M 参数 |
| Residual connection | “Skip connection” | 将 input 直接加到 sublayer 的 output 上（x + sublayer(x)）——支持 deep networks 中的 Gradient flow |
| Layer normalization | “规范化 activations” | 沿 feature dimension 规范化到 mean 0 和 variance 1，并带有可学习的 scale 与 bias 参数 |
| Cross-entropy loss | “预测错得有多离谱” | $-\log(\text{分配给正确 next Token 的概率})$，在所有 position 上取平均——标准 LLM 训练目标 |

## 延伸阅读
- [Radford et al., 2019 -- "Language Models are Unsupervised Multitask Learners" (GPT-2)](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)-- 介绍 124M تا 1.5B 参数家族 GPT-2 کاغذ
- [Vaswani et al., 2017 -- "Attention Is All You Need"](https://arxiv.org/abs/1706.03762)--  پیشنهاد توجه نقطه محصول مقیاس پذیر و توجه چند سر
- [Llama 3 Technical Report](https://arxiv.org/abs/2407.21783)-- Meta  چگونه از GPU های 16K استفاده کنیم معماری GPT را  گسترش دهید تا 405B 参数
- [Pope et al., 2022 -- "Efficiently Scaling Transformer Inference"](https://arxiv.org/abs/2211.05102)-- قرار است پیش پر کردن در مقابل رمزگذاری با KV Cache تجزیه و تحلیل  شکل سازی کاغذ
