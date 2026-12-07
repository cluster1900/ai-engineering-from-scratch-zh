# TLS 拦截与信任包

> `https` 规则会让网关用自签证书终止 TLS 会话，因此 actor 必须信任投射进来的信任包，而 `tlsPassthrough` 会让 TLS 保持原样。

你的智能体通过 HTTPS 调用某个 API，且策略已经放行该主机。调用却因证书错误失败，而你在笔记本电脑上无法复现这个问题。目标主机本身没有故障。实际上，actor 连接的是 `atenet-egress`，后者用私有 CA 签发的证书作答，而 actor 内部的客户端并不信任这个 CA。

读完本节后，你能为目标主机在 `https` 规则和 `tlsPassthrough` 规则之间做出选择。你也能为 actor 配置信任包，并说明每个数据面上 CA 私钥存放在哪里。

## 两种规则类型，两种证书 {#s-tls-interception-two-rule-kinds-two-certificates}

两种规则类型都允许向目标主机发起 TLS 连接，区别在于谁持有这个会话。

使用 `https` 规则时，网关会终止 actor 的 TLS 会话。它出示一张为请求域名动态生成的证书，读取每一条请求，并逐条应用策略。随后它自己向真实主机发起一条 TLS 会话，并用公共根证书校验该主机 {{code}}。

使用 `tlsPassthrough` 规则时，网关只读取握手阶段中的服务器名称（SNI）。如果某条规则列出了该域名和端口，网关就直接转发原始字节，从不解密 {{code}}。

我们用 `https` 规则放行了 `example.com`，用 `tlsPassthrough` 规则放行了 `example.org`，并在 actor 内打印出从两边各自收到的证书。

```listing
title: Envoy 数据面下 https 规则对应的证书
source: capture/lab/F-egress/envoy/20-results.txt
lang: text
note: actor 内针对 example.com 运行 openssl 的输出。签发者是集群的拦截 CA。
---
issuer=CN=U7ICLCR3N66DBMBSAQNS5JHTHI
subject=
notBefore=Nov 12 10:48:04 2026 GMT
notAfter=Nov 12 11:08:04 2026 GMT
X509v3 Subject Alternative Name: critical
DNS:example.com
```

```listing
title: tlsPassthrough 规则对应的证书
source: capture/lab/F-egress/envoy/20-results.txt
lang: text
note: actor 内针对 example.org 运行 openssl 的输出。这是该站点的公共证书。
---
issuer=C=US, O=SSL Corporation, CN=Cloudflare TLS Issuing ECC CA 3
subject=CN=example.org
notBefore=Sep 26 22:05:05 2026 GMT
notAfter=Dec 25 22:13:27 2026 GMT
```

```figure
id: fig-6-4
kind: comparison
title: 谁持有 TLS 会话
claim: 使用 https 规则时 actor 与 atenet-egress 建立会话，而使用 tlsPassthrough 规则时它直接与真实主机建立会话.
caption: 每一列从 actor 向下读到目标主机。签发者名称是 openssl 在 actor 中打印出的结果。 From capture/lab/F-egress/envoy/20-results.txt and capture/lab/F-egress/agentgateway/40-supplement.txt.
```

| 问题 | `https` 规则 | `tlsPassthrough` 规则 |
|---|---|---|
| actor 看到的证书 | 由网关签发 | 目标主机的真实证书 |
| actor 需要的信任配置 | 投射进来的信任包 | 其常规根证书库 |
| 何时检查策略 | 每条请求检查一次 | 仅在握手时检查一次 |
| 凭证注入 | 支持 | 不支持 |
| 网关能否读取请求 | 能，包括请求头和请求体 | 不能 |
| 固定了服务端证书（certificate pinning）的客户端 | 失败 | 正常 |

我们的规则是：对所有需要注入凭证的主机，以及需要逐请求做决策的主机，都使用 `https`。对固定了服务端证书或自带客户端证书的客户端，则使用 `tlsPassthrough`。但要清楚你为此放弃了什么：网关只做一次决策，之后这条连接就会传输 actor 发送的任何内容。

## 为 actor 提供信任包 {#s-tls-interception-give-the-actor-the-trust-bundle}

没有信任包时，actor 内的客户端会拒绝网关签发的证书。挂上信任包后，同一条请求就能成功。

