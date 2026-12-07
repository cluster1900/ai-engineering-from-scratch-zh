# 你的第一个 actor 与 kubectl ate proxy

> `kubectl ate proxy` 是专供你本机使用的工具：它通过 Kubernetes API server 建立隧道，因此当该服务器中断时它会失败，即使 actor 流量本身并未受影响。

安装已经完成，你迫不及待想看到一个 actor 给出响应。快速开始给了两条命令和一个 `curl`，它们确实跑通了。于是你顺手把同一条 proxy 命令写进了测试脚本。后来集群控制面重启，所有请求纷纷超时，而 actor 本身其实安然无恙。

读完本节后，你能创建一个 actor，通过 `kubectl ate proxy` 访问它，并手动挂起它。你还能说清为什么不能用这个代理承载真实流量，以及真正的客户端需要哪些配置。

## 创建 actor {#s-your-first-actor-and-the-proxy-create-the-actor}

counter 演示已经创建了一个名为 `ate-demo-counter` 的 atespace，并在其中准备了名为 `counter` 的模板。从这个模板创建一个 actor：

```bash
kubectl ate create actor my-counter-1 -a ate-demo-counter --template counter
```

命令会打印新建的 actor。在我们的运行中，状态为 `ACTOR_STATE_SUSPENDED`，worker pod 为 `<none>`，版本为 1。[第 2.2 节](#s-kubectl-ate)展示了那段输出。

新建的 actor 不占用任何 worker。什么进程都没有启动。创建调用只在 Postgres 中写入一行记录，并让 actor 指向模板的黄金快照。在我们的其中一次测试中，我们在一个只有三个 worker 的池上创建了 131 个尚未运行过的 actor。

## 启动代理 {#s-your-first-actor-and-the-proxy-start-the-proxy}

在一个独立终端中启动代理。它会保持在前台运行：

```bash
kubectl ate proxy actor my-counter-1 -a ate-demo-counter
```

```listing
title: 代理启动后的输出
source: capture/lab/B-lifecycle/01-proxy.log
lang: text
---
Proxying 127.0.0.1:8000 -> ate-demo-counter/my-counter-1:80
```

不传端口参数时，代理默认将本地 8000 端口转发到 actor 的 80 端口。如需指定端口，可追加 `local:remote` 形式的端口对，例如 `8080:80` {{docs}}。除非传入 `--address`，否则代理只监听 `127.0.0.1` {{code}}。

**代理（Proxy）：** `kubectl ate proxy actor` 是一个本地监听器，负责通过 `atenet-router` 将 TCP 流量转发给单个 actor。它替你做了三件事。它打开一条到 router 的端口转发。它为 `atenet-client` 身份获取一张客户端证书。它向 router 指明目标 actor。

安装配置必须放行这个身份。这就是为什么[第 2.1 节](#s-install-with-ate-setup)的安装命令在 `--ingress-allowed-spiffe-ids` 中传入了 `atenet-client`。缺少这个参数时，router 不会放行任何客户端，代理也就无法连通任何 actor {{docs}}。

## 发送请求 {#s-your-first-actor-and-the-proxy-send-requests}

在第二个终端里发送请求：

```bash
curl -X POST http://localhost:8000/
```

连续发送几次。下面是我们录制的前三次请求：

```listing
title: 前三个请求
source: capture/lab/B-lifecycle/10-trace.tsv
lang: text
note: 跟踪记录中的三行。各列依次为时间戳、事件、状态码、耗时秒数和响应体。
---
2026-11-12T10:14:21.837Z	call-1	200	0.358379	preserved memory count: 1 | preserved file counter: 1 | preserved rootfs counter: 1
2026-11-12T10:14:21.944Z	call-2	200	0.090770	preserved memory count: 2 | preserved file counter: 2 | preserved rootfs counter: 2
2026-11-12T10:14:22.030Z	call-3	200	0.066903	preserved memory count: 3 | preserved file counter: 3 | preserved rootfs counter: 3
```

counter 演示维护着三个计数器：一个在内存里，一个在文件里，一个在根文件系统里。在这里三者同步递增。到了后面快照不再保留内存时，它们就会派上用场。[第 3.4 节](#s-snapshot-fidelity-and-where-a-snapshot-lives)会用到它们。

第一个请求恢复了这个 actor。现在它占用了一个 worker：

```listing
title: 运行 my-counter-1 的 worker
source: capture/lab/B-lifecycle/13-workers.txt
lang: text
note: 警告行已略去。
---
NAME                                   POOL      STATE                 ACTORS   CPU(MILLICORES)   MEMORY        POD                                         AGE
ec15263e-4c0f-45eb-adc1-53f5f60c2331   counter   WORKER_STATE_ACTIVE   1/1000   1000/1000         512Mi/960Mi   ate-demo-counter/counter-7cc7dcd596-ffxwt   74s
```

重点看 `CPU(MILLICORES)` 这一列。这一个 actor 就占满了该 worker 1000 毫核中的全部 1000 毫核。真正起约束作用的不是 `ACTORS` 列里的 1000 上限，而是 CPU。因此包含三个 worker 的演示池同时只能运行三个 counter actor，第四个必须等待。[第 4.5 节](#s-sizing-a-pool)会基于这些列来规划池容量。

## 手动挂起它 {#s-your-first-actor-and-the-proxy-suspend-it-yourself}

停止发送请求并观察这个 actor。它会一直停留在 `ACTOR_STATE_RUNNING`。Substrate 不会挂起它。

**我们实测**在一台 24 vCPU、47 GB 的 x86 服务器虚拟机上跑了一次验证。我们在 900 s 内不发送任何请求，每 15 s 读取一次状态。60 次采样全部是 `ACTOR_STATE_RUNNING`。随后的下一次请求耗时 0.080 s，返回计数值 6。

要释放 worker，必须手动挂起该 actor：

```bash
kubectl ate suspend actor my-counter-1 -a ate-demo-counter
```

**我们实测**在同一台虚拟机上记录过一次挂起。命令在 0.40 s 内返回，状态变为 `ACTOR_STATE_SUSPENDED`。随后通过代理发出的下一次请求耗时 0.36 s，并返回下一个计数值，证明内存状态完整恢复了。

这种默认挂起是异步的。新快照此时保存在节点上，尚未上传到对象存储。[第 3.3 节](#s-suspendactor-and-resumeactor)解释了两种挂起模式，[第 3.5 节](#s-crashed-and-revertactor)展示了节点本地副本消失时会丢失什么。

## 代理依赖 Kubernetes API server {#s-your-first-actor-and-the-proxy-the-proxy-depends-on-the-kubernetes-api-server}

代理是通过 Kubernetes 端口转发连接 router 的。每一个字节都要经过 kube-apiserver。而集群内部的客户端不需要这一跳。[图 2.3](#fig-2-3) 将两条路径并排对比。

```figure
id: fig-2-3
kind: comparison
title: kube-apiserver 中断期间访问同一个 actor 的两条路径
claim: 当 kube-apiserver 中断 86 s 时，代理没有成功处理任何一个请求，而直接调用 router 的 pod 全部成功.
caption: A 列是运维人员机器上的 kubectl ate proxy。B 列是集群内携带客户端证书的 pod。两者每秒向同一个运行中的 actor 发送一个请求。 From capture/lab/summary/dependency-loss-x86.json.
```

**我们实测**在一台 16 vCPU、23 GB 的 x86 服务器虚拟机上跑了一次每秒一个请求的对比测试。我们让 kube-apiserver 中断 86 s。在此期间，通过代理发出的 81 个请求无一成功，每一个都撞上了客户端的 9 s 超时上限。而来自 pod 的 86 个请求全部成功。甚至在 kube-apiserver 重新就绪后，代理还继续失败了 21 s。

```listing
title: 分析报告中的 kube-apiserver 中断记录
source: capture/lab/E-dependency-loss/20-analysis.txt
lang: text
note: 第三次中断的统计块。统计从中断前 10 s 开始，到中断后 90 s 结束。
---
== T3 kube-apiserver: down at +0 s, restore action at +86 s, dependency ready at +91 s
  proxy/running (VM, kubectl ate proxy)
     codes from -10 s: 200x9 000x105 200x59
     first failure at +0 s, last failure at +112 s (= +26 s from restore action, +21 s from dependency ready); failed 105 of 173
     failure latency p50 9.00 s max 9.00 s
     105x code=000 body=''
  incluster/running (pod, mTLS to router)
     codes from -10 s: 200x186
     no failures
```

因此，不要用代理来判断 Substrate 是否健康，也不要把代理放在正式产品和 actor 之间。代理反映的是你本机到集群的链路，而调用 router 的 pod 反映的才是 Substrate 本身。

## 真实客户端需要什么 {#s-your-first-actor-and-the-proxy-what-a-real-client-needs}

真实的客户端是一个 pod。它需要三样东西，我们用于测试的那个 pod 完整展示了这三项配置。

```listing
title: 直接调用 router 的测试 pod
source: capture/lab/E-dependency-loss/prober.yaml
lang: yaml
note: 容器定义和卷挂载部分已略去。
---
kind: Pod
…
metadata: {name: e-prober, namespace: ate-system, labels: {app: e-prober}}
…
  serviceAccountName: atenet-client
…
      - podCertificate: {credentialBundlePath: credential-bundle.pem, keyType: ECDSAP256, signerName: podidentity.podcert.ate.dev/identity}
…
      - clusterTrustBundle: {labelSelector: {matchLabels: {podcert.ate.dev/canarying: live}}, path: trust-bundle.pem, signerName: servicedns.podcert.ate.dev/identity}
```

1. **受允许的身份。** 该 pod 以 `ate-system` 命名空间中的 `atenet-client` ServiceAccount 运行。这正是 `--ingress-allowed-spiffe-ids` 里列出的身份。安装过程不会自动创建该 ServiceAccount，所以我们手动创建了它。
2. **客户端证书。** `podCertificate` 卷向 Kubernetes 申请对应身份的证书。`clusterTrustBundle` 卷保存用于校验 router 的 CA 证书。
3. **目标请求头。** 每个请求通过 `ate-target-actor` 请求头指定目标 actor，格式为 atespace、斜杠加 actor 名称。

该 pod 发出的请求命令如下：

```bash
curl --cacert /run/ca/trust-bundle.pem \
  --cert /run/id/credential-bundle.pem --key /run/id/credential-bundle.pem \
  -X POST -H 'ate-target-actor: lab-e/e-run' \
  https://atenet-router.ate-system.svc:443/
```

白名单里的任何客户端都可以通过 router 访问任意 actor {{docs}}。白名单只控制谁能进入，并不限制每个客户端能调用哪一个 actor。[第 5.1 节](#s-client-authentication)和[第 6.1 节](#s-the-router-and-ingress)会进一步讲解身份与 router。

```takeaways
- 放心创建 actor，因为新建的 actor 不占用任何 worker。
- 查看 kubectl ate get workers 的 CPU 列，才能知道单个 worker 实际能同时跑几个 actor。
- actor 完成工作后由你自己将其挂起。
- 只在你自己的开发机上使用 kubectl ate proxy。
- 从携带客户端证书、直接调用 atenet-router 的 pod 中验证 Substrate 的健康状态。
```

Sources: capture/lab/summary/failures-x86.json, capture/lab/summary/dependency-loss-x86.json, capture/lab/A-quickstart/50-create-actor.log, capture/lab/B-lifecycle/01-proxy.log, capture/lab/B-lifecycle/10-trace.tsv, capture/lab/B-lifecycle/13-workers.txt, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/E-dependency-loss/20-analysis.txt, capture/lab/E-dependency-loss/10-timeline.tsv, capture/lab/E-dependency-loss/12-probe-proxy.tsv, capture/lab/E-dependency-loss/12-probe-incluster.tsv, capture/lab/E-dependency-loss/prober.yaml, capture/lab/E-dependency-loss/loop.sh, capture/lab/E-dependency-loss/00-setup.log, capture/lab/_scripts/b1-lifecycle-idle.sh; docs/reference/kubectl-ate.md, docs/reference/api-guide.md, cmd/ate-setup/commands.md, and cmd/kubectl-ate/internal/cmd/proxy.go at v1.0.0.
