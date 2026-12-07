# 请求驻留

> 当没有 worker 有余量时，路由器会将请求驻留最多 5 秒，在重试恢复仍失败后才返回 503。

二十位用户在同一秒内打开会话，而你的 worker 池只能容纳十六个 actor。其中四个请求找不到可用 worker。你需要知道，这四位用户看到的会是立即报错、一段延迟，还是延迟后再报错。答案是三者皆有可能，具体取决于路由器的处理方式。

读完本节后，你能预测 worker 池满载时客户端会看到什么现象。你也能区分两种容量相关的 503 报错文本，并为客户端选定合适的超时时间。

## worker 池满载时路由器会做什么 {#s-request-parking-what-the-router-does-when-a-pool-is-full}

发往 actor 的每个请求都要经过 `atenet-router`，路由器会为它调用 `ResumeActor`。如果 actor 处于挂起状态，`ate-api-server` 必须找到一个有余量的 worker。当所有 worker 都没有余量时，该调用会失败，返回 gRPC 错误码 `ResourceExhausted` 与报错文本 `no worker has room for the actor`。

**驻留请求：** 路由器在重试恢复目标 actor 期间保持连接打开的请求。

路由器不会立即返回这个失败，而是将请求驻留并再次尝试。接下来发生什么由五条规则决定 {{code}}：

- **重试。** 第一次重试在 100 ms 后触发。之后每次等待间隔是上一次的 1.1 倍，并带有一小段随机抖动。
- **预算。** 路由器在 5 秒后停止重试，该时长由 `--parked-request-budget` 设定。随后客户端会收到 503。
- **每个 actor 共用一份预算。** 发往同一个 actor 的请求共享一次恢复调用和同一个预算计时器。较晚到达的请求可能在不到 5 秒时就失败。
- **上限。** 同一时刻最多驻留 1,024 个请求，该上限由 `--parked-request-max` 设定。请求只有在首次恢复尝试失败并开始等待时，才会占用一个驻留名额。当名额用尽时，路由器在这次尝试后会直接拒绝请求并返回 503，响应体为 `actor "<atespace/name>" unavailable: router at capacity`。
- **不取消。** 如果预算耗尽时某次恢复已经启动，路由器不会取消它，而是继续等待结果，因此请求仍可能在超过 5 秒后获得响应。

设置 `--parked-request-max=0` 即可关闭请求驻留。关闭后，池满时会立即返回 503。

默认安装未设置这些参数，因此采用默认值。我们集群中路由器的启动参数印证了这一点。

```listing
title: 我们安装环境中的路由器启动参数
source: capture/lab/I-capacity/17-router-args.txt
lang: text
note: 介于 mode 与 drain delay 之间的参数已省略。其中不存在任何以 --parked-request 开头的参数。
---
atenet-router router --mode=ingress --namespace=ate-system … --drain-delay=13s --ingress-allowed-spiffe-ids=spiffe://cluster.local/ns/ate-system/sa/atenet-client --preview=
```

## 路由器会驻留什么，不会驻留什么 {#s-request-parking-what-the-router-parks-and-what-it-does-not}

请求驻留只适用于无需人工介入就有可能自行恢复的状况。其余所有错误，路由器都会立即返回 {{docs}}。

| 恢复调用的结果 | 路由器的处理方式 | 客户端看到的结果 |
|---|---|---|
| actor 正在运行 | 直接路由请求 | actor 的响应 |
| 没有 worker 有余量 | 驻留并重试 | 正常响应，或预算耗尽后返回 503 |
| `ate-api-server` 不可用 | 驻留并重试 | 正常响应，或预算耗尽后返回 503 |
| 同一个 actor 已有另一次恢复在进行中 | 重试 | 正常响应 |
| actor 处于 `ACTOR_STATE_CRASHED` | 立即返回错误 | 立即收到 503 |
| actor 不存在 | 立即返回错误 | 立即收到 404 |

