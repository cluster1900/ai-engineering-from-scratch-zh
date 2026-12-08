# برچسب گذاری POS و تجزیه و تحلیل سنتکتیک

> گرامر یک بار خیلی محبوب نبود. بعد هر خط LLM نیاز به اثبات ساختار یافته داشت.

**Type:** Build
**Languages:** Python, TypeScript
**先修要求：**مرحله 5 · 01 (文本处理) ، مرحله 2 · 14 (بایس های بیگانه)
**Time:** ~45 minutes

## 问题

درس اول: تعهد، محدود کردن، نیاز به بخشی از سخنرانی`running`.آره، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه، نه،`run`اگه نميدونم`better`.آیا صفتی است که نمیتونه برگردونه`good`

این تعهد پشت سر یک بخش کامل زیر است. بخش تگ کردن سخنرانی، دسته بندی های دستور زبان را تقسیم می کند. تجزیه و تحلیل سنجش آمیز، ساختار درخت جمله را بهبود می بخشد.

اما جامعه کاربردی 没有──每条结构- استخراج لوله 底层仍然在使用 POS 和依赖树──LLM 生成的 JSON 会根据语法限制进行验证──问题答系统 会用依赖解析 分解查询──机器翻译质量评价者 会检查解析树的对齐──

 ارزش درک کردن است.  本课介绍 برچسب ها, خطوط پایه, و همچنین چه زمانی باید از صفر تحقق,转而调用空间

## 概念

**POS tagging**会为每个标签 标注语法类别──**Penn Treebank (PTB)**برچسب یک انتخاب استاندارد انگلیسی است. این مجموعه دارای 36 تاگ است که به طور کلی به خواننده های عادی می رسد:`NN`اسم تک تک`NNS`اسم جمع`NNP`اسم خاص تک تک`VBD`فعل زمان گذشته`VBZ`فعل سوم فرد فرد واحد حاضر، و غیره**Universal Dependencies (UD)**برچسب: 更粗粒度 (۱۷ تاگ) ، و با زبان无关; آن را به عنوان یک انتخاب متضمن از کار بین زبان شده است.

```
The/DET cats/NOUN were/AUX running/VERB at/ADP 3pm/NOUN ./PUNCT
```

**Syntactic parsing**مياد يک درخت پيدا بشه.

- **Constituency parsing.**عبارت های اسمدار、عباراتی فعل、عباراتی تعارفی 会相互嵌套──输出 یک درخت غیر انتهای است.
- **Dependency parsing.**هر کلمه ای که از آن وابسته است، یک کلمه ی سر دارد،并带有语法关系标签──输出 یک درخت است، که هر لبه ای که از آن وابسته است، یک (سر، وابسته، رابطه) سه برابر است.

تجزیه و تحلیل وابستگی در سال 2010 胜出, چون آن را می توان به خوبی در میان زبان های عمومی, به ویژه مناسب به زبان های نظم کلمه آزاد.

```
running is ROOT
cats is nsubj of running
were is aux of running
at is prep of running
3pm is pobj of at
```


```figure
pos-tagger
```


```figure
dependency-arcs
```

## ساختش

### 步骤 1: بیشترین بار بار

آخرین اما موثر ترین برچسب POS برای هر کلمه، پیش بینی می کند که در تمرینات رایج ترین برچسب باشد.

```python
from collections import Counter, defaultdict


def train_mft(train_examples):
    word_tag_counts = defaultdict(Counter)
    all_tags = Counter()
    for tokens, tags in train_examples:
        for token, tag in zip(tokens, tags):
            word_tag_counts[token.lower()][tag] += 1
            all_tags[tag] += 1
    word_best = {w: c.most_common(1)[0][0] for w, c in word_tag_counts.items()}
    default_tag = all_tags.most_common(1)[0][0]
    return word_best, default_tag


def predict_mft(tokens, word_best, default_tag):
    return [word_best.get(t.lower(), default_tag) for t in tokens]
```

در سطح سطح قهوه ای، این خط پایه می تواند به 85 درصد دقت برسد.

### 步骤 2: برچسبگر HMM بزرگ

برای احتمال مشترک ترتیب:

```math
P(\text{tags}, \text{words}) = \prod_i P(\text{tag}_i \mid \text{tag}_{i-1}) \cdot P(\text{word}_i \mid \text{tag}_i)
```

