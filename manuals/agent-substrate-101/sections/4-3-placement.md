# 放置：哪个 worker 承载 actor

> `ate-api-server` 在每次恢复时重新挑选 worker：先按条件过滤出候选列表，再随机抽取两个，把 actor 绑定到负载较低的那个上。

你的 actor 上午还跑在一个 worker pod 上，午饭后就换到了另一个。或者明明 `kubectl ate get workers` 显示还有空闲 CPU，请求却报错 `no worker has room for the actor`。这两种现象都源于同一机制：Substrate 每次恢复都会重新放置 actor，而它遵循的规则与 Kubernetes 调度器完全不同。

读完本节后，你能列出 worker 必须通过的过滤条件，并预测 actor 会在哪里恢复。你还能解释为什么未满的池也会报出 `no worker has room` 错误。

我们的大部分实验都在单节点上完成。针对本节，我们还搭建了一个包含一台控制平面节点和两台 worker 节点的集群，并将其中一台 worker 节点停机了四次。其中有一项实测结果与源码推导相反，本节会明确指出具体位置。

## 两个调度器，两份职责 {#s-placement-two-schedulers-two-jobs}

Kubernetes 只在池启动时把 worker pod 调度到节点上一次，之后再也不管。它从来不知道 actor 的存在。

把 actor 放到 worker 上是 Substrate 的事。调度器是 `ate-api-server` 内部的一个函数。它在 `ResumeActor` 调用期间执行，直接从内存和 Postgres 读取 worker 信息，不访问 Kubernetes API {{code}}。正因如此，在 Kubernetes API Server 宕机的测试中，放置功能依然照常工作，详见[依赖故障时](#s-when-a-dependency-is-down)。

新创建的 actor 没有绑定任何 worker。`CreateActor` 只写入一行状态为 `ACTOR_STATE_SUSPENDED` 的记录，真正的放置要等到第一个请求到来。挂起则会再次释放该 worker。

**放置：** 在每次恢复时为单个 actor 挑选一个 worker 的决策过程。

## 过滤条件 {#s-placement-the-filters}

```figure
id: fig-4-3
kind: flow
title: ate-api-server 如何在一次恢复中挑选 worker
claim: worker 必须先通过六项检查才能成为候选，随后调度器随机抽取两个候选并选择负载较低的那个.
caption: 从左上角开始阅读。每条横栏代表 worker 必须通过的一项检查。玫红色表示没有候选时的结果，蓝绿色表示写入 Postgres 完成绑定。 From cmd/ateapi/internal/scheduling/scheduling.go at v1.0.0.
```

只有同时满足以下全部六个条件，一个 worker 才会进入候选列表 {{code}}：

1. 已完成注册，且状态为 `WORKER_STATE_ACTIVE`。
2. 沙箱类别与该 actor 待恢复快照的类别一致。
3. 如果该 actor 存在节点本地快照，worker 必须位于持有该快照的节点上。
4. 如果快照包含内存，worker 的运行时必须兼容并能恢复这份内存快照。
5. 所属池的标签同时匹配模板和 actor 各自的 `workerSelector`。
6. 有足够余量：至少有一个空闲 actor 名额，以及足够的空闲 CPU 和内存来承接预订。

如果候选列表为空，调用就会报错 `no worker has room for the actor`。不管最后一个 worker 是被哪一道过滤器淘汰的，报错文本都一模一样。所以这条报错未必表示池满了，也可能是有空位的 worker 类别不对或者标签不匹配。

如果只剩一个候选，就由它承接该 actor。如果有多个候选，调度器随机选出两个并保留负载较低的那个。worker 的负载取三个维度里最满的那一项：actor 名额、CPU 或内存。

最终绑定在一个 Postgres 事务中完成：锁住该 worker 的行、再次复核余量，然后写入分配结果。两个同时争抢最后一个名额的恢复调用不可能双双成功，落败的一方会改试另一个 worker。

## 我们的实测结果 {#s-placement-what-our-runs-showed}

我们在一个双 worker 池上创建了四个 actor，并依次向它们各发去一个请求。

```listing
title: 两个 worker 上分布的四个 actor
source: capture/lab/I-capacity/03-actors-when-full.txt
lang: text
note: 表头与前五行。下方其余已挂起的 actor 已删节。
---
ATESPACE   NAME    TEMPLATE           STATE                   WORKER POD                       WORKER IPS    VERSION   AGE
lab-c      b0-1    lab-c/ballast-0    ACTOR_STATE_RUNNING     lab-c/ballast-65cf95d875-bzgjd   10.244.0.26   43        69s
lab-c      b0-2    lab-c/ballast-0    ACTOR_STATE_RUNNING     lab-c/ballast-65cf95d875-f65dl   10.244.0.27   3         68s
lab-c      b0-3    lab-c/ballast-0    ACTOR_STATE_RUNNING     lab-c/ballast-65cf95d875-bzgjd   10.244.0.26   3         66s
lab-c      b0-4    lab-c/ballast-0    ACTOR_STATE_RUNNING     lab-c/ballast-65cf95d875-f65dl   10.244.0.27   3         65s
lab-c      b0-5    lab-c/ballast-0    ACTOR_STATE_SUSPENDED   <none>                                         1         63s
```

四个 actor 交替落在了两个 pod 上。当总候选数恰好为两个时，调度器每次都会同时比较它们，较空的那个胜出。第五个 actor 找不到候选，于是继续保持挂起。

请求驻留实验验证了规则的另一面。actor `p3` 一直在等空位；我们挂起 `p1` 后，`p3` 立刻在 `p1` 刚刚腾出来的 pod 上恢复运行 {{run}}。actor 没有固定归属的 worker，哪台此刻有空位就去哪台。

### 跨越两个节点 {#s-placement-across-two-nodes}

调度器比较的对象是 worker，而不是节点。在双 worker 节点集群上，池里共有四个 worker，每台节点各两个。我们创建了 20 个 actor，逐一发去请求，并让它们全部保持运行。

```listing
title: 20 个 actor 在两台节点、四个 worker 上的分布
source: capture/lab/L-gaps/multinode/52-placement-counts.txt
lang: text
---
node multi-worker 10
node multi-worker2 10
worker lab-n/ballast-5d6cf97747-xlw7d 6
worker lab-n/ballast-5d6cf97747-dpjlc 5
worker lab-n/ballast-5d6cf97747-5cmpq 5
worker lab-n/ballast-5d6cf97747-67bkm 4
```

**我们实测了**这组分布，环境为第二台 x86 服务器虚拟机（16 vCPU、23 GB），在 gVisor 上一次性拉起 20 个 actor。两台节点各分到 10 个，四个 worker 分别承接了 6、5、5 和 4 个。通过 CLI 完成一次创建加一次恢复耗时 0.95 到 1.19 秒，中位数 1.00 秒。

## 上一次挂起所在的节点 {#s-placement-the-node-of-the-last-suspend}

第 3 条过滤条件最容易让人意外。异步挂起之后，快照落在单个节点的磁盘上，actor 会牢牢记住这台节点。

```listing
title: 记住自身所在节点的 actor
source: capture/lab/B-lifecycle/22-actor-after-async-suspend.yaml
lang: yaml
note: status 中的两行，对象其余部分已删节。
---
  assignedNode: kind-control-plane
  lastAssignedGeneration: 2
```

只要 `assignedNode` 不为空，就只有那台节点上的 worker 能成为候选。这样设计是为了速度：从本地磁盘恢复可以省掉从对象存储下载的时间。在我们的实验里，挂起后节点会持有该 actor 30 分钟，即 `atelet` 参数 `--snapshot-detach-delay` 的默认值。30 分钟后该字段清空，任意节点都可以接手它。[快照保真度与快照的存放位置](#s-snapshot-fidelity-and-where-a-snapshot-lives)给出了实测时间线。

在双 worker 节点集群上，每一次恢复都严格遵守这条规则。

**我们实测了**第二台 x86 服务器虚拟机（16 vCPU、23 GB）上的单个 actor，连续做五次异步挂起并在每次之后发一次请求。全部 5 次恢复都回到了挂起所在的原节点，只是在原节点的两个 worker pod 之间来回切换。接着我们对那台节点执行了 `kubectl cordon`。随后的 2 次恢复依然落回了这台节点，耗时分别为 0.41 秒和 0.29 秒。

```listing
title: 在已 cordon 节点上的两次恢复
source: capture/lab/L-gaps/multinode/60-sticky-cordon.tsv
lang: text
note: 从 cordon 到第二次恢复之间的六行追踪记录。
---
2026-11-12T12:02:26.555Z	cordon	multi-worker2
2026-11-12T12:02:26.986Z	resume-call-while-cordoned	200	0.408920	count=8 mb=50 sum=6613 process_age_s=8.2
2026-11-12T12:02:27.433Z	resumed-on	multi-worker2 pod lab-n/ballast-5d6cf97747-xlw7d
2026-11-12T12:02:28.977Z	suspended-sync	ACTOR_STATE_SUSPENDED	multi-worker2	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen8:multi-worker2
2026-11-12T12:02:29.292Z	resume-call-while-cordoned	200	0.293103	count=9 mb=50 sum=6613 process_age_s=9.0
2026-11-12T12:02:29.727Z	resumed-on	multi-worker2 pod lab-n/ballast-5d6cf97747-xlw7d
```

cordon 是 Kubernetes 针对新 pod 的标记，Substrate 调度器根本不看它。因此 cordon 拦不住已挂起的 actor 回到原节点。第四行还顺带说明了一件事：同步挂起后快照已经完成上传，但 actor 仍然记录着原节点。

当原节点满载而另一台节点有空闲 worker 时，这条规则就需要付出额外代价。源码会在同一次恢复调用里处理这种情况 {{code}}：`ate-api-server` 通知原节点上的 `atelet` 上传快照并删除本地副本，随后再尝试其他节点。

**我们实测了**这条路径一次，环境为第二台 x86 服务器虚拟机（16 vCPU、23 GB），两台 worker 节点均在线。我们先把全部四个 worker 塞满，发往已挂起 actor 的 2 次请求都在 5.05 s 后收到 503，响应体为 `no worker has room for the actor`，同时 `ate-api-server` 日志里出现了 `DetachFromFullNode` 步骤。随后我们在没有本地快照的另一台节点上释放了一个 worker。下一次请求在 0.61 s 内于那台节点上返回 200，actor 计数无缝延续。

drain 走的也是同一条路径。执行 `kubectl drain` 后，原节点上已经没有 worker pod，但它的 `atelet` 仍在运行。三个已挂起的 actor 在收到各自的首个请求时，全部在 0.49 到 1.19 s 内于另一台节点恢复运行。[依赖故障时](#s-when-a-dependency-is-down)记录了全部五个 drain 案例。

## 节点停机时 {#s-placement-when-the-node-stops}

根据我们读源码的理解，拥有持久化快照的 actor 在原节点宕机后理应忘掉原节点并在另一台节点恢复。但实测结果并非如此。我们让 actor 处于四种不同状态，分四次停掉了其中一台 worker 节点。每一次实验时，另一台节点上都有两个空闲的活跃 worker。

```figure
id: fig-4-3b
kind: timeline
title: 节点停机后已挂起 actor 的状态演进
claim: 拥有已完成快照的已挂起 actor 在首次请求后于停机节点上停留在 RESUMING 长达 5 分 33 秒，随后变为 CRASHED.
caption: 从停机命令开始由左向右阅读。各条轨道依次为节点、API 列表中的两个 worker、actor u1 的状态以及每次请求对应的竖条。琥珀色表示过渡态，玫红色表示失败。 From capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/96-controller-events.log and capture/lab/L-gaps/multinode/98-worker-state-rpcs.log.
```

先看 Substrate 是何时察觉节点停机的。

**我们实测了**第二台 x86 服务器虚拟机（16 vCPU、23 GB）上的故障探测速度，4 次停机全部一致。停机命令发出后 43 到 51 秒内，停机节点上的 worker 仍然显示为 `WORKER_STATE_ACTIVE`。直到 Kubernetes 上报该节点 `NotReady` 的那一刻，它们才被标记为 `WORKER_STATE_UNAVAILABLE`。5 分钟后，Kubernetes 驱逐了这些 worker pod，Deployment 随即在另一台节点上拉起了两个新 pod。

```listing
title: ate-controller 如何得知 worker 已失联
source: capture/lab/L-gaps/multinode/96-controller-events.log
lang: json
note: 第一次停机命令发出 43 秒后的一行日志。
---
{"time":"2026-11-12T12:03:19.231654833Z","level":"INFO","msg":"Syncer: marking worker unavailable (pod not Ready)","worker":"090b9723-a53d-4e0c-a139-741942971a78","pod":"lab-n/ballast-5d6cf97747-67bkm"}
```

日志里写明的原因是 pod 不再 Ready。Substrate 是借由 Kubernetes 才知道节点死了，在我们的实验里没有任何 Substrate 内部机制能更早发现它。在那 43 到 51 秒的盲窗期里，调度器照样会把新的恢复请求派发给已宕机节点上的 worker。

再看四次实验里 actor 各自的遭遇。

| 节点停机时 actor 的状态 | 调用方看到的结果 | actor 的状态变化 |
|---|---|---|
| 使用 `--mode sync` 挂起，快照 `COMPLETED`，随后每隔几秒发一次请求 | 10 s 后因 Envoy 结束对路由器的等待而返回 504，此后每次等 5 到 8 s 返回 503 `actor lab-n/u1 unavailable`。停机 5 分 44 s 后立即返回 503，带 `AssignWorker prerequisite not met` | 首次请求起即停在停机节点的 `RESUMING`，之后转为 `CRASHED` |
| 相同状态，但在停机后 31 s、尚无请求前执行 `revert` | `revert` 返回无节点绑定的 `SUSPENDED`。但随后的首个请求仍把 actor 绑到了停机节点的 worker 上，10 s 后 Envoy 停止等待返回 504，此后 19 次请求全收 503 | 在我们持续探测的 2.5 分钟里一直停在停机节点的 `RESUMING` |
| 默认模式挂起，快照 `PENDING`，前 2 分钟持续发请求，之后停止 | 先 504，后 503。首个请求后执行 `revert` 报错：`another operation is in progress for this actor` | 停机 10 分 42 s 后仍停在 `RESUMING`（最后 8 分 43 s 无请求）。第二次 `revert` 报错：`not in a revertable state`。0.6 s 后下一次请求时已变为 `CRASHED`，日志无法区分是哪一步触发了状态切换 |
| 在该节点上 `RUNNING` | 全部 150 次请求均返回 503：`upstream connect error or disconnect/reset before headers`。执行 `revert` 报错：`while calling atelet Terminate` | 10 分钟探测期间一直保持 `RUNNING`，回退失败后停在 `REVERTING` |

```listing
title: 第一组实验：从挂起到崩溃的全程
source: capture/lab/L-gaps/multinode/70-stop-after-upload.tsv
lang: text
note: 追踪日志中的七行。第二次请求与最后一次处于 RESUMING 状态的请求之间删节了 40 次请求。
---
2026-11-12T12:02:36.103Z	suspended-sync	ACTOR_STATE_SUSPENDED	multi-worker2	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:multi-worker2
2026-11-12T12:02:36.563Z	node-stop	docker stop multi-worker2
2026-11-12T12:02:46.908Z	node-stopped	multi-worker2
2026-11-12T12:02:57.202Z	probe	504	10.055616		|	ACTOR_STATE_RESUMING	multi-worker2	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:multi-worker2
2026-11-12T12:03:07.214Z	probe	503	7.777073	actor lab-n/u1 unavailable	|	ACTOR_STATE_RESUMING	multi-worker2	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:multi-worker2
…
2026-11-12T12:08:14.892Z	probe	503	5.051588	actor lab-n/u1 unavailable	|	ACTOR_STATE_RESUMING	multi-worker2	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:multi-worker2
2026-11-12T12:08:20.312Z	probe	503	3.190662	actor lab-n/u1 unavailable: AssignWorker prerequisite not met for Actor: lab-n/u1 (got: ACTOR_STATE_CRASHED, want ACTOR_STATE_SUSPENDED)	|	ACTOR_STATE_CRASHED	multi-worker2	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:multi-worker2
```

我们的客户端给每次请求留了 12 s 超时，所以 10.06 s 时收到的 504 来自数据平面，正好撞上了[第 4.4 节](#s-request-parking)讨论的超时上限。起初我们一度误以为那是客户端自己的超时。

**已挂起的 actor 并没有迁往另一台节点。** 这正是和我们阅读源码预期相反的实测结果。在第一组实验里，快照已经在对象存储里完好就绪，另一台节点上也有两个空闲 worker，但 actor 依然死守在停机节点上。从首个请求起，它在 `ACTOR_STATE_RESUMING` 里耗了 5 分 33 s，直到停机命令发出 5 分 44 s 后才转为 `ACTOR_STATE_CRASHED`。在我们全部的实测中，Substrate v1.0.0 从未自动把 actor 迁离宕机节点。

在三组实验的 4 次尝试中，`revert` 也没能解救 actor。第二组实验里回退发得太早，停机节点上的 worker 当时还标着活跃，结果下一次请求又选到了它。第三组实验里，卡住的恢复流程拦下了两次回退。第四组实验里，回退必须调用停机节点上的 `atelet`，失败后 actor 便卡死在 `ACTOR_STATE_REVERTING`。

这四组实验留下一个悬念：如果等到 worker 已经被标为不可用再发 `revert`，能成功吗？随后追加的 13 组节点停机实验给出了答案：可以，但只对唯一一类 actor 有效。

**我们实测了**第二台 x86 服务器虚拟机（16 vCPU、23 GB）上的每一个案例各一次，集群配置为两台 worker 节点、Envoy 数据平面和默认计时器。在第一个案例里，actor 以 `--mode sync` 挂起，且节点停机后没有收到任何请求。停机第 45 s 时，停机节点的 worker 变为 `WORKER_STATE_UNAVAILABLE`。此时执行一次 `revert`，耗时 7.1 s 返回了一个不绑定节点的 actor。随后的首次请求在 0.56 s 内于另一台节点上将其恢复，计数紧接着快照继续。

```listing
title: 节点停机期间唯一奏效的一次回退
source: capture/lab/P-node-loss/10-a-quiet-revert.tsv
lang: text
note: 追踪日志中的四行。各列依次为时间、距停机命令的秒数、事件和详情。回退打印的 actor 行末尾已删节。
---
2026-11-12T12:53:34.330Z	t=0.7	node-stopped	multi-worker2
2026-11-12T12:54:18.228Z	t=44.6	workers-of-stopped-node-not-active	      2 WORKER_STATE_ACTIVE       2 WORKER_STATE_UNAVAILABLE 
2026-11-12T12:54:25.821Z	t=52.1	revert	7.1 s | ATESPACE   NAME   TEMPLATE           STATE                   WORKER POD   WORKER IPS   VERSION   AGE lab-n      a1     lab-n/ballast-50   ACTOR_STATE_SUSPENDED   <none>                    8         56s 
2026-11-12T12:54:26.821Z	t=53.1	first-request	200	0.560088	count=4 mb=50 sum=6613 process_age_s=4.9	|	ACTOR_STATE_RUNNING	multi-worker	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:-
```

但能走通的条件非常窄。同样状态的 actor 如果在停机后第 10 s 就执行回退，就会掉进 `ACTOR_STATE_REVERTING` 并一直卡到节点恢复。凡是停机后收到过请求的 actor，处于 `ACTOR_STATE_RESUMING` 期间 19 次回退全部被拒。快照为 `PENDING` 的 actor 以及处于 `RUNNING` 的 actor，第一次回退就会掉进 `ACTOR_STATE_REVERTING`。以上所有失败案例的共性都是回退试图调用停机节点上的 `atelet`，而调用失败了。

只有一条路在任何状态下都有效：节点停机前就提前打好 tag。从 tag 创建出的新 actor 在 3 次抢救实验中全部于 create 命令后 1.2 s 在另一台节点上响应了首次请求。[第 8.2 节](#s-when-a-dependency-is-down)给出了每种场景的操作手册，[图 8.2d](#fig-8-2d)把整套决策浓缩到了一页图里。如果没有提前打 tag，就把节点停机视为该节点上所有收到请求的 actor 的不可用故障。

宕机节点上处于 `RUNNING` 状态的 actor 最难察觉。整整 10 分钟里它的状态纹丝不动，只看 actor 列表根本看不出异常。[CRASHED 与 RevertActor](#s-crashed-and-revertactor)列出了每种情形对应的报错文本。

节点重启回归后，几秒内就会变为 `Ready`。但在四次回归中有三次，这台节点上一个池 pod 都没有，因为驱逐后新建的 pod 全跑到了另一台节点上。Kubernetes 不会主动把 pod 迁回来，因此在超过 3 分钟的时间里没有任何新 actor 调度到这台回归的节点上。我们手动删掉两个池 pod 后，节点启动后 23 到 35 秒就迎来了第一个新 actor。

第二组实验的更多次节点回归也呈现了同样的分化。如果停机时长短于驱逐超时，节点会保住原来的池 pod，五次回归里都在启动后 23 到 45 秒就接到了第一个新 actor。如果停机时长超过驱逐超时，七次回归无一例外节点上都没有池 pod，在我们观察的 216 到 223 秒里没有一个新 actor 落上去。Substrate 不会自动对池做再均衡。

**我们实测了**另一台节点也没有空位时的情形，在同一台虚拟机上跑了两组。`revert` 调用成功返回，但随后的 8 次请求全部在 5 s 后返回 503，报错 `no worker has room for the actor`，actor 维持在 `ACTOR_STATE_SUSPENDED`。一组在释放一个 worker 1.6 s 后恢复响应，另一组在扩容池 1.7 s 后恢复响应。[依赖故障时](#s-when-a-dependency-is-down)记录了这两次实验。

下一版将补充第三台节点放备用 worker 的池、microVM 类别下的节点丢失，以及节点存活但网络不可达的分区场景。

## 节点重启后 {#s-placement-after-a-node-restart}

节点重启会一次性清空所有 worker。我们在 x86 服务器虚拟机的单节点上做了两次重启实验。第一次在所有 pod 回来后发了一次请求。第二次则每 2 到 3 秒尝试一次恢复，并同步列出当前的 worker 状态。

**我们实测了**第一次恢复，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），单次运行。8 秒后 Kubernetes API 恢复响应，147 秒后所有 pod 全部运行。此时向一个已挂起 actor 发请求却收到 503，提示 `no worker has room for the actor`。约 80 秒后重发同一请求才返回 200。

第二次实验揭开了原因。

| 距重启命令的秒数 | 我们观察到的现象 |
|---|---|
| 0 到 10 | 重启命令执行中。 |
| 10 到 157 | `kubectl ate` 报错 `no ready api pods in ate-system`。Kubernetes 从第 18 s 起就已上报节点 `Ready`。 |
| 160 | `ate-api-server` 首次恢复响应，并把全部 11 个 worker 都列为 `WORKER_STATE_ACTIVE`。此时尝试恢复报错 `while calling atelet Restore`。 |
| 163 到 171 | 重启前的每个旧 worker 陆续被标为 `WORKER_STATE_UNAVAILABLE`。尝试恢复因所分配的 worker `is unavailable` 而失败。 |
| 174 | 第一次恢复成功。 |
| 178 到 191 | 各 worker 逐一恢复为 `WORKER_STATE_ACTIVE`。到 191 s 时，11 个 worker 全部活跃。 |

**我们实测了**这条时间线，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），单次重启搭配单个已挂起 actor，每次轮询发起一次恢复尝试。

背后机制分为三步。控制平面刚恢复时，先吐出重启前的旧 worker 列表；接着逐个把这些旧 worker 标为不可用；最后等每个 worker 通过 `atelet` 重新注册后才切回活跃，流程如[WorkerPool](#s-workerpool)所述。在第二步和第三步之间的空窗里，池中没有任何合格的候选 worker。

落进这个空窗的恢复调用会因为没有余量或 worker 不可用而失败。这次实测中空窗持续了 10 到 30 秒。第一次实验里我们隔了 80 秒才重试，所以才显得空窗特别长。

整段恢复流程里真正耗时的是控制平面，而不是 worker。在总共 191 秒里，`ate-api-server` 自己就花掉了 160 秒。

针对节点重启要做好预案：在 `ate-api-server` 恢复响应之前所有调用都不会成功，响应之后大约 30 秒内恢复调用依然可能失败。不要拿“所有 pod 均为 Running”当作就绪信号。Kubernetes 一开始显示的还是重启前的缓存状态：第 10 秒时显示 0 个 pod 未运行，到第 18 秒反而变成了 21 个。

节点重启时正在运行的 actor 会进入 `ACTOR_STATE_CRASHED`，处理方式见[CRASHED 与 RevertActor](#s-crashed-and-revertactor)。而一直起不来的停机节点又是另一回事，详见上表。我们还没有在控制平面与 worker 分离部署的多节点集群上复测节点重启。

## 用标签引导放置 {#s-placement-steer-placement-with-labels}

你手里有两样调度工具，本质上都是标签 {{docs}}：

- **池标签与选择器。** 在 WorkerPool 对象上打标签，再在模板中通过 `workerSelector.matchLabels` 匹配。actor 可以追加自己的选择器，两者必须同时满足。
- **池的节点调度规则。** 池的 `spec.template.nodeSelector`、`tolerations` 和 `nodeAffinity` 决定 worker pod 落到哪些节点上。它们作用于 Kubernetes 层面，在任何 actor 出现之前就已生效。

Substrate 既不支持把某个 actor 固定钉在特定 worker 上，也没有 actor 之间的优先级概念。模板技术上可以同时选中不同 CPU 型号的池，但千万别这么干，因为一种 CPU 上拍出的内存快照未必能在另一种 CPU 上恢复。

```takeaways
- 看到 no worker has room 时先按“无合格候选”排查，依次核对沙箱类别、绑定节点、标签和资源余量。
- 做好预期：每次恢复后 actor 都可能落在不同的 worker 上。
- 在每台节点上都保留空闲 worker，因为已挂起的 actor 只会在上一次挂起的节点上恢复。
- 不要指望 cordon 或同步挂起能把已挂起的 actor 迁到别的节点。
- 节点停机后，把此后收到过请求的该节点 actor 视为不可用故障。
- 对静默且已 sync 挂起的 actor，必须等它的 worker 显示 `WORKER_STATE_UNAVAILABLE` 后再执行回退。
- 对不能丢失的 actor 提前保留 tag，出事时用 `create actor --tag` 抢救。
- 对节点执行 drain 后，上面已挂起的 actor 会在下一次请求时自动释放并迁走。
- 节点重启后，先等 ate-api-server 恢复响应，再对恢复调用做至少 30 秒的重试退避。
```

Sources: capture/lab/summary/full-node-x86.json, capture/lab/summary/node-drain-x86.json, capture/lab/T-drain-store/70-f3-survivor-full-no-revert-request-only.tsv, capture/lab/T-drain-store/78-control-plane-events.log, capture/lab/I-capacity/03-actors-when-full.txt, capture/lab/I-capacity/14-workers-full.txt, capture/lab/I-capacity/15-actors-after.txt, capture/lab/B-lifecycle/22-actor-after-async-suspend.yaml, capture/lab/A-quickstart/60-state.log, capture/lab/D-durability/10-watch-part2.tsv, capture/lab/D-durability/40-node-reboot.tsv, capture/lab/D-durability/46-after-reboot-followup.txt, capture/lab/summary/timers-x86.json, capture/lab/summary/failures-x86.json, capture/lab/L-gaps/multinode/50-placement.tsv, capture/lab/L-gaps/multinode/52-placement-counts.txt, capture/lab/L-gaps/multinode/60-sticky-cordon.tsv, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/71-workers.txt, capture/lab/L-gaps/multinode/75-stop-after-upload-revert.tsv, capture/lab/L-gaps/multinode/80-stop-before-upload.tsv, capture/lab/L-gaps/multinode/90-stop-while-running.tsv, capture/lab/L-gaps/multinode/85-node-return.tsv, capture/lab/L-gaps/multinode/96-controller-events.log, capture/lab/L-gaps/multinode/97-k8s-node-events.txt, capture/lab/L-gaps/multinode/98-worker-state-rpcs.log, capture/lab/L-gaps/restart/10-poll.tsv, capture/lab/L-gaps/restart/11-workers-each-poll.txt, capture/lab/L-gaps/restart/23-ateapi.log, capture/lab/P-node-loss/10-a-quiet-revert.tsv, capture/lab/P-node-loss/74-second-revert.tsv, capture/lab/P-node-loss/20-b60-requests-revert-loop.tsv, capture/lab/P-node-loss/50-c-pending-snapshot.tsv, capture/lab/P-node-loss/60-d-running.tsv, capture/lab/P-node-loss/80-tag-rescue.tsv, capture/lab/P-node-loss/85-tag-rescue-running-and-pending.tsv, capture/lab/summary/node-loss-x86.json; cmd/ateapi/internal/scheduling/scheduling.go, cmd/ateapi/internal/controlapi/workflow_resume.go, cmd/ateapi/internal/controlapi/workflow_resume_detach.go, cmd/ateapi/internal/store/atepg/worker_assignment.go, cmd/atelet/main.go at v1.0.0; docs/reference/api-guide.md, docs/reference/sandbox-classes.md at v1.0.0.
