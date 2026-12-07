# 一个请求，从客户端到达 actor 再返回

> 发往已挂起 actor 的请求在 worker 恢复它之前会经过代理、`atenet-router`、`ate-api-server` 和 Postgres，而发往运行中 actor 的请求仍然会询问这四个环节。

你发送了 `curl -X POST http://localhost:8000/`，然后收到了一个计数值。背后有六个程序处理了这个请求，其中有一个还在 actor 运行之前写了一次数据库。以后请求失败时，报错文本里会点出其中一个程序的名字，因此你需要先弄清它们的先后顺序。

读完本节后，你能说出单个请求经过的每一跳，并指出运行中的 actor 会跳过哪几跳。你还能说清集群中的哪些组件必须在线才能让请求通过。

## 录制记录 {#s-one-request-from-client-to-actor-the-recording}

我们在 atespace `ate-demo-counter` 中创建了 `my-counter-1`，并启动了 `kubectl ate proxy`。接着我们依次发送了五个请求。下面是录制记录的开头部分。各列依次为时间戳、事件、HTTP 状态码、客户端耗时秒数和响应体。

```listing
title: 发往新建 actor 的五个请求
source: capture/lab/B-lifecycle/10-trace.tsv
lang: text
note: 跟踪记录的前八行。我们在第一个请求之前和第五个请求之后分别读取了 actor 状态。
---
ts	event	detail
2026-11-12T10:14:21.286Z	state	ACTOR_STATE_SUSPENDED	-
2026-11-12T10:14:21.837Z	call-1	200	0.358379	preserved memory count: 1 | preserved file counter: 1 | preserved rootfs counter: 1
2026-11-12T10:14:21.944Z	call-2	200	0.090770	preserved memory count: 2 | preserved file counter: 2 | preserved rootfs counter: 2
2026-11-12T10:14:22.030Z	call-3	200	0.066903	preserved memory count: 3 | preserved file counter: 3 | preserved rootfs counter: 3
2026-11-12T10:14:22.109Z	call-4	200	0.061842	preserved memory count: 4 | preserved file counter: 4 | preserved rootfs counter: 4
2026-11-12T10:14:22.196Z	call-5	200	0.068053	preserved memory count: 5 | preserved file counter: 5 | preserved rootfs counter: 5
2026-11-12T10:14:22.203Z	state	ACTOR_STATE_RUNNING	-
```

**我们实测**这些请求运行在一台 24 vCPU、47 GB 的 x86 服务器虚拟机上，通过 `kubectl ate proxy` 发起，共运行一次。第一个请求耗时 0.358 s。接下来的四个分别耗时 0.091 s、0.067 s、0.062 s 和 0.068 s。

第一个请求前 actor 的状态是 `ACTOR_STATE_SUSPENDED`，第五个请求后变为 `ACTOR_STATE_RUNNING`。没有任何命令主动恢复它。是第一个请求触发了恢复。

## 逐跳解析 {#s-one-request-from-client-to-actor-hop-by-hop}

