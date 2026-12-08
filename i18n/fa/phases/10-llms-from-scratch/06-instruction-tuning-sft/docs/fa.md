# تنظیم دستورالعمل (SFT)

> مدل پایه 会预测下一个代币――仅此而已―― آن را دنبال نمی کند دستورالعمل、 پاسخ به سوال، و همچنین از درخواست های مضر رد نمی کند――SFT یک برج میان یک تاکن 预测器 و دستیار مفید است―― هر مدل ای که قبلا با او صحبت کرده اید - کلاود٬ GPT٬ Llama Chat - 都经历过这个步骤――

**类型：**ساخت
**语言：**پیتون (با numpy)
**前置要求：**مرحله 10، درس 04 (پیش از آموزش یک GPT کوچک)
**时间：**~ 90 دقیقه

## هدف یادگیری

- 实现 زیر نظارت تنظیم دقیق (SFT) ،将基语言模型 转换为遵循指令的助手
- استفاده حاوی سیستم、 کاربر و دستیار 角色的聊天模板 格式化训练数据,并对非助手 屏蔽令牌 Loss
- توضیح اینکه چرا SFT ضروری است: مدل های پایه می توانند متن را ادامه دهند، نه پاسخ به سوالات
- 通过 در حفظ دستورالعمل مجموعه بالا مقایسه مدل پایه با مدل دقیق تنظیم شده 回复, ارزیابی SFT 质量

## 问题

شما در درس 04 یک مدل را آموزش داده اید. به یک سریال مشخص می شود که می تواند یک توکن بعدی را پیش بینی کند. به آن وارد می شود. به عنوان یک معماری ترانسفورماتور، ممکن است به طور مداوم به آن وارد شود. به عنوان یک پیش بینی کننده توکن بعدی، این بسیار قوی است.

现在试试这个:向它输入 "پایرانی پایتخت چیست؟" مدل پایه جواب نمی دهد "پاریس". این مدل ادامه خواهد داد. این مدل ممکن است "پایرانی پایتخت آلمان چیست؟" تولید کند. زیرا از "شبیه ی مسائل در لیست" در این مقاله به این مدل رسیده است. یا ممکن است "این سوال است که بسیاری از مردم از آن سوال می کنند". این یک ادامه منطقی است.

این تفاوت بین GPT-3 (نموذج پایه) و ChatGPT (نموذج آموزش، پاسخ) است.

استنفورد آلباکا  ثابت می کند شما به میلیون ها نمونه نیاز ندارید. در ماه مارس سال 2023، آنها فقط با استفاده از GPT-3.5 تولید شده 52,000 دستورالعمل پاسخ به Llama 7B را انجام دادند. هزینه کل: 600 دلار. نتیجه یک قادر به دنبال دستورالعمل است. پاسخ دادن به سوال و انجام گفتگو چتbot.

در مرحله اولیه SFT فقط از 27000 نمونه با کیفیت بالا استفاده شد.

## 概念

### SFT 实际做了什么

نظارت شده تنظیم دقیق ادامه می دهد چرخه تمرینات مشابه در دوره پیش از آموزش - عبور جلو, از دست دادن محاسبه, عبور عقب, وزنهای تازه - اما از نوع دیگری از داده ها استفاده می شود.

```json
{
  "system": "You are a helpful assistant.",
  "user": "What is the capital of France?",
  "assistant": "The capital of France is Paris."
}
```

مدل 已经知道 پاریس پایتخت فرانسه است. در ویکی پدیا٬ آموزش و آموزش در وب سایت ها٬ این نکته را آموخته است. SFT نمی آموزد مدل جدید واقعیت ها٬ این مدل یک نوع جدید رفتار را یاد می دهد.

می توان به این شکل فهمید.

### شکل داده ها

در صنعت سه فرمت اصلی وجود دارد. هر فرمت یک اطلاعات مشابه را کدگذاری می کند.

