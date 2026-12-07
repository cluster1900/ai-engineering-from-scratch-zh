# SGLang 101 capture kit

本 kit 通过 MLX 后端在 Apple silicon 上启动真实的 SGLang 服务器，向它发请求，跑官方基准，并把看到的内容写到 `out/`。手册里每一段 listing 和每一个实测数字都来自这些文件。

本 kit 面向 SGLang 1.0.0。L4 配置档已于 2026-12-05 与 2026-12-06 在 SGLang 1.0.0 上重新录制：`gpu/summary/l4.json`、`gpu/run.py` 写入 `gpu/out-l4/` 的每个文件（包括 `bench-random-c1`、`c8`、`c32`、`c64` 的 `.jsonl` 记录及其 `.txt` 报告）、下方列出的 sweep 截录，以及 `gpu/out-l4/smoke-1.0/`。`out/` 与 `gpu/out-gb10/` 中的每个文件、`gpu/summary/gb10.json`、`gpu/summary/l4-throttled.json`、`gpu/summary/miles-gb10.json`、`gpu/incidents/`，以及 `gpu/summary/v0.5.22/l4.json`（供 vLLM、热节流与共享卡图表读取的冻结 0.5.22 L4 汇总）均保持为 SGLang 0.5.22 记录。

### 1.0 版 L4 重跑记录

- 主机：两块 NVIDIA L4，驱动 615.71.09，无系统 CUDA toolkit。环境为 `sglang==1.0.0`、`sgl-router==0.1.0`、来自 `https://flashinfer.ai/whl/cu130` 的 `flashinfer-jit-cache==0.7.4+cu130` 与 `flashinfer-jit-cache-sm89`，以及供 `pd` 配置使用的 `mooncake-transfer-engine-cuda13==0.3.14`（`LD_LIBRARY_PATH` 指向 `CUDA_HOME` 的 `lib64` 目录）。
- 工具链：`C_INCLUDE_PATH` 指向 `uv` Python 3.12 构建的头文件，`CUDA_HOME` 指向一个从 site-packages 的 `nvidia/cu13` 链接出 `bin`、`include`、`nvvm` 的目录，并在 `lib64` 中提供 `libcudart.so`。设置 `HF_HUB_OFFLINE=1`，并将 `SGLANG_KIT_DATASET` 指向本地 ShareGPT 文件。
- 所有 sweep 均沿用 0.5.22 运行时的 `--cool 72`。单卡配置在两张卡上分别通过端口 30000 与 31000 并行运行；双卡配置随后独占两卡依次运行。
- 在 `l4` 配置档上，`gpu/run.py` 将 `server-eagle3-no-env.log` 记录为一次正常启动，因为 L4 使用的 draft 模型声明了与目标模型相同的上下文长度。
- `pd` 每个点跑 3 个种子；`pd-swap` 在全部 7 个并发点上各跑 1 个种子（种子 1），正文中在对应数字旁标注为“1.0 上每点运行一次”。`tp2` 启动后在两张空闲卡上的 NCCL 初始化阶段挂起，因此没有运行记录，`gpu/incidents/l4-tp2-nccl-init-hang-1.0.txt` 记录了这次事故。
- 本次重跑不包含 `vllm` 配置，其 0.5.22 数据保留在 `gpu/summary/v0.5.22/l4.json` 中。
- `gpu/out-l4/` 中从 1.0 运行重新截取的 sweep 日志：`server-load-default.log`、`server-load-fp8.log`、`server-load-eagle3.log`、`server-load-triton.log`、`server-load-graphs-on-off.log`、`server-load-c64-scheduler.log`、`server-prefix-default.log`、`server-prefix-no-radix-cache.log`、`server-small-pool-bf16-fp8.log`、`server-waves-default.log`、`server-working-set-default.log`、`server-working-set-hicache.log`。该目录中的其余截录仍为 0.5.22 记录。

## 要求

- 一台 macOS 14 或更新版本的 Apple silicon Mac。
- 按下方检查清单，从 `v1.0.0` 标签配合 `python/pyproject_other.toml` 与 `srt_mps` extra 安装 SGLang 1.0.0。
- `PATH` 上有 `sglang` 命令，第一次还要有网络，好把 `mlx-community/Qwen3-0.6B-4bit` 下到 Hugging Face 缓存。

## 运行

```bash
python3 capture/run.py           # record everything into capture/out/
python3 capture/run.py --check   # record into a temporary directory and compare
python3 capture/run.py --only small-pool   # record one server configuration
```

