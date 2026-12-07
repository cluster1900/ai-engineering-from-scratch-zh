# Deep Agents：harness 何时真正有帮助

> 在 Claude 上，深度智能体以 1.16 到 1.24 倍的费用打平纯循环，而在本地小模型上表现落后，主要原因在于其默认将文件保存在状态中。

你听说深度智能体能够规划、管理文件并启动子智能体，于是用 `deepagents` 0.7.38 搭了一个。在 Claude 上，它通过了纯循环能通过的全部任务。在 Qwen3 4B 上，它在 20 个文件任务里失败了 18 个，其中几次还声称已经修改了文件，但磁盘上的文件根本没变。

读完本节后，你能说出 0.7.38 版本下 `create_deep_agent` 在 `create_agent` 之上增加了什么，以及这些增益何时真正有效。你还能为它的文件工具选对后端，并分别核算有无提示词缓存时的 token 预算。

## 核心结论 {#s-deep-agents-0-7-the-position}

- **搭配前沿模型和提示词缓存使用 Deep Agents。** 在 Claude 上，它分别通过了 99/99 和 30/30 个任务，与纯循环持平，费用为纯循环的 1.16 倍和 1.24 倍。
- **不要在本地小模型上使用默认深度智能体。** Qwen3 4B 作为深度智能体在 99 个任务中只通过了 55 个，纯循环则通过了 70 个。Qwen3 8B 分别是 58 个和 74 个。
- **操作真实文件时务必传入 `FilesystemBackend`。** 默认后端把文件保存在智能体状态里。把 `FilesystemBackend` 指向任务目录后，Qwen3 4B 在 20 个文件任务上的通过数从 2 个升至 16 个。
- **隐藏内置文件工具能在文件任务上帮到小模型，但会在别处丢分。** 配置 harness 档案后，Qwen3 4B 的文件任务通过数从 2 升至 14（共 20 个），总分却仍停留在 55/99。
- **依赖 `eval` 工具前先做实测。** Claude Haiku 5.5 带着它通过了 39/39，但直到提示词明确要求前从未调用过它，而三个本地模型压根没有调用过。
- **按 3.6 到 4.3 倍的 prompt token 做预算。** 在支持缓存的云端模型上这笔开销不大，在本地模型上则直接换算成时间：Qwen3 4B 单任务中位耗时 22.6 s，纯循环仅 9.1 s。

## `create_deep_agent` 构建了什么 {#s-deep-agents-0-7-what-create-deep-agent-builds}

**深度智能体（Deep agent）：** 由 `deepagents` 包中的 `create_deep_agent` 构建的智能体。它本质上是一个 `create_agent` 图，只是在你自己的中间件外围固定套了一层中间件栈。

`create_deep_agent` 接收与 `create_agent` 相同的核心参数：模型、工具、系统提示词、中间件、检查点器和存储（store）。在此基础上它新增了 `subagents`、`skills`、`memory`、`permissions`、`backend` 和 `interrupt_on` {{code libs/deepagents/deepagents/graph.py}}，返回的仍是 `create_agent` 编译出的图。

核心中间件组排在最前，顺序依次为：`FilesystemMiddleware`、带通用子智能体的 `SubAgentMiddleware`、`_ParentNotifierMiddleware`、摘要中间件和 `PatchToolCallsMiddleware`。你自己的中间件紧随这组之后。

接下来是尾部中间件：模型档案中间件、skills、提示词缓存、memory 和人工审批。`UnsupportedContentMiddleware` 与 `ModelRefusalMiddleware` 排在最后 {{code libs/deepagents/deepagents/graph.py:921-994}}。面向 Anthropic 的提示词缓存中间件无论何时都会加入，但对其他 provider 不起作用 {{code libs/deepagents/deepagents/graph.py:968}}。如果你传入的自定义中间件与某个内置中间件同名，它会就地替换后者 {{code libs/deepagents/deepagents/graph.py:223-262}}。其中有两个中间件会向图中新增节点，采集套件在 Qwen3 4B 上的运行展示了这一点：

```listing
title: 深度智能体的图节点
source: capture/out/41-deep-agent.txt
lang: json
---
[
  "__start__",
  "model",
  "tools",
  "_ParentNotifierMiddleware.after_agent",
  "PatchToolCallsMiddleware.before_agent",
  "__end__"
]
```

