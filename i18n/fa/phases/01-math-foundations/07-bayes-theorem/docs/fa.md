# نظریه بیز

> احتمالات نگران چیزی هستند که انتظار آنها را می گیرد. نظریه بایز نگران چیزی است که شما آموخته اید.

**类型：**ساخت
**语言：**پایتون، تایپ اسکریپت
**前置要求：**مرحله 1، درس 06 ((مبنای احتمال)
**时间：**~75 دقیقه

## هدف یادگیری

- طبق نظریه بیز، بر اساس احتمال قبلی و شواهد  محاسبه احتمال بعدی
- از صفر ساخت یک با دارا Laplace هموار کردن و حساب کردن زمان فضا Naive Bayes 文本分类器
- مقایسه MLE و تخمین MAP,并解释 MAP 如何应对L2 تنظیم
- استفاده از پیشینه های کنجوجات بتا-بینومیال برای آزمایش A / B  تحقق بروزرسانی بیزیان تسلسل

## 问题

یک آزمایش پزشکی دارای ۹۹ درصد دقت است. نتیجه آزمایش شما مثبت است. احتمال بیماری واقعی شما چقدر است؟

اکثر مردم می گویند که 99%... پاسخ واقعی بستگی به این بیماری دارد که چگونه نادر است... اگر از هر 10 هزار نفر فقط 1 نفر مبتلا باشد، پس یک نتیجه مثبت تنها به این معنی است که شما حدود 1 درصد احتمال ابتلا به بیماری دارید... 99% نتایج مثبت دیگر، اشتباهات ناشی از افراد سالم هستند.

این یک تغییر سریع نیست. این نظریه ی بیز است. هر فیلتر اسپام، هر تشخیص پزشکی، هر مدل ی ML با استفاده از یک نظریه کاملاً یکسان است.

اگر در این شرایط، سیستم های ML را بسازید، می توانید نتایج مدل را اشتباه درک کنید، محدودیت های بد را تنظیم کنید و پیش بینی های بیش از حد خود اعتمادی را منتشر کنید.

## 概念

### از احتمال مشترک تا بايز

تو در درس 6 ميدوني احتمال مشروط اينه:

```math
P(A \mid B) = \frac{P(A \text{ and } B)}{P(B)}
```

对称地:

```math
P(B \mid A) = \frac{P(A \text{ and } B)}{P(A)}
```

دو کلمه مشترک در یک مولکول:$P(A \text{ and } B)$✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿ ✿

```math
\begin{aligned}
P(A \text{ and } B) &= P(A \mid B) \cdot P(B) = P(B \mid A) \cdot P(A) \\[4pt]
&\text{因此：} \\[4pt]
P(A \mid B) &= \frac{P(B \mid A) \cdot P(A)}{P(B)}
\end{aligned}
```

اين نظریه بايز است.

### چهار بخش

| Part | Name | What it means |
|------|------|---------------|
| $P(A \mid B)$ | Posterior | 看到 evidence $B$ 之后，你对 $A$ 的更新后 belief |
| $P(B \mid A)$ | Likelihood | 如果 $A$ 为真，evidence $B$ 出现的概率有多大 |
| $P(A)$ | Prior | 在看到任何 evidence 之前，你对 $A$ 的 belief |
| $P(B)$ | Evidence | 在所有可能性下看到 $B$ 的总概率 |

شواهد$P(B)$起到归化因子作用―― شما می توانید با قانون احتمال کامل آن را نشان دهید:

```math
P(B) = P(B \mid A) \cdot P(A) + P(B \mid \text{not } A) \cdot P(\text{not } A)
```

### نمونه آزمایش پزشکی

یک بیماری بر هر ۱۰ هزار نفر تاثیر می گذارد. نرخ دقت آزمایش ۹۹٪ است.

```math
\begin{aligned}
P(\text{sick}) &= 0.0001 \quad \text{（先验：疾病罕见）} \\
P(\text{positive} \mid \text{sick}) &= 0.99 \quad \text{（似然：检测能检出疾病）} \\
P(\text{positive} \mid \text{healthy}) &= 0.01 \quad \text{（假阳性率）} \\[6pt]
P(\text{positive}) &= P(\text{positive} \mid \text{sick}) \cdot P(\text{sick}) + P(\text{positive} \mid \text{healthy}) \cdot P(\text{healthy}) \\
&= 0.99 \cdot 0.0001 + 0.01 \cdot 0.9999 \\
&= 0.000099 + 0.009999 \\
&= 0.010098 \\[6pt]
P(\text{sick} \mid \text{positive}) &= P(\text{positive} \mid \text{sick}) \cdot P(\text{sick}) / P(\text{positive}) \\
&= 0.99 \cdot 0.0001 / 0.010098 \\
&= 0.0098 \\
&= 0.98\%
\end{aligned}
```

                                                                                                                                                                                                                                                              

### نمونه فیلتر اسپام

شما يه ایمیلي که شامل کلمه "لوتر" بودي دریافت کردي.

```math
\begin{aligned}
P(\text{spam}) &= 0.3 \quad \text{（30\% 的邮件是垃圾邮件）} \\
P(\text{"lottery"} \mid \text{spam}) &= 0.05 \quad \text{（5\% 的垃圾邮件包含 "lottery"）} \\
P(\text{"lottery"} \mid \text{not spam}) &= 0.001 \quad \text{（0.1\% 的正常邮件包含 "lottery"）} \\[6pt]
P(\text{"lottery"}) &= 0.05 \cdot 0.3 + 0.001 \cdot 0.7 \\
&= 0.015 + 0.0007 \\
&= 0.0157 \\[6pt]
P(\text{spam} \mid \text{"lottery"}) &= 0.05 \cdot 0.3 / 0.0157 \\
&= 0.955 \\
&= 95.5\%
\end{aligned}
```

یک کلمه احتمال را از 30 درصد تا 95 درصد افزایش می دهد. فیلتر اسپام واقعی به طور همزمان روی صدها کلمه استفاده می شود.

### بیز ساده: فرض استقلال

باایس ساده با فرض همه ویژگی ها در شرایط یک کلاس خاص به یکدیگر مستقل است، این فکر را به چندین ویژگی گسترش دهید:

```math
P(\text{class} \mid \text{feature}_1, \text{feature}_2, \ldots, \text{feature}_n) = \frac{P(\text{class}) \cdot P(\text{feature}_1 \mid \text{class}) \cdot P(\text{feature}_2 \mid \text{class}) \cdots P(\text{feature}_n \mid \text{class})}{P(\text{feature}_1, \text{feature}_2, \ldots, \text{feature}_n)}
```

بخشی از "سخن" فرضیه استقلال است. در متن، ظهور کلمه مستقل نیست. "نوی" و "یارک" مرتبط است. اما این فرضیه در عمل به طور شگفت انگیز کار می کند، زیرا طبقه بندی فقط به کلاس ها نیاز دارد، نه احتمال تولید یک کلاس مناسب را.

چون分母 نسبت به تمام کلاس ها یکسان است، می توانید از آن عبور کنید، فقط مولکول ها را مقایسه کنید:

```math
\text{score}(\text{class}) = P(\text{class}) \cdot \prod_i P(\text{feature}_i \mid \text{class})
```

选择 امتیاز بالاترین کلاس

### تخمین احتمال حداکثر (MLE)

چطور از آموزش داده ها رو بدست بياريم$P(\text{feature} \mid \text{class})$. تعداد

```math
P(\text{"free"} \mid \text{spam}) = \frac{\text{包含 "free" 的垃圾邮件数}}{\text{垃圾邮件总数}}
```

این MLE است: انتخاب کنید که بیشترین احتمال مشاهده داده ها را داشته باشید. شما در عملکرد احتمالات را به حداکثر می رسانید. برای محاسبه ی انتشار، آن را به فرکانس نسبی ساده می کنید.

问题: اگر یک کلمه در طول تمرین هرگز در اسپم ظاهر نشده باشد، MLE به آن صفر احتمالات توزیع می کند.

```math
P(\text{word} \mid \text{class}) = \frac{\text{count}(\text{word}, \text{class}) + 1}{\text{total\_words\_in\_class} + \text{vocabulary\_size}}
```

به هر عدد اضافه 1 بده تا مطمئن شو که احتمالي که هست به صفر نرفته

### حداکثر یک پس از (MAP)

MLE  سوال این است: کدام پارامترها حداکثر می شوند $P(\text{data} \mid \text{parameters})$؟

نقشه سوال این است که کدام پارامترها بیشترین را می دهند$P(\text{parameters} \mid \text{data})$؟

بر اساس نظریه ی بیز:

```math
P(\text{parameters} \mid \text{data}) \propto P(\text{data} \mid \text{parameters}) \cdot P(\text{parameters})
```

MAP می تواند در پارامترها به طور واقعی شامل یک پیش فرض باشد. اگر فکر می کنید پارامترها باید کوچکتر باشند، آن را برای مجازات با ارزش بزرگ پیش فرض کنید. این کاملا مشابه با تنظیم L2 در ML است.

| Estimation | Optimizes | ML equivalent |
|------------|-----------|---------------|
| MLE | $P(\text{data} \mid \text{params})$ | 未 regularize 的训练 |
| MAP | $P(\text{data} \mid \text{params}) \cdot P(\text{params})$ | L2 / L1 regularization |

### بیزیان در مقابل فرکانس:

فرکانست ها پارامترها را به عنوان مقدار ثابت اما ناشناخته می بینند. آنها می پرسند: اگر من این آزمایش را بارها تکرار کنم، چه اتفاقی می افتد؟

بائزی ها پارامترها را به عنوان توزیع قرار می دهند. آنها می پرسند: بر اساس آنچه که من قبلاً مشاهده کرده ام، من به این پارامترها چه باور دارم؟

برای ساخت سیستم های ML، تفاوت های عملی به این ترتیب است:

| Aspect | Frequentist | Bayesian |
|--------|-------------|----------|
| Output | 点估计 | 值上的 distribution |
| Uncertainty | Confidence intervals（关于过程） | Credible intervals（关于 parameter） |
| Small data | 可能 overfit | Prior 起到 regularization 的作用 |
| Computation | 通常更快 | 通常需要 sampling（MCMC） |

در اکثر تولیدات ML است که اغلب از SGD ٬ نقطه تخمین) ٬٬ وقتی شما نیاز به校准 خوب عدم قطعیت (طب تصمیم گیری ٬ امنیت کلیدی سیستم) ، یا داده بسیار کمی (چند شوت یادگیری ٬ شروع سرد) ، روش های بایسی بسیار مفید خواهد بود٬٬

