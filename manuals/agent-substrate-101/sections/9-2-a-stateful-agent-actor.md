# 有状态的智能体 actor

> 把每一轮对话写入持久化目录的智能体，在两种快照保真度下都能保住对话记录，而保真度决定了它还能保住什么以及恢复有多快。

你有一个调用模型并维护对话历史的智能体。你想为每个用户跑一个独立副本，又不想在用户阅读回复时继续为一个空闲 Pod 付费。决定你设计方案的问题其实很简单：挂起之后，智能体还记得什么？

读完本节后，你能构建一个跨挂起保留对话记录的智能体 actor。你还能根据实测开销选择快照保真度，并让智能体在不持有真实密钥的前提下使用模型密钥。

## 智能体实现 {#s-a-stateful-agent-actor-the-agent}

示例智能体是一个仅 100 行、零外部依赖的 Python 文件。它暴露三个路径，每次处理一轮对话。

- `POST /chat` 将你的消息加入对话、调用模型，并保存双方消息。
- `POST /note` 把一段文本存入 Python 变量以及 `/tmp` 下的一个临时文件，不写入任何持久化位置。
- `GET /history` 返回对话历史以及关于进程状态的五项信息。

智能体在两个地方保存对话：一个是进程内存里的列表，另一个是 `/data` 目录下的 SQLite 文件，模板将 `/data` 挂载为持久化目录。进程启动时会从文件加载列表。

```python
def stored_turns():
    with database() as connection:
        return [{"role": role, "content": content}
                for role, content in connection.execute("select role, content from turns order by n")]


memory = stored_turns()
rehydrated = len(memory)
```

启动时的这一次加载就是全部设计所在：即使进程以空内存重新启动，也能从持久化目录找回过去的对话。完整源码位于[有状态智能体目录](manuals/agent-substrate-101/capture/demos/stateful-agent)。

```figure
id: fig-9-2
kind: comparison
title: 两种快照保真度下，智能体在挂起之后各自保留了什么
claim: 两种保真度下对话记录都回来了，但内存便签、/tmp 下的文件以及进程本身只有在内存保真度下才得以保留.
caption: 将两列视作同一个智能体在首次挂起后的状态。绿色行得以保留，玫瑰红行已消失。数值来自两次录制会话。 From capture/lab/N-demos/stateful-agent/session-memory.tsv and session-volumes.tsv.
```

## 模型密钥 {#s-a-stateful-agent-actor-the-model-key}

智能体在 `Authorization` 请求头里只发送占位文本 `Bearer placeholder`，自身不持有任何其他密钥。真实密钥存放在 actor 无权读取的命名空间的 Kubernetes Secret 中，由出站网关在流量离开集群时替换请求头。

```listing
title: API 中存储的智能体 actor 出站策略
source: capture/lab/N-demos/stateful-agent/egress-policy-memory-live.yaml
lang: yaml
note: 仅展示规则部分，上方的元数据行已删节。
---
…
rules:
- http:
    effects:
      replaceHeaders:
      - credentialUri: ate-secret://k8s.io/default/demo-agent-secrets/model-key/token
        header: Authorization
        prefix: 'Bearer '
    hostnames:
    - mock-llm.demo-agent.svc.cluster.local
    ports:
      numbers:
      - 80
```