用 SGLang 环境里的 Python 来跑。完整跑一遍会启动四台服务器，在录制用的 Mac 上要约 20 到 25 分钟。`--check` 同样久。如果没有 SGLang 1.0.0 和 Apple silicon 上的 MLX，`--check` 会打印 `skipped` 及原因并以 0 退出。

## 它记录什么

| 服务器 | 加在公共旗标上的旗标 | 文件 |
|---|---|---|
| default | 无 | `generate.txt`, `cache-experiment.txt`, `bench-random-c1.txt`, `bench-random-c8.txt`, `bench-random-c32.txt`, `bench-shared-prefix.txt`, `metrics.txt` |
| no-radix-cache | `--disable-radix-cache` | `no-radix-cache-bench-shared-prefix.txt`, `no-radix-cache-metrics.txt` |
| no-overlap | `--disable-overlap-schedule` | `no-overlap-bench-random-c8.txt`（服务器崩溃，见日志） |
| small-pool | `--max-total-tokens 4096` | `small-pool-bench-long-output-c16.txt`, `small-pool-metrics.txt` |

公共旗标是 `--model-path mlx-community/Qwen3-0.6B-4bit --disable-decode-cuda-graph --disable-prefill-cuda-graph --enable-cache-report --enable-metrics --mem-fraction-static 0.4`，并设 `SGLANG_USE_MLX=1`。`out/` 中的 0.5.22 记录显示的是 `--disable-cuda-graph`，该旗标在 SGLang 1.0 中已被移除。每台服务器写入 `server-<name>.log`，`server-<name>.command.txt` 保存确切命令。`serve-help.txt` 是 `sglang serve --help` 的输出，`environment.json` 记录版本。每个 `.txt` 旁边的基准 JSONL 保存基准写出的逐次运行记录。

`one_request.py` 发一次原生 `/generate` 请求和一次 OpenAI chat 请求。`cache_experiment.py` 把同一段 3,000 token 的 system prompt 以三种形式各发五次：原样、开头加随机 request id，以及结尾加同一个 id。

## `--check` 比较什么

计时每次都会变，所以检查比较的是不得改变的事实：

- temperature 0 时的生成文本与 token 计数
- 每种 cache 情形的中位 cached tokens，以及两种 id 情形是否分别低于 50 和高于 2,900
- 每次基准的成功请求数以及输入、输出 token 合计
- 每份服务器日志里的 `bytes_per_slot`、tree cache 行，以及任何 `RuntimeError` 行
- 指标名集合与 `sglang serve` 选项集合
- 服务器命令

基准输出里的绝对 home 路径会换成 `~`。

`oom-exploratory.log` 不是本 kit 录的。它来自 kit 出现之前的一次探索性运行，用的是默认 memory fraction，第 3.2 节说明了这一点。

## GPU 套件

`gpu/` 里是面向一块 NVIDIA GPU 的第二套 kit。它需要 Linux、NVIDIA 驱动、来自 PyPI 的 `sglang==1.0.0`，以及 `PATH` 上的 `sglang` 命令。`pd` 与 `pd-swap` 配置还需要来自 PyPI 的 `sgl-router==0.1.0` 以及 `PATH` 上的 `sgl-router` 命令。我们在自己的机器上录制，不在 CI 里录。第一台服务器启动前，`run.py` 和 `sweep.py` 会下载模型以及 `sglang.benchmark.serving` 的 `random` 数据集要读的 ShareGPT 文件，并用 `--dataset-path` 传入。随后它们为每台服务器和每次基准设置 `HF_HUB_OFFLINE=1`，因此 capture 不会再联系 Hub。跑过一次之后，或者模型已在你的 Hugging Face 缓存里时，只要你自己设好 `HF_HUB_OFFLINE=1`，kit 就可以离线工作。把 `SGLANG_KIT_DATASET` 设成 `ShareGPT_V3_unfiltered_cleaned_split.json` 的本地副本可跳过那次下载。用 `SGLANG_KIT_PROFILE` 选择硬件配置：

| 配置档 | 模型 | 内存比例 | 输出 |
|---|---|---|---|
| `gb10` | `Qwen/Qwen3-30B-A3B-Instruct-2507`、其 FP8 检查点，以及 EAGLE-3 draft `lmsys/SGLang-EAGLE3-Qwen3-30B-A3B-Instruct-2507-SpecForge-Nex` | 0.7 | `gpu/out-gb10/`, `gpu/summary/gb10.json` |
| `l4` | `Qwen/Qwen3-8B`、`Qwen/Qwen3-8B-FP8`，以及 EAGLE-3 draft `Tengyunw/qwen3_8b_eagle3` | 0.85 | `gpu/out-l4/`, `gpu/summary/l4.json` |