**Alpaca Format**(ستانفورد، مارس 2023):

```json
{
  "instruction": "Summarize the following article in 3 sentences.",
  "input": "The European Central Bank raised interest rates...",
  "output": "The ECB increased rates by 25 basis points..."
}
```

简单且广泛使用──`input`字段是可选的-- 许多指令不需要额外上下文──斯坦福 发布了52,000 نمونه از این قالب، توسط GPT-3.5 以 600 美元成本生成──

**ShareGPT Format**(جامعه، 2023):

```json
{
  "conversations": [
    {"from": "system", "value": "You are a helpful assistant."},
    {"from": "human", "value": "What causes tides?"},
    {"from": "gpt", "value": "Tides are caused by the gravitational pull of the Moon..."},
    {"from": "human", "value": "How often do they occur?"},
    {"from": "gpt", "value": "Most coastal areas experience two high tides and two low tides per day..."}
  ]
}
```

支持多轮对话―― مطابق با عادت، "از" 字段 استفاده از "انسانی" 和 "gpt"،不管实际模型是什么――Vicuna استفاده از کاربران مشترک از متن ChatGPT در میان گرفتن 70,000 条 ShareGPT 对话进行训练――

**ChatML Format**(OpenAI، مورد استفاده بسیاری از مدل های منبع باز است):

```
<|im_start|>system
You are a helpful assistant.<|im_end|>
<|im_start|>user
What is the capital of France?<|im_end|>
<|im_start|>assistant
The capital of France is Paris.<|im_end|>
```

استفاده از نماد خاص`<|im_start|>``<|im_end|>`)来分隔角色──这些Token 会在细调期间 添加到Tokenizer的词汇中──Qwen、Yi 和许多其他模型使用ChatML──

سه نوع شکل همگی یک چیز را تحقق می دهند: آنها به مدل می گویند این دستورالعمل است، این پاسخ است، یاد بگیرید این مدل

### چرا اين کار ميکنه؟

مدل  از قبل از آموزش زبان ها را در سکتور آموزش دیده است. این مدل صدها میلیارد سوال و جواب را دیده است.

SFT 会集中这种潜在能力――模型 不再需要从上下文中判断自己应该回答问题还是继续档案,SFT 会显然在对话模式上训练它――经过几千个示例之后,模型会学到:当你看到助理角色标记时,产生有帮助的回复――

این است که چرا 27000 نمونه کافی است. شما در آموزش مدل انگلیسی نیستید. شما در آموزش آن در مورد واقعیت های جهان نیستید. شما در آموزش آن یک رفتار ساده: پاسخ دستور. دانش قبلا وجود دارد.

### از دست دادن پنهان

این مهم ترین جزئیات فنی در SFT است، و اکثر آموزش ها از آن عبور می کنند.

در طول دوره پیش از آموزش، شما در مورد هر توکن  محاسبه خسارت خواهید بود. در طول دوره SFT، شما فقط در مورد* پاسخ* توکن  محاسبه خسارت خواهید بود.

چرا؟ چون نمی خواهی مدل 学会*生成* دستورالعمل。 می خواهی آن را学会*响应* دستور。 اگر به آموزش توجه کنی توکن 计算 Loss، تو就是 در آموزش مدل 预测 " پایتخت فرانسه چیست؟" انگار این تنها یک سوال کننده است。 این می تواند ضایع شود نشان دهنده درجه ای،并可能让 مدل برای نقش خود ایجاد شود。

در عمل، شما یک ماسک از دست دادن ایجاد خواهید کرد: پاسخ نشان برای 1، دستورالعمل نشان برای 0٬ در میانگین، هر نشان از دست دادن نشان برای این ماسک استفاده خواهد شد.

```
Tokens:    [SYS] You are helpful [USER] What is the capital? [ASST] Paris is the capital [EOS]
Loss mask:   0    0    0     0      0     0   0  0     0       1     1    1   1     1      1
```

