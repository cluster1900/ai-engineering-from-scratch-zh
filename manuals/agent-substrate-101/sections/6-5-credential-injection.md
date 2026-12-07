# 凭证注入

> 网关会用 actor 从未持有过的密钥替换占位符请求头，但如果上游服务把收到的请求头原样返回，该密钥就会泄露回 actor。

智能体需要 API 密钥来调用模型或代码托管平台，同时它还会运行由模型编写的代码。Substrate 每次挂起时都可能将沙箱的内存和文件复制到对象存储中。你显然不希望密钥留在沙箱里、环境变量里或快照里。

读完本节后，你能编写注入凭证的规则，并授予某个 atespace 访问 Kubernetes Secret 的权限。你也能列出替换失败的各种情况，以及密钥会触达 actor 的那一种情形。

## 单次请求中的替换过程 {#s-credential-injection-the-swap-in-one-request}

凭证注入是 `http` 或 `https` 规则上的一种效果（effect）。规则指明一个请求头和一个密钥。actor 发送带有任意值的该请求头，网关会在请求离开集群之前覆盖其值。

**占位符请求头（Placeholder header）：** actor 发送的、携带非密钥值的请求头，例如 `Authorization: placeholder-from-actor`。它的出现用于触发替换，其本身的值会被丢弃。

下面是我们测试中使用的规则文件。它配置了三个请求头，以便一次请求就能演练所有结果。

```listing
title: 包含三个凭证请求头的一条规则
source: capture/lab/F-egress/envoy/P4.yaml
lang: yaml
note: 完整的规则文件。只有第一个请求头指向已授权命名空间中实际存在的 Secret。
---
rules:
- http:
    hostnames: ["whoami.egress-target.svc.cluster.local"]
    effects:
      replaceHeaders:
      - header: Authorization
        prefix: "Bearer "
        credentialUri: ate-secret://k8s.io/default/cred-ns/api-token/token
      - header: X-Other-Token
        credentialUri: ate-secret://k8s.io/default/cred-ns-not-granted/api-token/token
      - header: X-Missing-Token
        credentialUri: ate-secret://k8s.io/default/cred-ns/does-not-exist/token
```

