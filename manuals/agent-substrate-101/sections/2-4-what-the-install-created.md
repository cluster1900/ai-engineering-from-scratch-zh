# 安装创建了什么

> 系统安装过程在三个命名空间里创建了 15 个运行中的 pod 和三种自定义资源，并把所有 atespace、模板、actor 和 worker 都存入了 `kubectl` 看不到的 Postgres 中。

安装毫无报错地结束了，而 `kubectl get pods -A` 现在打印出一整页你从未取过名字的 pod。下周其中某一个名字就会出现在报错信息里。你需要弄清每个 pod 负责什么、哪些组件有第二个副本，以及你的 actor 究竟存在哪里。

读完本节后，你能说出安装创建的每一个 pod 的职责。你还能分辨哪些对象存在 etcd 中、哪些存在 Postgres 中，以及哪些 pod 只运行单副本。

## 各个 pod {#s-what-the-install-created-the-pods}

这是我们从源码安装之后的 `ate-system` 命名空间。使用发布镜像安装会创建完全相同的 pod。

```listing
title: ate-system 中的 pod
source: capture/lab/A-quickstart/60-state.log
lang: text
note: 节选自 kubectl get pods -A -o wide 的十二行。每行的 IP 和节点列已略去。
---
NAMESPACE                          NAME                                         READY   STATUS      RESTARTS   AGE …
ate-system                         ate-api-server-696d95dd66-9q7f8              2/2     Running     0          117s …
ate-system                         ate-api-server-696d95dd66-t85dd              2/2     Running     0          117s …
ate-system                         ate-controller-7479ff54f-jrrtc               1/1     Running     0          114s …
ate-system                         ate-idp-server-7c46c85d94-66sf2              1/1     Running     0          116s …
ate-system                         ate-idp-server-7c46c85d94-cfbt4              1/1     Running     0          116s …
ate-system                         atelet-sqzvr                                 2/2     Running     0          113s …
ate-system                         atenet-egress-78f759fcb8-74d4m               3/3     Running     0          76s …
ate-system                         atenet-router-86454b57f5-7vtp5               2/2     Running     0          112s …
ate-system                         k8s-credential-provider-8df9859f8-jcfll      1/1     Running     0          89s …
ate-system                         postgres-0                                   2/2     Running     0          7m13s …
ate-system                         rustfs-54c86945fb-w9pnn                      1/1     Running     0          109s …
ate-system                         rustfs-bucket-init-bvq6z                     0/1     Completed   0          109s …
```

