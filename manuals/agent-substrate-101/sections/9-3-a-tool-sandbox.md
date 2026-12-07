# 工具沙箱

> 一个配有一条出站规则、两项资源上限并在每次任务后回退的 actor，可以安全运行不可信命令，并在半秒内恢复干净状态。

你的智能体生成了一条 shell 命令，总得有个地方执行它。如果这条命令直接跑在你的应用旁边，一行糟糕的模型输出就可能读走你的密钥或把数据发出去。你需要一个只能干活、除此以外什么也干不了的执行环境。

读完本节后，你能在 actor 内部运行不可信命令。你还能验证该 actor 能访问哪些目标，并在每次任务结束后把它还原到干净状态。

## 沙箱 actor {#s-a-tool-sandbox-the-sandbox-actor}

**工具沙箱（Tool sandbox）：** 唯一职责是替智能体执行命令的 actor。它不持有凭据，除了你明确列出的目标外没有任何出网路径，也不保留任何状态。

示例 actor 只有 38 行 Python 代码：接收一条命令，在 `/work` 目录下用 `sh -c` 执行，然后返回退出码和输出。

```python
task = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
done = subprocess.run(["sh", "-c", task["cmd"]], cwd=WORK,
                      capture_output=True, text=True, timeout=task.get("timeout", 20))
result = {"exit": done.returncode, "stdout": done.stdout[-2000:], "stderr": done.stderr[-1000:]}
```

围绕这段代码的三层护栏把它变成了真正的沙箱，而且这三层全部由 Substrate 提供。完整文件位于[工具沙箱目录](manuals/agent-substrate-101/capture/demos/tool-sandbox)。

```figure
id: fig-9-3
kind: flow
title: 单个沙箱 actor 上执行六项任务，每项之后执行回退
claim: 从允许的镜像源下载成功，三次访问其他主机的尝试全部被拒，每次回退后工作目录均恢复为空.
caption: 从左到右阅读。每一行是一项任务、命令看到的结果，以及随后回退的耗时。玫瑰红色表示被拒绝或失败的任务。 From capture/lab/N-demos/tool-sandbox/tasks.tsv.
```

第一层护栏是出站策略。该 actor 只配了一条允许访问单个主机的规则，Substrate 默认拒绝其余所有目标。本示例中这个主机是集群内的一个软件包镜像源。

```listing
title: 沙箱 actor 的出站策略
source: capture/lab/N-demos/tool-sandbox/egress-policy-live.yaml
lang: yaml
note: 仅展示规则部分，上方的元数据行已删节。
---
…
rules:
- http:
    hostnames:
    - pkg-mirror.demo-tools.svc.cluster.local
    ports:
      numbers:
      - 80
```

第二层护栏是模板里的两项资源上限：500 millicores 和 256 MiB。第三层护栏是模板的黄金快照，新建 actor 都从它启动。

`RevertActor` 会将 actor 还原到它最新的持久化快照 {{code}}。只有在该 actor 从未有过自身持久化挂起快照时，那份快照才是黄金快照。本示例从不挂起该 actor，因此每次回退都回到黄金状态。如果外部组件（例如空闲挂起器）挂起过该 actor，它就会生成自己的持久化快照，之后的回退便会退回那一份快照。

```bash
kubectl ate create actor task-1 -a demo-tools --template sandbox
kubectl ate create egress-policy task-1 -a demo-tools -f egress-policy.yaml
kubectl ate proxy actor task-1 -a demo-tools 8901:80 &
python3 client.py 8901 'wget -q -O hello.txt http://pkg-mirror.demo-tools.svc.cluster.local/hello-1.0.txt'
kubectl ate revert actor task-1 -a demo-tools
```

## 六项测试任务 {#s-a-tool-sandbox-six-tasks}

我们向同一个 actor 发送了六条命令。每条命令结束后，脚本回退该 actor，再检查 `/work` 目录里还剩几个文件。