第三行在 `ate-api-server` 滚动更新期间尤为关键。控制面的短暂重启对客户端而言只是一段延迟，而不是报错。[当依赖项宕机时](#s-when-a-dependency-is-down)展示了这层保护的边界。

第五行解释了为什么 5 秒后的 503 与 60 ms 后的 503 是两种截然不同的问题。带有 `no worker has room` 文本的慢速 503 说明 worker 池太小。只含 `unavailable` 的慢速 503 说明路由器没有收到 `ate-api-server` 的响应。带有 `AssignWorker prerequisite not met` 文本的快速 503 说明 actor 已崩溃，修复方式见 [CRASHED 与 RevertActor](#s-crashed-and-revertactor)。

## 同一个请求，三种结果 {#s-request-parking-one-request-three-outcomes}

Substrate 的驻留示例会创建一个包含两个 worker 的池，每个 worker 仅能容纳一个 actor，同时创建四个名为 `p1` 到 `p4` 的 actor。我们先向 `p1` 和 `p2` 各发了一个请求，占满两个 worker，然后连续两次向 `p3` 发送请求。

```figure
id: fig-4-4
kind: timeline
title: 池满时的请求耗时与 5 秒驻留预算对比
claim: 只要在 5 秒预算内有 worker 腾出空间，驻留请求就能获得响应，否则就会收到 503.
caption: 每条横条表示从请求发起到收到响应的时长，每个圆点代表一次请求。绿色表示 200，玫瑰色表示 503。紫色标记表示挂起 p1 腾出一个 worker 的时刻。虚线横条表示压测结果，标出了平均耗时与最慢成功请求。 From capture/lab/summary/parking-x86.json and capture/lab/I-capacity/01-unplanned-full-pool-503.tsv.
```

```listing
title: p3 先失败，随后在等待后获得响应
source: capture/lab/I-capacity/13-parking-trace.tsv
lang: text
note: 表头与前两行已省略。各列依次为时间、事件、HTTP 状态码、耗时秒数和响应体。最后一行记录的是请求发起时间，因此排在挂起事件之前。
---
2026-11-12T11:32:40.522Z	p3-no-free-worker	503	5.059628	actor ate-demo-parking/p3 unavailable: no worker has room for the actor
2026-11-12T11:32:45.600Z	p3-request-start	parked while pool is full
2026-11-12T11:32:47.970Z	suspend-p1-done	freed a worker 2 s after p3 request started
2026-11-12T11:32:45.603Z	p3-served-after-park	200	2.647469	preserved memory count: 1 | preserved file counter: -1 | preserved rootfs counter: 1
```

发往 `p3` 的第一个请求在整个预算期内都没等到空闲 worker。第二个请求最初也是如此。等待进行到第 2 秒时，我们挂起了 `p1`，腾出了一个 worker。路由器在下一次重试时发现了这个 worker，`p3` 随即在上面恢复，客户端拿到了响应。

**我们测得**在 x86 服务器虚拟机（24 vCPU、47 GB 内存、嵌套 KVM、Envoy 数据面）上，池满时的等待表现如下。九个找不到可用 worker 的请求都在 5.05 到 5.06 秒后返回了 503。那个被我们主动腾出 worker 的请求在 2.65 秒后返回了 200。挂起 `p1` 的操作在等待开始后的第 2.37 秒完成。之后路由器大约花了 0.3 秒完成重试、恢复 actor 并转发请求。最后这个数字来自单次运行。

慢速 503 的响应体始终遵循相同的文本格式，其中包含目标 actor 的 atespace 与名称：

```listing
title: 池满时的 503 响应
source: capture/lab/I-capacity/01-unplanned-full-pool-503.tsv
lang: text
note: 取自第一条失败记录的响应体单元格。
---
actor lab-c/b0-5 unavailable: no worker has room for the actor
```

## 两个 worker 上运行四个 actor 的三十秒压测 {#s-request-parking-thirty-seconds-with-four-actors-on-two-workers}

该示例自带一个压测脚本。它会持续 30 秒向全部四个 actor 发送请求，并在每个 actor 返回响应后将其挂起。两个 worker 服务四个 actor，因此有一半请求必须等待某个 actor 挂起。

```listing
title: 压测脚本的运行结果
source: capture/lab/I-capacity/16-load-30s.log
lang: text
note: 结果汇总之前的内容已省略。
---
==> results
    total requests : 92
    200 OK         : 90
    503 unavailable: 2
    other          : 0
    200 latency    : avg 0.847s, slowest 4.269406s  <- parked requests sit here
```

**我们测得**在同一台 x86 服务器虚拟机上，这轮持续 30 秒、共 92 次请求的压测结果如下。路由器成功响应了 90 个请求，对其余 2 个返回了 503。成功请求的平均耗时为 0.85 秒，最慢的一次耗时 4.27 秒。在同一个池中，直接命中空闲 worker 的请求大约只需 0.35 秒。

把这组数字放在一起看。请求驻留把一个容量只有需求一半的池，变成了响应率 98% 的服务。它换取响应率的代价是延迟。平均请求耗时超过空闲 worker 情况的两倍，最慢请求则是其十二倍。即便在这个专门用来展示请求驻留最佳效果的示例中，仍有 2 个请求以失败告终。

## 突发并发恢复 {#s-request-parking-a-burst-of-resumes}

示例脚本是逐个发送请求的。真实的突发流量会在同一瞬间涌入，因此我们专门测试了这种场景。测试池包含两个 worker，总共可容纳 16 个单核 actor。我们将 n 个各占 50 MiB 内存的 actor 挂起，然后在同一瞬间向它们各发一个请求，每个并发级别 n 重复五轮。

```figure
id: fig-4-4b
kind: chart
title: 同时恢复数量与单次恢复耗时的关系
claim: 同一瞬间发起十六次恢复时，单次中位耗时为 0.37 秒，而单独恢复一次为 0.23 秒.
caption: 每个圆点代表一次发往挂起 actor 的请求，折线连接各并发级别的中位数。横轴每格翻倍。灰色数字表示返回 200 的请求数。虚线标出 0.5 秒参考线。测试环境为 x86 服务器虚拟机。 From capture/lab/summary/validation-parallel-x86.json.
```

| 同一瞬间并发恢复数 | 请求总数 | 返回 200 数 | 中位耗时 | 最慢耗时 |
|---|---|---|---|---|
| 1 | 5 | 5 | 0.23 s | 0.24 s |
| 2 | 10 | 10 | 0.23 s | 0.24 s |
| 4 | 20 | 20 | 0.26 s | 0.31 s |
| 8 | 40 | 40 | 0.29 s | 0.33 s |
| 16 | 80 | 80 | 0.37 s | 0.45 s |

**我们测得**在 x86 服务器虚拟机（24 vCPU、47 GB 内存、嵌套 KVM）上，使用 gVisor 与 Envoy 数据面完成了这 155 次请求。每次请求都经过独立的 `kubectl ate proxy`，耗时在客户端一侧测得。全部 155 次请求均返回 200。同一时刻恢复 16 个 actor 时，单次请求耗时比单独恢复 1 个高出 64%。整个突发测试期间，`ate-api-server` 没有输出任何错误日志。

可见，控制面在 16 并发恢复时并没有发生排队。只要突发流量在池容量之内，代价不过是零点几秒，没有请求需要等待驻留预算。

如果突发流量超出池容量，worker 池就会将其一分为二，不存在中间状态。我们在池中只有 14 个空闲名额时，同一瞬间向 32 个挂起 actor 发送了 32 个请求。

**我们测得**在同一台虚拟机上进行了一次这样的突发测试。14 个请求返回了 200，中位耗时 0.37 秒。另外 18 个请求在 5.11 到 5.15 秒后返回了 503，响应体为 `no worker has room for the actor`。在第二轮 32 并发突发测试中，我们在等待进行到第 1.5 秒时挂起了 16 个 actor。结果 32 个请求中有 21 个返回 200，最慢的一次耗时 2.69 秒，其余 11 个返回 503。

这个容量为 16 的池当时只有 14 个空闲名额，原因见 [第 3.5 节](#s-crashed-and-revertactor)。有两个进程已退出的 actor 仍停留在 `ACTOR_STATE_RUNNING` 状态，各自占着 1 个 CPU。

## 耗时超过 10 秒的恢复 {#s-request-parking-a-resume-that-takes-more-than-10-seconds}

驻留预算并不是唯一的计时器。Envoy 等待路由器决定请求去向的时间也有固定上限。**代码**将该超时设为驻留预算再加 5 秒 {{code}}。采用默认预算时，这一上限就是 10 秒。耗时超过 10 秒的恢复会收到 Envoy 返回的 504，但恢复过程本身不会被取消。

**我们测得**在第二台 x86 服务器虚拟机（16 vCPU、23 GB 内存）上，在 [第 8.1 节](#s-postgres-and-the-object-store) 的存储桶测试中观察到了这一现象。在 61 个周期中有 32 个需要从远程或较慢的对象存储桶读取大快照。在这 32 次中，第一次请求都在 10.05 s 后返回空响应体的 504。客户端每秒重试一次该请求，没有执行其他命令，最终这 32 次全部返回了计数正确的 200。在最慢的一个周期里，首个 200 在 213 s、第 19 次请求后才返回。

这个 10 秒上限只约束路由器的路由决策，而不是整个请求的总耗时。在较早的一次测试中，有三个请求在 10.09 到 10.87 s 后直接返回了 200。

10 s 处的 504 还有第二种成因，可以通过 actor 的状态将两者区分开。慢速恢复期间，actor 的状态为 `ACTOR_STATE_RESUMING`。而在一次数据库故障之后，一个状态显示为 `ACTOR_STATE_RUNNING` 的 actor 在每次请求上都返回了同样的 504。该案例详见 [第 8.2 节](#s-when-a-dependency-is-down)。

## 我们的立场 {#s-request-parking-our-position}

请求驻留只能掩盖短暂的容量缺口，并不能增加实际容量。如果一个池整天都在驻留请求，说明它本身就太小，用户正为每个请求多付几秒的等待时间。

你的客户端与告警应当遵循以下四点：

- **客户端超时。** 对于可能处于挂起状态的 actor，至少留出 10 秒超时。驻留预算本身是 5 秒，较晚开始的恢复仍会继续完成，而 Envoy 数据面会在预算结束再过 5 秒后中止等待 {{docs}}。
- **同样要重试 504。** 发往挂起 actor 的请求在 10 秒处收到 504，意味着恢复仍在后台进行。暂停片刻后再重发请求，不要执行 `revert`。如 [第 8.2 节](#s-when-a-dependency-is-down) 所示，对处于 `ACTOR_STATE_RESUMING` 的 actor 执行 `revert` 会被拒绝。
- **合理重试 503。** 收到带 `no worker has room` 文本的 503 后应间隔一段时间再重试。切勿紧密循环重试，因为每次重试都会占用一个驻留名额。
- **配置告警。** 路由器会在指标 `atenet.router.parking.active` 中统计当前驻留的请求数，并在 `atenet.router.parking.rejected` 中统计因超限而被拒绝的请求数 {{docs}}。只要第一个指标持续大于零，就应触发告警。

本节上述内容均针对 Envoy 数据面，即由 Substrate 自身的路由器进程处理每个请求。我们在 agentgateway 数据面上没有遇到过因池满触发的 503。kagent 测试使用的是 agentgateway，期间确实占满了唯一的 worker：16 个 actor 同时运行，24 个并发回合中有 8 个先等待、随后完成。该测试详见 [规划 worker 池容量](#s-sizing-a-pool)。

我们没有测试过超过 1,024 个驻留请求的场景。针对满载池的突发测试最多做到 32 并发，且每次请求都使用独立的 `kubectl ate proxy`。后续最高 300 并发的突发测试是直接经由路由器入口发往空闲 worker，没有请求遇到池满导致的 503。相关数据见 [规划 worker 池容量](#s-sizing-a-pool)。

项目官网宣称每秒可完成 `500+/s` 次挂起与恢复激活。在我们的单节点测试中，并发最高到 300 时，每秒可完成 32 到 39 次恢复。在 300 并发下，600 次请求全部成功响应。详细数据同样见 [规划 worker 池容量](#s-sizing-a-pool)。

```takeaways
- 看到 5 秒后返回且包含 `no worker has room` 文本的 503，就按 worker 池容量不足处理。
- 处置快速 503 前先读响应文本：它会指明 actor 已崩溃还是路由器已达驻留上限。
- 对于可能被挂起的 actor，将客户端超时设为 10 秒或更长。
- 为 `atenet.router.parking.active` 配置告警，持续大于零时就扩容 worker。
- 遇到容量导致的 503 时先等待再重试，切勿紧密循环重试。
- 恢复请求在 10 秒处收到 504 时应再次发送，因为恢复过程仍在继续。
```

Sources: capture/lab/summary/bursts-one-node-x86.json, capture/lab/summary/scale-x86.json, capture/lab/I-capacity/13-parking-trace.tsv, capture/lab/I-capacity/16-load-30s.log, capture/lab/I-capacity/17-router-args.txt, capture/lab/I-capacity/01-unplanned-full-pool-503.tsv, capture/lab/I-capacity/12-pool-spec.yaml, capture/lab/I-capacity/14-workers-full.txt, capture/lab/I-capacity/15-actors-after.txt, capture/lab/summary/parking-x86.json, capture/lab/summary/validation-parallel-x86.json, capture/lab/V-validation/03-parallel-resume/20-parallel.tsv, capture/lab/V-validation/03-parallel-resume/24-summary.tsv, capture/lab/V-validation/03-parallel-resume/10-parallel-first-run-n16-n32.tsv, capture/lab/V-validation/03-parallel-resume/11-workers-before-32.txt, capture/lab/V-validation/03-parallel-resume/12-ateapi-error-lines-during-bursts.txt, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/summary/kagent-turns-x86.json; cmd/atenet/internal/router/ingress/parking.go, cmd/atenet/internal/router/ingress/resumer.go, cmd/atenet/internal/router/cmd.go at v1.0.0; docs/concepts/request-parking.md and site/layouts/_shortcodes/home.html at v1.0.0., capture/lab/summary/remote-store-x86.json, capture/lab/X-remote-store-pg/22-store-cycles.tsv, capture/lab/summary/object-store-x86.json
