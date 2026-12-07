# 错误处理器、节点超时与递归上限

> 节点执行失败时会先交给 `RetryPolicy`，耗尽后再交给 `error_handler`，超时算作一次失败，而递归上限用于终止无止境的运行。

一个节点调用的外部服务失败了，你希望图先重试再转去生成报告；另一个节点苦等一个永不响应的服务；第三个循环永远达不到停止条件。LangGraph 为这三种情况各提供了一项配置，并且它们按固定顺序生效。

读完本节后，你能为节点配置重试策略、错误处理器与超时时间，也能预测它的重试次数并设置合适的递归上限。

## 先走 `RetryPolicy`，再走错误处理器 {#s-error-handlers-node-timeouts-and-the-recursion-limit-retrypolicy-then-the-error-handler}

**`RetryPolicy`：** 控制失败节点重试的配置，包括最大尝试次数 `max_attempts`、两次尝试之间的等待间隔，以及决定哪些异常需要重试的 `retry_on`。

**错误处理器（Error handler）：** 在节点最后一次失败尝试之后运行的函数。它接收当前状态和一个 `NodeError`，返回状态更新或 `Command`。

套件中的 `flaky` 节点每次尝试都会抛出 `ValueError`。它配置了最多 3 次尝试且针对 `ValueError` 重试的策略，以及一个转向 `report` 的错误处理器：

```listing
title: 同时配置重试策略和错误处理器的节点
source: capture/s_graph.py
lang: python
---
    def handler(state, error: NodeError):
        return Command(update={"status": f"recovered from {error.node}: {error.error}"}, goto="report")

    g = StateGraph(S)
    g.add_node("flaky", flaky, retry_policy=RetryPolicy(max_attempts=3, initial_interval=0.0, jitter=False, retry_on=ValueError), error_handler=handler)
```

`compile` 会为该处理器自动添加一个名为 `__error_handler__flaky` 的节点。运行进行了三次尝试，随后执行错误处理器，图顺利结束：

```listing
title: 三次尝试后交由错误处理器
source: capture/out/37-error-handler-timeout.txt
lang: json
---
{
  "status": "recovered from flaky: upstream failed on try 3",
  "attempts": 3
}

tries:
[
  1,
  2,
  3
]
```

`max_attempts` 包含第一次尝试在内。容错文档说明了执行顺序：重试策略先行判断，只有在重试次数用尽后才会运行错误处理器 {{docs oss/python/langgraph/fault-tolerance}}。在 `StateGraph` 上调用 `set_node_defaults(error_handler=...)` 可以为所有节点设置同一个默认处理器。套件里一个抛出 `KeyError` 的节点落入了该默认处理器，最终以 `default handler: KeyError in boom` 结束运行。

## 默认的 `retry_on` 不会重试 `ValueError` {#s-error-handlers-node-timeouts-and-the-recursion-limit-the-default-retry-on-does-not-retry-valueerror}

不带参数的 `RetryPolicy()` 会尝试 3 次，第二次前等待 0.5 s，之后每次等待翻倍直至 128 s，并附加随机抖动 {{code libs/langgraph/langgraph/types.py}}。它使用的 `retry_on` 是 `default_retry_on`。该函数会重试 `ConnectionError`，以及来自 `httpx` 和 `requests` 的 500 到 599 HTTP 状态错误；没有响应对象的 `requests.HTTPError` 也会重试。它不会重试 `ValueError`、`TypeError`、`ArithmeticError`、`ImportError`、`LookupError`、`NameError`、`SyntaxError`、`RuntimeError`、`ReferenceError`、`StopIteration`、`StopAsyncIteration` 或其他 `OSError`，而对其余所有异常都会重试 {{code libs/langgraph/langgraph/_internal/_retry.py}}。

套件为 `flaky` 配置了 2 次尝试与默认的 `retry_on`，结果节点只执行了一次就直接抛错：

```listing
title: 默认 `retry_on` 下遇到 `ValueError`
source: capture/out/37-error-handler-timeout.txt
lang: text
---
raised builtins.ValueError: upstream failed on try 1

tries:
[
  1
]
```