### چرا تفکر بیزی برای ML مهم است

این نوع ارتباط با نوع عمیق تر:

**Priors 就是 regularization。**وزن بالا از قبل گاوسیان L2 تنظیمات است. جای قبل L1 است. هر بار اضافه کردن تنظیمات است.

**Posteriors 就是不确定性。**单个预测概率不能告诉你模型对该估算有多信心.$P(\text{spam})$در میان 0.8 تا 0.95 

**Bayes updates 就是 online learning。**پس از امروز، پیش از فردا خواهد بود. وقتی مدل شما داده های جدید را می بیند، به جای اینکه از صفر دوباره آموزش بگیرد، به طور فزاینده ای باورهای خود را تجدید می کند.

**Model comparison 是 Bayesian 的。**معیارهای اطلاعات بیزیانی (BIC) ٬ احتمال حاشیه و عوامل بیزیان با استفاده از استدلال بیزیان در شرایط مناسب مدل های انتخاب شده است٬


```figure
bayes-update
```

## ساختش
### 步骤 1: تابع نظریه بایز

```python
def bayes(prior, likelihood, false_positive_rate):
    evidence = likelihood * prior + false_positive_rate * (1 - prior)
    posterior = likelihood * prior / evidence
    return posterior

result = bayes(prior=0.0001, likelihood=0.99, false_positive_rate=0.01)
print(f"P(sick|positive) = {result:.4f}")
```

