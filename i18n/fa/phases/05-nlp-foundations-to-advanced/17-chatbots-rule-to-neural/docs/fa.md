# چت بوت ها از اصول به اعصاب و دوباره به ماموران LLM

> ELIZA استفاده از الگوی مطابقت 回复──DialogFlow 映射意图──GPT از وزنه ها 中作答──Claude 运行工具 并进行验证──每个时代都解决了上一代最严重失败──

**类型：**学习
**语言：**پایتون، تایپ اسکریپت
**先修要求：**مرحله 5 · 13 (پاسخ دادن به سوال) ، مرحله 5 · 14 (بازیافت اطلاعات)
**时间：**حدود 75 دقیقه

## 问题

کاربر می گوید: می خواهم پروازم را تغییر دهم. 系统 باید بفهمد کاربر چه می خواهد  缺少哪些信息 如何获取这些信息,以及如何完成此操作.

برای سیستم های ML، مکالمه بسیار دشوار است. واردات باز است. واردات باید در چندین دوره ادامه یابد. سیستم ممکن است نیاز به اجرای عملیات در دنیای واقعی داشته باشد.

معماری چتبوت از چهار چرخه پارادایم گذشته است، هر کدام به دلیل شکست های قبلی بسیار آشکار است.

## 概念

![Chatbot evolution: rule-based → retrieval → neural → agent](../assets/chatbot.svg)

### 脚本化的半世纪,1950-2001

اولین پارادایم ادامه دار نه پنج سال است بلکه پنج دهه است. شناخت ارتباط آن مهم است، زیرا هر یک از این سیستم ها یک دستگاه هستند: واردات سازنده، تولید یک پاسخ خوب پیش نویس، حالت تازه ای.

**1950.**تورینگ در مورد این سوال، یک جایگزین عملی مطرح کرد: اگر پرسنده از طریق برق انتقال تایپ ماشین نمی تواند از ماشین و انسان تشخیص دهد، این مسئله فلسفه معنی خود را از دست داده است.

**1956.**نام آدی: یک جلسه تابستانی در دارتموث این کلمه را مطرح کرد که بر اساس آن تصور می شود که هر ویژگی از هوش مصنوعی می تواند به طور دقیق توصیف شود تا بتواند یک دستگاه را بسازد و آن را شبیه سازی کند. پیشنهاد برای دستیابی به پیشرفت های واقعی دو ماه پیش بینی شده است.

**1966.**ELIZA 上线了你在步骤 1构建的反思技巧: قوانین تجزیه از ورود 提取片段中提取片段,重新组装 قوانین آنها را به شکل سوال به صورت باز ظاهر کنید.

**1972.**PARRY توسط استنفورد ساخته شده است، برای شبیه سازی تعصب، آن را تکمیل به آن قطعه ای که از نظر ELIZA 缺少: حالت داخلی می کند. تغییرات عددی ترس، خشم و عدم اعتماد را در هر دور به روز می کند و تصمیم می گیرد که کدام قسمت از اسکریپت را به دنبال آن استوار کند، بنابراین ورودی مشابه بر اساس مکالمه قبلی پاسخ های متفاوتی را تولید می کند. در یک آزمایش مستند مکالمه با کورس، روانپزشک PARRY را از دقت واقعی بیمار و حدس تصادفی تشخیص داد.

**1995.**ALICE با استفاده از AIML (یک الگوی توصیف الگوی برای XML 方言) روش ELIZA را گسترش داد. حدود ۴۰ هزار نوع نوشته شخصی، سه بار برنده جایزه لوبر شد. این قانون مقیاس بندی سیستم مبتنی بر قوانین را ثابت می کند: قوانین بیشتر تغییر می کنند که پوشش هستند، نه همیشه عمومی هستند. هر یک از قوانین به دنبال نگهداری هستند.