`model` 和 `tools` 节点就是[第 1.3 节](#s-one-create-agent-run)的智能体循环。中间件栈的其余部分都在这两个节点内部以 hook 形式围绕模型调用和工具调用运行。

[图](#fig-7-4e) 根据编译后图的 Mermaid 文本画出了结构。`model` 节点还有一条指向自身的条件边。只要有任意中间件定义了 `wrap_model_call` hook，`create_agent` 就会加上这条边，而深度智能体的中间件栈里有多个这样的中间件 {{code libs/langchain_v1/langchain/agents/factory.py:1772-1776}}。`get_graph(xray=True)` 给出的仍是这六个节点，因为子智能体运行在 `task` 工具内部，并不是当前图的子节点。

```figure
id: fig-7-4e
kind: structure
title: 深度智能体的图结构
claim: 深度智能体在常规循环外围增加了两个 hook 节点，其 `tools` 节点包含 `add`、`execute` 和八个内置工具.
caption: 从顶部的 `__start__` 往下读。蓝色方框是 hook 节点。`model` 上的小自环是它指回自身的条件边。 From capture/out/53-draw-deep-agent.txt.
```

## 0.7.38 中深度智能体的工具 {#s-deep-agents-0-7-the-tools-of-a-deep-agent-at-0-7-38}

采集套件用 Ollama 上的 Qwen3 4B、`add` 工具以及系统提示词 `You keep notes.` 调用了 `create_deep_agent`。主智能体每次调用模型时都收到了九个工具：

```listing
title: 首次模型调用绑定的工具
source: capture/out/41-deep-agent.txt
lang: json
note: 六次调用中的第一次。第五次调用属于子智能体，它拥有除 `task` 外的相同工具。
---
    "call": 1,
    "tools": [
      "ls",
      "read_file",
      "write_file",
      "edit_file",
      "delete",
      "glob",
      "grep",
      "task",
      "add"
    ],
    "first message": "system: You keep notes.",
    "message count": 2
```

[图](#fig-7-4b) 展示了每个工具和每份状态的来源。

```figure
id: fig-7-4b
kind: structure
title: create_deep_agent 新增的工具与状态
claim: 在 0.7.38 中，深度智能体默认获得七个文件工具和一个 `task` 工具、状态中的 `files` 通道以及两个中间件节点，不含待办清单.
caption: 从顶部的调用往下读到工具、状态与子智能体。绿色方框是工具，蓝绿色方框是状态，箭头表示一次 `task` 调用。 From capture/out/41-deep-agent.txt.
```

**虚拟文件系统（Virtual filesystem）：** 深度智能体状态中的 `files` 通道。使用默认后端 `StateBackend` 时，文件工具只读写该通道，永远不触碰磁盘 {{code libs/deepagents/deepagents/graph.py:684}}。

模型先调用了 `add`，再用 `write_file` 写入 `/notes.md`，用 `ls` 列出目录，并通过 `task` 询问了通用子智能体。它只往文件里写入了求和结果 `5`。该文件最终留在线程状态中，带有内容和两个时间戳：

```listing
title: 最终状态中的 `files`
source: capture/out/41-deep-agent.txt
lang: json
---
{
  "/notes.md": {
    "content": "5",
    "encoding": "utf-8",
    "created_at": "<time>",
    "modified_at": "<time>"
  }
}
```

检查点器会把该通道连同其余状态一起保存，因此只要线程在重启后能恢复，线程中的文件也会一并保留。[第 6.7 节](#s-subgraphs-and-multi-agent-patterns)追踪了 `task` 调用和子智能体的执行过程。

有两处资料与这份工具列表相矛盾。`create_deep_agent` 的文档字符串把 `execute` 列为默认工具，却没有列出 `delete` {{code libs/deepagents/deepagents/graph.py}}。实际上 `execute` 只在后端支持运行命令时才会出现，而默认后端不支持。冲突登记表把这处差异记为冲突 D8。文档概览页又说 Deep Agents 默认加入了规划能力 {{docs oss/python/deepagents/overview}}，这是冲突 D109。以固定版本下的实际代码为准：没有待办清单，但有 `delete` 工具。

## 小模型与前沿模型对比 {#s-deep-agents-0-7-small-model-frontier-model}

**我们实测了**深度智能体与纯循环在 Mac 上跑[第 1.2 节](#s-do-you-need-langchain)的 99 任务评测集。Qwen3 4B 和 Qwen3 8B 在 Ollama 上以温度 0 运行，Claude 模型通过 API 调用。深度智能体获得了各任务的工具、我们的系统提示词和默认后端。[图](#fig-1-2) 展示了全部任务。

| 模型 | 任务数 | 纯循环 | 深度智能体 | 结果一致数 |
|---|---|---|---|---|
| Claude Haiku 5.5 | 99 | 99 | 99 | 99 |
| Claude Sonnet 5.5 | 30 | 30 | 30 | 30 |
| gpt-oss 20B | 30 | 28 | 24 | 26 |
| Qwen3 14B | 30 | 26 | 24 | 24 |
| Qwen3 8B | 99 | 74 | 58 | 73 |
| Qwen3 4B | 99 | 70 | 55 | 42 |

在 Claude 上，这套 harness 没有带来本评测集能观察到的任何变化。由于两种方案都全数通过，微小差异无法显现。而在本地模型上，深度智能体比纯循环少通过了 2 到 16 个任务。

丢分集中在两类任务中。文件任务上的失利源自默认后端，下一小节会具体说明。

在检索任务中，Qwen3 4B 上的深度智能体在 20 个问题里有 6 个没有发起任何工具调用，直接声称无法访问数据。不过在其余 59 个任务上，深度智能体的通过数反而高于纯循环：Qwen3 4B 为 46 对 39，Qwen3 8B 为 47 对 44。这套 harness 并非在所有任务上都拖累小模型。

## 默认后端把文件留在状态里 {#s-deep-agents-0-7-the-default-backend-keeps-files-in-state}

每个文件任务都为智能体提供了五个操作任务目录的工具，验收器检查的也是该目录。深度智能体同时自带七个文件工具。在默认后端下，这七个工具读写的是初始为空的 `files` 通道。因此一旦模型选用 `ls`，它看到的目录就是空的：

```listing
title: 在自身空文件系统里查找的深度智能体
source: capture/lab/bench/runs/main.jsonl
lang: json
note: Qwen3 4B 的一条运行记录，截取了工具调用序列、回复和运行后的目录状态。任务要求它修改 `config.ini` 中的端口。
---
{"run_id": "cd6b9ad2", "tag": "main", "ts": "2026-11-14T19:31:56", "task_id": "files03", "family": "files", "harness": "deep_agent", "model": "qwen3:4b-instruct-2507-q4_K_M", …"tool_seq": ["glob", "ls"], "final_text": "I see that there are no files in the current directory at all. This means there is no config.ini file to modify. …"final_state": {"config.ini": "[server]\nhost=0.0.0.0\nport=8080\nworkers=4\n"}}
```

选用内置工具写入的模型只会改写状态，随后却汇报修改成功。Qwen3 14B 用 `edit_file` 和 `write_file` 删掉了一行并声称已更新，磁盘上的文件却原封未动：

```listing
title: 只修改了状态而未改动磁盘的深度智能体
source: capture/lab/bench/runs/main.jsonl
lang: json
note: Qwen3 14B 的一条运行记录，截取了工具调用序列、回复和运行后的目录状态。
---
{"run_id": "3fc1e4ca", "tag": "main", "ts": "2026-11-15T02:13:58", "task_id": "files16", …"tool_seq": ["edit_file", "ls", "write_file"], "final_text": "The line `DEBUG=true` has been removed from `settings.env`, and the file has been updated.", …"final_state": {"settings.env": "HOST=localhost\nDEBUG=true\nPORT=5000\n"}}
```

**`FilesystemBackend`：** 将深度智能体的文件工具映射到磁盘上某个目录的后端。在默认的 `virtual_mode=True` 下，所有路径都在 `root_dir` 内解析，越界访问会被拒绝 {{code libs/deepagents/deepagents/backends/filesystem.py:130-168}}。它只限制路径范围，不提供进程隔离。

**我们实测了**这 20 个文件任务的第二轮实验：在 Mac 上为同样的三个模型传入 `FilesystemBackend(root_dir=<task folder>, virtual_mode=True)`。[图](#fig-7-4c) 展示了每次运行的结果及所用的文件工具。

```figure
id: fig-7-4c
kind: chart
title: 20 个文件任务在纯循环、默认深度智能体与磁盘后端深度智能体上的表现
claim: 在 Qwen3 4B 上，默认深度智能体在 20 次运行中有 18 次使用了内置文件工具并失败 17 次，而 `FilesystemBackend` 使其恢复到纯循环分数.
caption: 每个方块代表一个任务，蓝色或紫色为通过，玫瑰色为失败。绿点表示运行中使用了 Deep Agents 文件工具写入，灰点表示只用它做过读取。右侧一列统计了使用内置文件工具的运行次数。 From capture/lab/bench/summary-mac.json.
```

| 模型 | 纯循环 | 默认深度智能体 | 带 `FilesystemBackend` 的深度智能体 |
|---|---|---|---|
| Claude Haiku 5.5 | 20/20 | 20/20 | 19/20 |
| Qwen3 8B | 17/20 | 5/20 | 9/20 |
| Qwen3 4B | 16/20 | 2/20 | 16/20 |

Claude Haiku 5.5 在 20 次默认运行中只有 6 次用过内置文件工具（仅 `glob`），随后便改用任务工具。Qwen3 4B 在 20 次中有 18 次用了内置工具，其中 17 次失败。换上磁盘后端后，它同样在 18 次运行中使用了内置工具，其中 15 次用它写入了文件，这 15 次里有 12 次通过。Qwen3 8B 提升较小，从 5 升至 9，其余 11 次运行留下的目录状态仍不正确。

可见，默认后端会伤害偏好调用内置工具的模型。给深度智能体提供的文件工具应全部作用于真实目录，并在该目录上配置 `FilesystemBackend`。我们未测试仅使用内置工具搭配该后端的深度智能体。

## 隐藏文件工具的 harness 配置档案 {#s-deep-agents-0-7-a-harness-profile-that-hides-the-file-tools}

**Harness 配置档案（Harness profile）：** `deepagents` 中用于定制 `create_deep_agent` 如何处理单个 provider 的配置。档案可通过 `excluded_tools` 排除工具，并通过 `system_prompt_suffix` 向系统提示词追加文本。用 `register_harness_profile` 注册档案。

采集套件为 `ollama` provider 运行了两个档案。档案 A 排除了前面列表中的八个文件工具：`ls`、`read_file`、`write_file`、`edit_file`、`glob`、`grep`、`delete` 和 `execute`。档案 B 做了同样的排除，并在提示词末尾追加了一句话。

这句话交代了三件事：任务工具是访问数据的唯一途径，内置工作区为空，以及智能体不得委派任务。

两个档案都保留了 `task` 工具。在一条链式任务上，首次模型调用列出了 7 个工具：`task`、五个任务工具和 `submit_answer`。

**我们实测了** Qwen3 4B 和 Qwen3 8B 在完整 99 任务上使用档案 B 的表现，以及在 30 任务子集上使用档案 A 的表现。测试机为 64 GiB 内存的 Apple M1 Max Mac，Ollama 0.31.1 以温度 0、种子 42 运行，每任务跑一次。正式运行前，有三个任务在同一服务器上复现出了与首轮基准测试完全一致的工具调用与 prompt token 数。

| 通过任务数 | 4B 纯循环 | 4B 深度 | 4B 深度（档案 B） | 8B 纯循环 | 8B 深度 | 8B 深度（档案 B） |
|---|---|---|---|---|---|---|
| `chain`（20） | 9 | 17 | 6 | 15 | 17 | 12 |
| `sql`（19） | 15 | 11 | 10 | 10 | 11 | 8 |
| `retrieval`（20） | 15 | 7 | 11 | 13 | 6 | 10 |
| `files`（20） | 16 | 2 | 14 | 17 | 5 | 15 |
| `multiturn`（20） | 15 | 18 | 14 | 19 | 19 | 18 |
| 合计（99） | 70 | 55 | 55 | 74 | 58 | 63 |

档案 B 达成了既定目标：文件任务通过数在 Qwen3 4B 上从 2 升至 14（共 20 个），在 Qwen3 8B 上从 5 升至 15。但 4B 的总分并未随之上升：链式任务从 17 跌至 6，且有 30 次运行直接把工具调用写成了纯文本，而默认深度智能体只有 12 次。Qwen3 8B 的总分从 58 升至 63，但仍比纯循环低 11 个任务。

提示词体积也明显缩小。Qwen3 4B 累计读取了 608,010 个 prompt token，而默认深度智能体是 1,591,270 个，纯循环是 365,915 个。Qwen3 8B 的对应数字分别为 467,536、1,311,726 和 353,608。

在 30 任务子集上，档案 A 在 Qwen3 4B 上通过 19/30、在 Qwen3 8B 上通过 16/30，档案 B 分别是 18 和 17，纯循环在相同任务上分别是 23 和 18。30 个任务的样本波动较大，1 到 2 个任务的差距应视为噪声。档案测试期间 Mac 同时在跑其他作业，因此这里不给出耗时数据。

## `eval` 工具与编程式工具调用 {#s-deep-agents-0-7-the-eval-tool-and-programmatic-tool-calling}

**编程式工具调用（Programmatic tool calling）：** 模型编写一小段程序一次调用多个工具，以替代每步单独发起一次工具调用。在 `langchain-quickjs` 0.3.12 中，`CodeInterpreterMiddleware(ptc=tools)` 会添加一个 `eval` 工具，它在 QuickJS 沙箱中执行 JavaScript，并将传入的工具放进 `tools` 对象中。

**我们实测了**四组对照方案在 39 个 `chain` 和 `sql` 任务上的表现，这类任务通常需要多次查询与一定算术计算。四组方案分别是：纯循环、默认深度智能体、启用 `CodeInterpreterMiddleware(ptc=<the task tools>)` 的深度智能体，以及在此基础上于提示词中追加一句话的深度智能体。那句话要求模型在任务需要多次查询或算术计算时编写一段 `eval` 程序。Claude Haiku 5.5 通过 API 从 Mac 跑完了全部四组。

Qwen3 8B、Qwen3 14B 和 gpt-oss 20B 在 Ollama 上跑了前三组，每任务一次。Qwen3 14B 和 gpt-oss 20B 的纯循环行仅覆盖 30 任务子集里的 12 个 `chain` 和 `sql` 任务。Qwen3 8B 带提示词引导的那组在启动时因服务器对该模型返回 404 而失败，因此没有数据。[图](#fig-7-4f) 展示了各组结果。

```figure
id: fig-7-4f
kind: chart
title: 四个模型在 39 个任务上启用与不启用 eval 工具的通过数
claim: `eval` 工具在四个模型上都没有提高通过数，反而把 prompt token 推高了 1.8 到 2.6 倍.
caption: 每条柱子表示任务通过率，旁边的文字给出通过数。调用次数和 prompt token 为整组总计，秒数为在同时运行其他任务的 Mac 上的单任务中位耗时。 From capture/lab/bench2/summary-bench2.json.
```

Claude Haiku 5.5 在全部四组中都通过了 39/39。使用普通提示词时，它在 39 次运行中调用了 0 次 `eval`。多出来的这个工具只增加了 schema token：prompt token 总量达到 171 万，而默认深度智能体为 93 万。

在提示词里加上那句话后，它在 39 次运行中有 12 次调用了 `eval`，累计调用 42 次。这 12 次全是链式任务，且全部通过。其中有 3 次 `eval` 调用因 `SyntaxError` 失败。[图](#fig-7-4g) 对比了这两组方案。

```figure
id: fig-7-4g
kind: chart
title: Claude Haiku 5.5 使用 eval 工具时有无提示词引导的对比
claim: 在提示词要求使用 `eval` 后，Haiku 在 39 次运行中有 12 次调用了它，在通过数相同的情况下该组花费 $0.038，对比无引导组的 $0.028.
caption: 每个方块代表一个任务，深色方块表示该次运行调用了 `eval`。成对柱条给出两组的总计，按较大值缩放。 From capture/lab/bench2/summary-bench2.json.
```

编写程序也没有减少调用次数。在这 12 个链式任务上，引导组发起了 67 次模型调用，普通提示词组仅 53 次。放眼全部 39 个任务，总调用次数分别为 187 次和 173 次。在同一批 39 个任务上，纯循环花费 $0.021，默认深度智能体花费 $0.022。

本地模型在合计 117 次运行中一次也没调用 `eval`。相反，Qwen3 8B 和 gpt-oss 20B 在部分运行中用到了内置的 `glob`、`ls` 或 `grep`。三者的通过数分别是：Qwen3 8B 23/39，Qwen3 14B 29/39，gpt-oss 20B 35/39，比默认深度智能体分别少 5、2 和 2 个。每组只有 39 个任务，这些差值处于噪声范围内。

它们的 prompt token 用量分别是默认深度智能体的 2.6 倍、2.2 倍和 2.3 倍。Qwen3 8B 的单任务中位耗时达到 142.5 s，而默认深度智能体为 14.5 s。该耗时测于高负载共享 Mac，应视为上界。

## Token 开销与缓存的作用 {#s-deep-agents-0-7-tokens-and-what-a-cache-does-to-them}

深度智能体会在每次模型调用时发送自身全部工具的 schema。我们早前的测试在单次调用粒度测量了这笔开销。

**我们实测了**三种 harness 在 Mac（Apple M1 Max，10 核，64 GiB）上的 prompt token 用量。模型为 Ollama 上的 Qwen3 8B，温度 0，种子 42。每个任务在每种 harness 下各跑三次，共 27 次运行。三种 harness 分别是基于 `ollama` 客户端的纯循环、`create_agent` 和 `create_deep_agent`。[图](#fig-7-4) 展示了每一次模型调用。

```figure
id: fig-7-4
kind: chart
title: 三种 harness 下每次模型调用的 prompt token 数
claim: `create_agent` 在每次调用中发送的 prompt token 数与纯循环完全一致，而 Deep Agents 为每次调用增加了 2,075 到 2,251 个 token.
caption: 每个圆点代表在 Mac 上用 Qwen3 8B 发起的一次模型调用，每组三次运行的圆点彼此重合。每组上方的数字是单次运行的总 prompt token 数。 From capture/lab/summary/tokens-mac.json.
```

| 任务 | 模型调用次数 | 纯循环 | `create_agent` | `create_deep_agent` | 深度相对纯循环倍数 |
|---|---|---|---|---|---|
| 单词回答 | 1 | 28 | 28 | 2,279 | 81.4 倍 |
| 两次算术工具调用 | 2 | 480 | 480 | 4,818 | 10.0 倍 |
| 先写文件再读文件 | 3 | 773 | 773 | 7,013 | 9.1 倍 |

在整个任务集上，七个模型的总体倍率都在 3.6 到 4.3 倍之间，如[图](#fig-1-2b)所示。深度智能体的中位模型调用次数与纯循环相同。在 Claude Haiku 5.5 上它每次调用多发约 3,570 个 prompt token，在 Qwen3 8B 上多发约 2,160 个。

在本地模型上，这些多出来的 token 每次调用都要重新读取一遍。Qwen3 4B 的单任务中位耗时在深度智能体下为 22.6 s，纯循环仅 9.1 s。Qwen3 8B 上分别为 11.6 s 和 10.1 s。

在 Claude 上，缓存以原价十分之一读取这些 token。**我们实测了** API 为每次调用汇报的缓存读取量。在整组全部调用中，深度智能体的 prompt token 缓存命中率在 Haiku 上达到 96%，在 Sonnet 上达到 94%。而只标记系统提示词的纯循环，在两个模型上都只有 67%。[图](#fig-7-4d) 展示了每个任务的费用。

```figure
id: fig-7-4d
kind: chart
title: 纯循环与深度智能体在有无缓存时的单任务美元费用
claim: 按目录价计费时，深度智能体在 Claude 上的费用是纯循环的三倍，启用提示词缓存后在 Haiku 上降至 1.16 倍、在 Sonnet 上降至 1.24 倍.
caption: 每个圆点代表一个任务（对数刻度），黑色竖线为中位数。目录价按基础单价计算 token 费用，实付费用按 API 汇报的缓存读取量计算，右侧列出总计。 From capture/lab/bench/summary-mac.json.
```

Claude Haiku 5.5 上，深度智能体跑完 99 个任务花费 $0.052，纯循环为 $0.045。Claude Sonnet 5.5 上跑完 30 个任务花费 $0.327，纯循环为 $0.263。若无缓存按目录价计费，相同任务的费用将是纯循环的 3.10 倍和 3.14 倍。

## 0.7 版本的变化 {#s-deep-agents-0-7-what-changed-in-0-7}

更新日志列出了 `deepagents` 0.7.0 的变动 {{docs oss/python/releases/changelog}}：

- **待办清单改为按需启用。** `create_deep_agent` 不再默认添加 `TodoListMiddleware`。若需要 `write_todos`、`todos` 通道和规划提示词，需从 `langchain.agents.middleware` 导入并传入 `middleware=[TodoListMiddleware()]`。
- **基础提示词置空。** 原本内置的基础提示词已移除，`BASE_AGENT_PROMPT` 标记为弃用，将于 0.9.0 删除 {{code libs/deepagents/deepagents/graph.py}}。已知模型的 harness 配置档案仍可追加一小段文本。
- **新增 `delete` 工具。** 它用于删除文件或目录。`write_file` 现在会覆盖已有文件，不再报错。
- **输出文本变更。** 空的 `ls` 或 `glob` 现在返回 `No files found` 而非 `[]`，`read_file` 也不再带行号前缀栏。解析工具输出的代码需要相应修改。
- **移除后端工厂函数。** 现在需要直接传入后端实例，并且必须为 `StoreBackend` 显式提供 `namespace`。

`model=None` 仍被接受，仍默认指代通过 `langchain-anthropic` 调用的 Claude Sonnet 4.6，但自 0.5.3 起已弃用 {{code libs/deepagents/deepagents/graph.py}}。务必显式传入模型。

没有对应 harness 配置档案的模型（例如 Ollama 上的模型）会得到空的基础提示词。即使你不传系统提示词，`deepagents` 0.7.38 依然会发送一条空内容的 `SystemMessage`。我们在 Qwen3 8B 上的运行记录显示首次调用有两条消息且系统字符数为零：

```listing
title: 深度智能体在 Qwen3 8B 上的首次调用
source: capture/lab/T09-tokens-mac/05-analysis.txt
lang: text
note: 简单任务及其单次调用的汇总行。
---
('trivial', 'deep_agent') n 3 ok 3 calls [1, 1, 1] in_total [2279] out_total [2] secs median 46.07
    call: in 2279 out 2 msgs 2 sys_chars 0 tools 8 schema_chars 10527 -> []
```

这条空消息不消耗 token。在 Qwen3 上，带这条空消息和不带它的请求均计为 17 个 prompt token。

## 从 0.6 到 0.7 的提示词瘦身 {#s-deep-agents-0-7-the-0-6-to-0-7-prompt-cut}

更新日志宣称默认智能体单轮输入 token 减少了 65%，从 5,395 降至 1,895 {{docs oss/python/releases/changelog}}，并称仅工具描述就减少了 43%，从 4,005 降至 2,302。这两组数字均未标明所用分词器。

**我们实测了** Mac 上默认 `create_deep_agent()` 对消息 `hi` 发出的首次请求，分别在 `deepagents` 0.6.12 和 0.7.38 下使用默认 Claude 档案，不实际调用模型。我们用两种 tiktoken 分词器统计了请求大小，也将其发送到 Ollama 上的 Qwen3 8B 测了三次以获得 Qwen3 的计数。由于 Claude 分词器无法离线获取，我们的计数不可能与更新日志完全一致。

| 统计口径 | 0.6.12 | 0.7.38 | 降幅 |
|---|---|---|---|
| 系统提示词与工具 schema，`o200k_base` | 5,899 | 2,500 | 57.6% |
| 系统提示词与工具 schema，`cl100k_base` | 5,903 | 2,488 | 57.9% |
| 完整请求，Qwen3 | 5,814 | 2,543 | 56.3% |
| 仅工具描述，`o200k_base` | 3,099 | 1,126 | 63.7% |
| 工具与参数描述，`o200k_base` | 3,417 | 1,711 | 49.9% |

变化方向成立，但幅度不符：我们测得的降幅在 56% 到 58% 之间，而非 65%。工具描述 43% 的降幅也与我们两种描述口径都对不上。大部分缩减来自三个地方：系统提示词从 1,813 降至 275 个 token，`write_todos` 连同其 824 个 token 的描述移出了默认集合，`task` 的描述从 1,448 降至 280 个 token。

## harness 何时有帮助 {#s-deep-agents-0-7-when-the-harness-helps}

| 你的场景 | 是否使用 Deep Agents | 背后的数据 |
|---|---|---|
| 带提示词缓存的 Claude，且任务需要文件、子智能体或待办清单 | 是 | 129/129 个任务结果一致，费用为 1.16 到 1.24 倍 |
| Claude，搭配自有工具处理短问题 | 无收益，开销略增 | 结果一致，每次调用多约 3,570 个 prompt token |
| 8B 及以下本地模型 | 否 | 55 和 58 对 70 和 74（共 99 个任务），Qwen3 4B 耗时为 2.5 倍 |
| 14B 到 20B 本地模型 | 仅在自有任务实测后决定 | 30 个任务中比纯循环少通过 2 到 4 个 |
| 操作真实文件 | 是，在目标目录上配置 `FilesystemBackend` | Qwen3 4B 上从 2/20 升至 16/20 |
| 8B 及以下本地模型，但仍想用深度智能体 | 用配置档案隐藏文件工具，并先实测 | Qwen3 4B 文件任务 14/20，Qwen3 8B 总分 63/99（纯循环为 74） |
| 想让模型通过代码调用工具 | 先在自有任务上测试 | Haiku 上有无 `eval` 均为 39/39，三个本地模型均未调用 `eval` |
| 不支持提示词缓存的 provider | 做好 token 预算 | 目录价下费用为 3.10 到 3.14 倍 |

```takeaways
- 务必向 `create_deep_agent` 传入模型，因为 `model=None` 默认指代 Claude 且已弃用。
- 在支持提示词缓存的前沿模型上使用深度智能体，其表现可打平纯循环。
- 在 8B 及以下本地模型上优先使用纯循环或 `create_agent`。
- 只要任务操作真实文件，就传入将 `root_dir` 指向目标目录的 `FilesystemBackend`。
- 需要待办清单时，自行传入 `TodoListMiddleware`。
- 仅在测试自有任务分布后，再使用排除文件工具的配置档案。
- 仅在测试证明模型确实会调用 `eval` 且提高通过率时，再加入 `CodeInterpreterMiddleware`。
- 按 3.6 到 4.3 倍的 prompt token 做预算，在本地模型上还要预留单任务耗时开销。
- 升级到 0.7 时，同步更新解析 `ls`、`glob` 和 `read_file` 输出的代码。
```

Sources: capture/s_integrations.py, capture/out/41-deep-agent.txt, capture/out/53-draw-deep-agent.txt, capture/s_draw.py; libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0; capture/lab/bench/summary-mac.json, capture/lab/bench/summarize.py, capture/lab/bench/runs/main.jsonl, capture/lab/bench/runs/cost-ledger.jsonl, capture/lab/bench2/summary-bench2.json, capture/lab/bench2/kit2/run2.py, capture/lab/bench2/kit2/summarize2.py, capture/lab/bench2/runs/profiles.jsonl, capture/lab/bench2/runs/ptc.jsonl, capture/lab/bench2/runs/verify.jsonl, capture/lab/bench2/runs/cost-ledger.jsonl, capture/lab/bench2/logs/q-ptc.log, capture/lab/bench/kit/harnesses.py, capture/lab/bench/kit/env.py, capture/lab/bench/kit/checks.py, capture/lab/bench/data/tasks.jsonl, capture/lab/bench/data/anthropic-prices.json; capture/lab/summary/tokens-mac.json, capture/lab/T09-tokens-mac/04-agent-runs.jsonl, capture/lab/T09-tokens-mac/04-agent-runs.log, capture/lab/T09-tokens-mac/05-analysis.txt, capture/lab/T09-tokens-mac/01-baseprompt-0.7.38.jsonl, capture/lab/T09-tokens-mac/02-baseprompt-0.6.12.jsonl, capture/lab/T09-tokens-mac/03-qwen3-token-counts.jsonl, capture/lab/T09-tokens-mac/00-venv-da06-freeze.txt; libs/deepagents/deepagents/graph.py, libs/deepagents/deepagents/backends/filesystem.py, libs/deepagents/deepagents/middleware/_prompt_caching.py, and libs/deepagents/deepagents/middleware/filesystem.py at deepagents==0.7.38; docs.langchain.com at docs commit 04d4d4a (oss/python/releases/changelog, oss/python/deepagents/overview).
