# EgressPolicy 与默认拒绝

> 没有配置 EgressPolicy 的 actor 无法访问任何外部目标，而一条策略只能通过三种规则类型放行指定域名与端口，不支持 CIDR 规则。

你的智能体运行了一个下载依赖包的工具，工具报错说主机名无法解析。你在 actor 里打开 shell，结果不管用 `curl` 试哪个域名都失败。网络并没有坏，只是这个 actor 没有配置出口策略，所以 Substrate 默认拒绝了一切出站访问。

读完本节后，你能为单个 actor 编写 EgressPolicy 并用 `kubectl ate` 应用它。你也能根据报错判断究竟是哪一层拒绝了连接。

## 出站连接的完整路径 {#s-egresspolicy-and-default-deny-the-path-of-an-outgoing-connection}

actor 并不直接接在 pod 网络上。它的沙箱里只有一条包含四个地址的链路，链路的另一端属于 worker。

```listing
title: actor 内部看到的网络配置
source: capture/lab/F-egress/envoy/20-results.txt
lang: text
note: actor f-deny 内部的 resolv.conf、网卡地址与路由输出。回环与 IPv6 行已省略。
---
nameserver 169.254.17.1
search ate-demo-egress.svc.cluster.local svc.cluster.local cluster.local
options ndots:5
…
inet 169.254.17.2/30 scope global dynamic eth0
…
default via 169.254.17.1 dev eth0 scope link
```

离开这条链路的所有流量由 Substrate 的三个环节接管 {{code}}：

1. worker 中的防火墙规则将所有 TCP 连接重定向到 worker pod 里的 `atunnel` 进程。除发往 `169.254.17.1` 的 DNS 查询外，其余协议一律拒绝。
2. `atunnel` 向 Service `atenet-egress` 发起双向 TLS `CONNECT`。它出示该 actor 的证书，目标为原始目的 IP 和端口。
3. `atenet-egress` 校验该证书并向 `ate-api-server` 确认 actor 处于运行中或恢复中状态，然后读取该 actor 的出口策略并做出放行或拒绝决策。

```figure
id: fig-6-2
kind: flow
title: 出站连接在何处被裁决
claim: actor 发起的出站连接要经过两道检查，先由 DNS 中继校验域名，再由 atenet-egress 校验请求，两者读取同一份策略.
caption: 从左向右读。上方路径是域名查询，下方路径是连接本身。顶部的虚线箭头表示两道检查各自读取的出口策略。上游主机看到的始终是 atenet-egress 的 IP，绝非 actor 本身。 From capture/lab/F-egress/envoy/20-results.txt and the atunnel and router sources at v1.0.0.
```

上游主机永远看不到 actor 的真实地址。在我们的实测中，测试服务端记录到的调用方 IP 是 `10.244.0.22`，即 `atenet-egress` 的 pod IP。当前版本中，actor 网络仅支持 IPv4 {{docs}}。

## 策略是 API 记录，每个 actor 独享一份 {#s-egresspolicy-and-default-deny-the-policy-is-an-api-record-one-per-actor}

**EgressPolicy：** 针对单个 actor 的放行规则列表。它是 Substrate API 中的一条记录，挂载在对应 actor 之下，名称固定为 `default`。它不是 Kubernetes 对象，因此 `kubectl get` 看不到它。

