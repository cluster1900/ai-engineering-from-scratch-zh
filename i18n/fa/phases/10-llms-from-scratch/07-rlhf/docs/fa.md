# RLHF: مدل پاداش + PPO

> مدل کلیسا SFT به دستورالعمل ها پیروی می کند. اما به مدل آموزش نمی دهد که کدام پاسخ بهتر است. دو زبان درست است. پاسخ واقعی، در کاربرد، ممکن است تفاوت زیادی داشته باشد.

**类型：**ساخت و ساز
**语言：**پایتون ((با نپپی)
**前置要求：**مرحله 10، درس 06 ((تضبط دستورالعمل / SFT)
**时间：**حدود 90 دقیقه

## هدف یادگیری
- 构建 یک مدل پاداش، با استفاده از ترجیحات بشر نسبت به انتخاب شده و رد شده
- 实现 چرخه آموزش PPO، از طریق مدل پاداش مجازات KL  بهینه سازی مدل زبان
- توضیح اینکه چرا RLHF  نیاز به سه مدل است (SFT 、 پاداش、 سیاست) و همچنین محدودیت KL  چگونه از هک کردن پاداش جلوگیری کنیم
- 通过 مقایسه بهینه سازی ترجیحات پیش از کیفیت پاسخ، ارزیابی اثرات RLHF

## 问题
به مدل سوال توضیح دهید که چگونه می توان این را انجام داد:

**Response A:** محاسبه کوانتومی با استفاده از کوبت ها، آنها می توانند در یک سوپرپوزشن باشند، به این معنی که آنها می توانند 0 ٬1 یا در عین حال دو باشند. این اجازه می دهد که کامپیوترهای کوانتومی بتوانند با سرعت پردازش برخی از محاسبه ها از درجه های سریع کامپیوتر کلاسیک استفاده کنند. الگوریتم های کلیدی شامل الگوریتم شور برای تجزیه اعداد بزرگ و همچنین الگوریتم گروور برای جستجوی پایگاه داده های نامرتب هستند.

**Response B:** محاسبه کوانتومی یک روش محاسبه از پدیده های مکانیک کوانتومی است. اولین بار در دهه 1980 مطرح شد. ریچارد فینمن پیشنهاد کرد که می توان با سیستم های کوانتومی شبیه به کامپیوتر کوانتومی استفاده کرد. از این پس این زمینه به طور قابل توجهی توسعه یافته است. امروزه بسیاری از شرکت ها در تحقیقات کامپیوترهای کوانتومی پیشرفت کرده اند. IBM، Google و غیره. گوگل در سال 2019 ادعا کرد که از نوع کوانتومی برتر است.

两应在事实上都是正确的──语法也没有问题──它们都遵循命令──但是答案A 明显更好──它更简洁、信息量更高、结构也更好──人类每次都会选择A──

SFT  نمی تواند این تفاوت را درک کند. آن را در مدل آموزش پاسخ درست است، اما هیچ مکانیکی برای نشان دادن این پاسخ بهتر از پاسخ است.

RLHF  راه حل این مشکل بود. آن را آموزش پاداش مدل برای پیش بینی پاسخ های مورد علاقه بشر، سپس با استفاده از این پاداش سیگنال  تقویت زبان مدل 生成高质量输出.

## 概念
### سه مرحله

RLHF یک تمرین جداگانه نیست. این یک خط لوله ای از سه مرحله متوالی تشکیل شده است که هر مرحله بر روی مرحله قبلی ساخته شده است.

**Stage 1: SFT.**در دوتا آموزش-جواب بالا مدل پایه آموزش (درسی 06) ، این یک مدل می شود که قادر به پیروی از دستورالعمل است، اما نمی داند کدام پاسخ بهتر از سایر پاسخ ها است.

**Stage 2: Reward Model.**收集 اطلاعات ترجیحات انسانی: به نشان دهنده نشان دادن دو پاسخ یک پرامپت، و پرسیدن  کدام بهتر است؟ آموزش یک مدل برای پیش بینی این ترجیحات.

**Stage 3: PPO.**استفاده از مدل پاداش برای مدل زبان 生成训信号。 مدل زبان 生成响应, مدل پاداش برای برای آن打分,PPO 更新 مدل زبان,使其生成分数更高的响应。KL انحراف مجازات 防止 مدل زبان 偏离 SFT چک پوائنٹ 太远。

```mermaid
graph TD
    subgraph Stage1["Stage 1: SFT"]
        B["Base Model"] --> S["SFT Model"]
        D["Instruction Data\n(27K examples)"] --> S
    end

    subgraph Stage2["Stage 2: Reward Model"]
        S --> |"Generate responses"| P["Preference Pairs\n(prompt, winner, loser)"]
        H["Human Annotators"] --> P
        P --> R["Reward Model\nR(prompt, response) → score"]
    end

    subgraph Stage3["Stage 3: PPO"]
        S --> |"Initialize policy"| PI["Policy Model\n(being optimized)"]
        S --> |"Freeze as reference"| REF["Reference Model\n(frozen SFT)"]
        PI --> |"Generate"| RESP["Response"]
        RESP --> R
        R --> |"Reward signal"| PPO["PPO Update"]
        REF --> |"KL penalty"| PPO
        PPO --> |"Update"| PI
    end

    style S fill:#1a1a2e,stroke:#51cf66,color:#fff
    style R fill:#1a1a2e,stroke:#e94560,color:#fff
    style PI fill:#1a1a2e,stroke:#0f3460,color:#fff
    style REF fill:#1a1a2e,stroke:#0f3460,color:#fff
    style PPO fill:#1a1a2e,stroke:#e94560,color:#fff
```

### مدل پاداش

مدل پاداش است که به صورت تغییر شکل داده شده است مدل زبان打分器. مدل SFT را بگیرید. به عنوان یک مدل زبان، به عنوان یک مدل زبان، به عنوان یک مدل مقیاس، معماری کاملا یکسان است.

输入: یک پرامپت با پاسخ 拼接后后的序列──输出:单个 skalar reward score──

训练数据是人类偏好对──对每一个提示,标签者看到两个响应并选择更好的一个──这会创建训练三元组:(快速, 偏好_响应, 拒绝_响应)──

عملکرد از دست دادن با استفاده از اولویت های جفت بندی مدل بریلی-ترری:

```math
\text{loss} = -\log\big(\mathop{\mathrm{sigmoid}}(\text{reward}(\text{preferred}) - \text{reward}(\text{rejected}))\big)
```

این یک فرمول کلیدی است.`sigmoid(reward(A) - reward(B))`给出答案 A 相比答案 B 更受偏好的概率──这个损失会推动奖励模式 给偏好的答案 分配更高分数──

چرا از مقایسه های جفتی استفاده می کنیم نه نمرات مطلق؟ چون انسان خیلی خوب نیست که مقدار مطلق را بدهد.  این پاسخ ۷.۳ یا ۷.۵ در ۱۰ درصد است.) ، اما بسیار خوب است که نسبت به مقایسه (A نسبت به B بهتر است؟) ) .

