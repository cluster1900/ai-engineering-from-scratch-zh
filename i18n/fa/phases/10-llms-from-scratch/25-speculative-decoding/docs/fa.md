# تخمينات و بازيابي

> در حال حاضر، یک مدل کوچک می تواند به درستی حدس بزند که ۳ تا ۵ توکن بعدی را بررسی کند، در حالی که مدل بزرگ فقط نیاز به * تایید* این حدس دارد. حدس بزن در مقابل، شما در یک زمان به یک هزینه یکبار ۵ توکن را دریافت می کنید.

**Type:** Build
**Languages:** Python (with numpy)
**Prerequisites:** Phase 10 Lesson 12 (Inference Optimization), Phase 10 Lesson 04 (Pre-training Mini-GPT)
**Time:** ~75 minutes

## 问题

70B  درجه مدل در H100  در بالا از کد گذاری در جریان معمولا 40-80 توکن / ثانیه است. هر توکن نیاز به یک بار کامل به جلو عبور، از HBM  خواندن تمام وزن مدل است. شما نمی توانید در شرایط بدون تغییر در خروجی مدل کوچک شده است. شما همچنین نمی توانید در خارج از حافظه ادامه به افزایش حجم دسته. شما به کار گرفته شده است، مگر اینکه می توانید اجازه دهید مدل هر بار به جلو عبور 输出不止一个 توکن.

نسل خودکشی به نظر می رسد که به طور طبیعی در حال اجرا است:`x_{t+1} = sample(p(· | x_{1:t}))`اما اینجا فرصت پیدا کردن وجود دارد اگر یک پیش بینی ارزان داشته باشید که چهار علامت بعدی را پیدا کنید احتمالاً شما می توانید در**大 model 的单次 forward pass**در تمام 5 موقعیت ها، بهترین تعادل را قبول می کنم

لاویاتان٬کالای٬ماتیاس ((2023,سرعت تعبیر از ترانسفارمر ها از طریق کدگذاری حدس زدنی) از طریق یک قبول / رد巧妙规则精确实现这一点,该规则保留样本分布目标模型──相同输出分布,速度提升 2-4x──

## 概念

### 双 مدل  تنظیم

- **Target model** `M_p`شما واقعا می خواهید از مدل متوسط استفاده کنید`p(x)`
- **Draft model** `M_q`:小型、快速、质量较低的模型―― توزیع:`q(x)`✿小 5-30x✿

هر مرحله:

1. طرح مدل autoregressively 提议 `K`个 توکن:`x_1, x_2, ..., x_K ~ q`
2. مدل هدف برای همه`K+1`个位置并行运行  یک بار پیش رو گذر، برای هر پیشنهاد Token 生成 `p(x_k)`
3. 按下面修改后的拒绝-样本取 规则从左到右接受/拒绝 每个代币――接受最长匹配前──
4. اگر هر توکن مورد رد قرار گیرد، از توزیع اصلاحات بعد از تعویض، توکن را جایگزین نمی کند.`p(· | x_1...x_K)`采样一个奖金标签──

اگر پروژه با هدف کاملاً مطابقت داشته باشد، شما هر بار به سمت هدف می توانید 1 تاکن K+1 بدست آورید. اگر پروژه در موقعیت 1 اشتباه باشد، شما فقط می توانید 1 تاکن بدست آورید.

###  精确性规则

تخميناتي کليد کردن**在 distribution 上可证明等价于从 p 采样**❖ قواعد رد:

```
For each drafted token x_t:
    r ~ Uniform(0, 1)
    if r < p(x_t) / q(x_t):
        accept x_t
    else:
        sample replacement from residual: (p - q)+ / ||(p - q)+||_1
        stop
```

در میان آنها`(p - q)+`نشان دادن نقطه ی فرق ارزش.`p ≈ q`) , قبول  نزدیک 1 ٬ وقتی آنها متفق نیستند , توزیع باقی مانده می شود ساخته شده است , تا نمونه کامل  هنوز هم دقیق اطاعت`p`

**Greedy 情况。**برای نمونه گیری دمای 0 فقط باید بررسی شود`argmax(p) == x_t`اگر بله، قبول کن،اگر نه،输出`argmax(p)`و متوقف نشد

