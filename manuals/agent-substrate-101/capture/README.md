# Agent Substrate 101 录制工具包

本目录存放编写手册所依据的录制记录，以及将这些记录转换为图表数据的脚本。

Agent Substrate 需要 Kubernetes 集群，因此录制不能在 CI 中运行。我们在 2026-11-12 在自己的机器上完成了录制，并将输出保存在 `lab/` 中。脚本 `run.py` 不需要网络和密钥。它会读取 `lab/` 并重建 `lab/summary/`。

```bash
python3 capture/run.py
python3 capture/run.py --check
```

检查命令会在临时目录里重建摘要，并与已提交的文件逐一比对。因为它不会启动集群，所以会为录制步骤打印一行 `skipped:`。

## 测试环境

| 手册中的名称 | 机器 | 软件环境 |
|---|---|---|
| x86 服务器虚拟机（24 vCPU，47 GB，嵌套 KVM） | x86 服务器上的一台 KVM 虚拟机，24 vCPU，47 GB，嵌套 KVM，Ubuntu 24.04 | Docker 29.1.3、Go 1.27.3、kind v0.33.0、Kubernetes 1.37.0、从源码构建的 Agent Substrate v1.0.0、Envoy 数据面、gVisor，以及用于 `L-gaps/microvm` 的 microVM 沙箱类型。`U-pg-upgrade-scale` 使用发布镜像新建的 kind 集群 |
| 另一台 x86 服务器虚拟机（16 vCPU，23 GB） | 16 vCPU，23 GB，同一宿主机 | 使用发布镜像安装的 Agent Substrate v1.0.0，先用 Envoy，随后切换为 agentgateway v1.7.0。`L-gaps/multinode` 和 `P-node-loss` 使用第二个 kind 集群，包含一个控制面节点和两个工作节点。`P-node-loss` 和 `Q-network` 同时运行，各自使用独立集群。`T-drain-store` 随后在双工作节点集群上运行 |
| 另一台 x86 服务器虚拟机（16 vCPU，31 GB） | 16 vCPU，31 GB，同一宿主机 | 依次运行两个集群。`K-kagent` 使用自带 Substrate 发行版的 kagent v1.0.0，并在集群内运行模拟模型服务器。`N-demos` 使用发布镜像安装的 Agent Substrate v1.0.0、Envoy 数据面和 gVisor。`R-agent-executor` 在 `N-demos` 的集群上运行从源码构建的 Agent Executor。`S-ax-model` 在虚拟机的一个容器中运行 CPU 上的小型开源模型，供两个集群共同调用 |
| Mac | 运行 Docker Desktop 的 Apple silicon 笔记本电脑，分配给 Docker 10 CPU 和 8 GB | 使用发布镜像安装的 Agent Substrate v1.0.0，仅使用 gVisor |

这些虚拟机和 Mac 是不同的机器。不要把不同机器上测得的数值拿来比较。两台虚拟机都是 16 vCPU，所以手册用内存大小区分它们：23 GB 用于 `E`、`F`、`G`、`L-gaps/multinode`、`P-node-loss`、`Q-network` 和 `T-drain-store`，31 GB 用于 `K-kagent`、`N-demos`、`R-agent-executor` 和 `S-ax-model`。

| 目录 | 机器 |
|---|---|
| `A-quickstart`, `B-lifecycle`, `C-resume-vs-size`, `D-durability`, `I-capacity`, `J-container-death`, `V-validation`, `L-gaps/microvm`, `L-gaps/restart`, `U-pg-upgrade-scale`, `Y-reruns-rollback-scale`, `Z-bursts` | x86 服务器虚拟机（24 vCPU，47 GB，嵌套 KVM） |
| `E-dependency-loss`, `F-egress`, `G-dataplane`, `L-gaps/multinode`, `P-node-loss`, `Q-network`, `T-drain-store`, `X-remote-store-pg` | 另一台 x86 服务器虚拟机（16 vCPU，23 GB） |
| `K-kagent`, `N-demos`, `R-agent-executor`, `S-ax-model`, `W-ax-kagent-2` | 另一台 x86 服务器虚拟机（16 vCPU，31 GB） |
| `M-mac-arm64` | Mac |

每台虚拟机都将磁盘保存在内存中，并通过用户态 NAT 访问网络。除 `L-gaps/multinode`、`P-node-loss` 和 `T-drain-store` 所用集群外，所有集群都只有一个 kind 节点。对象存储默认是同一集群内的 rustfs。在 `T-drain-store` 的部分测试中，对象存储是同一台虚拟机上、位于集群之外的容器化 rustfs。在 `X-remote-store-pg` 中，存储桶和 Postgres 运行在 31 GB 虚拟机的容器中，通过用户态网络访问。

## 每个目录证明什么

### A-quickstart：按文档执行的源码快速开始

| 文件 | 展示内容 |
|---|---|
| `02-steps.tsv` | 快速开始每一步的名称、退出码和秒数 |
| `20-deploy-ate-system.FAILED-no-buildx.log` | 缺少 buildx 插件时出现 `unknown flag: --platform` 失败 |
| `22-deploy-ate-system-retry.log` | 安装 `docker-buildx` 后的同一步骤 |
| `60-state.log` | 安装后的节点、pod、CRD 以及新创建的 actor |

### B-lifecycle：无空闲挂起，以及挂起、恢复、崩溃和回退

| 文件 | 展示内容 |
|---|---|
| `10-trace.tsv` | 首次调用，随后 900 s 不发请求并每 15 s 采样一次状态 |
| `20-trace-ops.tsv` | 异步挂起、同步挂起、恢复、删除 worker pod、CRASHED 和回退 |
| `22-actor-after-async-suspend.yaml`, `23-actor-after-sync-suspend.yaml` | 带有 PENDING 和 COMPLETED 快照的 actor 对象 |
| `25-actor-crashed.yaml`, `26-actor-after-revert.yaml` | 崩溃时和回退后的 actor 对象 |
| `27-lifecycle.log` | actor 的生命周期日志 |

### C-resume-vs-size：恢复耗时与 actor 所持内存的关系

| 文件 | 展示内容 |
|---|---|
| `main.go`, `Dockerfile`, `pool.yaml`, `tmpl-*.yaml` | 压舱（ballast）actor、其 WorkerPool 以及五个模板 |
| `10-local.tsv` | 按内存规模记录创建、首次调用、热调用、异步挂起、从节点恢复和同步挂起 |
| `32-object-store.tsv` | 缩短 atelet 计时器后，按内存规模从对象存储恢复的五轮循环 |
| `31-atelet-args-patched.txt` | 该次运行的 atelet 启动参数 |
| `snapdir-b*-1.txt` | 各内存规模下节点本地快照的体积 |
| `20-storage-footprint.txt`, `23-storage-after-delete.txt` | 存在 25 个已挂起 actor 时以及全部删除后的磁盘占用 |
| `lifecycle-*.log` | worker 上报的恢复和检查点耗时 |

### D-durability：快照何时才算安全

| 文件 | 展示内容 |
|---|---|
| `10-watch-part1.tsv`, `10-watch-part2.tsv` | 默认计时器下对五个 actor 执行异步挂起后，连续 42 分钟每 10 s 采样一次状态，随后逐一恢复。actor `d1000` 从未分到 worker，因此其中四个 actor 拥有各自的快照 |
| `30-local-loss.tsv` | 上传前移除节点本地快照，以及上传前重启 atelet |
| `40-node-reboot.tsv`, `46-after-reboot-followup.txt` | 上传前重启 kind 节点 |
| `32-x1-after-loss.yaml`, `44-r1-after-reboot.yaml` | 每次丢失后的 actor 对象 |

