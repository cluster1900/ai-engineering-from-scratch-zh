# با استفاده از متن CNNs و RNNs

> کنولوشن ها 学习 n-grams. تکرار ها 负责记忆.

**Type:** Build
**Languages:** Python, TypeScript
**先修要求：**مرحله 3 · 11 (PyTorch 入门) ، مرحله 5 · 03 (شامل کردن کلمات) ، مرحله 4 · 02 (تغییر از ابتدا)
**Time:** ~75 分钟

## 问题

TF-IDF و Word2Vec  تولید شده است 平 ویکتور از لغت های فراموش شده. بر اساس آنها طبقه بندی ساخته شده است 无法区分 `dog bites man`و`man bites dog`✿ کلمه شروع شده تا زمان حمل سیگنال

قبل از اينکه ترانسفورماتورها بياد دو نوع معماري وجود داشت که اين فضايله رو پر ميکردند

**用于文本的 Convolutional nets（TextCNN）。**در ورودی کلمات در یک سری استفاده از پیچیدگی های یک بعدی. فیلتر با عرض 3 یک ردیاب تریگرام قابل یادگیری است.

**Recurrent nets（RNN、LSTM、GRU）。**یک بار پردازش یک توکن،维护携带信息向前传播的隐藏状态――序列、带记忆、支持灵活输入长度―― آنها در سال 2014 تا 2017 مدل سازی تسلسل را هدایت کردند، سپس توجه به آنها ظاهر شد――

این درس دو را تشکیل می دهد و سپس اشاره می کند که توجه را به نقطه شکست های موجود افزایش می دهد.

## 概念

**TextCNN**(کیم، 2014) ・ توکن ها به کار گرفته شده است`k`در حال حاضر در حال انجام`k`-گرام ها شامل شده 上滑动 filter,生成 ویژگی نقشه. برای این نقشه انجام جهانی حداکثر جمع آوری 会选出最强的激活──把多个过器宽度的最大组装 输出拼接起来──送进分类器头──

چرا موثر است؟ یک فیلتر یک n-gram قابل یادگیری است. مکسیم-پولینگ موقعیت تغییر نمی کند، بنابراین "خوب نیست" در نظرات در ابتدا یا وسط هر یک از شما با یک ویژگی تماس می گیرد. سه عرض فیلتر، هر 100 فیلتر به شما 300 دستگاه تشخیص دهنده n-gram می دهد.

