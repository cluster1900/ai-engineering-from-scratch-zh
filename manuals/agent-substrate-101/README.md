# Agent Substrate 101

本手册讲解 Kubernetes 上的 Agent Substrate v1.0.0，从你的第一个 actor 讲到一个你能规划规模、升级和调试的集群，每个决定都有实测的答案。官方文档告诉你每个对象和参数做什么。本手册告诉你，当我们运行它、破坏它并恢复它之后实际发生了什么。网页版在 [aiengineeringfromscratch.com/manual-agent-substrate-101.html](https://aiengineeringfromscratch.com/manual-agent-substrate-101.html)，课程的每个 release 都会附上 PDF `aiefs-manual-agent-substrate-101.pdf`。

## 内容

- 9 个部分共 40 节，之后是十个参考节。第 1 部分把整个系统放进一页里讲清。第 2 到第 6 部分涵盖安装、actor、worker 与容量、身份与访问，以及网络。第 7 部分连接 kagent 1.0、agentgateway v1.7.0 和 Agent Executor。第 8 部分讲运维、故障与升级。第 9 部分构建四个可直接运行的 agent 示例。
- 每个实测数字都注明了机器和运行次数。本版尚未测量的页面会明确说明，第 8.5 节列出了下一版计划补测的运行项。
- 75 张图和一张封面图，均用 figure kit 绘制。图表直接读取摘要文件，而且大多数会展示每一次运行，而不仅仅是一个中位数。
- 177 段代码清单。每一段都截取自录制文件或锁定版本标签处的源码，audit 会逐行核验。
- 第 1.1 节将项目官网上的每条核心宣传与我们实测的结果并排对照。

## 文件

| 路径 | 内容 |
|---|---|
| `manual.json` | 清单：版本锁定、各部分、配色、来源、封面图 |
| `front.md`, `sections/` | 正文，每节一个文件 |
| `figures/src/` | 图的源文件，构建为 `figures/*.svg` |
| `capture/lab/` | 24 组录制实验，从 `A-quickstart` 到 `Z-bursts`。每组都包含脚本、原始输出，以及说明哪些行不可用的 README |
| `capture/lab/summary/` | 表格和图表读取的 38 个摘要文件 |
| `capture/lab/REDACTIONS.txt` | 提交前被裁剪、缩短或脱敏的每个文件及原因 |
| `capture/run.py` | 无须联网，直接从录制文件重建摘要并核对一致性 |
| `capture/demos/` | 四个演示程序及其录制结果：空闲挂起器、有状态 agent、工具沙箱和故障演练 |
| `research/brief.md` | 编写本手册所依据的研究简报 |

## 版本锁定

| 项目 | 值 |
|---|---|
| Agent Substrate | v1.0.0，commit `b34fbee742906494b5eb4f1f36987176bf8770a4`，发布于 2026-11-05 |
| kagent | v1.0.0 |
| agentgateway | v1.7.0 |
| Agent Executor | commit `a72b8ca4`，另有一项对比使用 release v0.3.1 |
| 核实日期 | 2026-11-12 至 2026-11-13 |

## 录制主机

| 手册中的名称 | 机器配置 |
|---|---|
| x86 服务器虚拟机 | 一台 24 vCPU、47 GB 内存的 KVM 虚拟机，支持嵌套 KVM |
| 另一台 x86 服务器虚拟机 | 一台 16 vCPU、23 GB 内存的 KVM 虚拟机，或一台 16 vCPU、31 GB 内存的 KVM 虚拟机。手册中会按内存大小加以区分 |
| Mac | 运行 Docker Desktop 的 Apple silicon 笔记本电脑，使用 arm64 发布镜像 |

所有集群均为包含 1 到 3 个节点的 kind 集群。kagent 和 Agent Executor 的运行在 CPU 上使用小型开源模型，大小 1 到 2 GB，速率 7 到 14 token/s，未使用 GPU。`capture/README.md` 列出了每组实验对应的机器。不要把不同机器上测得的数值直接拿来比较。

## 如何阅读

从前言“如何阅读本手册”开始。它用发布镜像安装 Agent Substrate 并唤醒一个 actor。完整地读一遍第 1 部分。之后直接翻到回答你问题的那一页。出故障时，从第 8.3 节的症状表开始查起。

## 重新运行录制

这些录制需要 Kubernetes 集群，因此不能在 CI 中执行。每组实验的脚本都在 `capture/lab/` 对应的目录里，`capture/README.md` 列出了机器、版本与方法。`capture/demos/` 中的四个演示各有自己的 README 和 `run.sh`。

摘要可以离线重建：

```bash
cd manuals/agent-substrate-101
python3 capture/run.py --check
```

检查命令会在临时目录里重建每份摘要，并与已提交的文件逐一比对。因为它不会启动集群，所以会为录制步骤打印一行 `skipped:`。

## 构建与检查

在仓库根目录下运行：

```bash
node manuals/_shared/figkit.js build manuals/agent-substrate-101
node site/build-manuals.js
node scripts/audit_manuals.js --manual agent-substrate-101
```

audit 必须报告 `TOTAL 0`。契约见 [manuals/AUTHORING.md](../AUTHORING.md)。
