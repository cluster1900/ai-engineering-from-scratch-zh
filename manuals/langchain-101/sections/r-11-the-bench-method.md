# 基准测试方法

> 基准测试在五个本地模型和两个 Claude 模型上运行了 99 个带状态检查器的任务，每任务跑一次，附带 Wilson 置信区间以及应剔除的数据行清单。

## 基准套件 {#s-ref-the-bench-method-the-kit}

基准套件是位于[基准测试目录](manuals/langchain-101/capture/lab/bench)中的一组 Python 文件。它只驱动真实模型，没有任何一行数据来自假模型、桩服务器或脚本化回复。

| 文件 | 作用 |
|---|---|
| `kit/gen_tasks.py` | 基于固定数据生成 100 个任务：12 件商品目录、包含 48 位客户和 240 笔订单的 SQLite 商店库以及 26 篇虚构文档 |
| `kit/oracle.py` | 对每个任务执行正确的工具调用并验证全部通过，再验证不调用工具的智能体会全部失败 |
| `kit/env.py` | 各任务族的工具定义，每个工具都被包装以记录参数、返回结果与耗时 |
| `kit/harnesses.py` | 四种脚手架实现（原生循环、`create_agent`、手写 `StateGraph` 与 `create_deep_agent`），另附第五种用于 `FilesystemBackend` |
| `kit/checks.py` | 各类状态检查器与失败类别判定 |
| `kit/models.py` | 模型配置、调用计数器与成本账本 |
| `kit/run.py`、`kit/structured.py`、`kit/toolscale.py` | 三个运行入口：任务套件、结构化输出与工具数量扩展 |
| `summarize.py` | 读取原始记录并生成 `summary-mac.json`，基准测试各节的所有数字与图表均来源于此 |

**检查器（Checker）：** 根据工具造成的实际改动判定任务是否通过的函数。它检查已执行的查询及其参数、数据库哈希、任务目录里的文件以及笔记存储。只有针对需要给出答案的问题、且模型没有调用 `submit_answer` 时，它才会读取最终文本。

**失败类别（Failure category）：** 任务失败时按固定优先级命中的第一个原因。抛出的异常归类为 `loop_step_limit`、`parse_error` 或 `harness_error`。把工具调用写成纯文本归类为 `malformed_output`。调用不存在的工具或漏调必需的查询归类为 `wrong_tool`。

必需查询执行失败归类为 `wrong_args`。模型拒绝作答归类为 `gave_up`。其余失败一律归类为 `wrong_final_state`。

## 任务构成与抽样 {#s-ref-the-bench-method-tasks-and-sampling}

套件包含五个任务族、每族 20 个、共 100 个任务。所有统计表都剔除了 `sql19`，因此有效套件为 99 个任务。该任务询问商品数量最多的品类，而实际上有两个品类并列 5 件，参考答案却只写死了其中一个。

**分层子集（Stratified subset）：** 每个任务族中编号为 01、04、07、10、13 和 16 的共 30 个任务。未跑完整套件的模型均跑这一子集，其中不包含 `sql19`。

| 运行入口 | 模型 | 每格任务数 |
|---|---|---|
| 任务套件：原生循环与深度智能体 | Qwen3 4B、Qwen3 8B 与 Claude Haiku 5.5 | 99 |
| 任务套件：原生循环与深度智能体 | Claude Sonnet 5.5、gpt-oss 20B、Qwen3 14B 与 Qwen3 30B-A3B | 30 |
| 任务套件：`create_agent` 与 `StateGraph` | Qwen3 4B、Qwen3 8B | 30 |
| 任务套件：`FilesystemBackend` | Qwen3 4B、Qwen3 8B 与 Claude Haiku 5.5 | 20 个文件任务 |
| 结构化输出 | Qwen3 4B、Qwen3 8B 与 Claude Haiku 5.5 | 39（Qwen3 4B 的 `ProviderStrategy` 为 10） |
| 工具数量 | Qwen3 4B 与 Claude Haiku 5.5 测 4 档规模，Qwen3 8B 测 2 档 | 10 个链式任务 |

## 运行设置 {#s-ref-the-bench-method-settings}

本地模型在 Mac 上通过 Ollama 0.31.1 运行，设置为温度 0、种子 42、上下文 16,384 token。输出上限一般为 1,024 token，gpt-oss 20B 与 Qwen3 30B-A3B 放宽至 4,096 token。除 gpt-oss 20B 设为 `low`、Qwen3 30B-A3B 开启思考外，其余均关闭思考模式。Qwen3 4B 使用 `4b-instruct-2507` 的 `Q4_K_M` 量化版本。

Claude 模型在 Mac 上通过 `langchain-anthropic` 1.7.10 调用 Anthropic API。由于 API 拒绝为这些模型传入温度参数，套件不传温度，使用 Claude 默认采样设置。输出上限为 1,024 token。所有脚手架每轮对话上限为 10 次模型调用，启用工具选择器时放宽至 20 次。

