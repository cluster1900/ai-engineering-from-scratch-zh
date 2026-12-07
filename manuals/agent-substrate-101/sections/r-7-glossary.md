# 术语表

> 下表每个术语在全手册中只有唯一含义，最后一列标出对其进行解释的章节。

各释义来自 Agent Substrate v1.0.0 的源码、文档以及我们的实验记录。代码字体表示你实际输入或在输出中读到的字面名称。

| 术语 | 本手册中的含义 | 详见章节 |
|---|---|---|
| 访问策略（Access policy） | 一组绑定列表，用于在单个 atespace 或整个安装实例范围内授予 API 角色 | [5.2](#s-access-policies) |
| Actor | 带有身份和状态的隔离工作负载，Substrate 可将其挂起为快照并在匹配的 worker 上恢复。当某节点持有其最新快照时，它会在该节点上恢复 | [1.1](#s-what-substrate-does-and-what-it-leaves-to-you) |
| Actor JWT | 声明单个 actor 身份的签名令牌，出站网关可将其附加到出站请求中 | [5.3](#s-actor-jwts) |
| `ACTOR_STATE_CRASHED` | 沙箱、worker 或恢复过程丢失后的 actor 状态。只有回退或删除操作能离开该状态。 | [3.5](#s-crashed-and-revertactor) |
| ActorTemplate | 描述由它创建的 actor 的容器、资源上限和快照保真度的记录 | [3.1](#s-actortemplate-and-the-golden-snapshot) |
| Agent（kagent） | 一个 AgentTemplate 与一个 Harness 的组合，kagent 会将其编译为一个 ActorTemplate | [7.1](#s-kagent-on-substrate) |
| agentgateway | 开源代理，Substrate 可用它替代 Envoy 作为数据面运行 | [6.6](#s-the-dataplane-choice) |
| AgentTemplate | 保存智能体的模型、提示词和工具定义的 kagent 对象 | [7.1](#s-kagent-on-substrate) |
| 异步挂起（Asynchronous suspend） | 快照落到节点本地后即返回的挂起模式，不等待上传到存储桶。为默认模式。 | [3.3](#s-suspendactor-and-resumeactor) |
| `ate-api-server` | Substrate API 服务器。它提供两个 gRPC 服务，也是唯一读写 Postgres 的组件。 | [1.2](#s-one-request-from-client-to-actor) |
| `ate-controller` | 将每个 WorkerPool 转化为 worker pod 并将其注册为 worker 的组件 | [2.4](#s-what-the-install-created) |
| `ate-idp-server` | 发布 actor JWT 验证公钥的组件 | [5.3](#s-actor-jwts) |
| `ate-setup` | Substrate 仓库中的安装器程序 | [2.1](#s-install-with-ate-setup) |
| `atelet` | 运行在每个节点上的 Substrate 代理。它驱动本节点的 worker，并在节点与存储桶之间搬运快照。 | [2.4](#s-what-the-install-created) |
| `atenet-egress` | 出站网关：actor 的每条出站连接都必须经过的数据面 pod | [6.2](#s-egresspolicy-and-default-deny) |
| `atenet-router` | 路由器：接收发往 actor 的每个请求并将其转发至 worker 的数据面 pod | [6.1](#s-the-router-and-ingress) |
| Atespace | 用于归组 actor、模板和标签并承载一条访问策略的名称。它是 Substrate 内部记录，与 Kubernetes 命名空间没有任何关联。 | [3.6](#s-atespaces) |
| 压舱 actor（Ballast actor） | 我们的测试用 actor。它在内存中持有指定 MiB 数的随机字节，并在每次请求时读取每个 MiB 中的一个字节。 | [3.3](#s-suspendactor-and-resumeactor) |
| 绑定（Binding） | 访问策略中的一个条目，表示单个角色及其持有者身份列表 | [5.2](#s-access-policies) |
| 引导所有者（Bootstrap owner） | 通过服务器标志 `--authz-bootstrap-owners` 指定、始终持有全局所有者角色的主体 | [5.2](#s-access-policies) |
| 存储桶（Bucket） | 存放持久快照的对象存储位置。在我们的集群中，它是 rustfs 上的 `ate-snapshots`。 | [8.1](#s-postgres-and-the-object-store) |
| 已崩溃（Crashed） | 沙箱或 worker 丢失、或恢复失败后的 actor 状态。只有回退或删除操作能离开该状态。 | [3.5](#s-crashed-and-revertactor) |
| 凭据注入（Credential injection） | 出站网关用 actor 自身从未持有过的密钥替换出站请求中的请求头 | [6.5](#s-credential-injection) |
| 凭据提供方（Credential provider） | 向出站网关返回上述密钥的服务 | [6.5](#s-credential-injection) |
| 数据面（Dataplane） | 路由器与出站网关的统称，可基于 Envoy 或 agentgateway 构建 | [6.6](#s-the-dataplane-choice) |
| 默认拒绝（Default deny） | 没有匹配出站规则的 actor 无法连接任何主机，也无法解析任何域名 | [6.2](#s-egresspolicy-and-default-deny) |
| DNS 中继（DNS relay） | 沙箱网络内的解析器，只应答出站策略允许的域名 | [6.3](#s-the-dns-relay) |
| 持久快照（Durable snapshot） | 文件已存入存储桶、存储状态为已完成的快照 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| EgressPolicy | 单个 actor 的出站规则集合，指明它可访问的主机和端口以及网关需替换的请求头 | [6.2](#s-egresspolicy-and-default-deny) |
| 纪元（Epoch） | worker 进程启动时获得的编号。同一 worker 更早纪元上的 actor 会转为崩溃状态。 | [API 参考](#s-ref-api-methods) |
| 仅文件快照（Files-only snapshot） | 卷级保真度的快照。它只保留持久目录，恢复时进程会重新启动。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| 首次调用（First call） | 发往新建 actor 的第一个请求，其中包含从黄金快照恢复的过程 | [3.1](#s-actortemplate-and-the-golden-snapshot) |
| 黄金快照（Golden snapshot） | Substrate 为每个模板启动一次 actor 并生成的基准快照，供此后新建的 actor 直接恢复 | [3.1](#s-actortemplate-and-the-golden-snapshot) |
| 黄金标签（Golden tag） | Substrate 用来存放模板黄金快照的标签 | [3.1](#s-actortemplate-and-the-golden-snapshot) |
| gVisor | 在用户态内核下运行 actor 的沙箱类。API 没有默认沙箱类，每个 WorkerPool 都必须明确指定一个。计数器演示的池指定的是 gVisor。 | [4.2](#s-sandbox-classes) |
| Harness | 执行智能体并决定何时挂起其 actor 的运行框架。在 kagent 中，它同时也是指明 WorkerPool 和快照存储位置的对象。 | [7.1](#s-kagent-on-substrate) |
| 入站允许列表（Ingress allowlist） | 路由器接受的客户端身份列表 | [5.1](#s-client-authentication) |
| 安装器（Installer） | `ate-setup` 程序，用于从标签签出目录安装和卸载 Agent Substrate | [2.1](#s-install-with-ate-setup) |
| 拦截 CA（Interception CA） | 其私钥用来签发出站网关在 `https` 规则下向 actor 展示的证书的证书颁发机构 | [6.4](#s-tls-interception) |
| kagent | 面向 Kubernetes 的开源智能体框架。1.0.0 版本自带一套自己的 Substrate 发行版。 | [7.1](#s-kagent-on-substrate) |
| `kubectl ate` | 面向 Substrate API 的命令行插件 | [2.2](#s-kubectl-ate) |
| 租约（Lease） | Postgres 中的一行记录，赋予单个工作流修改单个对象的权限。工作流会不断续租，距上次续租 30 秒后过期。 | [8.1](#s-postgres-and-the-object-store) |
| microVM | 在小型虚拟机中运行 actor 的沙箱类。需要节点具备 KVM 支持。 | [4.2](#s-sandbox-classes) |
| 模拟模型（Mock model） | 我们 kagent 集群中以固定内容应答模型调用的服务器，用于把模型耗时降至接近于零 | [7.1](#s-kagent-on-substrate) |
| 模型网关（Model gateway） | agentgateway 的一种工作模式，用于将请求路由至模型提供方并施加预算与故障转移策略。它与 Substrate 数据面相互独立。 | [7.2](#s-agentgateway) |
| 节点本地快照（Node-local snapshot） | 存放在节点磁盘上的快照副本。异步挂起后、上传完成前，它是唯一副本。 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| 对象存储（Object store） | 承载存储桶的服务：我们的集群中使用 rustfs，文档中对应 Google Cloud Storage 或 S3 | [8.1](#s-postgres-and-the-object-store) |
| 暂存请求（Parked request） | 路由器在重试恢复 actor 期间保持打开状态的请求 | [4.4](#s-request-parking) |
| 暂存预算（Parking budget） | 没有可用 worker 时，路由器在返回 503 之前保留请求的时长。默认值为 5 s。 | [4.4](#s-request-parking) |
| 占位请求头（Placeholder header） | actor 发送的携带非密钥值的请求头，用来告知网关执行密钥替换 | [6.5](#s-credential-injection) |
| 放置（Placement） | 为待恢复的 actor 选定目标 worker 的过程 | [4.3](#s-placement) |
| 插件（Plugin） | `kubectl-ate` 二进制文件，每条以 `kubectl ate` 开头的命令都由 `kubectl` 调用它执行 | [2.2](#s-kubectl-ate) |
| 预览特性（Preview feature） | 必须同时由服务器标志 `--preview` 和客户端请求头放行才会开启的特性 | [标志参考](#s-ref-flags-and-gates) |
| 主体（Principal） | `ate-api-server` 从凭据推导出的身份，也是访问策略授予角色的对象名称 | [5.1](#s-client-authentication) |
| 代理（Proxy） | `kubectl ate proxy actor`：打开本地监听端口，经由路由器向单个 actor 转发 TCP 流量 | [2.3](#s-your-first-actor-and-the-proxy) |
| 请求暂存（Request parking） | 在暂无空闲 worker 时，路由器暂留请求并反复重试的机制 | [4.4](#s-request-parking) |
| 恢复（Resume） | 在某个 worker 上从最新快照还原 actor。路由器对每个请求都会触发这一操作。 | [3.3](#s-suspendactor-and-resumeactor) |
| `ResumeActor` | 将已挂起 actor 放置到 worker 上并还原其最新快照的 API 调用 | [3.3](#s-suspendactor-and-resumeactor) |
| 回退（Revert） | 让 actor 回到最近一次持久快照，并丢弃此后产生的一切状态 | [3.5](#s-crashed-and-revertactor) |
| `RevertActor` | 丢弃 actor 当前运行态，使其回到最近一次已完成持久快照对应挂起状态的 API 调用 | [3.5](#s-crashed-and-revertactor) |
| 路由请求头（Routing header） | 值为 `<atespace>/<actor>` 的 HTTP 请求头 `ate-target-actor`，告诉路由器请求的目标去向 | [6.1](#s-the-router-and-ingress) |
| 沙箱（Sandbox） | worker 为单个 actor 启动的隔离运行环境 | [4.2](#s-sandbox-classes) |
| 沙箱类（Sandbox class） | 沙箱的类型：`gvisor` 或 `microvm` | [4.2](#s-sandbox-classes) |
| SandboxConfig | 指明某一沙箱类的运行时版本及其文件清单的 Kubernetes 对象 | [4.2](#s-sandbox-classes) |
| 会话（Session） | 在 kagent 中指一次对话。kagent 将每个会话映射为一个 actor。 | [7.1](#s-kagent-on-substrate) |
| 共享身份（Shared identity） | `ate-system` 中的 ServiceAccount `ate-client`，未提供令牌时 `kubectl ate` 默认使用它 | [5.1](#s-client-authentication) |
| 快照（Snapshot） | 一次挂起操作保存下来的 actor 状态 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| 快照缓存（Snapshot cache） | 节点上用于保留已下载快照文件以供后续恢复复用的目录 | [8.1](#s-postgres-and-the-object-store) |
| 快照保真度（Snapshot fidelity） | 快照保存内容的完整程度：仅持久卷、加上根文件系统，或再包含进程内存 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives) |
| SPIFFE ID | 客户端证书中的身份标识，例如 `spiffe://cluster.local/ns/ate-system/sa/atenet-client` | [5.1](#s-client-authentication) |
| 常驻端口转发（Standing port-forward） | 持续保持打开的单个 `kubectl port-forward`，避免并发 CLI 调用各自开启转发而冲突 | [7.1](#s-kagent-on-substrate) |
| 挂起（Suspend） | 为运行中的 actor 写出快照并释放其占用的 worker | [3.3](#s-suspendactor-and-resumeactor) |
| `SuspendActor` | 为运行中的 actor 制作检查点、停止其沙箱并释放 worker 槽位的 API 调用 | [3.3](#s-suspendactor-and-resumeactor) |
| 同步挂起（Synchronous suspend） | 等快照写入存储桶之后才返回的挂起模式 | [3.3](#s-suspendactor-and-resumeactor) |
| 标签（Tag） | 已挂起 actor 快照的具名副本，可供新 actor 直接作为起点启动 | [3.4](#s-snapshot-fidelity-and-where-a-snapshot-lives)、[API 参考](#s-ref-api-methods) |
| TLS 拦截（TLS interception） | 出站网关终止 actor 发起的 TLS 连接并自行向目标主机建立新连接，从而能够读取请求内容 | [6.4](#s-tls-interception) |
| TLS 透传（TLS pass-through） | 出站网关检查服务器名称后，不解密直接转发 TLS 连接 | [6.4](#s-tls-interception) |
| 信任包（Trust bundle） | 保存拦截 CA 证书的文件，使 actor 能够校验被拦截的连接。只有模板挂载了来源为 `trustBundle` 的 `systemInfo` 卷时，沙箱里才会有它，且 actor 内部代码也必须配置为信任它。 | [6.4](#s-tls-interception) |
| 轮次（Turn） | 在 kagent 中指一条用户消息及其对应的回复。kagent 会在每轮前恢复 actor，在每轮后将其挂起。 | [7.1](#s-kagent-on-substrate) |
| 唤醒探针（Wakeup probe） | 模板中定义的 HTTP 检查，恢复过程会等待它通过一次后再将 actor 计为运行中 | [3.1](#s-actortemplate-and-the-golden-snapshot) |
| 热调用（Warm call） | 发往已经处于运行中状态的 actor 的请求 | [3.3](#s-suspendactor-and-resumeactor) |
| Worker | WorkerPool 中已向 API 注册的单个 pod，在容量上限内托管多个 actor。 | [4.1](#s-workerpool) |
| Worker 选择器（Worker selector） | 模板或 actor 上用于限定可托管它的 worker 池的标签条件 | [4.3](#s-placement) |
| WorkerPool | 按同一镜像和同一资源规格申请一组 worker pod 的 Kubernetes 对象 | [4.1](#s-workerpool) |

Sources: api/ateapi/v1/ateapi.proto, api/infra/k8s/ate/v1/, docs/reference/glossary.md and docs/reference/api-guide.md at v1.0.0; the definitions in every file under sections/; capture/lab/C-resume-vs-size/main.go (the ballast actor), capture/lab/K-kagent/agent/ (the mock model).
