# 路由器与入口流量

> 发往 actor 的每个请求都要经过 `atenet-router`，它会要求调用方提供位于允许列表中的客户端证书 SPIFFE ID，并在转发第一个字节前先调用 `ResumeActor`。

你的 actor 通过 `kubectl ate proxy` 能正常响应。随后，另一个命名空间里的服务直接去调用路由器，结果在 TLS 握手阶段就失败了，连 HTTP 状态码都没有。actor 并没有出问题，只是路由器在看请求内容之前就把调用方拦了下来。

读完本节后，你能通过路由器寻址到指定 actor，并说出路由器接受的身份形式。你也能读懂两个数据面上路由器拒绝调用方的三种表现。

## 所有 actor 共用一个 Service {#s-the-router-and-ingress-one-service-for-every-actor}

actor 没有独立的 Service，也没有主机名。集群里的每一个 actor 都经由同一个 Service（`atenet-router.ate-system.svc`）访问，调用方在请求头里指明目标。

**路由请求头：** HTTP 请求头 `ate-target-actor`，取值为 `<atespace>/<actor>`，例如 `ate-demo-counter/my-counter-1`。这样 `Host` 请求头仍完全留给你的应用自由使用 {{docs}}。

该 Service 有两个核心端口。443 端口承载发往 actor 80 端口的普通 HTTPS 请求。8444 端口接受基于 TLS 的 HTTP `CONNECT`，用于访问监听在其他端口的 actor。路由请求头放在外层 `CONNECT` 上，目标端口则写在 `CONNECT` 的 authority 中 {{docs}}。我们的探测向 8444 发送了 `CONNECT actor:80`，得到了与 443 端口相同的响应。

| | Envoy 数据面 | agentgateway 数据面 |
|---|---|---|
| 路由器 pod 中的容器 | `atenet-router` 与 `envoy` | 单个 `agentgateway` |
| 面向调用方的监听端口 | 8443 与 8444 | 8443 与 8444 |
| Service 暴露的端口 | 443 与 8444 | 443、8444、80、8081 与 15020 |
| 80 或 8081 上的明文 HTTP | Service 中无此端口 | 连接被拒绝（connection refused） |

agentgateway 的 Service 列出了 80 和 8081 端口，NetworkPolicy 也放行了它们，但实际上没有任何进程监听这两个端口。向这两个端口发起的明文 HTTP 请求都在 3 ms 内以连接被拒绝告终。不要把 Service 列表当作端口已打开的证据。

```listing
title: agentgateway 数据面上的路由器 Service
source: capture/lab/G-dataplane/agentgateway/06-services.txt
lang: text
note: 单行输出。外部 IP、存在时长与 selector 列已省略。
---
atenet-router             ClusterIP   10.96.5.247     <none>        443/TCP,8444/TCP,15020/TCP,80/TCP,8081/TCP …
```

随后我们用两个 pod 探测了每一个端口。一个 pod 位于其他命名空间且没有客户端证书，另一个位于 `ate-system` 且持有允许的身份。

| 端口 | Envoy 数据面 | agentgateway 数据面 |
|---|---|---|
| Service 443，容器 8443 | TLS。无客户端证书时断开连接。携带允许身份和路由请求头返回 `200`。缺少路由请求头返回 `404`、`invalid actor reference` | TLS。无客户端证书时报 `certificate required` 告警。携带允许身份和路由请求头返回 `200`。缺少路由请求头返回 `404`、`ingress failed` |
| Service 8444 | TLS。无客户端证书时断开连接。携带允许身份发 `POST` 返回 `404` | TLS，告警相同。携带允许身份发 `POST` 返回 `405`、`method not allowed`，因为该监听端口只接受 `CONNECT` |
| Service 80，容器 8080 | 不在 Service 中，超时 | 在 Service 中，连接被拒绝，无监听进程 |
| Service 8081 | 不在 Service 中，超时 | 在 Service 中，连接被拒绝，无监听进程 |
| Service 15020，统计端口 | 不在 Service 中，超时 | 明文开放且无需凭据。其他命名空间的 pod 访问 `/metrics` 返回 `200` |
| Pod 端口 15021 | 超时 | 明文 HTTP 返回 `404`，即就绪探针监听端口 |
| Pod 端口 15000 | 超时 | 超时 |

**我们测得**在第二台 x86 服务器虚拟机（16 vCPU、23 GB 内存）上，以 4 s 客户端超时对两个数据面的每个端口各探测一次。两个数据面的 443 和 8444 端口都必须提供客户端证书。在 agentgateway 下，Service 列出了五个端口，容器声明了六个，而渲染出的配置只对调用方绑定了 8443 和 8444，80 与 8081 是 Service 中的无效条目。在 Envoy 下，Service 只有两个端口。

