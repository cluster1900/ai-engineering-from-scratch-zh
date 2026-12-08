# کنترل شبکه، لورا و تهویه

> 仅靠文本是一种拙的控制信号――ControlNet 让你建立一个预训练的扩散模型,并使用深度地图,pose skeleton,scribble或边形图像来引导它――LoRA 让你通过训练1000万参数来调整一个2B参数模型――二者结合,把稳定的扩散从玩具变成2026年各机构都在交付图像管道――

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 8 · 07 (Latent Diffusion), Phase 10 (LLMs from Scratch — LoRA 基础)
**Time:** ~75 minutes

## 问题

 مانند "زن لباس قرمز با سگ در خیابان پرشویی راه می رود" چنین پرسپولیسی، نمی گوید مدل سگ در *哪里*、女人是什么*姿势*, یا در خیابان*透视关系*──文本大约只能固定你指定一张图像所需信息的10%──剩余部分是视觉信息,无法用文字高效描述──

برای هر سیگنال (~Position, Depth, Canny, Segmentation) از صفر آموزش یک مدل مشروط جدید، هزینه بیش از حد بالا است.

شما همچنین می خواهید در شرایطی که مدل کامل را دوباره آموزش ندهید، مدل جدید را تصور کنید. شما نیاز به یک دلتای کوچک 100x دارید.

ControlNet + LoRA + متن = ابزارک ۲۰۲۶ سال تمرین کننده. بیشتر خطوط تولید تصویر در SDXL / SD3 / Flux می باشند.

## 概念

![ControlNet clones the encoder; LoRA adds low-rank deltas](../assets/controlnet-lora.svg)

### ControlNet (Zhang و همکارانش، 2023)

取一个预训练 SD──*克隆* U-Net的编码器 半边──结原始模型──训练这个克隆版本,让它接受额外的条件输入(边,深度、位置)──使用 *零转*跳连接(初始化为零的1×1 convs,一开始是无运,随后学习三角) 把克隆版本连接回原始模型的解码器 半边──

```
SD U-Net decoder:   ... ← orig_enc_features + zero_conv(controlnet_enc(condition))
```

ابتداء صفر کنترول شبکه به معنای شروع به هویت است، حتی قبل از تمرین نیز ضرر نخواهد داشت. با استفاده از ضایعات انتشار استاندارد، در 1M 个 (سریع، شرایط، تصویر) سه برابر بالا آموزش.

هر نوع از راه حل های ControlNet به عنوان مدل جانبی کوچک منتشر می شود.

```
features += weight_a * control_a(depth) + weight_b * control_b(pose)
```

### LoRA (Hu et al., 2021)

对于模型中任意线性层 $W \in \mathbb{R}^{d \times d}$, 结 $W$و اضافه کردن یک دلتا درجه پایین:

```math
W' = W + \Delta W, \quad \Delta W = B A, \quad A \in \mathbb{R}^{r \times d}, \quad B \in \mathbb{R}^{d \times r}
```

در میان آنها$r \ll d$ توجه به درجه 4-16 استاندارد است؛ برای وزن دقیق تنظیم به درجه 64-128 بیشتر معمول است.$2 \cdot d \cdot r$، بجاي اين$d^2$✿ برای$d=640$توجه SDXL،$r=16$时每一个适配器 只有20k参数,而不是410k,减少了20x──放到整个模型上,一个LoRA通常是20-200MB,而基础是5GB──

در نتیجه، شما می توانید به طور خلاصه:$W' = W + \alpha \cdot B A$$\alpha = 0.5\text{-}1.5$很常见──多个LoRA会以加法方式叠加 (通常需要注意它们会以非线性方式对彼此影响) 

### آداپتور IP (Ye et al., 2023)

یک آداپتور بسیار کوچک، یک张*图像* را به عنوان شرایطی پذیرفته است.

## ◄ متیکس

| Tool | 它控制什么 | Size | 何时使用 |
|------|------------|------|----------|
| ControlNet | 空间结构（pose、depth、edges） | 70-360MB | 精确 layout、composition |
| LoRA | 风格、主体、概念 | 20-200MB | 个性化、风格 |
| IP-Adapter | 来自 reference image 的风格或主体 | 20MB | 文本无法描述外观 |
| Textual Inversion | 将单个概念作为新 token | 10KB | 旧方案，大多已被 LoRA 替代 |
| DreamBooth | 对主体做 full fine-tune | 2-5GB | 强身份一致性、高计算成本 |
| T2I-Adapter | 更轻量的 ControlNet 替代方案 | 70MB | Edge devices、inference budget |

