# چند تا شوت، زنجیره فکر، درخت فکر

> به مدل بگو چه کاری باید انجام دهد که به آن انگیزه دهد. به آن نشان بده که چگونه فکر کند و مهندسی کند. همان مدل، همان وظیفه، همان داده، تفاوت در میزان دقت از ۷۸ تا ۹۱ درصد، نه یک مدل بهتر است، بلکه یک استراتژی بهتر است.

**类型：**ساخت و ساز
**语言：**پیتون
**先修要求：**درس 11.01 (هندسنگي سریع)
**时间：**حدود 45 دقیقه

## هدف یادگیری

- 通过 انتخاب و شکل سازی نمونه نمایش برای دستیابی به چند شات پرسپولینگ، به طوری که حداکثر دقت وظیفه
- 应用链思维 (CoT) 推理,提高数学应用题等多步骤问题的准确率
- 构建 tree-of-thought prompt,探索多条推理路径并选择最佳路径
- در معیار معیار بالا اندازه گیری صفر-شوت-چند-شوت با CoT به همراه دقت افزایش

## 问题

شما در حال ساخت یک برنامه راهنمایی ریاضی هستید. پیام شما نوشته است:  حل این مشکل کلمه. در GSM8K این استاندارد ریاضی است که GPT-5 دارای 94٪ از زمان پاسخ به پاسخ به.

加上五个词Let's think step by step准确率跃升到91%──再加几个带完整解法例,就能达到95%──同一个模型──同一个温度──同一个API 成本──唯一区别是你给了模型草稿纸──

این هک نیست. این روش کار استدلال است. انسان هرگز یک بار به دنبال حل چند مرحله ای نخواهد بود. وقتی شما مجبور به تولید یک مدل در میان توکن می شوید، این توکن ها به عنوان یک توکن بعدی تبدیل می شوند. هر مرحله از استدلال به مرحله بعدی می پردازد.

اما فکر کنید قدم به قدم  فقط آغاز است نه پایان. اگر شما پنج راه فکر کنید، پس اکثریت رای می دهد چگونه؟ اگر یک مدل را به کشف یک درخت احتمال، ارزیابی و برش شاخه های شاخه چگونه خواهد بود؟ اگر شما استدلال و ابزار استفاده از پیوند با یکدیگر چگونه خواهد بود؟ این همه فرضیه نیست. آنها قبلا منتشر شده است.

## 核心概念

### صفر شوت در مقابل چند شوت: نمونه ها何时胜过指令

به ماول فقط یک وظیفه داده می شود، به جز این هیچ چیز نمی دهد.

وی و همکاران (2022) در 8 معیار بالا این نکته را اندازه گیری کردند. برای وظایف ساده مانند احساساتی، صفر شوت و چند شوت، تفاوت عملکرد در 2٪ در زیر است. برای کارهای پیچیده مانند چند مرحله ای ریاضی و استدلال رمز، تعداد کمی شوت می تواند میزان دقت را 10-25% افزایش دهد.

直觉是: نمونه یک دستور بعد از فشرده شدن است. با توصیف آن به شکل تولید، نه به عنوان یک نمایش مستقیم. با توضیح آن به عنوان یک فرآیند استدلال، نه به عنوان یک نمایش مستقیم.

```mermaid
graph TD
    subgraph Comparison["Zero-Shot vs Few-Shot"]
        direction LR
        Z["Zero-Shot\n'Classify this review'\nModel guesses format\n78% on GSM8K"]
        F["Few-Shot\n'Here are 3 examples...\nNow classify this review'\nModel matches pattern\n85% on GSM8K"]
    end

    Z ~~~ F

    style Z fill:#1a1a2e,stroke:#e94560,color:#fff
    style F fill:#1a1a2e,stroke:#51cf66,color:#fff
```

**few-shot 适合的场景：**اصطلاحات تخصصی در زمینه وظایف حساس به شکل، طبقه بندی، استخراج ساختاری، و همچنین هر گونه نیاز به مدل برای تطابق با الگوی خاص

