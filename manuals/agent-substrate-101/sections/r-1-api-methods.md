# API 方法

> v1.0.0 版本的 Substrate API 包含两个共 50 个方法的 gRPC 服务，以及四个可由第三方实现的插件服务。

`ate-api-server` 在同一端口提供这两个服务，即 `ate-system` 中名为 `api` 的 Service 的 443 端口。proto 包名为 `substrate.ateapi.v1`，因此方法的完整名称形如 `/substrate.ateapi.v1.Control/GetActor`。Go 包路径为 `go.ate.dev/substrate/api/ateapi/v1`。客户端按[第 5.1 节](#s-client-authentication)所述完成认证，每个 `Control` 方法都会对照[第 5.2 节](#s-access-policies)中的访问策略进行校验。

下表列出每个方法、它在 v1.0.0 中的作用，以及调用它的 `kubectl ate` 命令。短横线表示 CLI 没有对应命令。我们的实验调用了全部 actor 方法、全部出站策略方法，以及模板、atespace 和 worker 的创建、获取与列表方法。`UpdateActor` 在[第 3.1 节](#s-actortemplate-and-the-golden-snapshot)的模板迁移中运行过。我们的实验还在[第 5.2 节](#s-access-policies)中创建、替换并删除了一条 atespace 访问策略，并读取了全局访问策略。

我们在[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)中创建了三个标签、从它们启动了三个 actor，并删除了标签。我们没有测试过修改标签作用域。

## Control：actor {#s-ref-api-methods-control-actors}

| 方法 | 作用 | `kubectl ate` |
|---|---|---|
| `CreateActor` | 从模板或标签创建一个 actor。新创建的 actor 处于 `ACTOR_STATE_SUSPENDED`。 | `create actor` |
| `GetActor` | 返回单个 actor 及其状态和快照列表。 | `get actor <name>` |
| `ListActors` | 列出单个或全部 atespace 中的 actor。 | `get actor` |
| `UpdateActor` | 修改 actor 的模板或 worker 选择器。需要提供 `uid` 和 `version`。 | `update actor` |
| `SuspendActor` | 为运行中的 actor 制作检查点并生成新快照。已挂起的 actor 会原样返回。`options.mode` 默认为异步模式。 | `suspend actor` |
| `ResumeActor` | 从最新快照恢复已挂起的 actor。运行中的 actor 会原样返回，且 `resumed=false`。路由器对每个请求都会调用它，并依赖这一返回行为。 | `resume actor` |
| `RevertActor` | 将 actor 回退到其持久快照对应的 `ACTOR_STATE_SUSPENDED` 状态。接受已崩溃的 actor、运行中的 actor，以及持有节点本地快照的已挂起 actor。也接受已处于 `ACTOR_STATE_REVERTING` 的 actor，用于重试。在我们的实验中，这种重试只有在 actor 所在节点恢复后才会成功。回退操作会调用 actor 所属节点上的 `atelet`。只有当已挂起 actor 的最新快照已经持久化时，才会在不调用 `atelet` 的情况下继续执行 {{code}}。 | `revert actor` |
| `DeleteActor` | 停止工作负载、释放 worker 并删除记录。接受任意状态。 | `delete actor` |
| `MintActorJwt` | 签发声明 actor 身份的令牌。仅允许出站网关调用。 | - |

## Control：出站策略 {#s-ref-api-methods-control-egress-policies}

每个 actor 对应一个出站策略对象。[第 6.2 节](#s-egresspolicy-and-default-deny)解释了它的规则。

| 方法 | 作用 | `kubectl ate` |
|---|---|---|
| `CreateActorEgressPolicy` | 为 actor 创建出站策略。 | `create egress-policy <actor> -f` |
| `GetActorEgressPolicy` | 返回该出站策略。 | `get egress-policy <actor>` |
| `UpdateActorEgressPolicy` | 替换该出站策略。需要提供 `metadata.uid` 和 `metadata.version`。 | `update egress-policy <actor> -f` |
| `DeleteActorEgressPolicy` | 删除该出站策略。actor 恢复为默认拒绝。 | `delete egress-policy <actor>` |

## Control：模板、标签与 atespace {#s-ref-api-methods-control-templates-tags-and-atespaces}

| 方法 | 作用 | `kubectl ate` |
|---|---|---|
| `CreateActorTemplate` | 创建模板。随后由协调器构建其黄金快照。 | `create actor-template -f` |
| `GetActorTemplate` | 返回单个模板及其黄金快照的状态。 | `get actor-template <name>` |
| `ListActorTemplates` | 列出模板。 | `get actor-template` |
| `DeleteActorTemplate` | 删除模板、其黄金 actor 以及其黄金标签。 | `delete actor-template` |
| `CreateTag` | 为已挂起 actor 的持久快照副本命名。如果快照尚未上传，会先触发上传。 | `create tag --actor` |
| `GetTag` | 返回单个标签。 | `get tag <name>` |
| `ListTags` | 列出标签。 | `get tag` |
| `UpdateTag` | 在 `atespace` 和 `published` 之间切换标签的作用域。 | `update tag --scope` |
| `DeleteTag` | 删除标签及其快照。仍从该标签启动的 actor 此后无法再恢复。它也接受模板的黄金标签，随后针对该模板执行 `create actor` 会报错 `Tag not found`。 | `delete tag` |
| `CreateAtespace` | 创建 atespace。 | `create atespace` |
| `GetAtespace` | 返回单个 atespace。 | `get atespace <name>` |
| `ListAtespaces` | 列出 atespace。 | `get atespace` |
| `DeleteAtespace` | 删除空的 atespace。若其中仍有 actor 或标签则会失败。 | `delete atespace` |

## Control：worker {#s-ref-api-methods-control-workers}

这些方法大多由 `ate-controller` 和 `atelet` 调用。运维人员通常只读取 worker，很少直接写入。

| 方法 | 作用 | `kubectl ate` |
|---|---|---|
| `ListWorkers` | 列出各 worker 及其容量与已预留资源。 | `get worker`, `top worker` |
| `GetWorker` | 返回单个 worker。 | `get worker <name>` |
| `ListWorkerActorAssignments` | 列出单个 worker 上分配的 actor。 | - |
| `CreateWorker` | 在 worker pod 获得地址后注册该 worker。初始状态为不可用。 | - |
| `UpdateWorker` | 更新控制器观测到的池状态。 | - |
| `DeleteWorker` | 删除 worker 记录。 | - |
| `DrainWorker` | 将 worker 标记为终止中。调度器不再向其放置新 actor。该操作不可逆。 | - |
| `MarkWorkerAvailable` | 将不可用的 worker 转为活跃状态。 | - |
| `MarkWorkerUnavailable` | 将活跃的 worker 转为不可用，例如在其 pod 尚未就绪时。 | - |

## Control：访问策略 {#s-ref-api-methods-control-access-policies}

| 方法 | 作用 | `kubectl ate` |
|---|---|---|
| `GetGlobalAccessPolicy` | 返回整个安装实例唯一的全局访问策略。 | `get access-policy --global` |
| `CreateGlobalAccessPolicy` | 创建全局访问策略。安装时指定的所有者始终拥有此权限。 | `create access-policy --global -f` |
| `UpdateGlobalAccessPolicy` | 替换全局访问策略。空的绑定列表会移除除安装所有者之外的全部授权。 | `update access-policy --global -f` |
| `GetAtespaceAccessPolicy` | 返回单个 atespace 的访问策略。 | `get access-policy -a` |
| `CreateAtespaceAccessPolicy` | 创建 atespace 访问策略。 | `create access-policy -a -f` |
| `UpdateAtespaceAccessPolicy` | 替换 atespace 访问策略。 | `update access-policy -a -f` |
| `DeleteAtespaceAccessPolicy` | 删除 atespace 访问策略。 | `delete access-policy -a` |

全局访问策略没有删除方法。

## WorkerService：仅供 atelet 调用 {#s-ref-api-methods-workerservice-for-atelet-only}

每个节点上的 `atelet` 会调用以下八个方法。你的客户端永远不会直接调用它们。了解这些方法有助于读懂你看到的日志行和状态。

| 方法 | 作用 |
|---|---|
| `AcquireWorkerEpoch` | 在 worker 进程启动时为其分配一个新的 epoch 编号。 |
| `RegisterWorker` | 记录该 worker 进程正在该 epoch 下运行。属于更早 epoch 的 actor 会变为崩溃状态。 |
| `SetWorkerSandboxRuntimes` | 上报该 worker 可以运行和恢复哪些沙箱类及版本。 |
| `MintWorkerActorCertificate` | 为代表某个 actor 行动的 worker 签发证书。其 SPIFFE 路径以 `worker-for-actor` 开头，因此它不是 actor 本身的身份。 |
| `MintWorkerActorJwt` | 为代表某个 actor 行动的 worker 签发令牌。其 subject 为 `worker-for-actor/<atespace>/<name>`，代表的是 worker。 |
| `RequestActorSuspend` | 代表 worker 请求控制面挂起某个 actor。`atelet` 会转发来自 worker 侧库函数的调用，但 v1.0.0 中没有任何二进制文件导入该库。因此没有任何组件会触发它。 |
| `ReportActorSnapshotState` | 上报某个待上传快照已到达存储桶，或该 actor 已离开节点。 |
| `ReportActorCrashed` | 上报某个沙箱已终止。actor 会从运行中转为崩溃状态。 |

## 插件服务 {#s-ref-api-methods-plugin-services}

Substrate 通过 gRPC 调用以下服务。仓库中内置了每个服务的一份实现，第三方也可以提供自己的实现。

| 服务 | 方法 | 调用方 | 用途 |
|---|---|---|---|
| `NodeProvider` | `FetchSnapshot`, `UploadSnapshot` | `atelet` | 在节点与存储桶之间传输快照文件 |
| `ControlProvider` | `CleanupSnapshot`, `CopySnapshot` | `ate-api-server` | 删除快照，以及为标签复制快照 |
| `AssetProvider` | `FetchAsset` | `atelet` | 下载沙箱运行时文件 |
| `CredentialProvider` | `FetchSecret` | 出站网关 | 返回用于替换请求头的密钥，如[第 6.5 节](#s-credential-injection)所示 |

## 所有方法共享的约定 {#s-ref-api-methods-conventions-that-every-method-shares}

- **名称：** 对象通过 atespace 和名称共同寻址。worker 和 atespace 只有名称。
- **前置条件：** 每个对象都有 `metadata.uid` 和 `metadata.version`。如果更新或带条件删除指定了旧版本，调用会返回 `ABORTED`。
- **错误状态：** 在不被接受的状态下发起生命周期调用，会返回 `FAILED_PRECONDITION`。我们记录下的案例是对已崩溃的 actor 执行恢复。
- **列表：** 列表方法接受 `page_size` 和 `page_token`。
- **超时截止：** 服务器会在 10 分钟后终止任意调用。
- **预览字段：** 处于预览特性保护下的字段会被拒绝，除非服务器启用了该特性且客户端发送了请求头 `Ate-Preview-Allowed: true`。

Sources: capture/lab/P-node-loss/86-tags.txt, capture/lab/P-node-loss/74-second-revert.tsv, capture/lab/P-node-loss/96-golden-tag-deleted.txt, api/ateapi/v1/ateapi.proto (services Control and WorkerService, and the request messages), api/objectstore/v1/objectstore.proto, api/credprovider/v1/credprovider.proto, cmd/ateapi/main.go (the port and the deadline), cmd/kubectl-ate/internal/cmd/ (the command for each method) and docs/dev/preview-gates.md at v1.0.0; capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/F-egress/envoy/20-results.txt, capture/lab/A-quickstart/60-state.log, capture/lab/K-kagent/session1/ (the methods that our runs called).