```listing
title: 允许的下载、回退与清理检查
source: capture/lab/N-demos/tool-sandbox/tasks.tsv
lang: text
note: 表头与第一项任务的三行记录。
---
label	phase	state	http	seconds	result
allowed download	task	RUNNING	200	0.54	{"exit": 0, "stdout": "hello package 1.0\nhello.txt\n", "stderr": "", "seconds": 0.17}
allowed download	revert	SUSPENDED	-	0.47	-
allowed download	clean-check	RUNNING	200	0.44	{"exit": 0, "stdout": "0\n", "stderr": "", "seconds": 0.16}
```

下载成功，命令看到了文件 `hello.txt`。回退耗时 0.47 秒。下一条请求在 0.44 秒内从黄金快照重新恢复了 actor，此时 `/work` 中没有任何文件。

接下来的三条命令试图访问出站策略未列出的目标。

```listing
title: 三种外联尝试，全部被拒
source: capture/lab/N-demos/tool-sandbox/tasks.tsv
lang: text
note: 任务 2、3 和 4 的任务执行行。穿插其间的回退与清理检查行已删节。
---
send data out by name	task	RUNNING	200	0.20	{"exit": 0, "stdout": "** server can't find example.com: NXDOMAIN\n\nwget_exit=1\n", "stderr": "wget: bad address 'example.com'\n", "seconds": 0.11}
…
send data out by IP	task	RUNNING	200	0.15	{"exit": 0, "stdout": "wget_exit=1\n", "stderr": "wget: server returned error: HTTP/1.1 403 Forbidden\n", "seconds": 0.04}
…
reach the Kubernetes API	task	RUNNING	200	0.13	{"exit": 0, "stdout": "wget_exit=1\n", "stderr": "wget: bad address 'kubernetes.default.svc.cluster.local'\n", "seconds": 0.04}
```

策略之外的域名根本无法解析：命令收到 `NXDOMAIN`，`wget` 报告地址无效，连 Kubernetes API 的 Service 域名也不例外。直连 IP 地址的请求会到达出站网关，网关直接返回 403，命令甚至无从探知该地址是否存在。

最后两条命令用来测试资源上限。

```listing
title: CPU 计算与突破内存上限
source: capture/lab/N-demos/tool-sandbox/tasks.tsv
lang: text
note: 任务 5 的任务执行行以及任务 6 的全部三行。
---
2 s of CPU work on a 500m limit	task	RUNNING	200	2.63	{"exit": 0, "stdout": "wall_seconds 2.38\n", "stderr": "", "seconds": 2.54}
…
memory hog on a 256 MiB limit	task	CRASHED	503	4.52	upstream connect error or disconnect/reset before headers. reset reason: connection termination
memory hog on a 256 MiB limit	revert	SUSPENDED	-	0.43	-
memory hog on a 256 MiB limit	clean-check	RUNNING	200	0.44	{"exit": 0, "stdout": "0\n", "stderr": "", "seconds": 0.11}
```

内存上限是硬止损：申请 640 MiB 内存的命令直接终结了整个沙箱。客户端在 4.52 秒后收到 503，actor 进入 `CRASHED`，随后一次回退就还原出了干净的 actor。

本示例里的 CPU 那一行容易产生误导。那条命令运行一个循环，直到进程自报消耗满 2.0 秒 CPU 时间，但这个时间是在沙箱内部读取的；结果在 500 millicores 上限下它只跑了 2.38 秒就结束了。我们最初误以为 CPU 上限没有限速，后来专门的实测推翻了这一误判。

CPU 上限确实是硬上限。worker 会根据 `cpuMillicores` 向 actor 的 cgroup 写入 CPU 配额，对这个模板而言是每 100 ms 周期限用 50 ms CPU 时间 {{code}}。但处于限流沙箱内的程序读到的自身 CPU 时间偏高，因此示例循环提前停止了，实际完成的单核计算量远不到 2.0 秒。