### 步骤 2: طبقه بندی کننده Naive Bayes

```python
import math
from collections import defaultdict

class NaiveBayes:
    def __init__(self, smoothing=1.0):
        self.smoothing = smoothing
        self.class_counts = defaultdict(int)
        self.word_counts = defaultdict(lambda: defaultdict(int))
        self.class_word_totals = defaultdict(int)
        self.vocab = set()

    def train(self, documents, labels):
        for doc, label in zip(documents, labels):
            self.class_counts[label] += 1
            words = doc.lower().split()
            for word in words:
                self.word_counts[label][word] += 1
                self.class_word_totals[label] += 1
                self.vocab.add(word)

    def predict(self, document):
        words = document.lower().split()
        total_docs = sum(self.class_counts.values())
        vocab_size = len(self.vocab)
        best_class = None
        best_score = float("-inf")
        for cls in self.class_counts:
            score = math.log(self.class_counts[cls] / total_docs)
            for word in words:
                count = self.word_counts[cls].get(word, 0)
                total = self.class_word_totals[cls]
                score += math.log((count + self.smoothing) / (total + self.smoothing * vocab_size))
            if score > best_score:
                best_score = score
                best_class = cls
        return best_class
```

احتمالات لاگ می تواند از جریان پایین جلوگیری کند. بسیاری از احتمالات بسیار کوچک در نقطه شناور برای اعداد بسیار کوچک ایجاد می شوند.