فقط`[ASST]`后的Token 会贡献 Loss──model 在前进传递期间会看到完整对话(它需要指示 才能产生正确反应),但只根据它的预测反应的效果来更新重量──

### 训练 فرایمرات

استفاده از SFT از پارامترهای هیپرامیتر با پیش از آموزش کاملا متفاوت است.

| Parameter | Pre-Training (Llama 2 7B) | SFT (Llama 2 Chat) |
|-----------|---------------------------|---------------------|
| Learning rate | 3e-4 (peak) | 2e-5 |
| Epochs | 1（单次遍历数据） | 2 |
| Batch size | 4M tokens | 64 examples |
| Warmup steps | 2,000 | 0-100 |
| Weight decay | 0.1 | 0.0-0.1 |
| Data size | 2T tokens | 27,000 examples |

نرخ یادگیری SFT 低15倍──这一点非常关键──在细调期间过高的学习率 会破坏预训知识──模型 会忘记它学到的内容,并超适到小型细调数据集 上──这是灾难性的忘记──

两个时代意味着模型会看到每个训练示例两次――在小数据集上超过3时代会导致记忆化--模型 开始逐字复现训练示例,而不是泛化――

### فراموشی فاجعه بار

تنظیم دقیق ممکن است توانایی عمومی را خراب کند. در آموزش داده های بعد از دستورالعمل، مدل ممکن است توانایی نوشتن کد، انجام ریاضیات یا تولید متن خلاق را از دست بدهد.

سه روش راحت:

1. **低 learning rate。**1e-5 تا 5e-5... ...حديثات کوچکتر به معنی تخریب کمتر از ویژگی های پیش از آموزش می باشد

2. **短训练。**1-3 دوره¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

3. **混入 pre-training 数据。**Llama 2 Chat 将一小部分(2-5%) اصلی پیش از آموزش 数据混入 SFT مجموعه داده ها。 بنابراین می توان در یادگیری جدید دستورالعمل های پیروی 行为时,提醒 مدل 保持通用能力。

### اعداد واقعی

در 10،000 زوج آموزش با کیفیت بالا، یک مدل 7B را تنظیم کنید، با استفاده از یک گپوی NVIDIA A100 80GB تقریباً 1 ساعت نیاز دارد.

- 10،000 نمونه x 平均 512 توکن = 5.12M توکن
- 2 دوره =  مجموع 10،24 میلیون توکن
- A100 برای 7B مدل تنظیم دقیق: ~ 3000 توکن / ثانیه
- 10.24M / 3,000 = ~ 3,400 ثانیه = ~ 57 دقیقه

برای GPT کوچک ما (۴ لایه، 128 دیم) ، تمرین تقریباً لحظه ای است.

```mermaid
graph TD
    subgraph SFT["Supervised Fine-Tuning Pipeline"]
        direction TB
        D["Instruction Dataset\n(10K-100K examples)"] --> F["Format into\n(instruction, response) pairs"]
        F --> T["Tokenize with\nchat template"]
        T --> M["Create loss mask\n(1 for response, 0 for instruction)"]
        M --> FW["Forward pass\n(full sequence)"]
        FW --> L["Compute masked loss\n(response tokens only)"]
        L --> BW["Backward pass"]
        BW --> U["Update weights\n(lr=2e-5, 1-3 epochs)"]
    end

    subgraph Base["Base Model\n(pre-trained)"]
        B1["Knows language"]
        B2["Knows facts"]
        B3["No conversation pattern"]
    end

    subgraph Chat["Chat Model\n(after SFT)"]
        C1["Knows language"]
        C2["Knows facts"]
        C3["Follows instructions"]
    end

    Base --> SFT --> Chat

    style D fill:#1a1a2e,stroke:#e94560,color:#fff
    style L fill:#1a1a2e,stroke:#e94560,color:#fff
    style B3 fill:#1a1a2e,stroke:#e94560,color:#fff
    style C3 fill:#1a1a2e,stroke:#51cf66,color:#fff
```


