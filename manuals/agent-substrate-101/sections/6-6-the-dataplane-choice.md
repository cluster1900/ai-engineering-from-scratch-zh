# 数据面的选择：Envoy 还是 agentgateway

> agentgateway 仅用 38 MB 内存和两个容器就完成了 Envoy 数据面的工作，但它将拦截 CA 私钥保存在与 actor 直接通信的进程里。

安装程序提供了一个标志 `--atenet-dataplane`，有两个可选值，却没有给出选型建议。如果你安装的是 kagent，选择已经替你做好了：它运行 agentgateway。无论选哪一种，你接下来运维的都是两款代理之一。当请求被拒绝或规则被删除时，它们的表现并不相同。

读完本节后，你能为集群选定数据面并给出依据。你也能说明在删除某条规则后，已经打开的连接会发生什么。

## 一个标志同时切换两个网关 {#s-the-dataplane-choice-one-flag-changes-both-gateways}

**数据面（Dataplane）：** 运行在 `atenet-router` 和 `atenet-egress` 两个 Pod 内部的代理软件。标志 `--atenet-dataplane` 接受默认值 `envoy` 或 `agentgateway`，一个取值同时作用于这两个 Pod。

Substrate API 不会随该标志变化。Actor、策略以及 `kubectl ate` 的用法保持不变。真正改变的是执行策略的代码。

在 Envoy 数据面上，由两段 Substrate 代码做出决策：Envoy 旁边的 Substrate 进程负责认证 actor、裁决每条 HTTP 请求并提供规则；Envoy 加载到自身进程内的 Substrate 模块按服务器名称裁决 TLS 连接。在 agentgateway 数据面上，则由 agentgateway v1.7.0 内部的策略代码完成决策 {{code}}。同一套策略的两种不同实现，正是本节全部差异的根源。

你可以在运行中的集群上就地切换。带着相同的其余标志与新的取值，重新执行 `deploy ate-system` 即可。

**我们测量了**一次从 Envoy 切换到 agentgateway 的过程，环境为第二台 x86 服务器虚拟机（16 vCPU，23 GB）。命令耗时 32 s，退出码为 0。切换期间，两个运行中的 actor 在各自 worker 上一直保持 `ACTOR_STATE_RUNNING`。我们在那 32 秒内没有发送请求，因此无法说明切换期间会有多少请求失败。

## 完整对比 {#s-the-dataplane-choice-the-full-comparison}

我们在同一个集群上对两种数据面采集了同样的清单，并运行了相同的探测脚本。

| | Envoy 数据面 | agentgateway 数据面 |
|---|---|---|
| `atenet-router` 中的容器 | `atenet-router`、`envoy` | `agentgateway` |
| `atenet-egress` 中的容器 | `envoy`、`ext-proc`、`sdsmint` | `agentgateway` |
| Router 监听端口 | 8443、8444 | 8443、8444 |
| Router Service 端口 | 443、8444 | 443、8444、80、8081、15020 |
| 未带客户端证书的调用方 | 连接被切断 | TLS 警报 `certificate required` |
| 身份不在允许列表中的调用方 | TLS 警报 `certificate unknown` | 连接重置（connection reset） |
| 身份在允许列表中的调用方 | 443 端口和经由 8444 端口均返回 `200` | 443 端口和经由 8444 端口均返回 `200` |
| 未知 actor 或缺少路由请求头 | `404`，响应体写明原因 | `404`，`ingress failed` |
| 无策略 actor 发起的 HTTP 请求 | 连接重置 | `403`，`actor egress policy denied` |
| 发往策略外主机的 HTTP 请求 | `403`，`egress denied` | `403`，`actor egress policy denied` |
| 签发的叶证书 | 有效期 20 分钟，空 subject | 有效期 1975 年至 4096 年，证书链包含 CA |
| 拦截 CA 私钥位置 | 仅在 `sdsmint` 中 | 在 `agentgateway` 容器中 |
| 容器 `securityContext` | 丢弃全部 capabilities | 未设置 |
| 出站日志级别 | 默认 | `RUST_LOG=debug` |
| 运行同一测试脚本后的出站日志行数 | 1,369 | 6,477 |
| router 与 egress 空闲内存合计 | 5 个容器共约 91 MB | 2 个容器共约 38 MB |
| 删除规则后的新请求 | 3 到 6 s 后开始拒绝 | 1 到 2 s 内开始拒绝 |