**2001.**SmarterChild این روش را به ۳۰۰ میلیون کاربر تلفن فوری رساند و در آن به پرسش های بعدی اضافه کرد:天气、股票、电影场次,拼接进模板里。起眼看,它就是穿着2001年外衣的工具 calling:解析意,调用服务,把结果染进回复。

پنج دهه، یک مکانیسم، تعداد قوانین به طور مداوم در حال افزایش است. این پارادایم به پایان نمی رسد به این دلیل که کسی آن را تایید کرده است، بلکه به این دلیل است که هزینه نگهداری ماشین های دستی با افزایش خطی، و انتظارات کاربران با آنچه آنها در گذشته می بینند، به طور مداوم در حال رشد است.

```figure
chatbot-lineage
```

**Rule-based（ELIZA、AIML、DialogFlow）。**الگوهای نوشتن دستکاری 匹配用户输入并生成回复──Intent classifiers将请求路由到预定义流程──slot-filling state machines 收集必需信息──在设计的狭窄范围内表现非常出色──一旦超出范围就立刻失败──仍然在安全关键领域──银行身份验证、航空预订) 上线,因为这些场景不能容忍幻觉──

**Retrieval-based。**风格的系统──Encode 每一组(utterance, response)──运行时,encode 用户消息并获取 最近的已存回复──可以把它理解为Zendesk 经典的类似文章功能──比规则更能处理抛词──没有生成,因此没有幻觉──

**Neural（seq2seq）。**در روزنامۀ گفتگو آموزش کدگذاری و دیکودرها. از صفر شروع به تولید تکرارها. اما به راحتی تولیدات گسترده ای را ایجاد می کند.

**LLM agents。**یک مدل زبان در یک چرخه بسته بندی شده است، برای برنامه ریزی، استفاده از ابزارها، و آزمایش نتایج. آن را با استفاده از طولانی سریع چتbot نیست. آن را یک حلقه عامل: برنامه → ابزار تماس → مشاهده نتیجه → تصمیم گیری بعدی.

این چهار الگوی به ترتیب جایگزین نیست. یک چت روت تولید سال 2026 به چهار روش مختلف عمل خواهد کرد: مبتنی بر قوانین، برای تأیید هویت و اقدامات مخرب، بازیافت، برای سوالات عمومی، نسل عصبی، برای بیان طبیعی، LLM، برای پرسش های باز.

## ساختش

### 步骤1: تطابق الگوی مبتنی بر قوانین

```python
import re


class RulePattern:
    def __init__(self, pattern, response_template):
        self.regex = re.compile(pattern, re.IGNORECASE)
        self.template = response_template


PATTERNS = [
    RulePattern(r"my name is (\w+)", "Nice to meet you, {0}."),
    RulePattern(r"i (need|want) (.+)", "Why do you {0} {1}?"),
    RulePattern(r"i feel (.+)", "Why do you feel {0}?"),
    RulePattern(r"(.*)", "Tell me more about that."),
]


def rule_based_respond(user_input):
    for pattern in PATTERNS:
        m = pattern.regex.match(user_input.strip())
        if m:
            return pattern.template.format(*m.groups())
    return "I don't understand."
```

20 行实现 ELIZA──这个反思 技巧(我感到悲伤 → 为什么你感到悲伤) 是Weizenbaum 1966年经典的心理治疗师演示──至今仍然有很有教学价值──

### 步骤 2:بازیافت مبتنی بر سوالات

این نمونه ای از نیازمندی ها`pip install sentence-transformers`(اینکارو می کنه)`code/main.py`改用 stdlib Jaccard مشابه، بنابراین زمان اجرا درسی نیازی به وابستگی خارجی ندارد.