**我们测得**了第二台 x86 服务器虚拟机（16 vCPU、23 GB）上固定计算量的硬上限表现，每档配额跑三次。在 1000 millicores 下耗时 4.9 到 5.4 秒的固定计算，在 500 millicores 下耗时 12.7 到 13.1 秒，在 250 millicores 下耗时 27.1 到 27.6 秒。在 500 millicores 下，无论 1 线程还是 4 线程，actor 都只用到 0.50 颗宿主机核心。在 250 millicores 下，一次在宿主机上实际只跑了 6.9 秒 CPU 的任务，在沙箱内竟自报消耗了 22 到 24 秒 CPU 时间。完整表格与图表见[WorkerPool](#s-workerpool)。

对工具沙箱而言，这正是你想要的效果：繁忙的命令无法突破 CPU 上限，也不会饿死同一 worker 上的相邻 actor。计量沙箱工作量时，务必用固定计算任务配合墙上时钟，绝不要轻信任务自报的 CPU 时间。

## 回退的代价 {#s-a-tool-sandbox-what-a-revert-costs}

**我们测得**了第二台 x86 服务器虚拟机（16 vCPU、31 GB）上的六次回退。每次 CLI 回退耗时 0.43 到 0.51 秒，回退后的首次请求耗时 0.44 到 0.46 秒（含从黄金快照恢复）。为下一项任务准备一个干净沙箱，总计只需约 1 秒。

这一耗时取决于黄金快照的体积。本示例的 actor 只含一个 Python 进程、不存额外数据。耗时随内存增长的规律见[SuspendActor 与 ResumeActor](#s-suspendactor-and-resumeactor)。

## 示例的局限 {#s-a-tool-sandbox-limits-of-the-demo}

- 该 actor 自身没有鉴权，任何能触达它的调用方都能执行命令。请把它放在你的智能体之后，并为路由器配置严格的入站白名单。
- 我们没有测试无限派生子进程的命令。
- 示例里的镜像源是集群内 HTTP 服务。访问公网包仓库需要配置 `tlsPassthrough` 规则（无需信任根证书包）；只有在网关必须读取请求内容或注入凭据时，才需要 `https` 规则和信任包。
- 这里使用的隔离层是 gVisor，我们没有在 microVM 沙箱类上跑本示例。
- 命令可以向 `/work` 和根文件系统写入数据，直到触及 worker 允许的内存与磁盘空间。我们没有测试磁盘容量上限。

## 投入生产需要改动什么 {#s-a-tool-sandbox-what-to-change-for-production}

为每项任务或每个用户分配独立 actor，用完即删。只有新建 actor 才能绝对确保从黄金快照起步：回退只会回到该 actor 最新的持久化快照，而任务中途一旦被挂起，该任务的中间状态就会被持久化。只要系统中存在任何可能挂起沙箱 actor 的组件，就在每次任务后删除并重建它。换用新名称也能彻底消除残留状态的疑虑。我们没有对比过回退与「删除加重建」的耗时。

在运行第一条命令之前先建好出站策略。没有任何策略的 actor 什么也连不上，这是安全的默认行为。包仓库域名必须写完整域名，且绝不要给同时存放你业务数据的主机开放规则。

```takeaways
- 只为沙箱 actor 所需的每一个目标主机添加一条出站规则，多余的一律不放行。
- 每项任务完成后回退 actor，并核查工作目录是否为空。
- 只要存在挂起可能将任务状态持久化的风险，就改为删除并重建 actor。
- 按最大工具的消耗设定内存上限，并预期超限时 actor 会崩溃。
- 把 `cpuMillicores` 当作硬上限来依赖，并用固定任务加墙上时钟来计量沙箱耗时。
```

Sources: capture/lab/N-demos/tool-sandbox/tasks.tsv, capture/lab/N-demos/tool-sandbox/egress-policy-live.yaml, capture/lab/N-demos/tool-sandbox/lifecycle.log, capture/lab/summary/demos-x86.json, capture/lab/Q-network/n-cpu-limit/40-work.tsv, capture/lab/summary/cpu-limit-x86.json, capture/demos/tool-sandbox/sandbox.py, capture/demos/tool-sandbox/template.yaml, capture/demos/tool-sandbox/run.sh; api/ateapi/v1/ateapi.proto (RevertActor, EgressRule), internal/ocispec/ocispec.go (the CPU quota), docs/reference/sandbox-classes.md and docs/guides/egress-trust-bundle.md at v1.0.0