### E-dependency-loss：某个依赖中断时哪些请求会失败

| 文件 | 展示内容 |
|---|---|
| `10-timeline.tsv` | Postgres、ate-api-server 和 kube-apiserver 下线与恢复的时间点 |
| `12-probe-incluster.tsv`, `12-probe-proxy.tsv` | 每秒一个请求，记录状态码、耗时和响应体 |
| `20-analysis.txt` | 计数统计与恢复耗时 |
| `21-nonsteady-actors-after.txt`, `22-actors-5min-later.txt` | 停留在 RESUMING 状态的 actor |

`20-analysis.txt` 中的请求流总数大于 `summary/dependency-loss-x86.json`（以 kube-apiserver 为例是 186 和 37，对比 141 和 28），因为分析脚本从每次中断前 10 s 一直统计到运行结束，而摘要在依赖恢复就绪 40 s 后即停止统计。

### F-egress：两种数据面上的出站策略

| 文件 | 展示内容 |
|---|---|
| `envoy/20-results.txt`, `agentgateway/20-results.txt` | 默认拒绝、放行主机、TLS 拦截、透传以及凭证注入 |
| `envoy/40-supplement.txt`, `agentgateway/40-supplement.txt` | 连接保持打开时移除规则的行为 |
| `agentgateway/50-custom-header.txt` | 调试日志针对自定义请求头打印的内容 |
| `*/policy-*-live.yaml` | 测试所使用的每一份 EgressPolicy |
| `envoy/19-first-run-update-refused.txt`, `envoy/19b-second-run-passthrough-ports-required.txt` | 我们最初犯下的两次 CLI 错误 |

本目录中的凭证值都是我们编造的测试值：`sk-mock-not-a-real-key` 和 `lab-granted-marker-...`。

### G-dataplane：Envoy 与 agentgateway 对比

| 文件 | 展示内容 |
|---|---|
| `00-install/steps.tsv` | 使用发布镜像逐步安装的过程 |
| `01-switch-in-place/` | 在运行中的集群上原地切换至 agentgateway |
| `envoy/`, `agentgateway/` | 两种数据面的相同资产清单：pod、容器、Service、卷、入站探测和空闲内存 |
| `02-agentgateway-without-ingress-allowlist/` | 有无入站白名单时的 router 配置 |

### I-capacity：池满与请求暂留

| 文件 | 展示内容 |
|---|---|
| `01-unplanned-full-pool-503.tsv` | 在只能容纳四个 actor 的池上运行第五个 actor |
| `13-parking-trace.tsv` | 一个暂留失败的请求，以及一个在 worker 空出后被处理的暂留请求 |
| `16-load-30s.log` | 请求暂留演示的压测脚本输出，持续 30 s，在两个 worker 上跑四个 actor |
| `17-router-args.txt` | 包含暂留预算的 router 参数 |

### J-container-death：沙箱内进程死亡

| 文件 | 展示内容 |
|---|---|
| `10-trace.tsv` | 一个进程主动退出的 actor，以及一个触发内存超限的 actor |
| `11-j1-after-exit.yaml`, `14-j2-after-oom.yaml` | 每次进程死亡后的 actor 对象 |

### K-kagent：在自带 Substrate 发行版上运行 kagent 1.0

| 文件 | 展示内容 |
|---|---|
| `install/steps.tsv`, `install/40-kagent-install.log` | 按文档执行的安装过程 |
| `inventory/` | 镜像、Helm release、CRD、worker pod 和数据面 |
| `agent/` | Harness、AgentTemplate、Agent 以及模拟模型服务器 |
| `session1/` | 单个会话：actor、kagent 写入的出站策略、两轮对话，以及快照保留的内容 |
| `latency/timings.tsv`, `latency/server-times.tsv` | 带间隔的轮次、无间隔的轮次和首轮对话的耗时 |
| `logs/actor-state-changes.tsv` | 从 ate-api 日志中提取的每个 actor 的每次状态变化 |
| `parallel/` | 在单个 worker 上同时发起 8 个和 24 个轮次 |
| `probes/` | 入站探测、出站拒绝和对象存储占用 |

### L-gaps：microVM 沙箱类型、双工作节点与 worker 恢复

| 文件 | 展示内容 |
|---|---|
| `microvm/40-microvm-local.tsv`, `microvm/49-summary.tsv` | 持有 0、200 和 500 MiB 内存的 microVM actor 的创建、首次调用、热调用、两种挂起模式和节点本地恢复 |
| `microvm/20-counter-trace.tsv`, `microvm/24-lifecycle-counter.log` | 在 microVM 池上运行 counter 演示 |
| `microvm/30-pool.yaml`, `microvm/32-tmpl-*.yaml` | microVM WorkerPool 及其三个模板 |
| `microvm/26-actor-suspended.yaml`, `microvm/43-actor-v*-1-suspended.json` | 包含 microVM 快照运行时属性的 actor 对象 |
| `microvm/41-node-processes-v*-1.txt`, `microvm/23-node-processes-counter.txt`, `microvm/50-gvisor-rss.txt` | 每种沙箱类型运行单个 actor 时节点上的进程及常驻内存 |
| `microvm/44-snapdir-v*-1.txt` | 节点本地 microVM 快照的体积与文件列表 |
| `microvm/42-workers-v*-1.txt` | worker 为单个 microVM actor 预占的内存 |
| `multinode/01-kind-multi.yaml`, `multinode/02-steps.tsv`, `multinode/11-nodes.txt` | 双工作节点集群及其安装耗时 |
| `multinode/50-placement.tsv`, `multinode/52-placement-counts.txt` | 20 个 actor 的调度落点 |
| `multinode/60-sticky-cordon.tsv` | 恢复固定回到上次挂起所在节点，即使该节点已被 cordon |
| `multinode/70-stop-after-upload.tsv`, `multinode/71-workers.txt` | 在持有 COMPLETED 快照的 actor 所在节点停机时，每隔几秒发一次请求 |
| `multinode/75-stop-after-upload-revert.tsv` | 相同场景下在首次请求前先执行一次回退 |
| `multinode/80-stop-before-upload.tsv` | 在持有 PENDING 快照的 actor 所在节点停机时，两次回退被拒绝 |
| `multinode/90-stop-while-running.tsv` | 在 RUNNING actor 所在节点停机时，发送 150 个请求并执行一次回退 |
| `multinode/85-node-return.tsv`, `multinode/93-after-node-return.tsv` | 节点重新启动之后的状态 |
| `multinode/96-controller-events.log`, `multinode/98-worker-state-rpcs.log`, `multinode/97-k8s-node-events.txt` | worker 被标为不可用以及 Kubernetes 驱逐其 pod 的时间点 |
| `_scripts/` | 生成这些录制的六个脚本 |
| `restart/10-poll.tsv`, `restart/11-workers-each-poll.txt` | 单次节点重启期间，每 2 到 3 s 尝试一次恢复并列出 worker |
| `restart/23-ateapi.log`, `restart/25-events.txt` | 该次重启期间的 `ate-api-server` 日志与 Kubernetes 事件 |

### `M-mac-arm64`：Apple silicon 实测

| 文件 | 展示内容 |
|---|---|
| `02-steps.tsv`, `20-deploy-ate-system.log` | 使用发布镜像的安装记录 |
| `80-local.tsv` | 0、50 和 200 MiB 内存下的创建、首次调用、异步挂起和恢复 |
| `82-actor-m*.yaml`, `83-lifecycle-m*.log` | actor 对象及其生命周期日志 |