```figure
id: fig-6-6
kind: chart
title: 两种数据面按容器拆分的空闲内存
claim: Envoy 数据面把工作分散在五个容器与 91 MB 内存中，而 agentgateway 使用两个容器与 38 MB 内存并将 CA 密钥放在其中一个容器内.
caption: 每条横柱代表一种数据面，每个方框代表一个容器，每个括号代表一个 Pod。方框宽度对应启动后不久单次采样的容器空闲内存（MB）。粗边框标出持有 CA 密钥的容器。 From capture/lab/G-dataplane/envoy/13-crictl-stats-atenet.txt and capture/lab/G-dataplane/agentgateway/13-crictl-stats-atenet.txt.
```

**我们测量了**空闲内存，在第二台 x86 服务器虚拟机（16 vCPU，23 GB）上于启动后不久对每个容器采样一次。Envoy 数据面的五个容器分别占用 25.6、21.6、22.8、12.0 和 8.9 MB。agentgateway 的两个容器分别占用 19.9 和 17.8 MB。在高达 300 次并发恢复的突发流量中，router 的 Envoy 进程平均只消耗 0.12 到 0.19 核 CPU，并非速率瓶颈，详见[第 4.5 节](#s-sizing-a-pool)。我们没有对 agentgateway 加压，也未比较两种数据面在高负载下的表现。

有三行需要额外说明。

日志那一行既是体量问题，也是内容安全问题。在 debug 级别下，agentgateway 会打印每条请求的请求头。在我们的运行中，它屏蔽了 `authorization`，也从未打印注入的真实密钥，但它把 actor 自己发送的自定义请求头值以明文打印了出来。存放这类日志时，安全级别要与请求头本身等同。

`securityContext` 那一行反映的是安装程序的原始输出。我们没有尝试手动给 agentgateway 容器补充该配置。

最后一行看起来偏向 agentgateway，而下一小节会把它放进完整语境中来看。

## 已打开的连接会在规则删除后继续存活 {#s-the-dataplane-choice-an-open-connection-outlives-its-rule}

你从策略中删掉一个主机，是希望 actor 立刻停止与它通信。但网关只把新策略应用到新工作上。这是 v1.0.0 的已知行为 {{issue #3285}}，两种数据面都有这个问题。

背后有两个机制。第一，网关会缓存 actor 的策略（Envoy 默认缓存 10 秒），因此变更生效存在延迟 {{code}}。第二，已经做出的裁决不会被重新评估：`http` 或 `https` 裁决在整条请求期间有效，而 `tlsPassthrough` 裁决在整条连接期间有效 {{docs}}。

**我们测量了**第二台 x86 服务器虚拟机（16 vCPU，23 GB）上每种情况在两种数据面上的表现（各测一次），大约每 2 秒轮询一次。零点为更新操作返回的时刻。

| 规则被删除之后 | Envoy 数据面 | agentgateway 数据面 |
|---|---|---|
| 对该主机发起新的 DNS 查询 | 首次采样即返回 `NXDOMAIN`，不到 2 s | 3 s 内返回 `NXDOMAIN` |
| 向已知 IP 发起新的 HTTP 请求 | 1 s 和 3 s 时仍为 `200`，从 6 s 起返回 `403` | 首次采样即返回 `403`，不到 2 s |
| 新建透传连接 | 首次采样即被拒绝，不到 2 s | 首次采样即被拒绝，不到 2 s |
| 已经开始的 HTTP 响应 | 一直持续到结束，在删除后 39 s 才完结 | 一直持续到结束，在删除后 18 s 才完结 |
| 20 s 后在已打开的透传连接上发第二条请求 | `200` | `200` |
| `http` 规则复用 HTTP/1.1 连接上的下一条请求 | 6.5 s 时为 `200`，从 8.5 s 起为 `403` | 0.8 s 的第一条请求即返回 `403` |
| `https` 规则复用 HTTP/2 连接上的下一条请求 | 4.6 s 时为 `200`，从 6.6 s 起为 `403` | 0.7 s 的第一条请求即返回 `403` |

**我们测量了**最后两行，在同台虚拟机（16 vCPU，23 GB）的后续实验中针对每种数据面和每种协议各测一次。actor 内的单个 curl 进程在一条连接上每 2 s 发送一次请求，共发 20 次。我们在启动约 13 s 后删除规则。每次运行的起始时间分辨率为 1 s，因此这两行的时间戳可能偏晚最多 1 s。

```figure
id: fig-6-6b
kind: timeline
title: 删除规则之后
claim: 两种数据面都在 9 秒内拒绝了新请求以及复用连接上的请求，但两者都没有关闭正在传输的响应或透传连接.
caption: 每条轨道从左到右读，零点为删除规则的时刻。每个圆点代表一次采样，绿色为放行，玫瑰色为拒绝。横条表示删除前已打开且仍在传输数据的连接。39 s 和 18 s 处是我们测试响应的自然结束点，而非网关的上限。 From capture/lab/F-egress/envoy/20-results.txt, capture/lab/F-egress/envoy/40-supplement.txt, capture/lab/F-egress/agentgateway/40-supplement.txt, and capture/lab/summary/network-x86.json.
```

```listing
title: Envoy 数据面下跨越规则删除的已打开透传连接
source: capture/lab/F-egress/envoy/40-supplement.txt
lang: text
note: example.org 的规则于 10:57:53 被删除。两次响应走的是同一条 TLS 连接。
---
HTTP/1.1 200 OK
Date: Thu, 12 Nov 2026 10:57:50 GMT
HTTP/1.1 200 OK
Date: Thu, 12 Nov 2026 10:58:13 GMT
end=10:58:17
```

39 s 和 18 s 只是我们测试响应的结束时间。没有任何一次运行中网关主动断开了已打开的连接，因此我们无法给出上限。只要 actor 一直保持着那条透传连接不断开，它就一直保有访问权限。

连接复用则是另一回事，它不会让已删除的规则继续生效。在 `http` 或 `https` 规则下，两种数据面都会逐请求检查策略。无论是 HTTP/1.1 还是 HTTP/2，已打开连接上的下一条请求都会收到 `403`。延迟与新建请求相同：agentgateway 上约 1 s，Envoy 上为 5 到 9 s。而删除规则后尝试新建连接会更早失败，因为域名已经无法解析。

```listing
title: agentgateway 数据面下跨越规则删除的单条 HTTP/1.1 连接
source: capture/lab/Q-network/h-keepalive/agentgateway/results.txt
lang: text
note: 单条连接上 20 个请求中的第 6 到第 9 个。new_conns=0 与相同的本地端口表明 curl 复用了连接。其余请求已截去。
---
200 http=1.1 new_conns=0 lport=50509 t=0.012208
200 http=1.1 new_conns=0 lport=50509 t=0.008836
403 http=1.1 new_conns=0 lport=50509 t=0.007677
403 http=1.1 new_conns=0 lport=50509 t=0.009808
…
```

因此规律很明确：删除规则会拦住后续请求，但不会打断正在流式传输的响应或已建立的透传连接。删规则并不能立刻切断 actor 的连接。对于 `http` 规则，应先删除规则，再挂起 actor。

**我们测量了**同台虚拟机（16 vCPU，23 GB）上这种切断操作，每个数据面各一次。actor 保持着一条从每秒输出一个数据块的主机读取数据的 HTTP 响应。异步 `suspend actor` 在 agentgateway 上耗时 0.64 s 返回，在 Envoy 上耗时 0.54 s 返回。上游分别在挂起调用开始后的 2.2 s 和 1.3 s 检测到连接断开。因为上游每秒写入一次，实际断开时间可能还要早最多 1 s。

这条连接不会再恢复。actor 恢复后，没有新数据块到达。curl 进程仍留在 actor 的进程列表中，从内存恢复后拿着已经失效的 socket。因此，会被挂起的应用必须具备自动重连能力。本测试使用的是 `http` 规则，针对 `tlsPassthrough` 连接的重复验证计划放在下一版。

## 我们的结论 {#s-the-dataplane-choice-our-verdict}

如果集群中的 actor 会运行你不信任的代码，且策略里包含 `https` 规则，请选择默认的 Envoy。原因在于 CA 私钥：Envoy 将它与解析 actor 流量的进程隔离，[第 6.4 节](#s-tls-interception)已经解释了这把私钥的威力。Envoy 在 router 侧给出的错误响应体也更清晰，同时它还是唯一支持实验性额外出站过滤器钩子（hook）的数据面 {{code}}。

有三种情况适合选择 agentgateway：你运行的是自带它的 kagent；你运行的是小型集群，每个集群节省 53 MB 内存确实重要；或者你原本就在运维 agentgateway，希望只维护一款代理。[第 7.2 节](#s-agentgateway)讨论最后一种场景。

如果选用 agentgateway，务必做好三件事：限制谁能读取 `ate-system` 中的 Secret 以及谁能在 `atenet-egress` 中打开 shell；将出站日志送入具备访问控制的日志存储；在出站 Deployment 上设置 `RUST_LOG=info`。

**我们测量了**同台虚拟机（16 vCPU，23 GB）上不同日志级别的影响，单次运行中每个级别各发 100 个请求。在安装程序默认的 `debug` 级别下，网关写入了 4,380 行、1,590,006 字节日志，其中 200 行打印了 actor 发送的自定义请求头的值。在 `info` 级别下，它写入了 100 行、46,300 字节，每条请求一行，且不含任何请求头值。在 `warn` 级别下，一行未写。所有级别的全部请求均返回 200。

```bash
kubectl -n ate-system set env deploy/atenet-egress RUST_LOG=info
```

这条命令会重启出站 Pod。下次运行安装程序时，它又会把日志级别改回 `debug`，因此你需要自行维护这项配置。至于 `atenet-router` 的日志级别，以及 `info` 级别是否足以排查被拒请求，留待下一版核查。

不要按速度选型。在我们的探测中，单条放行请求在 Envoy 上耗时 0.037 s，在 agentgateway 上耗时 0.035 s，单次探测并不能说明高负载下的性能差异。

```takeaways
- 当 actor 运行不可信代码且策略拦截 TLS 时，选择 Envoy。
- 使用 kagent，或者每个集群节省 53 MB 内存很关键时，选择 agentgateway。
- 把 agentgateway 的出站日志当作敏感数据管理，因为它包含请求头。
- 当工具报告请求被拒绝时，同时检索两种数据面的错误文本。
- 不要指望删除规则能中止正在流式传输的响应或已打开的透传连接。
- 必须立刻切断 actor 与某主机的通信时请直接挂起它，并做好恢复后 socket 失效的准备。
- 使用 agentgateway 时在 `atenet-egress` 上设置 `RUST_LOG=info`，并在每次运行安装程序后重新设置。
```

Sources: capture/lab/summary/restore-limit-x86.json, capture/lab/G-dataplane/envoy/01-pods.txt, capture/lab/G-dataplane/envoy/03-containers-atenet-router.tsv, capture/lab/G-dataplane/envoy/03-containers-atenet-egress.tsv, capture/lab/G-dataplane/envoy/05-sec-res-atenet-router.json, capture/lab/G-dataplane/envoy/05-sec-res-atenet-egress.json, capture/lab/G-dataplane/envoy/06-services.txt, capture/lab/G-dataplane/envoy/13-crictl-stats-atenet.txt, capture/lab/G-dataplane/envoy/ingress-auth/10-results.txt, capture/lab/G-dataplane/envoy/ingress-auth/51-rightid-results.txt, capture/lab/G-dataplane/agentgateway/01-pods.txt, capture/lab/G-dataplane/agentgateway/03-containers-atenet-router.tsv, capture/lab/G-dataplane/agentgateway/03-containers-atenet-egress.tsv, capture/lab/G-dataplane/agentgateway/05-sec-res-atenet-router.json, capture/lab/G-dataplane/agentgateway/05-sec-res-atenet-egress.json, capture/lab/G-dataplane/agentgateway/06-services.txt, capture/lab/G-dataplane/agentgateway/13-crictl-stats-atenet.txt, capture/lab/G-dataplane/agentgateway/ingress-auth/10-results.txt, capture/lab/G-dataplane/agentgateway/ingress-auth/51-rightid-results.txt, capture/lab/G-dataplane/01-switch-in-place/11-timing.txt, capture/lab/G-dataplane/01-switch-in-place/10-deploy-agentgateway-in-place.log, capture/lab/F-egress/agentgateway/00-actors-after-switch.txt, capture/lab/F-egress/envoy/20-results.txt, capture/lab/F-egress/envoy/40-supplement.txt, capture/lab/F-egress/envoy/32-marker-in-logs.txt, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/F-egress/agentgateway/40-supplement.txt, capture/lab/F-egress/agentgateway/32-marker-in-logs.txt, capture/lab/F-egress/agentgateway/50-custom-header.txt, capture/lab/Q-network/h-keepalive/agentgateway/results.txt, capture/lab/Q-network/h-keepalive/envoy/results.txt, capture/lab/Q-network/k-suspend-cutoff/agentgateway/10-events.tsv, capture/lab/Q-network/k-suspend-cutoff/envoy/10-events.tsv, capture/lab/Q-network/k-suspend-cutoff/agentgateway/results.txt, capture/lab/Q-network/k-suspend-cutoff/envoy/results.txt, capture/lab/Q-network/k-suspend-cutoff/agentgateway/12-drip-server-after-suspend.log, capture/lab/Q-network/j-log-level/10-volume.tsv, capture/lab/Q-network/j-log-level/set-info.log, capture/lab/Q-network/00-dataplane-switch-to-agentgateway/17-after-rerun-rust-log-and-roots.json, capture/lab/summary/network-x86.json, cmd/atenet/internal/router/cmd.go, cmd/atenet/internal/router/egress/policycache.go, cmd/ate-setup/internal/config/load.go, manifests/ate-install/components/agentgateway/kustomization.yaml, docs/guides/network-egress.md at v1.0.0, issue #3285.
