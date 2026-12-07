# kubectl ate

> `kubectl ate` 与 `ate-api-server` 通信并读取 Postgres，在不传 `--token-file` 时，所有调用方都会以同一个共享身份行事。

你在运行 Agent Substrate 的集群上敲下 `kubectl get actors`，Kubernetes 却回答没有这种资源。actor 确实存在，只是你问错了服务器。actor、模板和 worker 都是 Substrate 数据库中的记录，专门由一个插件来读取。

读完本节后，你能安装 `kubectl ate` 并说清每条命令如何到达控制面。你还能解释每次调用时打印出的那条警告。

## 安装插件 {#s-kubectl-ate-install-the-plugin}

**插件：** `kubectl-ate` 是单个二进制文件。只要它位于你的 `PATH` 中，`kubectl` 就会用它来执行每一条以 `kubectl ate` 开头的命令。

发布版本提供 Linux 和 macOS 的 amd64 与 arm64 二进制文件，不提供 Windows 构建 {{docs}}。下载文件及其校验和，完成校验后安装：

```bash
BASE=https://github.com/agent-substrate/substrate/releases/download/v1.0.0
curl -LO $BASE/kubectl-ate-linux-amd64
curl -LO $BASE/kubectl-ate-linux-amd64.sha256
shasum -a 256 -c kubectl-ate-linux-amd64.sha256
mkdir -p ~/.local/bin
install -m 0755 kubectl-ate-linux-amd64 ~/.local/bin/kubectl-ate
```

在 Apple silicon Mac 上，文件名是 `kubectl-ate-darwin-arm64`。如果手头已有源码检出目录和 Go，也可以直接从该标签构建插件：

```bash
go install ./cmd/kubectl-ate
```

`kubectl` 只会在你的 `PATH` 里查找插件。请确认 `~/.local/bin` 已加入 `PATH`，如果使用 `go install`，则确认 `$(go env GOPATH)/bin` 在 `PATH` 中。

**我们实测**在一台 16 vCPU、23 GB 的 x86 服务器虚拟机上测过一次构建。在安装完控制面之后运行 `go install` 只花了 5 s，因为 Go 模块当时已经在磁盘上。我们的所有运行都是从标签构建该插件。我们核实过两个发布文件确实存在，但没有对下载计时。

继续之前先核对版本：

```bash
kubectl ate --version
```

## 命令如何到达控制面 {#s-kubectl-ate-how-a-command-reaches-the-control-plane}