依赖包版本固定为 `langchain` 1.5.0、`langchain-core` 1.8.0、`langgraph` 1.2.22、`deepagents` 0.7.38 和 `langchain-ollama` 1.1.0。

## Ollama 上单次贪心运行即可 {#s-ref-the-bench-method-one-greedy-run-is-enough-on-ollama}

**我们实测了** Mac 上 Qwen3 4B 在两种脚手架下对 30 任务子集各跑三轮的表现。三轮运行在每一个任务上给出的结果、token 数和工具调用完全一致。在温度 0 且固定种子时 Ollama 是确定性复现的，因此重复第二次贪心运行不会增加任何新信息。

**我们实测了**同一批 30 个任务在原生循环下、温度设为 0.7 且种子分别取 1、2、3 时的表现。三次通过数分别为 24、23 和 23，共有 5 个任务在不同种子间改变了成败结果。[图](#fig-r-11)展示了全部六次运行。

```figure
id: fig-r-11
kind: chart
title: 三次贪心运行完全一致，三次采样运行则出现波动
claim: 温度为 0 时 Qwen3 4B 的三次运行在全部 30 个任务上结果完全一致，而温度为 0.7 时有 5 个任务随种子变化.
caption: 每一列代表子集中的一个任务，每一行代表一轮运行。实心方格表示通过，玫瑰色方格表示失败。琥珀色标记标出在不同种子间结果发生变化的任务。 From capture/lab/bench/summary-mac.json.
```

因此单次贪心结果就是模型的一份样本。由于任务集合固定且每项只跑一次，每个格子的区间反映的是在该套件通过率上的 Wilson 置信区间。它衡量的不是重复运行的波动，且只适用于本套件。更换种子或温度会改变个别任务的成败，但几乎不改变整体通过数：贪心为 23，采样为 23 至 24。

## 置信区间 {#s-ref-the-bench-method-intervals}

基准测试各节中的每个通过率都附带 95% Wilson 区间，区间宽度取决于任务数：

| 任务数 | 通过一半 | 通过 80% | 全部通过 |
|---|---|---|---|
| 10 | 0.24 至 0.76 | 0.49 至 0.94 | 0.72 至 1.00 |
| 30 | 0.33 至 0.67 | 0.63 至 0.90 | 0.89 至 1.00 |
| 39 | 0.34 至 0.64 | 0.64 至 0.89 | 0.91 至 1.00 |
| 99 | 0.40 至 0.59 | 0.71 至 0.87 | 0.96 至 1.00 |

在同一批任务上对比两个格子属于配对比较，因此基准测试还会统计两者结果一致的任务数。配对计数比单纯并排看两个区间更具分辨力。

## 计时口径 {#s-ref-the-bench-method-time}

套件从模型开始回调到结束回调之间统计每次模型调用耗时，在工具包装器内统计每次工具耗时。框架耗时等于总挂钟耗时减去这两部分，其中也包含所有脚手架共用的套件调用计数器开销。

测试期间 Mac 与其他任务共享资源，请将所有耗时视作上限，并只在同一张表内部横向比较时间。

## 成本核算 {#s-ref-the-bench-method-cost}

套件为每次 Claude 调用写入一条账本记录，记下 API 返回的用量及 2026-11-14 的官方目录价，并在账本触及预算上限时于下一次调用前中止。首轮基准测试共发起 2,589 次调用，花费 $0.93。下文的后续实验分开计账。

账本在每次调用中将缓存写入 token 记为 0，并按基础输入价计费。如果 API 实际按 1.25 倍对缓存写入计费，我们的美元金额就偏低。原生循环格子的偏差上限为 12.7%。深度智能体格子的偏差约为 6%：Haiku 上为 4.6%，Sonnet 上为 6.4%，合并为 6.1%。这样折算下来，深度智能体相对原生循环的成本倍数只会更低，绝不会更高。

## 第二轮基准与多智能体运行 {#s-ref-the-bench-method-the-second-bench-and-the-multi-agent-runs}

后续两组实验复用了首轮基准的套件和任务数据，只改动了脚手架本身。

| 目录 | 测试内容 | 相关文件 |
|---|---|---|
| `bench2/` | 脚手架配置档 A 与 B、带提示与不带提示的 `eval` 工具，以及搭配 Qwen3 14B 打分器的 `RubricMiddleware` | `kit2/run2.py` 负责运行，`kit2/summarize2.py` 生成 `summary-bench2.json`，`kit2/docs_table.py` 将文档表格转为 `docs-eval-table.json` |
| `multiagent/` | Haiku 与 Qwen3 14B 上的五种多智能体模式，以及 Haiku 上 Claude Agent SDK 与深度智能体的对比 | `kit/run_patterns.py` 和 `kit/run_sdk.py` 负责运行，`kit/summarize_patterns.py` 生成 `capture/lab/summary/multiagent-mac.json` |

`bench2/` 的本地模型行运行在我们为其单独启动的第二个 Ollama 0.31.1 实例上，拥有独立的模型缓存。该实例首次启动时启用了量化 KV 缓存和 flash attention，产出了 8 条对照行（Qwen3 4B 和 Qwen3 8B 各 4 条）。随后我们按首轮基准的默认配置重启了该服务，并将那 8 条记录移至 `bench2/runs/excluded/`。重启后，3 个对照任务的工具调用与提示词 token 数与首轮基准完全一致。

本地模型的配置档与 eval 数据行全部采自重启之后。汇总脚本从首轮基准读取原生循环与默认深度智能体的对照行。Qwen3 14B 与 gpt-oss 20B 的深度智能体格子合并了相同配置下的 12 条旧运行与 27 条新运行。

[图](#fig-r-11b) 展示了第二轮基准中每个格子及其置信区间。

```figure
id: fig-r-11b
kind: chart
title: 第二轮基准中每个格子的通过率及置信区间
claim: 99 个任务的格子区间宽度为 18 至 19 个百分点，而 30 个任务的格子区间宽度最高达 34 个百分点.
caption: 每一行代表一个实验格子。圆点为通过率，须线为 95% Wilson 区间。玫瑰色计数标注任务数少于 30 的格子。 From capture/lab/bench2/summary-bench2.json.
```

`bench2/` 中的 Haiku 共发起 370 次调用、花费 $0.0695，记录位于 `bench2/runs/cost-ledger.jsonl`。多智能体实验中的 Haiku 共记有 1,518 条账本行、花费 $0.150，位于 `multiagent/runs/cost-ledger.jsonl`。

我们还曾在 Qwen3 4B 上启动过 `deepagents` 自带的评测套件，在跑完 14 项测试（9 项通过、5 项失败）后中止，且未生成报告，因此本手册未采用其任何数据。

Qwen3 8B 的提示引导运行在启动阶段即失败。gpt-oss 20B 的多智能体运行未能启动任何任务。两组实验中的 Qwen3 14B 格子都与其他作业共享 Mac，其耗时仅为上限，且每格每个任务只运行一次。

## 不应使用的数据行 {#s-ref-the-bench-method-rows-not-to-use}

| 数据行 | 原因 |
|---|---|
| 所有运行入口中的 `sql19` | 预期答案只写了并列第一的两个品类之一 |
| `runs/excluded/anthropic-smoke-attempt1-400.jsonl` | 首次 Claude 冒烟测试，因传入温度参数收到 400 错误 |
| `runs/excluded/main-30b-a3b-think-off-leaks.jsonl` | 关闭思考模式的 Qwen3 30B-A3B，把推理过程直接写进正文并撞上输出上限 |
| `runs/excluded/main-files-before-sandbox-fix.jsonl` | 套件修复任务目录路径解析之前运行的文件任务 |
| `bench2/runs/excluded/kvq8-profiles.jsonl`、`bench2/runs/excluded/kvq8-rubric.jsonl` | 第二个 Ollama 实例首次启动时的对照行，未能复现首轮基准 |
| `bench2/runs/smoke.jsonl`、`bench2/runs/verify.jsonl` | 汇总脚本不读取的冒烟与校验运行 |
| `runs/excluded/structured-dev.jsonl`、`runs/excluded/toolscale-dev.jsonl` | 调试运行入口脚本期间产生的测试行 |
| Claude 的结构化输出行 | 结果有效，但该运行器未启用提示词缓存，因此美元成本是按目录价计算的 |
| 将严格通过作为质量指标 | 它统计的是是否调用了 `submit_answer`，而小模型经常直接用文本写出正确答案 |

主数据文件保留了其余所有记录。`summarize.py` 在读取时会自动过滤 `sql19`，执行 `summarize.py --check` 可重建汇总并校验一致性。

Sources: capture/lab/bench/summary-mac.json, capture/lab/bench2/summary-bench2.json, capture/lab/bench2/kit2, capture/lab/bench2/runs, capture/lab/bench2/logs, capture/lab/summary/multiagent-mac.json, capture/lab/multiagent, capture/lab/bench/summarize.py, capture/lab/bench/summary-with-sql19.md, capture/lab/bench/runs/main.jsonl, capture/lab/bench/runs/sampling.jsonl, capture/lab/bench/runs/structured.jsonl, capture/lab/bench/runs/toolscale.jsonl, capture/lab/bench/runs/models.jsonl, capture/lab/bench/runs/cost-ledger.jsonl, capture/lab/bench/runs/excluded, capture/lab/bench/data/tasks.jsonl, capture/lab/bench/data/subset30.txt, capture/lab/bench/data/anthropic-prices.json, capture/lab/bench/data/shop.db, capture/lab/bench/kit.
