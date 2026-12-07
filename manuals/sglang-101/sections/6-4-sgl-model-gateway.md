# sgl-router 与缓存感知路由

> 有好几台服务器时，路由器决定你的缓存命中率，所以把每段对话送回已经持有其前缀的那台服务器。

你启第二台服务器来加倍容量。吞吐升了，可长对话的首 token 时间变差。每台服务器有自己的 KV cache，聊天的第 5 轮去了从没见过第 1 到 4 轮的那台。那台服务器又把整段历史 prefill 一遍。[第 3.4 节](#s-prefix-friendly-prompts) 量过一台服务器上前缀未命中的代价。忽略前缀的路由器故意制造同样的未命中。

读完本节后，你能解释 `sgl-router` 如何为每条请求选服务器。你也能为你的流量选路由策略，并检查路由器是否保住命中率。

**实测版本：SGLang 1.0.0。** 本节关于路由器的实测观察来自我们在 L4 上使用 SGLang 1.0.0 与 `sgl-router` 0.1.0 的运行。

## 请求被路由的两个地方 {#s-sgl-model-gateway-two-places-where-requests-get-routed}

SGLang 在两个地方路由请求，默认不同。

**一台服务器内部：** `--dp-size` 大于 1 时，数据并行控制器把请求分给各份副本。它的默认方法 `auto` 在非拆分场景解析成 `round_robin` {{code}}。轮询忽略前缀，像 [图 6.1b](#fig-6-1b) 展示的那样。

**服务器前面：** `sgl-router` 是一个单独的 Rust 程序，路由到很多 SGLang 服务器 {{code}}。0.1.0 版是 SGLang 1.0 配套的路由器。它在 PyPI 上的包名是 `sgl-router`，SGLang 1.0 镜像也自带它。它取代了 1.0 从仓库中移除的 `sgl-model-gateway`。0.5 系列版本使用那个旧网关，本节后半部分会说明变了什么。

一份现场报告展示了差别。Jarvislabs 发现默认路由把每条请求轮流送到下一块 GPU。它不看一段对话的缓存在哪里 {{field Jarvislabs 2026-08}}。

在他们的流量上，23% 的输入 token 被再算一遍。一个把每段对话钉到一块 GPU 的请求头，把缓存命中率从 64.7% 抬到 92.1%，并把中位 TTFT 砍半。他们的 [帖子](https://jarvislabs.ai/blog/managed-endpoints) 没有点名做轮询的组件。服务器内默认匹配他们的描述。

## 启动路由器 {#s-sgl-model-gateway-start-the-router}

路由器需要模型名称与服务器地址。启动每台 SGLang 服务器时加上 `--kv-events-config`，让它发布自己的 KV cache 变化。`cache_aware` 策略就是从这些事件构建前缀树的 {{code}}。

```bash
CUDA_VISIBLE_DEVICES=0 sglang serve --model-path Qwen/Qwen3-8B --port 31000 \
  --kv-events-config '{"publisher":"zmq","endpoint":"tcp://*:5557","topic":"kv"}'
CUDA_VISIBLE_DEVICES=1 sglang serve --model-path Qwen/Qwen3-8B --port 32000 \
  --kv-events-config '{"publisher":"zmq","endpoint":"tcp://*:5567","topic":"kv"}'
pip install "sgl-router==0.1.0"
sgl-router --model-id Qwen/Qwen3-8B --host 127.0.0.1 --port 30000 \
  --worker-urls http://127.0.0.1:31000 http://127.0.0.1:32000 \
  --chat-routing reorg --policy cache_aware
```

在两块 GPU（本例为 GPU 0 和 GPU 1）上跑两台服务器，每条命令在各自的终端里运行。`--model-id` 是必需项，且必须与服务器服务的模型名一致。路由器会为该名称加载分词器。客户端向 30000 端口发请求，而在服务器能够服务之前，路由器的 `/readyz` 返回 503 {{code}}。

我们在 L4 节点上用 SGLang 1.0.0 跑了 `sgl-router` 0.1.0，前面挂两台 Qwen3-0.6B 服务器，每块 GPU 一台。不传 `--model-id` 时，路由器拒绝启动。两台服务器都没传 `--kv-events-config`。开着 `--policy cache_aware` 时，路由器为每台服务器打了一行下面这样的日志，随后改按负载路由：

```listing
title: 服务器未发布 KV 事件时的路由器日志
source: capture/gpu/out-l4/smoke-1.0/router.txt
lang: text
note: SGLang 1.0.0 与 sgl-router 0.1.0 下 cache_aware 运行的路由器日志中的一行。时间戳已截去。
---
… INFO sgl_router::state::kv_events::index: kv-events: worker is not publishing; cache-aware routing disabled for this worker worker_url=http://127.0.0.1:30011
```

因此，每台服务器上的 `--kv-events-config` 是 `cache_aware` 的必备条件。没有它，路由器也能启动并应答，唯一的迹象就是启动时的那一行日志。

**停止路由器。** 收到 SIGTERM 时，`sgl-router` 会保持端口占用并继续应答请求 30 秒，这是 `--shutdown-drain-secs` 的默认值。在我们的运行中，在排空期间往同一端口启动第二个路由器会报 `Address already in use`。在同端口起新进程之前要等旧进程退出，或者改用别的端口。把 pod 的终止宽限期设得大于排空时间加上最长请求时长，并用 `--termination-grace-secs` 把这个时长告诉路由器 {{code}}。

## cache_aware 如何选服务器 {#s-sgl-model-gateway-how-cache-aware-picks-a-server}

路由器会对每条请求分词。它为每台服务器维护一棵 token 前缀的 radix 树，并根据服务器的 KV 事件（包括逐出）来构建这棵树 {{code}}。因此这棵树跟踪的是每台服务器当前持有的内容，而不只是路由器把文本发去了哪里。

`cache_aware` 优先选持有提示最长缓存前缀的那台服务器。匹配长度必须至少达到 `--cache-affinity-min-matched-tokens`，默认是 1,024 个 token {{code}}。如果没有服务器满足条件，或首选服务器未通过准入检查，策略就在其余服务器里用 `power_of_two`。`power_of_two` 随机抽两台服务器，选负载较轻的那台。

`--affinity-mode` 决定亲和性可以把负载推到多偏。默认值 `prefer` 只要首选服务器通过准入就把请求发给它。`balanced` 还会抽另一台服务器，在首选服务器明显更忙时把请求挪过去 {{code}}。

## 要紧的设置 {#s-sgl-model-gateway-settings-that-matter}

| 旗标 | 默认 | 效果 |
|---|---|---|
| `--model-id` | 无，必需 | 路由器服务的模型名，并为其做分词 |
| `--worker-urls` | 无 | 服务器地址，角色与端口从各自的 `/server_info` 读取 |
| `--chat-routing` | `legacy` | `reorg` 是路由器文档所描述的路由路径 |
| `--policy` | `round_robin` | 在 `reorg` 下为 `power_of_two`，另有 `random`、`load_based`、`cache_aware`、`session_aware`、`sticky` 等 |
| `--cache-affinity-min-matched-tokens` | 1024 | 赢得亲和性的最短 token 匹配长度 |
| `--affinity-mode` | `prefer` | `balanced` 会在负载与亲和性之间权衡 |
| `--retry-max-attempts` | 1 | 每条请求的分发尝试次数，因此默认不重试 |
| `--request-timeout-secs` | 300 | 上游超时时间，对流式聊天即限制首 token 时间 |
| `--cb-threshold` | 3 | 连续失败多少次后打开一台服务器的熔断器 |
| `--port` | 30000 | 路由器端口，同时也提供 `/metrics` |
| `--shutdown-drain-secs` | 30 | 收到 SIGTERM 后继续服务的秒数，期间 `/readyz` 返回 503 |

全部默认来自 SGLang 1.0.0 中的 `sgl-router` 0.1.0 源码 {{code}}。路由器默认端口是 30000，与 SGLang 服务器默认端口相同，所以要给服务器分配别的端口。

## 我们的立场 {#s-sgl-model-gateway-our-position}

对轮次共享长前缀的聊天和智能体流量用 `cache_aware`。启动服务器时加上 `--kv-events-config`。没有它，策略就没有可匹配的树，只能按负载路由。对带唯一 prompt 的批流量用 `power_of_two` 或 `round_robin`，因为共享不足 1,024 个 token 的提示反正拿不到亲和性。不要把多轮流量放在默认轮询的服务器内 `--dp-size` 后面。在路由器后面跑分开的服务器，或设不同的 `--load-balance-method`。

SGLang 团队在 v0.4 引入了缓存感知路由器 {{team 2024-12}}。他们报告吞吐最多高 1.9 倍，命中率好 3.8 倍。那是他们用当时那版路由器、在他们工作负载上的数字。改前后量你自己的命中率。

## 把路由器和引擎钉在一起 {#s-sgl-model-gateway-pin-the-router-with-the-engine}

一位用户报告在 GB200 NVL72 上用 DeepSeek-R1 时 SGLang 吞吐回退了两倍（[issue #22095](https://github.com/sgl-project/sglang/issues/22095)）。回退在 SGLang 外面的路由器里。同一份 SGLang 构建下，Dynamo router 0.8.1 给了每秒 132,140 个 token，Dynamo router 1.0.0 给了 69,767。把路由器和引擎当成一个系统基准，并钉住两个版本。

第二个事故展示路由和服务发现会互相影响。有拆分和 Kubernetes 服务发现时，`cache_aware` 以 "Failed to select prefill/decode worker" 失败，用户切到了轮询（[issue #10608](https://github.com/sgl-project/sglang/issues/10608)）。那份报告早于 `sgl-router` 0.1.0。在依赖一种策略之前，测你精确的部署模式。

## 相对 0.5 旧网关变了什么 {#s-sgl-model-gateway-what-changed-from-the-0-5-gateway}

直到 0.5.22，路由器都是用 `python -m sglang_router.launch_router` 启动的 `sgl-model-gateway`。它的 `cache_aware` 策略维护的是一棵请求字符树，而不是 token 树。它只记下自己把文本发去了哪里，从不向服务器确认还留着什么。于是服务器可能已经逐出了某个前缀，网关仍把下一轮发过去。在那个版本里，这棵树只是猜测。[图 6.4](#fig-6-4) 展示了旧网关如何选服务器。

```figure
id: fig-6-4
kind: decision
title: 0.5.22 旧网关如何选服务器
claim: 0.5.22 旧网关先检查负载是否平衡，只有文本匹配超过 30% 时，才把请求送到匹配最长的那台服务器.
caption: 从上往下读。琥珀色框是检查，蓝色框是结果，两种结果都把请求文本插进树。默认值来自 v0.5.22 的网关命令行。SGLang 1.0 中的 sgl-router 并不这样工作。
```

`sgl-router` 会在启动时拒绝旧网关的标志。这包括 `--cache-threshold`、`--balance-abs-threshold`、`--balance-rel-threshold`、`--eviction-interval`、`--max-tree-size` 与 `--prometheus-port` {{code}}。

它也会拒绝 `--pd-disaggregation`、`--prefill` 与 `--decode`，因为它直接从 `/server_info` 读取每台服务器的角色。SGLang 1.0 镜像里的路由器会在错误里点名替代项。PyPI 上的 0.1.0 包则不会。在我们的节点上，它以 `unexpected argument '--cache-threshold' found` 停下，并建议改用 `--cb-threshold`，那是一个含义完全不同的熔断器标志。发布说明还提到，旧网关的部分特性尚未进入 `sgl-router`。

## 要量什么 {#s-sgl-model-gateway-what-to-measure}

在改策略前后，用[第 5.2 节](#s-the-metrics-endpoint)的指标比较每台服务器上的 `sglang:cache_hit_rate`。在路由器自己的端口上看 `/metrics`，留意重试和熔断打开。TTFT 上升而命中率下降，意味着请求不再到达持有其前缀的服务器。KV 事件可能晚到，因此共享同一新前缀的一波突发请求可能会分散到多台服务器上。关于生产里网关的更广视角，见 [AI gateways](phases/17-infrastructure-and-production/19-ai-gateways) 一课。

```takeaways
- 对聊天流量，把好几台 SGLang 服务器放在带 cache_aware 策略的 sgl-router 后面。
- 当路由器使用 cache_aware 时，启动每台服务器都加上 --kv-events-config。
- 对多轮对话，避免服务器内轮询数据并行。
- 当 prompt 不共享长前缀时，用 power_of_two 或 round_robin。
- 在服务器上检查 sglang:cache_hit_rate，不要只看路由决定。
- 把路由器和引擎一起基准并钉住。
```

Sources: capture/gpu/out-l4/smoke-1.0/router.txt, sgl-router/src/config/cli.rs, sgl-router/src/config/types.rs, sgl-router/src/config/gateway_flags.rs, sgl-router/src/discovery/static_urls.rs, sgl-router/Cargo.toml, sgl-router/README.md and sgl-router/EXAMPLES.md, python/sglang/srt/arg_groups/fields/observability.py (kv_events_config), python/sglang/srt/arg_groups/serving_hook.py (handle_load_balance_method), and python/sglang/srt/managers/data_parallel_controller.py, all at v1.0.0; the SGLang v1.0.0 release notes (sgl-router replaces sgl-model-gateway); sgl-model-gateway/src/main.rs and sgl-model-gateway/src/policies/cache_aware.rs at v0.5.22 for the gateway and figure 6.4. Pull request #14312, issues #22095 and #10608. Jarvislabs, "Managed Endpoints", 2026-08-26. LMSYS, "SGLang v0.4", 2024-12-04.