### مرحله 3: در اسپام اعداد و شمار آموزش

```python
train_docs = [
    "win free money now",
    "free lottery ticket winner",
    "claim your prize today free",
    "urgent offer free cash",
    "congratulations you won free",
    "meeting tomorrow at noon",
    "project update attached",
    "can we schedule a call",
    "quarterly report review",
    "lunch on thursday sounds good",
    "team standup notes attached",
    "please review the pull request",
]

train_labels = [
    "spam", "spam", "spam", "spam", "spam",
    "ham", "ham", "ham", "ham", "ham", "ham", "ham",
]

classifier = NaiveBayes()
classifier.train(train_docs, train_labels)

test_messages = [
    "free money waiting for you",
    "meeting rescheduled to friday",
    "you won a free prize",
    "please review the attached report",
]

for msg in test_messages:
    print(f"  '{msg}' -> {classifier.predict(msg)}")
```

### مرحله 4: احتمال مطالعه

```python
def show_top_words(classifier, cls, n=5):
    vocab_size = len(classifier.vocab)
    total = classifier.class_word_totals[cls]
    probs = {}
    for word in classifier.vocab:
        count = classifier.word_counts[cls].get(word, 0)
        probs[word] = (count + classifier.smoothing) / (total + classifier.smoothing * vocab_size)
    sorted_words = sorted(probs.items(), key=lambda x: x[1], reverse=True)
    for word, prob in sorted_words[:n]:
        print(f"    {word}: {prob:.4f}")

print("\nTop spam words:")
show_top_words(classifier, "spam")
print("\nTop ham words:")
show_top_words(classifier, "ham")
```

## استفاده کن
Scikit-Learn به تولید بیزینس های ساده ای کمک کرده است:

```python
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.metrics import classification_report

vectorizer = CountVectorizer()
X_train = vectorizer.fit_transform(train_docs)
clf = MultinomialNB()
clf.fit(X_train, train_labels)

X_test = vectorizer.transform(test_messages)
predictions = clf.predict(X_test)
for msg, pred in zip(test_messages, predictions):
    print(f"  '{msg}' -> {pred}")
```

همان یک الگوریتم٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

