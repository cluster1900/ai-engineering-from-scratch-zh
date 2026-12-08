# 音乐生成  MusicGen, Stable Audio, Suno, و همچنین مجوز格局的剧变

> تولید موسیقی سال 2026:Suno v5 و Udio v4 主导商业市场;MusicGen, Stable Audio Open و ACE-Step 引领开源方向──技术问题基本已解决──法律问题(Warner Music $500M 和解、UMG 和解) در سال 2025-2026 دوباره شکل کامل را در زمینه──

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 02 (Spectrograms), Phase 4 · 10 (Diffusion Models)
**Time:** ~75 minutes

## 问题

文本 → 一段 30 ثانیه تا 4 دقیقه از موسیقی, حاوی歌词、人声和结构──三子问题:

1. **器乐生成。**مثل "دربان های هپ هپ لو-فی با کلید های گرم"
2. **歌曲生成（带人声 + 歌词）。**"گيتک کنترلي درباره شب هاي باراني تكساس" → 完整歌曲──Suno, Udio, YuE, ACE-Step──
3. **条件式 / 可控。**扩展已有段段、重新生成桥、切换类型、干-分离,或涂料──Udio 的涂料 +干分离 是 2026 年要对标的功能──

## 概念

![音乐生成：token-LM vs diffusion，2026 模型地图](../assets/music-generation.svg)

### 基于神经码克代码的代码 LM

Meta **MusicGen**(2023,MIT) و همچنین بسیاری از مدل های مشتق:以文本 / 旋律 ایمبدن 为条件,自归归预测 EnCodec Token(32 kHz,4 个代码书),再使用 EnCodec 解码──300M - 3.3B 参数──强基线;超过 30秒后表现吃力──

**ACE-Step**(Open Source، 4B XL در 4 ماه 2026 منتشر شد) این مسیر به تولید کامل آهنگ های با شرایط موسیقی گسترش خواهد یافت.

### بر اساس میل یا غیب انتشار

**Stable Audio (2023)**و**Stable Audio Open (2024)**در فشرده شدن صوتی频上做 latente Diffusion。擅长循环、音形设计、环境纹理──不太适合结构化完整歌曲──

**AudioLDM / AudioLDM2**: از طریق انتشار خفیه سبک T2I انجام متن به صوتی،泛化到音乐、音效、语音。

### هیبرید (生产级)  سونو، اودیو، لیریا

闭源权重──很可能是AR کدک LM + 基于 Diffusion  Vocoder,并配有专门的声音 /鼓 /旋律头──Suno v5(2026) 是ELO 1293质量领先者──Udio v4 增加了涂料 +干分离(bass,鼓,声可分开下载)──

###  ارزیابی

- **FAD (Fréchet Audio Distance)。**استفاده از ویژگی های VGGish یا PANN، اندازه گیری تولید پخش صوتی و توزیع صوتی واقعی بین ورودی 层级距离──越低越好──MusicGen کوچک:MusicCaps 上 4.5 FAD;SOTA ~3.0──
- **音乐性（主观）。**آدم ها ترجیح میدن.
- **文本-音频对齐。**امتیاز CLAP بین محصول و خروجی
- **音乐性瑕疵。**节拍错位的转场、人声短语漂移、30秒后结构丢失──

## نقشه مدل 2026

| Model | Params | Length | Vocals | License |
|-------|--------|--------|--------|---------|
| MusicGen-large | 3.3B | 30 s | no | MIT |
| Stable Audio Open | 1.2B | 47 s | no | Stability non-commercial |
| ACE-Step XL (Apr 2026) | 4B | &gt; 2 min | yes | Apache-2.0 |
| YuE | 7B | &gt; 2 min | yes, multilingual | Apache-2.0 |
| Suno v5 (closed) | ? | 4 min | yes, ELO 1293 | commercial |
| Udio v4 (closed) | ? | 4 min | yes + stems | commercial |
| Google Lyria 3 (closed) | ? | real-time | yes | commercial |
| MiniMax Music 2.5 | ? | 4 min | yes | commercial API |

## 法律格局(2025-2026)

- **Warner Music vs Suno 和解。**500 میلیون دلار. WMG در حال حاضر به Suno بالا AI شبیه سازی٬ حقوق موسیقی و تولید کننده از نظر کاربران٬ دارای حق نظارت٬ Udio بالا نیز دارای UMG و راه حل٬
- **EU AI Act**+ **California SB 942**.آای زنده شدن موسیقی باید آشکار بشه
- تحت مجوز MIT**Riffusion / MusicGen**没有合规包,但也没有商业级人声

روش تحویل ایمن:

1. فقط تولید کننده乐(MusicGen, Stable Audio Open, MIT/CC0 输出)
2. استفاده از API تجاری ((Suno, Udio, ElevenLabs Music) ،并带有按次生成的许可.
3. در آموزش خود یا مجاز در آموزش و پرورش بیشتر شرکت ها به این جا می روند.
4. برای تولید محتوا اضافه شده + متاداتا


```figure
sp-codec-tokens
```

## ساختش

### 步骤 1: استفاده از MusicGen 生成

```python
from audiocraft.models import MusicGen
import torchaudio

model = MusicGen.get_pretrained("facebook/musicgen-small")
model.set_generation_params(duration=10)
wav = model.generate(["upbeat synthwave with driving drums, 128 BPM"])
torchaudio.save("out.wav", wav[0].cpu(), 32000)
```

سه اندازه:`small`(300م، سریع)`medium`(1.5B)`large`(3.3B) ✿ کوچک 足够验证 ✿ آیا این ایده وجود دارد ✿✿

### مرحله 2: کنترل حالت

```python
melody, sr = torchaudio.load("humming.wav")
wav = model.generate_with_chroma(
    ["jazz piano cover"],
    melody.squeeze(),
    sr,
)
```

موسیقیGen-melody 接收染色,在替换节奏的同时保留调---适合把这段旋律变成弦乐四旋奏──

### مرحله 3: FAD  ارزیابی

```python
from frechet_audio_distance import FrechetAudioDistance
fad = FrechetAudioDistance()

fad.get_fad_score("generated_folder/", "reference_folder/")
```

计算 VGGish-Embedding 距离──适合类层级的归归测试;不能替代人类听众──

### مرحله 4: 加入 LLM-موسیقی جریان کار

结合 درس 7-8 中的思路:

```python
prompt = "Write a 30-second jazz loop. Describe the drums, bass, and piano voicing."
description = llm.complete(prompt)
music = musicgen.generate([description], duration=30)
```

## استفاده کن

| Goal | Stack |
|------|-------|
| 器乐 sound design | Stable Audio Open |
| 游戏 / adaptive music | Google Lyria RealTime (closed) |
| 带人声的完整歌曲（商业） | Suno v5 or Udio v4 with explicit license |
| 带人声的完整歌曲（开源） | ACE-Step XL or YuE |
| 短广告 jingle | MusicGen melody-conditioned on a hummed reference |
| 音乐视频背景 | MusicGen + Stable Video Diffusion |

## سال 2026 هنوز در معرض خطر تولید است

- **版权洗白 prompt。**" آهنگ به سبک تیلور سوئیفت "  商业 سونو / اودیو 现在会过这些,开源模型不会――添加你自己的过列表――
- **30 秒后的重复 / 漂移。**AR 模型会循环── برای تولید چند بار به صورت کراس فید، یا با استفاده از ACE-Step  بدست آوردن یکپارچگی ساختاری──
- **Tempo 漂移。**模型会偏离 BPM──在 prompt 中使用BPM برچسب,并使用图书馆的 `beat_track`بعد از انجامش
- **人声清晰度。**Suno 很出色;开源模型在人声单词上常常很糊──如果歌词重要,使用商业API或细节调──
- **Mono 输出。**开源模型生成 mono یا假立体 用合适的立体重建 升级(مثلاً، پخش کلیه کارتیزیا) 

## تحویلش بده

保存为 `outputs/skill-music-designer.md`◊ برای یک بار انتشار موسیقی 选择模型、许可策略、长度 / 结构计划和披露 мета数据。

## تمرین

1. **Easy.**运行 `code/main.py`△ با استفاده از ASCII 符号 برای تولید یک generative和弦 انجام می شود △ 鼓 الگوی، یعنی یک نقاشی موسیقی-gen △ اگر مایل باشد، می توان با هر رندر MIDI 播放。
2. **Medium.**نصب کردن`audiocraft`, استفاده از MusicGen-small  برای 4  ژانر فوری 生成 10 秒片段,并根据参考 ژانر مجموعه 测量 FAD。
3. **Hard.**استفاده از ACE-Step (((یا MusicGen-melody) ، با استفاده از پیام های مختلف برای یک آهنگ برای یک قسمت زنده شده است.

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------|----------|
| FAD | Audio FID | 真实音频与生成音频的 Embedding 分布之间的 Fréchet distance。 |
| Chromagram | 作为 pitches 的旋律 | 每帧 12 维 Vector；作为 melody conditioning 的输入。 |
| Stems | 乐器 tracks | 分离出的 bass / drums / vocals / melody，格式为 WAV。 |
| Inpainting | 重新生成某一段 | Mask 一个时间窗口；模型只重新生成那一段。 |
| CLAP | Text-audio CLIP | 对比式 audio-text Embedding；评估 text-audio alignment。 |
| EnCodec | Music codec | MusicGen 使用的 Meta neural codec；32 kHz，4 个 codebooks。 |

## 延伸阅读

- [Copet et al. (2023). MusicGen](https://arxiv.org/abs/2306.05284)  开源自归归基准
- [Evans et al. (2024). Stable Audio Open](https://arxiv.org/abs/2407.14358) طراحی صدا 默认选择。
- [ACE-Step](https://github.com/ace-step/ACE-Step) 开源 4B 完整歌曲生成器,2026 年 4 月。
- [Suno v5 platform docs](https://suno.com) 商业质量领先者。
- [AudioLDM2](https://arxiv.org/abs/2308.05734) استفاده از موسیقی + 音效 音效 潜伏 انتشار
- [WMG-Suno settlement coverage](https://www.musicbusinessworldwide.com/suno-warner-music-settlement/) سال 2025 11 月先例。