```figure
loss-masking
```

## ساخت و ساز

### 步骤 1: مجموعه داده های دستورالعمل

创建 یک مجموعه داده های دستورالعمل مصنوعی. در محیط تولید، شرکت هایی مانند AI و Anthropic، به کار نویسندگان مصنوعی برای نوشتن این داده ها استخدام می کنند.

```python
import numpy as np

INSTRUCTION_DATA = [
    {
        "instruction": "What is the capital of France?",
        "response": "The capital of France is Paris."
    },
    {
        "instruction": "Explain gravity in one sentence.",
        "response": "Gravity is the force that attracts objects with mass toward each other."
    },
    {
        "instruction": "Write a haiku about the ocean.",
        "response": "Waves crash on the shore, salt and foam beneath the sun, endless blue expanse."
    },
    {
        "instruction": "What is 15 multiplied by 7?",
        "response": "15 multiplied by 7 is 105."
    },
    {
        "instruction": "Name three programming languages.",
        "response": "Three programming languages are Python, Rust, and TypeScript."
    },
    {
        "instruction": "Summarize photosynthesis.",
        "response": "Photosynthesis converts sunlight, water, and carbon dioxide into glucose and oxygen."
    },
    {
        "instruction": "What year did World War II end?",
        "response": "World War II ended in 1945."
    },
    {
        "instruction": "Define machine learning.",
        "response": "Machine learning is a field where algorithms learn patterns from data to make predictions."
    },
]
```

8 نمونه بسیار کمی بود. استانفورد آلباکا از 52,000 استفاده کرد. اما هر چه که 8 یا 52,000 داشته باشید، مکانیسم ها یکسان هستند: توکن سازی، ماسک، فقط برای پاسخ ها، محاسبه خسارت.

### 步骤 2: استفاده از قالب چت  انجام نماد

به عنوان یک نشان دهنده مشخصی برای نشان دادن یک نشان دهنده خاص تبدیل کنید. این نشانگرها به یک مدل دستورالعمل را در کجا می گویند.

```python
SPECIAL_TOKENS = {
    "INST_START": 253,
    "INST_END": 254,
    "RESP_START": 255,
}


def tokenize_instruction_pair(instruction, response, vocab_size=256):
    inst_tokens = list(instruction.encode("utf-8"))
    resp_tokens = list(response.encode("utf-8"))

    inst_tokens = [min(t, vocab_size - 4) for t in inst_tokens]
    resp_tokens = [min(t, vocab_size - 4) for t in resp_tokens]

    tokens = (
        [SPECIAL_TOKENS["INST_START"]]
        + inst_tokens
        + [SPECIAL_TOKENS["INST_END"]]
        + [SPECIAL_TOKENS["RESP_START"]]
        + resp_tokens
    )

    return tokens


def create_loss_mask(tokens):
    mask = np.zeros(len(tokens), dtype=np.float32)
    in_response = False

    for i, token in enumerate(tokens):
        if token == SPECIAL_TOKENS["RESP_START"]:
            in_response = True
            continue
        if in_response:
            mask[i] = 1.0

    return mask
```

ماسک از دست دادن برای دستورالعمل توکن 全部为零, برای پاسخ توکن 全部为一.`RESP_START`نشان دهنده اصلی ماسک است 0، چون آن را جدا کننده است، نه بخشی از پاسخ  محتوا.

### مرحله 3: خستگی های متقابل پنهان شده

标准 cross-entropy, اما ضرب以 loss mask  فقط پاسخ Token 会贡献 Gradient 

