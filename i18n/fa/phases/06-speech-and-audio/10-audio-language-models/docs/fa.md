# مدل های زبان صوتی  Qwen2.5-Omni, صوتی فلامینگو, GPT-4o صوتی

> مدل های صوتی زبان 2026 می توانند در مورد语音 + 环境声音 + 音乐 مورد بررسی قرار گیرند. Qwen2.5-Omni-7B در MMAU-Pro به GPT-4o Audio 水平 برسد.

**Type:** Learn
**Languages:** Python, TypeScript
**Prerequisites:** Phase 6 · 04 (ASR), Phase 12 · 03 (Vision-Language Models), Phase 7 · 10 (Audio Transformers)
**Time:** ~45 分钟

## 问题

شما 5 ثانیه دارید: سگ می زند، کسی می گوید "بند!" سپس خاموش است.

- **转写。**"گفت چی؟" این حوزه ی ASR است.
- **语义推理。**"آيا اين مرد خطر داره؟" بايد با هم درک کنيم سگ چي ميگه + چي ميگه + خاموشه.
- **音乐推理。**"چيه سازي در حال اجرا ميوود؟"
- **长音频检索。**"در اين 90 دقیقه، استاد کجا شرحي از نزول درجه اي داد؟"

یک مدل که می تواند با یک جواب سریع به همه این سوالات جواب دهد**audio-language model**(LALM / ALM) ✿: این از خالص ASR متفاوت است:LALMs 输出自由形式的自然语言答案,而不仅仅是转录

## 概念

![Audio-language model: audio encoder + projector + LLM decoder](../assets/alm-architecture.svg)

### 三组件模板

هر سال 2026 لالم شهر هاي مشابهي داشته باشن

1. **Audio encoder.**کدگر همسری · BEATs · CLAP · WavLM · یا هر مدل خود تعریف شده کدگر。
2. **Projector.**خطی یا MLP،把 صدا-کودر ویژگی های 桥接到 LLM ỹs token embedding 空间。
3. **LLM.**基于 Llama / Qwen / Gemma 的 decoder──接收交错的文本 + آڈیو توکن ها;生成文本──

آموزش:

- **Stage 1.**结 کدر + LLM; فقط در ASR / عنوان داده ها روی پروژکتور آموزش
- **Stage 2.**در آموزش های بعدی 音频任务上进行 کامل / LoRA fine-tune ((QA、 استدلال、 درک موسیقی) ]]
- **Stage 3（可选）。**صدا در / صدا خارج 会添加语音解码器──Qwen2.5Omni 和 AF3-Chat 会这样做──

### نقشه مدل 2026

| Model | Backbone | Audio encoder | Output modality | Access |
|-------|----------|---------------|-----------------|--------|
| Qwen2.5-Omni-7B | Qwen2.5-7B | Custom + Whisper | text + speech | Apache-2.0 |
| Qwen3-Omni | Qwen3 | Custom | text + speech | Apache-2.0 |
| Audio Flamingo 3 | Qwen2 | AF-CLAP | text | NVIDIA non-commercial |
| Audio Flamingo Next | Qwen2 | AF-CLAP v2 | text | NVIDIA non-commercial |
| SALMONN | Vicuna | Whisper + BEATs | text | Apache-2.0 |
| LTU / LTU-AS | Llama | CAV-MAE | text | Apache-2.0 |
| GAMA | Llama | AST + Q-Former | text | Apache-2.0 |
| Gemini 2.5 Flash/Pro (closed) | Gemini | proprietary | text + speech | API |
| GPT-4o Audio (closed) | GPT-4o | proprietary | text + speech | API |

### شاخص 现实检查(2026)

**MMAU-Pro.**1800 个 QA 对, پوشش سخنرانی / صدا / موسیقی / مخلوط.