### N-demos：第 9 部分的四个演示

全部四个演示均运行在另一台 x86 服务器虚拟机（16 vCPU，31 GB）的独立集群上，使用发布镜像和 Envoy 数据面安装。演示程序位于 `capture/demos/`。

| 目录 | 展示内容 |
|---|---|
| `install/steps.tsv` | 该集群的逐步安装记录 |
| `idle-suspender/suspender.tsv`, `idle-suspender/requests-*.tsv`, `idle-suspender/capacity-requests-*.tsv` | 挂起器的每次判定，以及开启和关闭挂起器时的每个请求 |
| `stateful-agent/session-*.tsv`, `stateful-agent/history-*.json`, `stateful-agent/egress-policy-*-live.yaml` | 两种保真度各跑一次会话、每次挂起后的历史记录，以及带凭证替换的出站策略 |
| `tool-sandbox/tasks.tsv`, `tool-sandbox/egress-policy-live.yaml`, `tool-sandbox/lifecycle.log` | 在同一个 actor 内运行六条命令，每次运行后回退 |
| `failure-drill/drill-run.log` | 六种故障各自的症状、修复方式和恢复情况 |

### R-agent-executor：Substrate v1.0.0 上某一提交版本的 Agent Executor

所有步骤均运行在另一台 x86 服务器虚拟机（16 vCPU，31 GB）上，复用了 `N-demos` 之后的集群。Agent Executor 从 commit `a72b8ca46cb5` 源码构建。没有任务使用模型，每个任务只运行 `sleep infinity`。此处未做 worker 丢失测试，因为任务落在其他实验的池上。该测试随后在 `S-ax-model` 中补做。

| 目录 | 展示内容 |
|---|---|
| `00-source/refs-and-pins.txt` | 提交哈希、标签以及各模块文件所要求的 Substrate 版本 |
| `10-install/steps.tsv`, `10-install/51-apply-before-grant.log`, `10-install/62-ax-pool.yaml` | 每个安装步骤的退出码和秒数、Substrate 授权前的失败日志，以及我们创建的 WorkerPool |
| `20-inventory/` | 集群中的 CRD、Agent Executor 数据库的五张表、镜像以及空闲内存 |
| `30-concept-map/` | `ax` 展示的单个任务，以及它背后的 actor、模板、标签和缺失的出站策略 |
| `40-lifecycle/20-survive-before.txt`, `40-lifecycle/25-survive-after.txt`, `40-lifecycle/30-cycles.tsv`, `40-lifecycle/11-state-changes.tsv` | 一次挂起与恢复保留的内容、10 次计时循环，以及 actor 的每次状态变化 |
| `50-idle/10-idle-watch.tsv` | 600 s 无请求期间每 15 s 采样一次 actor 状态 |
| `60-gateway-model/`, `98-model/` | 已保存的 Gateway、因 `spec.gateway` 被拒绝的任务，以及引用了不存在 Secret 的 Model |
| `70-workspace/` | 包含一个内联文件和一个 Git 仓库的 workspace、被阻止的 clone，以及仍将其报为就绪的条件状态 |
| `80-networking/` | router Service 的端口、80 端口上的明文 HTTP，以及 `ax ssh` 使用的隧道 |
| `90-nodebug/`, `99-delete/` | 不带 `debug: true` 的 `ax ssh`、每次删除的秒数，以及 Substrate 上残留的内容 |
| `95-failure/04-SKIPPED.txt` | 未删除 worker pod 的原因 |

### S-ax-model：小型真实模型、配合它的 kagent，以及 Agent Executor 的五个待解项

所有步骤均在 `R-agent-executor` 之后运行在另一台 x86 服务器虚拟机（16 vCPU，31 GB）上。模型服务器是该虚拟机容器中的 Ollama 0.40.16，分配 12 CPU、每次处理一个请求，无 GPU。模型为 `qwen2.5:3b`（1.9 GB）和 `qwen2.5:1.5b`（986 MB）。它们是跑在 CPU 上的小模型，因此这些文件中的模型秒数不能代表 GPU 或托管模型的耗时。

| 目录 | 展示内容 |
|---|---|
| `10-model/10-bench.tsv`, `10-model/06-list.txt` | 每个模型在 5 次请求和 10 次工具调用中的每秒 token 数，以及模型体积 |
| `20-kagent/01-real-model.yaml` | 将 kagent 指向该模型服务器的 ModelConfig、AgentTemplate 和 Agent 对象 |
| `20-kagent/loop/per-turn.tsv`, `timings.tsv`, `summary.txt` | 50 轮 kagent 对话：每轮的客户端耗时、模型请求秒数，以及来自 `ate-api-server` 日志的恢复与挂起秒数。`per-turn.tsv` 由 `_scripts/s12-kagent-analyze.py` 结合 `timings.tsv`、模型服务器日志和 `ate-api.log` 生成 |
| `20-kagent/loop/stuck-turn-*`, `C-1p5b-first-3.err` | 未能结束的那一轮：actor 状态、模型服务器 token 计数、客户端报错和重启说明 |
| `30-ax-clone/` | 无规则、带 `https` 规则、带无端口 `tlsPassthrough` 规则以及最终生效规则下的 workspace clone |
| `40-ax-worker-loss/`, `41-ax-worker-loss-durable/` | 在上次挂起后 8.7 s 和 307 s 删除任务底下的 worker pod，以及 `ax resume task` 后任务看到的文件 |
| `50-ax-v031/` | 在 Substrate v1.0.0 上安装 v0.3.1 发布版，以及其控制器的两条报错 |
| `60-ax-model/` | 任务旁边的 `Model` 对象、任务环境变量，以及通过 actor 上一条 `http` 规则发起的 20 次模型调用 |
| `70-agent-image/` | 对接本地模型服务器的 Claude Code 示例镜像：构建过程、任务、actor 日志以及运行后的 workspace |

在 `per-turn.tsv` 中，恢复或挂起耗时为 0 表示保存的日志窗口里没有该轮记录。`C-1p5b-first-4` 这一行包含了它所等待的前置请求的模型秒数，因此其模型秒数大于墙钟秒数。`run.py` 在统计时排除了这两种情况。

### W-ax-kagent-2：给 kagent 轮次加限制，以及 Agent Executor 的另外四个待解项

所有步骤均在虚拟机重启后运行在另一台 x86 服务器虚拟机（16 vCPU，31 GB）上，使用 `S-ax-model` 的两个集群和同一台模型服务器。kagent 使用 `qwen2.5:1.5b`，Agent Executor 使用 `qwen2.5:3b`。同一台虚拟机上还运行着另一组实验的两个容器，因此秒数仅供参考。这些文件中模型写出的内容或所做的决定仅代表该小模型的行为。