**RNN。**در هر مرحله زماني`t`، حالت پنهان`h_t = f(W * x_t + U * h_{t-1} + b)`                                                                                                                                                                                                                                                              `W``U``b`✿ زمان`T`حالت پنهان است کل پیشگویی.`h_1 ... h_T`上做 جمع بندی ((زیادترین ≈ متوسط یا آخر)

RNN های ساده از گرادینتهای ناپدید شدن رنج می برند.**LSTM**增加 دروازه ها برای تصمیم گیری فراموش کردن چه چیزی ذخیره کردن چه چیزی درآوردن چه چیزی، به طوری که به طور مستحکم در طول سلسله ی طولانی گرادیانت.**GRU**به طور ساده LSTM را به دو دروازه ساده کنید؛ پارامتر کمتر و به صورت نزدیک است.

**Bidirectional RNNs**یک RNN 正向运行, دیگری反向运行, سپس拼音 پنهان حالتها── هر نماد از نشان دهنده都能看到左右两侧文本──对标签任务 至关重要──


```figure
rnn-unroll
```

## ساختش

### 步骤 1: متن در PyTorch 中

```python
import torch
import torch.nn as nn
import torch.nn.functional as F


class TextCNN(nn.Module):
    def __init__(self, vocab_size, embed_dim, n_classes, filter_widths=(2, 3, 4), n_filters=64, dropout=0.3):
        super().__init__()
        self.embed = nn.Embedding(vocab_size, embed_dim, padding_idx=0)
        self.convs = nn.ModuleList([
            nn.Conv1d(embed_dim, n_filters, kernel_size=k)
            for k in filter_widths
        ])
        self.dropout = nn.Dropout(dropout)
        self.fc = nn.Linear(n_filters * len(filter_widths), n_classes)

    def forward(self, token_ids):
        x = self.embed(token_ids).transpose(1, 2)
        pooled = []
        for conv in self.convs:
            c = F.relu(conv(x))
            p = F.max_pool1d(c, c.size(2)).squeeze(2)
            pooled.append(p)
        h = torch.cat(pooled, dim=1)
        return self.fc(self.dropout(h))
```

`transpose(1, 2)`.`[batch, seq_len, embed_dim]`变形为 `[batch, embed_dim, seq_len]`، چون`nn.Conv1d`می شود محور وسط را به عنوان کانال قرار داد.

### 步骤 2: طبقه بندی کننده LSTM

```python
class LSTMClassifier(nn.Module):
    def __init__(self, vocab_size, embed_dim, hidden_dim, n_classes, bidirectional=True, dropout=0.3):
        super().__init__()
        self.embed = nn.Embedding(vocab_size, embed_dim, padding_idx=0)
        self.lstm = nn.LSTM(embed_dim, hidden_dim, batch_first=True, bidirectional=bidirectional)
        factor = 2 if bidirectional else 1
        self.dropout = nn.Dropout(dropout)
        self.fc = nn.Linear(hidden_dim * factor, n_classes)

    def forward(self, token_ids):
        x = self.embed(token_ids)
        out, _ = self.lstm(x)
        pooled = out.max(dim=1).values
        return self.fc(self.dropout(pooled))
```

در ترتیب، به جای آخرین حالت، به جای مجموعه ی حداکثر، به جای مجموعه ی آخرین حالت، به عنوان طبقه بندی، به طور معمول به عنوان آخرین حالت پنهان بهتر است، زیرا اطلاعات در آخر طولانی ترسلسل معمولاً به حالت آخر هدایت می شوند.

### 步骤 3: انحلال انحلال 演示(直觉)

没有 gating 的 ساده RNN 无法学习长距离依赖性──考虑一个玩具任务:预测 token `A`آیا تا حالا در هر مکان در این سری ظاهر شده است؟`A`در موقعیت 1، و طول سری 100 توکن است، پس گرادین خسارت باید از طریق وزن مکرر 99 بار ضرب شود تا برگردد. اگر وزن کمتر از 1 باشد، گرادینت ناپدید می شود. اگر بزرگتر از 1 باشد، انفجار می کند.

```python
def vanishing_gradient_sim(seq_len, recurrent_weight=0.9):
    import math
    return math.pow(recurrent_weight, seq_len)


# At weight=0.9 over 100 steps:
#   0.9 ^ 100 ≈ 2.7e-5
# The gradient from step 100 to step 1 is effectively zero.
```

از طریق LSTMs**cell state**修正 این مشکل: آن را با استفاده از تنها تعامل اضافی از طریق شبکه می گذرد. ]]> دروازه فراموش می شود به شیوه ی ضرب و ضرب آن را کوچک می کند، اما ترازها هنوز هم می توانند در امتداد "راه بزرگ" حرکت کنند.]]> GRU با استفاده از کمتر از پارامترها برای انجام چنین کاری.

### مرحله 4: چرا هنوز هم کافی نیست

حتی اگر LSTM ها وجود داشته باشند، سه مشکل هنوز وجود دارد.

1. **Sequential bottleneck。**در طول 1000 مرحله آموزش RNN نیاز به 1000 مرحله پیش / عقب دارد.
2. **Encoder-decoder setups 中的固定大小 context vector。**کدگر فقط می تواند حالت پنهان نهایی کدگر را ببیند، اما آن را تمام واردات فشرده می کند.
3. **Distant-dependency accuracy ceiling。**LSTM ها از RNN های ساده بهتر هستند، اما هنوز هم دشوار است که از 200 مرحله به بعد اطلاعات خاصی را منتشر کنند.

توجه کنید، این سه مشکل را حل کرده اید.

## استفاده کن

پایتورچ`nn.LSTM``nn.GRU`و`nn.Conv1d`آماده تولید شده است.

چشمان آغوش دادن  ارائه ورودی های پیش از آموزش، شما می توانید آنها را به عنوان لایه ورودی قرار دهید:

```python
from transformers import AutoModel

encoder = AutoModel.from_pretrained("bert-base-uncased")
for param in encoder.parameters():
    param.requires_grad = False


class BertCNN(nn.Module):
    def __init__(self, n_classes, filter_widths=(2, 3, 4), n_filters=64):
        super().__init__()
        self.encoder = encoder
        self.convs = nn.ModuleList([nn.Conv1d(768, n_filters, kernel_size=k) for k in filter_widths])
        self.fc = nn.Linear(n_filters * len(filter_widths), n_classes)

    def forward(self, input_ids, attention_mask):
        with torch.no_grad():
            out = self.encoder(input_ids=input_ids, attention_mask=attention_mask).last_hidden_state
        x = out.transpose(1, 2)
        pooled = [F.max_pool1d(F.relu(conv(x)), kernel_size=conv(x).size(2)).squeeze(2) for conv in self.convs]
        return self.fc(torch.cat(pooled, dim=1))
```

