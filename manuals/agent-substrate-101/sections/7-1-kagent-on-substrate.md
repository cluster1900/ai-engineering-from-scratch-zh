# Substrate 上的 kagent 1.0

> kagent 将每个 Session 映射为一个 actor，在每轮对话开始时恢复它、结束后立刻挂起，因此每轮在模型耗时之外还要付出约半秒开销，且只保留文件状态。

你安装好 kagent 1.0，并给智能体发送了一条消息。大约一秒后回答就返回了。接着你执行 `kubectl get pods`，却只看到一个 worker Pod，完全找不到你的智能体 Pod。原因在于智能体是一个 actor，在你查看之前 kagent 就已经再次把它挂起了。

读完本节后，你能安装 kagent 1.0、编写构成一个智能体的三个对象，并预估单轮对话的耗时开销。你也能说明 kagent 快照保留了哪些内容，以及智能体能够访问哪些主机。

我们测试的是 kagent v1.0.0。kagent v1.0.1 在我们实验当天（2026-11-12）发布，我们没有测试该版本。我们一共跑了两轮实验。第一轮使用集群内的模拟模型服务器，所得时间排除了模型推理耗时，反映的是 Substrate 本身的开销。第二轮则使用运行在 CPU 上的小型开源模型。下面“接入真实模型的单轮对话”一小节报告第二轮结果，本节其余所有数字均来自第一轮。

## 我们实际执行的安装流程 {#s-kagent-on-substrate-the-install-as-we-ran-it}

官方文档中的 CLI 安装路径无需任何修补就能一次跑通。我们使用基于 Kubernetes 1.37 的 kind 集群，只跑了一条安装命令。我们没有看到任何 kagent v1.0.0 文档强制要求该 Kubernetes 版本，我们也没有测试其他版本。

| 步骤 | 秒数 |
|---|---|
| `kind create cluster --name kagent --image kindest/node:v1.37.0` | 26.1 |
| 下载 kagent CLI v1.0.0 | 5.5 |
| `kagent --config kagent-config.yaml install --namespace kagent` | 216.1 |

**我们测量了**每一步的耗时（各一次），环境为第二台 x86 服务器虚拟机（16 vCPU，31 GB）。安装命令耗时 216 s，退出码为 0。

安装命令读取一份很小的配置文件。

```listing
title: 我们使用的安装程序配置
source: capture/lab/K-kagent/install/kagent-config.yaml
lang: yaml
note: 完整文件。其中引用的 values 文件只包含一项设置，即在 config.server 下将 grpcReflection 设为 true。
---
install:
  kagent:
    valuesFiles: [kagent-values.yaml]
```

kagent 不会复用你事先安装好的 Substrate。它会用名为 `ghcr.io/kagent-dev/substrate/*:v1.0.0` 的镜像安装自己的 Substrate 发行版。这次安装一共创建了六个 Helm release：`kagent-crds`、`substrate-crds`、`substrate-podcert`、`substrate-atelet`、`substrate` 和 `kagent`。在该发行版中，`atenet-router` 和 `atenet-egress` 各自运行一个 agentgateway v1.7.0 容器，不包含 Envoy。

这些 Substrate chart 并不在 kagent 仓库里，安装程序是从 kagent 项目的 chart 仓库拉取它们的。kagent 代码基于 kagent 自己维护的 Substrate v1.0.0 仓库构建 {{kagent}}。安装程序还会写入四个改变集群默认行为的 Substrate 配置值 {{kagent}}。

| kagent 安装程序的设置 | 效果 |
|---|---|
| 预览特性 `PerTemplateSnapshotLocation` 与 `GoldenEgressPolicy` | 两者均为开启状态。普通的 `ate-setup` 安装默认关闭它们。 |
| 两个引导所有者（bootstrap owner）：kagent controller 身份与 `ate-client` | kagent controller 像 `kubectl ate` 一样拥有整套安装的全部权限。 |
| router 的入站允许列表：kagent controller 的 SPIFFE ID | 只有 kagent controller 能向 actor 发送请求。`ate-setup` 安装中的 `atenet-client` 身份不在列表里。 |
| 凭证提供方的命名空间策略：atespace `kagent` 映射到命名空间 `kagent` | `kagent` atespace 中的 actor 可以获取 `kagent` 命名空间下的 Secret。 |

