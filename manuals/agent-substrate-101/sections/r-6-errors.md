# 错误参考

> 按字母顺序列出我们实验中记录到的每一条错误文本，并说明它出现在哪里、代表什么含义以及由哪一节解释。

在本页搜索你日志里的文本片段。像 `lab-c/r1` 这样的名称是我们实验中的 atespace 和 actor，你的日志里会显示你自己的名称。[第 8.3 节](#s-symptom-cause-fix)按症状归类给出了每一项的修复方法。除最后一张表来自 kagent v1.0.0 外，所有错误字符串均来自 Agent Substrate v1.0.0。其中有一张表列出了我们从源码中读到、但实验未记录到的文本，并已明确标注。

## 来自对 actor 发起的请求 {#s-ref-errors-from-a-request-to-an-actor}

除非该行标明 agentgateway，否则本表中的响应体均来自 Envoy 数据面。在 agentgateway 上，请读取状态码以及 `ate-error-reason` 响应头，详见[第 8.3 节](#s-symptom-cause-fix)。

| 文本 | 状态码 | 含义 | 章节 |
|---|---|---|---|
| `actor ate-demo-counter/does-not-exist not found` | 404，Envoy 路由器 | 该 atespace 中不存在同名 actor。 | [6.1](#s-the-router-and-ingress) |
| `actor lab-c/b0-5 unavailable: no worker has room for the actor` | 5.06 s 后返回 503 | 在暂存预算内，匹配的 worker 池中没有任何 worker 有足够空闲的 CPU 和内存。 | [4.4](#s-request-parking) |
| `actor lab-c/r1 unavailable: AssignWorker prerequisite not met for Actor: lab-c/r1 (got: ACTOR_STATE_CRASHED, want ACTOR_STATE_SUSPENDED)` | 0.07 s 内返回 503 | 该 actor 已崩溃，而只有已挂起的 actor 才能恢复。 | [3.5](#s-crashed-and-revertactor) |
| `actor lab-e/e-run unavailable` | 3 至 5 s 后返回 503 | 路由器未收到 `ate-api-server` 的应答。Postgres 宕机时我们也见过相同文本，因此两者都要检查。 | [8.2](#s-when-a-dependency-is-down) |
| `actor lab-n/q2 unavailable: AssignWorker prerequisite not met for Actor: lab-n/q2 (got: ACTOR_STATE_REVERTING, want ACTOR_STATE_SUSPENDED)` | 0.06 s 内返回 503 | 在 actor 所在节点离线期间启动了回退，但未能完成。该状态会一直保持到节点恢复。 | [3.5](#s-crashed-and-revertactor)、[8.2](#s-when-a-dependency-is-down) |
| `actor lab-n/d2 unavailable: AssignWorker prerequisite not met for Actor: lab-n/d2 (got: ACTOR_STATE_DELETING, want ACTOR_STATE_SUSPENDED)` | 0.07 s 内返回 503 | 在 actor 所在节点离线期间启动了删除，但未能完成。在节点恢复前该名称会被占用。 | [8.2](#s-when-a-dependency-is-down) |
| `actor lab-n/u1 unavailable` | 在客户端 10 s 超时出现一到两次 504 后，于 5 至 8 s 后返回 503 | 该 actor 在一台已停止的节点上处于 `ACTOR_STATE_RESUMING`。 | [4.3](#s-placement) |
| `actor xa/x2 unavailable: no worker has room for the actor` | 5.06 s 后返回 503 | 模板的 `workerSelector` 未匹配到任何 WorkerPool。文本与池满时相同，且该模板没有黄金标签。 | [3.6](#s-atespaces) |
| `error resuming actor lab-c/x1` | 0.08 s 内返回 500 | 由于节点本地快照已丢失，恢复失败。该 actor 现已崩溃。 | [3.5](#s-crashed-and-revertactor) |
| `error resuming actor lab-c/r1` | 0.41 s 内返回 500 | 请求在节点重启后很快到达，此时各 worker 尚未重新注册。该 actor 现已崩溃。 | [8.2](#s-when-a-dependency-is-down) |
| `error resuming actor lab-e/e-run` | 等待最多 9 s 后返回 500 | `ate-api-server` 无法读取 Postgres。 | [8.2](#s-when-a-dependency-is-down) |
| `ingress failed` | agentgateway 路由器上的任意失败状态码：我们实验中见到 404、500、503 和 504，源码中还有 401 和 403 | 除池满外，agentgateway 对所有入站失败统一返回的响应体。它不指出具体原因。我们在未知 actor、缺少路由请求头以及 Postgres 或 `ate-api-server` 不可用时都收到了它。请查看状态码和 `ate-error-reason` 响应头。 | [8.3](#s-symptom-cause-fix)、[8.2](#s-when-a-dependency-is-down)、[6.6](#s-the-dataplane-choice) |
| `method not allowed` | 405，agentgateway 路由器，8444 端口 | 向只接受 `CONNECT` 的端口发送了 `POST`。 | [6.1](#s-the-router-and-ingress) |
| `no worker has room for the actor`，前面无其他文本 | 503，agentgateway 路由器，来自源码 | agentgateway 上的池满错误。响应体前面没有 `actor ... unavailable:` 字样。 | [4.4](#s-request-parking) |
| `invalid actor reference` | 404，Envoy 路由器 | `ate-target-actor` 请求头不是 `atespace/name` 格式。 | [6.1](#s-the-router-and-ingress) |
| `upstream connect error or disconnect/reset before headers. reset reason: connection termination` | 约 0.06 s 内返回 503 | 沙箱内的进程已退出。该 actor 仍显示为 RUNNING，在我们最长的观测中持续了 20 分钟。 | [8.3](#s-symptom-cause-fix)、[3.5](#s-crashed-and-revertactor) |
| 同上文本，延迟更长 | 0.50 至 5.07 s 后返回 503 | 运行中 actor 所在的节点已停止。该 actor 仍显示为 RUNNING。我们探测的全部 150 个请求都出现了这种延迟。 | [8.3](#s-symptom-cause-fix)、[4.3](#s-placement) |
| 同上文本，出现在已打开的请求上 | 2.2 s 后返回 503 | 请求处理期间有挂起操作停止了该 actor。该 actor 显示为 SUSPENDED，下一个请求会重新恢复它。 | [3.3](#s-suspendactor-and-resumeactor) |
| 状态码 000，无响应体 | 客户端超时 | 请求挂起无响应。在我们的实验中，原因包括 Postgres 不可用，或通过 `kubectl ate proxy` 请求时 Kubernetes API server 不可用。 | [8.2](#s-when-a-dependency-is-down) |

### 源码中存在但我们实验未记录到的文本 {#s-ref-errors-texts-from-the-code-that-our-runs-did-not-record}

以下响应体见于 v1.0.0 的 Envoy 数据面路由器源码。其中 `X` 代表 actor 的 atespace 和名称。

| 文本 | 状态码 | 含义 | 章节 |
|---|---|---|---|
| `actor "X" unavailable: router at capacity` | 503 | 路由器的暂存队列已满，因此路由器在一次恢复尝试失败后直接拒绝了该请求。 | [4.4](#s-request-parking) |
| `actor X unavailable: another operation is in progress for this actor` | 503 | 另一个工作流在整个暂存预算期间一直持有该 actor 的租约。 | [4.4](#s-request-parking)、[8.1](#s-postgres-and-the-object-store) |
| `actor X authentication required` | 401 | `ate-api-server` 不接受路由器的身份。 | [5.2](#s-access-policies) |
| `actor X access denied` | 403 | `ate-api-server` 拒绝了路由器的恢复调用。 | [5.2](#s-access-policies) |
| `actor X request timed out` | 504 | 恢复操作未在截止时间前完成。 | [8.2](#s-when-a-dependency-is-down) |
| `request for actor X canceled by client` | 408 | 路由器等待期间客户端关闭了请求。客户端不会看到此应答，但路由器日志会记录它。 | [4.4](#s-request-parking) |

## 来自与路由器的 TLS 握手 {#s-ref-errors-from-a-tls-handshake-with-the-router}

| 文本 | 数据面 | 含义 | 章节 |
|---|---|---|---|
| `tlsv13 alert certificate required` | agentgateway | 客户端未发送证书。 | [5.1](#s-client-authentication) |
| `certificate unknown` | Envoy | 客户端证书中的身份不在入站允许列表中。 | [5.1](#s-client-authentication) |
| `Connection reset by peer` | agentgateway | 与上一行原因相同。 | [6.6](#s-the-dataplane-choice) |
| `SSL: no alternative certificate subject name matches target hostname 'atenet-router.ate-system.svc.cluster.local'` | 两者皆是 | 客户端使用了 Service 的完整长域名。路由器证书只对 `atenet-router.ate-system.svc` 有效。 | [6.1](#s-the-router-and-ingress) |

## 来自 actor 内部发起出站请求时 {#s-ref-errors-from-inside-an-actor-on-the-way-out}

| 文本 | 数据面 | 含义 | 章节 |
|---|---|---|---|
| `actor egress policy denied` | agentgateway，HTTP 403 | 出站策略中没有任何规则允许访问该目标。 | [6.2](#s-egresspolicy-and-default-deny) |
| `egress denied` | Envoy，HTTP 403 | 出站策略中没有任何规则允许访问该目标。 | [6.2](#s-egresspolicy-and-default-deny) |
| `status: NXDOMAIN` | 两者皆是 | DNS 中继只解析出站规则允许的域名。 | [6.3](#s-the-dns-relay) |
| `curl: (6) Could not resolve host: drip.egress-target.svc.cluster.local` | 两者皆是 | 原因同上，这是 `curl` 的报错形式。 | [6.3](#s-the-dns-relay) |
| `upstream connection failed` | agentgateway，HTTP 503 | `https` 规则对应的目标主机使用了网关不信任的证书，例如私有 CA 签发的证书。网关日志中会出现 `invalid peer certificate: UnknownIssuer`。 | [6.4](#s-tls-interception) |
| `upstream connect error or disconnect/reset before headers. reset reason: remote connection failure` | Envoy，HTTP 503 | 原因同上。网关日志中会出现 `CERTIFICATE_VERIFY_FAILED`。 | [6.4](#s-tls-interception) |

## 来自 kubectl ate 与安装器 {#s-ref-errors-from-kubectl-ate-and-the-installer}

| 文本 | 含义 | 章节 |
|---|---|---|
| `actor "f-deny" in atespace "lab-f" has no egress policy` | 对没有出站策略的 actor 执行 `get egress-policy`。该 actor 处于默认拒绝状态。 | [6.2](#s-egresspolicy-and-default-deny) |
| `egress_policy.rules[2].tls_passthrough.ports: Required value` | 透传规则必须指定 `ports`。 | [6.2](#s-egresspolicy-and-default-deny) |
| `Error: failed to connect to ate-api-server: no ready api pods in ate-system` | `ate-system` 中没有就绪的 `ate-api-server` pod。在一次实验中原因是 Postgres 不可用，另一次则是节点重启后 `ate-api-server` 尚未就绪。 | [8.2](#s-when-a-dependency-is-down)、[4.3](#s-placement) |
| `Error: failed to create actor: rpc error: code = AlreadyExists desc = Actor d2 already exists` | 试图使用一个因删除失败而停留在 `ACTOR_STATE_DELETING` 的 actor 名称来创建新 actor。其所在节点当时离线。 | [8.2](#s-when-a-dependency-is-down) |
| `Error: failed to create actor: rpc error: code = FailedPrecondition desc = Tag not found` | 对黄金标签已被删除的模板执行 `create actor --template`。`get actor-templates` 仍会列出该标签 ID。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| `Error: failed to create tag: rpc error: code = Aborted desc = another operation is in progress for this actor` | 对所在节点已停止且正在执行恢复的 actor 调用 `create tag`。 | [8.2](#s-when-a-dependency-is-down) |
| `Error: failed to create tag: rpc error: code = FailedPrecondition desc = Actor lab-n/t1 must be ACTOR_STATE_SUSPENDED to be tagged (got: ACTOR_STATE_RESUMING)` | 对非挂起状态的 actor 执行 `create tag`。我们也见过 `got: ACTOR_STATE_CRASHED` 的情况。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives)、[8.2](#s-when-a-dependency-is-down) |
| `Error: failed to create actor template: rpc error: code = InvalidArgument desc = actor_template.golden_egress_policy: Forbidden` | 模板包含预览字段，但缺少服务器端标志或客户端的 `--preview` 标志。 | [8.5](#s-limits-at-v1-0-0) |
| `Error: failed to list actors: rpc error: code = PermissionDenied desc = permission denied: principal "user:system%3Aserviceaccount%3Aate-users%3Aalice" lacks "can_list_actors" on "atespace:lab-v"` | 令牌有效，但没有任何访问策略允许该调用。对其他调用，同一句式会分别报出 `can_create_actor`、`can_list_workers`、`can_list_atespaces` 或 `can_create_access_policy`。 | [5.2](#s-access-policies) |
| `Error: failed to list actors: rpc error: code = Unauthenticated desc = invalid bearer token` | 令牌文件中没有面向受众 `api.ate-system.svc` 的有效令牌。 | [5.1](#s-client-authentication) |
| `Error: failed to resume actor: rpc error: code = Unavailable desc = while calling atelet Restore` | 控制面从节点重启恢复后的最初几秒内发起恢复。此时 worker 尚未重新注册。 | [4.3](#s-placement) |
| `Error: failed to resume actor: rpc error: code = Unavailable desc = worker b17a6492-9643-42f1-bfdb-8bb88ee46772 assigned to actor lab-c/w1 is unavailable` | 几秒后再次发起恢复。重启前的 worker 已被标为不可用。对位于已停止节点上的 actor 执行 `resume actor` 时，我们也收到了相同文本。 | [4.3](#s-placement)、[8.2](#s-when-a-dependency-is-down) |
| `Error: failed to revert actor: rpc error: code = Aborted desc = another operation is in progress for this actor` | 在已停止节点上的恢复操作尚未结束时执行回退。 | [3.5](#s-crashed-and-revertactor) |
| `Error: failed to revert actor: rpc error: code = FailedPrecondition desc = Actor lab-n/p3 is not in a revertable state (got: ACTOR_STATE_RESUMING, want one of [ACTOR_STATE_RUNNING ACTOR_STATE_CRASHED]` | 对已停止节点上停留在 `ACTOR_STATE_RESUMING` 的 actor 执行回退。我们的日志截断了文本末尾。源码中该文本以 `, or ACTOR_STATE_SUSPENDED with a node-local snapshot)` 结尾，即回退接受的第三种状态。 | [3.5](#s-crashed-and-revertactor) |
| `Error: failed to revert actor: rpc error: code = Unavailable desc = while calling atelet Terminate` | 对所在节点已停止的 actor 执行回退。该 actor 会停留在 `ACTOR_STATE_REVERTING`，故障期间的后续每次回退都返回相同文本。节点及其 `atelet` 恢复后，再执行一次回退在 0.2 s 内成功。 | [3.5](#s-crashed-and-revertactor)、[8.2](#s-when-a-dependency-is-down) |
| `Error: failed to suspend actor: rpc error: code = FailedPrecondition desc = MarkSuspending prerequisite not met for Actor: lab-n/d2 (got: ACTOR_STATE_RESUMING, want ACTOR_STATE_RUNNING)` | 对非运行中状态的 actor 执行挂起。我们实验中的对象是在已停止节点上处于 `ACTOR_STATE_RESUMING` 的 actor。 | [8.2](#s-when-a-dependency-is-down) |
| `Error: failed to suspend actor: rpc error: code = Internal desc = internal server error: workflow failed at step CallAteletSuspend: actor lab-c/j1 crashed` | 挂起操作发现沙箱已经死亡。该 actor 现已转为崩溃状态。 | [8.3](#s-symptom-cause-fix) |
| `Error: failed to update actor: rpc error: code = FailedPrecondition desc = actor must be ACTOR_STATE_SUSPENDED to change its actor template (got: ACTOR_STATE_RUNNING)` | 对运行中的 actor 执行 `update actor --template`。需先将其挂起。 | [3.1](#s-actortemplate-and-the-golden-snapshot) |
| `Error: manifest for actor "f-main" in atespace "lab-f" lacks the metadata.uid and metadata.version preconditions that "get egress-policy -o yaml" prints` | 更新操作必须指明要替换的当前版本。 | [6.2](#s-egresspolicy-and-default-deny) |
| `Error: rpc error: code = Unavailable desc = while calling atelet Terminate` | 对所在节点已停止的 actor 执行 `delete actor`。该 actor 会停留在 `ACTOR_STATE_DELETING`。 | [8.2](#s-when-a-dependency-is-down) |
| `Error: unknown flag "-A"` | `get workers` 没有全 atespace 标志。它默认列出所有命名空间的 worker。 | [2.2](#s-kubectl-ate) |
| `Error: while building the envoy-dataplane image: exit status 125` | 从源码安装需要 `docker buildx`。 | [2.1](#s-install-with-ate-setup) |
| `global has no access policy` | 在新安装实例上执行 `get access-policy --global`。此时只有引导所有者拥有全局角色。 | [5.2](#s-access-policies) |
| `Unable to connect to the server: EOF` | `kubectl` 无法连接 Kubernetes API server。运行中的 actor 仍在正常应答请求。 | [8.2](#s-when-a-dependency-is-down) |
| `unknown flag: --platform` | Docker 缺少 buildx 插件。这一行出现在上面的构建错误之前。 | [2.1](#s-install-with-ate-setup) |
| `Warning: no --token-file given; acting as the shared identity system:serviceaccount:ate-system:ate-client rather than as yourself. Pass --token-file to act as yourself.` | 未提供 `--token-file`，因此 CLI 使用了共享身份。 | [5.1](#s-client-authentication) |

## 来自 API 的状态码 {#s-ref-errors-from-the-api-as-status-codes}

| 状态码 | 触发场景 | 章节 |
|---|---|---|
| `FAILED_PRECONDITION` | 在不被接受的状态下发起生命周期调用，例如恢复已崩溃的 actor，或删除非空的 atespace | [状态参考](#s-ref-states) |
| `ABORTED` | 写入时指定了旧 `version`，或同一对象上有两个并发工作流。源码中的文本分别为 actor 或 worker 的 `concurrent update conflict, please retry`、`EgressPolicy version conflict` 以及 `another operation is in progress for this actor`。 | [API 参考](#s-ref-api-methods) |
| `InvalidArgument` | 清单未通过校验，例如透传规则缺少端口 | [6.2](#s-egresspolicy-and-default-deny) |
| `Internal` | 某个工作流步骤失败。错误文本会标出失败的步骤名。 | [8.3](#s-symptom-cause-fix) |

## 来自 kagent CLI {#s-ref-errors-from-the-kagent-cli}

| 文本 | 含义 | 章节 |
|---|---|---|
| `bind: address already in use` | 两个 CLI 调用同时在 8083 端口上打开了端口转发。 | [7.1](#s-kagent-on-substrate) |
| `kubectl port-forward exited before the server became ready` | 上述同一故障的第一行日志。 | [7.1](#s-kagent-on-substrate) |

Sources: capture/lab/P-node-loss/40-balt-suspend-resume-delete.tsv, capture/lab/P-node-loss/60-d-running.tsv, capture/lab/P-node-loss/74-second-revert.tsv, capture/lab/P-node-loss/80-tag-rescue.tsv, capture/lab/P-node-loss/96-golden-tag-deleted.txt, capture/lab/Q-network/g-dependency-loss-agw/12-probe-incluster.tsv, capture/lab/Q-network/i-model-gateway/20-results-agentgateway.txt, capture/lab/Q-network/i-model-gateway/20-results-envoy.txt, capture/lab/Q-network/i-model-gateway/41-egress-503-line.log, capture/lab/Q-network/i-model-gateway/44-envoy-egress-503.excerpt.log, capture/lab/Q-network/m-router-ports/agentgateway/10-port-probes.tsv, capture/lab/Q-network/m-router-ports/agentgateway/11-port-probes-supplement.txt, capture/lab/V-validation/06-template-move/10-move.tsv, capture/lab/V-validation/07-cross-namespace-pool/10-cross.tsv, capture/lab/V-validation/08-access-control/10-access.tsv, capture/lab/V-validation/10-preview-feature/10-preview.tsv, capture/lab/V-validation/11-process-exit-long-watch/10-watch.tsv, capture/lab/V-validation/12-suspend-during-request/10-inflight.tsv, capture/lab/N-demos/failure-drill/drill-run.log, capture/lab/L-gaps/multinode/70-stop-after-upload.tsv, capture/lab/L-gaps/multinode/75-stop-after-upload-revert.tsv, capture/lab/L-gaps/multinode/80-stop-before-upload.tsv, capture/lab/L-gaps/multinode/90-stop-while-running.tsv, capture/lab/L-gaps/multinode/93-after-node-return.tsv, capture/lab/L-gaps/restart/10-poll.tsv, capture/lab/I-capacity/01-unplanned-full-pool-503.tsv, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/D-durability/30-local-loss.tsv, capture/lab/D-durability/40-node-reboot.tsv, capture/lab/D-durability/44-r1-after-reboot.yaml, capture/lab/J-container-death/10-trace.tsv, capture/lab/E-dependency-loss/12-probe-incluster.tsv, capture/lab/E-dependency-loss/12-probe-proxy.tsv, capture/lab/E-dependency-loss/14-T1-cli-during.txt, capture/lab/E-dependency-loss/16-T3-kubectl-during.txt, capture/lab/G-dataplane/envoy/ingress-auth/, capture/lab/G-dataplane/agentgateway/ingress-auth/, capture/lab/F-egress/envoy/20-results.txt, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/F-egress/envoy/19-first-run-update-refused.txt, capture/lab/F-egress/envoy/19b-second-run-passthrough-ports-required.txt, capture/lab/A-quickstart/20-deploy-ate-system.FAILED-no-buildx.log, capture/lab/A-quickstart/60-state.log, capture/lab/A-quickstart/50-create-actor.log, capture/lab/K-kagent/latency/D-par-5.err; api/ateapi/v1/ateapi.proto (the status codes in the method comments), cmd/atenet/internal/router/ingress/errors.go, cmd/ateapi/internal/controlapi/workflow.go, workflow_revert.go, actor.go, worker.go and egress_policy.go at v1.0.0; agentgateway v1.7.0 crates/agentgateway/src/proxy/mod.rs and crates/agentgateway/src/http/substrate/ingress.rs.
