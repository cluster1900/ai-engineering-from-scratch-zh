# 沙箱类别：gVisor 与 microVM

> 每个池只运行一种沙箱类别，而 actor 一旦拍下第一份快照，余生就会固定在这种类别上。

安全评审常会向你的智能体平台问一个问题：每个智能体跑在容器里，还是跑在虚拟机里？用 Substrate 时，如实的回答是两者都不准确，而且选择权在你手里。actor 要么跑在 gVisor 沙箱里，要么跑在轻量级虚拟机里。这个选项由 WorkerPool 的一个字段决定，事后很难更改。

读完本节后，你能为池选择合适的沙箱类别，并检查节点是否满足运行条件。你还能说出两种类别之间存在哪些行为差异。

本手册的大部分实测数据都来自 `gvisor` 类别。在 x86 服务器虚拟机上，我们也在两种类别上跑了同一个测试 actor，覆盖 0、200 和 500 MiB 三种内存规格。本节汇报这组对比，并列出后续将补充的实验。

## 两个类别，一个字段 {#s-sandbox-classes-two-classes-one-field}

**沙箱类别：** 池中 worker 为每个 actor 提供的隔离类型，取值只能是 `gvisor` 或 `microvm`。

你在 [WorkerPool](#s-workerpool) 的 `spec.sandboxClasses[0].name` 中指定类别。这个集合是封闭的：API 只接受这两个名字，不提供普通 Linux 容器选项 {{code}}。

```figure
id: fig-4-2
kind: comparison
title: 两种沙箱类别下 actor 与节点之间的隔离层
claim: gVisor actor 通过用户态内核共享宿主机内核，而 microVM actor 在 KVM 上运行自己的客机内核.
caption: 每列从底部的节点向上读到顶部的 actor。紫色为 worker 侧，绿色为 actor 侧。每列下方的两行文字总结了实际使用中会遇到的差异。 From docs/reference/sandbox-classes.md at v1.0.0.
```

| 维度 | `gvisor` | `microvm` |
|---|---|---|
| 隔离机制 | `runsc`，用户态内核 | KVM 虚拟机：基于 Cloud Hypervisor 的 Kata Containers |
| 节点要求 | 任意 Linux 节点 | 必须具备 `/dev/kvm` 的节点 |
| actor 看到的 CPU 数 | 无论上限如何，至少 2 颗 | 按上限向上取整，至少 1 颗 |
| 最小内存上限 | 无 | 128 MiB |
| 单容器资源上限 | 接受配置但忽略生效 | 在虚拟机内强制执行 |
| 快照中的文件格式 | `runsc` 检查点包 | tar 归档文件 |

## 节点必须具备的条件 {#s-sandbox-classes-what-the-node-must-provide}

gVisor worker 能在任何 Linux 节点上运行，因此它在笔记本上也能跑起来。

microVM worker 则依赖 `/dev/kvm` 设备。`atelet` 只会在存在该设备的节点上，把它以 `ate.dev/kvm` 资源的形式上报给 Kubernetes。控制器会自动为每个 microVM worker pod 添加对该资源的请求 {{code}}。因此，在没有 KVM 的集群上创建 microVM 池并不会直接报错，它的 pod 只会一直卡在 Pending。

创建 kind 集群的脚本会直接告诉你当前环境属于哪一种。在运行 Docker Desktop 的 Apple Silicon 笔记本上，它打印的是：

```listing
title: 笔记本上的 KVM 探测输出
source: capture/lab/M-mac-arm64/10-kind-cluster.log
lang: text
---
Probing for /dev/kvm in the Docker environment...
/dev/kvm not available: micro-VM support disabled (gVisor still works).
```

而在支持嵌套 KVM 的 x86 服务器虚拟机上，同一脚本给出了另一种结果：

```listing
title: x86 服务器虚拟机上的 KVM 探测输出
source: capture/lab/A-quickstart/10-kind-cluster.log
lang: text
---
Probing for /dev/kvm in the Docker environment...
/dev/kvm found: micro-VM (kata + cloud-hypervisor) support will be enabled.
```

在那台虚拟机上，启用 `microvm` 不需要任何额外配置。kind 脚本已经把 `/dev/kvm` 透传进了节点，安装器也建好了对应的 SandboxConfig。

所以在运行 Docker Desktop 的 Mac 上你只能用 `gvisor`。在云主机上，所选实例机型必须开启嵌套虚拟化。规划 `microvm` 之前，务必先核对节点机型。

安装器默认会同时准备好两种类别：为各自创建 SandboxConfig，并把客机内核及其他 microVM 文件加载到对象存储。如果只想跳过 microVM 部分，传入 `--sandbox-classes=gvisor` 即可 {{docs}}。

## 资源上限如何生效 {#s-sandbox-classes-how-the-limits-apply}

ActorTemplate 为 actor 声明一个 CPU 上限和一个内存上限。两种沙箱类别对这两个数字的落实方式并不相同 {{docs}}。

**CPU。** 设了 500 或 1000 毫核上限的 gVisor actor 内部会看到 2 颗 CPU，再由宿主机内核按配额对其进行节流。设了 500 毫核上限的 microVM actor 启动时只带 1 颗虚拟 CPU，并分到半颗宿主机核心的算力。根据 CPU 数量自动决定线程池大小的程序，在两种类别下的行为会截然不同。

**内存。** 在 `gvisor` 下，上限就是沙箱能用的内存量。在 `microvm` 下，上限对应的是客机 RAM，此外虚拟机监控器（VMM）本身还要额外占用一部分内存。worker 会把这部分额外开销也算进自己的容量预订，所以同等规格的池能装下的 microVM actor 比单看上限算出来的要少。在我们的实测里，内存上限为 456 MiB 的 actor 带来了 7.6 MiB 的额外开销。

**多容器。** 一个 actor 可以包含多个容器。在 `gvisor` 下，单个 Sentry 进程运行所有容器，单独写在某个容器上的限制不会生效。在 `microvm` 下，每个容器在客机内都有独立的 cgroup。某个容器超内存后只会单独被杀，同 actor 内的其他容器不受影响。

最后这种特性也带来了一项社区反馈过的代价。在 issue 3615 中，microVM actor 里的某个容器因超内存被杀，但 actor 本身一直保持 `ACTOR_STATE_RUNNING`，也没有打印任何日志 {{issue #3615}}。[Actor 及其七种状态](#s-actor-states)展示了我们在 `gvisor` 上实测到的同类静默现象（进程主动退出）。

## 快照会锁定沙箱类别 {#s-sandbox-classes-a-snapshot-pins-the-class}

沙箱类别不只是池的属性。actor 的第一份快照会把它记录下来，此后每一次恢复都必须落在同一类别的 worker 上 {{docs}}。下面是我们的计数器 actor 同步挂起后的快照记录。

```listing
title: 快照记录中的沙箱运行时信息
source: capture/lab/B-lifecycle/23-actor-after-sync-suspend.yaml
lang: yaml
note: status.snapshots 中某一条目的片段。fidelity 之前和 attributes 之后的行已删节。
---
    fidelity: SNAPSHOT_FIDELITY_MEMORY
    generation: 3
    locality: kind-control-plane
    owner: SNAPSHOT_OWNER_ACTOR
    sandboxRuntime:
      sandboxClass: gvisor
      version:
        attributes:
        - key: architecture
          value: amd64
        - key: cpu_features
          value: 8c0000002e500800008003f70000000f00400004219c01ab178bfbfffff83203
        - key: sandbox_bundle_hash
          value: sha256:88e9809119d7fa2204897a60f8bb155add102018b4b4947e7876c9bc447312fa
```

microVM 快照记录的属性则不同。下面是同一个计数器 actor 跑在 microVM 池上时的对应片段。

```listing
title: microVM 快照记录中的沙箱运行时信息
source: capture/lab/L-gaps/microvm/26-actor-suspended.yaml
lang: yaml
note: status.snapshots 中某一条目的片段。fidelity 之前和 attributes 之后的行已删节。
---
    fidelity: SNAPSHOT_FIDELITY_MEMORY
    generation: 5
    locality: kind-control-plane
    owner: SNAPSHOT_OWNER_ACTOR
    sandboxRuntime:
      sandboxClass: microvm
      version:
        attributes:
        - key: architecture
          value: amd64
        - key: cpu_model
          value: "23:49"
        - key: cpu_vendor
          value: AuthenticAMD
        - key: sandbox_bundle_hash
          value: sha256:1d40aaaf66896731f227d4cfe129ab724721b592ff89c73df603e8e2372a67b8
```

gVisor 快照用一串位图记录 CPU 特性，microVM 快照则记录 CPU 厂商和具体的 CPU 型号。这些记录直接导致三条后果：

- **你不能把 actor 迁移到另一种类别。** 即便模板的选择器同时覆盖了两种类别的池，每个 actor 依然只绑定到一种类别，也就是构建黄金快照时落上的那一种。
- **内存快照绑定的不只是类别。** 它还绑定了 CPU 架构、CPU 特性或型号以及确切的沙箱构建哈希。只有运行时兼容的 worker 才能恢复内存状态。
- **不兼容的后果是冷启动。** 如果没有兼容且有空位的 worker，Substrate 会从对象存储拉取快照，在同类别的另一个 worker 上只恢复文件。所有进程会重新启动，actor 之前存在内存里的数据全部丢失。

第三点尤其需要提前规划。在同一个池里混用不同 CPU 型号的节点，或者滚动升级沙箱构建版本，都可能把一次正常的恢复变成冷启动。[放置](#s-placement)一节说明了这一判断发生在调度链路的哪一步。

## 社区反馈的差异问题 {#s-sandbox-classes-what-others-reported-about-parity}

在 v1.0.0 中，两种类别的行为尚未完全拉齐，项目在 issue 3226 中跟踪这些差距 {{issue #3226}}。下表内容均来自 issue 列表，我们没有亲自复现其中任何一条。

| 报告来源 | 类别 | 反馈的现象 |
|---|---|---|
| Issue 3615 {{issue #3615}} | `microvm` | 容器因超内存被杀后，actor 仍保持 RUNNING，且无日志输出 |
| Issue 3720 {{issue #3720}} | `microvm` | 文件写入会计入内存上限，写入 2 GB 数据的 actor 被杀 |
| Issue 3801 {{issue #3801}} | `microvm` | 恢复过程受限于 actor 的 CPU 上限，上限设得很低会拖慢恢复 |
| Issue 3153 {{issue #3153}} | `microvm` | 每次小文件操作都要从客机跨越到宿主机节点，拖慢大量小文件任务 |
| Issue 3408 {{issue #3408}} | `gvisor` | 单节点跑到约 6,000 个 actor 时，沙箱死亡但对应 actor 仍显示 RUNNING |

## 两种类别的实测对比 {#s-sandbox-classes-the-two-classes-measured}

我们把 [SuspendActor 与 ResumeActor](#s-suspendactor-and-resumeactor) 一节里的测试 actor 搬到 microVM 池上重跑了一遍。机器、节点和 actor 镜像与采集 gVisor 数据时完全一致。这个 actor 常驻持有固定大小的随机内存。

```figure
id: fig-4-2b
kind: chart
title: 两种沙箱类别下恢复耗时与持有内存量的关系
claim: 在 0 MiB 时 microVM 恢复耗时 0.33 秒而 gVisor 为 0.22 秒，到了 500 MiB 时 microVM 为 0.80 秒而 gVisor 为 1.07 秒.
caption: 每个点代表一次从节点快照恢复，每条折线连接对应类别的中位数。紫色是 microvm 类别，灰色虚线是 gvisor 类别。测于 x86 服务器虚拟机。 From capture/lab/summary/microvm-x86.json and capture/lab/summary/resume-x86.json.
```

| 持有内存量 | 阶段 | `microvm` | `gvisor` |
|---|---|---|---|
| 0 MiB | 新 actor 首次调用 | 0.45 s | 0.23 s |
| 0 MiB | 从节点恢复 | 0.33 s | 0.22 s |
| 0 MiB | 异步挂起 | 0.39 s | 0.34 s |
| 0 MiB | 同步挂起 | 0.72 s | 0.40 s |
| 200 MiB | 新 actor 首次调用 | 0.79 s | 0.62 s |
| 200 MiB | 从节点恢复 | 0.49 s | 0.47 s |
| 200 MiB | 异步挂起 | 0.80 s | 0.79 s |
| 200 MiB | 同步挂起 | 1.89 s | 2.02 s |
| 500 MiB | 新 actor 首次调用 | 1.39 s | 5.76 s |
| 500 MiB | 从节点恢复 | 0.80 s | 1.07 s |
| 500 MiB | 异步挂起 | 1.17 s | 1.17 s |
| 500 MiB | 同步挂起 | 3.35 s | 3.59 s |

**我们实测了**这两列数据，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），单 kind 节点搭配 Envoy 数据平面。每个单元格均为中位数。每个规格各测 5 次首次调用、10 次恢复、10 次异步挂起和 5 次同步挂起。首次调用和恢复耗时通过 `kubectl ate proxy` 在客户端侧测得。microVM 一侧全部 90 次请求均返回 200。发往已运行 actor 的请求在 `microvm` 上耗时 0.065 秒，在 `gvisor` 上耗时 0.064 秒。

这张表揭示了四个结论：

- **小型 actor 在 `microvm` 上要付一笔固定开销。** 在 0 MiB 时，恢复慢了 0.10 秒，首次调用慢了 0.22 秒，因为恢复时必须先拉起带独立内核的虚拟机，然后才运行 actor。
- **`microvm` 的内存恢复斜率更低。** 从 0 到 500 MiB，恢复耗时在 `microvm` 上大约每 MiB 增加 1 ms，在 `gvisor` 上则大约每 MiB 增加 2 ms。200 MiB 时两者的中位数只差 0.02 秒，超过这个体积后 `microvm` 反而更快。
- **大型新 actor 在 `microvm` 上启动快得多。** 500 MiB 规格的五次首次调用在 `microvm` 上只花了 1.26 到 2.96 秒，而在 `gvisor` 上花了 1.86 到 6.76 秒。
- **异步挂起耗时几乎一致。** 每个规格的中位数差距都不超过 0.06 秒。小型 actor 的同步挂起在 `microvm` 上偏慢，因为它的快照体积更大。

### 单个 actor 在节点上的开销 {#s-sandbox-classes-what-one-actor-costs-on-the-node}

| 项目 | `microvm` | `gvisor` |
|---|---|---|
| 节点上单个 actor 对应的进程 | 一个 `cloud-hypervisor` 和两个 `virtiofsd` | 一个 `runsc-sandbox` 和一个 `runsc-gofer` |
| 持有 200 MiB 时的常驻内存 | 280 MiB | 237 MiB 与 11 MiB |
| 0 MiB 时的节点快照大小 | 58.6 MiB | 1.3 MiB |
| 200 MiB 时的节点快照大小 | 264.0 MiB | 201.9 MiB |
| 500 MiB 时的节点快照大小 | 569.7 MiB | 502.2 MiB |
| 内存快照包含的文件 | `memory-ranges`、`state.json`、`config.json` 及每个容器一个 tar 归档 | `pages.img`、`checkpoint.img`、`pages_meta.img` 及 `rootfs` 目录 |
| worker 上预订的内存 | 上限 456 MiB 时预订 463.6 MiB | 上限 250 MiB 时预订 250 MiB |

**我们实测了**上述数值，环境为同一台 x86 服务器虚拟机，每格采一个样本。常驻内存取自节点上 `ps` 的输出，快照大小取自单个 actor 快照目录的磁盘占用，gVisor 的预订值取自第二台 x86 服务器虚拟机的池。

microVM 快照打包了整台虚拟机，包括客机内核和内置代理，因此比 actor 自己持有的内存额外多出 59 到 70 MiB。在[规划池容量](#s-sizing-a-pool)里计算节点磁盘和存储桶空间时，记得为每个 actor 加上这笔余量。`memory-ranges` 是稀疏文件，表观大小等于客机 RAM，而实际磁盘占用只包含客机写入过的内存页。

### actor 内部的时钟 {#s-sandbox-classes-the-clock-inside-the-actor}

测试 actor 在每次响应里都会上报进程的存活时间。两种沙箱类别对这段时间的计数方式不同。

**我们实测了**同一台虚拟机上 0 MiB actor 在两种类别下各三次挂起与恢复循环。每次循环耗时 1.6 到 1.8 秒。在 `microvm` 上，进程存活时间每轮增加 1.8 或 1.9 秒：依次为 28.4、30.3 和 32.1 秒。在 `gvisor` 上，每轮只增加 0.2 或 0.3 秒：依次为 0.5、0.8 和 1.0 秒。

可见，microVM actor 会把挂起期间流逝的时间算进去，而 gVisor actor 只算自己处于运行态的时间。如果 actor 内部代码里有超时判断、缓存有效期或令牌过期校验，在两种类别上会得出不同结果。这里我们只读取了进程的运行计时时钟，没有对比墙上日历时间。

### 后续测试计划 {#s-sandbox-classes-coming-next}

以上数据全部来自同一台单一 CPU 型号的 x86 机器。下一版将在以下场景中实测 `microvm`：

- arm64 架构
- agentgateway 数据平面
- 从对象存储恢复
- 持有超过 500 MiB 内存
- 节点 CPU 型号不一致的混合池
- 节点故障停机

上表中来自 issue 列表的条目目前仍是二手报告，我们尚未亲自验证。

## 我们的立场 {#s-sandbox-classes-our-position}

按 actor 持有的内存规模来做选择。如果 actor 体积小，优先从 `gvisor` 起步：任何节点都能跑、小 actor 恢复快 0.10 秒，而且快照大小基本就等于有效内存，没有额外底噪。这也是 kagent 默认安装的类别。

遇到以下三种情况之一再选 `microvm`：安全评审要求租户之间采用硬件虚拟化隔离；你需要给多容器 actor 的每个容器单独设上限；或者单个 actor 持有的内存超过约 200 MiB。在第三种情况下，`microvm` 在我们的机器上恢复持平或更快，500 MiB 新 actor 的首次启动更是快了四倍。代价是节点机型必须带 KVM，且每个 actor 的快照要多占 59 到 70 MiB 磁盘。

选定之后务必用你自己的工作负载实测。上面的 issue 报告已经提醒你，两种类别的差异往往暴露在最棘手的场景里：内存压力和大量小文件。

同时请记住，无论选哪一种，worker pod 本身都不是安全边界。两种 worker 都以 root 权限携带 `SYS_ADMIN` 和 `NET_ADMIN` 运行，Substrate 的威胁模型也将两种类别的隔离评级视为同等 {{docs}}。

```takeaways
- 规划 microvm 池之前，先确认节点机型提供 /dev/kvm。
- 内存低于约 200 MiB 的 actor 优先从 gvisor 起步。
- 对更大的 actor 实测 microvm，它在我们的机器上恢复更快。
- 规划磁盘和存储桶容量时，为每个 microvm 快照额外计入 59 到 70 MiB。
- 同一个池内保持统一的 CPU 型号和沙箱构建版本，避免内存恢复降级。
- 不要指望在两种类别之间迁移现有 actor，因为第一份快照就已锁定类别。
- 依赖 microvm 之前，先压测内存压力和密集小文件场景。
```

Sources: capture/lab/M-mac-arm64/10-kind-cluster.log, capture/lab/A-quickstart/10-kind-cluster.log, capture/lab/B-lifecycle/23-actor-after-sync-suspend.yaml, capture/lab/L-gaps/microvm/26-actor-suspended.yaml, capture/lab/L-gaps/microvm/40-microvm-local.tsv, capture/lab/L-gaps/microvm/49-summary.tsv, capture/lab/L-gaps/microvm/41-node-processes-v200-1.txt, capture/lab/L-gaps/microvm/50-gvisor-rss.txt, capture/lab/L-gaps/microvm/42-workers-v200-1.txt, capture/lab/L-gaps/multinode/71-workers.txt, capture/lab/L-gaps/multinode/32-tmpl-50.yaml, capture/lab/L-gaps/microvm/44-snapdir-v0-1.txt, capture/lab/L-gaps/microvm/44-snapdir-v200-1.txt, capture/lab/L-gaps/microvm/44-snapdir-v500-1.txt, capture/lab/L-gaps/microvm/23-node-processes-counter.txt, capture/lab/C-resume-vs-size/10-local.tsv, capture/lab/C-resume-vs-size/snapdir-b200-1.txt, capture/lab/summary/microvm-x86.json, capture/lab/summary/resume-x86.json, capture/lab/summary/suspend-x86.json, capture/lab/summary/footprint-x86.json, capture/lab/K-kagent/inventory/workerpools.yaml, capture/lab/K-kagent/inventory/worker-pod-spec.json; docs/reference/sandbox-classes.md, docs/reference/api-guide.md, docs/dev/microvm-local.md, docs/security/threat-model.md, cmd/ate-setup/commands.md at v1.0.0; cmd/atecontroller/internal/controllers/workerpool_apply.go, api/infra/k8s/ate/v1/sandboxconfig_types.go, cmd/ateapi/internal/scheduling/scheduling.go at v1.0.0; issues https://github.com/agent-substrate/substrate/issues/3226, https://github.com/agent-substrate/substrate/issues/3615, https://github.com/agent-substrate/substrate/issues/3720, https://github.com/agent-substrate/substrate/issues/3801, https://github.com/agent-substrate/substrate/issues/3153, https://github.com/agent-substrate/substrate/issues/3408.