安装程序创建了一个名为 `kagent-default` 的 WorkerPool，包含一个 worker Pod，但没有创建默认 Harness。如果你看到有建议让你选择名为 `kagent-default` 的 Harness，那针对的是更新的构建版本。在 v1.0.0 中，你必须自己编写 Harness。

## 你需要编写的三个对象 {#s-kagent-on-substrate-the-three-objects-you-write}

在 v1.0.0 中，一个智能体由 `api.kagent.dev/v1alpha3` API 组下的三个 Kubernetes 对象构成。使用 `kagent.dev` 组的 YAML 属于 1.0 之前的旧格式，无法应用。

```listing
title: 我们实验中使用的 Harness、AgentTemplate 与 Agent
source: capture/lab/K-kagent/agent/lab-agent.yaml
lang: yaml
note: 这三个对象上方的 ModelConfig 已截去，它指向模拟模型服务器。
---
…
apiVersion: api.kagent.dev/v1alpha3
kind: Harness
metadata:
  name: lab-harness
  namespace: kagent
spec:
  kagent: {}
  substrate:
    workerPoolRef:
      name: kagent-default
    snapshotPolicy:
      location: s3://ate-snapshots/kagent/
---
apiVersion: api.kagent.dev/v1alpha3
kind: AgentTemplate
metadata:
  name: lab-template
  namespace: kagent
spec:
  description: Lab agent that runs shell commands for the Substrate manual experiments
  modelConfig:
    name: mock-model
  systemPrompt: You are a lab agent. Use the bash tool when the user asks you to run a command.
---
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: lab-agent
  namespace: kagent
spec:
  template:
    ref:
      name: lab-template
  harnessRef:
    name: lab-harness
```

**Harness：** 执行智能体的运行时，同时声明所使用的 WorkerPool 和快照存放位置。`kagent: {}` 选择 kagent 内置引擎，其他可选类型包括 `codex`、`claude` 和 `byo`。`codex` 和 `claude` 两种 Harness 计划在下一版中测试。

**AgentTemplate：** 定义模型、提示词和工具，不包含任何 Substrate 字段。

**Agent：** 将一个 AgentTemplate 与一个 Harness 绑定在一起。kagent 会通过 Substrate API 将这一配对的每个修订版编译为一个 ActorTemplate {{kagent}}。我们这次生成的是 `lab-agent-7f643ac37f02`。

应用清单约 24 s 后，该 Agent 进入 `Ready` 状态，其中黄金快照构建占了 9.84 s。Substrate 没有 Actor CRD，也没有 ActorTemplate CRD，因此 `kubectl get` 看不到这两个对象，需要使用 `kubectl ate`。

## 一个 Session 就是一个 Actor {#s-kagent-on-substrate-one-session-is-one-actor}

**Session：** 与某个 Agent 的一次对话。kagent 会为它在 `kagent` atespace 中创建一个名为 `session-<uuid>` 的 actor。这个 atespace 的名称与 Agent 所在的 Kubernetes 命名空间相同。

actor 创建后处于 `ACTOR_STATE_SUSPENDED` 状态，kagent 不会主动恢复它，而是等到第一条消息到达时再触发恢复。在 20 次创建中，新建一个 Session 的中位耗时为 0.39 s。

```figure
id: fig-7-1
kind: sequence
title: 一轮录得的 kagent 对话，从发出消息到收到回复
claim: 每一轮对话都会通过 router 恢复 Session actor，任务一完成 kagent 便调用 SuspendActor.
caption: 从上往下读。每条生命线上方的图标代表对应参与方，并附带所属项目的标识。左列为一次实录对话中各步骤相对发出消息的时间。琥珀色箭头表示状态转换。所用模型为模拟服务器。 From capture/lab/K-kagent/latency/timings.tsv, capture/lab/K-kagent/latency/server-times.tsv, capture/lab/K-kagent/logs/actor-state-changes.tsv, and capture/lab/summary/kagent-turns-x86.json.
```

