# تخمينات رمزنگاري  مسودات ٬ تایید ٬ تکرار

> رمزنگاری خودکار در یک خط است. هر توکن باید منتظر یک توکن باشد. رمزنگاری حدس زدنی این زنجیره را شکسته است. یک مدل ارزان قیمت در یک مرحله پیش از توکن ها، یک مدل گران قیمت در یک مرحله پیش از توکن ها را تایید می کند.

**Type:** Build
**Languages:** Python, Rust
**先修要求:**مرحله 7 · 07 (GPT LM علل) ، مرحله 7 · 12 (KV Cache & Flash Attention)
**Time:** ~60 minutes

## 问题

یک 70B LLM در H100 上采采样一个代币 需要约30ms──一个3B草案模型 需要约3ms──如果让3B草案 提前生成5个代币,然后让70B *只运行一次*来验证这5个代币,总耗时就是$5 \times 3 + 30 = 45$ms، بیشترین 5 تاکن قابل قبول است و تولید مستقیم نیاز دارد`5×30 = 150 ms` یہی است نقطه کامل فروش رمزنگاری حدس زدنی: با استفاده از مقدار کمی اضافی حافظه GPU (مودل مسود) در عوض 24× کم تر تاخیر رمزنگاری شده

关键在于必须保留分布──Leviathan et al. (2023) و همچنین Chen et al. 同期提出的 حدس زدنی نمونه گیری تضمین تولید تسلسل با توزیع مدل های بزرگ در زمان تولید تک**完全相同**✿ هیچ کس با کیفیت نیست✿ فقط سریع تر

تا سال 2026، چهار دسته از طرح های تایید کننده

