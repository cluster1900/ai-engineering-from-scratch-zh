# پردازش متن  نشان دادن، انتخاب، لمیت سازی

> 语言是连续的.模型是离散的.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 2 · 14 (Naive Bayes)
**Time:** ~45 分钟

## مشکل

مدل نمیتونه بخواند گربه ها دویدن بودند.

هر سیستم NLP از سه مسئله مشابه آغاز می شود. کلمه از کجا شروع می شود. کلمه ریشه چیست. چگونه در زمان های مفید "در حال اجرا"، "در حال اجرا"، "در حال اجرا" را به عنوان یک چیز یکسان، و در زمان های بی کمک به عنوان چیزهای مختلف قرار دهیم.

توکنیزاسیون اشتباه کرده، مدل از کثافت یاد میگیرن.`don't`وقتی که یه نمره رو پیدا کردم،`do n't`وقتي دو تاکن رو پيدا کرديم، تمرينات رو باز کرديم`organization`و`organ`压成同一个干,主题建模就完成了. اگر لیماتیزر شما نیاز به بخشی از سخنرانی دارد 上下文但你没有传入,动词就会被当作名词处理.

این کلاس از صفر ساخت این سه مرحله پیش پردازش شروع می شود و سپس نشان می دهد که چگونه NLTK و spaceCy کار مشابه را انجام می دهند و شما را به بررسی این سه مرحله کمک می کند.

## مفهوم

سه عملیات... هرکدوم از آنها وظیفه و حالت شکست خود را دارند...

**Tokenization**به عنوان یک علامت، این کلمه به طور کامل به عنوان یک علامت تقسیم می شود.

**Stemming**استفاده از قاعده قطع بعد 🏼 快 ♂️激进 粗🏻`running -> run``organization -> organ`✿ دومين حالت شکست ـه

**Lemmatization**استفاده语法知识把词还原为词典形式──更慢、更准确, نیاز به جدول جستجوی یا تحلیلگر مورفولوژیک──`ran -> run`(میخوام بدونم "ران" گذشته ی "ران" است)`better -> good`(میخوام بدونم که در چه صورته)

经验法则──速度重要且可容忍噪音时使用源源的搜索索索引、粗略分类)──语义重要时使用化问题回答、语义搜索、任何用户会阅读内容)──


```figure
edit-distance
```

## آن را بسازید

### مرحله اول: یک رمزنگاری کننده کلمه regex

ساده ترین استفاده از Tokenizer به صورت غیر حرفی با عدد های مختلف، در عین حال نگه داشتن نشانه ها به عنوان خود از Token.

```python
import re

def tokenize(text):
    return re.findall(r"[A-Za-z]+(?:'[A-Za-z]+)?|[0-9]+|[^\sA-Za-z0-9]", text)
```

سه الگوی 按优先排列──带可选内部撇号的词`don't``it's`)。 عدد خالص。 هر یک از غیر خالی سفید、 غیر حرفی عدد با عنوان نماد مستقل

```python
>>> tokenize("The cats weren't running at 3pm.")
['The', 'cats', "weren't", 'running', 'at', '3', 'pm', '.']
```

بايد توجه داشته باشيد به حالت شکست`3pm`-موقع قطع شد`['3', 'pm']`، چون ما بین حروف و اعداد عوض می شویم. برای اکثر کارها کافی است. URL ها، ایمیل ها، هشتگ ها مشکلاتی ایجاد می کنند.

### مرحله دوم: یک واحد پورتر رایده است

 کامل الگوریتم پورتر دارای پنج مرحله قواعد است. تنها مرحله ی اولی را در مورد رایج ترین زبان انگلیسی می توان آموخت.

```python
def stem_step_1a(word):
    if word.endswith("sses"):
        return word[:-2]
    if word.endswith("ies"):
        return word[:-2]
    if word.endswith("ss"):
        return word
    if word.endswith("s") and len(word) > 1:
        return word[:-1]
    return word
```

```python
>>> [stem_step_1a(w) for w in ["caresses", "ponies", "caress", "cats"]]
['caress', 'poni', 'caress', 'cat']
```