`ate-api-server` 的日志清晰记录了这个循环。下面几行对应同一个 Session：一次创建，随后是间隔 4 s 的两轮对话。

```listing
title: 状态日志中的单个 Session：创建与两轮对话
source: capture/lab/K-kagent/logs/actor-state-changes.tsv
lang: text
note: 各列依次为时间、actor 名称、操作与新状态。
---
2026-11-12T10:20:35.633350007Z	session-01a1cf46-0786-748f-ad16-cc3bb0e1f2e1	create	suspended
2026-11-12T10:20:36.067645235Z	session-01a1cf46-0786-748f-ad16-cc3bb0e1f2e1	resume	resuming
2026-11-12T10:20:36.485975028Z	session-01a1cf46-0786-748f-ad16-cc3bb0e1f2e1	resume	running
2026-11-12T10:20:36.862693911Z	session-01a1cf46-0786-748f-ad16-cc3bb0e1f2e1	suspend	suspending
2026-11-12T10:20:36.995534634Z	session-01a1cf46-0786-748f-ad16-cc3bb0e1f2e1	suspend	suspended
2026-11-12T10:20:41.387075902Z	session-01a1cf46-0786-748f-ad16-cc3bb0e1f2e1	resume	resuming
2026-11-12T10:20:41.796382831Z	session-01a1cf46-0786-748f-ad16-cc3bb0e1f2e1	resume	running
2026-11-12T10:20:42.143125306Z	session-01a1cf46-0786-748f-ad16-cc3bb0e1f2e1	suspend	suspending
2026-11-12T10:20:42.270402046Z	session-01a1cf46-0786-748f-ad16-cc3bb0e1f2e1	suspend	suspended
```

