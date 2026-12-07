# 如何阅读本手册

> 用发布镜像在 kind 集群上安装 Agent Substrate，发一个请求唤醒 actor，再结合我们为每个部分测得的数据逐一掌握它。

本手册面向在 Kubernetes 上运行 agent、需要判断 Agent Substrate 是否合适的工程师。它从一个能响应请求的集群讲起，最后落到一张帮你从报错文本直达根因的排查表。

下面这些命令会创建一个 kind 集群，用发布镜像安装 Agent Substrate v1.0.0，并创建一个 actor：

```bash
git clone --branch v1.0.0 https://github.com/agent-substrate/substrate.git
cd substrate
hack/create-kind-cluster.sh
export ATE_INSTALL_KIND=true
go run ./cmd/ate-setup deploy ate-system \
  --credential-provider='{"name":"k8s.io"}' \
  --ingress-allowed-spiffe-ids=spiffe://cluster.local/ns/ate-system/sa/atenet-client \
  --image-repo ghcr.io/agent-substrate/substrate --image-tag v1.0.0
go run ./cmd/ate-setup deploy demo counter
go install ./cmd/kubectl-ate
export PATH="$(go env GOPATH)/bin:$PATH"
kubectl ate create actor my-counter-1 -a ate-demo-counter --template counter
kubectl ate proxy actor my-counter-1 -a ate-demo-counter
```

最后一条命令会留在前台并监听 8000 端口。在第二个终端里，向这个 actor 发送请求：

```bash
curl -X POST http://localhost:8000/
```

