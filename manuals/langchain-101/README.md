# LangChain 101

LangChain Python 技术栈全解：从判断是否需要它开始，一直讲到能流式输出、能暂停等待审批、能抗住崩溃并留下追踪记录的智能体，最后落地为一个运行该智能体的生产服务。本手册覆盖 `langchain` 1.5.0、`langchain-core` 1.8.0、`langgraph` 1.2.22 和 `deepagents` 0.7.38。每个选型决策都有实测记录的答案。官方文档告诉你每个类和参数是做什么的，本手册则告诉你当我们实际运行它、刻意搞坏它并测量它时究竟发生了什么。网页版位于 [aiengineeringfromscratch.com/manual-langchain-101.html](https://aiengineeringfromscratch.com/manual-langchain-101.html)，每次课程发行版都会附上 PDF 文件 `aiefs-manual-langchain-101.pdf`。

## 内容概览

- 9 个部分共 60 节正文，外加 11 节参考内容。每个部分开篇都给出有实测运行支撑的明确立场。第 1 部分讲选型决策：把官方声明摆在我们的实测旁，在带状态检查器的 99 任务套件上横向对比四套 harness，并跟完一次智能体运行。第 2 部分借助真实运行的追踪深入运行时内部。第 3 部分覆盖安装、模型、消息与工具。第 4 部分覆盖 `create_agent`、按提供方区分的结构化输出、大量工具、中间件、重试与护栏。第 5 部分覆盖流式输出、检查点器、持久性、存储与长对话线程。第 6 部分覆盖 LangGraph 控制流。第 7 部分覆盖检索、MCP、Deep Agents 与 LangSmith。第 8 部分覆盖 Agent Server、Agent Chat UI、成本、安全（含 Deep Agents 的文件规则与存储命名空间）、版本升级、错误排查以及故障演练。第 9 部分构建一个结合 Postgres、审批流、跨度追踪、故障注入、评测与多工作进程的 FastAPI 服务，并在 Qwen3 4B、Qwen3 14B 与 Claude Haiku 5.5 上实测运行。五个完整智能体示例穿插在各自对应的部分中。
- 每个实测数字都标明了来源机器与运行次数。本版尚未测量的页面会明确说明，第 8.8 节列出了计划在下一版补充的运行。
- 94 张插图与 1 张封面图，均用 figure kit 绘制，其中图表直接读取汇总文件。
- 287 段代码清单，每一段都截取自离线捕获或锁定版本标签的源码，审核脚本会逐行核对。
- 第 1.1 节把项目官网的每条主打声明与我们的实测结果并列对照。
- 参考部分收录了 `create_agent` 参数、中间件钩子与类、流模式、检查点器与存储 API、环境变量、错误文本、术语表、32 处来源冲突登记表，以及任务套件基准评测的方法。

## 文件说明

| 路径 | 内容 |
|---|---|
| `manual.json` | 清单文件：版本锁定、各部分结构、调色板、来源与封面图 |
| `front.md`、`sections/` | 正文内容，每节一个文件 |
| `figures/src/` | 插图源码，构建生成 `figures/*.svg` |
| `capture/run.py`、`capture/s_*.py` | 捕获套件：不使用密钥，也不使用伪造聊天模型；需要模型时调用本地 Ollama 上的 Qwen3 4B，并将代码清单所引用的文件写入 `capture/out/` |
| `capture/lab/` | 51 个实验目录：`T01-overhead-mac` 至 `T20-mcp-edges-mac`、`TRC-tracing-mac` 与 `T21-langsmith-account-mac`，在以 `-x86`、`-x86-real` 和 `-mac-real` 结尾的目录中重新跑了真实模型实验，另有 `internals/` 中的运行时追踪、`bench/` 中的任务套件基准评测、`bench2/` 中的第二轮基准评测、`multiagent/` 中的多智能体运行、`last-two-mac/`、第 9 部分生产服务所在的 `prodapp-mac/`，以及五个示例的录制运行。每个目录都保存了脚本与原始输出，`capture/lab/README.md` 标明了不应使用的行 |
| `capture/lab/summary/` | 供表格和图表读取的 48 份汇总文件，由 `capture/labsum.py` 重建。基准评测通过 `capture/lab/bench/summarize.py` 生成自己的汇总文件 `capture/lab/bench/summary-mac.json`。`capture/labsum.py` 还会重建 `capture/lab/prodapp-mac/summary/` 中的 10 份汇总文件以及 `capture/lab/prodapp-mac/runs/summary/` 中的 2 份运行汇总 |
| `capture/demos/` | 五个示例项目，各自包含一份 README 和一个 `run.sh`：SQL 智能体、检索智能体、带记忆的助手、深度智能体与故障演练 |

## 版本锁定

| 项目 | 版本与说明 |
|---|---|
| `langchain` | 1.5.0，提交 `c2f4036e4c6ca45a8da8a42d8e07a25d2ea48b8f` |
| `langchain-core` | 1.8.0 |
| `langgraph` | 1.2.22，附带 `langgraph-checkpoint` 4.3.2、`langgraph-prebuilt` 1.1.2 与 `langgraph-checkpoint-postgres` 3.2.1 |
| `langgraph-checkpoint-sqlite` | 3.1.3 |
| `deepagents` | 0.7.38 |
| `langsmith` | 0.14.17 |
| 提供方包 | `langchain-openai` 1.8.0、`langchain-anthropic` 1.7.10、`langchain-ollama` 1.1.0 |
| Python | 3.11 或更高版本 |
| 验证日期 | 2026-11-14 |

`capture/requirements.txt` 写明了精确版本，第 R.8 节给出了每个代码仓库的提交哈希。

## 录制机器

| 手册中的称呼 | 机器配置 |
|---|---|
| 那台 Mac | 一台 10 核、64 GiB 内存的 Apple M1 Max 笔记本，运行 Ollama 承载本地模型，同时运行基准评测与第 9 部分的 Anthropic API 客户端、T21 的托管 LangSmith API 客户端，以及搭配 PostgreSQL 14 的第 9 部分服务 |
| x86 服务器虚拟机 | 一台 32 vCPU、48 GiB 内存的 KVM 虚拟机，运行 PostgreSQL 16 与 Agent Server |

本地模型包括 Qwen3 0.6B、1.7B、4B、8B、14B 和 30B-A3B，以及 gpt-oss 20B，嵌入模型使用 `nomic-embed-text`，全部运行在 Ollama 上。Claude Haiku 5.5 和 Claude Sonnet 5.5 通过 Anthropic API 参与任务套件基准评测，共花费 $0.93。Claude Haiku 5.5 还运行了第 9 部分的 20 项评测（64 次调用，花费 $0.011），以及针对第 8.4 节文件规则的 60 次攻击测试（134 次调用，花费 $0.021）。另有一批实验从那台 Mac 使用免费版的新 LangSmith 账号运行，留存文件中的账号 ID 已脱敏替换。`capture/lab/README.md` 列出了每个实验对应的机器。请勿把一台机器上的数字与另一台机器上的数字直接对比。

## 如何阅读

从卷首的「如何阅读本手册」开始，它会带你用 `capture/requirements.txt` 安装技术栈并运行一次捕获套件。接着请完整通读第 1 部分。之后按需翻到解答你当前问题的章节即可。遇到故障时，直接从第 8.6 节和第 R.6 节的错误对照表查起。

## 重新运行录制

实验记录依赖 Mac 和 x86 服务器虚拟机上的 Ollama 与 Postgres，因此无法在 CI 中直接运行。每项实验的脚本都放在 `capture/lab/` 下各自目录中，第 R.10 节列出了所有实验、机器、运行次数与方法。`capture/demos/` 下的五个示例各自带有 README 和 `run.sh`。

捕获文件与汇总文件可以离线重建并核验：

```bash
cd manuals/langchain-101
python3 capture/run.py --check
```

检查命令会重新运行捕获套件并逐一比对 `capture/out/` 中的文件，还会根据实验记录重建每份汇总并与仓库中的文件核对。由于不会启动 Ollama 或 Postgres，它会针对实验运行打印一行 `skipped:`。

## 构建与检查

在仓库根目录执行：

```bash
node manuals/_shared/figkit.js build manuals/langchain-101
node site/build-manuals.js
node scripts/audit_manuals.js --manual langchain-101
```

审核必须输出 `TOTAL 0`。编写规范见 [manuals/AUTHORING.md](../AUTHORING.md)。