```python
def masked_cross_entropy_loss(logits, targets, loss_mask):
    batch, seq_len, vocab_size = logits.shape
    logits_flat = logits.reshape(-1, vocab_size)
    targets_flat = targets.reshape(-1)
    mask_flat = loss_mask.reshape(-1)

    max_logits = logits_flat.max(axis=-1, keepdims=True)
    log_softmax = logits_flat - max_logits - np.log(
        np.exp(logits_flat - max_logits).sum(axis=-1, keepdims=True)
    )

    per_token_loss = -log_softmax[np.arange(len(targets_flat)), targets_flat]

    masked_loss = per_token_loss * mask_flat
    num_response_tokens = mask_flat.sum()
    if num_response_tokens == 0:
        return 0.0
    loss = masked_loss.sum() / num_response_tokens

    return loss
```

分母是`num_response_tokens`، نه`seq_len` اگر از طول مجموعه ی کلی جدا شود، دستورالعمل های طولانی تر به شدت قابل توجه می شوند.

### مرحله 4: چرخه آموزش SFT

复用 Lesson 04 中的 MiniGPT── تمرین چرخه به نظر می رسد تقریبا شبیه به پیش از آموزش است، فقط اضافه کردن فرمت دستورالعمل و پوشیده از دست دادن──

```python
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "04-pre-training-mini-gpt", "code"))
from main import MiniGPT, LayerNorm, FeedForward, MultiHeadAttention, TransformerBlock, Embedding


def sft_train(model, dataset, num_epochs=2, lr=2e-5, seq_len=64):
    formatted_data = []
    for example in dataset:
        tokens = tokenize_instruction_pair(example["instruction"], example["response"])
        mask = create_loss_mask(tokens)
        formatted_data.append((tokens, mask))

    print(f"SFT Training: {len(formatted_data)} examples, {num_epochs} epochs, lr={lr}")
    print(f"Total tokens: {sum(len(t) for t, _ in formatted_data):,}")
    print()

    losses = []

    for epoch in range(num_epochs):
        epoch_loss = 0.0
        num_batches = 0

        indices = np.random.permutation(len(formatted_data))

        for idx in indices:
            tokens, mask = formatted_data[idx]

            if len(tokens) < 3:
                continue
            if len(tokens) > seq_len:
                tokens = tokens[:seq_len]
                mask = mask[:seq_len]

            input_ids = np.array(tokens[:-1]).reshape(1, -1)
            target_ids = np.array(tokens[1:]).reshape(1, -1)
            loss_mask = np.array(mask[1:]).reshape(1, -1)

            logits = model.forward(input_ids)
            loss = masked_cross_entropy_loss(logits, target_ids, loss_mask)

            batch_size, s_len, v_size = logits.shape
            probs = np.exp(logits - logits.max(axis=-1, keepdims=True))
            probs = probs / probs.sum(axis=-1, keepdims=True)
            dlogits = probs.copy()
            dlogits[np.arange(batch_size)[:, None], np.arange(s_len), target_ids] -= 1.0

            mask_expanded = loss_mask[:, :, np.newaxis]
            num_resp = loss_mask.sum()
            if num_resp > 0:
                dlogits = dlogits * mask_expanded / num_resp

            for block in model.blocks:
                block.ffn.W1 -= lr * np.random.randn(*block.ffn.W1.shape) * 0.01
                block.ffn.W2 -= lr * np.random.randn(*block.ffn.W2.shape) * 0.01
                block.ffn.b1 -= lr * np.random.randn(*block.ffn.b1.shape) * 0.01
                block.ffn.b2 -= lr * np.random.randn(*block.ffn.b2.shape) * 0.01

            epoch_loss += loss
            num_batches += 1
            losses.append(loss)

        avg_loss = epoch_loss / max(num_batches, 1)
        print(f"Epoch {epoch + 1}/{num_epochs} | Avg Loss: {avg_loss:.4f}")

    return model, losses
```

نرخ یادگیری 2e-5 است، با Llama 2 Chat 匹配──将它与预训 中使用的 3e-4 对比 -- 小 15 倍──Gradient 被面具:指示令牌 产生零 Gradient──只有响应令牌 推动重量──