| 目录 | 展示内容 |
|---|---|
| `10-kagent-bound/00-explain-*.txt`, `01-bounded.yaml` | 集群描述的三个 ModelConfig 字段，以及各带一个限制的两个 ModelConfig 对象 |
| `10-kagent-bound/events.log` | 每轮开始与结束各占一行：7 轮模型自行结束的 prompt、每种限制下各 10 轮工具调用，以及 10 轮无限制的首轮对话 |
| `11-long-prompt/results.tsv` | 直接发给模型服务器的三条 prompt，用来挑出一条能让模型持续输出的 prompt |
| `12-kagent-bound-long/events.log`, `timings.tsv`, `ollama-gin.log`, `*.after.log` | 在 `maxTokens: 128`、`timeout: 20` 和无限制三种条件下运行计数 prompt：每轮结果、模型服务器请求秒数，以及轮次结束后的 actor 状态与模型服务器 CPU |
| `20-ax-flight/w-fl1/`, `w-fl2/` | 在上次挂起后 12 s 和 329 s，当两条 `ax ssh` 命令保持打开时删除 worker pod：打开的命令打印的每一行、两端报错、actor 状态变化，以及 `ax resume task` 后的 workspace |
| `30-ax-mcp-skills/` | 带有 skills 路径、registry 和四个 MCP server 条目的 Workspace：`ax` 接受了什么、agent 收到的命令行、runner 的警告、skills 目录以及 MCP server 日志 |
| `31-ax-mcp-call/w-mcp2/`, `w-mcp3/` | 两个在 prompt 中指明 MCP 工具的任务，以及 MCP server 日志里的工具调用记录 |
| `40-ax-example/` | 仓库自带的 Claude Code 示例及其原配 prompt 和仓库：三处修改值、4Gi 时的恢复失败、被拒绝的第二次 apply、1536Mi 下的成功运行、报告以及检出目录状态 |
| `40-ax-example-attempt1/` | 删除并重建后出现一次失败的恢复，附带 worker 列表 |
| `50-ax-clone-2/`, `51-ax-agent-image-2/` | 恢复时执行 clone 以及短 agent prompt 的第二次运行 |

在 `20-ax-flight/` 中，`20-inflight-sleep.end` 里的退出码在一旁有报错文本的情况下仍为 0。我们不信任它，所以 `run.py` 不读取它。在 `40-ax-example/26b-egress-hosts.log` 中，有一行在一个主机名中间折行了。

### T-drain-store：节点腾空、节点满载与集群外存储桶

所有运行均在另一台 x86 服务器虚拟机（16 vCPU，23 GB）的双工作节点集群上完成，使用 Envoy 数据面和 gVisor。每个用例运行一次。测试 actor 持有一个计数器和 50 MB 内存。`t` 列表示距离 drain 命令、停机命令或存储桶下线时刻的秒数。

| 文件 | 展示内容 |
|---|---|
| `00-run.log`, `09-start.txt`, `04-pdb-and-grace.txt`, `05-atelet-args.txt` | 运行顺序、初始状态、中断预算（PDB）、池 pod 的宽限期以及 atelet 参数 |
| `10-a-running.tsv`, `40-d-mid-request.tsv` | 运行中 actor 所在节点的 drain：每秒一个请求，以及一个持续 120 s 的进行中请求 |
| `20-b-suspended-sync-quiet.tsv`, `25-b2-suspended-sync-requests-during-drain.tsv` | 使用 `--mode sync` 挂起的 actor 所在节点的 drain：无请求和有请求两种情形 |
| `30-c-suspended-async-pending.tsv` | 最新快照在节点上处于 PENDING 状态的 actor 所在节点的 drain |
| `drain-*.log`, `return-*.tsv`, `workers-*.txt` | 每次 drain 的输出、每次 uncordon 后节点的恢复情况及 15 个新 actor 的调度落点，以及 worker 列表 |
| `52-f1b-survivor-full-then-free-a-worker.tsv`, `62-f2b-survivor-full-then-scale-pool.tsv` | 另一节点满载时的节点停机，分别通过释放一个 worker 和扩容池来解除阻塞 |
| `70-f3-survivor-full-no-revert-request-only.tsv`, `78-control-plane-events.log` | 两个节点均在线且四个 worker 全满时的情形，以及 `DetachFromFullNode` 步骤的日志行 |
| `80-store-run.log`, `81-patches.log`, `82-atelet-args-patched.txt`, `86-store-container.log` | 集群外存储桶与缩短后的 atelet 计时器 |
| `83-netem-rtt.txt` | 每档附加延迟下从节点到存储桶的连接时间 |
| `90-store-cycles.tsv` | 同步挂起并从存储桶恢复的每一轮循环 |
| `95-store-unreachable.tsv`, `96-store-unreachable-logs.log`, `97-store-unreachable-recovery.tsv` | 存储桶不可达（连接被拒绝与丢包）以及恢复过程 |
| `98-atelet-args-restored.txt`, `99-state-left.txt` | 运行结束后的集群状态 |
| `_scripts/` | 生成这些录制的脚本 |

这些文件中有三部分无效，`summary/object-store-x86.json` 未使用它们。在 `95-store-unreachable.tsv` 中，16:50:45 UTC 之后状态码为 `000` 的请求行源于客户端错误。该文件中的 `blackhole-request-new-actor` 行为 200 且已被使用。在 `97-store-unreachable-recovery.tsv` 中，从 `refused-prepared` 到末尾的行无效，因为存储桶只离线了不到 1 s。最初的尝试 `50-f1` 和 `60-f2` 把请求发到了 0 号端口，未保留在本目录中。

集群外存储桶运行在同一台虚拟机上。`tc netem` 的延迟只设在单向上，因此所列数值就是附加的往返延迟。

### X-remote-store-pg：另一台机器上的存储桶与 Postgres

所有运行均使用另一台 x86 服务器虚拟机（16 vCPU，23 GB），配 Envoy 数据面和 gVisor。存储桶循环和存储桶中断在双工作节点集群上运行。数据库测试使用新建的单节点 kind 集群。存储桶和 Postgres 运行在 31 GB 虚拟机的容器中。两台虚拟机通过虚拟化管理程序的用户态网络互通，`13-path.txt` 记录了该路径的连接时间与复制时间。

| 文件 | 展示内容 |
|---|---|
| `00-health.txt`, `01-health-after-wait.txt`, `00-run.log` | 虚拟机重启后的集群状态，以及运行顺序 |
| `10-store-run.log`, `11-patches.log`, `12-atelet-args-*.txt`, `_scripts/x1-store.sh` | 端点和计时器改动，以及为对象存储插件提供 CA 的补丁 |
| `13-path.txt` | 每种路径和限速下从节点发起的五次连接和一次 300 MiB 复制 |
| `19-tls-store-check.txt` | 有无 CA 时通过 TLS 访问存储桶的结果 |
| `22-store-cycles.tsv` | 每轮循环：同步挂起耗时、首次响应、请求次数，以及到达首个 200 的秒数 |
| `30-outage-stopped.tsv`, `30-outage-dropped.tsv`, `31-outage-*-logs.log` | 持有 200 MiB 内存的 actor 遇到存储桶下线（停止容器与丢包） |
| `40-pg-install/` | 对接另一台虚拟机上 Postgres 的安装过程 |
| `50-pg-tests/05-pg-round-trip.txt`, `10-lifecycle-delay*.txt`, `11-cycles-delay*.tsv`, `12-running-requests-delay*.tsv` | 无延迟和 20 ms 延迟下的查询往返时间与生命周期耗时 |
| `50-pg-tests/30-timeline*.tsv`, `33-probe*.tsv`, `34-api-server-log*.excerpt.txt`, `47-worker-cache-lines.txt` | 两次数据库中断、每秒一次请求，以及 worker 缓存的重试记录 |
| `50-pg-tests/37-follow-up.txt`, `38-x-run-diagnosis.txt`, `39-x-run-diagnosis-2.txt`, `41-x-run-recovery.txt`, `42-x-run-router-restart.txt` | 第一次中断后一直停在 504 的运行中 actor，以及终结该问题的 router 重启 |
| `99-state-left.txt` | 运行结束后的集群状态 |