```python
from sentence_transformers import SentenceTransformer
import numpy as np


FAQ = [
    ("how do i reset my password", "Go to Settings > Security > Reset Password."),
    ("how do i cancel my order", "Go to Orders, find the order, click Cancel."),
    ("what is your return policy", "30-day returns on unused items, original packaging."),
]


encoder = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
faq_questions = [q for q, _ in FAQ]
faq_embeddings = encoder.encode(faq_questions, normalize_embeddings=True)


def faq_respond(user_input, threshold=0.5):
    q_emb = encoder.encode([user_input], normalize_embeddings=True)[0]
    sims = faq_embeddings @ q_emb
    best = int(np.argmax(sims))
    if sims[best] < threshold:
        return None
    return FAQ[best][1]
```

 رد بر اساس حد، انتخاب طراحی کلیدی است.`None`، اجازه بده سیستم رو ارتقايي کنه

### 步骤 3: تولید عصبی (بزنس)

استفاده از یک کدگر-دکودر کوچک تنظیم شده با دستورالعمل های FLAN-T5) یا یک مدل مکالمه ای دقیق تنظیم شده. تا سال 2026، تنها برای تولید هنوز غیرقابل استفاده است، اما به عنوان بخشی از سیستم های ترکیبی برای استفاده از قدرت استفاده می شود.

```python
from transformers import pipeline

chatbot = pipeline("text2text-generation", model="google/flan-t5-small")

response = chatbot("Respond politely to: Hi there!", max_new_tokens=40)
print(response[0]["generated_text"])
```

### مرحله 4: حلقه عامل LLM

شکل تولید سال 2026:

```python
def agent_loop(user_message, tools, llm, max_steps=5):
    history = [{"role": "user", "content": user_message}]
    for _ in range(max_steps):
        response = llm(history, tools=tools)
        tool_call = response.get("tool_call")
        if tool_call:
            tool_name = tool_call.get("name")
            args = tool_call.get("arguments")
            if not isinstance(tool_name, str) or tool_name not in tools:
                history.append({"role": "assistant", "tool_call": tool_call})
                history.append({"role": "tool", "name": str(tool_name), "content": f"error: unknown tool {tool_name!r}"})
                continue
            if not isinstance(args, dict):
                history.append({"role": "assistant", "tool_call": tool_call})
                history.append({"role": "tool", "name": tool_name, "content": f"error: arguments must be a dict, got {type(args).__name__}"})
                continue
            fn = tools[tool_name]
            result = fn(**args)
            history.append({"role": "assistant", "tool_call": tool_call})
            history.append({"role": "tool", "name": tool_name, "content": result})
        else:
            return response["content"]
    return "I could not complete the task in the step budget."
```

需要明确三件事──工具是 LLM 可以调用可调用的函数──当 LLM 返回最终答案而不是工具调用时,循环终止──步骤预算 防止在模糊任务上出现无限循环──

سیستم تولید واقعی نیز شامل می شود: بازیابی-اولین زمین گیری (در هر تماس LLM 之前注入相关文档)  محافظانی (در هر تماس LLM)  هیچ تأیید نشده در مورد رد اقدامات مخرب)  مشاهده ای (در هر مرحله) 记录) 记录) 以及 ارزیابی (در هر مرحله)  بررسی خودکار رفتار مامورین (در هر مرحله)   آیا در قوانین حفظ می شود یا خیر) 

### 步骤 5: مسیرهای ترکیبی

```python
def hybrid_chat(user_input):
    if is_destructive_action(user_input):
        return structured_flow(user_input)

    faq_answer = faq_respond(user_input, threshold=0.6)
    if faq_answer:
        return faq_answer

    return agent_loop(user_input, tools, llm)


def is_destructive_action(text):
    danger_words = ["delete", "cancel", "charge", "refund", "transfer"]
    return any(w in text.lower() for w in danger_words)
```

模式是: برای هر گونه مواد مخرب  استفاده از قوانین تعیین کننده، برای سوالات ثابت استفاده از بازیافت، بقیه همه به نمایندگان LLM.

## استفاده کن

سال 2026:

| Use case | Architecture |
|---------|---------------|
| 预订、支付、身份验证 | Rule-based state machines + slot filling |
| 客户支持 FAQs | 对 curated answers 做 Retrieval |
| 开放式帮助聊天 | 带 RAG + tool calls 的 LLM agent |
| 内部工具 / IDE assistants | 带 tool calls 的 LLM agent（search, read, write） |
| Companion / character chatbots | 带 persona system prompt 的 tuned LLM，并对知识做 retrieval |

生产中始终使用混合路由――没有单一架构能很好处理所有请求――路由层 本身通常是一个小型意向分类器――

##  هنوز هم می خواهم در حال حاضر

- **自信的编造。**نماینده LLM ادعا می کند عملیاتی را که در واقع انجام نشده است انجام داده است.
- **Prompt injection。**استفاده کننده وارد سیستم فوری پوشش شده است. در OWASP Top 10 برای LLM برنامه های کاربردی 2025 در رتبه بندی LLM01── دو نوع شکل: تزریق مستقیم( مستقیماً به چت چت در) و تزریق غیر مستقیم(藏在代理 读取的文档、邮件或工具输出中)

  攻击成功率因场景而异──在通用工具使用和编码基准中,برترین مدل ها 上测得的成功率为0.5-8.5%──特定高风险设置(针对AI编码代理的适应性攻击、脆弱性调整) 曾达到约84%──生产 CVE 包括EchoLeak(CVE-2025-32711,CVSS 9.3) Microsoft 365 Copilot 中由攻击者控制的邮件触发的零点击数据-exfiltration flaw──

  缓解措施: در تمام چرخه در حال حاضر کاربران وارد به عنوان باور نکردنی هستند؛ در تماس های ابزار  پیش از انجام سینیتیز؛ در حال حاضر محصول ابزار با سرور فوری جدا کردن؛ استفاده از برنامه تایید- اجرا (PVE) مدل، اجازه دهید عامل پیش برنامه ریزی، سپس در اجرای پیش بر اساس این برنامه تایید هر حرکت (((که مانع از نتایج ابزار وارد به جدید غیر برنامه ریزی حرکت) ؛ برای اقدامات مخرب  درخواست کاربر تایید؛ برای دامنه ابزار  اعمال حداقل امتیاز.

  再多的快速工程 也不能完全消除这个风险――必须使用外部 runtime دفاعی لایه های ((LLM Guard、allowist اعتبار٬ سیمانیک تشخیص ناهنجاری) ]]
- **Scope creep。**عامل چون یک ابزار تماس  بازگشت به اطلاعات مربوط به مرز و انحراف از وظیفه ٬ اقدامات تخفیف: تنگ کردن قرارداد ابزار ٬ نگه داشتن سیستم سریع  تمرکز ٬ شامل ارزیابی های در مورد نرخ خارج از کار ٬
- **无限循环。**آژانس 持续调用同一个工具──缓解措施:دستوار بودجه、دستوار تماس تخفیف٬关于我们正在取得进展
- **Context window exhaustion。**长对话会把最早的轮次挤出上下文──缓解措施: خلاصه کردن نوبت های قدیمی تر، بر اساس شباهت بازیافت 相关历史轮次,或使用长文本模型──

## تحویلش بده

保存为 `outputs/skill-chatbot-architect.md`:

```markdown
---
name: chatbot-architect
description: 为给定 use case 设计 chatbot stack。
version: 1.0.0
phase: 5
lesson: 17
tags: [nlp, agents, chatbot]
---

给定一个产品上下文（用户需求、合规约束、可用 tools、数据规模），输出：

1. Architecture。Rule-based、retrieval、neural、LLM agent 或 hybrid（说明哪些路径走哪里）。
2. LLM choice（如适用）。命名 model family（Claude、GPT-4、Llama-3.1、Mixtral）。匹配 tool-use quality 和成本。
3. Grounding strategy。RAG sources、retrieval method（见 lesson 14）、tool contracts。
4. Evaluation plan。Task success rate、tool-call correctness、off-task rate、held-out dialogs 上的 hallucination rate。

对于任何 destructive action（payments、account deletion、data modification），如果没有 structured confirmation flow，拒绝推荐 pure-LLM agent。如果 agent 对任何内容拥有 write access，拒绝跳过 prompt-injection audit。
```

## تمرین

1. **Easy。**استفاده از 10 الگوی برای سفارش دادن بوت قهوه ای 实现 پاسخ مبتنی بر قوانین بالا 测试边界情况: دوگانه سفارشات 修正ات 取消  غیر واضح نیت 
2. **Medium。**构建一个混合FAQ + LLM fallback──为一个SaaS产品 准备50条装装FAQ条目,LLM fallback 使用doc网站 上的检索──在100个真实支持问题 上测量拒绝率和准确性──
3. **Hard。**با استفاده از سه ابزار (تلاش، خواندن، داده های کاربر، ارسال ایمیل) برای تحقق حلقه عامل بالا، استفاده از 50 آزمایش در حال انجام آزمایشات تزریق فوری، گزارش نرخ خارج از کار، نرخ شکست و موفقیت تزریق،

## 关键术语

| Term | What people say | What it actually means |
|------|-----------------|-----------------------|
| Intent | 用户想要什么 | Categorical label（book_flight, reset_password）。路由到 handler。 |
| Slot | 一条信息 | Bot 需要的 parameter（date, destination）。Slot filling 是一系列询问。 |
| RAG | Retrieval 加 generation | Retrieve 相关文档，然后 ground LLM 的 response。 |
| Tool call | Function invocation | LLM 发出带有 name + args 的 structured call。Runtime 执行并返回结果。 |
| Agent loop | Plan、act、verify | 交替运行 LLM calls 和 tool calls 的 controller，直到任务完成。 |
| Prompt injection | 用户攻击 prompt | 试图覆盖 system prompt 的恶意输入。 |

## 延伸阅读

- [Turing (1950). Computing Machinery and Intelligence](https://academic.oup.com/mind/article/LIX/236/433/986238) 让对话成为这个领域的基准论文──
- [Weizenbaum (1966). ELIZA — A Computer Program For the Study of Natural Language Communication](https://web.stanford.edu/class/cs124/p36-weizenabaum.pdf) اصل اصلی قوانین مبتنی بر چت روت 论文。
- [Colby, Weber, Hilf (1971). Artificial Paranoia](https://doi.org/10.1016/0004-3702(71)90002-6)                                                                                                                                                                                                                                                              
- [Thoppilan et al. (2022). LaMDA: Language Models for Dialog Applications](https://arxiv.org/abs/2201.08239) گوگل 较晚期的 عصبی چت روت 论文,正好在LLM代理 接管之前
- [Yao et al. (2022). ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629)  命名代理 چک الگوی 
- [Anthropic's guide on building effective agents](https://www.anthropic.com/research/building-effective-agents) دستورالعمل تولید سال 2024 تا سال 2026 همچنان در عمل است.
- [Greshake et al. (2023). Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection](https://arxiv.org/abs/2302.12173) تزریق سریع 论文。
- [OWASP Top 10 for LLM Applications 2025 — LLM01 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) 让快速注射 成为首要安全关注点排名──
- [AWS — Securing Amazon Bedrock Agents against Indirect Prompt Injections](https://aws.amazon.com/blogs/machine-learning/securing-amazon-bedrock-agents-a-guide-to-safeguarding-against-indirect-prompt-injections/) دفاع های لایه ی آرکیستراسیون عملی، از جمله برنامه ریزی، تایید، اجرا و جریان تأیید کاربر
- [EchoLeak (CVE-2025-32711)](https://www.vectra.ai/topics/prompt-injection) تزریق فوری غیر مستقیم  منجر به تخلیه داده های صفر کلیک CVE٬٬ این توضیح می دهد که چرا داشتن دسترسی به نوشتن توسط عوامل٬ نیاز به دفاع از زمان اجرا٬
