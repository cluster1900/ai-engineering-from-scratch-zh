# Agent Substrate 101：事实简报

本手册各节均基于这份简报编写。它列出我们得出的结论、验证结论的实验运行，以及计划中的后续运行。录制数据位于 `capture/lab/`，`capture/README.md` 说明每个目录的内容。

## 版本钉

| 对象 | 版本 | 日期 |
|---|---|---|
| Agent Substrate | v1.0.0，提交 `b34fbee742906494b5eb4f1f36987176bf8770a4` | 发布于 2026-11-05 |
| kagent | v1.0.0，自带 v1.0.0 的 Substrate 发行版 | 发布于 2026-11-09 |
| agentgateway | v1.7.0 | |
| Kubernetes | 1.37.0，在 kind v0.33.0 上以 `kindest/node:v1.37.0` 运行 | |

上述事实均于 2026-11-12 核验。

## 测试环境

- 一台 x86 服务器上的三台 KVM 虚拟机，各自运行独立的 kind 集群。第一台为 24 vCPU / 47 GB，用于从源码构建上游 Substrate；第二台为 16 vCPU / 23 GB，用于通过发行镜像安装；第三台为 16 vCPU / 31 GB，用于运行 kagent。
- 一台运行 Docker Desktop 的 Apple silicon 笔记本，分配给 Docker 10 CPU 与 8 GB 内存。
- 除实验 L 中的 microVM 运行外，其余所有运行均使用 gVisor 沙箱类。对象存储为集群内运行的 rustfs。kagent 背后默认使用 mock 模型服务器，在后两次运行中接入了跑在 CPU 上的小型开源模型。

## 结论立场与验证运行

1. **Substrate 不会自动挂起空闲 actor。** 我们将一个运行中的 actor 静置 900 s 不发请求，每 15 s 采样一次状态，每次采样结果都是 `ACTOR_STATE_RUNNING`。调用方必须主动调用 `SuspendActor`。kagent 在每一轮对话结束后都会调用它：98 轮中有 98 轮以挂起收尾。运行：B-lifecycle、K-kagent。
2. **挂起默认是异步的，快照不会立刻持久化。** 异步挂起后，快照在节点上保持 `PENDING` 状态 5 分钟，节点副本保留 30 分钟。若在该窗口期内删除节点副本或重启节点，下一次请求会返回 500 且 actor 变为 `CRASHED`。调用 `RevertActor` 后，actor 会从上一个已持久化快照恢复，此后的调用状态全部丢失。运行：D-durability。
3. **Postgres 与 `ate-api-server` 位于每条请求路径上，Kubernetes API server 不在任何请求路径上。** 将 Postgres 或 `ate-api-server` 缩容到 0 后，发往运行中 actor 的请求在几秒内失败。而在 kube-apiserver 宕机 86 s 期间，发往运行中 actor 的每次请求以及每次冷恢复都正常返回。运行：E-dependency-loss。
4. **恢复耗时随 actor 持有内存增长。** 在 x86 虚拟机上，从节点恢复在 0 MiB 时为 0.22 s，200 MiB 时为 0.47 s，500 MiB 时为 1.07 s，1000 MiB 时为 2.16 s。从对象存储恢复耗时大约翻倍。运行：C-resume-vs-size、M-mac-arm64。
5. **agentgateway 是 Substrate 的一种 dataplane 选项，且会校验入口客户端证书。** 它在空闲时占 2 个容器、约 38 MB 内存，而 Envoy 占 5 个容器、约 91 MB。它把拦截 CA 私钥挂载进 dataplane 容器，其出口网关在 debug 级别会记录请求头。运行：G-dataplane。
6. **egress policy 用于放行主机与端口、拦截 TLS 并替换凭据请求头。** 它不负责选择模型或工具。删除一条规则后，新请求在几秒内被拦截，而已建立的连接在 20 s 后仍可继续工作。运行：F-egress、K-kagent。
7. **进程退出不等于 actor 崩溃。** 当沙箱内进程退出时，actor 仍保持 `RUNNING`，每条请求都返回 503，直到尝试执行挂起才改变状态。内存超限被杀（OOM kill）约在 4 s 内被检测到。运行：J-container-death。
8. **优先使用发行镜像安装。** 从发行镜像安装整套系统耗时 162 s，而从源码安装耗时 266 s。源码路径还需要 Docker buildx 插件并编译 Rust 模块，而快速入门文档未提及这两点。运行：A-quickstart、G-dataplane、M-mac-arm64。

## 各节可引用的实测数字

| 事实 | 数值 | 来源运行 |
|---|---|---|
| 发往新小规格 actor 的首条请求 | 0.36 s | B-lifecycle |
| 通过 `kubectl ate proxy` 的热请求 | 0.06 到 0.09 s | B-lifecycle |
| 小规格 actor 异步挂起 | 0.40 s | B-lifecycle |
| 1000 MiB 同步挂起 | 中位数 6.4 s | C-resume-vs-size |
| 删除 worker pod 到变为 `CRASHED` | 0.6 s | B-lifecycle |
| 池满后返回 503 的等待时间 | 5.06 s | I-capacity |
| 请求停泊压测运行 | 92 条请求成功服务 90 条 | I-capacity |
| 25 个挂起 actor 的节点快照占用 | 8.8 GB | C-resume-vs-size |
| 25 个挂起 actor 的对象存储占用 | 10.8 GB | C-resume-vs-size |
| kagent 单轮对话的恢复阶段 | 中位数 0.38 s，n=98 | K-kagent |
| kagent 单轮对话的挂起阶段 | 中位数 0.14 s，n=99 | K-kagent |
| Mac 上小规格 actor 恢复 | 0.09 s | M-mac-arm64 |

每个数值都对应特定机器与特定日期。完整统计数据保存在 `capture/lab/summary/` 中。

## 实测推翻的初读判断

- 我们最初读代码时以为 agentgateway dataplane 允许无证书的入口客户端访问。实际装好集群后它拒绝了无证书请求，因为安装器总会加上静态 mTLS 组件。
- 我们最初以为 kagent 安装后会创建三个默认 Harness 对象。在 v1.0.0 中它一个也没有创建。
- 我们原本以为挂起与恢复在 arm64 上会失败。实际在 Apple silicon 上，我们的测试 actor 在 66 次请求中成功了 66 次。

## 下一版计划

以下运行计划在下一版补充。在此之前，本版不对这些场景给出实测结论。

- GKE 上的 Substrate。当前该节基于文档与源码编写。
- kagent 接入托管模型或 GPU 模型，以及它的 codex、claude 和自带（bring-your-own）harness。
- 云上对象存储桶或带 100 ms 真实延迟的链路。本版仅测试了集群内、同虚拟机外部以及同服务器另一台虚拟机上的对象存储。
- 保留现有 actor 的 v0.6.0 升级、跨 schema 变更的回滚、多节点规模扩展、单次超过 300 并发恢复的突发压测，以及 Kubernetes API 中断期间伴随恢复的第二次实验。
- gVisor 恢复内部是什么把单节点吞吐限制在每秒约 37 次恢复，以及为何突发压测中约每 700 条请求有 1 条未收到应答。
- 内存超过 1000 MiB 的 actor，以及带 init 系统或大型根文件系统的镜像。
- 为何节点重启后 worker 约有一分钟报告没有可用容量。
