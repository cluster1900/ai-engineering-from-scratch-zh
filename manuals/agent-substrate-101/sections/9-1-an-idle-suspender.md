# 空闲挂起器

> 一个记录每个 actor 最近一次请求并在静默 30 秒后调用 SuspendActor 的小型代理，在只能容纳两个 actor 的空间里跑起了三个 actor。

你安装 Substrate，是因为你的大多数智能体大部分时间都在等待。可观察 worker 池时你会发现，每一个曾经收到过请求的 actor 都还在运行。没有任何组件把它们挂起，因为 Substrate v1.0.0 本身不做这件事。缺失的那块拼图需要你自己来写，而且它非常小巧。

读完本节后，你能运行一个挂起空闲 actor 的程序。你还能说出它依赖什么信号、对每个客户端带来多少代价，以及这套设计的边界在哪里。

## 用什么信号判断 actor 已空闲 {#s-an-idle-suspender-which-signal-says-that-an-actor-is-idle}

**空闲挂起器（Idle suspender）：** 运行在 Substrate 之外的程序，负责判断某个 actor 何时已空闲足够长时间，并为其调用 `SuspendActor`。

难点在于找到合适的信号。我们在服务端找了一圈，没有找到现成可用的。

| 候选信号 | 来源位置 | 为什么不适用 |
|---|---|---|
| 路由器的请求指标 | `atenet.router.route.duration` | 指标标签不允许包含 actor 名称，因此无法分辨是哪个 actor 空闲 {{docs}} |
| 每个 actor 的用量事件 | `ate.actor.usage_sampled` | 每分钟上报一次 CPU 时间和内存，衡量的是计算负载而非请求到达 {{docs}} |
| actor 记录 | `kubectl ate get actor` | 只包含状态和更新时间，不记录最近一次请求的时间 |

因此挂起器必须亲自看到每一条请求。它站在流量路径上，把每个 actor 最近一次请求的时间记在自己的内存里。

```figure
id: fig-9-1
kind: flow
title: 请求路径上的空闲挂起器
claim: 挂起器转发每条请求、为每个 actor 记录最近一次请求的时间，并在 actor 静默后调用 SuspendActor.
caption: 请求路径从左到右阅读，挂起路径从上到下阅读。中间的表是挂起器唯一保存的状态。 From capture/demos/idle-suspender/suspender.py.
```

## 程序实现 {#s-an-idle-suspender-the-program}

这个示例是一个仅 125 行、零外部依赖的 Python 文件。它为你在命令行里指定的每个 actor 各启动一个 `kubectl ate proxy actor` 进程，在单个端口监听，并将 `/<actor>/<path>` 转发给对应 actor 的代理。

```bash
python3 suspender.py --atespace demo-idle --idle 30 --listen 8080 busy bursty rare
curl http://127.0.0.1:8080/busy/
```

后台一个循环每秒做一次判定：只要某个 actor 处于运行中、当前没有在途请求，且距离上一次请求结束已超过 `--idle` 秒，就到期挂起。

```python
due = [name for name, actor in actors.items()
       if actor["running"] and actor["open"] == 0 and now - actor["last"] >= args.idle]
for name in due:
    done, seconds = cli("suspend", "actor", name)
```

如果挂起进行期间恰逢新请求到达，代理会先拦住请求等到挂起结束再转发。挂起器本身从不调用恢复：下一条请求照常发往路由器，由路由器负责唤醒 actor。完整源码位于[空闲挂起器目录](manuals/agent-substrate-101/capture/demos/idle-suspender)。

## 十分钟实测：两个空位跑三个 actor {#s-an-idle-suspender-ten-minutes-with-three-actors-and-room-for-two}

录制环境中的 worker 池只有一个 2 CPU 的 worker，每个 actor 申请 1 CPU，因此同一时刻最多跑两个 actor。我们创建了三个 actor，并分别施加不同的流量模式。

- `busy` 每 5 秒收到一条请求。
- `bursty` 在 5 秒内连续收到 5 条请求，随后静默 145 秒。
- `rare` 在第 60 秒和第 400 秒各收到一条请求。

```listing
title: 挂起器日志的前两分钟
source: capture/lab/N-demos/idle-suspender/suspender.tsv
lang: text
note: 包含启动、首次挂起、发往第三个 actor 的首条请求及其挂起。穿插其间的热请求行已删节。
---
2026-11-12T12:50:05	watch	busy	port=18080	running=False
2026-11-12T12:50:05	watch	bursty	port=18081	running=False
2026-11-12T12:50:06	watch	rare	port=18082	running=False
2026-11-12T12:50:09	listen	http://127.0.0.1:8080/<actor>/<path>	idle=30s
2026-11-12T12:50:13	request	bursty	200	0.443	resumed
2026-11-12T12:50:13	request	busy	200	0.487	resumed
2026-11-12T12:50:14	request	bursty	200	0.063	warm
…
2026-11-12T12:50:44	request	busy	200	0.069	warm
2026-11-12T12:50:49	suspend	bursty	idle=31s	0.386	ok
2026-11-12T12:50:49	request	busy	200	0.063	warm
…
2026-11-12T12:51:09	request	busy	200	0.065	warm
2026-11-12T12:51:13	request	rare	200	0.242	resumed
2026-11-12T12:51:15	request	busy	200	0.062	warm
…
2026-11-12T12:51:40	request	busy	200	0.058	warm
2026-11-12T12:51:44	suspend	rare	idle=31s	0.349	ok
2026-11-12T12:51:45	request	busy	200	0.065	warm
```