actor 会返回一个计数值，之后每次新请求都会加一。[第 2.1 节](#s-install-with-ate-setup)会逐步走完整个安装流程，给出预期输出以及我们遇到的每个错误的修复办法。[第 2.3 节](#s-your-first-actor-and-the-proxy)会讲解这个 actor 和代理。

你需要准备 Go 1.27、Docker、`git` 和 `kubectl`。发布版本没有提供 `ate-setup` 二进制文件，所以安装程序要从检出的源码目录里用 `go run` 运行。发布版本提供了 `kubectl-ate` 二进制文件，[第 2.2 节](#s-kubectl-ate)介绍了不依赖 Go 的安装方式。

**我们实测**在另一台 x86 服务器虚拟机（16 vCPU，23 GB）上跑过一次这套安装。创建 kind 集群耗时 55 s，`deploy ate-system` 耗时 162 s，`deploy demo counter` 耗时 94 s。整条路径大约用了五分钟。

**我们实测**在运行 Docker Desktop 的 Apple silicon 笔记本电脑（分配 10 CPU 和 8 GB 内存给 Docker）上也跑过一次相同的安装。创建 kind 集群耗时 119 s，`deploy ate-system` 耗时 702 s。在那里使用 gVisor 沙箱类型可以正常挂起和恢复。笔记本和服务器虚拟机是不同的机器，不要拿它们的秒数直接对比。

初次安装时不要从源码构建。如果不传 `--image-repo` 和 `--image-tag`，安装程序会从头构建每一个镜像，这需要 Docker buildx 插件以及一次 Rust 编译。在 x86 服务器虚拟机（24 vCPU，47 GB，嵌套 KVM）上，它先失败了一次，之后耗时 266 s。这台虚拟机与上面那台不同，因此秒数差异仅供参考。

## 读完本手册后你能做什么 {#s-front-what-you-can-do-after-this-manual}

- 用发布镜像在 kind 集群上安装 Agent Substrate，创建一个 actor 并向它发送请求。
- 根据 actor 内存中持有的数据量预测恢复耗时，并在异步挂起和同步挂起之间做出选择。
- 规划 WorkerPool 的容量，并说清池满时客户端会看到什么。
- 编写出站策略（egress policy），配置凭证注入，并在 Envoy 和 agentgateway 数据面之间做选择。
- 根据报错文本定位 500 或 503 的根因，并用 `RevertActor` 拉回崩溃的 actor。

## 本手册写给谁 {#s-front-who-this-manual-is-for}

你已经在 Kubernetes 上运行 agent，或者正打算这么做。你熟悉 pod、Service 和 `kubectl`。你还没有用过 Agent Substrate，想在依赖它之前弄清它能做什么以及代价是什么。

Agent Substrate 的官方文档会逐一说明每个对象和参数。本手册则告诉你，我们把它们真正跑起来之后发生了什么。我们在自己的集群上安装了 v1.0.0，刻意制造故障，并对关键步骤计时。凡是实测结果与文档页面不一致的地方，我们都会明确指出并贴出录制记录。

我们总结了八条核心判断，每一条都来自实测。[第 1.1 节](#s-what-substrate-does-and-what-it-leaves-to-you)列出了这八条判断及其背后的数据。其中第一条最关键：Substrate 不会自动挂起空闲的 actor，必须由你运行的某个程序来负责挂起。

## 下一版预告 {#s-front-coming-in-the-next-edition}

除一个集群外，我们所有的测试集群都只有单个 kind 节点，而且第 1 和第 2 部分背后的每次运行用的都是 gVisor 沙箱类型。集群外的对象存储运行在同一台虚拟机或同一台宿主机上的另一台虚拟机里。我们的压测运行在单节点上进行，最高测试到 300 个 worker 和同时 300 次恢复。下一版将补充 GKE、云对象存储桶以及多节点规模测试。

本版运行中唯一用到的真实模型是跑在 CPU 上的小型开源模型，分别接在 kagent 和 Agent Executor 后面。因此本手册里的模型耗时不代表 GPU 或托管模型的耗时。使用托管模型和 GPU 的测试已列入下一版计划。

每一节在涉及上述边界时都会加以说明。[本手册是如何制作的](#s-ref-how-this-manual-was-made)介绍了测试机器和方法。[下一版预告](#s-next-edition)列出了所有计划补测的运行项。

## 各部分的顺序 {#s-front-how-the-parts-are-ordered}

第 1 部分用一页讲清 Substrate：它做什么，以及一个请求如何从客户端到达 actor。第 2 部分完成安装并创建你的第一个 actor。第 3 部分深入 actor：模板、状态、挂起、恢复以及快照保存的内容。

第 4 部分讲容量：worker 池、沙箱类型和池满后的行为。第 5 部分讲身份，第 6 部分讲双向网络。第 7 部分连接 kagent 和 agentgateway，并说明什么时候不该选 Substrate。第 8 部分讲集群运维与调试。参考部分收纳了各类速查表：

```parts
```

每节末尾都有一份简短的行动清单。如果今天急着要答案，先读清单。如果想搞清背后的原因，再读正文。

本课程有四节课会更深入地探讨本手册所应用的理念。[生产运行时一课](phases/14-agent-engineering/29-production-runtimes)比较了在生产环境运行 agent 的各种方案。[持久化执行一课](phases/15-autonomous-systems/12-durable-execution)与[检查点与回滚一课](phases/15-autonomous-systems/16-checkpoints-rollback)搭建了挂起、恢复和回退背后的思想基础。[AI 网关一课](phases/17-infrastructure-and-production/19-ai-gateways)讲解模型前面的网关层。本手册则聚焦于 Agent Substrate 本身。

## 图中的配色 {#s-front-colour-in-figures}

每种色调在所有图中始终保持同一含义：

```palette
```

[图 0.1](#fig-0-1) 用我们录制中的真实交互来说明各种箭头样式。实线箭头表示调用，同色虚线箭头表示回复。其余六种样式各自代表一种事件，箭头颜色与上表一一对应。

```figure
id: fig-0-1
kind: sequence
title: 如何读懂本手册中的时序图
claim: 每种箭头样式对应一类交互，每个标签都是我们录制运行中的真实名称、消息或数值.
caption: 从箭尾到箭头逐行阅读带编号的步骤。每个标签下方的注释标明了样式名称。 From capture/lab/B-lifecycle/10-trace.tsv, capture/lab/I-capacity/01-unplanned-full-pool-503.tsv, capture/lab/F-egress/envoy/20-results.txt, and capture/lab/K-kagent/session1/egress-policy-actor.yaml.
```

Sources: manual.json; capture/lab/summary/install-steps.json, capture/lab/G-dataplane/00-install/steps.tsv, capture/lab/M-mac-arm64/02-steps.tsv, capture/lab/A-quickstart/02-steps.tsv, capture/lab/A-quickstart/20-deploy-ate-system.FAILED-no-buildx.log, capture/lab/_scripts/g2-install-envoy.sh, capture/lab/_scripts/m2-install.sh, capture/lab/B-lifecycle/10-trace.tsv; docs/get-started/quickstart.md, cmd/ate-setup/README.md, and cmd/ate-setup/commands.md at v1.0.0.