按从上到下读取规则──`ies -> i`قانون اینه`ponies -> poni`نه`pony`علتها:: در واقع پورتر قدم اول (ب) را دارد، اصلاح می کند: قوانین رقابت می کند: قوانین اولیه تر از قوانین دیگر مهم تر از قوانین دیگر هستند

### مرحله 3: یک لمیتیزر مبتنی بر جستجو

واقعاً لمیتیزاسیون نیاز به مورفولوژی دارد.

```python
LEMMA_TABLE = {
    ("running", "VERB"): "run",
    ("ran", "VERB"): "run",
    ("runs", "VERB"): "run",
    ("better", "ADJ"): "good",
    ("best", "ADJ"): "good",
    ("cats", "NOUN"): "cat",
    ("cat", "NOUN"): "cat",
    ("were", "VERB"): "be",
    ("was", "VERB"): "be",
    ("is", "VERB"): "be",
}

def lemmatize(word, pos):
    key = (word.lower(), pos)
    if key in LEMMA_TABLE:
        return LEMMA_TABLE[key]
    if pos == "VERB" and word.endswith("ing"):
        return word[:-3]
    if pos == "NOUN" and word.endswith("s"):
        return word[:-1]
    return word.lower()
```

```python
>>> lemmatize("running", "VERB")
'run'
>>> lemmatize("cats", "NOUN")
'cat'
>>> lemmatize("better", "ADJ")
'good'
>>> lemmatize("watched", "VERB")
'watched'
```

آخرین مثال این است که:`watched`نه در ميز ما، و عقب نشيني فقط انجام ميده`ing`◊ واقعيت ليماتيشن 会覆盖 `ed`、不规则动词、比较级形容词、带音变的复数(`children -> child`)― این دلیل است که سیستم تولید از استفاده از مورفولوژیز WordNet、spaCy یا کامل مورفولوژیک تحلیلگر است―

### مرحله چهارم: آنها را به هم ببندید

```python
def preprocess(text, pos_tagger=None):
    tokens = tokenize(text)
    stems = [stem_step_1a(t.lower()) for t in tokens]
    tags = pos_tagger(tokens) if pos_tagger else [(t, "NOUN") for t in tokens]
    lemmas = [lemmatize(word, pos) for word, pos in tags]
    return {"tokens": tokens, "stems": stems, "lemmas": lemmas}
```

缺失一块是 POS tagger──Phase 5 · 07 (POS Tagging) 会构建一个──现在,默认全部为 `NOUN`، نه اين محدودیت رو قبول کردم

## ازش استفاده کن

NLTK و اسپاسی ارائه نسخه تولید می کنند.

### NLTK

```python
import nltk
nltk.download("punkt_tab")
nltk.download("wordnet")
nltk.download("averaged_perceptron_tagger_eng")

from nltk.tokenize import word_tokenize
from nltk.stem import PorterStemmer, WordNetLemmatizer
from nltk import pos_tag

text = "The cats were running."
tokens = word_tokenize(text)
stems = [PorterStemmer().stem(t) for t in tokens]
lemmatizer = WordNetLemmatizer()
tagged = pos_tag(tokens)


def nltk_pos_to_wordnet(tag):
    if tag.startswith("V"):
        return "v"
    if tag.startswith("J"):
        return "a"
    if tag.startswith("R"):
        return "r"
    return "n"


lemmas = [lemmatizer.lemmatize(t, nltk_pos_to_wordnet(tag)) for t, tag in tagged]
```

`word_tokenize`من با انقباضات و یونیکودها و همچنین با حالت مرزی که از دست میدادین رو میذارم`PorterStemmer`تمام پنج مرحله رو اجرا مي کنم`WordNetLemmatizer`نیاز به برچسب POS از Penn Treebank NLTK 翻译到 WordNet 的缩写集合上面──的转换接线是大多数教程跳过的部分──

### اسپاسی

```python
import spacy

nlp = spacy.load("en_core_web_sm")
doc = nlp("The cats were running.")

for token in doc:
    print(token.text, token.lemma_, token.pos_)
```

```
The      the     DET
cats     cat     NOUN
were     be      AUX
running  run     VERB
.        .       PUNCT
```

