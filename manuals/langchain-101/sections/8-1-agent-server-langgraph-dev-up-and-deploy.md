# Agent Server：`langgraph dev`、`up` 与 `deploy`

> 在 `langgraph dev` 下，服务器一次只运行一个作业，并且会给每次运行增加 0.6 到 1 s，而 `langgraph up` 没有密钥就无法启动。

你把一个 agent 从脚本迁到 `langgraph dev`，并同时发去 16 个请求。中位运行耗时 71 s，其中 66 s 都花在模型开始前的排队上。文档称一个 worker 同时运行 10 个作业，`--help` 文本也这样写。但服务器实际只跑了一个。在 CPU 上运行模型时，十个并发并不会更快。

读完本节后，你能启动 `langgraph dev`、设置每个 worker 的并发作业数，并预估它的递归上限与单次运行耗时。你还能根据实测效果选择重复发消息策略，并说清 `langgraph up` 与 `langgraph deploy` 各自需要什么。

## 三条命令 {#s-agent-server-langgraph-dev-up-and-deploy-the-three-commands}

**Agent Server：** LangSmith 提供的服务器，在由 assistant、thread 和 run 组成的 HTTP API 背后运行编译后的图。它对应的包是 `langgraph-api`，我们直接阅读了已安装包中的代码。

在当前固定版本下，LangGraph CLI（`langgraph-cli` 0.4.43）提供三种启动服务器的方式 {{docs langsmith/cli}}：

| 命令 | 运行内容 | 前置要求 |
|---|---|---|
| `langgraph dev` | 在 `127.0.0.1:2024` 上运行带有内存运行时的单个 Python 进程 | `pip install -U "langgraph-cli[inmem]"` 以及 Python 3.11 或更高版本 |
| `langgraph up` | 在 Docker 中运行服务器镜像，搭配 Postgres 和 Redis 容器 | Docker，以及本地开发用的 LangSmith API key 或生产用的许可证密钥 |
| `langgraph deploy` | 构建并推送镜像到 LangSmith，再由 LangSmith 运行服务器 | LangSmith API key，本地构建时还需要 Docker |

每条命令都会读取 `langgraph.json`，该文件将 graph id 映射到编译后图所在的文件与变量 {{docs langsmith/cli}}。实验应用包含三个图：

```listing
title: 实验应用的 `langgraph.json`
source: capture/lab/T15-agent-server-x86/t15app/langgraph.json
lang: json
---
{
  "dependencies": ["."],
  "graphs": {
    "agent": "./graphs.py:agent",
    "slow": "./graphs.py:slow",
    "loop": "./graphs.py:loop"
  },
  "python_version": "3.13",
  "env": {}
}
```

`slow` 包含两个节点，每个节点各休眠输入中 `seconds` 的一半时间。`loop` 只有一个节点，并且有一条指回自身的边。两者都不调用模型。该应用中的 `agent` 用的是模型替身，本节不使用它的任何数据。

涉及模型的运行使用了第二个应用 `t15rapp/`，其中有两个图。它的 `agent` 是一个 `create_agent` agent，接入运行在 Ollama 上的 Qwen3 4B 和一个 `add` 工具（`t15rapp/graphs.py`）。它的 `loopagent` 则是一个工具总是要求再次调用自身的 agent。Ollama 运行在 CPU 上，一次只能服务一次模型调用。

在 Agent Server 上，你不需要传入 checkpointer。agents 文档页写明，部署时 LangSmith 会自动配置一个 checkpointer，而本地运行时需要你自己传入 {{docs oss/python/langchain/agents}}。因此脚本里原本需要靠 `SqliteSaver` 实现的持久化，在服务器上开箱即有。

## 服务器的递归上限 {#s-agent-server-langgraph-dev-up-and-deploy-the-recursion-limit-of-the-server}