**zero-shot 适合的场景：**简单事实问题、 نمونه گیری برای محدود کردن وظایف خلاقیت، و همچنین یافتن نمونه های خوب از کارهای سخت تر از نوشتن دستورات

### نمونه انتخاب:相似胜过随机

نمونه های مشابهی از انتخاب و هدف، در بخش وظایف، نسبت به انتخاب تصادفی 5-15% بالاتر است.

1. **语义相似性**:选择 ادغام 空间中 نزدیک ترین مثال از输入
2. **标签多样性**: نمونه برای پوشش تمام دسته های تولید
3. **难度匹配**سطح پیچیدگی مسائل مربوط به اهداف

برای اکثر وظایف، بهترین تعداد نمونه ها 3-5 ̇ است. کمتر از 3 ̇ است، مدل به اندازه کافی نماد جذب سیگنال ندارد. بیش از 5 ̇ است، درآمد کاهش می یابد و ضایعات و پنجره های زمینه Token.

### زنجیره فکر:给模型草稿纸

زنجیره تفکر (CoT) توسط Google Brain ٔ Wei و همکارانش (2022) پیشنهاد شده است. ایده بسیار ساده است: نه فقط از مدل به پاسخ نیاز دارد، بلکه ابتدا از آن خواسته است که مراحل پیشنهادی را نشان دهد.

```mermaid
graph LR
    subgraph Standard["Standard Prompting"]
        Q1["Q: Roger has 5 balls.\nHe buys 2 cans of 3.\nHow many balls?"] --> A1["A: 11"]
    end

    subgraph CoT["Chain-of-Thought Prompting"]
        Q2["Q: Roger has 5 balls.\nHe buys 2 cans of 3.\nHow many balls?"] --> R2["Roger starts with 5.\n2 cans of 3 = 6.\n5 + 6 = 11."] --> A2["A: 11"]
    end

    style Q1 fill:#1a1a2e,stroke:#e94560,color:#fff
    style A1 fill:#1a1a2e,stroke:#e94560,color:#fff
    style Q2 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style R2 fill:#1a1a2e,stroke:#ffa500,color:#fff
    style A2 fill:#1a1a2e,stroke:#51cf66,color:#fff
```

از نظر مکانیسم، چرا این کارآمد است؟ هر توکن تولید شده توسط ترانسفورمتر به عنوان توکن بعدی تبدیل می شود. بدون CoT، مدل باید تمام استدلال را به حالت پنهان یک بار پیشروی کند. با CoT، مدل می تواند میانگین محاسبه را به عنوان توکن تبدیل کند.

**GSM8K benchmark（小学数学，8.5K 道题）：**

| Model | Zero-Shot | Zero-Shot CoT | Few-Shot CoT |
|-------|-----------|---------------|--------------|
| GPT-4o | 78% | 91% | 95% |
| GPT-5 | 94% | 97% | 98% |
| o4-mini (reasoning) | 97% | — | — |
| Claude Opus 4.7 | 93% | 97% | 98% |
| Gemini 3 Pro | 92% | 96% | 98% |
| Llama 4 70B | 80% | 89% | 94% |
| DeepSeek-V3.1 | 89% | 94% | 96% |