`kubectl ate` 不会向 Kubernetes API 查询 actor。它使用你的 kubeconfig，打开一条通往 `ate-system` 命名空间中 `api` Service 的端口转发。在不传 `--token-file` 时，它还会用 kubeconfig 为共享的 `ate-client` ServiceAccount 申请一个 token。随后它通过这条端口转发向 `ate-api-server` 发送 gRPC 请求，由 `ate-api-server` 从 Postgres 返回结果 {{code}}。[图 2.2](#fig-2-2) 将这条路径与普通 `kubectl` 命令的路径并排展示。

```figure
id: fig-2-2
kind: flow
title: kubectl ate 与 kubectl 各自读取的来源
claim: kubectl ate 通过 ate-api-server 从 Postgres 读取 atespace、模板、actor 和 worker，而 kubectl 只从 etcd 读取三种自定义资源.
caption: 顶行代表除 proxy 之外的所有 kubectl ate 命令。底行代表普通 kubectl。虚线框表示顶行默认使用的身份。 From capture/lab/A-quickstart/50-create-actor.log and capture/lab/A-quickstart/60-state.log.
```

从这张图可以直接看出两个事实。

第一，每条命令都会打开自己的端口转发。因此 `kubectl ate` 依赖可用的 Kubernetes API server，且你的账号必须拥有向 `ate-system` 建立端口转发的权限。当 kube-apiserver 不可用时，命令会报如下错误：

```listing
title: kube-apiserver 中断时的 kubectl ate 命令报错
source: capture/lab/E-dependency-loss/16-T3-cli-during.txt
lang: text
---
Error: failed to connect to ate-api-server: getting api service: Get "https://127.0.0.1:44015/api/v1/namespaces/ate-system/services/api": EOF
```

在那次中断期间，actor 仍在正常响应请求。只有 CLI 和代理失败了。[第 2.3 节](#s-your-first-actor-and-the-proxy)给出了实测数据。

第二，`--endpoint` 参数可以跳过端口转发。集群内部的程序可以直接传入 `ate-api-server` 的地址并直连。它所在的 pod 必须位于带有标签 `ate.dev/api-access=true` 的命名空间中 {{docs}}。我们没有手动设置过这个标签，但在 kagent 测试中确实看到了背后的网络规则。`default` 命名空间里的 pod 无法连上该 API，而 `kagent` 命名空间里的 pod 可以。[第 5.1 节](#s-client-authentication)记录了那次探测。

## 共享身份警告 {#s-kubectl-ate-the-shared-identity-warning}

我们录制中的每一条命令都以同一行开头：

```listing
title: 未传 token 文件时创建第一个 actor
source: capture/lab/A-quickstart/50-create-actor.log
lang: text
---
Warning: no --token-file given; acting as the shared identity system:serviceaccount:ate-system:ate-client rather than as yourself. Pass --token-file to act as yourself.
ATESPACE           NAME           TEMPLATE                   STATE                   WORKER POD   WORKER IPS   VERSION   AGE
ate-demo-counter   my-counter-1   ate-demo-counter/counter   ACTOR_STATE_SUSPENDED   <none>                    1         0s
```

**共享身份：** `ate-system` 命名空间中的 `ate-client` ServiceAccount。当你不传 token 时，插件会向 Kubernetes 申请该 ServiceAccount 的 token 并发送给 `ate-api-server` {{code}}。

这条警告说得没错，在共享集群上绝不能忽略它。任何有权向 `ate-system` 建立端口转发的人和脚本，在 Substrate 眼里都是同一个调用方。访问策略无法区分他们，因为它只看到一个名字。

在你本机的 kind 集群上，使用共享身份没问题。在多团队共用的集群上，要为每个调用方签发独立 token 并通过 `--token-file` 传入。[第 5.1 节](#s-client-authentication)说明该使用哪种 token，[第 5.2 节](#s-access-policies)讲解如何限制调用方在 atespace 内的权限。

我们的脚本用 `grep -v '^Warning: no --token-file'` 过滤掉了这行输出。在需要解析表格的脚本里可以这么做，面向人使用时不要屏蔽它。

## 第一天就会用到的命令 {#s-kubectl-ate-the-commands-of-the-first-day}

寻址 actor 必须同时提供 atespace 和名称，因此大多数命令都需要用 `-a` 指定 atespace。不存在默认 atespace {{docs}}。

| 命令 | 作用 |
|---|---|
| `kubectl ate get actors -a ate-demo-counter` | 列出单个 atespace 中的 actor |
| `kubectl ate get actors -A` | 列出所有 atespace 中的 actor |
| `kubectl ate get actor my-counter-1 -a ate-demo-counter -o yaml` | 打印单个 actor 及其快照 |
| `kubectl ate create actor my-counter-1 -a ate-demo-counter --template counter` | 从模板创建一个 actor |
| `kubectl ate suspend actor my-counter-1 -a ate-demo-counter` | 写入快照并释放 worker |
| `kubectl ate resume actor my-counter-1 -a ate-demo-counter` | 将 actor 恢复到某个 worker 上 |
| `kubectl ate revert actor my-counter-1 -a ate-demo-counter` | 将崩溃的 actor 回退到最近一份持久化快照 |
| `kubectl ate logs actor my-counter-1 -a ate-demo-counter` | 打印 actor 在其 worker 上的日志 |
| `kubectl ate get workers` | 列出所有 worker 及其已用 CPU 和内存 |
| `kubectl ate proxy actor my-counter-1 -a ate-demo-counter` | 将本地端口转发至该 actor |

`-o json` 和 `-o yaml` 会打印完整对象。调试时请使用它们，因为默认表格会隐藏快照信息。下面是新建 actor 的 JSON 输出：

```listing
title: 新建 actor 的状态字段
source: capture/lab/B-lifecycle/00-actor-before.json
lang: json
note: 节选自 actor 对象。元数据和沙箱版本属性已略去。
---
  "status": {
    "lastAssignedGeneration": 1,
    "snapshots": [
      {
…
        "durableSnapshot": {
…
          "state": "SNAPSHOT_STORAGE_STATE_COMPLETED"
        },
        "fidelity": "SNAPSHOT_FIDELITY_MEMORY",
        "generation": 1,
        "owner": "SNAPSHOT_OWNER_TAG",
…
    "state": "ACTOR_STATE_SUSPENDED"
```

这个 actor 从未运行过，却已经有一份快照。它的归属方是一个标签，而该标签属于模板。[第 3.1 节](#s-actortemplate-and-the-golden-snapshot)解释了这份快照。[命令参考](#s-ref-kubectl-ate)列出了全部命令和参数。

## 我们犯过的三个错误 {#s-kubectl-ate-three-mistakes-we-made}

**对 worker 使用 `-A`。** worker 归属于 Kubernetes 命名空间，而不归属于 atespace。对 actor 生效的参数用在 worker 上会报错：

```listing
title: get worker 不支持 -A 参数
source: capture/lab/A-quickstart/60-state.log
lang: text
note: 其余用法说明已略去。
---
Error: unknown flag "-A"
…
  -a, --atespace string        filter worker pods hosting actors in a specific atespace
…
  -n, --namespace string       scope output to a specific Kubernetes namespace
```

不加参数直接运行 `kubectl ate get workers` 即可查看所有 worker。

**用 `kubectl get` 查询 actor。** `kubectl get actor` 和 `kubectl get actortemplate` 什么也查不到，因为这些对象不是自定义资源。`kubectl get workerpool` 可以查到，因为 WorkerPool 是自定义资源 {{docs}}。

**照搬旧指南的参数。** v0.x 的指南用 `--template-ref` 创建 actor。在 v1.0.0 中该参数已改为 `--template` {{code}}。[第 8.4 节](#s-upgrade-and-stale-advice)列出了其余变更。

```takeaways
- 安装 kubectl-ate 发布二进制文件并验证校验和，或直接从对应标签源码构建。
- 操作 actor、模板和 worker 时使用 kubectl ate，操作 WorkerPool 时使用普通 kubectl。
- 每条 actor 命令都要用 -a 指定 atespace。
- 在多人共用的集群上务必传入 --token-file。
- 调试 actor 时使用 -o yaml，因为默认表格会隐藏快照信息。
```

Sources: capture/lab/A-quickstart/50-create-actor.log, capture/lab/A-quickstart/60-state.log, capture/lab/A-quickstart/02-steps.tsv, capture/lab/summary/install-steps.json, capture/lab/B-lifecycle/00-actor-before.json, capture/lab/E-dependency-loss/16-T3-cli-during.txt, capture/lab/_scripts/g6-switch-agw.sh, capture/lab/_scripts/m1-crossbuild.sh; docs/reference/kubectl-ate.md, docs/dev/releasing.md, docs/guides/authentication.md, cmd/kubectl-ate/internal/cmd, and internal/ateclient/builder.go at v1.0.0.
