# 使用 LangSmith 进行评估

> `langsmith` 0.14.17 中的 `evaluate` 结合数据集与自定义评估器运行实验，但即便设置 `upload_results=False`，它依然会上传所有智能体运行记录。

你修改了智能体的系统提示词，想确认它是否还能答对你的二十道测试题。官方文档引导你接入 LangSmith，而这需要账号和密钥。你希望先在本地笔记本上跑通同样的检验，之后再作为实验提交到账号里。

读完本节后，你能不借助账号运行带本地评估器的 `evaluate` 并读取每行结果。你还能预测 `evaluate` 的每种模式会在账号中创建什么，以及 pytest 插件正常运行需要哪些条件。

## 评估的组成部分 {#s-evaluation-with-langsmith-the-parts-of-an-evaluation}

**样本（Example）：** 一条输入及其参考输出。`langsmith.schemas.Example` 包含 `inputs`、`outputs`、自身 id 以及所属数据集的 id。

**目标函数（Target）：** 你要测试的函数。`evaluate` 会用每条样本的输入调用它并记录返回值。

**评估器（Evaluator）：** 给单行结果打分的函数，返回包含 `key` 和 `score` 的字典。

**汇总评估器（Summary evaluator）：** 一次性对整个实验的所有行打分的函数，例如计算整体准确率。

**实验（Experiment）：** 在一组样本上执行一次 `evaluate`。文档说明每次调用都会创建一项实验 {{docs langsmith/evaluate-llm-application}}。

核心函数签名为 `evaluate(target, /, data=None, evaluators=None, summary_evaluators=None, ...)` {{code src/langsmith/evaluation/_runner.py}}。`data` 可以是 LangSmith 中的数据集名称、样本列表或样本生成器。`max_concurrency` 默认为 0，表示逐行串行执行。`num_repetitions` 可让每条样本重复运行多次。`upload_results` 默认为 `True`。对于大规模作业，文档建议使用异步的 `aevaluate` 并调高 `max_concurrency` {{docs langsmith/evaluate-llm-application}}。

评估器按参数名接收数据，可用的参数名包括 `run`、`example`、`inputs`、`outputs`、`reference_outputs` 和 `attachments` {{code src/langsmith/evaluation/evaluator.py}}。汇总评估器则接收涵盖全部行的同名列表。

## 无账号运行 `evaluate` {#s-evaluation-with-langsmith-evaluate-with-no-account}

设置 `upload_results=False` 时，`evaluate` 不会在 LangSmith 中创建实验，也不会上传评估结果。采集套件传入包含三条样本的列表和自定义客户端来运行它。该客户端关闭了自动批处理（`auto_batch_tracing=False`），其 HTTP 会话只记录请求。目标函数把两个数相加，但在 `a` 等于 4 时故意算错：

```listing
title: 一个目标函数与两个本地评估器
source: capture/s_integrations.py
lang: python
---
    def adder(inputs: dict) -> dict:
        return {"sum": inputs["a"] + inputs["b"] + (1 if inputs["a"] == 4 else 0)}

    def exact(outputs: dict, reference_outputs: dict) -> dict:
        return {"key": "exact", "score": outputs["sum"] == reference_outputs["sum"]}

    def accuracy(outputs: list, reference_outputs: list) -> dict:
        hits = sum(o["sum"] == r["sum"] for o, r in zip(outputs, reference_outputs))
        return {"key": "accuracy", "score": hits / len(outputs)}
```

遍历 `evaluate` 的返回值即可逐行获取结果。每行包含样本、目标函数的运行记录以及各评估器的打分。第二行未通过，汇总评估器给出三分之二：

```listing
title: 失败的行、汇总得分与请求记录
source: capture/out/42-langsmith.txt
lang: json
note: 三行中的第二行，接着是汇总评估器结果和请求计数。
---
  {
    "inputs": {
      "a": 4,
      "b": 4
    },
    "outputs": {
      "sum": 9
    },
    "reference": {
      "sum": 8
    },
    "scores": {
      "exact": false
    }
  },
…
summary evaluators:
{
  "accuracy": 0.6666666666666666
}

HTTP requests the client received:
{}
```

采集套件的客户端没有收到任何请求。`evaluate` 发出警告称 `upload_results` 仍处于 beta 阶段，还打印了 `Starting evaluation of experiment: %s` 后跟一个随机名称。这是因为源码把格式字符串和名称作为两个独立参数传给了 `print` {{code src/langsmith/evaluation/_runner.py}}。采集套件脱敏了该随机名称。

