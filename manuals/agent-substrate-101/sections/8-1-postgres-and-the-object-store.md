# Postgres 与对象存储

> 每个 actor、模板和 worker 都是 Postgres 中的一行记录，每个持久化快照都是存储桶中的一组对象，要保住哪怕一个 actor，就必须同时保护这两处存储。

你在刚安装好的集群上运行 `kubectl get crd`，想找找那些 actor。你只看到三种资源类型，没有一种是 actor。可你一分钟前创建的 actor 明明还在响应请求，所以它一定存在于某个地方。它存在于安装程序为你启动的数据库中，而它的内存则是一组存放在存储桶里的文件。

读完本节后，你能说出 actor 的每一部分存放在哪个存储里。你还能看懂快照地址，并估算出挂起状态的 actor 在节点和存储桶中各自占用的磁盘空间。

## actor 是 Postgres 中的行 {#s-postgres-and-the-object-store-actors-are-rows-in-postgres}

安装程序创建了三个 CustomResourceDefinition。它们只描述 worker 容量，除此以外什么也不描述。

```listing
title: Kubernetes 识别的三种资源类型
source: capture/lab/A-quickstart/60-state.log
lang: text
note: 安装完成后状态转储中的连续四行。
---
NAME                       SCOPE        VERSIONS      CREATED AT
csidriverconfigs.ate.dev   Cluster      v1(storage)   2026-11-12T10:05:33Z
sandboxconfigs.ate.dev     Cluster      v1(storage)   2026-11-12T10:05:33Z
workerpools.ate.dev        Namespaced   v1(storage)   2026-11-12T10:05:33Z
```

其余一切都是数据库里的行。**代码**默认创建一个名为 `substrate` 的 schema，其中包含以下数据表。

| 表 | 每一行代表什么 | 谁负责写入 |
|---|---|---|
| `atespaces` | 一个 atespace | `ate-api-server`，在 `CreateAtespace` 时写入 |
| `actors` | 一个 actor 及其状态与快照列表 | 每次生命周期调用 |
| `actor_egress_policies` | 一个 actor 的出站策略 | 出站策略调用 |
| `actor_templates` | 一个 ActorTemplate | `CreateActorTemplate` |
| `tags` | 一份带名称的快照副本 | `CreateTag`，以及每个模板的黄金快照 |
| `workers` | 一个已注册的 worker Pod | `ate-controller` 与 `atelet` |
| `worker_assignments` | 哪个 actor 占用哪个 worker | 恢复、挂起与崩溃上报 |
| `worker_outbox` | worker 行的变更流 | 与每次 worker 变更处于同一事务 |
| `worker_outbox_trim` | 变更流中已清理旧行的截止标记 | 变更流的维护任务 |
| `leases` | 某个 actor、tag、模板或 worker 上的一把锁 | 各个工作流，运行期间持续续租 |
| `global_access_policy`、`atespace_access_policies` | 角色绑定 | 访问策略调用 |

同一个 schema 里还存放着运行在 `ate-api-server` 内部的 OpenFGA 鉴权器的五张表。授权记录和 actor 位于同一个数据库，因此一份备份就能同时涵盖两者。

**租约（Lease）：** `leases` 表中的一行记录，授予单个工作流修改某个资源的权限。工作流会持续续租，租约在最后一次续租 30 秒后过期。失去租约的工作流会停止运行。

这一设计带来三个你会遇到的后果。

