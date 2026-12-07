# 升级，以及已过时的旧建议

> 1.0.0 之前的任何版本都不能就地升级，且面向那些版本写出的大多数教程都会在 v1.0.0 上以本节指明的方式报错。

你搜到一个报错，翻出三个月前的一篇教程。它的第一条命令要运行一个你代码库里根本不存在的脚本，第二条命令传了一个 CLI 直接拒绝的标志。那篇教程在 v0.1.0 时是对的。但在发布 1.0.0 之前，Agent Substrate 改动了安装程序、API 包路径、状态定义和请求路径，而且对旧形态没有保留任何兼容性。

读完本节后，你能把旧指令翻译成 v1.0.0 的正确写法。你还能说出项目支持哪些升级路径，以及各组件必须按什么顺序升级。

## 旧指令，以及它们现在的结果 {#s-upgrade-and-stale-advice-old-instructions-and-what-they-do-now}

下表列出了我们在 v0.1.0 代码树和同期文章中找到的每一条旧指令。中间一列是它在 v1.0.0 上的结果。除正文注明经过实测外，每一行的依据均为两个标签下的**代码**。

| 旧指令 | 在 v1.0.0 上的表现 | 应当怎么做 |
|---|---|---|
| `hack/install-ate-kind.sh --deploy-ate-system` | 仓库中已不存在该脚本。 | 按[第 2.1 节](#s-install-with-ate-setup)运行 `ate-setup deploy ate-system`。 |
| `go run ./tools/setup-gcp bootstrap` | 仓库中已不存在该工具，它已迁往专门的 GKE 仓库。 | 按[第 7.3 节](#s-substrate-on-gke)操作。 |
| `kubectl ate create actor --template-ref counter` | 该标志不存在。 | 改用 `--template counter`。 |
| `kubectl port-forward svc/atenet-router 8000:80`，再带 `Host` 请求头 | 80 端口没有任何进程监听。路由器读取 `ate-target-actor` 请求头并要求客户端证书。 | 按[第 2.3 节](#s-your-first-actor-and-the-proxy)使用 `kubectl ate proxy actor`。 |
| `kubectl ate pause actor`、`PauseActor`、`ACTOR_STATE_PAUSED` | 该命令、方法和状态均不存在。 | 改用 `kubectl ate suspend actor`。 |
| 持久化保存的状态编号，例如用 7 表示 crashed | 编号已经重排：crashed 是 5，deleting 是 6，reverting 是 7。 | 始终存状态名，不要存编号。 |
| WorkerPool 中写 `apiVersion: ate.dev/v1alpha1` | CRD 只提供 `v1` 且没有版本转换，apply 会失败。 | 改为 `ate.dev/v1`。 |
| Go 代码导入 `pkg/proto/ateapipb` | 模块路径已变为 `go.ate.dev/substrate`，包路径为 `api/ateapi/v1`。 | 从 v1.0.0 的 proto 文件重新生成客户端。 |
| 向 `/ateapi.Control/GetActor` 发起 gRPC 调用 | 服务名已变为 `substrate.ateapi.v1.Control`，旧方法名不可达。 | 使用基于 v1.0.0 proto 文件生成的客户端。 |
| 模板字段 `snapshotsConfig.onPause` 和 `sandboxConfig` | 这些字段不存在。模板使用 `snapshotConfig.preferredFidelity`，沙箱类则由 WorkerPool 决定。 | 按[第 3.1 节](#s-actortemplate-and-the-golden-snapshot)编写模板。 |
| 不带资源上限的模板 | API 强制要求在 `resources.limits` 下设置 `cpuMillicores` 和 `memoryBytes`。 | 两个字段都必须设置。 |
| 节点标签 `ate.dev/substrate-version` | 没有任何组件读取该标签。 | 删除这一步。 |
| 安装器标志 `--cordon-control-plane` | 标志已改名为 `--cordon-system-infra-components`，节点标签也随之改变。 | 使用新标志以及标签 `ate.dev/workloadType=ate-system-infra`。 |

其中有两行值得展开细说。

**请求路径因安全而改版。** 在 v0.1.0 中，任何能访问路由器 Service 的 Pod 只要带一个 `Host` 请求头就能调用任意 actor。到了 v1.0.0，路由器要求提供客户端证书，并对照白名单校验身份。我们在两种数据面上探测了旧端口：在 agentgateway 上，80 和 8081 端口直接拒绝连接；在 Envoy 上，Service 里根本没有这两个端口，连接会超时。

两种数据面在暴露端口清单上存在差异。使用 Envoy 时，路由器 Service 只列出 443 和 8444 两个端口。而 agentgateway overlay 在 Service 和 NetworkPolicy 中额外加入了 80 和 8081 端口 {{code}}，但在我们的安装中这两个端口后面没有任何监听进程。`ate-setup` 写入的网关配置只声明了 8443 和 8444 端口，agentgateway 进程也只监听这两个端口 {{run}}。因此，agentgateway 的 Service 列出了两个会拒绝一切连接的端口。

它的第五个端口则截然不同：统计端口 15020 会在不要求任何凭据的情况下，向另一命名空间的 Pod 返回 `/metrics`。端口表和相关说明见[路由器与入站流量](#s-the-router-and-ingress)。

任何以普通 `curl` 直接访问路由器收尾的教程都已经失效，不要再去翻找恢复旧路径的配置项。

**API 重排了状态枚举值。** 响应里的状态名称是安全的，但 1.0.0 之前存进数据库列、指标标签或告警规则里的数字编号现在对应的是另一个状态：过去在状态 7 上触发告警的旧规则，现在会在回退（reverting）时误报。

## 悄然过时的建议 {#s-upgrade-and-stale-advice-advice-that-is-stale-in-a-quieter-way}

有些说法不会立刻报错。它们是错的，但系统照常运行。

| 说法 | 你在哪里读到它 | 我们的实测结论 |
|---|---|---|
| Substrate 会自动挂起没有请求的 actor。 | 该标签下的快速入门文档，以及许多文章 | 没有任何组件会自动挂起它，调用方必须自行调用 `SuspendActor`。 |
| 挂起调用返回时，快照就已经安全持久化。 | v0.1.0 的教程（当时确实如此） | 默认是异步模式，快照先只落在单个节点上。 |
| agentgateway 数据面接受任意客户端。 | 仅凭阅读安装清单得出的印象 | 安装程序总会加上客户端证书校验。 |
| 凭据提供方需要 Envoy 数据面。 | 安装程序标志的帮助文本 | 安装程序接受将凭据提供方与 agentgateway 搭配使用，且注入正常工作。 |
| 用 `NEW_RELEASE=v0.4.2` 执行升级。 | 该标签下升级指南中的示例 | 根本不存在 v0.4.2，而且同一页明确排除了所有 0.x 版本的升级。 |

**我们测得**了前两行，运行在一台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上。一个连续 900 s 没有收到请求的 actor 在 60/60 次采样中都保持 RUNNING。默认挂起之后，四个 actor 的快照都停留在 pending 状态，直到挂起后 5 分 1 s 到 5 分 11 s 才上传完成。完整实验见[第 3.3 节](#s-suspendactor-and-resumeactor)和[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)。

**我们的立场：** 照着任何一篇 Substrate 教程动手之前，先看发布日期。只要文章写于 2026-11-05 之前，就先拿 v1.0.0 的 `--help` 输出逐条核对命令。项目在发布前三周做了最大幅度的破坏性变更，10 月份的文章可能和 7 月份的一样过时。

## 项目支持哪些升级路径 {#s-upgrade-and-stale-advice-which-upgrades-the-project-supports}

该标签下的升级指南给出了五种情形。它所依托的版本偏差（version skew）策略从 1.0.0 才开始生效。

| 起始与目标版本 | 是否支持 | 应当怎么做 |
|---|---|---|
| 同一小版本的更高补丁版，例如 1.0.0 到 1.0.2 | 支持，且可跨补丁升级 | 按下文四个步骤执行。 |
| 相邻的下一个小版本，例如 1.0 到 1.1 | 支持 | 按下文四个步骤执行。 |
| 一次跨两个小版本，例如 1.0 到 1.2 | 不支持 | 先升级到 1.1。 |
| 新的大版本 | 不支持 | 重新安装。 |
| 任意 0.x 版本到 1.0.0 | 不支持 | 用新数据库重新安装。 |

最后一行背后有硬性原因。项目在 2026-10-23 将全部 schema 迁移合并成了单个文件，而 `ate-api-server` 会拒绝没有版本号的 schema。该日期之前的数据库无法升级，0.x 集群里的 actor 及其快照也无法迁移到 1.0.0。

## 升级顺序，以及运行中 actor 的遭遇 {#s-upgrade-and-stale-advice-the-order-and-what-running-actors-see}

组件必须按固定顺序升级。任何组件最多允许比排在它后面的组件新一个版本，且绝不能比排在它前面的组件更新。[图 8.4](#fig-8-4) 展示了这四个步骤。

```figure
id: fig-8-4
kind: flow
title: 受支持升级路径的四个步骤
claim: 只有 worker 步骤会终结运行中的 actor，而且只有当 actor 进程能扛住 SIGTERM 时才拥有那 30 分钟宽限.
caption: 从上到下阅读，每一行是一个步骤。左侧方框列出本步升级的组件，右侧方框说明运行中的 actor 会经历什么。 From the upgrade page and the version skew policy at v1.0.0.
```

1. `podcertificate-controller`，负责签发各组件之间互相出示的证书。运行中的 actor 毫无感知。
2. `atelet`，逐节点升级。运行中的 actor 继续运行。在我们的两次实测中，该节点上的挂起和恢复分别失败了 24 s 和 34 s。
3. worker。修改每个 WorkerPool 的 `spec.workerImage`，池会以每批 10% 的节奏替换 worker。
4. 先升级 `ate-api-server` 和 `ate-idp-server`，再升级 CRD 和 `ate-controller`，接着是路由器与出站网关、SandboxConfig，最后是其余系统组件包。

第 3 步最需要你动手介入。旧 worker 上的每个 actor 都会收到 `SIGTERM`。升级指南说此后有 30 分钟宽限 {{docs}}，而我们的实测表明，这段时间只有在进程扛得住 `SIGTERM` 时才存在。Substrate 不会在这段时间里替你挂起它。

如果没有外部调用执行 `SuspendActor`，actor 会变为 `ACTOR_STATE_CRASHED`，并丢失上一份快照之后的全部工作。这又回到了空闲挂起那条规则：你的 harness 必须响应信号。而抢占式（spot）实例只会给你 15 秒到 2 分钟，绝不会给 30 分钟。

第 4 步包含一个不可逆动作。第一个启动的新 `ate-api-server` Pod 会执行数据库 schema 迁移，而回滚不会撤销新 schema。因此第 4 步之前务必备份数据库。你最多只能回滚到升级前的那个版本，无法再往前退。

**我们的立场：** 在任何一次 worker 升级之前，先停止新请求并等待在途请求完成，然后由你自己用 `--mode sync` 挂起全部 actor。在 worker 全部替换完毕之前保持停流，因为任何新请求都会重新唤醒 actor。同步挂起在返回前就把快照写入了存储桶。这样一来，第 3 步面对的是零个运行中 actor，也就无需关心那 30 分钟了。

## 我们实测的两次升级：v1.0.0-rc.3 到 v1.0.0 {#s-upgrade-and-stale-advice-two-upgrades-that-we-ran-v1-0-0-rc-3-to-v1-0-0}

由于版本策略从 1.0.0 起步，目前尚无受支持的更早正式版。镜像仓库里只有三个候选版本和 v1.0.0 的镜像，再早的都没有；用发布镜像安装 v0.6.0 时第一个镜像就报了 404。因此我们安装了 v1.0.0-rc.3，并按上述步骤将其升级到 v1.0.0，在新建集群上跑了两次。官方策略不覆盖这条路径，且这两个版本的 schema 版本号相同。[图 8.4b](#fig-8-4b) 将两次升级的各步骤与请求流对齐呈现。

```figure
id: fig-8-4b
kind: timeline
title: 两次从 v1.0.0-rc.3 升级到 v1.0.0，对照请求流
claim: 两次升级中，挂起和恢复都在 atelet 步骤失败，而收到 SIGTERM 就退出的运行中 actor 都在切换 worker 镜像时崩溃.
caption: 每个面板从左到右阅读。面板顶行显示各步骤的运行区间，下面各行显示每条请求流的结果，绿色为 200，玫瑰红色为失败。第二次运行新增了第二个运行中 actor，它会捕获处理 SIGTERM。 From capture/lab/summary/upgrade-x86.json and capture/lab/summary/upgrade-rerun-x86.json.
```

**我们测得**了第一次升级，运行在那台 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）上，单节点 kind 集群配 8 个 worker 的池。升级期间并行跑着三条流：一条每隔约 3.5 s 对一个 actor 做一次挂起和恢复；一条每隔 2 s 列出全部 actor；一条每秒向一个 `RUNNING` actor 发一次请求。

**我们测得**了同一台虚拟机上的第二次升级，测过一次，在新集群上采用内置 Postgres 和 10 个 worker 的池。请求流相同，但发往运行中 actor 的流同时打向两个 `RUNNING` actor：其中一个进程收到 `SIGTERM` 直接退出，另一个会处理该信号。

| 步骤 | 第一次耗时（秒） | 第二次耗时（秒） | 客户端看到的现象 |
|---|---|---|---|
| 1，`podcertificate-controller` | 33.9 | 19.3 | 无异常 |
| 2，`atelet` | 30.9 | 40.7 | 第一次在 24 s 内连续失败 7 轮挂起与恢复，第二次在 34 s 内连续失败 10 轮。挂起报错 `while getting atelet conn` 或来自 `atelet` 的 `Unavailable`，请求返回 503 |
| 3，池的 worker 镜像 | patch 耗时 0.4 | patch 耗时 0.3 | 遇 `SIGTERM` 退出的 `RUNNING` actor 崩溃。第一次在 patch 后 1.2 s 起报 503；第二次在 18 s 起报 503，并在 22 s 采样时进入 `ACTOR_STATE_CRASHED` |
| 4a，`ate-api-server` 与 `ate-idp-server` | 28.4 | 45.3 | 无异常 |
| 4b，CRD 与 `ate-controller` | 12.3 | 19.4 | 无异常 |
| 4c，路由器与出站网关 | 21.8 | 40.7 | 无异常 |
| 4d，SandboxConfig | 18.7 | 3.6 | 无异常 |
| 4e，系统组件包 | 29.5 | 36.1 | 无异常 |

第一次升级从步骤 1 到步骤 4e 结束共耗时 343 s，其中包含步骤 3 中观察 worker 池的 160 s。周期流 110 轮成功了 103 轮，全部 7 次失败都发生在步骤 2。列表查询流 211/211 次全部成功。

第二次升级总耗时 346 s，其中 worker 步骤占 135 s。列表查询流 199/199 次全部成功。两次升级中 schema 版本均未变化，结束后所有 Substrate Pod 均运行在 v1.0.0。

每次升级前我们都准备了各类状态的 actor，并在升级后逐一调用验证。

| 升级前 actor 的状态 | 第一次升级后 | 第二次升级后 |
|---|---|---|
| 用 `--mode sync` 挂起，计数为 3 | 返回 200，计数 4 | 返回 200，计数 4 |
| 用默认模式挂起，计数为 3 | 返回 200，计数 4 | 返回 200，计数 4 |
| 在计数为 5 时挂起并打好 tag | 返回 200，计数 6 | 返回 200，计数 6 |
| 已创建但从未运行 | 返回 200，计数 1 | 返回 200，计数 1 |
| 基于候选版生成的黄金快照新建的 actor | 返回 200，计数 1 | 返回 200，计数 1 |
| 基于 tag 新建的 actor | 返回 200，计数 6 | 返回 200，计数 6 |
| 第 3 步期间处于 `RUNNING`，且进程遇 `SIGTERM` 退出 | 进入 `ACTOR_STATE_CRASHED`，469 次请求中 368 次报 503。`revert` 耗时 0.22 s，计数退回 1 | 进入 `ACTOR_STATE_CRASHED`，441 次请求中 118 次报 503。`revert` 耗时 0.22 s，计数从黄金快照重新开始 |
| 第 3 步期间处于 `RUNNING`，且进程处理 `SIGTERM` | 本次未测 | 441/441 次请求全部成功。耗时 0.62 s 的挂起把它迁到了新 worker，且计数保留 |
| 第 3 步期间处于挂起与恢复循环中 | 第 3 步中每一轮都成功 | patch 15 s 后因挂起遭遇来自 `atelet` 的 `Unavailable` 而进入 `ACTOR_STATE_CRASHED`，持续崩溃 395 s 直到我们执行 `revert`，丢失一次调用 |

可见候选版生成的快照、tag 和黄金快照在两次升级到 v1.0.0 后都能正常使用。所有损失都集中在第 3 步：遇 `SIGTERM` 退出的 actor 每次必崩；第二次升级里还有一次正在挂起途中恰逢 worker 消失，导致 actor 崩溃且直到手动 `revert` 才恢复。

### 那 30 分钟取决于 actor 自身 {#s-upgrade-and-stale-advice-the-30-minutes-depend-on-the-actor}

升级指南说每个运行中的 actor 会收到 `SIGTERM` 并获得 30 分钟宽限 {{docs}}。但我们的运行中 actor 并没有拿到 30 分钟，因为它的进程一收到 `SIGTERM` 就退出，几秒内 actor 就崩溃了。

**我们测得**了在同一个池（此时已是 v1.0.0）上再做一次滚动替换的结果，测过一次。两个 actor 同时运行：第一个的进程遇 `SIGTERM` 退出，patch 5 s 后的首次采样就显示它进入了 `ACTOR_STATE_CRASHED`；第二个的进程处理了 `SIGTERM` 并继续运行，在其 worker Pod 处于 `Terminating` 状态的 175 s 里一直保持 `RUNNING` 并成功应答了 36/36 次请求。

随后我们用 `--mode sync` 将它挂起（耗时 0.64 s），它在新 worker 上顺利恢复，计数无缝延续。

第二次升级和下面的回滚也各跑了一遍同样的两个 actor。每一次都是没装信号处理器的那个崩溃，装了信号处理器的那个全部成功应答并在挂起后保留计数。这一规律在我们所有的池滚动实验里全部成立：无信号处理器的 actor 4/4 次崩溃，有信号处理器的 3/3 次存活。

因此，那段宽限窗口只对主进程能扛住 `SIGTERM` 的 actor 存在。普通程序只要没写信号处理函数，收到该信号就会直接退出。

我们的实验还把挂起时机提前到了升级指南所写的位置之前。在我们的单节点集群上，`atelet` 重启期间挂起和恢复分别中断了 24 s 和 34 s。因此应该在第 2 步之前就停流并挂起全部 actor，等第 3 步完成后再放开流量。循环测试中那个崩溃的 actor 也证明了 worker 消失时有挂起在途的风险。

## 我们实测的一次回滚：v1.0.0 到 v1.0.0-rc.3 {#s-upgrade-and-stale-advice-a-rollback-that-we-ran-v1-0-0-to-v1-0-0-rc-3}

升级指南对回滚只有一句话：从旧版本按相反顺序再走一遍同一份列表，若有 actor 崩溃则用 `kubectl ate revert actor` 退回上一份快照 {{docs}}。

**我们测得**了一次紧接在第二次升级之后的回滚，就在同一个集群上。我们在 v1.0.0-rc.3 的代码检出中，使用升级前保存的配置按逆序执行回滚。开始前我们先回退了循环流里崩溃的那个 actor，然后继续跑同样的三条流。

| 步骤 | 耗时（秒） | 客户端看到的现象 |
|---|---|---|
| 4d，SandboxConfig | 3.5 | 无异常 |
| 4c，路由器与出站网关 | 23.3 | 无异常 |
| 4b，CRD 与 `ate-controller` | 5.0 | 无异常 |
| 4a，`ate-api-server` 与 `ate-idp-server` | 25.0 | 无异常 |
| 3，池的 worker 镜像回退到 v1.0.0-rc.3 | patch 耗时 0.4 | 遇 `SIGTERM` 退出的 actor 从 patch 后 6.4 s 起返回 503，306 次请求失败 130 次。`revert` 耗时 0.21 s，计数从黄金快照重新开始。带信号处理器的 actor 306/306 次全部成功 |
| 2，`atelet` | 12.7 | 失败了一轮挂起与恢复周期 |
| 1，`podcertificate-controller` | 3.7 | 无异常 |

我们没有逆向执行步骤 4e。回滚结束后所有 actor 都返回 200，每个挂起 actor 的计数完好保留，所有 Substrate 镜像均回到 v1.0.0-rc.3，schema 版本也未变。列表查询流 138/138 次全部成功。

回滚的代价与升级如出一辙，且出在同一步。这一对版本之间没有 schema 变更，所以本次实验无法展示回滚碰到新 schema 时的后果。升级指南说明新 schema 会留在库里，遇到那种情况你只能依靠第 4 步之前的数据库备份。

## 从 v0.6.0 出发：无法升级，重装还需要两处修复 {#s-upgrade-and-stale-advice-from-v0-6-0-no-upgrade-and-a-reinstall-that-needs-two-fixes}

镜像仓库里没有 v0.6.0 的镜像，因此我们在同一台虚拟机的新集群上从它的标签源码构建了一遍，测过一次。它 README 里的快速入门卡了两次，第一次部署直接报错退出。

```listing
title: v0.6.0 README 中的安装命令报错
source: capture/lab/Y-reruns-rollback-scale/40-v060/00-install/20-deploy-ate-system.log
lang: text
note: 输出中最后一行有效报错。
---
Error: at least one of ATE_INGRESS_ALLOWED_SPIFFE_IDS, config.ingressAllowedSPIFFEIDs or --ingress-allowed-spiffe-ids must be set, got none
```

补上入站身份后，部署耗时 278 s。README 中部署示例的命令 `deploy demo-counter` 只打印了帮助信息就返回 0，改成 `deploy demo counter` 才跑通。随后 README 让用户通过路由器的 80 端口发请求，但 port-forward 报错 `Service atenet-router does not have a service port 80`。于是按 README 路径没有任何请求到达我们在 v0.6.0 上建的四个 actor。

接着我们在这个集群上直接运行 v1.0.0 安装程序尝试原地升级，3 s 就停了下来。

```listing
title: 从 v0.6.0 直接升级到 v1.0.0 的报错
source: capture/lab/Y-reruns-rollback-scale/40-v060/20-direct-upgrade/10-deploy.log
lang: text
note: 报错行在第一句之后截断。
---
[step]: deploy_crds
[step]: images: pre-built from ghcr.io/agent-substrate/substrate, tag v1.0.0
…
Error: while applying customresourcedefinition/csidriverconfigs.ate.dev: CustomResourceDefinition.apiextensions.k8s.io "csidriverconfigs.ate.dev" is invalid: status.storedVersions[0]: Invalid value: "v1alpha1": missing from spec.versions …
```

原有的 v0.6.0 系统照常运行。v1.0.0 的 CLI 无法与它通信，报错 `unknown service substrate.ateapi.v1.Control`。但用 v1.0.0 的 `kubectl ate proxy` 仍能把请求送到旧系统上四个 actor 中的三个。v0.6.0 的升级指南建议重新安装，于是我们在同一集群上尝试了重装。

| 步骤 | 结果 |
|---|---|
| 运行 v1.0.0 的 `ate-setup delete all` | 耗时 346 s 完成，移除了全部 Substrate 命名空间和存储卷 |
| 部署 v1.0.0 | 1 s 内失败，卡在 `sandboxconfigs.ate.dev` CRD 的 stored version 上。该 CRD 一直停在删除中，因为 SandboxConfig `gvisor-default` 挂着 finalizer `sandboxconfig.ate.dev/workerpool-protection`，而对应的控制器已经被删掉了 |
| 移除该 finalizer 后再次部署 | 157 s 后失败。`atelet` 退出并报错 `image cache at "/var/lib/ate/image-cache" has layout version "2" and this atelet supports "3"` |
| 在节点上删除该目录后再次部署 | 30 s 完成 |

装好的新系统里没有任何 actor 或 atespace。我们在 v0.6.0 上创建的一切都没有留下来。

**我们的立场：** 不要把 0.x 集群就地迁往 1.0。直接在新集群安装 1.0，重建模板，再切流量。如果实在必须复用旧集群，提前为 finalizer 和镜像缓存目录做好清理预案，并接受最后得到的是一个空系统。

## 后续计划 {#s-upgrade-and-stale-advice-coming-next}

我们在单节点上各跑了两次升级和一次回滚，每次都是一遍过，且两次升级都从候选版本起步。从 v0.6.0 出发，我们没找到任何能保留 actor 的路径。下一版将补充两个受支持正式版之间的升级、跨越 schema 变更的回滚，以及多节点、microVM 沙箱类和外部 Postgres 下的升级实验。

就在我们做 kagent 实验的当天，kagent 发布了新版本 v1.0.1。本手册中全部 kagent 实测结果均来自 v1.0.0。

```takeaways
- 看任何 Substrate 教程前先核对日期，2026-11-05 之前的内容都要保持怀疑。
- 从任意 0.x 版本迁移到 1.0 时直接在新集群安装，因为旧 actor 无法存活。
- 始终保存 actor 的状态名，绝不要保存状态编号。
- 升级到 `atelet` 这一步之前就先停流并用 `--mode sync` 挂起全部 actor。
- 在 actor 进程内捕获处理 `SIGTERM`，否则每次滚动替换 worker 都会把它打崩。
- 升级 API 服务器这一步之前务必备份数据库。
- 严格按文档规定的组件顺序，每次只升一个小版本。
```

Sources: capture/lab/summary/upgrade-x86.json, capture/lab/summary/upgrade-rerun-x86.json, capture/lab/summary/v060-x86.json, capture/lab/U-pg-upgrade-scale/30-upgrade-v1.0.0-rc.3/20-upgrade/00-timeline-steps.tsv, capture/lab/U-pg-upgrade-scale/30-upgrade-v1.0.0-rc.3/20-upgrade/02-cycle-stream.tsv, capture/lab/U-pg-upgrade-scale/30-upgrade-v1.0.0-rc.3/30-after/10-actors-after.txt, capture/lab/U-pg-upgrade-scale/30-upgrade-v1.0.0-rc.3/40-worker-roll-on-v1.0.0/10-watch.tsv, capture/lab/U-pg-upgrade-scale/30-upgrade-v0.6.0/00-install-v0.6.0/51-ghcr-release-tags.txt, capture/lab/U-pg-upgrade-scale/30-upgrade-v0.6.0/00-install-v0.6.0/20-deploy-ate-system.log, capture/lab/Q-network/m-router-ports/agentgateway/10-port-probes.tsv, capture/lab/Q-network/m-router-ports/envoy/10-port-probes.tsv, capture/lab/Q-network/m-router-ports/agentgateway/11-port-probes-supplement.txt, README.md, the ActorState enum and the CLI at v0.1.0 and at v1.0.0 (the old and new commands); cmd/kubectl-ate/internal/cmd/actor.go, api/ateapi/v1/ateapi.proto, manifests/ate-install/generated/ate.dev_workerpools.yaml, cmd/ate-setup/commands.md and go.mod at v1.0.0; docs/guides/upgrade.md, docs/reference/version-skew-policy.md, docs/dev/postgresql-schema-evolution.md and docs/get-started/quickstart.md at v1.0.0; capture/lab/B-lifecycle/10-trace.tsv, capture/lab/D-durability/10-watch-part1.tsv, capture/lab/G-dataplane/envoy/ingress-auth/, capture/lab/G-dataplane/agentgateway/ingress-auth/, capture/lab/G-dataplane/02-agentgateway-without-ingress-allowlist/, capture/lab/F-egress/agentgateway/20-results.txt, capture/lab/summary/failures-x86.json, capture/lab/summary/timers-x86.json, capture/lab/G-dataplane/agentgateway/06-services.txt, capture/lab/G-dataplane/agentgateway/11-listening.txt, capture/lab/G-dataplane/agentgateway/10-atenet-router-agentgateway-config.yaml, capture/lab/G-dataplane/envoy/06-services.txt; manifests/ate-install/atenet-router.yaml and manifests/ate-install/components/agentgateway/kustomization.yaml at v1.0.0.