[图 2.4](#fig-2-4) 按命名空间将所有 pod 分组，并用对应角色的颜色加以区分。

```figure
id: fig-2-4
kind: layers
title: 安装在 kind-control-plane 上创建的组件
claim: 安装过程把控制面、数据面、节点代理、Postgres 和对象存储放进了单节点上的同一个命名空间里.
caption: 每个方框代表我们安装中的一个工作负载。蓝色为控制面，靛蓝色为数据面，紫色为 worker 与沙箱，青色为持久状态，灰色表示 Substrate 之外的组件。 From capture/lab/A-quickstart/60-state.log.
```

每个工作负载各有明确职责：

| 工作负载 | Pod 数量 | 职责 |
|---|---|---|
| `ate-api-server` | 2 | API 与调度器。同时服务 `kubectl ate` 和 router，并将所有状态保存在 Postgres 中 {{code}} |
| `ate-controller` | 1 | 将每个 WorkerPool 转换为 worker pod 的 Deployment，并向 `ate-api-server` 注册每个 worker pod {{code}} |
| `ate-idp-server` | 2 | 发布用于验证 actor JWT 的公钥。[第 5.3 节](#s-actor-jwts)会用到它 |
| `atelet` | 每个节点 1 个 | 节点代理。负责拉取镜像、恢复和制作沙箱检查点、在节点本地保存快照并执行上传 {{code}} |
| `atenet-router` | 1 | 入站网关。校验客户端证书，向 `ate-api-server` 查询 actor 位置，并转发请求 |
| `atenet-egress` | 1 | 出站网关。每个 actor 的每一条出站连接都必须经过它 |
| `k8s-credential-provider` | 1 | 读取 Kubernetes Secret 以支持凭证注入 |
| `postgres-0` | 1 | Substrate 的数据库 |
| `rustfs` | 1 | kind 环境下的快照对象存储。云端安装则使用云存储桶 |
| `rustfs-bucket-init` | 已完成的 Job | 一次性创建名为 `ate-snapshots` 的存储桶 |

还有一个 pod 运行在自己独立的命名空间中。`podcertificate-controller` 负责签发供 pod 证明自身身份的证书。它依赖于集群脚本开启的那三项 Kubernetes 预览特性 {{code}}。

## 哪些组件只有单副本 {#s-what-the-install-created-what-has-one-replica}

数一下清单里的 pod 数量。只有 `ate-api-server` 和 `ate-idp-server` 各有两个副本，其余所有组件都只有一个。

```figure
id: fig-2-4b
kind: layers
title: ate-system 中的 pod，每个对象对应一个 pod
claim: 在 ate-system 中只有 ate-api-server 和 ate-idp-server 运行两个 pod，而包括 router 和 Postgres 在内的其余每个工作负载都只运行一个.
caption: 每个图形代表我们安装中的一个 pod，摆放在所属命名空间的底板与节点平台上。塔形代表服务器，带端口的低矮单元代表网关。圆柱体代表 Postgres，桶形代表对象存储，虚线轮廓代表已完成的 Job。徽标标明了对应程序所属的项目。 From capture/lab/A-quickstart/60-state.log.
```

这对其中三个组件尤为关键。发往所有 actor 的每个请求都要经过 `atenet-router`，且 `ate-api-server` 每次都要读取 Postgres。[第 1.2 节](#s-one-request-from-client-to-actor)展示了完整路径。这意味着单个 router pod 和单个 Postgres pod 挡在所有 actor 前面。内置 Postgres 没有第二个副本，也没有故障切换能力 {{code}}。

对于你本机的 kind 集群，这样完全够用。但只要涉及别人会依赖的环境，继续推进前请先读[第 8.1 节](#s-postgres-and-the-object-store)。那一节会讲外部数据库以及 Postgres 中断对请求的影响。

## 三种自定义资源 {#s-what-the-install-created-three-custom-resources}

安装过程向 Kubernetes 注册了三种自定义资源：

```listing
title: Agent Substrate 的自定义资源
source: capture/lab/A-quickstart/60-state.log
lang: text
---
NAME                       SCOPE        VERSIONS      CREATED AT
csidriverconfigs.ate.dev   Cluster      v1(storage)   2026-11-12T10:05:33Z
sandboxconfigs.ate.dev     Cluster      v1(storage)   2026-11-12T10:05:33Z
workerpools.ate.dev        Namespaced   v1(storage)   2026-11-12T10:05:33Z
```

**WorkerPool：** 一种命名空间级对象，用于声明一定数量、特定沙箱类型的 worker pod。它是日常中唯一需要用普通 `kubectl` 管理的 Substrate 对象。[第 4.1 节](#s-workerpool)会详细讲解它。

`SandboxConfig` 在整个集群范围内描述一种沙箱类型。安装过程创建了两个：`gvisor-default` 和 `microvm` {{docs}}。`CSIDriverConfig` 属于用于卷支持的预览特性，相关测试列入下一版计划。

其余所有对象都是 Postgres 中的行记录：atespace、模板、actor、标签、worker、出站策略和访问策略。因此 `kubectl get` 不会列出它们，etcd 备份里不包含它们，Kubernetes RBAC 规则也管不到它们。要备份你的 actor，必须备份 Postgres 和对象存储。默认挂起产生的快照大约在 5 分钟后才到达对象存储，因此在此之前的备份里不会包含它。[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)给出了这些计时器，[第 3.6 节](#s-atespaces)和[第 5.2 节](#s-access-policies)讲解命名空间与访问控制。

## 演示命名空间 {#s-what-the-install-created-the-demo-namespace}

`deploy demo counter` 创建了 `ate-demo-counter` 命名空间以及其中名为 `counter` 的 WorkerPool。`ate-controller` 把它展开成三个 worker pod。每个 pod 运行包含 gVisor 沙箱的 `ateworker-gvisor` 镜像。

该演示还创建了两样 `kubectl` 查不到的东西：`ate-demo-counter` atespace 和 `counter` 模板。要用插件来读取它们：

```bash
kubectl get workerpools -A
kubectl ate get atespaces
kubectl ate get actor-templates -a ate-demo-counter
```

这里的 atespace 和 Kubernetes 命名空间恰好同名，但它们是两个完全独立的对象。atespace 只是 Substrate 的命名分组，与 Kubernetes 命名空间没有任何绑定关系。

worker pod 不是普通的 pod。它以 root 身份运行并持有 `SYS_ADMIN` 和 `NET_ADMIN` 能力，因为它需要拉起沙箱 {{docs}}。请只在你信任这些权限的节点上运行 WorkerPool。[第 4.2 节](#s-sandbox-classes)会讲解沙箱类型。

## 遥测命名空间 {#s-what-the-install-created-the-telemetry-namespace}

kind 配置档还会安装包含三个 pod 的 `otel-system`：一个 OpenTelemetry collector、Prometheus 和 Jaeger {{docs}}。它们不属于 Substrate 本体，但负责接收它的指标与链路追踪数据。

从第一天起它们就很有用。给任意 `kubectl ate` 命令加上 `--trace`，转发 Jaeger 端口即可打开链路追踪：

```bash
kubectl port-forward -n otel-system svc/jaeger 16686:16686 &
kubectl ate get actor my-counter-1 -a ate-demo-counter --trace
```

## 单机资源开销 {#s-what-the-install-created-what-it-costs-on-one-machine}

**我们实测**在一台 16 vCPU、23 GB 的 x86 服务器虚拟机上统计过一次发布镜像安装的体积。Docker 占用了 2.1 GB 镜像空间和 4.8 GB 卷空间。包含操作系统和 Go 缓存在内，整台虚拟机共使用了 13 GB 磁盘。

**我们实测**在运行 Docker Desktop 的 Apple silicon 笔记本电脑上测过一次内存占用。安装刚完成、尚未创建任何 actor 时，kind 节点占用了 2.7 GiB 内存。

安装还在集群外部留下了两样东西。第一样是第二个容器，即本地镜像仓库：

```listing
title: 宿主机上的容器
source: capture/lab/A-quickstart/60-state.log
lang: text
---
kind-control-plane kindest/node:v1.37.0
kind-registry registry:3
```

第二样是一个文件。`ate-setup` 会在你的用户缓存目录中记录每次安装的配置，每个 kubeconfig 上下文对应一个文件。在 Linux 上路径为 `~/.cache/ate-setup/installs/`，在 macOS 上为 `~/Library/Caches/ate-setup/installs/`，也可以用 `--record-dir` 指定其他位置 {{code}}。保留好这个文件，之后你可以通过它查到当前集群安装时传入了哪些参数。

```takeaways
- 管理 WorkerPool 用 kubectl，管理其他一切对象用 kubectl ate。
- 备份 Postgres 和对象存储，因为 Kubernetes 备份不包含你的 actor。
- 把默认安装中的 atenet-router 和 postgres-0 视为单点故障。
- 只在你放心授予 root 和 SYS_ADMIN 权限的节点上运行 worker pod。
- 保留好 ate-setup 为集群写出的配置记录文件。
```

Sources: capture/lab/summary/install-steps.json, capture/lab/A-quickstart/60-state.log, capture/lab/A-quickstart/22-deploy-ate-system-retry.log, capture/lab/A-quickstart/30-deploy-counter.log, capture/lab/G-dataplane/00-install/60-state.log, capture/lab/G-dataplane/00-install/20-deploy-ate-system-prebuilt.log, capture/lab/G-dataplane/envoy/15-all-images.tsv, capture/lab/M-mac-arm64/60-state.log, capture/lab/B-lifecycle/13-workers.txt; manifests/ate-install, cmd/atecontroller, cmd/atelet, cmd/ateapi, docs/concepts/architecture.md, docs/reference/api-guide.md, docs/reference/kubectl-ate.md, and hack/create-kind-cluster.sh at v1.0.0.