- `kubectl get`、`kubectl describe` 以及 Kubernetes watch 都看不到 actor。请像[第 2.2 节](#s-kubectl-ate)所示那样使用 `kubectl ate get actor`。
- etcd 备份里不包含任何 actor。跳过 Postgres 的集群备份只能恢复 worker 池，而不会恢复任何工作负载。
- 每一行都有 `uid` 和 `version`。携带旧版本号的写入会失败。这正是[第 6.2 节](#s-egresspolicy-and-default-deny)中更新出站策略前必须重新执行 `get` 获取这两个值的原因。

## 内置 Postgres 只有单个副本 {#s-postgres-and-the-object-store-the-bundled-postgres-has-one-replica}

在 kind 上，`ate-setup` 会为你安装 Postgres。**代码**将其部署为 `replicas: 1` 的 StatefulSet，使用镜像 `postgres:18-alpine`，并挂载一个 500 GiB 的卷声明（kind overlay 会将其缩小）。在我们的安装中，它表现为一个名为 `postgres-0` 的 Pod，内含两个容器。

`ate-api-server` 使用两个账号连接数据库。owner 账号用于运行 schema 迁移，read-write 账号用于处理请求。两者都使用客户端证书认证，因此内置数据库不设密码。

kagent 发行版在这里有所不同。我们的 kagent 集群在 `ate-system` 中没有 Postgres，而是在 `kagent` 命名空间里运行了一个 PostgreSQL 18.4 Deployment，名为 `kagent-postgresql`。kagent 安装清单在它上面设置了 `POSTGRES_HOST_AUTH_METHOD=trust`，允许任何能连上它的客户端免密登录。[第 7.1 节](#s-kagent-on-substrate)介绍了该安装。

清单没有给内置数据库配置副本，也没有配置故障切换。`ate-api-server` 运行着两个副本，但两者都依赖这唯一一个 Pod。[第 8.2 节](#s-when-a-dependency-is-down)展示了我们在停掉它 61 秒期间客户端看到了什么。

**我们的立场：** 把内置 Postgres 当作测试固件来看待。只要集群有人依赖，就应该让 `ate-api-server` 指向具备备库和备份的外部数据库。

## 使用外部 Postgres {#s-postgres-and-the-object-store-use-an-external-postgres}

我们针对集群外部的 Postgres 做过一次安装实验。实验之后的要点来自该标签下的代码与文档。

**我们测得**这一过程是在那台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上完成的，使用发布镜像新建了一个 kind 集群，测过一次。Postgres 18 运行在该虚拟机上的独立容器中，位于 kind 网络之外，启用了 TLS 和密码登录。安装共尝试了三次。第一次是我们填错了一个安装器变量。第二次在数据库初始化步骤失败，随后 `ate-setup deploy ate-system` 在 198 s 后失败退出。第三次部署耗时 29 s。

```listing
title: 未使用事务执行数据库初始化脚本
source: capture/lab/U-pg-upgrade-scale/10-extpg-install/20-pg-setup-attempt2-no-transaction.log
lang: text
note: psql 输出中的五行。脚本试图用一个已经失效的配置项拼接角色名。
---
ERROR:  zero-length delimited identifier at or near """"
LINE 1: CREATE ROLE "" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE N...
                    ^
QUERY:  CREATE ROLE "" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION
CONTEXT:  PL/pgSQL function inline_code_block line 28 at EXECUTE
```

数据库指南要求你用管理员连接运行 `setup.sql` {{docs}}。该脚本用 `set_config` 以单事务作用域的方式暂存输入参数 {{code}}。通过管道直接执行时，每条语句各自成一个事务，因此脚本用到角色名时参数已经为空。改用 `psql --single-transaction` 后，同一份脚本无报错跑通。安装程序在配置内置数据库时会用 `BEGIN` 和 `COMMIT` 包裹该脚本 {{code}}，但指南没有提醒你手动执行时也必须这么做。

在角色缺失期间，`ate-api-server` 每隔 2 s 打印一次 `password authentication failed`。看到这行日志时，要想到数据库可能根本没初始化好，而不仅仅是密码写错。

与内置数据库安装相比，有四处差异：

- 连接串由两个环境变量传入：`ATE_API_POSTGRES_READ_WRITE_CONNECTION_STRING` 和 `ATE_API_POSTGRES_OWNER_CONNECTION_STRING`。标志 `--ateapi-postgres-server-ca-file` 用于指定服务端 CA。
- 当服务端证书包含 IP 地址时，`sslmode=verify-full` 正常工作。`ate-api-server` 的全部 14 条连接都使用了 TLS 1.3。
- 安装程序没有部署 `postgres` StatefulSet，但仍部署了 `postgres` NetworkPolicy，只不过它此时不匹配任何 Pod。
- 磁盘上的安装记录不保存连接串，重试安装时安装程序会再次要求输入两条连接串。

**我们测得**了该集群上的生命周期耗时。`create actor` 耗时 0.24 s，首次请求耗时 0.48 s，各测一次。在 10 轮周期中，同步挂起的中位耗时为 0.86 s（0.59 到 1.16 s），随后的恢复中位耗时为 0.31 s（0.25 到 0.74 s）。那几分钟里虚拟机上还在并行跑另一套安装，因此这些数字应视作上限值。每次挂起之后计数都保持连续。

**我们测得**了该数据库一次持续 60.6 s 的中断。一个运行中的 actor 在 211 次请求中失败了 62 次：54 次在 9 s 处触发客户端超时，8 次返回 500。数据库就绪 0.7 s 后它恢复响应。新发起的恢复在 43 次请求中失败了 19 次，最后一次失败的请求发于数据库就绪后 28.7 s。内置数据库的表现与之相同，为 158 次请求失败 66 次、恢复延迟 27 s，详见[第 8.2 节](#s-when-a-dependency-is-down)。可见外部 Postgres 消除了单 Pod 风险，但本身并不会缩短中断后的恢复时间。

### 数据库部署在另一台机器上的同一套安装 {#s-postgres-and-the-object-store-the-same-install-with-postgres-on-another-machine}

**我们测得**了第二次安装，这次数据库跑在另一台机器上，测过一次。集群是在第二台 x86 服务器虚拟机（16 vCPU、23 GB）上新建的 kind 集群。Postgres 18 运行在同一物理宿主机上的另一台虚拟机的容器中，通过 TLS 1.3 和 `sslmode=verify-full` 连接。我们跨该网络用 `psql --single-transaction` 执行 `setup.sql` 并返回 0。部署耗时 173 s，期间同一台虚拟机上还在跑存储桶周期测试。同样只需那三项配置，安装程序也同样没有部署 `postgres` StatefulSet。

两台虚拟机通过 hypervisor 的用户态网络互通。在这条路径上，单次查询的中位耗时是 0.56 ms。随后我们用 `tc netem` 在通往数据库的方向上增加了 20 ms 延迟，单次查询变为 26.5 ms。

| 通往 Postgres 增加的延迟 | 单次查询，中位数，n=20 | 同步挂起，中位数（范围），n=10 | 恢复，中位数（范围），n=10 | 发往运行中 actor 的请求，中位数，n=10 |
|---|---|---|---|---|
| 无 | 0.56 ms | 0.64 s（0.61 到 0.70） | 0.32 s（0.30 到 0.36） | 0.03 s |
| 20 ms | 26.5 ms | 1.13 s（1.01 到 1.81） | 0.82 s（0.71 到 1.20） | 0.08 s |

由此可见，到数据库增加 20 ms 往返延迟后，挂起和恢复各自多花了约 0.5 s，发往运行中 actor 的请求多花了 0.05 s。一次挂起和一次恢复都要串行发起多次数据库调用，每次调用都要支付一次往返延迟。[第 8.2 节](#s-when-a-dependency-is-down)记录了这个数据库的两次中断实验。

本小节其余内容来自该标签下的代码与文档。

- `ate-api-server` 接收两条连接串：`--postgres-owner-connection-string` 和 `--postgres-read-write-connection-string`。owner 角色负责运行迁移，read-write 角色负责处理请求。默认角色名为 `substrate_owner` 和 `substrate_readwrite`。
- 仓库中包含通过代理连接 Cloud SQL 的 overlay。任何其他 PostgreSQL 服务都需要你自己接入。
- 项目的 Cloud SQL 扩容指南称事务模式的连接池无法工作，理由是有会话在监听 worker 变更 {{docs}}。但该标签下的代码与这一理由并不一致：worker 监听每 50 ms 轮询一次 `worker_outbox` 表，且咨询锁仅持续单个事务 {{code}}。使用连接池的实测已列入下一版计划。在此之前，请使用会话模式，或自行验证事务模式。
- 新版本的第一个副本会执行 schema 迁移，且所有迁移都不会回滚。升级前务必备份数据库，详见[第 8.4 节](#s-upgrade-and-stale-advice)。
- 目前公开的最大规模压测报告将 Postgres 指为瓶颈：在 9,000 个沙箱同时使用时，数据库跑到了 64 核中的 53 到 60 核，而 API 服务器处于空闲状态。该数据来自针对候选版本的 issue，并非我们的实测结果。

## 快照地址中包含 atespace 与 actor uid {#s-postgres-and-the-object-store-a-snapshot-address-has-the-atespace-and-the-actor-uid-in-it}

持久化快照是同一前缀下的一组对象目录，其地址记录在 actor 的数据库行中。

```listing
title: my-counter-1 的快照存放位置
source: capture/lab/B-lifecycle/23-actor-after-sync-suspend.yaml
lang: yaml
note: 一次同步挂起之后的快照条目。沙箱运行时属性已删节。
---
  snapshots:
  - actorTemplateUid: 71a3a39c-5f37-4d6e-937f-9c314fea7668
    durableSnapshot:
      object:
        snapshotUri: gs://ate-snapshots/atespaces/ate-demo-counter/actors/6f80f612-7547-4f5b-b3ab-831595621806/snapshots/13e256c4-7067-424f-a106-2cfe9ea38578
      state: SNAPSHOT_STORAGE_STATE_COMPLETED
    fidelity: SNAPSHOT_FIDELITY_MEMORY
    generation: 3
    locality: kind-control-plane
    owner: SNAPSHOT_OWNER_ACTOR
…
  state: ACTOR_STATE_SUSPENDED
```

从左到右阅读这个地址：快照位置、`atespaces`、atespace 名称、`actors`、actor uid、`snapshots` 以及快照 uuid。tag 拥有独立前缀，用 `tags` 和 tag uid 替换 actor 对应段。路径使用 uid 而非名称，因此沿用旧名称新建的 actor 绝不会误读已删除 actor 的快照。

在 kind 上，存储桶是 rustfs，一个以单 Pod 形式运行在 `ate-system` 中的 S3 兼容服务。但地址依然以 `gs://` 开头。这个协议前缀标示的是安装程序配置的快照位置名称，真正决定字节发往哪个后端的是对象存储插件。不要把 `gs://` 当作数据传到了 Google Cloud 的证据。

还有两个事实来自该标签下的代码与文档。一个 actor 在同一时刻只拥有一份持久化快照，下一次成功的挂起会释放前一份。删除 actor 时，`ate-api-server` 会先删对象再删数据库行。若两步之间发生故障，数据库行会停留在 `ACTOR_STATE_DELETING` 且对应对象已清理，重试删除即可收尾，而不会留下失去记录的孤立对象。

[图 8.1](#fig-8-1) 把这三个存储位置画在了一起。

```figure
id: fig-8-1
kind: structure
title: 存放一个 actor 的三个位置
claim: Postgres 保存每个 actor 的记录，存储桶保存它的持久化快照，节点磁盘则保留第二份副本 30 分钟.
caption: 圆柱代表 Postgres，存储桶代表对象存储，节点上的托盘代表节点磁盘。每个存储的标签标出了其名称以及我们在 25 个挂起 actor 时测得的体积。 From capture/lab/C-resume-vs-size/20-storage-footprint.txt, capture/lab/C-resume-vs-size/23-storage-after-delete.txt, and the schema migration at v1.0.0.
```

## 25 个挂起 actor 的磁盘开销 {#s-postgres-and-the-object-store-what-25-suspended-actors-cost-in-disk}

内存保真度的快照大小与 actor 中实际存有数据的内存相当。我们的压载（ballast）actor 存放的是随机字节，每一 MiB 都包含有效数据，因此代表了最坏情况。同样是分配 500 MiB，如果填充全零字节，节点上的快照只有 4.6 MiB，详见[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)。

**我们测得**了在一台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上单次运行 25 个挂起 actor 的磁盘占用。每组 5 个 actor 分别持有 0、50、200、500 和 1,000 MiB 数据，合计 8,750 MiB。

| 位置 | 存在 25 个挂起 actor 时 | 删除这 25 个 actor 之后 |
|---|---|---|
| 节点 `/var/lib/ate/snapshots` | 8,801 MiB | 1 MiB |
| 节点 `/var/lib/ate/snapshot-cache` | 1,765 MiB | 1,765 MiB |
| 存储桶 `ate-snapshots` | 10,824 MiB | 2,064 MiB |

[第 3.4 节中的占用柱状图](#fig-3-4c)以柱状形式展示了同一组数字。

节点上保存了每份快照的一份副本，8,750 MiB 的 actor 内存对应 8,801 MiB 磁盘空间。存储桶里除了同样的数据，还多出 2,064 MiB 的黄金快照，只要对应模板还在，它们就不会被删除。actor 删除后，快照缓存并未缩小，`atelet` 会按自己的周期清理它。

人们最容易漏算的是节点副本。异步挂起之后，`atelet` 会将快照文件在节点上保留 30 分钟，详见[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)。这些文件位于宿主机目录中，Kubernetes 不会把它们记在任何 Pod 头上。公开 issue 中就报告过节点因此触及磁盘压力阈值，导致 kubelet 驱逐 worker Pod 的事故。

**我们的立场：** 规划节点磁盘容量时，要按该节点 30 分钟内可能挂起的所有 actor 内存总和，再加上快照缓存来估算。规划存储桶容量时，要按全部挂起 actor 的内存总和，再加上每个模板一份黄金快照来估算。对于内存保真度，按实际存有数据的内存量多留约 1% 余量即可：我们测得 8,750 MiB 实际占用了 8,801 MiB 节点空间。两处都应在此基础上留足空闲空间。仅文件快照则小得多：对于在卷中只放了一个小文件的 actor，节点上仅占 44 KiB，存储桶中仅占 48 KiB。

## 集群外部的存储桶，以及距离的代价 {#s-postgres-and-the-object-store-a-bucket-outside-the-cluster-and-what-distance-costs}

本手册中的其余实验用的都是集群内存储桶。本小节我们将存储桶移到集群外部，并叠加了网络延迟。[图 8.1b](#fig-8-1b) 展示了每一轮周期。

```figure
id: fig-8-1b
kind: chart
title: 集群外部的存储桶，分别增加 20 ms 和 100 ms 往返延迟
claim: 增加 20 ms 往返延迟后，从存储桶恢复 1,000 MiB 的耗时从 4.8 s 升至 10.2 s.
caption: 每个面板从左到右阅读，依次从集群内存储桶过渡到延迟逐步增加的集群外存储桶。每个圆点是一轮周期，连线连接同一体积下的中位数。横轴刻度不按比例绘制。 From capture/lab/summary/object-store-x86.json.
```

**我们测得**的数据来自第二台 x86 服务器虚拟机（16 vCPU、23 GB），除表格特别注明外，每个单元格均跑 5 轮周期。一轮周期包含一次 `--mode sync` 挂起、等待节点副本清除，以及随后发送一次请求。仅在这组实验中，`atelet` 的上传延迟设为 3 s、卸载（detach）延迟设为 10 s。外部存储桶是运行在同一台虚拟机、kind 网络之外的 rustfs 容器。我们通过 `tc netem` 注入延迟，使节点到存储桶的连接耗时分别达到 20.3 ms 和 100.4 ms。全部 49 次请求均返回 200。

| 存储桶位置 | 增加的往返延迟 | 内存数据量 | 同步挂起，中位数（范围） | 从存储桶恢复，中位数（范围） |
|---|---|---|---|---|
| 集群内 | 无 | 0 MiB | 0.52 s（0.44 到 0.55） | 0.25 s（0.22 到 0.28） |
| 集群内 | 无 | 200 MiB | 2.07 s（1.83 到 2.21） | 1.04 s（0.91 到 1.09） |
| 集群内 | 无 | 1,000 MiB | 6.44 s（5.32 到 7.11） | 4.50 s（4.49 到 4.84） |
| 集群外 | 无 | 0 MiB | 0.47 s（0.45 到 0.55） | 0.25 s（0.22 到 0.34） |
| 集群外 | 无 | 200 MiB | 2.14 s（1.84 到 2.31） | 1.08 s（1.03 到 1.10） |
| 集群外 | 无 | 1,000 MiB | 7.09 s（5.80 到 7.23） | 4.79 s（4.54 到 4.95） |
| 集群外 | 20 ms | 0 MiB | 0.66 s（0.61 到 0.76） | 0.37 s（0.35 到 0.45） |
| 集群外 | 20 ms | 200 MiB | 2.70 s（2.44 到 2.81） | 2.50 s（2.49 到 2.71） |
| 集群外 | 20 ms | 1,000 MiB，4 轮 | 8.39 s（7.17 到 8.90） | 10.24 s（9.62 到 10.87） |
| 集群外 | 100 ms | 0 MiB | 1.53 s（1.41 到 1.59） | 0.94 s（0.86 到 1.06） |

表格给出三个结论。在不加延迟的情况下，把存储桶移出集群几乎没有改变耗时。加上 20 ms 往返延迟后，200 MiB 和 1,000 MiB 的恢复时间都翻了一倍多，挂起时间的增幅相对较小。到了 100 ms，连不含数据的 actor 也要付出代价：它的恢复时间从 0.25 s 升至 0.94 s。

使用这些数字前，先看清实验局限。存储桶运行在同一台虚拟机上，延迟是模拟出来的，且存储桶与节点共用同一块磁盘和同一组 CPU，带宽也没有设限。该轮实验缺少 100 ms 下的两个单元格，下一小节补齐了它们；20 ms 下 1,000 MiB 的第五轮周期仍然缺失。下一小节还将存储桶搬到了另一台机器上。

**我们的立场：** 在对外承诺恢复时间之前，先实测你的节点到存储桶的往返延迟。把存储桶放在与集群相同的地域。要求快速唤醒的 actor 必须依赖节点副本，请按[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)所述，将卸载延迟设为该 actor 的最长空闲时间。

## 另一台机器上的存储桶 {#s-postgres-and-the-object-store-a-bucket-on-another-machine}

随后我们把存储桶放到了另一台机器上。[图 8.1c](#fig-8-1c) 展示了每一轮周期。

```figure
id: fig-8-1c
kind: chart
title: 另一台虚拟机上的存储桶，包含 TLS、限速和额外延迟
claim: 存储桶位于另一台虚拟机时，发往 1,000 MiB actor 的请求在 10 s 后收到 504，在 12 s 后收到首个 200.
caption: 每个面板从左到右阅读，从明文链路过渡到施加限制的链路。每个圆点是一轮周期，短横线是每组的中位数，每组上方的数字表示内存数据量（MiB）。纵轴每上升一格放大十倍。 From capture/lab/summary/remote-store-x86.json.
```

**我们测得**的数据来自第二台 x86 服务器虚拟机（16 vCPU、23 GB），除表格特别注明外，每个单元格均跑 5 轮周期。存储桶是运行在同一物理宿主机另一台虚拟机上的 rustfs 容器。

实验方法与上一小节相同，仅有一处改动：当请求返回 504 时，客户端每秒重试一次直至收到首个 200，且不执行 `revert`。因此最后一列是上限值，精度约为 1 s。全部 51 轮周期最终都返回了 200 和正确的计数。

这里的每一个数字都由网络链路决定。两台虚拟机经由 hypervisor 的用户态网络互通，五次测试中从节点建连耗时 0.7 到 1.8 ms。拷贝 300 MiB 数据上传需 3.9 s、下载需 4.5 s（其中包含约 1 s 的客户端启动时间），折合速率约 100 MiB/s。

| 通往存储桶的路径 | 内存数据量 | 同步挂起，中位数（范围） | 首次响应 | 距首个 200 的耗时，中位数（范围） |
|---|---|---|---|---|
| 明文 HTTP | 0 MiB | 0.49 s（0.47 到 0.56） | 200 | 0.28 s（0.26 到 0.30） |
| 明文 HTTP | 200 MiB | 3.07 s（3.00 到 3.15） | 200 | 2.64 s（2.63 到 2.68） |
| 明文 HTTP | 1,000 MiB | 13.10 s（11.73 到 14.06） | 10.05 s 后返回 504，5 次中占 5 次 | 12.15 s（11.44 到 12.45） |
| TLS | 0 MiB | 0.48 s（0.46 到 0.52） | 200 | 0.26 s（0.25 到 0.32） |
| TLS | 200 MiB | 4.96 s（4.64 到 5.01） | 200 | 2.54 s（2.48 到 2.61） |
| TLS | 1,000 MiB | 20.78 s（20.12 到 22.35） | 504，5 次中占 5 次 | 12.45 s（12.24 到 12.72） |
| 明文 HTTP，限速 100 Mbit/s | 200 MiB | 18.63 s（18.42 到 18.90） | 504，5 次中占 5 次 | 18.06 s（17.90 到 18.20） |
| 明文 HTTP，限速 20 Mbit/s | 200 MiB | 88.50 s（88.32 到 88.55） | 504，5 次中占 5 次 | 87.80 s（87.79 到 87.86） |
| 明文 HTTP，增加 100 ms 延迟 | 0 MiB | 1.54 s（1.35 到 1.79） | 200 | 1.98 s（1.46 到 2.15） |
| 明文 HTTP，增加 100 ms 延迟 | 200 MiB | 107.4 s（106.8 到 107.6） | 504，5 次中占 5 次 | 55.1 s（54.7 到 55.2） |
| 明文 HTTP，增加 100 ms 延迟 | 1,000 MiB，1 轮 | 424.2 s | 504 | 213.4 s |

表格得出四个结论。

- **跨机器比跨容器开销更高。** 在不限速的情况下，200 MiB 恢复耗时 2.64 s，而存储桶位于同一台虚拟机时只需 1.08 s；1,000 MiB 耗时 12.15 s，对比同机的 4.79 s。
- **恢复超过 10 s 会先返回 504。** 在这 51 轮周期中，有 26 次首次响应在 10.05 s 后返回 504。但恢复仍在后台继续，随后的请求返回 200 并保留了状态。[第 4.4 节](#s-request-parking)解释了这一上限。
- **快照较大时，耗时由带宽决定。** 限速 20 Mbit/s 时，200 MiB 在上传和下载两个方向各耗约 88 s，接近体积除以速率的理论值。
- **同步挂起在数据传输期间没有固定超时上限。** 其中一次挂起跑了 424 s 并最终成功。

不要把增加 100 ms 延迟的那几行当作真实链路的参考数据。在这条路径上，加上延迟后拷贝 300 MiB 在双向各耗时 55 s，折合约 5.5 MiB/s。用户态网络会把每条连接都经由宿主机上的一个进程转发，叠加延迟使其速率暴跌约 18 倍。我们尚未测过真实的 100 ms 链路，因此无法给出真实数据。

**我们测得**了上一轮实验缺失的两个单元格，沿用同一方法，各跑 5 轮周期。存储桶位于同一台虚拟机的容器中，增加 100 ms 延迟。200 MiB 时，同步挂起中位耗时为 7.17 s（5.26 到 8.43 s），请求到首个 200 的中位耗时为 8.74 s（6.98 到 12.83 s）。1,000 MiB 时，挂起中位耗时为 14.17 s（12.89 到 14.66 s），请求到首个 200 的中位耗时为 16.16 s（16.05 到 16.47 s）。这 10 次请求中有 6 次先收到了 504。

同样是 200 MiB、同样增加 100 ms 延迟，一条路径耗时 8.74 s，另一条则耗时 55.1 s。

### 连接存储桶的 TLS {#s-postgres-and-the-object-store-tls-to-the-bucket}

Substrate v1.0.0 没有为存储桶的 CA 提供安装配置项。**代码**使用 AWS SDK 的默认配置构造对象存储插件客户端 {{code}}，而该 SDK 会读取环境变量 `AWS_CA_BUNDLE`。因此我们通过补丁把 CA 注入插件。

```listing
title: 为对象存储插件注入 CA 的补丁
source: capture/lab/X-remote-store-pg/_scripts/x1-store.sh
lang: bash
note: 实验脚本中的四行。中间略去一行，patch 那一行在中间截断。该补丁为插件容器添加一个卷、一个挂载点和一个环境变量。
---
  kc -n ate-system create configmap x-store-ca --from-file=ca.crt=$HOME/x/tls/ca.crt --dry-run=client -o yaml | kc apply -f - >> 11-patches.log 2>&1
  for w in ds/atelet deploy/ate-api-server; do
    i=$(idx $w objectstore-plugin initContainers)
…
    kc -n ate-system patch $w --type=json -p "[{\"op\":\"add\",\"path\":\"/spec/template/spec/volumes/-\",\"value\":{\"name\":\"x-store-ca\",\"configMap\":{\"name\":\"x-store-ca\"}}},…{\"op\":\"add\",\"path\":\"/spec/template/spec/initContainers/$i/env/-\",\"value\":{\"name\":\"AWS_CA_BUNDLE\",\"value\":\"/x-store-ca/ca.crt\"}}]" >> 11-patches.log 2>&1
```

脚本里的 `kc` 是带集群 kubeconfig 的 `kubectl`。对象存储插件同时运行在 `atelet` 和 `ate-api-server` 中，所以两个工作负载都要打补丁。

**我们测得**了同一台虚拟机上的结果。带上 CA 的客户端完成了 TLS 1.3 握手，不带 CA 的 `curl` 以退出码 60 终止。从上表看，TLS 只增加了挂起耗时：200 MiB 挂起从 3.07 s 增至 4.96 s，1,000 MiB 从 13.10 s 增至 20.78 s；恢复耗时则保持在明文路径的范围内。

**我们的立场：** 把这个补丁视作你自己的定制改动，每次执行 `ate-setup deploy` 或升级后都要重新检查。安装程序不知道这个环境变量，重新部署可能会覆盖掉它。

## 后续计划 {#s-postgres-and-the-object-store-coming-next}

我们的对象存储在这批实验中全部是 rustfs，分别运行在集群内、同虚拟机独立容器以及同宿主机另一台虚拟机上；外部 Postgres 则运行在同虚拟机和另一台虚拟机上。下一版将补充 Google Cloud Storage、Amazon S3 以及真实的 100 ms 链路，还会补充托管数据库、Postgres 恢复和存储桶恢复。完整清单见[下一版计划](#s-next-edition)。

在完成这些实测之前，我们不提供经过验证的备份流程。同一时刻分别对两处做出的两份备份并不构成一致性备份：备份间隙里的一次挂起或删除，就会让数据库行与存储桶对象彼此错位。

```takeaways
- 使用 `kubectl ate get actor` 列出 actor，因为 Kubernetes 本身不保存任何 actor 对象。
- 将 Postgres 与存储桶一并备份，并在恢复时一并还原。
- 在集群承载生产依赖之前，替换掉内置的单副本 Postgres。
- 在存储桶中查找快照时，直接从 `snapshotUri` 中读取 atespace 和 actor uid。
- 规划节点磁盘空间时，按 30 分钟内在该节点挂起的所有 actor 内存总和来预留。
- 初始化外部 Postgres 时，务必在单个事务内执行 `setup.sql`。
- 在承诺恢复时间前，先实测节点到存储桶的往返延迟。
- 从较远存储桶恢复时若收到 504，直接重试请求，不要执行 revert。
- 通过 `AWS_CA_BUNDLE` 为对象存储插件提供 CA，因为安装程序没有对应的配置项。
```

Sources: capture/lab/summary/external-postgres-x86.json, capture/lab/summary/object-store-x86.json, capture/lab/U-pg-upgrade-scale/10-extpg-install/steps.tsv, capture/lab/U-pg-upgrade-scale/10-extpg-install/20-pg-setup-attempt2-no-transaction.log, capture/lab/U-pg-upgrade-scale/10-extpg-install/20-pg-setup.log, capture/lab/U-pg-upgrade-scale/10-extpg-install/29-deploy-diff.txt, capture/lab/U-pg-upgrade-scale/10-extpg-install/31-api-server-log-db-not-provisioned.txt, capture/lab/U-pg-upgrade-scale/10-extpg-install/30-deploy-attempt2-db-not-provisioned.log, capture/lab/U-pg-upgrade-scale/10-extpg-install/41-ate-system-objects.txt, capture/lab/U-pg-upgrade-scale/10-extpg-install/43-pg-connections-and-tables.txt, capture/lab/T-drain-store/90-store-cycles.tsv, capture/lab/T-drain-store/83-netem-rtt.txt, capture/lab/T-drain-store/82-atelet-args-patched.txt, capture/lab/summary/validation-memory-x86.json, capture/lab/summary/validation-fidelity-x86.json, capture/lab/A-quickstart/60-state.log, capture/lab/B-lifecycle/23-actor-after-sync-suspend.yaml, capture/lab/C-resume-vs-size/20-storage-footprint.txt, capture/lab/C-resume-vs-size/23-storage-after-delete.txt, capture/lab/summary/footprint-x86.json, capture/lab/K-kagent/inventory/workloads.txt (the PostgreSQL Deployment); go/core/pkg/install/bundled_postgres.yaml at kagent v1.0.0 (the trust setting); cmd/ateapi/main.go (the Postgres flags), docs/dev/cloud-sql-scaling-guide.md and issue #3702 (the load report); cmd/ateapi/internal/store/atepg/migrations/000001_initial.sql (the tables), cmd/ateapi/internal/store/atepg/lease.go (the lease), manifests/ate-install/postgres/postgres.yaml (replicas, image, volume claim), manifests/ate-install/ate-api-server.yaml (replicas) and manifests/ate-install/kind/ at v1.0.0; docs/guides/postgres.md, docs/guides/node-storage.md and docs/reference/api-guide.md (snapshot layout, delete order) at v1.0.0; issue #3101 (disk pressure from node-local snapshots)., capture/lab/summary/remote-store-x86.json, capture/lab/summary/remote-postgres-x86.json, capture/lab/X-remote-store-pg/22-store-cycles.tsv, capture/lab/X-remote-store-pg/13-path.txt, capture/lab/X-remote-store-pg/19-tls-store-check.txt, capture/lab/X-remote-store-pg/_scripts/x1-store.sh, capture/lab/X-remote-store-pg/40-pg-install/steps.tsv, capture/lab/X-remote-store-pg/40-pg-install/30-pg-setup.log, capture/lab/X-remote-store-pg/40-pg-install/10-pg-reach.txt, capture/lab/X-remote-store-pg/40-pg-install/51-ate-system-objects.txt, capture/lab/X-remote-store-pg/50-pg-tests/05-pg-round-trip.txt, capture/lab/X-remote-store-pg/50-pg-tests/11-cycles-delay0.tsv, capture/lab/X-remote-store-pg/50-pg-tests/11-cycles-delay20.tsv, capture/lab/X-remote-store-pg/50-pg-tests/12-running-requests-delay0.tsv, capture/lab/X-remote-store-pg/50-pg-tests/12-running-requests-delay20.tsv