```listing
title: Envoy 数据面下使用默认证书库与使用信任包访问同一 https 主机
source: capture/lab/F-egress/envoy/40-supplement.txt
lang: console
note: 在 actor 中执行的两条 curl 命令及其结果。curl 在报错后打印的帮助文本已截去。
---
$ curl -sS -m 15 -o /dev/null -w 'code=%{http_code} verify=%{ssl_verify_result}\n' https://example.com/
exit=60
code=000 verify=20
…
stderr: curl: (60) SSL certificate problem: unable to get local issuer certificate
…
$ curl -sS -m 15 -o /dev/null -w 'code=%{http_code} verify=%{ssl_verify_result} http=%{http_version}\n' --cacert /run/ate/egress-trust-bundle/trust-bundle.pem https://example.com/
exit=0
code=200 verify=0 http=2
```

**信任包（Trust bundle）：** Substrate 投射进 actor 的一个文件，包含集群的拦截 CA 以及一组公共根证书。你可以在 ActorTemplate 中通过 `systemInfo` 卷来声明它。

```listing
title: 投射信任包的卷配置
source: capture/lab/F-egress/envoy/shell-template.yaml
lang: yaml
note: 我们测试用 actor 的 ActorTemplate 中的 volumes 字段。容器将 system-info 挂载在 /run/ate。
---
volumes:
- name: system-info
  systemInfo:
    dataSources:
    - trustBundle:
        names:
        - egress-mitm.ate.dev
        - system-roots.ate.dev
        path: egress-trust-bundle/trust-bundle.pem
```

第一个名称是拦截 CA。第二个是公共根证书集合，因此这一个文件即可同时服务于被拦截主机和透传主机。我们的信任包包含 149 张证书，大小为 222,672 字节。

大多数客户端不会主动读取这个路径。在我们的运行中，把 `SSL_CERT_FILE` 设为该路径就足以让 curl 正常工作。其他运行时会读取不同的环境变量，例如 Python requests 读取 `REQUESTS_CA_BUNDLE`，Node.js 读取 `NODE_EXTRA_CA_CERTS` {{docs}}。请把它们设置在模板的 `env` 中，而不是写在智能体提示词里。

不要把信任包打进容器镜像。CA 会轮换，投射文件会自动跟进轮换，而镜像里的副本不会 {{docs}}。

## 两种数据面的叶证书各不相同 {#s-tls-interception-the-leaf-certificate-differs-between-the-dataplanes}

两种数据面用同一个 CA 签发证书，但签出的叶证书看起来并不一样。

| 签发证书的字段 | Envoy 数据面 | agentgateway 数据面 |
|---|---|---|
| Subject | 空 | `CN=example.com` |
| 主题备用名称（SAN） | `DNS:example.com`，标记为 critical | `DNS:example.com` |
| 生效时间 | 请求发起前 5 分钟 | 1975 年 1 月 1 日 |
| 过期时间 | 生效后 20 分钟 | 4096 年 1 月 1 日 |
| 网关发送的证书链 | 仅叶证书 | 叶证书加 CA 证书 |
| 缺少信任包时的 curl 报错 | `unable to get local issuer certificate` | `self-signed certificate in certificate chain` |

在 Envoy 上，由一个独立进程按 `--leaf-cert-ttl=15m` 签发每张叶证书，并将起始时间回拨 5 分钟。在 agentgateway 上，叶证书有效期长达 2,121 年。

对客户端来说，两者都能正常工作。对你来说，这个差异会改变两件事。第一，缺少信任包时的报错文本不同，排障时要同时检索这两段文字。第二，不要编写断言叶证书具体字段的测试，因为切换数据面会让上表的每一行都发生变化。

我们更倾向于 Envoy 叶证书的短有效期。有效期长达数个世纪的叶证书会让 CA 成为唯一控制点：一旦 CA 私钥泄露，轮换 CA 是阻止伪造证书的唯一办法。

## CA 私钥存放在哪里 {#s-tls-interception-where-the-ca-private-key-lives}

拦截 CA 对应 `ate-system` 命名空间中的 Secret `egress-mitm-ca-pool`。谁掌握了它的私钥，就能对信任该信任包的每一个 actor 出示任意主机的受信任证书。因此，这个私钥挂载在哪里，比叶证书的任何字段都更重要。

在 Envoy 数据面上，`atenet-egress` Pod 包含三个容器。私钥只挂载在其中一个容器 `sdsmint` 里，该容器仅监听一个 Unix socket，不开放任何网络端口。Envoy 通过 Unix socket 向它请求证书。负责解析 actor 流量的进程从未持有过私钥。

