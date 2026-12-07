# 何时选择 Substrate

> 当大量纯 CPU 智能体绝大部分时间处于空闲且必须保留状态，同时你的团队能够自行运维 Postgres 并调用挂起接口时，就适合选择 Substrate。

你每天运行 400 个智能体会话，每个会话独占一个 Pod，其中大多数 Pod 都在等待用户输入。节点账单随着会话数水涨船高，有人问改用 Agent Substrate 能不能省钱。真实答案取决于关于你的智能体和团队的五个事实。

读完本节后，你能在 Substrate、每智能体一个 Pod、每会话一个沙箱以及托管沙箱之间做出决策。你也能带着实测数据说清使用 Substrate 需要付出的代价。

先说明本节的一条局限。我们实测了 Substrate 和 kagent，没有实测其余替代方案，因此那些方案的行为描述均取自其官方文档，且我们不给出它们的耗时数据。

## Substrate 能给你什么 {#s-when-to-choose-substrate-what-substrate-gives-you}

**用少量 worker Pod 承载大量有状态 actor。** 挂起的 actor 在 worker 上不占 CPU 也不占内存，只消耗快照的存储字节。在我们的 kagent 运行中，单个 worker Pod 服务了集群里的全部 Session，同时并行运行多达 16 个 actor。

**快照与恢复。** actor 在空闲期间保留内存或文件状态，空闲结束后第一条请求到达时自动恢复。客户端不需要为这条请求写任何特殊代码，只是稍微多等一会儿。

**按 actor 隔离的出站策略与凭证注入。** 每个 actor 拥有各自允许访问的主机清单。API 密钥由网关写入出站请求，永远不会进入沙箱。每智能体一个 Pod 只能给你 NetworkPolicy 和挂载进去的 Secret，两者都不具备这两个特性。

**请求路径不经过 Kubernetes API。** 在 kube-apiserver 宕机 86 s 期间，发往运行中 actor 的每一条请求都得到了正常响应。

## Substrate 需要你付出什么代价 {#s-when-to-choose-substrate-what-substrate-costs-you}