```bash
SGLANG_KIT_PROFILE=gb10 python3 capture/gpu/run.py
SGLANG_KIT_PROFILE=gb10 python3 capture/gpu/run.py --check
python3 capture/gpu/sweep.py --profile gb10 --sweep load --configs default fp8 eagle3 no-cuda-graph
python3 capture/gpu/summarize.py gb10
```

| 文件 | 做什么 |
|---|---|
| `gpu/run.py` | 启动八台服务器：默认、无 CUDA graph、无 radix 缓存、无重叠、4,096 token 池、带 FP8 KV 缓存的 FP8 权重、EAGLE-3，以及确定性推理。`eagle3-no-env` 在 `gb10` 配置档上检查 EAGLE-3 上下文长度拒绝，在 `l4` 配置档上记录正常启动（因为其 draft 声明了与目标相同的上下文长度），`--only idle-probe` 跑 `ttft_idle_probe.py` |
| `gpu/offline.py` | 下载一次模型与 ShareGPT 文件，然后设 `HF_HUB_OFFLINE=1`，并为每次 `random` 基准加上 `--dataset-path` |
| `gpu/sweep.py` | 以种子 1、2、3 和 `--output-details` 跑 `load`、`rate`、`prefix`、`waves`、`working-set` 与 `mixed` sweep，写入 `gpu/runs/<profile>/<sweep>/<config>/`。`dp2`、`dp2-tokens`、`tp2`、`moe-tp2`、`pd` 与 `pd-swap` 配置需要 `CUDA_VISIBLE_DEVICES` 里两块 GPU，`vllm` 用与 SGLang 在该卡上相同的 KV 池启动 vLLM。`pd` 与 `pd-swap` 启动 `sgl-router --model-id <model> --worker-urls <prefill> <decode>` 并等待其 `/readyz` 就绪 |
| `gpu/miles_grpo.py` | 在 `radixark/miles` 镜像里用 Miles 跑一段短 GRPO 任务，普通或带 `MILES_TRUE_ON_POLICY=1`，跑 `MILES_NUM_ROLLOUT` 步（默认 12），可选 `MILES_SEED` 作训练与 rollout 种子 |
| `gpu/miles_summary.py` | 把 Miles 日志收成 `gpu/summary/miles-gb10.json`：逐步 reward、回答长度、rollout 时间、rollout 与训练 log-probability 差，以及阶段计时器 |
| `gpu/summarize.py` | 把各次运行收成 `gpu/summary/<profile>.json`：每个点的中位、最低与最高值，goodput，以及 TTFT 与 TPOT 分位数 |
| `gpu/determinism_probe.py` | 在 temperature 0 下单独发同一提示五次，再在大小为 16 的 batch 里发五次，并统计不同答案数 |
| `gpu/structured_probe.py` | 发一个无 schema 的问题，再带一个新 JSON schema，同一 schema 再两次，以及第二个新 schema |
| `gpu/incidents/` | 手册所述事件的证据：L4 上的工具链失败、热节流、GB10 上的内存守卫，以及驱动内存消息 |

每次 sweep 运行前，`gpu/sweep.py` 最多等 900 s，让 GPU 凉到 65 C。运行期间它每秒采样一次 `nvidia-smi`，写到该次运行旁边的 `.gpu.csv`。`gpu/summarize.py` 给每个点加上中位 SM clock、最高温度，以及带 thermal slowdown bit 的样本占比。Goodput 统计的是首 token 低于 1 s、平均每 token 时间低于 100 ms 的请求。

`vllm` 配置需要单独环境里的 vLLM，由 `VLLM_BIN` 命名。它把 `--num-gpu-blocks-override` 钉成 SGLang 在同一块卡上拿到的 pool，干净 L4 上是 1,506 个 16 token 的 block，并把 `--max-model-len` 上限设为 8,192，因为 pool 装不下一条满上下文请求时 vLLM 会拒绝启动。它还设 `VLLM_USE_FLASHINFER_SAMPLER=0`。在我们的 L4 上，`pip install vllm` 带来的 FlashInfer 0.7.0.post1 sampler 没法用同一次安装的 CUDA 13.4 编译器编过，基准就按贪心采样。

