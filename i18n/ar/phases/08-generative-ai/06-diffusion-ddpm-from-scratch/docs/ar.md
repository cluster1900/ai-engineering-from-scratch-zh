# نماذج التوزيع  DDPM من الصفر

> هو ((جين、 آبيل ((2020) أعطى هذا المجال صيغة لا يمكن التخلي عنها‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 3 · 02 (Backprop), Phase 8 · 02 (VAE)
**Time:** ~75 分钟

## المشكلة

أنت تريد واحدة للاستخدام$p_{\text{data}}(x)$عينة. غان سوف تلعب لعبة منخفضة في التوزيع بشكل متكرر. VAEs سوف تلعب من المعدل القاسية.$\log p(x)$الحدود السفلية ((لذا لديك احتمالات) ، وكذلك (ج) نموذجات من نوعية SOTA المتناسبة

سوهل-ديكسشتاين وآخرون (2015) أعطى النتائج النظرية: تحديد سلسلة ماركوف للضوضاء الغوسية تدريجياً$q(x_t \mid x_{t-1})$,并训练一个逆链 $p_\theta(x_{t-1} \mid x_t)$إلى التنمر. هو، جين، آبيل (2020) عرض الخسارة يمكن تبسيطها إلى صف واحد  预测 noise  并整理数学.2020 عام هو لا يزال فضولية.2021 عام تولدت state-of-the-art عينات.2022 عام أصبح مستقر الانتشار.2026 عام هو الجودة الأساسية.

## المفهوم

![DDPM: forward noise, reverse denoise](../assets/ddpm.svg)

**Forward process $q$.**في$T$个小步骤中加入 غاوسيان الضوضاء.

```math
q(x_t \mid x_0) = \mathcal{N}\left( \sqrt{\bar{\alpha}_t} \cdot x_0, (1 - \bar{\alpha}_t) \cdot I \right)
```

من بينهم$\bar\alpha_t = \prod_{s=1}^{t} (1 - \beta_s)$, على التكافؤ$\beta_t$جدول أعمالك$\beta_t$في$T=1000$الخطوات من 1e-4 إلى 0.02                                                                                                                                                                                                                                                           $x_T$سأقترب$\mathcal{N}(0, I)$.

**Reverse process $p_\theta$.**تعلم شبكة عصبية$\epsilon_\theta(x_t, t)$,预测被加入的噪音──给定 $x_t$,按下式 تعبير:

```math
x_{t-1} = \frac{1}{\sqrt{\alpha_t}} \cdot \left( x_t - \frac{\beta_t}{\sqrt{1 - \bar{\alpha}_t}} \cdot \epsilon_\theta(x_t, t) \right) + \sigma_t \cdot z
```

من بينهم$\sigma_t$أَوْ هو$\sqrt{\beta_t}$هذا التعبير سيء جداً، لكنه مجرد رقم$q(x_{t-1} \mid x_t, x_0)$في حالة طلب الحل$x_{t-1}$,并用 ضجيج التنبؤ التقدير 替换 $x_0$.

**Training loss.**

```math
L_{\text{simple}} = \mathbb{E}_{x_0, t, \epsilon} \left[ \left\lVert \epsilon - \epsilon_\theta\left( \sqrt{\bar{\alpha}_t} \cdot x_0 + \sqrt{1 - \bar{\alpha}_t} \cdot \epsilon, t \right) \right\rVert^2 \right]
```

من البيانات في العينة$x_0$, إختار واحداً$t$, العينة$\epsilon \sim \mathcal{N}(0, I)$، عبر الشكل المغلق$x_t$,并对噪音做回归──一个损失,没有最小x,没有KL,没有重组技巧──

**Sampling.**من$x_T \sim \mathcal{N}(0, I)$بدأت$t = T$حتى 1 代 الخطوة العكسية.

## لماذا يعمل

ثلاثى直觉:

1. **Denoising is easy; generating is hard.**في$t=T$البيانات هي ضوضاء نقية .الشبكة يجب أن تحل مشكلة بسيطة$t=0$،الشبكة تحتاج فقط إلى تنظيف بضع بكسلات$t$، مشكلة صعبة ، ولكن الشبكة سوف تحصل على العديد من التدرج من نفس مجموعة من الوزن من كل مستوى الضوضاء.

2. **Score matching in disguise.**(Vincent(2011) دليل,预测 ضجيج等价格估计 $\nabla_x \log q(x_t \mid x_0)$,也就是 *score*──العكس SDE استخدام هذا النقطة 沿 كثافة تراجع 上行  一次被引导的随机走,走向高概率地区──

3. **The ELBO reduces to simple MSE.**الحدود السفلى المتغيرة الكاملة في كل خطوة زمنية مدينة واحدة KL المفهوم. استخدام DDPM المعلمات، هذه المفهومات KL سوف تسهيل لتقديم معدل محدد من التنبؤات الضوضاء MSE؛ كيف يذهب بعيدا عن المعاملات (((ادعى لها سائل الخسارة) ، الجودة عكس ذلك * تحسين* 已


```figure
diffusion-denoise
```

## بناءها

`code/main.py`实现 a 1-D DDPM──Data هو مزيج من وضعين──net هو نوع صغير من MLP، استقبالي $(x_t, t)$ليس输出 المتوقع الضجيج. تدريب هو خط الخسارة.

### الخطوة الأولى: الجدول الزمني المسبق (الشكل المغلق)

```python
betas = [1e-4 + (0.02 - 1e-4) * t / (T - 1) for t in range(T)]
alphas = [1 - b for b in betas]
alpha_bars = []
cum = 1.0
for a in alphas:
    cum *= a
    alpha_bars.append(cum)
```

### الخطوة الثانية: العينة`x_t`في إطلاق واحد

```python
def forward_sample(x0, t, alpha_bars, rng):
    a_bar = alpha_bars[t]
    eps = rng.gauss(0, 1)
    x_t = math.sqrt(a_bar) * x0 + math.sqrt(1 - a_bar) * eps
    return x_t, eps
```

### الخطوة الثالثة: خطوة تدريبية واحدة

```python
def train_step(x0, model, alpha_bars, rng):
    t = rng.randrange(T)
    x_t, eps = forward_sample(x0, t, alpha_bars, rng)
    eps_hat = model_forward(model, x_t, t)
    loss = (eps - eps_hat) ** 2
    return loss, gradient_step(model, ...)
```

### الخطوة الرابعة: أخذ العينات العكسية

```python
def sample(model, alpha_bars, T, rng):
    x = rng.gauss(0, 1)
    for t in range(T - 1, -1, -1):
        eps_hat = model_forward(model, x, t)
        beta_t = 1 - alphas[t]
        x = (x - beta_t / math.sqrt(1 - alpha_bars[t]) * eps_hat) / math.sqrt(alphas[t])
        if t > 0:
            x += math.sqrt(beta_t) * rng.gauss(0, 1)
    return x
```

بالنسبة لمشكلة 1D 40 خطوة زمنية و 24 وحدة MLP، فإنها حوالي 200 عصر

## تكييف الوقت

ويبدو أنّه يُحدّث عن خطوة زمنية.

- **Sinusoidal embedding.**类似 محول تحويل المواقع$\text{embed}(t) = [\sin(t/\omega_0), \cos(t/\omega_0), \sin(t/\omega_1), \ldots]$❖ تم إرسالها إلى الملفات المباشرة، والبث إلى شبكة الإنترنت
- **Film / group-norm conditioning.**في كل بلوك 中把 إضافة مشروع 为 لكل قناة نطاق/تجاه

نعـز كـود الألعـاب استخدام الصـنـاعيـة → المـختصـة.

## الفخاخ

- **Schedule matters a lot.**خطية$\beta$هو DDPM الافتراضي، ولكن جدول التخطيطات ((نيكل و دريوال، 2021) في نفس الحساب
- **Timestep embedding is fragile.**ضعها خامة$t$作为浮游 传入对玩具 1-D 可行,但对图像会失败;始终使用正确嵌入──
- **V-prediction vs ε-prediction.**على النظام الضيق جداً أو جداً كبيرة$\epsilon$很差──V-تنبؤ$v = \alpha \cdot \epsilon - \sigma \cdot x$) أكثر استقرارًا ؛ SDXL、SD3 وFlux 都使用它──
- **Classifier-free guidance.**الإستفسار 时,同时计算 مشروط 和 غير مشروط $\epsilon$ثم$\epsilon_{\text{cfg}} = (1 + w) \cdot \epsilon_{\text{cond}} - w \cdot \epsilon_{\text{uncond}}$، من بينهم$w \approx 3\text{-}7$الدروس الثامنة والثامنة
- **1000 steps is a lot.**إنتاج باستخدام DDIM ((20-50 خطوة)、DPM-Solver ((10-20 خطوة) أو التقطير ((1-4 خطوة)。 انظر الدروس 12。

## استخدمها

| Role | Typical stack in 2026 |
|------|-----------------------|
| Image pixel-space diffusion (small, toy) | DDPM + U-Net |
| Image latent diffusion | VAE encoder + U-Net or DiT (Lesson 07) |
| Video latent diffusion | Spatiotemporal DiT (Sora, Veo, WAN) |
| Audio latent diffusion | Encodec + diffusion transformer |
| Science (molecules, proteins, physics) | Equivariant diffusion (EDM, RFdiffusion, AlphaFold3) |

التوزيع هو العمود الفقري العام التوليدي. تناغم التدفقات. الدروس 13 هي المتنافسة في 2024-2026 ، في نفس الجودة.

## أرسله

保存 `outputs/skill-diffusion-trainer.md`مهارة 接收数据集 + حساب ميزانية,并输出:جدول زمني(خط/كوزين/سيغمويد) هدف التنبؤ(ε/v/x) عدد الخطوات、قيادة النطاق、عائلة العينات 和 بروتوكول تقييم‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬

## التمارين

1. **Easy.**في`code/main.py`中把 T من 40 改到10  جودة العينة ((نظرية النتائج البصرية) كيف تتغير؟
2. **Medium.**من التنبؤ ε 切换到 v-prediction──重新推导逆步──比较最终样本质量──
3. **Hard.**添加 تصنيفية مجانية توجيهات ∙ 以 علامة الفئة $c \in \lbrace 0, 1 \rbrace$ولهذا السبب، في التدريب، 10٪ من الوقت ينزلق، ويتم استخدامها في العينات.$\epsilon = (1+w) \cdot \epsilon_{\text{cond}} - w \cdot \epsilon_{\text{uncond}}$ قياس$w = 0, 1, 3, 7$时的条件模式 ضربات معدلات

## الشروط الرئيسية

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Forward process | “Adding noise” | 固定 Markov chain $q(x_t \mid x_{t-1})$，用于摧毁 data。 |
| Reverse process | “Denoising” | Learned chain $p_\theta(x_{t-1} \mid x_t)$，用于重构 data。 |
| β schedule | “The noise ladder” | Per-step variance；linear、cosine 或 sigmoid。 |
| α̅ | “Alpha bar” | Cumulative product $\prod (1 - \beta)$；给出从 $x_0$ 得到 $x_t$ 的 closed-form。 |
| Simple loss | “MSE on noise” | $\lVert \epsilon - \epsilon_\theta(x_t, t) \rVert^2$；所有 variational derivations 都 collapse 到这里。 |
| ε-prediction | “Predict noise” | 输出是被加入的 noise；standard DDPM。 |
| V-prediction | “Predict velocity” | 输出是 $\alpha \cdot \epsilon - \sigma \cdot x$；在整个 t 上有更好的 conditioning。 |
| DDPM | “The paper” | Ho et al. 2020；linear β、1000 steps、U-Net。 |
| DDIM | “Deterministic sampler” | Non-Markov sampler，20-50 steps，同一个 training objective。 |
| Classifier-free guidance | “CFG” | 混合 conditional 和 unconditional noise predictions 来放大 conditioning。 |

## ملاحظة الإنتاج: استنتاج التوزيع هو مشكلة الحد الأدنى

ورقة DDPM 运行 T=1000 خطوات عكسية。 لا يوجد أحد يستخدمها في الإنتاج 交付。 كل كومة استنتاج حقيقية مدينة تختار ثلاثة أساليب  并且每种都能清晰映射到生产框架: latency 来自哪里:

1. **Faster sampler, same model.**DDIM(20-50 خطوات)、DPM-Solver++(10-20)、UniPC(8-16)。 استبدال الحلقة العكسية$\epsilon_\theta$الوزن 不变──将延迟 降低 20-50 ×──
2. **Distillation.**訓練 student 以更少步骤 匹配 teacher:Progressive Distillation(2 → 1)、Consistency Models(شخصية → 1-4)、LCM、SDXL-Turbo、SD3-Turbo── المزيد من خفض التأخير 5-10×، تحتاج إلى إعادة التدريب‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬‬
3. **Caching and compilation.** `torch.compile(unet, mode="reduce-overhead")`、تنسورRT-LLM التخلفات التوزيعية`xformers`الاهتمام SDPA、bf16 الوزن‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ ‬ 

بالنسبة لخادم انتشار الإنتاج، المحادثة الميزانية وكتب الإنتاج بالنسبة لـ LLM`num_steps × step_cost + VAE_decode`,الإنتاج هو`batch_size × (num_steps × step_cost)^-1`TTFT 很小(خطوة واحدة) ؛ TPOT-موازي هو وقت الاستجابة الكاملة، لأن من وجهة نظر المستخدم، إنتاج الصورة هو كل مرة واحدة。

## المزيد من القراءة

- [Sohl-Dickstein et al. (2015). Deep Unsupervised Learning using Nonequilibrium Thermodynamics](https://arxiv.org/abs/1503.03585)ورقة التوزيع،超前于时代。
- [Ho, Jain, Abbeel (2020). Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239) DDPM。
- [Song, Meng, Ermon (2021). Denoising Diffusion Implicit Models](https://arxiv.org/abs/2010.02502) DDIM،更少步骤──
- [Nichol & Dhariwal (2021). Improved DDPM](https://arxiv.org/abs/2102.09672)جدول المواصفات المُتعلّم
- [Dhariwal & Nichol (2021). Diffusion Models Beat GANs on Image Synthesis](https://arxiv.org/abs/2105.05233) توجيهات المصنفين
- [Ho & Salimans (2022). Classifier-Free Diffusion Guidance](https://arxiv.org/abs/2207.12598) CFG‬
- [Karras et al. (2022). Elucidating the Design Space of Diffusion-Based Generative Models (EDM)](https://arxiv.org/abs/2206.00364) علامة موحدة, وصفة واضحة