### 期望 سرعت

اگر نرخ پذیرش طرح مدل Token 级 باشد`α`,则每次目标前进通过 生成的期望令牌 数为:

```math
\mathbb{E}[\text{tokens}] = \frac{1 - \alpha^{K+1}}{1 - \alpha} \qquad K = \text{draft length}, \ \alpha \in [0, 1]
```

وقتی`α = 0.8, K = 4`:`(1 - 0.8^5)/(1 - 0.8) = 3.36`个 टोकن هر بار جلو. 个目标前的成本大约是 `cost_q * K + cost_p`(K 个 طرح مرحله 加一次 هدف تایید)`cost_p >> cost_q * K`,تراوتوپت سرعت افزايش نسبت`3.36× / 1 = 3.36×`

تنها پارامتر واقعی اینه`α`، کاملاً بستگی به هماهنگی طرح-هدف دارد.

### 训练 طرح:آغاز

随机的小模型会成为非常差的草案―― استاندارد شیوه این است که از هدف تزریق:

1. 选择一个小建筑(70B هدف برای 1B,7B هدف برای 500M)
2. در مقیاس بزرگ در متن语料 روی راه اندازی مدل هدف؛ ذخیره توزیع های بعدی توکن آن
3. استفاده از KL انحراف  آموزش طرح، به جای تطابق هدف توزیع حقیقت زمینی)

نتیجه اینه:`α`در کدهای بالا معمولا 0.6-0.8، در چت های زبان طبیعی بالا 0.7-0.85...

### ارگل:تعداد درخت + استفاده مجدد از ویژگی

Li、Wei、Zhang、Zhang(2024,EAGLE: نمونه گیری حدس زدایی نیاز به بازبینی ویژگی عدم اطمینان) مشاهده کنید استاندارد رمزگذاری حدس زدایی 中的两个低效点:

1. طرح                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             
2. طرح 输出一条线性链── اگر طرح 能输出一个候选人 *tree*((每个节点有多个猜测),目标的单次前进通过就可以通过树注意面具并行验证多条候选人路径,并选择最长接受的分支──

تغییر Eagle-1:
- مسودۀ ورودی = هدف در موقعیت t، نه توکن های خام.
- طرح معماری = 1 个变压器 decoder layer ((不是独立的小模型) ⋅
- محصول = هر عمق وجود دارد K = 4-8 个候选人,عمق 为 4-6 درخت.

EAGLE-2(2024) شامل حرکت درخت topology: در طرح نامشخص موقعیت, درخت 变宽; در طرح خود اعتماد موقعیت, درخت 保持较窄; در صورت افزایش هزینه تایید افزایش `α_effective`

عقاب 3 ((لی و همکارانش 2025,EAGLE-3: مقیاس کردن سرعت گیری درگیری مدل های زبان بزرگ از طریق تست زمان آموزش) وابستگی ویژگی های سطح بالا ثابت را از بین برد، و با استفاده از طرح آموزش جدید تست زمان شبیه سازی از دست دادن، یعنی اجازه دهید طرح در مقایسه با محصول توزیع زمان آزمون هدف، نه در توزیع آموزش اجباری معلم آموزش بالا آموزش آموزش. نرخ پذیرش از 0.75 ((EAGLE-2) به 0.82 ((EAGLE-3) ، نرخ پذیرش از 3.0 تا 4.5 افزایش می یابد. این اعداد از یک ساختار واحد است. نرخ پذیرش واقعی بستگی به مجموعه مدل ها، ساختار و همچنین توزیع جریان: مرحله 10 · 15 اشاره شده است.

### بررسی توجه درختان

时草案 输出树 时,目标模型 使用 **tree attention mask**در یک گذرگاه پیشروی واحد تایید کنید آن. ماسک توجه درخت یک ماسک عللتی است که توپولوژی درخت را کدگذاری می کند نه ساختار خالص خطی. هر توکن فقط به اجداد آن در درخت می رسد.

```
        root
       /    \
      a      b
     / \    / \
    c  d   e   f
```

اگه`a, b`کاندیداهای اولین نمره رقابت هستند`c, d, e, f`در این حالت، تمام شش موقعیت می توانند در یک گذرگاه پیشروی در میان تایید شوند.

### چه وقت موثر و چه وقت بی اثر است

**有效：**
- چت / تکمیل, و文本可预测(کد、常见 انگلیسی、 ساختاری output)`α`高♪
- کدگذاری 阶段有未使用GPU compute 的设置(مرحله محدود به حافظه) ―― طراحی درخت استفاده می شود FLOPs。

**无效 / 没有收益：**
- 高随机性输出(تعداد بالا نوشتن خلاق)`α`به سمت`1/|vocab|`پایین اومده
- 非常高 concurrency                                                                                                                                                                                                                                                             
- مدل های هدف بسیار کوچک، در حال حاضر طرح نیست خیلی کوچک.

گروه تولیدی معمولا گزارش می دهند چت بالا 2-3x سرعت ساعت دیواری، نسل کد بالا 3-5x، و نوشتن خلاق بالا نزدیک به صفر.


```figure
speculative-decoding
```

## ساختش

`code/main.py`:

- یک راهنمای تحقق`speculative_decode(target, draft, prompt, K, temperature)`, آن را تحقق دقیق رد 规则,并验证 آن را حفظ هدف توزیع ((کل تجربی < 0.01 در مقابل نمونه گیری هدف ساده)
- یک درخت طرح سبک عقاب، با استفاده از شاخه های بالا P 构建 درخت عمق K
- يه سازنده ماسک توجه درخت، براي تاييد کننده پيدا کردن الگوي درست علتي
- یک هربنای نرخ پذیرش، در LM کوچک 上运行两者(از هدف GPT-2-متوسط یک GPT-2- کوچک)

```python
def speculative_step(p_target, q_draft, K, temperature=1.0):
    """One round of speculative decoding. Returns list of accepted tokens."""
    # 1. Draft K tokens
    draft_tokens = []
    q_dists = []
    state = draft_state_init()
    for _ in range(K):
        probs = softmax(q_draft(state) / temperature)
        t = np.random.choice(len(probs), p=probs)
        draft_tokens.append(t)
        q_dists.append(probs)
        state = draft_step(state, t)

    # 2. Target computes p at every drafted position + 1 extra
    p_probs_all = target_forward_batched(p_target, draft_tokens, temperature)

    # 3. Accept/reject left-to-right
    accepted = []
    for k, tok in enumerate(draft_tokens):
        r = np.random.uniform()
        if r < p_probs_all[k][tok] / q_dists[k][tok]:
            accepted.append(tok)
        else:
            residual = np.maximum(p_probs_all[k] - q_dists[k], 0)
            residual /= residual.sum()
            accepted.append(np.random.choice(len(residual), p=residual))
            return accepted
    # 4. All K accepted → sample bonus token from target
    accepted.append(np.random.choice(len(p_probs_all[-1]), p=p_probs_all[-1]))
    return accepted
```

## استفاده کن

- **vLLM**و**SGLang**提供一等 تخميناتي رمزنگاري 支持── پرچم:`--speculative_model``--num_speculative_tokens`✿ ✿ ✿ ✿ ✿ ✿`--spec_decoding_algorithm eagle`پرچم حمایت می کنه
- **NVIDIA TensorRT-LLM**درختان مادوسا و عقاب
- **Reference draft models**:`Qwen/Qwen3-0.6B-spec`(برای استفاده از طرح های Qwen3-32B)`meta-llama/Llama-3.2-1B-Instruct-spec`(برای استفاده از طرح های 70B)
- **Medusa heads**(Cai et al. 2024,Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads): استفاده از مدل طرح نیست، بلکه در هدف خود اضافه کردن K 个并行 پیش بینی های دارد.

## تحویلش بده

本课会产出 `outputs/skill-speculative-tuning.md`,این یک مهارت برای تجزیه و تحلیل بار کاری مدل هدف است,并选择:مشروع مدل, K(متین مسود) √ عرض درخت, درجه حرارت,以及何时倒退到平凡解码.

## تمرین

1. 实现精确拒绝 规则并进行实证验证──通过 `speculative_decode`و نمونه گیری هدف ساده 分别运行 10K نمونه ها محاسبه کنید دو توزیع خروجی 间电视距――应小于0.01――

2. 计算 سرعت 公式。给定固定 `α`و`K`, نقشه برداری هر بار هدف-پیش از انتظار Token تعداد--- پیدا کردن$\alpha \in \lbrace 0.5, 0.7, 0.9 \rbrace$时的最优 $K$

3. 訓練 یک طرح کوچک ٬ یک هدف 124M GPT-2 را بگیرید و 100M توکن ها را بالا ببرید ٬ با استفاده از KL loss destill یک طرح 30M GPT-2٬`α`❖ انتظار: 0.6-0.7

4. 实现 طراحی درخت به سبک EAGLE。 استفاده نکنید از زنجیره، بلکه اجازه دهید طراحی در هر عمق 输出 top-3 شاخه¬ها。 ساخت ماسک توجه درخت。验证 هدف 接受最长正确 شاخه¬ها

5. 测量 failure modes──在温度=1.5(高随机性) 下运行 猜测式解码──展示 α 崩塌,并且由于 مسودات پیش نویس,该算法比简单解码更慢──

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|-----------------|------------------------|
| Target model | “大 model” | 你想从中采样的缓慢、高质量 model（p distribution） |
| Draft model | “speculator” | 小型、快速 predictor（q distribution）；小 5-30x |
| K / draft length | “Look-ahead” | 每次 verify pass 推测的 Token 数 |
| α / acceptance rate | “Hit rate” | draft 提议被接受的每 Token 概率 |
| Exact rejection rule | “accept test” | 保留 target distribution 的 r < p/q 比较 |
| Residual distribution | “修正后的 p-q” | (p - q)+ / ||(p - q)+||_1，rejection 时要从中采样的 distribution |
| Tree drafting | “Branching speculation” | Draft 输出候选 tree，并用 tree-structured attention mask 在一次 pass 中 verify |
| Tree attention mask | “Topological mask” | 编码 tree topology 的 causal mask，使每个 node 只 attend 到它的 ancestors |
| Medusa heads | “Parallel heads” | target 自身上的 K 个额外 prediction heads；没有独立 draft model |
| EAGLE feature reuse | “Hidden-state draft” | Draft input 是 target 的最后 hidden state，而不是 raw tokens，从而缩小 draft |
| Test-time simulation loss | “EAGLE-3 training” | 在匹配 target test-time distribution 的输出上训练 draft，而不是 teacher forcing |

## 延伸阅读

- [Leviathan, Kalai, Matias, 2023 — "Fast Inference from Transformers via Speculative Decoding"](https://arxiv.org/abs/2211.17192)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            
- [Chen, Borgeaud, Irving et al., 2023 — "Accelerating Large Language Model Decoding with Speculative Sampling"](https://arxiv.org/abs/2302.01318) DeepMind  论文
- [Cai, Li, Geng, Wang, Wang, Zhu, Dao, 2024 — "Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads"](https://arxiv.org/abs/2401.10774) طرح مدل  طرح های متوازکی 
- [Li, Wei, Zhang, Zhang, 2024 — "EAGLE: Speculative Sampling Requires Rethinking Feature Uncertainty"](https://arxiv.org/abs/2401.15077) استفاده مجدد از ویژگی ها و طرح درختان
- [Li et al., 2024 — "EAGLE-2: Faster Inference of Language Models with Dynamic Draft Trees"](https://arxiv.org/abs/2406.16858) 动态 توپولوژی درختان
- [Li et al., 2025 — "EAGLE-3: Scaling up Inference Acceleration of Large Language Models via Training-Time Test"](https://arxiv.org/abs/2503.01840) زمان قطار- زمان آزمون- زمان مطابقت
- [Fu, Haotian, Peng et al., 2024 — "Break the Sequential Dependency of LLM Inference Using Lookahead Decoding"](https://arxiv.org/abs/2402.02057) رمزنگاری جیکوبی/لوکه هید، یک جایگزین برای غیر نیاز به اسپکلوتر