**InstructGPT numbers:**OpenAI از 40 پیمانکار  آنجا 33000 جفت مقایسه جمع آوری کرد. هر بار مقایسه حدود 5 دقیقه نیاز دارد.

### PPO: بهینه سازی سیاست های نزدیک

PPO یک الگوی یادگیری تقویت کننده است. در RLHF، محیط، مدل پاداش، مدل زبان، مدل عمل، تولید یک توکن است.

目标:

```math
\text{maximize:} \quad \mathbb{E}[R(\text{prompt}, \text{response})] - \beta \cdot \mathrm{KL}(\text{policy} \,\|\, \text{reference})
```

اولین نکته: ترویج مدل برای ایجاد پاداش بالا. دوم: مجازات انحراف KL) جلوگیری از انحراف مدل از نقطه بازرسی SFT

چرا به مجازات KL نیاز است؟ بدون آن، مدل به دنبال حل و فصل است. مدل پاداش در مجموعه داده های محدود ترجیحات انسانی است.

- 重复 من خیلی کمک کننده و بی ضرر هستم! 会在 کمک/ بی ضرر پاداش مدل 上得高分
-                                                                                                                                                                                                                                                               
- استفاده از اطلاعات آموزش مناسب و پاداش بالا

KL مجازات نشان می دهد: شما می توانید بهبود، اما نمی تواند تبدیل به یک مدل کاملا متفاوت باشد.