留意每条请求行的第五列：`resumed` 标记的是撞见 actor 处于挂起状态的请求。12:50:49 时，挂起器在 `bursty` 静默 31 秒后将其挂起，腾出了两个空位中的一个。12:51:13 时，发往 `rare` 的首条请求到达，路由器在 0.24 秒内把它恢复进了空出的位置。

```figure
id: fig-9-1b
kind: timeline
title: 三个 actor 在十分钟内共享两个空位
claim: 全部 140 条请求均返回 200，且在 58 次采样中有 38 次 worker 只承载了 1 个而非全部 3 个有流量的 actor.
caption: 每一行代表一个 actor。绿色色带表示 actor 运行时段，圆点代表单条请求，琥珀色标记表示由挂起器触发的挂起。顶行显示 worker 已预留的 CPU。 From capture/lab/summary/demos-x86.json.
```

**我们测得**了第二台 x86 服务器虚拟机（16 vCPU、31 GB）上的这次运行，挂起器与集群跑在同一台虚拟机上。10 分钟内三个 actor 共收到 140 条请求，140 条全部返回 200。

| 指标 | 实测值 |
|---|---|
| 撞见 actor 处于挂起状态的请求 | 140 条中占 7 条 |
| 上述请求（除前两条外）的耗时 | 0.24 到 0.26 s |
| 发往运行中 actor 的请求中位耗时 | 0.06 s |
| 挂起器触发的挂起次数 | 7 次，每次 CLI 耗时 0.33 到 0.39 s；其中 6 次发生在 10 分钟内，第 7 次发生在启动后 10 分 34 s |
| worker 已预留 CPU（58 次采样均值） | 2,000 millicores 中占用 1,345 |

头两条触发恢复的请求耗了 0.44 s 和 0.49 s，因为两个 actor 在同一秒内同时启动。对于这个小型 actor，撞见挂起状态的客户端只比热请求多花约 0.2 秒。这项开销如何随内存体积增长，详见[SuspendActor 与 ResumeActor](#s-suspendactor-and-resumeactor)。

## 没有挂起器时的相同流量 {#s-an-idle-suspender-the-same-traffic-without-the-suspender}

我们在 `--dry-run` 模式下重新跑了一遍前两分钟：挂起器照常转发请求并记录决策，但不真正执行挂起。

```listing
title: 没有挂起器时发往第三个 actor 的请求
source: capture/lab/N-demos/idle-suspender/requests-without-suspender.tsv
lang: text
note: 表头与名为 rare 的 actor 的那一行。
---
ts	actor	http	seconds	body
…
2026-11-12T13:05:30.579Z	rare	503	5.054876	actor demo-idle/rare unavailable: no worker has room for the actor
```

第 60 秒时，两个空位仍被 `busy` 和 `bursty` 占着，尽管 `bursty` 已经静默了 55 秒。发往 `rare` 的请求耗完 5 秒驻留预算后返回 503。这段等待机制见[请求驻留](#s-request-parking)。

## 这套设计的局限 {#s-an-idle-suspender-limits-of-the-design}

- **只能看见经过自己的流量。** 绕过代理直连路由器的请求不会重置计时器。必须让所有流量都经由挂起器，否则它会把正在被使用的 actor 误挂起。
- **空闲指没有请求，而非没有计算。** 如果 actor 在返回响应后仍在后台计算，挂起器会误判它空闲。用量事件可以补足这类场景，但有一分钟延迟。
- **状态存在单进程内存中。** 进程重启会丢失最近一次请求时间。本示例在重启后会重新读取每个 actor 的状态并重新计时。
- **挂起中途可能来新请求。** 本示例会先扣住新请求直到挂起调用结束，然后再转发。你自己实现的挂起器也需要按 actor 维护同样的规则；绕过它直达路由器的请求依然会收到 503。
- **示例直接调用 CLI。** 每次挂起都会拉起一个子进程，并共用 CLI 的共享身份。

## 投入生产需要改动什么 {#s-an-idle-suspender-what-to-change-for-production}

将挂起器部署到集群内部、紧挨着路由器运行。给它签发带有入站白名单身份的客户端证书，并让它用独立身份直接调用 `ate-api-server`。这样每次请求就不再经过 Kubernetes API server。

根据你自身 actor 的恢复耗时来选定空闲阈值。如果恢复只要 0.25 秒，设 30 秒空闲就很安全；如果恢复要 5 秒，空闲阈值太短会让大批用户干等，太长又会让 worker 长期满载。

像示例一样采用默认的异步挂起模式即可。随后请阅读[快照保真度与快照存放位置](#s-snapshot-fidelity-and-where-a-snapshot-lives)，了解异步挂起后前 5 分钟内发生节点丢失会带来什么代价。

```takeaways
- 在请求路径上部署一个组件，记录每个 actor 最近一次请求的时间。
- 仅在 actor 没有任何在途请求且静默时长达到空闲阈值时才将其挂起。
- 让发往 actor 的全部流量都经过该组件，否则它会把正在使用的 actor 挂起。
- 根据你自身 actor 的实测恢复耗时来设定空闲时长。
```

Sources: capture/lab/N-demos/idle-suspender/suspender.tsv, capture/lab/N-demos/idle-suspender/requests-with-suspender.tsv, capture/lab/N-demos/idle-suspender/requests-without-suspender.tsv, capture/lab/N-demos/idle-suspender/capacity-requests-with-suspender.tsv, capture/lab/summary/demos-x86.json, capture/demos/idle-suspender/suspender.py, capture/demos/idle-suspender/run.sh, docs/metrics/registry/metrics.yaml at v1.0.0, docs/guides/observability.md at v1.0.0
