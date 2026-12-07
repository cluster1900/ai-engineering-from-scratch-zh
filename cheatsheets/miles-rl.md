---
id: miles-rl
title: RL Post-Training with Miles
code: PM
subtitle: 在单块 GPU 上运行 GRPO，监控训练进程，停掉挂死的引擎，并排查常见故障。
hue: 205
sources: manuals/miles-101
source_hash: b3fd372636af8146
---

## 单卡运行布局
type: architecture
from: manuals/miles-101/front.md, manuals/miles-101/capture/gpu/miles_grpo.py, manuals/miles-101/capture/gpu/watchdog.sh, manuals/miles-101/capture/gpu/heat-guard.sh

```arch
node | host | 1,1 | Host | docker run | client
node | box | 2,1 | Container | radixark/miles | process
node | eng | 3,1 | Rollout engine | SGLang, mem 0.4 | gpu
node | trn | 4,1 | Trainer | FSDP on one GPU | gpu
node | guard | 1,2 | Heat guard | pause at 84 C | process
node | wd | 2,2 | Watchdog | 10 checks | queue
node | launch | 3,2 | Launcher | execute_train | process
node | log | 4,2 | Run log | step lines | store
edge | host | box | run
edge | box | eng | rollout
edge | eng | trn | samples
edge | trn | log | lines
edge | wd | box | stop
edge | guard | host | pause
edge | launch | eng | start
```

## 一步 GRPO
type: flow
from: manuals/miles-101/capture/gpu/miles_grpo.py, manuals/miles-101/capture/gpu/watchdog.sh

1. **Rollout**：引擎为 32 条 prompt 各生成 8 个回答。
2. **Reward**：`--rm-type math` 为每个回答打分。
3. **Train**：用 256 条样本执行一次参数更新。
4. **Watch**：watchdog 每 30 s 统计一次 503 错误数。

## 首次运行，四条命令
type: annotated-code
lang: bash
from: manuals/miles-101/front.md

```bash
docker pull radixark/miles:latest                 # the tag moves, so record the digest
mkdir -p ~/miles-lab/runs ~/.cache/huggingface    # lab folder and model cache
docker run --rm --name miles-plain --gpus all     # start the container with the GPUs
grep -o "'rollout/raw_reward': [0-9.]*" runs/plain.log   # reward of each step
```

## 运行与检查一步
type: task-table
from: manuals/miles-101/front.md, manuals/miles-101/capture/gpu/miles_grpo.py

| 任务 | 代码 |
|---|---|
| 拉取镜像 | `docker pull radixark/miles:latest` |
| 创建实验目录 | `mkdir -p ~/miles-lab/runs ~/.cache/huggingface` |
| 启动一次运行 | `docker run --rm --name miles-plain --gpus all` |
| 读取奖励值 | `grep -o "'rollout/raw_reward': [0-9.]*" runs/plain.log` |
| 设置步数 | `-e MILES_NUM_ROLLOUT=<steps>` |
| 命名本次运行 | `-e MILES_RUN=<name>` |
| 固定随机种子 | `-e MILES_SEED=<seed>` |
| 追加 Miles 旗标 | `-e MILES_EXTRA_ARGS="<flags>"` |

## 停止与保护
type: command-table
from: manuals/miles-101/capture/gpu/watchdog.sh, manuals/miles-101/capture/gpu/heat-guard.sh

| 命令 | 作用 |
|---|---|
| `docker stop "$name"` | watchdog 在达到击倒次数后停止本次运行。 |
| `docker pause "$c"` | 温控守卫在 GPU 达到 84 C 时暂停容器。 |

## 要紧的默认值
type: defaults
from: manuals/miles-101/capture/gpu/miles_grpo.py, manuals/miles-101/capture/gpu/watchdog.sh

