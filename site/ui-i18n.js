(function (root) {
  'use strict';

  var TRANSLATIONS_BASE = 'https://raw.githubusercontent.com/rohitg00/ai-engineering-from-scratch/translations/i18n/';
  var ATTRS = ['aria-label', 'title', 'placeholder'];
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, KBD: 1, SAMP: 1, TEXTAREA: 1, NOSCRIPT: 1, svg: 1, SVG: 1, MATH: 1 };
  var SKIP_SELECTOR = '.lang-picker, .mermaid-render, .mermaid-modal-body, .quiz-question-text, .quiz-option-text, .quiz-explanation, .nav-title, .sidebar-lesson-link, .toc-nav, [data-i18n-skip]';
  var ARTICLE_SELECTOR = '.lesson-article';
  var ARTICLE_ALLOW_SELECTOR = '.lesson-action-panel, .lesson-action-path, .ai-panels, .quiz-section, .lesson-nav-bottom, .continue-callout, .cert-notice';
  var RTL = { ar: 1, he: 1, fa: 1, ur: 1 };
  var NUMBER = /\d+(?:[.,]\d+)*/g;
  var LATIN = /[A-Za-z]/;
  var RTL_TEXT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
  var BOX = /flex|grid/;
  var ENGLISH = 'data-i18n-en';

  var records = typeof WeakMap === 'function' ? new WeakMap() : null;
  var DEFAULT_ZH = {
  "Skip to content": "跳到正文",
  "Contents": "目录",
  "Catalog": "课程目录",
  "Roadmap": "路线图",
  "Glossary": "术语表",
  "About": "关于",
  "Books": "图书",
  "Learning Paths": "学习路径",
  "Certifications": "认证",
  "Toggle theme": "切换主题",
  "Search (⌘K)": "搜索 (⌘K)",
  "Open navigation": "打开导航",
  "Close navigation": "关闭导航",
  "GitHub stars": "GitHub 星标",
  "Lessons": "课程",
  "Toggle lesson menu": "切换课程菜单",
  "LANGUAGE": "语言",
  "filter…": "筛选…",
  "Filter languages": "筛选语言",
  "Loading lesson...": "正在加载课程...",
  "Diagram": "图表",
  "Close": "关闭",
  "Expand": "放大",
  "Expanded diagram": "放大的图表",
  "Rendering diagram...": "正在渲染图表...",
  "Diagram could not be rendered.": "图表无法渲染。",
  "On this page": "本页内容",
  "← Previous": "← 上一课",
  "Next →": "下一课 →",
  "Locked": "未解锁",
  "Lesson navigation": "课程导航",
  "Pre-Lesson Check": "课前检测",
  "Mid-Lesson Check": "课中检测",
  "Post-Lesson Quiz": "课后测验",
  "Quiz": "测验",
  "Retry this check": "重做本次检测",
  "This check was reset. Choose a new answer for each question.": "本次检测已重置。请为每道题重新选择答案。",
  "Test Your Understanding": "检验你的理解",
  "Did you get it?": "你掌握了吗？",
  "Loading questions...": "正在加载题目...",
  "Complete all questions to see your score": "完成所有题目后查看得分",
  "Perfect score!": "满分！",
  "Great work!": "做得好！",
  "Keep studying!": "继续加油！",
  "What This Lesson Ships": "本课交付的产物",
  "Prompts, skills, and artifacts you can use right now": "可立即使用的提示词、技能和产物",
  "Loading outputs...": "正在加载产物...",
  "No separate output artifacts were found for this lesson.": "本课没有独立的产物文件。",
  "View lesson source": "查看课程源码",
  "Open file": "打开文件",
  "Open SKILL.md": "打开 SKILL.md",
  "Run the Code": "运行代码",
  "Requires a local clone. Run copied commands from the repository root, the directory containing README.md and phases/.": "需要本地克隆仓库。请在仓库根目录（包含 README.md 和 phases/ 的目录）运行复制的命令。",
  "Loading code files...": "正在加载代码文件...",
  "No separate runnable files were found for this lesson.": "本课没有独立的可运行文件。",
  "Copy command": "复制命令",
  "Copied!": "已复制！",
  "Act on this lesson": "实践本课",
  "Use this loop to turn reading into evidence. Each checkpoint is yours to mark and stays separate from quiz correctness.": "用这个循环把阅读变成证据。每个检查点由你自行标记，与测验对错无关。",
  "Lesson workflow checkpoints": "课程流程检查点",
  "Read": "阅读",
  "Understand the claim and constraints.": "理解论点和约束。",
  "Build": "构建",
  "Create or modify the lesson artifact.": "创建或修改本课产物。",
  "Run": "运行",
  "Execute the relevant program or exercise.": "执行相关程序或练习。",
  "Prove": "验证",
  "Capture output that supports the claim.": "记录支持论点的输出。",
  "Continue": "继续",
  "Mark the lesson complete when you are ready.": "准备好后将本课标记为完成。",
  "Local progress": "本地进度",
  "Run from the repository": "在仓库中运行",
  "Checking for a standalone runnable file": "正在查找独立的可运行文件",
  "No standalone main file detected": "未检测到独立的主文件",
  "The page is checking the lesson code directory for a standalone entry point.": "页面正在检查课程代码目录中是否有独立入口。",
  "Run from the repository root, the folder containing README.md.": "在仓库根目录（包含 README.md 的文件夹）中运行。",
  "Complete Lesson": "完成本课",
  "Mark this lesson as completed to update your progress and continue through the curriculum.": "将本课标记为完成，更新学习进度并继续后续课程。",
  "Completed ✓": "已完成 ✓",
  "Mark as incomplete": "标记为未完成",
  "Lesson completed": "本课已完成",
  "Mark lesson as complete": "将本课标记为完成",
  "Lesson marked as completed. Progress updated.": "本课已标记为完成，进度已更新。",
  "Lesson marked as incomplete.": "本课已标记为未完成。",
  "Focused path context": "专项路径上下文",
  "Continue Learning": "继续学习",
  "Full course catalog": "完整课程目录",
  "Back to career route": "返回职业路线",
  "Learning Path": "学习路径",
  "Focused Learning Path": "专项学习路径",
  "Optional lesson": "选修课程",
  "Required before this lesson": "本课的前置要求",
  "Before the next lesson": "下一课之前",
  "Prerequisite check": "前置检查",
  "Confirm preflight": "确认预检",
  "Confirmed": "已确认",
  "Confirmation required": "需要确认",
  "Certification Path": "认证路径",
  "Study path": "学习路线",
  "Supplemental lesson": "补充课程",
  "Independent preparation": "独立备考",
  "Back to Home": "返回首页",
  "Back to Track": "返回认证路线",
  "Lesson not found": "未找到课程",
  "Lesson temporarily unavailable": "课程暂时不可用",
  "Render error": "渲染错误",
  "Read it on GitHub": "在 GitHub 上阅读",
  "Restart path": "重新开始路径",
  "You reached the end of this lesson path.": "你已完成这条课程路径。",
  "Start the Course": "开始学习",
  "Explore Learning Paths": "探索学习路径",
  "Star on GitHub": "在 GitHub 上点亮 Star",
  "Follow @cluster1900": "关注 @cluster1900",
  "Learn in your terminal": "在终端中学习",
  "Use start-learning to begin the course.": "使用 start-learning 开始课程。",
  "Your agent becomes your tutor: placement quiz, personalized path, lessons taught interactively in your terminal.": "你的智能体成为导师：分级测验、个性化路径，在终端中互动授课。",
  "How this works": "课程如何运作",
  "Previous": "上一个",
  "Next": "下一个",
  "Choose the work you want to do": "选择你想做的工作",
  "View Learning Paths": "查看学习路径",
  "Browse career routes": "浏览职业路线",
  "Recommended first": "推荐起点",
  "New to AI engineering": "AI 工程新手",
  "Core domain": "核心领域",
  "Focused path": "专项路径",
  "Start path": "开始路径",
  "GitHub path": "GitHub 路径",
  "GitHub source": "GitHub 源码",
  "Open lesson": "打开课程",
  "Certification preparation": "认证备考",
  "Explore paths": "探索路径",
  "GitHub tutor": "GitHub 导师",
  "Practice by evidence": "以证据驱动练习",
  "Current Progress": "当前进度",
  "Finished Lessons": "已完成课程",
  "Phases": "阶段",
  "Languages": "语言",
  "Glossary Terms": "术语条目",
  "Progress saved in browser only": "进度仅保存在浏览器中",
  "Reset progress": "重置进度",
  "Complete": "已完成",
  "In progress": "进行中",
  "Planned": "已规划",
  "Tap a phase to expand its lessons. Each one ships when its math, code, and test are all written.": "点击阶段展开课程。每节课在数学、代码和测试全部完成后发布。",
  "Independent certification preparation": "独立认证备考",
  "Prepare by building the real systems": "通过构建真实系统来备考",
  "Explore certifications": "探索认证",
  "Learn with the GitHub tutor": "跟随 GitHub 导师学习",
  "Read by engineers and students at": "以下机构的工程师和学生在阅读",
  "The book edition · six volumes": "图书版 · 六卷",
  "Maintained by cluster1900 and contributors. Run on your own machine.": "由 cluster1900 与贡献者维护。在你自己的机器上运行。",
  "This curriculum is the spine.": "这套课程就是主线。",
  "Building and Deploying AI Applications": "构建与部署 AI 应用",
  "Software Engineering Fundamentals": "软件工程基础",
  "Agent-Assisted Engineering": "智能体辅助工程",
  "Product Judgment and Delivery": "产品判断与交付",
  "Agent Skills": "智能体技能",
  "Model Context Protocol (MCP)": "模型上下文协议 (MCP)",
  "Every lesson across all 20 phases. Search, filter, sort.": "全部 20 个阶段的每一节课。搜索、筛选、排序。",
  "All Phases": "全部阶段",
  "All Status": "全部状态",
  "Search lessons...": "搜索课程...",
  "Search lessons": "搜索课程",
  "Filter by phase": "按阶段筛选",
  "Filter by lesson status": "按课程状态筛选",
  "Learn": "学习",
  "Capstone": "综合项目",
  "AI Engineering Learning Paths": "AI 工程学习路径",
  "4 core paths · 6 career routes": "4 条核心路径 · 6 条职业路线",
  "Browse four core paths": "浏览四条核心路径",
  "Compare six career routes": "比较六条职业路线",
  "Back to four domains": "返回四个领域",
  "Close guide": "收起指南",
  "Choose a career route": "选择职业路线",
  "Compare the four domains": "比较四个领域",
  "Choose by the work, not the title.": "按工作内容选择，而不是按头衔。",
  "Study specialist lessons": "学习专项课程",
  "Baseline": "基线",
  "Ask the machine": "向机器提问",
  "Ask a big question. Get a small answer.": "提出大问题。得到小回答。",
  "A good place to start.": "一个不错的起点。",
  "Is superintelligence here yet?": "超级智能已经到来了吗？",
  "Sponsor us": "赞助支持",
  "In the meantime, build something.": "在此期间，动手构建点东西吧。",
  "Some questions are best answered by building.": "有些问题最好通过亲手构建来回答。",
  "A very unofficial test.": "一个非常非官方的测试。",
  "Still worth learning backprop.": "反向传播依然值得学习。",
  "Thought experiment": "思维实验",
  "Ask again": "再次提问",
  "Define “intelligence”.": "定义“智能”。",
  "Define “here”.": "定义“到来”。",
  "Most AI material teaches in scattered pieces. A paper here, a fine-tuning post there, a flashy agent demo somewhere else. The pieces rarely line up. You ship a chatbot but can't explain its loss curve. You hook a function to an agent but can't say what attention does inside the model that's calling it.": "大多数 AI 教程都是零碎分散的：这里是一篇论文解读，那里是一篇微调博客，别处又是一个酷炫的智能体演示，各个拼图很难拼成完整的全貌。你上线了一个聊天机器人，却无法解释它的损失曲线；你给智能体挂接了一个函数工具，却说不清正在调用它的模型内部注意力机制究竟在做什么。",
  ", four languages: Python, TypeScript, Rust, Julia. Linear algebra at one end, autonomous swarms at the other. Every algorithm gets built from raw math first. Backprop. Tokenizer. Attention. Agent loop. By the time PyTorch shows up, you already know what it's doing under the hood.": "，四种编程语言：Python、TypeScript、Rust、Julia。一端是线性代数，另一端是自主智能体蜂群。每个算法都先从纯粹的底层数学推导构建：反向传播、分词器、注意力机制、智能体循环。等到 PyTorch 登场时，你早已对底层运作了然于胸。",
  "Each lesson runs the same loop: read the problem, derive the math, write the code, run the test, keep the artifact. No five-minute videos, no copy-paste deploys, no hand-holding. Free, open source, and built to run on your own laptop.": "每节课都遵循相同的认知闭环：阅读问题定义、推导数学原理、手写核心代码、运行测试验证、沉淀可复用产物。没有五分钟速成短视频，没有复制粘贴式部署，没有保姆式填鸭教学。完全免费、彻底开源，专为你自己的电脑本地运行而设计。",
  ". Every algorithm built from raw math before a single framework gets imported.": "。在导入任何现成框架之前，每个算法均从原始数学原理亲手实现。",
  "AI engineering is larger than model code. Choose one of four core learning paths, then learn from the same source, labs, tests, and artifacts in the browser or on GitHub.": "AI 工程远不止模型代码本身。选择四大核心学习路径之一，直接在浏览器或 GitHub 源码中，通过相同的实验、测试和产物深入学习。",
  "Set up a working environment, run the repository, and learn the lesson workflow before choosing a specialization.": "配置本地开发环境，跑通本仓库，并在选择具体方向前掌握标准的课程学习与实践流程。",
  "Move from prompts, structured outputs, embeddings, and retrieval through evaluation, serving, observability, and safe release.": "从提示词、结构化输出、向量嵌入与检索出发，贯穿评估体系、模型服务化、可观测性与安全发布全流程。",
  "Build the repository, environment, interface, debugging, verification, security, release, and operational foundations AI systems depend on.": "构建 AI 系统依赖的工程根基：仓库架构、运行环境、接口契约、系统调试、测试验证、安全防护、发布与运维保障。",
  "Frame the task, plan from repository evidence, engineer the loop and harness, isolate delegation, verify the result, and preserve feedback.": "界定任务边界，基于代码库证据制定计划，构建循环与执行框架，隔离委派职责，严格验证结果并沉淀反馈。",
  "Turn observed work into outcomes, assumptions, testable slices, executable specifications, measurement plans, staged releases, and owned feedback.": "将业务场景转化为明确成果、假设检验、可测试切片、可执行规范、衡量方案、分阶段发布与闭环反馈。",
  "Build, secure, verify, and operate stateless MCP systems from wire envelopes through release gates.": "从底层传输信封到发布准入关卡，构建、加固、验证并运维无状态的模型上下文协议（MCP）系统。",
  "Build, invoke, route, secure, evaluate, package, and verify portable skills in real agent hosts.": "在真实智能体宿主环境中，构建、调用、路由、加固、评估、打包并验证可移植的智能体技能（Agent Skills）。",
  "Choose a Claude or MCPA certification route, complete practical labs, keep learner-owned artifacts, and use original assessments.": "选择 Claude 或 MCPA 官方认证备考路线，完成实操实验，产出属于你自己的工程产物，并通过原创考核自测能力。",
  "Claude and Model Context Protocol Associate (MCPA) certification paths taught the same way as the course: step by step, with interactive labs, practical artifacts, and an AI tutor that works from the GitHub repo.": "Claude 与模型上下文协议认证专员（MCPA）备考路径，采用与正课一致的硬核教学方式：循序渐进、交互实验、工程产物交付，并配备直接基于 GitHub 仓库运行的 AI 导师。",
  "Not affiliated with, endorsed by, sponsored by, or authorized by Anthropic, the Agentic AI Foundation, or the Linux Foundation. This curriculum does not issue credentials or guarantee a passing result.": "本课程与 Anthropic、Agentic AI Foundation 或 Linux Foundation 无附属、认可、赞助或授权关系。本课程不颁发官方证书，亦不保证通过考试。",
  "The course, compiled. EPUB and PDF built from the same lessons and attached to every GitHub release. The site stays the living edition. Every chapter links back here for the animated figures, quizzes, and code.": "课程编译版：每个 GitHub Release 均会自动基于最新课程生成配套的 EPUB 与 PDF 电子书。网站保持为持续更新的动态版本，每章均附带回链，方便随时查看动态交互图表、测验与代码。",
  "The entire curriculum is on GitHub. Clone it, fork it, learn at your own pace. No paywall, no signup. Every lesson has runnable code in Python, TypeScript, Rust, or Julia, depending on what fits the concept best.": "整套课程完全开源在 GitHub 上。克隆、分叉、按自己的节奏随时学习。无需注册，更无付费墙。每节课都提供 Python、TypeScript、Rust 或 Julia 的可运行代码，精选用最契合该算法原理的语言实现。",
  "Curriculum · 20 phases · 542 lessons": "课程体系 · 20 个阶段 · 542 节课",
  "Colophon": "关于本站与构建",
  "open source · MIT": "开源 · MIT 协议",
  "© 2026 · open source · free forever": "© 2026 · 开源 · 永远免费",
  "Sponsor the course": "赞助本课程",
  "- AI engineer at Google": "- 谷歌 AI 工程师",
  "4 connected domains": "4 个互联领域",
  "tracks": "条认证路线",
  "certification lessons": "节认证精讲课",
  "original practice questions": "道原创模拟自测题",
  "Plate 1 of 3. Every layer of this diagram is a lesson you implement by hand.": "图版 1/3：此图中的每一层结构，都是你将在本课程中亲手手写实现的独立课题。",
  "The first AI-native course: your agent teaches it, quizzes you, and tracks your path.": "第一门 AI 原生课程：你的智能体担任导师，向你提问测验，并动态跟踪学习进度。",
  "One spine instead of scattered pieces. Skill compounds instead of plateauing.": "用一条坚实的主线取代零散的碎片拼凑。工程能力持续复利沉淀，告别成长瓶颈。",
  "About this project": "关于本项目",
  "Why it exists": "为什么创建本项目",
  "How it is made": "本项目是如何构建的",
  "Who builds it": "谁在维护本项目",
  "Get involved": "参与共建",
  "Read the source:": "查阅源码：",
  "Found an error or have a lesson idea?": "发现了错误或有新的选题想法？",
  "Open an issue": "提交 Issue",
  "Start learning:": "开始学习：",
  "browse the catalog": "浏览课程目录",
  "follow the roadmap": "查看学习路线图",
  "AI Engineering from Scratch is a free, open-source curriculum that builds every core AI algorithm by hand. The curriculum spans": "从零构建 AI 工程是一个免费、开源的 AI 核心算法手写实战课程。课程包含",
  "across 20 phases, from linear algebra to autonomous agents, in Python, TypeScript, Rust, and Julia.": "，跨越 20 个阶段，从线性代数一直到自主智能体，采用 Python、TypeScript、Rust 和 Julia 实现。",
  "The lessons are authored with AI assistance and reviewed by a human against primary sources. Where a lesson states a fact, it cites the original: an RFC, a spec, or a research paper, not a secondary summary. Corrections are welcome and tracked in the open on GitHub.": "课程讲义在 AI 辅助下撰写，并由人工对照一手权威资料严格审查。凡涉及事实陈述之处，均直接引用权威原始文献：RFC、官方规范或学术论文，而非二手解读。欢迎提出修正意见，所有变更均在 GitHub 上公开追踪。",
  "The site itself is deliberately plain: hand-written HTML, CSS, and vanilla JavaScript, no framework. A single build script (": "本网站本身刻意保持极简克制：纯手工手写 HTML、CSS 和原生 JavaScript，不引入任何重型前端框架。仅通过单一构建脚本（",
  ") reads the lesson Markdown in the repository and generates the catalog, search index, sitemap, and": "）读取仓库中的课程 Markdown，并在每次部署时生成课程目录、搜索索引、网站地图以及",
  "on every deploy. Public curriculum counts are read from that generated data. It is hosted on Vercel.": "。公开的课程统计数据均直接读取自生成的元数据。网站托管于 Vercel。",
  "and contributors. It is MIT-licensed and free forever. There is no token, no course upsell, and no gated content.": "及各位开源贡献者。采用 MIT 许可证，永久完全免费。绝无任何代币、付费推销或隐藏门槛内容。",
  "Contact": "联系我们",
  "Project support": "项目支持",
  "Choose the right channel": "选择合适的沟通渠道",
  "Responsible reports": "负责任的反馈原则",
  "Report a bug or propose a lesson": "报告 Bug 或提议新课程",
  "Start a discussion": "发起 Discussions 讨论",
  "for learning questions, ideas, and community help.": "，探讨学习疑问、交流想法并获取社区帮助。",
  "Contact the maintainer profile": "访问维护者个人主页",
  "for public project matters.": "，沟通公开的项目事务。",
  "Developer resources": "开发者资源",
  "AI Engineering from Scratch is maintained in public. The fastest way to reach the maintainer and contributors is through the project repository, where questions stay attached to the lesson or behavior they describe and can be answered in context.": "从零手写 AI 工程（AI Engineering from Scratch）完全在公开透明的环境中维护。联系维护者与贡献者最快捷高效的方式是直接通过项目仓库，这样问题能直接与其关联的课程或现象绑定，在具体语境下得到准确解答。",
  "Open an issue when a published lesson, code example, quiz, translation, or website feature is incorrect or cannot be used as documented. Use a discussion when you need help understanding a concept, want to compare learning approaches, or have an idea that still needs community input. Keeping those conversations public makes the answer searchable for the next learner with the same question.": "当已发布的课程内容、代码示例、测验题目、翻译或网站功能存在错误，或者无法按文档说明正常使用时，请提交 Issue。当你需要帮助理解某个技术概念、想要对比不同学习路径，或者有一个需要社区反馈的想法时，请使用 GitHub Discussions。保持这些交流公开，能够让后续遇到相同疑问的学习者直接检索到答案。",
  "The course does not operate learner accounts, paid enrollment, admissions, or an official credential service. Maintainers review public reports as time allows, so there is no guaranteed response time. A specific title, URL, command, environment, and observed result makes a report easier to reproduce and resolve.": "本课程不设学员账号体系、不搞付费注册、不设准入门槛，也不提供官方认证颁证服务。维护者会在业余时间审核公开反馈，因此无法保证即时响应。提供清晰具体的标题、相关 URL、执行的命令、软硬件环境以及观察到的实际结果，将极大方便维护者复现并快速解决问题。",
  "Do not publish secrets, private learner data, or credentials in an issue. For a security-sensitive report, open a private GitHub security advisory for the repository when the report involves a vulnerability. For ordinary content, accessibility, curriculum, or site issues, include the URL, expected behavior, actual behavior, and a minimal reproduction.": "请勿在公开 Issue 中透露任何密钥、个人隐私数据或账号凭据。若报告涉及安全漏洞等敏感问题，请直接在仓库中创建私密的 GitHub Security Advisory。对于普通的内容错误、无障碍体验、课程体系或网站 Bug，请务必附上对应 URL、预期行为、实际行为以及最小复现步骤。",
  "Privacy": "隐私政策",
  "What the site receives": "本站收集哪些信息",
  "Optional newsletter": "可选的新闻通讯（Newsletter）",
  "Third-party links": "第三方链接声明",
  "AI Engineering from Scratch is a public, open-source curriculum. The lesson content is available without an account, payment, or learner profile. The site does not ask for passwords, API keys, or private project files.": "从零手写 AI 工程（AI Engineering from Scratch）是一套完全公开的开源课程。所有课程内容均无需注册账号、无需付费、无需创建学员档案即可随时阅读。本站绝不会索取任何密码、API 密钥或私有项目文件。",
  "Hosting and analytics providers may receive ordinary request data such as an IP address, browser user agent, referrer, requested URL, and approximate timing. This information is used for delivery, security, aggregate traffic measurement, and diagnosing broken pages. The project does not sell learner data or use lesson activity to build advertising profiles.": "网站托管与基础分析服务商可能会接收常规的网络请求数据，例如 IP 地址、浏览器 User-Agent、来源页面（Referrer）、请求的 URL 以及大致访问时间。这些信息仅用于内容分发网络（CDN）加速、安全防护、汇总流量统计以及排查失效页面。本项目绝不出售任何学员数据，也绝不利用学习活动数据构建商业广告画像。",
  "Optional reading progress, theme preferences, and quiz state are stored in the browser when the site offers those controls. They are not required to read the curriculum and are not submitted as an account record by the static site. Clearing site storage removes that local state.": "可选的阅读进度、主题偏好设置以及测验作答状态均仅保存在你的本地浏览器（LocalStorage）中。这些状态绝非阅读课程的硬性前提，静态网站绝不会将其作为用户记录上传至服务器。清除浏览器本地存储即可彻底移除所有本地状态。",
  "The optional newsletter form takes you to Substack to finish signup. The email address you enter is passed directly to Substack in the signup URL to prefill its form; this website does not store it. That URL may appear in your browser history and Substack's request logs. Substack handles subscription confirmation and unsubscribe requests under its": "可选的新闻通讯表单将跳转至 Substack 完成最终订阅。你输入的邮箱地址仅直接拼接在 Substack 订阅 URL 中用于预填充表单，本站绝不保存该邮箱。该 URL 可能会出现在你的浏览器历史记录及 Substack 的请求日志中。Substack 按照其",
  "Privacy Policy": "《隐私政策》",
  ". Signing up is never required to access the course. You can also": "处理订阅确认与退订请求。学习本课程绝不需要订阅邮件。你也可以直接在 Substack 上",
  "subscribe directly on Substack": "直接订阅",
  "Lessons link to specifications, papers, repositories, and other resources. Those destinations have their own policies. Review them before submitting information. Questions about this policy can be raised through the": "课程内容中包含指向技术规范、学术论文、开源仓库等外部资源的链接。这些外部网站拥有各自独立的隐私政策。在向其提交任何信息前，请仔细查阅其政策说明。如对本政策有任何疑问，可通过",
  "contact page": "联系页面",
  "or the public repository.": "或公开仓库提出。",
  "Four core paths. One discipline.": "四大核心路径。一套统一学科。",
  "Each domain opens a guided lesson sequence and the capabilities it develops. Every capability links to the closest practical lesson.": "每个领域都提供一条系统化的课程学习序列及其培养的核心能力。每项能力均直接关联到最贴近的实战精讲课。",
  "Choose a core domain to build depth, or a career route that sequences the same lessons around the work you want to become capable of doing.": "选择一个核心领域建立技术纵深，或选择一条职业路线，围绕你希望胜任的实际工作目标组织相同的课程。",
  "Explore by knowledge": "按知识体系探索",
  "Explore by outcome": "按成果目标探索",
  "Titles vary between teams. Start with the problems you want to own, then inspect the responsibilities, baseline, evidence, and gaps before choosing specialist lessons.": "不同团队中的职位头衔各有不同。建议从你希望解决的核心工程问题出发，先审视职责要求、能力基线、成果证据与短板差距，再开始学习专项课程。",
  "Read this first": "阅读前必读",
  "These routes are specialist overlays after shared foundations. Completion builds evidence of practice, but it does not guarantee a job. Displayed minutes are guided lesson time only. They exclude foundation work, independent projects, and professional experience.": "这些职业路线是在公共工程底座之上的专业专项进阶。完成学习能够为你建立扎实的工程实践证据，但不代表提供任何就业保证。页面显示的分钟数仅指课程引导阅读与练习时长，不包含前置基础补足、独立扩展项目与实际工作经验积累。",
  "Engineering foundations": "软件工程底座",
  "Full-stack boundaries, data, architecture, reliability, security, and production operations.": "全栈边界、数据管理、系统架构、高可靠性、安全防护与生产运维。",
  "AI application foundations": "AI 应用研发底座",
  "Model interfaces, grounding, evaluation, production behavior, and operations.": "模型接口契约、知识扎根（Grounding）、评测体系、生产级运行表现与运维。",
  "Specialist practice": "专业专项实战",
  "Choose a work family, close its baseline gaps, and produce role-shaped evidence.": "选择目标职能族，补齐基线短板，产出符合岗位标准的工程证据链。",
  "Which work would you want to repeat every week?": "哪类工作是你愿意每周持续深耕的？",
  "Work beside users and carry one workflow into production?": "深入一线贴近用户，将特定业务工作流落地到生产？",
  "Customer AI Deployment": "面向客户的 AI 交付与部署",
  "Make APIs, examples, and technical learning easier for developers?": "让 API、示例代码与技术学习对开发者更加简单易用？",
  "Developer Experience and Education": "开发者体验与技术布道",
  "Build the data, retrieval, and quality systems behind AI features?": "构建 AI 功能背后的数据流、检索流水线与质量体系？",
  "AI Data Systems": "AI 数据与检索系统",
  "Engineer tool-using loops, memory, orchestration, and runtime controls?": "工程化构建工具调用循环、记忆管理、编排与运行时受控机制？",
  "Agent Systems Engineering": "智能体系统工程",
  "Ship model-powered product behavior from interface to production?": "从用户界面到生产环境，交付大模型驱动的产品功能？",
  "LLM Product Engineering": "大模型产品工程",
  "Measure failure, gate releases, and operate AI systems reliably?": "衡量系统失效、把关发布准入，确保 AI 系统高可靠运行？",
  "AI Evaluation and Reliability": "AI 评测与系统可靠性",
  "Open guide": "展开指南",
  "Guided route": "引导路线",
  "What you would own": "你将负责的核心职责",
  "Fit and boundary": "契合度与边界界定",
  "Portfolio proof": "作品集证据交付",
  "Course coverage and gaps": "课程覆盖范围与拓展差距",
  "Turn a real customer workflow into a small, measurable AI system, then stay close enough to the rollout to learn where it breaks.": "将真实客户的业务工作流转化为精简且可衡量的 AI 系统，并全程紧密跟进试运行与上线，查漏补缺。",
  "Make an AI capability understandable, runnable, and trustworthy for developers, then feed their friction back into the product.": "使 AI 技术能力变得易懂、易运行且值得开发者信任，同时将开发者的使用阻力反馈并推动产品改进。",
  "Build the data and retrieval pipelines that let training, evaluation, and production AI behavior use trustworthy evidence.": "构建稳健的数据与检索流水线，为模型训练、效果评测与生产级 AI 运行提供可信的证据支持。",
  "Engineer the runtime around a tool-using model so context, memory, authority, orchestration, failure, and evidence remain explicit.": "围绕工具调用模型工程化构建运行时环境，确保上下文、记忆、权限、编排、故障恢复与验证证据全程清晰可控。",
  "Ship a workflow dossier, a grounded prototype, an evaluation set, and a pilot plan as one evidence bundle.": "交付包含工作流业务档案、知识扎根原型、评测数据集及试运行方案在内的完整证据链包。",
  "Publish a developer onboarding package with a working integration, examples, a reusable agent package, and a friction report.": "发布包含可运行集成方案、代码示例、可复用智能体技能包及开发者摩擦反馈报告的新手接入方案。",
  "Ship a versioned document-to-retrieval pipeline with quality gates, evaluation data, and an operational report.": "交付带版本控制、具备质量准入关卡、评测数据集及运维健康报告的文档到检索（RAG）端到端流水线。",
  "Ship a bounded tool-using runtime with memory, orchestration, a threat model, trajectory evals, and a failure runbook.": "交付具备记忆管理、编排能力、威胁建模、执行轨迹评测及故障处理手册的有界工具调用运行时。",
  "Turn model capability into useful product behavior that is grounded, evaluated, guarded, cost-aware, and recoverable in production.": "将模型能力转化为真正有价值的产品行为，确保其在生产中具备知识扎根、全面评测、安全护栏、成本意识以及容灾恢复力。",
  "Ship a grounded product feature with structured output, tools, an eval set, cost and latency budgets, and a guarded release.": "交付具备结构化输出、工具调用、评测集、成本与延迟预算及安全发布保护的扎根产品功能。",
  "Make model and agent behavior measurable, expose failure before release, and build operational controls for what still fails in production.": "让模型与智能体行为全面可量化，在发布前暴露潜在失效，并为生产中仍可能发生的异常构建坚实的运维控制手段。",
  "Ship a behavioral evaluation harness connected to traces, a release gate, a load or failure experiment, and an incident runbook.": "交付对接全链路追踪、发布准入关卡、负载/容灾实验及应急响应预案的行为评测套件。",
  "Unsure which direction fits? Compare the responsibilities and evidence, then build the shared foundations before specializing.": "不确定哪个方向最适合你？先对比各项核心职责与作品集证据要求，在公共工程底座扎实之后再进行方向专项深化。",
  "Build the complete AI application": "构建完整的 AI 应用程序",
  "Open full path": "打开完整路径",
  "Model Interaction Contracts": "模型交互契约",
  "Turn intent into a bounded request with explicit inputs, outputs, and failure behavior.": "将用户意图转化为具有明确输入、输出及异常行为的受约束请求。",
  "Structured Generation Contracts": "结构化生成契约",
  "Make generated data parseable, validated, and safe to pass into application code.": "确保生成的数据可解析、受校验，并可安全传入应用程序代码中执行。",
  "Evidence Representation": "证据表示与向量化",
  "Represent, retrieve, and place evidence where the model can use it.": "对证据进行向量化表征、检索，并放置在模型能充分利用的上下文位置。",
  "Retrieval and Freshness": "检索流水线与实时保鲜",
  "Build the ingestion, search, ranking, citation, and freshness loop around generation.": "围绕模型生成构建包含数据摄入、搜索、重排序、引用与时效更新的闭环。",
  "Behavioral Evaluation Gates": "行为评测准入关卡",
  "Define acceptable behavior, collect cases, score outcomes, and gate regressions.": "定义可接受的系统行为、收集评测集、量化结果，并把关行为退化。",
  "Serving and Recovery": "服务部署与故障恢复",
  "Serve, observe, release, recover, and control cost under real traffic.": "在真实生产流量下完成模型部署、可观测监控、发布、容灾恢复与成本控制。",
  "Steer the software tradeoffs behind AI systems": "驾驭 AI 系统背后的软件工程权衡",
  "Open representative lesson": "打开代表性课程",
  "End-to-End Application Delivery": "端到端应用工程交付",
  "Connect request handling, streaming, persistence, fallbacks, health checks, and deployment into one working system.": "将请求处理、流式传输、持久化存储、降级备用、健康检查与部署串联为可用系统。",
  "Data Lifecycle and Storage": "数据生命周期与存储",
  "Choose representations, validation, versioning, retention, and freshness from the access patterns the application needs.": "根据应用访问模式选择最适配的数据表征、数据校验、版本控制、保留策略与时效性。",
  "System Architecture and Boundaries": "系统架构与工程边界",
  "Design one explicit boundary: inputs, outputs, errors, permissions, and state before a capability enters a larger system.": "在功能接入大系统前，先行设计清晰边界：输入、输出、错误、权限与状态。",
  "Secure and Resilient Systems": "安全与系统韧性",
  "Audit secrets, permissions, dependencies, data handling, and release evidence before production.": "在进入生产前，严格审计敏感密钥、权限分配、依赖库、数据流向与发布准入证据。",
  "Production Scale and Service Ownership": "生产规模化与服务自运维",
  "Define service objectives, watch health signals, prepare runbooks, and practice evidence-based incident response.": "定义服务等级目标（SLO）、监控健康指标、编写应急预案，并实践基于证据的故障排查。",
  "Turn model capability into dependable work": "将模型潜力转化为稳健的工程产出",
  "Task Framing": "任务定界与上下文约束",
  "Turn a request into scope, constraints, permissions, evidence, and a stopping rule.": "将用户需求转化为明确的业务范围、执行约束、权限边界、验证证据及停止规则。",
  "Evidence-Based Planning": "基于证据的工程规划",
  "Inspect the repository before proposing the smallest coherent change.": "在提出最小连贯的代码修改方案前，先充分审视并理解代码库现有证据。",
  "Agent Workbench": "智能体工作台架构",
  "Engineer the loop, context boundary, tools, transcript, and termination policy.": "工程化构建执行循环、上下文边界、工具接口、轨迹日志与终止策略。",
  "Instructions and Memory": "指令约束与记忆机制",
  "Place durable guidance at the correct scope and keep runtime state observable.": "在恰当的作用域配置持久指引，并使运行时状态全程清晰可观测。",
  "Runtime Feedback": "运行时反馈闭环",
  "Feed compiler, test, browser, and wire evidence back into the next decision.": "将编译器、测试套件、浏览器及网络协议产生的证据，反馈至智能体的下一次决策。",
  "Verification and Review": "独立验证与代码审查",
  "Prove the requested behavior independently of the agent's own completion claim.": "独立于智能体自身声称的“已完成”，通过客观证据验证目标行为。",
  "Isolated Delegation": "职责隔离委派",
  "Split bounded work across agents without sharing ambiguous ownership or state.": "将有界任务拆分委派给不同智能体，避免模糊的职责重叠或状态冲突。",
  "Durable Improvement": "持久化工程改进",
  "Convert corrections into tests, instructions, tooling, and reusable constraints.": "将每次人工纠偏沉淀为自动化测试、指令规范、辅助工具与可复用约束。",
  "Choose the right build before producing output": "在产出代码前，先选对正确的构建方向",
  "Outcomes Before Output": "成果先于产出",
  "Define the changed state you want before discussing features or implementation.": "在讨论具体功能或技术实现前，先明确系统或业务最终应当达成的改变状态。",
  "Workflow Discovery": "真实工作流调研",
  "Study how the work happens now, including exceptions, handoffs, and hidden labor.": "深入调研当前工作的实际运转方式，包括异常处理、人工交接与隐藏工作量。",
  "Assumptions and Risk": "假设梳理与风险识别",
  "Expose what must be true and test the uncertainty that could invalidate the build.": "识别项目成立必须满足的隐含假设，并优先检验可能推翻整个方案的不确定性。",
  "Testable Slices": "可测试端到端切片",
  "Choose the smallest end-to-end change that can produce decision-quality evidence.": "选择能够产出足以支撑高层决策证据的最小端到端变更切片。",
  "Executable Specifications": "可执行技术规范",
  "Make constraints and acceptance observable without removing implementation judgment.": "在保留必要工程实现裁量权的同时，使约束条件与验收标准清晰可观察。",
  "Success Metrics": "成功指标体系",
  "Connect product outcomes to leading, guardrail, and operational measures.": "将产品预期成果与领先指标、护栏指标及日常运维指标直接挂钩。",
  "Release Strategy": "分阶段发布策略",
  "Match prototype, pilot, or production investment to the evidence you need next.": "根据下一步决策所需的证据深度，合理匹配原型、试运行或生产级投入。",
  "Feedback Ownership": "反馈机制闭环归属",
  "Assign who reads the signal, makes the decision, and changes the system.": "明确由谁监测运行信号、由谁拍板决策，以及由谁推动系统落地改造。",
  "AI CERTIFICATION PREPARATION": "AI 认证备战中心",
  "AI certification curriculum": "AI 权威认证备考课程",
  "Free, independent learning paths for the certifications shaping AI engineering.": "完全免费、独立的开源学习路径，覆盖塑造当今 AI 工程标准的权威认证。",
  "Choose a certification": "选择认证路线",
  "Browse the curricula on GitHub": "在 GitHub 上浏览备考大纲",
  "More certifications coming soon": "更多认证敬请期待",
  "A free, open-source path from first Claude workflows to production architecture, mapped to all four public Claude certification blueprints.": "从初识 Claude 工作流到落地生产级架构的免费开源备考路径，全面对齐 Claude 官方四大公开认证考试大纲。",
  "Learn with an AI tutor on GitHub": "在 GitHub 上通过 AI 导师学习",
  "Read the tutor skill": "查看导师技能 (SKILL.md)",
  "AI Engineering": "AI 工程",
  "learn the system, the work, and the build": "掌握系统架构、实战工作与完整交付",
  "interfaces · grounding · evaluation · production": "接口契约 · 知识扎根 · 评测体系 · 生产运维",
  "full stack · data · architecture · reliability · scale": "全栈架构 · 数据管道 · 系统设计 · 高可用性 · 弹性伸缩",
  "frame · plan · delegate · verify · improve": "界定边界 · 严密规划 · 隔离委派 · 严格验证 · 持续精进",
  "outcomes · evidence · risk · metrics · feedback": "明确成果 · 事实证据 · 风险推演 · 核心指标 · 闭环反馈",
  "Career directions · shared curriculum": "职业发展方向 · 统一课程底座",
  "Decision prompts": "方向抉择自测",
  "Work family": "职能族",
  "Forward-Deployed AI Engineer · Field AI Engineer · AI Solutions Engineer": "前线驻场 AI 工程师 · 现场 AI 工程师 · AI 解决方案工程师",
  "12 specialist lessons · 865 minutes": "12 门专项进阶课 · 865 分钟",
  "Software delivery plus AI application fundamentals": "软件工程交付基线 + AI 应用开发核心基础",
  "Observe the workflow, users, exceptions, and hidden handoffs.": "深入观察实际工作流、真实用户行为、边缘异常场景与隐性交接环节。",
  "Reduce the request to the smallest useful end-to-end slice.": "将繁杂的需求收敛为最小可用且具备完整端到端闭环的垂直切片。",
  "Integrate grounding, evaluation, and production controls.": "深度集成上下文扎根（Grounding）、自动化评测与生产受控机制。",
  "Run a measured pilot and turn feedback into the next system change.": "推进带指标度量的试运行试点，将现场反馈沉淀为系统的下一次架构演进。",
  "Good fit if:": "适合人群：",
  "you like ambiguous user problems, fast technical iteration, and shared ownership after launch.": "喜欢攻克模糊复杂的实际用户痛点、享受极速技术迭代，并在功能上线后主动承担共同运维与长效治理。",
  "Boundary:": "岗位边界：",
  "this is not sales engineering or generic consulting. The proof is a working, measured system that you can operate.": "这不是单纯的售前支持或泛泛的咨询顾问。唯一的衡量标准是你亲手交付并能稳定运维的可运行、有实测指标的系统。",
  "Named assumptions and the riskiest test": "明确列举核心假设并针对最高风险点设计验证测试",
  "Measured task quality and failure cases": "具备量化度量的任务质量报告与详尽的失败边界用例",
  "Rollout, rollback, and feedback ownership": "分阶段上线发布、异常回滚预案与全生命周期反馈闭环机制",
  "The route covers discovery, risk, RAG, evaluation, production, metrics, rollout, and feedback.": "本路线全面覆盖需求挖掘、风险建模、RAG 检索增强、评测体系、生产化部署、指标监控、灰度发布与持续反馈。",
  "Still earned elsewhere:": "仍需在实战中积累的能力：",
  "customer domain expertise, stakeholder trust, procurement constraints, and ownership under live production pressure.": "特定客户所在行业业务纵深、利益相关方信任建立、商务合规与采购约束，以及高压生产环境下的抗压操盘能力。",
  "Start after the shared foundation check. Keep every lesson output as evidence for the final bundle.": "在完成公共底座检测后开启本路线。妥善保留每节课的交付产物，作为最终作品集的核心佐证。",
  "AI Developer Relations Engineer · AI Developer Advocate · Developer Experience Engineer": "AI 开发者关系工程师 · AI 开发者布道师 · 开发者体验工程师",
  "11 specialist lessons · 905 minutes": "11 门专项进阶课 · 905 分钟",
  "Software fundamentals, API use, and clear technical writing": "扎实的软件工程基座、熟练的 API 架构设计与清晰严谨的技术写作",
  "Build integrations and examples that survive a clean setup.": "构建在全新纯净环境下能够一次性顺利跑通的集成方案与高质量示例。",
  "Explain API, tool, protocol, and skill contracts precisely.": "极其精准透彻地解析 API、工具契约、底层协议与 Agent Skill 的技术规范。",
  "Reproduce developer friction instead of guessing at it.": "严格复现开发者在实战中遭遇的真实阻碍与摩擦，拒绝主观臆测。",
  "Turn support signals into documentation, tooling, and product feedback.": "将一线支持工单与社区痛点高效转化为系统文档、诊断工具和产品改进建议。",
  "you enjoy building, teaching, debugging with other developers, and making difficult systems legible.": "乐于编码实操与技术传授、享受与其他开发者共同调试攻坚，并擅长将晦涩复杂的系统解构成清晰易懂的工程认知。",
  "this is not content-only marketing. Credibility comes from runnable technical work and accurate explanations.": "这不是浮于表面的内容营销。技术公信力完全建立在可运行的代码实现与严谨精准的原理解析之上。",
  "Fresh-environment setup evidence": "全新纯净环境从零搭建并验证通过的完整工程记录",
  "Positive, negative, and failure examples": "涵盖正向链路、逆向对抗与失效诊断的端到端示例套件",
  "Feedback linked to a concrete improvement": "从开发者痛点直连具体产品或架构优化的闭环落地证据",
  "The route covers APIs, tool contracts, MCP, Agent Skills, packaging, evaluation, and feedback.": "本路线全面覆盖 API 交互、工具契约设计、MCP 协议、Agent Skills、打包分发、自动化评测与反馈闭环。",
  "live audience practice, community judgment, adoption analytics, editorial depth, and sustained developer support.": "现场演讲互动功底、开源社区治理直觉、采纳度转化漏斗分析、专业编辑出版深度与长线开发者支持经验。",
  "Use the lessons to produce one coherent onboarding experience, not a pile of disconnected demos.": "运用所学课程打造一套浑然一体的开发者上手体验，而不是东拼西凑几个互不相干的简单演示。",
  "AI Data Engineer · Machine Learning Data Engineer · Retrieval Engineer": "AI 数据工程师 · 机器学习数据工程师 · 检索架构工程师",
  "11 specialist lessons · 915 minutes": "11 门专项进阶课 · 915 分钟",
  "Python, data structures, statistics, and pipeline fundamentals": "精通 Python、核心数据结构、数理统计与现代数据流水线基础",
  "Ingest, transform, version, and validate training or retrieval data.": "构建针对训练数据与检索语料的数据摄取、清洗转换、多版本控制与质量校验。",
  "Build embedding, indexing, retrieval, and evaluation pipelines.": "从零搭建 Embedding 向量化、索引构建、多路召回重排与自动化检索评测流水线。",
  "Define data quality checks and investigate silent drift.": "建立多维数据质量巡检体系，排查并定位静默发生的数据特征漂移与语义退化。",
  "Expose lineage, freshness, cost, and runtime health.": "全方位暴露数据血缘追踪、新鲜度 SLA、存储与计算成本以及系统运行时健康度。",
  "you enjoy pipelines, data quality, reproducibility, and debugging systems that fail far from the user interface.": "热爱高吞吐流水线、对数据质量与可复现性有极高要求，擅长抽丝剥茧排查远离 UI 界面的深层后端系统缺陷。",
  "this route focuses on AI data products. It does not replace the broader warehouse, database, and platform depth of data engineering.": "本路线专注于面向 AI 的数据工程与检索产物，无法替代传统数仓架构、底层数据库内核与超大规模数据平台的大数据工程积累。",
  "Reproducible ingestion and lineage": "确定性可复现的数据摄取流水线与端到端完整数据血缘图谱",
  "Retrieval quality and freshness measures": "检索相关性质量指标体系与实时数据新鲜度监测度量",
  "Failure recovery and observability evidence": "容灾故障自动恢复验证记录与全链路可观测性仪表盘产物",
  "The route covers data management, features, pipelines, embeddings, context, RAG, evaluation, production, and observability.": "本路线全面覆盖数据管理、特征工程、流水线编排、向量嵌入、上下文窗口管理、RAG 检索增强、评测体系、生产化与可观测性。",
  "advanced SQL, warehouse architecture, governance, privacy operations, and large-scale distributed data systems.": "复杂分布式 SQL 优化、企业级数仓湖仓架构、数据合规治理、隐私计算以及超大规模分布式数据存储与计算系统。",
  "Close the statistical and data-engineering baseline before treating the specialist sequence as ordered work.": "建议先夯实数理统计与数据工程基础，再按部就班推进本路线的专项工程实战。",
  "Agent Systems Engineer · Agentic AI Engineer · AI Agent Engineer": "智能体系统工程师 · Agentic AI 工程师 · AI Agent 架构师",
  "14 specialist lessons · 865 minutes": "14 门专项进阶课 · 865 分钟",
  "LLM application foundations plus typed tool interfaces": "扎实的 LLM 应用底座 + 强类型工具调用接口设计",
  "Design tool contracts and the observe, decide, act loop.": "设计严密的工具契约规范，以及观察（Observe）-决策（Decide）-行动（Act）的核心执行循环。",
  "Control context, memory, state, and durable execution.": "精细化掌控上下文剪裁、短长期记忆分层、全局状态机与持久化可靠执行。",
  "Choose orchestration boundaries and termination policy.": "科学界定智能体编排边界，制定严格确定的终止条件与防死循环策略。",
  "Threat-model authority and evaluate complete trajectories.": "针对调用权限构建威胁建模，并对长程执行轨迹（Trajectories）进行全量评测。",
  "Operate the runtime with traces and explicit failure controls.": "借助全链路追踪与显式故障熔断降级机制，稳定运维智能体运行时系统。",
  "you enjoy runtime design, state machines, distributed coordination, safety boundaries, and difficult failure analysis.": "热爱运行时内核设计、状态机模式、分布式协作协同、安全边界防护，以及对隐蔽诡异故障的深度攻坚定位。",
  "this is systems engineering around model behavior, not a promise that adding an agent loop makes a product autonomous.": "这是围绕不确定模型行为展开的高可靠系统工程，绝非空谈“套上智能体循环就能自动实现产品全自主化”。",
  "Deterministic tool and state traces": "工具调用与状态机变迁的确定性全链路执行追踪日志",
  "Permission, sandbox, and injection controls": "基于最小权限原则的权限管理、沙箱隔离防护与防 Prompt 注入控制体系",
  "Termination, recovery, and evaluation evidence": "确定性终止收敛、异常故障自愈恢复与多步执行轨迹评测证据",
  "The route covers tools, MCP, loops, context, memory, graphs, orchestration, security, evaluation, runtimes, and observability.": "本路线全面覆盖工具协议、MCP、执行循环、上下文工程、记忆系统、图执行编排、多智能体协同、安全防御、轨迹评测、运行时架构与可观测性。",
  "provider-specific infrastructure, high-scale distributed operation, latency engineering, and production ownership with a team.": "特定大厂专有云原生基础设施、超大规模分布式高并发运维、极限低延迟性能调优与多人团队协同运维生产操盘。",
  "Complete the LLM and tool-interface baseline first. Then treat every agent claim as something the runtime must prove.": "请先完成 LLM 与强类型工具接口基座。在工程实现中，将所有关于智能体的能力宣称都视为必须由运行时代码严密证明的命题。",
  "Applied AI Engineer · LLM Engineer · AI Product Engineer": "应用型 AI 工程师 · LLM 工程师 · AI 产品研发工程师",
  "12 specialist lessons · 885 minutes": "12 门专项进阶课 · 885 分钟",
  "Software engineering plus LLM foundations": "现代软件工程全栈功底 + 大语言模型应用核心底座",
  "Design model-facing interfaces and structured contracts.": "设计直接面向大模型的提示词接口规范与结构化 JSON 契约约束。",
  "Ground behavior with context, retrieval, and tools.": "通过动态上下文装配、外挂知识检索与工具调用，让模型行为严格扎根客观事实。",
  "Build task evaluations before optimizing the feature.": "在进行任何功能微调与优化前，先建立可量化的端到端任务评测测试集。",
  "Control safety, cost, latency, caching, and fallbacks.": "系统级把控内容安全风控、Token 成本控制、端到端延迟优化、语义缓存与降级容灾方案。",
  "Release the complete feature with observable behavior.": "交付兼具完备可观测性、透明日志记录与健康度度量的完整落地功能。",
  "you want to connect product needs to model behavior and own the software around the model.": "渴望将真实产品业务需求无缝衔接到大模型能力，并亲手掌控包裹在大模型周边的全部核心软件工程系统。",
  "this is not foundation-model research or model training. The work begins where a model capability meets a real product constraint.": "这不是基础大模型的前沿算法研究或预训练。真正的工作始于大模型能力与现实产品硬约束发生碰撞的那一刻。",
  "Representative success and failure cases": "覆盖典型业务成功路径与极限边缘失败场景的对比用例集",
  "Quality, cost, and latency tradeoffs": "在生成质量、Token 成本与响应延迟三者之间的工程权衡调优方案",
  "Fallback, release, and rollback evidence": "容灾降级兜底方案、发布校验报告与快速安全回滚验证记录",
  "The route covers prompting, structured output, embeddings, context, RAG, tools, evaluation, cost, guardrails, production, gateways, and release.": "本路线全面覆盖提示词工程、结构化输出、Embedding 向量、上下文管理、RAG、工具扩展、评测体系、成本管控、护栏风控、生产网关与发布管理。",
  "product discovery, interaction design, real user research, domain regulation, and operating a feature under sustained traffic.": "产品机会挖掘、AI 原生人机交互设计、深度用户研究洞察、行业合规监管政策以及在海量长效流量下的功能实际运维。",
  "Start only after the LLM foundation check. The portfolio proof is the integrated behavior, not twelve completed pages.": "务必在完成 LLM 基础检测后再开启本路线。你的作品集证明是跑通的完整产品综合行为，而非简单浏览了 12 篇教程。",
  "AI Evaluation Engineer · AI Reliability Engineer · Machine Learning Site Reliability Engineer": "AI 评测工程师 · AI 可靠性工程师 · 机器学习站点可靠性工程师（ML SRE）",
  "12 specialist lessons · 750 minutes": "12 门专项进阶课 · 750 分钟",
  "Statistics, software testing, and production systems": "数理统计概率论、现代软件自动化测试理论与分布式生产系统架构",
  "Define evaluation sets, metrics, graders, and failure taxonomies.": "制定标准化评测集、评测度量指标、判分器（Graders）与系统失效分类学标准。",
  "Instrument model, agent, and serving behavior.": "对大模型推理、智能体决策以及推理服务化全链路进行深度埋点与行为监控。",
  "Build release gates, experiments, and regression detection.": "搭建自动化准入发布门禁、A/B 实验平台与系统性能/效果回归检测机制。",
  "Test load, degradation, recovery, and incident response.": "严密测试高并发压力负载、优雅降级策略、故障自愈容灾与应急响应预案。",
  "Connect evidence to rollout and operational decisions.": "让每一次灰度放量与生产运维决策，都建立在确凿可溯的量化评测证据之上。",
  "you enjoy statistics, adversarial testing, observability, release judgment, and learning from incidents.": "热爱数理统计分析、对抗性攻击渗透测试、系统可观测性架构、发布准入把控，并善于从线上故障复盘中汲取经验。",
  "this is broader than offline model accuracy. Reliability includes the application, runtime, infrastructure, and response process.": "这远比离线计算一个模型准确率更宏大深邃。系统可靠性贯穿于应用层、运行时、底层基础设施以及应急响应流程的每一个环节。",
  "Versioned cases and metric rationale": "带版本控制的评测用例全集与选定评估指标的严密数学理论依据",
  "Regression and rollout decisions": "自动化效果回归对比分析报告与关键发布放量决策依据文档",
  "Observed recovery and residual risk": "经受混沌工程检验的系统恢复实测记录与残留风险敞口分析",
  "The route covers model, LLM, and agent evaluation, observability, serving metrics, experiments, load, canary release, chaos, and SRE.": "本路线全面覆盖模型评测、LLM 与智能体评测、全链路可观测性、推理服务性能指标、实验设计、负载测试、金丝雀灰度、混沌工程与 SRE 生产实践。",
  "real on-call experience, organization-specific incident process, production traffic, compliance evidence, and cross-team release authority.": "真实生产值班（On-call）经验、企业内部特有的故障应急流程、真实海量并发流量应对、法律合规审计以及跨团队的全局发布裁决权。",
  "Close the statistics and production baseline first. Treat every release gate as a decision backed by evidence.": "请先完成数理统计与生产工程底座。将每一个上线发布门禁，都视为必须有详实数据证据支撑的严肃工程决策。",
  "Domain 01 · application systems": "领域 01 · AI 应用系统架构",
  "Move from the first model-facing interface to grounded behavior, evaluation, safeguards, and production operation. The application is the whole system around the model.": "从最基础的模型调用接口起步，贯穿事实扎根、系统评测、安全风控护栏与生产级高可用运维。所谓 AI 应用，就是围绕大模型构建的完整软件工程体系。",
  "12-lesson path · 780 minutes": "12 门专项课 · 780 分钟",
  "01 · interface": "01 · 接口设计",
  "02 · contracts": "02 · 契约规范",
  "03 · grounding": "03 · 知识扎根",
  "04 · retrieval": "04 · 检索增强",
  "05 · evidence": "05 · 事实评测",
  "06 · operation": "06 · 运维部署",
  "Follow every connected competency.": "循序渐进掌握每项关联核心能力。",
  "Domain 02 · engineering substrate": "领域 02 · 核心软件工程底座",
  "Coding agents reduce typing, not engineering judgment. Learn to steer tradeoffs across the application stack, data, architecture, security, reliability, and production operations.": "编程智能体减少的是机械按键敲击，而非工程判断力。全面掌握并驾驭应用全栈、数据资产、系统架构、安全风控、高可用性与生产运维的复杂技术权衡。",
  "13-lesson foundation path · 730 minutes": "13 门底座基础课 · 730 分钟",
  "01 · application": "01 · 应用全栈",
  "02 · data": "02 · 数据工程",
  "03 · architecture": "03 · 系统架构",
  "04 · assurance": "04 · 质量保证",
  "05 · operation": "05 · 生产运维",
  "Use the foundation path for sequence, or enter through the representative branch that matches the capability you need now.": "你可以按照底座路径循序渐进学习，也可以直接切入契合你当前亟需掌握的核心技能分支。",
  "Domain 03 · agent-assisted engineering": "领域 03 · 智能体辅助软件工程",
  "A coding agent is useful when the task, context, tools, feedback, and stop condition form a dependable harness. Learn to shape that system around real repository work.": "只有当任务目标、上下文边界、工具集、反馈回路与终止条件共同构成坚固可靠的治理框架时，编程智能体才能发挥真正威力。学会围绕真实代码库构建这套受控体系。",
  "16-lesson path · 900 minutes": "16 门实战课 · 900 分钟",
  "01 · frame": "01 · 界定边界",
  "02 · plan": "02 · 严密规划",
  "03 · harness": "03 · 治理框架",
  "04 · context": "04 · 上下文工程",
  "05 · feedback": "05 · 运行时反馈",
  "06 · verify": "06 · 严格检验",
  "07 · delegate": "07 · 隔离委派",
  "08 · improve": "08 · 持续精进",
  "Domain 04 · product judgment": "领域 04 · 产品技术判断力与交付",
  "Before implementation, decide what outcome matters, what evidence supports the work, which risk deserves attention, and how you will know the change helped.": "在动手写代码前，明确什么样的业务成果真正关键、有哪些事实证据支撑这一立项、哪些未知风险必须优先防范，以及如何用数据衡量每一次系统变更是切实有效的。",
  "8-lesson path · 550 minutes": "8 门核心课 · 550 分钟",
  "01 · outcome": "01 · 明确成果",
  "02 · observe": "02 · 深入观察",
  "03 · risk": "03 · 风险推演",
  "04 · slice": "04 · 敏捷切片",
  "05 · specify": "05 · 可执行规范",
  "06 · measure": "06 · 指标度量",
  "07 · stage": "07 · 分段发布",
  "08 · own": "08 · 反馈闭环",
  "About - AI Engineering from Scratch": "关于 · 从零构建 AI 工程",
  "AI / FROM SCRATCH": "从零构建 AI",
  "every published lesson": "所有已发布课程",
  "Every published lesson": "所有已发布课程",
  "Every phase": "所有阶段",
  "Home": "首页",
  "GitHub": "GitHub",
  "Report": "反馈",
  "Report / Suggest": "反馈 / 建议",
  "Projects": "实战项目",
  "Course catalog": "课程目录",
  "All projects": "所有项目",
  "All certifications": "所有认证专线",
  "Track": "认证专线",
  "Project": "实战项目",
  "Loading project…": "正在加载项目…",
  "Curriculum roadmap": "课程学习路线图",
  "404 · AI Engineering from Scratch": "404 · 从零构建 AI 工程",
  "Page not found": "页面未找到",
  "AI Engineering from Scratch · open source · free forever.": "从零构建 AI 工程 · 开源 · 永久免费。",
  "AI Engineering from Scratch": "从零构建 AI 工程",
  "FIG_000 · curriculum v1.0 · 2026": "FIG_000 · 课程 v1.0 · 2026",
  "from Scratch": "从零构建",
  "copy": "复制",
  "Claude": "Claude",
  "Cursor": "Cursor",
  "Codex": "Codex",
  "+ any SKILL.md agent": "+ 任何兼容 SKILL.md 的智能体",
  "Apple": "Apple",
  "Google": "Google",
  "Meta": "Meta",
  "OpenAI": "OpenAI",
  "NVIDIA": "NVIDIA",
  "IIT Bombay": "IIT Bombay",
  "University of Windsor": "University of Windsor",
  "&ldquo;Obsessed with the AI Engineering from Scratch repo.&rdquo;": "“彻底被《从零构建 AI 工程》这个项目吸引住了。”",
  "bar": "进度条",
  "···": "···",
  "Links resolve to the newest": "链接均指向最新的",
  "GitHub release": "GitHub Release 版本",
  "· rebuilt by CI from the lessons on every release ·": "· 每次发布均由 CI 基于课程自动重新构建 ·",
  "how it's made": "了解构建原理",
  "AI Engineering Learning Paths - AI Engineering from Scratch": "AI 工程学习路径 · 从零构建 AI 工程",
  "Most AI material teaches in scattered pieces. A paper here, a fine-tuning post there, a framework demo somewhere else. You can ship a chatbot without being able to explain its loss curve, or wire a tool to an agent without knowing what attention does inside the model calling it.": "大多数 AI 教程都是零碎分散的：这里是一篇论文解读，那里是一篇微调博客，别处又是一个框架演示。你上线了一个聊天机器人，却无法解释它的损失曲线；你给智能体挂接了一个工具，却说不清正在调用它的模型内部注意力机制究竟在做什么。",
  "This curriculum is the spine. Every algorithm gets written from raw math first, then run through the production library so you can see what the library was doing. By the time PyTorch shows up, you already know what it computes. Each lesson ends with a reusable artifact you keep: a prompt, a skill, an agent, or an MCP server.": "本课程就是串联一切的脊梁。每个算法都先从原始数学公式出发手写实现，然后再用生产级类库运行，让你彻底看清框架底层到底在做什么。当 PyTorch 出现时，你早已对它计算的内容了然于胸。每节课都以一个可复用产物结束：一个提示词、一个技能、一个智能体或一个 MCP 服务器。",
  "Maintained by": "维护者：",
  "Rohit Ghumare": "Rohit Ghumare",
  "github.com/cluster1900/ai-engineering-from-scratch-zh": "github.com/cluster1900/ai-engineering-from-scratch-zh",
  "or": "或",
  "Developer resources · AI Engineering from Scratch": "开发者资源 · 从零构建 AI 工程",
  "This is the machine-readable entry point for AI Engineering from Scratch. The curriculum is static and open source, with a read-only representation API for agents and developer tools. Start with": "这是《从零构建 AI 工程》的机器可读入口。本课程完全静态且开源，为智能体和开发者工具提供了只读表述 API。建议从",
  "llms.txt": "llms.txt",
  ", which maps the lessons to their canonical pages and raw Markdown sources.": "，它将各节课程映射到规范页面和原始 Markdown 源码。",
  "Stable resources": "稳定资源",
  "is the agent-oriented curriculum map.": "是面向智能体的课程路线图。",
  "lists canonical public URLs.": "列出规范的公开 URL。",
  "describes the read-only resource surface.": "描述只读资源体系。",
  "serves HTML or Markdown for a public navigation page selected by the": "根据所选参数为公开导航页面提供 HTML 或 Markdown：",
  "query parameter.": "查询参数。",
  "is the searchable human catalog.": "是面向人类学习者的可搜索课程目录。",
  "is the source of truth for lessons, code, quizzes, and reusable artifacts.": "是课程讲义、代码、测验和可复用产物的唯一权威数据源。",
  "Markdown negotiation": "Markdown 内容协商",
  "Requests for the homepage or major navigation routes with": "对首页或主要导航路由发起的请求，若带有",
  "receive the agent map with": "将接收到带有智能体映射表述的",
  ". Responses vary on": "。响应通过 Vary 头部基于",
  "so a cache cannot mix the HTML and Markdown representations.": "进行区分，因此缓存不会混淆 HTML 和 Markdown 表述。",
  "The representation API accepts": "表述 API 接受",
  "and": "与",
  ". Responses include": "。响应包含头部",
  "; HEAD returns the same metadata without a body. Unsupported representations and methods receive": "；HEAD 请求返回相同的元数据但不包含主体。不受支持的表述和方法将返回",
  "RFC 9457 problem details": "RFC 9457 错误详情规范",
  ". Missing pages retain HTML or Markdown recovery links for readers and agents, with problem details for other API clients.": "。对于不存在的页面，系统为读者和智能体保留 HTML 或 Markdown 恢复链接，并为其他 API 客户端提供错误详情。",
  "remains a compatible alias. Additive changes stay under": "保留作为兼容别名。增量变更保持在",
  "; breaking representation changes require a new versioned path. The API does not publish quota headers because it does not implement per-client rate limiting.": "之下；重大表述变更需使用新版本路径。该 API 不提供配额头部，因为未实施针对单个客户端的速率限制。",
  "MCP status": "MCP 状态",
  "The website does not currently expose a hosted MCP server or authenticated product API. The curriculum does teach how to build and operate MCP servers, and those lesson artifacts live in the repository. A remote Streamable HTTP MCP endpoint would require a separate product decision, authentication policy, and operational owner.": "本网站目前不提供托管的 MCP 服务器或需要鉴权的产品级 API。课程中确实讲授了如何构建和运行 MCP 服务器，这些课程产物都保存在仓库中。若要提供远程流式 HTTP MCP 端点，则需要独立的产品决策、鉴权策略和运维责任人。",
  "Agents": "智能体",
  "Contact · AI Engineering from Scratch": "联系我们 · 从零构建 AI 工程",
  "AI Engineering Glossary - AI Engineering from Scratch": "AI 工程术语表 · 从零构建 AI 工程",
  "Reference ledger · curriculum v1.0": "参考术语台账 · 课程 v1.0",
  "AI Engineering Glossary": "AI 工程术语表",
  "Precise working definitions for the systems you build. Start with the meaning, then use the examples, distinctions, and lesson links to turn vocabulary into judgment.": "为你构建的系统提供精准的工作定义。从核心概念出发，通过实例、区别对比和关联课程，将词汇转化为工程判断力。",
  "Each entry separates a term's working definition from why it matters in an AI system, how it appears in practice, and what engineers commonly confuse it with. Search by term, alias, or idea; narrow the ledger by learning area; then follow the linked course lesson or primary source when you need the full derivation. Every entry has a stable fragment link, so you can cite one definition directly without sending someone through the entire index.": "每个术语条目都明确区分了核心定义、在 AI 系统中的重要性、工程实战表现，以及工程师常犯的混淆。你可以按术语、别名或概念搜索；按学习领域筛选条目；需要完整推导时还可以跳转到对应的课程或原始文献。每个词条都有固定的锚点链接，方便你直接引用某一定义而无需翻阅整个索引。",
  "Terms indexed": "已收录术语",
  "Learning areas": "学习领域",
  "A-Z": "A-Z 索引",
  "Stable deep links": "稳定深度链接",
  "Search the ledger": "搜索术语台账",
  "Clear": "清空",
  "Learning area": "学习领域",
  "Jump to letter": "跳转至首字母",
  "Live reference": "实时参考",
  "Reference entries": "参考条目",
  "Loading reference entries...": "正在加载术语条目...",
  "JavaScript is needed for local filtering. Every definition remains available in the": "本地筛选需要启用 JavaScript。每个定义仍可直接在",
  "GitHub glossary source": "GitHub 术语表源码",
  "Show more": "展开更多",
  "Show all": "显示全部",
  "Roadmap - AI Engineering from Scratch": "学习路线图 · 从零构建 AI 工程",
  "Curriculum navigation": "课程导航",
  "From first principles to production AI.": "从第一性原理到生产级 AI。",
  "Twenty connected phases form one top-to-bottom dependency graph. Follow the route downward, illuminate the prerequisites behind any phase, and continue exactly where your local progress left off.": "20 个相互关联的阶段构成完整的自顶向下依赖图。顺着路径深入学习，随时点亮任意阶段的前置依赖，并在你的本地学习进度基础上继续前进。",
  "Your progress": "你的进度",
  "Phase 00": "阶段 00",
  "Recommended next": "推荐下一阶段",
  "Four graph zones": "四大图谱区域",
  "Jump down the map": "跳转到路线图下方",
  "Interactive learning map": "交互式学习路线图",
  "Select a node to illuminate its route. Click the selected node or blank space to return to the full graph.": "选择一个节点以高亮其学习路径。点击已选节点或空白区域可返回完整图谱。",
  "Use the arrow keys to move between phase nodes. Press Enter or Space to select a phase. Press Escape to clear the route.": "使用方向键在阶段节点间移动。按 Enter 或空格键选择阶段。按 Escape 键清除路径高亮。",
  "Find a phase": "查找阶段",
  "Back to full graph": "返回完整路线图",
  "Prerequisite route": "前置依赖路径",
  "Downstream unlocks": "后续解锁阶段",
  "Scroll down to follow the route · drag sideways across branches": "向下滚动沿路线探索 · 左右拖拽浏览分支",
  "Privacy · AI Engineering from Scratch": "隐私政策 · 从零构建 AI 工程",
  "Projects - AI Engineering from Scratch": "实战项目 · 从零构建 AI 工程",
  "PROJECTS · SIMPLE TO ADVANCED": "实战项目 · 从基础到进阶",
  "Build things people actually use.": "构建真正能投入实际使用的工程系统。",
  "Each project turns course lessons into a working artifact: a report generator, a memory server, a task queue, an agent. You build it stage by stage, a grader checks every stage, and a tutor walks you through it.": "每个项目都将课程知识转化为切实可用的产物：报告生成器、记忆服务器、任务队列或智能体。你按阶段逐步构建，评分器会检查每个阶段的代码，还有 AI 导师带你一步步前行。",
  "Start the first project": "开始第一个项目",
  "Submit your project": "提交你的项目",
  "HOW IT WORKS": "运作方式",
  "Three commands, one project": "只需三条命令，搞定一个项目",
  "Choose Python, Rust, TypeScript, or Go for the job. Core tests run offline; optional framework labs list their dependencies.": "自由选择 Python、Rust、TypeScript 或 Go。核心测试均可离线运行；可选框架实验均明确列出了所需依赖。",
  "Create your workspace": "创建工作区",
  "Copy the starter files. Each stub gives you the exact signature to implement.": "复制初始文件。每个桩代码都提供了需要实现的精确函数签名。",
  "Run the grader": "运行评分器",
  "Build one stage at a time. The grader checks your work and every earlier stage.": "逐个阶段进行构建。评分器会校验你当前的工作以及之前的所有阶段。",
  "Learn with the tutor": "与导师一同学习",
  "Want guidance? In Claude Code, work through each stage with hints and feedback.": "需要引导？在 Claude Code 中通过提示与反馈攻克各个阶段。",
  "THE LADDER": "项目阶梯",
  "Pick your level": "选择你的阶梯等级",
  "Five levels. Each adds one new kind of engineering. New projects join a level as they are written or submitted.": "五个等级。每个等级引入一种全新的工程能力。新项目在编写或提交后会加入对应等级。",
  "Show planned": "显示规划中的项目",
  "COMMUNITY": "社区项目",
  "Built something useful? Add it to the ladder.": "构建了有用的工具？欢迎加入项目阶梯。",
  "Community projects use the same layout as core ones: a": "社区项目与核心项目采用相同的结构：包含一个",
  ", stages with a lesson, a starter, and tests, plus a reference solution. They appear here with your GitHub handle.": "、与课程对应的阶段、初始代码和测试，以及参考实现。项目将带上你的 GitHub 用户名在此展示。",
  "Produces a real artifact, not a chat demo": "产出真实的工程工具，而非简单的对话演示",
  "Every stage has tests that pass offline, with no API key": "每个阶段都配有无需 API Key 即可离线通过的单元测试",
  "Independent evaluation fixtures and clear limits on what the score proves": "配备独立的评估夹具，并明确说明分数所能证明的能力边界",
  "Original implementations with links to official specs and research": "原创实现，并附有官方规范和学术论文的权威链接",
  "After copying, set": "复制代码后，将",
  "in": "在",
  "to": "中设置为",
  "before running the grader.": "，然后再运行评分器。",
  "Read the submission guide": "阅读项目提交指南",
  "Project - AI Engineering from Scratch": "实战项目 · 从零构建 AI 工程",
  "Certification Preparation - AI Engineering from Scratch": "认证备考 · 从零构建 AI 工程",
  "Anthropic": "Anthropic",
  "Claude Certification Curriculum": "Claude 认证课程体系",
  "Claude Certified Associate - Foundations": "Claude 认证专员 - 基础认证 (CCA-F)",
  "Claude Certified Associate - Foundations: Use Claude safely and effectively for business, research, analysis, and productivity workflows.": "Claude 认证专员 - 基础认证：安全且高效地将 Claude 应用于业务、研究、数据分析和生产力工作流。",
  "Study the Decisions, Not the Vocabulary": "掌握工程决策，而非死记词汇",
  "Choose the Smallest Surface That Can Carry the Work": "选择能够承载任务的最简交互界面",
  "Spend Capability Where Failure Is Expensive": "把高阶模型能力用在失败代价高昂的关键节点",
  "Turn a Request Into a Testable Contract": "将模糊需求转化为可测试的明确契约",
  "Put Each Fact in the Right Kind of Context": "将每个事实置于正确类型的上下文之中",
  "Validate the Claim, Not the Confidence": "校验实际论断，而非模型的自信程度",
  "Put Authority Around Capability": "为模型能力建立完备的权限边界",
  "Design the Handoff Before the Automation": "在自动化之前先设计好人机交接机制",
  "Ship a Week of Work, Not a Perfect Prompt": "交付一周成效的完整工程，而非单次完美的提示词",
  "Claude Certified Developer - Foundations": "Claude 认证开发者 - 基础认证 (CCD-F)",
  "Claude Certified Developer - Foundations: Build, integrate, secure, test, and ship Claude applications, agents, workflows, tools, and MCP servers.": "Claude 认证开发者 - 基础认证：构建、集成、加固、测试并交付 Claude 应用、智能体、工作流、工具以及 MCP 服务器。",
  "The Messages API Is a State Machine": "Messages API 本质上是一个状态机",
  "Structured Output Is an Untrusted Contract": "结构化输出是一份不可轻信的契约",
  "A Tool Loop Is Controlled Delegation": "工具调用循环本质上是受控的权限委托",
  "MCP Separates Capability From Host": "MCP 将能力供给与宿主环境彻底解耦",
  "The Agent SDK Is a Harness, Not Permission": "Agent SDK 是调度脚手架，而非越权许可",
  "Security Lives Outside the Prompt": "安全防护必须构筑在提示词之外",
  "Evals Turn Agent Behavior Into Engineering Evidence": "评估评测将智能体行为转化为可靠的工程证据",
  "Claude Code Scales Through Shared Constraints": "Claude Code 通过共享工程约束实现团队扩展",
  "Ship a Claude Application You Can Defend": "交付经得起实战检验与推敲的 Claude 应用",
  "Claude Certified Architect - Foundations": "Claude 认证架构师 - 基础认证 (CCA-F)",
  "Claude Certified Architect - Foundations: Make sound production tradeoffs across Claude Code, the Claude Agent SDK, the Claude API, and MCP.": "Claude 认证架构师 - 基础认证：在 Claude Code、Claude Agent SDK、Claude API 和 MCP 之间做出稳健的生产级架构权衡。",
  "Multi-Agent Orchestration and Delegation": "多智能体编排与权限委派",
  "Agent SDK Sessions, Subagents, and Context": "Agent SDK 会话机制、子智能体与上下文管理",
  "Tool Contracts, Errors, and Progressive Discovery": "工具契约、错误处理与渐进式发现",
  "Claude Code Memory, Rules, Skills, and CI": "Claude Code 记忆管理、规则配置、技能与 CI 集成",
  "Reliable Extraction, Batch, and Independent Reviewers": "高可靠信息提取、批处理与独立审查者机制",
  "Make Large Context Observable": "让超长上下文的状态与流动清晰可观测",
  "Defend One Architecture Across Six Contexts": "在六大业务场景中捍卫并验证统一架构",
  "Claude Certified Architect - Professional": "Claude 认证架构师 - 专业认证 (CCA-P)",
  "Claude Certified Architect - Professional: Own the full lifecycle of secure, observable, production-grade Claude systems from discovery to iteration.": "Claude 认证架构师 - 专业认证：全面负责安全、可观测、生产级 Claude 系统从需求调研到持续迭代的完整生命周期。",
  "Business Discovery, Requirements, and SLAs": "业务调研、需求分析与 SLA 服务等级目标",
  "End-to-End Architecture and Value Tradeoffs": "端到端系统架构与价值权衡",
  "RAG, Retrieval, and Data Pipelines": "RAG 检索增强生成与数据处理流水线",
  "Integration Protocols, Identity, and Least Privilege": "集成协议、身份认证与最小权限原则",
  "Production Observability, Latency, and Cost": "生产环境可观测性、时延与成本控制",
  "Enterprise Governance, Compliance, and Human Review": "企业级治理、合规要求与人机协同审查",
  "Stakeholder Communication, ADRs, and Lifecycle Ownership": "跨角色沟通、架构决策记录 (ADR) 与生命周期主权",
  "Architect Professional System Capstone": "专业级架构师综合系统实践大作业",
  "Agentic AI Foundation": "智能体 AI 基金会",
  "MCPA Certification Curriculum": "MCPA 认证课程体系",
  "A free, open-source path to the Model Context Protocol Associate exam, built by implementing MCP hosts, clients, servers, and tools against the 2026-07-28 specification.": "通向 Model Context Protocol Associate 认证的免费开源备考路径，严格依据 2026-07-28 官方规范手写实现 MCP 宿主、客户端、服务器与工具。",
  "Model Context Protocol Associate": "Model Context Protocol 认证专员 (MCPA)",
  "Model Context Protocol Associate: Prove you understand how the Model Context Protocol works: its hosts, clients, servers, and tools, the message flow and…": "Model Context Protocol 认证专员：证明你深入理解 MCP 的运行机制：宿主、客户端、服务器与工具，消息流转以及协议交互…",
  "The MCPA Blueprint Is a Study Budget, Not a Checklist": "MCPA 大纲是学习精力预算，而非死板的打勾清单",
  "Reading the MCP Specification": "如何研读 MCP 官方规范文档",
  "The Integration Problem MCP Solves": "MCP 真正解决的系统集成痛点",
  "The JSON-RPC Envelope": "JSON-RPC 消息封装格式",
  "The Stateless Core of MCP": "MCP 的无状态核心设计",
  "Telling a Modern MCP Server From a Legacy One": "辨别现代 MCP 服务器与过时遗留实现",
  "Hosts, Clients, and Servers: MCP's Process Topology": "宿主、客户端与服务器：MCP 的进程拓扑架构",
  "Discovering a Server and Negotiating What It Can Do": "服务发现与能力协商机制",
  "The Contract Inside a Tool Definition": "工具定义内部的参数与数据契约",
  "Reading a Server Manifest Like a Reviewer": "像代码审查员一样审阅服务器清单文件",
  "The Model Interaction Flow": "模型与工具的交互流程",
  "The Tools Primitive: Calling Actions and Reading Their Results": "工具原语：动作调用与执行结果读取",
  "Resources: Addressable Content for a Stateless Server": "资源原语：无状态服务器的可寻址内容",
  "Prompt Templates and Argument Completion": "提示词模板与参数自动补全",
  "Multi Round-Trip Requests and Elicitation": "多轮往返请求与交互式信息引出",
  "Deprecated, Not Removed: Roots, Sampling, and Logging": "已弃用但保留的机制：Roots、Sampling 与 Logging",
  "The Subscription Stream: Notifications, Progress, and Cancellation": "订阅数据流：事件通知、进度反馈与任务取消",
  "The Tool Invocation Lifecycle": "工具调用的完整生命周期",
  "Two Ways for a Request to Fail": "请求失败的两种模式与应对",
  "Transports and the HTTP Header Contract": "传输层协议与 HTTP 请求头规范契约",
  "Cache Freshness and Cursor-Based Pagination": "缓存新鲜度控制与基于游标的分页机制",
  "Long-Running Work and the Tasks Extension": "长耗时任务处理与 Tasks 协议扩展",
  "Trust Zones in an MCP Exchange": "MCP 交互过程中的信任边界与信任区划分",
  "Authorizing Access to an MCP Server": "MCP 服务器访问授权机制",
  "Proving a Client's Identity to an Authorization Server": "客户端向授权服务器证明自身身份",
  "Consent and Least Privilege": "用户授权同意与最小权限原则",
  "Risk and Safety Controls for MCP Tool Calls": "MCP 工具调用的风险控制与安全防护",
  "One Trace ID Ties Auditability to Observability": "用统一 Trace ID 串联审计跟踪与系统可观测性",
  "Every MUST Needs an Owner": "规范中的每项 MUST 强制要求都必须有明确责任人",
  "Choosing MCP's Shape for the Job": "因地制宜选择最适宜的 MCP 架构形态",
  "The Extensions Framework": "MCP 扩展框架体系",
  "Interactive Interfaces Inside the Conversation": "对话内部的嵌入式交互界面",
  "Finding, Routing To, and Trusting a Server": "服务器的发现、路由寻址与可信度校验",
  "Reading One MCP Exchange End to End": "端到端完整剖析单次 MCP 交互流程",
  "HOW THIS WORKS": "课程运作模式",
  "Learn. Build. Decide under pressure.": "学原理 · 亲手构建 · 在高压下做出正确工程决策。",
  "Learn the mechanism": "理解底层运行机制",
  "Study the concepts behind the blueprint instead of memorizing product vocabulary.": "深入研习考试大纲背后的核心计算机原理，而非死记硬背产品专有术语。",
  "Build the system": "亲手构建实战系统",
  "Use labs and artifacts to make architecture, tooling, evaluation, and safety decisions concrete.": "借助实验课与产物文件，将架构选型、工具集成、评测评估与安全决策落地为切实可运行的代码。",
  "Practice the judgment": "锤炼工程决策力",
  "Use original scenarios, timed mocks, and domain feedback to find your weak decisions.": "通过原创业务场景、限时模拟题与领域反馈，准确定位自己在系统设计中的薄弱环节。",
  "This is an independent, open-source learning resource. It is not an official exam, is not affiliated with or endorsed by any certification provider, and cannot guarantee a passing result. Registration, eligibility, fees, and official scoring remain with each exam provider.": "本站是一套独立的开源学习资源，并非官方考试，未获得任何认证机构的从属授权或背书，亦无法保证考试通过。考试注册、报考资格、费用与官方成绩均由各认证机构独立全权负责。",
  "Certification Track - AI Engineering from Scratch": "认证学习专线 · 从零构建 AI 工程",
  "CERTIFICATION TRACK": "认证专线",
  "Loading this independent study path, its ordered lessons, and original practice.": "正在加载该独立学习路线、排序课程与原创实战练习。",
  "EXAM BLUEPRINT": "考试知识大纲",
  "Domain weighting": "领域权重分配",
  "Weights describe the official blueprint. Lesson coverage shows where this path trains each decision.": "权重数据对应官方考纲要求。课程覆盖范围展示了本路线在哪些章节训练各项关键决策。",
  "LEARNING PATH": "学习路径",
  "Lessons in order": "按序学习课程",
  "Completion is stored only in this browser. Shared course lessons count everywhere they appear.": "完成状态仅存储在当前浏览器本地。公共课程进度在所有出现的地方均同步生效。",
  "OPTIONAL EXTENSIONS": "进阶拓展选修",
  "Go deeper": "深度进阶",
  "These existing course lessons add context and practice. They are optional and do not count toward required track progress.": "这些现有课程能够补充更多背景知识与实战练习。它们属于选修内容，不计入专线核心必修进度。",
  "READINESS": "备考就绪度检验",
  "Diagnostics and mocks": "诊断测试与模拟考核",
  "Practice results are percentages for this course, not official scaled exam scores.": "实操练习得分仅为本课程的掌握百分比，不代表官方考卷的标准化换算成绩。",
  "PACE YOURSELF": "自主掌握学习节奏",
  "Study plans": "推荐备考计划",
  "This community curriculum is not affiliated with, endorsed by, sponsored by, or authorized by the certification provider. It teaches the public blueprint and practical skills, but it does not reproduce protected exam questions, issue a credential, determine eligibility, or guarantee a passing result.": "本社区课程并非认证机构官方附属、背书、赞助或授权项目。课程专注于讲授公开大纲背后的实战技能，绝不泄露受保护的考试原题，不颁发官方凭证，不判定报考资格，亦不承诺考试通过率。",
  "Practice Assessment - AI Engineering from Scratch": "模拟实战评估 · 从零构建 AI 工程",
  "Loading practice assessment...": "正在加载模拟实战评估...",
  "Independent practice": "独立实战演练",
  "This original practice is not affiliated with, endorsed by, sponsored by, or authorized by the certification provider. Results are course percentages, not official certification scores.": "本套原创练习题与任何认证厂商无关，未获得其授权或背书。测试结果为本课程掌握度百分比，非官方认证标准分。",
  "Practice stays in your browser.": "实操答题记录完整保留在你的浏览器本地。",
  "Lesson - AI Engineering from Scratch": "课程学习 · 从零构建 AI 工程",
  "Change theme": "切换主题",
  "Theme": "主题",
  "System": "跟随系统",
  "Light": "浅色",
  "Dark": "深色",
  "My Highlights": "我的划线笔记",
  "Follow @rohitg00": "关注 @rohitg00",
  "Maintained by Rohit Ghumare and contributors. Run on your own machine.": "由 Rohit Ghumare 与贡献者维护。在你自己的机器上运行。",
  "Every lesson across all {n} phases. Search, filter, sort.": "全部 {n} 个阶段的每一节课。搜索、筛选、排序。",
  "All content": "全部内容",
  "All progress": "全部进度",
  "Not done": "未完成",
  "Filter by content status": "按内容状态筛选",
  "Filter by your progress": "按学习进度筛选",
  "Practice": "实战练习",
  "Interviews": "面试题库",
  "Landscape": "生态全景",
  "Cheat Sheets": "速查手册",
  "Compare": "对比指南",
  "Playground": "在线演练场",
  "Skills": "技能库",
  "What's New": "最新动态",
  "Manuals": "技术手册",
  "Highlights": "划线笔记",
  "How to Learn": "学习指南",
  "Progress": "学习进度",
  "Paths": "学习路径"
};
  var dictionaries = { zh: DEFAULT_ZH };
  var pending = {};
  var active = 'en';
  var touched = false;
  var request = 0;
  var observer = null;

  function preload(lang, dict) {
    var table = dict && typeof dict === 'object' && dict.strings && typeof dict.strings === 'object' ? dict.strings : dict;
    if (table && typeof table === 'object') dictionaries[lang] = table;
    else delete dictionaries[lang];
  }

  function dictionaryFor(lang) {
    if (!lang || lang === 'en') return null;
    var dict = dictionaries[lang];
    return dict && typeof dict === 'object' ? dict : null;
  }

  function loadDictionary(lang, done) {
    if (!lang || lang === 'en' || Object.prototype.hasOwnProperty.call(dictionaries, lang)) {
      done(dictionaryFor(lang));
      return;
    }
    if (pending[lang]) {
      pending[lang].push(done);
      return;
    }
    pending[lang] = [done];
    root.fetch(TRANSLATIONS_BASE + encodeURIComponent(lang) + '/ui.json')
      .then(function (response) {
        if (!response.ok) throw new Error('missing');
        return response.json();
      })
      .then(function (json) { preload(lang, json); }, function () {})
      .then(function () {
        var callbacks = pending[lang] || [];
        delete pending[lang];
        for (var i = 0; i < callbacks.length; i++) callbacks[i](dictionaryFor(lang));
      });
  }

  function lookup(dict, key) {
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    var numbers = [];
    var template = key.replace(NUMBER, function (number) { numbers.push(number); return '{n}'; });
    if (!numbers.length || !Object.prototype.hasOwnProperty.call(dict, template)) return null;
    return String(dict[template]).replace(/\{n\}/g, function () { return numbers.shift() || ''; });
  }

  function translateText(text, dict) {
    if (!dict) return text;
    var source = String(text);
    var lead = source.match(/^\s*/)[0];
    var core = source.slice(lead.length);
    var trail = core.match(/\s*$/)[0];
    core = core.slice(0, core.length - trail.length);
    if (!core) return source;
    var value = lookup(dict, core.replace(/\s+/g, ' '));
    return value === null ? source : lead + value + trail;
  }

  function matches(el, selector) {
    return !!(el && el.nodeType === 1 && typeof el.matches === 'function' && el.matches(selector));
  }

  function eligible(el) {
    var inArticle = false;
    var allowedInside = false;
    for (var node = el; node && node.nodeType === 1; node = node.parentNode) {
      if (SKIP_TAGS[node.nodeName] || matches(node, SKIP_SELECTOR)) return false;
      if (matches(node, ARTICLE_ALLOW_SELECTOR)) allowedInside = true;
      if (matches(node, ARTICLE_SELECTOR)) inArticle = true;
    }
    return !inArticle || allowedInside;
  }

  function record(node) {
    if (!records) return null;
    var rec = records.get(node);
    if (!rec) {
      rec = { text: null, attrs: {} };
      records.set(node, rec);
    }
    return rec;
  }

  function applyText(node, dict) {
    var rec = record(node);
    if (!rec) return;
    var current = node.nodeValue;
    if (!rec.text || current !== rec.text.out) rec.text = { orig: current, out: current };
    var out = dict ? translateText(rec.text.orig, dict) : rec.text.orig;
    if (out !== current) node.nodeValue = out;
    rec.text.out = out;
    markDirection(node);
  }

  function translated(node) {
    var rec = records && records.get(node);
    return (rec && rec.text && rec.text.out !== rec.text.orig) || RTL_TEXT.test(node.nodeValue);
  }

  function setEnglish(el, on) {
    if (on) {
      el.setAttribute('lang', 'en');
      el.setAttribute('dir', 'ltr');
      el.setAttribute(ENGLISH, '');
    } else {
      el.removeAttribute('lang');
      el.removeAttribute('dir');
      el.removeAttribute(ENGLISH);
    }
  }

  function wholeEnglish(el) {
    var walker = root.document.createTreeWalker(el, 5, null, false);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === 1 ? node.hasAttribute('lang') : translated(node)) return false;
    }
    return true;
  }

  function dissolve(island) {
    if (island.nodeName === 'BDI') {
      while (island.firstChild) island.parentNode.insertBefore(island.firstChild, island);
      island.parentNode.removeChild(island);
      return;
    }
    setEnglish(island, false);
    var walker = root.document.createTreeWalker(island, 4, null, false);
    var texts = [];
    var node;
    while ((node = walker.nextNode())) texts.push(node);
    for (var i = 0; i < texts.length; i++) markDirection(texts[i]);
  }

  function markDirection(node) {
    var parent = node.parentNode;
    if (!parent || parent.nodeType !== 1) return;
    var island = parent.closest('[' + ENGLISH + ']');
    if (!RTL[active] || translated(node)) {
      if (island) dissolve(island);
      return;
    }
    if (!LATIN.test(node.nodeValue) || island || parent.hasAttribute('dir')) return;
    var scope = parent.closest('[lang]');
    if (scope && scope !== root.document.documentElement) return;
    if (BOX.test(root.getComputedStyle(parent).display)) return;
    if (wholeEnglish(parent)) {
      setEnglish(parent, true);
      return;
    }
    var wrapper = root.document.createElement('bdi');
    setEnglish(wrapper, true);
    parent.insertBefore(wrapper, node);
    wrapper.appendChild(node);
  }

  function applyAttr(el, name, dict) {
    if (!el.hasAttribute(name)) return;
    var rec = record(el);
    if (!rec) return;
    var current = el.getAttribute(name);
    var slot = rec.attrs[name];
    if (!slot || current !== slot.out) slot = rec.attrs[name] = { orig: current, out: current };
    var out = dict ? translateText(slot.orig, dict) : slot.orig;
    if (out !== current) el.setAttribute(name, out);
    slot.out = out;
  }

  function applyElement(el, dict) {
    if (!eligible(el)) return;
    for (var i = 0; i < ATTRS.length; i++) applyAttr(el, ATTRS[i], dict);
  }

  function applyNode(node, dict) {
    if (node.nodeType === 3) {
      if (eligible(node.parentNode)) applyText(node, dict);
    } else if (node.nodeType === 1) {
      applyElement(node, dict);
    }
  }

  function applyTree(rootNode, dict) {
    if (!rootNode) return;
    applyNode(rootNode, dict);
    if (rootNode.nodeType !== 1 && rootNode.nodeType !== 9 && rootNode.nodeType !== 11) return;
    var doc = rootNode.ownerDocument || rootNode;
    var walker = doc.createTreeWalker(rootNode, 5, null, false);
    var node;
    while ((node = walker.nextNode())) applyNode(node, dict);
  }

  function applyDir(lang) {
    if (typeof root.AIFS_applyLangDir === 'function') {
      root.AIFS_applyLangDir(lang);
      return;
    }
    root.document.documentElement.lang = lang;
    root.document.documentElement.dir = RTL[lang] ? 'rtl' : 'ltr';
  }

  function setLanguage(lang) {
    var sequence = ++request;
    loadDictionary(lang, function (dict) {
      if (sequence !== request) return;
      active = lang || 'en';
      if (!dict && !touched) return;
      touched = true;
      applyTree(root.document.body, dict);
      if (dict) applyDir(active);
      observe();
    });
  }

  function observe() {
    if (observer || typeof MutationObserver !== 'function') return;
    observer = new MutationObserver(function (mutations) {
      var dict = dictionaryFor(active);
      if (!dict) return;
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === 'childList') {
          for (var j = 0; j < m.addedNodes.length; j++) applyTree(m.addedNodes[j], dict);
        } else if (m.type === 'characterData') {
          if (eligible(m.target.parentNode)) applyText(m.target, dict);
        } else if (m.type === 'attributes') {
          if (eligible(m.target)) applyAttr(m.target, m.attributeName, dict);
        }
      }
    });
    observer.observe(root.document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS
    });
  }

  function currentLang() {
    if (typeof root.AIFS_currentLang === 'function') return root.AIFS_currentLang();
    var fromQuery = '';
    try { fromQuery = new URLSearchParams(root.location.search).get('lang') || ''; } catch (_) {}
    if (fromQuery) return fromQuery;
    try { return root.localStorage.getItem('lang') || 'zh'; } catch (_) { return 'zh'; }
  }

  function start() {
    if (root.AIFS_UI_STRINGS && typeof root.AIFS_UI_STRINGS === 'object') {
      for (var lang in root.AIFS_UI_STRINGS) {
        if (Object.prototype.hasOwnProperty.call(root.AIFS_UI_STRINGS, lang)) preload(lang, root.AIFS_UI_STRINGS[lang]);
      }
    }
    root.document.addEventListener('aifs:lang', function (event) {
      setLanguage(event.detail && event.detail.lang);
    });
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { setLanguage(currentLang()); }, { once: true });
    } else {
      setLanguage(currentLang());
    }
  }

  var api = {
    translateText: translateText,
    dictionaryFor: dictionaryFor,
    loadDictionary: loadDictionary,
    preload: preload,
    currentLang: currentLang,
    setLanguage: setLanguage,
    TRANSLATIONS_BASE: TRANSLATIONS_BASE,
    ATTRS: ATTRS,
    SKIP_SELECTOR: SKIP_SELECTOR,
    ARTICLE_ALLOW_SELECTOR: ARTICLE_ALLOW_SELECTOR,
    NUMBER: NUMBER,
    DEFAULT_ZH: DEFAULT_ZH
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.AIFSUiI18n = api;

  if (root.document && typeof root.document.createElement === 'function' && typeof root.fetch === 'function') start();
})(typeof window !== 'undefined' ? window : globalThis);