## تحویلش بده
کلاس NaiveBayes که در این ساخت ساخته شده است، یک خط کامل را نشان داده است: توکن سازی، استفاده از تراش Laplace، تخمین احتمال، پیش بینی فضای ثبت نام.`code/bayes.py`کد در میان می تواند از یک طرف به آخر اجرا شود، به جز کتابخانه استاندارد پایتون  به هیچ چیز وابسته نیست.

### پیشاپیش های متقابل

وقتی پیش و عقب تعلق دارند به یک خانواده توزیع، این پیش از آن به عنوان "مجموعه" نامیده می شود. این باعث می شود که به روز رسانی باایسی در代数 بسیار تمیز باشد.

| Likelihood | Conjugate Prior | Posterior | Example |
|-----------|----------------|-----------|---------|
| Bernoulli | $\text{Beta}(a, b)$ | $\text{Beta}(a + \text{successes}, b + \text{failures})$ | Coin flip bias estimation |
| Normal (known variance) | $\text{Normal}(\mu_0, \sigma_0)$ | Normal(weighted mean, smaller variance) | Sensor calibration |
| Poisson | $\text{Gamma}(a, b)$ | $\text{Gamma}(a + \text{sum of counts}, b + n)$ | Modeling arrival rates |
| Multinomial | $\text{Dirichlet}(\alpha)$ | $\text{Dirichlet}(\alpha + \text{counts})$ | Topic modeling, language models |

این چرا مهم است: وقتی هیچ پیشینه ای همبستگی وجود ندارد، شما نیاز به نمونه گیری مونت کارلو یا نتیجه گیری متغیر برای نزدیک شدن به عقب دارید، شما فقط نیاز به دو عدد جدید دارید.

توزیع بتا، رایج ترین پیش از همگویی در عمل است.$\text{Beta}(a, b)$نشان دادن باور شما در یک پارامتر احتمال است.$a/(a+b)$$a+b$越大, توزیع 越集中(越自信)

حالت خاص قبل از بتا:
- $\text{Beta}(1, 1)$= یونیفورم¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬
- $\text{Beta}(10, 10)$= در نزدیکی 0.5  به اوج رسیده است.
- $\text{Beta}(1, 10)$= به سمت 0 偏斜──你相信参数 很小──

更新规则极其简单:

```math
\begin{aligned}
\text{先验：} \quad & \text{Beta}(a, b) \\
\text{数据：} \quad & s \text{ 次成功}, f \text{ 次失败} \\
\text{后验：} \quad & \text{Beta}(a + s, b + f)
\end{aligned}
```

没有积分――没有样本――只有加法――

### به روز رسانی بعید

نتیجه گیری بیزیایی 天然是序列的── امروز پس از خواهد شد فردا پیش از── این است که چگونه سیستم واقعی در حال عدم دوباره پردازش تمام داده های تاریخی افزایش یادگیری──

مثال مشخص: تخمین اینکه آیا یک سکروین عادلانه است.

**Day 1：还没有数据。**
از$\text{Beta}(1, 1)$شروع کرد یک لباس پیش از...
- متوسط قبلی: 0.5
- پیش از [0, 1] بالا هم平坦

**Day 2：观察到 7 次正面，3 次反面。**
$\text{Posterior} = \text{Beta}(1 + 7, 1 + 3) = \text{Beta}(8, 4)$
- متوسط بعد:$8/12 = 0.667$
- شواهد نشان می دهد که سکروین به سمت راست است

**Day 3：又观察到 5 次正面，5 次反面。**
استفاده از پسین دیروز به عنوان پیشین امروز
$\text{Posterior} = \text{Beta}(8 + 5, 4 + 5) = \text{Beta}(13, 9)$
- متوسط بعد:$13/22 = 0.591$
- داده های تعادل جدید ارزش تخمین را به 0.5 نزدیک کرد

```mermaid
graph LR
    A["Prior<br/>Beta(1,1)<br/>mean = 0.50"] -->|"7H, 3T"| B["Posterior 1<br/>Beta(8,4)<br/>mean = 0.67"]
    B -->|"becomes prior"| C["Prior 2<br/>Beta(8,4)"]
    C -->|"5H, 5T"| D["Posterior 2<br/>Beta(13,9)<br/>mean = 0.59"]
```

