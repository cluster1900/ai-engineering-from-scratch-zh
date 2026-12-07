# 当依赖组件不可用时

> 发往运行中 actor 的请求需要 Postgres 和 `ate-api-server`，从不依赖 Kubernetes API server，而每种故障都有各自对应的错误文本。

所有智能体在同一分钟内开始报错。worker Pod 健康，这些 actor 一分钟前也还在正常运行。你有三个怀疑对象：数据库、Substrate API 服务器和 Kubernetes API server。只要认得这三种模式，响应体就会告诉你究竟是哪一个出了问题。

读完本节后，你能根据状态码、耗时和响应体判断是哪个依赖宕机。你还能说出恢复需要多长时间，以及节点重启会对 actor 造成什么影响。

## 为什么运行中的 actor 依赖数据库 {#s-when-a-dependency-is-down-why-a-running-actor-needs-the-database}

路由器不记忆 actor 运行在哪个节点上。每来一条请求，路由器都会向 `ate-api-server` 调用 `ResumeActor`，而 `ate-api-server` 会从 Postgres 读取对应的 actor 行。对于运行中的 actor，返回值就是 worker 地址，这次调用开销是一次数据库读。[第 1.2 节](#s-one-request-from-client-to-actor)追踪了整条路径。Kubernetes API server 不在这条路径上：Kubernetes 启动好 Pod 之后，请求路径就不会再向它发起任何查询。

我们在三条请求流同时运行的情况下，依次撤掉每一个依赖来验证这一论断。

- **running：** 从一个持有客户端证书的 Pod 中，每秒向一个处于 RUNNING 状态的 actor `e-run` 发送一次请求。
- **suspended：** 每隔 5 s 向一个新的 SUSPENDED actor 发送请求，因此每次请求都需要完整恢复。
- **proxy：** 从集群外部经由 `kubectl ate proxy`，每秒向 `e-run` 发送一次请求。

**我们测得**的数据来自第二台 x86 服务器虚拟机（16 vCPU、23 GB），采用 Envoy 数据面。在注入中断之前，running 流的中位耗时是 27 ms（n=30），一次全新恢复的中位耗时是 411 ms（n=6）。客户端超时设为 9 s。[图 8.2](#fig-8-2) 按秒展示了这三次中断。

```figure
id: fig-8-2
kind: timeline
title: 三次中断，逐秒对照
claim: 没有 Postgres 或没有 ate-api-server 时请求全部失败，而没有 Kubernetes API server 时集群内部的每一条请求都成功了.
caption: 每个面板从左到右阅读。零点是依赖中断的那一秒，灰色色带表示中断期间。请求成功时竖条为绿色，失败时为玫瑰红色。每行末尾的数字是失败请求总数。 From capture/lab/summary/dependency-loss-x86.json.
```

## Postgres 宕机：先卡住，后报 500 {#s-when-a-dependency-is-down-postgres-down-a-hang-then-500}

我们将 Postgres StatefulSet 缩容到 0 并持续 61 s。running 流在下一秒就开始失败：每条请求都一直等待，直到 9 s 时客户端主动放弃。当 Postgres 恢复时仍处于打开状态的请求则返回了 500。

```listing
title: 三次中断期间各请求流的返回结果
source: capture/lab/E-dependency-loss/12-probe-incluster.tsv
lang: text
note: 每种失败类型各取一行。各列依次为开始时间、请求流、actor、状态码、耗时（秒）和响应体。状态码 000 表示客户端超时。
---
1794481295	running	e-run	000	9.002294
…
1794481358	running	e-run	500	2.311091	error resuming actor lab-e/e-run
…
1794481304	suspended	e-s-009	503	5.013150	actor lab-e/e-s-009 unavailable
…
1794481454	running	e-run	503	4.539254	actor lab-e/e-run unavailable
```

**我们测得**在这次中断中，running 流发出的 158 次请求失败了 66 次。首次失败出现在缩容后 1 s，最后一次失败出现在 66 s，也就是 Postgres 报告就绪后的第 3 s。恢复操作需要更长时间才能复原：新挂起 actor 的请求一直失败到第 90 s，即 Postgres 就绪后 27 s。它们报错表现为 5 s 后返回 503 且响应体为 `actor lab-e/e-s-009 unavailable`，或者返回 500 且响应体为 `error resuming actor`。

这 27 s 非常关键。如果监控面板只盯着运行中的 actor，它会在新会话真正能启动之前整整半分钟就报「已恢复」。

起初这个延迟只来自一台机器上的一次运行，而下面的实验复现了它。后来另一场演练跑在另一台机器上，即第二台 x86 服务器虚拟机（16 vCPU、31 GB），Postgres 停机约 30 s。在那里，一个挂起 actor 在 Postgres 就绪 0.4 s 后就给出了响应。两次运行在机器和停机时长上都不同，因此我们不做对比结论，规划时请按更长的延迟做准备。[故障演练](#s-a-failure-drill)展示了短恢复的那次情形。

**我们测得**了导致长延迟的原因，这是在那台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上做的第三次运行，单次中断。该集群使用外部 Postgres，数据库停机 60.6 s。运行中的 actor 在 Postgres 就绪 0.7 s 后恢复响应，而挂起 actor 的恢复持续失败，最后一条失败的恢复请求发于就绪后 28.7 s。`ate-api-server` 日志中有一条失败的恢复记录写着 `worker cache not ready`，而日志行 `worker cache synced` 直到就绪后 29.5 s 才出现。

也就是说，API 服务器能立刻服务运行中的 actor，但在其 worker 列表重新填满之前无法调度新 actor。内置数据库和外部数据库的这段延迟几乎一致，分别为 27 s 和 29 s。该外部数据库的安装过程见[第 8.1 节](#s-postgres-and-the-object-store)。

**我们测得**了第二台 x86 服务器虚拟机（16 vCPU、23 GB）上另外两次各约 63 s 的中断，数据库运行在同一宿主机的另一台虚拟机上。在第二次中断中，运行中的 actor 在 219 次请求中失败了 69 次，在 Postgres 就绪 5.2 s 后恢复响应；恢复操作在 44 次请求中失败了 18 次，最后一条失败的恢复请求发于就绪后 23.2 s。

那次中断的日志揭示了为何延迟总在半分钟左右：`ate-api-server` 的 worker 缓存依次在 1、2、4、8 和 16 s 后重试读取 worker 列表，下一次重试在 30 s 后发起并成功，落在 Postgres 就绪后 26.9 s。可见这段延迟源于停机期间不断退避增长的重试计时器，而不是 API 服务器需要做半分钟的同步工作。

**我们测得**了那台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上内置数据库的另外三次中断，每次持续约 63 s。三次中断在新建集群上依次运行，使用三个运行中的 actor 和同样的请求流。worker 缓存在 Postgres 就绪后分别于 28.1、25.8 和 29.3 s 重新同步完成。

| 轮次 | 中断期间服务的运行中 actor 请求 | 整轮失败次数与类型 | 最后一条失败恢复的发送时刻（就绪后） |
|---|---|---|---|
| 1 | 63 次中 0 次 | 215 次中 70 次：61 次触发 9 s 客户端超时，9 次返回 500 | 24.4 s |
| 2 | 63 次中 0 次 | 215 次中 67 次：58 次触发客户端超时，9 次返回 500 | 24.8 s |
| 3 | 63 次中 4 次 | 214 次中 60 次：55 次在中位 3.01 s 后返回 503 `unavailable`，5 次返回 500 | 25.9 s |

在同一个集群上，错误文本竟然随轮次发生变化。因此不要仅凭状态码来区分数据库中断和 API 中断。但最后一条失败恢复的时间窗口始终没变：我们现在手头有七次数据库中断记录，跨两台虚拟机、三种部署位置，每一次的最后一条失败恢复都发在 Postgres 就绪后的 23 到 29 s 之间。

还有两个信号指向数据库。两个 `ate-api-server` Pod 仍处于 `Running`，但就绪容器数降为 1/2。此时 CLI 会打印 `Error: failed to connect to ate-api-server: no ready api pods in ate-system`。这条报错嘴上说的是 API 服务器，根因却是 Postgres。看到它时先查数据库。

### 一个运行中的 actor 一直返回 504，直到路由器重启 {#s-when-a-dependency-is-down-one-running-actor-stayed-at-504-until-the-router-restarted}

上面那两次跨机数据库中断里的第一次，收尾方式与众不同。**我们测得**过这一次现象。Postgres 恢复后，有一个运行中的 actor 在我们观察的 121 s 内没有成功响应过哪怕一条请求。在那轮测试中，它 232 次请求失败了 185 次，每次都卡到 9 s 客户端超时。把超时调长后，随后的 8 次请求都在 10.01 s 时返回 504。而另外两个运行中的 actor 都在 0.04 s 内正常响应，API 也把这个 actor 报告为 `ACTOR_STATE_RUNNING`。

路由器日志为该 actor 打印了 `ResumeActor`，却没有任何返回结果。执行 `kubectl ate resume actor` 在 0.17 s 内返回，但毫无改观。同步挂起在 0.67 s 内成功，可随后的两条请求依然返回 504。我们在 Postgres 就绪 357 s 后重启了 `atenet-router` Deployment，重启耗时 7 s。下一条请求在 0.33 s 内返回 200，计数为 49，说明 actor 的状态完好无损。

我们还没有查明根因，排查它已列入下一版计划。这在跨机数据库的 2 次中断里发生了 1 次，在同机外部数据库的 1 次中断和内置数据库的 4 次中断里都没有发生。在最后三次中断的每一次结束后，我们向 6 个运行中的 actor 各发了 3 条请求，每次都是 18/18 返回 200。也就是说，我们在 7 次数据库中断里遇到了 1 次。

**我们的立场：** 数据库中断恢复后，向每个关键的运行中 actor 发一条探测请求。如果某一个在 10 s 后返回 504 而其余的都能正常应答，重启 `atenet-router`。不要回退该 actor，因为它的状态没有损坏。

## ate-api-server 宕机：3 到 5 秒内返回 503 {#s-when-a-dependency-is-down-ate-api-server-down-503-in-3-to-5-seconds}

我们将 `ate-api-server` Deployment 缩容到 0 并持续 60 s。每一条请求流都返回了同样的响应体 `actor lab-e/e-run unavailable`，状态码为 503。

**我们测得**在这次中断中，running 流发出的 166 次请求失败了 60 次。失败请求的中位耗时为 3.01 s，最长为 5.02 s。这 5 s 就是路由器的请求驻留预算，详见[第 4.4 节](#s-request-parking)：路由器先扣住请求并持续重试，直到预算耗尽。

首次失败出现在缩容后 6 s，最后一次失败出现在扩容恢复后 5 s。复原不需要人工干预，路由器会自行发现新的 Pod。

**我们测得**了在那台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上的第二次运行，测过一次，API Pod 停机 70.1 s。running 流在 235 次请求中失败了 75 次，全部为 503 `unavailable`，中位耗时 3.01 s，最长 5.02 s。首次失败出现在缩容后 5 s，最后一次出现在扩容后 5 s。与第一次运行精确到秒地一致。

对照本次运行中运行中 actor 的两种表现：没有 Postgres 时客户端等到自身超时，没有 `ate-api-server` 时客户端在 5 s 内收到 503。

不要对响应体过度解读。503 加上单独的 `unavailable`（后面没有任何附加说明）只表示路由器没有从 `ate-api-server` 收到应答，并不说明原因。同样的响应体在 Postgres 中断时也会出现：那次运行中有 10 条挂起 actor 的恢复请求收到了它，而在[第 9.4 节](#s-a-failure-drill)的演练中，Postgres 停机期间运行中 actor 和挂起 actor 都收到了它。所以见到这条响应体时，两处都要查：`ate-api-server` Pod 是否就绪，以及 Postgres 是否正常。

[图 8.2c](#fig-8-2c) 绘制了 running 流中每一条请求的耗时。

```figure
id: fig-8-2c
kind: chart
title: 三次中断期间每条请求的耗时
claim: 没有 Postgres 时失败请求耗尽了客户端 9 s 超时，而没有 ate-api-server 时最长只耗时 5 s.
caption: 每个玫瑰红圆点表示发往运行中 actor 的一次失败请求，横坐标为发送时刻，纵坐标为等到响应的耗时。绿线表示返回 200 的请求。 From capture/lab/summary/dependency-loss-x86.json.
```

## Kubernetes API server 宕机：除代理外毫无影响 {#s-when-a-dependency-is-down-kubernetes-api-server-down-nothing-except-the-proxy}

我们将 kube-apiserver 静态 Pod 清单移出节点 86 s。期间 `kubectl` 打印 `Unable to connect to the server: EOF`。

**我们测得**在 86 s 中断期间，running 流 86 次请求全部成功，挂起 actor 的 17 次恢复也全部成功，集群内总计 103/103。放宽到从中断前 10 s 一直持续到清单放回后 95 s 的整段窗口，全部 223/223 次请求均成功。一次恢复需要 worker、快照、Postgres 和 `ate-api-server`，不需要 Kubernetes。

**我们测得**了那台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上运行中 actor 的第二次实验，测过一次。API server 停机 90.7 s，期间一个运行中的 actor 成功服务 91/91 次请求，另外两个成功服务 182/182 次。那轮实验中的恢复数据无效，因为前面实验留下的运行中 actor 已经填满了池子。因此上面 17/17 次恢复仍属单次实测。

proxy 流是唯一的例外。`kubectl ate proxy` 通过 port-forward 访问路由器，而 port-forward 必须经过 Kubernetes API server。中断期间它 81 次请求全部失败，并在 API server 恢复健康后继续失败了 21 s，累计失败 105 次。所有 `kubectl ate` 命令同样不可用。

**我们的立场：** 绝不要通过 `kubectl ate proxy` 来判断 actor 的健康状态。请像[第 5.1 节](#s-client-authentication)那样，从集群内部持有客户端证书的 Pod 中发起探测。经由代理的探针会把用户根本没感知到的 Kubernetes API 中断误报成业务故障。

## 在 agentgateway 上的同三次中断 {#s-when-a-dependency-is-down-the-same-three-outages-on-agentgateway}

我们在 agentgateway 数据面上用同样的三条请求流复现了这三次中断。核心论断在两种数据面上都成立：Postgres 和 `ate-api-server` 在每一条请求路径上，Kubernetes API server 不在任何一条路径上。有两点不同：失败时的响应体，以及运行中 actor 恢复响应的耗时。

**我们测得**了第二台 x86 服务器虚拟机（16 vCPU、23 GB）上单节点 kind 集群加 agentgateway v1.7.0 的各一次中断。中断前，running 流的中位耗时为 21 ms（n=29），全新恢复为 470 ms（n=6）。Postgres 停机 61 s，running 流从第 6 s 起在 160 次请求中失败了 81 次，失败请求的中位耗时 3.0 s，最长 5.0 s。最后一次失败出现在 Postgres 就绪后 21 s，而在 Envoy 上只有 3 s。

**我们测得**了同一虚拟机同轮实验中的其他请求流，每种中断各 n=1。Postgres 宕机时，新恢复从第 1 s 起在 32 次请求中失败了 19 次，持续到就绪后 26 s。`ate-api-server` 停机 61 s 时，running 流从第 17 s 起在 166 次请求中失败了 70 次，最后一次失败落在 API Pod 就绪后 15 s。Kubernetes API server 停机 87 s 时，整个窗口内发往运行中 actor 的 188/188 次请求与 38/38 次新恢复全部成功。

```listing
title: agentgateway 上所有失败都返回相同的响应体
source: capture/lab/Q-network/g-dependency-loss-agw/12-probe-incluster.tsv
lang: text
note: Postgres 中断期间每种状态码各取一行。各列依次为开始时间、请求流、actor、状态码、耗时（秒）和响应体。
---
1794488149	running	e-run	500	0.043341	ingress failed
…
1794488157	running	e-run	504	3.010174	ingress failed
…
1794488178	running	e-run	503	2.009588	ingress failed
…
1794488174	suspended	e-s-013	503	5.018422	ingress failed
```

在 Envoy 上，响应体会点名 actor 并给出线索：`actor lab-e/e-run unavailable` 或 `error resuming actor`。在 agentgateway 上，所有失败的响应体清一色都是 `ingress failed`，配 500、504 或 503 状态码。客户端无法从响应体判断原因，必须结合状态码和耗时，并同时检查 Postgres 与 `ate-api-server` Pod。

[图 8.2e](#fig-8-2e) 将两种数据面的 running 流放在同一条时间轴上对照。

```figure
id: fig-8-2e
kind: timeline
title: 两种数据面上运行中 actor 在三次中断中的表现
claim: Postgres 就绪后，运行中的 actor 在 Envoy 上 3 s 恢复响应，在 agentgateway 上 21 s 恢复，各测一次.
caption: 每一对行从左到右阅读。零点是依赖中断的那一秒，灰色色带表示中断期间，虚线是依赖恢复就绪的那一秒。请求成功时为绿色，失败时为玫瑰红色。 From capture/lab/summary/dependency-loss-x86.json and capture/lab/summary/dependency-loss-agw-x86.json.
```

规划时请按更长的恢复时间留余量，但不要把这当作数据面的铁律。每种数据面都只跑过一次，而且跑 agentgateway 那次同一台虚拟机上还有第二个集群在并行做节点测试。我们也没有查明为什么 `ate-api-server` 缩容后首次失败在这里出现在第 17 s，而在 Envoy 上是第 6 s。

proxy 流在这里的表现与 Envoy 相同。Kubernetes API 中断期间及恢复后 19 s 内，通过 `kubectl ate proxy` 发出的 173 次请求失败了 103 次。

## 一个 actor 停留在 RESUMING 状态 {#s-when-a-dependency-is-down-one-actor-stayed-in-resuming}

有一条请求刚好在 Postgres 宕机的那一秒发起了恢复。那个名为 `e-s-007` 的 actor 从此再也没有离开过这个状态。

```listing
title: 未能自动恢复的 actor
source: capture/lab/E-dependency-loss/21-nonsteady-actors-after.txt
lang: text
note: 完整文件内容。列出最后一次中断后所有既非 RUNNING 也非 SUSPENDED 的 actor。
---
ATESPACE   NAME      TEMPLATE          STATE                   WORKER POD                     WORKER IPS    VERSION   AGE
lab-e      e-s-007   lab-e/e-counter   ACTOR_STATE_RESUMING    lab-e/e-pool-77cc8bf9f-p888v   10.244.0.37   2         9m54s
```

五分钟后，它仍是 131 个 actor 中唯一停留在 `ACTOR_STATE_RESUMING` 的一个，并且整段时间都占着一个 worker。我们后来直接删掉了它，当时没有尝试 `RevertActor` 或二次恢复，因此暂不能告诉你哪一种能修好它。每次数据库中断后，都请列出所有 actor 检查是否存在这个状态。

**我们测得**了那台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上三次内置数据库中断中的同类现象。每中断一次，就多出一个停在 `ACTOR_STATE_RESUMING` 的 actor：先是 1 个，然后 2 个，最后 3 个。随后的 `ate-api-server` 中断和 Kubernetes API server 中断没有新增任何一个。记录文件只保存了各状态的计数而未保存 actor 名称，因此我们无法回溯究竟是哪条请求留下的。

**我们测得**了[第 4.5 节](#s-sizing-a-pool)突发压测中的另外两例：当时 `ate-api-server` 扩到四个副本，内置 Postgres 耗尽了连接数。有两个 actor 收到 500 和 `error resuming actor`，4 s 后以及 4 分 12 s 后两者都仍处于 `ACTOR_STATE_RESUMING`。在报 500 大约 6 分钟后，发往两者的下一条请求返回了 200。

同一轮压测中还出现了另一种卡顿，且当时没有任何组件中断：2,800 次突发请求中有 4 次在 90 s 客户端超时前没有收到任何响应，而这些 actor 在后一轮突发中都正常返回了 200。这两种卡顿的根因我们都还没找到，均已列入[下一版计划](#s-next-edition)的排查清单。

## 节点重启：API 在 8 s 后恢复，actor 不会 {#s-when-a-dependency-is-down-a-node-restart-the-api-returns-in-8-s-the-actors-do-not}

节点重启会同时撤掉所有依赖，连同沙箱和 worker 注册记录一起抹掉。我们用 `docker restart kind-control-plane` 重启了第一台测试集群唯一的节点。其中有一个 actor `r1` 处于挂起状态，其快照尚未上传到存储桶。[图 8.2b](#fig-8-2b) 按时间顺序展示了后续事件。

```figure
id: fig-8-2b
kind: timeline
title: 一次节点重启，以及 actor r1 的返回结果
claim: Kubernetes API 在 8 s 后恢复，所有 Pod 在 147 s 后就绪，但该 actor 需要一次回退并多等 78 秒.
caption: 从左到右阅读。上方轨道是节点状态，下方轨道是发往 actor r1 的各次请求及状态码。 From capture/lab/D-durability/40-node-reboot.tsv and capture/lab/D-durability/46-after-reboot-followup.txt.
```

```listing
title: 节点回来之后的请求记录
source: capture/lab/D-durability/40-node-reboot.tsv
lang: text
note: 重启之后的六行记录。穿插其间的状态采样行已删节。
---
2026-11-12T11:41:39.118Z	kube-api-back	8 s
2026-11-12T11:43:58.809Z	pods-ready	147 s, not-running=0
2026-11-12T11:44:00.610Z	call-after-reboot	500	0.408692	error resuming actor lab-c/r1
…
2026-11-12T11:44:05.915Z	call-again	503	0.070858	actor lab-c/r1 unavailable: AssignWorker prerequisite not met for Actor: lab-c/r1 (got: ACTOR_STATE_CRASHED, want ACTOR_STATE_SUSPENDED)
…
2026-11-12T11:44:11.607Z	call-after-revert	503	5.060362	actor lab-c/r1 unavailable: no worker has room for the actor
```

**我们测得**了这一次事件，运行在一台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上。发生了三件靠 Pod 重启经验根本预料不到的事。

1. 所有 Pod 跑起来不到 2 s，第一条请求就到达并把一个挂起状态的 actor 打崩了。请求返回 500，`r1` 变为 `ACTOR_STATE_CRASHED`。下面的崩溃记录并没有提到快照丢失，而是说 worker 尚未完成注册。
2. `RevertActor` 把它带回到了上一份持久化快照。那份快照之后的两次调用丢失，原因见[第 3.5 节](#s-crashed-and-revertactor)。
3. 回退后的请求等了 5.06 s，返回 `no worker has room for the actor`，尽管此时所有 Pod 都已运行了 13 s。同一条请求在大约 78 s 后才返回 200。

```listing
title: 为什么第一条请求会让 actor 崩溃
source: capture/lab/D-durability/44-r1-after-reboot.yaml
lang: yaml
note: 第一条请求之后 actor r1 的 crash 字段。
---
  crash:
    crashTime: "2026-11-12T11:44:00.591165797Z"
    message: 'resume failed: atelet Restore: worker restore failed with a retryable
      error 3 times in a row, giving up: while calling worker RestoreWorkload: rpc
      error: code = Unavailable desc = worker has not registered yet: not accepting
      workloads'
```

Pod 处于 Running 并不代表 worker 已经注册。worker 进程必须重新向 `ate-api-server` 完成注册，才会开始接收 actor。节点重启后过早到达的请求会把挂起的 actor 打崩，随后只能靠回退退回上一份持久化快照。

第二次重启实验（每 2 到 3 s 尝试一次恢复）给出了第三条结果的根因。

**我们测得**了同一台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上的这次运行，测过一次。重启命令发出 160 s 后 `ate-api-server` 首次应答，并将全部 11 个 worker 列为活跃。从 163 s 到 171 s，它陆续把这些 worker 全部标为 `WORKER_STATE_UNAVAILABLE`。第一次恢复成功发生在 174 s，全部 11 个 worker 在 191 s 重新变为活跃。

控制面启动回来时，手里拿的是重启前的旧 worker 列表，随后它会把这些 worker 逐一标记为不可用，直到它们重新注册。在这段窗口里，池中没有可用的活跃 worker，因此恢复会因为没有空位或报 `is unavailable` 而失败。这段窗口长达 10 到 30 s。

第一次实验里我们的重试隔了 78 s，所以让这段窗口看起来比实际更长。请把这段等待纳入预案，也不要把这时的 503 误判成 worker 池满载。完整时间线见[第 4.3 节](#s-placement)。

重启时处于 RUNNING 状态的 actor `my-counter-1` 在重启后直接进入 `ACTOR_STATE_CRASHED`，在执行回退之前一直返回带 `AssignWorker prerequisite` 的 503。

## 节点停机且不恢复 {#s-when-a-dependency-is-down-a-node-that-stops-and-does-not-return}

重启总会结束，但节点停机且迟迟不恢复是另一种性质的故障，Substrate v1.0.0 不会自动修复它。在拥有两个 worker 节点的集群上，我们在 13 种场景下停掉了其中一个节点，没有任何一个 actor 自行离开停机节点。本小节给出操作手册，背后的调度规则见[第 4.3 节](#s-placement)。

**我们测得**了全部场景各一次，运行在第二台 x86 服务器虚拟机（16 vCPU、23 GB）上，使用 Envoy 数据面、gVisor 和默认计时器。worker 池在每个 worker 节点上各运行 2 个 worker Pod，且在每种场景中另一节点都有空闲 worker。测试 actor 持有一个计数器和 50 MB 内存数据，因此响应里的计数可以证明它恢复自哪一份快照。在 5 个场景中，停机节点的 worker 在停机命令后 45 到 52 s 显示为 `WORKER_STATE_UNAVAILABLE`。在 2 个场景中，Kubernetes 在 342 到 350 s 后驱逐了池里的 Pod。在 4 个场景中，停机节点上处于 `ACTOR_STATE_RESUMING` 的 actor 在 342 到 350 s 时变为 `ACTOR_STATE_CRASHED`。

| 节点停机时 actor 的状态 | 客户端看到的现象 | 有效的恢复步骤 | 恢复耗时 | 损失了什么 |
|---|---|---|---|---|
| 已用 `--mode sync` 挂起，且中断期间没有收到请求 | 无异常，因为没有发出请求 | 等待 `kubectl ate get worker` 将该节点的 worker 显示为 `UNAVAILABLE`，然后执行 `revert actor`，再发请求 | 回退耗时 7.1 s，随后在另一节点上首条请求 0.56 s 返回 200 | 无损失，计数从快照继续递增 |
| 同上，但在 worker 显示为 `UNAVAILABLE` 前就执行了 `revert` | `revert` 等待 20.2 s 后在 `atelet Terminate` 处失败，actor 进入 `REVERTING`，请求立刻收到 503 | 中断期间无解：4/4 次回退均失败。待节点及其 `atelet` 恢复后，执行一次 `revert`（0.2 s）再发请求 | 整段中断时长加 17 s，随后请求 0.47 s 返回 200 | 快照内容无损失 |
| 处于挂起状态，且中断期间有请求到达 | 先在 10 s 处客户端超时，随后每次在约 5 s 后返回 503 `actor ... unavailable`。actor 在停机节点上停在 `RESUMING`，约 345 s 后变为 `CRASHED` | 快路径：用停机前打好的 tag 执行 `create actor <new> --template <t> --tag <tag>`，再把请求发往新名称。慢路径：不执行 revert，等节点回来后再 `revert` 并发请求 | 用 tag：创建命令后 1.2 s 首条请求 0.58 s 返回 200。不用 tag：等中断结束，再回退 0.3 s、请求 0.90 s 返回 200 | 用 tag：丢失打 tag 之后的所有变更，且 actor 换了新名字。不用 tag：无损失 |
| 同上，且中断期间执行了 `revert` | 在 `RESUMING` 期间 `revert` 被拒绝 19/19 次，报错 `not in a revertable state`。进入 `CRASHED` 后一次回退在 `atelet Terminate` 失败，actor 陷入 `REVERTING`。144 次请求 0 次成功 | 中断期间无解。在两次实验中，后续 13 次和 15 次回退全部失败 | 在我们观察的 579 s 和 602 s 内均未恢复 | 在节点恢复前该 actor 不可用 |
| 以默认模式挂起，最新快照在节点上仍处于 `PENDING` | 等到 `UNAVAILABLE` 后执行 `revert` 仍在 0.8 s 时于 `atelet Terminate` 失败，actor 陷入 `REVERTING`，请求返回 503 | 中断期间不要执行任何命令。等节点恢复后，不执行 revert，直接发请求 | 节点启动 25 s 后 worker 变为活跃，请求 0.36 s 返回 200 | 无损失：计数从 5 变为 6。若先执行 `revert`，上一份持久化快照之后的两次调用会丢失 |
| `RUNNING` | 返回 503 `upstream connect error or disconnect/reset before headers`，状态保持 `RUNNING` | 快路径：用早先打好的 tag 创建新 actor，即使原 actor 仍是 `RUNNING` 也能生效。慢路径：等节点恢复，节点启动 18 s 后 actor 变为 `CRASHED`，再 `revert` 并发请求 | 用 tag：创建命令后 1.2 s 请求以 0.48 s 和 0.51 s 返回 200。不用 tag：等中断结束，再回退 0.3 s、请求 0.48 s 返回 200 | 丢失所用快照或 tag 之后的全部工作 |
| `RUNNING`，且中断期间执行了 `revert` | 回退在 `atelet Terminate` 处失败，actor 陷入 `REVERTING`。此后 27 次回退全部失败 | 中断期间无解 | 在 718 s 中断期间始终未恢复 | 在节点恢复前该 actor 不可用 |
| 停机节点上的任意 actor，对其执行 `suspend`、`resume` 或 `delete` | `suspend` 报 `MarkSuspending prerequisite not met`；`resume` 报 `worker ... assigned to actor ... is unavailable`；`delete` 在 `atelet Terminate` 失败，actor 陷入 `DELETING` | 无 | 中断期间无法恢复。同名新建 actor 会收到 `AlreadyExists` | 在节点恢复前，该名称一直被占住 |

整张表背后是同一条调用逻辑：凡是修改停机节点上 actor 的命令，无论是 `revert`、`suspend`、`resume` 还是 `delete`，都要调用该节点上的 `atelet`。节点宕机期间，这个调用必然失败。失败的 `revert` 或 `delete` 还会把 actor 留在 `ACTOR_STATE_REVERTING` 或 `ACTOR_STATE_DELETING`，且该状态会一直持续到节点回来。由此得出三条规则。

**对安静的 actor，务必等到 `UNAVAILABLE` 再执行 `revert`。** 所谓安静的 actor，是指已用 `--mode sync` 挂起且停机后尚未收到任何请求的 actor。在停机命令发出 45 s 后执行一次 `revert` 释放了这样一个 actor，它的下一条请求成功运行在了另一节点上。而在另一轮实验中，我们在停机后第 10 s 就发起了回退，它在 20.2 s 后失败，导致 actor 一直停在 `ACTOR_STATE_REVERTING` 直到节点回来。

**切勿对中断期间收到过请求的 actor 执行 `revert` 或 `delete`。** 第一条请求已经把这个 actor 绑定到了停机节点的 worker 上，此后任何命令都无济于事。同一条规则也适用于以默认模式挂起的 actor：它最新的状态留在节点本地并会随节点一起回来，提前 `revert` 只会白白丢掉这部分状态。

**提前打好 tag，不要临时抱佛脚。** `kubectl ate create tag <name> --actor <a>` 适用于挂起状态的 actor，并在不到 1 s 内返回 `Ready`，哪怕该 actor 最新的快照仍处于 `PENDING` 也能打成功。`create actor --tag` 是唯一在所有场景下（3/3）都奏效的救援手段：新 actor 在创建命令发出 1.2 s 后就在另一节点上响应了首条请求。代价是换了新的 actor 名称，因此你的客户端必须能切换到新名称。

```listing
title: 在原 actor 无法恢复时通过 tag 救援
source: capture/lab/P-node-loss/80-tag-rescue.tsv
lang: text
note: 停机命令发出 60 s 后的三行追踪记录。各列依次为时间戳、距停机命令的秒数、事件以及详情。
---
2026-11-12T14:16:17.202Z	t=60.4	tag-attempt-on-stuck-actor	state=ACTOR_STATE_RESUMING | Error: failed to create tag: rpc error: code = FailedPrecondition desc = Actor lab-n/t1 must be ACTOR_STATE_SUSPENDED to be tagged (got: ACTOR_STATE_RESUMING) 
…
2026-11-12T14:16:19.269Z	t=62.5	rescue-first-request	1.2 s after create | 200	0.581895	count=4 mb=50 sum=6613 process_age_s=4.9	|	ACTOR_STATE_RUNNING	multi-worker	SNAPSHOT_OWNER_TAG:SNAPSHOT_STORAGE_STATE_COMPLETED:gen1:-
2026-11-12T14:16:19.765Z	t=63.0	rescue-second-request	200	0.064394	count=5 mb=50 sum=6613 process_age_s=5.2	|	ACTOR_STATE_RUNNING	multi-worker	SNAPSHOT_OWNER_TAG:SNAPSHOT_STORAGE_STATE_COMPLETED:gen1:- pod lab-n/ballast-5d6cf97747-zzzdn
```

第一行正是第三条规则的由来：出事之后已经打不了 tag。对原 actor 执行 `create tag` 先报 `another operation is in progress for this actor`，随后报清单里的错误。[图 8.2d](#fig-8-2d) 把整份操作手册浓缩到了一页图里。

```figure
id: fig-8-2d
kind: decision
title: 节点停机后，如何处置单个 actor
claim: 停机前打好的 tag 在 1.2 s 内就拉起了可用 actor，而其余每一条路径都必须等待 worker 标记或节点回归.
caption: 每一行从左到右阅读：节点停机时 actor 的状态、应对操作，以及我们的实测结果。在两行玫瑰红底色的情形中，中断期间执行命令毫无帮助。虚线行表示误执行命令后留下的状态。 From capture/lab/summary/node-loss-x86.json.
```

### 节点恢复上线之后 {#s-when-a-dependency-is-down-when-the-node-comes-back}

**我们测得**了同一组场景在同一台虚拟机（16 vCPU、23 GB）上节点恢复时的表现，每种场景一次恢复。启动节点后 2.6 到 4.7 s，Kubernetes 报告节点 `Ready`。若中断时长短于驱逐时间（51 到 263 s），节点上仍保留着原来的两个池 Pod：在四次恢复中，其 worker 在 24 到 31 s 后重新变为活跃；在五次恢复中，第一个新 actor 在启动后 23 到 45 s 被调度到该节点。

**我们测得**了同一台虚拟机上中断时长超过驱逐时间（372 到 718 s）的七次节点恢复。节点回来时身上没有任何池 Pod，替代 Pod 已经跑在了另一节点上并留在那里。在我们观察的 216 到 223 s 内，没有任何新 actor 落回这个回归的节点。我们只能手动删除部分 Pod，才让两个节点重新各跑两个。

也就是说，Substrate 不会自动再均衡 worker 池。经历长时间停机后，回归的节点会一直空着，直到有人手动迁移 Pod。因误操作留在 `ACTOR_STATE_REVERTING` 的 actor 在节点回归后需要再执行一次 `revert`，相关结果与注意事项见[第 3.5 节](#s-crashed-and-revertactor)。

## 排空（drain）节点 {#s-when-a-dependency-is-down-a-node-that-you-drain}

排空是计划内的节点停机，但结局截然不同。`kubectl drain` 会驱逐 worker Pod，却保留 DaemonSet Pod，因此 `atelet` 仍留在该节点上，控制面依然能访问那里的快照文件。[图 8.2f](#fig-8-2f) 展示了我们测过的五种场景。

```figure
id: fig-8-2f
kind: timeline
title: 五次排空同一 worker 节点，逐条请求对照
claim: 排空节点会让每一个运行中的 actor 崩溃，但不会惊动任何一个挂起中的 actor.
caption: 每一行从左到右阅读。零点是执行 drain 命令的时刻。绿色标记表示返回 200 的请求，玫瑰红标记表示失败请求。虚线表示我们发送 revert 的时刻。 From capture/lab/summary/node-drain-x86.json.
```

**我们测得**了五种场景各一次，运行在第二台 x86 服务器虚拟机（16 vCPU、23 GB）上，采用 Envoy 和 gVisor，集群有两个 worker 节点。执行的命令是带 `--ignore-daemonsets --delete-emptydir-data --force` 的 `kubectl drain`，五次全部在 1.2 到 2.2 s 内返回。

worker 池没有配置 PodDisruptionBudget。在排空期间没有请求到达的两个场景里，新 Pod 在命令发出 2.5 s 后就已在另一节点上运行。

| 排空开始时 actor 的状态 | 客户端看到的现象 | 是否自行迁移 | 有效的恢复步骤 | 损失了什么 |
|---|---|---|---|---|
| `RUNNING`，约每秒收到一条请求 | 从 0.4 s 起返回 503，62 次请求失败 46 次，多数报错 `AssignWorker prerequisite not met` | 否，进入了 `ACTOR_STATE_CRASHED` | 执行一次 `revert`（0.2 s），下一条请求在 0.8 s 后于另一节点返回 200 | 上一份持久化快照之后的 6 次调用 |
| 已用 `--mode sync` 挂起，排空期间无请求 | 无异常 | 是，在首条请求到达时迁移 | 直接发请求，0.58 s 返回 200 | 无 |
| 已用 `--mode sync` 挂起，排空 2 s 后约每秒一条请求 | 30/30 次请求全部返回 200，首条耗时 0.49 s | 是 | 无需任何命令 | 无 |
| 以默认模式挂起，最新快照在节点上仍处于 `PENDING` | 无异常 | 是，在首条请求到达时迁移 | 直接发请求，1.19 s 返回 200 | 无，计数从 5 变为 6 |
| `RUNNING`，且有一条持续 120 s 的请求正处于打开状态 | 排空命令发出 0.4 s 后，这条打开的请求收到 503 `connection termination`，随后 16/16 次请求全部返回 503 | 否，进入了 `ACTOR_STATE_CRASHED` | 执行一次 `revert`（0.2 s），下一条请求在 0.7 s 后返回 200 | 该条在途请求，以及上一份持久化快照之后的 2 次调用 |

脚本在第一个场景里于排空后 64.8 s 发送了回退，在最后一个场景里于排空后 24.8 s 发送了回退。更早发起回退的测试已列入下一版计划。

两个结论十分突出。排空不会自动挂起运行中的 actor：它会直接终结 worker Pod，两个场景中 actor 都在 7 s 内进入 `ACTOR_STATE_CRASHED`。尽管 worker Pod 的终止宽限期高达 3,600 s，排空命令依然在约 2 s 内结束返回。

排空对挂起中的 actor 毫无伤害（3/3 场景）。这与节点停机正好相反：节点停机后，首条请求会把 actor 绑死在死节点的 worker 上；而排空后该节点已没有 worker，但它的 `atelet` 仍在响应，因此恢复流程会把快照搬离该节点，并将 actor 调度到另一节点上。在安静挂起的场景中，被排空节点在请求前存有 52 MiB 快照，请求后只剩 1 MiB。

**我们的立场：** 排空节点之前，先用 `--mode sync` 手动挂起所有运行中的 actor，再执行排空。挂起中的 actor 会在下次请求时带着状态平滑迁移；运行中的 actor 则会崩溃，只能靠 `revert` 退回上一份持久化快照。[第 8.4 节](#s-upgrade-and-stale-advice)对 worker 升级给出了同样的顺序。

执行 `kubectl uncordon` 后，该节点在五次恢复中全部保持空闲：池 Pod 依然留在另一节点上，Kubernetes 不会把它们迁回来。我们在每次恢复后的 86 s 内各新建了 15 个 actor，75 个里没有一个落回这个节点，最后只能再次手动迁移 Pod。

## 节点停机且另一节点没有空闲 worker {#s-when-a-dependency-is-down-a-stopped-node-and-no-free-worker-on-the-other-node}

前面的停机恢复手册假设另一节点还有空闲 worker。我们把另一节点塞满后再跑了一遍。该池每个 worker 容量为 1,984 Mi，放进一个内存上限 1,900 Mi 的 actor 就能把它占满。

**我们测得**了在同一台虚拟机（16 vCPU、23 GB）上另一节点满载时的两次节点停机实验，各测一次。等到 `UNAVAILABLE` 后执行 `revert` 在 2.8 s 和 3.1 s 内被接受，actor 转为 `ACTOR_STATE_SUSPENDED`。随后发出的每条请求都在等待 5.05 到 5.07 s 后收到 503 `no worker has room for the actor`（8/8 次）。`kubectl ate resume actor` 报错 `ResourceExhausted`。`create actor --tag` 被接受，但发往新 actor 的请求收到同样的 503。

腾出容量后，两轮实验的等待立刻结束。第一轮中，我们在满载节点上挂起了一个 actor（耗时 0.6 s），随后请求在该命令 1.6 s 后以 0.80 s 返回 200。第二轮中，我们将池从 4 个 worker 扩到 6 个，请求在扩容命令 1.7 s 后以 1.55 s 返回 200。

由 tag 创建的新 actor 分别在 0.64 s 和 0.63 s 内响应。两轮实验都没有丢失数据。

因此，另一节点满载并不会破坏操作手册：回退和 tag 救援都能成功，之后只是排队等待可用 worker。节点丢失后见到 `no worker has room for the actor`，直接按容量不足处理，释放或扩容 worker 即可。[第 4.3 节](#s-placement)记录了双节点都在线时的同类情形。

## 对象存储不可用 {#s-when-a-dependency-is-down-the-object-store-away}

从节点副本恢复不需要访问存储桶。但同步挂起需要它，且仅在存储桶里留有副本的 actor 恢复时也需要它。我们用两种方式让存储桶不可用：第一种直接拒绝连接，第二种丢弃数据包让每次调用一直等待。

**我们测得**了同一台虚拟机（16 vCPU、23 GB）上每种情况各一次，测试 actor 内存中不存额外数据。这组实验的存储桶位于集群外部，详见[第 8.1 节](#s-postgres-and-the-object-store)。

| 存储桶不可用期间的操作 | 拒绝连接 | 丢弃数据包 |
|---|---|---|
| 发往运行中 actor 的请求 | 0.06 s 返回 200 | 未记录 |
| 发往仅在存储桶留有副本的挂起 actor 的请求 | 4.11 s 后报 500 `error resuming actor`，actor 变为 `ACTOR_STATE_CRASHED` | 10.05 s 后报 504，actor 保持 `ACTOR_STATE_RESUMING` |
| 存储桶恢复后的同一个 actor | 22/22 次请求全报 503；执行一次 `revert`（0.2 s）后，请求 0.33 s 返回 200 且状态保留 | 无需任何命令，0.63 s 返回 200 且状态保留（存储桶曾中断 137 s） |
| 对运行中 actor 执行 `suspend --mode sync` | 4.28 s 后在步骤 `CallAteletSuspend` 失败，actor 变为 `ACTOR_STATE_CRASHED` | 126.3 s 后失败，actor 变为 `ACTOR_STATE_CRASHED` |
| 上述 actor 之后的状态 | 一直报 503 直到执行 `revert`；之后从上一份持久化快照返回 200，快照后的 2 次调用丢失 | 同左，上一份持久化快照后的 2 次调用丢失 |
| 以默认模式执行 `suspend` | 耗时 0.31 s，快照在节点上保持 `PENDING`，下一条请求 0.22 s 返回 200 | 未记录 |
| 从模板 `create actor`，随后发请求 | 0.27 s 返回 200 | 0.24 s 返回 200 |

最该记住的是同步挂起这一行：存储桶不可用时，你原本用来保护 actor 的那条命令反而会把它打崩。调用前它明明健康地处于 `RUNNING`，调用后却必须靠 `revert` 才能救回来。同一分钟里的默认异步挂起则是安全的，因为它不等上传完成。

前两行还揭示了第二个差异：连接被拒会直接打崩挂起中的 actor，存储桶回来后它仍是崩溃态；而丢包会让它停在 `ACTOR_STATE_RESUMING`，存储桶回来后它自己就应答了。

**我们测得**了持有 200 MiB 内存数据的 actor 上的同类场景，各测一次，存储桶运行在另一台虚拟机上。一轮让存储桶停机 57 s，第二轮对其丢包 176 s。

| 操作 | 存储桶停机 | 丢弃数据包 |
|---|---|---|
| 发往运行中 actor 的请求 | 2/2 返回 200 | 2/2 返回 200 |
| 发往仅在存储桶留有副本的挂起 actor 的请求 | 3.87 s 后报 500 `error resuming actor`，随后报 503 | 两次均在 10.05 s 后报 504 |
| 存储桶恢复后的同一个 actor | 不发命令持续报 503；执行一次 `revert`（0.2 s）后，2.52 s 返回 200 且计数保留 | 不发命令持续报 503；执行一次 `revert`（0.3 s）后，2.74 s 返回 200 且计数保留 |
| 对运行中 actor 执行 `suspend --mode sync` | 1.62 s 后在步骤 `CallAteletSuspend` 失败，actor 变为 `ACTOR_STATE_CRASHED` | 103.05 s 后失败，actor 变为 `ACTOR_STATE_CRASHED` |
| 该 actor 执行 `revert` 之后 | 2.50 s 返回 200；挂起前计数为 5，恢复后为 4，丢失 2 次调用 | 2.60 s 返回 200，丢失 2 次调用 |
| 以默认模式执行 `suspend` | 耗时 0.83 s，快照在节点上保持 `PENDING`，下一条请求 0.39 s 返回 200 | 耗时 0.70 s，下一条请求 0.49 s 返回 200 |
| 存储桶恢复后的上述 actor | 从节点副本 0.40 s 返回 200，计数保留 | 从存储桶 2.41 s 返回 200，计数保留 |
| 从模板 `create actor`，随后发请求 | 0.60 s 返回 200 | 0.47 s 返回 200 |

带着内存数据时，两条结论依然成立：同步挂起在 2/2 场景中再次打崩了健康 actor 并丢失了上一份持久化快照之后的 2 次调用，而默认挂起在 2/2 场景中零丢失。

有一条结果变了：在丢包场景下，仅在存储桶留有副本的 actor 最终崩溃并需要一次 `revert`，而在第一组零内存数据实验里同一情形无需命令就自行恢复了。所以不要指望这种自动恢复。

**我们的立场：** 在批量执行同步挂起之前（例如节点排空或 worker 升级之前），先确认存储桶能够正常响应。如果存储桶不可达，宁可让 actor 继续运行，或者用默认模式挂起并接受只保留节点副本。

## 后续计划 {#s-when-a-dependency-is-down-coming-next}

节点停机、排空和存储桶中断的每个场景均只测过一次。在 Envoy 上，Postgres 中断在四种部署形态下共测了七次，其余两种中断各测了两次；在 agentgateway 上，三种中断各测了一次。这些中断全部在单节点 kind 上运行。中断期间的 actor 出站流量，以及跨越中断的长连接，已列入下一版实验。

节点停机实验还有四处空白。这里的停机用的是 `docker stop`，会优雅停止 kubelet 和 `atelet`，而断电或断网的表现可能不同。下一版将调整 Kubernetes 节点计时器、引入第三个 worker 节点，并在 agentgateway 上复现这些场景。另外这里是用内存塞满另一节点的，按 CPU 或 actor 数量塞满的场景也排在下一版。

排空实验有三项后续工作：这里的 worker 池没有配置 PodDisruptionBudget，下一版会补上；还将测试排空运行 `ate-system` 的节点，以及在排空后前 20 s 内发送 `revert`。

带内存数据的存储桶实验在 200 MiB 下各测了一次。下一版将记录停机存储桶恢复后待上传快照何时完成上传，并测试丢包模式下的数据库中断。关于数据库中断后为何有一个运行中的 actor 一直卡在 504，我们仍未找到原因，已列入[下一版计划](#s-next-edition)的同一张清单。

```takeaways
- 客户端超时随后出现 `error resuming actor` 时，判定为数据库中断。
- 看到以 `unavailable` 结尾的 503 时，说明路由器联系不上 `ate-api-server`，同时也要检查 Postgres。
- 务必从集群内部 Pod 探测 actor 健康状态，绝不要通过 `kubectl ate proxy`。
- Postgres 报告就绪后，等待 30 s 再认为新会话可以正常启动。
- 每次数据库中断后，列出所有 actor 并排查停留在 `ACTOR_STATE_RESUMING` 的实例。
- 节点重启后，先拦住客户端请求直到一次测试恢复跑通，因为最初的 worker 列表是旧的。
- 对节点重启打崩的每一个 actor 执行 `kubectl ate revert actor`。
- 在 agentgateway 上要看状态码和耗时，因为所有失败的响应体都是 `ingress failed`。
- 节点停机前，提前为不能丢失的挂起 actor 打好 tag。
- 节点停机时，先等到 `WORKER_STATE_UNAVAILABLE` 再回退安静的挂起 actor。
- 切勿对中断期间收到过请求的 actor 执行 `revert` 或 `delete`。
- 长时间节点停机结束后，手动把池 Pod 迁回回归的节点。
- 排空节点前用 `--mode sync` 挂起运行中的 actor，因为排空会直接打崩它们。
- 节点丢失后若见到 `no worker has room for the actor`，按容量不足处理，释放或扩容 worker。
- 执行同步挂起前先确认存储桶可响应，因为同步挂起失败会打崩健康的 actor。
- 数据库中断恢复后向每个关键运行中 actor 发一条探测请求，若某一个返回 504，重启 `atenet-router`。
```

Sources: capture/lab/summary/dependency-reruns-x86.json, capture/lab/summary/bursts-one-node-x86.json, capture/lab/Z-bursts/10-run/40-errors/00-actors-065903.txt, capture/lab/Z-bursts/10-run/40-errors/01-actors-before-unstick.txt, capture/lab/Z-bursts/10-run/41-non-200-rows.tsv, capture/lab/summary/node-drain-x86.json, capture/lab/summary/full-node-x86.json, capture/lab/summary/object-store-x86.json, capture/lab/summary/external-postgres-x86.json, capture/lab/T-drain-store/20-b-suspended-sync-quiet.tsv, capture/lab/T-drain-store/04-pdb-and-grace.txt, capture/lab/T-drain-store/95-store-unreachable.tsv, capture/lab/T-drain-store/97-store-unreachable-recovery.tsv, capture/lab/U-pg-upgrade-scale/20-extpg-tests/34-api-server-log.excerpt.txt, capture/lab/N-demos/failure-drill/drill-run.log, capture/lab/summary/demos-x86.json, capture/lab/E-dependency-loss/10-timeline.tsv, capture/lab/E-dependency-loss/12-probe-incluster.tsv, capture/lab/E-dependency-loss/12-probe-proxy.tsv, capture/lab/E-dependency-loss/20-analysis.txt, capture/lab/E-dependency-loss/14-T1-pods-during.txt, capture/lab/E-dependency-loss/14-T1-cli-during.txt, capture/lab/E-dependency-loss/16-T3-kubectl-during.txt, capture/lab/E-dependency-loss/21-nonsteady-actors-after.txt, capture/lab/E-dependency-loss/22-actors-5min-later.txt, capture/lab/summary/dependency-loss-x86.json, capture/lab/D-durability/40-node-reboot.tsv, capture/lab/D-durability/46-after-reboot-followup.txt, capture/lab/D-durability/44-r1-after-reboot.yaml, capture/lab/summary/failures-x86.json, capture/lab/L-gaps/restart/10-poll.tsv, capture/lab/L-gaps/restart/11-workers-each-poll.txt, capture/lab/L-gaps/restart/23-ateapi.log, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/75-stop-after-upload-revert.tsv, capture/lab/L-gaps/multinode/80-stop-before-upload.tsv, capture/lab/L-gaps/multinode/90-stop-while-running.tsv, capture/lab/L-gaps/multinode/96-controller-events.log, capture/lab/Q-network/g-dependency-loss-agw/12-probe-incluster.tsv, capture/lab/Q-network/g-dependency-loss-agw/12-probe-proxy.tsv, capture/lab/Q-network/g-dependency-loss-agw/20-analysis.txt, capture/lab/summary/dependency-loss-agw-x86.json, capture/lab/summary/node-loss-x86.json, capture/lab/P-node-loss/10-a-quiet-revert.tsv, capture/lab/P-node-loss/74-second-revert.tsv, capture/lab/P-node-loss/80-tag-rescue.tsv, capture/lab/P-node-loss/20-b60-requests-revert-loop.tsv, capture/lab/P-node-loss/30-bevict-requests-revert-after-eviction.tsv, capture/lab/P-node-loss/40-balt-suspend-resume-delete.tsv, capture/lab/P-node-loss/50-c-pending-snapshot.tsv, capture/lab/P-node-loss/55-c-pending-snapshot-with-requests.tsv, capture/lab/P-node-loss/88-pending-snapshot-node-returns.tsv, capture/lab/P-node-loss/60-d-running.tsv, capture/lab/P-node-loss/85-tag-rescue-running-and-pending.tsv, capture/lab/P-node-loss/return-tag.tsv, capture/lab/P-node-loss/return-tag2.tsv, capture/lab/P-node-loss/return-b60.tsv, capture/lab/P-node-loss/return-balt.tsv; cmd/atenet/internal/router/ingress/parking.go (the 5 s parking budget) and cmd/ateapi/internal/controlapi/workflow_resume.go at v1.0.0., capture/lab/summary/remote-store-x86.json, capture/lab/summary/remote-postgres-x86.json, capture/lab/X-remote-store-pg/30-outage-stopped.tsv, capture/lab/X-remote-store-pg/30-outage-dropped.tsv, capture/lab/X-remote-store-pg/50-pg-tests/30-timeline.tsv, capture/lab/X-remote-store-pg/50-pg-tests/30-timeline-run2.tsv, capture/lab/X-remote-store-pg/50-pg-tests/33-probe.tsv, capture/lab/X-remote-store-pg/50-pg-tests/33-probe-run2.tsv, capture/lab/X-remote-store-pg/50-pg-tests/37-follow-up.txt, capture/lab/X-remote-store-pg/50-pg-tests/41-x-run-recovery.txt, capture/lab/X-remote-store-pg/50-pg-tests/42-x-run-router-restart.txt, capture/lab/X-remote-store-pg/50-pg-tests/47-worker-cache-lines.txt