`gb10` 配置的 EAGLE-3 服务器需要 `SGLANG_ALLOW_OVERWRITE_LONGER_CONTEXT_LEN=1`，因为 draft 声明 2,048 token 的上下文，而 target 声明 262,144。kit 会设置它，并写入 `server-eagle3.command.txt`。

GPU 套件的 `--check` 比较每次基准的 token 与请求计数、生成的 token 计数、每条 structured 回答是否合法、temperature 0 单独跑时不同答案的数量、指标名、服务器命令，以及每份服务器日志里的 `max_running_requests` 行。如果没有 Linux、CUDA，以及该配置够用的 GPU 内存，它会打印 `skipped` 及原因并以 0 退出。

## SGLang 1.0 重跑检查清单

本手册描述的是 SGLang 1.0.0，而部分实测数据仍来自 0.5.22。这份重跑流程用于替换这些数据。请始终使用录制模式，不要使用 `--check`：检查模式会拿新结果与 0.5.22 文件比较，必然报告漂移。

### Mac，Apple silicon

```bash
git clone --branch v1.0.0 --depth 1 https://github.com/sgl-project/sglang.git
cd sglang
uv venv -p 3.12 .venv && source .venv/bin/activate
cp python/pyproject_other.toml python/pyproject.toml
uv pip install -e "python[srt_mps]"
cd <this repository>/manuals/sglang-101
python3 capture/run.py
python3 capture/shutdown_probe.py capture/out/shutdown-exploratory.log > capture/out/shutdown-exploratory.txt
```

`capture/run.py` 会重写 `out/` 中除 `oom-exploratory.log` 和两份 shutdown 文件之外的所有文件，包括 `serve-help.txt`、`environment.json` 以及每一份 `server-*.command.txt`。由于 1.0 移除并新增了选项，`serve-help.txt` 必然会变化。`shutdown_probe.py` 会把服务器日志写入其参数路径并打印客户端看到的输出，重定向会将其保存下来。

### GPU 配置档，l4 与 gb10

在每台机器的同一个环境中安装 `sglang==1.0.0` 与 `sgl-router==0.1.0`。从一个在 `gpu/runs/<profile>/` 下没有 0.5.22 结果的 kit 开始：`sweep.py` 会跳过已存在 `.jsonl` 的每个点，而 `summarize.py` 会读取该目录下的全部子文件夹，因此旧结果会与新结果混在一起。在重跑 L4 时，我们把本分支的 kit 复制到节点上的一个新目录（不含 `gpu/runs/`），并将 0.5.22 的运行保留在旧副本中；把 `gpu/runs/<profile>/` 移出 `gpu/runs/` 也能起到同样作用。当前会话产生的运行留在原地，因此中断的 sweep 可以断点续跑。随后在 `manuals/sglang-101` 目录下，将 `SGLANG_KIT_PROFILE` 与 `--profile` 设为 `l4` 或 `gb10` 并执行：

```bash
SGLANG_KIT_PROFILE=l4 python3 capture/gpu/run.py
python3 capture/gpu/sweep.py --profile l4 --sweep load --configs default fp8 eagle3 no-cuda-graph triton graphs-on-b graphs-off-b sglang-h2h vllm dp2 dp2-tokens
python3 capture/gpu/sweep.py --profile l4 --sweep rate --configs default fp8 sglang-h2h vllm dp2
python3 capture/gpu/sweep.py --profile l4 --sweep prefix --configs default no-radix-cache small-pool fp8-small-pool sglang-h2h vllm vllm-no-prefix-cache
python3 capture/gpu/sweep.py --profile l4 --sweep waves --configs default fp8 mixed-chunk sglang-h2h vllm
python3 capture/gpu/sweep.py --profile l4 --sweep working-set --configs default hicache
python3 capture/gpu/sweep.py --profile l4 --sweep mixed --configs default chunk-1024 mixed-chunk
python3 capture/gpu/sweep.py --profile l4 --sweep load --configs pd pd-swap tp2
python3 capture/gpu/summarize.py l4
```

```bash
SGLANG_KIT_PROFILE=gb10 python3 capture/gpu/run.py
python3 capture/gpu/sweep.py --profile gb10 --sweep load --configs default fp8 eagle3 no-cuda-graph default-kv-max fp8-kv-max graphs-on-b graphs-off-b
python3 capture/gpu/sweep.py --profile gb10 --sweep rate --configs default fp8 default-kv-max fp8-kv-max
python3 capture/gpu/sweep.py --profile gb10 --sweep prefix --configs default no-radix-cache
python3 capture/gpu/sweep.py --profile gb10 --sweep waves --configs default fp8 graphs-on-b mixed-chunk
python3 capture/gpu/sweep.py --profile gb10 --sweep working-set --configs default
python3 capture/gpu/sweep.py --profile gb10 --sweep mixed --configs default chunk-1024 chunk-8192 graphs-on-b mixed-chunk
python3 capture/gpu/summarize.py gb10
```