```listing
title: Envoy 数据面下持有私钥的容器
source: capture/lab/G-dataplane/envoy/03-containers-atenet-egress.tsv
lang: text
note: sdsmint 容器的启动命令。镜像名及其他列已截去。
---
sdsmint --uds-path=/var/run/sdsmint/sdsmint.sock --ca-pool-path=/run/ca-state/mitm-pool.json --leaf-cert-ttl=15m --log-level=info …
```

在 agentgateway 数据面上，该 Pod 只有一个容器，私钥就挂载在这个容器里。

```listing
title: agentgateway 配置中的私钥
source: capture/lab/G-dataplane/agentgateway/10-atenet-egress-agentgateway-substrate-config.yaml
lang: yaml
note: 拦截 TLS 的监听器配置中的四行。egress-mitm 卷来自 Secret egress-mitm-ca-pool。
---
tls:
  mode: dynamicCa
  cert: /run/egress-mitm/tls.crt
  key: /run/egress-mitm/tls.key
```

同一个进程既接受所有 actor 的连接、解析它们的请求，又持有签名私钥。在我们的安装中，该容器也没有配置 `securityContext`。相比之下，`envoy` 容器丢弃了全部 capabilities，并以非 root 用户运行。

我们目前并不知道有哪种攻击能通过 agentgateway 读出私钥。我们关注的是如果将来出现漏洞，损失范围有多大。在 Envoy 上，代理中的内存泄露漏洞会暴露流量；而在 agentgateway 上，同类漏洞会暴露整个 CA。无论使用哪种数据面，都要严格限制谁能读取 `ate-system` 中的 Secret，因为底层的 Secret 是同一个。

## 网关信任哪些上游证书 {#s-tls-interception-which-upstream-certificates-the-gateway-trusts}

TLS 拦截包含第二段 TLS 连接，即从网关到真实主机。actor 通过信任包信任网关，而网关必须自行信任目标主机。在两种数据面上，网关都从自身容器里的同一个文件 `/etc/ssl/certs/ca-certificates.crt` 读取根证书。agentgateway 配置将该文件命名为 `backendTLS.root`，Envoy 配置将其命名为 `trusted_ca`。Substrate v1.0.0 既没有提供命令行标志，也没有文档化的设置来追加额外的上游 CA。

因此，使用私有 CA 证书的主机在 `https` 规则下会失败。我们在集群中运行了一个使用此类证书的网关，并让 actor 通过 `https` 规则调用它。

**我们测量了**这一场景：在第二台 x86 服务器虚拟机（16 vCPU，23 GB）上，每个数据面各跑一次，每次 30 个请求。默认安装下，两种数据面的成功率都是 0/30。在 agentgateway 上，actor 收到 503 和响应体 `upstream connection failed`，网关日志记录了 `invalid peer certificate: UnknownIssuer`。在 Envoy 上，actor 收到 503 和 `upstream connect error or disconnect/reset before headers. reset reason: remote connection failure`，Envoy 日志记录了 `CERTIFICATE_VERIFY_FAILED`。

行之有效的修复方案是覆盖挂载这个根证书文件。我们把公共根证书和自己的私有 CA 放进同一个 ConfigMap（共 122 张证书），再挂载到 `atenet-egress` 的代理容器中。

```listing
title: 为出站网关添加私有 CA 的补丁
source: capture/lab/Q-network/i-model-gateway/43-trust-patch.json
lang: json
note: 针对 Deployment atenet-egress 的完整 JSON 补丁。在两种数据面上，容器 0 都是代理容器。
---
[
  {"op": "add", "path": "/spec/template/spec/volumes/-", "value": {"name": "extra-roots", "configMap": {"name": "egress-extra-roots"}}},
  {"op": "add", "path": "/spec/template/spec/containers/0/volumeMounts/-", "value": {"name": "extra-roots", "mountPath": "/etc/ssl/certs/ca-certificates.crt", "subPath": "ca-certificates.crt"}}
]
```

打上补丁后，相同的请求在两种数据面上都返回了 200，全部 30/30 成功。该补丁独立于安装程序，不会持久保留。在之后执行一次 `ate-setup deploy ate-system` 后，代理容器中的这个挂载就被清除了。每次运行安装程序后都需要重新应用补丁，并向该私有主机发一次测试请求确认生效。

actor 从始至终都看不到这个私有 CA。它看到的是由拦截 CA 为该主机名签发的叶证书，并用投射进来的信任包完成校验。

## 新建一条被拦截连接的开销 {#s-tls-interception-what-a-new-intercepted-connection-costs}

