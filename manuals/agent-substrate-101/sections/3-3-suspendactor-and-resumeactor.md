# SuspendActor 与 ResumeActor

> Substrate 只有在调用方明确要求时才会挂起 actor，而在我们的测试服务器上，恢复耗时大约是每 MiB 有效数据内存 2 ms。

你下午创建了一个 actor，给它发了五个请求就下班回家了。快速入门文档说 Substrate 会为空闲 actor 做检查点。第二天早上回来，那个 actor 仍然处于 `ACTOR_STATE_RUNNING`，照样占着 worker 上整整一颗 CPU。系统并没有坏。Substrate v1.0.0 根本没有空闲超时挂起定时器。

读完本节后，你能决定系统中由谁来调用 `SuspendActor`，并在它的两种模式之间做出选择。你还能根据 actor 持有的内存量预估它的恢复耗时。

## Substrate 不会自动挂起空闲 actor {#s-suspendactor-and-resumeactor-substrate-does-not-suspend-an-idle-actor}

我们给 `my-counter-1` 发了五个请求，随后整整 900 秒没有发任何请求。脚本每 15 秒读取一次它的状态。

```listing
title: 无请求的 900 秒
source: capture/lab/B-lifecycle/10-trace.tsv
lang: text
note: 观察的开头与结尾。中间删节了 58 行状态记录，内容全部是 ACTOR_STATE_RUNNING。
---
2026-11-12T10:14:22.822Z	idle-watch-start	no requests for 900 s
2026-11-12T10:14:37.832Z	state	ACTOR_STATE_RUNNING	-
…
2026-11-12T10:29:35.957Z	state	ACTOR_STATE_RUNNING	-
2026-11-12T10:29:36.168Z	idle-watch-end
2026-11-12T10:29:36.265Z	call-after-idle	200	0.080377	preserved memory count: 6 | preserved file counter: 6 | preserved rootfs counter: 6
```

全部 60 次采样都是 `ACTOR_STATE_RUNNING`，第六次请求在 0.08 秒内继续递增了计数。源码也印证了这一点：v1.0.0 中没有任何组件会因为空闲而挂起 actor {{code}}。API 参考文档也这么说，但快速入门页面没有说清楚 {{docs}}。