### مرحله 5: مقایسه مدل پایه با مدل SFT

تمام معنی SFT در تغییر رفتار است. ما از طریق مدل بررسی چگونگی پاسخ دادن به ورودی های فرمت شده با دستورات و ادامه متن خام برای اندازه گیری این نکته است.

```python
def generate_response(model, prompt_tokens, max_new_tokens=50, temperature=0.8):
    tokens = list(prompt_tokens)
    seq_len = model.embedding.pos_embed.shape[0]

    for _ in range(max_new_tokens):
        context = np.array(tokens[-seq_len:]).reshape(1, -1)
        logits = model.forward(context)
        next_logits = logits[0, -1, :]

        next_logits = next_logits / max(temperature, 1e-8)
        probs = np.exp(next_logits - next_logits.max())
        probs = probs / probs.sum()
        probs = np.clip(probs, 1e-10, 1.0)
        probs = probs / probs.sum()

        next_token = np.random.choice(len(probs), p=probs)
        tokens.append(int(next_token))

    return tokens


def evaluate_instruction_following(model, instructions):
    print("Evaluating instruction following:")
    print("-" * 50)

    for instruction in instructions:
        tokens = (
            [SPECIAL_TOKENS["INST_START"]]
            + [min(t, 252) for t in list(instruction.encode("utf-8"))]
            + [SPECIAL_TOKENS["INST_END"]]
            + [SPECIAL_TOKENS["RESP_START"]]
        )

        output = generate_response(model, tokens, max_new_tokens=30, temperature=0.6)
        response_start = len(tokens)
        response_tokens = output[response_start:]
        response_bytes = bytes([t for t in response_tokens if t < 128])
        response_text = response_bytes.decode("utf-8", errors="replace")

        print(f"  Q: {instruction}")
        print(f"  A: {response_text[:80]}")
        print()
```

در مدل کوچک تنها 8 نمونه، تکرار هیچ معنی عملی ندارد. این یک انتظارات است. مهم است که* ساختار*: مدل بعد از نشانگر پاسخ، تولیدات تولید کند و نه ادامه تولید دستورالعمل های بیشتر.

### 步骤 6: 衡量 فاجعه بار فراموشی

مقایسه با SFT مدل قبلی  قابلیت پیش بینی توکن بعدی  اگر SFT  آسیب به قابلیت عمومی، متن خام                                                                                                                                                                                                                                                  

```python
def measure_forgetting(model, test_text, seq_len=64):
    tokens = np.array(list(test_text.encode("utf-8")[:512]))

    total_loss = 0.0
    num_windows = 0

    for start in range(0, len(tokens) - seq_len - 1, seq_len):
        input_ids = tokens[start:start + seq_len].reshape(1, -1)
        target_ids = tokens[start + 1:start + seq_len + 1].reshape(1, -1)

        logits = model.forward(input_ids)

        batch, s_len, vocab_size = logits.shape
        logits_flat = logits.reshape(-1, vocab_size)
        targets_flat = target_ids.reshape(-1)

        max_logits = logits_flat.max(axis=-1, keepdims=True)
        log_softmax = logits_flat - max_logits - np.log(
            np.exp(logits_flat - max_logits).sum(axis=-1, keepdims=True)
        )

        loss = -log_softmax[np.arange(len(targets_flat)), targets_flat].mean()
        total_loss += loss
        num_windows += 1

    return total_loss / max(num_windows, 1)
```

در تنظیمات دقیق واقعی، شما در طول کل فرآیند تمرین این متریک را دنبال خواهید کرد. اگر ضایعات متن خام بیش از 10 تا 15 درصد افزایش یابد، نشان می دهد که SFT شما بیش از حد متحرک شده است.

## استفاده

### 完整 SFT پائپ لاین Demo