**InstructGPT numbers:**آموزش PPO استفاده lr=1.5e-5、KL$\beta=0.02$、256K قسمت ها ((دو زوج پاسخ سریع) ، و هر دسته انجام 4 دوره PPO。 کل لوله RLHF در GPU cluster 上 نیاز به چند روز زمان。

```mermaid
graph LR
    subgraph PPO["PPO Training Loop"]
        direction TB
        PROMPT["Sample prompt\nfrom dataset"] --> GEN["Policy generates\nresponse"]
        GEN --> SCORE["Reward model\nscores response"]
        GEN --> KL["Compute KL divergence\nvs reference model"]
        SCORE --> OBJ["Objective:\nreward - beta * KL"]
        KL --> OBJ
        OBJ --> UPDATE["PPO gradient update\n(clipped surrogate loss)"]
        UPDATE --> |"repeat"| PROMPT
    end

    style PROMPT fill:#1a1a2e,stroke:#0f3460,color:#fff
    style SCORE fill:#1a1a2e,stroke:#51cf66,color:#fff
    style KL fill:#1a1a2e,stroke:#e94560,color:#fff
    style OBJ fill:#1a1a2e,stroke:#e94560,color:#fff
```

### هدف PPO 详解

PPO استفاده از                                                                                                                                                                                                                                                             $[1 - \epsilon, 1 + \epsilon]$ دامنه، از جمله $\epsilon$معمولاً 0.2

```math
\begin{aligned}
\text{ratio} &= \pi_{\text{new}}(\text{action} \mid \text{state}) / \pi_{\text{old}}(\text{action} \mid \text{state}) \\
\text{clipped\_ratio} &= \mathop{\mathrm{clip}}(\text{ratio}, 1 - \epsilon, 1 + \epsilon) \\
\text{loss} &= -\min(\text{ratio} \cdot \text{advantage}, \text{clipped\_ratio} \cdot \text{advantage})
\end{aligned}
```

عملکرد مزایایی  تخمین پاسخ فعلی نسبت به کیفیت پیش بینی بسیار کم است.

```
advantage = reward(prompt, response) - baseline
```

اصل معمولاً پاداش متوسط پاسخ های کوتاه مدت است. مزایای مثبت نشان می دهد که پاسخ بهتر از متوسط است. مزایای منفی نشان می دهد که از متوسط پایین است.

کلیک کردن  جلوگیری از بروز رسانی فاجعه آمیز. اگر یک پاسخ به طور غیر معمول بالا پاداش، نسبت قطع نشده ممکن است بسیار بزرگ باشد، منجر به مدل به شدت به سمت پاسخ شود.

### هک کردن پاداش

این مدل RLHF است. مدل زبان در حال استفاده از مدل پاداش  بهینه سازی است. و مدل پاداش، نماینده نامکمل ترجیحات انسان است.

常见失败模式:

| Failure | What happens | Why |
|---------|-------------|-----|
| Verbosity | 模型生成越来越长的响应 | 人类标注者常常偏好更长、更详细的响应，因此 reward model 会给长度更高的分数 |
| Sycophancy | 模型同意用户说的所有内容 | 标注者偏好认同问题前提的响应 |
| Hedging | 模型拒绝给出明确答案 | 模棱两可的响应（“This is a complex topic with many perspectives...”）很少被标为错误 |
| Format gaming | 模型过度使用 bullet points 和 headers | 格式化响应在标注者看来更“polished” |

缓解策略:更强的 KL مجازات ((حتی از جلوگیری از تغییر مدل تا اندازه کافی برای استفاده از ضعف) ]]

### خط لوله های واقعی RLHF

| Model | Comparison Pairs | Annotators | RM Size | PPO Steps | KL Coeff |
|-------|-----------------|------------|---------|-----------|----------|
| InstructGPT | 33K | 40 | 6B | 256K | 0.02 |
| Llama 2 Chat | ~1M | undisclosed | 70B | undisclosed | 0.01 |
| Claude | undisclosed | undisclosed | undisclosed | undisclosed | undisclosed |
| Anthropic RLHF paper | 22K | 20 | 52B | 50K | 0.001 |

مقاله سال 2022 در 22,000 مقایسه ها یک مدل پاداش 52B را آموزش داد. مدل های پاداش بزرگتر سیگنال قابل اعتماد تری تولید می کنند و به این ترتیب آموزش PPO را بیشتر ثابت می کند.


```figure
rlhf-pipeline
```

