# 规划 worker 池容量

> 声明的资源上限决定同一时刻能运行多少个 actor，而磁盘决定你能保留多少个挂起 actor。

有人问你，集群一共能承载多少个智能体。这个问题有两个答案，且彼此相差好几个数量级。一个答案是同一时刻正在运行的 actor 数量，另一个答案是已经创建并处于挂起等待状态的 actor 总数。

读完本节后，你能计算一个池的这两项容量数字，并选定单个 worker 的资源上限。你也能指出哪种资源会最先耗尽。

## 运行中的 actor：声明上限的算术 {#s-sizing-a-pool-running-actors-the-arithmetic-of-declared-limits}

每个 worker 会上报自己的容量，而每个运行中的 actor 会预订其中的一部分。[WorkerPool](#s-workerpool) 已经说明了容量的来源。预订量等于 ActorTemplate 声明的资源上限，再加上沙箱运行时上报的内存开销 {{code}}。调度器从不查看 actor 的实际资源消耗。

单个 worker 能同时运行的 actor 数量，取以下三个值中的最小值：

- worker 的 CPU 上限除以单个 actor 的 CPU 上限
- worker 的内存上限减去 64 MiB，再除以单个 actor 的内存预订量
- 1,000，即 `--max-actors` 的默认值

```figure
id: fig-4-5
kind: comparison
title: 每个 worker 运行的 actor 数取决于 worker 上报的 CPU 容量
claim: 两个设了 2 CPU 上限的 worker 运行了四个单核 actor，而一个不设上限的 worker 在 16 vCPU 节点上运行了十六个.
caption: 每个绿色方块代表一个声明 1 CPU 的运行中 actor。玫瑰色方块表示找不到可用空间的 actor。琥珀色方块表示进入等待的回合。两列分别对应两台不同的测试机器。 From capture/lab/I-capacity/02-workers-when-full.txt and capture/lab/K-kagent/parallel/workers-during.txt.
```

**我们测得**左列数据来自 x86 服务器虚拟机（24 vCPU、47 GB 内存、嵌套 KVM）。该池包含两个 worker，上限设为 2 CPU 和 3 GiB。每个 actor 声明 1 CPU 和 256 MiB。最终有四个 actor 同时运行，每个 worker 上两个。需要启动第五个运行中 actor 的八个请求全部返回了 503。瓶颈在于 CPU：每个 worker 的内存只预订了 3008Mi 中的 512Mi。

**我们测得**右列数据来自第二台 x86 服务器虚拟机（16 vCPU、31 GB 内存）上的 kagent 测试。kagent 池没有设置资源上限，每个 actor 声明 1 CPU 和 1 GiB。我们在同一时刻发起 24 个回合，单次运行。worker 达到 16 个运行中 actor、预订满 16000 毫核，其余 8 个回合进入等待。全部 24 个回合在 4.3 到 7.8 秒内完成。而在 8 个回合同时发起时，全部 8 个回合在 2.5 到 3.6 秒内完成。

[第 7.1 节的并行回合图](#fig-7-1c)展示了两次测试中每个回合的耗时。

第二种结果看似白得了更多容量，实则恰恰相反。那个 worker 把整个节点的所有 CPU 都承诺给了 actor，而控制面也跑在同一节点上。请像 [WorkerPool](#s-workerpool) 所说明的那样，显式设置上限。

模板里的 CPU 值既用于调度放置时的容量预订，也会被 worker 写入沙箱作为 CPU 配额 {{code}}。这个配额是硬上限。

**我们测得**在第二台 x86 服务器虚拟机（16 vCPU、23 GB 内存）上，让固定计算任务在四种 CPU 上限下运行。八行组合每行各跑三次。在 250、500 和 1000 毫核下，无论单线程还是四线程，actor 实际占用的宿主机核数分别为 0.25、0.50 和 1.01 核。在 2000 毫核下，单线程用满 1.12 核，四线程用满 1.96 到 2.01 核。同一任务在 250 毫核下耗时 27.1 到 27.6 秒，在 1000 毫核下只需 4.9 到 5.4 秒。

具体数据表与图表见 [WorkerPool](#s-workerpool)。

因此，把 CPU 上限调低虽然能在单个 worker 上塞进更多 actor，但每个 actor 忙碌时也会按同等比例变慢。请根据单回合所需的 CPU 来定上限，不要按平均值来定。无论上限设为多少，actor 内部看到的依然是 2 个 CPU，所以请在模板中自行设定线程数。单个 worker 上同时跑多个忙碌 actor 的场景留待下一版实测。

只要并发恢复落在池容量之内，开销就很低。

**我们测得**在 x86 服务器虚拟机（24 vCPU、47 GB 内存、嵌套 KVM）上，同一瞬间并发恢复 16 个 actor，共五轮、80 次请求。中位耗时为 0.37 秒，而单独恢复一次为 0.23 秒，且全部 80 次请求均返回 200。图表见 [请求驻留](#s-request-parking)。

进程已死亡的 actor 仍然会被算作运行中。进程退出后的 actor 会停留在 `ACTOR_STATE_RUNNING` 状态，继续占着预订配额。在长达 20 分钟的观察中，两个此类 actor 各自持续占着 worker 的 1,000 毫核。随后一次 32 并发恢复突发测试在容量为 16 的池中只找到了 14 个空闲名额。如何识别并释放这类 actor 见 [CRASHED 与 RevertActor](#s-crashed-and-revertactor)。

还有两份来自社区的实测报告可以帮助你为 actor 选择 CPU 上限。这两项我们没有复测。

一位贡献者在 issue 3441 {{issue #3441}} 中测量了已满额预订的 worker 上的真实 CPU 利用率。七个各声明 1 CPU 的 actor 合计中位 CPU 消耗只有 0.55 到 0.8 核。由于 Substrate v1.0.0 不支持超配，给得过于宽裕的 CPU 上限会浪费掉 worker 的大部分算力。

一位用户在 issue 3431 {{issue #3431}} 中基于 v1.0.0 候选版本测量了恢复时间随 actor CPU 上限的变化。50 毫核时中位恢复耗时为 0.46 秒，100 毫核时为 0.23 秒，从 250 毫核往上则稳定在约 0.15 秒。低于 250 毫核虽然能省出名额，但会拖慢恢复时间。

## 挂起的 actor：三处磁盘占用 {#s-sizing-a-pool-suspended-actors-disk-in-three-places}

挂起的 actor 不在 worker 上预订任何计算资源。你可以保留远多于运行数量的挂起 actor，但每一个都要消耗磁盘。

[第 3.4 节的空间占用图](#fig-3-4c)用柱状图展示了这些体积。

**我们测得**在 x86 服务器虚拟机（24 vCPU、47 GB 内存、嵌套 KVM）上，采集了 25 个挂起 actor 的单次磁盘样本。这些 actor 总计持有 8,750 MiB 内存。节点本地保存了 8,801 MiB 快照，对象存储保存了 10,824 MiB。删除这些 actor 后，节点上仅剩 1 MiB 快照，对象存储中剩余 2,064 MiB。两次采样期间，节点上始终保留着 1,765 MiB 缓存。

这组数据归纳出三条规律：

- **内存快照的大小取决于实际存有数据的内存。** 持有 200 MiB 随机字节的 actor 生成了 201.9 MiB 快照。随机字节是最坏情况。同一个 actor 持有 200 MiB 全零字节时，快照只有 4.0 MiB，各占一半时为 103.8 MiB。在 microVM 沙箱类下，快照还会包含 guest 自身，因此会再大 59 到 70 MiB，见 [沙箱类](#s-sandbox-classes)。
- **30 分钟内你需要付出双份存储。** 按默认计时器，挂起后节点会在本地保留快照 30 分钟，而对象存储在 5 分钟后就会存下第二份副本。时间线见 [快照保真度与存放位置](#s-snapshot-fidelity-and-where-a-snapshot-lives)。
- **黄金快照常驻不释放。** 删除 actor 后留下的 2,064 MiB 属于五个模板。删除 actor 不会释放这部分空间。

因此，单个节点需要为快照预留的磁盘空间，等于每 30 分钟的挂起次数乘以单个快照大小。一个每半小时挂起 200 个 200 MiB actor 的节点，仅快照就需要 40 GiB 空间。快照目录位于节点本地路径，Kubernetes 不会把它计入任何 pod 的配额。

如果 worker 池跨越多台节点，必须按单个节点独立核算容量。在默认计时器下，挂起的 actor 在 30 分钟内只能恢复到它上次挂起的同一节点。我们在双 worker 节点上的实测显示，某个节点停机后，没有任何 actor 迁移出去。等该节点恢复上线后，Kubernetes 又把新创建的 worker pod 留在了另一台节点上。这些测试见 [调度放置](#s-placement)。

## 同时发起大量恢复 {#s-sizing-a-pool-many-resumes-at-one-time}

即便池里有空闲 worker，启动 actor 的速率也存在上限。我们向单节点发送不同规模的并发恢复突发流量，并记录每次请求耗时。[图 4.5b](#fig-4-5b) 展示了两轮测试中的全部请求。

```figure
id: fig-4-5b
kind: chart
title: 单节点上的同时并发恢复表现
claim: 单节点在 50 到 300 并发下每秒完成 32 到 39 次恢复，因此等待时间会随突发规模线性增长.
caption: 左图中每条折线代表一次突发测试，按从最早到最晚返回响应的顺序排列请求，每条线采样其中 31 个点，横轴规模非等比例。右图给出各次突发测试的恢复速率随并发规模的变化。虚线是项目官网宣称的 0.5 s。第二轮中有四个请求在 90 s 内未收到响应，未绘入图中。 From capture/lab/summary/scale-x86.json and capture/lab/summary/bursts-one-node-x86.json.
```

**我们测得**第一轮测试在 x86 服务器虚拟机（24 vCPU、47 GB 内存、嵌套 KVM）上完成，使用单个 kind 节点和一个包含 200 个 gVisor worker 的池。actor 是一个上限为 128 MiB 的 Python 计数器，每个 actor 在节点本地都有自己的快照。一个 pod 内的客户端进程经由一到两条 HTTP/2 连接向路由器发送每次突发流量。每个并发档位各测三轮，全部 933 次请求均返回 200。

| 同时恢复数 | 各轮中位耗时 | 最慢请求耗时 | 每秒恢复数 |
|---|---|---|---|
| 1，连续执行 30 次 | 0.36 s（0.33 到 0.40） | 0.40 s | 非突发 |
| 10 | 0.38 到 0.40 s | 0.43 s | 23 到 24 |
| 50 | 1.16 到 1.34 s | 1.38 s | 36 到 38 |
| 100 | 2.21 到 2.26 s | 2.73 s | 36 到 39 |
| 150 | 3.16 到 3.42 s | 4.14 s | 36 到 38 |

恢复速率在每秒约 37 次处见顶。超过这个点之后，更大的突发规模只会拉长排队等待，突发规模翻倍，耗时也就翻倍。从黄金快照首次启动新 actor 的速率也相同：分三波启动 150 个新 actor 时，每秒完成 34 到 38 个。

**我们测得**第二轮测试在同一台虚拟机的新建 kind 节点上完成，节点的 pod 上限设为 700。我们将池从 50 个 worker 以每次 50 个的步长扩容到 300 个，每一步都在 17 到 21 s 内就绪。在每个规模档位下，Kubernetes API 响应 `/readyz` 的中位耗时均为 105 到 108 ms，说明 300 个 worker 并没有拖慢它。actor 仍为同一个计数器，但这次每个请求单独建立连接。20 次单发恢复的中位耗时为 0.35 s。

| 同时恢复数 | 突发轮次 | 各轮中位耗时 | P95 耗时 | 每秒恢复数 |
|---|---|---|---|---|
| 150 | 3 | 3.15 到 3.55 s | 3.83 到 4.09 s | 35 到 39 |
| 200 | 2 | 4.33 与 4.55 s | 5.42 与 5.61 s | 35 与 36 |
| 300 | 2 | 7.29 与 7.42 s | 9.10 与 9.17 s | 32 与 32 |

在这些突发测试中，1,450 次请求有 1,448 次返回了 200。另外 2 次在 90 s 内没有响应，表中速率按到最慢成功响应为止的已响应请求计算。首次启动 300 个新 actor（每次 150 个）的速率为每秒 30 和 34 个。因此，从 50 并发到 300 并发，速率基本稳定在每秒 32 到 39 次，在 300 并发时略有回落。

## 是什么决定了这个速率上限 {#s-sizing-a-pool-what-sets-that-rate}

[图 4.5c](#fig-4-5c) 展示了 worker 内部执行还原（restore）的耗时，这也是整个恢复流程中最耗时的步骤。

```figure
id: fig-4-5c
kind: chart
title: 单个执行与突发并发下的 worker 内部还原耗时
claim: 突发期间大约有 100 个还原同时进行，每个的耗时约为单独执行时的十倍.
caption: 第一列是逐个发送的 20 次还原，每个点代表一次。其余各列分别是一次 134 到 150 并发的恢复突发，以箱线图表示还原耗时。箱体上方的数字是同一时刻正在进行的还原数的中位数。日志中未记录 200 与 300 并发的突发。 From capture/lab/summary/restore-limit-x86.json.
```

**我们测得**第二轮测试中 `atelet` 的还原日志及每秒采样的各进程 CPU 数据。单独执行时，worker 内部还原在 20 次样本中的中位耗时为 0.27 s。在八次突发测试中，同一时刻正在进行的还原中位数达到 75 到 116 个。每个还原在 worker 内部的中位耗时拉长到 2.1 到 2.9 s，而每次突发每秒完成 35 到 41 次还原。可见没有任何机制限制同时启动的还原数量，当大约 100 个还原并发执行时，每一个都会被拖慢。

在 13 次没有出现请求卡死的突发测试中，我们排除了所有可调整或可观测的组件：

- `ate-api-server`：副本数为 1、2 和 4 时，每秒恢复速率分别为 36 到 37、35 到 39 和 32 到 36。突发期间它平均只消耗 0.24 到 0.39 核，单个线程不超过 0.06 核。
- 路由器：`atenet-router` 为 1 个副本时速率为 35 到 39，4 个副本时为 35.5 和 36.3。
- Postgres、`kube-apiserver` 与 etcd：各自平均消耗均低于 0.25 核，单个线程不超过 0.07 核。
- 客户端：使用一个还是四个 curl 进程，速率完全一样。每个请求新建连接与第一轮的一两条连接相比也没有差别。
- 节点本身：突发期间 24 核中平均只有 9.5 到 11.4 核忙碌，峰值为 14 到 16 核。在记录了 I/O 等待的突发中，平均 I/O 等待只有 0.02 到 0.12 核。

最繁忙的进程是 gVisor 沙箱（平均 2.1 到 2.9 核）和 worker 进程（平均 1.5 到 2.2 核）。因此瓶颈位于节点上，就在并发运行的 gVisor 还原过程内部。纯 CPU 算力、磁盘等待和 Substrate 控制面都已排除。本版尚未进一步测定其根因，留待下一版验证。可能的原因包括虚拟机内核或 gVisor 内部的锁竞争，以及嵌套虚拟化的额外开销。对于瓶颈不在哪里我们很确定，对于具体卡在哪一行我们把握还不够足。

## 增加 ate-api-server 副本数 {#s-sizing-a-pool-more-replicas-of-ate-api-server}

**我们测得**在第二轮测试中，将 `ate-api-server` 扩到四个副本后跑了两次 150 并发突发。300 次请求中有 33 次返回 500，3 次返回 503。内置 Postgres 只允许 100 个连接，四个副本把它打满了。API 服务器输出日志 `FATAL: remaining connection slots are reserved for roles with the SUPERUSER attribute (SQLSTATE 53300)` 以及 `FATAL: sorry, too many clients already`。其启动参数里没有控制连接池大小的选项。

有八个 actor 最终进入 `ACTOR_STATE_CRASHED`，每次执行一条 `revert` 都在 0.33 到 0.38 s 内恢复。另外两个 actor 在 `ACTOR_STATE_RESUMING` 停留了至少 4 分钟，详见 [第 8.2 节](#s-when-a-dependency-is-down)。

**我们的立场：** 如果使用内置 Postgres，就保持默认安装设定的两个 `ate-api-server` 副本。增加副本并不会提高单节点的恢复速率，扩到四个反而会导致恢复失败和 actor 崩溃。如果为了高可用需要更多副本，务必先调高 Postgres 的连接数上限。带该项调整的实测计划安排在下一版。

## 已存储的 actor 总数 {#s-sizing-a-pool-the-count-of-stored-actors}

已存储的 actor 数量并没有改变上述性能数字。在第一轮测试中，我们把 Postgres 里的 actor 记录数拉高到 10,750 行。在四个规模档位下各跑 10 次单发恢复，中位耗时稳定在 0.36 到 0.38 s。达到 10,750 行时，数据库大小只有 20 MB，`kubectl ate get actors` 耗时 0.86 s。创建速率保持在每秒 76 到 86 个，10,000 次创建无一失败。

**我们的立场：** 规划 worker 池时不仅要看峰值并发数，更要考虑突发唤醒量。如果在类似我们测试环境的单节点上，同一秒内唤醒 100 个会话，最后一个请求要等约 2.7 s。如果同时唤醒 300 个，最后一个要等约 9 s。请在客户端把大批量唤醒分散到一段时间内，另一种做法是增加节点数。在下一版给出多节点实测数据之前，请自行在你的集群上测出这个速率。

有两个资源限制叫停了上述测试。这类挂起 actor 每个会在节点磁盘保留 12.9 MB，450 个挂起 actor 让虚拟机磁盘只剩 3.9 GB 可用空间。我们也因此在 10,750 行处停止，没有达到原计划的 20,000 行。在第二轮测试中，300 份快照的延迟上传在一分钟内把虚拟机可用磁盘从 4.9 GB 压到了 4.0 GB，因此 200 和 300 并发各只跑了两轮而非三轮。在 200 个空闲 worker 的样本中，单个空闲 worker 的中位内存占用为 16.7 MB。

## 没有自动扩缩容 {#s-sizing-a-pool-no-autoscaler}

Substrate v1.0.0 中没有任何代码会自动修改 `spec.replicas` {{code}}。WorkerPool 暴露了 `scale` 子资源，因此你可以用 HorizontalPodAutoscaler 或自研控制器来调整副本数。控制器为此暴露了 `ate.workerpool.desired_workers` 与 `ate.workerpool.ready_workers` 指标 {{docs}}。接入自动扩缩容器的实测计划放在下一版。

规划容量时，请当作没有自动扩缩容来处理。[请求驻留](#s-request-parking)最多只替你扛 5 秒，不要指望新 worker pod 能在这 5 秒内拉起并注册完成。

**我们测得**两次此类扩容启动，各测一次。在 x86 服务器虚拟机（24 vCPU、47 GB 内存、嵌套 KVM）上，新建一个 200 worker 的池耗时 75 s 就绪。在第二台 x86 服务器虚拟机（16 vCPU、23 GB 内存）上，我们在某个请求等待空位时把池从 4 个 worker 扩到 6 个。该请求在 1.55 s 内返回 200，距执行扩容命令仅过了 1.7 s。两个集群的节点上都已经缓存了 worker 镜像，因此这些数字不包含首次拉取镜像的耗时。

请按运行中 actor 的峰值数量来规划池规模，并留出余量。

## 其他人的大规模实测报告 {#s-sizing-a-pool-what-others-reported-at-scale}

我们自己测试过的最大集群只有两个 worker 节点，最大数据量是单节点上的 10,750 条 actor 记录（其中 150 个各自存有快照）。项目官网宣称密度可达容器运行时的 `10×`，但官方文档只给出了压测方法，没有公布结果。我们测量了这一宣称涉及的两个侧面，未与容器运行时做横向对比：一个挂起 actor 不占 worker、只占 12.9 MB 节点磁盘，一个空闲 worker 占 16.7 MB 内存。

下表汇总自 Substrate 的 issue 追踪记录。这些测试由对应作者运行，我们未做复测。

| 报告 | 测试条件 | 结果 |
|---|---|---|
| Issue 3479，未设上限的池 {{issue #3479}} | 320 个 worker，每台 8 vCPU 节点 8 个，池未设上限 | 每个 worker 都上报整台节点的容量，调度放置从未拒绝过 actor |
| Issue 3408，单节点密度 {{issue #3408}} | 单节点 192 vCPU、503 GiB，gVisor，开发版本 | 达到 6,200 个 actor 时 1,187 个沙箱死亡，而所有 actor 状态仍显示 RUNNING。换用更新的 gVisor 构建后，5,600 个 actor 稳定运行无死亡，到 6,000 个时节点内存耗尽 |
| Issue 3702，高负载下的 Postgres {{issue #3702}} | 9,000 个 actor 反复创建和删除，900 个 worker，v1.0.0-rc.1 | Postgres 占用了 64 核中的 53 到 60 核。创建后首条命令耗时 4 到 18 秒。扩至 2,700 个 worker 后等待消失 |
| Issue 3101，异步挂起后的磁盘压力 {{issue #3101}} | 50 GB 节点磁盘，10 次各 512 MB 的挂起 | kubelet 先后驱逐了两个 worker pod 以及 `atelet`，节点陷入磁盘压力超过 34 分钟 |

可以把这张表看作四道彼此独立的瓶颈：缺失资源上限、节点内存、Postgres 行锁以及节点磁盘。每一道都在 CPU 耗尽之前率先出现。Postgres 那份报告还给出了一个架构提示：在那种规模下，大量小型 worker 比少量大型 worker 表现更好，大约每个 worker 跑 3 个 actor，而不是 10 个。

## 容量规划步骤 {#s-sizing-a-pool-a-procedure}

1. 实测单个 actor 的峰值内存，并将模板内存上限设在略高于该峰值的位置。
2. 将 actor 的 CPU 上限设为 250 毫核或更高。
3. 确定每个 worker 承载的 actor 数量，然后将 worker 的资源上限设为该数量乘以单个 actor 的预订量，再加 64 MiB。在 `microvm` 类上，内存预订量等于声明上限加上沙箱开销（在我们的测试中为 7.6 MiB）。
4. 将 `replicas` 设为峰值运行 actor 总数除以单个 worker 的承载数，再加上备用 worker 数量。
5. 按 30 分钟内的快照产生量来规划节点磁盘空间，并持续监控。

```takeaways
- 按声明上限计算单个 worker 的可运行 actor 数，切勿按实际使用量估算。
- 进程已退出的 actor 在挂起将其标为崩溃前，仍计入运行中配额。
- 将 actor 的 CPU 上限保持在 250 毫核或以上，以免拖慢恢复时间。
- 按 30 分钟内的挂起次数乘以快照大小来规划节点磁盘空间。
- 按峰值规模配置 worker 池，因为 Substrate 没有自动扩缩容。
- 按单节点每秒约 37 次恢复来规划突发负载，大规模唤醒要分批错峰。
- 使用内置 Postgres 时保持两个 `ate-api-server` 副本，四个副本会打满数据库连接。
- 在加 CPU 之前，优先盯紧节点内存、节点磁盘和 Postgres。
```

Sources: capture/lab/summary/scale-x86.json, capture/lab/summary/bursts-one-node-x86.json, capture/lab/summary/restore-limit-x86.json, capture/lab/Z-bursts/10-run/20-concurrency.tsv, capture/lab/Z-bursts/00-setup/20-growth.tsv, capture/lab/Z-bursts/10-run/51-restore-concurrency.txt, capture/lab/Z-bursts/10-run/40-errors/40-postgres.log, capture/lab/Z-bursts/10-run/43-ateapi-pool-settings.json, capture/lab/summary/full-node-x86.json, capture/lab/U-pg-upgrade-scale/40-scale/10-run/20-concurrency.tsv, capture/lab/U-pg-upgrade-scale/40-scale/10-run/30-rows.tsv, capture/lab/U-pg-upgrade-scale/40-scale/00-setup/30-setup.log, capture/lab/summary/microvm-x86.json, capture/lab/summary/validation-parallel-x86.json, capture/lab/summary/validation-memory-x86.json, capture/lab/summary/demos-x86.json, capture/lab/summary/cpu-limit-x86.json, capture/lab/Q-network/n-cpu-limit/40-work.tsv, capture/lab/V-validation/03-parallel-resume/11-workers-before-32.txt, capture/lab/V-validation/11-process-exit-long-watch/11-workers-end.txt, capture/lab/N-demos/tool-sandbox/tasks.tsv, capture/lab/L-gaps/multinode/52-placement-counts.txt, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/85-node-return.tsv, capture/lab/I-capacity/01-unplanned-full-pool-503.tsv, capture/lab/I-capacity/02-workers-when-full.txt, capture/lab/I-capacity/03-actors-when-full.txt, capture/lab/C-resume-vs-size/pool.yaml, capture/lab/C-resume-vs-size/tmpl-0.yaml, capture/lab/C-resume-vs-size/20-storage-footprint.txt, capture/lab/C-resume-vs-size/23-storage-after-delete.txt, capture/lab/summary/footprint-x86.json, capture/lab/summary/parking-x86.json, capture/lab/K-kagent/parallel/workers-during.txt, capture/lab/K-kagent/parallel/states-during.txt, capture/lab/K-kagent/parallel/timings.tsv, capture/lab/K-kagent/inventory/workers-end.txt, capture/lab/D-durability/10-watch-part1.tsv, capture/lab/E-dependency-loss/00-setup.log, capture/lab/E-dependency-loss/22-actors-5min-later.txt; cmd/ateapi/internal/scheduling/scheduling.go, cmd/ateworker-gvisor/memory.go, cmd/ateworker-gvisor/main.go, api/infra/k8s/ate/v1/workerpool_types.go, cmd/atelet/main.go at v1.0.0; docs/reference/api-guide.md, docs/guides/observability.md, docs/guides/node-storage.md, docs/guides/benchmarking.md, site/layouts/_shortcodes/home.html at v1.0.0; issues https://github.com/agent-substrate/substrate/issues/3479, https://github.com/agent-substrate/substrate/issues/3408, https://github.com/agent-substrate/substrate/issues/3702, https://github.com/agent-substrate/substrate/issues/3101, https://github.com/agent-substrate/substrate/issues/3441, https://github.com/agent-substrate/substrate/issues/3431.