我们运行中的全部 98 轮对话都遵循同一模式：恢复、运行、挂起。正如[SuspendActor 与 ResumeActor](#s-suspendactor-and-resumeactor)所示，Substrate 自己不会挂起空闲 actor，而是由 kagent 在每轮结束后替你执行这项工作。

## 单轮对话的开销 {#s-kagent-on-substrate-what-one-turn-costs}

```figure
id: fig-7-1b
kind: chart
title: kagent 运行中每一次恢复、挂起与对话轮次耗时
claim: 紧随上一轮且无间隔的对话耗时与间隔 4 s 的对话相同，因为每一轮都会重新恢复 actor.
caption: 每个圆点代表一次运行，每一列按从快到慢排序。黑线表示中位数。琥珀色列对应一轮对话内的两次状态切换。梅红色列表示 kagent 报告的整轮耗时。 From capture/lab/summary/kagent-turns-x86.json.
```

**我们测量了**同台第二台 x86 服务器虚拟机（16 vCPU，31 GB）上使用模拟模型时的 98 轮对话。恢复的中位耗时为 0.380 s（范围 0.216 到 0.542 s）。99 次挂起的中位耗时为 0.142 s（范围 0.120 到 0.398 s）。在间隔 4 s 的 20 轮对话中，整轮在集群内的中位耗时为 0.726 s，在客户端测得的中位耗时为 1.224 s。

不存在所谓的“热轮次”。连续无间隔发送的 20 轮对话中位耗时为 0.738 s，与间隔 4 s 的 0.726 s 几乎一致。沙箱内读到的 `uptime` 在每一轮里都是 0.6 到 0.9 s。也就是说，每一轮都要付出大约 0.52 s 的恢复与挂起成本，接入真实模型后还要叠加模型耗时。下一小节会同时测量两者。

仅文件快照的恢复之所以这么快，完全是因为 kagent harness 自身启动极快。每次此类恢复实际上都是重新启动容器镜像。我们在同台虚拟机上、第 9 部分演示集群中用相同保真度运行了一个 Python 智能体，它在挂起后每轮恢复都需要 4.5 到 5.1 s。[快照保真度](#s-snapshot-fidelity-and-where-a-snapshot-lives)一节对不同情况做了详细比较。

在 98 轮对话中，有 1 轮（第一个 Session 的第 3 轮）耗时 6.56 s，其中在进入恢复前出现了 5.5 s 的空档。我们未能查明原因。

## 接入真实模型的单轮对话 {#s-kagent-on-substrate-a-turn-with-a-real-model}

模拟模型会瞬间返回，从而掩盖了真实对话中占比最大的部分。于是我们在同一集群上接入真实模型重新跑了一次。所用模型为两种尺寸的开源模型 `qwen2.5`，模型服务器是运行在虚拟机容器内的 Ollama 0.40.16，分配 12 个 CPU，一次处理一条请求，无 GPU。

| 模型 | 大小 | 每秒生成 token 数（5 次请求） | 正确发起工具调用（10 次请求） |
|---|---|---|---|
| `qwen2.5:3b` | 1.9 GB | 中位数 7.1，范围 6.9 到 7.3 | 10/10 |
| `qwen2.5:1.5b` | 986 MB | 中位数 13.9，范围 13.1 到 14.3 | 9/10 |

这是慢速硬件上的小型模型，之所以选它是因为服务器的两块显卡当时正被另一支团队占用。换用 GPU 上的模型或托管模型 API，模型耗时会有很大不同。请把下面的模型秒数仅当作我们这台机器的读数，而 Substrate 自身的秒数不依赖模型。

每轮对话都要求智能体调用 `bash` 工具执行一条命令并汇报一个数字。因此一轮对话包含两次模型请求：第一次返回工具调用，第二次读取执行结果。

```figure
id: fig-7-1d
kind: chart
title: CPU 上运行小型真实模型时的每一轮 kagent 对话
claim: 在每一轮正常完成的对话中模型耗时约占九成，且 50 轮中有 1 轮未能结束.
caption: 每根柱子代表一轮对话，按运行顺序排列。梅红色部分是该轮中模型请求的耗时。琥珀色部分是其余开销，包含恢复与挂起。玫瑰色柱子表示未能结束的对话轮次或排在它后面等待的轮次，两者均在图表顶部截断。 From capture/lab/summary/kagent-model-x86.json.
```

**我们测量了**同台第二台 x86 服务器虚拟机（16 vCPU，31 GB）上的 50 轮对话。每个模型各自跑了一个 Session 内的连续 20 轮，以及 5 个新 Session 的首轮。

| 测试序列 | 轮次 | 已完成 | 客户端整轮耗时 | 模型请求 | 恢复 | 挂起 | 模型占比 |
|---|---|---|---|---|---|---|---|
| 3b，单个 Session | 20 | 20 | 中位数 17.1 s，范围 11.8 到 19.2 | 15.9 s | 0.46 s | 0.24 s | 0.93 |
| 3b，新 Session 首轮 | 5 | 5 | 中位数 14.4 s，范围 13.4 到 16.4 | 13.0 s | 0.45 s | 0.17 s | 0.92 |
| 1.5b，单个 Session | 20 | 20 | 中位数 11.0 s，范围 10.0 到 19.7 | 9.8 s | 0.47 s | 0.23 s | 0.89 |
| 1.5b，新 Session 首轮 | 5 | 4 | 3 轮正常对话为 12.2、13.2 和 13.4 s | 7.2 到 12.3 s | 0.46 s | 0.16 s | 见下文 |

全部 49 轮已完成的对话依然保持“恢复、运行、挂起”的形态。恢复与挂起合计耗时约 0.7 s，与使用模拟模型时接近。客户端整轮耗时从 1.2 s 增长到了 11 到 17 s，差值几乎全来自模型。恢复与挂起两列取自 `ate-api-server` 日志；两个 20 轮序列的最后一轮在保存的日志中缺少恢复记录，因此这两个中位数基于 19 个样本计算。

1.5b 序列中有 3 轮发出了三次模型请求而非两次，另有 2 轮出现了大约 5 s 既不属于模型也不属于 Substrate 的耗时，我们未能查明原因。

### 一轮未能结束的对话 {#s-kagent-on-substrate-one-turn-did-not-end}

在 1.5b 序列的第三个新 Session 中，模型停不下来了。请求开始 7 分 40 s 后我们重启了模型服务器，此时它已经生成了 2,800 个 token。kagent CLI 在 300.13 s 后因 `context deadline exceeded` 放弃并带着退出码 1 退出。

在客户端放弃之前，没有任何机制中止这一轮。对话进行到第 193 s 时，该 Session actor 依然处于 `ACTOR_STATE_RUNNING`，全程占着自己的 worker CPU。由于模型服务器一次只处理一条请求，下一轮对话被迫排在这条失控请求后面等待，直到 189.8 s 后才完成。

这只是小模型上发生的一次事件，大模型失控的概率会更低，但事故代价并不取决于模型大小。等待模型的 actor 处于 `RUNNING` 状态，而 kagent 只有在整轮结束后才会挂起它。默认情况下没有任何设置限制单轮对话时长。ModelConfig 中有两个字段可以做到这一点，我们在后续实验中分别测试了它们。

### 限制单轮对话的两个配置项 {#s-kagent-on-substrate-two-settings-that-bound-a-turn}

kagent v1.0.0 的 ModelConfig 在 `spec.openAI` 下为此提供了三个字段：`maxTokens`、`maxCompletionTokens` 和 `timeout` {{kagent}}。`timeout` 单位为秒，对应调用模型的 HTTP 客户端超时时间。两个 token 上限字段互斥。Agent、AgentTemplate 和 Harness 上都没有限制单轮秒数或模型调用次数的字段。kagent CLI 提供 `--timeout`，默认 5 分钟。

```listing
title: 各自配置了一种上限的两个 ModelConfig 对象
source: capture/lab/W-ax-kagent-2/10-kagent-bound/01-bounded.yaml
lang: yaml
note: 使用这两个 ModelConfig 的 AgentTemplate 与 Agent 对象已截去。
---
apiVersion: api.kagent.dev/v1alpha3
kind: ModelConfig
metadata: {name: w-tok, namespace: kagent}
spec:
  provider: OpenAI
  model: qwen2.5:1.5b
  apiKeySecret: kagent-openai
  apiKeySecretKey: OPENAI_API_KEY
  stream: true
  openAI:
    baseUrl: http://ollama.kagent.svc.cluster.local:11434/v1
    maxTokens: 128
…
apiVersion: api.kagent.dev/v1alpha3
kind: ModelConfig
metadata: {name: w-time, namespace: kagent}
spec:
  provider: OpenAI
  model: qwen2.5:1.5b
  apiKeySecret: kagent-openai
  apiKeySecretKey: OPENAI_API_KEY
  stream: true
  openAI:
    baseUrl: http://ollama.kagent.svc.cluster.local:11434/v1
    timeout: 20
```

我们最初尝试重现失控，但未能复发。在不设上限的 1.5b 智能体上，10 个新 Session 的首轮全部正常结束，耗时 5.9 到 11.5 s。于是我们改用一条要求逐行输出数字 1 到 3000 的提示词来强制拉长回答。将该提示词直接发给模型服务器时，直到 75 s 请求被切断它仍在持续输出。早先尝试过让模型重复同一个词 5000 次，结果 7/7 轮模型都自行停了下来。

**我们测量了**重启同台第二台 x86 服务器虚拟机（16 vCPU，31 GB）后的下表各组配置。每一轮都是使用 1.5b 模型与数数提示词的新 Session 首轮。

| 配置 | 轮次 | 结果 | 客户端整轮耗时 | 事后的 actor 与模型状态 |
|---|---|---|---|---|
| `maxTokens: 128` | 3 | `TASK_STATE_COMPLETED`，输出 128 个 token，回答截断在数字 46 | 15.6、19.0 和 19.4 s | 每轮结束后均转为 `ACTOR_STATE_SUSPENDED` |
| `timeout: 20` | 3 | `TASK_STATE_FAILED`，CLI 以退出码 1 结束 | 20.8、20.9 和 21.2 s | 5 s 后转为 `ACTOR_STATE_SUSPENDED`，模型服务器 CPU 降至 0% |
| 不设上限，仅在 CLI 传 `--timeout 60s` | 1 | CLI 在 60.12 s 后以 `context deadline exceeded` 退出 | 未结束 | 240 s 内全部 8 次采样均为 `ACTOR_STATE_RUNNING`，模型服务器 CPU 保持约 1,200% |

配置 `timeout: 20` 时，任务报错为 `llm error response (code STREAM_ERROR): "context deadline exceeded (Client.Timeout or context cancellation while reading body)"`。模型服务器记录这三次请求都在 19.9 s 时结束。该 Session 仍然可用：我们在其中一个 Session 上接着发起下一轮对话，一次尝试就在 17.1 s 内顺利完成。

这两种限制都没有破坏正常的工具调用轮次。配置 `maxTokens: 128` 时，5/5 轮工具对话完成，耗时 5.5 到 8.0 s。配置 `timeout: 20` 时，5/5 轮完成，耗时 5.8 到 12.1 s。在我们较慢的模型服务器上，12.1 s 的工具对话已经接近 20 s 的上限，所以请根据自身模型的推理速度来定秒数。

不设上限那一行揭示了客户端超时做不到的事。CLI 放弃之后，模型请求继续跑了 10 分 10 s，直到我们重启模型服务器才停下来。期间另一个新 Session 的对话排在后面等待，最终在 300.13 s 撞上 CLI 默认超时。往第一个 Session 再发第二轮消息，则在 0.13 s 后返回 `resource conflict`。客户端超时只会停掉客户端，既不会终止模型调用，也不会挂起 actor。

我们尚未在设置上限的情况下撞见模型自发失控。该场景以及 `maxCompletionTokens` 留待下一版验证。

**我们的立场：** 为每个 ModelConfig 都设置 `timeout`，因为它还能终结卡死的模型调用。如果对你的用户而言，截断的回答好过直接失败，请再补上 `maxTokens`。不要把客户端超时当作保护边界。接着要核算同一时刻可能有多少个 Session 在等待模型，因为每个等待中的 Session 都会占住 worker 的 1 个 CPU。下面关于并发对话轮次的小节会给出相应算法。

## 快照保留了什么 {#s-kagent-on-substrate-what-the-snapshot-keeps}

kagent 向 Substrate 请求的是仅文件保真度 `SNAPSHOT_FIDELITY_VOLUMES`，并且使用同步挂起模式 {{kagent}}。因此，在这一轮对话返回之前，快照就已经写入对象存储。它只保留 `/data` 目录，其余一概不留。

在第 1 轮对话中，我们的智能体在 `/data` 下写了一个文件，在 `/tmp` 下写了一个文件，并启动了一个后台 `sleep` 进程。第 2 轮对话随后检查这三样东西。

```listing
title: 经历一次挂起与一次恢复后第 2 轮看到的状态
source: capture/lab/K-kagent/session1/turn2.out
lang: text
note: 其余输出（环境变量与挂载点）已截去。
---
note=hello-from-turn1
scratch=cat: can't open '/tmp/scratch.txt': No such file or directory
bg=
uptime=0.74
PID   ELAPSED COMMAND
    1  0:01   /app
…
```

`/data` 下的文件留了下来，`/tmp` 下的文件和后台进程都消失了，PID 1 也成了一个全新进程。请把下一轮需要保留的一切都写进 `/data`。[快照保真度](#s-snapshot-fidelity-and-where-a-snapshot-lives)一节将这种模式与内存快照做了对比。

## kagent 写入的三条出站规则 {#s-kagent-on-substrate-the-three-egress-rules-that-kagent-writes}

kagent 通过 Substrate API 直接为每个 actor 写入一条出站策略。我们的集群里根本没有任何 Kubernetes `EgressPolicy` 对象。

```listing
title: 单个 Session actor 的出站策略
source: capture/lab/K-kagent/session1/egress-policy-actor.yaml
lang: yaml
note: rules 上方的 CLI 警告与元数据已截去。
---
…
rules:
- http:
    effects:
      replaceHeaders:
      - actorJwt:
          audiences:
          - kagent-runtime
          expirationSeconds: "300"
        header: authorization
        prefix: 'Bearer '
    hostnames:
    - kagent-controller.kagent.svc.cluster.local
    ports:
      numbers:
      - 8083
- http:
    effects:
      replaceHeaders:
      - credentialUri: ate-secret://k8s.io/default/kagent/kagent-openai/OPENAI_API_KEY
        header: authorization
        prefix: 'Bearer '
    hostnames:
    - mock-llm.kagent.svc.cluster.local
    ports:
      numbers:
      - 8080
- https:
    hostnames:
    - api.openai.com
    ports:
      numbers:
      - 443
```

1. 8083 端口上的 kagent controller。网关用面向 `kagent-runtime` 受众的 [Actor JWT](#s-actor-jwts) 替换 `authorization` 请求头。
2. ModelConfig 所指向的模型主机。网关用 Kubernetes Secret 中的值替换 `authorization` 请求头，机制详见[凭证注入](#s-credential-injection)。
3. 443 端口上的 `api.openai.com`。kagent 会为每个 OpenAI ModelConfig 添加这条规则，哪怕模型实际部署在别的主机上 {{kagent}}。

actor 从未接触过真实密钥。它的环境变量中只放着 `OPENAI_API_KEY=kagent-credential-injected`，而模拟模型在全部 10 次调用中都收到了真实值。

这里的密钥轮换比 Envoy 上要慢。因为网关 agentgateway v1.7.0 会将每份拉取到的凭证缓存 300 秒，所以修改后的 Secret 最多需要 5 分钟才能应用到模型调用上 {{agentgateway}}。我们在上游 Substrate 的 agentgateway 数据面上实测了这一延迟（未在 kagent 集群内复测）：三次 Secret 变更分别在 280.5、200.9 和 100.6 s 后送达上游，且没有请求失败。详情见[凭证注入](#s-credential-injection)。

除此之外的所有目标一律被拒绝。访问 `example.com` 在 DNS 解析阶段失败；访问 IP 地址 `1.1.1.1` 返回 403；使用短域名 `mock-llm.kagent` 同样返回 403，只有完整域名 `mock-llm.kagent.svc.cluster.local` 才返回 200。请务必向 kagent 提供模型和工具主机的完整 DNS 名称。

## 单个 worker 上的并发对话轮次 {#s-kagent-on-substrate-parallel-turns-on-one-worker}

安装程序创建的 worker Pod 没有设置资源上限，因此它直接上报整个节点的容量：16,000 毫核。每个 actor 预留 1 个 CPU，所以这个 worker 同一时刻最多只能运行 16 个 actor。

**我们测量了**同台 x86 服务器虚拟机上单个 worker 的并发表现。同时发起 8 轮对话全部完成，耗时 2.47 到 3.57 s。同时发起 24 轮对话同样全部完成，耗时 4.25 到 7.85 s。期间 worker 上显示 16 个 actor 正在运行，其余 8 轮在排队等待。具体容量算术见[规划 WorkerPool 容量](#s-sizing-a-pool)。

```figure
id: fig-7-1c
kind: chart
title: 单个 worker 上同时发起 8 轮与 24 轮 kagent 对话
claim: 24 轮并发对话中有 16 轮在 5.45 s 内结束，其余 8 轮因等待空闲 CPU 最多晚 2.4 s 才完成.
caption: 每个圆点代表一轮对话，按客户端耗时排序。紫罗兰色区域标出在 worker 跑满 16 个 actor 时排队等待的轮次。虚线表示单轮独立运行时的耗时。 From capture/lab/summary/kagent-turns-x86.json and capture/lab/K-kagent/parallel/workers-during.txt.
```

## CLI 端口转发冲突 {#s-kagent-on-substrate-the-cli-port-forward-collision}

kagent CLI 每次调用都会自己开一条到 8083 端口的端口转发。我们同时启动 8 次 CLI 调用时，有 5 次失败了。

```listing
title: 抢占端口失败的一次 kagent CLI 调用
source: capture/lab/K-kagent/latency/D-par-2.err
lang: text
note: 第二条监听错误及后续两行已截去。
---
Error: connect to kagent gateway: kubectl port-forward exited before the server became ready (kubectl: Unable to listen on port 8083: … bind: address already in use …
```

请自己提前起一条指向 controller 的常驻 `kubectl port-forward`，并让所有 CLI 调用都连向它。使用常驻端口转发后，创建一次 Session 的中位耗时从 0.39 s 降到了 0.17 s。

```takeaways
- 在新集群上安装 kagent，因为它会安装自己的 Substrate 发行版。
- 在 v1.0.0 中请自行编写 Harness。
- 把下一轮对话需要保留的所有文件都写入 `/data`。
- 在每轮对话的模型耗时之外，预留约 0.5 s 的恢复与挂起开销。
- 在 ModelConfig 上配置 `timeout` 和 `maxTokens`，因为默认没有任何单轮限制。
- 为模型与工具主机配置完整的 DNS 名称。
- 并发调用 CLI 时，保持一条常驻的端口转发。
```

Sources: capture/lab/summary/demos-x86.json, capture/lab/K-kagent/install/steps.tsv, capture/lab/K-kagent/install/commands.log, capture/lab/K-kagent/install/40-kagent-install.log, capture/lab/K-kagent/inventory/images.tsv, capture/lab/K-kagent/inventory/helm-list.yaml, capture/lab/K-kagent/inventory/workerpools.yaml, capture/lab/K-kagent/agent/lab-agent.yaml, capture/lab/K-kagent/agent/objects.txt, capture/lab/K-kagent/agent/agent-conditions.trace, capture/lab/K-kagent/logs/actor-state-changes.tsv, capture/lab/summary/kagent-turns-x86.json, capture/lab/summary/install-steps.json, capture/lab/K-kagent/latency/timings.tsv, capture/lab/K-kagent/latency/server-times.tsv, capture/lab/K-kagent/latency/D-par-2.err, capture/lab/K-kagent/session1/turn2.out, capture/lab/K-kagent/session1/timings.tsv, capture/lab/K-kagent/session1/egress-policy-actor.yaml, capture/lab/K-kagent/session1/k8s-egresspolicies.yaml, capture/lab/K-kagent/session1/turn5-egress.out, capture/lab/K-kagent/session1/mock.log, capture/lab/K-kagent/parallel/timings.tsv, capture/lab/K-kagent/parallel/workers-during.txt; capture/lab/summary/kagent-model-x86.json; capture/lab/S-ax-model/10-model/10-bench.tsv, 06-list.txt, 02-image.txt, 12-ollama-ps.txt; capture/lab/S-ax-model/20-kagent/01-real-model.yaml, 04-ready.txt; capture/lab/S-ax-model/20-kagent/loop/per-turn.tsv, summary.txt, timings.tsv, events.log, prompt.txt, ollama.excerpt.log, ate-api.log, C-1p5b-first-3.err, stuck-turn-01-time.txt, stuck-turn-02-actor.yaml, stuck-turn-05-ollama-runaway.log, stuck-turn-06-restart-note.txt; capture/lab/S-ax-model/_scripts/s01-model.sh, s11-kagent-loop.sh, s12-kagent-analyze.py; capture/lab/summary/kagent-bound-x86.json; capture/lab/W-ax-kagent-2/10-kagent-bound/01-bounded.yaml, 00-explain-maxTokens.txt, 00-explain-maxCompletionTokens.txt, 00-explain-timeout.txt, 00-explain-agent-spec.txt, 00-explain-agenttemplate-spec.txt, events.log; capture/lab/W-ax-kagent-2/11-long-prompt/results.tsv; capture/lab/W-ax-kagent-2/12-kagent-bound-long/events.log, timings.tsv, ollama-gin.log, T-tok-count-1.json, U-time-count-1.json, U-time-count-1.after.log, F-free-count-1.after.log, prompt-count.txt; capture/lab/W-ax-kagent-2/_scripts/w10-kagent-bound.sh, w12-kagent-bound2.sh; kagent v1.0.0 source: go/api/v1alpha3 (Harness, AgentTemplate, Agent, and modelconfig_types.go for maxTokens, maxCompletionTokens, and timeout), go/core/internal/substrate (client.go, actor_template.go), go/core/internal/controller/translator, go/core/pkg/install/charts.go, go/core/pkg/install/plan.go (the Substrate values), go/core/pkg/config/defaults.go (the chart registry), go/go.mod; kagent docs/architecture/runtime-and-lifecycle.md at v1.0.0; agentgateway v1.7.0 crates/agentgateway/src/http/substrate/egress.rs (the credential cache).