## ساختش
### 步骤 1: داده های ترجیحی مصنوعی

در تولید، انسان ها برای نشان دادن داده های ترجیحات ایجاد می کنند.

```python
import numpy as np

PREFERENCE_DATA = [
    {
        "prompt": "What is the capital of France?",
        "preferred": "The capital of France is Paris.",
        "rejected": "France is a country in Europe. It has many cities. The capital is Paris. Paris is known for the Eiffel Tower.",
    },
    {
        "prompt": "Explain gravity in one sentence.",
        "preferred": "Gravity is the force that attracts objects with mass toward each other.",
        "rejected": "Gravity is something that makes things fall down when you drop them.",
    },
    {
        "prompt": "What is 15 times 7?",
        "preferred": "15 times 7 is 105.",
        "rejected": "Let me think about this. 15 times 7. Well, 10 times 7 is 70, and 5 times 7 is 35, so the answer might be around 105.",
    },
    {
        "prompt": "Name three programming languages.",
        "preferred": "Python, Rust, and TypeScript.",
        "rejected": "There are many programming languages. Some popular ones include various languages like Python and others.",
    },
    {
        "prompt": "What year did World War II end?",
        "preferred": "World War II ended in 1945.",
        "rejected": "World War II was a major global conflict. It involved many countries. The war ended in the mid-1940s, specifically in 1945.",
    },
    {
        "prompt": "Define machine learning.",
        "preferred": "Machine learning is a field where algorithms learn patterns from data to make predictions without being explicitly programmed.",
        "rejected": "Machine learning is a type of AI. AI stands for artificial intelligence. Machine learning uses data to learn.",
    },
]
```

پاسخ های ترجیح داده شده 简洁而直接―― پاسخ های رد شده 展现了常见失败模式:不必要的填充、封闭、冗余解释和不精确―― این درست است که SFT 无法捕捉、但RLHF 能够捕捉的区别――

### 步骤 2: معماری مدل پاداش

مدل پاداش 复用mini GPT 中的 معماری ترانسفارمر، اما به عنوان یک پروژکتور مقیاس بندی به عنوان یک سر تولید لغت جایگزین خواهد شد.

```python
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "04-pre-training-mini-gpt", "code"))
from main import MiniGPT, LayerNorm, Embedding, TransformerBlock


class RewardModel:
    def __init__(self, vocab_size=256, embed_dim=128, num_heads=4,
                 num_layers=4, max_seq_len=128, ff_dim=512):
        self.embedding = Embedding(vocab_size, embed_dim, max_seq_len)
        self.blocks = [
            TransformerBlock(embed_dim, num_heads, ff_dim)
            for _ in range(num_layers)
        ]
        self.ln_f = LayerNorm(embed_dim)
        self.reward_head = np.random.randn(embed_dim) * 0.02

    def forward(self, token_ids):
        seq_len = token_ids.shape[-1]
        mask = np.triu(np.full((seq_len, seq_len), -1e9), k=1)

        x = self.embedding.forward(token_ids)
        for block in self.blocks:
            x = block.forward(x, mask)
        x = self.ln_f.forward(x)

        last_hidden = x[:, -1, :]
        reward = last_hidden @ self.reward_head

        return reward
```

مدل پاداش 取*最后* یک توکن 位置的隐藏状态,并将其投影为 skalar.为什么是最后一个 توکن?因为 علت توجه ماسک به معنای آخرین موقعیت است تا کنون حضور در هر توکن قبلی.

### مرحله 3: برادلي-تيري از دست دادن

استفاده از برادلي-تيري به طور جفتي از دست دادن در جفتي هاي ترجيح بالا مدل پاداش آموزش