每个条目都包含一个 `header`、一个可选的 `prefix`，以及一个来源：`credentialUri`，或[第 5.3 节](#s-actor-jwts)介绍的 `actorJwt`。每条规则最多支持 16 个条目 {{code}}。

我们测试中的上游服务会打印收到的每一条请求。actor 发送的是占位符，而实际到达上游的是以下内容。

```listing
title: 上游实际收到的请求
source: capture/lab/F-egress/envoy/20-results.txt
lang: console
note: 在 actor 中执行的命令及响应中匹配的行。该上游服务会原样回显它收到的请求。
---
$ curl -sS -m 8 -i -H 'Authorization: placeholder-from-actor' http://whoami.egress-target.svc.cluster.local/ | grep -i -E 'HTTP/|authorization|x-forwarded|RemoteAddr|egress'
…
HTTP/1.1 200 OK
RemoteAddr: 10.244.0.22:36554
GET / HTTP/1.1
Host: whoami.egress-target.svc.cluster.local
Authorization: Bearer lab-granted-marker-1794480266
```

```figure
id: fig-6-5
kind: sequence
title: 携带占位符请求头的一次请求
claim: 密钥从 Kubernetes Secret 流向 atenet-egress 再传给上游，只有上游将其发回时密钥才会进入 actor.
caption: 从上往下读。每个带有该请求头的请求都会执行第 2 步和第 3 步。第 6 步是我们的测试上游所造成的泄露。 From capture/lab/F-egress/envoy/20-results.txt and capture/lab/F-egress/envoy/P4.yaml.
```

actor 的环境变量里没有任何密钥。我们列出了全部环境变量，并搜索了 `/run`、`/etc` 和 `/tmp`，均未匹配到密钥值。从未进入过沙箱的密钥，自然也不会出现在它的快照中。

我们的测试用的是指向集群内 Service 的 `http` 规则。使用 `http` 时，凭证会以明文离开网关 {{code}}。面对真实的外部 API，请把该效果配置在 `https` 规则上。

## `ate-secret://` 引用与内置凭证提供方 {#s-credential-injection-the-ate-secret-reference-and-the-bundled-provider}

**凭证提供方（Credential provider）：** 将凭证引用解析为密钥值的 gRPC 服务。网关根据引用的主机部分选择提供方，并将该引用连同 actor 身份发送给它 {{code}}。由提供方决定这个 actor 是否有权获取该密钥。

当传入 `--credential-provider='{"name":"k8s.io"}'` 时，Substrate v1.0.0 会安装一个内置提供方。它以 `ate-system` 命名空间中的 Deployment `k8s-credential-provider` 运行，用于读取 Kubernetes Secret。其引用格式如下：

```text
ate-secret://k8s.io/default/<namespace>/<secret>/<key>
```

提供方对每次调用都实时读取 Secret，自身不留副本 {{code}}。轮换后的 Secret 多快生效取决于数据面，因为由网关决定多久调用一次提供方。

| 数据面 | 网关的行为 | 轮换后的 Secret 何时生效 |
|---|---|---|
| Envoy | 对每个携带该请求头的请求都调用提供方，不保留缓存 {{code}}。 | 下一条请求，或再下一条：我们在运行中测得 1.0 到 1.6 s |
| agentgateway v1.7.0 | 按单个 actor 和单个引用，将拉取到的凭证缓存 300 秒。`ate-setup` 不会设置其他值 {{agentgateway}}。 | 等这 300 秒剩余时间走完：我们在运行中测得 100.6 到 280.5 s |

agentgateway 这一行适用于所有 kagent 安装，因为该发行版默认使用 agentgateway。我们先从源码中读到了这两行的机制，随后又做了实测验证。

**我们测量了**两种数据面上同一个 Secret 的三次变更，测试环境为第二台 x86 服务器虚拟机（16 vCPU，23 GB）。一个运行中的 actor 配置了一条带注入效果的 `http` 规则，大约每秒向集群内的回显服务发送一次请求。我们记录了该服务首次看到每个新值的时刻。

**我们测得**同台虚拟机（16 vCPU，23 GB）上每个数据面 n=3 次变更的延迟如下。在 agentgateway 上，延迟分别为 280.5、200.9 和 100.6 s，期间仍有 233、168 和 84 条请求携带旧值。在 Envoy 上，延迟分别为 1.0、1.0 和 1.6 s，全程只有 1 条请求携带旧值。两种数据面在总共 759 条和 275 条请求中均未发生失败。

```listing
title: agentgateway 上 Secret 的三次变更
source: capture/lab/Q-network/l-credential-rotation/agentgateway/20-rotations.tsv
lang: text
note: 该文件的完整表格。前三列为变更序号、变更前等待秒数和变更时间戳。第四列为上游首次见到新值的时间戳。后两列为延迟秒数以及变更后仍携带旧值的请求数。
---
rotation	wait_before_s	secret_changed_epoch	first_seen_epoch	lag_s	old_values_after_change
1	5	1794493351.752	1794493632.272	280.5	233
2	100	1794493732.380	1794493933.328	200.9	168
3	200	1794494133.509	1794494234.122	100.6	84
```

```figure
id: fig-6-5b
kind: chart
title: 凭证变更后上游看到新值所用的秒数
claim: 变更后的 Secret 在 Envoy 上经 1.0 到 1.6 s 到达上游，而在 agentgateway 上需要 100.6 到 280.5 s.
caption: 按三次变更从左到右读每条折线。时间轴为对数刻度。实线表示 agentgateway，虚线表示 Envoy，玫瑰色线标记 300 s。 From capture/lab/summary/rotation-x86.json.
```

agentgateway 上的三个延迟数值并非随机。上游三次首次看到新值的时刻彼此恰好相隔 301 s。这说明网关每当缓存满 300 s 才会重新拉取凭证。变更后的延迟就是距离下一个到期时刻的剩余时间，可以是 0 到约 300 s 之间的任意值。在 Envoy 上，我们的探测脚本每秒只发一条请求，因此无法给出低于 1 s 的精确延迟。

在变更过渡期间，上游看到的要么是旧值，要么是新值，从未出现空请求头，也从未收到 actor 发送的占位符，所以没有任何请求失败。但这也意味着，在 agentgateway 上，被吊销的密钥最多还能继续使用 5 分钟。如需立即中止其使用，必须在服务端上游同步吊销旧密钥。而在常规无事故轮换时，变更后应让旧密钥在上游继续有效 5 分钟。

我们只测试了单个 Secret 和单个 actor。重启 `atenet-egress` 是否会强制立即重新拉取，留待下一版测试。

在 Envoy 上，代价是每条携带该请求头的请求都会触发一次对提供方的调用和一次对 Kubernetes API 的读取。在 agentgateway 上，绝大多数请求都不必调用提供方。

提供方启动时默认没有任何访问权限。ConfigMap `k8s-credential-provider-namespace-policy` 负责将每个 atespace 映射到允许其 actor 使用 Secret 的命名空间。安装时该配置默认为空。

```listing
title: 为单个 atespace 配置授权
source: capture/lab/F-egress/envoy/provider-policy.yaml
lang: yaml
note: 该 ConfigMap 中 namespace-policy.yaml 键的完整内容。
---
policies:
- atespace: lab-f
  allowedNamespaces:
  - cred-ns
```

提供方仅在启动时读取一次该文件 {{docs}}。我们修改后重启了 Deployment，授权随即生效。注意这项授权粒度较粗：该 atespace 下的每一个 actor 都能引用目标命名空间中的任意 Secret。请专门划出一个命名空间，只存放允许智能体使用的 Secret。

安装程序的帮助文本声称凭证提供方必须配合 Envoy 数据面使用。但我们在实测中看到，安装程序接受在 agentgateway 下启用 `k8s.io`，且两种数据面的注入效果完全一致。

## 替换不会发生的情况 {#s-credential-injection-when-the-swap-does-not-happen}

| actor 发送的内容 | 引用指向的目标 | Envoy 数据面 | agentgateway 数据面 |
|---|---|---|---|
| 带占位符的 `Authorization` | 已授权命名空间中的 Secret | `200`，上游收到真实密钥 | `200`，上游收到真实密钥 |
| 带占位符的 `X-Other-Token` | 未授权命名空间中的 Secret | `403`，`egress denied` | `403`，`actor egress policy denied` |
| 带占位符的 `X-Missing-Token` | 不存在的 Secret | `403`，`egress denied` | `403`，`actor egress policy denied` |
| 未带任何凭证请求头 | 任意 | `200`，请求原样放行 | `200`，请求原样放行 |

这两种 `403` 情况刻意返回了完全相同的响应体，防止调用方通过响应差异探测哪些 Secret 存在 {{code}}。同样地，排障时你也无法从报错区分二者，必须手动核对命名空间授权与 Secret 名称。

最后一行需要格外留心。只有当请求中存在该请求头时，替换效果才会执行。如果没有这个请求头，网关什么都不会拉取，而是把请求原样转发出去。由于目标主机本身仍在放行列表内，请求就会不带任何凭证地抵达上游。

```listing
title: 不带请求头的同一条请求
source: capture/lab/F-egress/envoy/20-results.txt
lang: console
note: 命令与匹配的响应行。返回结果中没有 Authorization 行，因为上游根本没收到它。
---
$ curl -sS -m 8 -i http://whoami.egress-target.svc.cluster.local/ | grep -i -E 'HTTP/|authorization'
…
HTTP/1.1 200 OK
GET / HTTP/1.1
```

在实际使用中，这往往表现为 API 返回 `401`，而不是网关报错。像在 shell 里直接运行 `wget` 这类自行构造请求的工具，因为没带占位符请求头，就不会获得凭证注入。我们在 kagent 运行中就遇到了这一幕：从 actor 里执行的 `wget` 到达模型主机时只带了三个常规请求头，没有 `authorization`。

## 回显请求头的上游 {#s-credential-injection-the-upstream-that-returns-headers}

回头看本节的第二个代码清单。actor 执行了那条 `curl`，返回的响应体里赫然写着 `Authorization: Bearer lab-granted-marker-1794480266`。因为我们的测试上游会把收到的请求原样返回给发送方，actor 就这样读到了它从未被授予的密钥。

网关无法阻止这种行为。它能控制出站请求，却控制不了上游怎么处理它。由此得出一条你必须遵守的原则：凭证的保密程度，取决于其规则所放行主机的可信程度。

- 明确写出真正拥有该凭证的精确主机名，切勿把凭证挂在 hostname 包含 `*` 的规则上。
- 不要把凭证挂在 actor 能借以回显请求头的主机上，例如调试端点或请求检查服务。
- 为智能体分配 API 所允许的最小权限范围的凭证，并在安全评估中假定智能体可能获知它。

在我们的运行中，日志保持干净。无论哪种数据面，网关和提供方的日志里都没有出现注入后的真实密钥。agentgateway 出站 Pod 默认以 `RUST_LOG=debug` 运行并打印每条请求的请求头，它把 `authorization` 打印为 `Sensitive`；对于注入的 `X-Api-Key`，它只打印了 actor 发来的占位符，从未打印真实密钥。但要注意，actor 自己放在自定义请求头里的明文值会被原样打进该日志。

## kagent 如何使用凭证注入 {#s-credential-injection-what-kagent-does-with-it}

kagent 使用这项机制管理模型密钥，因此你不必手写规则。kagent 会为每个 Session 编写一条策略，其中包含一条指向 ModelConfig 所配模型主机的规则。

```listing
title: kagent 生成的模型规则
source: capture/lab/K-kagent/session1/egress-policy-actor.yaml
lang: yaml
note: 单个会话 actor 策略中三条规则里的第二条。
---
- http:
    effects:
      replaceHeaders:
      - credentialUri: ate-secret://k8s.io/default/kagent/kagent-openai/OPENAI_API_KEY
        header: authorization
        prefix: 'Bearer '
    hostnames:
    - mock-llm.kagent.svc.cluster.local
    ports:
      numbers:
      - 8080
```

kagent 还在 actor 的环境变量中设置了 `OPENAI_API_KEY=kagent-credential-injected`。模型客户端读取该变量并把它放进 `authorization` 请求头，充当占位符。我们的模拟模型服务器在全部 10/10 次调用中都收到了我们编造的测试值 `Bearer sk-mock-not-a-real-key`。

我们这次是在集群内通过 HTTP 对接模拟模型运行 kagent 的。通过 HTTPS 对接真实模型主机的测试计划放在下一版。[第 7.1 节](#s-kagent-on-substrate)展示了该策略的其余部分。

```takeaways
- 对集群外的任意主机，请把凭证注入效果配置在 `https` 规则上。
- 为每个 atespace 仅授权一个命名空间，且该命名空间里只存放供智能体使用的 Secret。
- 修改命名空间授权后，重启 `k8s-credential-provider`。
- 使用 agentgateway 数据面时，轮换密钥后让旧密钥在上游继续有效 5 分钟。
- 若密钥泄露，也必须在服务端上游吊销它，因为 agentgateway 最多还会继续发送它 5 分钟。
- 确保每个客户端都发送占位符请求头，遇到上游 `401` 时优先排查是否漏发了占位符。
- 在携带凭证的规则里写明精确主机名，绝不要使用 `*`。
- 只要上游会回显请求头，就应假定智能体能够获取该凭证。
```

Sources: capture/lab/F-egress/envoy/20-results.txt, capture/lab/F-egress/envoy/P4.yaml, capture/lab/F-egress/envoy/policy-f-main-P4-live.yaml, capture/lab/F-egress/envoy/provider-policy.yaml, capture/lab/F-egress/envoy/04-provider-policy-apply.log, capture/lab/F-egress/envoy/32-marker-in-logs.txt, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/F-egress/agentgateway/32-marker-in-logs.txt, capture/lab/F-egress/agentgateway/50-custom-header.txt, capture/lab/G-dataplane/agentgateway/03-containers-atenet-egress.tsv, capture/lab/K-kagent/session1/egress-policy-actor.yaml, capture/lab/K-kagent/session1/mock.log, capture/lab/K-kagent/session1/turn2.out, capture/lab/K-kagent/session1/actor-template.yaml, capture/lab/Q-network/l-credential-rotation/agentgateway/20-rotations.tsv, capture/lab/Q-network/l-credential-rotation/envoy/20-rotations.tsv, capture/lab/Q-network/l-credential-rotation/agentgateway/10-probe.tsv, capture/lab/Q-network/l-credential-rotation/envoy/10-probe.tsv, capture/lab/Q-network/l-credential-rotation/agentgateway/01-policy-live.yaml, capture/lab/summary/rotation-x86.json, api/ateapi/v1/ateapi.proto (HttpRuleEffects, CredentialHeader), cmd/atenet/internal/router/egress/credentials.go, cmd/credential-provider/kubernetes-secrets/kubeprovider.go, cmd/ate-setup/internal/steps/overlay.go, docs/guides/egress-credential-injection.md at v1.0.0; agentgateway v1.7.0 crates/agentgateway/src/http/substrate/egress.rs (the credential cache of 300 seconds).