必须在 actor 创建完成后再为它创建策略。新创建的 actor 不会继承模板的出口策略 {{docs}}。因此，创建 actor 的智能体框架（harness）必须为每个 actor 单独写入策略，kagent 正是这样做的（见 [第 7.1 节](#s-kagent-on-substrate)）。

一条策略最多包含 256 条规则，规则顺序没有含义 {{code}}。每条规则属于以下三种类型之一。

| 规则类型 | 网关读取什么 | 默认端口 | 是否支持凭据动作 |
|---|---|---|---|
| `http` | 每个明文请求的 `Host` 请求头 | 80 | 是 |
| `https` | 网关解密 TLS 会话后的每个请求 | 443 | 是 |
| `tlsPassthrough` | TLS 握手中的服务器名称（SNI），每条连接一次 | 无，必须显式列出端口 | 否 |

每条规则包含三个字段：`hostnames`、`ports` 与 `effects`。域名必须是小写的 DNS 名称，或者第一段标签整体为 `*` 的通配域名，或者单独一个 `*` {{code}}。IP 地址不合法，没有任何规则类型支持 CIDR 网段。规则也不支持限定路径、HTTP 方法、模型名或工具名。出口策略只决定 actor 能连上哪些主机，不决定它向这些主机请求什么内容。

下面清单是 API 返回的测试 actor `f-main` 的策略。我们只写了三条规则，API 自动补齐了默认端口和元数据。

```listing
title: 包含全部三种规则类型的 EgressPolicy
source: capture/lab/F-egress/envoy/policy-f-main-P2-live.yaml
lang: yaml
note: 使用 -o yaml 执行 get egress-policy 得到的完整输出。
---
metadata:
  atespace: lab-f
  createTime: "2026-11-12T10:45:59.339191794Z"
  name: default
  uid: 06d478d7-7a70-4ca0-91f8-4524c40ea9bc
  updateTime: "2026-11-12T10:52:47.315685233Z"
  version: "6"
rules:
- http:
    hostnames:
    - whoami.egress-target.svc.cluster.local
    ports:
      numbers:
      - 80
- https:
    hostnames:
    - example.com
    ports:
      numbers:
      - 443
- tlsPassthrough:
    hostnames:
    - example.org
    ports:
      numbers:
      - 443
```

## 创建与更新策略 {#s-egresspolicy-and-default-deny-create-and-update-a-policy}

为 actor 首次创建策略时，清单里只需包含 `rules`。

```bash
kubectl ate create egress-policy f-main -a lab-f -f policy.yaml
kubectl ate get egress-policy f-main -a lab-f -o yaml
```

更新策略则严格得多，我们自己就踩过两次坑。第一次，我们提交了一份只含 `rules` 的文件。

```listing
title: 缺少前置条件的更新请求
source: capture/lab/F-egress/envoy/19-first-run-update-refused.txt
lang: text
note: 向 update egress-policy 提交仅含 rules 而无 metadata 的文件时的报错。
---
Error: manifest for actor "f-main" in atespace "lab-f" lacks the metadata.uid and metadata.version preconditions that "get egress-policy -o yaml" prints
```

`update egress-policy` 会整体替换整份策略，因此必须明确告知服务端你基于哪个版本做的修改。先用 `-o yaml` 读出当前策略，保留 `metadata.uid` 和 `metadata.version`，改好规则后再提交回去。

如果你读取之后、提交之前，服务端存储的策略已经发生变化，服务器会拒绝这次更新，CLI 会提示你重新执行 `get egress-policy -o yaml` {{code}}。CLI 本身只检查文件中是否包含这两个字段。遇到冲突时重新拉取策略并重做修改即可。这一并发冲突场景我们尚未实测。

第二次踩坑，是我们在 `tlsPassthrough` 规则里省略了端口。

```listing
title: 缺少端口字段的 tlsPassthrough 规则
source: capture/lab/F-egress/envoy/19b-second-run-passthrough-ports-required.txt
lang: text
note: update egress-policy 返回的报错。规则索引从 0 开始计数。
---
Error: failed to update egress policy for actor "f-main" in atespace "lab-f": rpc error: code = InvalidArgument desc = egress_policy.rules[2].tls_passthrough.ports: Required value
```

省略端口时，`http` 规则默认表示 80 端口，`https` 规则默认表示 443 端口，而 `tlsPassthrough` 规则没有默认端口，每次都必须显式写上 `ports: {numbers: [443]}`。

## 被拒绝的请求长什么样 {#s-egresspolicy-and-default-deny-what-a-denied-request-looks-like}

两个数据面执行的是同一套策略，但拒绝时返回的提示语不尽相同。最好两套都熟悉，因为智能体会在工具输出里直接看到这些字符串。

| actor 的操作 | Envoy 数据面 | agentgateway 数据面 |
|---|---|---|
| 无策略时解析任意域名 | `NXDOMAIN` | `NXDOMAIN` |
| 解析不在策略中的域名 | `NXDOMAIN` | `NXDOMAIN` |
| 向其他解析器（如 `8.8.8.8`）发起查询 | 超时 | 超时 |
| 无策略时向 IP 发送 HTTP | 连接重置（connection reset） | `403`，`actor egress policy denied` |
| 向不在策略中的 IP 发送 HTTP | `403`，`egress denied` | `403`，`actor egress policy denied` |
| 无策略时向 IP 建立 TLS | 握手中断 | 握手中断 |
| 发起 TLS 握手，但 SNI 不在任何规则中 | 握手中断 | 握手中断 |
| 向已放行主机发起 WebSocket 升级 | `403` | `403`，`WebSocket egress is not supported` |

策略之外的域名根本到不了出口网关，因为 DNS 中继会率先拦截它，详见 [第 6.3 节](#s-the-dns-relay)。只有当 actor 已经拿到 IP 地址直接发请求时，才轮到出口网关直接作答。

```listing
title: 无策略时向 IP 发送 HTTP，agentgateway 数据面
source: capture/lab/F-egress/agentgateway/20-results.txt
lang: text
note: actor f-deny 直接请求某 IP 地址时收到的响应，date 响应头已省略。
---
HTTP/1.1 403 Forbidden
content-type: text/plain
content-length: 26
…
actor egress policy denied
```

在 Envoy 上，同一个 actor 发出完全相同的请求，最终报的是 `curl: (56) Recv failure: Connection reset by peer`。Envoy 的 `egress denied` 文本只会在 actor 已经配有策略、且请求未命中任何规则时出现。

## 伪造 Host 请求头无法打开其他主机 {#s-egresspolicy-and-default-deny-the-host-header-does-not-open-another-host}

按域名放行的策略自然会引来一种攻击思路：直接连上任意目标 IP，但在 `Host` 请求头里伪造一个已放行的域名。我们亲自试了这种手法。策略只放行 `whoami.egress-target.svc.cluster.local`，我们让 actor 去连另一个服务 `drip` 的 IP，并在请求头里填上放行的域名。

```listing
title: 用放行的 Host 请求头访问另一个 IP
source: capture/lab/F-egress/envoy/20-results.txt
lang: console
note: 命令以及显示究竟是哪台服务器作答的输出行，中间的响应头已省略。
---
$ curl -sS -m 8 -i -H 'Host: whoami.egress-target.svc.cluster.local' 'http://10.96.185.134/drip?n=1' | head -14
…
HTTP/1.1 200 OK
…
Hostname: whoami-5bdb4584f6-4gqz6
```

最终作答的是 `whoami`，而不是 `drip`。出口网关取出 `Host` 请求头中的域名，在策略中查到它已放行，便亲自向该域名发起连接，直接忽略了 actor 拨号指定的 IP。两个数据面的行为完全一致。因此，无论 actor 拨打哪个 IP 地址，它都只能触达策略里点名的主机。

反过来也成立。由于策略绑定的是域名而非 IP，它无法把流量钉死在某个固定 IP 上：如果该域名明天解析到了新地址，出口网关就会跟着连向新地址。

```takeaways
- 为每个 actor 单独编写 EgressPolicy，因为新创建的 actor 默认没有任何出口策略。
- 需要凭据注入时使用 `https` 规则，需要客户端看到真实上游证书时使用 `tlsPassthrough` 规则。
- 每次提交给 `update egress-policy` 的清单都必须保留 `metadata.uid` 和 `metadata.version`。
- 每条 `tlsPassthrough` 规则都必须显式列出 `ports`。
- 在 actor 内部遇到 `NXDOMAIN` 时，首先把它解读为策略未放行该域名。
- 不要指望 EgressPolicy 帮你限制 URL 路径、HTTP 方法、模型名或工具名。
```

Sources: capture/lab/F-egress/envoy/20-results.txt, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/F-egress/envoy/policy-f-main-P2-live.yaml, capture/lab/F-egress/envoy/P2.yaml, capture/lab/F-egress/envoy/19-first-run-update-refused.txt, capture/lab/F-egress/envoy/19b-second-run-passthrough-ports-required.txt, capture/lab/F-egress/envoy/applied-P2.yaml, capture/lab/K-kagent/session1/egress-policy-actor.yaml, api/ateapi/v1/ateapi.proto (EgressPolicy, EgressRule, HttpRule, HttpsRule, TlsPassthroughRule, Ports), internal/ateworker/actornet/sandbox.go, cmd/atenet/internal/router/egress/egress.go, docs/guides/network-egress.md, docs/guides/egress-traffic.md and docs/reference/kubectl-ate.md at v1.0.0.