**我们测量了**同一台虚拟机（16 vCPU，23 GB）上访问该私有主机的开销，请求大小为 60 字节。每次请求都新建连接时，agentgateway 的中位数为 618 ms，Envoy 为 614 ms（各 n=10）。其中与拦截端点的 TLS 握手分别占了 606 ms 和 600 ms。而在单条复用连接上，中位数分别是 10.0 ms 和 11.9 ms（各 n=30）。相比之下，通过 `http` 规则访问集群内主机的新建连接开销仅为 23 到 28 ms。

可见 TLS 拦截的单次请求开销很低，但新建连接的开销很高，在两种数据面上都约为 0.6 s。如果客户端每次调用都新开一条 HTTPS 连接，每次都要付这笔时间成本。请保持长连接，或使用带连接池的客户端。我们尚未查明握手过程中具体是哪一步耗时最多。[agentgateway 与 Substrate](#s-agentgateway) 一节给出了完整对比表。

```takeaways
- 对需要凭证或逐请求检查的主机使用 `https` 规则。
- 对固定了服务端证书的客户端使用 `tlsPassthrough` 规则，并接受每条连接只检查一次策略。
- 为配置了 `https` 规则的每个 ActorTemplate 添加 `systemInfo` 信任包卷。
- 在模板中将 `SSL_CERT_FILE` 及对应运行时所需的环境变量指向信任包路径。
- 切勿把信任包复制进容器镜像。
- 选择数据面时，把 CA 私钥的存放位置纳入考量。
- 将你的私有 CA 挂载覆盖到 `atenet-egress` 的根证书文件上，并在每次运行安装程序后重新应用。
- 在 `https` 规则下复用 HTTPS 连接，因为每次新建连接大约要消耗 0.6 s。
```

Sources: capture/lab/F-egress/envoy/20-results.txt, capture/lab/F-egress/envoy/40-supplement.txt, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/F-egress/agentgateway/40-supplement.txt, capture/lab/F-egress/envoy/shell-template.yaml, capture/lab/F-egress/envoy/05-template.yaml, capture/lab/G-dataplane/envoy/03-containers-atenet-egress.tsv, capture/lab/G-dataplane/envoy/04-volumes-atenet-egress.json, capture/lab/G-dataplane/envoy/05-sec-res-atenet-egress.json, capture/lab/G-dataplane/agentgateway/03-containers-atenet-egress.tsv, capture/lab/G-dataplane/agentgateway/04-volumes-atenet-egress.json, capture/lab/G-dataplane/agentgateway/05-sec-res-atenet-egress.json, capture/lab/G-dataplane/agentgateway/10-atenet-egress-agentgateway-substrate-config.yaml, capture/lab/G-dataplane/envoy/10-atenet-egress.yaml, capture/lab/Q-network/i-model-gateway/40-egress-agentgateway-config.yaml, capture/lab/Q-network/i-model-gateway/41-egress-503-line.log, capture/lab/Q-network/i-model-gateway/44-envoy-egress-503.excerpt.log, capture/lab/Q-network/i-model-gateway/20-results-agentgateway.txt, capture/lab/Q-network/i-model-gateway/20-results-envoy.txt, capture/lab/Q-network/i-model-gateway/31-latency-agentgateway.tsv, capture/lab/Q-network/i-model-gateway/31-latency-envoy.tsv, capture/lab/Q-network/i-model-gateway/43-trust-patch.json, capture/lab/Q-network/i-model-gateway/43-trust-patch.log, capture/lab/Q-network/i-model-gateway/45-trust-patch-envoy.log, capture/lab/Q-network/i-model-gateway/31-latency-agentgateway-private-ca-trusted.tsv, capture/lab/Q-network/i-model-gateway/31-latency-envoy-private-ca-trusted.tsv, capture/lab/Q-network/i-model-gateway/51-connection-cost-agentgateway.tsv, capture/lab/Q-network/i-model-gateway/51-connection-cost-envoy-private-ca-trusted.tsv, capture/lab/Q-network/00-dataplane-switch-to-agentgateway/17-after-rerun-rust-log-and-roots.json, capture/lab/Q-network/00-dataplane-switch-to-envoy/15-egress-mounts-after-switch.json, capture/lab/summary/network-x86.json, manifests/ate-install/atenet-egress.yaml, manifests/ate-install/components/agentgateway-egress/kustomization.yaml, api/ateapi/v1/ateapi.proto, docs/guides/egress-trust-bundle.md and docs/guides/network-egress.md at v1.0.0.
