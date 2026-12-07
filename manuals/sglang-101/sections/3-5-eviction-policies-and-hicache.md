# 逐出策略与 HiCache

> 当 GPU pool 满了，SGLang 默认逐出最近最少使用的前缀，HiCache 把被逐出的前缀保存在主机内存和可选的存储里。

一个编码智能体持有八轮会话，历史涨过 25,000 个 token。GPU pool 装得下九十个这样的会话。第九十一个用户到来，SGLang 必须逐出一个缓存前缀腾地方。第一个用户回来时，他们的历史没了，服务器又把 25,000 个 token 全算一遍。

读完本节后，你能按测到的命中率选逐出策略。你也能决定分层缓存何时值得付代价，以及先改它的哪项设置。

**实测版本：SGLang 0.5.22 与 1.0.0。** 多轮逐出轨迹、小 pool 崩溃以及 GB10 对照来自 SGLang 0.5.22。L4 HiCache 扫描来自 SGLang 1.0.0。正文描述的命令与行为均以 SGLang 1.0.0 为准。

## 逐出删掉什么 {#s-eviction-policies-and-hicache-what-eviction-removes}

逐出只删没有正在跑的请求锁住的缓存 token，也就是 [radix 树](#s-radixcache) 的叶子。它从不删正在跑的请求的 KV。那种情况是回退，[第 2.3 节](#s-admission-and-retraction) 覆盖它。逐出从分数最低的叶子开始，朝根走。

`--radix-eviction-policy` 决定分数 {{code}}。默认是 `lru`。

| 策略 | 先驱逐 | 何时有用 |
|---|---|---|
| `lru` | 上次访问最旧的前缀 | 多数工作负载，默认 |
| `lfu` | 命中最少的前缀，然后是最旧的 | 稳定数小时的热提示集 |
| `slru` | 命中少于 2 次的前缀，然后是最旧的 | 稳定热集加上一串一次性提示 |
| `priority` | 低优先级请求的前缀 | 带请求优先级的混合流量 |
| `tlru` | 不会改变下一轮 prefill 时间的历史 | 有尾延迟目标的多轮 agent |
| `joint_lru` | 在统一顺序下同时管理 full-attention 和 SWA KV（需配合 `--enable-unified-memory`） | full 与 SWA 混合模型，1.0 新增 |
| `state_cost` | 省下 prefill 最少的循环状态快照 | Mamba 混合模型，1.0 新增 |

**Tail-Optimized LRU (tlru)：** 一种策略，只保留下一轮延迟目标需要的那部分对话，并先逐出其余部分。它来自代码点名的一篇论文，arXiv 2510.15152。SGLang 团队报告在并发 32 的 DeepSeek-V4-Pro 上，p99 逐 token 延迟低了 43.9% {{team 2026-10}}。那个数字来自 v0.5.21 的发布说明，我们没找到对它的独立测试。

没有 `--radix-eviction-policy-config`，`tlru` 不会启动。那份配置需要 `threshold` 大于它的 `next_prompt_estimate`。我们用 `{"threshold": 512, "next_prompt_estimate": 256}` 启动了它。

## 我们的立场：在测到理由之前保持 lru {#s-eviction-policies-and-hicache-our-position-keep-lru-until-you-have-measured-a-reason}

SGLang 文档给了同样的建议：从 `lru` 开始，只对照测到的命中率再改 {{docs}}。基于频率的策略在热度转移时会伤人，因为昨天的热门 prompt 还占着内存，今天的 prompt 要为它付钱。只有当你能点名新策略服务的工作负载，并在改前改后量命中率时，才改策略。

一项 2026 年对两家公司生产轨迹的研究支持这个默认。它测了 14 种逐出策略，为其他缓存造的策略相对 LRU 收益很小。在那些轨迹里，活跃会话按规律节奏发下一轮，所以近因很好地预测了复用。

研究在两个狭窄情形里找到了收益。一个是快速逐出只用一次的前缀，当这种 prompt 塞满缓存时。另一个是按 miss 再算一遍的代价加权的逐出。我们自己没复现这些结果。在 SGLang 的策略里，`slru` 最接近第一种情形。

## 我们用多轮轨迹测到的 {#s-eviction-policies-and-hicache-what-we-measured-with-a-multi-turn-trace}

我们在 2026-10-23 用 SGLang 0.5.22 和 `Qwen/Qwen3-0.6B` 跑了 24 个聊天会话的轨迹。每个会话有自己的 system prompt 和 6 轮 ShareGPT 问题，回答 64 个 token。会话在并发 8 下轮流，每轮再发整段历史。命中率是缓存的 prompt token 除以 prompt token。这是在我们 L4 节点的第二块 GPU 上，主人共享它，没有锁时钟。时钟不改变命中率，所以读命中率，不要读时间。

```listing
title: 按 pool 大小和策略的命中率，整条轨迹和每一轮
source: capture/gpu/out-l4/eviction-multiturn.txt
lang: text
note: 摘要里的四行。关掉 CUDA graph 的那次跑、16,384 token 的 LFU 跑，以及默认 pool，已截去。
---
pool, policy                 whole trace   hit rate per turn 1 to 6                        median SM clock
8,192 tokens, lru            0.19, 0.19    0.11, 0.31, 0.58, 0.39, 0.016, 0.013            615 MHz
…
8,192 tokens, lfu            0.375         0.11, 0.31, 0.58, 0.53, 0.34, 0.25              1,140 MHz
8,192 tokens, slru           0.367         0.11, 0.31, 0.58, 0.53, 0.31, 0.26              960 MHz
16,384 tokens, lru           0.685         rises to 0.83 at turn 6                         810 MHz
```

- **小 pool 让 LRU 抖动。** 在 8,192 个 token 时，24 个会话的循环比 pool 大。LRU 刚好在下一轮之前逐出每个会话的前缀，第 5、6 轮命中率降到大约 1.5%。
- **LFU 和 SLRU 只在那里帮了忙。** 同一份 pool 上，它们在第 5、6 轮保持 25% 到 34%。整条轨迹上，大约是 LRU 命中率的两倍。
- **更大的 pool 修好了它。** 在 16,384 个 token 和默认 pool 上，我们跑过的每种策略整条轨迹大约都到 0.69。

所以只有当 pool 对会回来的会话太小时，换策略才有帮助。先用 `--mem-fraction-static` 或 FP8 KV cache 把 pool 做大，然后再量一次策略。在这个 pool 大小上，服务器有几次运行也崩了。[第 7.1 节](#s-operating-sglang) 描述症状。

## HiCache：一棵树的三层 {#s-eviction-policies-and-hicache-hicache-three-tiers-for-one-tree}

**HiCache：** SGLang 的分层缓存，把 radix 树从 GPU 内存延伸到主机内存和存储后端。`--enable-hierarchical-cache` 打开它，默认关 {{code}}。各层在代码和文档里有名字。

- **L1：** [第 3.1 节](#s-kv-bytes-per-token-and-the-kv-pool) 的 GPU pool。
- **L2：** 钉住的主机内存里的 pool，私有于一个服务器实例。
- **L3：** 跨实例共享的可选存储后端，用 `--hicache-storage-backend` 设置。选项包括 `file`、`mooncake`、`hf3fs` 和 `nixl`。

树记录每个节点的 KV 住在哪里。一次匹配返回 GPU 命中长度和主机命中长度。SGLang 然后把主机部分装回新的 GPU 槽，比需要它的计算提前一层 {{docs}}。

`--hicache-write-policy` 决定节点何时在主机内存里得到一份拷贝。默认是 `write_through`。代码给 `write_through` 设命中阈值 1，给 `write_through_selective` 设 2 {{code}}。所以 `write_through` 在第一次命中时拷贝前缀，`write_through_selective` 等到第二次命中。`write_back` 只在 GPU 逐出节点时才拷贝。

```figure
id: fig-3-5
kind: flow
title: 一条前缀穿过 HiCache 的三层
claim: 在 write_through 下，前缀第一次命中就得到一份 host 副本，所以 GPU 逐出不再迫使整段 prefill.
caption: 写的方向从左到右读，加载回来从右到左读。阈值和默认值来自 v1.0.0 的 UnifiedRadixCache。
```

## 决定它是否有用的设置 {#s-eviction-policies-and-hicache-the-settings-that-decide-whether-it-helps}

L3 预取有自己的规则。存储命中短于 256 个 token 时，SGLang 跳过存储预取 {{code}}。默认预取策略是 `timeout`，在一段随 prompt 增长的时间后停止等存储。

文档和代码在那段时间上不一致。文档给基数 2 秒、每 1,024 个 token 0.1 秒、最大 30 秒 {{docs}}。1.0.0 的代码用基数 1.0 秒、每 1,024 个 token 0.25 秒 {{code}}。我们在缓存代码里没找到最大值。代码说了算。一段 100,000 token 的 prompt 可以等存储大约 25 秒，然后 SGLang 再算一遍。

主机 pool 大小来自 `--hicache-ratio` 或 `--hicache-size`。两者都没有时，SGLang 最多取 `--hicache-host-memory-fraction`，默认是可用主机内存的 0.8 {{code}}。

## 其他团队测到的 {#s-eviction-policies-and-hicache-what-other-teams-measured}

我们没法在 capture Mac 上跑 HiCache，现场证据也薄。下一节有我们在 L4 上自己的测试。我们找到的数字来自 SGLang 团队及其合作方。

- SGLang RBG 团队和 Mooncake 团队在 Kubernetes 上跑了多轮基准 {{field Alibaba Cloud 2026-03}}。只有 GPU 内存时，平均首 token 时间是 5.91 秒。L2 层把它降到 3.77 秒，Mooncake L3 降到 2.58 秒。
- SGLang HiCache 帖引用了 Novita {{team 2025-09}}。Novita 报告平均首 token 时间低了 56%，命中率从 40% 升到 80%。

失败报告比成功记录得更好。在 issue #35129 里，找不到空间的装回逐出了其他会话的 GPU 前缀，25 万次逐出调用对 376 次完成的装回 {{issue #35129}}。Issue #30760 展示一个张量并行 rank 在预取检查里永远等待，而其他 rank 已经往前走 {{issue #30760}}。Issue #42465 展示 540,000 token prompt 的突发，开着 HiCache 时每个 rank 都挂住，关掉就能跑 {{issue #42465}}。

## 我们在 L4 上测到的 {#s-eviction-policies-and-hicache-what-we-measured-on-an-l4}

我们在一块 24 GB L4 上用 `Qwen/Qwen3-8B` 测了 L2。每组 8 条请求共享一段 2,048 token 的 system prompt，再加 64 token 的问题。我们把组数从 4 变到 64，保持最多 8 条并发请求，每个点三个种子。两台服务器都运行 SGLang 1.0.0。第二台服务器加了 `--enable-hierarchical-cache --hicache-ratio 4`。

GPU pool 持有 24,094 个 token，大约 11 段 system prompt。所以在 16 组或更多时，默认服务器必须逐出它还会再需要的 prompt。

```listing
title: L4 上的 host 层
source: capture/gpu/out-l4/server-working-set-hicache.log
lang: text
note: 启动时的 host pool，然后 64 组那次跑里的两行 prefill。
---
[2026-12-05 22:29:06 PID2754908] Allocating kv hierarchical KV host pool: 96377 tokens, 14.21 GB host memory.
[2026-12-05 23:07:40 PID2754908] Prefill batch, #new-seq: 3, #new-token: 4096, #cached-token: 2148, token usage: 0.74, #running-req: 1, #queue-req: 0, #pending-token: 9290, cuda graph: True, input throughput (token/s): 3043.86
[2026-12-05 23:07:41 PID2754908] Prefill batch, #new-seq: 5, #new-token: 2804, #cached-token: 6486, token usage: 0.65, #running-req: 3, #queue-req: 0, #pending-token: 0, cuda graph: True, input throughput (token/s): 3017.12
```

```listing
title: 同样的负载，只有 GPU pool
source: capture/gpu/out-l4/server-working-set-default.log
lang: text
note: 默认服务器 64 组那次跑里的两行 prefill。
---
[2026-12-05 22:17:55 PID2727549] Prefill batch, #new-seq: 3, #new-token: 4096, #cached-token: 0, token usage: 0.60, #running-req: 2, #queue-req: 1, #pending-token: 7368, cuda graph: True, input throughput (token/s): 3391.07
[2026-12-05 22:17:57 PID2727549] Prefill batch, #new-seq: 3, #new-token: 4096, #cached-token: 0, token usage: 0.74, #running-req: 4, #queue-req: 0, #pending-token: 3272, cuda graph: True, input throughput (token/s): 3376.02
```

```figure
id: fig-3-5c
kind: chart
title: HiCache 留住了 GPU pool 逐出的 prompt
claim: 在 L4 上有 32 条不同的 system prompt 时，HiCache 把中位 TTFT 从 3,458 ms 降到 336 ms.
caption: 中位 TTFT 对上不同 system prompt 的条数，每个点三个种子，对数刻度。玫瑰色只有 GPU pool，绿色加上 host 层。 From capture/gpu/summary/l4.json.
```

| 组数 | 要保留的提示 token | 中位 TTFT，仅 GPU / HiCache | 输出 tok/s，仅 GPU / HiCache | 中位 SM 时钟，仅 GPU / HiCache |
|---|---|---|---|---|
| 4 | 8,192 | 355 / 357 ms | 82.77 / 81.76 | 1,470 / 1,485 MHz |
| 16 | 32,768 | 2,147 / 362 ms | 50.51 / 81.96 | 1,283 / 1,410 MHz |
| 32 | 65,536 | 3,458 / 336 ms | 34.13 / 85.55 | 923 / 1,380 MHz |
| 64 | 131,072 | 5,047 / 2,609 ms | 26.88 / 44.20 | 615 / 945 MHz |

**我们测到** 在 4 组时没有代价，那时每段 prompt 都装得进 GPU。在 32 组时，主机层把中位等待缩短了 10.3 倍，吞吐是 2.5 倍。默认服务器在那里跑在我们 1,000 MHz 的时钟地板之下，HiCache 服务器跑在它时钟的 1.5 倍。所以 10.3 倍混进了缓存效果和时钟差距。我们在 0.5.22 上那次温度更高的同款扫描在 32 组时测得 5,449 和 817 ms。

在 64 组时，prompt 需要的比 GPU 加主机 pool 合起来还多，大约 120,000 个 token。HiCache 仍把等待缩短了 1.9 倍，但已经不再接近 4 组的结果。

这些运行里卡很热。从 32 组起，默认服务器有 47% 到 67% 的样本带了热节流旗标。HiCache 服务器在 64 组时达到 57%。默认服务器重算更多、跑得更热，所以它损失的一部分是时钟。上面的缓存命中行不依赖时钟，那是更强的证据。

GB10 用不同模型 `Qwen/Qwen3-30B-A3B-Instruct-2507`、不开 HiCache 跑了同一工作负载作对照。我们在那里关掉主机层。GB10 的 CPU 和 GPU 共用一块内存，主机拷贝会从和 pool 同一个地方拿内存。

```listing
title: GB10 的 pool，以及 64 组那次跑里的两行 prefill
source: capture/gpu/out-gb10/server-working-set-default.log
lang: text
note: 启动时的 pool，然后连续两行 prefill。过长的行已截去。
---
[2026-10-17 19:33:31] KV Cache is allocated. dtype: torch.bfloat16, #tokens: 260013, K size: 11.90 GB, V size: 11.90 GB
[2026-10-17 19:52:36] Prefill batch, #new-seq: 1, #new-token: 67, #cached-token: 2196, token usage: 0.01, #running-req: 0, #queue-req: 0, #pending-token: 0, cuda graph: True, input throughput (token/s): 29.36
[2026-10-17 19:52:36] Prefill batch, #new-seq: 7, #new-token: 476, #cached-token: 15146, token usage: 0.06, #running-req: 1, #queue-req: 0, #pending-token: 0, cuda graph: True, input throughput (token/s): 1605.53
```

它的 pool 持有 260,013 个 token，一次装得下全部 64 段 system prompt。第二条 prefill 行为 7 条新请求在缓存里找到 15,146 个 token。中位 TTFT 从 4 组到 64 组都停在 448 到 460 ms。什么都没被逐出，所以主机层没什么可装回的。

我们的测试指向一条规则：你的工作集大小。把用户几分钟内会回来找的那些不同前缀加起来。在我们的测试里，当那个和大于 GPU pool、又小于 GPU 加主机 pool 时，主机层付得起。当它小于 GPU pool 时，主机层什么也没加。

## 我们的立场：为长会话加 HiCache，并且分步加 {#s-eviction-policies-and-hicache-our-position-add-hicache-for-long-sessions-and-add-it-in-steps}

HiCache 在会话活得比 GPU pool 久时付得起自己：多轮聊天、编码智能体，以及被问好几次的长文档。对短的一次性 prompt，它加上拷贝和装回，却没什么可复用。按这个顺序加，并在每一步量命中率和 p99 首 token 时间。

1. 先让 prompt 前缀稳定，像 [第 3.4 节](#s-prefix-friendly-prompts)。
2. 只开 L2，用默认的 `write_through`。
3. 如果主机拷贝吃太多 PCIe 带宽，切到 `write_through_selective`。
4. 当好几个实例应共享前缀时，加 L3 后端。
5. 最后再改逐出策略。

```takeaways
- 当你的重复前缀大于 GPU pool 时加主机层，并在你的卡上量它。
- 在测到的命中率给出理由之前保持 lru。
- 后面几轮命中率下降时，先把 pool 做大，再改策略。
- 为长的多轮会话打开 HiCache，不要为一次性 prompt 打开。
- 先只用主机内存开 HiCache，量过之后再加存储。
- 信任代码的预取超时，而不是文档。
- 部署 HiCache 之前，在 issue 里留意逐出风暴和 rank 挂住。
```

Sources: python/sglang/srt/mem_cache/evict_policy.py, python/sglang/srt/mem_cache/unified_radix_cache.py (write_through_threshold, prefetch_timeout_base), python/sglang/srt/mem_cache/hybrid_cache/hybrid_pool_assembler.py (prefetch_threshold), python/sglang/srt/arg_groups/fields/memory.py at v1.0.0, docs/docs/advanced_features/hicache_design.mdx and radix_eviction_policy.mdx at v1.0.0, the v0.5.21 release notes, Liu, Yu, and Yang, When Fancy Eviction Fails: Rethinking Cache Replacement For LLM Prefix Reuse, arXiv 2609.28870 (2026-09), the SGLang HiCache post of 2025-09-10, the RBG and Mooncake post on the Alibaba Cloud blog of 2026-03-10, issues #35129, #30760, and #42465, arXiv 2510.15152. capture/gpu/out-l4/server-working-set-hicache.log, capture/gpu/out-l4/server-working-set-default.log, capture/gpu/summary/l4.json. capture/gpu/summary/gb10.json. capture/gpu/out-gb10/server-working-set-default.log. capture/gpu/out-l4/eviction-multiturn.txt, capture/gpu/out-l4/small-pool-crash.txt; GB10 and Mac capture files recorded on SGLang 0.5.22 and L4 capture files recorded on SGLang 1.0.0, except the L4 files that the text marks as 0.5.22; where the text names 0.5.22 behaviour, the same files at v0.5.22; the SGLang v1.0.0 release notes.
