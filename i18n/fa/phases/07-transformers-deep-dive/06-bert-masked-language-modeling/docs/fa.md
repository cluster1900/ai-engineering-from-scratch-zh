# برت  مدل سازی زبان مخفي

> GPT 预测下一个词――BERT 预测缺失的词――只差一句话,却带来了半十年的各种嵌入式形――

**类型:**ساخت و ساز
**语言:**پیتون، زنگ
**先修:**مرحله 7 · 05 (تازه ترانسفارمر) ، مرحله 5 · 02 (文本表示)
**时间:**45 دقیقه

## 问题

در سال 2018، هر NLP 任务情感分析、NER、QA、entailment都将在自己的标签数据上从头训练自己的模型──当时还没有可以细节调整的预训练 理解英语检查点──ELMo (2018) 证明可以使用双向 LSTM预训文本嵌入;它有帮助,但泛化能力不够──

BERT (Devlin et al. 2018) یک سوال مطرح کرد: اگر ما یک کدگر ترانسفارمر را بگیریم، در هر جمله در اینترنت آن را آموزش دهیم، و آن را بر اساس دو طرفه آن را مجبور کنیم، چه اتفاقی می افتد؟ پس شما فقط نیاز به تنظیم دقیق در ماموریت پایین دارید.

نتیجه این است: در 18 ماه، برت و تغییرات آن (روبرت، البرت، الکترا) در آن زمان بر تمام لیست برتر NLP حاکم شدند. تا سال 2020، هر موتور جستجو روی زمین، یک لوله بررسی محتوا و سیستم جستجو معنوی دارد.

تا سال 2026، مدل های فقط کدگذاری هنوز هم ابزار طبقه بندی، بازیابی و ساختاری هستند. آنها سرعت کار هر توکن را نسبت به کدگذاری 快 510×، در حالی که ادغام آنها ساختار هر ستک بازیابی مدرن است.

## 核心概念

![Masked language modeling: pick tokens, mask them, predict originals](../assets/bert-mlm.svg)

### 訓練信号

取一个句子:`the quick brown fox jumps over the lazy dog`

随机 ماسک 15% 的 توکن:

```
input:  the [MASK] brown fox jumps [MASK] the lazy dog
target: the  quick brown fox jumps  over  the lazy dog
```

训练模型在被面具的位置预测原始标签──因为 رمزگذاری دو جهت است، بنابراین در موقعیت 1 预测 `[MASK]`时, می توان از موقعیت 2+ استفاده کرد `brown fox jumps`. . این دقیقا چیزیه که GPT نمی کنه

### ماسک BERT 规则

در نماد 15٪ از نماد مورد استفاده قرار می گیرد:

- 80 درصد به عنوان`[MASK]`
- 10 درصد به عنوان نماد هر وقت عوض می شوند.
- 10 درصد تغییر نمی کند

چرا هميشه استفاده نميکنه؟`[MASK]`چون`[MASK]`در زمان تحليل هرگز ظاهر نخواهد شد. اگر مدل آموزش در 100٪ از موقعیت ماسک شده انتظار می رود.`[MASK]`، در زمان پیش از تمرین و تنظیم دقیق بین ایجاد توزیع انحراف ٬10% 随机 + 10% 不变能让模型保持稳健٬٬

### پیش بینی جمله بعدی (NSP) و چرا حذف شده است

برت نیز آموزش داده است NSP: به دو جمله A و B، پیش بینی B آیا در A                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        

### تغییر سال ۲۰۲۶:ModernBERT

برترین جدید از سال 2024 با استفاده از اجزای پایه از سال 2026 بلاک بازسازی:

| Component | Original BERT (2018) | ModernBERT (2024) |
|-----------|----------------------|-------------------|
| Positional | Learned absolute | RoPE |
| Activation | GELU | GeGLU |
| Normalization | LayerNorm | Pre-norm RMSNorm |
| Attention | Full dense | Alternating local (128) + global |
| Context length | 512 | 8192 |
| Tokenizer | WordPiece | BPE |

همچنین متفاوت از استیک سال 2018، آن را به طور اولیه پشتیبانی از فلاش توجه. در طول دنباله 8K, سرعت استدلال نسبت به DeBERTa-v3 快 23×, در عین حال GLUE 分数 بهتر.

### استفاده از کدگر در سال 2026

| Task | 为什么 encoder 胜过 decoder |
|------|------------------------------|
| Retrieval / semantic search embeddings | Bidirectional context = 每个 Token 更好的 Embedding 质量 |
| Classification (sentiment, intent, toxicity) | 一次 forward pass；没有生成开销 |
| NER / token labeling | 逐位置输出，天然 bidirectional |
| Zero-shot entailment (NLI) | encoder 顶部的 classifier head |
| Reranker for RAG | Cross-encoder scoring，比 LLM rerankers 快 10x |


```figure
transformer-residual
```

## ساختش

### 步骤 1: منطق پنهان کردن