观测顺序 مهم نیست.$\text{Beta}(1,1)$يک بار هم با هم 12 بار درست و 8 بار برعکس$\text{Beta}(13, 9)$ نتیجه مشابه:                                                                                                                                                                                                                                                             

این پایه ی یادگیری آنلاین در سیستم تولید ML است. برای نمونه گیری تامپسون برای دزدان استفاده می شود. سیستم های افزایش مقدار و ردیاب های ناهنجاری جریان از این روش استفاده می کنند.

### ارتباط با تست A/B

تست A/B در اصل یک نتیجه گیری بیزیایی ساخته شده است.

设定:你正在测试两种按颜色──A蓝色 A蓝色 B绿色 B绿色 你想知道哪一个得到更多点击──

آزمایش بیزیانی A/B:

1. **Prior。**دو نوع از$\text{Beta}(1, 1)$شروع شده... هیچ اولویت قبلی ای وجود نداره...
2. **Data。**ویرایش A:1000 بار نمایش در 50 بار کلیک کنید. ویرایش B:1000 بار نمایش در 65 بار کلیک کنید.
3. **Posteriors。**
   - A:$\text{Beta}(1 + 50, 1 + 950) = \text{Beta}(51, 951)$✿ متوسط = 0.051
   - ب:$\text{Beta}(1 + 65, 1 + 935) = \text{Beta}(66, 936)$✿ متوسط = 0.066
4. **Decision。**计算 $P(B > A)$نرخ واقعی تبدیل B از احتمال A بالا است.

解析地计算$P(B > A)$خيلي سخته اما مونت کارلو خيلي ساده تر شد

```
1. Draw 100,000 samples from Beta(51, 951)  -> samples_A
2. Draw 100,000 samples from Beta(66, 936)  -> samples_B
3. P(B > A) = fraction of samples where B > A
```

اگه$P(B > A) > 0.95$، در حال انتشار ویرانت B... اگر بین 0.05 و 0.95 باشد، ادامه جمع آوری داده ها... اگر$P(B > A) < 0.05$، تا نسخه A منتشر بشه

