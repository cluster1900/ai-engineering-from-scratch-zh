# 音频生成

> 音频是 16-48 kHz یک سیگنال 1-D است. 五秒片段 دارای 80-240k نمونه است. 没有任何变压器会直接参加这个序列. 2026 سال هر مدل صوتی تولید با یک راه حل مشابه: کدک عصبی: 编码器, SoundStream, DAC) 音频 را به 50-75 Hz از الگوهای جدا شده فشرده کنید. سپس توسط مدل Transformer یا Diffusion 生成 Token.

**类型：**ساخت و ساز
**语言：**پایتون، تایپ اسکریپت
**先修要求：**مرحله 6 · 02(فزونهای صوتی)
**时间：**حدود 45 دقیقه

## 问题

سه دسته:

1. **Text-to-speech。**给定文本,生成语音──干净语音是窄带的,并且有很强的音质结构,已经可以通过变压器-over-tokens 很好地解决──VALL-E(Microsoft)、NaturalSpeech 3、ElevenLabs、OpenAI TTS──
2. **音乐生成。**给定一个快速(文本、旋律、弦进步、类型),生成音乐──分布宽得多──音乐Gen(Meta)、Stable Audio 2.5、Suno v4、Udio、Riffusion──
3. **音频效果 / sound design。**给定一个提示,生成环境声或 Foley──AudioGen、AudioLDM 2、Stable Audio Open──

این سه تا کار بر روی یک پایه عمل می کند: کدک صوتی عصبی + توکن-AR یا ژنراتور انتشار.

## 概念

![Audio generation: codec tokens + transformer or diffusion](../assets/audio-generation.svg)

### کدک های صوتی عصبی

Encodec(Meta,2022)、SoundStream(Google,2021)、Descript Audio Codec(DAC,2023)。 یک کدگر کنوولوشنالی شکل موج را به هر مرحله زمانی یک ویکتور فشرده می کند؛ ویکتور باقیمانده کوانتاسیون(RVQ) هر ویکتور را به K 个 کد بوک انڈیکس تبدیل می کند.

```
waveform (16000 samples/sec)
    └─ encoder conv ─┐
                     ├─ RVQ layer 1 → indices at 75 Hz
                     ├─ RVQ layer 2 → indices at 75 Hz
                     ├─ ...
                     └─ RVQ layer 8
```

### دو نوع تولیدات

**Token-autoregressive。**将 RVQ Token 展平成一个序列,运行单独解码器 Transformer。MusicGen 使用"延迟并行" 以并行方式发发出 K 个代码书流,并为每个流 设置对冲──VALL-E 根据文本提示 + 3 秒语音样本 生成语音 Token。

**Latent diffusion。**将 codec Token 打包为连续潜伏,或用分类传播对其建模――Stable Audio 2.5 在连续音频潜伏 上使用流相对应──AudioLDM 2 使用文字到邮件到音频传播──

روند سال 2024-2026: جریان مطابقت دارد 正在音乐领域胜出(推理更快、样本 更干净), در حالی که توکن-AR 仍然主导语音,因为它自然因果,并且非常适合流媒体──

## منظره تولید

| System | Task | Backbone | Latency |
|--------|------|----------|---------|
| ElevenLabs V3 | TTS | Token-AR + neural vocoder | ~300ms first token |
| OpenAI GPT-4o audio | Full-duplex speech | End-to-end Multimodal AR | ~200ms |
| NaturalSpeech 3 | TTS | Latent flow matching | Non-streaming |
| Stable Audio 2.5 | Music / SFX | DiT + flow matching on audio latents | ~10s for 1-minute clip |
| Suno v4 | Full songs | Undisclosed; token-AR suspected | ~30s per song |
| Udio v1.5 | Full songs | Undisclosed | ~30s per song |
| MusicGen 3.3B | Music | Token-AR on Encodec 32kHz | Real-time |
| AudioCraft 2 | Music + SFX | Flow matching | ~5s for 5s clip |
| Riffusion v2 | Music | Spectrogram diffusion | ~10s |


```figure
score-matching
```

## ساختش

`code/main.py`模拟核心思想: در ترکیب "آدیو توکن" 序列上训练一个微小的下一个代号变压器,这些序列来自两种不同的"风格"(风格A 为低代号和高代号交换,风格B 为单调) 基于风格 进行条件并样子

### 步骤 1: ساخت توکن های صوتی

```python
def make_tokens(style, length, vocab_size, rng):
    if style == 0:  # "speech-like": alternating
        return [i % vocab_size for i in range(length)]
    # "music-like": ramp
    return [(i * 3) % vocab_size for i in range(length)]
```

### مرحله 2: آموزش یک پیش بینی کننده کوچک توکن

یک پیش بینی کننده سبک سبک بیگرام مبتنی بر سبک شرایطی است.

### 步骤 3: نمونه ای مشروط

给定风格 Token 和 شروع کردن token, از پیش بینی توزیع نمونه 下一个 Token。持续生成 20-40 个 Token。

## 陷