两张表:احتمالات انتقال ((给定前标的标签) و احتمال انتشار ((给定标签的词) 』

```python
import math


def train_hmm(train_examples, alpha=0.01):
    transitions = defaultdict(Counter)
    emissions = defaultdict(Counter)
    tags = set()
    vocab = set()

    for tokens, ts in train_examples:
        prev = "<BOS>"
        for token, tag in zip(tokens, ts):
            transitions[prev][tag] += 1
            emissions[tag][token.lower()] += 1
            tags.add(tag)
            vocab.add(token.lower())
            prev = tag
        transitions[prev]["<EOS>"] += 1

    return transitions, emissions, tags, vocab


def log_prob(table, given, key, smooth_denom, alpha):
    return math.log((table[given].get(key, 0) + alpha) / smooth_denom)


def viterbi(tokens, transitions, emissions, tags, vocab, alpha=0.01):
    tags_list = list(tags)
    n = len(tokens)
    V = [[0.0] * len(tags_list) for _ in range(n)]
    back = [[0] * len(tags_list) for _ in range(n)]

    for j, tag in enumerate(tags_list):
        em_denom = sum(emissions[tag].values()) + alpha * (len(vocab) + 1)
        tr_denom = sum(transitions["<BOS>"].values()) + alpha * (len(tags_list) + 1)
        tr = log_prob(transitions, "<BOS>", tag, tr_denom, alpha)
        em = log_prob(emissions, tag, tokens[0].lower(), em_denom, alpha)
        V[0][j] = tr + em
        back[0][j] = 0

    for i in range(1, n):
        for j, tag in enumerate(tags_list):
            em_denom = sum(emissions[tag].values()) + alpha * (len(vocab) + 1)
            em = log_prob(emissions, tag, tokens[i].lower(), em_denom, alpha)
            best_prev = 0
            best_score = -1e30
            for k, prev_tag in enumerate(tags_list):
                tr_denom = sum(transitions[prev_tag].values()) + alpha * (len(tags_list) + 1)
                tr = log_prob(transitions, prev_tag, tag, tr_denom, alpha)
                score = V[i - 1][k] + tr + em
                if score > best_score:
                    best_score = score
                    best_prev = k
            V[i][j] = best_score
            back[i][j] = best_prev

    last_best = max(range(len(tags_list)), key=lambda j: V[n - 1][j])
    path = [last_best]
    for i in range(n - 1, 0, -1):
        path.append(back[i][path[-1]])
    return [tags_list[j] for j in reversed(path)]
```

بیگرام HMM در بالا بالا بالا بر روی سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح سطح`DET NOUN`خیلی خوب و خیلی خوب`NOUN DET`خیلی کم میبینم

### مرحله 3: چرا تاجر های مدرن می توانند از آن عبور کنند

احتمال انتقال + انتشار هم در محل هستند.`saw`در "من یک میخ خریده ام" در میان اسم است، در میان "من فیلم را دیدم". در میان فعل است.

محدوده بالا این کار توسط نوتاژ اختلاف نظر تعیین می شود. نوتاژ های انسانی در Penn Treebank حدود 97٪ از زمان توافق نظر می کنند. بیش از 98٪ از مدل ها احتمالاً برای مجموعه آزمایش مناسب هستند.

### 步骤 4: نقشه تجزیه و تحلیل وابستگی

از صفر کامل تحقق وابستگی تجزیه و تحلیل 超出本课范围; استاندارد教材讲解见 جورافسکی و مارتین。 نیاز به درک دو خانواده کلاسیک:

- **Transition-based**پارسرز(arc-eager、arc-standard) مانند پارسر تغییر کاهش یک کار:它们读取代币,将其转到堆上,并应用减少行动 来创建弧──贪解码 很快──经典实现是 MaltParser──现代神经版本:Chen and Manning 的转型基于解析器──
- **Graph-based**پارسرز ((الگوریتم ایسنر٬ دوزات-منینگ بیافین) 打分،并选择 حداکثر امتداد درخت٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

برای اکثر کارهای کاربردی، استفاده از فضای:

```python
import spacy

nlp = spacy.load("en_core_web_sm")
doc = nlp("The cats were running at 3pm.")
for token in doc:
    print(f"{token.text:10s} tag={token.tag_:5s} pos={token.pos_:6s} dep={token.dep_:10s} head={token.head.text}")
```

```
The        tag=DT    pos=DET    dep=det        head=cats
cats       tag=NNS   pos=NOUN   dep=nsubj      head=running
were       tag=VBD   pos=AUX    dep=aux        head=running
running    tag=VBG   pos=VERB   dep=ROOT       head=running
at         tag=IN    pos=ADP    dep=prep       head=running
3pm        tag=NN    pos=NOUN   dep=pobj       head=at
.          tag=.     pos=PUNCT  dep=punct      head=running
```

از پایین تا بالا`dep`ساختار گرامريكي جمله ها به نظر مي رسد

## استفاده کن

هر کتابخانه تولید NLP هر POS و وابستگی پارسر به عنوان بخشی از لوله استاندارد ارائه شده است.

- **spaCy**(`en_core_web_sm`-`md`-`lg`-`trf`)──快速、准确,并与 टोकانیزاسیون + NER + لمیتیزاسیون 集成──`token.tag_`(پین)`token.pos_`(UD)`token.dep_`(روابط وابستگی)
- **Stanford NLP (stanza)**❖ استانفورد برای دنبال کنندگان CoreNLP٬ در بیش از 60 زبان به دست آمده است
- **trankit**✿ بر اساس تراسمور، دقت UD خیلی خوبه
- **NLTK**`pos_tag`可用、较慢、较旧──适合教学──

### اين هنوز هم در سال 2026 مهمه

- **Lemmatization.**درس اول: نیاز به POS برای درست کردن
- **Structured extraction from LLM outputs.**验证生成的句子 是否遵守语法 محدودیت ها ((مثلا توافق موضوع و فعل٬ اصلاحات مورد نیاز)
- **Aspect-based sentiment.**معایب وابسته به شما میگه کدام صفت رو تغییر میده؟
- **Query understanding.**"فيلم هاي ريسک ويس اندرسون با بيل موراي"
- **Cross-lingual transfer.**برچسب های UD و روابط وابستگی با زبان بدون ارتباط، حمایت از تجزیه و تحلیل ساختاری صفر شوت به زبان جدید
- **Low-compute pipelines.**اگه نتونيم ترانسفورمتر رو تحویل بديم، پس از اين، پلاس و گازتير ميتونن از اينجا خارج بشن

## تحویلش بده

保存为 `outputs/skill-grammar-pipeline.md`:

```markdown
---
name: grammar-pipeline
description: 为下游 NLP task 设计一个 classical POS + dependency pipeline。
version: 1.0.0
phase: 5
lesson: 07
tags: [nlp, pos, parsing]
---

给定一个下游 task（information extraction、rewrite validation、query decomposition、lemmatization），你输出：

1. 要使用的 tagset。English-only legacy pipelines 使用 Penn Treebank，multilingual 或 cross-lingual 使用 Universal Dependencies。
2. Library。大多数 production 使用 spaCy，academic-grade multilingual 使用 stanza，最高 UD accuracy 使用 trankit。写出具体的 model ID。
3. Integration pattern。展示调用 library 并消费所需 attributes（`.pos_`、`.dep_`、`.head`）的 3-5 行代码。
4. 需要测试的 failure mode。Noun-verb ambiguity（`saw`、`book`、`can`）和 PP-attachment ambiguity 是 classical traps。抽样 20 个 outputs 并人工查看。

拒绝建议自己写 parser。Building parsers from scratch 是 research project，不是 application task。标记任何消费 POS tags 却不处理 lowercase/uppercase variants 的 pipeline 为 fragile。
```

## تمرین

1. **Easy.**در یک کورپوس کوچک برچسب شده (مانند زیر مجموعه قهوه ای NLTK) با استفاده از فرکانس ترین برچسب های پایه، دقت جمله های انجام شده را اندازه گیری کنید.
2. **Medium.**訓練 بالا از Bigram HMM,并 گزارش دقیق / یادآوری هر برچسب. HMM 最容易混哪些标签?
3. **Hard.**استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از استفاده از این ابزار

## 关键术语

| Term | 人们通常怎么说 | 实际含义 |
|------|-----------------|-----------------------|
| POS tag | Word 的类型 | Grammatical category。PTB 有 36 个；UD 有 17 个。 |
| Penn Treebank | Standard tagset | 针对英语。细粒度区分 verb tenses 和 noun number。 |
| Universal Dependencies | Multilingual tagset | 比 PTB 更粗粒度；language-neutral；cross-lingual work 的默认选择。 |
| Dependency parse | Sentence tree | 每个 word 有一个 head，每条 edge 有一个 grammatical relation。 |
| Viterbi | Dynamic programming | 在给定 emissions 和 transitions 的情况下，找到 probability 最高的 tag sequence。 |

## 延伸阅读

- [Jurafsky and Martin — Speech and Language Processing, chapters 8 and 18](https://web.stanford.edu/~jurafsky/slp3/) POS و پارسینگ 
- [Universal Dependencies project](https://universaldependencies.org/) هر پارسر چند زبانی که از Tagset و Treebank استفاده می کند
- [spaCy linguistic features guide](https://spacy.io/usage/linguistic-features) `Token`استفاده از هر ویژگی بالا
- [Chen and Manning (2014). A Fast and Accurate Dependency Parser using Neural Networks](https://nlp.stanford.edu/pubs/emnlp2014-depparser.pdf) به عنوان پارسر عصبی به مقالات اصلی وارد شود
