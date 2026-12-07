# Substrate 做什么，又把什么留给你

> Substrate 用少量 worker pod 运行大量有状态 actor 并在请求到达时恢复它们，同时把挂起调用、池大小和 GPU 工作留给你。

你为每个 agent 会话运行一个 pod。大多数会话都在等待人类或模型，而每个等待中的 pod 仍然占着 CPU 和内存。如果删掉 pod，会话就会丢失内存。如果保留 pod，你就要为一个什么都不做的进程付钱。

读完本节后，你能说明 Agent Substrate 如何解决这个问题，并列出它留给你的工作。你还能找到证明我们八条核心判断的对应章节。

## 核心机制：actor、worker 与快照 {#s-what-substrate-does-and-what-it-leaves-to-you-the-mechanism-actors-workers-and-snapshots}

Substrate 把会话与运行它的 pod 分离开来。

**Actor：** 一个带名称的有状态工作负载，例如 `my-counter-1`。actor 拥有内存、文件和根文件系统。它是 Postgres 中的一行记录，而不是 Kubernetes 对象。

**Worker：** 一个能在沙箱内运行 actor 的 pod。WorkerPool 是用来创建 worker pod 的 Kubernetes 对象，池中拥有固定数量的 worker pod。

**快照（Snapshot）：** 单个 actor 保存下来的状态。Substrate 在 actor 挂起时写入快照，并在恢复时读取它。

**Atespace：** 一个具名分组，actor、模板和策略都归属于它。寻址一个 actor 时，必须同时指明它的 atespace 和名称。

