# 标志与预览特性

> 真正改变 actor 行为的标志并不多：`atelet` 上的两个快照计时器、路由器上的暂存预算，以及安装器中的数据面与镜像选择。

下面每张表都给出标志的字面写法以及 v1.0.0 源码中的默认值。凡是有记录的参数列表能够佐证的地方，表格也会给出我们安装实例的实际取值。各个组件还有更多标志，这些表格只收录本手册用到的、或会带来可观测行为变化的标志。

## 安装器 ate-setup {#s-ref-flags-and-gates-the-installer-ate-setup}

`ate-setup` 读取每项配置的优先级依次为命令行标志、配置文件、环境变量，最后是默认值。

| 标志 | 默认值 | 作用 | 章节 |
|---|---|---|---|
| `--image-repo`, `--image-tag` | 无 | 安装已发布的镜像。不传时，安装器会从代码签出目录构建全部镜像。两个标志必须成对传入。 | [2.1](#s-install-with-ate-setup) |
| `--kind` | `false`（环境变量 `ATE_INSTALL_KIND`） | 使用 kind 叠加配置：内置 Postgres、rustfs 以及本地镜像仓库。 | [2.1](#s-install-with-ate-setup) |
| `--namespace` | `ate-system` | 控制面所在的命名空间。 | [2.4](#s-what-the-install-created) |
| `--credential-provider` | 无，必填 | JSON 对象。`{"name":"k8s.io"}` 会安装读取 Kubernetes Secret 的提供方。`{"enabled":false}` 会关闭凭据注入。 | [6.5](#s-credential-injection) |
| `--ingress-allowed-spiffe-ids` | 无 | 路由器接受的客户端身份列表。不设值时，任何客户端都无法访问 actor。 | [5.1](#s-client-authentication) |
| `--atenet-dataplane` | `envoy` | `envoy` 或 `agentgateway`。用另一个值再运行一次即可切换在线集群的数据面。 | [6.6](#s-the-dataplane-choice) |
| `--sandbox-classes` | `gvisor,microvm` | 需要准备的沙箱类。在 kind 上默认值相同。 | [4.2](#s-sandbox-classes) |
| `--preview` | 空 | 在所有组件中统一开启的预览特性列表。 | 本页 |
| `--cluster-size` | `size0` | `size10` 假定你自行提供了专用的 PostgreSQL 节点。它会让内置 Postgres 请求 80 个 CPU 和 140 GiB 内存，并相应调整数据库参数。它不会自动创建或预留节点。切勿在 kind 或小型集群上使用。 | [8.1](#s-postgres-and-the-object-store) |
| `--rollout-timeout` | `60s` | 安装器等待每个工作负载就绪的时长。 | [2.1](#s-install-with-ate-setup) |
| `--cordon-system-infra-components` | 关闭 | 避免系统组件调度到 worker 节点上。配合 `size10` 使用时，正是这个标志让 Postgres 独占自己的节点。 | [8.4](#s-upgrade-and-stale-advice) |
| `--ateapi-log-level` | 无：保留已安装级别，否则为 `info` | `ate-api-server` 的日志级别。 | - |
| `--snapshot-location` | 无。kind 配置设为 `gs://ate-snapshots/`。 | `ate-api-server` 的 `--snapshot-location`。除非开启 `PerTemplateSnapshotLocation`，否则必填。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| `--actor-jwt-issuer` | `https://idp.<namespace>.svc` | 每个 actor JWT 中的签发者标识。 | [5.3](#s-actor-jwts) |
| `--actor-jwt-algorithm` | `ES256` | 新 actor JWT 密钥的签名算法：`ES256` 或 `RS256`。 | [5.3](#s-actor-jwts) |
| `--ateapi-authz-bootstrap-owners` | `system:serviceaccount:<namespace>:ate-client` | `ate-api-server` 的 `--authz-bootstrap-owners`。 | [5.2](#s-access-policies) |
| `--e2e-tuning` | `false` | 将 `atelet` 计时器设为上传延迟 2 s、分离延迟 30 s。仅供测试运行使用。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| `--setup-csi` | `none` | 顺带安装一个 CSI 驱动：`nfs`、`hostpath` 或 `both`。 | - |
| `--record-dir` | 当前用户的缓存目录 | 安装器写入每次安装记录的目录。 | [2.4](#s-what-the-install-created) |

`--credential-provider` 的帮助文本称凭据提供方需要 Envoy。但在我们的实验中，安装器配合 agentgateway 接受了 `{"name":"k8s.io"}`，并且凭据注入正常工作。

## atelet：快照何时变为持久快照 {#s-ref-flags-and-gates-atelet-when-a-snapshot-becomes-durable}

| 标志 | 默认值 | 作用 |
|---|---|---|
| `--snapshot-upload-delay` | `5m` | 异步挂起之后，快照在节点上等待多久才开始上传。 |
| `--snapshot-detach-delay` | `30m` | 已挂起的 actor 保持绑定在原节点并保留节点本地副本的时长。不得短于上传延迟。 |
| `--snapshot-upload-timeout` | `2m` | 单次上传尝试在计入体积宽限时间前的基础超时上限。每次连续失败都会把下一次的上限翻倍，最高为初始值的 8 倍。 |
| `--snapshot-upload-est-throughput-mib` | `100` | 体积宽限速率。每次尝试都会在基础超时之上额外获得按此速率（MiB 每秒）计算出的传输时间。 |
| `--snapshot-upload-workers` | `2` | 单个节点上并发执行的上传数。 |
| `--snapshot-detach-workers` | `2` | 单个节点上并发执行的分离操作数。 |
| `--snapshot-report-workers` | `1` | 并发向 `ate-api-server` 上报快照状态的线程数。 |
| `--snapshot-report-give-up-after` | `10m` | `atelet` 对失败的状态上报持续重试的时长。 |
| `--snapshot-cache-min-age` | `10m` | 存活时间短于该值的缓存快照文件不会被清理。 |
| `--snapshot-cache-fetch-timeout` | `10m` | 单个缓存快照文件的下载超时上限。若恢复在等待卡住的下载，就会阻塞这么久。 |
| `--actor-stats-poll-interval` | `1m` | `atelet` 采样 actor 资源用量的频率。 |
| `--drain-delay` | `0` | 收到 `SIGTERM` 后，`atelet` 继续接受新调用的时长。 |
| `--drain-timeout` | `5m` | 停止时，`atelet` 等待现有工作结束的时长。 |
| `--log-level` | `info` | 我们的源码安装使用了 `debug`。 |

```listing
title: 我们安装实例的 atelet 参数，使用默认计时器
source: capture/lab/D-durability/00-atelet-args.txt
lang: text
note: 完整文件。其中没有出现计时器标志，因此生效的是 5 分钟和 30 分钟的默认值。
---
atelet --localhost-registry-replacement=kind-registry:5000 --grpc-server-cred-bundle=/run/podidentity.podcert.ate.dev/credential-bundle.pem --client-ca-certs=/run/podidentity.podcert.ate.dev/trust-bundle.pem --log-level=debug --preview=
```

为了其中一项实验，我们缩短了两个计时器，从而只需几秒就能构造出从存储桶恢复的场景。[第 3.3 节](#s-suspendactor-and-resumeactor)使用了那次运行。

```listing
title: 使用短计时器的 atelet 参数
source: capture/lab/C-resume-vs-size/31-atelet-args-patched.txt
lang: text
note: 该文件单行内容的末尾部分。前四个标志与上文相同。
---
… --log-level=debug --preview= --snapshot-upload-delay=3s --snapshot-detach-delay=10s
```

更短的计时器会让快照更早进入存储桶。但分离延迟之后再恢复就要从存储桶读取，速度更慢。分离延迟之前恢复则仍使用节点本地副本。切勿把 3 s 这个值复制到面向用户的集群中。

## 路由器：请求暂存与端口 {#s-ref-flags-and-gates-the-router-parking-and-ports}

| 标志 | 默认值 | 作用 |
|---|---|---|
| `--parked-request-budget` | `5s` | 暂无可用 worker 时，路由器保留请求的时长。 |
| `--parked-request-max` | `1024` | 路由器同时保留的最大请求数。设为 `0` 会关闭请求暂存。 |
| `--parked-request-retry-interval` | `100ms` | 暂存请求两次重试之间的初始等待时间。 |
| `--parked-request-retry-factor` | `1.1` | 该等待时间的增长倍率。 |
| `--parked-request-retry-jitter` | `0.1` | 每次等待时间中的随机抖动比例，取值介于 0 和 1 之间。 |
| `--extproc-max-requests` | `0` | Envoy 连接到路由器进程的请求上限。设为 `0` 表示 `--parked-request-max` 的两倍，且不少于 1024。 |
| `--drain-delay` | `13s` | 收到 `SIGTERM` 后，路由器在开始排空前继续提供服务的时长。 |
| `--drain-timeout` | `0` | 排空阶段的超时上限。设为 `0` 表示暂存预算加 10 s 再加 5 s 余量，默认下为 20 s。显式指定的值不得小于暂存预算。暂存中的请求会在该时限内完成。 |
| `--route-timeout` | `5m` | 单个完整请求的超时上限。 |
| `--ingress-allowed-spiffe-ids` | 无 | 由安装器标志设置的入站允许列表。 |
| `--port-https` | `8443` | 接收携带 `ate-target-actor` 请求头的 HTTPS 监听端口。 |
| `--port-connect-tls` | `8444` | 接收 `CONNECT` 隧道的监听端口，`kubectl ate proxy` 使用它。 |
| `--upstream-connect` | `true` | 路由器使用 `CONNECT` 连接 worker。 |
| `--egress-policy-cache-ttl` | `10s` | 出站网关缓存已读取出站策略的时长。 |

```listing
title: 我们安装实例的路由器参数
source: capture/lab/I-capacity/17-router-args.txt
lang: text
note: 第一行的节选。其中没有出现暂存标志，因此暂存预算为默认的 5 秒。
---
atenet-router router --mode=ingress --namespace=ate-system … --port-https=8443 … --port-connect-tls=8444 … --drain-delay=13s --ingress-allowed-spiffe-ids=spiffe://cluster.local/ns/ate-system/sa/atenet-client --preview=
```

我们实验中每次 `no worker has room` 响应所见的 5.05 至 5.16 s，就是这个暂存预算加上请求自身耗时。[第 4.4 节](#s-request-parking)解释了这一机制。

## ate-api-server 与 ate-controller {#s-ref-flags-and-gates-ate-api-server-and-ate-controller}

| 组件 | 标志 | 默认值 | 作用 |
|---|---|---|---|
| `ate-api-server` | `--snapshot-location` | 无。除非开启 `PerTemplateSnapshotLocation`，否则必填。 | 持久快照的地址前缀，例如 `gs://ate-snapshots/`。若既未设置该值也未开启该特性，服务器无法启动。 |
| `ate-api-server` | `--postgres-schema` | `substrate` | 存放全部数据表的 schema。 |
| `ate-api-server` | `--postgres-pool-max-conns` | `0` | 读写连接池的大小，授权器也会共用它。`0` 表示保留连接串或驱动默认值。owner、watch 和 readiness 连接池不受此值控制。 |
| `ate-api-server` | `--template-resync-interval` | `20s` | 协调器检查模板及其黄金快照的周期。 |
| `ate-api-server` | `--authz-bootstrap-owners` | 无。必填，至少一个。`ate-setup` 设为 `ate-client`。 | 只要被该标志列出就始终拥有全局所有者角色的身份，无论存储的全局访问策略如何设置。 |
| `ate-api-server` | `--actor-jwt-issuer` | 无。必填。`ate-setup` 设为 `https://idp.ate-system.svc`。 | 每个 actor JWT 中的签发者标识。必须是无查询串、无片段的 `https` 地址。 |
| `ate-api-server` | `--drain-delay`, `--drain-timeout` | `13s`, `15s` | 单个副本停止前和停止期间的等待时间。 |
| `ate-controller` | `--dns-egress-policy` | 空 | 安装清单将其设为 `enforce-in-atunnel`，让 DNS 中继执行出站策略。 |
| `ate-controller` | `--worker-sync-concurrency` | `2` | 控制器同时将多少个 worker pod 注册为 Worker 记录。 |

还有两项上限写死在源码中，没有对应标志。worker 在收到 `SIGTERM` 后会给其上的 actor 留出 30 分钟。`ate-api-server` 会在 10 分钟后终止任意调用。

## 预览特性 {#s-ref-flags-and-gates-preview-features}

除非两端开关同时打开，否则预览特性默认关闭。

1. 服务器端开关。每个组件都接受 `--preview`，值为特性名列表或 `ALL`。安装器标志会将同一个值传给全部组件。
2. 客户端开关。请求必须携带请求头 `Ate-Preview-Allowed: true`。`kubectl ate --preview` 会自动附加它。

| 名称 | 允许使用的字段 | 默认值 |
|---|---|---|
| `ExternalVolumes` | 模板中的 `volumes[].external`，配合 CSIDriverConfig 使用 | 关闭 |
| `GoldenEgressPolicy` | 模板中的 `goldenEgressPolicy` | 关闭 |
| `PerTemplateSnapshotLocation` | 模板中的 `snapshotConfig.storageLocation` | 关闭 |

文档称，在某特性开启期间创建的对象，在特性关闭后仍可继续使用 {{docs}}。这只对校验阶段成立：服务器不会重新检查未改动的值。源码中存在两处文档未写明的运行时影响 {{code}}。

| 关闭的特性 | 已使用该特性的对象会发生什么 |
|---|---|---|
| `ExternalVolumes` | 恢复带有外部卷的 actor 会失败，报错 `external volumes are not supported unless the ExternalVolumes preview gate is enabled`。 |
| `PerTemplateSnapshotLocation` | 服务器会忽略模板上的 `snapshotConfig.storageLocation`。新快照会写入 `--snapshot-location`。 |
| `GoldenEgressPolicy` | 我们在源码中未发现运行时检查。 |

我们没有实际运行这两种关闭场景。只有在移除所有使用该特性的对象之后，才应关闭该特性。

我们在 x86 服务器虚拟机上对这两个开关的四种组合做过一次测试。测试请求为 `kubectl ate create actor-template`，提交的文件包含 `goldenEgressPolicy` 字段。

| `ate-api-server` 上的 `--preview` | `kubectl ate` 上的 `--preview` | 结果 |
|---|---|---|
| 空 | 未传入 | `Error: failed to create actor template: rpc error: code = InvalidArgument desc = actor_template.golden_egress_policy: Forbidden` |
| 空 | 传入 | 同样报错 |
| `GoldenEgressPolicy` | 未传入 | 同样报错 |
| `GoldenEgressPolicy` | 传入 | 接受，30 s 内生成黄金标签 |

错误信息只点出了字段名，没有点出特性名。用 `kubectl ate get` 读取新建模板时不需要传入客户端标志。此次测试只给 `ate-api-server` 打开了服务器端开关，测试结束后已恢复原参数。我们记录下的其余所有参数列表均为空值 `--preview=`，因此其余所有实验均关闭了这三项特性。

## 集群必须启用的 Kubernetes 特性 {#s-ref-flags-and-gates-kubernetes-features-that-the-cluster-must-have}

Substrate 使用 Kubernetes pod 证书来签发自身证书。kind 建集群脚本为此开启了三项 Kubernetes 特性和一个 API 组。

| 名称 | 类型 |
|---|---|
| `ClusterTrustBundle` | Kubernetes 特性 |
| `ClusterTrustBundleProjection` | Kubernetes 特性 |
| `PodCertificateRequest` | Kubernetes 特性 |
| `certificates.k8s.io/v1beta1` | API 组与版本 |

缺少这几项能力的集群无法启动 Substrate 组件。我们在每次测试中运行的都是 Kubernetes 1.37.0。

Sources: cmd/ate-setup/commands.md and docs/guides/operator-install.md (installer settings), cmd/atelet/main.go, cmd/atelet/snapshotcache.go and cmd/atelet/internal/snapshottracker/background.go (atelet flags and timer defaults), cmd/atenet/internal/router/cmd.go, cmd/atenet/internal/router/ingress/parking.go, cmd/atenet/internal/router/xds.go and cmd/atenet/internal/router/egress/policycache.go (router flags and defaults), cmd/atenet/internal/router/config.go (the drain timeout), cmd/ateapi/main.go, cmd/ateapi/internal/controlapi/workflow_resume.go and snapshot_helpers.go (the runtime checks of preview features), cmd/ate-setup/internal/config/setting.go and load.go, cmd/ate-setup/internal/cmd/deploy.go, cmd/ate-setup/internal/steps/postgres.go and microvm.go, manifests/ate-install/components/e2e/kustomization.yaml, cmd/atelet/internal/snapshottracker/report.go, cmd/atecontroller/, internal/preview/preview.go, docs/dev/preview-gates.md and hack/create-kind-cluster.sh at v1.0.0; capture/lab/D-durability/00-atelet-args.txt, capture/lab/C-resume-vs-size/31-atelet-args-patched.txt, capture/lab/I-capacity/17-router-args.txt, capture/lab/G-dataplane/00-install/steps.tsv, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/V-validation/10-preview-feature/10-preview.tsv, capture/lab/V-validation/10-preview-feature/tmpl-gep.yaml, capture/lab/V-validation/10-preview-feature/11-patch-on.log.