[图 1.2](#fig-1-2) 画出了第一个请求的完整路径。下面列表中的编号与图中的行一一对应。

```figure
id: fig-1-2
kind: sequence
title: 发往 my-counter-1 的第一个请求
claim: 发往已挂起 actor 的第一个请求会使 router 调用 ResumeActor，由 ate-api-server 先恢复 actor 再让请求到达它.
caption: 从上到下逐行阅读。每条生命线上方的图形代表对应参与方，并附带其所属项目的徽标。第 2 行是唯一经过 kube-apiserver 的一步。第 5 行和第 6 行采用琥珀色编号，因为发往运行中 actor 的请求会跳过它们。第 6 行下方的注释取自同一 actor 后续一次恢复时的耗时。 From capture/lab/B-lifecycle/10-trace.tsv, capture/lab/B-lifecycle/12-actor-running.json, and capture/lab/B-lifecycle/27-lifecycle.log.
```

1. `curl` 将请求发送到 `127.0.0.1:8000`，即 `kubectl ate proxy` 监听的地址。
2. 代理通过 Kubernetes API server 打开一条到 `atenet-router` 的端口转发。在这条端口转发之内，它携带客户端证书向 router 的 8444 端口建立 mTLS CONNECT 隧道 {{code}}。
3. router 读取目标 actor，并调用 `ate-api-server` 上的 `ResumeActor`。它对每个请求都会这样做，因为 router 本身不缓存 actor 的运行位置 {{code}}。同时到达同一个 actor 的多个请求会合并为同一次调用。
4. `ate-api-server` 从 Postgres 读取该 actor 的行记录。此时状态为 `ACTOR_STATE_SUSPENDED`。
5. `ate-api-server` 获取该 actor 的租约，挑选一个有余量的 worker，并在同一个事务中把分配结果写入 Postgres {{code}}。
6. `ate-api-server` 通知该节点上的 `atelet` 恢复快照。worker 据此启动沙箱，actor 状态变为 `ACTOR_STATE_RUNNING`。
7. `ate-api-server` 将 actor 信息返回给 router，其中包含 worker pod 的 IP 地址和 worker 身份。
8. router 打开一条通往 worker pod 8443 端口的隧道并校验该身份。worker 将请求转发至 actor 的 80 端口 {{code}}。
9. 响应沿原路返回。

新建的 actor 从未运行过，因此第 6 步用到的并不是它自己的快照，而是所属模板的黄金快照，[第 3.1 节](#s-actortemplate-and-the-golden-snapshot)对此有详细讲解。第 7 步之后，actor 对象会携带这份分配信息：

```listing
title: 第一个请求之后的 actor 对象
source: capture/lab/B-lifecycle/12-actor-running.json
lang: json
note: 节选自 actor 对象。元数据、快照列表和沙箱版本属性已略去。
---
    "state": "ACTOR_STATE_RUNNING",
    "workerAssignment": {
      "nodeName": "kind-control-plane",
…
      "workerEpoch": "1",
      "workerNamespace": "ate-demo-counter",
      "workerPod": "counter-7cc7dcd596-ffxwt",
      "workerPodIps": [
        "10.244.0.23"
      ],
…
      "workerPool": "counter",
      "workerSpiffeId": "spiffe://cluster.local/ns/ate-demo-counter/sa/ateworker"
```

## 0.36 s 花在了哪里 {#s-one-request-from-client-to-actor-where-the-0-36-s-goes}

第一个请求付出了恢复的代价，后面的四个没有。在这台虚拟机上，对于几乎不占内存的 actor，两者相差约 0.29 s。

每次恢复开始和结束时，worker 都会各写一行日志。我们没有保存第一个请求时的那份日志，但保存了同一 actor 之后一次恢复的日志：

```listing
title: 生命周期日志中的一次恢复
source: capture/lab/B-lifecycle/27-lifecycle.log
lang: text
note: 每行中的 span 和 trace 字段已略去。
---
{"time":"2026-11-12T10:30:17.846333794Z","message":"Actor restoring",…
{"time":"2026-11-12T10:30:18.098955499Z","message":"Actor restored",…
```

**我们实测**在同一台虚拟机上记录了那次恢复，共一次。这两行日志相隔 0.253 s，而触发此次恢复的请求在客户端测得 0.382 s。因此，首次请求耗时的大约三分之二都花在恢复本身。

这一占比会随着 actor 的体量而上升。恢复过程需要读取 actor 持有的内存，[第 3.3 节](#s-suspendactor-and-resumeactor)显示持有 1000 MiB 的 actor 需要 2.16 s。

## 发往运行中 actor 的请求 {#s-one-request-from-client-to-actor-a-request-to-a-running-actor}

发往运行中 actor 的请求依然要走第 1 到第 4 步。`ate-api-server` 读取记录，发现状态已是 `ACTOR_STATE_RUNNING`，于是立刻返回 {{code}}。第 5 步和第 6 步不会发生。因此，即便无需恢复，每次请求仍要付出一次 `ate-api-server` 调用和一次 Postgres 读取。针对同一个 actor 并发到达的请求会共享这次调用。

我们录制中那 0.06 s 里的大头来自代理，而非 Substrate 本身。

**我们实测**在第二台 16 vCPU、23 GB 的 x86 虚拟机上，于一次测试前的 30 s 内测量了两条路径。由 pod 直接向 router 发请求的中位耗时为 0.027 s（30 个请求）。通过 `kubectl ate proxy` 访问同一个 actor 的中位耗时为 0.067 s（28 个请求）。

规划延迟时请以 pod 直连的数值为准。代理只是供你本机使用的工具，[第 2.3 节](#s-your-first-actor-and-the-proxy)会说明为什么不能用它承载真实流量。

## 哪些组件必须在线 {#s-one-request-from-client-to-actor-what-must-be-up}

从这条路径可以直接推导出三个结论。

- **Postgres 和 `ate-api-server` 位于每条请求路径上。** 即使运行中的 actor 无需恢复，只要两者中有任何一个宕机，请求就会失败。在我们的第二台虚拟机上，发往运行中 actor 的请求在每次中断发生后几秒内就开始报错。[第 8.2 节](#s-when-a-dependency-is-down)给出了完整时间线。
- **Kubernetes API server 不在任何请求路径上。** 图中只有第 2 行经过它，而那一行属于代理。在同一次测试中，kube-apiserver 中断了 86 s。在此期间，来自 pod 的 103 个请求全部成功：86 个发往运行中的 actor，17 个触发了恢复。
- **只有当快照不在节点本地时，对象存储才会出现在路径上。** [第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)说明了这种情况何时发生。

默认安装只运行一个 `atenet-router` pod 和一个 Postgres pod。发往每个 actor 的每个请求都要经过它们。[第 8.1 节](#s-postgres-and-the-object-store)讲解该如何处理 Postgres。

## actor 一直保持在线 {#s-one-request-from-client-to-actor-the-actor-stays-up}

第五个请求之后，我们连续 900 s 没有发送任何请求。[图 1.2b](#fig-1-2b) 展示了录制中的全部六个请求，以及最后两个请求之间的每一次状态采样。

```figure
id: fig-1-2b
kind: chart
title: 发往 my-counter-1 的六个请求，以及空闲 900 秒期间的状态
claim: 只有第一个请求付出了恢复代价，空闲 900 秒后的请求依然和其他请求一样快，因为 actor 从未停止.
caption: 每根柱子代表客户端测得的单次请求耗时。琥珀色柱子包含了从黄金快照恢复的时间，虚线代表第 2 到第 5 个请求的中位数。下半部分的每个圆点对应 900 秒无请求期间的一次状态采样。 From capture/lab/B-lifecycle/10-trace.tsv.
```

第六个请求耗时 0.080 s，返回计数值 6。如果发生过恢复，耗时本该在 0.36 s 左右。这个 actor 从未被挂起，整整 15 分钟都占着它的 worker。[第 1.1 节](#s-what-substrate-does-and-what-it-leaves-to-you)把这件事列为 Substrate 留给你的首要工作。

```takeaways
- 把 router 返回的错误当作 ate-api-server 的答复来读，因为 router 每次请求都要询问它。
- 基于调用 router 的 pod 来规划延迟，不要基于 kubectl ate proxy。
- 优先保证 Postgres 和 ate-api-server 的健康，因为每个请求都离不开它们。
- 预留发往已挂起 actor 的首次请求包含一次恢复的耗时。
- actor 完成工作后由你自己将其挂起。
```

Sources: capture/lab/B-lifecycle/10-trace.tsv, capture/lab/B-lifecycle/12-actor-running.json, capture/lab/B-lifecycle/27-lifecycle.log, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/B-lifecycle/01-proxy.log, capture/lab/summary/dependency-loss-x86.json, capture/lab/E-dependency-loss/20-analysis.txt, capture/lab/E-dependency-loss/12-probe-proxy.tsv, capture/lab/E-dependency-loss/12-probe-incluster.tsv, capture/lab/summary/resume-x86.json; cmd/atenet/internal/router/ingress, cmd/ateapi workflow_resume.go, internal/ateclient/router.go, cmd/kubectl-ate/internal/cmd/proxy.go, and docs/concepts/architecture.md at v1.0.0.