适用约束 چک لیست

- **Edge / on-device inference。**带 GloVe嵌入式的 TextCNN 比变压器 小 10-100x──如果你的部署目标是手机,这就是该使用的堆──
- **Streaming / online classification。**RNN یک بار پردازش یک توکن;ترانسفارمرها نیاز به یک فرآیند کامل دارند.
- **用于 baselines 的 tiny models。**در ماموریت جدید سریع تر می گذرد. در CPU بالا 5 دقیقه تمرین یک متن CNN.
- **有限数据下的 Sequence labeling。**BiLSTM-CRF ((درسی 06) برای 1k-10k 标注句子的NER، هنوز هم معماری درجه تولید است.

همه چيز ديگه رو به ترانسفورمور ميديم

## تحویلش بده

保存为 `outputs/prompt-text-encoder-picker.md`:

```markdown
---
name: text-encoder-picker
description: Pick a text encoder architecture for a given constraint set.
phase: 5
lesson: 08
---

Given constraints (task, data volume, latency budget, deploy target, compute budget), output:

1. Encoder architecture: TextCNN, BiLSTM, BiLSTM-CRF, transformer fine-tune, or "use a pretrained transformer as a frozen encoder + small head".
2. Embedding input: random init, GloVe / fastText frozen, or contextualized transformer embeddings.
3. Training recipe in 5 lines: optimizer, learning rate, batch size, epochs, regularization.
4. One monitoring signal. For RNN/CNN models: attention mechanism absence means they miss long-range deps; check per-length accuracy. For transformers: fine-tuning collapse if LR too high; check train loss.

Refuse to recommend fine-tuning a transformer when data is under ~500 labeled examples without showing that a TextCNN / BiLSTM baseline has plateaued. Flag edge deployment as needing architecture-before-everything.
```

## تمرین

1. **Easy。**در یک مجموعه داده های بازی 3 کلاس 上 тренинг TextCNN(((خود ساخت داده)
2. **Medium。**برای LSTM طبقه بندی کننده 实现 حداکثر جمع بندی 平均 جمع بندی و آخرین دولت جمع بندی ⋅在一个小数据集上比较;记录哪种聚合 获胜,并假设原因――
3. **Hard。**构建 BiLSTM-CRF NER tagger(结合课 06 和本课) ――在 CoNLL-2003 上训练――与课 06 CRF-单独基线以及BERT-细调比较――报告训练时间、记忆 和 F1――

## 关键术语
| Term | 人们的说法 | 实际含义 |
|------|-----------------|-----------------------|
| TextCNN | 用于文本的 CNN | 在 word embeddings 上堆叠 1D convolutions，并使用 global max-pool。Kim (2014)。 |
| RNN | Recurrent net | 在每个 time step 更新 hidden state：`h_t = f(W x_t + U h_{t-1})`。 |
| LSTM | Gated RNN | 增加 input / forget / output gates + 一个 cell state。能在长序列中稳定训练。 |
| GRU | 更简单的 LSTM | 两个 gates 而不是三个。准确率相近，参数更少。 |
| Bidirectional | 两个方向 | Forward + backward RNN 拼接。每个 token 都能看到其 context 的两侧。 |
| Vanishing gradient | 训练信号消失 | Plain RNNs 中反复乘以 <1 的 weights，会让早期 step 的 gradients 实际上变为零。 |

## 延伸阅读
- [Kim, Y. (2014). Convolutional Neural Networks for Sentence Classification](https://arxiv.org/abs/1408.5882) متنCNN 论文──八页──可读──
- [Hochreiter, S. and Schmidhuber, J. (1997). Long Short-Term Memory](https://www.bioinf.jku.at/publications/older/2604.pdf) LSTM 论文──出乎意料地清晰──
- [Olah, C. (2015). Understanding LSTM Networks](https://colah.github.io/posts/2015-08-Understanding-LSTMs/)  اجازه دهید LSTM ها برای همه آسان تر باشند