这些配置列表对应当前 `gpu/summary/l4.json` 与 `gpu/summary/gb10.json` 中保存的内容。L4 汇总的 `mixed` sweep 里还有一个 `default-second`，它是单独留存名称的第二次 `default` 运行；要复现它，只需把第一个 `default` 目录挪开后再跑一遍 `default`。

各项运行的前提条件：

- `dp2`、`dp2-tokens`、`tp2`、`moe-tp2`、`pd` 与 `pd-swap` 需要 `CUDA_VISIBLE_DEVICES` 中有两块 GPU。在我们的 L4 节点上，第二张卡在 0.5.22 运行时是共享的，在 1.0 运行时是独占空闲的，所以请先预约好双卡。
- 所有 `vllm` 配置都需要在独立环境中安装 vLLM 并通过 `VLLM_BIN` 指定。`vllm-lock-*` 配置还需要设置 `SWEEP_LOCK_CLOCK`。
- `pd` 配置需要在同一环境中安装 Mooncake：我们 1.0 运行使用的是 `mooncake-transfer-engine-cuda13` 0.3.14，并把 `libcudart.so.13` 加入 `LD_LIBRARY_PATH`（在我们的 L4 主机上位于上述 `CUDA_HOME` 的 `lib64` 目录）。
- `pd` 配置需要 `sgl-router` 命令。它们按默认策略路由，因此服务器启动时未传 `--kv-events-config`。使用 `--policy cache_aware` 的路由器要求每台服务器都传该旗标，否则会记录 `kv-events: worker is not publishing; cache-aware routing disabled for this worker` 并退回按负载路由。
- `sgl-router` 在收到 SIGTERM 后会继续占用端口并处理请求 30 s（默认的 `--shutdown-drain-secs`）。在此期间在该端口启动新路由器会报 `Address already in use`。因此 `sweep.py` 在启动每台服务器或路由器前最多等待 90 s，直到端口释放。

### 重新构建与检查

```bash
cd ../..
node manuals/_shared/figkit.js build manuals/sglang-101
node scripts/audit_manuals.js --manual sglang-101
```

这两条命令在仓库根目录运行，位于 `manuals/sglang-101` 上方两级。

以下文件会重新生成：

- Mac 上的 `out/*`，以及 `gpu/run.py` 生成的 `gpu/out-l4/*` 与 `gpu/out-gb10/*`。
- `gpu/summarize.py` 生成的 `gpu/summary/l4.json` 与 `gpu/summary/gb10.json`。
- 读取这两份汇总的 13 张图表：fig-3-2c、fig-3-3c、fig-3-5c、fig-4-3b、fig-4-3c、fig-4-4b、fig-4-4c、fig-5-1c、fig-5-1d、fig-5-1e、fig-5-1g、fig-5-1h 与 fig-6-2c。
- 有 5 张图表改为读取冻结的 `gpu/summary/v0.5.22/l4.json`，不会随重跑而变化：配合 `gpu/summary/l4-throttled.json` 的 fig-5-1f、用于 vLLM 对比的 fig-5-3c、fig-5-3d、fig-5-3e，以及记录共享卡事故的 fig-6-1c。只有当对应章节迁移到新数据时，才把图表指向 `gpu/summary/l4.json`。

本 kit 不会写入以下文件，因此在手动重测前它们保持为 0.5.22 记录：

- `gpu/incidents/`、`out/oom-exploratory.log`、`gpu/summary/l4-throttled.json`，以及 `gpu/out-miles/` 与 `gpu/summary/miles-gb10.json`。
- `gpu/out-l4/` 与 `gpu/out-gb10/` 中未由 `gpu/run.py` 命名的文件，例如 `bench-pd-swap.txt`。它们都是从某次 sweep 运行里截取的，需要从 `gpu/runs/` 的新运行中重新截取。

重跑完成后，把 `manual.json` 中的版本钉日期改为你的运行日期。随后更新每节开头的实测版本说明以标明每台机器数字对应的版本，保留 Mac、GB10、vLLM 与事故记录的 0.5.22 标注，并对照新源文件逐条复核每个清单。