ControlNet ≈ 空间。LoRA ≈ 语义。两者一起使用。


```figure
v4-controlnet-zero
```

## ساختش

`code/main.py`در 1-D بالا شبیه این دو مکانیسم:

1. **LoRA。**یک لایه خطی پیش از آموزش$W$✿结它✿✿ آموزش یک درجه پایین$BA$،使 $W + BA$匹配目标 خطی لایه٬ نمایش$r = 1$足以完美学习 یک اصلاح درجه ۱

2. **ControlNet-lite。**یک پیش بینی کننده پایه ی منجمد و همچنین یک خوندن سیگنال اضافی از شبکه ی جانبی ──های خروجی از یک دروازه ی مقدار قابل یادگیری ی ابتدا به عنوان صفر کنترل می شود ( نسخه ی صفر کنو ما) 

### مرحله 1: ریاضیات لورا

```python
def lora(W, A, B, x, alpha=1.0):
    # W is frozen; A, B are the trainable low-rank factors.
    return [W[i][j] * x[j] for i, j in ...] + alpha * (B @ (A @ x))
```

### 步骤 2: شبکه جانبی صفر-init

```python
side_out = control_net(x, condition)
gated = gate * side_out  # gate initialized to 0
h = base(x) + gated
```

در مرحله 0، خروج با پایه کاملا یکسان است. آموزش اولیه به سرعت به روز می شود.`gate`، نمیشه فاجعه ای پیش بیاد

## 常见坑

- **LoRA 过度缩放。** $\alpha = 2$یا$\alpha = 3$این یک روش معمول است که باعث می شود آن را قوی تر هک، اما می تواند تولید بیش از حد سبک یا خراب است.$\alpha \le 1.5$
- **ControlNet weight 冲突。**در عین حال استفاده از وزن 1.0 از Pose ControlNet و وزن 1.0 از عمق ControlNet معمولا بیش از冲冲.
- **LoRA 用在错误的 base 上。**SDXL LoRA در SD 1.5 بالا می شود خاموشی بدون استفاده، به خاطر توجه ابعاد ناجور است.
- **Textual Inversion 漂移。**تو يک نقطه بازي، توکن هاي آموزش بالا، به نقطه بازي ديگه تبديل مي شوند.
- **LoRA weight-merging 和存储。**شما می توانید LoRA را به وزن مدل پایه اضافه کنید تا نتیجه گیری سریع تر بدست آورید، بدون اضافه کردن زمان اجرا، اما در زمان اجرا از دست می دهید  کاهش$\alpha$قدرت: نگه داشتن دو نسخه

## استفاده کن

| Goal | 2026 pipeline |
|------|---------------|
| 复现某个品牌的艺术风格 | 在约 ~30 张精选图像上训练的 rank 32 LoRA |
| 把我的脸放进生成图像 | DreamBooth 或 LoRA + IP-Adapter-FaceID |
| 指定 pose + prompt | ControlNet-Openpose + SDXL + text |
| Depth-aware composition | ControlNet-Depth + SD3 |
| Reference + prompt | IP-Adapter + text |
| 精确 layout | ControlNet-Scribble 或 ControlNet-Canny |
| 替换背景 | ControlNet-Seg + Inpainting（Lesson 09） |
| 快速 1-step 风格 | SDXL-Turbo 上的 LCM-LoRA |

## تحویلش بده

保存 `outputs/skill-sd-toolkit-composer.md`△ این مهارت 接收一个任务(اثاثور ورودی: فوری、可选参考图片、可选姿势、可选深度、可选 scribble),并输出工具堆、重量 和可复现的种子协议──

## تمرین

