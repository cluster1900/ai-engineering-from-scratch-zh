# DNS 中继

> DNS 中继只响应 actor 出口策略中列出的域名，因此被拒绝的主机在 actor 还没发起连接前就会以 NXDOMAIN 失败。

一个智能体报错 `Could not resolve host: example.com`。你去查 CoreDNS，发现它一切健康，而且日志里根本没有这条查询记录。你又从调试 pod 解析这个域名，结果立刻通了。其实 actor 从头到尾就没问过 CoreDNS：它查询的是 Substrate 专门为它运行的解析器，而这个解析器会先读出口策略。

读完本节后，你能解释 actor 内部每一种 DNS 失败的原因，也能说清一次策略变更需要多久才会反映到域名解析上。

## 唯一的解析器，并且它会读取策略 {#s-the-dns-relay-one-resolver-and-it-reads-the-policy}

actor 内部的 `/etc/resolv.conf` 只指定了一个域名服务器：`169.254.17.1`。这个地址正是 actor 网络链路在 worker 侧的端点。

**DNS 中继（DNS relay）：** 运行在 worker pod 内 `atunnel` 进程中的域名解析器，每个 actor 独享一个实例。只有当查询的域名匹配该 actor 某条出口规则中的主机名时，它才会将查询转发给集群解析器 {{code}}，规则类型不限。对其余所有域名，它一律返回 `NXDOMAIN`。

中继会给拒绝响应打上不可缓存标记，以免客户端缓存，同时不会在日志里记录被拒绝的域名 {{code}} {{docs}}。这就是你在集群日志里一无所获的原因。

下面是同一个 actor 在策略加入该域名之前与之后发起相同查询的结果：

```listing
title: 同一个域名在未加规则与已加规则时的查询结果
source: capture/lab/F-egress/envoy/20-results.txt
lang: console
note: 两次执行相同的 dig 命令。第一个 actor 无策略，第二个配有一条放行该域名的 http 规则。警告行已省略。
---
$ dig +time=2 +tries=1 +noall +comments +answer whoami.egress-target.svc.cluster.local | grep -E 'status|IN'
…
;; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 58397
…
;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 26542
…
whoami.egress-target.svc.cluster.local.	30 IN A	10.96.79.253
```

默认拒绝同样覆盖集群内部域名。如果没有为 Kubernetes API 添加规则，actor 连 `kubernetes.default.svc.cluster.local` 也无法解析。actor 不是普通 pod，不会免费获得集群 DNS 解析能力。

## 换用其他解析器也无济于事 {#s-the-dns-relay-another-resolver-does-not-help}

有些不信任本地解析器的工具会直接去查询公共 DNS。在 actor 内部，这类查询得不到任何回应。

```listing
title: 从 actor 内部向公共解析器发起查询
source: capture/lab/F-egress/envoy/20-results.txt
lang: console
note: 查询命令及其输出。该 actor 没有配置出口策略。
---
$ dig @8.8.8.8 +time=2 +tries=1 example.com | grep -E 'status|timed out|refused|unreachable' ; echo rc=$?
;; communications error to 8.8.8.8#53: timed out
```

只有发往链路 worker 端点的 DNS 查询才能到达中继 {{code}}。发往其他任何服务器的查询对 Substrate 而言都不算 DNS 流量，而 Substrate 不会把任何 UDP 流量转发到沙箱之外。这一检查发生在 worker 内部，与出口网关无关，因此两个数据面的表现完全一致。

DNS over HTTPS 也是同理：它本质上是对某台主机的 HTTPS 请求，由出口策略按普通主机规则裁决。

## 短名称与完整域名 {#s-the-dns-relay-short-names-against-full-names}

Kubernetes 用户每天都在写短 Service 名称，在普通 pod 里完全正常。但在 actor 内部，短名称会以一种看起来像策略故障的方式失败。我们在 kagent 测试中就遇到了这一幕。

kagent actor 的出口策略放行了 `mock-llm.kagent.svc.cluster.local` 的 8080 端口，actor 内部的搜索域列表为 `kagent.svc.cluster.local svc.cluster.local cluster.local`。我们用四种写法请求模型列表。

| actor 发出的请求 | 结果 |
|---|---|
| `mock-llm.kagent.svc.cluster.local:8080` | `200`，返回模型列表 |
| `mock-llm.kagent:8080` | `403 Forbidden` |
| `example.com` | `bad address`，解析器返回 `NXDOMAIN` |
| `kubernetes.default.svc.cluster.local` | `bad address` |

短名称收到的是 `403`，而不是 DNS 报错。原因在于 actor 内部的解析器自动补上了搜索后缀，于是 DNS 中继看到的是完整域名，解析顺利通过。但随后的 HTTP 请求携带的是 `Host: mock-llm.kagent:8080`。出口网关拿 `Host` 请求头去比对出口策略，而策略里只写了完整域名。

