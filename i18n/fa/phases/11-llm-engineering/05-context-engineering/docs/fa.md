# مهندسی زمینه: پنجره 、 بودجه ٬ حافظه و بازیافت

> مهندسی سریع یک مجموعه است. مهندسی زمینه ای 才是全局.

**类型：**ساخت
**语言：**پیتون
**前置要求：**مرحله 10 ((مدرسه های تحصیلی از ابتدا)
**时间：**حدود 90 دقیقه
**相关：**مرحله 11 · 15(Caching سریع)  طرح دوستانه به کش است 延伸──

## هدف یادگیری

- 计算所有 زمینه پنجره 组件的 token 预算(سیستم فوری٬ ابزار٬ تاریخچه٬ دستاویزات باز یافت٬ صفحه اصلی نسل)
- 实现 kontekst window 管理策略:截断、摘要، و همچنین پنجره شیفت برای استفاده از تاریخچه مکالمات
- برای ترتیب و مرتب کردن اولویت بندی اجزای زمینه، توجه مدل را به بیشترین تمرکز بر اطلاعات مرتبط متمرکز کنید
-  ساخت یک جمع کننده زمینه، بر اساس سوال  نوع و قابل استفاده پنجره فضا حرکت توزیع توکن

## 问题

کلاود اوپوس 4.7 دارای 200K توکن  پنجره (بیتا در میان برای 1M) ・GPT-5 دارای 400K ・جیمینی 3 پرو دارای 2M ・لاما 4 ادعا می کند 10M ✿ این اعداد به نظر می رسد بسیار بزرگ است، تا زمانی که شما واقعا آنها را پر کنید。

下面是一个编码助手的真实拆分──系统提示:500 توکن──50 个工具 工具的定义:8,000 توکن──检索文件:4,000 توکن──对话历史(10轮):6,000 توکن──当前用户查询:200 توکن──生成预算(最大输出):4,000 توکن──总计:22,700 توکن──这只占据128K 窗口的18%──

اما توجه به طول زمینه نمی شود 线性扩展―― دارای 128K توکن زمینه مدل باید پرداخت دوم توجه 成本( وانیل ترانسفورماتور ها در میان است$O(n^2)$در سال 2023 ، اگرچه اکثر مدل های تولید با استفاده از عملکرد بالا توجه 变体) ، اما مهمتر از همه ، نرخ بازیافت 准确会下降―― نیاز در یک آزمایش Haystack نشان می دهد که مدل بسیار دشوار است که در یک زمینه طولانی قرار گیرد.

آموزش عملی این است: قابل استفاده 200K Token 并不意味着使用 200K Token 就有效。精心选的 10K Token 往往胜过直接倾倒的 100K Token 背景背景──文本工程 是在文本窗口内最大化信号-噪声比的学科──

هر توکن که وارد پنجره می کنید، توکن دیگری را بیرون می کشاند که می توانست اطلاعات مرتبط تری را در خود داشته باشد. هر توکن غیر مرتبط با تعریف ابزار است. هر دوره مکالمه ای که به آن ها پاسخ داده نمی شود، هر قسمت از متن بازیافت شده است.

## 概念

### پنجره زمینه ی منابع کم

پنجره ی زمینه را به عنوان رام به جای دیسک قرار دهید.

```mermaid
graph TD
    subgraph Window["Context Window (128K tokens)"]
        direction TB
        S["System Prompt\n~500 tokens"] --> T["Tool Definitions\n~2K-8K tokens"]
        T --> R["Retrieved Context\n~2K-10K tokens"]
        R --> H["Conversation History\n~2K-20K tokens"]
        H --> F["Few-shot Examples\n~1K-3K tokens"]
        F --> Q["User Query\n~100-500 tokens"]
        Q --> G["Generation Budget\n~2K-8K tokens"]
    end

    style S fill:#1a1a2e,stroke:#e94560,color:#fff
    style T fill:#1a1a2e,stroke:#0f3460,color:#fff
    style R fill:#1a1a2e,stroke:#ffa500,color:#fff
    style H fill:#1a1a2e,stroke:#51cf66,color:#fff
    style F fill:#1a1a2e,stroke:#9b59b6,color:#fff
    style Q fill:#1a1a2e,stroke:#e94560,color:#fff
    style G fill:#1a1a2e,stroke:#0f3460,color:#fff
```

هر جزء در رقابت فضایی است. اضافه کردن بیشتر تعریف ابزار معنی فضا تاریخ مکالمه تغییر کمی. اضافه کردن بیشتر بازیافت شده زمینه معنی چند عکس نمونه فضا تغییر کمی.

### گمشده در وسط

این مهمترین تجربه در مهندسی زمینه است. مدل بهتر به اطلاعات آغاز و پایان زمینه توجه می کند. اطلاعات میانگین به توجه کمتری می رسند و به راحتی نادیده گرفته می شوند.

لیو و همکارانش در سال 2023 آزمایش سیستماتی انجام دادند. آنها یک سند مرتبط را در مکان های مختلف بین 20 سند مرتبط قرار دادند و پاسخ درست را اندازه گرفتند. وقتی سند مرتبط در موقعیت اول یا آخر قرار گرفت، میزان درست 85 تا 90 درصد بود.

این به طور مستقیم بر طراحی طراحی تاثیر می گذارد:

- مهمترين اطلاعات رو به جلو قرار بده
-  把当前查询 和最相关的文本 放在最后 (پیش بینی های اخیر 有帮助)
- قرار دادن زمینه در میان به عنوان منطقه کمترین اولویت
- اگه بايد اطلاعات رو وسط قرار بدي، در آخر دوباره کلیک کن

```mermaid
graph LR
    subgraph Attention["Attention Distribution Across Context"]
        direction LR
        P1["Position 0-20%\nHIGH attention\n(system prompt)"]
        P2["Position 20-40%\nMODERATE"]
        P3["Position 40-70%\nLOW attention\n(lost in middle)"]
        P4["Position 70-90%\nMODERATE"]
        P5["Position 90-100%\nHIGH attention\n(current query)"]
    end

    style P1 fill:#51cf66,color:#000
    style P2 fill:#ffa500,color:#000
    style P3 fill:#ff6b6b,color:#fff
    style P4 fill:#ffa500,color:#000
    style P5 fill:#51cf66,color:#000
```

### متن 组件

**System prompt**: تنظیم شخص٬ بند و قوانین رفتار٬ آن را در پیش روی قرار داده و در دور های زیادی باقی می ماند٬ کلاود کد سیستم فوری شامل تعاریف ابزار و دستورالعمل های رفتار، حدود استفاده از 6000 توکن٬ نگه دارید٬٬ هر کلمه در سیستم فوری در هر بار API 调用  تکرار می شود٬

**Tool definitions**: هر ابزار 50-200 توکن اضافه می کند (نام، توصیف، طرح پارامتر) ◦ 50 ابزار، هر 150 توکن، قبل از هر مکالمه ای که اتفاق می افتد، 7500 توکن است.

**Retrieved context**: از پایگاه داده ویکتورها آمده است. اسناد نتایج جستجو، محتوای فایلها.

**Conversation history**: هر条 قبلی پیام کاربر و پاسخ دستیار. آن با طول مکالمه می شود.

**Few-shot examples**: نمایش ورودی/خروجی اعمال انتظارات برای مثال های دو تا سه انتخاب دقیق، معمولاً از دستورالعمل های هزاران توکن بالاتر می تواند کیفیت خروجی را افزایش دهد. اما آنها فضای بیشتری را اشغال می کنند.

**Generation budget**: برای پاسخ مدل 预留的 Token。 اگر پنجره را پر کنید، مدل就没有空间回答。 حداقل برای نسل 预留 2,000-4,000 Token。

### 策略 فشرده سازی متن

**History summarization**:不再逐字保留所有 قبلی دور,而是定期总结对话──使用100 Token表达 ما X را مورد بحث قرار دادیم, تصمیم گرفتیم Y, و کاربر می خواهد Z,可以替代占用2000 Token的10轮对话──当历史超过值(例如5000 Token)时运行概括──

**Relevance filtering**: بر اساس سوال فعلی  به هر سند بازیافت شده 打分,并丢弃低于值的文档── اگر 10 تا قطعه بازیافت کرده اید، اما فقط 3 تا مرتبط، 7 تا مرتبط با ارتفاع را ترک کنید.

**Tool pruning**:分类用户的查询意图,只包含与该意图相关的工具――代码问题不需要日历工具――排期问题不需要文件系统工具――这可以把工具定义从8,000代币 降至1,000代币――

**Recursive summarization**برای تمام اسناد طولانی، از هر بخش به هر بخش، از هر بخش به هر بخش، از هر بخش به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به هر بخش، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان یک، به عنوان، به عنوان یک، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به عنوان، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به، به

### سیستم های حافظه

مهندسی زمینه 跨越三个时间尺度――

**Short-term memory**:当前对话──直接存储在文本窗口中──随着每轮对话增长──通过总结和缩写 管理──

**Long-term memory**:跨 مکالمات 持久存在的事实和偏好。 کاربر ترجیح می دهد تایپ اسکریپت.  پروژه از PostgreSQL استفاده می کند. 存储在数据库中,并在 جلسه شروع 时恢复。کلود کد 放在CLAUDE.md 文件中。ChatGPT 把它存储在内存功能中。

**Episodic memory**:可能相关的特定过去交互── روز سه شنبه گذشته، ما یک مشکل مشابه را در ماژول auth. 作为 ایمبدنگ 存储,并在当前对话匹配某个过去节目 时恢复──

```mermaid
graph TD
    subgraph Memory["Memory Architecture"]
        direction TB
        STM["Short-term Memory\n(current conversation)\nDirect in context window"]
        LTM["Long-term Memory\n(facts, preferences)\nDB -> retrieved on session start"]
        EM["Episodic Memory\n(past interactions)\nEmbeddings -> retrieved on similarity"]
    end

    Q["Current Query"] --> STM
    Q --> LTM
    Q --> EM

    STM --> CW["Context Window"]
    LTM --> CW
    EM --> CW

    style STM fill:#1a1a2e,stroke:#51cf66,color:#fff
    style LTM fill:#1a1a2e,stroke:#0f3460,color:#fff
    style EM fill:#1a1a2e,stroke:#e94560,color:#fff
    style CW fill:#1a1a2e,stroke:#ffa500,color:#fff
```

### جمع آوری کنستکس پویا

关键洞察: مختلف جستجو 需要不同的背景──静态系统提示 + 静态工具 + 静态历史 很浪费──最好的系统会为每个查询 动态组装背景──

1. 分类 قصد سوال
2. 选择相关工具(不是全部工具)
3. بازیافت اسناد مرتبط ((نه مجموعه ثابت)
4. 包含相关历史转(不是全部历史)
5. 添加与任务类型 匹配的少数镜头例
6. 按重要性排序所有内容:关键的放最前,重要的放最后,可选的放中间

این دقیقاً یک برنامه ی هوش مصنوعی خوب و یک برنامه ی هوش مصنوعی برتر است. مدل ها یکسان هستند.


```figure
lost-in-the-middle
```

## ساختش

### 步骤1:کنتر تکن

شما نمی توانید برای چیزهای نامتناسبی بودجه کنید. ساخت یک عدد ساده از توکن ها را استفاده کنید.

```python
import json
import numpy as np
from collections import OrderedDict

def count_tokens(text):
    if not text:
        return 0
    return int(len(text.split()) * 1.3)

def count_tokens_json(obj):
    return count_tokens(json.dumps(obj))
```

### 步骤 2:مدیر بودجه

核心抽象──预算 مدیر 会跟踪 هر اجزای استفاده شده تعداد توکن ها،并强制执行限制──

```python
class ContextBudget:
    def __init__(self, max_tokens=128000, generation_reserve=4000):
        self.max_tokens = max_tokens
        self.generation_reserve = generation_reserve
        self.available = max_tokens - generation_reserve
        self.allocations = OrderedDict()

    def allocate(self, component, content, max_tokens=None):
        tokens = count_tokens(content)
        if max_tokens and tokens > max_tokens:
            words = content.split()
            target_words = int(max_tokens / 1.3)
            content = " ".join(words[:target_words])
            tokens = count_tokens(content)

        used = sum(self.allocations.values())
        if used + tokens > self.available:
            allowed = self.available - used
            if allowed <= 0:
                return None, 0
            words = content.split()
            target_words = int(allowed / 1.3)
            content = " ".join(words[:target_words])
            tokens = count_tokens(content)

        self.allocations[component] = tokens
        return content, tokens

    def remaining(self):
        used = sum(self.allocations.values())
        return self.available - used

    def utilization(self):
        used = sum(self.allocations.values())
        return used / self.max_tokens

    def report(self):
        total_used = sum(self.allocations.values())
        lines = []
        lines.append(f"Context Budget Report ({self.max_tokens:,} token window)")
        lines.append("-" * 50)
        for component, tokens in self.allocations.items():
            pct = tokens / self.max_tokens * 100
            bar = "#" * int(pct / 2)
            lines.append(f"  {component:<25} {tokens:>6} tokens ({pct:>5.1f}%) {bar}")
        lines.append("-" * 50)
        lines.append(f"  {'Used':<25} {total_used:>6} tokens ({total_used/self.max_tokens*100:.1f}%)")
        lines.append(f"  {'Generation reserve':<25} {self.generation_reserve:>6} tokens")
        lines.append(f"  {'Remaining':<25} {self.remaining():>6} tokens")
        return "\n".join(lines)
```

### 步骤 3:در میانگین بازنویسی

实现重排策略: مهمترین موارد  در اولین و آخرین، مهم ترین موارد در میان قرار داده شده است.

```python
def reorder_lost_in_middle(items, scores):
    paired = sorted(zip(scores, items), reverse=True)
    sorted_items = [item for _, item in paired]

    if len(sorted_items) <= 2:
        return sorted_items

    first_half = sorted_items[::2]
    second_half = sorted_items[1::2]
    second_half.reverse()

    return first_half + second_half

def score_relevance(query, documents):
    query_words = set(query.lower().split())
    scores = []
    for doc in documents:
        doc_words = set(doc.lower().split())
        if not query_words:
            scores.append(0.0)
            continue
        overlap = len(query_words & doc_words) / len(query_words)
        scores.append(round(overlap, 3))
    return scores
```

### 步骤 4:پیچش تاریخچه کمپرسور

总结旧的对话转,以回收

```python
class ConversationManager:
    def __init__(self, max_history_tokens=5000):
        self.turns = []
        self.summaries = []
        self.max_history_tokens = max_history_tokens

    def add_turn(self, role, content):
        self.turns.append({"role": role, "content": content})
        self._compress_if_needed()

    def _compress_if_needed(self):
        total = sum(count_tokens(t["content"]) for t in self.turns)
        if total <= self.max_history_tokens:
            return

        while total > self.max_history_tokens and len(self.turns) > 4:
            old_turns = self.turns[:2]
            summary = self._summarize_turns(old_turns)
            self.summaries.append(summary)
            self.turns = self.turns[2:]
            total = sum(count_tokens(t["content"]) for t in self.turns)

    def _summarize_turns(self, turns):
        parts = []
        for t in turns:
            content = t["content"]
            if len(content) > 100:
                content = content[:100] + "..."
            parts.append(f"{t['role']}: {content}")
        return "Previous: " + " | ".join(parts)

    def get_context(self):
        parts = []
        if self.summaries:
            parts.append("[Conversation Summary]")
            for s in self.summaries:
                parts.append(s)
        parts.append("[Recent Conversation]")
        for t in self.turns:
            parts.append(f"{t['role']}: {t['content']}")
        return "\n".join(parts)

    def token_count(self):
        return count_tokens(self.get_context())
```

### 步骤 5: انتخاب کننده ابزار دینامیک

فقط شامل با سوال فعلی  مرتبط با ابزارها ٬ اولین نوع قصد، دوباره

```python
TOOL_REGISTRY = {
    "read_file": {
        "description": "Read contents of a file",
        "tokens": 120,
        "categories": ["code", "files"],
    },
    "write_file": {
        "description": "Write content to a file",
        "tokens": 150,
        "categories": ["code", "files"],
    },
    "search_code": {
        "description": "Search for patterns in codebase",
        "tokens": 130,
        "categories": ["code"],
    },
    "run_command": {
        "description": "Execute a shell command",
        "tokens": 140,
        "categories": ["code", "system"],
    },
    "create_calendar_event": {
        "description": "Create a new calendar event",
        "tokens": 180,
        "categories": ["calendar"],
    },
    "list_emails": {
        "description": "List recent emails",
        "tokens": 160,
        "categories": ["email"],
    },
    "send_email": {
        "description": "Send an email message",
        "tokens": 200,
        "categories": ["email"],
    },
    "web_search": {
        "description": "Search the web for information",
        "tokens": 140,
        "categories": ["research"],
    },
    "query_database": {
        "description": "Run a SQL query on the database",
        "tokens": 170,
        "categories": ["code", "data"],
    },
    "generate_chart": {
        "description": "Generate a chart from data",
        "tokens": 190,
        "categories": ["data", "visualization"],
    },
}

def classify_intent(query):
    query_lower = query.lower()

    intent_keywords = {
        "code": ["code", "function", "bug", "error", "file", "implement", "refactor", "debug", "test"],
        "calendar": ["meeting", "schedule", "calendar", "appointment", "event"],
        "email": ["email", "mail", "send", "inbox", "message"],
        "research": ["search", "find", "what is", "how does", "explain", "look up"],
        "data": ["data", "query", "database", "chart", "graph", "analytics", "sql"],
    }

    scores = {}
    for intent, keywords in intent_keywords.items():
        score = sum(1 for kw in keywords if kw in query_lower)
        if score > 0:
            scores[intent] = score

    if not scores:
        return ["code"]

    max_score = max(scores.values())
    return [intent for intent, score in scores.items() if score >= max_score * 0.5]

def select_tools(query, token_budget=2000):
    intents = classify_intent(query)
    relevant = {}
    total_tokens = 0

    for name, tool in TOOL_REGISTRY.items():
        if any(cat in intents for cat in tool["categories"]):
            if total_tokens + tool["tokens"] <= token_budget:
                relevant[name] = tool
                total_tokens += tool["tokens"]

    return relevant, total_tokens
```

### 步骤 6: کامل خط لوله کنستکت

همه بخش ها را به هم متصل کنید.

```python
class ContextEngine:
    def __init__(self, max_tokens=128000, generation_reserve=4000):
        self.budget = ContextBudget(max_tokens, generation_reserve)
        self.conversation = ConversationManager(max_history_tokens=5000)
        self.system_prompt = (
            "You are a helpful AI assistant. You have access to tools for "
            "code editing, file management, web search, and data analysis. "
            "Use the appropriate tools for each task. Be concise and accurate."
        )
        self.knowledge_base = [
            "Python 3.12 introduced type parameter syntax for generic classes using bracket notation.",
            "The project uses PostgreSQL 16 with pgvector for embedding storage.",
            "Authentication is handled by Supabase Auth with JWT tokens.",
            "The frontend is built with Next.js 15 using the App Router.",
            "API rate limits are set to 100 requests per minute per user.",
            "The deployment pipeline uses GitHub Actions with Docker multi-stage builds.",
            "Test coverage must be above 80% for all new modules.",
            "The codebase follows the repository pattern for data access.",
        ]

    def assemble(self, query):
        self.budget = ContextBudget(self.budget.max_tokens, self.budget.generation_reserve)

        system_content, _ = self.budget.allocate("system_prompt", self.system_prompt, max_tokens=1000)

        tools, tool_tokens = select_tools(query, token_budget=2000)
        tool_text = json.dumps(list(tools.keys()))
        tool_content, _ = self.budget.allocate("tools", tool_text, max_tokens=2000)

        relevance = score_relevance(query, self.knowledge_base)
        threshold = 0.1
        relevant_docs = [
            doc for doc, score in zip(self.knowledge_base, relevance)
            if score >= threshold
        ]

        if relevant_docs:
            doc_scores = [s for s in relevance if s >= threshold]
            reordered = reorder_lost_in_middle(relevant_docs, doc_scores)
            doc_text = "\n".join(reordered)
            doc_content, _ = self.budget.allocate("retrieved_context", doc_text, max_tokens=3000)

        history_text = self.conversation.get_context()
        if history_text.strip():
            history_content, _ = self.budget.allocate("conversation_history", history_text, max_tokens=5000)

        query_content, _ = self.budget.allocate("user_query", query, max_tokens=500)

        return self.budget

    def chat(self, query):
        self.conversation.add_turn("user", query)
        budget = self.assemble(query)
        response = f"[Response to: {query[:50]}...]"
        self.conversation.add_turn("assistant", response)
        return budget


def run_demo():
    print("=" * 60)
    print("  Context Engineering Pipeline Demo")
    print("=" * 60)

    engine = ContextEngine(max_tokens=128000, generation_reserve=4000)

    print("\n--- Query 1: Code task ---")
    budget = engine.chat("Fix the bug in the authentication module where JWT tokens expire too early")
    print(budget.report())

    print("\n--- Query 2: Research task ---")
    budget = engine.chat("What is the best approach for implementing vector search in PostgreSQL?")
    print(budget.report())

    print("\n--- Query 3: After conversation history builds up ---")
    for i in range(8):
        engine.conversation.add_turn("user", f"Follow-up question number {i+1} about the implementation details of the system")
        engine.conversation.add_turn("assistant", f"Here is the response to follow-up {i+1} with technical details about the architecture")

    budget = engine.chat("Now implement the changes we discussed")
    print(budget.report())

    print("\n--- Tool Selection Examples ---")
    test_queries = [
        "Fix the bug in auth.py",
        "Schedule a meeting with the team for Tuesday",
        "Show me the database query performance stats",
        "Search for best practices on error handling",
    ]

    for q in test_queries:
        tools, tokens = select_tools(q)
        intents = classify_intent(q)
        print(f"\n  Query: {q}")
        print(f"  Intents: {intents}")
        print(f"  Tools: {list(tools.keys())} ({tokens} tokens)")

    print("\n--- Lost-in-the-Middle Reordering ---")
    docs = ["Doc A (most relevant)", "Doc B (somewhat relevant)", "Doc C (least relevant)",
            "Doc D (relevant)", "Doc E (moderately relevant)"]
    scores = [0.95, 0.60, 0.20, 0.80, 0.50]
    reordered = reorder_lost_in_middle(docs, scores)
    print(f"  Original order: {docs}")
    print(f"  Scores:         {scores}")
    print(f"  Reordered:      {reordered}")
    print(f"  (Most relevant at start and end, least relevant in middle)")
```

## استفاده کن

### Claude Code  Context 策略

کلوید کد استفاده از روش های مدیریت زمینه استفاده می شود. سیستم پرامپت شامل قوانین رفتار و تعاریف ابزار است.

关键工程决策是:کلود کد نمی خواهد کل کد شما را در زمینه 倾倒在文本中.

### بارگذاری کنست های پویا Cursor

Cursor تمام پایگاه کد شما را به عنوان یک هدیه به سمت همبند قرار می دهد. وقتی شما یک سوال را وارد می کنید، از Vector Similarity Retrieval استفاده می کند.

模式就是这样: همه چیز را در بر می گیرد, بر اساس نیاز بازیافت, فقط حاوی محتوای مهم است.

### حافظه ChatGPT

ChatGPT می تواند ترجیحات و واقعیت های کاربر را برای حافظه طولانی مدت ذخیره کند. در هر شروع مکالمه، خاطرات مربوط به آن بازیافت می شود و در پیامک سیستم قرار می گیرد. کاربر ترجیح می دهد Python فقط 5 توکن را صرف کند، اما می تواند در چندین بار مکالمه ها دستورالعمل های تکرار صدها توکن را حفظ کند.

### RAG  به عنوان مهندسی زمینه

RAG یک مهندسی زمینه ای شکل گیری شده است. آن را نمی توان به دانش در قالب و یا سیستم فوری به عنوان یک زمینه ای ثابت (static context) ، بلکه در زمان جستجو بازیافت اسناد مرتبط، آنها را به پنجره زمینه ای تزریق کرد. کل لوله RAG، از جمله شکستن، ادغام، بازیافت، رتبه بندی مجدد، برای حل یک مشکل است: اطلاعات صحیح را به پنجره زمینه ای قرار دهید.

## تحویلش بده

本课会产出 `outputs/prompt-context-optimizer.md`, این یک پرامپت قابل استفاده است که برای بررسی مجموعه زمینه استفاده می شود 策略并推优化──把你的系统 پرامپت、工具数、平均历史长度和检索策略 输入给它,它会识别代币 浪费并提出改进建议──

دوباره مياد بيرون`outputs/skill-context-engineering.md`, این یک چارچوب تصمیم گیری است که بر اساس نوع کار٬ اندازه پنجره های زمینه و بودجه تاخیر٬ طراحی خط لوله های جمع آوری زمینه استفاده می شود٬

## تمرین

1. 给 ContextBudget class 添加一个标识式废弃物检测器──它应标记使用超过30% 预算组件,并针对每个组件类型建议具体压缩策略(概括历史、剪辑工具、重新排名文件)

2. برای زمینه بازیافت شده 实现 تخفیف معنوی。 اگر شباهت دو سند بازیافت شده بیش از ۸۰٪ باشد ((به گفته تعادل کلمات یا شباهت کوسین در ادغامات آن) ، فقط تعداد بالاتر را حفظ کنید٬٬ اندازه گیری کنید که می تواند چقدر Token  بودجه را بازیافت کند٬٬

3. 构建一个语境重播工具──给定对话转录,通过 ContextEngine 重放,并可视化预算配置 如何逐轮变化──绘制每个组件随着时间变化的Token usage──识别语境 开始被压缩的那一轮──

4. 实现 یک انتخاب ابزار مبتنی بر اولویت¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

5. 构建 یک کمپرسور زمینه چند استراتژی――实现三种压缩策略(ترونکنگ、 خلاصه سازی、 استخراج جملات کلیدی) ، و بر روی 20 个文档集合 بنچ مارک 它们──衡量压缩比例与信息保留 之间的权衡(压缩版是否仍然包含查询的答案?)。

## 关键术语

| Term | 人们通常怎么说 | 它实际意味着什么 |
|------|----------------|----------------------|
| Context window | “模型能读多少内容” | 模型在单次 forward pass 中处理的最大 Token 数（input + output）——GPT-5 为 400K，Claude Opus 4.7 为 200K（1M beta），Gemini 3 Pro 为 2M |
| Context engineering | “高级 prompt engineering” | 决定什么进入 context window、按什么顺序、以什么优先级进入的学科——涵盖 Retrieval、compression、tool selection 和 memory management |
| Lost-in-the-middle | “模型会忘记中间的东西” | 经验发现：LLMs 更关注 context 的开头和结尾，放在中间的信息会出现 10-20% 的准确率下降 |
| Token budget | “你还剩多少 Token” | 对 context window 容量在各组件之间的显式分配（system prompt、tools、history、retrieval、generation），并带有按组件设置的限制 |
| Dynamic context | “临时加载东西” | 根据 intent classification、relevant tool selection 和 retrieval results，为每个 query 以不同方式组装 context window |
| History summarization | “压缩对话” | 用简洁摘要替换逐字记录的旧 conversation turns，在保留关键信息的同时降低 Token 成本 |
| Tool pruning | “只包含相关 tools” | 分类 query intent，并只包含匹配的 tool definitions，将 tool Token 成本降低 60-80% |
| Long-term memory | “跨 sessions 记住内容” | 存储在数据库中并在 session start 时 retrieved 的事实和偏好——CLAUDE.md、ChatGPT Memory 及类似系统 |
| Episodic memory | “记住特定过去事件” | 作为 Embeddings 存储的过去交互，并在当前 query 与过去 conversation 相似时 retrieved |
| Generation budget | “给答案留空间” | 为模型输出预留的 Token——如果 context 完全填满窗口，模型就没有空间响应 |

## 延伸阅读

- [Liu et al., 2023 -- "Lost in the Middle: How Language Models Use Long Contexts"](https://arxiv.org/abs/2307.03172)  در مورد موقعیت وابسته توجه مطالعه قدرت، نشان می دهد که مدل دشوار است برای پردازش طولانی زمینه می باشد
- [Anthropic's Contextual Retrieval blog post](https://www.anthropic.com/news/contextual-retrieval) انسان شناسی  چگونه با بازیافت بخش های آگاه از زمینه کار کنیم، شکست بازیافت خواهد شد  کاهش 49%
- [Simon Willison's "Context Engineering"](https://simonwillison.net/2025/Jun/27/context-engineering/)                                                                                                                                                                                                                                                              
- [LangChain documentation on RAG](https://python.langchain.com/docs/tutorials/rag/) به عنوان یک مدل مهندسی زمینه ای را به عنوان یک مدل مهندسی زمینه ای به کار می برند
- [Greg Kamradt's Needle in a Haystack test](https://github.com/gkamradt/LLMTest_NeedleInAHaystack) 揭示 تمام مدل های اصلی در زمینه شکست های بازیافت وابسته به موقعیت
- [Pope et al., "Efficiently Scaling Transformer Inference" (2022)](https://arxiv.org/abs/2211.05102) چرا طول زمینه 会驱动 حافظه و تاخیر، و همچنین KV کش٬ MQA٬ GQA 如何改变预算计算──
- [Agrawal et al., "SARATHI: Efficient LLM Inference by Piggybacking Decodes with Chunked Prefills" (2023)](https://arxiv.org/abs/2308.16369) دو مرحله از نتیجه گیری، باعث می شود که پیام های بالا در TTFT بالا گران باشد، در TPOT بالا ارزان باشد؛ این یک معامله با زمینه است.
- [Ainslie et al., "GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints" (EMNLP 2023)](https://arxiv.org/abs/2305.13245) گروه بندی-پرسش توجه 论文, در صورت عدم از دست دادن کیفیت, خواهد شد تولید کدگذاری در میان KV حافظه  کاهش 8×。
