# v1.0.0 的能力边界

> 在 v1.0.0 中，Substrate 会按指令运行、挂起和恢复 actor，但把何时挂起、池容量大小、故障切换以及密钥轮换全部留给了你。

你正在规划上线方案，顺手列出了平台应该替你做好的几件事：自动停掉空闲会话、在负载上升时自动扩容、在单个 Pod 丢失时照常运转。但对于 Agent Substrate v1.0.0 来说，这三条全都不成立，而且官方发布说明并没有把它们集中写在同一处。

读完本节后，你能列出 Substrate 在 v1.0.0 尚未提供的能力。你还能分辨本手册中哪些结论出自实测，哪些实验要等到下一版。

## Substrate 留给你的工作 {#s-limits-at-v1-0-0-what-substrate-leaves-to-you}

[图 8.5](#fig-8-5) 把平台团队通常期望完成的各项职责，与 v1.0.0 中实际承担它的那一方逐一对照。

```figure
id: fig-8-5
kind: comparison
title: v1.0.0 中各项职责的归属
claim: Substrate 只执行你发出的生命周期指令，至于何时发出这些指令，则必须由你的 harness 或平台团队来决定.
caption: 每一行从左到右阅读。左列是 Substrate 负责的部分，右列是你或你的 harness 必须补齐的部分。 From the code at v1.0.0 and the runs in capture/lab/B-lifecycle/10-trace.tsv and capture/lab/J-container-death/10-trace.tsv.
```

### 没有空闲自动挂起 {#s-limits-at-v1-0-0-no-idle-suspend}

Substrate 中没有任何组件会因为 actor 没收到请求而自动挂起它。**代码**里无论 `ate-api-server`、`atelet` 还是两种 worker 都没有空闲计时器。worker API 虽然定义了一个供 worker 主动请求挂起的方法 `RequestActorSuspend`，`atelet` 会转发这个调用，仓库里也提供了对应的客户端库，但 v1.0.0 中没有任何 worker 调用该库，因此实际上什么也不会触发。

**我们测得**了这一行为，运行在一台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上。一个 actor 连续 900 s 未收到请求，在 60/60 次采样中均保持 RUNNING。整段时间里，运行中的 actor 都会在 worker 上占住其完整的 CPU 和内存配额。

必须由 harness 主动调用 `SuspendActor`。正如[第 7.1 节](#s-kagent-on-substrate)所示，kagent 在每一轮对话结束后都会调用它（我们的实测中 98/98 轮皆如此）。如果你自己编写 harness，挂起调用应该是你要写的第一个功能。

### 没有自动扩缩容，也不支持超卖 {#s-limits-at-v1-0-0-no-autoscaler-and-no-overcommit}

WorkerPool 的 `replicas` 是固定数值，安装后的任何组件都不会改动它。WorkerPool 资源提供了 scale 子资源，因此可以接入外部自动扩缩容控制器；接入实测已列入下一版计划。但 CPU 和内存实际使用率都不是好信号，因为运行中的 actor 无论忙闲都会占满自己声明的上限。

Substrate 记账时同样按每个运行中 actor 声明的完整上限扣减容量。公开 issue 里有一项按低于上限的比例记账的提案，但维护者把它排到了发版之后。

**我们测得**了它在 kagent 实验中的效果，运行在第二台 x86 服务器虚拟机（16 vCPU、31 GB）上。一轮测试同时发起 24 个回合：单个 worker 上报 16,000 millicores，每个 actor 预留 1,000 millicores。结果 worker 在跑到 16 个运行中 actor 时停止接纳，其余 8 个回合只能排队等待。

当池满载时，请求最多等待 5 s 就会收到 503。池容量的计算方法见[第 4.5 节](#s-sizing-a-pool)。

### 不支持 GPU {#s-limits-at-v1-0-0-no-gpu}

v1.0.0 的 ActorTemplate 只能声明两种资源：`cpuMillicores` 和 `memoryBytes`。API 中没有任何 GPU 或其他硬件设备字段，因此我们没有做 GPU 测试。

### 单副本组件 {#s-limits-at-v1-0-0-single-replica-components}

**代码**在安装清单中设定的各组件副本数如下。

| 组件 | 副本数 | 当这唯一一个 Pod 不可用时会中断什么 |
|---|---|---|
| `ate-api-server` | 2 | 只要还有一个副本存活，就无中断 |
| `ate-idp-server` | 2 | 只要还有一个副本存活，就无中断 |
| `atenet-router` | 1 | 发往所有 actor 的全部请求 |
| `atenet-egress` | 1 | 从 actor 发起的全部新建出站连接 |
| `ate-controller` | 1 | 对 worker 池的变更 |
| `podcertificate-controller` | 1 | 新证书签发与证书续期 |
| 内置 Postgres | 1 | 全部请求，如[第 8.2 节](#s-when-a-dependency-is-down)所测 |

除实测过的 Postgres 一行外，右列均基于我们对请求路径的阅读。路由器把驻留中的请求保存在内存中，优雅关闭不会丢弃它们：收到停止信号后，路由器会继续保留驻留请求，直到每一条都用完自己的驻留预算并得到正常响应 {{docs}}。标志 `--drain-timeout` 控制这段等待上限，其默认值长于驻留预算 {{code}}。只有崩溃、强杀或排空超过 `--drain-timeout` 才会丢弃驻留请求。

我们在[第 8.2 节](#s-when-a-dependency-is-down)中做过一次路由器重启修复。重启对驻留请求的影响，以及出站网关重启的影响，均已列入下一版实验。

### 崩溃检测存在盲区 {#s-limits-at-v1-0-0-crash-detection-has-a-gap}

当沙箱整个消亡或内核因内存超限杀掉进程时，Substrate 会将 actor 标记为崩溃。但如果沙箱本身还在、只是里面的进程自己退出了，Substrate 不会察觉，[第 8.3 节](#s-symptom-cause-fix)展示了这一情形。针对该检测机制的设计讨论在公开 issue 中仍处于开启状态。

**我们测得**了那台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上的两个同类 actor。进程退出后，两者在长达 20 分 36 s（81 次和 80 次采样）内均显示 RUNNING；发往其中一个的全部 20 次请求均返回 503；整段时间里它们各自占着 worker 的 1,000 millicores。直到我们发出第一次挂起调用，挂起失败才把 actor 标为崩溃。更长时间的观察以及 worker 重启后的表现已列入下一版计划。

当运行中 actor 所在节点停机时，Substrate 同样不会将其标为崩溃。在双 worker 节点集群上，我们连续探测了 10 分钟，该 actor 始终显示 RUNNING，全部 150 次请求都返回 503。

### actor 不会自行离开宕机节点 {#s-limits-at-v1-0-0-an-actor-does-not-leave-a-dead-node-by-itself}

挂起状态的 actor 绑定在上一次挂起所在的节点上；当该节点停机时，Substrate v1.0.0 不会释放这一绑定。

**我们测得**了第二台 x86 服务器虚拟机（16 vCPU、23 GB）上双 worker 节点的四种场景，每种一个 actor。其中一个 actor 在对象存储里明明已有完整快照，却从首条请求起在停机节点上停留在 RESUMING 长达 5 分 33 s，并在停机命令后 5 分 44 s 进入崩溃，而此时另一节点上正有两个空闲 worker。中断期间我们对三个 actor 发起的 4 次 `revert` 全部失败或未产生持久效果。

停机命令发出后，该节点的 worker 在 43 到 51 s 内仍被列为活跃，这段时间里新的恢复请求仍可能被派往死节点。Kubernetes 在 5 分钟后将 worker Pod 迁往另一节点，且节点恢复后不会迁回。完整时间线见[第 4.3 节](#s-placement)。

**我们测得**了第二台 x86 服务器虚拟机（16 vCPU、23 GB）上另外 13 种默认计时器下的节点停机场景，各测一次。没有任何一个 actor 自行离开停机节点。只有一种场景下执行一次 `revert` 释放了 actor：以 `--mode sync` 挂起、停机后未收到过请求，且 worker 已被标为不可用；那次回退耗时 7.1 s。在其他所有场景下，`revert` 都把 actor 留在 REVERTING 直到节点回来。而用停机前打好的 tag 新建 actor，在 3/3 次救援中都在 1.2 s 后响应了首条请求。

因此节点丢失后的恢复必须由你自己建设。Substrate 不会迁移 actor，也不会把池 Pod 迁回回归的节点。完整操作手册见[第 8.2 节](#s-when-a-dependency-is-down)。

### 路由器上的访问控制粒度较粗 {#s-limits-at-v1-0-0-access-is-coarse-at-the-router}

入站白名单保存的是客户端身份列表，名单中的每一个客户端都能访问任意 atespace 里的任意 actor。按 atespace 划分的访问策略管的是 API 调用（详见[第 5.2 节](#s-access-policies)），在 v1.0.0 中并不管控经由路由器的请求。

### 密钥轮换全靠手动 {#s-limits-at-v1-0-0-manual-key-rotation}

签发 actor JWT 的密钥保存在由运维手动维护的密钥池中。CLI 提供了 `kubectl ate admin add-jwt-key`、`activate-jwt-key` 和 `remove-jwt-key`，文档规定了各步之间的等待时长，但没有任何组件会定时自动轮换密钥。[第 5.3 节](#s-actor-jwts)介绍了这种令牌。我们的安装只有一个密钥，解码出的令牌中标明了它的 ID。完整轮换实验已列入下一版计划。

### 挂起不会等待在途请求 {#s-limits-at-v1-0-0-a-suspend-does-not-wait-for-requests}

`SuspendActor` 会立刻停止沙箱。那一刻尚未完成的在途请求会收到 503，而挂起调用本身仍报告成功。我们在两种挂起模式下都复现了这一现象，详见[第 3.3 节](#s-suspendactor-and-resumeactor)。发起挂起的调用方必须自行确认 actor 已处于空闲。

### 预览特性默认关闭 {#s-limits-at-v1-0-0-preview-features-are-off}

有三项特性藏在服务端标志与客户端标志之后，默认全部关闭。

| 预览特性名称 | 新增能力 |
|---|---|
| `ExternalVolumes` | 供 actor 挂载且不纳入快照的 CSI 卷 |
| `GoldenEgressPolicy` | 为构建黄金快照的 actor 配置出站策略 |
| `PerTemplateSnapshotLocation` | 为每个模板单独指定快照位置，替代集群级全局位置 |

要启用其中一项，必须给所有组件加上 `--preview` 及特性名，并向 `kubectl ate` 传入 `--preview`。不带客户端标志的请求会按特性关闭处理。我们用带有 `goldenEgressPolicy` 字段的模板测遍了全部四种开关组合。

| 服务端 `--preview` | `kubectl ate --preview` | `create actor-template` 结果 |
|---|---|---|
| 空 | 否 | `InvalidArgument desc = actor_template.golden_egress_policy: Forbidden` |
| 空 | 是 | 同上错误 |
| `GoldenEgressPolicy` | 否 | 同上错误 |
| `GoldenEgressPolicy` | 是 | 被接受，且黄金 tag 在 30 s 内就绪 |

```listing
title: 缺少两个开关之一时的报错
source: capture/lab/V-validation/10-preview-feature/10-preview.tsv
lang: text
note: 服务端开关已开启但缺少客户端标志时的一行追踪记录。
---
2026-11-12T13:06:36.842Z	on	no-flag	Error: failed to create actor template: rpc error: code = InvalidArgument desc = actor_template.golden_egress_policy: Forbidden 
```

我们在那台 x86 服务器虚拟机上把四种组合各测了一遍。报错既不点名预览特性名也不点名标志，因此你必须自己知道这是一个预览字段。模板一旦创建成功，不带客户端标志执行 `kubectl ate get` 也能读取它。

我们的测试有两点局限。我们只通过编辑 Deployment 在 `ate-api-server` 上加了该标志，而文档推荐通过 `ate-setup` 给所有组件统一开启。验证黄金 actor 出站规则实际生效的实验已列入下一版。本手册的其余实验全部在 `--preview=` 为空的情况下运行，因此并未涵盖这三项特性启用后的行为。

### 其他你会碰到的细碎限制 {#s-limits-at-v1-0-0-smaller-limits-that-will-reach-you}

- 已经打开的响应流或透传连接不会随出站规则删除而立刻断开。删掉规则后，新请求以及复用连接上的下一次请求会在 9 s 内被拒，但要切断其余已建立连接只能靠挂起，详见[第 6.6 节](#s-the-dataplane-choice)。
- 在 agentgateway 上，Secret 变更最多需要 5 分钟才会反映到请求中。我们在那里测得 100.6 到 280.5 s，而在 Envoy 上仅需 1.0 到 1.6 s，详见[第 6.5 节](#s-credential-injection)。
- 出站网关默认只信任公共根证书。访问私有 CA 签发证书的主机时返回 503，直到我们替换掉代理容器里的根证书文件；而且重跑安装程序会冲掉这个补丁，详见[第 6.4 节](#s-tls-interception)。
- 在 agentgateway 上，路由器的统计端口 15020 免鉴权对外暴露 `/metrics`，且出站网关在每次安装后都以 `debug` 级别打日志，详见[第 6.1 节](#s-the-router-and-ingress)和[第 6.6 节](#s-the-dataplane-choice)。
- `kubectl ate delete tag` 允许直接删掉模板正在使用的黄金 tag。之后模板仍列出这个已消失的 tag，导致 `create actor` 报 `Tag not found`，详见[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)。
- 无论 CPU 上限设成多少，actor 内部始终看到 2 颗 CPU，但配额本身是硬上限，实测见[第 4.1 节](#s-workerpool)。
- 名称即身份。文档警告绝不要复用已删除 atespace 的名称，因为曾授予旧 atespace 的权限可能会落到新 atespace 头上。
- Postgres 是唯一支持的元数据存储。维护者在发版前拒绝了引入存储插件的方案。
- API 对持久化目录没有大小上限，因此单个 actor 就可能写满节点磁盘。这一问题来自公开 issue，相关实测已列入下一版计划。
- gVisor 沙箱类接受为每个容器单独声明配额，但实际只强制执行 actor 级别的上限。

**我们的立场：** 上述限制没有哪一条会让 v1.0.0 无法使用，但合在一起说明 Substrate 只是整套平台里的一层。请为四项工程投入做好预算：负责挂起的 harness、读取空闲 worker 槽位的自动扩缩容控制器、带故障切换的外部数据库，以及检测死进程的探针。[第 7.4 节](#s-when-to-choose-substrate)权衡了这笔成本与替代方案。

## 下一版计划 {#s-next-edition}

本版手册的所有实测数据都来自我们自有机器上的 kind 集群。下一版将补充下列实验。在此之前，请将表中的每一项视作尚未实测。

本版的大多数数据来自单节点 kind 集群，另有一个双 worker 节点集群。每个集群只跑一种数据面。除两次实验（一次在同机集群外，一次在另一台虚拟机上）外，对象存储全部部署在集群内部。

| 领域 | 计划补充的实验 |
|---|---|
| 云平台 | 优先 GKE，其次其他托管 Kubernetes 服务 |
| 存储 | Google Cloud Storage、Amazon S3、通往存储桶的真实 100 ms 延迟链路、跨虚拟机 100 ms 延迟下多轮 1,000 MiB 周期、托管 Postgres、丢包型 Postgres 中断、连接池以及两处存储的恢复演练。另外排查 Postgres 中断后某运行中 actor 一直卡在 504 的根因（我们遇到过一次，尚未查明） |
| 规模 | 单集群超过 10,750 条 actor 记录、超过 450 个各自拥有快照的 actor、超过 300 并发恢复、单节点超过 300 个 worker、多节点突发恢复、针对仅存于存储桶快照的突发恢复、查明 gVisor 恢复内部是什么卡住了约 37 次/秒的速率。还有调高 Postgres 连接上限后增加 `ate-api-server` 副本数、200 与 300 并发的第三轮复测、超过 24 个并发回合、超过两个 worker 节点、跨节点超过 20 个 actor，以及验证官网宣称的百万智能体与 10 倍密度 |
| 沙箱 | arm64 上的 microVM 沙箱类、搭配 agentgateway、从对象存储恢复、超过 500 MiB 内存以及跨 CPU 型号恢复。另加带 init 系统的镜像、非 root 镜像与大型根文件系统 |
| 智能体 | 在 kagent 后接入托管模型、GPU 模型或足以胜任真实任务的模型；在模型网关后接入真实模型；测试设限下失控的 kagent 回合；测试 ModelConfig 的 `maxCompletionTokens` 字段；经模型网关的流式输出与客户端鉴权；codex 与 claude harness；经出站网关访问 MCP 服务器 |
| 生命周期 | 保留 actor 的 v0.6.0 升级、两个受支持正式版之间的升级、跨 schema 变更回滚、多节点或 microVM 类升级、升级步骤第三轮复测。另加带 PodDisruptionBudget 的节点排空、排空运行 `ate-system` 的节点、排空后前 20 s 内发起回退、恢复误删的黄金 tag，以及在本虚拟机上测试慢启动应用在两种较低保真度下的恢复 |
| 网络 | 用挂起切断 `tlsPassthrough` 连接、定位拦截握手耗时 0.6 s 的具体步骤、`atenet-router` 的日志级别、重启 `atenet-egress` 能否刷新凭据、agentgateway 统计端口上所有指标标签的内容，以及 Envoy 容器的 9902 端口 |
| 资源限制 | 负载下的内存上限、单 worker 上多个繁忙 actor 并发时的 CPU 上限、接入外部自动扩缩容控制器，以及持久化目录写满节点磁盘 |
| 身份认证 | 使用公开密钥验证 actor JWT 签名、完整密钥轮换、对接第二签发方或云厂商联合身份，以及为客户端配置第二令牌签发方 |
| 快照 | 查明为何 Python actor 的对象存储副本只有节点副本的一半，而随机字节 actor 两者相等 |
| 故障 | 死进程保持 `RUNNING` 超过 20 分钟或跨越 worker 重启、多节点上的三次依赖中断、中断期间的出站访问、路由器重启期间的驻留请求、出站网关重启。另加存活但失联的节点、断电或断网节点、microVM 或 agentgateway 上的节点丢失、按 CPU 或 actor 数量满载的节点、具备空闲 worker 时的第二次 Kubernetes API 中断恢复测试、含第三个备用节点的池、调整 Kubernetes 节点计时器。此外追查两项未明原因：90 s 无响应的突发请求，以及数据库中断后停留在 `ACTOR_STATE_RESUMING` 的 actor |
| Agent Executor | 任务中使用托管或大模型、配可用模型跑通示例智能体、任务期间节点丢失、大型或私有仓库克隆、由镜像以命令启动的 MCP 服务器、含已列服务器的 MCP registry、集群外部 MCP 服务器，以及在其指定 Substrate 提交上测试 v0.3.1 |
| Apple Silicon | 超过 200 MiB 的 actor，以及从对象存储恢复 |
| 预览特性 | 在上游 Substrate 上实测 `ExternalVolumes` 和 `PerTemplateSnapshotLocation`、为所有组件开启标志，以及验证黄金出站策略的实际行为 |

在这些实验完成之前，正文中涉及上述领域的任何结论都来自该标签下的代码或文档，并且文中会明确注明来源。

```takeaways
- 第一时间在你的 harness 里实现挂起调用，因为 Substrate 永远不会自动挂起空闲 actor。
- 按空闲 worker 槽位数扩缩容 WorkerPool，不要按 CPU 使用率。
- 集群承载生产依赖之前，将路由器扩到多副本并做实测。
- 盯紧 `upstream connect error` 503，用它发现死进程或宕机节点。
- 把节点停机按中断事件做预案，因为没有任何 actor 会自行离开死节点。
- 基于第 8.2 节编写自己的节点丢失操作手册，并提前为必须迁移的 actor 打好 tag。
- 保持预览特性关闭，除非你接受本手册只验证了如何开启它们。
- 只挂起空闲 actor，因为挂起会立刻掐断在途请求。
- 目前请把 GKE 与云存储桶相关内容视作文档说明，把我们的升级数据视作两次从候选版出发的实测。
```

Sources: capture/lab/summary/upgrade-x86.json, capture/lab/summary/scale-x86.json, capture/lab/summary/bursts-one-node-x86.json, capture/lab/summary/restore-limit-x86.json, capture/lab/summary/object-store-x86.json, capture/lab/summary/node-drain-x86.json, api/ateapi/v1/ateapi.proto (Resources, RequestActorSuspend, AccessPolicy), internal/preview/preview.go, api/infra/k8s/ate/v1/workerpool_types.go (replicas and the scale subresource), manifests/ate-install/ate-api-server.yaml, ate-idp-server.yaml, atenet-router.yaml, atenet-egress.yaml, ate-controller.yaml, pod-certificate-controller.yaml and postgres/postgres.yaml (replica counts), cmd/kubectl-ate/internal/cmd/admin.go, cmd/ate-setup/commands.md (the ingress allowlist) at v1.0.0; docs/guides/actor-jwt-key-rotation.md, docs/dev/preview-gates.md, docs/reference/api-guide.md and docs/reference/sandbox-classes.md at v1.0.0; issues #3775 and #2972 (dead process detection), #3441 (overcommit), #3589 (ingress authorization), #3203 (storage plugins), #3602 (durable directory size), #3347 (name reuse), #3285 (open connections); capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/75-stop-after-upload-revert.tsv, capture/lab/L-gaps/multinode/80-stop-before-upload.tsv, capture/lab/L-gaps/multinode/90-stop-while-running.tsv, capture/lab/L-gaps/multinode/96-controller-events.log, capture/lab/L-gaps/multinode/85-node-return.tsv, capture/lab/summary/node-loss-x86.json, capture/lab/P-node-loss/10-a-quiet-revert.tsv, capture/lab/P-node-loss/80-tag-rescue.tsv, capture/lab/P-node-loss/96-golden-tag-deleted.txt, capture/lab/summary/rotation-x86.json, capture/lab/summary/network-x86.json, capture/lab/summary/cpu-limit-x86.json, capture/lab/summary/microvm-x86.json, capture/lab/B-lifecycle/10-trace.tsv, capture/lab/J-container-death/10-trace.tsv, capture/lab/K-kagent/parallel/, capture/lab/K-kagent/logs/actor-state-changes.tsv, capture/lab/C-resume-vs-size/31-atelet-args-patched.txt, capture/lab/I-capacity/17-router-args.txt, capture/lab/summary/failures-x86.json, capture/lab/summary/kagent-turns-x86.json, capture/lab/V-validation/10-preview-feature/10-preview.tsv, capture/lab/V-validation/10-preview-feature/tmpl-gep.yaml, capture/lab/V-validation/11-process-exit-long-watch/10-watch.tsv, capture/lab/V-validation/11-process-exit-long-watch/11-workers-end.txt, capture/lab/V-validation/12-suspend-during-request/10-inflight.tsv, capture/lab/V-validation/09-actor-jwt/16-jwks-key-ids.json, capture/lab/V-validation/03-parallel-resume/24-summary.tsv., capture/lab/summary/remote-store-x86.json, capture/lab/summary/remote-postgres-x86.json
