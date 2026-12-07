# 客户端认证

> Substrate 在 API 和路由器两处校验凭据，而默认安装会让所有 `kubectl ate` 用户共享同一个所有者身份。

一位同事拿到了你测试集群的访问权限，运行了 `kubectl ate get actors`。命令打印出一条警告，接着列出了所有团队的全部 actor。这位同事还可以挂起、回退甚至删除它们。系统并没有出故障，在你主动修改配置之前，默认安装本来就是这样工作的。

读完本节后，你能说出每种客户端分别需要什么凭据，也能说清默认安装允许每位用户做什么。

本节结合了两类证据。凡是标注为在我们的测试中观测到的陈述以及所有代码清单，均来自有记录的探测运行。其余陈述来自 v1.0.0 的源代码和官方文档。

## 两处校验客户端的位置 {#s-client-authentication-two-places-check-a-client}

| 位置 | 谁来调用 | 凭据 | 决定访问权限的依据 |
|---|---|---|---|
| `ate-api-server`，即 API | `kubectl ate`、智能体框架（harness）、自研控制器 | 客户端证书，或 Bearer JWT | 访问策略，见 [第 5.2 节](#s-access-policies) |
| `atenet-router`，通往 actor 的路径 | 任何向 actor 发请求的调用方 | 客户端证书 | 整个安装共用的一份允许身份列表 |

这两处校验彼此独立，不共享规则。某个主体即便在 API 中拥有某个 atespace 的所有权，也可能无法调用里面的 actor。只有当客户端证书位于路由器的允许列表中时，路由器才会放行请求。

## API：证书或令牌 {#s-client-authentication-the-api-a-certificate-or-a-token}

**主体（Principal）：** `ate-api-server` 从凭据中解析出的身份标识，也是访问策略授予角色的对象名称。

`ate-api-server` 按以下顺序接受两种凭据 {{docs}}：

1. **客户端证书**，由集群的 Pod 身份签发器签发。主体即证书中的 SPIFFE ID，例如 `spiffe://cluster.local/ns/kagent/sa/kagent-controller`。
2. **Bearer JWT**，由服务器信任的签发方签发。主体即其中的 `sub` 声明。对于 Kubernetes ServiceAccount 令牌，格式为 `system:serviceaccount:<namespace>:<name>`。

两种凭据都未提供的调用会收到 gRPC 错误 `Unauthenticated`。默认安装信任一个签发方，即集群自身的 Kubernetes API server，且只接受受众（audience）为 `api.ate-system.svc` 的令牌。受信任签发方列表存放在 ConfigMap 中，服务器仅在启动时读取一次。

## 默认安装做了什么 {#s-client-authentication-what-the-default-install-does}

在我们的测试中，每一条 `kubectl ate` 命令的输出都以同一行开头。

```listing
title: 每条 kubectl ate 命令的第一行输出
source: capture/lab/A-quickstart/50-create-actor.log
lang: text
---
Warning: no --token-file given; acting as the shared identity system:serviceaccount:ate-system:ate-client rather than as yourself. Pass --token-file to act as yourself.
```

不传 `--token-file` 时，CLI 会向 Kubernetes 申请 ServiceAccount `ate-client` 的令牌并发送给服务端。所有这样使用 CLI 的人，在服务端眼里都是同一个主体。安装程序早就明确提示了这个主体拥有的权限。

```listing
title: ate-setup 打印的警告信息
source: capture/lab/A-quickstart/22-deploy-ate-system-retry.log
lang: text
---
Warning: system:serviceaccount:ate-system:ate-client is a bootstrap owner, so anyone who can mint a token for it is a global owner of this install. It is the default so the demos, benchmarks and e2e tests work; for a shared or production install, set --ateapi-authz-bootstrap-owners (ATE_API_AUTHZ_BOOTSTRAP_OWNERS) to your operators' own principals. See docs/authorization.md.
```

因此，默认安装真正的访问规则其实是一条 Kubernetes 规则。只要有人能为 `ate-client` 签发令牌，或者能在 `ate-system` 里创建 pod，他就拥有集群里的每一个 actor。

若要以个人身份操作，请为每个人单独创建一个 ServiceAccount 并传入其令牌 {{docs}}。我们针对名为 `alice` 的 ServiceAccount 和 atespace `lab-v` 运行了以下命令。

```bash
kubectl create namespace ate-users
kubectl -n ate-users create serviceaccount alice
kubectl create token alice -n ate-users --audience api.ate-system.svc --duration 1h > alice.token
kubectl ate --token-file alice.token get actors -a lab-v
```

该文件包含 Bearer 令牌。创建之前先运行 `umask 077`，防止同机上的其他用户读取它。

此时对应的主体为 `system:serviceaccount:ate-users:alice`。在访问策略给它授予角色之前，它什么也做不了。服务器接受了令牌，并拒绝了该次调用。

```listing
title: 有效令牌但无任何角色
source: capture/lab/V-validation/08-access-control/10-access.tsv
lang: text
note: 跟踪记录中的一行，行首的时间戳与步骤名已省略。
---
…Error: failed to list actors: rpc error: code = PermissionDenied desc = permission denied: principal "user:system%3Aserviceaccount%3Aate-users%3Aalice" lacks "can_list_actors" on "atespace:lab-v" 
```

`PermissionDenied` 说明服务器已经认出了你是谁。对于无法验证的凭据，服务器会返回另一种错误，并且不会说明具体原因。

| `--token-file` 中的内容 | `get actors` 的返回结果 |
|---|---|
| `alice` 的令牌，受众为 `api.ate-system.svc`，无角色 | `PermissionDenied`，包含主体名与缺失的权限 |
| `alice` 的令牌，使用 Kubernetes 默认受众 | `Unauthenticated desc = invalid bearer token` |
| 非令牌的普通文本 | `Unauthenticated desc = invalid bearer token` |

我们在 x86 服务器虚拟机上将每一行各测了一次。第二行是最容易踩的坑：执行 `kubectl create token` 时漏写 `--audience`，生成的令牌会被 Substrate 拒绝。[按 atespace 划分的访问策略](#s-access-policies) 将继续使用这个 ServiceAccount。

官方文档指出的三个事实，决定了这套机制的信任边界：

- **令牌的寿命超过其 ServiceAccount。** 服务器只校验签名和过期时间，不会向 Kubernetes 确认该账户是否仍然存在。令牌在到期后再顺延五分钟（用于容忍时钟偏差）内始终有效。要立即吊销某个人的权限，请把此人移出访问策略。引导所有者不在任何策略中：必须从服务器启动参数里移除并重启 `ate-api-server`。
- **CLI 需要 port-forward 权限。** 不传 `--endpoint` 时，`kubectl ate` 会向 `ate-system` 建立 port-forward。在实践中，这项权限覆盖该命名空间内的全部 pod 与端口，因此也能触达数据面的管理端口。
- **主体中不包含签发方信息。** 如果你信任两个签发方，其中任意一个都可以签发带有另一个签发方主体 `sub` 的令牌。

在以上一切认证之前，还有一层网络规则。在我们的 kagent 测试中，`default` 命名空间里的 pod 根本无法与 API 建立连接，而从 `kagent` 命名空间发起的同样探测则顺利连上了服务器 {{run}}。默认安装只放行带有 `ate.dev/api-access=true` 标签的命名空间 {{docs}}。

## 路由器：一张列表里的客户端证书 {#s-client-authentication-the-router-a-certificate-on-one-list}

发往 actor 的请求不会走 API，而是发往 `atenet-router`，路由器要求调用方提供客户端证书，且其中的 SPIFFE ID 必须位于它的允许列表中。该列表由路由器参数 `--ingress-allowed-spiffe-ids` 设定。在我们通过 `ate-setup` 部署的集群中，列表里只有一个身份：`spiffe://cluster.local/ns/ate-system/sa/atenet-client`。kagent 安装环境则不同，kagent 安装器把该列表设为 kagent 控制器的 SPIFFE ID，其中并不包含 `atenet-client` {{kagent}}。

我们用三个客户端向同一目标发送了相同请求，先在 Envoy 数据面上测试，随后在 agentgateway 数据面上测试。目标是 atespace `ate-demo-counter` 中的 actor `my-counter-1`。下图并列展示了两处校验，并标出了 Envoy 数据面的结果。

```figure
id: fig-5-1
kind: flow
title: 校验客户端的两处关卡
claim: API 与路由器各自独立校验客户端：共享的 ate-client 令牌拥有全部 actor，而路由器会放行其唯一列表上的任何身份.
caption: 每条色带从左向右读。橄榄色是客户端，蓝色是 API，靛色是路由器。绿色表示客户端成功抵达的目标，玫瑰色表示被拒绝的连接。图中的拒绝行为取自 Envoy 数据面。 From capture/lab/A-quickstart/22-deploy-ate-system-retry.log, capture/lab/G-dataplane/envoy/ingress-auth/10-results.txt, and capture/lab/G-dataplane/envoy/ingress-auth/51-rightid-results.txt.
```

```listing
title: Envoy，身份不匹配的客户端证书
source: capture/lab/G-dataplane/envoy/ingress-auth/10-results.txt
lang: text
note: 443 端口探测输出中的两行。客户端证书内的身份为 spiffe://cluster.local/ns/probe/sa/default。
---
* TLSv1.3 (IN), TLS alert, certificate unknown (558):
curl: (56) OpenSSL SSL_read: OpenSSL/3.3.2: error:0A000416:SSL routines::ssl/tls alert certificate unknown, errno 0
```

```listing
title: agentgateway，未提供客户端证书
source: capture/lab/G-dataplane/agentgateway/ingress-auth/10-results.txt
lang: text
note: 443 端口探测输出中的一行。
---
curl: (56) OpenSSL SSL_read: OpenSSL/3.3.2: error:0A00045C:SSL routines::tlsv13 alert certificate required, errno 0
```

```listing
title: agentgateway 上使用允许的身份
source: capture/lab/G-dataplane/agentgateway/ingress-auth/51-rightid-results.txt
lang: text
note: 第一行是客户端提交的证书信息。
---
cert right-id: subject=CN = HBCORTIJRCAXAVJEJY3YTOYS3X X509v3 Subject Alternative Name:      URI:spiffe://cluster.local/ns/ate-system/sa/atenet-client
### 23-rightid-https-443
preserved memory count: 7 | preserved file counter: 7 | preserved rootfs counter: 7
 code=200 t=0.035022
```

这组探测得出的三个结论对你至关重要 {{run}}：

- **两个数据面都会执行认证。** agentgateway 数据面的路由器 Service 列出了明文端口 80 和 8081，但没有任何进程在上面监听，而两个 TLS 端口都强制要求客户端证书。随后对所有端口的全面探测证实，两个数据面的 443 和 8444 端口行为一致。不过探测发现了一个无需凭据的端口：agentgateway 路由器的统计端口 15020 会向任意 pod 返回 `/metrics`。完整端口表见 [路由器与入口流量](#s-the-router-and-ingress)。
- **允许列表里的 ServiceAccount 并不存在。** 安装完成后，`ate-system` 中其实没有名为 `atenet-client` 的 ServiceAccount。我们在第三次探测前才手动创建了它。`kubectl ate proxy` 是通过另一条路径拿到该身份证书的，详见 [路由器与入口流量](#s-the-router-and-ingress)。
- **允许列表不区分 atespace。** 列表里那一个允许身份可以访问它在 API 里毫无角色的 atespace 中的 actor。也有用户在 issue 3589 {{issue #3589}} 中报告了同样的问题。

最后一个结论决定了你的架构设计。路由器只回答一个问题：这个客户端是否在允许列表里。它不会追问这个客户端是否有权访问某个具体 actor。请在你的用户与路由器之间架设自己的服务，只给你的服务分配允许身份，并在那里校验每位用户的权限。

配置第二个令牌签发方的实测计划放在下一版。本版也尚未覆盖已删除 ServiceAccount 的令牌行为，以及包含多个身份的路由器允许列表。

```takeaways
- 把默认安装视为对所有能为 `ate-client` 签发令牌的人完全敞开。
- 为每位用户创建独立的 ServiceAccount，并通过 `--token-file` 传入其令牌。
- 签发令牌时务必加上 `--audience api.ate-system.svc`，否则服务器会拒绝。
- 要立即阻止某位用户，请将其移出访问策略，因为已签发的令牌不会因删除账户而立刻失效。
- 只为你自己的服务分配路由器允许身份，并在该服务内校验终端用户权限。
- 在命名空间里的 pod 调用 API 之前，先给该命名空间打上 `ate.dev/api-access=true` 标签。
```

Sources: capture/lab/Q-network/m-router-ports/agentgateway/10-port-probes.tsv, capture/lab/Q-network/m-router-ports/envoy/10-port-probes.tsv, capture/lab/Q-network/m-router-ports/agentgateway/11-port-probes-supplement.txt, capture/lab/A-quickstart/50-create-actor.log, capture/lab/A-quickstart/22-deploy-ate-system-retry.log, capture/lab/G-dataplane/envoy/ingress-auth/10-results.txt, capture/lab/G-dataplane/agentgateway/ingress-auth/10-results.txt, capture/lab/G-dataplane/envoy/ingress-auth/00-serviceaccounts.txt, capture/lab/G-dataplane/envoy/ingress-auth/50-create-sa.log, capture/lab/G-dataplane/envoy/ingress-auth/51-rightid-results.txt, capture/lab/G-dataplane/agentgateway/ingress-auth/51-rightid-results.txt, capture/lab/G-dataplane/02-agentgateway-without-ingress-allowlist/14-probe-no-allowlist.txt, capture/lab/I-capacity/17-router-args.txt, capture/lab/K-kagent/parallel/ingress-probe.txt, capture/lab/V-validation/08-access-control/10-access.tsv, capture/lab/V-validation/_scripts/v4-items-5-12.sh; docs/guides/authentication.md, docs/guides/authorization.md at v1.0.0; internal/ateclient/builder.go, cmd/kubectl-ate/internal/cmd/root.go, manifests/ate-install/ate-system-networkpolicies.yaml, manifests/ate-install/atenet-router.yaml at v1.0.0; issue https://github.com/agent-substrate/substrate/issues/3589.
