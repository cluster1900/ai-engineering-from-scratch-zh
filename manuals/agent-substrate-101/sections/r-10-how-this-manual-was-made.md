# 本手册的编写方式

> 本页记录手册中每条事实背后的版本、机器、实验方法和采集套件，以及后续计划开展的实验。

## 锁定版本 {#s-ref-how-this-manual-was-made-the-version}

本手册锁定在 2026-11-05 发布的 Agent Substrate v1.0.0，对应提交 `b34fbee742906494b5eb4f1f36987176bf8770a4`。集成章节锁定 kagent v1.0.0 和 agentgateway v1.7.0。所有集群均在 kind v0.33.0 上运行 Kubernetes 1.37.0。我们在 2026-11-12 记录全部实验并完成事实核验。

Agent Substrate 在 1.0.0 之前的几周里改动过安装器、API 名称和状态定义。本手册中的每一项陈述都仅针对 v1.0.0。[第 8.4 节](#s-upgrade-and-stale-advice)列出了旧文档中与之不同的地方。

## 四类证据 {#s-ref-how-this-manual-was-made-four-kinds-of-evidence}

每条事实都带有以下四类标签之一，[来源页](#s-ref-sources)对它们按权威度排序。

**我们实测：** 数字来自我们记录的某次运行。对应段落会写明机器和样本数。你可以重跑脚本进行比对。

**源码：** 默认值或机制来自发布标签处的源码。除非同一段落说明我们运行过，否则它只是我们阅读源码得出的结论。

**文档：** 陈述来自对应标签处的项目文档。我们将其用于本版尚未实测的路径，例如在 GKE 上安装，且正文会明确注明。

**Issue：** 用户或维护者在公开 issue 追踪器中报告的行为。我们会点名 issue 编号，不会将其表述成我们的实测结果。

我们的实测排在首位。当实测与文档不一致时，手册以实测为准，并明确指出分歧。最明显的例子是空闲 actor：快速起步文档称 Substrate 会自动挂起它，但我们的 actor 在 900 s 内的 60 次采样中全部保持 RUNNING。

## 四套测试环境 {#s-ref-how-this-manual-was-made-the-four-test-beds}

| 手册中的称呼 | 机器配置 | 在其上运行的实验 |
|---|---|---|
| x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM） | 共享 x86 服务器上的一台 KVM 虚拟机，Ubuntu 24.04、Docker 29.1.3、Go 1.27.3 | 从源码构建的 Agent Substrate、Envoy 数据面、gVisor：实验 A、B、C、D、I、J 和 V。以及实验 L 中的 microVM 沙箱类和第二次节点重启。最后用发布镜像新建 kind 集群完成实验 U、Y 和 Z，并为实验 Y 从源码构建了一套 v0.6.0 |
| 第二台 x86 服务器虚拟机（16 vCPU、23 GB） | 同一台服务器上的另一台虚拟机 | 从发布镜像安装的 Agent Substrate，先用 Envoy 再切换为 agentgateway v1.7.0：实验 E、F 和 G。以及用于实验 L 的三节点 kind 集群。随后在同一时间于三节点集群上运行实验 P、在单节点集群上运行实验 Q。最后在三节点集群上运行实验 T |
| 第二台 x86 服务器虚拟机（16 vCPU、31 GB） | 同一台服务器上的另一台虚拟机 | 先后运行两个集群。先是自带 Substrate 发行版的 kagent v1.0.0 与模拟模型：实验 K。接着用发布镜像和 Envoy 数据面单独安装 Agent Substrate，运行第 9 部分的四个演示：实验 N。随后在第二个集群上安装某一提交处的 Agent Executor：实验 R。最后在该虚拟机的容器中用 CPU 运行小型开源模型，分别对接两个集群上的 kagent 和 Agent Executor：实验 S。虚拟机重启后，在同样的两个集群和同一模型上完成实验 W |
| 运行 Docker Desktop 的 Apple 芯片笔记本电脑 | 分配给 Docker 10 个 CPU 和 8 GB 内存 | 从发布镜像安装的 Agent Substrate，仅 gVisor：实验 M |

这四套环境属于不同的机器。其中两台都是 16 vCPU，因此每个实测段落都会同时写明内存容量。来自一台机器的数字绝不能作为与另一台机器的受控对比。

有三节并排展示了两台机器的数字。[第 2.1 节](#s-install-with-ate-setup)对比了两次安装。[第 8.2 节](#s-when-a-dependency-is-down)和[第 9.4 节](#s-a-failure-drill)对比了两次 Postgres 恢复。每一处都点明了两台机器，并注明耗时差异仅供参考。

## 实验方法 {#s-ref-how-this-manual-was-made-the-lab-method}

- **每条主线独占一台虚拟机。** 每条实验线使用独立虚拟机，避免一处破坏性测试影响另一处的数字。宿主机本身未安装任何组件。
- **磁盘位于内存中。** 每台虚拟机都将磁盘保存在宿主机内存里。磁盘写入速度高于云盘，因此我们的挂起与上传耗时应视为真实磁盘的下限。
- **除一处例外均为单节点。** 除一个集群外，其余所有集群都只有一个 kind 节点。唯一的例外包含一个控制面节点和两个 worker 节点，它给出了[第 4.3 节](#s-placement)的放置与节点丢失结果以及[第 8.2 节](#s-when-a-dependency-is-down)的故障处置手册。
- **两组实验共用一台虚拟机。** 实验 P 和 Q 在同一台虚拟机上的两个独立集群里并行运行。两者共享 CPU，因此这两组记录中几毫秒的波动应视为噪声。
- **对象存储位于同一台机器。** 快照写入同一节点、同一磁盘上的 rustfs。在实验 T 中，存储桶运行在集群外但仍位于同一台虚拟机上，并加入了模拟延迟。在实验 X 中，存储桶运行在同一宿主机的另一台虚拟机上。所有实验均未使用云端存储桶，虚拟机之间的通道也不是真实网络链路。
- **两条安装路径。** 我们在两台不同虚拟机上分别执行了按快速起步从源码安装和从发布镜像安装。这两条路径给出了[第 2.1 节](#s-install-with-ate-setup)中的 buildx 报错和安装耗时。
- **先用模拟模型，再用小型真实模型。** 实验 K 中由集群内的一个小型服务器以固定内容应答模型调用，因此[第 7.1 节](#s-kagent-on-substrate)中的那批轮次耗时几乎不含模型推理时间。实验 S 使用的 `qwen2.5` 是 1 至 2 GB 的开源模型，运行在 12 核无 GPU 的 CPU 上，速度为每秒 7 至 14 个 token。服务器的两块显卡当时正由其他团队使用。在 GPU 或托管服务上运行模型会得到不同的模型耗时。
- **客户端视角耗时。** 除非章节另有说明，否则耗时均为客户端观测值，经由 `kubectl ate proxy` 或集群内 pod 测得。第一台虚拟机上经由代理的一次热调用耗时 0.058 至 0.068 s，该开销包含在每一个代理测得的耗时数字中。
- **小样本量。** 大多数数据点包含 5 或 10 个样本，部分事件只记录了一次。每个段落都会标出样本数。仅运行一次的结果应按单次观测对待。

## 实验总表 {#s-ref-how-this-manual-was-made-the-experiments}

| 代号 | 检验的问题 | 主要结论 |
|---|---|---|
| A | 从源码快速起步按原文执行能否走通？ | 只有在安装 `docker-buildx` 后才能走通。系统部署步骤耗时 266 s。 |
| B | Substrate 会自动挂起空闲 actor 吗？挂起、恢复、崩溃和回退分别返回什么？ | 不会。各项操作的结果见[第 3.3 节](#s-suspendactor-and-resumeactor)和[第 3.5 节](#s-crashed-and-revertactor)。 |
| C | 恢复耗时如何随 actor 持有的内存增长？ | 从节点恢复每 MiB 随机字节约需 2 ms，从存储桶恢复约需两倍时间。 |
| D | 快照在何时才算安全？ | 在持久副本变为 `COMPLETED` 时，默认在挂起约 5 分钟后。单看计时器不能作为依据。在此之前丢失节点副本，下一次请求就会令 actor 崩溃。 |
| E | 各个依赖离线时，哪些请求会失败？ | 缺少 Postgres 或 `ate-api-server` 时全部失败。缺少 Kubernetes API server 时无一失败。 |
| F | 出站策略在两种数据面上分别表现如何？ | 默认拒绝、TLS 拦截、透传和凭据注入在两者上均有效，但错误文本不同。 |
| G | 两种数据面有何区别？ | agentgateway 使用更少的容器和更少的内存，并把拦截密钥保留在数据面容器内。 |
| I | worker 池满时客户端会看到什么？ | 约 5 s 后收到 503，或者若在此期间空出 worker 则请求正常得到应答。 |
| J | Substrate 能察觉沙箱内进程死亡吗？ | 内核因内存耗尽终止进程时约 4 s 内察觉。进程正常退出时永远不会察觉，直到有操作调用挂起。 |
| K | kagent 1.0 如何使用 Substrate？ | 每个会话对应一个 actor，每轮对话都恢复再挂起，98 轮全部如此。 |
| L | microVM 类与 gVisor 相比如何？双 worker 节点停掉一个会怎样？节点重启后 worker 如何恢复？ | microVM 恢复每 MiB 约 1 ms，对比 gVisor 约 2 ms。没有 actor 会自行离开已停止节点。节点重启后，控制面恢复后的 10 至 30 s 内恢复操作会失败。 |
| M | v1.0.0 能在 Apple 芯片上运行吗？ | gVisor actor 在 200 MiB 以内可行。由于没有 KVM，无法使用 microVM 类。 |
| N | 第 9 部分的四种模式在发布镜像的新安装上能否跑通？ | 四个演示均已跑通：空闲挂起器、有状态智能体、工具沙箱和故障演练，详见第 9.1 至 9.4 节。 |
| P | 当某个 worker 节点停止且持续离线时，运维人员能做什么？ | 13 个场景中没有任何 actor 自行离开该节点。`revert` 只在一种情况下起效，其余情况会让 actor 停留在 REVERTING。借助故障前创建的标签，1.2 s 即可拉起可用 actor。处置手册见[第 8.2 节](#s-when-a-dependency-is-down)。 |
| Q | 关于网络和 CPU 上限的八条待核验陈述在实测中是否成立？ | 下方第二张表逐行给出结果。 |
| R | Agent Executor 在 Substrate v1.0.0 上是否如其文档所述那样工作？ | 某一提交可以安装并在无模型下运行任务。任务在无请求下保持 RUNNING 达 600 s。任务目前尚无法绑定网关，因此工作区克隆失败。详见[第 7.5 节](#s-agent-executor)。 |
| S | 换用真实模型后发生了什么？关于 Agent Executor 的五条待核验陈述是否成立？ | 使用 CPU 上的小型模型时，模型耗时约占 kagent 单轮的十分之九，且 50 轮中有 1 轮未能结束。下方第三张表逐行给出 Agent Executor 的结果。 |
| T | 节点排空、另一节点满载以及集群外存储桶会对 actor 造成什么影响？ | 排空会使运行中 actor 崩溃，但不干扰已挂起 actor。下方第四张表逐行给出结果。 |
| U | 外部 Postgres、版本升级以及更大规模的 actor 数量是否如项目所述那样工作？ | 外部 Postgres 安装需要一处修复，升级导致运行中 actor 崩溃，单节点每秒可完成约 37 次恢复。结果见下方第四张表。 |
| V | 初稿中标为未测试的十二条陈述在实测中是否成立？ | 下方第一张表逐行给出结果。 |
| W | 能否为 kagent 轮次设置边界？关于 Agent Executor 的另外四条待核验陈述是否成立？ | ModelConfig 上的两项设置可以限定轮次。下方第五张表逐行给出结果。 |
| X | 跨机存储桶和跨机 Postgres 带来多少开销？各自离线时会发生什么？ | 恢复超过 10 s 时先返回 504，后续请求会成功。一次数据库中断后，有一个运行中 actor 一直返回 504，直到重启路由器。结果见下方第四张表。 |
| Y | 依赖中断和升级现象能否复现？回滚和从 v0.6.0 升级是否可行？ | 中断与升级均复现，回滚让同一个运行中 actor 崩溃。v0.6.0 上创建的任何对象都未能保留。结果见下方第六张表。 |
| Z | 单节点上超过 150 并发的突发恢复能否跑通？速率上限由什么决定？ | 最高跑通 300 并发，速率稳定在每秒 32 至 39 次。瓶颈在于 gVisor worker 内部的恢复过程，而非控制面。结果见下方第七张表。 |

字母 H 和 O 未出现在表中。H 是一次单独验证，用来确认空的 `scratch` 镜像也能作为 actor 运行，而我们没有使用字母 O。实验 L 补齐了早期实验的三处空白，结果分布在第 4 部分各节中。

实验 V 在第一台虚拟机上运行，使用一个由两个 worker 组成、可容纳 16 个单核 actor 的池。它把初稿中注明未实测的十二句话逐一做了实测。

| V 编号 | 检验的问题 | 结果 | 章节 |
|---|---|---|---|
| 1 | 内存中不含数据时快照会变小吗？ | 会。500 MiB 全零字节生成的快照仅 4.6 MiB，恢复耗时 0.23 s。快照大小和恢复时间取决于实际装有数据的内存。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives)、[3.3](#s-suspendactor-and-resumeactor) |
| 2 | 恢复规律对常规运行时同样成立吗？ | 峰值内存 245 MiB 的 Python 服务在 0.41 s 内恢复。其黄金快照构建耗时 39.3 s。 | [3.3](#s-suspendactor-and-resumeactor)、[3.1](#s-actortemplate-and-the-golden-snapshot) |
| 3 | 同一瞬间并发恢复的代价是多少？ | 16 并发时每个耗时 0.37 s，单独运行为 0.23 s，155 次请求全部成功。在 14 个空闲槽位上突发 32 个请求时，14 个成功，18 个在 5.1 s 后被拒。 | [4.4](#s-request-parking)、[4.5](#s-sizing-a-pool) |
| 4 | 三种保真度分别保留什么？ | 根文件系统级别保留文件改动并重新启动进程。两个较低保真度恢复时均表现为冷启动。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| 5 | 在黄金快照生成前创建的 actor 会怎样？ | 它没有快照，首次调用表现为冷启动，并且永远不会采用后续生成的黄金快照。 | [3.1](#s-actortemplate-and-the-golden-snapshot) |
| 6 | actor 能迁移到另一个模板吗？ | 仅在已挂起时可以。持久卷得以延续，而内存和根文件系统会重新开始。 | [3.1](#s-actortemplate-and-the-golden-snapshot) |
| 7 | 模板可以使用另一个命名空间的池吗？ | 可以。匹配不到任何池的选择器仍会被接受，运行时表现得像池已满。 | [3.6](#s-atespaces) |
| 8 | 访问策略和令牌文件是否如文档所述工作？ | 是。各角色在文档指明的调用上均被拒绝，策略修改在 2 s 内生效。 | [5.1](#s-client-authentication)、[5.2](#s-access-policies) |
| 9 | actor JWT 里包含什么？ | 包含文档记载的全部声明，以 ES256 签名。网关在多次请求之间以及跨一次挂起后复用了同一个令牌。 | [5.3](#s-actor-jwts) |
| 10 | 预览特性需要哪些条件？ | 需要同时启用服务器端标志和客户端标志。缺任一侧时，报错只点出字段名。 | [8.5](#s-limits-at-v1-0-0)、[R.5](#s-ref-flags-and-gates) |
| 11 | Substrate 最终会发现已退出的进程吗？ | 20 分钟内没有发现。死亡的 actor 一直占着 CPU 预留额度，直到调用挂起才将其标为崩溃。 | [3.5](#s-crashed-and-revertactor) |
| 12 | 挂起会等待已打开的请求结束吗？ | 不会。该请求在 2.2 s 后收到 503，而挂起调用报告成功。 | [3.3](#s-suspendactor-and-resumeactor) |

第 3 项的第一次运行在 1 至 8 并发恢复时用错了端口号，我们已将其舍弃。[第 4.4 节](#s-request-parking)的表格来自第二次运行，而 32 并发突发的数据来自第一次运行。第 9 项的第一次尝试失败了，因为 actor 在策略生效前就解析了主机名，[第 5.3 节](#s-actor-jwts)报告了这一现象。

实验 P 和 Q 紧随 V 之后，运行在第二台虚拟机（16 vCPU、23 GB）上。P 中的每个节点停止场景均运行一次。Q 选取了初稿中仅依据源码或标为未实测的八条陈述，并在数据面有影响的项目中同时实测两种数据面。

| Q 编号 | 检验的问题 | 结果 | 章节 |
|---|---|---|---|
| g | 三种依赖中断在 agentgateway 上结果是否相同？ | 相同。所有失败响应体都是 `ingress failed`，Postgres 就绪后运行中 actor 经过 21 s 才重新应答，对比 Envoy 为 3 s。 | [8.2](#s-when-a-dependency-is-down) |
| h | 复用的连接会让已移除的规则继续有效吗？ | 不会。下一次请求即返回 403，agentgateway 约 1 s 后生效，Envoy 为 5 至 9 s 后生效。 | [6.6](#s-the-dataplane-choice) |
| i | 模型网关能否在 TLS 出站规则后工作？ | 可以，且由网关选择模型。使用私有 CA 时起初失败，直到我们替换了出站容器的根证书文件。新建一条拦截连接耗时约 0.6 s。 | [7.2](#s-agentgateway)、[6.4](#s-tls-interception) |
| j | 调低日志级别能去掉 agentgateway 出站日志中的请求头值吗？ | 可以。`RUST_LOG=info` 在 100 次请求下输出 100 行日志且不含请求头值。但重新运行安装器会将其改回 `debug`。 | [6.6](#s-the-dataplane-choice) |
| k | 挂起会切断已打开的连接吗？ | 会，在 1.3 至 2.2 s 内切断，且恢复后连接不会自动回来。 | [6.6](#s-the-dataplane-choice) |
| l | 修改后的 Secret 多久会送达上游？ | Envoy 上为 1.0 至 1.6 s，agentgateway 上为 100.6 至 280.5 s。期间没有任何请求失败。 | [6.5](#s-credential-injection) |
| m | 两种数据面上的路由器分别开放了哪些端口？ | 两者的 443 和 8444 端口均要求客户端证书。agentgateway 还带有一个无需凭据的统计端口，以及两个没有进程监听的 Service 端口。 | [6.1](#s-the-router-and-ingress) |
| n | actor 的 CPU 上限是否是硬限制？ | 是，由每个 actor 独立的 cgroup 施加硬上限。在任意上限下 actor 内部都看到 2 核 CPU，且在限流下沙箱内读到的 CPU 时间不准确。 | [4.1](#s-workerpool) |

第 n 项的首次测试以沙箱内部 CPU 时间达到 10 s 作为停止条件，但该计时在硬限流下无效。我们保留了原始文件作为失误记录，并改用固定工作量重新测试。实验 P 的清理步骤删掉了两个模板的黄金标签，[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)报告了由此引发的破坏。

实验 S 在 P 和 Q 之后运行在 31 GB 虚拟机上。它逐项实测了[第 7.5 节](#s-agent-executor)列出的五项未测内容，并把实验 K 的模拟模型替换成了真实模型。

| S 编号 | 检验的问题 | 结果 | 章节 |
|---|---|---|---|
| kagent | 使用真实模型时单轮耗时多少？ | CPU 上的小型模型单轮中位耗时 11 至 17 s，其中恢复与挂起合计约 0.7 s。50 轮中有 1 轮未能结束，直到 300 s 客户端超时前没有任何机制中止它。 | [7.1](#s-kagent-on-substrate) |
| 模型调用 | 任务能否通过 `Model` 对象调用模型？ | 不能。任务没有任何字段引用 `Model`。在 actor 上配置 `http` 出站规则后，20 次调用全部返回 200。 | [7.5](#s-agent-executor) |
| 示例智能体 | 示例智能体镜像能否跑通？ | 在不使用厂商密钥、给定简短提示词的一次运行中跑通。智能体结束后，任务仍保持 `Running`。 | [7.5](#s-agent-executor) |
| 工作区克隆 | 工作区能否完成克隆？ | 仅靠 Agent Executor 无法完成。在 actor 上配置 443 端口的 `tlsPassthrough` 规则后，克隆在一次 9.57 s 的恢复中成功。配置 `https` 规则则因证书校验失败。 | [7.5](#s-agent-executor) |
| worker 丢失 | 任务运行期间 worker 丢失会怎样？ | 约 1 s 内 actor 变为 `CRASHED`。执行 `ax resume task` 在 0.3 s 内修复了它。丢失前 8.7 s 经由挂起保存的文件已丢失。 | [7.5](#s-agent-executor) |
| 发布版 v0.3.1 | v0.3.1 发布版能在 Substrate v1.0.0 上运行吗？ | 不能。它调用了 v1.0.0 不提供的 gRPC 服务名。 | [7.5](#s-agent-executor) |

实验 T 和 U 在 S 之后于两台虚拟机上并行运行。T 运行在第二台虚拟机（16 vCPU、23 GB）的双 worker 节点集群上。U 运行在第一台虚拟机上，使用发布镜像新建 kind 集群。它们检验了本页曾列为未测试的六项内容。每个场景、每次中断和每个升级步骤各运行一次。

| 编号 | 检验的问题 | 结果 | 章节 |
|---|---|---|---|
| T，排空 | `kubectl drain` 对 actor 有何影响？ | 2 个运行中 actor 全部崩溃，各执行一次 `revert` 即恢复。3 个已挂起 actor 无需任何命令即在另一节点上恢复。 | [8.2](#s-when-a-dependency-is-down) |
| T，满载节点 | 另一节点没有空闲 worker 时处置手册是否仍有效？ | 回退和标签抢救都被接受，但请求会在 5 s 后返回 503，直到有 worker 空闲。 | [8.2](#s-when-a-dependency-is-down)、[4.3](#s-placement) |
| T，存储桶 | 集群外存储桶开销多大，离线时会怎样？ | 不加延迟时几乎无额外开销。加入 20 ms 往返延迟后，1,000 MiB 的恢复耗时 10.2 s。存储桶离线时，同步挂起会使运行中 actor 崩溃。该存储桶运行在同一虚拟机上，延迟为模拟注入。 | [8.1](#s-postgres-and-the-object-store)、[8.2](#s-when-a-dependency-is-down) |
| U，Postgres | 使用集群外 Postgres 能否顺利安装？ | 第三次尝试成功。文档给出的建库脚本除非放在单个事务中执行，否则会失败。中断表现与内置数据库相同。 | [8.1](#s-postgres-and-the-object-store) |
| U，升级 | 升级期间客户端会看到什么？ | 从 v1.0.0-rc.3 升至 v1.0.0 时：`atelet` 步骤中出现 24 s 的挂起与恢复失败，worker 步骤中运行中 actor 崩溃。更早的版本没有发布镜像。 | [8.4](#s-upgrade-and-stale-advice) |
| U，规模 | 项目官网宣称的规模数字在单节点上是否成立？ | 直到 10,750 条 actor 记录，单次恢复仍维持在 0.36 s。单节点每秒完成 36 至 39 次恢复。继续加压最终受限于虚拟机磁盘。 | [4.5](#s-sizing-a-pool)、[1.1](#s-what-substrate-does-and-what-it-leaves-to-you) |
| X，存储桶 | 跨机存储桶加上 TLS、限速和延迟后代价如何？ | 不限速时，200 MiB 恢复耗时 2.64 s，1,000 MiB 耗时 12.15 s。51 个循环中有 26 次首次应答在 10 s 后返回 504，随后一次请求返回 200。限速至 20 Mbit/s 时，200 MiB 耗时 88 s。启用 TLS 需要打一处补丁。 | [8.1](#s-postgres-and-the-object-store)、[4.4](#s-request-parking) |
| X，存储桶中断 | 内存里存有数据时，存储桶中断表现是否一致？ | 一致。2 次实验中有 2 次在同步挂起时令运行中 actor 崩溃并丢失 2 次调用。默认异步挂起未丢失任何数据。 | [8.2](#s-when-a-dependency-is-down) |
| X，Postgres | 跨机 Postgres 能否顺利安装，中断会怎样？ | 可以。20 ms 往返延迟令挂起和恢复各增加约 0.5 s。2 次中断中有 1 次之后，一个运行中 actor 持续返回 504，直到重启路由器。 | [8.1](#s-postgres-and-the-object-store)、[8.2](#s-when-a-dependency-is-down) |

T 中两个场景的第一次尝试把请求发到了错误端口，我们已重跑两者。存储桶中断的其中一轮记录了含客户端错误的行，汇总时已将其剔除。采集套件列明了每一个未被采用的原始文件。

实验 X 在 23 GB 虚拟机重启后与 W 同期运行。存储桶和数据库运行在 31 GB 虚拟机的容器中。两台虚拟机通过 hypervisor 的用户态网络互通，带宽约每秒 100 MiB。存储桶循环测试的首次尝试在收到 504 后发送了 `revert`，我们随后在不发送 `revert` 的情况下重跑了循环。

实验 W 在 31 GB 虚拟机重启后运行，检验了本页和[第 7.5 节](#s-agent-executor)列为未测的四项内容。模型仍是 CPU 上的那两个小型模型。

| W 编号 | 检验的问题 | 结果 | 章节 |
|---|---|---|---|
| 轮次边界 | kagent 的设置能否限定单轮边界？ | 可以，靠 ModelConfig 上的两项设置。设置 `maxTokens: 128` 后，3 轮全部截断完成。设置 `timeout: 20` 后，3 轮全部在约 21 s 后失败并将 actor 挂起。仅靠客户端超时会让 actor 停留在 `RUNNING`，并令模型忙等 10 分钟。 | [7.1](#s-kagent-on-substrate) |
| 活跃命令 | worker 丢失时，打开着的 `ax ssh` 命令会怎样？ | 2 次运行全部在 0.2 s 内报错退出，且不会自动重发。执行 `ax resume task` 修复了任务。 | [7.5](#s-agent-executor) |
| skills 与 MCP | 工作区的 skills 和 MCP 字段最终有哪些到达了智能体？ | 一个空的 skills 目录。四个 MCP 服务器中有两个通过智能体命令行标志传入。在 actor 上配置出站规则后，3 个任务中有 3 个成功访问了 HTTP MCP 服务器。 | [7.5](#s-agent-executor) |
| 官方示例 | 官方示例用自带提示词和仓库能否跑通？ | 经过两处修复后跑通：调小内存上限，以及删除旧任务（因为任务不可修改）。随后 3b 模型写出了一份失实的报告。 | [7.5](#s-agent-executor) |
| 二次复测 | S 中只跑过一次的两项结果能否复现？ | 克隆复现成功，耗时 5.47 s。示例智能体镜像在第二次运行中未能写出文件，即 2 次中仅有 1 次成功。 | [7.5](#s-agent-executor) |

在 W 中，worker 丢失的前两次尝试在删除前就停住了，因为任务没有落在测试池上，我们已重跑两次。官方示例的首次尝试因一次未能解释的恢复失败而中止。采集套件列明了每个被剔除的文件。

实验 Y 在 W 和 X 之后运行于第一台虚拟机（24 vCPU、47 GB）的新建 kind 集群上，检验了本页列为未测的五项内容。每次中断、升级和回滚各运行一次。

| Y 编号 | 检验的问题 | 结果 | 章节 |
|---|---|---|---|
| 依赖中断 | 三种依赖中断能否复现？ | 能。在内置数据库的三次中断中，最后一次失败的恢复发于数据库就绪后 24 至 26 s，其中一次的报错文本有所不同。X 中持续返回 504 的运行中 actor 现象未复现。缺少 `ate-api-server` 时 3 至 5 s 返回 503 再次复现；缺少 Kubernetes API server 时运行中 actor 仍应答了全部请求。 | [8.2](#s-when-a-dependency-is-down) |
| 升级 | 升级过程能否复现？ | 能。`atelet` 步骤中挂起与恢复失败持续 34 s，收到 SIGTERM 会退出的 actor 在 worker 步骤中崩溃。处于挂起循环中的 actor 也在该步骤崩溃，并一直停留在崩溃状态直到执行 `revert`。 | [8.4](#s-upgrade-and-stale-advice) |
| 回滚 | 按逆序回滚能否成功？ | 能，且在 worker 步骤出现同样的崩溃。每个已挂起 actor 都保留了其计数值。 | [8.4](#s-upgrade-and-stale-advice) |
| v0.6.0 | v0.6.0 集群能否升级到 v1.0.0？ | 不能。安装器卡在某个 CRD 的已存储版本上。在同一集群上重新安装需要两处修复，且不会保留任何原有 actor。 | [8.4](#s-upgrade-and-stale-advice) |
| 发布版 v0.3.1 | v0.3.1 发布版能否在 Substrate v0.6.0 上运行？ | 不能。它会创建一个不带模板的 actor，而 v0.6.0 拒绝这种请求。 | [7.5](#s-agent-executor) |

在 Y 中，Kubernetes API 中断期间的恢复测试数据无效，因为先前测试留下的运行中 actor 已经填满了池。Y 中 200 至 500 并发恢复的突发测试也未产出数据，因为该集群的 `kube-apiserver` 在拉起 520 个 worker 中的第 443 个时停止了。

实验 Z 最后运行在第一台虚拟机（24 vCPU、47 GB）的新建 kind 集群上，该集群将 pod 上限设为 700。它承接了 Y 没能跑完的突发测试，以每次 50 个的步长将池扩容至 300 个 worker。

| Z 编号 | 检验的问题 | 结果 | 章节 |
|---|---|---|---|
| worker 池 | 单节点能承载 300 个 worker 吗？ | 能。每增加 50 个 worker 需 17 至 21 s 就绪，Kubernetes API 在每一档都保持 105 至 108 ms 的响应。 | [4.5](#s-sizing-a-pool) |
| 并发突发 | 150、200 和 300 并发恢复的耗时分别是多少？ | 中位数分别为 3.2 至 3.6 s、4.3 至 4.6 s 和 7.3 至 7.4 s，速率稳定在每秒 32 至 39 次。2,800 次请求中有 4 次在 90 s 内无应答。 | [4.5](#s-sizing-a-pool)、[1.1](#s-what-substrate-does-and-what-it-leaves-to-you) |
| 速率瓶颈 | 是什么把速率卡在每秒约 37 次恢复？ | 不是 `ate-api-server`、路由器、Postgres、客户端、纯 CPU 或磁盘等待。而是 gVisor worker 内部同时执行约 100 个恢复，每个比单独执行慢约十倍。 | [4.5](#s-sizing-a-pool) |
| 多副本 | 增加 `ate-api-server` 副本数有帮助吗？ | 没有。四个副本耗尽了内置 Postgres 的 100 个连接上限，导致 300 次请求失败 36 次并令 8 个 actor 崩溃。 | [4.5](#s-sizing-a-pool)、[8.3](#s-symptom-cause-fix) |

在 Z 中，第一次统计 worker 数量时用错了过滤条件导致读数为 0，我们随后再次扩容了池。300 个快照同时上传很快填满了虚拟机磁盘，因此我们删掉 150 个 actor 后，把 200 并发和 300 并发各自跑了两遍。在路由器测试之前，我们误以为某个 actor 卡在 `ACTOR_STATE_RESUMING` 而将其删除，它后续的两条请求返回了 404，采集套件已对此做了标记。

## 采集套件 {#s-ref-how-this-manual-was-made-the-capture-kit}

[采集套件](manuals/agent-substrate-101/capture)包含全部原始记录和一个汇总脚本。Agent Substrate 需要 Kubernetes 集群，因此原始采集无法在仓库 CI 中运行。我们在自己的机器上完成录制，并将输出存放在[实验目录](manuals/agent-substrate-101/capture/lab)。

```bash
cd manuals/agent-substrate-101
python3 capture/run.py
python3 capture/run.py --check
```

第一条命令读取原始记录并写出[汇总文件](manuals/agent-substrate-101/capture/lab/summary)，这些文件是所有数据图表的唯一输入。第二条命令在临时目录中重新生成汇总并与仓库中的文件比对。它不需要网络和密钥，并会为原始采集打印一行 `skipped`，因为它不会启动集群。

体积较大的日志以节选形式保存，其中每一行都是原日志中的完整行。实验目录中的清单列出了每个被省略或截断的文件及其原因。出站和网络记录中的凭据值均为我们虚构的测试值。

## 在你自己的集群上重录 {#s-ref-how-this-manual-was-made-record-it-again-on-your-cluster}

1. 使用 Agent Substrate v1.0.0 代码签出目录中的建集群脚本创建一个 kind 集群。
2. 按[第 2.1 节](#s-install-with-ate-setup)的方法使用 `ate-setup` 完成安装。
3. 从[脚本目录](manuals/agent-substrate-101/capture/lab/_scripts)运行某一组实验脚本。每个脚本会将输出写入以实验代号命名的目录。
4. 将输出覆盖复制到实验目录中的同名子目录，然后在 `manuals/agent-substrate-101/` 下运行 `python3 capture/run.py`。

你的耗时秒数会与我们不同，但状态、错误文本和事件顺序应当一致。如果其中任何一项在 v1.0.0 上与本手册不符，欢迎告知我们，因为这意味着手册中的某条论断依赖了我们的机器环境。

## 哪些是实测的，哪些是仅阅读的 {#s-ref-how-this-manual-was-made-what-we-measured-and-what-we-read}

| 主题 | 通过实测验证 | 仅阅读源码或文档 |
|---|---|---|
| 安装 | 源码构建、发布镜像、切换至 agentgateway、kagent 安装、Apple 芯片 | GKE、大型集群配置 |
| 生命周期 | 创建、恢复、两种挂起模式、请求期间挂起、回退、删除、pod 丢失导致崩溃、节点重启、双 worker 节点中单节点丢失的 17 个场景、该故障期间和之后的回退与二次回退、从标签抢救、另一节点满载时的节点丢失、五次单 worker 节点排空、内存耗尽终止、持续观测 20 分钟的进程退出、黄金快照生成前创建 actor、迁移到另一模板 | 带 PodDisruptionBudget 的排空、唤醒探针超时、修改标签作用域 |
| 快照 | gVisor 上三种保真度与 microVM 类上内存保真度的耗时与大小、全零/半随机/全随机字节内存、Python 运行时、两个计时器 | 跨运行时版本恢复 |
| 容量 | 满载池、请求暂存、1 至 16 并发同时恢复、32 并发突发、单节点 200 和 300 worker 下 10 至 300 并发突发、突发期间 worker 内部恢复耗时、突发期间各组件 CPU、突发期间 1 至 4 个 `ate-api-server` 与路由器副本、1,750 至 10,750 条 actor 记录下的单次恢复、跨命名空间池、双 worker 节点上 20 个 actor 的放置、8 与 24 并发 kagent 轮次 | 自动扩缩容、低于上限的资源预留 |
| 网络 | 默认拒绝、DNS 中继、TLS 拦截、透传、凭据注入、打开连接与复用连接下移除规则、用挂起切断连接、修改 Secret、私有上游 CA、`https` 规则后的模型网关、agentgateway 出站网关日志级别、路由器全部端口 | 外部出站处理器、MCP 网关 |
| 身份 | 两种数据面上的入站证书校验、共享身份警告、令牌文件、三种角色的访问策略、actor JWT 的请求头与声明 | actor JWT 签名校验、密钥轮换、actor JWT 联邦 |
| 预览特性 | `ate-api-server` 上 `GoldenEgressPolicy` 的两个开关 | 其余两项特性、在全部组件上启用该标志 |
| 依赖 | Envoy 与 agentgateway 上 Postgres、`ate-api-server` 和 Kubernetes API server 各自中断及 Envoy 上的二次复测；同一虚拟机上集群外 Postgres 及其中断，集群外存储桶加入 20 和 100 ms 往返延迟及其中断；同一宿主机另一台虚拟机上的存储桶与 Postgres，含 TLS、限速、注入延迟及各自中断 | 云端存储桶、托管 Postgres、带 100 ms 延迟的真实网络链路 |
| 升级 | 单节点上两次 v1.0.0-rc.3 到 v1.0.0 升级、worker 池二次滚动、一次回滚，以及 v0.6.0 安装后的直接升级与重装 | 保留原有 actor 的跨旧版升级、跨 schema 变更的回滚、官方支持的升级路径 |

第 8.5 节中的[下一版预告](#s-next-edition)列出了完整的后续实验计划。

Sources: capture/lab/summary/bursts-one-node-x86.json, capture/lab/summary/restore-limit-x86.json, capture/lab/summary/dependency-reruns-x86.json, capture/lab/summary/upgrade-rerun-x86.json, capture/lab/summary/v060-x86.json, capture/lab/summary/node-drain-x86.json, capture/lab/summary/full-node-x86.json, capture/lab/summary/object-store-x86.json, capture/lab/summary/external-postgres-x86.json, capture/lab/summary/upgrade-x86.json, capture/lab/summary/scale-x86.json, manual.json (pin, sources); capture/lab/summary/node-loss-x86.json, capture/lab/summary/network-x86.json, capture/lab/summary/rotation-x86.json, capture/lab/summary/cpu-limit-x86.json, capture/lab/summary/dependency-loss-agw-x86.json, capture/lab/Q-network/n-cpu-limit/10-burn.tsv, capture/lab/P-node-loss/96-golden-tag-deleted.txt, capture/lab/summary/microvm-x86.json, capture/lab/L-gaps/microvm/49-summary.tsv, capture/lab/L-gaps/multinode/52-placement-counts.txt, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/restart/10-poll.tsv, capture/lab/summary/kagent-model-x86.json, capture/lab/summary/agent-executor-followups-x86.json, capture/README.md, capture/run.py, capture/lab/REDACTIONS.txt, capture/lab/summary/install-steps.json, capture/lab/summary/resume-x86.json, capture/lab/summary/resume-mac.json, capture/lab/summary/failures-x86.json, capture/lab/summary/dependency-loss-x86.json, capture/lab/summary/kagent-turns-x86.json, capture/lab/A-quickstart/02-steps.tsv, capture/lab/B-lifecycle/10-trace.tsv, capture/lab/G-dataplane/00-install/steps.tsv, capture/lab/M-mac-arm64/02-steps.tsv, capture/lab/K-kagent/install/steps.tsv, capture/lab/summary/validation-memory-x86.json, capture/lab/summary/validation-parallel-x86.json, capture/lab/summary/validation-fidelity-x86.json, capture/lab/V-validation/00-setup/pool.yaml, capture/lab/V-validation/03-parallel-resume/24-summary.tsv, capture/lab/V-validation/05-golden-race/10-race.tsv, capture/lab/V-validation/06-template-move/10-move.tsv, capture/lab/V-validation/07-cross-namespace-pool/10-cross.tsv, capture/lab/V-validation/08-access-control/10-access.tsv, capture/lab/V-validation/09-actor-jwt/24-jwt-decoded.txt, capture/lab/V-validation/10-preview-feature/10-preview.tsv, capture/lab/V-validation/11-process-exit-long-watch/10-watch.tsv, capture/lab/V-validation/12-suspend-during-request/10-inflight.tsv; docs/get-started/quickstart.md at v1.0.0., capture/lab/summary/remote-store-x86.json, capture/lab/summary/remote-postgres-x86.json