空闲运行中的 actor 并不是免费的。它会一直占着模板在 worker 上预订的 CPU 和内存。`my-counter-1` 运行期间，它所在的 worker 显示 1,000 毫核中有 1,000 毫核处于占用状态。[第 4.5 节](#s-sizing-a-pool)会把这笔账换算成池规模。

因此，挂起这件事归调用方负责，在实际落地中通常由智能体 harness 承担。在我们的实测里，kagent 在 98 轮对话结束后每一次都主动挂起了 actor。[第 7.1 节](#s-kagent-on-substrate)展示了这种模式及其开销。

## SuspendActor：异步模式还是同步模式 {#s-suspendactor-and-resumeactor-suspendactor-asynchronous-or-synchronous}

**SuspendActor：** 为运行中的 actor 拍检查点、停止其沙箱并释放 worker 名额的调用。它提供两种持久化模式。

- 异步模式是默认选项。只要快照写到节点磁盘上，调用就立即返回。atelet 稍后再把它上传到对象存储。
- 同步模式会等到快照上传进对象存储之后才返回。通过 `kubectl ate suspend actor --mode sync` 启用。

从 actor 对象里可以直接看出两者的差别。

```listing
title: 两种挂起方式之后同一 actor 的快照记录
source: capture/lab/B-lifecycle/20-trace-ops.tsv
lang: text
note: 追踪日志中的两行。第一行在异步挂起之后，第二行在使用 --mode sync 挂起之后。
---
2026-11-12T10:30:08.028Z	state	ACTOR_STATE_SUSPENDED	kind-control-plane	5	SNAPSHOT_OWNER_TAG:SNAPSHOT_STORAGE_STATE_COMPLETED:gen1,SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_PENDING:gen2
…
2026-11-12T10:30:09.378Z	state	ACTOR_STATE_SUSPENDED	kind-control-plane	9	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen3
```

异步挂起后，第 2 代快照处于 `SNAPSHOT_STORAGE_STATE_PENDING`。此时对象存储里还没有它，因此旧一代快照继续作为持久化副本保留。同步挂起后，第 3 代快照直接进入 `SNAPSHOT_STORAGE_STATE_COMPLETED`，Substrate 也随即释放了旧快照。[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)追踪了这样一份快照长达 42 分钟的生命周期。

| 持有内存量 | 异步挂起中位数 | 同步挂起中位数 |
|---|---|---|
| 0 MiB | 0.34 s | 0.40 s |
| 50 MiB | 0.50 s | 1.03 s |
| 200 MiB | 0.79 s | 2.02 s |
| 500 MiB | 1.17 s | 3.59 s |
| 1,000 MiB | 1.95 s | 6.41 s |

**我们实测了** `kubectl ate suspend actor` 从发起到返回的耗时，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），使用 gVisor。异步列每个规格测了 10 次挂起，同步列测了 5 次。actor 持有的是无法压缩的随机字节。同步多出来的耗时几乎就是上传本身的时间。在另一组运行中，atelet 日志记录四次上传 500 MiB 快照每次耗时 2.0 到 2.1 秒。

```figure
id: fig-3-3b
kind: chart
title: 异步挂起与同步挂起耗时对比
claim: 在 1,000 MiB 时，同步挂起耗时 6.4 秒，而默认的异步挂起耗时 2.0 秒.
caption: 每个点代表一次挂起，每条折线连接对应模式的中位数。紫色表示快照落盘节点即返回，蓝绿色表示上传完成后返回。测于 x86 服务器虚拟机。 From capture/lab/summary/suspend-x86.json.
```

## 挂起不会等待正在处理的请求 {#s-suspendactor-and-resumeactor-a-suspend-does-not-wait-for-open-requests}

挂起会立刻停止沙箱，哪怕 actor 正处理到一半。我们给 actor 写了一个睡眠 10 秒的处理函数，发去一个请求，2 秒后立即挂起这个 actor。

```listing
title: 在 10 秒请求执行到第 2 秒时挂起
source: capture/lab/V-validation/12-suspend-during-request/10-inflight.tsv
lang: text
note: 异步运行中的三行。挂起行的末尾及各行之间的记录已删节。
---
2026-11-12T12:52:10.848Z	async	slow-request-ended	503	2.218030	upstream connect error or disconnect/reset before headers. reset reason: connection termination
2026-11-12T12:52:10.992Z	async	suspend-2s-into-request	0.376s	ATESPACE   NAME       TEMPLATE       STATE                   WORKER POD   WORKER IPS   VERSION   AGE lab-v      sl-async   lab-v/tiny-0   ACTOR_STATE_SUSPENDED…
…
2026-11-12T12:52:11.431Z	async	next-call	200	0.228121	tag=v3 count=2 mb=0 fill=zero sum=0 rootfs=-1 data=-1 pid=1 process_age_s=2.4 child[none]
```

**我们实测了**两种模式各一次，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）。两种模式下，正在进行的请求都在 2.2 秒后收到了 503。挂起调用毫无警告地返回了成功，异步模式耗时 0.38 秒，同步模式耗时 0.48 秒。下一个请求在 0.23 秒内恢复了 actor，计数接着递增到 2。

Substrate 不会重放被掐断的请求。快照冻结的是处理函数跑到一半的现场，等恢复后函数跑完时，客户端早就断开了。因此，调用 `SuspendActor` 的一方必须确信 actor 当前空闲。每轮对话结束后调用挂起的 harness 清楚这一点，但按钟表定时触发的脚本并不知道。

## ResumeActor：谁来调用，在哪里运行 {#s-suspendactor-and-resumeactor-resumeactor-who-calls-it-and-where-it-runs}

**ResumeActor：** 将已挂起的 actor 分配到某个 worker 并恢复其最新快照的调用。路由器会对每个请求发出这项调用，因此一条普通请求就能拉起 actor。`kubectl ate resume actor` 则可以在不发业务请求的情况下发起同样的调用。

恢复操作会优先看原节点。挂起之后，只要原节点还留着快照，actor 就会一直绑定在该节点上。`ResumeActor` 会优先尝试该节点上的 worker {{docs}}。如果快照只存在于对象存储，atelet 会先在调度器选中的 worker 所在节点上把快照下载下来。

## 恢复耗时与持有内存量的关系 {#s-suspendactor-and-resumeactor-resume-time-against-the-memory-held}

我们构建了一个测试 actor：它常驻持有固定大小的随机内存，并在每次请求时读取每 1 MiB 中的 1 个字节。我们先挂起它，等待一段时间，再测下一次请求的耗时。

```figure
id: fig-3-3
kind: chart
title: 从节点和从对象存储恢复的耗时与持有内存量的关系
claim: 在 1,000 MiB 时，从节点恢复耗时 2.2 秒，从对象存储恢复耗时 4.7 秒.
caption: 每个点代表一次恢复，每条折线连接对应路径的中位数。紫色从节点本地恢复快照，蓝绿色先从对象存储下载再恢复。虚线标出 0.5 秒参考线。1,000 MiB 时从节点的首次恢复耗时 5.09 秒，其余九次最多 2.45 秒。测于 x86 服务器虚拟机。 From capture/lab/summary/resume-x86.json.
```

| 持有内存量 | 从节点恢复中位数 | 10 次范围 | 从对象存储恢复中位数 | 5 次范围 |
|---|---|---|---|---|
| 0 MiB | 0.22 s | 0.22 到 0.23 s | 0.24 s | 0.24 到 0.25 s |
| 50 MiB | 0.24 s | 0.23 到 0.26 s | 0.41 s | 0.37 到 0.47 s |
| 200 MiB | 0.47 s | 0.35 到 0.54 s | 0.96 s | 0.90 到 1.01 s |
| 500 MiB | 1.07 s | 1.00 到 1.34 s | 2.26 s | 1.93 到 2.41 s |
| 1,000 MiB | 2.16 s | 1.94 到 5.09 s | 4.68 s | 4.23 到 4.97 s |

**我们实测了**发往已挂起 actor 的单次请求，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），使用 gVisor 和单个 kind 节点。耗时通过 `kubectl ate proxy` 在客户端测得。同一路径下请求已运行的 actor 只需 0.06 秒。测试对象存储列时，atelet 的上传延迟设为 3 秒，卸载延迟设为 10 秒。该轮全部 55 次请求均返回 200，包括 5 次首次调用、25 次恢复调用和 25 次热调用。

atelet 的日志说明了对象存储路径的时间花在了哪里。

```listing
title: atelet 记录的一次 500 MiB actor 从对象存储恢复的分段耗时
source: capture/lab/C-resume-vs-size/33-atelet-upload-detach.log
lang: text
note: 单行日志。保留了八个字段，其余已删节。
---
{"time":"2026-11-12T11:37:01.905071369Z","level":"INFO","msg":"Restore timing breakdown",…"ate.actor.name":"o500",…"ate.snapshot.fidelity":"memory",…"ate.actor.restore.duration.download":1.171619862,…"ate.actor.restore.duration.worker_restore":0.326837467,"ate.actor.restore.duration.total":1.5049079490000001,…
```

在 atelet 计入的 1.50 秒里，下载就占了 1.17 秒。worker 真正执行恢复只用了 0.33 秒。

在这台机器上，我们的经验估算公式只有两个数：从节点恢复需要 0.2 秒固定开销，外加每 MiB 约 2 ms。从对象存储恢复时，每 MiB 的开销大约翻倍。套用这条经验公式前，必须对照你的实际场景核对四个前提条件。

- 测试用的内存全是随机字节，意味着每 1 MiB 都装满了数据。公式计算的是存有数据的内存量，下一小节会验证这一点。
- 对象存储运行在同一集群、同一块磁盘上。在另一台虚拟机上，给存储桶增加 20 ms 往返延迟后，1,000 MiB actor 的恢复时间从 4.8 秒涨到了 10.2 秒。[第 8.1 节](#s-postgres-and-the-object-store)记录了那次实验。
- 沙箱类别是 gVisor。在 microVM 类别上做同样测试，500 MiB 以内大约是 0.3 秒固定开销加上每 MiB 约 1 ms。[第 4.2 节](#s-sandbox-classes)给出了详细对比。
- 测试机是一台运行在 2019 年服务器 CPU 上的嵌套虚拟机。

项目对外宣称恢复耗时低于 500 ms，却没有说明 actor 内存大小和硬件配置。在我们的虚拟机上，从节点恢复最多到约 200 MiB 才能满足这条宣称，从对象存储恢复则最多到约 50 MiB。

## 经验公式只计存有数据的内存 {#s-suspendactor-and-resumeactor-the-rule-counts-memory-that-holds-data}

随机字节对快照来说是最坏情况。我们在 200 MiB 和 500 MiB 两个规格上，用三种内存填充方式重跑了节点恢复路径。

| 持有内存量 | 全零字节 | 一半全零、一半随机 | 全部随机字节 |
|---|---|---|---|
| 200 MiB | 0.24 s | 0.28 s | 0.42 s |
| 500 MiB | 0.23 s | 0.57 s | 1.07 s |

**我们实测了**每个单元格 10 次节点恢复，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）。表内数字均为中位数，沙箱为 gVisor。全部 60 次恢复均返回 200，计数全部延续。全随机列与前一张表的结果相差在 12% 以内。

持有 500 MiB 全零页的 actor 恢复速度与空 actor 一样快。有效数据减半，额外耗时也大致减半。所以带入经验公式的应该是实际存有数据的 MiB 数，而不是模板里写的内存上限。[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)表明快照体积同样只随这些字节增长。

## 真实运行时：占用 245 MiB 的 Python 服务 {#s-suspendactor-and-resumeactor-an-ordinary-runtime-python-with-245-mib}

Ballast 只是压测程序，并不是真实应用。我们用一个 Python 服务检验了这条经验公式：它在启动时会构造一个包含一百万个 100 字节随机值的字典，同时在内存里维护计数器，并在 `durableDir` 卷上写一个 SQLite 文件。

```listing
title: Python actor 从启动到建表的代码
source: capture/lab/V-validation/02-python-runtime/img/app.py
lang: python
note: 文件的前十一行。下方的 HTTP 处理逻辑已删节。
---
import os, resource, sqlite3, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

started = time.time()
state = {"count": 0, "ready": False}
data = {i: os.urandom(100) for i in range(1_000_000)}
os.makedirs("/data", exist_ok=True)
db = sqlite3.connect("/data/app.db", check_same_thread=False)
db.execute("create table if not exists hits (n integer)")
db.commit()
state["ready"] = True
…
```

| 阶段 | 实测结果 |
|---|---|
| 从节点恢复 | 中位数 0.41 s，范围 0.37 到 0.54 s，n=10 |
| 新 actor 首次调用 | 中位数 0.63 s，范围 0.62 到 0.99 s，n=5 |
| 异步挂起 | 中位数 0.81 s，n=10 |
| 同步挂起 | 中位数 1.93 s，n=3 |
| 节点上的快照大小 | 215.2 MiB |

**我们实测了**基于 `python:3.13-slim` 镜像的单个 actor，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）。沙箱为 gVisor，内存上限 768 MiB，保真度为 memory。进程上报的峰值常驻内存为 245 MiB。全部 29 次请求均返回 200。跨越 13 次挂起后，内存计数器、SQLite 行数和字典内容都完整保留，进程 ID 也保持为 1。

经验公式成立。按 0.2 秒加上 215 MiB 乘以 2 ms 计算得到 0.63 秒，而实测中位数是 0.41 秒。解释器的堆内存并不全是随机数据，因此这条公式对真实堆而言属于保守上限估计。

还有一个细节关系到需要读时钟的代码。首次请求时该进程上报的存活时间为 32.9 秒，经历 13 次挂起后的最后一次请求上报为 65.1 秒。在 gVisor 下，actor 内部时钟不会把挂起期间的时间算进去。[第 4.2 节](#s-sandbox-classes)对比了两种沙箱类别在这一行为上的差异。

## Apple Silicon 上的同类测试 {#s-suspendactor-and-resumeactor-the-same-test-on-apple-silicon}

**我们实测了**运行 Docker Desktop 的 Apple Silicon 笔记本上的节点恢复路径，分配给 Docker 的资源为 10 CPU 和 8 GB 内存。每个规格测了 10 次恢复。0 MiB、50 MiB 和 200 MiB 的恢复中位耗时分别为 0.09 秒、0.09 秒和 0.16 秒。对应的异步挂起中位耗时为 0.10 秒、0.15 秒和 0.24 秒。全部 66 次请求均返回 200，计数全部延续。超过 200 MiB 的规格以及笔记本上的对象存储路径留待下一版补充。

笔记本和服务器虚拟机是完全不同的硬件平台。两张表请各自独立阅读，不要跨机器直接做比例换算。

## 我们的立场 {#s-suspendactor-and-resumeactor-our-position}

请由你自己、而且是掌握每轮对话何时结束的那个组件来调用 `SuspendActor`。常规场景用异步模式，因为在 1,000 MiB 时调用方的等待时间只有同步模式的三分之一。对于绝不能丢失的状态改用同步模式，这样调用返回前快照就已持久化落库。

但持久化快照并不会让 actor 脱离原节点。在双节点实验中，即便原节点已经 cordon，同步挂起的 actor 还是在原节点上恢复。原节点停机后，该 actor 的请求直接失败并进入 `ACTOR_STATE_CRASHED`。唯一的例外是 drain：三个已挂起的 actor 在下一次请求时成功切到了另一台节点恢复。[第 4.3 节](#s-placement)详细记录了这些运行。

只对没有在途请求的 actor 调用挂起。做延迟预算时，请根据 actor 中实际存有数据的内存量来算，不要照搬宣传数字。

```takeaways
- 由你的 harness 主动调用 SuspendActor，因为 Substrate 不会挂起空闲 actor。
- 当调用方不该等待上传时，使用默认的异步模式。
- 对不能丢失的状态使用 --mode sync，但不要指望它能把 actor 迁移到别的节点。
- 只在没有在途请求时挂起 actor，否则正在处理的请求会收到 503。
- 从节点恢复按 0.2 s 加上每 MiB 有效数据内存 2 ms 做预算。
- 快照来自对象存储时，将每 MiB 的时间预算翻倍。
- 务必实测你自己的 actor，把经验公式当作真实堆内存的上限估计。
```

Sources: capture/lab/summary/object-store-x86.json, capture/lab/summary/node-drain-x86.json, capture/lab/L-gaps/multinode/60-sticky-cordon.tsv, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/summary/resume-x86.json, capture/lab/summary/suspend-x86.json, capture/lab/summary/resume-mac.json, capture/lab/summary/failures-x86.json, capture/lab/B-lifecycle/10-trace.tsv, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/B-lifecycle/13-workers.txt, capture/lab/C-resume-vs-size/10-local.tsv, capture/lab/C-resume-vs-size/32-object-store.tsv, capture/lab/C-resume-vs-size/31-atelet-args-patched.txt, capture/lab/C-resume-vs-size/33-atelet-upload-detach.log, capture/lab/C-resume-vs-size/main.go, capture/lab/M-mac-arm64/80-local.tsv, capture/lab/summary/kagent-turns-x86.json, capture/lab/summary/validation-memory-x86.json, capture/lab/V-validation/01-compressible/10-compressible.tsv, capture/lab/V-validation/02-python-runtime/10-python.tsv, capture/lab/V-validation/02-python-runtime/img/app.py, capture/lab/V-validation/02-python-runtime/tmpl-pyagent.yaml, capture/lab/V-validation/12-suspend-during-request/10-inflight.tsv. Agent Substrate v1.0.0: api/ateapi/v1/ateapi.proto (SuspendActorRequest, DurabilityMode, ResumeActorRequest), cmd/ateapi/internal/controlapi/workflow_suspend.go, workflow_resume.go, internal/ateworker/suspend (not imported by any binary), docs/reference/api-guide.md (Eviction, ResumeActor, SuspendActor), docs/get-started/quickstart.md, README.md (the resume claim).