```listing
title: agentgateway 数据面上的另外三次端口探测
source: capture/lab/Q-network/m-router-ports/agentgateway/11-port-probes-supplement.txt
lang: text
note: 文件中的三行。第一行来自另一个命名空间的 pod，后两行使用了允许的客户端证书。状态码后的字段依次为字节数、指标家族数量和响应体首行。
---
stats 15020 /metrics from another namespace: 200|13394|58|# HELP agentgateway_substrate_request_parking_active Number of requests waiting for a Substrate actor to become routable.|
…
service 8444 with allowed client cert, POST with routing header: 405 exit=0 err=|method not allowed
service 443 with allowed client cert, no routing header: 404|ingress failed
```

**安全提示：agentgateway 的统计端口无需任何凭据。** 任何能连上该 Service 的 pod 都可以用明文 HTTP 读取 15020 端口上的 `/metrics`。我们从另一个命名空间的 pod 读到了 13,394 字节、58 个指标家族，其中包括与 actor 请求驻留相关的指标名。我们在那份输出中没有看到 actor 名称或请求头内容，但也未逐一检查所有标签的值。在亲自检查完自己集群的输出之前，请假定该端口对集群内所有租户可读，并用一条针对路由器 pod 15020 端口的 NetworkPolicy 将其封闭。

访问路由器时请使用短 Service 名。路由器证书对 `atenet-router.ate-system.svc` 有效，而在两个数据面上，使用更长的 `atenet-router.ate-system.svc.cluster.local` 都会触发证书域名校验失败。

## 单个请求的完整流转步骤 {#s-the-router-and-ingress-one-request-step-by-step}

路由器本地不维护运行中 actor 的路由表。对每一个请求，它都会通过 `ResumeActor` 询问 `ate-api-server` 该 actor 所在的位置，也就是用来唤醒挂起 actor 的同一个调用。返回值包含 actor 状态、worker IP 以及 worker 身份。拿到信息后，路由器再向该 worker 建立双向 TLS（mTLS）隧道并转发请求。

```figure
id: fig-6-1
kind: sequence
title: 单个请求经过路由器的流转路径
claim: 即使 actor 已经在运行，路由器仍会对每个请求调用 ResumeActor，然后才建立通往 worker 的隧道.
caption: 从上往下读。每个请求都要走第 2 步，因此 ate-api-server 和 Postgres 位于每一次请求的路径上。括号标出了该次请求从第 2 步到第 4 步的耗时，取自路由器日志。 From capture/lab/G-dataplane/envoy/ingress-auth/51-rightid-results.txt and capture/lab/G-dataplane/envoy/ingress-auth/52-router-log-atenet-router.log.
```

路由器日志清晰记录了对已经处于 `ACTOR_STATE_RUNNING` 的 actor 的调用。我们的探针每秒发送一次请求，每一次都会产生如下成对日志。

```listing
title: 路由器为运行中的 actor 查询位置
source: capture/lab/E-dependency-loss/15-T2-router-during.log
lang: text
note: 单次请求对应的两行日志，行尾的链路追踪字段已省略。
---
{"time":"2026-11-12T11:04:04.204261373Z","level":"INFO","msg":"ResumeActor","actor":{"type":"*ateapi.Actor","atespace":"lab-e","name":"e-run"},…
{"time":"2026-11-12T11:04:04.208776711Z","level":"INFO","msg":"ResumeActor result","actor":{"type":"*ateapi.Actor","atespace":"lab-e","name":"e-run"},"state":"ACTOR_STATE_RUNNING","workerIP":"10.244.0.36","workerSPIFFEID":"spiffe://cluster.local/ns/lab-e/sa/ateworker",…
```