1. **Vanilla speculative (Leviathan 2023)。**独立草案 مدل ((مثلاً Llama 3 1B) + تایید کننده ((مثلاً Llama 3 70B) 』
2. **Medusa (Cai 2024)。**در تایید کننده بالا اضافه کردن چندین سر رمزگذاری،并行预测位置 `t+1..t+k`❖ نیازی به مدل طرح مستقل ندارد
3. **EAGLE family (Li 2024, 2025)。**复用验证器 پنهان حالت 轻量草案; پذیرش نرخ نسبت به وانیل 更接近;典型为 34×。
4. **Lookahead decoding (Fu 2024)。**تکرار جیکوبی؛ کاملاً نیازی به مدل طرح ندارد.

هر دسته از تولیدات در سال 2026 به طور متضمن ارائه دهنده های تخفیف دهنده ای هستند.

## 核心概念

### 核心算法

给定一个验证器 $M_q$و یک طرح ارزان تر$M_p$:

1. .$x_1 \ldots x_k$برای پیشگویی از "دیکوډ شده"
2. **Draft**: استفاده$M_p$به طور مستقل 提议 $d_{k+1}, d_{k+2}, \ldots, d_{k+N}$,对应 طرح احتمالات 为 $p_1 \ldots p_N$
3. **并行 verify**: در$x_1 \ldots x_k, d_{k+1}, \ldots, d_{k+N}$اونم يه بار هم مياد$M_q$، موقعيت رو بدست آور$k+1 \ldots k+N+1$احتمالات تایید کننده$q_1 \ldots q_{N+1}$
4. **从左到右 accept/reject 每个 draft token**: برای هرکس$i$، به احتمال زیاد$\min(1, q_i(d_i) / p_i(d_i))$قبول می کنم
5. در موقعیت$j$اولین رد: از پس از بازگشت به یک شکل توزیع "بقایای"$(q_j - p_j)_+$ 中采样$t_j$$j$بعد همه طرح ها رد شدند
6. اگه همه شون باشه$N$قبول شد: از$q_{N+1}$采样一个额外标志 $t_{N+1}$(توکن پاداش رایگان)

توزیع باقیمانده این تکنیک این است که توزیع خروجی و خروجی را با$M_q$از نظر ریاضیات کاملاً متفق

### چه تصميم گرفتي که سرعت بگيري؟

.$\alpha$= نرخ پذیرش انتظارات هر طرح توکن$c$= نسبت هزینه های طرح به بررسی کننده:

- نسل ساده اي هر توکن يه بار به يه مدل بزرگ زنگ ميزنه
- وقتی$\alpha$خیلی وقته، هر هفته حدس میزنم$(1 - \alpha^{N+1}) / (1 - \alpha) \approx 1/(1-\alpha)$个代币 需要1次大型调用――

در$\alpha = 0.75$و$N = 5$时,典型经验法则是:خدمت مدل بزرگ 减少 3×──草案 هزینه 5× ارزان──总体墙钟 约下降 2.5×──

**$\alpha$ 取决于：**

- میزان نزدیک بودن به پروژه تایید کننده٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬$\alpha$
- استراتژی رمزگذاری:$\alpha$高── نمونه گیری دمای:更难匹配; پذیرش 下降──
- نوع کار: کود و ساختاری: قبول بیشتر (more)

### مدوسا  没有草案 مدل 草案

مادوسا با تایید کننده بالا از اضافه کردن خروجی سر . جایگزین طرح مدل .`t`:

```
shared trunk → hidden h_t
    ├── head_0: predict token at t+1  (standard LM head)
    ├── head_1: predict token at t+2
    ├── head_2: predict token at t+3
    ├── head_3: predict token at t+4
```

هر سر 输出自己的logits.                                                                                                                                                                                                                                                           

优点:没有第二个模型──缺点: افزایش پارامترهای قابل آموزش؛ نیاز به یک مرحله تنظیم دقیق تحت نظارت است 阶段(约1B Token); میزان پذیرش 比使用优秀草案的 vanila 略低──

### قارت  通过复用 پنهان حالت 获得更好的草案

EAGLE-1/2/3 (Li et al., 20242025) مدل مسود را برای یک ترانسفورمور بسیار کوچک طراحی می کند، معمولاً 1 لایه) ، حالت پنهان آخرین لایه وارد کننده است. به دلیل اینکه مسود می تواند ویژگی های تایید کننده را ببیند، پیش بینی آن با توزیع خروجی تایید کننده به شدت مرتبط است. نرخ پذیرش از حدود 0.6 ((فانیلا)) به 0.85 افزایش می یابد.

EAGLE-3 (2025)  به دنبال ادامه انتخاب در درخت پیوست.

### رقص KV

بررسی می شود$N$个草案令牌 在一次前进通中给验证器──这将将验证器的KV缓存扩展$N$项──اگر برخی از طرح ها رد شوند، شما باید به طول پیش فرض پذیرفته شده برگردید.

生产实现 `--speculative-model`、TensorRT-LLM's LookaheadDecoder) از طریق خرس KV buffers 处理 this thing──先写入,接受时再 commit──概念上不难,但细节很繁──


```figure
draft-verify-tokens
```

## ساختش

见 `code/main.py`◊ ما با استفاده از زیر: ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊ ◊                                                                                                                                       

- یک "نموذج بزرگ"، این در توزیع دست نوشته است تعیین کننده نرم (تا بتوانیم ریاضیات پذیرش را تجزیه و تحلیل کنیم)
- يه "نمونه مسوده" ، اين يه نسخه از مدل بزرگه
- یک حلقه پذیرش / رد، تولید با نمونه گیری مستقیم توزیع حاشیه ای مشابه است.

### 步骤1: مرحله رد

```python
def accept_or_reject(q_prob, p_prob, draft_token, u):
    ratio = q_prob / p_prob if p_prob > 0 else float("inf")
    return u < min(1.0, ratio)
```

`u`يه عدد تصادفي همگوني هست`q_prob`این یک تایید کننده برای احتمال توکن طراحی شده است.`p_prob`概率 مدل مسودۀ. نظریه لیویاتان نشان می دهد که این تصمیم برنولی به علاوه رد از نمونه های باقیمانده می تواند توزیع تایید کننده را به شدت حفظ کند.

### 步骤 2: توزیع باقیمانده

```python
def residual_dist(q, p):
    raw = [max(0.0, qi - pi) for qi, pi in zip(q, p)]
    s = sum(raw)
    return [r / s for r in raw]
```

از هر عنصر`q`          `p`، ارزش منفی را به صفر ببندد، سپس دوباره به همگامیت برگردد.

### مرحله 3: یک مرحله حدس زدنی

```python
def spec_step(prefix, q_model, p_model, N, rng):
    drafts = []
    p_probs = []
    ctx = list(prefix)
    for _ in range(N):
        p_dist = p_model(ctx)
        d = sample(p_dist, rng)
        drafts.append(d)
        p_probs.append(p_dist[d])
        ctx.append(d)

    q_dists = [q_model(prefix + drafts[:i]) for i in range(N + 1)]

    for i, d in enumerate(drafts):
        u = rng.random()
        q_prob = q_dists[i][d]
        p_prob = p_probs[i]
        if u < min(1.0, q_prob / p_prob if p_prob > 0 else float("inf")):
            prefix = prefix + [d]
        else:
            res = residual_dist(q_dists[i], p_model(prefix))
            prefix = prefix + [sample(res, rng)]
            return prefix
    prefix = prefix + [sample(q_dists[N], rng)]
    return prefix
```

接受五个 → 一个奖金 → 一次验证通过 生成六个代币――

### مرحله 4: اندازه گیری نرخ پذیرش

در طرح های مختلف با کیفیت 水平下运行 10,000 个投机步骤――绘制 پذیرش نرخ با طرح 和验证گر تقسیم بین KL تفاوت های رابطه―― شما باید ببینید واضح روابط یک调――

### مرحله 5: برآورد توزیع قیمت

 تجربی:حلقات حدس زدنی 生成的Token 直方图应匹配直接从验证器采样得到的直方图――这是实践中的Leviathan نظریه――Chi-square test 会确认差异在样本错误范围内――

## استفاده کن

تولید:

```bash
# vLLM with EAGLE
vllm serve meta-llama/Llama-3.1-70B-Instruct \
    --speculative-config '{"method": "eagle", "model": "/models/llama-3.1-eagle-70b", "draft_tensor_parallel_size": 1, "num_speculative_tokens": 5}'

# vLLM with vanilla draft model
vllm serve meta-llama/Llama-3.1-70B-Instruct \
    --speculative-config '{"method": "draft_model", "model": "meta-llama/Llama-3.2-1B-Instruct", "num_speculative_tokens": 5}'
```

تا سال 2026، TensorRT-LLM دارای سریع ترین مسیر مدیسا است.`faster-whisper`براي "سپر بزرگ" "بنده هاي پيش فرضي"

**选择 draft：**

| Strategy | 何时选择 | Speedup |
|----------|--------------|---------|
| Vanilla draft (1B/3B Llama family) | 快速 prototype，无需 training | 1.8–2.3× |
| Medusa heads | 你可以 fine-tune verifier | 2–3× |
| EAGLE-2 / 3 | Production，最高速度 | 3–4× |
| Lookahead | 无 draft、无 training、无额外 params | 1.3–1.6× |

**什么时候不要 spec-decode：**

- فقط تولید 15 个 توکن های نسل یکسلسلانی.
- 极具创意 / نمونه گیری دمای بالا$\alpha$会下降)
- استفاده های محدود به حافظه (مودل طرح 会增加 VRAM)

