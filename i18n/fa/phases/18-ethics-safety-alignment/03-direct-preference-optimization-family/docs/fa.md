# بهینه سازی مستقیم ترجیحات خانواده

> Rafailov et al. (2023) ثابت می کند که بهترین بهینه سازی RLHF می تواند با استفاده از داده های ترجیحی به شکل بسته نوشته شود، بنابراین می توانید از مدل پاداش آشکار، سیاست بهینه سازی مستقیم عبور کنید. این洞见 باعث ایجاد یک خانواده:IPO、KTO、SimPO、ORPO、BPO، هر روش یک حالت شکست DPO را اصلاح کرد. تا سال 2026، الگوریتم های تعاونی مستقیم در استفاده در عملیات پس از آموزش مرز به PPO رسیده است. اما منحنیات بهینه سازی بیش از حد در درس 2 هنوز هم قابل استفاده است.

**Type:** Learn
**Languages:** Python (stdlib, 六种 preference-loss comparator), TypeScript
**Prerequisites:** Phase 18 · 01 (InstructGPT), Phase 18 · 02 (Reward hacking), Phase 10 · 08 (DPO basics)
**Time:** ~75 分钟

## اهداف یادگیری

- از带 KL RLHF 最优解推导 DPO 闭式形式──
- توضیح IPO、KTO、SimPO、ORPO、BPO هر کدام از حالت شکست در DPO را اصلاح کرده اند.
- 区分隐含 پاداش شکاف和优惠强,并解释IPO هویت نقشه برداری 为什么重要
- توضیح اینکه چرا رافیلوف و همکارانش (NeurIPS 2024) ثابت می کند که DAAs حتی بدون RM آشکار نیز بیش از حد بهینه می شوند.

## 问题

