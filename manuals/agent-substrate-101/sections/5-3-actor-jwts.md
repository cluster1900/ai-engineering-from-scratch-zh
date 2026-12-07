# Actor JWT

> actor 自身不存储身份令牌：出口网关会按出口规则铸造 actor JWT，并将其写入规则指定的请求头。

你的 actor 需要调用你自建的服务，而服务端必须确认究竟是哪个 actor 正在发起调用。常规做法是在工作负载里塞一份密钥。但 actor 极不适合存放密钥，因为它的内存会被写进每一份快照，而且任何 editor 都能复制它。Substrate 为 actor 提供了一种无需由 actor 自身保存的身份凭据。不过，如果下游服务把令牌原样回显出来，actor 依然能读到它。

读完本节后，你能编写用于附加 actor JWT 的出口规则、列出令牌中的各项声明，并说清服务端在信任令牌前必须完成哪些校验。

我们的实测展示了两条实际生效的此类规则。一条是 kagent 为每个会话自动生成的规则，另一条是我们自己编写的规则，它把令牌发给一个会回显请求头的服务，方便我们解码查看令牌内容。文末的限制条款源自 v1.0.0 官方文档，其中我们会明确标注哪些是我们在实测中亲眼见到的。

## 申请令牌的是网关，而不是 actor {#s-actor-jwts-the-gateway-asks-the-actor-does-not}

**Actor JWT：** 由 `ate-api-server` 铸造的签名令牌，标明单个 actor 的身份以及一个或多个受众。

Substrate 没有提供任何让 actor 主动申请自身令牌的 API。令牌只会出现在出站请求上，且仅在出口规则显式要求时才会附加 {{code}}。

```figure
id: fig-5-3
kind: sequence
title: actor JWT 如何抵达 actor 所调用的服务
claim: 出口网关负责铸造令牌并替换请求头，因此服务端收到的是并非由 actor 自行伪造的身份凭据.
caption: 从上往下读。绿色是 actor，靛色是出口网关，蓝色是控制面，梅色是 kagent 控制器。图中的名称与数值取自某次 kagent 会话的出口策略。 From capture/lab/K-kagent/session1/egress-policy-actor.yaml.
```

完整流程分为四步：

1. actor 向其出口策略允许的目标主机发送普通请求。
2. 出口网关匹配到该主机的规则，发现其中包含 `actorJwt` 动作（effect）。
3. 网关按规则中的受众和有效期，向 `ate-api-server` 调用 `MintActorJwt`。
4. 网关将铸造好的令牌写入规则指定的请求头，再将请求转发出去。

