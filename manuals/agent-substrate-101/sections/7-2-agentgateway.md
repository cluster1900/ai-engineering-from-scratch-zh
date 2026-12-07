# agentgateway 与 Substrate

> agentgateway 可以作为 Substrate 的数据面、kagent 发行版内置的数据面，或部署在出站规则之后的独立网关，而只有第三种位置才能选择模型和工具。

一位同事告诉你，所有智能体流量都经过 agentgateway，因此你可以限制智能体调用哪些模型。前半句在某些集群里成立，后半句则取决于 agentgateway 位于请求路径的哪个位置。它可以处在三个不同位置，每个位置负责的决策各不相同。

读完本节后，你能分辨 agentgateway 在集群中所处的位置。你也能说明 Substrate 出站策略的表达能力边界，以及何时需要在其后再部署第二个网关。

```figure
id: fig-7-2
kind: flow
title: agentgateway 的三种部署位置
claim: 在位置 A 和位置 B 中 agentgateway 负责执行 Substrate 策略，只有在位置 C 中它才会解析模型与工具流量.
caption: 每一行代表一条请求路径，从左到右读。靛蓝色方框表示 Substrate 数据面。每行下方的粗体字说明 agentgateway 在该位置负责的决策。虚线方框表示由你自行部署的网关。 From capture/lab/G-dataplane, capture/lab/K-kagent, capture/lab/summary/network-x86.json, and the agentgateway source at v1.7.0.
```

| 位置 | 由谁安装 | 它负责决策什么 | 我们实测的内容 |
|---|---|---|---|
| A. Substrate 的数据面 | 你，通过一条 `ate-setup` 标志 | 入站身份认证、出站策略、凭证注入 | 与 Envoy 的完整对比 |
| B. kagent 发行版中的数据面 | kagent 安装程序 | 与位置 A 相同 | 通过它跑了 98 轮 kagent 对话 |
| C. 出站规则之后的模型或 MCP 网关 | 你，作为独立工作负载部署 | 模型选择、工具控制、预算配额 | 在两种数据面上通过 TLS 连接带两个模拟模型的模型网关 |

## 位置 A：Substrate 的数据面 {#s-agentgateway-place-a-the-dataplane-of-substrate}

Substrate 在每条请求路径中都有两个代理：负责入站的 `atenet-router` 和负责出站的 `atenet-egress`。两者默认使用 Envoy 二进制。向 `ate-setup` 传入 `--atenet-dataplane=agentgateway`，两者就会改用 agentgateway {{code}}。

我们用这个标志将一个运行中的集群从 Envoy 原地切换成了 agentgateway。命令耗时 32 s，退出码为 0，无需重建集群。

**我们测量了**一台 x86 服务器虚拟机（16 vCPU，23 GB）上两种数据面的空闲内存，各采样一次。使用 agentgateway 时，router 和出站网关合计 2 个容器共占约 38 MB；使用 Envoy 时，5 个容器共占约 91 MB。

我们的简短评估包含四点。

- **更轻量。** 两个容器干了五个容器的活，空闲内存不到一半。
- **严格校验入站客户端。** 未带证书的客户端收到 TLS 警报 `certificate required`，带允许身份的客户端得到 200。
- **拦截 CA 私钥位于数据面容器内。** 在 Envoy 方案中，只有独立的 sidecar 容器持有该私钥。
- **出站网关默认以 debug 级别输出日志。** 它会打印每条请求的请求头。注入的真实凭证从未出现在日志里，但 actor 自己设置的自定义请求头会以明文写入日志。