فضا تمام خط لوله رو پنهان کرد`nlp(text)`后面──Tokenization、POS tagging 和 lemmatization 都会运行──大规模时比NLTK 更快──开箱即用更准确──取舍是你不容易替换单个组件──

### چه وقت انتخاب کن

| Situation | Pick |
|-----------|------|
| 教学、研究、替换组件 | NLTK |
| 生产、多语言、速度重要 | spaCy |
| Transformer pipeline（反正你会用模型自己的 Tokenizer） | 使用 `tokenizers` / `transformers`，跳过经典 preprocessing |

### هيچکس به تو دو حالت شکست نميزنه

بیشتر آموزش ها فقط درباره الگوریتم ها صحبت می کنند، سپس متوقف می شوند.

**Reproducibility drift。**NLTK و spaCy در میان نسخه ها تغییر خواهد کرد توکن سازی و lemmatizer  رفتار.`['do', "n't"]`                                           `["don't"]`✿ مدل شما در یک توزیع آموزش دیده است٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬`requirements.txt`中固定 library 版本──写一个预处理回归测试,结 20 个例句子的预期代码化──每次升级都运行它──

**Training / inference mismatch。**訓練時使用激进预处理 ((کم حرفی、stopword حذف、stemming) ،部署时却原始用户输入,然后看性能崩掉。 این شایع ترین شکست تولید NLP است。 اگر تمرین时做预处理,Inference 时必须运行完全相同的函数。把预处理 作为函数随模型包发布,而不是作为笔记本电脑 让服务团队重写。

## -باده

یک پرامپت قابل تکرار، به مهندسان کمک می کند در صورت عدم خواندن مواد آموزشی انتخاب استراتژی پیش پردازش را انتخاب کنند.

保存为 `outputs/prompt-preprocessing-advisor.md`:

```markdown
---
name: preprocessing-advisor
description: Recommends a tokenization, stemming, and lemmatization setup for an NLP task.
phase: 5
lesson: 01
---

You advise on classical NLP preprocessing. Given a task description, you output:

1. Tokenization choice (regex, NLTK word_tokenize, spaCy, or transformer tokenizer). Explain why.
2. Whether to stem, lemmatize, both, or neither. Explain why.
3. Specific library calls. Name the functions. Quote the POS-tag translation if NLTK is involved.
4. One failure mode the user should test for.

Refuse to recommend stemming for user-visible text. Refuse to recommend lemmatization without POS tags. Flag non-English input as needing a different pipeline.
```

## تمرینات

1. **Easy.**扩展 `tokenize`,让URLs 保持为单个代码──测试:`tokenize("Visit https://example.com today.")`باید یک نماد URL ایجاد کنیم.
2. **Medium.**实现 پورتر مرحله 1ب.`ed`یا`ing`结尾,移除它──处理双辅音规则(`hopping -> hop`، نه`hopp`)
3. **Hard.**构建一个使用WordNet 作为搜索表的 lemmatizer,但当WordNet 没有条目时倒退到你的 Porter stemmer──在标签体上衡量它对平凡WordNet 和平凡 Porter 的准确率──

## اصطلاحات کلیدی

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Token | 一个词 | 模型消耗的任何单位。可以是 word、subword、character 或 byte。 |
| Stem | 词根 | 基于规则的后缀剥离结果。不一定是真实单词。 |
| Lemma | 词典形式 | 你会去查词典的形式。需要语法上下文才能正确计算。 |
| POS tag | Part of speech | 像 NOUN、VERB、ADJ 这样的类别。准确 lemmatization 需要它。 |
| Morphology | 词形规则 | 词如何基于 tense、number、case 改变形式。Lemmatization 依赖它。 |

## خواندن بیشتر

- [Porter, M. F. (1980). An algorithm for suffix stripping](https://tartarus.org/martin/PorterStemmer/def.txt) 原始论文,五页, تا امروز هنوز هم روشن ترین توضیح است.
- [spaCy 101 — linguistic features](https://spacy.io/usage/linguistic-features) واقعاً خط لوله 如何接线──
- [NLTK book, chapter 3](https://www.nltk.org/book/ch03.html) شما هنوز به توکن شدن فکر نکرده اید 边界情况