| Model | Overall | Speech | Sound | Music | Multi-audio |
|-------|---------|--------|-------|-------|-------------|
| Gemini 2.5 Pro | ~60% | 73.4% | 51.9% | 64.9% | ~22% |
| Gemini 2.5 Flash | ~57% | 73.4% | 50.5% | 64.9% | 21.2% |
| GPT-4o Audio | 52.5% | — | — | — | 26.5% |
| Qwen2.5-Omni-7B | 52.2% | 57.4% | 47.6% | 61.5% | ~20% |
| Audio Flamingo 3 | ~54% | — | — | — | — |
| Audio Flamingo Next | LongAudioBench 上的 SOTA | — | — | — | — |

**multi-audio 列对所有模型都很致命。**احتمال تصادفی از چند گزینه = 25٪؛ اکثر مدل ها در این سطح هستند.

### LALM ها در سال 2026 مناسب برای استفاده در کجا هستند

- **呼叫中心录音的合规审计。**"آیا صندلی به وضوحیه ی ضروری اشاره کرده؟"
- **无障碍。**به کاربری ناشنوا توضیح دهید
- **内容审核。**检测暴力语言 + 威胁语气 + 背景上下文。
- **播客 / 会议章节划分。**语义摘要،而不只是说话者转而而来
- **音乐目录分析。**"فراهمون تمام آهنگ هاي با بخش بي رو پيدا کنيد"

### هنوز هم برای استفاده مناسب نیستند

- 细粒度乐理 (→ درجه پایین تر از و弦)
- برای گفتگو طولانی با افراد مرتبط با صحبت کردن بیشتر از 10 دقیقه بعد از بازگشت
- مقایسه با صداهای چندگانه (۲۲-۲۶ درصد فقط با صداهای چندگانه)
- 实时流式推理 (زیادہ تر این ها نتیجه گیری دسته بندی از اینترنت است)


```figure
v4-alm-tokens
```

## ساختش

### 步骤 1: 查询 Qwen2.5-Omni

```python
from transformers import AutoModelForCausalLM, AutoProcessor

processor = AutoProcessor.from_pretrained("Qwen/Qwen2.5-Omni-7B")
model = AutoModelForCausalLM.from_pretrained("Qwen/Qwen2.5-Omni-7B", torch_dtype="auto")

audio, sr = load_wav("clip.wav", sr=16000)
messages = [{
    "role": "user",
    "content": [
        {"type": "audio", "audio": audio},
        {"type": "text", "text": "What sounds do you hear, and what's happening?"},
    ],
}]
inputs = processor.apply_chat_template(messages, tokenize=True, return_tensors="pt")
output = model.generate(**inputs, max_new_tokens=200)
print(processor.decode(output[0], skip_special_tokens=True))
```

### 步骤 2: پروژکتور 模式

```python
import torch.nn as nn

class AudioProjector(nn.Module):
    def __init__(self, audio_dim=1280, llm_dim=4096):
        super().__init__()
        self.down = nn.Linear(audio_dim, llm_dim)
        self.act = nn.GELU()
        self.up = nn.Linear(llm_dim, llm_dim)

    def forward(self, audio_features):
        return self.up(self.act(self.down(audio_features)))
```

همینطور است. پروژکتور معمولاً 1-3 لایه خطی است.

### 步骤 3: بنچ مارک MMAU / LongAudioBench

```python
from datasets import load_dataset
mmau = load_dataset("gamma-lab-umd/MMAU-Pro", split="test")
mcq = mmau.filter(lambda item: len(item["choices"] or []) > 1)

correct = 0
for item in mcq:
    answer = call_model(item["audio_path"], item["question"], item["choices"])
    if answer == item["answer"]:
        correct += 1
print(f"Accuracy: {correct / len(mcq):.3f}")
```