如果每节点的内存占用对你很关键，可以选择 agentgateway。上线生产前，请调低日志级别，并确认你是否接受将 CA 私钥放在代理容器中。[数据面的选择](#s-the-dataplane-choice)一节给出了逐行完整对比。

日志级别由出站 Deployment 上的一个环境变量控制，安装程序默认设为 `debug`。

```bash
kubectl -n ate-system set env deploy/atenet-egress RUST_LOG=info
```

**我们测量了**第二台 x86 服务器虚拟机（16 vCPU，23 GB）上单次运行中每个日志级别各 100 条请求的表现，请求来自单个 actor，并带有测试用的自定义请求头和 `Authorization` 请求头。在 `debug` 级别下，网关写了 4,380 行、1,590,006 字节，其中 200 行包含自定义请求头的值。在 `info` 级别下，它写了 100 行、46,300 字节，没有任何一行包含请求头值。在 `warn` 级别下，一行未写。全部 300 条请求都返回了 200。

这项修改不会持久生效。下一次运行 `ate-setup deploy ate-system` 后，Deployment 又会恢复为 `RUST_LOG=debug`。请每次运行安装程序后重新设置，或将其纳入你的清单管理工具中。

## 位置 B：kagent 发行版内部的数据面 {#s-agentgateway-place-b-the-dataplane-inside-the-kagent-distribution}

正如[Substrate 上的 kagent 1.0](#s-kagent-on-substrate)所述，kagent 会安装它自己的 Substrate 发行版。在这个发行版中，我们见到的唯一数据面就是 agentgateway。我们的集群在 `atenet-router` 和 `atenet-egress` 中均运行 agentgateway v1.7.0 {{run}}。kagent 安装程序传给 Substrate chart 的配置值里没有指定数据面的选项 {{kagent}}，且 chart 本身不在 kagent 仓库中，因此我们无法确认其中是否存在 Envoy 选项。

这种数据面在凭证管理上有一项特有代价：agentgateway v1.7.0 会将每份拉取到的凭证缓存 300 秒，因此轮换后的 Secret 最多需要 5 分钟才能反映到请求里 {{agentgateway}}。使用 Envoy 和内置提供方时，下一条请求就会拿到新值。

**我们测量了**第二台 x86 服务器虚拟机（16 vCPU，23 GB）上位置 A 的表现，在两种数据面上分别对同一个 Secret 做了三次变更。在 agentgateway 上，上游分别在 280.5、200.9 和 100.6 s 后看到新值；在 Envoy 上仅需 1.0、1.0 和 1.6 s。两种数据面上均无请求失败。位置 B 运行的是同一份代码，因此那里也要按同样的 5 分钟做预案。详情见[凭证注入](#s-credential-injection)。

我们在位置 B 也看到了与位置 A 相同的两项代价：出站网关以 `RUST_LOG=debug` 运行，3 分钟内产生的 4,199 行日志中有 3,376 行是 debug 日志；同时，CA 私钥挂载在同一个容器中。

我们也验证了相同的入站认证机制。没有证书的普通 Pod 无法访问任何 actor。

```listing
title: kagent 发行版的 router 拒绝无证书 Pod
source: capture/lab/K-kagent/parallel/ingress-probe.txt
lang: text
note: 探测从 default 命名空间中的一个 Pod 发起。该命名空间的另外三行探测已截去。
---
from namespace default:
http://atenet-router.ate-system.svc:80/ code=000 curl_exit=7 Failed to connect to atenet-router.ate-system.svc port 80 after 3 ms: Could not connect to server
http://atenet-router.ate-system.svc:8081/ code=000 curl_exit=7 Failed to connect to atenet-router.ate-system.svc port 8081 after 2 ms: Could not connect to server
https://atenet-router.ate-system.svc:443/ code=000 curl_exit=56 OpenSSL SSL_read: OpenSSL/3.3.2: error:0A00045C:SSL routines::tlsv13 alert certificate required, errno 0
https://atenet-router.ate-system.svc:8444/ code=000 curl_exit=56 OpenSSL SSL_read: OpenSSL/3.3.2: error:0A00045C:SSL routines::tlsv13 alert certificate required, errno 0
…
```

80 和 8081 端口直接拒绝连接，443 和 8444 端口则要求出示客户端证书。整个探测过程中，Session actor 一直停留在 `ACTOR_STATE_SUSPENDED`。

kagent 本身没有任何 agentgateway 配置。kagent 只是通过 Substrate API 为每个 actor 写入出站策略，再由数据面去执行。因此，位置 B 给 kagent 带来的策略能力与位置 A 完全相同，不多也不少。

## 位置 C：供 actor 调用的独立网关 {#s-agentgateway-place-c-a-gateway-that-actors-call}

你可能读过这样的说法：策略可以规定 actor 能调用哪些模型、工具或其他智能体。但在 v1.0.0 中，Substrate 的出站策略没有任何字段能表达这些内容。下表就是出站策略的全部能力。

| 出站策略能做到 | 出站策略做不到 |
|---|---|
| 放行精确主机名，或带单个通配符标签的主机名 | 允许或拒绝特定模型名称 |
| 放行该主机上的指定端口 | 允许或拒绝 MCP 服务器上的某个工具 |
| 选择 `http`、带拦截的 `https` 或 `tlsPassthrough` | 设置 token 预算或限流速率 |
| 用 Secret 值或 Actor JWT 替换某个请求头 | 检查提示词或模型回答内容 |

出站网关的配置文件印证了同样的边界。每条路由只挂着一个策略 `substrateEgress` 和一种后端 `dynamic`。所谓 dynamic 后端就是 actor 请求的目标主机。配置文件中既没有模型后端，也没有 MCP 路由。

```listing
title: agentgateway 出站网关的请求策略
source: capture/lab/G-dataplane/agentgateway/10-atenet-egress-agentgateway-substrate-config.yaml
lang: yaml
note: 该路由上方的监听器配置与下方的凭证提供方配置已截去。
---
…
        - backends:
          - dynamic: {}
            policies:
              backendTLS:
                root: /etc/ssl/certs/ca-certificates.crt
          policies:
            substrateEgress: &egressPolicy
…
```

作为独立产品的 agentgateway 确实能做剩下的事。它的模型网关模式可以把请求路由给不同模型供应商，并施加预算控制、负载均衡和故障转移；它的 MCP 网关模式可以联邦管理多个 MCP 服务器的工具 {{agentgateway}}。但无论在位置 A 还是位置 B，Substrate 数据面都没有启用这两种模式。

要使用这些能力，请把第二个 agentgateway 作为独立工作负载部署在出站网关之后：

1. 在集群中以模型网关或 MCP 网关模式运行一个独立的 agentgateway。
2. 编写一条只放行该网关主机名和端口的出站规则。
3. 在该规则上添加带 [Actor JWT](#s-actor-jwts) 的 `replaceHeaders` 效果，让网关知道是哪个 actor 在发起调用。
4. 配置该网关用 Substrate 的签发方（issuer）校验令牌，并在网关里编写模型和工具规则。

这样一来，actor 无法直连任何模型主机，改由第二个网关决定每个 actor 被允许调用什么。

### 我们实际运行的验证 {#s-agentgateway-what-we-ran}

我们跑通了这套设计的前两步，用的是一个不接真实模型的模型网关。该网关以普通 Deployment 形式将 agentgateway v1.7.0 部署在独立命名空间中。两个兼容 OpenAI API 的模拟后端充当两家供应商，并各自记录收到的请求。网关使用我们通过 `openssl` 自建的私有 CA 证书提供 TLS。

```listing
title: 模型网关的配置文件
source: capture/lab/Q-network/i-model-gateway/gw-tls.yaml
lang: yaml
note: 完整文件。两个密钥变量中存放的是我们编造的测试值。
---
config: {}
llm:
  port: 8443
  tls:
    cert: /tls/tls.crt
    key: /tls/tls.key
  models:
  - name: fast
    provider: openAI
    params:
      model: small-1
      hostOverride: mock-a.model-gw.svc.cluster.local:80
      apiKey: $KEY_A
  - name: smart
    provider: openAI
    params:
      model: big-1
      hostOverride: mock-b.model-gw.svc.cluster.local:80
      apiKey: $KEY_B
```

actor 配了一条指向该模型网关主机的 `https` 规则，并将请求头 `X-Lab` 替换为某个 Kubernetes Secret 的值。actor 在 `X-Lab` 和 `Authorization` 中都发送占位符，并请求调用 `fast` 模型。

```listing
title: 从 actor 经出站网关发往模型网关的一条请求
source: capture/lab/Q-network/i-model-gateway/20-results-agentgateway-private-ca-trusted.txt
lang: console
note: agentgateway 数据面上的一条正常请求，以及请求未知模型名称时的响应。两者之间的请求已截去。所有密钥值均为我们编造的测试值。
---
$ curl -sS -m 15 --cacert /run/ate/egress-trust-bundle/trust-bundle.pem -w '\ncode=%{http_code} t=%{time_total} verify=%{ssl_verify_result}\n' -H 'content-type: application/json' -H 'Authorization: Bearer placeholder-from-actor' -H 'X-Lab: placeholder-from-actor' -d '{"model":"fast","messages":[{"role":"user","content":"hi"}]}' https://modelgw.model-gw.svc.cluster.local/v1/chat/completions
exit=0
{"model":"small-1","usage":{"prompt_tokens":1,"completion_tokens":1,"total_tokens":2},"choices":[{"message":{"content":"served_by=backend-a model=small-1 authorization=Bearer provider-key-for-backend-a x_lab=lab-gw-client-credential-1794488723","role":"assistant"},"index":0,"finish_reason":"stop"}],"id":"chatcmpl-lab","object":"chat.completion","created":1794488852}
code=200 t=0.744791 verify=0
…
{"error":{"message":"Model not found","type":"invalid_request_error","code":"model_not_found"}}
code=404
```

**我们测量了**这条路径在第二台 x86 服务器虚拟机（16 vCPU，23 GB）上的表现，每个数据面各测一次。后端 `mock-a` 收到了模型名 `small-1`、模型网关的供应商密钥，以及放在 `X-Lab` 中的 Secret 值。请求 `"model":"smart"` 时，后端 `mock-b` 收到了 `big-1` 和第二个供应商密钥。actor 发出的占位符没有出现在任何后端日志中（0 行）。请求 `"model":"other"` 时，模型网关返回了 404 和 `model_not_found`。

由此可见，由模型网关负责选择模型，而不是出站策略。整条路径上有两把密钥，actor 一把都没发过。因为我们的模拟后端在响应中把两者都打印了出来，actor 才得以读到它们；真实后端绝不能把凭证回显在响应里。

出站网关负责注入标识调用方的请求头，而模型网关会用自己的供应商密钥覆写 `Authorization`。因此，用于向模型网关鉴权的凭证必须通过另一个请求头传递。在模型网关上用 Actor JWT 做客户端认证的测试计划放在下一版。

**私有 CA 最初是失败的。** 默认安装下，走 `https` 规则的请求在两种数据面上都返回 503。原因是出站网关依据自身容器的系统根证书校验上游证书，并不认识我们自建的 CA。[TLS 拦截](#s-tls-interception)一节列出了对应的两段报错和修复补丁，且重新运行安装程序后会清除该补丁。

**我们测量了**同台虚拟机（16 vCPU，23 GB）上各路径的中位延迟（n=30 或 n=10）。请求体大小为 60 字节，响应体约 250 字节。

| 路径 | 每次请求新建连接 | 单条复用连接 |
|---|---|---|
| 普通 Pod 直连模拟后端，不经出站网关 | 4.2 到 4.4 ms | 未测 |
| 普通 Pod 经 TLS 模型网关 | 14.7 到 14.9 ms | 未测 |
| actor 经出站网关（`http` 规则）到模拟后端 | 22.8 到 27.5 ms | agentgateway 为 9.2 ms，Envoy 为 4.4 ms |
| actor 经出站网关（`https` 规则）到 TLS 模型网关 | agentgateway 为 618 与 690 ms，Envoy 为 614 ms | agentgateway 为 10.0 ms，Envoy 为 11.9 ms |

架构设计最应关注最后一行。在 `https` 规则下，每次新建连接在两种数据面上都要耗费约 0.6 s，其中绝大部分花在与拦截端点的 TLS 握手上：agentgateway 的 618 ms 中占 606 ms，Envoy 的 614 ms 中占 600 ms。而在复用连接上，同样的请求只需 10 到 12 ms。如果智能体每次调模型都新建一条 HTTPS 连接，每次都要多等 0.6 s。请在 actor 生命周期内复用同一个带连接池的客户端。

测试期间同台虚拟机上还有第二个集群在跑节点测试，因此几毫秒的差异可以视为噪声。我们尚未查清握手中那 0.6 s 具体花在哪一步。该项排查、接入真实模型主机、流式响应以及 MCP 网关测试，均计划放在下一版。

出站网关的三条限制同样适用于这套设计，且每一条都在前面对应章节中有实测证据：

- 网关只在请求已经包含目标请求头时才会执行替换，未带 `authorization` 请求头的请求会被原样放行。详见[凭证注入](#s-credential-injection)。
- WebSocket 升级请求会返回 403，因此出站网关后面的网关必须使用普通 HTTP 请求或流式 HTTP 响应。详见[EgressPolicy 与默认拒绝](#s-egresspolicy-and-default-deny)。
- 删除规则不会关闭正在流式传输的响应或透传连接，但复用的 HTTP 连接会在下一条请求时被拒绝。详见[数据面的选择](#s-the-dataplane-choice)。

```takeaways
- 在对外承诺能做到什么策略管控前，先弄清 agentgateway 在集群中的部署位置。
- 用 Substrate 出站策略管控主机名、端口、TLS 模式和单个凭证请求头。
- 要按模型或工具做路由与管控，请在一条出站规则之后部署第二个网关。
- 上线生产前把 `atenet-egress` 的环境变量设为 `RUST_LOG=info`，且每次运行安装程序后重新设置。
- 发起模型调用时复用单条 HTTPS 连接，因为每新建一条被拦截连接要花费 0.6 s。
- 调用私有网关之前，先把私有 CA 追加挂载到出站容器的根证书文件里。
- 切换运行中集群的数据面之前，先阅读第 6.6 节。
```

Sources: capture/lab/G-dataplane/01-switch-in-place/11-timing.txt, capture/lab/G-dataplane/agentgateway/13-crictl-stats-atenet.txt, capture/lab/G-dataplane/envoy/13-crictl-stats-atenet.txt, capture/lab/G-dataplane/agentgateway/ingress-auth/10-results.txt, capture/lab/G-dataplane/agentgateway/04-volumes-atenet-egress.json, capture/lab/G-dataplane/agentgateway/10-atenet-egress-agentgateway-substrate-config.yaml, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/F-egress/agentgateway/50-custom-header.txt, capture/lab/F-egress/envoy/20-results.txt, capture/lab/K-kagent/inventory/images.tsv, capture/lab/K-kagent/inventory/deploy-atenet-egress.yaml, capture/lab/K-kagent/parallel/ingress-probe.txt, capture/lab/K-kagent/session1/egress-policy-actor.yaml, capture/lab/K-kagent/session1/mock.log, capture/lab/Q-network/i-model-gateway/gw-tls.yaml, capture/lab/Q-network/i-model-gateway/Pgw.yaml, capture/lab/Q-network/i-model-gateway/20-results-agentgateway-private-ca-trusted.txt, capture/lab/Q-network/i-model-gateway/20-results-envoy-private-ca-trusted.txt, capture/lab/Q-network/i-model-gateway/23-mock-a-received-agentgateway-private-ca-trusted.log, capture/lab/Q-network/i-model-gateway/24-marker-counts-agentgateway-private-ca-trusted.txt, capture/lab/Q-network/i-model-gateway/31-latency-agentgateway-private-ca-trusted.tsv, capture/lab/Q-network/i-model-gateway/31-latency-envoy-private-ca-trusted.tsv, capture/lab/Q-network/i-model-gateway/51-connection-cost-agentgateway.tsv, capture/lab/Q-network/i-model-gateway/51-connection-cost-envoy-private-ca-trusted.tsv, capture/lab/Q-network/j-log-level/10-volume.tsv, capture/lab/Q-network/00-dataplane-switch-to-agentgateway/17-after-rerun-rust-log-and-roots.json, capture/lab/Q-network/l-credential-rotation/agentgateway/20-rotations.tsv, capture/lab/Q-network/l-credential-rotation/envoy/20-rotations.tsv, capture/lab/summary/network-x86.json, capture/lab/summary/rotation-x86.json; Agent Substrate v1.0.0 source: cmd/atenet/internal/router/config.go, cmd/ate-setup/commands.md, manifests/ate-install/agentgateway; agentgateway v1.7.0 source: README.md, crates/agentgateway/src/http/substrate (README.md, egress.rs); kagent v1.0.0 Substrate distribution charts.
