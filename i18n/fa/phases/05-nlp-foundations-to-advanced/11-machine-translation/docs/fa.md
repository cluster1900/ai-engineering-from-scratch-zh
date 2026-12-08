# ترجمه ماشین

> ترجمه برای مطالعه NLP به مدت 30 سال انجام شده است و هنوز هم در حال انجام است.

**Type:** Build
**Languages:** Python, TypeScript
**先修要求：**مرحله 5 · 10 (انتباه) ، مرحله 5 · 04 (گلوو، متن سریع، زیرکلمه)
**Time:** ~75 minutes

## 问题
یک مدل 读取一种语言的句子,并生成另一种语言的句子――长度会变化――词序会变化――有些源语言词会映射到多个目标语言词,反之亦然――习语拒绝对一映射――英语中的"من می خواهم" در فرانسه زبان "تو من را تنگ می کنی"  字面意思是"تو مرا تنگ می کنی"―― هیچ تعادل در درجه واژه ای نمی تواند در این حالت حفظ شود――

ترجمه ماشین در واقع این کار را انجام می دهد که NLP را مجبور به ایجاد کدرهای رمزگذاری کننده، توجه، ترانسفارمر ها کند و در نهایت به شکل گیری پارادایم LLM منجر شود. هر مرحله از پیشرفت به دلیل کیفیت ترجمه قابل اندازه گیری است و تفاوت بین انسان و دستگاه نیز وجود دارد.

در این دوره، به عنوان مثال، در سال 2026، یک خط تولید قابل استفاده:تدربت های پیشرفته کدگذاری چند زبانی (NLLB-200 یا mBART) ، توکن سازی زیرکلمه، جستجوی شعاع، BLEU و ارزیابی chrF و همچنین هنوز هم موارد شکست کم در تولید پیدا نشده است.

## 概念
![MT pipeline: tokenize → encode → decode with attention → detokenize](../assets/mt-pipeline.svg)

现代 MT 是在平行文中 上训练的 变体编码器-decoder──encoder 读取按其语言代码化 处理后的源──decoder 通过跨注意(درس 10) استفاده از محصول کدرها، یک بار تولید یک زیرکلمه──decoding استفاده از کرنک جستجو برای جلوگیری از دام طمع-decoding──output 会被 detokenized、detrucased,并与参考 评分对比──

سه انتخاب عملیاتی که کیفیت MT در دنیای واقعی را تعیین می کند:

- **Tokenizer.**جملاتPiece BPE 在混合语言 corpus 上训练──跨语言 مشترک لغات 正是NLLB 能实现零射语言对的原因──
- **Model size.**NLLB-200 600M می تواند در لپ تاپ 上运行。NLLB-200 3.3B است که تولید پیش فرض منتشر شده。54.5B است که سقف تحقیقات。
- **Decoding.**通用内容使用梁宽 4-5。使用长度 مجازات 避免输出 过短──在需要术语一致性 时使用限制解码──


```figure
seq2seq-alignment
```

## ساختش
### مرحله 1: یک تماس MT پیش از آموزش

```python
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM

model_id = "facebook/nllb-200-distilled-600M"
tok = AutoTokenizer.from_pretrained(model_id, src_lang="eng_Latn")
model = AutoModelForSeq2SeqLM.from_pretrained(model_id)

src = "The cats are running."
inputs = tok(src, return_tensors="pt")

out = model.generate(
    **inputs,
    forced_bos_token_id=tok.convert_tokens_to_ids("fra_Latn"),
    num_beams=5,
    length_penalty=1.0,
    max_new_tokens=64,
)
print(tok.batch_decode(out, skip_special_tokens=True)[0])
```

```text
Les chats courent.
```

سه تا چيز مهم هست`src_lang`告诉 توکنایزر 应用哪种脚本和细分――`forced_bos_token_id`告诉 decoder باید تولید کند کدام زبان ها هستند؟

### مرحله 2: BLEU و chrF

BLEU  اندازه گیری خروجی با ارتباط  میان n-گرام تعادل ٬ چهار نوع اندازه های n-گرام مرجع ٬ 1-4)٬ متوسط هندسی، و همچنین مجازات کوتاه مدت خروجی در مورد بیش از یک مقدار کوتاه٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ ٬ 