这里请求数为零仅适用于采集套件传入的自定义客户端。不传客户端时，`evaluate` 会取用缓存的默认客户端 {{code src/langsmith/evaluation/_runner.py:1084}}，而默认客户端自己就会发出请求，后面的实验运行展示了这一点。

## 智能体目标函数仍会上传运行记录 {#s-evaluation-with-langsmith-an-agent-target-sends-its-runs}

当 `upload_results` 为 false 时，`evaluate` 会把目标函数放在 `enabled` 设为 `"local"` 的 `tracing_context` 中执行 {{code src/langsmith/evaluation/_runner.py:1945}}。[第 7.6 节](#s-langsmith-tracing)已经说明 `"local"` 对 LangChain 代码的影响：回调管理器会把它当成开启状态，照常上传每一次运行。因此即便设置 `upload_results=False`，智能体目标函数仍会发送运行记录。采集套件的客户端关闭了批处理，于是为每个运行发出一次 POST 和一次 PATCH：

```listing
title: `upload_results=False` 下用采集套件客户端运行 `create_agent` 目标
source: capture/out/42-langsmith.txt
lang: json
note: 智能体目标函数跑完一行后的请求计数。
---
HTTP requests the client received:
{
  "PATCH /runs/<run-id>": 7,
  "POST /runs": 7
}
```

这一行得分是 `false`。Qwen3 4B 回答的是 `2 + 3 = 5.`，而评估器 `same_answer` 直接把文本与参考答案 `The sum is 5.` 做精确比对。面对回答正确但措辞不同的真实模型，精确字符串匹配会误判，因此应当提取数值评分，或使用裁判模型（judge）。

[图](#fig-7-7) 在采集套件客户端下并排对比了这两种目标函数。

```figure
id: fig-7-7
kind: comparison
title: upload_results=False 在两种目标函数上的表现
claim: 在 `upload_results=False` 与采集套件客户端下，普通函数零请求，而 `create_agent` 目标仍会发出全部七个 LangChain 运行.
caption: 每列从顶部的样本往下读到客户端实际收到的内容。玫瑰色方框是智能体目标发出的请求。采集套件客户端为每个运行各发一次 POST 和一次 PATCH。 From capture/out/42-langsmith.txt.
```

**我们实测了**在 x86 服务器客户机上用默认客户端运行 Qwen3 4B 智能体并指向本地记录器的表现。我们未传入自定义客户端，也未设置 `LANGSMITH_TRACING`。每种条件在 5 个全新进程中各跑 1 条样本，智能体每次产生 7 个 LangChain 运行。同一条件下每个进程发出的请求完全一致：

| 目标函数 | 环境配置 | 5 个进程各自发出的请求 |
|---|---|---|
| `create_agent` | `LANGSMITH_ENDPOINT` 指向本地记录器 | 1 次 `GET /info`，随后 3 次 `POST /runs/multipart`，携带全部 7 个运行与 5 次更新 |
| 包在 `tracing_context(enabled=False)` 内的 `create_agent` | 同上 | 1 次 `GET /info` |
| 普通函数 | 同上 | 1 次 `GET /info` |
| `create_agent` | 无任何 `LANGSMITH_` 或 `LANGCHAIN_` 变量 | 同样的 4 个请求，发往 `api.smith.langchain.com` |
| 包在 `tracing_context(enabled=False)` 内的 `create_agent` | 无任何变量 | 1 次发往 `api.smith.langchain.com` 的 `GET /info` |

每一行都判定为 `true`。默认客户端没有发送过 PATCH 或 `POST /runs`，更新都作为 patch 分段放进了 multipart POST 里。在无环境变量的条件下，我们替换了子进程的 HTTP 层，确保没有请求真正抵达默认主机：

```listing
title: 无环境变量时智能体目标在单个进程中发出的请求
source: capture/lab/summary/evaluate-x86.json
lang: json
---
   "requests": [
    [
     "GET https://api.smith.langchain.com/info",
     "POST https://api.smith.langchain.com/runs/multipart",
     "POST https://api.smith.langchain.com/runs/multipart",
     "POST https://api.smith.langchain.com/runs/multipart"
    ],
```

那次 `GET /info` 来自默认客户端的批处理线程，它启动时会向端点拉取配置 {{code src/langsmith/_internal/_background_thread.py:553}}。普通函数也会触发这一请求，与目标函数类型无关。

发出去的运行还带着两个缺陷。在全部 10 个智能体进程中，`LangGraph` 运行都带有一个父节点 id，但客户端从未发送过这个父节点；同时，上传运行的项目名也与 `evaluate` 打印出的实验名不一致。下一小节展示真实服务端如何处理这两者。

## 在真实账号上运行 `evaluate` {#s-evaluation-with-langsmith-evaluate-on-a-real-account}

**我们实测了**在 Mac 上面向托管 API 免费版新账号的三次调用。数据集含 10 道加法题，目标函数为 Qwen3 4B 智能体，评估器包括代码校验 `exact`，以及将提示词经管道传给 `ChatOllama` 和解析器的裁判 `judge`：

| 调用方式 | 调用后账号中保存的内容 | 智能体运行数 |
|---|---|---|
| `evaluate`，`upload_results=True` | 关联到数据集的实验、10 个各自指向对应样本的 `Target` 根运行，以及 20 条反馈记录 | 70 个，挂在各根运行下 |
| `evaluate`，`upload_results=False` | 无实验，但多出一个自动命名的新项目 | 70 个，无根运行 |
| `aevaluate`，`upload_results=True`，`max_concurrency=2` | 关联到数据集的实验、10 个 `AsyncTarget` 根运行，以及 20 条反馈记录 | 70 个，挂在各根运行下 |

三次调用中两项指标均为 10/10。反馈记录的键为 `exact` 和 `judge`，来源类型为 `model`。裁判对每一行都给出了 `CORRECT`，且每道题确实都答对了，因此本次运行无法验证该裁判识别错误答案的能力。

两次上传结果的调用还创建了一个名为 `evaluators`（不带前缀）的项目。它为每次评估器调用保存一个根运行，包含 20 个 `exact` 和 20 个 `judge`。这个名称由 `evaluate` 写死，无法在调用参数中修改。

### `upload_results=False` 仍会发送什么 {#s-evaluation-with-langsmith-what-upload-results-false-still-sends}

设为 `upload_results=False` 时，客户端没有发 `POST /sessions`，因此未创建实验。但它依然读取了数据集，并发送了 31 次 multipart POST：

```listing
title: 托管 API 上 `upload_results=False` 时 `evaluate` 发出的请求
source: capture/lab/summary/langsmith-account-mac.json
lang: json
---
   "requests": {
    "GET /datasets 200": 2,
    "GET /examples 200": 1,
    "GET /info 200": 2,
    "GET /sessions 200": 5,
    "POST /runs/multipart 202": 31
   },
```

这些 POST 携带了全部 70 个智能体运行，服务端把它们存进了一个无人命名的项目。同一次调用竟然给同一场实验起了三个不同的名字：

```listing
title: 一次 `upload_results=False` 的 `evaluate` 调用产生的三个名称
source: capture/lab/summary/langsmith-account-mac.json
lang: json
---
  "false_names": {
   "experiment_name_returned": "healthy-coast-30",
   "printed": "Starting evaluation of experiment: %s aiefs-lc101-eval-false-3afa8db2",
   "project_with_the_runs": "abandoned-drink-3"
  },
```

- **打印出的名称**在字面量 `%s` 后面拼接了调用传入的前缀。
- **返回的名称**（结果中的 `experiment_name`）不对应账号里的任何项目。
- **存放运行的项目**用的是服务端分配的随机名，不带你的前缀，因此按前缀筛选根本找不到它。

我们已在 `langchain-ai/langsmith-python` 提交 issue #106 报告名称错乱和 `%s` 打印问题。运行记录外泄源于 `"local"` 模式，已在[第 7.6 节](#s-langsmith-tracing)中分析并报告为 #41870。

### 服务端上的孤立运行 {#s-evaluation-with-langsmith-orphan-runs-on-the-server}

**我们实测了** `upload_results=False` 调用发出的运行最终落在何处。10 条 trace 中的全部 10 个 `LangGraph` 运行都带有父节点 id，指向的正是客户端从未上传的 `Target` 运行：

```listing
title: `upload_results=False` 时 `evaluate` 留下的孤立运行
source: capture/lab/summary/langsmith-account-mac.json
lang: json
---
  "false_orphans": {
   "is_root_count": 0,
   "langgraph_runs_with_unsent_parent": 10,
   "project_runs": 70,
```

直接读取 trace 根节点会抛出 `LangSmithNotFoundError`；按 `is_root=True` 列举该项目返回 0 条运行。因此项目的根视图里空空如也，这 70 个运行只以子运行身份存在。裁判评估器同样把自己的运行连同未发送的父节点发到了 `evaluators` 项目中，该项目在 20 个 `judge` 根运行之外还挂着 30 个 `RunnableSequence` 运行。

可见，`upload_results=False` 并不能阻止智能体目标把数据传进你的账号，反而会把运行存进 trace 根视图看不到的角落。如果绝不允许任何运行上传，请按下一小节的做法把目标函数包进 `tracing_context(enabled=False)`，并把裁判评估器里的模型调用同样包起来，因为裁判也会上传自己的运行。

## 让智能体目标完全离线 {#s-evaluation-with-langsmith-keep-an-agent-target-offline}

要把智能体目标的运行留在进程内，需在目标函数内部关闭追踪。采集套件把智能体包进了 `tracing_context(enabled=False)`。随后采集套件的客户端零请求，得分与之前相同：

```listing
title: 内部关闭追踪的智能体目标函数
source: capture/s_integrations.py
lang: python
---
    def quiet_target(inputs: dict) -> dict:
        with tracing_context(enabled=False):
            return agent_target(inputs)
```

使用默认客户端加本地记录器时，这层包裹确实拦住了运行上传，但 5 个进程中仍有 5 次发出了 `GET /info`；在无环境变量时它发往 `api.smith.langchain.com`。因此，若要求绝对不能有任何请求离开本机，光靠这层包裹还不够，还必须向 `evaluate` 传入自定义客户端。设置了 `auto_batch_tracing=False` 的客户端不会启动批处理线程，采集套件客户端在普通函数下也没有收到任何请求。

## pytest 插件 {#s-evaluation-with-langsmith-the-pytest-plugin}

`langsmith` 通过 `pytest11` 入口点注册了一个 pytest 插件，只要两者同时安装，pytest 就会自动加载它 {{code pyproject.toml}}。该插件新增了 `langsmith` 标记。带 `@pytest.mark.langsmith` 的测试会经由 `langsmith.testing._internal` 的 `test`（即公开 API `langsmith.test` 背后的函数）运行，并将其输入、输出和反馈作为实验记录到 LangSmith {{code src/langsmith/pytest_plugin.py}}。在这样的测试内，来自 `langsmith.testing` 的 `log_inputs`、`log_outputs`、`log_reference_outputs` 和 `log_feedback` 会往该记录追加字段。

除非将 `LANGSMITH_TEST_TRACKING` 精确设为 `false`，否则测试追踪记录默认开启 {{code src/langsmith/utils.py:143-145}}。设为 `false` 后，被装饰的测试直接调用原函数，各个 `log_*` 仅输出一条日志后返回 {{code src/langsmith/testing/_internal.py}}。官方文档的 pytest 页面也给出了同样的离线开关 {{docs langsmith/pytest}}。命令行参数 `--langsmith-output` 依赖 `langsmith[pytest]` 额外包中的 `rich`，且在追踪记录关闭时拒绝运行 {{code src/langsmith/pytest_plugin.py:311-317}}。`LANGSMITH_TEST_CACHE` 缓存功能则需要 `langsmith[vcr]` 额外包。

我们的测试文件包含五条测试：三条带 `@pytest.mark.langsmith`，一条用 `@langsmith.test`，还有一条未加标记但调用了 `log_outputs`。其中一条带标记的测试故意失败，另一条用 Ollama 上的 Qwen3 4B 运行 `create_agent`。不加任何命令行参数、也不在 conftest 中写任何配置时，pytest 启动头就已经列出了 `langsmith-0.14.17` 插件。

### 开启追踪记录还需要 `LANGSMITH_TRACING` {#s-evaluation-with-langsmith-tracking-on-needs-langsmith-tracing-too}

**我们实测了**在 Mac 上用临时虚拟环境中的 `pytest` 8.4.2 对接托管 API 运行该插件，配置了密钥、测试集名称和实验名称：

- **开启测试追踪记录，但未设 `LANGSMITH_TRACING`。** 3 次运行中全部五条测试悉数失败。每次 `log_*` 调用都抛出 `ValueError`，提示必须在带标记的测试内并开启追踪。但每次运行仍创建了一个空实验，且首次运行创建了数据集。
- **同上条件并加上 `--langsmith-output`。** 表格显示了 3 行（不含 `@langsmith.test` 那条），每行状态均为 `failed`、输入为 `{}`，均值行显示 `0%`，pytest 以退出码 1 结束。
- **开启测试追踪记录且设置 `LANGSMITH_TRACING=true`。** 2 次运行中都是三条通过、预期的两条失败（故意失败的标记测试和未标记的 `log_outputs` 调用）。

报错信息明确指出了这两个前提。源码在每个 `log_*` 调用内部都会检查追踪开关 {{code src/langsmith/testing/_internal.py:1166-1168}}：

```listing
title: 开启追踪记录但未设追踪变量时 `log_inputs` 的报错
source: capture/lab/summary/langsmith-account-mac.json
lang: json
---
  "errors_with_tracing_unset": [
   "ValueError: log_inputs should only be called within a pytest test decorated with @pytest.mark.langsmith, and with tracing enabled (by setting the LANGSMITH_TRACING environment variable to 'true').",
```

开启追踪后，每次运行都生成了一场包含 11 个运行的实验：4 个各自指向样本的测试根运行，以及挂在 `test_marked_agent` 下的 7 个智能体运行。反馈中包含三条通过测试的 `pass=1`、一条失败测试的 `pass=0`，以及两次 `exact`。

插件忽略了 `LANGSMITH_PROJECT`，账号里并未出现同名项目，测试直接把追踪写入对应实验。8 个进程跑完后，账号里多出一个名为 `aiefs-lc101-pytest`、含 3 条样本、描述为 `Test suite` 的数据集，以及 8 场实验（2 场含运行记录，6 场为空）。我们已在 `langchain-ai/langsmith-python` 提交 issue #107 报告这一追踪前提要求。

### 无账号时的插件行为 {#s-evaluation-with-langsmith-the-plugin-with-no-account}

**我们实测了**此前在 x86 服务器客户机上对接本地记录器及无环境变量时的插件行为，每种条件跑 3 个进程：

- **开启追踪记录且未设任何 `LANGSMITH_` 变量。** 直接运行 `pytest` 会向 `api.smith.langchain.com` 发送 `GET /info` 和 `GET /datasets`。我们拒绝连接后，四条受追踪测试因 `LangSmithConnectionError` 失败，未标记测试则在 `log_outputs` 处抛出 `ValueError`。
- **关闭追踪记录。** 设 `LANGSMITH_TEST_TRACKING=false` 后，四条测试通过、预期失败的那条失败。无论是否设置 `LANGSMITH_ENDPOINT`，都没有任何请求发出。`log_*` 以 INFO 级别输出日志，只有在启用该级别的 `log_cli` 时才看得到。
- **关闭追踪记录时使用 `--langsmith-output`。** pytest 在运行任何测试之前即以 `INTERNALERROR` 和退出码 3 中止。具体报错见[错误参考](#s-ref-errors)。
- **关闭追踪记录但设置 `LANGSMITH_TRACING=true`。** 智能体测试里的 LangChain 运行仍会发往端点，3 次运行中有 3 次均发出 3 个 `POST /runs/multipart`。关闭测试追踪记录只停用实验记录，追踪本身是独立开关。

```listing
title: 开启追踪记录、无环境变量且由拦截器返回 200 时一次 `pytest` 运行发出的请求
source: capture/lab/summary/pytest-plugin-x86.json
lang: json
note: 三个进程中的第一个。
---
   "requests": [
    [
     "GET https://api.smith.langchain.com/datasets",
     "GET https://api.smith.langchain.com/info",
     "GET https://api.smith.langchain.com/sessions",
     "GET https://api.smith.langchain.com/datasets",
     "GET https://api.smith.langchain.com/sessions",
     "GET https://api.smith.langchain.com/datasets",
     "GET https://api.smith.langchain.com/sessions",
     "GET https://api.smith.langchain.com/datasets",
     "GET https://api.smith.langchain.com/sessions"
    ],
```

因此，只要环境里同时装有 `pytest` 和 `langsmith`，未设置该变量就会让每条带标记测试都向外发请求。务必在测试环境中把它和 `LANGSMITH_TRACING` 一并配好。

## 免费版上的 Prompt Hub {#s-evaluation-with-langsmith-the-prompt-hub-on-the-free-plan}

官方文档通过 `langchain_classic` 讲解 Prompt Hub，冲突登记表把这处记录为 D113。实际上 `langsmith` 客户端自带 `push_prompt` 和 `pull_prompt` 方法。

**我们实测了**从 Mac 在免费版账号上使用一次 Prompt Hub，将一个私有提示词推送了两次，分别打上 `v1` 和 `v2` 标签：

- **拉取（pull）。** 按标签、按哈希前 8 位、按完整哈希和拉取最新版本，每一次都返回了正确版本。
- **无改动推送。** 触发 409 状态码并抛出 `LangSmithConflictError`，详情为 `Nothing to commit: prompt has not changed since latest commit`。
- **不存在的标签。** 触发 404 状态码并抛出 `LangSmithNotFoundError`，详情为 `Commit not found`。
- **客户端缓存。** 第二次按完整哈希拉取时零 HTTP 请求；按标签拉取则每次都会发出 2 个请求。

因此，生产代码中应当按完整哈希固定提示词版本。标签只是可能移动的别名，而且客户端每次拉取都要重新询问服务端。

## 尚未覆盖的范围 {#s-evaluation-with-langsmith-still-open}

以下能力超出了本版实测范围，已列在[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)中：

- 按名称传给 `evaluate` 的数据集版本（versions）与划分（splits）。
- 对比两场实验（向 `evaluate` 的目标传入一对实验 id 时触发）。
- 面向生产追踪数据的在线评估器与标注队列（annotation queues）。

```takeaways
- 使用 `upload_results=False` 搭配样本列表运行 `evaluate`，即可无账号在本地测试。
- 编写接收 `outputs` 和 `reference_outputs` 并返回 `key` 与 `score` 的评估器。
- 用 `tracing_context(enabled=False)` 包裹智能体目标函数，避免运行记录上传到账号。
- 运行 `evaluate` 后，注意检查 `evaluators` 项目以及不带自定义前缀的项目。
- 开启测试追踪记录时必须同时设置 `LANGSMITH_TRACING=true`，否则标记测试里的 `log_*` 调用都会抛异常。
- 离线跑标记测试时设 `LANGSMITH_TEST_TRACKING=false`，并同样用 `tracing_context(enabled=False)` 包裹目标函数和裁判。
- 需要确保提示词版本不可变时，按完整 commit 哈希拉取提示词。
```

Sources: capture/s_integrations.py, capture/out/42-langsmith.txt; capture/lab/summary/langsmith-account-mac.json, capture/lab/T21-langsmith-account-mac/06-e2-true.json, capture/lab/T21-langsmith-account-mac/06-e2-false.json, capture/lab/T21-langsmith-account-mac/06-e2-false-stdout.txt, capture/lab/T21-langsmith-account-mac/06-e2-async.json, capture/lab/T21-langsmith-account-mac/06b-e2-false-where.json, capture/lab/T21-langsmith-account-mac/04-e3-pytest-runs.jsonl, capture/lab/T21-langsmith-account-mac/04-e3-inspect.json, the stdout files of T21, capture/lab/T21-langsmith-account-mac/05-e4-hub.json, capture/lab/T21-langsmith-account-mac/05b-e4-hub-fullhash.json, capture/lab/T21-langsmith-account-mac/_scripts/t21_e2_eval.py, capture/lab/T21-langsmith-account-mac/_scripts/t21_e3_pytest.py, capture/lab/T21-langsmith-account-mac/_scripts/t21_e4_hub.py, capture/lab/T21-langsmith-account-mac/_scripts/t21_tests/test_ls_plugin.py; capture/lab/summary/evaluate-x86.json, capture/lab/T18-evaluate-leak-x86/01-evaluate-requests.jsonl, capture/lab/T18-evaluate-leak-x86/02-evaluate-noflush.jsonl, capture/lab/T18-evaluate-leak-x86/t18_real.py, capture/lab/T18-evaluate-leak-mac/04-info-origin.txt; capture/lab/summary/pytest-plugin-x86.json, capture/lab/T19-pytest-plugin-x86/01-pytest-runs.jsonl, capture/lab/T19-pytest-plugin-x86/t19_tests/test_ls_plugin.py, the stdout files of T19; src/langsmith/evaluation/_runner.py, src/langsmith/evaluation/evaluator.py, src/langsmith/_internal/_background_thread.py, src/langsmith/pytest_plugin.py, src/langsmith/testing/_internal.py, src/langsmith/testing/__init__.py, src/langsmith/utils.py, src/langsmith/client.py, and pyproject.toml at langsmith v0.14.17; libs/core/langchain_core/callbacks/manager.py at langchain==1.5.0; docs.langchain.com at docs commit 04d4d4a (langsmith/evaluate-llm-application, langsmith/pytest, langsmith/usage-and-billing, langsmith/evaluation-concepts); issues langchain-ai/langsmith-python#106 and #107, and langchain-ai/langchain#41870.
