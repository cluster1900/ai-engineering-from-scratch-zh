# 故障演练

> 一份脚本在测试集群上依次触发六种故障，并为每一种打印出症状、状态、修复命令与恢复耗时。

你碰上的第一个崩溃 actor 总会挑在最糟的时候到来。用户报来一条 503，而你盯着满屏从未见过的报错文本手足无措。其实今天你就能在没人依赖的测试集群上，花大约一分钟把这些报错全部亲眼见一遍。

读完本节后，你能在自己的集群上复现本手册涵盖的六种故障。你还能把自己的恢复耗时与我们的结果做对比，并清楚哪种修复对应哪种症状。

## 演练脚本做什么 {#s-a-failure-drill-what-the-drill-does}

**故障演练（Failure drill）：** 在可以随时销毁的集群上刻意触发每一种已知故障，并记录客户端所见现象的脚本。

演练使用一个小型 actor，它平时统计请求次数，另外提供两条特殊路径：访问 `/exit` 会让进程退出，访问 `/oom` 会持续申请内存直到沙箱将它终止。worker 池配置两个 worker，每个只能放一个 actor，方便把池打满。

```figure
id: fig-9-4
kind: timeline
title: 六种故障，从出现症状到首个正常响应
claim: 六种故障在修复后都在不到一秒内给出了正常响应，且只有其中一种需要两条命令.
caption: 每一行从左到右阅读。玫瑰红标记是首条失败请求，文字标明修复操作，绿色标记是修复后的首个正常响应。 From capture/lab/summary/demos-x86.json.
```

针对每一种场景，脚本都打印相同的五项信息：症状是首条失败请求的状态码、耗时与响应体；状态是 `kubectl ate get actor` 报告的值；修复是我们执行的命令；恢复行则是修复后第一条返回 200 的请求。

```bash
export REGISTRY=localhost:5001
export KIND_NODE=kind-control-plane
./drill.sh setup
./drill.sh run | tee my-drill.log
```

脚本大约 200 行 shell，actor 则是 45 行 Python，两者均位于[故障演练目录](manuals/agent-substrate-101/capture/demos/failure-drill)。每种场景的核心代码都很短，下面是第一种。

```bash
actor d1 8701
call 8701 / > /dev/null
pod=$(K get actor d1 -a "$SPACE" | awk 'NR == 2 { print $5 }' | cut -d/ -f2)
kubectl -n "$SPACE" delete pod "$pod" --grace-period=0 --force
report detect "CRASHED after $(wait_state d1 ACTOR_STATE_CRASHED)"
report symptom "$(call 8701 /)"
K revert actor d1 -a "$SPACE"
report recover "$(call 8701 /)"
```

## 录制的完整演练 {#s-a-failure-drill-the-recorded-run}

**我们测得**了第二台 x86 服务器虚拟机（16 vCPU、31 GB）上的一次完整演练。Substrate 使用发布镜像与 Envoy 数据面，六种场景全部跑完共用 70 秒。

其中三种场景会自动落入 `ACTOR_STATE_CRASHED`，各自只需一条命令就能修好。

```listing
title: 删除 worker Pod、丢失快照以及 actor 突破内存上限
source: capture/lab/N-demos/failure-drill/drill-run.log
lang: text
note: 场景 1、2 和 4。过长的行在标记处截断。
---
== 1 worker pod deleted under a running actor
  detect    CRASHED after 0.2 s
  symptom   503 in 0.073744 s: actor demo-drill/d1 unavailable: AssignWorker prerequisite not met for Actor: demo-dril …
  state     ACTOR_STATE_CRASHED
  fix       kubectl ate revert actor d1 -a demo-drill (0.2 s)
  recover   200 in 0.327434 s: count=1 process_age_s=27.9
== 2 node-local snapshot removed before the upload
  symptom   500 in 0.078639 s: error resuming actor demo-drill/d2
  state     ACTOR_STATE_CRASHED
  fix       kubectl ate revert actor d2 -a demo-drill (0.2 s)
  recover   200 in 0.413543 s: count=4 process_age_s=32.3 (durable snapshot held count=3)
…
== 4 the actor uses more memory than its limit
  detect    CRASHED after 2.9 s
  symptom   503 in 0.062056 s: actor demo-drill/d4 unavailable: AssignWorker prerequisite not met for Actor: demo-dril …
  state     ACTOR_STATE_CRASHED
  fix       kubectl ate revert actor d4 -a demo-drill (0.2 s)
  recover   200 in 0.364615 s: count=1 process_age_s=47.3 (new actor from the golden snapshot)
```