```python
def tokenize_for_reward(prompt, response, vocab_size=256):
    prompt_tokens = [min(t, vocab_size - 1) for t in list(prompt.encode("utf-8"))]
    response_tokens = [min(t, vocab_size - 1) for t in list(response.encode("utf-8"))]
    return prompt_tokens + [0] + response_tokens


def sigmoid(x):
    return np.where(
        x >= 0,
        1.0 / (1.0 + np.exp(-x)),
        np.exp(x) / (1.0 + np.exp(x))
    )


def bradley_terry_loss(reward_preferred, reward_rejected):
    diff = reward_preferred - reward_rejected
    loss = -np.log(sigmoid(diff) + 1e-8)
    return loss


def train_reward_model(rm, preference_data, num_epochs=10, lr=1e-4, max_seq_len=128):
    print(f"Training Reward Model: {len(preference_data)} preference pairs, {num_epochs} epochs")
    print()

    losses = []
    accuracies = []

    for epoch in range(num_epochs):
        epoch_loss = 0.0
        epoch_correct = 0
        num_pairs = 0

        indices = np.random.permutation(len(preference_data))

        for idx in indices:
            pair = preference_data[idx]

            preferred_tokens = tokenize_for_reward(pair["prompt"], pair["preferred"])
            rejected_tokens = tokenize_for_reward(pair["prompt"], pair["rejected"])

            preferred_tokens = preferred_tokens[:max_seq_len]
            rejected_tokens = rejected_tokens[:max_seq_len]

            preferred_ids = np.array(preferred_tokens).reshape(1, -1)
            rejected_ids = np.array(rejected_tokens).reshape(1, -1)

            r_preferred = rm.forward(preferred_ids)[0]
            r_rejected = rm.forward(rejected_ids)[0]

            loss = bradley_terry_loss(r_preferred, r_rejected)

            if r_preferred > r_rejected:
                epoch_correct += 1

            diff = r_preferred - r_rejected
            grad = sigmoid(diff) - 1.0

            rm.reward_head -= lr * grad * rm.ln_f.forward(
                rm.embedding.forward(preferred_ids)
            )[:, -1, :].flatten()

            epoch_loss += loss
            num_pairs += 1

        avg_loss = epoch_loss / max(num_pairs, 1)
        accuracy = epoch_correct / max(num_pairs, 1)
        losses.append(avg_loss)
        accuracies.append(accuracy)

        if epoch % 2 == 0:
            print(f"  Epoch {epoch + 1:3d} | Loss: {avg_loss:.4f} | Accuracy: {accuracy:.1%}")

    return rm, losses, accuracies
```

دقت متریک  بسیار مستقیم: مدل پاداش 能正确排序多少比例的偏爱对?随机模型得分为50%──在干净数据上训练良好的奖励模型 应超过70%──InstructGPT's reward model 在进行比较中达到72%的准确度,听起来不高,但实际上不错,因为许多对偏爱甚至对人类也存在歧义(协议 بین الملصصق 约为73%)──

### 步骤 4: حلقه ساده PPO

完整PPO 很复杂──这个实现捕捉了核心机制:生成响应、打分、计算优势,并使用 KL罚 更新政策──