```python
if __name__ == "__main__":
    np.random.seed(42)

    test_text = """The transformer architecture processes sequences through self-attention.
Each layer applies multi-head attention followed by a feedforward network.
Residual connections and layer normalization stabilize deep networks.
The model learns to predict the next token given all previous tokens."""

    print("=" * 70)
    print("INSTRUCTION TUNING (SFT) DEMO")
    print("=" * 70)
    print()

    model = MiniGPT(
        vocab_size=256, embed_dim=128, num_heads=4,
        num_layers=4, max_seq_len=128, ff_dim=512
    )
    print(f"Model: {model.count_parameters():,} parameters")
    print(f"Config: 4 layers, 4 heads, 128 dims (mini GPT from Lesson 04)")
    print()

    print("PRE-SFT: Measuring base model loss on raw text")
    base_loss = measure_forgetting(model, test_text)
    print(f"  Base model loss: {base_loss:.4f}")
    print()

    print("=" * 70)
    print("SFT TRAINING")
    print("=" * 70)

    model, losses = sft_train(
        model, INSTRUCTION_DATA, num_epochs=3, lr=2e-5, seq_len=128
    )

    print()
    print("POST-SFT: Measuring fine-tuned model loss on raw text")
    sft_loss = measure_forgetting(model, test_text)
    print(f"  SFT model loss: {sft_loss:.4f}")
    print(f"  Change: {((sft_loss - base_loss) / base_loss * 100):+.1f}%")
    if abs(sft_loss - base_loss) / base_loss < 0.15:
        print("  Minimal forgetting (< 15% change)")
    else:
        print("  Significant forgetting detected")
    print()

    print("=" * 70)
    print("INSTRUCTION FOLLOWING EVALUATION")
    print("=" * 70)
    print()

    test_instructions = [
        "What is the capital of France?",
        "Name a programming language.",
        "Define gravity.",
    ]
    evaluate_instruction_following(model, test_instructions)

    print("=" * 70)
    print("DATA FORMAT EXAMPLES")
    print("=" * 70)
    print()

    for i, example in enumerate(INSTRUCTION_DATA[:3]):
        tokens = tokenize_instruction_pair(example["instruction"], example["response"])
        mask = create_loss_mask(tokens)
        resp_count = int(mask.sum())
        total_count = len(tokens)
        print(f"  Example {i + 1}: {total_count} tokens, {resp_count} response tokens ({resp_count/total_count:.0%} of sequence)")
        print(f"    Instruction: {example['instruction']}")
        print(f"    Response: {example['response']}")
        print()

    print("=" * 70)
    print("TRAINING LOSS CURVE")
    print("=" * 70)
    print()

    if losses:
        window = max(1, len(losses) // 5)
        for i in range(0, len(losses), window):
            chunk = losses[i:i + window]
            avg = sum(chunk) / len(chunk)
            print(f"  Steps {i:3d}-{i + len(chunk) - 1:3d}: avg loss = {avg:.4f}")
```

## 交付

本课会产出 `outputs/prompt-sft-data-curator.md`-- یک پرامپت، به شما کمک می کند تا مجموعه داده های دستورالعمل های طراحی و طرح SFT را طراحی کنید.

## تمرین

1. 添加 سیستم فوری 支持──修改 `tokenize_instruction_pair`,使其接受系统消息,并将其放在指示之前──创建 5 个带有不同的系统提示("شما یک شاعر هستید"",شما یک معلم ریاضی هستید") نمونه,并验证模型 在训练期间会看到不同的系统提示──

