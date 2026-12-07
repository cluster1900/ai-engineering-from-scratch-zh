# GKE 上的 Substrate

> GKE 上的 Agent Substrate 本质上是一套安装程序及其文档，用于在你的自管 GKE Standard 集群中运行该系统，Google 并不代管其控制面。

你的团队正在使用 GKE，你看到新闻说 Agent Substrate 已在 GKE 上正式可用（GA）。于是你打开集群控制面板想找一个勾选框，却什么也没找到，`gcloud` 也没有对应命令。本版手册并未实际在 GKE 上运行 Substrate。本节内容基于 2026-11-12 查阅的 Google 官方文档和安装程序代码，并在关键之处明确注明来源。在 GKE 上做一次实测运行已列为下一版的首要计划，见[下一版计划](#s-next-edition)。

读完本节后，你能说明 GKE 安装程序创建了哪些资源、又把哪些运维工作留给了你。你也能对照要求核验集群，并找出限制恢复速率的配额。

## “在 GKE 上运行”意味着什么 {#s-substrate-on-gke-what-on-gke-means}

GKE 上的 Agent Substrate 是部署在你自己的 GKE Standard 集群里的开源软件 {{docs}}。Google 提供安装程序、文档和监控仪表盘，但并不代管它的控制面或数据库。两者都作为 Pod 运行在你的集群中，由你的团队负责值守运维。

| Google 提供的内容 | 由你运维的内容 |
|---|---|
| `ai-on-gke/substrate-gke` 仓库中的安装程序 | `ate-api-server`、`ate-controller` 与 `ate-idp-server` |
| 官方文档与容量规划指南 | PostgreSQL 实例及其磁盘 |
| Cloud Monitoring 仪表盘 | 每个节点上的数据面与 `atelet` |
| GKE 集群自身的 Kubernetes 控制面 | 挂起调度、扩缩容、升级以及每个 WorkerPool |

该产品本身不收额外费用。你按常规 GKE 价格为集群、磁盘、存储桶以及安装程序创建的镜像仓库付费 {{docs}}。

因此，如果有人称 Substrate 是 Google Cloud 的全托管能力，那就超出了文档所承诺的范围。[当依赖宕机时](#s-when-a-dependency-is-down)一节中的控制面故障模式在 GKE 上同样由你承担。

## 安装程序创建了什么 {#s-substrate-on-gke-what-the-installer-creates}

安装程序是在你本地机器上运行的交互式工具。它依赖 `git`、Go、`make`、`kubectl`、`gcloud` CLI 和 `gke-gcloud-auth-plugin`，还需要带 buildx 插件的 Docker，因为它会从源码构建 Substrate 镜像并推送到你的项目中。由于 Cloud Shell 的磁盘空间太小，该安装程序无法在 Cloud Shell 中运行 {{docs}}。

```figure
id: fig-7-3
kind: tree
title: GKE 安装程序创建的资源
claim: 安装程序会在你的项目中创建云资源，并在集群内安装与 ate-setup 在 kind 上相同的控制面.
caption: 从上往下读。左列是 setup-gcp 工具创建的资源。右列是 ate-setup 工具安装的组件，它们全部由你自行运维。 From the Google Cloud documentation for Agent Substrate on GKE and the installer repository at v1.0.0-gke.0.
```

安装程序会依次询问镜像来源、项目、集群、存储桶名称以及入站客户端，随后调用两个工具。`setup-gcp` 负责创建云资源；`ate-setup` 负责安装集群组件，它与[使用 ate-setup 安装](#s-install-with-ate-setup)在 kind 上使用的工具完全相同。

安装过程中有四个细节容易耽误时间。

- **显式指定版本标签。** 文档有一页说安装程序会构建最新版本，而后面一段又写着 v1.0.0。请直接输入标签 `v1.0.0`。
- **列明入站客户端身份。** 安装程序会要求填写允许访问 router 的客户端 SPIFFE ID。Counter 演示中的端口转发步骤在这样的集群上行不通，因为你的笔记本电脑不在允许列表里。
- **做好已有集群触发控制面升级的准备。** 安装程序会启用 `podcertificaterequests` 和 `clustertrustbundles` API，文档提示这项更新大约耗时 10 分钟。
- **清理后手动删除数据库磁盘。** 清理命令不会删除 PostgreSQL 的 500 GiB 磁盘，在你手动删掉之前它会一直计费。

## 环境要求 {#s-substrate-on-gke-requirements}

| 项目 | 要求 |
|---|---|
| 集群模式 | GKE Standard，不支持 Autopilot。 |
| 版本 | 控制面与所有节点池均为 1.37 或更高版本，不支持 Extended 发布通道。 |
| 集群特性 | Dataplane V2、Workload Identity Federation for GKE 与 Managed OpenTelemetry。新建集群时安装程序会自动开启它们；若复用已有集群，该集群必须已经启用 Dataplane V2。 |
| Worker 节点 | 仅限 x86，`c3-standard-4` 或更大规格，不支持 E2 机型。 |
| GKE Sandbox | 在承载 worker 的节点池上必须关闭。 |
| microVM 沙箱类 | 需要嵌套虚拟化，或 x86 裸金属机型。嵌套虚拟化只能在创建节点池时启用。 |
| 加速器 | actor 内不支持 GPU，也不支持 TPU。 |
| 单节点超过约 800 个沙箱 | 调高内核的 inotify 上限和邻居表（neighbour table）上限。安装程序只为它自己新建的集群做这项配置。 |
| 你的账号 | 需要七项 IAM 角色，从 Service Usage Admin 到 Monitoring Editor。 |

有两行值得补充说明。x86 限制取自 GKE 官方文档；Google 早先一篇博客文章提到了 Arm 机型，但与文档冲突，我们以文档为准。虽然在我们自己的 Apple silicon 笔记本上，上游发布镜像确实在 arm64 上跑起来了，但那并不能代表 GKE 的支持情况。

GPU 那一行则是 Substrate 自身的限制，GKE 无法解除。详见[v1.0.0 的限制](#s-limits-at-v1-0-0)。

## 制约规模的配额与上限 {#s-substrate-on-gke-the-quotas-and-limits-that-bound-your-scale}

官方文档列出了以下数值 {{docs}}，计划中的 GKE 实测会对它们逐一验证。

| 限制项 | 数值 | 为什么需要关注 |
|---|---|---|
| Security Token Service 令牌交换 | 每个项目默认每分钟 6,000 次请求 | 每个 actor 获取快照都需要令牌，请按峰值每秒恢复次数的 60 倍来规划。 |
| 单个 worker 上的 actor 数量 | 默认 1,000，由 `--max-actors` 标志控制 | CPU 或内存先耗尽时，实际数量会更低。 |
| PostgreSQL | 单实例 | 只能通过给该实例升级更大机型来纵向扩容。 |
| 节点启动盘 | 100 GiB，3,600 IOPS，每秒 290 MiB | 除非另行挂载磁盘，否则快照的节点本地副本会使用这块启动盘。 |
| 快照上传延迟与节点副本保留期 | 5 分钟、30 分钟 | 与我们在 kind 上测得的默认值相同。 |

令牌交换配额极易被忽略。它与同一项目中所有使用 Workload Identity Federation 的其他工作负载共享。若峰值达到每秒 200 次恢复，仅 Substrate 自己每分钟就需要 12,000 次请求，已是默认配额的两倍。再加上其他工作负载的峰值用量，务必在压测之前先申请提额。

microVM worker 池还有一条额外限制。microVM worker Pod 需要申请 `ate.dev/kvm` 资源，而节点自动配置（node auto-provisioning）在节点数为零的池中看不到该资源，因此这类节点池无法从零自动扩容。文档给出了三种保留常驻节点或缓冲节点的模式。

GKE 文档同样明确指出 Substrate 不会自动挂起空闲 actor。这与我们在 kind 上的实测完全吻合：空闲 actor 在 900 s 内一直保持 `ACTOR_STATE_RUNNING`。

## 关键日期 {#s-substrate-on-gke-the-dates}

| 日期 | 事件 |
|---|---|
| 2026-05-20 | Google 发布 Agent Substrate。 |
| 2026-09-11 | GKE 发行说明：开放评估与非生产使用，生产环境需要加入允许列表。 |
| 2026-11-05 | Agent Substrate v1.0.0 发布。 |
| 2026-11-06 | GKE 安装程序发布目前唯一的版本 v1.0.0-gke.0。 |
| 2026-11-09 | GKE 发行说明：在 1.37 及以上版本的 GKE Standard 集群正式可用（GA）。 |

2026 年 9 月把 GKE 上的 Substrate 称作非生产特性的资料已经过时。Google 有一篇落款 2026-11-05 的博客比发行说明早四天宣布了正式可用，请以发行说明的日期为准。

## 我们的实验对 GKE 能说明什么，不能说明什么 {#s-substrate-on-gke-what-our-runs-say-about-gke-and-what-they-do-not}

GKE 上运行的控制面与我们在 kind 上运行的是同一套软件。我们的三项结论属于软件本身的特性，因此在 GKE 上同样成立：Substrate 不会自动挂起空闲 actor；快照只有上传完成后才具备持久性；PostgreSQL 位于每一条请求路径上。

但我们的耗时数据不能直接照搬。我们的对象存储部署在集群内部，和节点共用同一块磁盘。Cloud Storage 存储桶是远端服务，因此在 GKE 上从对象存储恢复的耗时必须自行实测。在对外承诺具体延迟数字前，请先在你的 GKE 集群上跑一遍[SuspendActor 与 ResumeActor](#s-suspendactor-and-resumeactor)里的恢复测试。

```takeaways
- 为控制面与 PostgreSQL 安排运维人力，因为 Google 不会代管它们。
- 运行安装程序前，先对照环境要求表核验集群。
- 安装程序询问版本时，输入标签 `v1.0.0`。
- 将令牌交换配额提高到峰值每秒恢复次数的 60 倍，再加上同项目其他工作负载的用量。
- 清理环境后，记得手动删除 PostgreSQL 磁盘。
- 在自己的集群和自己的存储桶上实测恢复耗时。
```

Sources: Google Cloud documentation, read 2026-11-12: "About Agent Substrate on GKE", "Install Agent Substrate on GKE", "Plan and design Agent Substrate on GKE", "Plan an architecture for AI agent workloads on GKE", and the GKE release notes of 2026-09-11 and 2026-11-09; the repository ai-on-gke/substrate-gke at v1.0.0-gke.0 (README and install.sh); Google Cloud blog posts of 2026-05-20, 2026-09-15 and 2026-11-05; Agent Substrate v1.0.0 release notes; capture/lab/B-lifecycle/10-trace.tsv, capture/lab/M-mac-arm64/80-local.tsv.