**Postgres 和 `ate-api-server` 位于每一条请求路径上。** 只要其中任意一个宕机，发往 actor 的请求就会失败，连已经在运行的 actor 也不例外。[当依赖宕机时](#s-when-a-dependency-is-down)给出了完整时间线。

**我们测量了**一台 x86 服务器虚拟机（16 vCPU，23 GB）上每秒发一次请求的表现。Postgres 宕机 61 s 时，发往运行中 actor 的请求从第 1 秒起就开始失败；`ate-api-server` 宕机 60 s 时，请求从第 6 秒起开始失败。

**由你负责挂起与扩缩容。** 在我们的测试中，Substrate 从未自动挂起过空闲 actor，在长达 900 s 的等待里每一次采样都显示 `ACTOR_STATE_RUNNING`。你必须运行某个组件来调用 `SuspendActor`，还必须在池满时扩容 worker。在池满的情况下，请求等待 5.06 s 后收到 503。

**恢复耗时随内存大小增长。** 官方公布的“低于 500 ms”并没有附带 actor 内存大小。在我们的测试机上，这个数字只在大致 200 MiB 以内成立。

**我们测量了**一台 x86 服务器虚拟机（24 vCPU，47 GB）上恢复耗时与 actor 内存占用的关系。从节点本地副本恢复时，10 次恢复的中位数在 0 MiB 为 0.22 s，在 200 MiB 为 0.47 s，到 1000 MiB 升至 2.16 s。从对象存储恢复时，5 次恢复的中位数在 200 MiB 为 0.96 s，到 1000 MiB 升至 4.68 s。

**快照并非立刻安全。** 默认异步挂起之后，快照在上传前会在单个节点上滞留 5 分钟。一旦丢掉这份节点副本，actor 就会进入 `ACTOR_STATE_CRASHED` 直到你执行回退（revert），上一次已上传快照之后的所有调用都会丢失。

**由你负责节点失联后的恢复。** Substrate 不会自动把 actor 迁离停机的节点，也不会在节点回归后把 worker 池 Pod 迁回去。这必须靠你的运维手册来执行，而且故障期间跑错命令会让局势更糟。

**我们测量了**第二台 x86 服务器虚拟机（16 vCPU，23 GB）双 worker 节点集群上的 13 种节点停机场景（各一次）。没有任何 actor 自己离开停机节点。从停机前已存在的标签（tag）新建 actor 在 3/3 次救援中于 1.2 s 后即可响应首条请求。对处于静默状态的 actor 执行一次 `revert` 在 7.1 s 内恢复了可用性，而在其他所有场景下执行 `revert` 都会让 actor 卡在 `ACTOR_STATE_REVERTING`。超过 6 分钟的中断后，回归节点在 7/7 次回归中都没有分到任何池 Pod。完整处置手册见[当依赖宕机时](#s-when-a-dependency-is-down)。

每智能体一个 Pod 面临的并不是同一类代价。在 Deployment 或 StatefulSet 下，Kubernetes 会在另一个节点拉起新 Pod，而旧 Pod 内存中的状态随之丢失。使用 Substrate 时，只要你打了标签或用了同步挂起，且运维人员按手册操作，状态就可以保留下来。

**不支持 GPU。** 在 v1.0.0 中，actor 不能使用 GPU。

**特权 worker。** 在我们的 kagent 安装中，worker Pod 以 root 身份运行，并带有 `SYS_ADMIN` 和 `NET_ADMIN` 权限。启用了严格 Pod 安全策略的命名空间会拒绝这类 Pod。

## 决策流程 {#s-when-to-choose-substrate-the-decision}

```figure
id: fig-7-4
kind: decision
title: 判断 Substrate 是否合适的五个问题
claim: 只有五个问题全部回答“是”时 Substrate 才合适，而每一个“否”都指向一个更简单的替代方案.
caption: 从上往下读。每个问题下方的一行是它所依据的事实或实验数据。回答“否”将向右离开主列，指向更简单的方案。五个“是”最终通向 Agent Substrate。 From capture/lab/summary/resume-x86.json, capture/lab/summary/dependency-loss-x86.json, capture/lab/summary/failures-x86.json, capture/lab/summary/kagent-turns-x86.json, and the documentation of each alternative.
```

1. **智能体是否只需要 CPU？** 如果需要 GPU，Substrate 跑不了它。
2. **智能体是否绝大部分时间处于空闲？** 整天忙碌的 actor 会一直占着 worker 容量，你省不下任何资源。
3. **状态是否必须跨越空闲期保留？** 如果每次会话都从干净状态启动，你并不需要快照。
4. **你的团队能否运维 Postgres？** 这个问题连带包含了对象存储、一套控制面和一个特权 DaemonSet。
5. **是否有组件会调用 `SuspendActor`？** 没有调用方的话，每个 actor 都会一直跑着直到塞满整个池。

## 更简单的替代方案 {#s-when-to-choose-substrate-the-simpler-choices}

| 维度 | Substrate | 每智能体一个 Pod | 每会话一个沙箱 | 托管沙箱 |
|---|---|---|---|---|
| 空闲智能体的成本 | 快照所占存储字节 | Pod 占用的 CPU 和内存 | 删除 Pod 后为零 | 服务收费 |
| 跨空闲期的状态 | 内存或文件 | Pod 存活期间保留一切 | 持久化卷上的文件 | 由服务定义 |
| 空闲后的第一条请求 | 触发一次恢复 | 无额外延迟 | 启动一次 Pod | 由服务定义 |
| 请求路径上的依赖 | Postgres 与 `ate-api-server` | 无额外依赖 | 无额外依赖 | 托管服务本身 |
| 谁来执行挂起 | 你自己，或 harness | 无需挂起 | 你自己，或控制器 | 托管服务 |
| 凭证管理 | 在出站网关注入 | 挂载进 Pod | 挂载进 Pod | 由服务定义 |
| GPU | 不支持 | 支持 | 支持 | 由服务定义 |

**每智能体一个普通 Pod** 适合全天候工作或需要 GPU 的智能体，也适合需要完整 Pod 规约（含 sidecar）的场景。第三种情况是小规模集群：我们的 kind 安装在跑起第一个 actor 之前就已经拉起了二十多个 Pod，如果只有几十个智能体，这点规模抵消不了控制面的开销。

**不带快照的每会话一个沙箱** 适合只需把状态保存在文件或外部存储中的短会话。开源项目 `kubernetes-sigs/agent-sandbox` 走的就是这条路。它通过 Kubernetes 资源为每个沙箱创建一个 Pod 并维护热池；暂停时会删除 Pod 而保留磁盘，因此进程内存会丢失。它支持 GPU Pod 和完整的 Pod 规约，而这两点 Substrate 都不支持。

**托管沙箱** 适合只要 API、不想管集群的团队。你让渡了对控制面的掌控权，换来无需自己运维 Postgres 的轻松。Google 于 2026-10-22 发布了此类服务 Agent Compute Engine，不过截至 2026-11-12 它尚未开放使用。

还有两个开源项目站在 Substrate 旁边，而非替代它。NVIDIA OpenShell 通过内核控制和出站策略检查来限制单个智能体能触及的资源，其 README 中没有描述内存快照。kagent 则是构建在 Substrate 之上的 harness，[Substrate 上的 kagent 1.0](#s-kagent-on-substrate)展示了它增加的能力。项目官网还提到了第二个构建在 Substrate 之上的系统：Google 的 Agent Executor。它把每个任务作为一个 actor 运行，但不会替你发挂起调用。我们在 Substrate v1.0.0 上不接模型跑了它的一个提交，详见[Substrate 上的 Agent Executor](#s-agent-executor)。

## 针对不同场景的选型建议 {#s-when-to-choose-substrate-our-recommendation-for-each-situation}

| 你的场景 | 推荐选择 | 原因 |
|---|---|---|
| 数百个纯 CPU 对话或编程智能体，一天中大部分时间空闲 | Substrate 搭配 kagent 等 harness | 我们在实验中仅用单个 worker 就服务了全部 Session，每轮只多付约 0.5 s 的恢复与挂起耗时。 |
| 同样是这类智能体，但还没有 harness | 先写出挂起调用方，再用 Substrate | 系统永远不会替你挂起空闲 actor。 |
| 持有 1 GiB 内存且空闲后必须在 1 s 内响应的智能体 | 普通 Pod，或仅文件快照 | 1000 MiB 时从节点恢复耗时 2.16 s，从对象存储恢复耗时 4.68 s。 |
| 需要 GPU 的智能体 | 每智能体一个 Pod | Substrate v1.0.0 不支持 GPU。 |
| 不足几十个智能体 | 每智能体一个 Pod | 控制面本身的体量已经大于智能体集群。 |
| 无需保留状态的短时代码执行会话 | 每会话一个沙箱 | 不需要快照，也就不需要对象存储。 |
| 没有人力运维 Postgres 与控制面 | 托管沙箱 | 两者都位于每一条请求路径上。 |
| 需要按模型或按工具制定规则 | Substrate 加第二个网关 | 出站策略只管控到主机名、端口和单个请求头。参见[agentgateway 与 Substrate](#s-agentgateway)。 |
| 不能接受丢失最近 5 分钟的状态 | Substrate 搭配同步挂起 | 默认挂起延后上传；同步挂起保证快照落盘持久，仅此而已。参见[SuspendActor 与 ResumeActor](#s-suspendactor-and-resumeactor)。 |

最后一行解决的是数据持久性问题，而不是高可用问题。同步挂起保证在调用返回前把快照写进对象存储，但并不能让 actor 在节点失联或节点标记不可调度（cordon）后自动恢复服务。它也只保护挂起那一刻的状态；下次恢复之后产生的新工作在下一次同步挂起之前依然暴露在风险中，因此要按可接受的数据丢失窗口来安排挂起频率。

**我们测量了**第二台 x86 服务器虚拟机（16 vCPU，23 GB）双 worker 节点集群上的这一行为，每种情况测一次。用 `--mode sync` 挂起的 actor 仍绑定在原节点上，即使节点被 cordon，它依旧在原节点恢复。当该节点停机时，它的请求全部失败，并在停机命令发出 5 分 44 s 后变为 `ACTOR_STATE_CRASHED`，尽管另一台节点全程都有空闲 worker。

驱逐（drain）是唯一的例外。执行 `kubectl drain` 之后，3/3 个已挂起 actor 在下一条请求到达时都顺利在另一台节点上恢复，而 2/2 个运行中 actor 发生了崩溃。这些场景详见[调度放置](#s-placement)，对应的运维处置步骤见[当依赖宕机时](#s-when-a-dependency-is-down)。

跑完这些实验后，我们的看法很明确：Substrate v1.0.0 确实兑现了对轻量、空闲、纯 CPU actor 的承诺；搭配 kagent 时，你连挂起代码都不用自己写。但它本质上是第二套自带数据库的控制面。只有当它帮你释放出来的空闲算力价值超过运维这套控制面的投入时，才值得引入它。

```takeaways
- 在对比成本前，先统计清楚你的空闲智能体数量及其内存占用。
- 需要 GPU 或全天候忙碌的智能体，直接选每智能体一个 Pod。
- 安装 Substrate 之前，先明确谁来调用 `SuspendActor`。
- 按你真实智能体的内存体量实测恢复耗时。
- 落实谁来运维 Postgres，因为每一条请求都依赖它。
- 用同步挂起保障快照持久性，并为节点失联准备运维处置方案。
- 把节点失联处置手册以及为关键 actor 打标签的流程，一起计入采用 Substrate 的总成本。
```

Sources: capture/lab/summary/node-drain-x86.json, capture/lab/summary/node-loss-x86.json, capture/lab/P-node-loss/10-a-quiet-revert.tsv, capture/lab/P-node-loss/80-tag-rescue.tsv, capture/lab/summary/resume-x86.json, capture/lab/summary/dependency-loss-x86.json, capture/lab/summary/failures-x86.json, capture/lab/summary/parking-x86.json, capture/lab/summary/kagent-turns-x86.json, capture/lab/summary/timers-x86.json, capture/lab/B-lifecycle/10-trace.tsv, capture/lab/D-durability/30-local-loss.tsv, capture/lab/E-dependency-loss/20-analysis.txt, capture/lab/I-capacity/01-unplanned-full-pool-503.tsv, capture/lab/A-quickstart/60-state.log, capture/lab/K-kagent/inventory/worker-pod-spec.json, capture/lab/K-kagent/parallel/workers-during.txt, capture/lab/L-gaps/multinode/60-sticky-cordon.tsv, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv; Agent Substrate v1.0.0 documentation (architecture, API guide); Google Cloud documentation "Plan an architecture for AI agent workloads on GKE", read 2026-11-12; kubernetes-sigs/agent-sandbox v1.0.10 README and roadmap; NVIDIA OpenShell v0.1.8 README; Google Cloud blog posts on Agent Compute Engine, 2026-10-22 and 2026-10-23.