以下部分无效，摘要未使用它们。`20-store-cycles.tsv` 是第一次尝试，其中一次 504 引发了回退，现由 `22-store-cycles.tsv` 替代。在 `13-path.txt` 中，两档限速下的下载时间未经限速整形，且 20 Mbit/s 下有一组探测显示状态码 `000`。在 `30-outage-*.tsv` 中，`async-state-after-wait` 行只是一次采样而非等待。在 `50-pg-tests/33-probe.tsv` 中，唯一一行 404 源于 actor 列表耗尽。在 `50-pg-tests/05-pg-round-trip.txt` 中，第一个标题下以 `qdisc` 开头的行显示的是另一个地址的规则。

虚拟机之间附加 100 ms 延迟的那些行仅对该路径有效。存储桶访问密钥已替换为 `<store-key>`，连接串中已替换为 `<user>` 和 `<password>`。

### Z-bursts：单节点高达 300 次并发恢复的突发测试及速率瓶颈

所有运行均使用 x86 服务器虚拟机（24 vCPU，47 GB，嵌套 KVM），在新建的单节点、700 pod 上限的 kind 集群上完成，使用发布镜像、Envoy 数据面、gVisor 和内置 Postgres。每个 worker 的上限为 1 CPU 和 512Mi。actor 为 Python 计数器，限额 500 毫核、128 MiB，采用 memory 保真度。

| 文件 | 展示内容 |
|---|---|
| `00-setup/02-kind-script-change.diff`, `21-node.json`, `pool.yaml`, `template.yaml` | 为支持 700 pod 对 kind 脚本做的改动，以及节点、池和模板配置 |
| `00-setup/20-growth.tsv` | 池以 50 为步长从 50 扩至 300 个 worker，记录每一步的就绪时间和 Kubernetes API 响应时间 |
| `10-run/10-first-activation.tsv`, `21-sequential.tsv` | 300 个新 actor 的首次启动（每批 150 个），以及 20 次单次恢复 |
| `10-run/20-concurrency.tsv`, `10-run/bursts/` | 每次突发以及突发中的每个请求：actor、状态码和秒数 |
| `10-run/cpu/`, `sampler.py` | 每次突发中每秒记录的节点及各具名进程的 CPU 占用 |
| `10-run/50-atelet-restore-timing.excerpt.log`, `51-restore-concurrency.txt` | `atelet` 的恢复日志，以及每次突发期间同时执行的恢复数量 |
| `10-run/40-errors/`, `41-non-200-rows.tsv`, `42-postgres-max-connections.txt`, `43-ateapi-pool-settings.json` | 四个 `ate-api-server` 副本下的突发测试：日志、actor 列表、Postgres 连接上限以及服务器参数 |
| `10-run/00-run.log`, `30-scale.log` | 运行顺序、副本数变更以及我们手动执行的步骤 |

该目录的 README 说明了哪些部分无效。API server 日志中的证书链已替换为占位标记。

### Y-reruns-rollback-scale：依赖中断和升级的复测、回滚，以及 v0.6.0

所有运行均在 x86 服务器虚拟机（24 vCPU，47 GB，嵌套 KVM）上新建的单节点 kind 集群上完成。中断与升级测试使用发布镜像、Envoy 数据面、gVisor 和内置 Postgres。v0.6.0 运行使用该标签处的源码构建。每次中断、升级和回滚各运行一次。

| 文件 | 展示内容 |
|---|---|
| `10-outages/00-install/`, `01-setup/` | 安装、60 个 worker 的池、模板，以及带客户端限额的探测循环 |
| `10-outages/1*-pg-run*/`, `20-api-run1/`, `30-k8s-run1/` | 在同一集群上依次执行三次 Postgres 中断、一次 `ate-api-server` 中断和一次 Kubernetes API server 中断 |
| `10-outages/*/00-timeline.tsv`, `10-probe.tsv` | 每次中断的时间点，以及三条探测流的每个请求 |
| `10-outages/*/11-running-after.txt`, `12-stuck.txt` | 每次运行后向六个运行中 actor 各发三次请求，以及无响应的 actor 列表 |
| `10-outages/*/14-ateapi-worker-cache.log`, `17-states-after.txt` | worker 缓存的重试日志，以及每次运行后各状态的 actor 数量 |
| `20-upgrade/00-install-rc3/`, `10-before/` | 安装 v1.0.0-rc.3 以及升级前创建的 actor |
| `20-upgrade/20-upgrade/`, `20-upgrade/40-rollback/` | 升级与回滚，各自包含时间线、三条探测流、池滚动更新观察，以及事后向每个 actor 发出的一次请求 |
| `40-v060/00-install/`, `10-before/` | 按 README 安装 v0.6.0，以及在其上创建的四个 actor |
| `40-v060/20-direct-upgrade/` | 在 v0.6.0 集群上运行 v1.0.0 安装程序，以及旧系统和新 CLI 之后的表现 |
| `40-v060/30-reinstall/` | 删除、三次部署、卡住的 CRD、镜像缓存报错，以及最终的空系统 |
| `40-v060/40-ax031/` | 在全新 v0.6.0 上安装 Agent Executor v0.3.1 发布版 |
| `30-scale/` | 一组未产出数据的突发运行配置 |

以下部分无效，摘要未使用它们。在 `10-outages/30-k8s-run1/10-probe.tsv` 中，`suspended` 流失败是因为前面运行留下的运行中 actor 填满了池。`10-outages/*/19-summary.txt` 统计的是整次运行窗口。`10-outages/*/18-states-after-cleanup.txt` 重复了 `17-states-after.txt`，因为清理步骤未执行。在 `30-scale/` 中，该集群的 Kubernetes API server 停止响应，没有任何突发数据行。

### U-pg-upgrade-scale：集群外 Postgres、一次升级与单节点突发测试

所有运行均使用 x86 服务器虚拟机（24 vCPU，47 GB，嵌套 KVM），在新建的单节点 kind 集群上以发布镜像、Envoy 数据面和 gVisor 完成。之前实验的集群在同一台虚拟机上处于空闲状态。每次安装、中断和升级步骤各运行一次。

| 文件 | 展示内容 |
|---|---|
| `10-extpg-install/steps.tsv`, `10-extpg-install/30-deploy-*.log` | 对接集群外 Postgres 的三次安装尝试 |
| `10-extpg-install/20-pg-setup-attempt2-no-transaction.log`, `10-extpg-install/20-pg-setup.log` | 不带单事务与带单事务的数据库初始化脚本日志 |
| `10-extpg-install/29-deploy-diff.txt`, `41-ate-system-objects.txt`, `43-pg-connections-and-tables.txt`, `45-install-record.yaml` | 差异配置项、安装创建的对象、TLS 连接以及安装记录 |
| `20-extpg-tests/10-lifecycle.txt`, `20-extpg-tests/11-cycles.tsv` | 创建、请求、两种挂起模式，以及十轮挂起与恢复循环 |
| `20-extpg-tests/30-timeline.tsv`, `33-probe.tsv`, `34-api-server-log.excerpt.txt` | 数据库停止 60.6 s、每秒一个请求，以及 worker 缓存的日志行 |
| `30-upgrade-v0.6.0/` | 尝试用发布镜像安装 v0.6.0 时遇到 404，以及镜像仓库中实际存在的发布标签 |
| `30-upgrade-v1.0.0-rc.3/00-install-v1.0.0-rc.3/`, `10-before/` | 安装候选发布版，以及升级前创建的各类 actor 各一个 |
| `30-upgrade-v1.0.0-rc.3/20-upgrade/00-timeline-steps.tsv` | 每个升级步骤的开始时间、结束时间和耗时秒数 |
| `30-upgrade-v1.0.0-rc.3/20-upgrade/02-cycle-stream.tsv`, `03-api-stream.tsv`, `05-running-stream.tsv` | 升级期间的三条探测流 |
| `30-upgrade-v1.0.0-rc.3/30-after/10-actors-after.txt` | 升级后向每个 actor 发出的一次请求 |
| `30-upgrade-v1.0.0-rc.3/40-worker-roll-on-v1.0.0/` | 第二次滚动更新 worker 池，包含一个收到 SIGTERM 即退出的 actor 和一个处理该信号的 actor |
| `40-scale/00-setup/` | pod 上限 250 的单节点与 200 个 worker 的池 |
| `40-scale/10-run/20-concurrency.tsv`, `40-scale/10-run/bursts/c*-r*.tsv` | 1 到 150 次并发恢复的突发测试（每档三次），以及每次突发中的每个请求 |
| `40-scale/10-run/10-waves.tsv`, `40-scale/10-run/30-rows.tsv`, `31-resume-with-rows.tsv` | 三波各 150 个新 actor，以及数据库中存在 1,750 到 10,750 条 actor 记录时的恢复测试 |
| `40-scale/05-first-attempt-client-error/` | 因客户端配置出错而失败的第一次尝试，遗留了 300 个从未运行过的 actor |

