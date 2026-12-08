#  ارزیابی  FID  CLIP Score  ترجیحات انسانی

> هر رتبه بندی مدل تولید شده از نمره FID ٬ CLIP و همچنین نرخ پیروزی از میدان رقابت های ترجیحی انسان استفاده می شود. هر عدد یک الگوی ناکامی است که توسط محققان مورد استفاده قرار می گیرد. اگر این الگوهای ناکامی را درک نکنید، نمی توانید پیشرفت واقعی و عملکرد را تشخیص دهید.

**类型:**ساخت
**语言:**پایتون، تایپ اسکریپت
**先修:**مرحله 8 · 01 (تکسونومی) ، مرحله 2 · 04 (متریک ارزیابی)
**时间:**45 دقیقه

## 问题

مدل های تولید شده معمولاً بر اساس کیفیت نمونه* و* شرایط پیروی* برای ارزیابی می شوند. هر دو بدون اندازه گیری بسته هستند. مدل شما باید 10،000 تصویر را رنگ دهد. باید چیزی برای آنها باشد. شما همچنین باید باور داشته باشید که این اعداد می توانند از طریق خانواده مدل، از طریق رزوشن، از طریق ساختار ایجاد شوند.

- **FID (Fréchet Inception Distance)。**در فضای ویژگی های شبکه ابتدایی، فاصله بین توزیع واقعی و توزیع تولید
- **CLIP score。**生成图像的 CLIP-图像嵌入与快速的 CLIP-文字嵌入 之间的共数相似性──越高越好──衡快速 遵循度──
- **人类偏好。**در همان لحظه 上让两个模型正面对决,让人类 (GPT-4) انتخاب کنید بهتر یکی,再聚合Elo امتیاز.

شما همچنین خواهید دید:IS(نمره آغاز، اساساً بازگردانده شده) 、KID、CMMD、ImageReward、PickScore、HPSv2、MJHQ-30k── هر کدام یک از نقاط ضعف قبلی را اصلاح کرده اند٬

## 概念

![FID, CLIP, and preference: three axes, different failure modes](../assets/evaluation.svg)

### FID  样本质量

Heusel et al. (2017)。步骤:

1. 为 N 张真实图像和 N 张生成图像提取 ویژگی های آغاز-v3 (2048-D) ⋅
2. برای هر مجموعه ای که به اندازه ی یک گاوسیان: حساب کردن متوسط$\mu_r, \mu_g$و همتای$\Sigma_r, \Sigma_g$
3. $\text{FID} = \lVert \mu_r - \mu_g \rVert^2 + \mathop{\mathrm{Tr}}\left(\Sigma_r + \Sigma_g - 2 \cdot (\Sigma_r \cdot \Sigma_g)^{0.5}\right)$

توضیح: ویژگی فضا در دو دو دو متغیر مقدار فاصلات فرشیت بین Gaussian ✿越低 = 分布越相似✿

失效模式:
- **小 N 时有偏。**FID برای توزیع ویژگی ها به طور متوسط مربع محاسبه می شود،$N \ge 10{,}000$
- **依赖 Inception。**شروع-v3  آموزش به ImageNet── دور از حوزه ImageNet ([[انسان چهره]], هنر٬文字图像)) تولید خواهد شد FID── با استفاده از ویژگی های استخراج کننده حوزه خاص٬
- **刷分。**过拟 启动前可在没有视觉质量提升的情况下得到低FID──使用CMMD见下文)来对抗它──

### نمره CLIP  prompt 遵循度

رادفورد و همکاران (2021) ・ برای یک张生成图像 + prompt:

```
clip_score = cos_sim( CLIP_image(x_gen), CLIP_text(prompt) )
```

برای 30k张生成 تصویر به طور متوسط → 得到 یک مقدار قابل مقایسه در مدل.

失效模式:
- **CLIP 自身的盲点。**مدل می تواند در امتیاز CLIP بالا رتبه خوبی داشته باشد، اما واقعاً دنبال یک پرامپرت پیچیده نمی شود.
- **短 prompt 偏差。**短 prompt 在野外有更多 CLIP-图像匹配──长 prompt 的 CLIP سکور 会机械性降低──
- **prompt 刷分。**در عرض فوری اضافه کردن "کوالتی بالا، 4K، شاهکار" خواهد شد بالاتر از امتیاز CLIP، اما نمی خواهد بهبود تصویر بسته بندی.

CMMD (Jayasumana et al., 2024) برخی از مشکلات را اصلاح کرد: استفاده از ویژگی های CLIP به جای آغاز، استفاده از اختلاف حداکثر متوسط به جای Fréchet.

