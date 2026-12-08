# کدک های صوتی عصبی  EnCodec, SNAC, Mimi, DAC 和 تقسیم معنوی-آکوستیک

> 2026 سال تولید صوتی تقریبا تمام آنها Token هستند. EnCodec、SNAC、Mimi 和 DAC 会将连续波形转换为变体 可以预测的离散序列──语义-vs-音声语符号 拆分,即第一代码书 作为语义,其余作为音声语,是自变体自来音频领域最重要的结构转变──

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 02 (Spectrograms), Phase 10 · 11 (Quantization), Phase 5 · 19 (Subword Tokenization)
**Time:** ~60 minutes

## 问题

语言模型处理离散 Token──音频是连续的── اگر می خواهید برای语音 / 音乐构建 LLM 风格的模型, مثل MusicGen、Moshi、Sesame CSM、VibeVoice、Orpheus, شما ابتدا نیاز به یک **neural audio codec**: یک کدگر از طریق یادگیری،把音频离散化为小词表

دو خانواده وجود داره:

1. **Reconstruction-first codecs** EnCodec、DAC──优化感知音频质量──Token 是 acoustic 的,它们捕获包括说话人身份、音色、背景噪声在内的一切──
2. **Semantic-first codecs** Mimi (Kyutai)、SpeechTokenizer。强制第一代码簿 编码语言 / 音素内容,通常通过从WavLM蒸得到──后续代码簿 是声学 细节──

بینش سال 2024-2026 این است:**当你尝试从文本生成时，纯 reconstruction codec 会给你模糊的语音。**覆盖 کدک توکن های LLM 必须在同一代码书中同时学习语言结构和声学结构,这无法良好扩展――把它们分开出来,即语义代码书 0、声学代码书 1-N,正是Moshi 和芝麻 CSM 能工作的原因――

## 概念

![Four codec landscape: EnCodec, DAC, SNAC (multi-scale), Mimi (semantic+acoustic)](../assets/codec-comparison.svg)

### 核心技巧:کوانتیزاسیون ویکتور باقیمانده (RVQ)