这些文件中的连接串已替换为 `<user>` 和 `<password>`。实验数据库的密码和 CA 私钥从未被复制。`10-run/33-pg-tables-at-stop.txt` 只包含我们自己写出的一条 SQL 报错。

### P-node-loss：工作节点停止并保持下线

所有用例均运行在另一台 x86 服务器虚拟机（16 vCPU，23 GB）的双工作节点集群上，使用 Envoy 数据面和默认 atelet 计时器。每个用例运行一次。`ballast` 池在每个工作节点上各有两个 worker pod。`t` 列表示距离对节点 `multi-worker2` 执行 `docker stop` 命令的秒数。测试 actor 持有一个计数器和 50 MB 内存，因此响应里的 `count` 可以看出它来自哪份快照。

| 文件 | 展示内容 |
|---|---|
| `00-run.log`, `01-atelet-args.txt`, `02-start.txt` | 运行顺序、atelet 参数，以及每次开始时的节点、pod 和 worker 状态 |
| `10-a-quiet-revert.tsv`, `11-a-actor.yaml` | 无请求的同步挂起 actor，在 worker 变为不可用后执行一次回退 |
| `74-second-revert.tsv`, `75-second-revert-actor.yaml` | 对同一个 actor 执行五次回退：节点下线时四次，atelet 回来后一次 |
| `20-b60-requests-revert-loop.tsv`, `30-bevict-requests-revert-after-eviction.tsv` | 持续收到请求的已挂起 actor：分别从 60 s 开始回退以及在驱逐后回退 |
| `40-balt-suspend-resume-delete.tsv` | 对绑定在已停机节点上的 actor 执行 `suspend`、`resume` 和 `delete` |
| `50-c-pending-snapshot.tsv`, `55-c-pending-snapshot-with-requests.tsv` | 持有 PENDING 快照的异步挂起 actor：安静回退与带请求两种情形 |
| `88-pending-snapshot-node-returns.tsv`, `89-v-actor.yaml`, `89-w-actor.yaml` | 节点回来后的两个异步挂起 actor：一个直接发请求不回退，另一个先回退 |
| `60-d-running.tsv`, `61-d-actor.yaml` | 一个运行中的 actor，在中断期间执行回退、挂起和删除 |
| `80-tag-rescue.tsv`, `81-tags.txt`, `82-rescued-actor.yaml` | 停机前创建的标签、对卡住 actor 打标签的尝试，以及从该标签创建新 actor |
| `85-tag-rescue-running-and-pending.tsv`, `86-tags.txt` | 用两个标签抢救运行中的 actor，其中一个是快照处于 PENDING 时打的 |
| `70-e-no-spare-then-scale.tsv`, `72-e2-survivor-full-then-scale.tsv` | 两次试图填满另一节点的测试。两次都留下了余量，因此回退成功 |
| `72-e2.FAILED-no-golden-tag.tsv`, `74-second-revert.FAILED-no-golden-tag.tsv`, `96-golden-tag-deleted.txt`, `97-tmpl-nb-*.yaml` | 因清理脚本删掉黄金标签而失败的两个用例、佐证记录及新模板 |
| `return-*.tsv` | 节点每次重启后的记录：何时变为 Ready、池 pod、活跃 worker，以及新 actor 落到了哪里 |
| `workers-*.txt` | 每个用例在标记时刻的 worker 列表 |
| `91-k8s-node-events.txt`, `92-control-plane-events.log`, `90-final.txt`, `95-final.txt` | Kubernetes 节点事件、控制面日志行和结束状态 |
| `_scripts/` | 生成这些录制的脚本 |

在 `return-a.tsv` 中，`pool-pods-running-on-node` 和 `workers-active-on-node` 计数器在第一次采样之后读数为 0，而新 actor 实际落到了该节点上。请以该文件的调度放置列为准，不要使用计数器。在 `return-pend.tsv` 和 `return-rev.tsv` 中，跟踪在节点恢复之后才开始，因此中断记录在对应的用例文件中。

### Q-network：两种数据面上的八项网络与限额检查

所有检查均在另一台 x86 服务器虚拟机（16 vCPU，23 GB）的单节点 kind 集群上运行。集群起始使用 agentgateway v1.7.0，随后原地切换至 Envoy 并切回，共来回两次。`P-node-loss` 的节点停机用例同时运行在同一台虚拟机上，因此几毫秒的差异可视为噪声。

| 目录 | 展示内容 |
|---|---|
| `00-dataplane-switch-to-envoy/`, `00-dataplane-switch-to-agentgateway/` | 两个方向的第二次切换：安装程序日志、耗时秒数、pod，以及我们对 `atenet-egress` 所做手动修改的残留情况 |
| `g-dependency-loss-agw/` | agentgateway 上对应 `E-dependency-loss` 的三次中断，沿用相同文件名 |
| `h-keepalive/<dataplane>/results.txt` | 单条连接上连续发送 20 个请求，约 13 s 后移除规则，分别测试 HTTP/1.1 和 HTTP/2 |
| `i-model-gateway/gw-tls.yaml`, `gw-plain.yaml`, `workloads.yaml`, `mock.py`, `Pgw.yaml` | 带有两个模拟后端的模型网关，以及 actor 的出站策略 |
| `i-model-gateway/20-results-*.txt`, `23-mock-*-received-*.log`, `24-marker-counts-*.txt` | 每个请求以及各后端收到的内容。文件名含 `private-ca-trusted` 的记录生成于信任补丁之后 |
| `i-model-gateway/31-latency-*.tsv`, `51-connection-cost-*.tsv` | 每次请求新建连接以及复用单条连接时各路径的延迟 |
| `i-model-gateway/40-egress-agentgateway-config.yaml`, `41-egress-503-line.log`, `44-envoy-egress-503.excerpt.log` | 网关读取上游根证书的位置，以及两种数据面上 503 的日志行 |
| `i-model-gateway/43-trust-patch.json`, `43-trust-patch.log`, `45-trust-patch-envoy.log` | 向出站网关添加私有 CA 的补丁 |
| `j-log-level/10-volume.tsv`, `log-*-marker-lines.txt`, `set-*.log` | 在 `debug`、`info` 和 `warn` 级别下，100 次请求产生的 agentgateway 出站日志行数与字节数 |
| `k-suspend-cutoff/<dataplane>/10-events.tsv`, `12-drip-server-after-suspend.log` | 在 actor 持有打开响应时执行挂起，以及上游感知连接断开的时机 |
| `l-credential-rotation/<dataplane>/20-rotations.tsv`, `10-probe.tsv` | 三次修改 Kubernetes Secret，以及上游在每次请求中看到的凭证值 |
| `m-router-ports/<dataplane>/` | router Service、容器端口、渲染后的 listener，以及从两个 pod 探测每个端口的结果 |
| `n-cpu-limit/40-work.tsv`, `42-cgroup-after.txt`, `22-cgroup-*.txt`, `41-info-*.json` | 四档 CPU 上限下完成固定工作量的耗时、节点上每个 actor 的 cgroup，以及沙箱内程序看到的值 |
| `n-cpu-limit/10-burn.tsv` | 第一次测试，结果无效。它依据沙箱内部读到的 CPU 时间来停止每次运行 |
| `_scripts/` | 生成这些录制的脚本 |