`audio_path` 指向 در مخزن داده ها`data.zip`(حدود 47 GB) ،评分前需要先下载并解压. این چرخه دقیق فقط بررسی عقل است، نه ارزیابی رسمی معیار، بنابراین اعداد آن نمی تواند با نتایج منتشر شده MMAU-Pro مقایسه شود.`model_output`列, سپس运行 [MMAU-Pro 仓库](https://github.com/sonalkum/MMAUPro)در وسط`evaluate_mmau_pro_comprehensive.py`✿分别 گزارش هر ✿`category`(خطاب، صدا، موسیقی، چند و سایر دسته بندی ها)

## استفاده کن

| Task | 2026 pick |
|------|-----------|
| 自由形式 audio QA（open） | Qwen2.5-Omni-7B |
| 长音频上最好的 open 模型 | Audio Flamingo Next |
| 最好的 closed 模型 | Gemini 2.5 Pro |
| Voice-in / voice-out agent | Qwen2.5-Omni 或 GPT-4o Audio |
| 音乐推理 | Audio Flamingo 3 或 2（music-specialized AF-CLAP） |
| 呼叫中心审计 | Gemini 2.5 Pro via API，结合基于你的 policy docs 的 RAG |

## 陷

- **过度信任 multi-audio。**اگر وظیفه شما نیاز به "چطوری X" داشته باشد، عملکرد نزدیک به سطح هر چیزی واقعی است.
- **长音频退化。**超过 10 分钟后, بیشتر مدل ها از جمله سخنرانی کنندگان می شوند 会崩――先日记ze(درس 6),再总结――
- **沉默上的幻觉。**استفاده از Whisper encoder ♂️ LALMs 会继承同类 Whisper-style 问题──使用 VAD-gate──
- **Benchmark cherry-picking。**پست های وبلاگ فروشنده 会突出最佳类别──自运行 MMAU-Pro کثیر صوتی 子集──

## تحویلش بده

保存为 `outputs/skill-alm-picker.md`◊为给定的音频理解任务选择 LALM + فرعی شاخص + حالت خروجی (با متن در مقابل صحبت)

## تمرین

1. **简单。**运行 `code/main.py`,查看一个玩具投影器模式 + 假 LALM 对 (صوتی-嵌入, متن-چیزنی) →输出چیزنی 的路由──
2. **中等。**در 100 مورد سخنرانی MMAU-Pro بالا به Qwen2.5 Omni-7B 打分―― با گزارش های دیجیتال مقایسه――
3. **困难。**构建一个最小的音频标题基线:BEATs کدگر + 2 لایه پروژکتور + منجمد Llama-3.2-1B── فقط در AudioCaps 上细调 پروژکتور──与Clotho-AQA 上的 SALMONN 比较──

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| LALM | Audio ChatGPT | Audio encoder + projector + LLM decoder. |
| Projector | Adapter | 将音频特征映射到 LLM Embedding 空间的小型 MLP。 |
| MMAU | 这个 benchmark | 覆盖 speech、sound、music 的 10k audio-QA 对。 |
| MMAU-Pro | 更难的 MMAU | 1800 个 multi-audio / reasoning-heavy 问题。 |
| LongAudioBench | 长形式 eval | 带语义查询的多分钟片段。 |
| Voice-in / voice-out | Speech-native | 模型接收语音并输出语音，不绕经文本。 |

## 延伸阅读

- [Chu et al. (2024). Qwen2-Audio](https://arxiv.org/abs/2407.10759) 参考架构。
- [Alibaba (2025). Qwen2.5-Omni](https://huggingface.co/Qwen/Qwen2.5-Omni-7B) گفتار در گفتار بیرون
- [NVIDIA (2025). Audio Flamingo 3](https://arxiv.org/abs/2507.08128) باز کردن صدا بلند 领先者。
- [NVIDIA (2026). Audio Flamingo Next](https://arxiv.org/abs/2604.10905) LongAudioBench SOTA。
- [Tang et al. (2023). SALMONN](https://arxiv.org/abs/2310.13289) دوگانه کدگذاری 先驱。
- [MMAU-Pro leaderboard](https://mmaubenchmark.github.io/) 2026 实时排名──