已挂起的 actor 不占用任何 worker。它只是一份快照和数据库里的一行记录。当针对它的请求到达时，Substrate 会挑选一个有余量的 worker，把快照恢复上去，再把请求转发过去。当有程序再次挂起这个 actor 时，Substrate 会写入新快照并释放 worker。[图 1.1](#fig-1-1) 展示了演示池中的三个 worker pod，其中有一个 actor 正在运行。

```figure
id: fig-1-1
kind: flow
title: Substrate 做什么，以及它把什么留给你
claim: 请求到达时 Substrate 将 actor 恢复到 worker 上，而再次挂起它的调用必须由你发起.
caption: 顶行是 counter 演示的 WorkerPool，虚线框 pod 没有运行 actor。琥珀色箭头表示恢复，由 Substrate 完成。粗青色箭头表示挂起，由你调用。底部的两份清单划分了职责边界，并附上了我们运行测得的秒数。 From capture/lab/A-quickstart/60-state.log, capture/lab/B-lifecycle/13-workers.txt, capture/lab/B-lifecycle/10-trace.tsv, and capture/lab/B-lifecycle/20-trace-ops.tsv.
```

因此，只要同一时刻处于运行态的会话不多，一个包含三个 worker 的池就能承载数百个会话。这就是 Substrate 的核心价值。它的代价是恢复耗时，[第 3.3 节](#s-suspendactor-and-resumeactor)测量了恢复耗时与 actor 内存中数据量的关系。

## Substrate 标准化了什么 {#s-what-substrate-does-and-what-it-leaves-to-you-what-substrate-standardizes}

Substrate 为你提供五项名称固定的标准能力。

- **一套 API。** `ate-api-server` 提供 `Control` gRPC 服务，用于管理 atespace、模板、actor、快照、worker 和策略。`kubectl ate` 插件就是它的客户端 {{code}}。第二个服务 `WorkerService` 仅供 `atelet` 使用。
- **一套生命周期。** 每个 actor 有七种状态，五种操作驱动它们之间的转换：创建、恢复、挂起、回退和删除。[第 3.2 节](#s-actor-states)画出了完整状态图。
- **一种访问 actor 的方式。** 客户端携带 `ate-target-actor` 请求头和客户端证书向 `atenet-router` 发送请求，由 router 定位对应的 worker {{docs}}。
- **两种沙箱类型。** actor 运行在 gVisor 或 microVM 中，由 WorkerPool 决定使用哪一种 {{docs}}。我们在同一台机器上测试了这两种类型，[第 4.2 节](#s-sandbox-classes)对它们进行了对比。
- **一条出站规则。** 在出站策略明确列出目标主机之前，actor 无法访问任何主机。[第 6.2 节](#s-egresspolicy-and-default-deny)演示了这种默认拒绝行为。

项目声明从 v1.0.0 起保持这套 API 的兼容性 {{docs}}。这份承诺只覆盖 API，不覆盖下面这些留给你的工作。

## 它把什么留给了你 {#s-what-substrate-does-and-what-it-leaves-to-you-what-it-leaves-to-you}

### 挂起调用 {#s-what-substrate-does-and-what-it-leaves-to-you-the-suspend-call}

Substrate 不会自动挂起空闲的 actor。它没有空闲计时器。一个收过一次请求的 actor 会一直保持在 `ACTOR_STATE_RUNNING` 状态并占着 worker，直到调用方发送 `SuspendActor`。

**我们实测**在一台 24 vCPU、47 GB 的 x86 服务器虚拟机上跑了一次验证。我们向 `my-counter-1` 发送了五个请求，随后 900 s 不发送任何请求。我们每 15 s 读取一次状态，60 次采样全部为 `ACTOR_STATE_RUNNING`。

该项目的快速开始页面声称空闲 actor 会自动为你挂起。同一个项目的 API 指南则说明不会 {{docs}}。我们的实测结果与 API 指南一致。如果你按照快速开始里的那句话来规划容量，池很快就会被空闲 actor 填满。

驱动 actor 的程序必须承担这项职责。kagent 接管了这件事：在我们的 kagent 运行中，98 轮中有 98 轮都在结束时执行了挂起。[第 7.1 节](#s-kagent-on-substrate)展示了那次运行。如果你自己编写 harness，挂起调用就必须作为 harness 的一部分来实现。

### 池大小 {#s-what-substrate-does-and-what-it-leaves-to-you-the-pool-size}

Substrate 没有自动扩缩容组件 {{code}}。WorkerPool 提供 `spec.replicas` 字段和 scale 子资源，因此可以由 Kubernetes 自动扩缩容工具来调整。Substrate 本身不会修改它。当每个 worker 都已满载时，再针对新 actor 发起的请求会先等待，随后失败。

**我们实测**在同一台虚拟机上，对一次运行中的四个 actor 发送了八个请求来验证该失败行为。每个请求中位等待 5.06 s（n=8），随后返回 503，报错文本为 `no worker has room for the actor`。[第 4.4 节](#s-request-parking)解释了这段等待，[第 4.5 节](#s-sizing-a-pool)讲解如何规划池大小。

### GPU 工作 {#s-what-substrate-does-and-what-it-leaves-to-you-gpu-work}

Substrate v1.0.0 不会为 actor 分配 GPU。API 指南将设备支持标记为暂未支持 {{docs}}，因此本版不包含 GPU 测试。请把模型推理放在专门的服务系统上，让 actor 通过出站策略去调用它。

### 故障恢复 {#s-what-substrate-does-and-what-it-leaves-to-you-recovery}

Substrate 会把出故障的 actor 标记为已崩溃，然后等待你处理。已崩溃的 actor 会对每个请求返回 503，直到调用方发送 `RevertActor`。还有一种情况根本不会被标记：当进程直接退出时，actor 会一直停留在 `ACTOR_STATE_RUNNING`。[第 3.5 节](#s-crashed-and-revertactor)展示了这两种情况。

**我们实测**在 x86 服务器虚拟机（24 vCPU，47 GB，嵌套 KVM）上用两个 actor 验证了进程退出的情形。进程退出后的 20 分钟内，两者的状态一直显示为 `ACTOR_STATE_RUNNING`，直到我们手动调用挂起。其中一个 actor 在此期间收到 20 个请求，全部返回 503。每个已死亡的 actor 在整段时间内一直占着 worker 上的 CPU。

当某个节点停止时，Substrate 同样不会把上面的 actor 迁移走。

**我们实测**在另一台 x86 服务器虚拟机（16 vCPU，23 GB）的双工作节点集群上，对每种情形各跑了一次。一个已挂起且快照已存入对象存储的 actor，在收到首个请求后于停机节点上停留在 `ACTOR_STATE_RESUMING` 达 5 分 33 秒，在停机命令发出 5 分 44 秒后才被标记为崩溃。一个运行中的 actor 在我们连续 10 分钟的探测中一直显示 `ACTOR_STATE_RUNNING`。另一台节点全程都有空闲 worker，[第 4.3 节](#s-placement)记录了全部四种情形。

**我们实测**在同一台虚拟机（16 vCPU，23 GB）上又跑了 13 种情形（每种一次），以查明运维人员能做什么。没有任何 actor 自动离开停机节点。只有一次 `revert` 在 7.1 s 内释放了 actor，而且仅适用于通过 `--mode sync` 挂起且期间未收到请求的 actor。在其他情形中，节点中断期间执行 `revert` 会让 actor 一直停在 `ACTOR_STATE_REVERTING`，直到节点恢复上线。而从停机前预先打好的标签创建新 actor，在创建命令发出 1.2 s 后即可响应请求。因此节点丢失的恢复职责在你手上，[第 8.2 节](#s-when-a-dependency-is-down)给出了操作手册。

Substrate 对 agent 本身也不做任何假设。它不选择模型，不执行工具，也不维护对话记录。这些都属于 harness 的职责。

## 我们的八条核心判断 {#s-what-substrate-does-and-what-it-leaves-to-you-our-eight-positions}

每一条判断都来自我们在自有集群上的实测。下面这张表是整本手册的路线图。

**我们实测**本表中的每一项数据均来自两台 x86 服务器虚拟机，除非对应章节另行注明，否则每项均为单次运行。最后一列指向的章节注明了机器型号和运行次数。这两台虚拟机配置不同，不要拿一行里的数据去和另一行做直接比较。

| 核心判断 | 背后的数据 | 章节 |
|---|---|---|
| Substrate 不会自动挂起空闲 actor | 900 s 内 60 次采样中有 60 次为 `RUNNING` | [3.3](#s-suspendactor-and-resumeactor)、[7.1](#s-kagent-on-substrate) |
| 挂起默认是异步的，快照不会立刻持久化 | 在单个节点上保持 `PENDING` 达 5 分钟 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives)、[3.5](#s-crashed-and-revertactor) |
| Postgres 和 `ate-api-server` 在每条请求路径上，Kubernetes API server 不在任何一条路径上 | kube-apiserver 中断期间，来自 pod 的请求在 Envoy 上 86 s 内 103/103 成功，在 agentgateway 上 87 s 内 106/106 成功 | [1.2](#s-one-request-from-client-to-actor)、[8.2](#s-when-a-dependency-is-down) |
| 恢复耗时随 actor 内存中持有的数据量增长 | 0 MiB 为 0.22 s，1000 MiB 随机字节为 2.16 s，500 MiB 全零字节为 0.23 s | [3.3](#s-suspendactor-and-resumeactor) |
| agentgateway 是 Substrate 的可选数据面，且确实会认证入站客户端 | 空闲内存 38 MB 对比 91 MB | [6.6](#s-the-dataplane-choice)、[7.2](#s-agentgateway) |
| 出站策略放行主机和端口，且移除规则不会关闭已打开的连接 | 移除规则 20 s 后，第二个请求仍在已打开的透传连接上通过。挂起会在 1.3 到 2.2 s 内关闭打开的连接 | 策略见 [6.2](#s-egresspolicy-and-default-deny)，长连接见 [6.6](#s-the-dataplane-choice) |
| 崩溃的 actor 不一定会被标记为已崩溃 | 进程退出后 20 分钟内，81 次采样中有 81 次仍为 `RUNNING` | [3.5](#s-crashed-and-revertactor) |
| 使用发布镜像安装 | 在第二台虚拟机（16 vCPU，23 GB）上耗时 162 s。在第一台虚拟机（24 vCPU，47 GB）上从源码构建先失败一次，随后耗时 266 s。机器不同，秒数仅供参考。 | [2.1](#s-install-with-ate-setup) |

请把这八条判断当作清单，在自己的集群上逐项核对。你的秒数会与我们不同。但状态、报错文本和事件顺序应当一致。

## 项目官网的说法，以及我们的实测结果 {#s-what-substrate-does-and-what-it-leaves-to-you-what-the-project-site-says-and-what-we-measured}

项目官网 ate.dev 随正式版同步升至 1.0。我们在 2026-11-12 查阅了该站点。它的文档页面由发布标签对应的同一批文件构建而成，我们在内容上未发现差异 {{docs}}。但它的首页列出了一些简短陈述，其中部分附带数字，却未注明前提条件。下表将每条陈述与我们的实测结果并排对照。

**我们实测**本表中的每项结果均来自 x86 服务器虚拟机，除非对应章节另行注明，否则均为单次运行。最后一列的章节注明了机器和运行次数。

| 官网说法 | 我们的实测结果 | 章节 |
|---|---|---|
| 空闲 agent 会自动挂起 | 未观察到。空闲 actor 保持 `RUNNING` 达 900 s。架构文档也写明由调用方请求挂起。 | [3.3](#s-suspendactor-and-resumeactor)、[9.1](#s-an-idle-suspender) |
| actor 恢复时间低于 `500ms` | 在 gVisor 下、从节点本地恢复、数据量不超过约 200 MiB 时，单次恢复和 10 并发恢复成立。1,000 MiB 时为 2.16 s。200 MiB 从对象存储恢复为 0.96 s。单节点同时 50 次恢复时中位数为 1.2 到 1.3 s，同时 300 次恢复时为 7.3 到 7.4 s。 | [3.3](#s-suspendactor-and-resumeactor)、[4.2](#s-sandbox-classes)、[4.5](#s-sizing-a-pool) |
| actor 可以在任意就绪 worker 上恢复 | 节点停机时未观察到。5 次恢复中有 5 次停留在持有快照的节点上。17 个用例中没有任何 actor 自动离开停机节点。在正确时机执行一次 `revert` 可在 7.1 s 内释放安静的 actor。节点执行 drain 后，3 个已挂起 actor 中有 3 个确实在另一节点上恢复了。 | [4.3](#s-placement)、[8.2](#s-when-a-dependency-is-down) |
| Kubernetes API 不在请求路径上 | 两种数据面均已确认。kube-apiserver 中断期间，来自 pod 的请求在 Envoy 上 86 s 内 103/103 成功，在 agentgateway 上 87 s 内 106/106 成功。 | [8.2](#s-when-a-dependency-is-down) |
| Kubernetes 负责故障恢复 | 对节点和 pod 成立。但停机节点上的 actor 需要运维人员介入：提前打标签、在合适时机回退，或等节点回归。驱逐之后，回归的节点一直保持空闲，直到我们手动迁移 pod。 | [8.2](#s-when-a-dependency-is-down)、[3.5](#s-crashed-and-revertactor) |
| 内存和文件在挂起后得以保留 | 在 memory 保真度下已确认。在另外两种保真度下，进程会重新启动。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| 未经认证无法入站访问 | 两种数据面的两个 actor 端口均已确认。但 agentgateway router 的统计端口无需凭证即可响应 `/metrics`。 | [6.1](#s-the-router-and-ingress) |
| 未配置策略无法出站访问 | 已确认。解析域名会收到 `NXDOMAIN`，直连 IP 会收到连接重置或 403。 | [6.2](#s-egresspolicy-and-default-deny) |
| actor 不持有真实密钥 | 占位符替换机制已确认。但如果上游服务把收到的请求头原样回显，就会把真实密钥泄露给 actor。 | [6.5](#s-credential-injection) |
| 每秒 `500+/s` 次挂起与恢复激活 | 未在单节点上复现。在两次运行中，24 vCPU 单节点在 50 到 300 并发下每秒完成 32 到 39 次恢复。瓶颈不在控制面，按我们的分析在于节点上的 gVisor 恢复操作。多节点测试已列入下一版计划，因此这还不构成对更大集群的结论。 | [4.5](#s-sizing-a-pool) |
| 达到容器运行时 `10×` 的密度 | 列入下一版计划。目前观察到：单个已挂起 actor 不占 worker、仅占 12.9 MB 节点磁盘，单个空闲 worker 占 16.7 MB 内存。我们尚未与容器运行时做直接对比。 | [4.5](#s-sizing-a-pool) |
| 支撑数百万个 agent | 列入下一版的多节点测试计划。目前观察到：单节点上存在 10,750 行 actor 记录时，数据库仅占 20 MB，单次恢复耗时仍为相同的 0.36 s。 | [4.5](#s-sizing-a-pool) |
| 运行间隙会擦除 worker 状态 | 列入下一版计划。安全页面将该保证标记为进行中。 | 暂无对应章节 |
| JWT 可与所有云厂商联邦互通 | 我们解码了一个 token。云联邦测试列入下一版计划。 | [5.3](#s-actor-jwts) |

有三条说法与我们的实测完全一致。有四条在官网未写明的前提下成立。有两条与我们观察到的现象不符。有一条未能在单节点上复现，另有四条留待下一版补测。那两条不符的陈述是你最需要提前做预案的地方。你必须自己发起挂起，也必须在节点停机时自行介入处置。

## 什么时候它不是合适的工具 {#s-what-substrate-does-and-what-it-leaves-to-you-when-this-is-the-wrong-tool}

Substrate 适合需要保留状态、但绝大多数时间处于空闲的会话。它不适合整天持续运行的 agent，因为这类 actor 永远不会释放它的 worker。它也不适合需要在沙箱内部使用 GPU 的工作负载。[第 7.4 节](#s-when-to-choose-substrate)对比了几种替代方案，[第 8.5 节](#s-limits-at-v1-0-0)列出了 v1.0.0 的限制。

```takeaways
- 在规划任何容量之前，先算清同一时刻处于运行态的会话数量。
- 在你自己的 harness 里发起 SuspendActor 调用，或者选用会主动发送它的 harness。
- 自行规划 WorkerPool 大小，因为 Substrate 不会替你调整它。
- 在 v1.0.0 中把 GPU 推理放在 actor 外部。
- 在依赖 Substrate 之前，先在自己的集群上逐一验证这八条核心判断。
```

Sources: capture/lab/summary/scale-x86.json, capture/lab/summary/bursts-one-node-x86.json, capture/lab/summary/restore-limit-x86.json, capture/lab/summary/node-drain-x86.json, capture/lab/summary/node-loss-x86.json, capture/lab/summary/dependency-loss-agw-x86.json, capture/lab/summary/network-x86.json, capture/lab/P-node-loss/10-a-quiet-revert.tsv, capture/lab/P-node-loss/80-tag-rescue.tsv, capture/lab/Q-network/m-router-ports/agentgateway/11-port-probes-supplement.txt, capture/lab/summary/failures-x86.json, capture/lab/summary/validation-memory-x86.json, capture/lab/V-validation/11-process-exit-long-watch/10-watch.tsv, capture/lab/B-lifecycle/10-trace.tsv, capture/lab/B-lifecycle/13-workers.txt, capture/lab/A-quickstart/60-state.log, capture/lab/I-capacity/01-unplanned-full-pool-503.tsv, capture/lab/summary/parking-x86.json, capture/lab/summary/kagent-turns-x86.json, capture/lab/summary/resume-x86.json, capture/lab/summary/install-steps.json, capture/lab/E-dependency-loss/20-analysis.txt, capture/lab/J-container-death/10-trace.tsv, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/90-stop-while-running.tsv, capture/lab/summary/microvm-x86.json; api/ateapi/v1/ateapi.proto, docs/reference/api-guide.md, docs/get-started/quickstart.md, docs/reference/sandbox-classes.md, docs/concepts/architecture.md, docs/get-started/overview.md, docs/security/security.md, docs/guides/benchmarking.md, site/layouts/_shortcodes/home.html, and README.md at v1.0.0; the project site ate.dev, read 2026-11-12.
