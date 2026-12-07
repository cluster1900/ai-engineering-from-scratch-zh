# 带子智能体和文件的深度智能体

> 本地模型上的深度智能体用七次模型调用完成了规划、写作与委派审阅，但即便是一个短任务，其首次调用就发送了 3,651 个 prompt token。

你需要一个智能体来起草文档、请第二个智能体审阅，再按意见完成修改。Deep Agents 一次调用就能把文件工具、`task` 工具和子智能体都配齐。但你仍需要弄清每次调用花费了多少成本，以及不理想的结果究竟出在哪个环节。

读完本节后，你能基于本地模型构建一个带单个子智能体的深度智能体。你还能记录每次模型调用的 token 用量，并逐次调用拆解整次运行。

## 演示程序构建的内容 {#s-a-deep-agent-with-a-subagent-and-files-what-the-demo-builds}

这段代码是我们自己编写的。它使用 `deepagents` 0.7.38 搭配 `ChatOllama` 和 Qwen3 8B，温度设为 0、种子为 42，并关闭推理模式。

演示程序保留了默认后端，把文件存放在智能体状态里，方便你观察每一次调用。在[第 1.2 节](#s-do-you-need-langchain)的任务集上，这套配置在 Qwen3 4B 和 8B 的文件与检索任务中都输给了纯循环。正如[第 7.4 节](#s-deep-agents-0-7)所示，需要操作真实文件时务必传入 `FilesystemBackend`。

本演示应用了以下章节：

- [Deep Agents 7.4](#s-deep-agents-0-7)：内置工具、虚拟文件系统，以及 0.7 版本不再默认包含的 `TodoListMiddleware`。
- [子图与多智能体模式](#s-subgraphs-and-multi-agent-patterns)：`task` 工具把子智能体作为独立智能体来运行。
- [成本：框架与纯 SDK 循环对比](#s-cost-the-framework-against-a-plain-sdk-loop)：从 `usage_metadata` 读取每次调用的 token 消耗。

主智能体配有一个名为 `editor` 的子智能体。子智能体是一个字典，包含名称、供主智能体阅读的描述，以及它自己的系统提示词：

```listing
title: 深度智能体及其 `editor` 子智能体
source: capture/demos/deep-agent/deep_agent.py
lang: python
---
    agent = create_deep_agent(
        model=model,
        system_prompt="You write clear technical documents. Keep the files you write in /notes/.",
        subagents=[{**EDITOR, "model": model}],
        middleware=[TodoListMiddleware()],
        checkpointer=InMemorySaver(),
    )
```

任务要求针对三项变更起草发布说明，交由 `editor` 审阅、应用修改并输出终稿。`editor` 的系统提示词要求找出超过 25 个词的句子以及被动语态的句子。它只返回修改建议，不直接修改文件。

一个回调负责记录每次模型调用。它从回复中读取 `usage_metadata`，从调用元数据中读取 `lc_agent_name`。Deep Agents 会把子智能体的该名称设为 `editor`，因此回调能把两个智能体区分开来。

## 录制运行结果 {#s-a-deep-agent-with-a-subagent-and-files-the-recorded-run}

整次运行耗时 62.0 s，发起了七次模型调用。首次调用花了 22.6 s，其中包含 Ollama 加载模型的时间：

```listing
title: 七次模型调用
source: capture/lab/deep-agent/run.log
lang: text
---
  call  1  main    in  3651  out  120   22.6 s  -> write_todos
  call  2  main    in  3872  out  124    6.7 s  -> write_file
  call  3  main    in  4016  out   58    3.2 s  -> task
  call  4  editor  in  1977  out   27    8.4 s  -> read_file
  call  5  editor  in  2113  out  143    7.4 s  -> answer
  call  6  main    in  4225  out  104    6.3 s  -> write_todos
  call  7  main    in  4446  out  111    7.4 s  -> answer
```

主智能体先写下待办清单，接着写入 `/notes/release-2.0.md`，再调用 `task`。`editor` 读取该文件后返回了审阅结果。主智能体随后更新待办清单并回复了文件正文。它从未调用 `edit_file`，因为 `editor` 没有给出任何修改建议：

```listing
title: `editor` 返回的内容
source: capture/lab/deep-agent/run.log
lang: text
note: 回复中附带的文件副本在省略号处截断。
---
  result    task: The file `/notes/release-2.0.md` has been read successfully. Here is the content: ``` ## Version 2.0 Release Notes The sync command now resumes an interrupted upload from the last finished part, ensuring seamless continuity for large file transfers. … ``` No sentences in this file exceed 25 words, and there are no sentences in passive voice. Therefore, no fixes or improvements are needed.
```

而这次运行实际写出的文件里明明包含两个被动语态句子：

```listing
title: 最终文件中的两句话
source: capture/lab/deep-agent/run.log
lang: text
---
The config file has been moved from ~/.tool.toml to the XDG config folder. The old path still works for one release, ensuring backward compatibility during the transition.

The --verbose flag has been removed. Use --log-level debug in its place for detailed logging and debugging information.
```

## 运行结果说明了什么 {#s-a-deep-agent-with-a-subagent-and-files-what-the-run-shows}

**我们实测了** Mac（Apple M1 Max，10 核，64 GiB，Ollama 0.31.1）上的一次完整运行。主智能体发起 5 次模型调用，消耗 20,210 个 prompt token；`editor` 发起 2 次调用，消耗 4,090 个 prompt token。两者合计发送了 24,300 个 prompt token、收到 687 个输出 token，最终产出了一份 458 个字符的文件。[图](#fig-7-5) 展示了每次调用。

```figure
id: fig-7-5
kind: chart
title: 深度智能体每次模型调用的 prompt token 数
claim: 主智能体的每次调用都发送了超过 3,600 个 prompt token，而少了两个工具的 `editor` 每次大约只发一半.
caption: 每个圆点代表在 Mac 上用 Qwen3 8B 跑完单次运行中的一次模型调用。蓝点是主智能体，靛蓝点是 `editor`。坐标轴标签表示该次调用请求的工具。 From capture/lab/summary/demos-mac.json.
```

面对大约 100 个词的任务，主智能体的首次调用就发送了 3,651 个 token。其中绝大部分来自 harness 本身，即 Deep Agents 的系统提示词和 9 个工具的 schema。[第 7.4 节](#s-deep-agents-0-7)测得 Qwen3 8B 上这套 harness 每次调用额外增加 2,075 到 2,251 个 token，而后续每次调用还要在此基础上不断叠加历史消息。

`editor` 只有 7 个工具，即不包含 `task` 和 `write_todos` 的文件工具。它的消息列表里只有自己的系统提示词和主智能体传来的任务描述，因此单次调用体积大约只有主智能体的一半。子智能体正是把冗长的支线任务隔离在主智能体上下文之外的手段。

审阅失误完全是模型自身的结果。`editor` 漏掉了两句被动语态，而主智能体直接信任了这份审阅意见。LangChain 忠实执行了模型请求的每一步：写文件、调用 `task`、读文件以及更新待办。换用更强的模型，或者用代码直接检查被动语态，都有可能改变结果。前者取决于模型选型，后者则取决于你编写的工具。

```takeaways
- 为深度智能体的每次模型调用记录 `usage_metadata` 和 `lc_agent_name`。
- 在当前固定版本下，要预期主智能体每次调用消耗超过 3,600 个 prompt token。
- 给子智能体编写聚焦的系统提示词，因为它只能看到分派给它的任务描述。
- 当审阅规则属于机械性检查时，用代码核验审阅子智能体的产出。
- 在 0.7 版本中需要 `write_todos` 时，手动传入 `TodoListMiddleware`。
- 在 8B 及以下本地模型上操作真实文件时，务必传入 `FilesystemBackend`。
```

Sources: capture/demos/deep-agent/deep_agent.py, capture/demos/deep-agent/run.sh, capture/demos/deep-agent/README.md; capture/lab/deep-agent/run.log, capture/lab/deep-agent/run.jsonl, capture/lab/summary/demos-mac.json; libs/deepagents/deepagents/graph.py and libs/deepagents/deepagents/middleware/subagents.py at deepagents 0.7.38; libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0.