chrF  اندازه گیری F-score سطح شخصیتها。 برای زبان های غنی شکل حساس تر است، زیرا BLEU می تواند با BLEU در یک گزارش مطابقت داشته باشد。

```python
import sacrebleu

hypotheses = ["Les chats courent."]
references = [["Les chats courent."]]

bleu = sacrebleu.corpus_bleu(hypotheses, references)
chrf = sacrebleu.corpus_chrf(hypotheses, references)
print(f"BLEU: {bleu.score:.1f}  chrF: {chrf.score:.1f}")
```

始终使用 `sacrebleu`️ این استاندارد سازی است، اجازه دهید عدد بین کاغذ ها مقایسه شود️ خود نوشت محاسبه BLEU 正是来源 غلط هدایت است️

### سه طبقه ارزیابی درجه (2026)

现代 MT ارزیابی استفاده از سه دسته از متریک های متریک استفاده کنید.

- **Heuristic**(BLEU, chrF) ――快速、基于引用、可解释,但对对抛词不敏感──用于传统比较和回归检测──
- **Learned**(COMET، BLEURT، BERTScore) ―― در قضاوت انسانی 上训练的神经模型; مقایسه ترجمه با منبع و مرجع مشابهی―― از سال 2023، ارتباط ارتباط با تحقیقات COMET و MT بالاتر است و در موارد کیفیت در میان صحنه های تولید 2026 است.
- **LLM-as-judge**(بدون مرجع)  پیشنهاد یک مدل بزرگ بر اساس روانی٬ مناسب٬ طن٬ مناسبیت فرهنگی برای ترجمه ها 打分٬ وقتی در rubric 设计良好时, GPT-4 به عنوان یک قاضی با تناسب انسانها حدود 80%٬ برای استفاده از محتوای باز بدون مرجع٬

استفاده واقعی 2026`sacrebleu`计算 BLEU و chrF, استفاده `unbabel-comet`计算 COMET,并用促 LLM 作为最终面向人类的信号――在信任任何指标 用生产数据 之前,先用50-100 个标签的人类的例子 进行校准――

معیار های بدون مرجع (COMET-QE، BLEURT-QE، LLM-as-judge) اجازه دهید شما در شرایط بدون مرجع ارزیابی ترجمه ها را انجام دهید، این برای عدم وجود جفت زبان های دم طولانی ترجمه مرجع بسیار مهم است.

### مرحله 3: تولید در کجا خراب شده

لوله کار بالا در 80 درصد صورت می رود و در 20 درصد باقی می ماند صورت می شود.

- **Hallucination.**مدل 发明源 中不存在的内容──常见于不熟悉的域词典──症状:output 很流,但声称源 没有陈述的事实──调解:对域词 使用限制解码,对受管制内容 使用人文审查,并监控输出 是否比输入 长很多──
- **Off-target generation.**مدل 翻译成错误语言──NLLB در زوج های نادر زبان 上尤其容易出现这个问题──Mitiation:验证 `forced_bos_token_id`,并始终使用 زبان ID مدل چک 检查输出――
- **Terminology drift.**"برنامه گیری" در doc 1 中 تبدیل به "s'inscribe" در doc 2 中 تبدیل به "creer un compte"。 برای متن UI و رشته های کاربرانه، همبستگی بیش از کیفیت خام بیشتر مهم。
- **Formality mismatch.**法语 "تو" در مقابل "تو"،日语 مهذبیت سطوح.
- **Length explosion on short input.**很短的输入句子 经常产生过长的翻译,因为在低于约5代码源代码时长处罚会突然失效――: 减法: 使用与源长 成比例的硬最大长 cap──

### مرحله 4: برای یک دامنه تنظیم دقیق انجام دهید

مدل های پیش از آموزش عمومی هستند. ترجمه حقوقی و پزشکی و یا بازی-گفتگویی.

```python
from transformers import Trainer, TrainingArguments
from datasets import Dataset

pairs = [
    {"src": "The defendant pleaded guilty.", "tgt": "L'accusé a plaidé coupable."},
]

ds = Dataset.from_list(pairs)


def preprocess(ex):
    return tok(
        ex["src"],
        text_target=ex["tgt"],
        truncation=True,
        max_length=128,
        padding="max_length",
    )


ds = ds.map(preprocess, remove_columns=["src", "tgt"])

args = TrainingArguments(output_dir="out", per_device_train_batch_size=4, num_train_epochs=3, learning_rate=3e-5)
Trainer(model=model, args=args, train_dataset=ds).train()
```

