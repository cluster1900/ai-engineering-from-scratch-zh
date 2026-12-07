# 来源

> 本手册按权威程度对信息来源排序，以我们自己的实测记录为最高优先级，本页列出每一类来源以及各章节从中取用的内容。

这里的排序与[本手册的编写方式](#s-ref-how-this-manual-was-made)一致。当两个来源冲突时，以排名更高的为准，正文也会明确说明。所有来源均在 2026-11-12 阅读或记录，即 Agent Substrate v1.0.0 发布一周后。

## 按权威度排序的来源 {#s-ref-sources-the-ranked-sources}

| 排名 | 来源 | 手册从中取用什么 |
|---|---|---|
| 1 | 我们在四台机器、六个集群上的实测记录：五个运行 Agent Substrate v1.0.0，一个运行 kagent v1.0.0 自带的 Substrate 发行版。其中两个运行 agentgateway v1.7.0 | 每一段代码清单，以及每个以“我们实测”开头的段落中的数字 |
| 2 | 发布标签 v1.0.0 处的 Agent Substrate 源码 | 每个默认值、状态、标志和机制，以及各参考表 |
| 3 | 同一标签处的 Agent Substrate 文档 | 安装步骤、升级顺序，以及我们未实测的文档记载行为 |
| 4 | GitHub 上的 Agent Substrate issue 与 pull request | 已知故障、功能限制以及某项特性的演进历史 |
| 5 | 标签 v1.0.0 处的 kagent 源码 | 会话如何映射为 actor，以及 kagent 写入的出站策略 |
| 6 | 标签 v1.7.0 处的 agentgateway 源码 | agentgateway 数据面上的 Substrate 策略实现 |
| 7 | 某一提交处的 Agent Executor 源码与文档，先在无模型下构建运行，再在 CPU 上配合小型开源模型运行 | [第 7.5 节](#s-agent-executor)中任务如何转化为 actor |

我们有意将实测记录排在源码之前。源码说明系统原本设计要做什么，而一次运行则展示它在真实集群上配合发布版本的计时器、镜像和安装器实际做了什么。凡是实测结果与文档矛盾之处，正文都会同时报告双方。

## 第 1 级：我们的实测记录 {#s-ref-sources-rank-1-our-recorded-runs}

共二十四组实验，每组的脚本和原始输出都保存在[采集目录](manuals/agent-substrate-101/capture/lab)。[本手册的编写方式](#s-ref-how-this-manual-was-made)介绍了实验机器和方法。

| 实验 | 记录的内容 | 用于章节 |
|---|---|---|
| A，从源码快速起步 | 每个安装步骤的耗时秒数，以及 buildx 报错 | 第 2 部分、[8.3](#s-symptom-cause-fix) |
| B，生命周期 | 无请求静置 900 s，随后执行挂起、恢复、崩溃和回退 | 第 1 部分、第 3 部分 |
| C，恢复时间与内存大小 | 持有 0 至 1,000 MiB 的 actor 从节点和从存储桶恢复与挂起的耗时，以及磁盘占用 | 第 3 部分、[8.1](#s-postgres-and-the-object-store) |
| D，持久性 | 快照计时器、节点副本丢失、`atelet` 重启以及节点重启 | 第 3 部分、[8.2](#s-when-a-dependency-is-down) |
| E，依赖中断 | Postgres、`ate-api-server` 和 Kubernetes API server 分别不可用时每秒一次的探测请求 | [1.2](#s-one-request-from-client-to-actor)、[8.2](#s-when-a-dependency-is-down) |
| F，出站控制 | 两种数据面上的默认拒绝、允许主机、TLS 拦截、透传与凭据注入 | 第 6 部分 |
| G，数据面对比 | 从发布镜像安装，以及 Envoy 与 agentgateway 各自的资源清单 | 第 2 部分、第 6 部分、[7.2](#s-agentgateway) |
| I，容量与暂存 | worker 池满载以及请求暂存演示 | 第 4 部分 |
| J，沙箱内进程死亡 | 进程正常退出以及被内核因内存耗尽终止 | [3.5](#s-crashed-and-revertactor)、[8.3](#s-symptom-cause-fix) |
| K，kagent | 按文档安装 kagent、98 轮对话、并发轮次，以及仅文件快照保留的内容 | [7.1](#s-kagent-on-substrate) |
| L，补齐空白 | 第一台虚拟机上的 microVM 沙箱类、第二台虚拟机（16 vCPU、23 GB）双 worker 节点集群上的节点停止，以及节点重启后 worker 的恢复 | [4.2](#s-sandbox-classes)、[4.3](#s-placement)、[3.5](#s-crashed-and-revertactor)、[8.2](#s-when-a-dependency-is-down) |
| M，Apple 芯片 | 在笔记本电脑上从发布镜像安装并测试三种内存规模的 actor | 第 2 部分、第 3 部分 |
| N，综合演示 | 在第二台虚拟机（16 vCPU、31 GB）的独立安装上运行空闲挂起器、有状态智能体、工具沙箱和故障演练 | 第 9 部分 |
| P，节点停止 | 双 worker 节点集群上的 13 个场景：故障期间与恢复后的回退、从标签抢救、异步挂起的 actor、运行中的 actor，以及节点归来 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives)、[3.5](#s-crashed-and-revertactor)、[4.3](#s-placement)、[8.2](#s-when-a-dependency-is-down) |
| Q，网络核验 | 第二台虚拟机（16 vCPU、23 GB）上的八项核验：agentgateway 上的依赖中断、移除规则后的复用连接、经由 TLS 出站访问模型网关、出站日志级别、用挂起切断连接、修改 Secret、路由器端口以及 CPU 上限 | [4.1](#s-workerpool)、第 6 部分、[7.2](#s-agentgateway)、[8.2](#s-when-a-dependency-is-down) |
| R，Agent Executor | 在 Agent Substrate v1.0.0 上安装其 HEAD 提交、观察各对象对应的底层资源、测量生命周期耗时，并记录文档与实测的分歧 | [7.5](#s-agent-executor) |
| S，真实模型 | 在 CPU 上运行小型开源模型，测试 kagent 轮次，并完成五项 Agent Executor 后续验证：模型调用、示例智能体镜像、成功克隆、任务下的 worker 丢失以及 v0.3.1 发布版 | [7.1](#s-kagent-on-substrate)、[7.5](#s-agent-executor) |
| T，节点排空与集群外存储桶 | 在第二台虚拟机（16 vCPU、23 GB）上进行五次单 worker 节点排空、另一节点满载时的节点停止，以及加延迟和中断测试的集群外存储桶 | [4.3](#s-placement)、[8.1](#s-postgres-and-the-object-store)、[8.2](#s-when-a-dependency-is-down) |
| U，外部 Postgres、升级与规模 | 第一台虚拟机上使用集群外 Postgres 及其断联测试、一次从 v1.0.0-rc.3 到 v1.0.0 的升级，以及单节点最多 10,750 条 actor 记录下的突发恢复 | [1.1](#s-what-substrate-does-and-what-it-leaves-to-you)、[4.5](#s-sizing-a-pool)、[8.1](#s-postgres-and-the-object-store)、[8.4](#s-upgrade-and-stale-advice) |
| X，跨机存储桶与 Postgres | 第二台虚拟机（16 vCPU、23 GB）上带 TLS、限速和延迟的存储桶循环测试、持有数据 actor 下的两次存储桶中断、使用另一台虚拟机上 Postgres 的安装及两次数据库中断 | [4.4](#s-request-parking)、[8.1](#s-postgres-and-the-object-store)、[8.2](#s-when-a-dependency-is-down)、[8.3](#s-symptom-cause-fix) |
| W，轮次边界与活跃命令 | 限定 kagent 轮次的两项设置，以及 Agent Executor 的补充验证：命令执行中丢失 worker、工作区的 skills 与 MCP 服务器、使用自带提示词和仓库的官方示例，以及克隆与智能体镜像的复测 | [7.1](#s-kagent-on-substrate)、[7.5](#s-agent-executor) |
| Y，复测、回滚与 v0.6.0 | 第一台虚拟机上内置 Postgres 的三次中断及 `ate-api-server` 和 Kubernetes API server 各一次中断、第二次 v1.0.0-rc.3 到 v1.0.0 升级与回滚，以及 v0.6.0 安装后的直接升级、重装与 Agent Executor v0.3.1 验证 | [4.3](#s-placement)、[7.5](#s-agent-executor)、[8.2](#s-when-a-dependency-is-down)、[8.4](#s-upgrade-and-stale-advice) |
| Z，单节点高并发突发 | 第一台虚拟机上以每次 50 个的步长将池扩容至 300 个 worker，测试 150、200 和 300 并发恢复、单个 worker 内部恢复耗时、各组件 CPU 用量，以及 1 至 4 个 `ate-api-server` 和路由器副本 | [1.1](#s-what-substrate-does-and-what-it-leaves-to-you)、[4.5](#s-sizing-a-pool)、[8.2](#s-when-a-dependency-is-down)、[8.3](#s-symptom-cause-fix) |
| V，逐项核验 | 第一台虚拟机上的十二项核验：全零内存、Python 运行时、同时恢复、保真度、模板、访问策略、actor JWT、预览特性、进程退出以及请求期间挂起 | 第 3 部分、[4.4](#s-request-parking)、[4.5](#s-sizing-a-pool)、第 5 部分、[8.5](#s-limits-at-v1-0-0) |

## 第 2 级：源码 {#s-ref-sources-rank-2-the-code}

| 来源 | 用于章节 |
|---|---|
| Agent Substrate，标签 `v1.0.0`，提交 `b34fbee742906494b5eb4f1f36987176bf8770a4`，发布于 2026-11-05，[github.com/agent-substrate/substrate](https://github.com/agent-substrate/substrate) | 全部章节 |
| 同一仓库的标签 `v0.1.0`，用于对比新旧指南差异 | [8.4](#s-upgrade-and-stale-advice) |
| kagent，标签 `v1.0.0`，发布于 2026-11-09，[github.com/kagent-dev/kagent](https://github.com/kagent-dev/kagent) | [7.1](#s-kagent-on-substrate)、[8.1](#s-postgres-and-the-object-store) |
| agentgateway，标签 `v1.7.0`，[github.com/agentgateway/agentgateway](https://github.com/agentgateway/agentgateway) | [6.6](#s-the-dataplane-choice)、[7.2](#s-agentgateway) |

本手册最常查阅 Substrate 源码中的七个部分，包括 API 定义、API 服务器的生命周期工作流、`atelet` 的快照跟踪器，以及路由器的请求暂存代码。其余三部分是数据库迁移、安装清单和命令行插件。手册源文件记录了每一节实际查阅的代码文件，审计脚本会核验这些记录。

## 第 3 级：对应标签处的文档 {#s-ref-sources-rank-3-documentation-at-the-tag}

下表按标题引用 Agent Substrate 文档中的各个页面。我们在正文中引述的每一条说法，都已对照源码核对，并在有实验条件时对照实测核对。

项目官网 ate.dev 提供的是同一套 1.0 版本文档。我们在 2026-11-12 通读了站点上的全部 48 个页面，并将其中在标签处有对应文件的 38 个页面逐一比对。差异仅限于渲染层面的链接文本和占位符，正文内容完全一致。网站首页则单独作为一类来源，因为它给出了不带前提条件的结论。[Substrate 替你做什么，以及把什么留给你](#s-what-substrate-does-and-what-it-leaves-to-you)将这些宣称逐条与我们的实测并列对照。

| 文档页 | 用于章节 |
|---|---|
| 快速起步（quickstart） | 第 2 部分、[8.4](#s-upgrade-and-stale-advice) |
| 架构页（architecture） | 第 1 部分 |
| API 指南（API guide） | 第 3 部分、第 4 部分、[8.1](#s-postgres-and-the-object-store) |
| 资源模型与术语表（resource model and glossary） | 第 3 部分、[术语表](#s-ref-glossary) |
| 请求暂存页（request parking） | [4.4](#s-request-parking) |
| 沙箱类页（sandbox classes） | [4.2](#s-sandbox-classes) |
| 认证、授权与 actor JWT 指南 | 第 5 部分 |
| 网络出站、信任包与凭据注入指南 | 第 6 部分 |
| PostgreSQL 指南与节点存储指南 | [8.1](#s-postgres-and-the-object-store) |
| 升级手册与版本偏差策略 | [8.4](#s-upgrade-and-stale-advice) |
| 预览特性页（preview features） | [8.5](#s-limits-at-v1-0-0)、[标志参考](#s-ref-flags-and-gates) |
| actor JWT 密钥轮换指南 | [8.5](#s-limits-at-v1-0-0) |
| 安装器命令参考与运维安装指南 | 第 2 部分、[标志参考](#s-ref-flags-and-gates) |
| `kubectl ate` 参考 | [2.2](#s-kubectl-ate)、[命令参考](#s-ref-kubectl-ate) |

这些文档中有三处说法与发布版本不符。快速起步称 Substrate 会自动挂起空闲 actor，而我们的实验和源码均表明它不会。升级手册中举了一个并不存在的版本号作为示例。一条安装器标志的帮助文本称凭据提供方需要 Envoy，但实际它在 agentgateway 下可以正常工作。

## 第 4 级：issue {#s-ref-sources-rank-4-issues}

issue 是用户和维护者的公开报告。每当某个 issue 解释了我们没有实测到的限制，我们都会点名引用并在正文中注明出处。

| Issue | 报告的内容 | 用于章节 |
|---|---|---|
| [#3101](https://github.com/agent-substrate/substrate/issues/3101) | 节点本地快照填满节点磁盘，导致 kubelet 驱逐了 worker | [8.1](#s-postgres-and-the-object-store) |
| [#3775](https://github.com/agent-substrate/substrate/issues/3775)、[#2972](https://github.com/agent-substrate/substrate/issues/2972) | 检测存活沙箱内死亡进程的设计方案 | [8.5](#s-limits-at-v1-0-0) |
| [#3441](https://github.com/agent-substrate/substrate/issues/3441) | 按低于声明上限的额度为每个 actor 预留资源的提案 | [8.5](#s-limits-at-v1-0-0) |
| [#3589](https://github.com/agent-substrate/substrate/issues/3589) | 所有 atespace 共用同一套入站授权规则 | [8.5](#s-limits-at-v1-0-0) |
| [#3203](https://github.com/agent-substrate/substrate/issues/3203) | 支持其他存储后端的提案，维护者在发布前已拒绝 | [8.5](#s-limits-at-v1-0-0) |
| [#3602](https://github.com/agent-substrate/substrate/issues/3602) | 持久目录没有容量上限 | [8.5](#s-limits-at-v1-0-0) |
| [#3347](https://github.com/agent-substrate/substrate/issues/3347) | 复用已删除名称并不安全 | [8.5](#s-limits-at-v1-0-0) |
| [#3285](https://github.com/agent-substrate/substrate/issues/3285) | 修改出站策略不会关闭已打开的连接，我们的实测确认了这一点 | [6.6](#s-the-dataplane-choice)、[8.5](#s-limits-at-v1-0-0) |

其他章节还引用了更多 issue，均已在各自正文中写明编号。

图表中出现的各项目标识归其各自所有者所有，本手册仅用于指代对应项目。

Sources: front.md; manual.json (sources and pin); the Sources line and the citations of every file under sections/; capture/README.md.
