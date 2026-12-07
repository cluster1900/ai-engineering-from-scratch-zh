# 对象与字段

> 其中三种类型是描述 worker 容量的 Kubernetes 对象，其余所有 Substrate 对象都只能通过 Substrate API 返回。

本文中的字段名沿用 `kubectl ate -o yaml` 打印的驼峰命名形式。proto 文件中使用对应的蛇形命名。标为预览的字段除非开启相应预览特性，否则会被拒绝，详见[标志参考](#s-ref-flags-and-gates)。

## Kubernetes 资源类型，组为 ate.dev/v1 {#s-ref-objects-and-fields-kubernetes-kinds-group-ate-dev-v1}

这三种资源通过 `kubectl apply` 管理。

### WorkerPool（命名空间作用域） {#s-ref-objects-and-fields-workerpool-namespaced}

| 字段 | 含义 |
|---|---|
| `spec.replicas` | worker pod 的数量。在被修改前保持固定。 |
| `spec.workerImage` | worker 镜像，决定 pod 启动的沙箱运行时。 |
| `spec.sandboxClasses[].name` | `gvisor` 或 `microvm`。 |
| `spec.sandboxClasses[].configRef.name` | 该沙箱类使用的 SandboxConfig。省略时应用该类的默认配置。 |
| `metadata.labels` | WorkerPool 对象自身的标签。模板按这些标签选择池，池中每个 worker 也会上报它们。 |
| `spec.template.labels` | 附加到 worker Deployment 及其 pod 的标签。Substrate 没有任何选择器会读取它们。 |
| `spec.template.resources` | worker 容器的资源请求与上限。其中的上限会成为 worker 上报的容量。 |
| `spec.template.nodeSelector`, `tolerations`, `nodeAffinity`, `priorityClassName`, `annotations`, `serviceAccountName` | 透传给 worker pod。 |
| `status.replicas`, `status.readyReplicas` | 实际观测到的 pod 数量。 |
| `status.sandboxClasses[].conditions` | 每个沙箱类的 `Resolved` 状态条件，附带类似 `SandboxConfigNotFound` 的原因。 |

```listing
title: 恢复实验所用的 WorkerPool
source: capture/lab/C-resume-vs-size/pool.yaml
lang: yaml
note: 此处展示 WorkerPool 文档，省略了其前的 Namespace 文档。
---
apiVersion: ate.dev/v1
kind: WorkerPool
metadata:
  name: ballast
  namespace: lab-c
  labels:
    workload: ballast
spec:
  replicas: 2
  workerImage: localhost:5001/ateworker-gvisor@sha256:ad6957f41bccaa8bb5f3eb5b34b7812babb862f1a3187a11578c21a7d799491c
  sandboxClasses:
  - name: gvisor
  template:
    resources:
      limits:
        cpu: "2"
        memory: 3Gi
      requests:
        cpu: 500m
        memory: 3Gi
```

没有设置资源上限的 worker 容器会把整台节点的容量上报为自身容量。[第 4.1 节](#s-workerpool)展示了这种情况。

### SandboxConfig（集群作用域） {#s-ref-objects-and-fields-sandboxconfig-cluster}

| 字段 | 含义 |
|---|---|
| `spec.sandboxClass` | `gvisor` 或 `microvm`。 |
| `spec.defaultVersion` | 新 actor 启动时使用的版本。 |
| `spec.versions[].name` | 版本名称。 |
| `spec.versions[].state` | `Enabled` 或 `Disabled`。 |
| `spec.versions[].assets` | 每种架构对应的运行时文件列表，每项包含 `url` 和 `sha256`。 |

注解 `sandboxconfig.ate.dev/is-class-default` 用来标记某个沙箱类的默认配置。

### CSIDriverConfig（集群作用域，由预览特性使用） {#s-ref-objects-and-fields-csidriverconfig-cluster-used-by-a-preview-feature}

| 字段 | 含义 |
|---|---|
| `spec.driverName` | CSI 驱动名称。 |
| `spec.controllerEndpoint` | CSI 控制器的地址。 |
| `spec.nodeSocketOverride` | 节点套接字的替代路径。 |
| `spec.tls.enabled`, `spec.tls.usePodIdentity`, `spec.tls.serverName` | 控制器连接的 TLS 配置。 |

## 所有 API 对象的元数据 {#s-ref-objects-and-fields-metadata-of-every-api-object}

| 字段 | 含义 |
|---|---|
| `metadata.atespace` | 所属 atespace。对 worker、atespace 和访问策略为空。访问策略的请求会在单独的字段中指明其 atespace。 |
| `metadata.name` | 对象名称，在其 atespace 内唯一。 |
| `metadata.uid` | 由服务器分配。复用旧名称的新对象会获得新的 uid。 |
| `metadata.version` | 每次写入都会递增。更新操作必须指明当前值。 |
| `metadata.createTime`, `updateTime`, `deleteTime` | 时间戳。 |

## Actor {#s-ref-objects-and-fields-actor}

| 字段 | 含义 |
|---|---|
| `actorTemplate.atespace`, `actorTemplate.name` | 该 actor 所属的模板。 |
| `sourceTag` | 该 actor 启动所基于的标签（如有）。 |
| `workerSelector.matchLabels` | 进一步收窄模板的 worker 选择器。池必须同时匹配两个选择器（逻辑与）。修改在下次恢复时生效。 |
| `status.state` | 七种状态之一，见[状态参考](#s-ref-states)。 |
| `status.workerAssignment` | 当 worker 持有该 actor 时存在，包含 `workerPod`、`workerPool`、`workerNamespace`、`workerPodIps`、`nodeName`、`workerEpoch`、`sandboxRuntime`。 |
| `status.assignedNode` | actor 运行时为其所在 worker 的节点，挂起后为其本地快照所在节点。该值会保留到分离延迟结束（默认 30 分钟，`--snapshot-detach-delay`）或执行回退。 |
| `status.snapshots[]` | 该 actor 的快照列表，见下文。 |
| `status.lastAssignedGeneration` | 挂起操作分配的最新代际号。回退不会降低它，因此它可能高于当前保留的最新快照的代际号。 |
| `status.crash.message`, `status.crash.crashTime` | 在 actor 进入 `ACTOR_STATE_CRASHED` 时设置，回退后清除。 |
| `status.externalVolumes` | 预览特性：该 actor 的 CSI 卷列表。 |

### status.snapshots 中的单条记录 {#s-ref-objects-and-fields-one-entry-of-status-snapshots}

| 字段 | 含义 |
|---|---|
| `uuid` | 快照地址的最后一段。 |
| `generation` | 计数器。每次挂起加一。 |
| `owner` | `SNAPSHOT_OWNER_ACTOR`，或者表示 actor 借用了黄金快照或标签快照的 `SNAPSHOT_OWNER_TAG`。 |
| `fidelity` | `SNAPSHOT_FIDELITY_VOLUMES`、`SNAPSHOT_FIDELITY_ROOTFS` 或 `SNAPSHOT_FIDELITY_MEMORY`。 |
| `locality` | 仍保留本地副本的节点名。节点副本移除后该字段消失。 |
| `durableSnapshot.state` | 上传完成前为 `SNAPSHOT_STORAGE_STATE_PENDING`，完成后变为 `SNAPSHOT_STORAGE_STATE_COMPLETED`。 |
| `durableSnapshot.object.snapshotUri` | 存储桶中的快照地址。 |
| `sandboxRuntime` | 沙箱类与版本属性：`architecture`、`cpu_features`、`sandbox_bundle_hash`。 |
| `actorTemplateUid` | 生成该快照时所对应的模板 UID。 |

异步挂起之后，actor 会带有两条快照记录：较早的已完成记录和新的待上传记录。[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)追踪了它们的变化过程。

## ActorTemplate {#s-ref-objects-and-fields-actortemplate}

| 字段 | 含义 |
|---|---|
| `workerSelector.matchLabels` | 按 WorkerPool 对象的 `metadata.labels` 选择 worker 池，可跨任意命名空间匹配。 |
| `containers[]` | `name`、`image`、`command`、`args`、`env`、`volumeMounts`、`securityContext.capabilities`、`resources`。 |
| `containers[].wakeupProbe` | `httpGet.path`、`httpGet.port`、`timeoutSeconds`。恢复过程会等待一次探针成功。 |
| `volumes[]` | `name` 以及一种来源：`durableDir`、`image.reference`、`systemInfo` 或 `external`（预览特性）。 |
| `volumes[].systemInfo` | 一种来源：`actorMetadata.items[]` 或 `trustBundle`。每项包含 `path` 和 `field`，后者可为 `ACTOR_METADATA_FIELD_NAME`、`ACTOR_METADATA_FIELD_ATESPACE` 或 `ACTOR_METADATA_FIELD_UID`。 |
| `resources.limits.cpuMillicores`, `resources.limits.memoryBytes` | 必填。actor 运行期间由 worker 预留这两项资源。 |
| `snapshotConfig.preferredFidelity` | 挂起时的最高保真度。实际快照的保真度可能更低，因此应读取快照自身的保真度字段。 |
| `snapshotConfig.goldenSnapshotConfig.mode` | `GOLDEN_SNAPSHOT_MODE_ENABLED` 或 `GOLDEN_SNAPSHOT_MODE_DISABLED`。 |
| `snapshotConfig.storageLocation` | 预览特性：该模板专用的快照存储位置。 |
| `goldenEgressPolicy.rules` | 预览特性：仅用于黄金 actor 的出站规则。 |
| `status.goldenSnapshotStatus` | `goldenTag`、`snapshotTime`、`errorMessage`。 |

```listing
title: 50 MiB 压舱 actor 的模板
source: capture/lab/C-resume-vs-size/tmpl-50.yaml
lang: yaml
note: 完整文件。
---
metadata:
  atespace: lab-c
  name: ballast-50
workerSelector:
  matchLabels:
    workload: ballast
containers:
- name: ballast
  image: localhost:5001/ballast@sha256:93dba82ad560e7fc4ccb2a33a63d64713b519a7895ba3fd98130ce789eab7fd3
  command:
  - /ballast
  - --mb=50
  wakeupProbe:
    httpGet:
      path: /readyz
      port: 80
resources:
  limits:
    cpuMillicores: 1000
    memoryBytes: 320864256
snapshotConfig:
  preferredFidelity: SNAPSHOT_FIDELITY_MEMORY
```

## EgressPolicy {#s-ref-objects-and-fields-egresspolicy}

每个策略归属一个 actor，包含 `metadata` 和 `rules[]`。每条规则恰好采用以下三种形式之一。

| 规则形式 | 字段 | 含义 |
|---|---|---|
| `http` | `hostnames`, `ports`, `effects` | 发往指定主机的明文 HTTP。端口默认为 80。 |
| `https` | `hostnames`, `ports`, `effects` | 由网关拦截的 TLS，因此网关可以读取并改写请求。 |
| `tlsPassthrough` | `hostnames`, `ports` | 由网关不解密直接转发的 TLS。`ports` 为必填项。 |

`ports` 可以是 `all`，也可以是 `numbers` 列表。`effects.replaceHeaders[]` 包含 `header`、`prefix` 以及一种来源：指向已存储密钥的 `credentialUri`，或带有 `audiences` 与 `expirationSeconds` 的 `actorJwt`。[第 6.5 节](#s-credential-injection)展示了这两种来源。

## `Tag`、`Atespace`、`Worker` 与 `AccessPolicy` {#s-ref-objects-and-fields-tag-atespace-worker-accesspolicy}

| 对象 | 字段 | 含义 |
|---|---|---|
| Tag | `sourceActor`, `scope`, `status.snapshot` | 快照的具名副本。`scope` 为 `TAG_SCOPE_ATESPACE` 或 `TAG_SCOPE_PUBLISHED`。 |
| Atespace | `metadata.name` | 用于归组 actor、模板、标签以及一条访问策略的名称。 |
| Worker | `workerNamespace`, `workerPool`, `workerPod`, `workerPodUid`, `nodeName`, `labels` | 单个已注册的 worker pod。其名称是不透明标识，因此应通过 `workerPod` 和 `workerPodUid` 识别 pod。`labels` 是其所属 WorkerPool 的 `metadata.labels` 副本。 |
| Worker | `status.ips` | worker pod 的 IP 地址，每个 IP 协议族至多一个。 |
| Worker | `status.issuedEpoch`, `status.registeredEpoch`, `status.observedEpoch` | worker 进程的 epoch 计数器。`registeredEpoch` 递增意味着旧进程已退出，服务器随之将其上的 actor 标记为崩溃。 |
| Worker | `status.state` | `WORKER_STATE_ACTIVE`、`WORKER_STATE_DRAINING` 或 `WORKER_STATE_UNAVAILABLE`。 |
| Worker | `status.capacity`, `status.allocated` | `cpuMillicores`、`memoryBytes` 和 `actors`，对应 `kubectl ate get worker` 的打印内容。 |
| Worker | `status.sandboxClasses[]` | 该 worker 可运行与恢复的沙箱类和运行时版本。 |
| AccessPolicy | `bindings[].role`, `bindings[].members` | 为单个 atespace 或整个安装实例向各身份授予角色。 |

Sources: api/infra/k8s/ate/v1/workerpool_types.go, sandboxconfig_types.go and csidriverconfig_types.go, api/ateapi/v1/ateapi.proto (messages ResourceMetadata, Actor, ActorStatus, Snapshot, WorkerAssignment, ActorTemplate, Container, Volume, SnapshotConfig, EgressPolicy, EgressRule, CredentialHeader, Tag, Atespace, Worker, WorkerStatus, AccessPolicy, Binding) at v1.0.0; capture/lab/C-resume-vs-size/pool.yaml, capture/lab/C-resume-vs-size/tmpl-50.yaml, capture/lab/B-lifecycle/22-actor-after-async-suspend.yaml, capture/lab/B-lifecycle/23-actor-after-sync-suspend.yaml, capture/lab/B-lifecycle/25-actor-crashed.yaml, capture/lab/D-durability/46-after-reboot-followup.txt, capture/lab/F-egress/envoy/19b-second-run-passthrough-ports-required.txt.