见 `code/main.py`函数 `create_mlm_batch`接收一个代码 ID 列表、语音尺寸 和面具概率──返回输入 IDs(已应用面具) 和标签((只在面具位置有值,其他位置为 -100这是PyTorch的无视索引 约定) 

```python
def create_mlm_batch(tokens, vocab_size, mask_prob=0.15, rng=None):
    input_ids = list(tokens)
    labels = [-100] * len(tokens)
    for i, t in enumerate(tokens):
        if rng.random() < mask_prob:
            labels[i] = t
            r = rng.random()
            if r < 0.8:
                input_ids[i] = MASK_ID
            elif r < 0.9:
                input_ids[i] = rng.randrange(vocab_size)
            # else: keep original
    return input_ids, labels
```

### مرحله 2: در یک corpus کوچک 上运行 پیش بینی MLM

در شامل 20 کلمه کلمه ی لغات٬ 200 جمله در آموزش یک کدر 2 لایه + سر MLM٬ بدون درجه بندی٬ ما فقط به پیش رفتن از آزمون های ذهنی٬ آموزش کامل نیاز به PyTorch٬

### مرحله 3: مقایسه ماسک

展示三路规则  چگونه مدل در بی وجود باشد`[MASK]`در شرایطی که هنوز هم قابل استفاده است، جمله های بدون ماسک و جمله های پوشیده را به طور جداگانه پیش بینی می کند، هر دو باید نماد توزیع منطقی ایجاد کنند، زیرا مدل در تمرین دو الگوی را دیده است.

### مرحله 4: سر را خوب تنظیم کنید

در یک مجموعه داده های احساسات اسباب بازی بالا، با سر طبقه بندی  جایگزین سر MLM ٬ فقط سر آموزش ٬ کدگذاری 结 ٬ این همان مدل ای است که هر BERT 应用 دنبال می کند٬

## استفاده کن

```python
from transformers import AutoModel, AutoTokenizer

tok = AutoTokenizer.from_pretrained("answerdotai/ModernBERT-base")
model = AutoModel.from_pretrained("answerdotai/ModernBERT-base")

text = "Attention is all you need."
inputs = tok(text, return_tensors="pt")
out = model(**inputs).last_hidden_state   # (1, N, 768)
```

**Embedding models 是 fine-tuned BERT。** `sentence-transformers``all-MiniLM-L6-v2`این مدل با استفاده از ضایعات متناقض آموزش BERT...

**Cross-encoder rerankers 也是 fine-tuned BERT。**در`[CLS] query [SEP] doc [SEP]`上做 زوج طبقه بندی── پرسش 和 دوکتر توجه دو جهت،正是 کراس کدگر 相比 دو کدگر 具有质量优势的原因──

**2026 年什么时候不该选 BERT。**任何生成式任务──编码器 没有合理方式 autoregressively 生成 Token──另外: هر یک از پارامای 1B زیر زیر٬ از جمله کوچک ترین کدگر 能够以更高灵活性 به همان کیفیت وظایف (Phi-3-Mini, Qwen2-1.5B) ٬

## تحویلش بده

见 `outputs/skill-bert-finetuner.md`◊ این مهارت خواهد بود برای طبقه بندی جدید یا استخراج  وظیفه تعریف BERT fine-tune دامنه √ ریخته پشتی  انتخاب٬ سر 规格、数据、eval、停止条件) ◊

## تمرین

1. **Easy.**运行 `code/main.py`, و چاپ 10000 توکن ماسک بالا تقسیم شده بود. تایید شده که حدود 15 درصد از انتخاب شده اند.`[MASK]`
2. **Medium.**实现 whole-word masking: اگر یک کلمه توسط Tokenizer 切成 زیرکلمات،则一起 ماسک 所有 زیرکلمات,或全部不掩饰――衡量这是否能在500句体上提升MLM دقت――
3. **Hard.**در ۱۰ هزار جمله از مجموعه داده های عمومی آموزش یک BERT کوچک (۲ لایه، d=۶۴) برای تنظیم حس SST-2`[CLS]`نمادها با پارامز مطابقت دارند.

## 关键术语

| Term | 人们常说 | 实际含义 |
|------|----------|----------|
| MLM | "Masked language modeling" | 训练信号：随机将 15% 的 Token 替换为 `[MASK]`，预测原始 Token。 |
| Bidirectional | "双向看" | Encoder Attention 没有 causal mask——每个位置都能看到其他所有位置。 |
| `[CLS]` | "The pooler token" | 一个添加到每个 sequence 开头的特殊 Token；它的最终 Embedding 用作句子级表示。 |
| `[SEP]` | "Segment separator" | 分隔成对的 sequence（例如 query/doc、sentence A/B）。 |
| NSP | "Next sentence prediction" | BERT 的第二个 pretraining 任务；在 RoBERTa 中被证明无用，2019 年后被移除。 |
| Fine-tuning | "适配一个任务" | 基本保持 encoder 冻结；在其上训练一个小 head 来完成下游任务。 |
| Cross-encoder | "一个 reranker" | 一个同时接收 query 和 doc 作为输入，并输出相关性分数的 BERT。 |
| ModernBERT | "2024 refresh" | 用 RoPE、RMSNorm、GeGLU、交替 local/global attention、8K context 重建的 encoder。 |

## 延伸阅读

- [Devlin et al. (2018). BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](https://arxiv.org/abs/1810.04805) 原始论文。
- [Liu et al. (2019). RoBERTa: A Robustly Optimized BERT Pretraining Approach](https://arxiv.org/abs/1907.11692) 如何正确训练 BERT;移除NSP──
- [Clark et al. (2020). ELECTRA: Pre-training Text Encoders as Discriminators Rather Than Generators](https://arxiv.org/abs/2003.10555) در همان حساب زیر، تشخیص علامت جایگزین شده 胜过MLM。
- [Warner et al. (2024). Smarter, Better, Faster, Longer: A Modern Bidirectional Encoder](https://arxiv.org/abs/2412.13663) ModernBERT 论文。
- [HuggingFace `modeling_bert.py`](https://github.com/huggingface/transformers/blob/main/src/transformers/models/bert/modeling_bert.py) 标准 encoder 参考。