به جای استفاده از یک کتاب کد بزرگ ((برای دریافت کیفیت خوب ممکن است به میلیون ها کد نیاز داشته باشد) ، مدرن صوتی کدک استفاده می شود**RVQ**:一串小代码簿 级联――第一代码簿 量化编码器 输出;第二代量化残留;依此类推──每个代码簿有1024 代码簿──8 代码簿 = $1024^8 = 10^{24}$                                                                                                                                                                                                                                                              

در نتیجه، دیکوتر به هر کد انتخاب شده در میان تمام کد ها می پردازد.

### چهار کدک مهم سال 2026

**EnCodec (Meta, 2022)。**基线──基于波形的编码器-decoder,RVQ گلوچ٬24 kHz, حداکثر 32 代码库,默认 4 代码库 @ 1.5 kbps──使用 `1D conv + transformer + 1D conv`架构――MusicGen استفاده از آن――

**DAC (Descript, 2023)。**استفاده از L2 استاندارد کد بوک、 چرخه ای فعال کردن تابع و بهبود RVQ  Loss ⋅ در تمام کدک باز، اعتبار بازسازی بالاترین، گاهی اوقات استفاده از 12 کد بوک ⋅ تقریباً قابل تشخیص نیست.

**SNAC (Hubert Siuzdak, 2024)。**آر وی کیو، رادای فریم کتاب کد گنده در مقیاس های متعدد  کمتر از کد گنده در سطح است. در واقع با روش سطحی ساخته شده است.

**Mimi (Kyutai, 2024)。**✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅     ✅      ✅                                                                                                                                                                   **从 WavLM distill 得到的**, آموزش هدف است پیش بینی ویژگی های محتوای زبان WavLM.

### نرخ فریم برای زبان سازی بسیار مهم است

نرخ فریم پایین تر = ترتیب کوتاه تر = LM سریع تر

| Codec | Frame rate | 1 s = N frames | 适合 |
|-------|-----------|----------------|---------|
| EnCodec-24k | 75 Hz | 75 | 音乐、通用音频 |
| DAC-44.1k | 86 Hz | 86 | 高保真音乐 |
| SNAC-24k (coarse) | ~12 Hz | 12 | AR-LM 高效生成 |
| Mimi | 12.5 Hz | 12.5 | 流式语音 |

در 12.5 هرتز 下,10 ثانیه صحبت کردن تنها 125 فریم کدک است،ترانسفورماتور می تواند به راحتی آنها را پیش بینی کند.

### 语义 نشان مقابل 声学 نشان

```
frame_t → [semantic_token_t, acoustic_token_0_t, acoustic_token_1_t, ..., acoustic_token_6_t]
```

- **Semantic token（Mimi 中的 codebook 0）。**编码说了什么,即音素、词、内容──通过辅助预测 از دست دادن از WavLM
- **Acoustic tokens（codebooks 1-7）。**编码音色、说话人身份、律、背景噪音、精细细节──

AR LM 先预测 سیمانیک توکن ((以文本为条件),再预测 صداي توکن ((以 سیمانیک + مرجع سخنران 为条件) ・・・ این فاکتورسازی است مدرن TTS 能够零射 克隆声音的原因: سیمانیک مدل 处理内容; صوتی مدل 处理音色。

### 2026 کیفیت بازسازی ((بیت ها در ثانیه، بیترات 越低越好)

| Codec | Bitrate | PESQ | ViSQOL |
|-------|---------|------|--------|
| Opus-20kbps | 20 kbps | 4.0 | 4.3 |
| EnCodec-6kbps | 6 kbps | 3.2 | 3.8 |
| DAC-6kbps | 6 kbps | 3.5 | 4.0 |
| SNAC-3kbps | 3 kbps | 3.3 | 3.8 |
| Mimi-4.4kbps | 4.4 kbps | 3.1 | 3.7 |

像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像Opus 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像 像**离散 Token**(Opus 不产生这种 Token) و**generative-model quality**(LM 能如何使用这些代币)


```figure
rvq-codec-cascade
```

## ساختش

### 步骤 1: با استفاده از EnCodec کدگذاری

```python
from encodec import EncodecModel
import torch

model = EncodecModel.encodec_model_24khz()
model.set_target_bandwidth(6.0)  # kbps

wav = torch.randn(1, 1, 24000)
with torch.no_grad():
    encoded = model.encode(wav)
codes, scale = encoded[0]
# codes: (1, n_codebooks, n_frames), dtype=int64
```

6 kbps 时`n_codebooks=8`◊ هر کد 0-1023 ((10 بایت) ◊

### 步骤 2: کدگذاری و بازسازی اندازه گیری

```python
with torch.no_grad():
    wav_recon = model.decode([(codes, scale)])

from torchaudio.functional import compute_deltas
import torch.nn.functional as F

mse = F.mse_loss(wav_recon[:, :, :wav.shape[-1]], wav).item()
```

### 步骤 3: تقسیم سمانی-آکوستیک

```python
from moshi.models import loaders
mimi = loaders.get_mimi()

with torch.no_grad():
    codes = mimi.encode(wav)  # shape (1, 8, frames@12.5Hz)

semantic = codes[:, 0]
acoustic = codes[:, 1:]
```

کد کتاب معنوی 0 با WavLM 对齐. شما می توانید یک متن به معنوی ترانسفارمر را آموزش دهید,词表比直接到音频小得多. سپس، یک واحد منحصر به فرد آکوستیک به شکل امواج از طریق مرجع سخنران به عنوان شرایط.

### مرحله 4: چرا کدک Token بالا AR LM قابل اجرا

براي ميمي 12.5 هرتز × 8 کد بوک، يک 10 ثانیه 语音片段:

```math
N_{\text{tokens}} = 10 \times 12.5 \times 8 = 1000 \text{ tokens}
```

1000 توکن برای ترانسفورمتر برای مثال بسیار کوچک است. یک ترانسفورمتر 256M 参数 می تواند در GPU مدرن با درجه میلی ثانیه تولید شود.

## استفاده کن

问题 → کدک 映射:

| Task | Codec |
|------|-------|
| 通用音乐生成 | EnCodec-24k |
| 最高保真 reconstruction | DAC-44.1k |
| 覆盖语音的 AR LM (TTS) | SNAC or Mimi |
| 流式全双工语音 | Mimi (12.5 Hz) |
| 带文本的音效库 | EnCodec + T5 condition |
| 细粒度音频编辑 | DAC + inpainting |

经验法则:**如果你在构建 generative model，从 Mimi 或 SNAC 开始。如果你在构建压缩 pipeline，使用 Opus。**

## 常见坑

- **Codebook 太多。**添加代码簿 会线性提高忠诚性,但也会线性增加 LM 序列长度――停在8-12 个――
- **Frame-rate mismatch。**در 12.5 هرتز میمی بالا تمرین LM، سپس در 50 هرتز EnCodec بالا تنظیم دقیق،会失败.
- **假设所有 codebook 都等价。**در ميمي، کد بوک 0 حمله محتوا؛ از دست دادن آن می تواند درک را نابود کند.
- **把 reconstruction quality 当作唯一指标。**اگر ساختار معنوی بسیار بد باشد، یک کدک حتی بازسازی بسیار خوب است، همچنین ممکن است برای تولید مبتنی بر LM بی فایده باشد.

## تحویلش بده

保存为 `outputs/skill-codec-picker.md`❖ برای یک وظیفه مشخص تولید یا فشرده سازی یک کدک را انتخاب کنید

## تمرین

1. **Easy。**运行 `code/main.py`◊ آن را به یک مقدار ساز بازی مقیاس + باقی مانده،并测量 با اضافه کردن کد بوک بازسازی خطا 如何变化
2. **Medium。**نصب کردن`encodec`در بخش های زیرنویس، مقایسه 1、4、8、32 کتاب کد
3. **Hard。**加载 Mimi──Encode 一片段──把代码簿 0 替换为随机整数;decode──然后以类似的方式替换代代码簿 7──比较这两种破坏,代码簿 0 腐败 应该摧毁可理解度;代码簿 7 腐败 应该几乎不改变任何东西──

## 关键术语

| Term | 人们怎么说 | 它实际意味着什么 |
|------|-----------------|-----------------------|
| RVQ | Residual quantization | 小 codebook 级联；每个 codebook 量化前一个 residual。 |
| Frame rate | Codec speed | 每秒有多少个 Token-frame。更低 = 更快的 LM。 |
| Semantic codebook | Codebook 0 (Mimi) | 从 SSL 特征 distill 得到的 codebook；编码内容。 |
| Acoustic codebooks | 其他所有 codebook | 音色、韵律、噪声、精细细节。 |
| PESQ / ViSQOL | Perceptual quality | 与 MOS 相关的客观指标。 |
| EnCodec | Meta codec | RVQ 基线；MusicGen 使用它。 |
| Mimi | Kyutai codec | 12.5 Hz frame rate；semantic-acoustic split；支撑 Moshi。 |

## 延伸阅读

- [Défossez et al. (2023). EnCodec](https://arxiv.org/abs/2210.13438) RVQ 基线。
- [Kumar et al. (2023). Descript Audio Codec (DAC)](https://arxiv.org/abs/2306.06546) بهترین مطمئن واقعا کدک باز شده
- [Siuzdak (2024). SNAC](https://arxiv.org/abs/2410.14411) RVQ چند مقیاس
- [Kyutai (2024). Mimi codec](https://kyutai.org/codec-explainer) تقسیم معنوی-آکوستیک، نزول وولوم
- [Borsos et al. (2023). AudioLM](https://arxiv.org/abs/2209.03143) 两阶段 معنوی/آکوستیک 范式。
- [Zeghidour et al. (2021). SoundStream](https://arxiv.org/abs/2107.03312) اولین کدک RVQ قابل اجرا