چند هزار نمونه موازی با کیفیت بالا چند صد هزار نمونه از وب های سر و صدا را شکست داد آموزش کیفیت داده ها بزرگترین واحد در تولید است.

## استفاده کن
تولید MT سال 2026:

| Use case | Recommended starting point |
|---------|---------------------------|
| Any-to-any, 200 languages | `facebook/nllb-200-distilled-600M`（laptop）或 `nllb-200-3.3B`（production） |
| English-centric, high quality, 50 languages | `facebook/mbart-large-50-many-to-many-mmt` |
| Short runs, cheap inference, English-French/German/Spanish | Helsinki-NLP / Marian models |
| Latency-critical browser-side | ONNX-quantized Marian（~50 MB） |
| Maximum quality, willing to pay | GPT-4 / Claude / Gemini with translation prompts |

تا سال 2026، LLM ها در چندین جفت زبان بالا از مدل های MT تخصصی فراتر رفته اند، به ویژه در محتوای ادوما و زمینه طولانی بالا.

## تحویلش بده
保存为 `outputs/skill-mt-evaluator.md`:

```markdown
---
name: mt-evaluator
description: Evaluate a machine translation output for shipping.
version: 1.0.0
phase: 5
lesson: 11
tags: [nlp, translation, evaluation]
---

给定 source text 和 candidate translation，输出：

1. Automatic score estimate。你预期的 BLEU 和 chrF ranges。说明是否有 reference。
2. 五点 human-verifiable check list：(a) content preservation（无 hallucinations），(b) correct language，(c) register / formality match，(d) terminology consistency with glossary if provided，(e) 无 truncation 或 length explosion。
3. 一个需要探查的 domain-specific issue。例如 legal：named entities 和 statute citations。medical：drug names 和 dosages。UI：placeholder variables `{name}`。
4. Confidence flag。"Ship" / "Ship with review" / "Do not ship"。将它与 step 2 中发现的问题 severity 绑定。

如果 output 没有 language-ID check，拒绝 ship translation。除非 user 明确选择 reference-free scoring（COMET-QE, BLEURT-QE），否则拒绝在没有 reference 的情况下 evaluate。标记任何超过 1000 tokens 的内容，因为它很可能需要 chunked translation。
```

## تمرین
1. **Easy.**استفاده کنید`nllb-200-distilled-600M`将一个 5 句英文段落翻译成法语,再翻译回英语――衡量回路与原始的接近程度――你应该会看到语义保存,同时伴随着词选择漂移――
2. **Medium.**استفاده کنید`fasttext lid.176`یا`langdetect`برای تولیدات ترجمه 实现 زبان-ID چک 将其集成到MT call 中,让离目标代在返回前被捕
3. **Hard.**در انتخاب شما 5000 جفت دامنه corpus بالا تنظیم دقیق `nllb-200-distilled-600M` در تنظیمات دقیق                                                                                                                                                                                                                                                            

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| BLEU | Translation score | 带 brevity penalty 的 N-gram precision。[0, 100]。 |
| chrF | Character F-score | Character-level F-score。对形态丰富的语言更敏感。 |
| NMT | Neural MT | 在 parallel text 上训练的 Transformer encoder-decoder。2017+ default。 |
| NLLB | No Language Left Behind | Meta 的 200-language MT model family。 |
| Constrained decoding | Controlled output | 强制特定 tokens 或 n-grams 在 output 中出现 / 不出现。 |
| Hallucination | Invented content | source 不支持的 model output。 |

## 延伸阅读
- [Costa-jussà et al. (2022). No Language Left Behind: Scaling Human-Centered Machine Translation](https://arxiv.org/abs/2207.04672) مقاله NLLB
- [Post (2018). A Call for Clarity in Reporting BLEU Scores](https://aclanthology.org/W18-6319/)چرا؟`sacrebleu`تنها راه درست گزارش BLEU بود.
- [Popović (2015). chrF: character n-gram F-score for automatic MT evaluation](https://aclanthology.org/W15-3049/)کاغذ کرف
- [Hugging Face MT guide](https://huggingface.co/docs/transformers/tasks/translation) 实用 fine-tuning walkthrough。