Agent Server 的环境变量页将 `LANGGRAPH_DEFAULT_RECURSION_LIMIT` 的默认值写为 `10011` {{docs langsmith/env-var-cloud}}。`langgraph-api` 0.18.0 的配置模块也设置了同一个数字 {{code langgraph_api/utils/config.py}}。而 `StateGraph` 的库默认值是 10007，如[第 6.8 节](#s-error-handlers-node-timeouts-and-the-recursion-limit)所示。

**我们实测了** x86 服务器虚拟机（32 vCPU、48 GiB）上在 `langgraph dev` 下运行的 `loop` 图。它分别无配置运行了一次、传入上限 50 运行了一次：

```listing
title: 在 `langgraph dev` 下无配置运行的循环图
source: capture/lab/T15-agent-server-x86/02-recursion.jsonl
lang: text
note: 第一行，截断至错误文本和步数。
---
{"exp": "T15", "part": "recursion_limit", "server": "dev-default", "config": null, …'Recursion limit of 10007 reached without hitting a stop condition. …"n_in_state": 10007, "run_status": "error"}
```

这次运行在 7.3 s 后停在 10007 步，状态为 `error`。在配置中传入 `{"recursion_limit": 50}` 时，它停在 50 步。可见你传入的上限生效，而在 `langgraph dev` 下实际落地的默认值是库的默认值。我们没有追踪为何服务器配置的值没有生效。本手册将这三个数字记为冲突 D105。每次运行都显式传入 `recursion_limit`，就无需依赖任何一个默认值。

**我们实测了**在 `langgraph dev` 下搭配 Qwen3 4B 和 `{"recursion_limit": 25}` 运行 `loopagent`，共三次。每次运行都在 24 s 内、经历 13 次模型调用和 12 次工具调用后以 `error` 状态和 `GraphRecursionError` 结束。不传配置时，一次运行在 120 s 和 58 次模型调用后仍在继续，我们手动取消了它。

## 单 worker 并发作业数 {#s-agent-server-langgraph-dev-up-and-deploy-jobs-per-worker}

**单 worker 并发作业数（Jobs per worker）：** Agent Server 的单个队列 worker 同时执行的运行数。对应配置为 `N_JOBS_PER_WORKER`，在 `langgraph dev` 中为 `--n-jobs-per-worker`。

不同来源为 `langgraph dev` 给出了两个默认值。该选项的 `--help` 文本说默认值是 10 {{code libs/cli/langgraph_cli/cli.py}}。但该选项本身没有默认值，随后 `langgraph-api` 0.18.0 使用了 1 {{code langgraph_api/cli.py}}。CLI 文档页的 Python 标签页给出 1，而 JS 标签页和扩缩容指南给出 10 {{docs langsmith/cli}} {{docs langsmith/agent-server-scale}}。本手册将此差异记为冲突 D123，并以代码为准。

**我们实测了**在 x86 服务器虚拟机上执行 20 个各耗时 2 s 的 `slow` 图后台运行，每种设置跑一次。未做设置时，一次只执行一个运行，20 次运行共耗 41.0 s。加上 `--n-jobs-per-worker 10` 后，十个同时运行，共耗 5.1 s。设为 100 时，20 个全部同时运行，仅耗 3.5 s。

换成 Qwen3 4B agent 后，10 个后台运行在单 worker 1 个作业时耗时 47.1 s，在 10 个作业时耗时 44.4 s。设成 10 后 10 个运行确实同时启动了，但随后 Ollama 仍按顺序一次响应一次模型调用。

```figure
id: fig-8-1
kind: chart
title: langgraph dev 下 Qwen3 4B 在不同并发客户端数时的每秒运行数
claim: 在 CPU 上运行 Qwen3 4B 时，从 4 个并发客户端起，无论单 worker 作业数是 1 还是 10，吞吐量都停在每秒 0.22 次运行.
caption: 每个点代表 x86 服务器虚拟机上的一次压测，1 个和 4 个客户端各运行 10 次，16 个客户端运行 32 次。每次运行都是在新线程上通过 `runs.wait` 调用 Qwen3 4B agent。 From capture/lab/summary/agent-server-x86-real.json.
```

**我们实测了**同一台虚拟机上 Qwen3 4B `agent` 图的负载表现。每个请求创建一个新线程并等待一次运行完成。每个并发档位运行一次。[图](#fig-8-1)展示了吞吐量。全部 104 次运行（每种设置下分别为 10、10 和 32 次）都返回了正确答案且无一报错。

| 单 worker 并发作业数 | 1 个客户端 | 4 个客户端 | 16 个客户端 |
|---|---|---|---|
| 默认，1 | 0.185 次/秒，p50 5,420 ms | 0.222 次/秒，p50 17,635 ms | 0.223 次/秒，p50 70,680 ms |
| 10 | 0.191 次/秒，p50 5,129 ms | 0.224 次/秒，p50 17,188 ms | 0.226 次/秒，p50 56,033 ms |

单 worker 并发作业数为 1 时，队列堆在服务器里。在 16 个客户端下，一次运行在首次模型调用前等待了 66 s。设为 10 后，队列转移到了 Ollama 内部，一次运行的模型耗时从 4.4 s 涨到 43.8 s。吞吐量由模型决定，在 16 个客户端下约为每秒 0.45 次模型调用，这个设置改变不了它。但只要模型端能并行处理调用，仍然应该把它设为 10。

## 每次运行多出约一秒 {#s-agent-server-langgraph-dev-up-and-deploy-about-one-second-added-to-each-run}

在单客户端下，一次运行耗时 5.1 到 5.5 s，其中两次模型调用占了 4.4 s。**我们实测了**在 x86 服务器虚拟机上启动 Qwen3 4B agent 运行的两种方式。在两种作业数设置下，每种方式都逐个运行 10 次。最后一列是客户端耗时减去模型调用内部耗时：

| 运行启动方式 | 客户端耗时 p50 | 模型耗时 p50 | 服务器增加耗时 p50 |
|---|---|---|---|
| `runs.wait`，默认作业数 | 5,486 ms | 4,473 ms | 1,014 ms |
| 先 `runs.create`，再 `runs.join`，默认作业数 | 5,443 ms | 4,429 ms | 1,015 ms |
| `runs.wait`，10 个作业 | 5,139 ms | 4,443 ms | 661 ms |
| 先 `runs.create`，再 `runs.join`，10 个作业 | 5,087 ms | 4,385 ms | 651 ms |

几乎所有增加的时间都发生在第一次模型调用之前。默认设置下这段等待约 1,003 ms，设成 10 个作业后为 641 到 651 ms。其中一部分来自内存运行时的队列，它在轮询不到待执行运行时每次会休眠 0.5 s {{code langgraph_runtime_inmem/ops.py}}。其余部分我们没有继续追踪。请把这个下限理解为当前固定版本下 `langgraph dev` 的特性。搭配 Postgres 和 Redis 的 `langgraph up` 的耗时下限留待下一版补充。

## 重复发消息 {#s-agent-server-langgraph-dev-up-and-deploy-double-texting}

**重复发消息（Double texting）：** 当某个线程上的第一次运行尚未结束时，又向同一线程发起第二次运行。Agent Server 会从四种多任务策略中选用一种，默认是 `enqueue` {{docs langsmith/double-texting}}。

文档说明重复发消息是服务器特性，开源版 LangGraph 本身不具备该功能 {{docs langsmith/double-texting}}。[第 5.2 节](#s-checkpointers-and-threads)讲解脚本中的线程用法。

实验脚本先启动耗时 4 s 的 `slow` 图运行 A。1 s 后，它带着指定策略在同一线程上发送耗时 2 s 的运行 B：

```listing
title: 每种重复发消息情形中的第二次运行
source: capture/lab/T15-agent-server-x86/t15_drive.py
lang: python
note: 截断至两次运行以及它们之间的等待。
---
        r1 = await client.runs.create(tid, "slow", input={"seconds": 4, "label": f"{strategy}-A"})
        await asyncio.sleep(1.0)
…
            r2 = await client.runs.create(tid, "slow", input={"seconds": 2, "label": f"{strategy}-B"}, multitask_strategy=strategy)
```

**我们实测了**在 x86 服务器虚拟机上 `langgraph dev` 下的每种策略，各运行一次。[图](#fig-8-1b)把两次运行的各个节点放到了同一条时间轴上。

```figure
id: fig-8-1b
kind: timeline
title: 每种多任务策略下运行 A 与运行 B 的节点时序
claim: `reject` 拒绝了运行 B，`enqueue` 在 A 之后运行它，`interrupt` 中止 A 并丢弃其未完成节点，而 `rollback` 删除了 A.
caption: 每条轨道代表 x86 服务器虚拟机上的一个线程。实心条是运行 A 的节点，空心条是运行 B 的节点。玫红色竖线标出发送运行 B 的时刻。 From capture/lab/summary/agent-server-x86.json.
```

| 策略 | 运行 B | 运行 A | 结束时的状态与历史 |
|---|---|---|---|
| `reject` | 返回 HTTP 409 拒绝 | 以 `success` 结束 | 仅保留 A 的写入，4 条历史记录 |
| `enqueue` | 等待，在 A 结束后启动 | 以 `success` 结束 | 先有 A 的写入，再有 B 的写入，8 条历史记录 |
| `interrupt` | 立即启动 | 状态为 `interrupted` | 仅保留 B 的写入，6 条历史记录 |
| `rollback` | 立即启动 | 被删除，读取它抛出 `NotFoundError` | 仅保留 B 的写入，4 条历史记录 |

`reject` 的拒绝信息中会列出其他可选策略：

```listing
title: `reject` 的拒绝响应
source: capture/lab/T15-agent-server-x86/04-double-texting.jsonl
lang: text
note: 第一行，截断至第二次运行。
---
{"exp": "T15", "part": "double_texting", "server": "dev-default", "strategy": "reject", "second_run": {"accepted": false, "type": "ConflictError", "http_status": 409, "body": "{\"detail\":\"Thread is already running a task. Wait for it to finish or choose a different multitask strategy.\"}"}, …
```

文档称 `interrupt` 会保留第一次运行截至中断点的进度 {{docs langsmith/double-texting}}。但在我们的测试里，运行 A 当时还在第一个节点内部，没有任何已完成的步可供保留。该节点从未写入状态，线程里最终只有运行 B 的结果。该节点里已经发起的工具调用也不会收到结果，文档同样对此提出了警告。聊天线程适合用 `enqueue`，要求第二条消息必须由用户稍后重试的场景则用 `reject`。

## `langgraph dev` 向 LangSmith 发送什么 {#s-agent-server-langgraph-dev-up-and-deploy-what-langgraph-dev-sends-to-langsmith}

只要应用环境开启了追踪，`langgraph dev` 就会追踪每次运行。**我们实测了**这一行为：在 Mac 的临时环境中，使用一个免费套餐 LangSmith 账号的密钥进行测试。版本为 `langgraph-cli` 0.4.43、`langgraph-api` 0.18.0 和 `langgraph-runtime-inmem` 0.38.0。通过服务器运行五次 Qwen3 4B agent，全部给出了正确回答。

- **追踪记录。** 该账号保存了 35 条 run，每次服务器运行对应 7 条。每条 trace 的根节点名为 `agent`，也就是 graph id，而不是 `LangGraph`。它的 id 就是服务器的 run id。
- **根节点元数据。** 其中包含 `thread_id`、`assistant_id`、`graph_id` 和 `run_attempt`。还包含 `langgraph_api_version` 0.18.0、值为 `self-hosted` 的 `langgraph_host`、值为 `enterprise` 的 `langgraph_plan`。`LANGSMITH_LANGGRAPH_API_VARIANT` 为 `local_dev`。
- **发出的请求。** 进程只连接了一个主机 `api.smith.langchain.com`。它发送了 2 次 `GET /info` 和 15 次 `POST /runs/multipart`，没有发送任何许可证校验请求。

```listing
title: `langgraph dev` 在五次开启追踪的运行中发出的请求
source: capture/lab/summary/langsmith-account-mac.json
lang: json
---
  "hosts": [
   "https://api.smith.langchain.com"
  ],
  "requests": {
   "GET /info 200": 2,
   "POST /runs/multipart 202": 15
  },
```

`langgraph-api` 在导入时会把 `truststore` 注入 SSL 层，因此服务器会使用操作系统的证书信任库校验证书 {{code langgraph_api/server.py:11-17}}。在屏蔽了系统信任库的沙箱中，任何追踪记录都发不到 API。设置 `DISABLE_TRUSTSTORE=true` 可以关闭该注入，我们记录的运行就用了这个变量。[第 8.2 节](#s-agent-chat-ui-in-front-of-langgraph-dev)会在关闭追踪的情况下，给这台服务器前面接上一个聊天界面。

## `langgraph up` 需要密钥 {#s-agent-server-langgraph-dev-up-and-deploy-langgraph-up-needs-a-key}

`langgraph up` 会基于 `langchain/langgraph-api` 构建你的应用镜像，并与 Postgres 和 Redis 一起启动。在构建之前，它会打印出自己的前置要求：

```listing
title: `langgraph up` 的最初几行输出
source: capture/lab/T15-agent-server-x86/08-up-start-excerpt.txt
lang: text
---
Starting Agent Server...
For local dev, requires env var LANGSMITH_API_KEY with access to LangSmith Agent Server.
For production use, requires a license key in env var LANGGRAPH_CLOUD_LICENSE_KEY.
```

在 x86 服务器虚拟机上，两个变量都未设置时，镜像构建成功，两个数据库也都报告健康。但 API 容器以退出码 3 退出：

```listing
title: `langgraph up` 之后的容器状态
source: capture/lab/T15-agent-server-x86/09-up-containers.txt
lang: text
---
t15app-langgraph-api-1 t15app-langgraph-api Exited (3) Less than a second ago
t15app-langgraph-redis-1 redis:6 Up 11 seconds (healthy)
t15app-langgraph-postgres-1 pgvector/pgvector:pg16 Up 11 seconds (healthy)
```

```listing
title: API 容器日志
source: capture/lab/T15-agent-server-x86/10-up-license-excerpt.txt
lang: text
---
ValueError: License verification failed. Please ensure proper configuration:
- For local development, set a valid LANGSMITH_API_KEY for an account with LangGraph Cloud access in the environment defined in your langgraph.json file.
- For production, configure the LANGGRAPH_CLOUD_LICENSE_KEY environment variable with your LangGraph Cloud license key.
Review your configuration settings and try again. If issues persist, contact support for assistance.
```

因此，哪怕就在你自己机器上，没有账号密钥或许可证密钥也无法启动带 Postgres 和 Redis 的完整服务器。

后来我们拿到了一个免费套餐 LangSmith 账号的密钥。当时 Mac 上没有运行 Docker，于是 `langgraph up` 打印 `Error: Docker not installed or not running` 并以退出码 2 停止。它在检查密钥之前就退出了。

`langgraph-api` 0.18.0 从 PyPI 安装的 `langgraph_license` 包在每次检查时都返回 true {{code langgraph_license/validation.py}}。上面失败的那次校验只运行在服务器镜像内部。所以我们仍不确定免费账号的密钥能否通过它。该组织返回了 `can_use_langgraph_cloud` 为 false 且免费部署数为 0。这只是 API 给出的提示，并非实测结论。

完整服务器栈的测试留待下一版补充，[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)列出了具体清单。其中包括 worker 崩溃、Redis 或 Postgres 中断、任务队列中的恰好一次语义，以及 Redis 保存的内容。

## `langgraph deploy` {#s-agent-server-langgraph-dev-up-and-deploy-langgraph-deploy}

本小节仅依据文档与源码编写。我们没有实际运行 `langgraph deploy`。我们账号所在的免费套餐报告没有可用免费部署额度。

`langgraph deploy` 一步完成镜像构建、推送到 LangSmith 托管的镜像仓库，以及创建或更新 Agent Server {{docs langsmith/cli}}。如果没有 Docker，它会上传源码请 LangSmith 代为构建镜像。文档将该命令标记为 beta。

- **密钥。** 该命令按顺序读取 `--api-key`，或环境变量 `LANGGRAPH_HOST_API_KEY`、`LANGSMITH_API_KEY`、`LANGCHAIN_API_KEY` {{code libs/cli/langgraph_cli/deploy.py}}。
- **服务器类型。** 新建服务器默认为 `serverless`，除非传入 `--agent-server-type dedicated` {{code libs/cli/langgraph_cli/deploy.py:116}}。这个默认值出自 langgraph 1.2.22 的仓库代码树，比 0.4.43 wheel 更新。wheel 在 click 选项中设置了它的默认值。仓库代码树在不支持缩容至零的数据平面上还会改选 `dev` {{code libs/cli/langgraph_cli/deploy.py:1568-1570}}。wheel 里没有这条规则，只在 AWS 400 错误提示中建议使用 `--agent-server-type dev`。该选项也兼容旧名称 `dev` 和 `prod`。文档说明 serverless 可以缩容到零，但存在冷启动 {{docs langsmith/cloud-platform-features}}。
- **自有镜像仓库。** 自托管 LangSmith 需要用 `--push-to` 指定你管理的仓库，或用 `--image-uri` 传入带摘要的镜像地址 {{docs langsmith/cli}}。
- **其他子命令。** `langgraph deploy list`、`deploy metrics` 和 `deploy listeners` 用于查看已部署的资源 {{code libs/cli/langgraph_cli/deploy.py}}。

安全公告 GHSA-8prr-f582-jqq3 指出，在 `langgraph-cli` 0.4.15 至 0.4.31 中，`langgraph deploy --verbose` 会打印镜像仓库的推送令牌。当前固定版本 0.4.43 不在受影响范围内。即便如此，也不要在 CI 日志里开启 `--verbose`，因为它会输出完整的 Docker 构建和推送日志。

如果没有许可证，你可以用自己的 FastAPI 应用来托管同一个 agent。[第 9.1 节](#s-the-run-endpoint-and-its-stream)搭建了这个服务，[第 9.7 节](#s-workers-the-advisory-lock-and-cost)让它在多 worker 下通过每个线程一把 Postgres 锁运行起来。

```takeaways
- 启动 `langgraph dev` 时加上 `--n-jobs-per-worker 10`，但若模型一次只能处理一次调用，不要指望这能提速。
- 每次运行都传入 `recursion_limit`，因为 `langgraph dev` 下实际生效的默认值是 10007。
- 预留 `langgraph dev` 在首次模型调用前给每次运行增加的 0.6 到 1 s 开销。
- 聊天线程使用 `enqueue`，需要让第二条消息等待重试时使用 `reject`。
- 选择 `interrupt` 或 `rollback` 之前，确保节点能够承受未完成写入的丢失。
- 运行 `langgraph up` 前先设置 `LANGSMITH_API_KEY` 或 `LANGGRAPH_CLOUD_LICENSE_KEY`。
- 查找服务器运行的追踪记录时，按 graph id 搜索，而不是搜索 `LangGraph`。
```

Sources: capture/lab/summary/langsmith-account-mac.json, capture/lab/T21-langsmith-account-mac/07-e5-dev-inspect.json, capture/lab/T21-langsmith-account-mac/07-e5-dev-netlog.jsonl, capture/lab/T21-langsmith-account-mac/07-e5-dev-runs.jsonl, capture/lab/T21-langsmith-account-mac/07-e5-up.txt, capture/lab/T21-langsmith-account-mac/07-e5-server-venv-freeze.txt, capture/lab/T21-langsmith-account-mac/01-account-probe.json, capture/lab/T21-langsmith-account-mac/_scripts/t21_e5_client.py, capture/lab/T21-langsmith-account-mac/_scripts/t21_e5_inspect.py; langgraph_api/server.py and langgraph_license/validation.py at langgraph-api 0.18.0; capture/lab/summary/agent-server-x86-real.json, capture/lab/T15-agent-server-x86-real/01-recursion.jsonl, capture/lab/T15-agent-server-x86-real/02-load.jsonl, capture/lab/T15-agent-server-x86-real/03-floor.jsonl, capture/lab/T15-agent-server-x86-real/04-workers.jsonl, capture/lab/T15-agent-server-x86-real/t15r_drive.py, capture/lab/T15-agent-server-x86-real/t15rapp/graphs.py, capture/lab/summary/agent-server-x86.json, capture/lab/T15-agent-server-x86/02-recursion.jsonl, capture/lab/T15-agent-server-x86/03-workers.jsonl, capture/lab/T15-agent-server-x86/04-double-texting.jsonl, capture/lab/T15-agent-server-x86/08-up-start-excerpt.txt, capture/lab/T15-agent-server-x86/09-up-containers.txt, capture/lab/T15-agent-server-x86/10-up-license-excerpt.txt, capture/lab/T15-agent-server-x86/t15_drive.py, capture/lab/T15-agent-server-x86/t15app/graphs.py, capture/lab/T15-agent-server-x86/t15app/langgraph.json; libs/cli/langgraph_cli/cli.py and libs/cli/langgraph_cli/deploy.py at langgraph-cli 0.4.43; langgraph_api/utils/config.py and langgraph_api/cli.py at langgraph-api 0.18.0; langgraph_runtime_inmem/ops.py at langgraph-runtime-inmem 0.38.0; docs.langchain.com at docs commit 04d4d4a (langsmith/cli, langsmith/env-var-cloud, langsmith/agent-server-scale, langsmith/double-texting, langsmith/cloud-platform-features, oss/python/langchain/agents); advisory GHSA-8prr-f582-jqq3.