因此，为不稳定服务添加的默认重试策略不会对解析错误做无谓重试，这通常正是你想要的。`KeyError` 属于 `LookupError`，同样不会被重试。如果希望重试特定异常，请在 `retry_on` 中显式列出它们的类型。

重试会把整个节点从头再执行一遍。容错文档指出，失败尝试的状态写入会被丢弃，但节点内部已经发生的副作用不会撤销 {{docs oss/python/langgraph/fault-tolerance}}。请为每次副作用附带幂等键，第 1.1 节展示了幂等键在崩溃实验中的作用。

## 节点超时 {#s-error-handlers-node-timeouts-and-the-recursion-limit-node-timeouts}

**节点超时（Node timeout）：** 传给 `add_node` 的 `timeout` 参数（单位为秒），作用于异步节点的每一次尝试。单次尝试超时后会以 `NodeTimeoutError` 失败。

套件中的 `slow` 节点休眠 2 s，超时设为 0.05 s，调用 `ainvoke` 后抛出异常：

```listing
title: 异步节点超过超时时间
source: capture/out/37-error-handler-timeout.txt
lang: text
---
raised langgraph.errors.NodeTimeoutError: Node 'slow' exceeded its run timeout of 0.050s (elapsed: <seconds>).
```

超时算作一次失败尝试，因此重试策略和错误处理器都会依次看到它。加上错误处理器后，同一个节点把 `NodeTimeoutError: Node 'slow' exceeded its run timeout of 0.050s (elapsed: <seconds>).` 写入了 `status`，运行得以继续。[图](#fig-6-8)绘制了失败后的完整路径。

```figure
id: fig-6-8
kind: decision
title: 节点尝试失败后的流转路径
claim: 每次失败尝试（包括超时）都会先交给 `retry_on` 判断，只有在最后一次尝试后才会运行错误处理器，否则直接向外抛错.
caption: 从顶部的失败尝试往下读。每个灰色方框是一次检查，箭头旁标出套件的实测结果，玫瑰红方框表示离开 `invoke` 抛出的错误。 From capture/out/37-error-handler-timeout.txt.
```

超时仅适用于异步节点。源码拒绝在同步节点上设置超时，因为同步 Python 函数无法从外部强行中止 {{code libs/langgraph/langgraph/_internal/_timeout.py}}。套件目前尚未记录这一拒绝报错，相关捕获会在下一版中连同[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)的其他待补项一起补充。

## 递归上限 {#s-error-handlers-node-timeouts-and-the-recursion-limit-the-recursion-limit}

**递归上限（Recursion limit）：** 超过该步数后运行会抛出 `GraphRecursionError`。Pregel 循环每推进一个超步计为 1 步，无论这一步里并发运行了多少个节点。

在配置中设置 `recursion_limit=5` 的循环在跑完五步后抛出了异常：

```listing
title: 超过递归上限的循环
source: capture/out/38-recursion-limit.txt
lang: text
---
raised langgraph.errors.GraphRecursionError: Recursion limit of 5 reached without hitting a stop condition. You can increase the limit by setting the `recursion_limit` config key.
For troubleshooting, visit: https://docs.langchain.com/oss/python/langgraph/errors/GRAPH_RECURSION_LIMIT
```

不同位置存在三个默认上限数值，很容易混淆：

| 位置 | 默认值 | 决定来源 |
|---|---|---|
| 编译后的 `StateGraph` | 10007 | `langgraph` 中的 `DEFAULT_RECURSION_LIMIT`，或环境变量 `LANGGRAPH_DEFAULT_RECURSION_LIMIT` |
| `create_agent` 构建的图 | 9999 | `create_agent` 绑定到其图上的配置 |
| `langchain-core` 的 runnable 配置 | 25 | `langchain_core` 中的 `DEFAULT_RECURSION_LIMIT` |

Graph API 文档说明，自 `langgraph` 1.1.4 起默认值为 10,007，而在 1.0.6 到 1.1.3 之间为 10,000 {{docs oss/python/langgraph/graph-api}}。较旧的资料常把 25 说成图的默认值；在锁定版本中，25 只是 `langchain_core` runnable 配置的默认值，图本身并不使用它 {{code libs/core/langchain_core/runnables/config.py}}。传入 `recursion_limit` 时必须放在配置的顶层，而不是 `configurable` 下面 {{docs oss/python/langgraph/graph-api}}。本手册将这些不一致的默认值记为冲突 D105，[第 8.1 节](#s-agent-server-langgraph-dev-up-and-deploy)会进一步展示 Agent Server 的上限。

**我们测量了** Mac 上不含模型的普通循环在各默认设置下的表现，每种情况运行一次。普通循环在 10007 步停止；把环境变量设为 25 或直接传入 `recursion_limit=25` 时，都在 25 步停止。

在 x86 服务器虚拟机上用 Qwen3 4B 运行的 agent 被要求不断调用工具直到工具返回完成，但工具永远不会返回完成。设置 `recursion_limit=25` 时，agent 发起了 13 次模型调用（Qwen3 4B，x86 服务器虚拟机，3 次运行均为 13 次）；设置 `recursion_limit` 为 101 时发起了 51 次；不设上限时，实验脚本在 1200 s 时将其强行中止，此时已完成 121 次模型调用。[图](#fig-6-8b)展示了每次运行。

```figure
id: fig-6-8b
kind: chart
title: 触发 GraphRecursionError 前执行的步数
claim: 普通图在 10007 步停止，而 agent 的每一步对应一次模型调用或一次工具调用，因此 25 步允许 13 次模型调用.
caption: 每个用例绘制一个点，采用对数刻度。纯图运行来自 Mac，agent 运行来自 x86 服务器虚拟机上的 Qwen3 4B，标签写出了用例名称及其模型调用次数。 From capture/lab/summary/recursion-mac.json and capture/lab/summary/recursion-x86.json.
```

因此 agent 每走完一轮交互消耗两步：`model` 一步，`tools` 一步。同一轮模型输出里的并发工具调用会作为同一个 `tools` 步骤中的多个任务执行 {{code libs/langchain_v1/langchain/agents/factory.py}}。一个需要 `n` 轮串行工具调用加一次最终回答的 agent，至少需要 `2n + 1` 步。

## `RemainingSteps` {#s-error-handlers-node-timeouts-and-the-recursion-limit-remainingsteps}

**`RemainingSteps`：** 声明为状态键的托管值（managed value）。LangGraph 会自动填入距离递归上限还剩的步数，节点或边都可以读取它。

套件中的循环在 `remaining_steps` 小于或等于 2 时路由到 `END`。在 `recursion_limit=5` 时，运行在 `n` 到达 3 时主动停了下来，没有抛出任何异常。可以用它让长耗时运行以部分结果体面结束，而不是直接抛出异常。

```takeaways
- 在 `retry_on` 中显式指定需要重试的异常类型，因为默认策略会跳过 `ValueError` 和 `RuntimeError`。
- 添加一个 `error_handler`，在失败时路由到负责报告故障的节点。
- 为耗时较长的异步节点设置 `timeout`，让重试策略把超时当作一次失败处理。
- 每次运行都在配置的顶层显式设置 `recursion_limit`。
- 为 `n` 轮串行工具调用至少预留 `2n + 1` 步的额度。
- 在循环中读取 `RemainingSteps`，以便在撞到递归上限抛错前主动停止。
```

Sources: capture/s_graph.py, capture/out/37-error-handler-timeout.txt, capture/out/38-recursion-limit.txt; capture/lab/summary/recursion-mac.json, capture/lab/T17-claims-mac/01-recursion-limit.jsonl, capture/lab/summary/recursion-x86.json, capture/lab/T17-claims-x86/01-claims.jsonl, capture/lab/T17-claims-x86/02-nolimit.jsonl; libs/langgraph/langgraph/types.py, libs/langgraph/langgraph/_internal/_retry.py, libs/langgraph/langgraph/_internal/_timeout.py, libs/langgraph/langgraph/_internal/_config.py, and libs/langgraph/langgraph/graph/state.py at langgraph 1.2.22; libs/core/langchain_core/runnables/config.py and libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/fault-tolerance, oss/python/langgraph/graph-api).
