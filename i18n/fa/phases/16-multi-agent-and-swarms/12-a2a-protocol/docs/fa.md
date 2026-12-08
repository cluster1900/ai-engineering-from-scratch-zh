# A2A  智能体间通信协议(پروتوکول عامل به عامل)

> گوگل در آوریل ۲۰۲۵ A2A را منتشر کرد؛ تا آوریل ۲۰۲۶، مقررات رسمی به ۱.۰.۱ رسیده است، و از جمله AWS، Microsoft، Salesforce و غیره از ۱۵۰+ سازمان حمایت می شود. A2A یک پروتکل متقابل متقابل برای MCP است:MCP تمرکز بر روی عوامل (Agent  Tools) ، و A2A تمرکز بر روی نقاط در مقابل عوامل (Agent  Agent) است. این کارتی را برای کشف و حمل وظایف و چرخه زندگی غیر شفاف و همچنین مکانیسم های تأیید مجدد در سیستم های درجه ای تعریف می کند.

**Type:** Learn + Build
**Languages:** Python (stdlib, `http.server`, `json`), TypeScript
**Prerequisites:** Phase 16 · 04（原语模型）
**Time:** ~75 分钟

## 问题背景

وقتی نماینده شما نیاز به استفاده از یک عامل در سیستم یا سازمان دیگری دارد، چگونه باید با او ارتباط برقرار کنید؟ شما می توانید یک نقطه انتهای HTTP اختصاصی را نشان دهید، یک طرح JSON سفارشی را تعریف کنید و انتظار داشته باشید که دیگران بتوانند به قوانین شما عمل کنند. اما در این صورت، هر همکاری بین عامل به یک کلکسیون سفارشی با هزینه بالا تبدیل می شود.

A2A برای این طرح از طریق سیستم ها، پروتکل های خطی (Wire Protocol) را فراهم می کند. این استاندارد ها را تعریف می کند.

## 核心概念

### چهار عنصر اصلی

**Agent Card（智能体名片）。**نگهش دارم`/.well-known/agent-card.json`JSON 文档,用于全面描述`supportedInterfaces`(端点 URL、协议绑定、协议版本)、默认输入和输出媒体类型,以及鉴权要求(`securitySchemes`با`securityRequirements`)。 برای انجام از طریق خواندن نام片完成动态发现。

```http
GET /.well-known/agent-card.json HTTP/1.1
Host: agent.example.com
```

```json
{
  "name": "code-review-agent",
  "description": "Reviews Python and TypeScript code.",
  "version": "1.0.0",
  "supportedInterfaces": [
    {
      "url": "https://agent.example.com",
      "protocolBinding": "HTTP+JSON",
      "protocolVersion": "1.0"
    }
  ],
  "capabilities": {"streaming": false, "pushNotifications": false},
  "securitySchemes": {
    "bearer": {"httpAuthSecurityScheme": {"scheme": "Bearer"}}
  },
  "securityRequirements": [{"schemes": {"bearer": {"list": []}}}],
  "defaultInputModes": ["text/plain", "application/json"],
  "defaultOutputModes": ["application/json"],
  "skills": [
    {
      "id": "review-python",
      "name": "Review Python",
      "description": "Reviews Python code.",
      "tags": ["code-review", "python"]
    },
    {
      "id": "review-typescript",
      "name": "Review TypeScript",
      "description": "Reviews TypeScript code.",
      "tags": ["code-review", "typescript"]
    }
  ]
}
```

**Task（任务）。**基本工作委托单元―― یک جسم با چرخه حیات متفاوت:`TASK_STATE_SUBMITTED`→ `TASK_STATE_WORKING`→ `TASK_STATE_COMPLETED`-`TASK_STATE_FAILED`-`TASK_STATE_CANCELED`✿ مشتری  ارسال پیام، سرور  ایجاد وظیفه، سپس مشتری ✿ از طریق پرسشنامه یا جریان اشتراک دریافت بروزرسانی✿

**Artifact（产物）。**وظیفه 执行完毕产出的结构化结果──支持文本、结构化 JSON、图像、视频、音频等多模态媒体── آثار هنری سخت طبقه بندی شده: هر بخش 携带`text``raw``url`یا`data`یکی از آنها می تواند مشخص شود`mediaType`