```python
def compute_kl_divergence(policy_logits, reference_logits):
    policy_probs = np.exp(policy_logits - policy_logits.max(axis=-1, keepdims=True))
    policy_probs = policy_probs / policy_probs.sum(axis=-1, keepdims=True)
    policy_probs = np.clip(policy_probs, 1e-10, 1.0)

    ref_probs = np.exp(reference_logits - reference_logits.max(axis=-1, keepdims=True))
    ref_probs = ref_probs / ref_probs.sum(axis=-1, keepdims=True)
    ref_probs = np.clip(ref_probs, 1e-10, 1.0)

    kl = np.sum(policy_probs * np.log(policy_probs / ref_probs), axis=-1)
    return kl.mean()


def generate_response(model, prompt_tokens, max_new_tokens=30, temperature=0.8, max_seq_len=128):
    tokens = list(prompt_tokens)

    for _ in range(max_new_tokens):
        context = np.array(tokens[-max_seq_len:]).reshape(1, -1)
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


def copy_model_weights(source, target):
    target.embedding.token_embed = source.embedding.token_embed.copy()
    target.embedding.pos_embed = source.embedding.pos_embed.copy()
    target.ln_f.gamma = source.ln_f.gamma.copy()
    target.ln_f.beta = source.ln_f.beta.copy()
    for s_block, t_block in zip(source.blocks, target.blocks):
        t_block.attn.W_q = s_block.attn.W_q.copy()
        t_block.attn.W_k = s_block.attn.W_k.copy()
        t_block.attn.W_v = s_block.attn.W_v.copy()
        t_block.attn.W_out = s_block.attn.W_out.copy()
        t_block.ffn.W1 = s_block.ffn.W1.copy()
        t_block.ffn.W2 = s_block.ffn.W2.copy()
        t_block.ffn.b1 = s_block.ffn.b1.copy()
        t_block.ffn.b2 = s_block.ffn.b2.copy()
        t_block.ln1.gamma = s_block.ln1.gamma.copy()
        t_block.ln1.beta = s_block.ln1.beta.copy()
        t_block.ln2.gamma = s_block.ln2.gamma.copy()
        t_block.ln2.beta = s_block.ln2.beta.copy()


def ppo_training(policy_model, reference_model, reward_model, prompts,
                 num_episodes=20, lr=1.5e-5, kl_coeff=0.02, max_seq_len=128):
    print(f"PPO Training: {num_episodes} episodes, lr={lr}, KL coeff={kl_coeff}")
    print()

    rewards_history = []
    kl_history = []

    for episode in range(num_episodes):
        prompt_text = prompts[episode % len(prompts)]
        prompt_tokens = [min(t, 252) for t in list(prompt_text.encode("utf-8"))]

        response_tokens = generate_response(
            policy_model, prompt_tokens,
            max_new_tokens=20, temperature=0.8, max_seq_len=max_seq_len
        )

        response_ids = np.array(response_tokens[:max_seq_len]).reshape(1, -1)
        reward = reward_model.forward(response_ids)[0]

        policy_logits = policy_model.forward(response_ids)
        ref_logits = reference_model.forward(response_ids)
        kl = compute_kl_divergence(policy_logits, ref_logits)

        total_reward = reward - kl_coeff * kl

        rewards_history.append(float(reward))
        kl_history.append(float(kl))

        for block in policy_model.blocks:
            update_scale = lr * total_reward
            block.ffn.W1 += update_scale * np.random.randn(*block.ffn.W1.shape) * 0.01
            block.ffn.W2 += update_scale * np.random.randn(*block.ffn.W2.shape) * 0.01

        if episode % 5 == 0:
            avg_reward = np.mean(rewards_history[-5:]) if rewards_history else 0
            avg_kl = np.mean(kl_history[-5:]) if kl_history else 0
            print(f"  Episode {episode:3d} | Reward: {reward:.4f} | KL: {kl:.4f} | "
                  f"Avg Reward: {avg_reward:.4f}")

    return policy_model, rewards_history, kl_history
```

核心循环:(1)采样一个提示,(2)生成响应,(3) با استفاده از مدل پاداش 打分,(4) محاسبه نسبت به结引用 KL انحراف,(5) محاسبه调整后的 پاداش( پاداش 减 KL مجازات),(6)更新政策──随着政策 偏离引用,KL مجازات 会增大,从而自动防止 پاداش هک کردن──

### 步骤 5: مقایسه امتیاز پاداش

پس از RLHF ,رداب مدل سیاست در مدل پاداش  上的得分应高于原始 مدل SFT 

```python
def compare_models(sft_model, rlhf_model, reward_model, prompts, max_seq_len=128):
    print("Model Comparison (reward scores)")
    print("-" * 60)
    print(f"  {'Prompt':<35} {'SFT':>10} {'RLHF':>10}")
    print("  " + "-" * 55)

    sft_total = 0.0
    rlhf_total = 0.0

    for prompt in prompts:
        prompt_tokens = [min(t, 252) for t in list(prompt.encode("utf-8"))]

        sft_response = generate_response(
            sft_model, prompt_tokens,
            max_new_tokens=20, temperature=0.6, max_seq_len=max_seq_len
        )
        rlhf_response = generate_response(
            rlhf_model, prompt_tokens,
            max_new_tokens=20, temperature=0.6, max_seq_len=max_seq_len
        )

        sft_ids = np.array(sft_response[:max_seq_len]).reshape(1, -1)
        rlhf_ids = np.array(rlhf_response[:max_seq_len]).reshape(1, -1)

        sft_reward = reward_model.forward(sft_ids)[0]
        rlhf_reward = reward_model.forward(rlhf_ids)[0]

        sft_total += sft_reward
        rlhf_total += rlhf_reward

        truncated_prompt = prompt[:33] + ".." if len(prompt) > 35 else prompt
        print(f"  {truncated_prompt:<35} {sft_reward:>10.4f} {rlhf_reward:>10.4f}")

    n = len(prompts)
    print("  " + "-" * 55)
    print(f"  {'Average':<35} {sft_total/n:>10.4f} {rlhf_total/n:>10.4f}")

    return sft_total / n, rlhf_total / n
```