2. 实现 مخلوط کردن داده ها── ایجاد یک تابع، دریافت یک مجموعه داده های SFT 和 یک کورپوس متن خام، سپس تولید دسته های آموزش، که 5٪ از نمونه ها عبارتند از متن خام (((بدون ماسک) ، 95٪ عبارتند از زوج های دستورالعمل (((masked)──运行 3 دوره،并将忘记 متریک با آموزش خالص SFT 进行比较──

3. 构建数据质量评分器──对每个命令-响应对,计算:((a) طول پاسخ در توکن ها,(b) نسبت دستور-响应,(c) تنوع لغت(توکن های منحصر به فرد / توکن های کل)──过掉 پاسخ طول < 10 توکن یا تنوع < 0.3 ‬ نمونه¬¬展示过如何影响最终 Loss──

4. 实现 آموزش مکالمه چند نوبتها―― گسترش توکن سازی،使其处理 مکالمه سه نوبتها ((کاربری-مساعد-کاربری-مساعد-کاربری) ― ماسک از دست دادن 应覆盖全部三助手转――通过打印一个示例的代号-面具配合 来验证面具 是否正确――

5. مقایسه نرخ یادگیری。 با lr=1e-4、lr=2e-5 和 lr=1e-6 分别训练同一个模型 三次。 نقشه برداری منحنیات از دست دادن。1e-4 运行应显示快速初始下降但最终 Loss 更高(overfitting)。1e-6 运行应几乎没有变化。2e-5 运行应是最佳点。

## 关键术语

| Term | 常见说法 | 实际含义 |
|------|----------------|----------------------|
| SFT | “在对话上 fine-tuning” | Supervised Fine-Tuning：在 (instruction, response) pairs 上继续训练，并且只对 response Token 计算 Loss |
| Instruction tuning | “教 model 遵循指令” | 在显式 instruction-response pairs 上训练，使 base model 学会对话模式，而不是新知识 |
| Loss masking | “忽略 prompt” | 将 instruction Token 的 Loss 设为零，使 Gradient 只来自 response Token 预测 |
| ChatML | “Chat Markup Language” | 一种 Token 格式，使用 `<\|im_start\|>` 和 `<\|im_end\|>` 分隔符标记 conversation data 中的说话者角色 |
| Alpaca format | “Stanford 的格式” | 一种包含 instruction/input/output 字段的 JSON 格式，用于 52K 个由 GPT-3.5 生成、成本为 600 美元的示例 |
| Catastrophic forgetting | “model 变笨了” | Fine-tuning 会破坏 pre-trained capabilities，因为 Gradient 更新会用 task-specific patterns 覆盖 general knowledge |
| Weight tying | “共享 Embeddings” | 对 input Token Embeddings 和 output prediction head 使用同一个 Matrix，从而节省参数并提升一致性 |
| Chat template | “prompt 的格式化方式” | 用于为 model 结构化对话的特定 Token 序列（role markers、delimiters） |

## 延伸阅读

- [Ouyang et al., 2022 -- "Training language models to follow instructions with human feedback" (InstructGPT)](https://arxiv.org/abs/2203.02155)-- 在 OpenAI 引入 دستورالعمل تنظیم + RLHF 的论文
- [Taori et al., 2023 -- "Stanford Alpaca: An Instruction-following LLaMA Model"](https://github.com/tatsu-lab/stanford_alpaca)-- با استفاده از نمونه های دستورالعمل 52K تولید شده 600 $، اثبات SFT در مجموعه داده های کوچک نیز موثر است
- [Touvron et al., 2023 -- "Llama 2: Open Foundation and Fine-Tuned Chat Models"](https://arxiv.org/abs/2307.09288)-- Meta استفاده از نمونه SFT + RLHF 27K
- [Chiang et al., 2023 -- "Vicuna: An Open-Source Chatbot Impressing GPT-4"](https://lmsys.org/blog/2023-03-30-vicuna/)-- در 70K ShareGPT مکالمه ها
- [Zhou et al., 2023 -- "LIMA: Less Is More for Alignment"](https://arxiv.org/abs/2305.11206)--  اثبات 1000 نمونه از طرح دقیق می تواند در مجموعه داده های بزرگتر SFT مطابقت داشته باشد