مقایسه با تست های A/B مکرر:
- شما یک احتمال مستقیم را خواهید داشت
- 没有 p- value 混──没有 fail to reject the null hypothesis  这种回避表述──
- شما می توانید هر وقت نتایج را ببینید، و نمی خواهد نرخ مثبت دروغین را افزایش دهد (((هیچ "مصیبت نگاه کردن")
- شما می توانید دانش قبلی را وارد کنید، مثلاً، آزمایش های قبلی نشان می دهد نرخ تبدیل معمولاً 3-8٪ است.

| Aspect | Frequentist A/B | Bayesian A/B |
|--------|----------------|--------------|
| Output | p-value | $P(B > A)$ |
| Interpretation | “如果 A=B，这些数据有多令人意外？” | “B 比 A 更好的可能性有多大？” |
| Early stopping | 会抬高 false positives | 任意时点都是安全的（前提是 prior 选择合理且 model specification 正确） |
| Prior knowledge | 不使用 | 编码为 Beta prior |
| Decision rule | $p < 0.05$ | $P(B > A) > \text{threshold}$ |

## تمرین
1. **Multiple tests。**یک بیمار در دو آزمایش مستقل مثبت بود. دو آزمایش 99 درصد درست بود.$P(\text{sick})$چقدر؟ پس از اولین آزمایش به عنوان پیش از آزمایش دوم

2. **Smoothing impact。**استفاده از 0.01、0.1、1.0 و 10.0 از ارزش های صاف کردن 运行 اسپام طبقه بندی کننده。 احتمالات کلمات بالا 会 چگونه تغییر کند؟

3. **Add features。**扩展 NaiveBayes کلاس,使它除了字数之外,也使用消息长度(短/长)作为特征──从训练数据中估计 $P(\text{short} \mid \text{spam})$و$P(\text{short} \mid \text{ham})$، و آن را به نمره پیش بینی در میان قرار داد.

4. **MAP by hand。**给定观测数据 ((10 بار پرتاب سکه در میان 7 بار سر وجود دارد) ، استفاده $\text{Beta}(2,2)$پیش از 计算 bias                                                                                                                                                                                                                                                             $7/10$) برای مقایسه

### 提示

**练习 1。**调用一次 `bayes`得到 اولین آزمایش پس از احتمال آزمایش، دوباره به عنوان اولین آزمایش مورد استفاده قرار دهید`sequential_bayes(prior, likelihood, false_positive_rate, 2)`باید نتیجه مشابهی به دست آورد، نزدیک به 0.5

**练习 2。**برای هرکسی ارزش ایجاد یک`NaiveBayes(smoothing=s)`، با استفاده از همان آموزش داده ها ،并分别打印 `top_words`◊سلائی کردن برای 0 时، احتمال کلمه ای که در پست های کثیف ظاهر نمی شود 0 است، بنابراین برای تعداد آن تعریف نشده است.

**练习 3。**统计垃圾邮件 و Normal邮件 در هر یک از آنها چند خبر کوتاه وجود دارد، به طور جداگانه به تعداد کلی از هر نوع خبر و در`predict`در میان این نسبت نسبت به عدد اضافه شده است.

**练习 4。**استفاده کنید$\text{Beta}(\alpha, \beta)$پیش از این، نقشه تخمین زده شده$\frac{h + \alpha - 1}{n + \alpha + \beta - 2}$✿ ✿$h = 7$$n = 10$; نتیجه باید بین MLE(0.7) و تعداد قبلی ((0.5) بین باشد.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Prior | “我的初始猜测” | 观测 evidence 之前的 $P(\text{hypothesis})$。在 ML 中：regularization 项。 |
| Likelihood | “数据拟合得有多好” | $P(\text{evidence} \mid \text{hypothesis})$。在特定 hypothesis 下，观测数据出现的概率有多大。 |
| Posterior | “我更新后的 belief” | $P(\text{hypothesis} \mid \text{evidence})$。Prior 乘以 likelihood，然后归一化。 |
| Evidence | “归一化常数” | 所有 hypotheses 下的 $P(\text{data})$。确保 posterior 求和为 1。 |
| Naive Bayes | “那个简单的文本分类器” | 一个假设 features 在给定 class 时相互独立的分类器。尽管该假设不成立，效果仍然很好。 |
| Laplace smoothing | “Add-one smoothing” | 给每个 feature 增加一个小计数，以防止未见数据产生零概率。 |
| MLE | “直接用频率” | 选择最大化 $P(\text{data} \mid \text{parameters})$ 的 parameters。没有 prior。在小数据上可能 overfit。 |
| MAP | “带 prior 的 MLE” | 选择最大化 $P(\text{data} \mid \text{parameters}) \cdot P(\text{parameters})$ 的 parameters。等价于 regularized MLE。 |
| Log-probability | “在 log space 中工作” | 使用 $\log(P)$ 而不是 $P$，避免许多小数相乘时发生 floating-point underflow。 |
| False positive | “错误警报” | 检测结果为阳性，但真实状态为阴性。它会推动 base rate fallacy。 |

## 延伸阅读
- [3Blue1Brown: Bayes' theorem](https://www.youtube.com/watch?v=HZGCoVF3YvM)- استفاده از نمونه های آزمایش پزشکی توضیح قابل مشاهده
- [Stanford CS229: Generative Learning Algorithms](https://cs229.stanford.edu/notes2022fall/cs229-notes2.pdf)- ارتباط بیلهای با مدل های تبعیض آمیز
- [Think Bayes](https://greenteapress.com/wp/think-bayes/)- 免费书籍,包含 Python 代码的 بایسستان آمار
- [scikit-learn Naive Bayes](https://scikit-learn.org/stable/modules/naive_bayes.html)- مرحله تولید و زمان استفاده از هر نوع