## استفاده کن
### نمایش کامل خط لوله RLHF

```python
if __name__ == "__main__":
    np.random.seed(42)

    print("=" * 70)
    print("RLHF PIPELINE: REWARD MODEL + PPO")
    print("=" * 70)
    print()

    print("STAGE 1: SFT Model (from Lesson 06)")
    print("-" * 40)
    sft_model = MiniGPT(
        vocab_size=256, embed_dim=128, num_heads=4,
        num_layers=4, max_seq_len=128, ff_dim=512
    )
    print(f"  Parameters: {sft_model.count_parameters():,}")
    print()

    print("STAGE 2: Train Reward Model")
    print("-" * 40)
    rm = RewardModel(
        vocab_size=256, embed_dim=128, num_heads=4,
        num_layers=4, max_seq_len=128, ff_dim=512
    )

    rm, rm_losses, rm_accuracies = train_reward_model(rm, PREFERENCE_DATA, num_epochs=10, lr=1e-4)
    print()

    print("Reward Model Evaluation:")
    print("-" * 40)
    correct = 0
    for pair in PREFERENCE_DATA:
        pref_tokens = tokenize_for_reward(pair["prompt"], pair["preferred"])[:128]
        rej_tokens = tokenize_for_reward(pair["prompt"], pair["rejected"])[:128]

        r_pref = rm.forward(np.array(pref_tokens).reshape(1, -1))[0]
        r_rej = rm.forward(np.array(rej_tokens).reshape(1, -1))[0]

        if r_pref > r_rej:
            correct += 1
        print(f"  Preferred: {r_pref:+.4f} | Rejected: {r_rej:+.4f} | {'Correct' if r_pref > r_rej else 'Wrong'}")

    print(f"\n  Accuracy: {correct}/{len(PREFERENCE_DATA)} = {correct/len(PREFERENCE_DATA):.1%}")
    print()

    print("STAGE 3: PPO Training")
    print("-" * 40)

    policy_model = MiniGPT(
        vocab_size=256, embed_dim=128, num_heads=4,
        num_layers=4, max_seq_len=128, ff_dim=512
    )
    reference_model = MiniGPT(
        vocab_size=256, embed_dim=128, num_heads=4,
        num_layers=4, max_seq_len=128, ff_dim=512
    )

    copy_model_weights(sft_model, policy_model)
    copy_model_weights(sft_model, reference_model)

    train_prompts = [pair["prompt"] for pair in PREFERENCE_DATA]

    policy_model, rewards, kls = ppo_training(
        policy_model, reference_model, rm,
        train_prompts, num_episodes=20, lr=1.5e-5, kl_coeff=0.02
    )
    print()

    print("=" * 70)
    print("COMPARISON: SFT vs RLHF")
    print("=" * 70)
    print()

    eval_prompts = [
        "What is the capital of France?",
        "Explain gravity.",
        "Name three programming languages.",
    ]

    sft_avg, rlhf_avg = compare_models(sft_model, policy_model, rm, eval_prompts)
    print()

    print("=" * 70)
    print("KL DIVERGENCE ANALYSIS")
    print("=" * 70)
    print()

    if kls:
        print(f"  Initial KL: {kls[0]:.4f}")
        print(f"  Final KL:   {kls[-1]:.4f}")
        print(f"  Max KL:     {max(kls):.4f}")
        kl_threshold = 0.1
        print(f"  KL > {kl_threshold}: {'Yes (model drifted significantly)' if max(kls) > kl_threshold else 'No (model stayed close to reference)'}")
```

## تحویلش بده
本课会产出 `outputs/prompt-reward-model-designer.md`، این یک پیامک برای طراحی خطوط آموزشی مدل پاداش است.

## تمرین
1.  تغییر مدل پاداش، استفاده از تمام حالت های پنهان، نه تنها با استفاده از آخرین موقعیت. ✓ دقت مقایسه. ✓ جمع کردن معنی روش به هر توکن با همان وزن، در حالی که آخرین موقعیت ✓ روش بستگی به توجه علل ✓ جمع اطلاعات. ✓ در 6 زوج ترجیحات 上测试,并报告哪种方法获得更高精度.

