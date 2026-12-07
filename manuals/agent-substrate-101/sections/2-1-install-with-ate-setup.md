# 使用 ate-setup 安装

> 使用发布镜像安装：这条路径可以跳过镜像构建、Rust 编译，以及上游快速开始未提及的一次报错。

你在一台干净的机器上照着快速开始一步步操作。第三条命令跑了将近三分钟，突然因一条你从未敲过的 Docker 参数报错而中断。我们在第一次安装时就撞上了这个错误，但你完全可以避开它。

读完本节后，你能使用发布镜像在 kind 集群上安装 Agent Substrate v1.0.0。你还能说清从源码构建需要哪些条件，并解决我们遇到的各种安装错误。

## 前置条件 {#s-install-with-ate-setup-what-you-need}

- 安装了 Docker 的 Linux 或 macOS。在 Apple silicon 上我们使用了分配 10 CPU 和 8 GB 内存的 Docker Desktop。
- Go 1.27。源码目录要求工具链 `go1.27.3`，Go 会自动为你下载 kind {{code}}。
- `git` 和 `kubectl`。
- 约 13 GB 磁盘空间。包含操作系统在内，我们的虚拟机在这次安装后总共使用了 13 GB。

**安装程序：** `ate-setup` 是源码仓库中用于安装和卸载 Agent Substrate 的 Go 程序。发布版本没有提供 `ate-setup` 二进制文件，所以需要检出对应标签并在目录中用 `go run` 运行 {{docs}}。安装清单也来自这份检出目录，因此务必检出你要安装的那个版本标签。

在 Linux 上，我们在安装前先调高了两项 inotify 上限，因为单节点上运行大量 pod 会消耗大量 watch 句柄：

```bash
sudo sysctl -w fs.inotify.max_user_instances=8192 fs.inotify.max_user_watches=1048576
```

## 创建 kind 集群 {#s-install-with-ate-setup-create-the-kind-cluster}

克隆对应标签，然后在仓库根目录运行集群脚本：

```bash
git clone --branch v1.0.0 https://github.com/agent-substrate/substrate.git
cd substrate
hack/create-kind-cluster.sh
```

这个脚本做的不只是 `kind create cluster`。Substrate 需要三项普通 kind 集群默认不具备的配置 {{code}}：

- 它会在 `127.0.0.1:5001` 启动一个名为 `kind-registry` 的本地镜像仓库。
- 它会开启三项 Kubernetes 预览特性：`ClusterTrustBundle`、`ClusterTrustBundleProjection` 和 `PodCertificateRequest`。Substrate 通过它们为每个 pod 签发证书。
- 它会检查 `/dev/kvm`。有 KVM 时，节点可以运行 microVM 沙箱类型。没有 KVM 时，只能使用 gVisor。

该脚本在创建新集群前会先删除同名的已有 kind 集群。默认集群名为 `kind`。如果你已经有一个同名集群，请先设置 `KIND_CLUSTER_NAME`。

## 使用发布镜像安装控制面 {#s-install-with-ate-setup-install-the-control-plane-from-the-release-images}

告诉 `ate-setup` 目标环境是 kind，然后执行部署：

```bash
export ATE_INSTALL_KIND=true
go run ./cmd/ate-setup deploy ate-system \
  --credential-provider='{"name":"k8s.io"}' \
  --ingress-allowed-spiffe-ids=spiffe://cluster.local/ns/ate-system/sa/atenet-client \
  --image-repo ghcr.io/agent-substrate/substrate --image-tag v1.0.0
```

每个参数都有明确作用 {{docs}}：

