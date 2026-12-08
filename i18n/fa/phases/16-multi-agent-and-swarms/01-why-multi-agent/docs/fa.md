# چرا بايد چند مامور داشته باشيم؟

> یک عامل به دیوار برخورد می کند. روش هوشمندانه این نیست که یک عامل بزرگتر بسازد، بلکه استفاده از عوامل بیشتری دارد.

**Type:** Learn
**Languages:** TypeScript
**Prerequisites:** Phase 14 (Agent Engineering)
**Time:** ~60 分钟

## هدف یادگیری

- 识别 یک عامل سقف ((مقایسه بیش از حد 混合 تخصص  دنباله دار گلو شکنی) ،并解释什么时候分为多代理 才是正确选择
- مقایسه الگوهای آرکیستراسیون (پیپ لاین، فان-آउट، نظارت، سلسله مراتب) ،并为给定任务结构选择合适模式
- طراحی یک سیستم چند عامل با نقش مشخص، مرزها، دولت مشترک و قرارداد ارتباطات
- 分析 پیچیدگی چند عامل (مخفوفی، هزینه، مشکل رفع خطا) و سادگی یک عامل (مختلف)

## 问题

شما در مرحله 14 یک عامل واحد را ایجاد می کنید. آن می تواند کار کند. آن می تواند فایل ها را بخواند. دستورات اجرا می کند. API ها را می تواند تنظیم کند و بر اساس نتایج استدلال می کند. سپس آن را به یک پایگاه کد واقعی هدایت می کنید: 200 فایل.

این عامل 卡住了──不是 چون LLM نقدر باهوش باشد، بلکه به این دلیل که این وظیفه فراتر از یک حلقه عامل 能处理范围── контекст پنجره 被文件内容填满──代理 忘了40 بار ابزار تماس 之前读的内容──它试图同时成为研究员、编码员和评论员,结果三件事都做不好──

اینه که سقف یک عامل... هر وقت که وظیفه ای نیاز به این مطلب داره، تو هم با آن برخورد میکنی:

- **超出一个 window 容量的 context**- 读取 50 文件会轻松超过 200k توکن
- **不同阶段需要不同 expertise**- تحقیق  نیاز به انگیزه با تولید کد متفاوت است
- **可以并行发生的工作**چرا بايد سه تا پرونده رو به ترتيب بخوني و نه هم وقت؟

## 核心概念

### سقف یک عامل

یک عامل واحد، یک حلقه، یک پنجره زمینه، یک پرامپت سیستم است.

```
┌─────────────────────────────────────────┐
│            SINGLE AGENT                 │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │         Context Window            │  │
│  │                                   │  │
│  │  research notes                   │  │
│  │  + code files                     │  │
│  │  + test output                    │  │
│  │  + review feedback                │  │
│  │  + API docs                       │  │
│  │  + ...                            │  │
│  │                                   │  │
│  │  ██████████████████████ FULL ███  │  │
│  └───────────────────────────────────┘  │
│                                         │
│  One system prompt tries to cover       │
│  research + coding + review + testing   │
│                                         │
│  Result: mediocre at everything         │
└─────────────────────────────────────────┘
```

سه تا مسئله وجود داره:

1. **Context saturation**- نتایج ابزار: مسلسل جمع آوری: تا سیمین دور، آژانس: از دست داده شده است 150 هزار توکن محتوا فایل: دستورات صادرات و پیش فرض:

2. **Role confusion**- یک نوشته که شما یک محقق، کدگر، بازرس و آزمایش کننده هستید، یک برنامه سریع برای تولید یک برنامه که فقط نیمی از تحقیقات را انجام می دهد، نیمی از کدگذاری را انجام می دهد و هرگز نمی تواند بازبینی را به پایان برساند.

3. **Sequential bottleneck**- کارگزار پیش خواندن پرونده A,再读文件 B,再读文件 C──三次串行 LLM کال──三次串行工具执行──没有并行性──

### راه حل های چند عامل

拆分工作── به هر عامل یک وظیفه٬ یک پنجره زمینه و همچنین یک پیام سیستم برای اصلاح این وظیفه:

```
┌──────────────────────────────────────────────────────────┐
│                    ORCHESTRATOR                          │
│                                                          │
│  "Build a REST API for user management"                  │
│                                                          │
│         ┌──────────┬──────────┬──────────┐               │
│         │          │          │          │               │
│         ▼          ▼          ▼          ▼               │
│   ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│   │RESEARCHER│ │  CODER   │ │ REVIEWER │ │  TESTER  │  │
│   │          │ │          │ │          │ │          │  │
│   │ Reads    │ │ Writes   │ │ Checks   │ │ Runs     │  │
│   │ docs,    │ │ code     │ │ code     │ │ tests,   │  │
│   │ finds    │ │ based on │ │ quality, │ │ reports  │  │
│   │ patterns │ │ research │ │ finds    │ │ results  │  │
│   │          │ │ + spec   │ │ bugs     │ │          │  │
│   └─────┬────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘  │
│         │           │            │             │         │
│         └───────────┴────────────┴─────────────┘         │
│                          │                               │
│                     Merge results                        │
└──────────────────────────────────────────────────────────┘
```

هر مامور يه چيزي داره
- يه برنامه ي پرفوکسي هستي که يه بازرس کده
-  پنجره ی خود (( نمی شود توسط سایر عوامل 工作污染)
- 清晰的 قرارداد ورودی/خروج ((وصول یادداشت های تحقیق، کد输出)

### این کار رو انجام میدم

**Claude Code subagents**- 当 کلاود کد استفاده `Task`生成一个子干部时,它会创建一个带有目标任务的儿童代理――父母 保持自己的背景 干净――儿童 执行聚焦工作并回归摘要――

**Devin**- 运行规划器代理、编码器代理 和浏览器代理──规划器将工作分为步骤──编码──编写代码──浏览器 研究文档──每个都有独立的背景──

**Multi-agent coding teams (SWE-bench)**- در SWE-بینچ 上表现最好的系统使用研究员 读取代码基础,规划师 设计修复方案,代码实现修复──

**ChatGPT Deep Research**- و چند عامل جستجو را تولید می کند، هر یک از آنها را از زاویه های مختلف جستجو می کند، سپس نتایج را جمع می کند.

### نور

چند عامل نه یک انتخاب دوگانه است.

```
SIMPLE ──────────────────────────────────────────── COMPLEX

 Single        Sub-         Pipeline      Team         Swarm
 Agent         agents

 ┌───┐       ┌───┐        ┌───┐───┐    ┌───┐───┐    ┌─┐┌─┐┌─┐
 │ A │       │ A │        │ A │ B │    │ A │ B │    │ ││ ││ │
 └───┘       └─┬─┘        └───┘─┬─┘    └─┬─┘─┬─┘    └┬┘└┬┘└┬┘
               │                │        │   │       ┌┴──┴──┴┐
             ┌─┴─┐          ┌───┘───┐    │   │       │shared │
             │ a │          │ C │ D │  ┌─┴───┴─┐    │ state │
             └───┘          └───┘───┘  │  msg   │    └───────┘
                                       │  bus   │
 1 loop      Parent +      Stage by    │       │    N peers,
 1 context   child tasks   stage       └───────┘    emergent
                                       Explicit      behavior
                                       roles
```

**Single agent**-یک حلقه،یک سریع...

**Subagents**- والدین برای تمرکز بر زیر وظایف تولید کودکان.

**Pipeline**- عوامل 按顺序运行──Agent A 的输出成为 Agent B 的输入──适合分阶段工作流:研究 -> کد -> بررسی -> آزمون──

**Team**- ماموران از طریق پیام های مشترک و در حال اجرا هستند. هر کدام نقش دارند.

**Swarm**- مقدار مشابه یا نزدیک به همان عوامل مشترک دولت.

### چهار نوع الگوی چند عامل

#### مدل ۱: خط لوله

```
Input ──▶ Agent A ──▶ Agent B ──▶ Agent C ──▶ Output
          (research)  (code)      (review)
```

هر عامل 转换数据并向前传递――容易推理――某一阶段失败会阻塞后阶段――

#### مدل 2: فان Out / فان In

```
                ┌──▶ Agent A ──┐
                │              │
Input ──▶ Split ├──▶ Agent B ──├──▶ Merge ──▶ Output
                │              │
                └──▶ Agent C ──┘
```

به عوامل جمع بندی و سپس به نتایج جمع بندی تقسیم می شود.

#### مدل سوم: کارکن آرکستر

```
                    ┌──────────┐
                    │  Orch.   │
                    └──┬───┬───┘
                  task │   │ task
                 ┌─────┘   └─────┐
                 ▼               ▼
           ┌──────────┐   ┌──────────┐
           │ Worker A │   │ Worker B │
           └──────────┘   └──────────┘
```

یک گروه ساز هوشمند تصمیم می گیرد چه کاری انجام دهد، به کارگران می دهد، و نتایج را به دست می آورد.

#### مدل ۴: جمع همسالان

```
         ┌───┐ ◄──── msg ────▶ ┌───┐
         │ A │                  │ B │
         └─┬─┘                  └─┬─┘
           │                      │
      msg  │    ┌───────────┐     │ msg
           └───▶│  Shared   │◄────┘
                │  State    │
           ┌───▶│  / Queue  │◄────┐
           │    └───────────┘     │
      msg  │                      │ msg
         ┌─┴─┐                  ┌─┴─┐
         │ C │ ◄──── msg ────▶ │ D │
         └───┘                  └───┘
```

没有中心管家──代理 以同行通信方式──决策从交互中涌现──更难调试,但可以扩展到大量的代理──

### 什么时候不要使用多代理

چند عامل می تواند پیچیدگی بیشتری داشته باشد. هر پیام بین عوامل، نقطه شکست بالقوه ای است.

**以下情况应保持 single-agent：**
- 任务能放入一个文本窗口(工作数据低于约100k توکن)
- شما نیازی به استفاده از پیام های سیستم مختلف برای مراحل مختلف ندارید
- 顺序执行已经足够快
- 任务 کافی ساده است، تقسیم کردن هزینه های وارد شده از ارزش بیشتر است

**复杂性成本：**
- هر مرز عامل یک بار معادل است: متن کامل عامل A به پیام عامل B خلاصه می شود
- منطق هماهنگی ((谁做什么什么什么时候做 按什么顺序做) خودش منبع خطا است
- لیتنس افزایش می یابد: این عوامل به معنای حداقل N بار تماس های LLM را در پی می گیرند، اگر آنها نیاز به بازگشت به تماس دارند.
- هزینه: هر نماینده شهر خود مختار مصرف توکن

经验法: اگر یک وظیفه کمتر از 20 بار تماس ابزار، و می تواند به 100k توکن، نگه داشتن یک عامل است.


```figure
swarm-messages
```

## ساختش

### مرحله اول: انتقال یک عامل

در زیر یک عامل واحد برای تلاش برای شامل همه چیز است. این یک پنجره بزرگ سیستم است و همچنین یک پنجره زمینه ای برای تحقیق، کد و بررسی ها:

```typescript
type AgentResult = {
  content: string;
  tokensUsed: number;
  toolCalls: number;
};

async function singleAgentApproach(task: string): Promise<AgentResult> {
  const systemPrompt = `You are a full-stack developer. You must:
1. Research the requirements
2. Write the code
3. Review the code for bugs
4. Write tests
Do ALL of these in a single conversation.`;

  const contextWindow: string[] = [];
  let totalTokens = 0;
  let totalToolCalls = 0;

  const research = await fakeLLMCall(systemPrompt, `Research: ${task}`);
  contextWindow.push(research.output);
  totalTokens += research.tokens;
  totalToolCalls += research.calls;

  const code = await fakeLLMCall(
    systemPrompt,
    `Given this research:\n${contextWindow.join("\n")}\n\nNow write code for: ${task}`
  );
  contextWindow.push(code.output);
  totalTokens += code.tokens;
  totalToolCalls += code.calls;

  const review = await fakeLLMCall(
    systemPrompt,
    `Given all previous context:\n${contextWindow.join("\n")}\n\nReview the code.`
  );
  contextWindow.push(review.output);
  totalTokens += review.tokens;
  totalToolCalls += review.calls;

  return {
    content: contextWindow.join("\n---\n"),
    tokensUsed: totalTokens,
    toolCalls: totalToolCalls,
  };
}
```

این نوع مسائل:
- پنجره زمینه ای خواهد بود با هر مرحله رشد.
- سیستم سریع است عمومی شده.
- هیچ چیز نیست و نمی گذره

### مرحله 2: ماموران تخصصی

حالا اونو از بین ببري. هر مامور فقط يه وظیفه داره:

```typescript
type SpecialistAgent = {
  name: string;
  systemPrompt: string;
  run: (input: string) => Promise<AgentResult>;
};

function createSpecialist(name: string, systemPrompt: string): SpecialistAgent {
  return {
    name,
    systemPrompt,
    run: async (input: string) => {
      const result = await fakeLLMCall(systemPrompt, input);
      return {
        content: result.output,
        tokensUsed: result.tokens,
        toolCalls: result.calls,
      };
    },
  };
}

const researcher = createSpecialist(
  "researcher",
  "You are a technical researcher. Read documentation, find patterns, and summarize findings. Output only the facts needed for implementation."
);

const coder = createSpecialist(
  "coder",
  "You are a senior TypeScript developer. Given requirements and research notes, write clean, tested code. Nothing else."
);

const reviewer = createSpecialist(
  "reviewer",
  "You are a code reviewer. Find bugs, security issues, and logic errors. Be specific. Cite line numbers."
);
```

هر متخصص یک پیام متمرکز دارد. هر یک از آنها به پنجره های زمینه ای پاک می رسد که فقط شامل ورودی های مورد نیاز آن است.

### 步骤 3: 通过 پیام ها 协调

با پیام واضح عبور کنید متخصصین را وصل کنید:

```typescript
type AgentMessage = {
  from: string;
  to: string;
  content: string;
  timestamp: number;
};

async function multiAgentApproach(task: string): Promise<AgentResult> {
  const messages: AgentMessage[] = [];
  let totalTokens = 0;
  let totalToolCalls = 0;

  const researchResult = await researcher.run(task);
  messages.push({
    from: "researcher",
    to: "coder",
    content: researchResult.content,
    timestamp: Date.now(),
  });
  totalTokens += researchResult.tokensUsed;
  totalToolCalls += researchResult.toolCalls;

  const coderInput = messages
    .filter((m) => m.to === "coder")
    .map((m) => `[From ${m.from}]: ${m.content}`)
    .join("\n");

  const codeResult = await coder.run(coderInput);
  messages.push({
    from: "coder",
    to: "reviewer",
    content: codeResult.content,
    timestamp: Date.now(),
  });
  totalTokens += codeResult.tokensUsed;
  totalToolCalls += codeResult.toolCalls;

  const reviewerInput = messages
    .filter((m) => m.to === "reviewer")
    .map((m) => `[From ${m.from}]: ${m.content}`)
    .join("\n");

  const reviewResult = await reviewer.run(reviewerInput);
  messages.push({
    from: "reviewer",
    to: "orchestrator",
    content: reviewResult.content,
    timestamp: Date.now(),
  });
  totalTokens += reviewResult.tokensUsed;
  totalToolCalls += reviewResult.toolCalls;

  return {
    content: messages.map((m) => `[${m.from} -> ${m.to}]: ${m.content}`).join("\n\n"),
    tokensUsed: totalTokens,
    toolCalls: totalToolCalls,
  };
}
```

هر مامور فقط به پیام های خودش میرسد٬ بدون آلودگی زمینه٬ محقق٬ مطالعه اسناد٬ 50 هزار توکن تولید شده٬ هرگز وارد زمینه ی بازرس نمی شود٬

### مرحله 4: نسبت

```typescript
async function compare() {
  const task = "Build a rate limiter middleware for an Express.js API";

  console.log("=== Single Agent ===");
  const single = await singleAgentApproach(task);
  console.log(`Tokens: ${single.tokensUsed}`);
  console.log(`Tool calls: ${single.toolCalls}`);

  console.log("\n=== Multi-Agent ===");
  const multi = await multiAgentApproach(task);
  console.log(`Tokens: ${multi.tokensUsed}`);
  console.log(`Tool calls: ${multi.toolCalls}`);
}
```

چند عامل  نسخه استفاده بیشتر از توکن های کلی ((۳ عامل، سه بار تماس LLM مستقل) ، اما هر عامل زمینه ی آنها را حفظ干净.

## استفاده کن

در این دوره یک پرامپت قابل تکرار برای تصمیم گیری در مورد استفاده از چند عامل ایجاد شده است.`outputs/prompt-multi-agent-decision.md`

## تمرین

1. 添加第四个专家: یک "测试"代理، از کدگر 接收代码,并 از بازبینیگر 接收评论反,然后编写测试
2. 修改管道,让评论家可以把反 发送回编码器,形成修改循环(最多 2 轮)
3. به دنباله ی لوله ی ترتیب تبدیل به فان-آउट: یک محقق و یک "تحلیلی کننده الزامات" و سپس در انتقال به کدگر  قبل از همگامش با تولید آنها

## 关键术语

| Term | 人们通常怎么说 | 它实际是什么意思 |
|------|----------------|----------------------|
| Swarm | “一群 AI agents 的 hive mind” | 一组共享 state、没有固定 leader 的 peer agents。行为从局部交互中涌现。 |
| Orchestrator | “boss agent” | 一个 tools 包含生成和管理其他 agents 的 agent。它负责规划和委派，但可能不执行实际工作。 |
| Coordinator | “traffic cop” | 一个 non-agent component（通常只是代码，而不是 LLM），根据规则在 agents 之间路由 messages。 |
| Consensus | “agents 达成一致” | 一种 protocol，要求多个 agents 在继续之前达成一致。用于需要解决冲突输出的情况。 |
| Emergent behavior | “agents 自己弄明白了” | 由 agent interactions 产生、但没有被显式编程的 system-level patterns。可能有用，也可能有害。 |
| Fan-out / fan-in | “agents 的 map-reduce” | 将一个任务拆分给并行 agents（fan-out），然后合并它们的结果（fan-in）。 |
| Message passing | “agents 彼此交谈” | agents 之间的通信机制：从一个 agent 发送到另一个 agent 的 structured data，用来替代 shared context windows。 |

## 延伸阅读

- [The Landscape of Emerging AI Agent Architectures](https://arxiv.org/abs/2409.02977)- الگوهای چند عامل 综述
- [AutoGen: Enabling Next-Gen LLM Applications](https://arxiv.org/abs/2308.08155)- چارچوب مکالمه چند آژانس مایکروسافت
- [Claude Code subagents documentation](https://docs.anthropic.com/en/docs/claude-code)- کلوید کد  چگونه از کار استفاده کنیم
- [CrewAI documentation](https://docs.crewai.com/)- چارچوب چند عامل مبتنی بر نقش