1. **Easy。**در`code/main.py`中، رینک لورا`r`از 1 تا 4... لورا در چه درجه ای می تواند دقیقاً با درجه 2 دلتای هدف مطابقت داشته باشد؟
2. **Medium。**در دو تغییر هدف بالا آموزش دو LoRA مستقل... آنها را با هم بارگذاری کنید و نشان دهید که چگونه به یکدیگر می پیوندند...
3. **Hard。**استفاده از پخش کننده ها 叠加:SDXL-base + Canny-ControlNet(وزن 0.8) + یک سبک LoRA($\alpha$0.8) + IP-Adapter ((وزن 0.6)。 همراه با وزنه های دسته  تغییر، اندازه گیری FID-vs-prompt-adhesion trade-off。

## 关键术语

| Term | 人们怎么说 | 它实际意味着什么 |
|------|------------|------------------|
| ControlNet | "Spatial control" | 克隆 encoder + zero-conv skips；读取一张 conditioning image。 |
| Zero convolution | "Starts as identity" | 初始化为零的 1×1 conv；ControlNet 一开始是 no-op。 |
| LoRA | "Low-rank adapter" | $W + BA$，$r \ll d$；比 full fine-tune 少 100x 参数。 |
| rank r | "The knob" | LoRA 压缩；典型值为 4-16，重度个性化使用 64+。 |
| $\alpha$ | "LoRA strength" | LoRA delta 的 runtime scaling。 |
| IP-Adapter | "Reference image" | 通过 CLIP-image tokens 实现的小型 image-conditioning adapter。 |
| DreamBooth | "Full subject fine-tune" | 在约 ~30 张主体图像上训练完整模型。 |
| Textual Inversion | "New token" | 只学习一个新的 word embedding；旧方案，大多已被替代。 |

## 生产说明:مبادلات LoRA  خطوط کنترل شبکه  خدمات چند مستاجر

یک واقعن متن به تصویر SaaS 会在同一基点上服务数百 LoRA 和十几个 ControlNet──服务 问题很像 LLM多租(生产文献中在连续批发 和 LoRAX / S-LoRA 下讨论 LLM 场景):

- **Hot-swap LoRAs，不要 merge。**.$W' = W + \alpha \cdot B \cdot A$به پايه ميگيرم، ميتونم هر مرحله ي نتيجه رو بذاريم$\alpha$و پایه ها و نقاط در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حال حرکت در حرکت در حال حرکت در حال حرکت در حرکت در حال حرکت در حرکت در حرکت در حال حرکت در حرکت در حرکت در حال حرکت در حرکت در حرکت در حال حرکت در حرکت در حرکت در حرکت در حال حرکت در حرکت در حرکت در حرکت در حال حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حال حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت در حرکت`pipe.load_lora_weights()`+ `pipe.set_adapters([...], adapter_weights=[...])`, قابل استفاده بر اساس درخواست فعال کردن.`2 · d · r · num_layers`وزن، یعنی MB 级、亚秒级。
- **ControlNet 作为第二条 attention lane。**                                                                                                                                                                                                                                                              
- **Quantized LoRAs 也适用。**اگر اندازه گیری پایه را انجام دهید (درسی 07 ،Flux در 8GB) ، LoRA دلتا نیز می تواند به اندازه گیری به 8 بیت یا 4 بیت برسد.

فلوکس مخصوص: نوت بوک فلوکس 8GB نیلز به ۴ بیت اندازه گیری می کند؛ در این پایه کوانتزی بالا`pipe.load_lora_weights("user/style-lora")`),并使用 `weight_name="pytorch_lora_weights.safetensors"`هنوز هم می توان کار کرد. این دستور کار بیشتر سازمان های SaaS در سال 2026 است.

## 延伸阅读

- [Zhang, Rao, Agrawala (2023). Adding Conditional Control to Text-to-Image Diffusion Models](https://arxiv.org/abs/2302.05543) ControlNet
- [Hu et al. (2021). LoRA: Low-Rank Adaptation of Large Language Models](https://arxiv.org/abs/2106.09685) LoRA(در ابتدا برای LLM استفاده می شود؛ بعدا به انتشار منتقل می شود)
- [Ye et al. (2023). IP-Adapter: Text Compatible Image Prompt Adapter](https://arxiv.org/abs/2308.06721) آداپتور IP-¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- [Mou et al. (2023). T2I-Adapter: Learning Adapters to Dig Out More Controllable Ability](https://arxiv.org/abs/2302.08453) راه حل جایگزین کنترلنت
- [Ruiz et al. (2023). DreamBooth: Fine Tuning Text-to-Image Diffusion Models for Subject-Driven Generation](https://arxiv.org/abs/2208.12242) خوابگاه خواب
- [HuggingFace Diffusers — ControlNet / LoRA / IP-Adapter docs](https://huggingface.co/docs/diffusers/training/controlnet) 参考 لوله های لوله