在 `m-router-ports/envoy/10-port-probes.tsv` 和 `11-port-probes-supplement.txt` 中，状态为 `000` 的行里 `|` 后面的文本是之前请求遗留下来的。对于这些行，只读取状态码、退出码和错误信息。

本目录中的凭证值都是我们编造的测试值：`placeholder-from-actor`、`provider-key-for-backend-a`、`provider-key-for-backend-b`、`lab-gw-client-credential-...`、`lab-header-marker-123`、`lab-auth-marker-456` 和 `rot-value-...`。

### V-validation：对初稿未能证明的十二项陈述的验证

全部十二项验证均运行在 x86 服务器虚拟机上，使用实验 A 到 D 的集群，配有一个包含两个 worker、共可容纳 16 个单核 actor 的池 `vpool`。

| 目录 | 展示内容 |
|---|---|
| `00-setup/` | ballast v3 actor（`ballast3-main.go`）及对应的池 |
| `01-compressible/10-compressible.tsv` | 200 和 500 MiB 的全零字节、半零半随机字节和全随机字节对应的快照体积、恢复耗时及两种挂起模式 |
| `02-python-runtime/10-python.tsv`, `img/app.py`, `tmpl-pyagent.yaml` | 持有含一百万条记录字典的 Python 服务器：黄金快照构建、首次调用、恢复、挂起和快照体积 |
| `03-parallel-resume/20-parallel.tsv`, `24-summary.tsv` | 同时发起 1、2、4、8 和 16 次恢复，每档五轮 |
| `03-parallel-resume/10-parallel-first-run-n16-n32.tsv`, `11-workers-before-32.txt` | 仅剩 14 个空闲位时的早期运行：同时 16 次、同时 32 次，以及等待期间挂起 16 个 actor 时的同时 32 次 |
| `04-fidelity/10-fidelity.tsv`, `tmpl-fid-*.yaml` | 每种保真度各一个 actor，带有内存、根文件系统和卷上的计数器以及一个子进程 |
| `05-golden-race/10-race.tsv` | 在模板的黄金快照尚未就绪前创建 actor |
| `06-template-move/10-move.tsv` | 对运行中和已挂起的 actor 执行 `update actor --template` |
| `07-cross-namespace-pool/` | 无命名空间 atespace 中的模板使用另一命名空间的池，以及匹配不到任何池的 selector |
| `08-access-control/10-access.tsv`, `policy-viewer.yaml`, `15-policy-lab-v-editor.yaml` | 无角色、viewer 角色和 editor 角色的 ServiceAccount，以及非 token 文本和 audience 错误的 token |
| `09-actor-jwt/24-jwt-decoded.txt`, `20-jwt-second-try.tsv`, `12-policy-live.yaml` | 单个 actor JWT 的 header 和 claims（不含签名），以及用同一个 token 发起多次请求 |
| `09-actor-jwt/10-jwt.tsv`, `14-jwt-decoded.txt` | 第一次尝试，当时主机名未能解析 |
| `10-preview-feature/10-preview.tsv`, `tmpl-gep.yaml` | `GoldenEgressPolicy` 服务端标志与客户端标志的四种组合 |
| `10-preview-feature/13-ateapi-lines.log` | 该测试的 `ate-api-server` 日志，包含 selector 未匹配到任何池的模板协调报错 |
| `11-process-exit-long-watch/10-watch.tsv`, `11-workers-end.txt` | 两个进程已退出的 actor，连续 20 分钟每 15 s 采样状态，随后执行挂起和回退 |
| `12-suspend-during-request/10-inflight.tsv` | 在持续 10 s 的请求进行到第 2 s 时，以两种模式分别执行挂起 |
| `_scripts/` | 生成这些录制的脚本 |

JWT 文件只保存解码后的 claims。本目录中没有任何文件保存已签名的 token。

### _scripts

生成这些录制的 shell 脚本。除运行在 Mac 上的 `m2-install.sh` 和 `m3-actors.sh` 外，其余都在虚拟机内部运行。

## 摘要文件

除两张图外，`lab/summary/*.json` 是所有图表的数据输入。图 1.2b 直接读取 `B-lifecycle/10-trace.tsv`，图 6.6 直接读取 `G-dataplane/` 中的容器统计信息。`run.py` 不重建也不校验这两张图的数据。每个摘要文件都包含 `machine` 和 `sources`。每项统计均为以秒为单位的对象 `{median, min, max, n}`。