**不透明生命周期（Opaque Lifecycle）。**A2A 绝不规定 远程代理 *内部* چگونه وظایف را انجام دهد;; مشتری فقط حالت تغییر و محصول نهایی را مشاهده می کند; توسط调用方 کاملا آزاد انتخاب هر مدل و چارچوب زیربنایی باشد;;

### MCP و A2A

- **MCP**:آژانت  ابزارها。آژانت 借助 JSON-RPC 读写工具 سرور,核心完全无状态。
- **A2A**:آژان آژان¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

در تولید سیستم های چند ذکی، دو تن هم کار می کنند: A2A برای استفاده از ابزار MCP در سطح خود در سمت خود.

### 发现与调用时序

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Agent server
    C->>S: GET /.well-known/agent-card.json
    S-->>C: Agent Card JSON
    C->>S: POST /message:send (returnImmediately)
    S-->>C: task, TASK_STATE_SUBMITTED
    C->>S: GET /tasks/{id}
    S-->>C: TASK_STATE_WORKING
    C->>S: GET /tasks/{id}
    S-->>C: TASK_STATE_COMPLETED, artifacts
```

روشهای بالا به دنبال HTTP+JSON  پابند کردن قوانین و هر درخواست را همراهی می کنند `A2A-Version: 1.0`در صورت متذکر`SendMessage`تا زمان انجام وظیفه، به این ترتیب، روش بازرسی مشتری تنظیم می شود.`configuration.returnImmediately`برای رسیدن به هدف ماموریت

برای جریان انتقال:`POST /message:stream`返回 Server-Send Events (حوادث ارسال شده توسط سرور) 首先输出 `task`، بعدش ادامه داد`statusUpdate`با`artifactUpdate`事件) و`/tasks/{id}:subscribe`则用于重新添加到运行中的任务――流在任务进入终态时正常关闭,报文中不包含单独的 `final`علامت:

### هویت认证与安全 (صدر)

A2A 原生支持三种主流安全模式:

- **Bearer Token**:OAuth2 یا عدم شفافیت`httpAuthSecurityScheme`یا`oauth2SecurityScheme`)
- **mTLS**: دو طرف TLS 认证, سازمان间强证明身份(`mtlsSecurityScheme`)
- **API Key**: Location request head、URL 查询参数 یا کليد در کوکی`apiKeySecurityScheme`)

认证规则在代理卡 中公布:`securitySchemes`命名方案`securityRequirements`条例调用方必须满足要求;;

### 截至2026年 4 月,150+ 家组织

企业采用推动 A2A در مقیاس است. یکی از برجسته ترین نکات: A2A به عنوان یک سیستم هوشمند در شرکت در حال توسعه است. Google Cloud در Vertex AI Agent Builder پشتیبانی از A2A را ارائه می دهد. Microsoft Agent Framework پشتیبانی از آن را ارائه می دهد. اکثر چارچوب های اصلی (LangGraph, CrewAI, AutoGen) هم A2A را ارائه می دهند.

### A2A

- **跨组织调用。**A  شرکت هوشمند استفاده B  شرکت هوشمند استفاده A  شرکت هوشمند نیست A2A، هر فرد باید به طور جداگانه قرارداد
- **异构框架。**LangGraph 智能体调用 CrewAI 智能体,再调用自定义 Python 智能体──A2A 把它们统一来──
- **带类型的产物。**视频结果、结构化 JSON、音频,都是一等公民──
- **长时间运行的任务。**و به مدت چند ساعت به انجام دادن وظایف خوب می رسد.

### کمبود A2A

- **对延迟敏感的微调用。**چرخه زندگی A2A متفاوت است.
- **紧耦合的进程内智能体。**اگر دو دستگاه هوشمند در یک فرآیند پایتون کار کنند، A2A HTTP به سمت آن باز می گردد.
- **小团队。**规范的开销是真实存在的; تنها در داخل استفاده از智能体 ممکن است نیاز به این نوع رسمی است.

### A2A با ACP ٬ANP ٬NLIP

در سال 2024 تا 2026 چند قانون مرتبط با آن مطرح شد:

- **ACP**(IBM/Linux Foundation):A2A پیشگام، دامنه کوچکتر
- **ANP**(پروتوکول شبکه عامل): تمرکز بر یافتن، تمرکز بر تمرکز اولویت بندی
- **NLIP**(Ecma Natural Language Interaction Protocol,2025 年 12 月标准化): نوع محتوا زبان طبیعی

截至2026年4月,A2A است که استفاده گسترده ترین对等协议.

```figure
sw-agent-card-discovery
```

## 动手实践

`code/main.py` مبتنی بر A2A 1.0 HTTP+JSON 绑定协议,纯使用Python 标准库 `http.server`با`json`实现 شد 极简 A2A سرور و مشتری.

- 暴露 `/.well-known/agent-card.json`؛
- قبول کن`POST /message:send`调用
- 管理 Task  حالت机转换
- در`GET /tasks/{id}`بالا برگردد

عملکرد مشتری شامل:

- 拉取并解析 کارت مامور
-  ارسال شده `returnImmediately`خبر ایجاد ماموریت
- 持续轮询直至任务完成
- 读取并验证 نهایی آثار هنری

运行命令:

```
python3 code/main.py
```

脚本 در خط بعدی سرور را راه اندازی می کند، سپس کل فرآیند دریافت، ارسال، بررسی و دریافت محصول توسط مشتری به آن شروع می شود.

## 交付物

本课交付 `outputs/skill-a2a-integrator.md` برای برنامه ریزی طراحی کامل A2A                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    

##  منتشرش کن

清单:

- **固定规范版本。**A2A  هنوز در حال توسعه است؛ هر`supportedInterfaces`条目都 اعلام خود را `protocolVersion`, 客户端发送 `A2A-Version: 1.0`
- **幂等的任务创建。**重复提交 (网络重试) باید فقط یک وظیفه ایجاد شود.`messageId`-بهمون
- **产物 schema。**声明智能体返回哪些结构;调用方应进行校验.
- **限流与鉴权。**A2A 面向公网; کاربرد استاندارد اقدامات امنیتی وب:
- **失败任务的死信队列。**定期 بررسی مدل های آن، پیدا کردن انواع شکست های تکراری

## تمرین

1. 运行 `code/main.py` تایید کنید که مشتری متوجه شده است که سرویس دهنده محصول درست را دریافت کرده است
2. برای سرویس端 اضافه کردن مهارت دوم (مثلاً "جمع بندی") ―― تازه کردن کارت آژانس٬ نوشتن یک درخواست بر اساس وظیفه در بخش 1.0.
3. 实现 `POST /message:stream`:用 Server-Send Events 应答 先发一个 `task`، دوباره`statusUpdate`事件) در حالت پایان, 关闭流.
4. 阅读 A2A 规范(https://a2a-protocol.org/latest/specification/）。找出规范要求、而这个演示没有实现的三件事。
5. مقایسه A2A(کارتی آژانس 发现) با MCP( سرویس端通过 `listTools`列出能力) ・ تفاوت بین خود توصیف ذهانت و کشف توانایی چیست؟

## 核心专业术语

| 术语 | 规范定义 |
|------|---------|
| A2A | 跨系统异构智能体间互相调用的对等开放协议 |
| Agent Card | 暴露于 `/.well-known/agent-card.json` 的元数据卡片，声明技能、端点与鉴权要求 |
| Task | 具备明确生命周期、完成时生成产物的异步工作单元 |
| Artifact | 任务产出的具名、带类型结果（文本、结构化 JSON、音视频媒体等） |
| 不透明生命周期 (Opaque lifecycle) | 内部解决过程对调用方隐藏，仅对外暴露状态流转与产物 |
| 服务发现 (Discovery) | 通过发起 `GET /.well-known/agent-card.json` 获取名片并了解支持能力 |
| MCP 对比 A2A | MCP 属于垂直的 Agent 与工具交互，A2A 属于水平的 Agent 间对等协作 |
| ACP / ANP / NLIP | 相邻的协议规范；2026 年采用最广的是 A2A |

## 延伸阅读

- [A2A 规范主站](https://a2a-protocol.org/latest/specification/) 官方权威规范
- [A2A v1.0.1 源码发布](https://github.com/a2aproject/A2A/tree/v1.0.1) این درس به دنبال تعریف قوانین و مقررات
- [Google Developers Blog — A2A 发布说明](https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/) انتشار مقاله در ماه آوریل سال 2025
- [A2A GitHub 仓库](https://github.com/a2aproject/A2A)  به منظور تحقق و SDK
- [Liu 等 — A Survey of Agent Interoperability Protocols](https://arxiv.org/html/2505.02279v1) MCP、ACP、A2A、ANP