هدف RLHF ((درس 1):

```math
\max_{\pi} \; \mathbb{E}_{x, y \sim \pi} \big[ r(x, y) \big] - \beta \, \mathrm{KL}(\pi \,\|\, \pi_{\text{ref}})
```

يه تا بهترين راه حل رو ميدونم:

```math
\pi^*(y \mid x) = \frac{1}{Z(x)} \, \pi_{\text{ref}}(y \mid x) \exp\!\left(\frac{r(x, y)}{\beta}\right)
```

بنابراین پاداش توسط سیاست مطلوب و نسبت ارزش مرجع به طور مشخص تعریف شده است:

```math
r(x, y) = \beta \log \frac{\pi^*(y \mid x)}{\pi_{\text{ref}}(y \mid x)} + \beta \log Z(x)
```

اونو به احتمالي برادلي-تيري انتخاب کن بعد از اين، تابع جدائي`Z(x)`ميخوايم از دستش بريم چون فقط به اين بستگی داره`x`بقی می شود تنها یک از دست دادن پارامترهای سیاست، دیگر نیازی به مدل پاداش نیست

问题在于: این فرضیه بهترین گزینه است DATAPREFERENCE در توزیع است و سیاست مرجع اصلی لنگر حالت است 

## 概念

### DPO (Rafailov و همکارانش، 2023)

```math
L_{\text{DPO}} = -\log \sigma\!\left(
  \beta \log \frac{\pi(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)}
  - \beta \log \frac{\pi(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)}
\right)
```

شاید از جایی اشتباه:

- تفاوت ضمنی پاداش`beta * (log(pi/pi_ref)_w - log(pi/pi_ref)_l)`یک ترجیح بسیار کوچک نیز ممکن است شکاف بزرگی ایجاد کند.
- این ضرر می تواند انتخاب و رد شده است. این است که رد شده است.
- ترجیحات خارج از توزیع (۲) پاسخ در سیاست مرجع (۱) نمونه بسیار نادر به صورت هر دو، پاداش ضمنی را به وجود می آورد.

### IPO (Azar و همکارانش، 2024)

بهینه سازی ترجیح هویت با احتمال ترجیح بالا نقشه برداری هویت  جایگزین log-sigmoid。  به هدف محدود                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       

```math
L_{\text{IPO}} = \left( \log \frac{\pi(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \log \frac{\pi(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)} - \frac{1}{2\beta} \right)^2
```

حاشیه`1/(2 beta)`限定──فضلیت قوت با تفاوت اجر ضمنی 成比例──不会爆掉──

### KTO (Ethayarajh و همکارانش، 2024)

بهینه سازی کانمن-تفرسکی  کاملاً از بین می رود به صورت جفت  ساختار ٬ به یک محصول منحصر به فرد مشخص می شود، و همچنین یک سیگنال  مطلوب  یا غیر مطلوب  در دو دو دو قطعه، آن را به کاربرد نظریه چشم انداز نمایش می دهد:

```math
v(x, y) = \sigma\!\left(\beta \log \frac{\pi(y \mid x)}{\pi_{\text{ref}}(y \mid x)} - z_{\text{ref}}\right)
```

و به نفع و ضرر استفاده کنید استفاده کنید از وزن و ضرر استفاده کنید از داده های غیرمرتبط استفاده کنید و این نوع داده ها باید بسیار غنی باشند.

### SimPO (Meng و همکارانش، 2024)

ساده بهینه سازی اولویت 让训练信号与生成过程对齐―― کاملا حذف سیاست مرجع،并按长度归纳到日志概率:

```math
L_{\text{SimPO}} = -\log \sigma\!\left(
  \frac{\beta}{|y_w|} \log \pi(y_w \mid x)
  - \frac{\beta}{|y_l|} \log \pi(y_l \mid x)
  - \gamma
\right)
```

استفاده از حاشیه`gamma`برای آموزش ثابت کنید. به عنوان یک تمرین برای تغییر طول و عرض، استفاده از حالت شکست طول و عرض DPO را حذف کنید.`y_w`در ساخت و ساز با وجود شکاف بزرگ تر از زمان آزمایشات

### ORPO (Hong و همکارانش، 2024)

بهینه سازی ترجیحات نسبت به احتمال منفی ثبت SFT استاندارد 上添加一个优先语句:

```math
\begin{aligned}
L_{\text{ORPO}} &= L_{\text{NLL}}(y_w) + \lambda L_{\text{OR}} \\
L_{\text{OR}} &= -\log \sigma\!\left(\log \frac{\text{odds}(y_w)}{\text{odds}(y_l)}\right)
\end{aligned}
```

 بدون سیاست مرجع، اصطلاح SFT یعنی تنظیم کننده. از مدل پایه تا مدل هماهنگ فقط نیاز به یک مرحله آموزش. بدون نیاز به یک نقطه کنترل SFT جداگانه.

### BPO (پیشنهاد ICLR 2026, OpenReview id=b97EwMUWu7)

识别了 问题:DPO 会保持排序 `y_w > y_l`اما`y_w`در گزارش Llama-3.1-8B-Instruct در وظایف ریاضیات، نسبت به DPO 准确率 +10.1% افزایش یافته است.

### 通用结论:DAAs  هنوز هم بیش از حد بهینه سازی می شوند

Rafailov et al. قانون های مقیاس بندی برای بهینه سازی بیش از حد مدل پاداش در الگوریتم های هماهنگی مستقیم (NeurIPS 2024) 在多个数据集和不同 KL بودجه 下, با استفاده از DPO、IPO、SLiC 训练政策──金- پاداش-vs-KL 曲线呈现出与Gao et al. 相同的峰值-崩形状──隐含奖励在训练期间查询出发散样品;KL تنظیم 无法稳定这一点──

DAAs نمی فرار از Goodhart. آنها فقط مشکلات را از سطح انسان از مدل پاداش به نسبت سیاست مرجع تبدیل می کنند.

### 如何选择(2026)

- اگر مقدار زیادی داده های جفتی داشته باشید: استفاده از DPO conservative beta؛ اگر تفاوت در طول مشخص باشد، استفاده از SimPO。
- اگه بازخورد دوگانه ای بدون جفت داشته باشی:
- اگه ميخواي از مدل پايين بيرون بياي از يک مرحله پايين:
- اگه تو دفترچه هاي DPO ببيني سوابق انتخاب شده هاي خراب شده
- اگر نقاط ترجیح 差 بسیار زیاد باشد و DPO 正在和:IPO。

هر آزمایشگاه در یک گروه ارزیابی این پنج روش را انجام می دهد و سپس بر اساس وظایف برنده را انتخاب می کند. هیچ دلیلی برای فکر کردن بهترین راه حل های منطق ریاضی و امنیت یکسان نیست.


```figure
dpo-margin
```

## ازش استفاده کن

`code/main.py`در یک مجموعه داده های ترجیحات بازی بالا مقایسه شش نوع از دست دادن ها (DPO、IPO、KTO、SimPO、ORPO、BPO) ، که قدرت واقعی ترجیح می تواند با زوج تغییر کند. هر ضرر در نمونه 500 جفت مشابه است. با استفاده از یک سیاست کوچک نرم حداکثر بهینه سازی.

## -باده

本课产 出 `outputs/skill-preference-loss-selector.md` داده داده های مجموعه داده ها (استاتتیک های جفت و غیر جفت ، متغیر و یکسانی قدرت ترجیحات ، توزیع طول) و اهداف (یک مرحله یا SFT پس از ترجیح) ، پیشنهاد یک از دست دادن ترجیحات ، و گزارش مواردی از شکست آن محافظت کنید

## تمرین

1. 运行 `code/main.py` گزارش DPO و BPO در پایان انتخاب شده-log-prob drop.

2.  تغییر داده های ترجیح، اجازه دهید همه جفت ها دارای قدرت یکسان باشند.

3. 让平均长度 رد پاسخ ها تبدیل به 2 倍 انتخاب شده است. در صورت عدم تغییر هر محتوای دیگر، با استفاده از ارقام نشان دادن بهره برداری از طول DPO و همچنین اصلاح SimPO.

4. Rafailov et al. (NeurIPS 2024) 声称 DAAs 会过优化──复现一个单点版本:绘制选中-减排 KL انحراف,并观察大beta 下 DPO的过优化──

5. 阅读 BPO مقاله خلاصه (OpenReview b97EwMUWu7) 』写下 BPO 添加到 DPO 的那一行修正──对照 `code/main.py`در میان تحقق تایید

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| DPO | “没有 reward model 的 RLHF” | 从 RLHF 闭式最优解推导出的 loss；只含 policy parameters |
| Implicit reward | “log-ratio” | `beta * log(pi(y\|x) / pi_ref(y\|x))`，也就是 DPO 隐含的 reward |
| IPO | “bounded DPO” | 用 identity 替换 log-sigmoid；implicit reward gap 被 `1/(2 beta)` 限制 |
| KTO | “unpaired DPO” | 在带有 loss aversion 的单标签上使用 prospect-theory utility |
| SimPO | “reference-free DPO” | 长度归一化 log-likelihood + margin；没有 reference policy |
| ORPO | “one-stage DPO” | NLL + odds-ratio preference term；从 base model 单次训练完成 |
| BPO | “chosen-preserving DPO” | DPO 加上对 chosen response 绝对 log-prob 下降的惩罚 |
| Degraded Chosen | “chosen 下降了” | 只要 rejected 下降得更快，DPO 就会降低 chosen log-prob |
| DAA | “direct alignment algorithm” | 任何跳过显式 RM 的 preference-loss 方法 |

## خواندن بیشتر

- [Rafailov et al. — Direct Preference Optimization (NeurIPS 2023, arXiv:2305.18290)](https://arxiv.org/abs/2305.18290)
- [Azar et al. — A General Theoretical Paradigm to Understand Learning from Human Preferences (AISTATS 2024, arXiv:2310.12036)](https://arxiv.org/abs/2310.12036) IPO
- [Ethayarajh et al. — KTO: Model Alignment as Prospect Theoretic Optimization (arXiv:2402.01306)](https://arxiv.org/abs/2402.01306)
- [Meng, Xia, Chen — SimPO (NeurIPS 2024, arXiv:2405.14734)](https://arxiv.org/abs/2405.14734)
- [Hong, Lee, Thorne — ORPO (EMNLP 2024, arXiv:2403.07691)](https://arxiv.org/abs/2403.07691)
- [BPO — Behavior Preservation Optimization (ICLR 2026 OpenReview b97EwMUWu7)](https://openreview.net/forum?id=b97EwMUWu7)
- [Rafailov et al. — Scaling Laws for RM Overoptimization in DAAs (NeurIPS 2024, arXiv:2406.02900)](https://arxiv.org/abs/2406.02900)