| 文件 | 字段 |
|---|---|
| `resume-x86.json` | `node_local`、`object_store`、`object_store_default_timers`、`new_actor_first_call`、`warm_call`、`create_actor`、`detach_wait`。每项均含 `points`：`[{x, seconds, runs, failed}]`，其中 `x` 为持有的 MiB 数，`runs` 列出每次运行的秒数 |
| `resume-mac.json` | `node_local`、`new_actor_first_call`、`suspend_async`、`warm_call`，采用相同的 `points` 结构 |
| `suspend-x86.json` | `async`、`sync`，采用相同的 `points` 结构 |
| `footprint-x86.json` | `local_snapshot_per_actor`：`[{x, kib, mib}]`。`with_25_suspended_actors` 与 `after_delete`：`node_snapshots_mib`、`node_snapshot_cache_mib`、`object_store_mib` |
| `timers-x86.json` | `actors`：`[{actor, mib, suspended_at, uploaded_at, detached_at, seconds_to_upload, seconds_to_detach}]`。`node_local_snapshots`：`[{t, mib}]` |
| `failures-x86.json` | `idle_watch`：`{seconds, samples_after_last_request, states}`，仅统计观察起点与终点之间的采样。`lifecycle_ops`、`local_snapshot_loss`、`node_restart`、`death_inside_sandbox`：`[{t, case, event, fields}]` |
| `parking-x86.json` | `load_run`：`{requests, ok, shed_503, ok_average_seconds, ok_slowest_seconds, actors, workers, seconds}`。`parking_trace`。`full_pool_503`：`{seconds, body}` |
| `dependency-loss-x86.json` | `outages.postgres`、`outages.ate-api-server`、`outages.kube-apiserver`。每项均含 `outage_seconds`、`dependency_ready_t`、`summary.<stream>` 和 `per_second.<stream>`：`[{t, code, seconds, ok}]`。流名称为 `running`、`suspended` 和 `proxy` |
| `dependency-loss-agw-x86.json` | 字段与 `dependency-loss-x86.json` 相同，对应 agentgateway 上的运行 |
| `node-loss-x86.json` | `detection`：`workers_unavailable_t`、`pods_evicted_t`、`actor_crashed_t_while_down`，均为 `{median, min, max, n, runs}`。`cases`：每个用例一条记录，包含 `probes`（`requests`、`ok`、`codes`、`actor_states`）、`commands`（`total`、`ok`、`errors`、`runs`）和 `served`。还包含 `tag_rescue`、`second_revert`、`node_return`（`before_eviction`、`after_eviction`、`runs`）和 `golden_tag_deleted` |
| `node-drain-x86.json` | `cases`：五次 drain 各一条记录，含 `drain_returned_seconds`、`requests_after_drain`、`failed_after_drain`、`actor_crashed_seen_t`、`revert`、`first_ok_seconds`、`calls_lost`、`probes`：`[{t, code, seconds}]` 以及 `return`。另含 `after_uncordon` |
| `full-node-x86.json` | `node_stopped_other_node_full`：两次运行，含 `revert`、`blocked_requests`、`resume_command_error`、`unblock`、`served_after_unblock`。另含 `both_nodes_up_all_workers_full` |
| `object-store-x86.json` | `cycles`：`[{store, added_round_trip_ms, mib, suspend_sync_seconds, resume_from_store_seconds}]`，每项含 `{median, min, max, n, runs}`。另含 `delay_check`、`store_unreachable.refused`、`store_unreachable.packets_dropped` 和 `not_recorded` |
| `external-postgres-x86.json` | `install`、`lifecycle`、`cycles`，以及包含 `summary.<stream>` 和 `per_second.<stream>`：`[{t, code, seconds}]` 的 `outage` |
| `remote-store-x86.json` | `path`：每种路径与限速各一条记录，含 `connect_ms` 和 `copy_300_mib_seconds`。`cycles`：`[{store, added_round_trip_ms, rate_mbit, mib, suspend_sync_seconds, first_answer_codes, first_answer_seconds, requests_until_200, seconds_to_first_200}]`。另含 `bucket_unreachable.stopped` 和 `bucket_unreachable.packets_dropped` |
| `remote-postgres-x86.json` | `install`、`round_trip`、`lifecycle.<delay>`、带 `summary.<stream>` 的 `outages.run_1` 与 `outages.run_2`、`stuck_actor_run_1`、`worker_cache_run_2` |
| `upgrade-x86.json` | `steps`：`[{step, begin_t, end_t, seconds, exit}]`。另含 `suspend_resume_stream`、`list_actors_stream`、`running_actor`、`actors_after_upgrade`、`worker_roll_on_v1_0_0`、`release_tags_in_registry` |
| `scale-x86.json` | `bursts`：每档突发规模各一条记录，含 `runs`：`[{requests, ok, wall_seconds, per_second, median_seconds, max_seconds, request_seconds}]`。另含 `single_resume_seconds`、`waves`、`rows`、`idle_worker_memory_mb` |
| `rotation-x86.json` | `dataplanes.agentgateway` 与 `dataplanes.envoy`。各自包含 `changes`：`[{change, seconds, requests_with_old_value}]`、`seconds`、`probe_requests`、`values_seen` 和 `seconds_between_first_seen` |
| `cpu-limit-x86.json` | `points`：`[{x, threads, wall_seconds, host_cpu_seconds, host_cores_used, cpu_seconds_reported_inside, throttled_periods, runs}]`，其中 `x` 为以毫核为单位的上限。另含 `seen_inside_the_actor`、`cgroup_cpu_max_of_actor`、`worker_pod_limits` 和 `superseded_first_test` |
| `network-x86.json` | `keepalive_after_rule_removal`、`suspend_cutoff`、`egress_log_level`、`model_gateway`、`router_ports`（各自针对每种数据面有一条记录），以及 `dataplane_switch`。`model_gateway` 的延迟单位为毫秒 |
| `kagent-turns-x86.json` | `client_seconds.<series>`、`server_turn_seconds.<series>`、`resume_seconds.turns_only`、`resume_seconds.all`、`suspend_seconds` |
| `kagent-model-x86.json` | `models.<name>`：`size`、`tokens_per_second`、`tool_call`。`series.<name>`：`n`、`completed`、`clean`，以及以 `{median, min, max, n}` 表示的 `wall_seconds`、`model_seconds`、`model_share`、`resume_seconds`、`suspend_seconds`。`runs.<name>`：每轮一条记录。另含 `turn_that_did_not_end` |
| `agent-executor-followups-x86.json` | `clone`、`worker_loss.snapshot_pending`、`worker_loss.snapshot_durable`、`model_call`、`agent_image`、`release_v0_3_1` |
| `kagent-bound-x86.json` | `modelconfig_fields`、`settings`、`prompts`、`direct_requests_to_the_model`。`series.<name>`：`bound`、`prompt`、`n`、`completed`、`exit_codes`、以 `{median, min, max, n}` 表示的 `wall_seconds`，以及每轮一条记录的 `runs`。另含 `timeout_failure`、`unbounded_turn` |
| `agent-executor-second-x86.json` | `worker_loss_in_flight.snapshot_pending` 与 `snapshot_durable`、`skills`、`mcp`、`example`、`clone_second_run`、`agent_image_second_run` |
| `install-steps.json` | `source_build`、`release_images`、`release_images_mac`、`kagent`。每项均含 `machine` 和 `steps`：`[{step, exit, seconds}]` |
| `microvm-x86.json` | `node_local`、`new_actor_first_call`、`suspend_async`、`suspend_sync`、`warm_call`、`create_actor`，沿用 `resume-x86.json` 的 `points` 结构。`local_snapshot_per_actor`：`[{x, kib, mib}]`。`resident_memory`：`microvm` 与 `gvisor_same_node`，各自为 `{process, kib, mib}` 列表 |
| `validation-memory-x86.json` | `actors`：六个模板各一条记录，含 `fill`（`zero`、`mixed`、`rand`）、以 MiB 计的 `x`、以 `{kib, mib}` 表示的 `node_snapshot` 和 `object_store_copy`，以及以 `{seconds, runs, failed}` 表示的 `resume_node`、`resume_after_sync`、`suspend_async`、`suspend_sync`、`new_actor_first_call`、`warm_call`。`python`：Python actor 的相同字段，另含 `template_to_golden_ready`、`peak_rss_mib`、`image_bytes` 以及首次与末次请求时的进程存活时间 |
| `validation-parallel-x86.json` | `points`：`[{x, requests, ok, refused_503, seconds, p90, runs}]`，其中 `x` 为同一时刻发起的恢复数。`first_run.levels`：早期运行的相同字段，另含 `refused_seconds`、`refused_runs` 和 `refused_body`。`workers_before` 与 `first_run.workers_before`：池中已预占和总计的毫核数 |
| `validation-fidelity-x86.json` | `levels`：每种保真度一条记录，含 `after_last_resume`（`memory_count`、`rootfs_count`、`volume_count`、`process_age_s`）、`process_age_after_resume_s`、`node_snapshot`、`object_store_copy`，以及 `validation-memory-x86.json` 中的计时字段 |

## 移除了哪些内容

`lab/REDACTIONS.txt` 列出了每个被排除、截为节选或修改的文件及原因。超过 200 KB 的文件以 `<name>.excerpt.log` 形式保留。节选中的每一行都是原文件的完整行。

## 在你的集群上重新录制

1. 在 Agent Substrate v1.0.0 源码目录中使用 `hack/create-kind-cluster.sh` 创建 kind 集群。
2. 按手册第 2.1 节所示使用 `ate-setup` 完成安装。
3. 运行 `lab/_scripts/` 中对应的实验脚本。脚本会把输出写入 `~/evidence/<folder>/`。
4. 将输出复制到 `lab/` 中对应的同名目录，然后运行 `python3 capture/run.py`。

你的耗时秒数会和我们不同。但状态、报错文本和事件顺序应当保持一致。