**关于 reasoning models 的说明。**مدل های O-series ((o3、o4-mini) و DeepSeek-R1 等 در رده های برونزویی پاسخ داده شده است.

دو نوع COT وجود دارد:

**Zero-shot CoT**در ادامه به این موضوع اشاره می کنیم که این جمله می تواند نرخ دقیقیت و دقت و دقت در انجام وظایف را افزایش دهد.

**Few-shot CoT**: ارائه نمونه هایی از مراحل استدلال دارد. این کار موثرتر از COT صفر است، زیرا مدل می تواند شکل دقیق استدلال شما را ببیند.

**CoT 会伤害表现的场景**:简单事实回忆( پایتخت فرانسه چیست؟) 、单步分类、速度比准确率 مهم تر任务──CoT هر بار پرسشی می کند 50-200 个推理开销的令牌──对于高吞吐、低复杂性任务,这是浪费成本──

### خودآمرگی: چند بار، یک بار رای دادن

وانگ و همکاران (2023)  خودآمرگی را مطرح کردند.

```mermaid
graph TD
    P["Problem: 'A store has 48 apples.\nThey sell 1/3 on Monday\nand 1/4 of the rest on Tuesday.\nHow many are left?'"]

    P --> Path1["Path 1: 48 - 16 = 32\n32 - 8 = 24\nAnswer: 24"]
    P --> Path2["Path 2: 1/3 of 48 = 16\nRemaining: 32\n1/4 of 32 = 8\n32 - 8 = 24\nAnswer: 24"]
    P --> Path3["Path 3: 48/3 = 16 sold\n48 - 16 = 32\n32/4 = 8 sold\n32 - 8 = 24\nAnswer: 24"]
    P --> Path4["Path 4: Sell 1/3: 48 - 12 = 36\nSell 1/4: 36 - 9 = 27\nAnswer: 27"]
    P --> Path5["Path 5: Monday: 48 * 2/3 = 32\nTuesday: 32 * 3/4 = 24\nAnswer: 24"]

    Path1 --> V["Majority Vote\n24: 4 votes\n27: 1 vote\nFinal: 24"]
    Path2 --> V
    Path3 --> V
    Path4 --> V
    Path5 --> V

    style P fill:#1a1a2e,stroke:#ffa500,color:#fff
    style Path1 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style Path2 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style Path3 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style Path4 fill:#1a1a2e,stroke:#e94560,color:#fff
    style Path5 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style V fill:#1a1a2e,stroke:#51cf66,color:#fff
```

در آزمایش اولیه PaLM 540B، خودآمرگی نرخ دقت GSM8K را از 56.5% (→ تک قطعات CoT) به 74.4% از N=40 افزایش می دهد.

权衡是:N 个样本意味着N 倍 API 成本和延迟―― در عمل،N=5 能获得大部分收益――N=3 是有意义投票的最低值――对大多数任务来说,N > 10 收益递减――

### درخت فکر:分支式探索

یاو و همکاران (2023) پیشنهاد کردند که درخت تفکر (ToT) ٬ CoT 沿着 یک条线性推理路径 پیشروی کند، در حالی که ToT 会探索多个分支, و ادامه دارد تا قبل از ارزیابی کدام分支最有前景──

```mermaid
graph TD
    Root["Problem"] --> B1["Thought 1a"]
    Root --> B2["Thought 1b"]
    Root --> B3["Thought 1c"]

    B1 --> E1["Eval: 0.8"]
    B2 --> E2["Eval: 0.3"]
    B3 --> E3["Eval: 0.9"]

    E1 -->|Continue| B1a["Thought 2a"]
    E1 -->|Continue| B1b["Thought 2b"]
    E3 -->|Continue| B3a["Thought 2a"]
    E3 -->|Continue| B3b["Thought 2b"]

    E2 -->|Prune| X["X"]

    B1a --> E4["Eval: 0.7"]
    B3a --> E5["Eval: 0.95"]

    E5 -->|Best path| Final["Solution"]

    style Root fill:#1a1a2e,stroke:#ffa500,color:#fff
    style E2 fill:#1a1a2e,stroke:#e94560,color:#fff
    style X fill:#1a1a2e,stroke:#e94560,color:#fff
    style E5 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style Final fill:#1a1a2e,stroke:#51cf66,color:#fff
    style B1 fill:#1a1a2e,stroke:#808080,color:#fff
    style B2 fill:#1a1a2e,stroke:#808080,color:#fff
    style B3 fill:#1a1a2e,stroke:#808080,color:#fff
    style B1a fill:#1a1a2e,stroke:#808080,color:#fff
    style B1b fill:#1a1a2e,stroke:#808080,color:#fff
    style B3a fill:#1a1a2e,stroke:#808080,color:#fff
    style B3b fill:#1a1a2e,stroke:#808080,color:#fff
    style E1 fill:#1a1a2e,stroke:#808080,color:#fff
    style E3 fill:#1a1a2e,stroke:#808080,color:#fff
    style E4 fill:#1a1a2e,stroke:#808080,color:#fff
```

سه بخش داره:

1. **Thought generation**: تولید چند کاندید next step
2. **State evaluation**: برای هر کاندید打分( می توان از LLM خود به عنوان ارزیابی کننده استفاده کرد)
3. **Search algorithm**از طریق BFS یا DFS در سراسر درخت، و برش شاخه های پایین

در بازی 24 任务中 ([[{{lang-en_{{lang-en_{{lang-en_}}}}}}}} با استفاده از مجموعه 4 اعداد به دست آمده 24) ، GPT-4 解析 مسئله در مورد استفاده از استاندارد به 7.3% است.

برای هر بخش درخت یک بار LLM نیاز است. برای هر بخش درخت یک بار LLM نیاز است. برای هر بخش درخت یک بار LLM نیاز است. برای هر بخش درخت یک بار LLM نیاز است.

### واکنش: فکر کردن + عمل کردن

یاو و همکاران (2022) خواهد بود که در نظر گرفتن مسیر و حرکت به همراهی شود.

```mermaid
graph LR
    Q["Question:\nWhat is the\npopulation of the\ncountry where\nthe Eiffel Tower\nis located?"]
    T1["Thought: I need to\nfind which country\nhas the Eiffel Tower"]
    A1["Action: search\n'Eiffel Tower location'"]
    O1["Observation:\nParis, France"]
    T2["Thought: Now I need\nFrance's population"]
    A2["Action: search\n'France population 2024'"]
    O2["Observation:\n68.4 million"]
    T3["Thought: I have\nthe answer"]
    F["Answer:\n68.4 million"]

    Q --> T1 --> A1 --> O1 --> T2 --> A2 --> O2 --> T3 --> F

    style Q fill:#1a1a2e,stroke:#ffa500,color:#fff
    style T1 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style A1 fill:#1a1a2e,stroke:#e94560,color:#fff
    style O1 fill:#1a1a2e,stroke:#808080,color:#fff
    style T2 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style A2 fill:#1a1a2e,stroke:#e94560,color:#fff
    style O2 fill:#1a1a2e,stroke:#808080,color:#fff
    style T3 fill:#1a1a2e,stroke:#51cf66,color:#fff
    style F fill:#1a1a2e,stroke:#51cf66,color:#fff
```

ReAct در وظایف دانش فشرده از CoT خالص بهتر است، زیرا می تواند استدلال را در داده های واقعی تعیین کند. در HotpotQA، با استفاده از ReAct GPT-4 به 35.1٪ دقیق مطابقت می یابد، در حالی که تک تک CoT به 29.4٪ است. قدرت واقعی در این است که اشتباهات را با مشاهدات بررسی می کند.

ReAct پایه ی عوامل هوش مصنوعی مدرن است. هر یک از آنها یک طرح تفکر عمل مشاهده را به وجود می آورند. در مرحله 14 شما یک عامل کامل را ایجاد خواهید کرد.

### تنظیمات ساختاری:تگ های XML٬حدّی٬سرانجام

随着提示 变复杂,结构能防止模型混不同部分──三种方法:

**XML tags**(بهترین مناسب کلاود، در همه جا استقرار):
```
<context>
You are reviewing a pull request.
The codebase uses TypeScript and React.
</context>

<task>
Review the following diff for bugs, security issues, and style violations.
</task>

<diff>
{diff_content}
</diff>

<output_format>
List each issue with: file, line, severity (critical/warning/info), description.
</output_format>
```

**Markdown headers**(مصرفي):
```
## Role
Senior security engineer at a fintech company.

## Task
Analyze this API endpoint for vulnerabilities.

## Input
{api_code}

## Rules
- Focus on OWASP Top 10
- Rate each finding: critical, high, medium, low
- Include remediation steps
```

**Delimiters**(زیاد ساده ولی موثر):
```
---INPUT---
{user_text}
---END INPUT---

---INSTRUCTIONS---
Summarize the above in 3 bullet points.
---END INSTRUCTIONS---
```

### زنجیره سریع:顺序分解

بعضی از وظایف به یک پرامپت بسیار پیچیده است.در حال حاضر، زنجیره ای سریع آنها را به چندین مرحله تقسیم می کند. یکی از آنها در حال انجام است.

```mermaid
graph LR
    I["Raw Input"] --> P1["Prompt 1:\nExtract\nkey facts"]
    P1 --> O1["Facts"]
    O1 --> P2["Prompt 2:\nAnalyze\nfacts"]
    P2 --> O2["Analysis"]
    O2 --> P3["Prompt 3:\nGenerate\nrecommendation"]
    P3 --> F["Final Output"]

    style I fill:#1a1a2e,stroke:#808080,color:#fff
    style P1 fill:#1a1a2e,stroke:#e94560,color:#fff
    style O1 fill:#1a1a2e,stroke:#ffa500,color:#fff
    style P2 fill:#1a1a2e,stroke:#e94560,color:#fff
    style O2 fill:#1a1a2e,stroke:#ffa500,color:#fff
    style P3 fill:#1a1a2e,stroke:#e94560,color:#fff
    style F fill:#1a1a2e,stroke:#51cf66,color:#fff
```

زنجیره زدن 优于单 prompt دارای سه دلیل است:

1. **每一步更简单**مدل: پردازش یک تمرکز بر یک وظیفه، نه در عین حال و همه چیز
2. **中间输出可检查**شما می توانید در مراحل بین تایید و اصلاح
3. **不同步骤可以使用不同模型**: با مدل ارزان استفاده کنید، با مدل گران استفاده کنید

###  عملکرد نسبت به

| Technique | Best For | GSM8K Accuracy (GPT-5) | API Calls | Token Overhead | Complexity |
|-----------|----------|------------------------|-----------|----------------|------------|
| Zero-Shot | 简单任务 | 94% | 1 | 无 | 极低 |
| Few-Shot | 格式匹配 | 96% | 1 | 200-500 tokens | 低 |
| Zero-Shot CoT | 快速推理提升 | 97% | 1 | 50-200 tokens | 极低 |
| Few-Shot CoT | 最高单次调用准确率 | 98% | 1 | 300-600 tokens | 低 |
| Self-Consistency (N=5) | 高风险推理 | 98.5% | 5 | 5x token cost | 中 |
| Reasoning model (o4-mini) | CoT 的直接替代 | 97% | 1 | hidden (2-10x internal) | 极低 |
| Tree-of-Thought | 搜索/规划问题 | N/A (74% on Game of 24) | 10-40+ | 10-40x token cost | 高 |
| ReAct | 基于知识的推理 | N/A (35.1% on HotpotQA) | 3-10+ | 可变 | 高 |
| Prompt Chaining | 复杂多步骤任务 | 96% (pipeline) | 2-5 | 2-5x token cost | 中 |

درست تکنولوژی به سه عامل بستگی دارد: نیاز به نرخ دقیق٬ تاخیر بودجه و تحمل هزینه٬ برای اکثر سیستم های تولید، CoT چند شوت به علاوه 3 نمونه خودآمرگی بازپسین می تواند 90٪ از موارد استفاده را پوشش دهد٬


```figure
few-shot-curve
```

## ساختش

ما یک ماشین حل مسئله ریاضی را بسازیم، چند گلوله ای را به دنبال کنیم، زنجیره ای از افکار را به دنبال کنیم، و یک خط پایپ را به هم ببریم.

 کامل تحقق در `code/advanced_prompting.py`وسط... زیر...

### 步骤 1: چند عکس نمونه فروشگاه

اولین بخش مدیریت چند نمونه،并为给定问题选择最相关的示例──

```python
GSM8K_EXAMPLES = [
    {
        "question": "Janet's ducks lay 16 eggs per day. She eats three for breakfast every morning and bakes muffins for her friends every day with four. She sells every egg at the farmers' market for $2. How much does she make every day at the farmers' market?",
        "reasoning": "Janet's ducks lay 16 eggs per day. She eats 3 and bakes 4, using 3 + 4 = 7 eggs. So she has 16 - 7 = 9 eggs left. She sells each for $2, so she makes 9 * 2 = $18 per day.",
        "answer": "18"
    },
    ...
]
```

هر نمونه شامل سه بخش: سوال  پیشنهادات و پاسخ نهایی پیشنهادات برای مثال چند گلوله معمولی  تبدیل به مثال چند گلوله CoT

### 步骤 2: سازنده سریع فکر

prompt builder می تواند پیام سیستم را به عنوان یک پیام به عنوان چند نمونه از زنجیره های پیشنهادی و همچنین هدف را به عنوان یک پیام به عنوان یک پیام به عنوان یک مثال به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک مثال به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک پیام به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال به عنوان یک مثال.

```python
def build_cot_prompt(question, examples, num_examples=3):
    system = (
        "You are a math problem solver. "
        "For each problem, show your step-by-step reasoning, "
        "then give the final numerical answer on the last line "
        "in the format: 'The answer is [number]'."
    )

    example_text = ""
    for ex in examples[:num_examples]:
        example_text += f"Q: {ex['question']}\n"
        example_text += f"A: {ex['reasoning']} The answer is {ex['answer']}.\n\n"

    user = f"{example_text}Q: {question}\nA:"
    return system, user
```

格式约束( پاسخ [عدد])至关重要──没有它,自连性就无法跨样本抽取并比较答案──

### 步骤 3:خودآزاد بودن رای دادن

采样 N 条推理路径,并取多数答案──

```python
def self_consistency_solve(question, examples, client, model, n_samples=5):
    system, user = build_cot_prompt(question, examples)

    answers = []
    reasonings = []
    for _ in range(n_samples):
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user}
            ],
            temperature=0.7
        )
        text = response.choices[0].message.content
        reasonings.append(text)
        answer = extract_answer(text)
        if answer is not None:
            answers.append(answer)

    vote_counts = Counter(answers)
    best_answer = vote_counts.most_common(1)[0][0] if vote_counts else None
    confidence = vote_counts[best_answer] / len(answers) if best_answer else 0

    return best_answer, confidence, reasonings, vote_counts
```

دمای 0.7 بسیار مهم است. در دمای 0.0، تمام نمونه ها یکسان می شوند و بنابراین معنی را از دست می دهند. شما نیاز به تصادفی کافی برای تولید راه های مختلف استدلال دارید، اما نمی توانید به طور تصادفی اجازه دهید که مدل ها از طریق آن ها به کار بیایند.

### 步骤 4: درخت فکر حل کننده

برای مشکلات شکست استدلال های ارتباطی، باید روش های مختلفی را بررسی و ارزیابی کند که کدام مسیر پیش بینی بهتری دارد.

```python
def tree_of_thought_solve(question, client, model, breadth=3, depth=3):
    thoughts = generate_initial_thoughts(question, client, model, breadth)
    scored = [(t, evaluate_thought(t, question, client, model)) for t in thoughts]
    scored.sort(key=lambda x: x[1], reverse=True)

    for current_depth in range(1, depth):
        next_thoughts = []
        for thought, score in scored[:2]:
            extensions = extend_thought(thought, question, client, model, breadth)
            for ext in extensions:
                ext_score = evaluate_thought(ext, question, client, model)
                next_thoughts.append((ext, ext_score))
        scored = sorted(next_thoughts, key=lambda x: x[1], reverse=True)

    best_thought = scored[0][0] if scored else ""
    return extract_answer(best_thought), best_thought
```

评估器本身也是一次LLM 调用──你问模型:در مقیاس 0.0 تا 1.0, این مسیر استدلال برای حل مشکل چقدر امیدوار کننده است؟

### مرحله 5: کامل خط لوله

لوله کشی از طریق ارتقاء استراتژی ها

```python
def solve_with_escalation(question, examples, client, model):
    single_answer, _ = few_shot_cot_solve(question, examples, client, model)

    sc_answer, confidence, _, _ = self_consistency_solve(
        question, examples, client, model, n_samples=5
    )

    if confidence >= 0.8 and single_answer == sc_answer:
        return sc_answer, "self_consistency", confidence

    tot_answer, _ = tree_of_thought_solve(question, client, model)
    return tot_answer, "tree_of_thought", None
```

升级逻辑:先尝试便宜方案(单次 CoT) ――单条确定性路径没有投票占比,所以质量检查是一致性: پاسخ 0 باید با پاسخ اکثریت روشهای نمونه یکسان باشد.

## استفاده کن

### با لانگچين

LangChain برای قالب های فوری و تجزیه و تحلیل خروجی  ارائه پشتیبانی داخلی,能简化 چند شات و الگوهای CoT:

```python
from langchain_core.prompts import FewShotPromptTemplate, PromptTemplate
from langchain_openai import ChatOpenAI

example_prompt = PromptTemplate(
    input_variables=["question", "reasoning", "answer"],
    template="Q: {question}\nA: {reasoning} The answer is {answer}."
)

few_shot_prompt = FewShotPromptTemplate(
    examples=examples,
    example_prompt=example_prompt,
    suffix="Q: {input}\nA: Let's think step by step.",
    input_variables=["input"]
)

llm = ChatOpenAI(model="gpt-4o", temperature=0.7)
chain = few_shot_prompt | llm
result = chain.invoke({"input": "If a train travels 120 km in 2 hours..."})
```

لاگچین نیز برای انتخاب مشابهی در زبان استفاده می شود.`ExampleSelector`کلاس ها:

```python
from langchain_core.example_selectors import SemanticSimilarityExampleSelector
from langchain_openai import OpenAIEmbeddings

selector = SemanticSimilarityExampleSelector.from_examples(
    examples,
    OpenAIEmbeddings(),
    k=3
)
```

### با DSPy

DSPy خواهد استراتژی های پرسپولیس را 视为可优化模块――你无需手写CoT پرسپولیس,而是定义一个签名,然后让 DSPy 优化 پرسپولیس:

```python
import dspy

dspy.configure(lm=dspy.LM("openai/gpt-4o", temperature=0.7))

class MathSolver(dspy.Module):
    def __init__(self):
        self.solve = dspy.ChainOfThought("question -> answer")

    def forward(self, question):
        return self.solve(question=question)

solver = MathSolver()
result = solver(question="Janet's ducks lay 16 eggs per day...")
```

DSPy `ChainOfThought`به طور خودکار به راه رو اضافه می کنم`dspy.majority`实现 خودآمرگی:

```python
result = dspy.majority(
    [solver(question=q) for _ in range(5)],
    field="answer"
)
```

### نسبت: از سکریچ به فریم ورک

| Feature | From-Scratch (this lesson) | LangChain | DSPy |
|---------|--------------------------|-----------|------|
| 对 prompt format 的控制 | 完全控制 | 基于 template | 自动 |
| Self-consistency | 手动投票 | 手动 | 内置（`dspy.majority`） |
| Example selection | 自定义逻辑 | `ExampleSelector` | `dspy.BootstrapFewShot` |
| Tree-of-Thought | 自定义 tree search | Community chains | 未内置 |
| Prompt optimization | 手动迭代 | 手动 | 自动编译 |
| 最适合 | 学习、自定义 pipelines | 标准 workflows | 研究、优化 |

## تحویلش بده

در اين دوره دو اثر پيدا شده

**1. Reasoning Chain Prompt**(`outputs/prompt-reasoning-chain.md`): یک قالب سریع آماده تولید، برای استفاده از خودآمرگی CoT چند شوت ٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

**2. CoT Pattern Selection Skill**(`outputs/skill-cot-patterns.md`): یک چارچوب تصمیم گیری، برای استفاده بر اساس نوع وظایف٬ نیاز به میزان دقیق و هزینه برای انتخاب مناسب تکنیک های پیشنهادات٬

## تمرین

1. **衡量差距**: 10 تا راه GSM8K 题──分别 با صفر-shot、 چند-shot、 صفر-shot CoT و چند-shot CoT 解每一个问题──记录每种方法的准确率──哪种技术在你的模型上带来最大的提升?

2. **示例选择实验**برای همین 10 راه سوال، مقایسه انتخاب نمونه ای با انتخاب دستی مشابه نمونه ای.

3. **Self-consistency 成本曲线**: در 20 راه GSM8K 题用N=1、3、5、7、10 运行自一致性──绘制准确率 vs 成本(总代币)── برای مدل شما، نقطه کنونی منحنی در کجاست؟

4. **构建 ReAct loop**: با ابزار محاسبات  گسترش خط لوله٬ وقتی مدل تولید عبارت ریاضی، با استفاده از پایتون `eval()`(در جعبه شن) انجامش، و نتایج را به عقب برگردانند.

5. **ToT 用于创意任务**:将 Tree-of-Thought solver 改造用于创意写作任务: نوشتن یک داستان 6 کلمه ای که هم خنده دار و هم غم انگیز است. استفاده از LLM 作为评估器──分支式探索是否比单弹一代产生更好的创意输出?

## 关键术语

| Term | 人们通常说 | 实际含义 |
|------|----------------|----------------------|
| Few-shot prompting | “给它一些示例” | 在 prompt 中包含 input-output demonstrations，用于锚定模型的输出格式和行为 |
| Chain-of-Thought | “让它一步步思考” | 引出中间推理 Token，在生成最终答案前延长模型的有效计算 |
| Self-Consistency | “多运行几次” | 在 temperature > 0 下采样 N 条多样推理路径，并通过多数投票选择最常见的最终答案 |
| Tree-of-Thought | “让它探索选项” | 对推理分支进行结构化搜索，每个部分解法都会被评估，只有有前景的路径会被扩展 |
| ReAct | “思考 + 工具使用” | 在 Thought-Action-Observation loop 中交织推理轨迹与外部动作（搜索、计算、API calls） |
| Prompt chaining | “拆成步骤” | 将复杂任务分解为顺序 prompts，每一步输出都会馈入下一步输入 |
| Zero-shot CoT | “只加上 ‘think step by step’” | 不提供任何示例，只在 prompt 后追加推理触发短语，依赖模型的潜在推理能力 |

## 延伸阅读

- [Chain-of-Thought Prompting Elicits Reasoning in Large Language Models](https://arxiv.org/abs/2201.11903)-- Wei et al. 2022٬ Google Brain 文章 文章 阅读第 2-3 节了解核心结果٬
- [Self-Consistency Improves Chain of Thought Reasoning in Language Models](https://arxiv.org/abs/2203.11171)-- وانگ و همکاران 2023٬ خودآمرگی 论文٬表 1٬ 有你需要的所有数字٬
- [Tree of Thoughts: Deliberate Problem Solving with Large Language Models](https://arxiv.org/abs/2305.10601)-- Yao et al. 2023──ToT 论文──第 4 节的 بازی از 24 结果是亮点──
- [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629)-- Yao et al. 2022٬٬ اساس عوامل هوش مصنوعی مدرن٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬
- [Large Language Models are Zero-Shot Reasoners](https://arxiv.org/abs/2205.11916)-- Kojima et al. 2022― بیایید به مرحله ای فکر کنیم 论文――以如此简单的方式取得出人意料的效果―
- [DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines](https://arxiv.org/abs/2310.03714)-- Khattab et al. 2023──将促使视为编译问题── اگر فکر می کنید که بیش از حد دستی حرکت سریع مهندسی، ارزش خواندن دارد──
- [OpenAI — Reasoning models guide](https://platform.openai.com/docs/guides/reasoning)-- 关于何时链思路会从快速级技巧 变成内部 根据代币计价的 理性模式 供应商指导
- [Lightman et al., "Let's Verify Step by Step" (2023)](https://arxiv.org/abs/2305.20050)-- مدل های پاداش فرآیند (PRM) ، برای استفاده از هر مرحله در زنجیره استفاده می شود؛ این نسبت به پاداش های تنها نتیجه ای است.
- [Snell et al., "Scaling LLM Test-Time Compute Optimally" (2024)](https://arxiv.org/abs/2408.03314)-- برای نمونه گیری طول و عرض COT٬ خودآمرگی و مطالعه سیستم MCTS؛ وقتی نرخ دقیق از تاخیر مهم تر است، قدم به قدم فکر کنید