- `ATE_INSTALL_KIND=true` 选择 kind 配置档：启用 kind overlay、本地镜像仓库和集群内对象存储。在每个运行 `ate-setup` 的 shell 中都要导出它。
- `--credential-provider` 是必填项。值 `{"name":"k8s.io"}` 会部署用于读取 Kubernetes Secret 的内置提供程序。[第 6.5 节](#s-credential-injection)会用到它。
- `--ingress-allowed-spiffe-ids` 列出 router 允许放行的客户端身份。不填时任何客户端都无法访问任何 actor。本命令中填写的身份就是 `kubectl ate proxy` 所出示的身份。
- `--image-repo` 和 `--image-tag` 指定使用已发布的镜像。这两个参数必须成对传入。

安装程序会先打印全部配置，然后为每一步输出一行日志。看到下面几行，就说明镜像确实来自镜像仓库且安装已完成：

```listing
title: 使用发布镜像的安装日志
source: capture/lab/G-dataplane/00-install/20-deploy-ate-system-prebuilt.log
lang: text
note: 从 142 行日志中节选的七行。配置表、Secret 和其余 rollout 日志行已略去。
---
>> Downloading kata-static 4.3.1 (amd64)...
>> Downloading cloud-hypervisor v53.0 (cloud-hypervisor-static)...
…
[step]: images: pre-built from ghcr.io/agent-substrate/substrate, tag v1.0.0
…
[step]: Waiting for ATE system components to be ready...
  (rollout status deployment/ate-api-server took 0.005s)
…
  (rollout status daemonset/atelet took 0.003s)
  (rollout status deployment/k8s-credential-provider took 0.003s)
```

前两行显示了一步发布镜像无法省去的下载。从某个目录首次安装时，安装程序会从 GitHub 拉取 microVM 沙箱类型的 guest 文件，并将其缓存在 `bin/microvm-assets` 下。只要这些文件及其版本标记仍在，之后在同一目录再次安装就会跳过下载 {{code}}。文档还说明可以用 `--sandbox-classes=gvisor` 只安装 gVisor {{docs}}。我们在第二台 x86 服务器虚拟机（16 vCPU，23 GB）的一个三节点 kind 集群上使用该参数安装过一次，系统部署步骤耗时 114 s。

## 部署 counter 演示 {#s-install-with-ate-setup-deploy-the-counter-demo}

该演示会为你准备好一个 WorkerPool、一个模板和一个用于测试的 atespace：

```bash
go run ./cmd/ate-setup deploy demo counter
```

即便走发布镜像路径，这一步仍会用 ko 构建两个镜像并推送到 `kind-registry`。发布镜像里不包含演示程序 {{docs}}。当 `counter` 模板的黄金快照就绪时，该步骤结束。

## 我们的实测数据 {#s-install-with-ate-setup-what-we-measured}

[图 2.1](#fig-2-1) 展示了两次 x86 安装的各个步骤。

```figure
id: fig-2-1
kind: chart
title: 使用发布镜像与从源码构建的安装步骤耗时
claim: 在一台虚拟机上用发布镜像执行 deploy ate-system 耗时 162 s，而在一台更大的虚拟机上从源码构建先失败一次，随后耗时 266 s.
caption: 每根柱子代表一次安装中的一个步骤，横轴单位为秒。两次安装分别在两台规格不同的 x86 虚拟机上运行，因此请单独解读每组数据。玫红色柱子表示失败的步骤。 From capture/lab/summary/install-steps.json.
```

**我们实测**在另一台 x86 服务器虚拟机（16 vCPU，23 GB）上跑过一次发布镜像安装。创建 kind 集群耗时 55 s，`deploy ate-system` 耗时 162 s，`deploy demo counter` 耗时 94 s。安装后磁盘占用 13 GB。

**我们实测**在 x86 服务器虚拟机（24 vCPU，47 GB，嵌套 KVM）上跑过一次源码构建。首次 `deploy ate-system` 在 163 s 后失败。安装一个软件包后，同一命令耗时 266 s，演示部署耗时 47 s。安装后磁盘占用 18 GB。

**我们实测**在运行 Docker Desktop 的 Apple silicon 笔记本电脑上跑过一次发布镜像安装。创建 kind 集群耗时 119 s，`deploy ate-system` 耗时 702 s。日志中最长的一次等待是对象存储 pod 花了 178 s。安装完成后 kind 节点占用 2.7 GiB 内存。

两次 x86 安装运行在不同规格的虚拟机上，因此 162 s 与 266 s 之间 104 s 的差值仅供参考，不是严格受控对比。不用数字也能确定的是两条路径各自做的事。发布镜像路径跳过了镜像构建和 Rust 编译，下一小节会从源码构建日志里展示这两项开销。笔记本是另一台处于不同网络的机器，请把它的秒数与虚拟机分开看。

## 从源码构建的代价 {#s-install-with-ate-setup-what-the-build-from-source-costs}

如果不传 `--image-repo` 和 `--image-tag`，`ate-setup` 会从检出的源码构建每一个镜像。上游快速开始展示的就是这种写法，它列出的前置依赖只有 Go、`kubectl` 和 Docker {{docs}}。但在装有默认 Docker 软件包的 Ubuntu 24.04 上，这份清单少了一项：

```listing
title: 缺少 Docker buildx 插件时的源码安装报错
source: capture/lab/A-quickstart/20-deploy-ate-system.FAILED-no-buildx.log
lang: text
note: 两行之间的 docker 用法说明已略去。
---
unknown flag: --platform
…
Error: while building the envoy-dataplane image: exit status 125
```

Envoy 数据面镜像是通过 `docker buildx` 从 Dockerfile 构建的。其他镜像则用 ko 构建。在 Ubuntu 上，只需补装一个包即可修复：

```bash
sudo apt-get install -y docker-buildx
```

第二项代价是 Rust 编译。Envoy 镜像内置了一个用于执行出站策略的 Rust 模块。构建过程会克隆 Envoy 仓库并编译这个模块：

```listing
title: 源码构建中的 Rust 模块编译
source: capture/lab/A-quickstart/22-deploy-ate-system-retry.log
lang: text
note: 节选自 Envoy 数据面镜像构建日志的四行。约 90 行依赖编译输出已略去。
---
#11 0.323     Updating git repository `https://github.com/envoyproxy/envoy`
…
#11 53.04    Compiling proc-macro2 v1.0.107
…
#11 91.89     Finished `release` profile [optimized] target(s) in 1m 31s
…
#11 DONE 92.2s
```

仅这一个构建步骤就占了 266 s 中的 92 s。一旦构建缓存清空，你就得重新付出这笔时间。只有在修改 Substrate 本身代码时才需要从源码构建。其他所有场景都请使用发布镜像。

## 稍后切换数据面 {#s-install-with-ate-setup-change-the-dataplane-later}

同一条命令就能把运行中的集群从 Envoy 切换到 agentgateway。只需多加一个参数并重新运行：

```bash
go run ./cmd/ate-setup deploy ate-system \
  --credential-provider='{"name":"k8s.io"}' \
  --ingress-allowed-spiffe-ids=spiffe://cluster.local/ns/ate-system/sa/atenet-client \
  --image-repo ghcr.io/agent-substrate/substrate --image-tag v1.0.0 \
  --atenet-dataplane=agentgateway
```

**我们实测**在第二台 x86 服务器虚拟机（16 vCPU，23 GB）上执行过一次切换。耗时 32 s，无需重建集群。[第 6.6 节](#s-the-dataplane-choice)对比了这两种数据面。

## 安装失败怎么处理 {#s-install-with-ate-setup-if-the-install-fails}

| 你看到的现象 | 原因 | 修复办法 |
|---|---|---|
| 先报 `unknown flag: --platform`，接着 `exit status 125` | 从源码构建时缺少 Docker buildx 插件 | 安装该插件，或改用发布镜像安装 |
| 安装程序停止，并打印 `retry with: ate-setup deploy ate-system --config` 和一个文件路径 | 某一步失败，安装程序保存了本次运行的配置 | 修复原因后运行它打印的命令。记得把开头改成 `go run ./cmd/ate-setup`，因为发布版本没有 `ate-setup` 二进制文件 |
| `kubectl` 显示了一堆你不认识的 pod | kubeconfig 当前上下文指向的不是你的 kind 集群 | 运行 `kubectl config use-context kind-kind`。如果自定义了 `KIND_CLUSTER_NAME`，上下文名是 `kind-` 加上该名称 |

最后一行正是我们在笔记本上遇到的情况。Docker Desktop 重启之后，`kubectl` 指向了 Docker Desktop 自带的集群，我们的第一次测试就跑到了那里。

要彻底清理一切，删除集群和本地镜像仓库即可：

```bash
./hack/delete-kind-cluster.sh
```

针对 v0.x 的旧指南里用到的安装脚本已经不存在了。[第 8.4 节](#s-upgrade-and-stale-advice)列出了各项变更。

```takeaways
- 运行 ate-setup 前先检出 v1.0.0 标签，因为清单文件取自该检出目录。
- 同时传入 --image-repo 和 --image-tag 以使用发布镜像安装。
- 在每个运行 ate-setup 的 shell 中导出 ATE_INSTALL_KIND=true。
- 从源码构建之前先安装 Docker buildx 插件。
- 测试前先把 kubectl 上下文固定到 kind-kind。
```

Sources: capture/lab/L-gaps/multinode/02-steps.tsv, capture/lab/L-gaps/_scripts/g2a-multi-setup.sh, capture/lab/summary/install-steps.json, capture/lab/G-dataplane/00-install/steps.tsv, capture/lab/G-dataplane/00-install/20-deploy-ate-system-prebuilt.log, capture/lab/G-dataplane/00-install/60-state.log, capture/lab/G-dataplane/01-switch-in-place/11-timing.txt, capture/lab/A-quickstart/02-steps.tsv, capture/lab/A-quickstart/20-deploy-ate-system.FAILED-no-buildx.log, capture/lab/A-quickstart/21-install-buildx.log, capture/lab/A-quickstart/22-deploy-ate-system-retry.log, capture/lab/A-quickstart/30-deploy-counter.log, capture/lab/A-quickstart/60-state.log, capture/lab/M-mac-arm64/02-steps.tsv, capture/lab/M-mac-arm64/20-deploy-ate-system.log, capture/lab/M-mac-arm64/60-state.log, capture/lab/_scripts/a1-provision.sh, capture/lab/_scripts/a2-quickstart.sh, capture/lab/_scripts/a3-retry.sh, capture/lab/_scripts/g2-install-envoy.sh, capture/lab/_scripts/g6-switch-agw.sh, capture/lab/_scripts/m2-install.sh; docs/get-started/quickstart.md, cmd/ate-setup/README.md, cmd/ate-setup/commands.md, hack/create-kind-cluster.sh, and go.mod at v1.0.0.
