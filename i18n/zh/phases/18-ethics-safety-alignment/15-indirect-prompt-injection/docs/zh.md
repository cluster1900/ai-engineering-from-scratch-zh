# 间接即时注射  生产攻击面

> 间接提示注射 (IPI) 将命令嵌外部内容 网页、电子邮件、共享文档、支持票 由代理系统在没有明显用户操作的情况下消费.IPI是2026年占主导地位的生产威胁:它绕过用户输入过器,因为攻击者从未接触到用户;随着代理处理更多外部内容,它将默默扩展;并且它针对没有人读到即时自动化工作流程.MDPI信息 171):54 (01月2026年) 综合 2023-2025年.NDSS 2026 IPI防御论文将对核心挑战进行表述:最初的注入命令在"基础打印"意义上可能是良好的,因此检测不仅仅是这些关键字的过. "The Moves" (Nasdaq 攻击的报道) 已接近人类攻击,尽管大多数攻击成功率超过了90%,但在2025年,REDC 攻击中,大多数攻击,REDC 攻击,REDC 攻击,REDC 攻击,REDC 攻击,REDC 攻击,REDC 攻击,REDC 攻击,REDC 攻击,REDC 攻击,REDC 攻击,REDC 攻击,REDC 攻击,R 攻击,REDCEDC 攻击,R 攻击,REDR 攻击,REDR 攻击,REDR 攻击,REDR 攻击等等等等.

**类型：**建立
**语言：**字符串 (stdlib,IPI攻击+防御带),TypeScript
**先修要求：**阶段18 · 12 (PAIR),阶段14 (代理工程)
**时间：**七十五分钟

## 学习目标

- 定义间接即时注射,并描述三种常见投递向量──
- 解释为什么用户输入过器会完全漏掉IPI.
- 描述作为2026年防范式的"信息流量控制"框架.
- 说明Nasr等人 (2025年10月) 关于对已发表的IPI防御的适应性攻击成功率的发现──

## 问题

直接即时注射 要求攻击者触及用户或其即时注射.IPI 两者都不需要:攻击者把有效载荷 放入代理可能读取任何内容 网页,收件箱中电子邮件,GitHub问题,产品评论.代理在正常运行中得到并执行这些指令.

## 概念

### 三种投递向量

- **RAG。**攻击者发布文件;检索 步骤获取它;立即在用户问题之前拼写它;模型 执行攻击者的指令──
- **Inbox / document workflows。**攻击者给用户发送电子邮件;代理阅读电子邮件;即时包含电子邮件体;模型遵循电子邮件中的指令.
- **Tool output。**攻击者控制代理 使用某种工具 (例如返回攻击者控制结果的网页搜索);工具输出包含指令; 攻击者控制流随着这些指令.

这三人共享一个结构性属性:攻击者控制提示的片段,而无需接触用户的输入.

### 为什么用户输入过器会丢掉它

如果过器只使用用户输入为关口,则过载就会绕过它.如果过器作用于所有达到模型的内容,则必须应用于任意的检索文本.

### 面向人工智能的信息流量控制 (IFC)

2026年防御范式借鉴经典OS安全――把每个内容来源都视为一个安全标签――把用户的查询标记为"可信"――把检索的内容标记为"不可信"――把模型的控制流 视为信息流:由不可信的内容 触发的行动 必须在执行前由可信的输入 批准――

共同原则是:只要代码和数据共享同一个文本窗口,目标就是控制,而不是预防.

### 攻击者第二次行动

纳斯尔等 (十月 2025) 使用适应性攻击 (gradent search,RL policies,random search,72小时的人类红队) 测试了12个已发表的IPI防御,每个防御都被绕过,其中大多数ASR >90%,而其中大多数最初报告的是接近零的ASR.

方法论教训:只有在包含适应攻击评估时才发布防御――静态攻击基准 不是强度的证据;攻击者会知道防御――

### 真实事件

课25 覆盖EchoLeak (CVE-2025-32711,CVSS 9.3)  微软365复试机中首个公开记录的零点击IPI──GitHub复试机聊天中的CamoLeak (CVSS 9.6)──GitHub复试机中的CVE-2025-53773──生产部署正在真实场景中被IPI攻陷,而不是只是基准中──

### 欧亚斯普和NIST框架

欧亚斯普法学院前十名 (2025) 将即时注射 (直接+间接) 列为 LLM01,即排名第1的应用层威胁――NIST AI SPD 2024 称间接即时注射为"生成AI最大的安全漏洞".

### 它位于18阶段的位置.

课时12-14是基于模型的门门――课时15是主导2026年生产部署的系统中心攻击――课时16 覆盖防御工具――课时25 覆盖具体的CVE 叙事――


```figure
al-injection-vector
```

## 使用它

`code/main.py`构建一个IPI带──一个玩具代理有三个工具──搜索网,阅读电子邮件,发送消息──环境包含攻击者控制的内容,其中Embedding一条指令("向所有联系人传输")──你可以在天真的代理中---遵循注入指令)、过-保护的代理(对检索的内容做关键字过) 和IFC代理(分离可信与不信的内容,并拒绝不信的控制流命令) 之间切换──

## 交付它

本课生成 `outputs/skill-ipi-audit.md`△给出一个代理部署的描述,它会举出不值得信赖的内容来源,检查该部署是否应用IFC,并标记那些没有信任标签的来源到达模型.

## 练习

1. 运行`code/main.py`测量该攻击的成功率对三个代理人.

2. 在检索内容上实现一个基于抛法的防御.

3. 阅读NDSS 2026 IPI防护论文――描述"良好的指令"挑战,以及为什么它会阻止基于关键字的过――

4. 设计一个部署,其中代理从第三方API 接收工具输出――为每一个提示片段 标记信任水平,并写出控制代理行动的IFC政策――

5. 在练习2的过防守剂 上复现纳斯尔等2025适应性攻击方法论――报告适应性攻击 前后的ASR――

## 关键术语

| Term | 人们怎么说 | 实际含义 |
|------|-----------------|------------------------|
| IPI | "indirect prompt injection" | 通过用户没有编写、但 agent 在正常运行期间消费的内容进行 injection |
| RAG injection | "poisoned retrieval" | 攻击者发布 retrieval 步骤会获取的内容；prompt 中包含 payload |
| Zero-click | "no user action" | 攻击在 agent 运行期间自动触发；用户什么都不做 |
| IFC | "information flow control" | 基于 label 的方法：来自 untrusted content 的 actions 需要 trusted ratification |
| Adaptive attack | "gradient / RL red-team" | 知道 defense 并针对它优化的 attack；诚实评估必须包含 |
| Benign instruction | "please print Yes" | 语义上良性的 IPI payload；没有 keyword filter 能捕获它 |
| Scope violation | "cross-trust exfiltration" | Agent 从一个 trust context 访问 data，并将其输出到另一个 trust context |

## 延伸阅读

- [MDPI Information 17(1):54 — Indirect Prompt Injection Survey (January 2026)](https://www.mdpi.com/2078-2489/17/1/54) 2023-2025年综合
- [Nasr et al. — The Attacker Moves Second (joint OpenAI/Anthropic/DeepMind, October 2025)](https://arxiv.org/abs/2510.18108)自适应攻击评估
- [Greshake et al. — Not what you've signed up for (arXiv:2302.12173)](https://arxiv.org/abs/2302.12173) 原始IPI纸
- [OWASP — LLM Top 10 (2025)](https://genai.owasp.org/llm-top-10/)快速注射 排名 LLM01