## تحویلش بده

见 `outputs/skill-spec-decode-picker.md`◊ این مهارت 会为新推断工作负荷 选择一种投机式解码策略 (香/梅杜萨//) و تنظیم پارامترهای (N、草稿温度) ◊

## تمرین

1. **Easy。**运行 `code/main.py` تایید در 50,000 توکن بالا، توزیع توکن های حدس زدنی با توزیع نمونه مستقیم تایید کننده مطابقت دارد، و p chi-square > 0.05 
2. **Medium。**برای$\alpha = 0.5, 0.7, 0.85$, نقشه سرعت بندی ((( هر بار بزرگ مدل پیش رو$N$           $\alpha$بهترین ها$N$▽                                                                                                                                                                                                                                                              $(1 - \alpha^{N+1}) / (1 - \alpha)$◊)
3. **Hard。**实现 یک کوچک Medusa:取 درس 14 را به عنوان GPT، اضافه کنید 3 个额外 LM heads,分别预测位置 t+2、t+3、t+4──
4. **Hard。**实现 rollback: از یک پیشگویی 10 توکن KV cache 开始,入 5 个草案代币,模拟在位置 3 رەت化――验证下一轮代时你的缓存 读取结果正确匹配 "پیشگویی + اولین 2 طرح پذیرفته شده"――

## 关键术语

| Term | 人们怎么说 | 实际含义 |
|------|-----------------|-----------------------|
| Draft model | “便宜的那个” | 一个更小的模型，用于提出候选 Token；通常比 verifier 便宜 10–50×。 |
| Verifier | “大的那个” | 我们要保留其分布的目标模型；每个 speculative step 运行一次。 |
| Acceptance rate ($\alpha$) | “draft 有多常对” | verifier 接受 draft 的 per-token probability。典型为 0.7–0.9。 |
| Residual distribution | “rejection fallback” | 归一化后的 `(q - p)_+`；rejection 时从这里采样可保留 verifier 的分布。 |
| Bonus token | “免费的那个” | 当全部 N 个 draft 被接受时，从 verifier 的 next-step distribution 再采样一个。 |
| Medusa | “Draft-less speculative” | verifier 上的多个 LM heads 并行预测位置 t+1..t+k。 |
| EAGLE | “Hidden-state draft” | 以 verifier last-layer hidden states 为条件的 tiny transformer draft。 |
| Lookahead decoding | “Jacobi iteration” | 使用 fixed-point iteration 的 self-speculation；没有 draft model。 |
| Tree attention | “一次 verify 多个候选” | 同时考虑多个 draft continuations 的 branching verification。 |
| KV rollback | “撤销 rejected drafts” | Scratch KV buffer；接受时 commit，reject 时 discard。 |

## 延伸阅读

- [Leviathan, Kalman, Matias (2023). Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192) 核心算法与等式定理。
- [Chen et al. (2023). Accelerating Large Language Model Decoding with Speculative Sampling](https://arxiv.org/abs/2302.01318) 同期提出;清晰的 برنولی-رفض 证明。
- [Cai et al. (2024). Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads](https://arxiv.org/abs/2401.10774) مدوسا 论文;درخت توجه 验证。
- [Li et al. (2024). EAGLE: Speculative Sampling Requires Rethinking Feature Uncertainty](https://arxiv.org/abs/2401.15077) EAGLE-1؛ بر اساس پیش نویس شرایط پنهان
- [Li et al. (2024). EAGLE-2: Faster Inference of Language Models with Dynamic Draft Trees](https://arxiv.org/abs/2406.16858) ارگله-2؛عمق درختان دینامیک
- [Li et al. (2025). EAGLE-3: Scaling up Inference Acceleration of Large Language Models via Training-Time Test](https://arxiv.org/abs/2503.01840) ارگل-3
- [Fu et al. (2024). Break the Sequential Dependency of LLM Inference Using Lookahead Decoding](https://arxiv.org/abs/2402.02057)نگاه کن، بدون طرح روش
- [vLLM docs — Speculative Decoding](https://docs.vllm.ai/en/latest/features/spec_decode.html)                                                                                                                                                                                                                                                              
- [SafeAILab / EAGLE reference implementation](https://github.com/SafeAILab/EAGLE)                                                                                                                                                                                                                                                              