只有出口网关有权调用 `MintActorJwt`。正如 [按 atespace 划分的访问策略](#s-access-policies) 所说明的，连全局 owner 都会被拒绝。

## kagent 生成的出口规则 {#s-actor-jwts-the-rule-that-kagent-writes}

kagent 自身流量就依赖这套机制。每个会话对应一个 actor，actor 里的智能体框架（harness）需要向 kagent 控制器汇报任务状态。下面这条清单是我们在实测中抓到的 kagent 为某次会话写入的第一条出口规则 {{run}}。

```listing
title: 带 actor JWT 的出口规则
source: capture/lab/K-kagent/session1/egress-policy-actor.yaml
lang: yaml
note: 三条规则中的第一条。metadata 与其余两条规则已省略。
---
rules:
- http:
    effects:
      replaceHeaders:
      - actorJwt:
          audiences:
          - kagent-runtime
          expirationSeconds: "300"
        header: authorization
        prefix: 'Bearer '
    hostnames:
    - kagent-controller.kagent.svc.cluster.local
    ports:
      numbers:
      - 8083
```

从下往上读这条规则。它匹配发往单一主机 8083 端口的明文 HTTP 请求。对命中的请求，网关会把 `authorization` 请求头替换为 `Bearer ` 加上一份新铸造的令牌。该令牌的受众是 `kagent-runtime`，有效期为 300 秒，这也是 API 接受的最短有效期。

出口网关的日志印证了最终效果。智能体框架调用控制器时，请求带上了 `authorization` 请求头，控制器返回 200。

```listing
title: 携带该令牌的一次请求日志
source: capture/lab/K-kagent/session1/atenet-egress.excerpt.log
lang: text
note: 单行日志，尾部已截断。agentgateway 数据面在调试日志中会将 authorization 请求头的值打印为 Sensitive。
---
2026-11-12T10:19:50.777573Z	info	request request.id=64 gateway=default/default listener=listener1 route=default/route0 endpoint=kagent-controller.kagent.svc.cluster.local:8083 src.addr=10.244.0.23:59184 http.method=POST http.host=kagent-controller.kagent.svc.cluster.local http.path=/kagent.runtime.v1.TaskStoreService/SettleTask http.version=HTTP/2.0 http.status=200 grpc.status=0 protocol=http ate.actor.name=session-01a1cf43-d760-747a-b907-5e0640126e4e ate.actor.uid=d64e21f4-05eb-49a3-a81e-69ca2d893b06 ate.atespace=kagent …
```

这条规则的类型是 `http`，因此令牌在网关与控制器之间的集群网络上是未加密传输的。对于集群外部的任何服务，请务必使用 `https` 类型。[凭据注入](#s-credential-injection) 讲解 `replaceHeaders` 的另一种动作，即从密钥读取凭据并注入。

## 令牌里包含什么 {#s-actor-jwts-what-the-token-says}

我们在 atespace `lab-v` 中为名为 `jw2` 的 actor 编写了一条与 kagent 类似的规则。受众设为 `lab-echo`，有效期设为 600 秒，目标主机是集群内一个会原样返回请求头的服务。actor 调用该服务后，我们解码了返回的令牌。下面的清单展示了头部与声明内容，省略了签名部分。

```listing
title: 一份 actor JWT 的头部与声明
source: capture/lab/V-validation/09-actor-jwt/24-jwt-decoded.txt
lang: text
note: 文件开头的请求头与声明之后的两行已省略。
---
…
header: {
 "typ": "JWT",
 "alg": "ES256",
 "kid": "E38XLIprTZzZkY7RinXF7sPyw-HxHT-ysnVHFvvTCAU"
}
claims: {
 "iss": "https://idp.ate-system.svc",
 "sub": "actor/lab-v/jw2",
 "aud": [
  "lab-echo"
 ],
 "exp": 1794488570,
 "nbf": 1794487670,
 "iat": 1794487970,
 "jti": "VLZDMDBJ2UA3ME2Z5M62BADKQK",
 "actor.ate.dev": {
  "atespace": "lab-v",
  "actorName": "jw2",
  "actorUID": "93e670a4-3215-41e5-be33-4dffaca75d42"
 }
}
…
```

| 声明 | 含义 | 本次令牌中的实际值 |
|---|---|---|
| `iss` | 当前安装的签发方 URL | `https://idp.ate-system.svc` |
| `sub` | `actor/<atespace>/<name>` | `actor/lab-v/jw2` |
| `aud` | 规则中指定的受众，始终为数组 | `["lab-echo"]` |
| `exp` | 签发时间加上 `expirationSeconds`（允许范围 300 到 3600）{{code}} | `iat` 加 600 秒 |
| `nbf` | `iat` 之前五分钟 | `iat` 减 300 秒 |
| `iat` | 签发时间 | 存在 |
| `jti` | 随机 ID | 存在 |
| `actor.ate.dev` | 包含 `atespace`、`actorName` 与 `actorUID` 的对象 | 三个字段齐全 |

令牌头部声明算法为 `ES256`，其 `kid` 与签发方发布的密钥集中那把唯一密钥完全一致。代码同样支持 `RS256` {{code}}。

我们在 x86 服务器虚拟机的这次实测中还观测到另外四个现象，每项各测一次：

- **网关会复用令牌。** 连续发出的两次请求携带了同一份令牌，连 `jti` 都一模一样。把 actor 挂起再恢复后发出的请求依然带着同一份令牌。因此 `jti` 不是请求 ID，挂起也不会使令牌失效。
- **actor 必须先发出这个请求头。** 该动作是替换已有请求头，而不是新增请求头。actor 如果发送请求时不带 `authorization` 请求头，到达服务端的请求同样不会有该请求头。我们其余测试请求都先发送了 `Bearer placeholder`，再由网关将其替换。
- **actor 有可能拿到令牌本身。** 因为测试服务回显了请求头，actor 就在响应体里读到了自己的令牌。务必只把令牌发往不会回显请求头的服务。
- **有一项声明并未出现。** OIDC 发现文档中列出了一个名为 `worker-for-actor.ate.dev` 的声明，但我们的 actor 令牌里并没有它。

有两个细节会影响你如何使用这份令牌：

- **`sub` 是按名称构造的。** 如果你删除一个 actor 再以同名重新创建，新 actor 会得到完全相同的 `sub`。如果必须区分新旧实例，请绑定 `actorUID`。
- **Substrate 不会自动附加受众。** `aud` 完全由出口规则决定，而编写规则的人也同时决定了把令牌发往哪台主机。

务必在 actor 首次解析目标域名之前先创建出口策略。我们第一次测试时，actor 在策略尚未创建前就发起了域名查询。随后我们创建了策略，但 4.5 秒后域名仍然解析失败。第二次测试改为先建策略，域名立刻解析成功。[DNS 中继](#s-the-dns-relay) 记录了另一例类似的慢速生效现象。

## 服务端必须校验什么 {#s-actor-jwts-what-the-service-must-check}

接收该令牌的服务在 OpenID Connect（OIDC）术语中称为依赖方（relying party）。`ate-idp-server` 会在签发方地址下的 `/.well-known/openid-configuration` 发布发现文档，并在 `/openid/v1/jwks` 发布公钥集（JWKS）。我们的 kagent 安装环境将签发方设为 `https://idp.ate-system.svc` {{run}}。

服务端必须完成以下五项校验 {{docs}}：

1. `iss` 等于你配置的签发方地址。
2. 使用密钥集中与令牌 `kid` 匹配的公钥验签通过。
3. `aud` 包含该服务预期的受众。
4. `exp` 与 `nbf` 符合当前时间。
5. `sub` 以 `actor/` 开头。

千万不要漏掉最后一项校验。同一套密钥还会签发另一种令牌，其 `sub` 以 `worker-for-actor/` 开头，供 Substrate 组件在搬运快照时使用。如果服务端漏检前缀，就会把 worker 误当成 actor。

默认签发方是一个集群内 Service 名称，因此只有集群内的校验方才能访问它。如果要让集群外的校验方验签，你必须把这两个路径发布到你掌控的外部域名上，并将签发方配置为该域名。安装器不会替你创建 Ingress、DNS 记录或证书。

## 限制 {#s-actor-jwts-limits}

官方文档列出了以下五项限制 {{docs}}。我们在实测中亲眼见到了第二项，其余各项尚未实测：

- **无法吊销。** 令牌在到达 `exp` 之前始终有效，即使你已经删除了对应的 actor。除非业务确实需要，否则请将有效期维持在 300 秒。
- **它是 Bearer 令牌。** 只要目标服务在响应中回显请求头，actor 就能拿到这份令牌。我们的回显服务确实如此，在出口凭据注入测试中也看到了同样现象。
- **同名重建的新 actor。** 删除并重建同名 actor 后，网关仍可能在一段时间内继续发出携带旧 `actorUID` 的令牌，这个窗口最长可达令牌有效期的三分之二（issue 2208）{{issue #2208}}。
- **无法直接换取云厂商凭据。** 云厂商的令牌交换服务通常要求把 JWT 放在请求体里，而出口网关只支持替换请求头（issue 1661）{{issue #1661}}。
- **密钥轮换需要手动执行。** 密钥不会自动过期，需要通过 `kubectl ate admin` 手动添加、激活和移除密钥。

还有三项验证计划安排在下一版：按服务端标准流程使用已发布公钥完成验签、实际执行密钥轮换，以及配置第二个签发方或云厂商联合身份认证（federation）。

## 我们的立场 {#s-actor-jwts-our-position}

当 actor 需要调用你自行掌控的服务时，请使用 actor JWT。它省去了在 actor 内部存放密钥的风险，300 秒短有效期也能把泄露影响控制在有限范围内。但不要把受众字段当成完整的访问控制决策。任意 atespace editor 都可以编写规则，把带任意受众的令牌发往任意主机。因此请为每个服务分配专属受众，让服务端拒绝其他受众的令牌，并由服务端自行判断允许 `sub` 中的哪些 actor 访问。

```takeaways
- 在出口规则的 `replaceHeaders` 中配置 `actorJwt` 动作来附加 actor JWT。
- 除非服务端明确需要更长有效期，否则将 `expirationSeconds` 保持在 300。
- 服务端必须校验 `iss`、签名、`aud`、`exp`、`nbf`，以及 `sub` 以 `actor/` 开头。
- 当 actor 名称可能被复用时，绑定 `actor.ate.dev` 中的 `actorUID`。
- 为每个服务使用独立受众，并拒绝面向其他受众的令牌。
```

Sources: capture/lab/K-kagent/session1/egress-policy-actor.yaml, capture/lab/K-kagent/session1/atenet-egress.excerpt.log, capture/lab/K-kagent/inventory/kagent-configmaps.yaml, capture/lab/F-egress/envoy/20-results.txt, capture/lab/V-validation/09-actor-jwt/24-jwt-decoded.txt, capture/lab/V-validation/09-actor-jwt/20-jwt-second-try.tsv, capture/lab/V-validation/09-actor-jwt/10-jwt.tsv, capture/lab/V-validation/09-actor-jwt/12-policy-live.yaml, capture/lab/V-validation/09-actor-jwt/15-openid-configuration.json, capture/lab/V-validation/09-actor-jwt/16-jwks-key-ids.json; cmd/ateapi/internal/controlapi/actor.go (MintActorJwt), internal/actoridjwt/actoridjwt.go, api/ateapi/v1/ateapi.proto (ActorJwtSource, MintActorJwtRequest), cmd/atenet/internal/router/egress/actorjwt/actorjwt.go, cmd/ate-idp-server/internal/server/server.go at v1.0.0; docs/guides/actor-jwts.md, docs/guides/actor-jwt-federation.md, docs/guides/actor-jwt-key-rotation.md, docs/guides/authorization.md at v1.0.0; issues https://github.com/agent-substrate/substrate/issues/2208 and https://github.com/agent-substrate/substrate/issues/1661.