- **Codec quality caps output quality。**اگر کدک 无法忠实表示某声音,再高质量生成器 也帮不上忙――DAC بهترین انتخاب در حال حاضر در برنامه باز است――
- **RVQ error accumulation。**هر لایه RVQ در سطحی باقی مانده از ساخت قبل بود. خطا سطحی اول خواهد گسترش یافت.
- **Musical structure。**75 هرتز 下 30 秒 توکن  بیش از 20k 个──对Transformer 很难──MusicGen استفاده از پنجره اسلایدر + ادامه سریع;Stable Audio استفاده از کلیپ کوتاه + کراس فایدر──
- **Artifacts at boundaries。**生成 کلیپ   بین کراسفیدینگ  نیاز به احتیاط اضافه کردن
- **Clean-data appetite。**音乐 generator 需要数万小时授权音乐──Suno / Udio RIAA دعوی(2024)
- **Voice cloning ethics。**یک نمونه 3 ثانیه اضافه یک متن فوری 就足以让 VALL-E / XTTS / ElevenLabs 克隆声音── هر مدل تولید نیاز به تشخیص سوء استفاده + لیست های اختیاری دارد──

## استفاده کن

| Task | 2026 stack |
|------|------------|
| Commercial TTS | ElevenLabs, OpenAI TTS, or Azure Neural |
| Voice cloning (consent-verified) | XTTS v2 (open) or ElevenLabs Pro |
| Background music, fast | Stable Audio 2.5 API, Suno, or Udio |
| Music with lyrics | Suno v4 or Udio v1.5 |
| Sound effects / Foley | AudioCraft 2, ElevenLabs SFX, or Stable Audio Open |
| Real-time voice agent | GPT-4o realtime or Gemini Live |
| Open-weights music research | MusicGen 3.3B, Stable Audio Open 1.0, AudioLDM 2 |
| Dubbing / translation | HeyGen, ElevenLabs Dubbing |

## تحویلش بده

保存 `outputs/skill-audio-brief.md` مهارت در دریافت یک خلاصه صوتی (تاستی،مدت،طریقه،صوت، مجوز) ،并输出:نموذج + میزبانی、فروش فرم ((تگ های ژانر٬صففات سبک٬مارکرهای ساختاری)  کدک + ژنراتور + زنجیره vocoder٬پروتوکول تخم، و همچنین برنامه ارزیابی (MOS / CLAP score / CER for TTS / user A/B) 

## تمرین

1. **简单。**运行 `code/main.py`و مشخصه تنظیم سبک.
2. **中等。**添加延迟并行解码:模拟 2 条 جریان توکن، آنها باید یک مرحله از تعویض را حفظ کنند.
3. **困难。**استفاده از HuggingFace transformers 在本地运行 MusicGen-small。用三种不同的提示 生成 10秒剪辑;对风格的依恋做 A/B。

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Codec | "Neural compression" | 用于音频的 Encoder / decoder；典型输出是 50-75 Hz Token。 |
| RVQ | "Residual VQ" | K 个 quantizer 的级联；每个都建模前一个的 residual。 |
| Token | "One codec symbol" | 指向 codebook 的离散 index；通常为 1024 或 2048。 |
| Delayed parallel | "Offset codebooks" | 以 staggered offset 发出 K 条 Token stream，从而减少 sequence length。 |
| Flow matching | "The 2024 win for audio" | diffusion 的 straighter-path 替代方案；sampling 更快。 |
| Voice prompt | "3-second sample" | 引导克隆声音的 speaker Embedding 或 Token prefix。 |
| Mel spectrogram | "The visual" | Log-magnitude perceptual spectrogram；许多 TTS system 会使用。 |
| Vocoder | "Mel to wave" | 将 mel spectrogram 转回音频的 neural component。 |

## توجه به تولید:音频是 جریان مشکل

音频 یک نوع از راه حل خروجی است که انتظار کاربران *边生成边到达* را دارد، نه یک بار تمام بازگشتها. به اصطلاح، این به معنای TPOT  بسیار مهم است. زمان در هر نماد خروجی است.

دو ساختار پس از:

- **Flow-matching audio models cannot stream trivially。**Stable Audio 2.5 و AudioCraft 2 会一次性 render 固定长度的 clip──若要流, نیاز به کلیپ تقسیم قطعه 并叠加界限, قابل درک برای پخش پنجره های اسلایدینگ; در مقایسه با مدل AR کدک, افزایش خواهد شد 100-300ms تاخیر overhead──

اگر محصول "چات صدا زنده" یا "موسيقی در زمان واقعی" باشد، مسیر کدک AR را انتخاب کنید.

## 延伸阅读
- [Défossez et al. (2022). Encodec: High Fidelity Neural Audio Compression](https://arxiv.org/abs/2210.13438) کدک 标准。
- [Zeghidour et al. (2021). SoundStream](https://arxiv.org/abs/2107.03312) اولین کدک صوتی عصبی گسترده ای
- [Kumar et al. (2023). High-Fidelity Audio Compression with Improved RVQGAN (DAC)](https://arxiv.org/abs/2306.06546) DAC。
- [Wang et al. (2023). Neural Codec Language Models are Zero-Shot Text to Speech Synthesizers (VALL-E)](https://arxiv.org/abs/2301.02111) وال-ای
- [Copet et al. (2023). Simple and Controllable Music Generation (MusicGen)](https://arxiv.org/abs/2306.05284) موسیقیGen。
- [Liu et al. (2023). AudioLDM 2: Learning Holistic Audio Generation with Self-supervised Pretraining](https://arxiv.org/abs/2308.05734) AudioLDM 2
- [Stability AI (2024). Stable Audio 2.5](https://stability.ai/news/introducing-stable-audio-2-5) استفاده از تطابق جریان  2025 متن به موسیقی