仔细看这三条恢复行，因为每个 actor 退回的起点各不相同。场景 1 中的 actor 从未生成过自己的快照，因此它从黄金快照重新启动，计数为 1。场景 2 中的 actor 在计数为 3 时有一份持久化快照，因此恢复后回答 4，故障前的第 4 和第 5 次调用丢失。这条规则见[CRASHED 与 RevertActor](#s-crashed-and-revertactor)。

第三种场景最值得反复演练：沙箱内的进程退出了，但 Substrate 毫无察觉。

```listing
title: 进程退出后 actor 仍停留在运行状态
source: capture/lab/N-demos/failure-drill/drill-run.log
lang: text
note: 场景 3。过长的行在标记处截断。
---
== 3 the actor process exits inside the sandbox
  symptom   503 in 0.055202 s: upstream connect error or disconnect/reset before headers. reset reason: connection ter …
  state     ACTOR_STATE_RUNNING (5 s after the exit)
  detect    suspend fails, state ACTOR_STATE_CRASHED
  fix       kubectl ate suspend actor d3, then kubectl ate revert actor d3 (0.7 s)
  recover   200 in 0.408503 s: count=2 process_age_s=41.6 (durable snapshot held count=1)
```

进程退出 5 秒后，actor 状态依然是 `ACTOR_STATE_RUNNING`，而每一条请求都从代理拿到 503。演练脚本通过调用 `SuspendActor` 迫使 Substrate 去检查沙箱：挂起失败并把状态切换为崩溃，随后回退即可生效。两条命令合计耗时 0.7 秒。

最后两种场景不属于崩溃，没有任何 actor 需要执行回退。

```listing
title: worker 池满载以及 Postgres 停机 30 秒
source: capture/lab/N-demos/failure-drill/drill-run.log
lang: text
note: 场景 5 和 6。过长的行在标记处截断。
---
== 5 more running actors than the pool has room for
  symptom   503 in 5.050146 s: actor demo-drill/d5c unavailable: no worker has room for the actor
  state     d5a ACTOR_STATE_RUNNING, d5b ACTOR_STATE_RUNNING, d5c ACTOR_STATE_SUSPENDED
  fix       kubectl ate suspend actor d5a -a demo-drill (0.4 s)
  recover   200 in 0.321061 s: count=1 process_age_s=58.1
== 6 Postgres is away for 30 s
  symptom   running actor: 503 in 5.055445 s: actor demo-drill/d6 unavailable
  symptom   suspended actor: 503 in 5.053930 s: actor demo-drill/d6s unavailable
  state     kubectl ate get actor fails: Error: failed to connect to ate-api-server: no ready api pods in ate-system
  fix       kubectl -n ate-system scale statefulset postgres --replicas=1 (ready after 2.1 s)
  recover   running actor answers after 0.9 s
  recover   suspended actor answers after 0.4 s
  state     d6 ACTOR_STATE_RUNNING, d6s ACTOR_STATE_RUNNING
total 70 s
```

池满载时，请求在 5 秒驻留预算耗尽后返回 503，挂起另一个 actor 即可腾出空位。Postgres 停机时，运行中 actor 和挂起 actor 都在 5 秒后返回 503；CLI 同样失败，因为它找不到处于 Ready 状态的 `ate-api-server` Pod 来建立 port-forward。

## 本次演练对前文的补充 {#s-a-failure-drill-what-our-run-adds-to-the-earlier-sections}

这场演练跑在另一台虚拟机、另一套全新安装上，与第 3 部分和第 8 部分的实验环境不同。六种场景里有五种的症状文本和状态完全吻合，唯独 Postgres 场景不一致，因此你必须同时记住两套症状。

| | 本节演练 | [当依赖组件不可用时](#s-when-a-dependency-is-down)中的依赖中断测试 |
|---|---|---|
| 测试机器 | 第二台 x86 服务器虚拟机（16 vCPU、31 GB） | 第二台 x86 服务器虚拟机（16 vCPU、23 GB） |
| Postgres 停机时长 | 约 30 s | 61 s |
| 运行中的 actor | 5.06 s 后返回 503，`actor demo-drill/d6 unavailable` | 一直无响应直到 9 s 客户端超时，随后返回 500 `error resuming actor`，无 503 |
| 挂起中的 actor | 5.05 s 后返回 503，`actor demo-drill/d6s unavailable` | 5 s 后返回同样带 `unavailable` 的 503，或返回 500 `error resuming actor` |
| 首次成功恢复 | Postgres 就绪后 0.4 s | Postgres 就绪后 27 s |

也就是说，对运行中的 actor 而言，Postgres 中断可能表现为两种模式中的任意一种：要么先卡住超时再报 500，要么 5 s 后报带 `unavailable` 的 503（与 `ate-api-server` 宕机时的文本完全相同）。见到其中任何一种，都请同时排查数据库和 `ate-api-server` Pod。

两次运行在机器、安装以及停机时长上均有差异。我们不做秒级直接对比，也尚未定位具体是哪个条件改变了症状，规划时请按更长的恢复时间做准备。

## 演练的局限 {#s-a-failure-drill-limits-of-the-drill}

- 必须在 kind 集群上运行，因为场景 2 会直接删除节点容器内的目录。
- 不包含节点重启，也不停掉 `ate-api-server` 或 Kubernetes API server；这些实验在第 8 部分。
- 只使用一个小型 actor，内存更大的 actor 每次恢复耗时更长。
- 停掉 Postgres 用的是缩容到 0，网络故障或磁盘变慢在客户端看来可能有所不同。

## 投入生产需要改动什么 {#s-a-failure-drill-what-to-change-for-production}

绝不要在有真实用户的集群上跑演练。请在每次 Substrate 升级后到预发布集群运行一次，并留存日志：只要日志里出现症状文本变化或新状态，就说明你的告警规则和值班手册需要同步更新。

把你自己的 actor 加进演练：把模板里的镜像换成你的镜像，检查应用回退到旧快照之后的表现是否符合预期。

```takeaways
- 在遭遇第一次线上事故之前先在测试集群跑一遍演练，并保留日志。
- 按错误文本对症下药：崩溃的 actor 执行回退，池满载时挂起另一个 actor。
- 当 actor 显示运行中且 Postgres 正常、却返回 upstream connect error 时，先挂起再回退。
- 每次升级后重新跑一遍演练，并比对症状文本是否发生变化。
```

Sources: capture/lab/N-demos/failure-drill/drill-run.log, capture/lab/summary/demos-x86.json, capture/lab/E-dependency-loss/20-analysis.txt, capture/lab/summary/dependency-loss-x86.json, capture/demos/failure-drill/drill.sh, capture/demos/failure-drill/drill_actor.py, capture/lab/N-demos/install/steps.tsv
