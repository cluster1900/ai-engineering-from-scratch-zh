# تسلسل به تسلسل 模型

> دو RNN 假装自己是翻译器──它们碰撞上瓶,正是注意的存在原因──

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 5 · 08 (CNNs + RNNs for Text), Phase 3 · 11 (PyTorch Intro)
**Time:** ~75 minutes

## 问题
طبقه بندی خواهد شد تغییر طول ترتیب 映射到单个标签―― ترجمه خواهد شد تغییر طول ترتیب 映射到另一个变长序――输入和输出位于不同词汇中,可能是不同语言,并且不保证长度一致――

seq2seq 架构(Sutskever, Vinyals, Le, 2014) با یک دستور ساده طراحی شده است  حل این مشکل کنید。 دو RNN。 یک خواندن عبارت منبع، و ایجاد یک محدوده بزرگ ثابت وکتور。 دیگری خواندن این وکتور،并逐 Token 生成 هدف جمله。就是你在课08 写的同一套代码,只是以不同方式粘在一起。

این ارزش یادگیری را به دو دلیل دارد. اول، گوشه بطری وکتور زمینه ای شکست بخشترین ارزش آموزشی در NLP است. این توضیح می دهد توجه و ترانسفارمر ها خوب هستند. دوم، دستور آموزش ((استاد مجبور کردن، نمونه گیری برنامه ریزی شده، جستجوی شعاع در زمان نتیجه گیری) هنوز هم برای هر سیستم مدرن تولید در LLM قابل استفاده است.

## 概念
**Encoder.**读取 منبع جمله RNN.**context Vector** برای کل واردات، جز منبع، هیچ چیز از دست نمی رود

**Decoder.**另一个用语文 矢量初始化 RNN──在每一步,它以前一次生成的代号作为输入,并产生目标词汇 上的分布──通过样本或 argmax 选择下一个代号──再把它回去──重复,直到产生`<EOS>`نماد یا حداکثر طول آن را به دست آورد.

**Training:**در هر مرحله ی دیکودر  محاسبه ی از دست دادن آنترپی در میان،并沿 تسلسل 求和──通过 دو شبکه 做标准 backprop در طول زمان──

**Teacher forcing.**در طول تمرین، دیکوتر در مرحله`t`                  `t-1`از *ground-truth* Token، به جای decoder خود خود را پیش بینی کنید. این می تواند آموزش ثابت کند. بدون آن، اولیه اشتباهات، مدل همیشه نمی تواند آموزش یابد.**exposure bias**

**The bottleneck.**هر چیزی که در مورد منبع یاد گرفته شده است باید به یک زمینه خارج شود.

توجه کنید (درسی 10) از طریق اجازه دادن به کدگر (decoder) * هر کدگر را در حالت پنهان ببینید، نه فقط آخرین، برای اصلاح این مشکل.


```figure
lstm-gates
```

## ساختش
### 步骤 1: یک کدگر

```python
import torch
import torch.nn as nn


class Encoder(nn.Module):
    def __init__(self, src_vocab_size, embed_dim, hidden_dim):
        super().__init__()
        self.embed = nn.Embedding(src_vocab_size, embed_dim, padding_idx=0)
        self.gru = nn.GRU(embed_dim, hidden_dim, batch_first=True)

    def forward(self, src):
        e = self.embed(src)
        outputs, hidden = self.gru(e)
        return outputs, hidden
```

`outputs`شکلش هم هست`[batch, seq_len, hidden_dim]` هر واردات مکاني يک حالت پنهان`hidden`شکلش هم هست`[1, batch, hidden_dim]` آخرین مرحله. آموزش 08 می گوید:  به نسبت به خروجی ها، جمع بندی را انجام دهید تا طبقه بندی شود.  اینجا ما آخرین حالت پنهان را به عنوان یک وکتور زمینه ای حفظ می کنیم.

### 步骤 2: یک دیکوتر

```python
class Decoder(nn.Module):
    def __init__(self, tgt_vocab_size, embed_dim, hidden_dim):
        super().__init__()
        self.embed = nn.Embedding(tgt_vocab_size, embed_dim, padding_idx=0)
        self.gru = nn.GRU(embed_dim, hidden_dim, batch_first=True)
        self.fc = nn.Linear(hidden_dim, tgt_vocab_size)

    def forward(self, token, hidden):
        e = self.embed(token)
        out, hidden = self.gru(e, hidden)
        logits = self.fc(out)
        return logits, hidden
```

Decoder هر بار调用一步──输入: یک دسته از Token 和当前 پنهان حالت──输出: 下一个 Token 的词汇库存记录,以及更新后的隐藏状态──

### 步骤 3: حلقه آموزش با آموزش معلم

```python
def train_batch(encoder, decoder, src, tgt, bos_id, optimizer, teacher_forcing_ratio=0.9):
    optimizer.zero_grad()
    _, hidden = encoder(src)
    batch_size, tgt_len = tgt.shape
    input_token = torch.full((batch_size, 1), bos_id, dtype=torch.long)
    loss = 0.0
    loss_fn = nn.CrossEntropyLoss(ignore_index=0)

    for t in range(tgt_len):
        logits, hidden = decoder(input_token, hidden)
        step_loss = loss_fn(logits.squeeze(1), tgt[:, t])
        loss += step_loss
        use_teacher = torch.rand(1).item() < teacher_forcing_ratio
        if use_teacher:
            input_token = tgt[:, t].unsqueeze(1)
        else:
            input_token = logits.argmax(dim=-1)

    loss.backward()
    optimizer.step()
    return loss.item() / tgt_len
```

دو تا از اون دو تا که ارزش اسمشون رو داره`ignore_index=0`‫من از دست دادن توکن ها عبور می کنم`teacher_forcing_ratio`در هر مرحله از استفاده از Token واقعی به جای مدل پیش بینی احتمال دارد. از 1.0 (تمام معلم را مجبور می کند) شروع کنید و در طول فرآیند آموزش آن را به حدود 0.5 (حدود 0.5) افزایش دهید تا شکاف تعرض-تباه را کاهش دهید.

### 步骤 4: حلقه نتیجه گیری (طمع)

```python
@torch.no_grad()
def greedy_decode(encoder, decoder, src, bos_id, eos_id, max_len=50):
    _, hidden = encoder(src)
    batch_size = src.shape[0]
    input_token = torch.full((batch_size, 1), bos_id, dtype=torch.long)
    output_ids = []
    for _ in range(max_len):
        logits, hidden = decoder(input_token, hidden)
        next_token = logits.argmax(dim=-1)
        output_ids.append(next_token)
        input_token = next_token
        if (next_token == eos_id).all():
            break
    return torch.cat(output_ids, dim=1)
```

رمزنگاری طمع در هر مرحله انتخاب احتمال بالاترین توکن... آن را ممکن است به انحراف: هنگامی که شما یک توکن را انجام داده اید، نمی توانید آن را بکشید.**Beam search**...موقع بالا رو نگه مي دارم`k`个部分序列,最后选择得分最高的完整序列──梁宽 3-5 是标准设置──

### 步骤 5: گلو بطری، نشان داده شده

در کار کپی بازی 上训练模型: منبع `[a, b, c, d, e]`، هدف`[a, b, c, d, e]`  افزایش طول دنباله  دقت مشاهده

```
seq_len=5   copy accuracy: 98%
seq_len=10  copy accuracy: 91%
seq_len=20  copy accuracy: 62%
seq_len=40  copy accuracy: 23%
```

单个GRU پنهان حالت 无法无损记住 40-Token 输入―― اطلاعات موجود در هر مرحله کدگذاری است، اما کدگذاری تنها آخرین حالت را می بیند―― توجه 直接修复这一点――

## استفاده کن
پیترش 提供 `nn.Transformer`و بر اساس`nn.LSTM`✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿`transformers`کتابخانه  ارائه کامل کدگذاری-دکودر مدل های ((BART、T5、mBART、NLLB) ، آنها در میلیارد ها توکن بالا آموزش و پرورش شده است.

```python
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM

tok = AutoTokenizer.from_pretrained("facebook/bart-base")
model = AutoModelForSeq2SeqLM.from_pretrained("facebook/bart-base")

src = tok("Translate this to French: Hello, how are you?", return_tensors="pt")
out = model.generate(**src, max_new_tokens=50, num_beams=4)
print(tok.decode(out[0], skip_special_tokens=True))
```

کدرهای مدرن با استفاده از ترانسفورماتورها جایگزین RNN شده اند.

### چه وقت هنوزم انتخاب می کنم که به اساس RNN دنباله دار باشه

برای پروژه های جدید، تقریباً هرگز نباید چنین کاری شود. استثنای خاص:

- ترجمه پخش، نیاز به یک بار مصرف یک توکن وارد کردن
- تولید متن در دستگاه، هزینه حافظه ترانسفورماتور بیش از حد بالا است
- آموزش... درک گلو شکنی کدگذاری و کدگذاری، درک تبدیل کننده ها چیست؟

### تعصب در معرض قرار گرفتن  و روش های کاهش آن

- **Scheduled sampling.**در طول تمرین، نسبت مجبور کردن معلم، 让模型学会从自己的错中恢复
- **Minimum risk training.**استفاده از نمره BLEU درجه بندي و نه نمره کراس انترپی درجه بندي
- **Reinforcement Learning fine-tuning.**استفاده از متریک  پاداش ژنراتور دنباله ⋅用于现代 LLM RLHF⋅

این سه تا هنوز هم برای تولید مبتنی بر ترانسفورم استفاده می شود.

## تحویلش بده
保存为 `outputs/prompt-seq2seq-design.md`:

```markdown
---
name: seq2seq-design
description: 为给定任务设计 sequence-to-sequence pipeline。
phase: 5
lesson: 09
---

给定任务（translation、summarization、paraphrase、question rewrite），输出：

1. 架构。默认使用 pretrained transformer encoder-decoder（BART、T5、mBART、NLLB）。RNN-based seq2seq 只适用于特定约束。
2. Starting checkpoint。命名它（`facebook/bart-base`、`google/flan-t5-base`、`facebook/nllb-200-distilled-600M`）。让 checkpoint 匹配任务和语言覆盖范围。
3. Decoding strategy。Greedy 用于 deterministic output，beam search（width 4-5）用于质量，带 temperature 的 sampling 用于多样性。用一句话说明理由。
4. 发布前要验证的一个 failure mode。Exposure bias 会表现为较长输出上的 generation drift；抽样 20 个位于 90th-percentile length 的输出并目检。

对于少于一百万 parallel examples 的情况，拒绝推荐从头训练 seq2seq。将任何面向用户内容却使用 greedy decoding 的 pipeline 标记为 fragile（greedy 会重复并陷入循环）。
```

## تمرین
1. **Easy.**实现 بازی کپی کردن وظیفه──在 هدف等于 منبع ورودی-خروج زوج 上训练 GRU seq2seq──测量长度 5、10、20 的精度──复现瓶──
2. **Medium.**添加束宽 3 的束搜索解码──在小型平行体上对比贪心测量 BLEU──记录束搜索 胜出的地方(通常是最后几个代币) 以及它没有差异的地方──
3. **Hard.**در 10K-دوتا پارافرز مجموعه داده ها بالا-نظم دقیق `facebook/bart-base`◊ مقایسه محصول شعاع 4 مدل با مدل پایه در ورودی های نگه داشته بالا از خروجی.

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Encoder | Input RNN | 读取 source。产生 per-step hidden states 和最终 context Vector。 |
| Decoder | Output RNN | 从 context Vector 初始化。一次生成一个 target Token。 |
| Context vector | 摘要 | 最终 encoder hidden state。固定大小。Attention 要解决的 bottleneck。 |
| Teacher forcing | 使用真实 Token | 训练时喂入 ground-truth previous Token。稳定学习。 |
| Exposure bias | Train/test gap | 在真实 Token 上训练的模型，从未练习过从自身错误中恢复。 |
| Beam search | 更好的 decoding | 每一步保留 top-k partial sequences，而不是 greedy 地直接承诺。 |

## 延伸阅读
- [Sutskever, Vinyals, Le (2014). Sequence to Sequence Learning with Neural Networks](https://arxiv.org/abs/1409.3215) 原始 seq2seq کاغذ 四页
- [Cho et al. (2014). Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation](https://arxiv.org/abs/1406.1078) 引入 GRU و فریمینگ کد- decoder
- [Bahdanau, Cho, Bengio (2014). Neural Machine Translation by Jointly Learning to Align and Translate](https://arxiv.org/abs/1409.0473) کاغذ توجه٬ خواندن完本课后立刻阅读٬
- [PyTorch NLP from Scratch tutorial](https://pytorch.org/tutorials/intermediate/seq2seq_translation_tutorial.html) 可构建的 seq2seq + توجه 代码。