| 设置 | 默认值 | 说明 |
|---|---|---|
| `MILES_NUM_ROLLOUT` | 12 | 单次运行的步数 |
| `MILES_MODEL` | Qwen3-0.6B | 启动器下载的模型 |
| `--rollout-batch-size` | 32 | 每步的 prompt 数 |
| `--n-samples-per-prompt` | 8 | 每条 prompt 的回答数 |
| `--sglang-mem-fraction-static` | 0.4 | 引擎占用的 GPU 显存比例 |
| `--update-weight-buffer-size` | 536870912 | 权重更新桶大小（字节） |
| Watchdog 阈值 | 100 | 60 s 内计为一次击倒的错误行数 |
| Watchdog 检查次数 | 10 | 停止运行前需连续触发的击倒次数 |

## 脚本里的信号
type: concepts
from: manuals/miles-101/capture/gpu/heat-guard.sh, manuals/miles-101/capture/gpu/watchdog.sh

- **Heat guard（温控守卫）**：当 GPU 温度达到 84 C 时暂停容器。
- **恢复规则**：45 s 后且温度降至 74 C 及以下时恢复，最长等待 120 s。
- **Strike（击倒）**：单次检查统计到超过 100 行 `503 Service Unavailable`。
- **Errors**：容器最近 60 s 日志中统计到的 503 行数。
- **Done 文件**：当 `queue2.done` 存在时守卫退出。

## 修这些常见故障
type: troubleshooting
from: manuals/miles-101/capture/gpu/watchdog.sh, manuals/miles-101/capture/gpu/heat-guard.sh, manuals/miles-101/capture/gpu/miles_grpo.py

| 症状 | 原因 | 修复 |
|---|---|---|
| Watchdog 以退出码 2 退出 | `docker ps` 失败，watchdog 看不到运行中的容器 | 启动 Docker，然后重启 watchdog |
| Watchdog 打印 docker logs failed | 某次检查没能读到日志 | 该次检查不计数。核对容器名称 |
| 运行持续刷 503 错误 | rollout 引擎已挂死，但训练器仍在发请求 | watchdog 会在连续 10 次击倒后停掉它。查看第一条 503 上方的引擎日志 |
| 温控守卫从不暂停容器 | 容器镜像不是 `radixark/miles:latest` | 使用 `radixark/miles:latest` 启动运行 |
| 温控守卫一启动就退出 | 上一次会话遗留了完成标记文件 | 若没有队列在使用，删除 `queue2.done` |
| 容器一直处于暂停状态 | 守卫在持有暂停期间被停掉了 | 守卫退出时会恢复容器。重新启动守卫 |
| 温控守卫没有恢复运行 | GPU 温度一直高于 74 C | 最长 120 s 后会自动恢复。检查 GPU 温度 |
| 启动时报显存错误 | 引擎显存占比对这块 GPU 太高 | 调低 `--sglang-mem-fraction-static` |

## 问题
type: qa
from: manuals/miles-101/capture/gpu/watchdog.sh, manuals/miles-101/capture/gpu/heat-guard.sh

- **为什么阈值是 100？** 这是每 60 s 的默认错误上限。超过该值记为一次击倒。
- **为什么要 10 次检查？** 连续 10 次击倒才会停止运行。
- **为什么间隔 30 s？** watchdog 每次检查之间等待 30 s。
- **为什么守卫恢复前要等待？** 它在 45 s 后且温度降到 74 C 时恢复，最多等 120 s。

## 提示
type: tips
from: manuals/miles-101/capture/gpu/miles_grpo.py, manuals/miles-101/capture/gpu/watchdog.sh, manuals/miles-101/capture/gpu/heat-guard.sh

- 给每次运行起一个唯一的 `MILES_RUN` 名称。
- 保持 32 条 prompt 乘以 8 个回答等于全局 batch 大小 256。
- 复现实验时设置 `MILES_SEED`。
- 启动 watchdog 时传入与运行容器相同的容器名。
- 若没有队列在使用，启动温控守卫前先删掉 `queue2.done`。