本示例里的模型是集群内的一个模拟服务，而非真实大模型。它根据收到的消息作答，并回报自己收到了哪把密钥。在两次会话全部 16 次模型调用中，它回报的都是真实密钥。凭据注入的原理与限制见[凭据注入](#s-credential-injection)。

## 两次会话，两种保真度各跑一次 {#s-a-stateful-agent-actor-two-sessions-one-for-each-fidelity}

我们将同一个模板创建了两份：一份指定 `SNAPSHOT_FIDELITY_MEMORY`，另一份指定 `SNAPSHOT_FIDELITY_VOLUMES`。每次会话先进行两轮对话并写入一条便签，随后重复三轮「挂起、发一轮对话、再发一轮对话」。

```listing
title: 内存保真度下的会话记录
source: capture/lab/N-demos/stateful-agent/session-memory.tsv
lang: text
note: 包含表头、前三步以及首次挂起后的两轮对话。响应文本在标记处截断。
---
step	http	seconds	reply
turn 1, new actor	200	0.584397	{"reply": "turn 1: you said 'my name is Ada'. Your first message was 'my name is Ada'. Gateway sent the real key.", "memory_turns": 2, "db_turns": 2, "rehydrated_from_db": 0, "note": null, "scratch_file": false, "proces …
note, memory only	200	0.072225	{"memory_turns": 2, "db_turns": 2, "rehydrated_from_db": 0, "note": "remember the number 42", "scratch_file": true, "process_age_s": 10.8}
turn 2, warm	200	0.112794	{"reply": "turn 2: you said 'what is my name'. Your first message was 'my name is Ada'. Gateway sent the real key.", "memory_turns": 4, "db_turns": 4, "rehydrated_from_db": 0, "note": "remember the number 42", "scratch_file" …
turn 3, after suspend 1	200	0.297402	{"reply": "turn 3: you said 'message after suspend 1'. Your first message was 'my name is Ada'. Gateway sent the real key.", "memory_turns": 6, "db_turns": 6, "rehydrated_from_db": 0, "note": "remember the number …
turn 3b, warm	200	0.101483	{"reply": "turn 4: you said 'warm message 1'. Your first message was 'my name is Ada'. Gateway sent the real key.", "memory_turns": 8, "db_turns": 8, "rehydrated_from_db": 0, "note": "remember the number 42", "scratch_file" …
```

在内存保真度下，挂起再恢复后智能体仍是同一个进程：便签还在，`/tmp` 下的文件还在，`process_age_s` 继续累加。智能体没有从 SQLite 重新加载任何数据，因为它根本没有重启。

```listing
title: 卷保真度下的会话记录
source: capture/lab/N-demos/stateful-agent/session-volumes.tsv
lang: text
note: 包含表头、前三步以及首次挂起后的两轮对话。响应文本在标记处截断。
---
step	http	seconds	reply
turn 1, new actor	200	5.083124	{"reply": "turn 1: you said 'my name is Ada'. Your first message was 'my name is Ada'. Gateway sent the real key.", "memory_turns": 2, "db_turns": 2, "rehydrated_from_db": 0, "note": null, "scratch_file": false, "proces …
note, memory only	200	0.068069	{"memory_turns": 2, "db_turns": 2, "rehydrated_from_db": 0, "note": "remember the number 42", "scratch_file": true, "process_age_s": 0.4}
turn 2, warm	200	0.096986	{"reply": "turn 2: you said 'what is my name'. Your first message was 'my name is Ada'. Gateway sent the real key.", "memory_turns": 4, "db_turns": 4, "rehydrated_from_db": 0, "note": "remember the number 42", "scratch_file" …
turn 3, after suspend 1	200	5.059144	{"reply": "turn 3: you said 'message after suspend 1'. Your first message was 'my name is Ada'. Gateway sent the real key.", "memory_turns": 6, "db_turns": 6, "rehydrated_from_db": 4, "note": null, "scratch_file": …
turn 3b, warm	200	0.093130	{"reply": "turn 4: you said 'warm message 1'. Your first message was 'my name is Ada'. Gateway sent the real key.", "memory_turns": 8, "db_turns": 8, "rehydrated_from_db": 4, "note": null, "scratch_file": false, "process_ag …
```

在卷保真度下，每次挂起之后智能体都是一个全新启动的进程，响应时存活时间只有 0.3 秒。便签和临时文件全部消失。但对话历史完整无缺，因为新进程从 SQLite 重新加载了四条历史记录，模型在每次调用中依然能看到会话的第一条消息。

## 每种保真度的代价 {#s-a-stateful-agent-actor-what-each-fidelity-costs}

**我们测得**了客户端视角的每轮耗时，运行在第二台 x86 服务器虚拟机（16 vCPU、31 GB）上，通过 `kubectl ate proxy` 访问。每次会话包含 3 轮紧跟挂起之后的对话和 4 轮发往运行中 actor 的对话。模拟模型立即返回，因此这些耗时不含模型推理时间。

```figure
id: fig-9-2b
kind: chart
title: 单轮对话耗时，按保真度与 actor 状态分组
claim: 触发 actor 恢复的一轮对话在内存保真度下耗时 0.30 秒，在卷保真度下耗时 4.5 到 5.1 秒.
caption: 每个圆点代表一轮对话。左组是发往运行中 actor 的回合，右组是需要先恢复 actor 的回合。 From capture/lab/summary/demos-x86.json.
```

| 对话回合 | 内存保真度 | 卷保真度 |
|---|---|---|
| 发往运行中的 actor | 0.09 到 0.11 s | 0.09 到 0.10 s |
| 紧跟挂起之后 | 0.30 到 0.32 s | 4.49 到 5.06 s |
| 新建 actor 的第一轮 | 0.58 s | 5.08 s |

actor 的生命周期日志说明了时间花在哪里：内存保真度下恢复仅需 0.15 到 0.17 秒；卷保真度下则需要 4.3 到 4.8 秒，因为沙箱每次都要重新引导镜像并启动 Python。我们没有细分引导过程中哪一步占比最大。

这一结果与[Substrate 上的 kagent 1.0](#s-kagent-on-substrate)中的实测不同，那里卷保真度的恢复只用了 0.38 秒。因为 kagent harness 是另一个镜像里的编译型二进制程序。这个数字由你自己的镜像决定，选型前务必实测。

## 示例的局限 {#s-a-stateful-agent-actor-limits-of-the-demo}

- 模型是模拟服务，真实模型会在每轮叠加自身的推理耗时。
- 每次会话只跑了一个 actor，我们没有测大量智能体同时恢复。[规划池容量](#s-sizing-a-pool)给出了最多 300 个计数器 actor 的突发恢复数据。
- SQLite 在模型返回之后才写入当前回合，如果在返回与落盘之间崩溃，这一轮会丢失。
- 示例智能体自身没有鉴权，任何能访问路由器的调用方都能读取对话内容。

## 投入生产需要改动什么 {#s-a-stateful-agent-actor-what-to-change-for-production}

即便选用内存保真度，也请保留写入持久化目录的做法。崩溃的 actor 会退回上一份持久化快照，回退操作会丢弃最新的进程内存；持久化目录包含在快照之中，文件也会随快照一起恢复。一轮对话只有在下一次同步挂起完成后，或者写入 actor 之外的外部存储后，才是真正安全的。

如果用户停顿后对首条回复的等待很敏感，且智能体占用内存不大，选择内存保真度。如果智能体占用大量内存，或者希望每次挂起后都获得干净的进程，选择卷保真度；若希望每轮对话都在干净进程中运行，harness 必须在两轮之间主动挂起 actor，并且要把镜像启动时间优化到足够快。

```takeaways
- 把每一轮对话写入持久化目录，并在进程启动时重新加载。
- 只给智能体占位符密钥，让出站策略在流量发出时注入真实密钥。
- 做选型前，用你自己的镜像把两种保真度下的恢复耗时都实测一遍。
- 使用卷保真度时，把进程内存和 `/tmp` 下的文件一律视作挂起即丢。
```

Sources: capture/lab/N-demos/stateful-agent/session-memory.tsv, capture/lab/N-demos/stateful-agent/session-volumes.tsv, capture/lab/N-demos/stateful-agent/egress-policy-memory-live.yaml, capture/lab/N-demos/stateful-agent/lifecycle-memory.log, capture/lab/N-demos/stateful-agent/lifecycle-volumes.log, capture/lab/N-demos/stateful-agent/mock-llm.log, capture/lab/summary/demos-x86.json, capture/demos/stateful-agent/agent.py, capture/demos/stateful-agent/template.yaml