### مردم ترجیح می دهند حقیقت را بشناسند

选择一组 prompt──用模型 A 和模型 B 生成──把成对结果展示给人类 (或强 LLM judge)──将胜负聚合成 Elo 或 Bradley-Terry score── بنچ مارک:

- **PartiPrompts (Google)**:1,600 个多样化 prompt,12 个类别──
- **HPSv2**:107k 个人类标注,广泛使用作自动化代理
- **ImageReward**:37000 عکس فوری  ترجیحا با مجوز MIT
- **PickScore**: بر اساس انتخاب انتخاب انتخاب 2.6M
- **Chatbot-Arena-style image arenas**:https://imagearena.ai/و سایر پلتفرم ها

失效模式:
- **judge 方差。**ترجیحات غیر متخصص و متخصص متفاوت است.
- **prompt 分布。**精挑细选的快速会偏向某一家──始终记录清楚──
- **LLM-judge reward hacking。**جپت-4-قاضیه خواهد بود که به خوبی اما اشتباه به خرج فریب داده شده بود.

## 组合使用

گزارش ارزیابی درجه تولید باید شامل:

1. در 10-30،000 نمونه، به منظور انجام شده واقعی توزیع محاسبه FID ((نمایش کیفیت)
2. در همان دسته نمونه و آن را سریع بالا محاسبه CLIP امتیاز / CMMD(پیروان)
3. در مقایسه با نسخه قبلی مدل، نرخ پیروزی در بازی برآورد شده است.
4. 失效模式分析:随机抽取 50 输出,标记已知问题(手部结构、文字染、对象数量一致性)

هر شاخصی که در میان خود وجود دارد دروغ است.


```figure
gx-fid-distributions
```

## 动手构建

`code/main.py`در ترکیب "وکتورهای ویژگی" برای تحقق FID٬ کلاس CLIP-score و Elo 聚合 (((ما با استفاده از 4D وکتور 作为替代 ویژگی های آغاز)

- 小 N 和 大 N 上的 FID 计算,也就是偏差.
- به عنوان "نمره CLIP" شبیه سازی کوسین بین 池 را مشخص می کند.
- از قانون بروزرسانی Elo که از نظر "منتخب preferences" استفاده می شود

### مرحله ی ۱: چهار مرحله تحقق FID

```python
def fid(real_features, gen_features):
    mu_r, cov_r = mean_and_cov(real_features)
    mu_g, cov_g = mean_and_cov(gen_features)
    mean_diff = sum((a - b) ** 2 for a, b in zip(mu_r, mu_g))
    trace_term = trace(cov_r) + trace(cov_g) - 2 * sqrt_cov_product(cov_r, cov_g)
    return mean_diff + trace_term
```

### 步骤 2: CLIP 风格的 شبیه سازی

```python
def clip_like(image_feat, text_feat):
    dot = sum(a * b for a, b in zip(image_feat, text_feat))
    norm = math.sqrt(dot_self(image_feat) * dot_self(text_feat))
    return dot / max(norm, 1e-8)
```

### مرحله 3: جمع شدن

```python
def elo_update(r_a, r_b, winner, k=32):
    expected_a = 1 / (1 + 10 ** ((r_b - r_a) / 400))
    actual_a = 1.0 if winner == "a" else 0.0
    r_a_new = r_a + k * (actual_a - expected_a)
    r_b_new = r_b - k * (actual_a - expected_a)
    return r_a_new, r_b_new
```

## 常见陷

- **N=1000 时的 FID。**در N=10k زیر، این راه اندازی قابل اعتماد نیست.
- **跨分辨率比较 FID。**شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل شکل
- **只报告一个 seed。**حداقل 3 تا تخم بزنيد
- **通过 negative prompts 抬高 CLIP score。**برخی از لوله ها از طریق یک پرامپت مناسب برای ارتقاء CLIP استفاده می کنند.
- **prompt 重叠导致 Elo 偏差。**اگر دو مدل در تمرین هم دیده شده است، این به هیچ معنی ندارد.
- **人类 eval 的付费众包偏斜。**تولید کنندگان  mTurk 标注者偏年轻 / 技术友好──与招募的艺术/设计专家混合使用──

## استفاده کن

پروتکل ارزیابی تولید سال 2026:

| 支柱 | 最低要求 | 推荐 |
|--------|---------|-------------|
| 样本质量 | 10k 上相对 held-out real 计算 FID | + 5k 上 CMMD + 按类别子集计算 FID |
| prompt 遵循度 | 30k 上计算 CLIP score | + HPSv2 + ImageReward + VQA-style question answering |
| 偏好 | 200 个相对 baseline 的盲测成对样本 | + 2000 paired human + LLM-judge + Chatbot Arena |
| 失效分析 | 50 个手动标记 | 500 个手动标记 + automated safety classifier |

چهار ستون در یک گزارش = 主张――任何单独一个 = 营销――

## 交付

保存 `outputs/skill-eval-report.md`◊ مهارت در دریافت نقطه بازرسی مدل جدید + خط پایه،并输出 کامل ارزیابی برنامه:样本量、指标、失效模式探针、签核标准。

## تمرین

1. **Easy.**运行 `code/main.py` در مقایسه با N=100 در یک توزیع ترکیب با N=1000  FID، میزان تفاوت گزارش شده است
2. **Medium.**基于合成 CLIP-style features 实现 CMMD 公式见 Jayasumana et al., 2024)  مقایسه آن با FID نسبت به حساسیت تفاوت کیفیت
3. **Hard.**复现 HPSv2 设置: از Pick-a-Pic یک子集中取 1000 个图像-prompt جوړه, بر اساس انتخاب های دقیق تنظیم یک کوچک CLIP مبتنی بر امتیاز,并测量它与 held-out مجموعه 的一致性──

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| FID | "Fréchet Inception Distance" | 对真实与生成 Inception features 拟合 Gaussian 后的 Fréchet distance。 |
| CLIP score | "Text-image similarity" | CLIP image 与 text Embeddings 之间的 cosine similarity。 |
| CMMD | "FID's replacement" | CLIP-feature MMD；偏差更小，无 Gaussian assumption。 |
| IS | "Inception score" | Exp KL(p(y|x) || p(y))；在现代模型上相关性差，已退役。 |
| HPSv2 / ImageReward / PickScore | "Learned preference proxies" | 在人类偏好上训练的小模型；用作自动 judge。 |
| Elo | "Chess rating" | 成对胜负的 Bradley-Terry 聚合。 |
| PartiPrompts | "The benchmark prompt set" | Google 策划的 1,600 个 prompt，覆盖 12 个类别。 |
| FD-DINO | "Self-sup replacement" | 使用 DINOv2 features 的 FD；更适合 ImageNet 之外的领域。 |

## 生产注记: ارزیابی و همچنین نتیجه گیری

در 10k نمونه اجرا FID به معنای تولید 10k 张图像. برای 50 مرحله SDXL واحد张 L4 上 10242، این حدود 11 ساعت است از یک درخواست نتیجه گیری. بودجه ارزیابی واقعی وجود دارد، و این چارچوب واقعاً یک صحنه غیر فعال است.

- **尽力 batch，忘掉 latency。**ارزیابی آفلاین = در حداکثر اندازه ظرفیت حافظه انجام دسته بندی جامد.`num_images_per_prompt=8`调用 `pipe(...).images`، ساعت ديواري از يک درخواست به سرعت 4-6x
- **缓存真实 features。**برای واقعی reference集执行的 Inception (FID) یا CLIP (CLIP-score، CMMD) استخراج ویژگی تنها运行*一次*,并存储为`.npz`✿ نه هر بار ارزیابی رو دوباره محاسبه کن

برای CI / دروازه های بازپسین: هر PR در 500 نمونه 子集上运行 FID + CLIP امتیاز ((~ 30 دقیقه) ؛ هر شب运行完整 10k FID + HPSv2 + Elo。

## 延伸阅读

- [Heusel et al. (2017). GANs Trained by a Two Time-Scale Update Rule Converge to a Local Nash Equilibrium (FID)](https://arxiv.org/abs/1706.08500) FID 论文。
- [Jayasumana et al. (2024). Rethinking FID: Towards a Better Evaluation Metric for Image Generation (CMMD)](https://arxiv.org/abs/2401.09603) CMMD。
- [Radford et al. (2021). Learning Transferable Visual Models from Natural Language Supervision (CLIP)](https://arxiv.org/abs/2103.00020) CLIP。
- [Wu et al. (2023). HPSv2: A Comprehensive Human Preference Score](https://arxiv.org/abs/2306.09341) HPSv2。
- [Xu et al. (2023). ImageReward: Learning and Evaluating Human Preferences for Text-to-Image Generation](https://arxiv.org/abs/2304.05977) ImageReward。
- [Yu et al. (2023). Scaling Autoregressive Models for Content-Rich Text-to-Image Generation (Parti + PartiPrompts)](https://arxiv.org/abs/2206.10789) شرکت کردن
- [Stein et al. (2023). Exposing flaws of generative model evaluation metrics](https://arxiv.org/abs/2306.04675) بررسی حالت شکست