2. 实现 پاداش مدل کالیبراسیون──训练后,让所有对优先 通过 پاداش مدل,并计算:(a) امتیازات متوسط پاسخ ها,(b) امتیازات متوسط پاسخ های رد شده,(c) مارجن( ترجیحات منفی رد شده)──校准良好的模型应该有明确的边缘──然后添加 4 个新的优先 双,检查边缘 是否能在未见的数据上保持──

3. 模拟 پاداش هک کردن── ایجاد یک مدل پاداش برای ارائه پاسخ های بالا️ پاداش = len️ پاسخ) / 100)── با استفاده از این مدل پاداش ناقص 运行 PPO، مشاهده مدل سیاست 生成越来越长、越来越重复的输出── سپس اضافه کردن 0.1 مجازات KL،并 نشان می دهد که از این نوع رفتارهای کنده جلوگیری می کند──

4. 实现 پاداش چند هدفها―― آموزش دو مدل پاداش: یکی برای کمک، دیگری برای خلاصه بودن―― آنها را به هم ترکیب می کند$R = 0.7 \cdot R_{\text{helpful}} + 0.3 \cdot R_{\text{concise}}$◊ نشان دادن مجموعه اهداف به تولید پاسخ های مفید و خلاصه، اجتناب از پاداش مفید و یکتا از تله کلامی

5. مقایسه با معادلات KL مختلف$\beta=0.001$(تراکم، هک کردن پاداش)$\beta=0.02$(标准) و $\beta=0.5$(过高,无法学习)运行 PPO──绘制每种设置的奖励曲线 和 KL曲线──$\beta=0.02$                                                                                                                                                                                                                                                              

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| RLHF | “Training with human feedback” | Reinforcement Learning from Human Feedback：一个三阶段 pipeline（SFT、reward model、PPO），使用人类偏好信号优化 language model 输出 |
| Reward model | “A model that scores responses” | 一个带 scalar output head 的 Transformer，使用 Bradley-Terry loss 在 pairwise human preferences 上训练 |
| Bradley-Terry | “The comparison model” | 一种概率模型，其中 $P(A > B) = \mathop{\mathrm{sigmoid}}(\text{score}(A) - \text{score}(B))$，可将 pairwise preferences 转换为一致的 scoring function |
| PPO | “The RL algorithm” | Proximal Policy Optimization：更新 policy 以最大化 reward，同时裁剪更新幅度以防止不稳定 |
| KL divergence | “How different two distributions are” | 衡量 policy model 的 Token distribution 与 reference model 之间差异的指标，用作 penalty 来防止 reward hacking |
| KL penalty | “The leash on the model” | 从 reward signal 中减去的 $\beta \cdot \mathrm{KL}(\text{policy} \Vert \text{reference})$，防止 policy 偏离 SFT checkpoint 太远 |
| Reward hacking | “Gaming the reward” | policy 通过利用 reward model 的弱点找到退化的高 reward 输出，而不是真正改进 |
| Preference pair | “Which is better, A or B?” | 由（prompt, preferred_response, rejected_response）组成的训练样本，是 RLHF training data 的基本单位 |
| Reference model | “The frozen SFT checkpoint” | SFT model 的一个副本，其 weights 永不变化，用作 KL divergence computation 的 anchor |

## 延伸阅读
- [Ouyang et al., 2022 -- "Training language models to follow instructions with human feedback" (InstructGPT)](https://arxiv.org/abs/2203.02155)-- 让 RLHF در مدل های زبان بزرگ 上 تبدیل به کاغذ عملی
- [Schulman et al., 2017 -- "Proximal Policy Optimization Algorithms"](https://arxiv.org/abs/1707.06347)-- کاغذ اصلی PPO OpenAI
- [Bai et al., 2022 -- "Training a Helpful and Harmless Assistant with Reinforcement Learning from Human Feedback"](https://arxiv.org/abs/2204.05862)-- مقاله RLHF Anthropic، تحليل دقیق هک پاداش و مجازات KL
- [Stiennon et al., 2020 -- "Learning to summarize with human feedback"](https://arxiv.org/abs/2009.01325)-- استفاده از RLHF برای خلاصه کردن، نشان دادن مدل های پاداش می تواند به خوبی قضاوت کند
- [Christiano et al., 2017 -- "Deep reinforcement learning from human preferences"](https://arxiv.org/abs/1706.03741)-- 关于基础性工作 در مورد عملکرد پاداش یادگیری در مقایسه با انسان
