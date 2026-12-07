# 症状、根因与修复

> 我们记录到的每一种 Substrate 故障都有固定文本，把文本、状态码和耗时合在一起，就能唯一锁定一种根因和一套修复方法。

智能体出错了，你的客户端记下一条 503。可无论是 worker 池满载、actor 崩溃、进程退出还是 API 服务器失联，Substrate 返回的都是 503。这四种情况需要四种完全不同的处置，状态码本身分不开它们，但响应体和耗时可以。

读完本节后，你能拿着日志里的一条错误字符串在这里找到对应行，并立刻动手修复。表中的每一条字符串都出自我们的实测记录，且每一行都标明了讲解其原理的章节。[错误参考](#s-ref-errors)按字母顺序列出了同一批字符串。

## 从状态码和耗时入手 {#s-symptom-cause-fix-start-from-the-status-code-and-the-delay}

[图 8.3](#fig-8-3) 对单次 actor 请求的失败做了归类。在读响应体之前，先看失败请求耗了多久：不到 0.1 s 的失败源于直接判定，拖到 5 s 的失败源于等待超时。

```figure
id: fig-8-3
kind: decision
title: 从失败请求定位根因
claim: 失败请求的耗时和响应体能够区分共用 500 和 503 状态码的六种根因.
caption: 从上到下阅读。每一行依次列出客户端看到的失败表现、我们验证过的根因，以及对应的修复命令。 From capture/lab/I-capacity/01-unplanned-full-pool-503.tsv, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/D-durability/30-local-loss.tsv, capture/lab/J-container-death/10-trace.tsv, and capture/lab/E-dependency-loss/20-analysis.txt.
```

## 发往 actor 的请求失败 {#s-symptom-cause-fix-a-request-to-an-actor-fails}

除非表中另行注明，本手册记录的错误响应体均来自 Envoy 数据面。在 agentgateway 上状态码相同但响应体不同，表格后的小节会说明原因。

| 症状 | 状态码与耗时 | 我们验证过的根因 | 修复 | 章节 |
|---|---|---|---|---|
| `actor lab-c/b0-5 unavailable: no worker has room for the actor` | 5.06 s 后返回 503 | 池中每个 worker 的 CPU 都已被运行中的 actor 占满，路由器按 5 s 驻留预算扣住了请求。 | 挂起空闲的 actor，或扩容 worker。直接重试即可：在等待进行到 2 s 时腾出空位的 worker 成功承接了请求。 | [4.4](#s-request-parking)、[4.5](#s-sizing-a-pool) |
| 同一段文本，但出现在节点重启后不久 | 5.06 s 后返回 503 | 控制面把重启前的旧 worker 全部标记为不可用，而新 worker 尚未完成重新注册。第二次实验中该窗口持续 10 到 30 s。 | 先重试一分钟，再考虑扩容 worker。 | [4.3](#s-placement)、[8.2](#s-when-a-dependency-is-down) |
| `actor xa/x2 unavailable: no worker has room for the actor`，且对应新模板没有黄金 tag | 5.06 s 后返回 503 | 模板的 `workerSelector` 未匹配到任何 WorkerPool。Substrate 接受了该模板，却复用了池满载时的报错文本。 | 核对 selector 与池的标签。用正确标签新建模板，因为模板创建后不可修改。 | [3.6](#s-atespaces) |
| 响应体为空的 504，随后每次在 5 到 8 s 后报 `actor lab-n/u1 unavailable`，且 actor 处于 `ACTOR_STATE_RESUMING` | 先在 10 s 后返回 504，随后报 503 | 该挂起 actor 所在节点已停机。actor 被绑死在该节点上，从首条请求起在 `ACTOR_STATE_RESUMING` 停留了 5 分 33 s，并在停机命令后 5 分 44 s 崩溃，没有迁往其他节点。 | 中断期间不要执行 `revert`：它被拒绝了 19/19 次，或者把 actor 留在 `ACTOR_STATE_REVERTING`。改用停机前打好的 tag 创建新 actor（耗时 1.2 s），或等节点恢复后再回退。 | [8.2](#s-when-a-dependency-is-down)、[4.3](#s-placement) |
| 发往挂起 actor 的首条请求返回空响应体 504，此时 actor 处于 `ACTOR_STATE_RESUMING` 且所在节点在线 | 10.05 s 后返回 504 | 快照较大且存储桶较远或较慢，导致恢复耗时超过 10 s。Envoy 结束了等待路由器响应，但后台恢复仍在继续。 | 稍作停顿后重试请求，不要执行 `revert`。在 32/32 轮周期中，后续请求都返回了 200 并保留了状态。 | [4.4](#s-request-parking)、[8.1](#s-postgres-and-the-object-store) |
| Postgres 中断后，发往某一个运行中 actor 的所有请求都返回空响应体 504，而其他 actor 正常应答 | 10.01 s 后返回 504 | 根因未明。路由器为该 actor 打印了 `ResumeActor` 但无结果。我们在跨机数据库的 2 次中断中遇到过 1 次。 | 对 `atenet-router` Deployment 执行 `kubectl rollout restart`。下一条请求在 0.33 s 内返回 200 并保留状态。执行 resume 和 suspend 都无济于事。 | [8.2](#s-when-a-dependency-is-down) |
| `AssignWorker prerequisite not met for Actor: lab-c/r1 (got: ACTOR_STATE_CRASHED, want ACTOR_STATE_SUSPENDED)` | 0.07 s 内返回 503 | actor 处于崩溃状态。Substrate 只能恢复处于挂起状态的 actor。 | 执行 `kubectl ate revert actor`，然后再发请求。 | [3.5](#s-crashed-and-revertactor) |
| `error resuming actor lab-c/x1` | 0.08 s 内返回 500 | 快照只保存在单个节点上，且该节点副本已丢失。该请求将 actor 转入崩溃状态。 | 执行 `kubectl ate revert actor`。上一份持久化快照之后的调用会丢失。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives)、[3.5](#s-crashed-and-revertactor) |
| `error resuming actor lab-c/r1`，出现在节点重启后不久 | 0.41 s 内返回 500 | 请求到达时 worker 尚未重新注册，把一个挂起的 actor 打崩了。 | 执行 `kubectl ate revert actor`。节点重启后应先拦截请求，待 worker 活跃后再放行。 | [8.2](#s-when-a-dependency-is-down) |
| 客户端超时之后出现 `error resuming actor lab-e/e-run` | 0.3 到 8.3 s 后返回 500 | Postgres 不可用，`ate-api-server` 无法读取 actor 记录。 | 恢复数据库。运行中 actor 的请求几秒内恢复，新恢复需要约半分钟。 | [8.2](#s-when-a-dependency-is-down) |
| 突发流量下出现 `error resuming actor sc-lab/t-128`，此前 `ate-api-server` 刚扩到 4 个副本 | 0.66 到 1.35 s 后返回 500 | 内置 Postgres 耗尽了 100 个连接上限。API 服务器日志出现 `FATAL: remaining connection slots are reserved for roles with the SUPERUSER attribute (SQLSTATE 53300)` 或 `FATAL: sorry, too many clients already`，部分 actor 崩溃。 | 将 `ate-api-server` 缩回 2 个副本，并回退崩溃的 actor。调高连接上限的实验已列入下一版。 | [4.5](#s-sizing-a-pool) |
| `actor lab-e/e-run unavailable`，后面没有任何附加文本 | 3 到 5 s 后返回 503 | 路由器未收到 `ate-api-server` 的响应。我们在 `ate-api-server` 宕机时见过这条文本，在 Postgres 宕机时的运行中和挂起 actor 上也见过。 | 两处都要检查：`ate-api-server` Pod 是否就绪，以及 Postgres 是否正常。文本本身无法区分两者。 | [8.2](#s-when-a-dependency-is-down) |
| `upstream connect error or disconnect/reset before headers. reset reason: connection termination` | 约 0.06 s 内返回 503 | 沙箱内的进程已退出，但 actor 仍显示 `ACTOR_STATE_RUNNING`。 | 用 `--mode sync` 执行挂起，该调用会失败并将 actor 标为崩溃，然后再执行回退。 | [3.5](#s-crashed-and-revertactor) |
| 同一段文本，出现在正在进行的请求上，且事后 actor 变为 `ACTOR_STATE_SUSPENDED` | 2.2 s 后返回 503，正好落在挂起那一刻 | 请求尚未完成时被外部调用挂起了。挂起不会等待在途请求，且挂起调用本身仍报告成功。 | 重新发送该请求即可恢复 actor。只对空闲 actor 执行挂起。 | [3.3](#s-suspendactor-and-resumeactor) |
| 同一段文本，且该 actor 对应的 worker 显示 `WORKER_STATE_UNAVAILABLE` | 0.50 到 5.07 s 后返回 503 | 运行中 actor 所在的节点已停机，较长的耗时将其与进程退出区分开来。在我们探测的 10 分钟内，actor 一直显示 `ACTOR_STATE_RUNNING`。 | 不要执行 `revert` 或 `delete`。`revert` 会报 `while calling atelet Terminate` 并把 actor 留在 `ACTOR_STATE_REVERTING`。改用早先的 tag 新建 actor，或等节点恢复后再回退。 | [8.2](#s-when-a-dependency-is-down)、[3.5](#s-crashed-and-revertactor) |
| `AssignWorker prerequisite not met for Actor: lab-n/q2 (got: ACTOR_STATE_REVERTING, want ACTOR_STATE_SUSPENDED)` | 0.06 s 内返回 503 | 在 actor 所在节点宕机期间发起了回退，但未能完成。 | 让节点恢复并等待其 `atelet` 上线，再执行一次回退（一次实验中耗时 0.2 s）。中断期间反复重试回退全部失败（五轮实验中失败 3 到 28 次）。 | [3.5](#s-crashed-and-revertactor)、[8.2](#s-when-a-dependency-is-down) |
| 同一段文本，但状态为 `got: ACTOR_STATE_DELETING` | 0.07 s 内返回 503 | 在 actor 所在节点宕机期间执行了 `delete`，未能完成。此时新建同名 actor 会收到 `AlreadyExists`。 | 让节点恢复上线。在此之前，这个名称无法复用。 | [8.2](#s-when-a-dependency-is-down) |
| agentgateway 上返回 `ingress failed`，状态码为 500、504 或 503 | 0.04 到 5.0 s | Postgres 或 `ate-api-server` 不可用。在 agentgateway 上，这两者以及不存在的 actor 都返回相同的响应体。 | 检查 `ate-api-server` Pod 是否就绪，以及 Postgres 是否正常。Postgres 就绪后运行中 actor 用了 21 s 恢复响应。 | [8.2](#s-when-a-dependency-is-down) |
| Envoy 上报 `actor ate-demo-counter/does-not-exist not found`，agentgateway 上报 `ingress failed` | 0.02 s 内返回 404 | 该 atespace 中不存在该名称的 actor。 | 检查请求头 `ate-target-actor`。 | [6.1](#s-the-router-and-ingress) |

### 在 agentgateway 上，看状态码和响应头 {#s-symptom-cause-fix-on-agentgateway-read-the-status-code-and-the-header}

在 agentgateway 数据面上，响应体不会指出根因。除一个例外，Substrate 的每一条入站失败都只返回 `ingress failed` {{agentgateway}}：唯一的例外是池满载，此时返回 `no worker has room for the actor`，但前面不带 `actor ... unavailable:` 前缀。

| 在 agentgateway 上能拿到什么 | 在哪里读取 | 它告诉你什么 |
|---|---|---|
| 状态码 | HTTP 响应 | 状态码与上表一致：404、503、504、500、401 和 403。 |
| 响应头 `ate-error-reason` | HTTP 响应 | 网关存在原因码时填入此处。v1.7.0 代码在驻留队列满时设为 `LOT_FULL`，在 `ate-api-server` 未响应时设为 `API_UNAVAILABLE`。 |
| 日志行 `substrate ResumeActor failed` | `atenet-router` 日志 | 包含 gRPC 状态码和 `ate-api-server` 的完整报错信息，例如 `Actor ate-demo-counter/does-not-exist not found`。 |
| actor 状态 | `kubectl ate get actors` | 与 Envoy 一样，可据此区分 actor 崩溃与池满载。 |

响应头规则来自源码阅读。我们在 agentgateway 上的录制保留了状态码和响应体，没有保留响应头。日志行来自实测记录：当网关对外返回 404 和 `ingress failed` 时，日志里记下了完整的错误文本。因此在 agentgateway 上，请按状态码和响应头做判断，不要匹配响应体。

表中有三行共用 `error resuming actor`，用 actor 状态就能把它们分开：节点副本丢失或节点重启后请求过早到达时，actor 处于 `ACTOR_STATE_CRASHED`；数据库中断恢复后，运行中的 actor 仍处于 `ACTOR_STATE_RUNNING`，下一条请求就能成功。

进程退出是最隐蔽的情形。actor 状态一直停在 RUNNING，光看列表根本看不出异常。

```listing
title: 内部进程已退出的 actor
source: capture/lab/J-container-death/10-trace.tsv
lang: text
note: 连续三行记录。actor j1 收到一条让其进程以退出码 3 退出的请求。
---
2026-11-12T11:30:45.229Z	j1	exit-request	200	0.065314	exiting with code 3
2026-11-12T11:30:47.441Z	j1	state	ACTOR_STATE_RUNNING	kind-control-plane	SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:kind-control-plane
2026-11-12T11:30:47.518Z	j1	call	503	0.058459	upstream connect error or disconnect/reset before headers. reset reason: connection termination
```

**我们测得**了那台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上的三个 actor。第一个在 14 s 内的 6/6 次采样中都显示 RUNNING，同时每条请求都返回这个 503。另外两个在长达 20 分 36 s 内（分别采样 81 次和 80 次）都保持 RUNNING，发出的 20/20 次请求全返回这个 503。在每个案例中，随后的挂起调用都报错 `workflow failed at step CallAteletSuspend: actor lab-c/j1 crashed`（或另一 actor 的同名文本），直到这时状态才发生变更。在执行那次挂起之前，每个死掉的 actor 一直占着 worker 的 1 个 CPU。

因内存超限被内核杀掉的进程则不同：那个 actor 在被杀 4 s 后的第二次采样中就变为了 `ACTOR_STATE_CRASHED`。

**我们的立场：** 不要等 Substrate 自己发现死进程。让你的 harness 在收到这种 503 响应体时检查两件事：actor 显示 `ACTOR_STATE_RUNNING`，且对应的 worker 处于活跃状态。满足这两条，就由 harness 主动执行挂起加回退。如果 worker 显示 `WORKER_STATE_UNAVAILABLE`，说明是节点停机，这时执行回退只会让局势更糟。

## 安装失败 {#s-symptom-cause-fix-the-install-fails}

| 症状 | 我们验证过的根因 | 修复 | 章节 |
|---|---|---|---|
| `unknown flag: --platform`，随后报 `Error: while building the envoy-dataplane image: exit status 125` | 从源码安装时会用 `docker buildx` 构建 Envoy 镜像，而 Ubuntu 24.04 默认自带的 Docker 包不含 buildx 插件。 | 改用发布镜像安装；若必须从源码构建，先安装 `docker-buildx`。 | [2.1](#s-install-with-ate-setup) |
| 执行 `kubectl ate get workers -A` 报 `Error: unknown flag "-A"` | worker 不归属单个 atespace，该命令默认列出所有命名空间的 worker。支持的过滤参数包括 `-n`、`-l`、`-a`（筛出承载某 atespace 下 actor 的 worker）以及 `--sandbox-class`。 | 不带该标志直接运行 `kubectl ate get workers`。 | [2.2](#s-kubectl-ate) |

```listing
title: 缺少 buildx 时的源码安装报错
source: capture/lab/A-quickstart/20-deploy-ate-system.FAILED-no-buildx.log
lang: text
note: 日志末尾的两行，中间的 Docker 用法说明已删节。
---
unknown flag: --platform
…
Error: while building the envoy-dataplane image: exit status 125
```

这一步跑了 163 s 才报错退出，反馈来得很晚。文档列出的前置工具只有 Go、kubectl 和 Docker，没有提到 buildx。

## actor 无法访问目标主机 {#s-symptom-cause-fix-the-actor-cannot-reach-a-host}

| 症状 | 数据面 | 我们验证过的根因 | 修复 | 章节 |
|---|---|---|---|---|
| 解析任何域名都返回 `status: NXDOMAIN` | 两者 | 出站策略里没有写该主机的规则。DNS 中继只解析被允许的域名。 | 添加包含完整主机名的出站规则。 | [6.3](#s-the-dns-relay) |
| HTTP 403，`egress denied` | Envoy | 请求发往了未被任何规则允许的地址。 | 将主机加入出站策略，并通过域名而非 IP 访问。 | [6.2](#s-egresspolicy-and-default-deny) |
| HTTP 403，`actor egress policy denied` | agentgateway | 根因相同，只是两种数据面的错误文本不同。 | 同上。 | [6.2](#s-egresspolicy-and-default-deny) |
| 连接被重置，没有任何 HTTP 响应 | Envoy | 该 actor 根本没有配置任何出站策略。 | 为该 actor 创建出站策略。 | [6.2](#s-egresspolicy-and-default-deny) |
| `egress_policy.rules[2].tls_passthrough.ports: Required value` | CLI | 透传规则没有默认端口。 | 在规则中补充 `ports` 字段。 | [6.2](#s-egresspolicy-and-default-deny) |
| `lacks the metadata.uid and metadata.version preconditions` | CLI | 更新策略时必须指明被替换对象的版本。 | 从 `get egress-policy -o yaml` 中复制这两个字段。 | [6.2](#s-egresspolicy-and-default-deny) |
| 命中 `https` 规则的主机返回 HTTP 503，`upstream connection failed` | agentgateway | 目标主机使用了私有 CA 签发的证书，网关日志报 `invalid peer certificate: UnknownIssuer`。 | 将包含你私有 CA 的根证书文件挂载覆盖代理容器中的根证书文件，并在每次重新运行安装程序后重新应用。 | [6.4](#s-tls-interception) |
| HTTP 503，`upstream connect error or disconnect/reset before headers. reset reason: remote connection failure` | Envoy | 根因相同，Envoy 日志记录了 `CERTIFICATE_VERIFY_FAILED`。 | 同上。 | [6.4](#s-tls-interception) |
| 刚才还能通的连接突然返回 HTTP 403 | 两者 | 对应规则被删掉了。复用连接上的下一条请求会被拒绝，在 agentgateway 上约 1 s 后生效，在 Envoy 上约 5 到 9 s 后生效。 | 恢复该规则，或接受请求被拒。 | [6.6](#s-the-dataplane-choice) |
| 更新 Kubernetes Secret 后，上游收到的仍是旧密钥 | agentgateway | 网关会将拉取到的凭据缓存 300 s。三次轮换实测中新值在 100.6 到 280.5 s 后生效。 | 等待 5 分钟，并在此期间保持旧密钥在上游依然有效。 | [6.5](#s-credential-injection) |
| 模型调用比普通 Pod 里的同样调用慢 0.6 s | 两者 | 客户端在 `https` 规则下新建了 HTTPS 连接，与拦截端点的握手耗去约 0.6 s。 | 复用连接：在已建立的连接上同一请求只耗 10 到 12 ms。 | [6.4](#s-tls-interception)、[7.2](#s-agentgateway) |

被拦截的主机表面上像 DNS 故障，很容易把排查方向引给错误的团队。在 kagent 实验中，使用短 Service 名 `mock-llm.kagent:8080` 返回 403，而使用同一个 Service 的完整域名返回 200。出站策略按 actor 请求的主机名原样匹配，因此调用时写的域名必须与规则完全一致。

## 客户端无法连接，或命令被拒绝 {#s-symptom-cause-fix-a-client-cannot-connect-or-a-command-is-refused}

| 症状 | 我们验证过的根因 | 修复 | 章节 |
|---|---|---|---|
| `tlsv13 alert certificate required` | 客户端没有向 agentgateway 路由器提供证书。 | 给客户端签发来自集群签名器的证书。 | [5.1](#s-client-authentication) |
| Envoy 上报 `certificate unknown`，agentgateway 上连接重置 | 客户端身份不在入站白名单中。 | 用 `--ingress-allowed-spiffe-ids` 添加该 SPIFFE ID。 | [5.1](#s-client-authentication) |
| `Error: failed to connect to ate-api-server: no ready api pods in ate-system` | 没有就绪的 API Pod。一次实验中是 Postgres 停机；另一次是节点刚重启，重启后 18 到 157 s 之间 CLI 持续打印这行报错。 | 先查 Postgres 再查 API 服务器；若是节点重启，等待 API Pod 就绪。 | [8.2](#s-when-a-dependency-is-down) |
| `Unauthenticated desc = invalid bearer token` | `--token-file` 指向的文件不是有效令牌，或者是缺少 `api.ate-system.svc` 受众（audience）的 Kubernetes 令牌。 | 使用 `--audience api.ate-system.svc` 生成令牌。 | [5.1](#s-client-authentication) |
| `PermissionDenied desc = permission denied: principal "user:system%3Aserviceaccount%3Aate-users%3Aalice" lacks "can_list_actors" on "atespace:lab-v"` | 令牌有效，但没有任何访问策略授予该主体执行该调用的角色。 | 将该主体加入对应 atespace 的访问策略；若作用域为 `global:root`，则需要全局角色。 | [5.2](#s-access-policies) |
| `FailedPrecondition desc = actor must be ACTOR_STATE_SUSPENDED to change its actor template (got: ACTOR_STATE_RUNNING)` | 对处于运行中的 actor 执行了 `kubectl ate update actor --template`。 | 先挂起 actor，再执行更新。 | [3.1](#s-actortemplate-and-the-golden-snapshot) |
| `InvalidArgument desc = actor_template.golden_egress_policy: Forbidden` | 模板使用了预览特性，但缺少服务端开关或客户端开关。错误信息不会点名特性名称。 | 在服务端用 `--preview` 开启该特性名，并向 `kubectl ate` 传入 `--preview`。 | [8.5](#s-limits-at-v1-0-0) |
| `create actor --template` 报 `FailedPrecondition desc = Tag not found` | 模板引用的黄金 tag 被 `kubectl ate delete tag` 删掉了。`get actor-templates` 仍列出该 tag id，且 `ERROR` 列为空。 | 新建一个模板。切勿删除任何模板正在引用、作用域为 `TAG_SCOPE_PUBLISHED` 的 tag。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| `failed to create tag: ... must be ACTOR_STATE_SUSPENDED to be tagged (got: ACTOR_STATE_RESUMING)` | actor 已被绑定到停机节点上，事后无法再打 tag。 | 趁 actor 处于挂起状态且所在节点在线时提前打好 tag。 | [8.2](#s-when-a-dependency-is-down) |
| `failed to revert actor: ... while calling atelet Terminate` | actor 所在节点已宕机。回退需要调用该节点的 `atelet`，失败后 actor 进入 `ACTOR_STATE_REVERTING`。 | 停止继续执行回退。等节点恢复后再回退一次。 | [3.5](#s-crashed-and-revertactor)、[8.2](#s-when-a-dependency-is-down) |
| `failed to suspend actor: ... MarkSuspending prerequisite not met ... (got: ACTOR_STATE_RESUMING, want ACTOR_STATE_RUNNING)`，或 `failed to resume actor: ... worker ... assigned to actor ... is unavailable` | actor 被绑定到了停机节点上的 worker。 | 中断期间任何命令都无效。改用预先打好的 tag，或等待节点恢复。 | [8.2](#s-when-a-dependency-is-down) |
| `SSL: no alternative certificate subject name matches target hostname 'atenet-router.ate-system.svc.cluster.local'` | 客户端用长域名访问路由器，但路由器证书只对短域名有效。 | 改用 `atenet-router.ate-system.svc` 调用。 | [6.1](#s-the-router-and-ingress) |
| `Unable to connect to the server: EOF` | Kubernetes API server 不可用，但集群内 actor 仍在正常响应请求。 | 耐心等待，并从集群内部探测 actor 健康状态。 | [8.2](#s-when-a-dependency-is-down) |
| kagent CLI 报 `bind: address already in use` | 每次调用 CLI 都会在本地 8083 端口开启一条独立的 port-forward，并发启动时会相互冲突。 | 保持一条常驻 port-forward，让 CLI 统一指向它。 | [7.1](#s-kagent-on-substrate) |

```listing
title: 并发启动多个 kagent CLI 调用时的报错
source: capture/lab/K-kagent/latency/D-par-5.err
lang: text
note: 第一行报错前半段已截断。同时发起的 8 次调用中有 5 次报了同样的错。
---
… Error listen tcp4 127.0.0.1:8083: bind: address already in use unable to create listener: Error listen tcp6 [::1]:8083: bind: address already in use]
error: unable to listen on any of the requested ports: [{8083 8083}]): exit status 1
```

**我们测得**了在一台 x86 服务器虚拟机（16 vCPU、31 GB）的 kagent 实验中 kagent CLI 的表现。改用单条常驻 port-forward 后，没有任何调用失败：创建 Session 的中位耗时从每次建隧道时的 0.39 s（n=20）降到了 0.17 s（n=32）。

## 当表中没有匹配行时 {#s-symptom-cause-fix-when-no-row-matches}

求助或提 issue 之前，先收集四样信息：失败请求的状态码、耗时秒数与响应体；`kubectl ate get actor -o yaml` 输出的完整 actor 记录（包含状态与每份快照）；`kubectl ate logs actor --source lifecycle` 打印的生命周期日志；以及 `kubectl ate get worker` 列出的 worker 列表（显示各池的剩余容量）。

```takeaways
- 记录每条失败请求的耗时和响应体，因为不同根因会复用同一个状态码。
- 当响应体点名 `ACTOR_STATE_CRASHED` 时，执行 `kubectl ate revert actor`。
- 见到 `upstream connect error` 响应体时先怀疑进程退出，确认后先挂起再回退 actor。
- 先查 worker 状态：若节点已停机，不要发送 suspend 或 revert。
- 收到 `no worker has room` 时先重试，不要立刻盲目扩容 worker。
- 在 actor 内部见到 NXDOMAIN 时，先检查是否漏配出站规则，再怀疑 DNS。
- 在连接了多个集群的机器上运行 `kubectl ate` 时，务必传入 `--context`。
```

Sources: capture/lab/summary/node-loss-x86.json, capture/lab/summary/bursts-one-node-x86.json, capture/lab/Z-bursts/10-run/40-errors/10-ate-api-server-59dcf8d6bf-srn4n.log, capture/lab/Z-bursts/10-run/37-router-errors.log, capture/lab/summary/network-x86.json, capture/lab/summary/rotation-x86.json, capture/lab/summary/dependency-loss-agw-x86.json, capture/lab/P-node-loss/40-balt-suspend-resume-delete.tsv, capture/lab/P-node-loss/74-second-revert.tsv, capture/lab/P-node-loss/80-tag-rescue.tsv, capture/lab/P-node-loss/96-golden-tag-deleted.txt, capture/lab/Q-network/g-dependency-loss-agw/12-probe-incluster.tsv, capture/lab/Q-network/i-model-gateway/20-results-agentgateway.txt, capture/lab/Q-network/i-model-gateway/20-results-envoy.txt, capture/lab/Q-network/m-router-ports/agentgateway/10-port-probes.tsv, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/75-stop-after-upload-revert.tsv, capture/lab/L-gaps/multinode/80-stop-before-upload.tsv, capture/lab/L-gaps/multinode/90-stop-while-running.tsv, capture/lab/L-gaps/restart/10-poll.tsv, capture/lab/I-capacity/01-unplanned-full-pool-503.tsv, capture/lab/I-capacity/13-parking-trace.tsv, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/D-durability/30-local-loss.tsv, capture/lab/D-durability/40-node-reboot.tsv, capture/lab/D-durability/44-r1-after-reboot.yaml, capture/lab/J-container-death/10-trace.tsv, capture/lab/E-dependency-loss/20-analysis.txt, capture/lab/E-dependency-loss/14-T1-cli-during.txt, capture/lab/E-dependency-loss/16-T3-kubectl-during.txt, capture/lab/A-quickstart/20-deploy-ate-system.FAILED-no-buildx.log, capture/lab/A-quickstart/02-steps.tsv, capture/lab/A-quickstart/60-state.log, capture/lab/F-egress/envoy/20-results.txt, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/F-egress/envoy/19-first-run-update-refused.txt, capture/lab/F-egress/envoy/19b-second-run-passthrough-ports-required.txt, capture/lab/G-dataplane/envoy/ingress-auth/, capture/lab/G-dataplane/agentgateway/ingress-auth/, capture/lab/K-kagent/latency/D-par-5.err, capture/lab/K-kagent/latency/timings.tsv, capture/lab/K-kagent/probes/egress-errors-sample.txt, capture/lab/summary/failures-x86.json, capture/lab/summary/parking-x86.json, capture/lab/V-validation/06-template-move/10-move.tsv, capture/lab/V-validation/07-cross-namespace-pool/10-cross.tsv, capture/lab/V-validation/08-access-control/10-access.tsv, capture/lab/V-validation/10-preview-feature/10-preview.tsv, capture/lab/V-validation/11-process-exit-long-watch/10-watch.tsv, capture/lab/V-validation/12-suspend-during-request/10-inflight.tsv, capture/lab/N-demos/failure-drill/drill-run.log; cmd/kubectl-ate/internal/cmd/worker.go, cmd/kubectl-ate/internal/cmd/actor.go, cmd/atenet/internal/router/ingress/errors.go and cmd/ateapi/internal/controlapi/workflow_revert.go at v1.0.0; agentgateway v1.7.0 crates/agentgateway/src/proxy/mod.rs and crates/agentgateway/src/http/substrate/ingress.rs (the `ingress failed` body and the `ate-error-reason` header); capture/lab/G-dataplane/agentgateway/ingress-auth/51-rightid-results.txt, capture/lab/G-dataplane/agentgateway/ingress-auth/52-router-log-agentgateway.log., capture/lab/summary/remote-store-x86.json, capture/lab/summary/remote-postgres-x86.json, capture/lab/X-remote-store-pg/50-pg-tests/37-follow-up.txt, capture/lab/X-remote-store-pg/50-pg-tests/42-x-run-router-restart.txt