这种设计在热路径上有明确代价：运行中 actor 的可用性，完全受限于 `ate-api-server` 和 Postgres 的可用性。我们将 `ate-api-server` 缩容到 0 持续 60 秒，结果正在运行的 actor 连续 60 次请求全部返回 `503`，响应体为 `actor lab-e/e-run unavailable`。完整时间线见 [第 8.2 节](#s-when-a-dependency-is-down)。

**我们测得**在第二台 x86 服务器虚拟机（16 vCPU、23 GB 内存、Envoy 数据面）上，放行路径的单次请求耗时如下。经 443 端口发往运行中 actor 的请求耗时 0.037 s，其中路由器日志显示 `ResumeActor` 调用占 9.2 ms。经 8444 端口通过 `CONNECT` 发送同一请求耗时 0.032 s。在 agentgateway 数据面上，这两次请求分别耗时 0.035 s 和 0.029 s。

当没有 worker 有余量时，路由器会暂留请求并重试，详见 [第 4.4 节](#s-request-parking)。

## 路由器放行谁 {#s-the-router-and-ingress-who-the-router-lets-in}

路由器只提供 TLS 服务，且强制要求调用方出示由集群 Pod 身份签发器签发的客户端证书，再把证书中的 SPIFFE ID 与固定列表比对。

**入口白名单（Ingress allowlist）：** 路由器接受的 SPIFFE ID 列表，在安装时通过 `--ingress-allowed-spiffe-ids` 设定。该参数没有默认值。列表中的任意身份都可以访问所有 atespace 里的所有 actor {{docs}}。

最后这句话务必牢记。路由器只验证调用方的身份，并不校验该调用方是否有权访问某个具体 actor。当你需要把不同调用方限制在各自可见的 actor 范围内时，请在路由器前面架设你自己的服务。客户端侧细节见 [第 5.1 节](#s-client-authentication)。

我们用三个 pod 发送了相同请求：第一个没有客户端证书，第二个持有有效证书但身份为不在白名单中的 `spiffe://cluster.local/ns/probe/sa/default`，第三个持有白名单中的允许身份。

| 调用方 | Envoy 数据面 | agentgateway 数据面 |
|---|---|---|
| 无客户端证书 | 连接断开，curl 报 `Broken pipe` | TLS 告警 `certificate required` |
| 有效证书，但身份不在白名单 | TLS 告警 `certificate unknown` | 连接重置（connection reset） |
| 允许的身份 | 443 与 8444 均返回 `200` | 443 与 8444 均返回 `200` |
| 允许的身份，目标 actor 不存在 | `404`，`actor ate-demo-counter/does-not-exist not found` | `404`，`ingress failed` |
| 允许的身份，缺少路由请求头 | `404`，`invalid actor reference` | `404`，`ingress failed` |

```figure
id: fig-6-1b
kind: decision
title: 路由器调用方在两个数据面上看到的结果
claim: 两个数据面都会在 TLS 层拒绝无证书或 SPIFFE ID 不符的调用方，因此调用方拿不到任何 HTTP 状态码.
caption: 每一行从请求读到两个数据面各自的结果。虚线玫瑰色方框表示没有 HTTP 状态码的拒绝，实线玫瑰色方框表示带响应体的 404，绿色方框表示成功抵达 actor 的请求并标出调用方测得的耗时。 From capture/lab/G-dataplane/envoy/ingress-auth/10-results.txt, capture/lab/G-dataplane/agentgateway/ingress-auth/10-results.txt, capture/lab/G-dataplane/envoy/ingress-auth/51-rightid-results.txt, and capture/lab/G-dataplane/agentgateway/ingress-auth/51-rightid-results.txt.
```

```listing
title: 未提供客户端证书，agentgateway 数据面
source: capture/lab/G-dataplane/agentgateway/ingress-auth/10-results.txt
lang: text
note: curl 输出中的三行，前面的 TLS 握手建立行已省略。
---
* TLSv1.3 (IN), TLS alert, unknown (628):
curl: (56) OpenSSL SSL_read: OpenSSL/3.3.2: error:0A00045C:SSL routines::tlsv13 alert certificate required, errno 0
exit=56
```

认证拒绝都不会携带 HTTP 状态码，因此客户端库只会报传输层错误。排查调用方故障时，先检查 TLS 告警。即便通过了认证，agentgateway 的错误响应体也比 Envoy 含糊：无论是 actor 不存在还是缺少路由请求头，它都一律返回 `ingress failed`。

对于实际部署出来的集群，早期资料里有一条说法已经过时：agentgateway 路由器确实会对调用方做认证。安装器会为每一套 agentgateway 部署加上客户端证书校验和白名单。我们还测试了空白名单安装，路由器配置中的规则变成了 `source.spiffeId in []`，两个测试调用方全被拒绝。

## 快速入门里的身份其实并不存在 {#s-the-router-and-ingress-the-identity-in-the-quickstart-does-not-exist}

快速入门教程向安装器传入了一个身份：`spiffe://cluster.local/ns/ate-system/sa/atenet-client`。安装完成后，`ate-system` 命名空间里其实根本没有叫这个名字的 ServiceAccount。

```listing
title: 安装完成后 ate-system 中的 ServiceAccount 列表
source: capture/lab/G-dataplane/envoy/ingress-auth/00-serviceaccounts.txt
lang: text
note: 安装完成约三分钟后的完整列表。
---
NAME                      AGE
ate-api-server            3m33s
ate-client                3m31s
ate-controller            3m31s
ate-idp-server            3m32s
atelet                    3m30s
atenet-egress             3m20s
atenet-router             3m28s
default                   4m18s
k8s-credential-provider   3m21s
```

`kubectl ate proxy` 依然能跑通，是因为它并不作为 pod 运行。它直接向集群申请该身份的证书，并在请求里填写了一个并不存在的 pod 和 ServiceAccount 名称 {{docs}}。你自己的 pod 没法这么做。为了从 pod 里用这个快速入门身份调用路由器，我们先执行了 `kubectl create serviceaccount atenet-client -n ate-system`，再挂载了来自 Pod 身份签发器的 pod 证书。

千万不要把这套做法照搬到生产环境。快速入门身份是所有 `kubectl ate proxy` 用户共享的同一个名字。在生产中请为每个调用服务创建独立的 ServiceAccount，并把各自的 SPIFFE ID 写进 `--ingress-allowed-spiffe-ids`。同时记住，在 `ate-system` 中申请证书的权限等价于冒充该命名空间里的任意组件 {{docs}}。

```takeaways
- 向 `atenet-router.ate-system.svc` 的 443 端口发送带 `ate-target-actor: <atespace>/<actor>` 请求头的 HTTPS 请求。
- 仅在访问 actor 的非 80 端口时，才在 8444 端口使用 `CONNECT`。
- 在 agentgateway 数据面上，用 NetworkPolicy 限制路由器 15020 端口的访问，因为 `/metrics` 无需凭据即可读取。
- 路由器处发生 TLS 握手失败时，优先排查客户端证书缺失或其身份不在白名单。
- 为每个调用服务创建独立的 ServiceAccount，并将其 SPIFFE ID 加入入口白名单。
- 当调用方不能访问全部 actor 时，在路由器前方部署你自己的鉴权服务。
- 让 `ate-api-server` 和 Postgres 保持与 actor 同等的高可用，因为每次请求都离不开它们。
```

Sources: capture/lab/Q-network/m-router-ports/agentgateway/00-service.yaml, capture/lab/Q-network/m-router-ports/agentgateway/02-router-containers.json, capture/lab/Q-network/m-router-ports/agentgateway/06-config-binds.txt, capture/lab/Q-network/m-router-ports/agentgateway/10-port-probes.tsv, capture/lab/Q-network/m-router-ports/agentgateway/11-port-probes-supplement.txt, capture/lab/Q-network/m-router-ports/envoy/00-service.yaml, capture/lab/Q-network/m-router-ports/envoy/02-router-containers.json, capture/lab/Q-network/m-router-ports/envoy/10-port-probes.tsv, capture/lab/Q-network/m-router-ports/envoy/11-port-probes-supplement.txt, capture/lab/summary/network-x86.json, capture/lab/G-dataplane/envoy/ingress-auth/10-results.txt, capture/lab/G-dataplane/envoy/ingress-auth/51-rightid-results.txt, capture/lab/G-dataplane/envoy/ingress-auth/52-router-log-atenet-router.log, capture/lab/G-dataplane/envoy/ingress-auth/00-serviceaccounts.txt, capture/lab/G-dataplane/envoy/ingress-auth/50-create-sa.log, capture/lab/G-dataplane/envoy/06-services.txt, capture/lab/G-dataplane/envoy/03-containers-atenet-router.tsv, capture/lab/G-dataplane/envoy/11-listening.txt, capture/lab/G-dataplane/agentgateway/ingress-auth/10-results.txt, capture/lab/G-dataplane/agentgateway/ingress-auth/51-rightid-results.txt, capture/lab/G-dataplane/agentgateway/06-services.txt, capture/lab/G-dataplane/agentgateway/11-listening.txt, capture/lab/G-dataplane/agentgateway/10-atenet-router-agentgateway-config.yaml, capture/lab/G-dataplane/02-agentgateway-without-ingress-allowlist/14-probe-no-allowlist.txt, capture/lab/G-dataplane/02-agentgateway-without-ingress-allowlist/30-config-diff.txt, capture/lab/E-dependency-loss/15-T2-router-during.log, capture/lab/E-dependency-loss/20-analysis.txt, cmd/atenet/internal/router/README.md, cmd/atenet/internal/router/ingress/ingress.go, docs/reference/api-guide.md and docs/get-started/quickstart.md at v1.0.0.
