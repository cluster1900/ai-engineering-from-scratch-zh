# Z-bursts

单节点上同时发起 150、200 和 300 次恢复的突发测试，包含扩容至 300 个 worker 的池、每个 worker 内部的恢复耗时、突发期间各组件的 CPU 占用，以及 1 到 4 个副本的 `ate-api-server` 和 `atenet-router`。每个文件的说明见 capture README。

以下内容无效，摘要未使用它们：

- `00-setup/20-growth-first-pass-invalid.tsv`：第一轮计数时使用的过滤条件统计的是托管中的 actor 数量，因此读数为 0。扩容测试已在 `20-growth.tsv` 中重跑。
- `10-run/20-concurrency.tsv` 中 `c150-p1-h2-r1`、`c200-p1-h2-r2` 和 `c150-p4-h2-p4` 的 `wall` 和 `rate` 字段：每次突发都有一两个请求没有响应，因此其墙钟时间为 curl 的 90 s 上限。摘要只使用有响应的请求，统计到最慢的那一次响应为止。
- `10-run/bursts/c150-p1-h2-router4-r*.tsv` 中的两行 `404`：它们发往 `t-023`，而我们在该测试前误以为它停留在 `ACTOR_STATE_RESUMING` 就将其删除了。actor 列表显示它在 4 分钟前为 `ACTOR_STATE_RUNNING`，删除前的记录中为 `ACTOR_STATE_SUSPENDED`。
- `10-run/cpu/` 中按名称汇总的 `kworker*` 线程：内核线程可能在两次采样之间改名。短生命周期进程（例如 Postgres 后端进程）可能在某一秒出现负值。
- `10-run/cpu/` 中的 `NODE_IOWAIT` 仅存在于 06:50:14 UTC 之后的突发记录中。