```listing
title: 来自同一个 kagent actor 的四次请求
source: capture/lab/K-kagent/session1/turn5-egress.out
lang: text
note: 单个回合中工具调用的输出，其余探测行已省略。
---
A http-outside:
wget: bad address 'example.com'
…
E allowed-host:
{"object": "list", "data": [{"id": "mock-1", "object": "model", "owned_by": "lab"}]}
…
G kube-api:
wget: bad address 'kubernetes.default.svc.cluster.local'
H short-name:
wget: server returned error: HTTP/1.1 403 Forbidden
```

```figure
id: fig-6-3
kind: decision
title: 来自同一个 kagent actor 的四个域名请求
claim: 短 Service 名称借助搜索域通过了 DNS 中继，但随后因 Host 请求头不在策略中而被出口网关拒绝.
caption: 每一行从请求域名读到最终结果。第一道检查是 DNS 中继，第二道检查是 atenet-egress。 From capture/lab/K-kagent/session1/turn5-egress.out and capture/lab/K-kagent/session1/egress-policy-actor.yaml.
```

解决办法在你这边。在策略里写完整域名，并且在智能体的配置、提示词与工具定义中也一律提供完整域名。我们没有测试专门针对短名称写规则的做法。完整域名在每次测试中都稳定生效，直接用它即可。

## 策略变更需要多久生效到 DNS {#s-the-dns-relay-how-fast-a-policy-change-reaches-dns}

DNS 中继会将对应 actor 的出口策略缓存 5 秒 {{code}}。因此，策略修改在 API 接受后通常需要几秒才会反映到域名解析上。我们每 2 秒轮询一次域名，并在轮询过程中修改策略。

```listing
title: 添加 example.com 规则期间的轮询结果，Envoy 数据面
source: capture/lab/F-egress/envoy/40-supplement.txt
lang: text
note: 更新命令于 10:56:39.119 返回。此处展示 40 次采样中的前 5 次。
---
10:56:33 com=status: NXDOMAIN org=status: NXDOMAIN
10:56:35 com=status: NXDOMAIN org=status: NXDOMAIN
10:56:37 com=status: NXDOMAIN org=status: NXDOMAIN
10:56:39 com=status: NOERROR org=status: NOERROR
10:56:41 com=status: NOERROR org=status: NOERROR
```

**我们测得**在第二台 x86 服务器虚拟机（16 vCPU、23 GB 内存）上共执行六次策略变更：两个数据面各添加一条规则、各移除两条规则。六次中有五次在更新后 2 s 内就采到了新结果，第六次在 3 s 内生效。由于轮询间隔大约为 2 s，我们无法给出更细粒度的数字。

但有一次运行不符合这个规律。在 Envoy 数据面上，我们为 actor 从未查询过的 `example.com` 新增了一条规则，随后等了 12 秒。结果在更新完成 14 s 和 16 s 后结束的请求依然报 `Could not resolve host`，直到第 18 s 的请求才成功。这种延迟我们只遇到过一次，也没能稳定复现，因此无法断定其根因。

```figure
id: fig-6-3b
kind: timeline
title: 策略变更后的 DNS 响应时间线
claim: 在轮询测试中新规则在 3 秒内就生效到 DNS，但在 Envoy 上的一次非轮询测试中域名在 16 秒内仍无法解析.
caption: 每条轨道从左向右读。零点表示更新命令返回的时刻。玫瑰色标记解析失败，紫色标记解析成功。 From capture/lab/F-egress/envoy/40-supplement.txt, capture/lab/F-egress/agentgateway/40-supplement.txt, and capture/lab/F-egress/envoy/20-results.txt.
```

由于很多工具遇到一次 DNS 失败就会直接中止，请按慢路径做好防御：尽量在 actor 发起第一次请求之前就写好策略；如果必须给运行中的 actor 动态新增域名，请在报错前等待并重试 20 秒。

还有一项行为我们没有实测，但你应该从源码里了解它：当 DNS 中继无法刷新策略时，它会保留上一次读到的策略并继续据此应答 {{code}}。出口网关恰恰相反，读不到策略时直接拒绝请求。因此，在控制面故障期间，已被移除的域名仍可能拿到 DNS 解析结果，但连接依然会在出口网关处被拦下。

```takeaways
- 在 actor 内部看到 `NXDOMAIN` 或 `bad address` 时，首先判断该域名未在任何规则中列出，或域名本身不存在。
- 为 actor 需要访问的每一个集群 Service 添加规则，并使用完整域名。
- 始终给智能体提供完整 Service 名称，绝不要使用短名称。
- 不要把工具指向公共 DNS 解析器，查询只会超时。
- 在 actor 发起首次请求前先写好出口策略。
- 为运行中的 actor 新增允许主机后，留出 20 秒重试窗口。
```

Sources: capture/lab/F-egress/envoy/20-results.txt, capture/lab/F-egress/envoy/40-supplement.txt, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/F-egress/agentgateway/40-supplement.txt, capture/lab/K-kagent/session1/turn5-egress.out, capture/lab/K-kagent/session1/egress-policy-actor.yaml, capture/lab/K-kagent/probes/egress-deny-lines.txt, internal/atunnel/dns/readme.md, internal/atunnel/egresspolicy.go, internal/ateworker/actornet/sandbox.go, docs/guides/egress-traffic.md and docs/guides/network-egress.md at v1.0.0.
