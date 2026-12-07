# Y-reruns-rollback-scale

三次依赖中断的第二次运行、一次从 v1.0.0-rc.3 升级到 v1.0.0 并回滚的第二次测试、一次包含直接升级和重新安装的 v0.6.0 安装，以及在 v0.6.0 上运行的 Agent Executor v0.3.1 发布版。每个文件的说明见 capture README。

以下内容无效，摘要未使用它们：

- `10-outages/30-k8s-run1/10-probe.tsv` 中的 `suspended` 流：每次失败都是 `no worker has room for the actor`，因为前面运行留下的运行中 actor 填满了池。
- `10-outages/*/19-summary.txt`：统计口径覆盖整次运行窗口，从中断前 30 s 到中断后 120 s。
- `10-outages/*/18-states-after-cleanup.txt`：清理步骤没有挂起运行中的 actor，因此该文件与 `17-states-after.txt` 重复。
- `20-upgrade/40-rollback/00-manual-revert-a-cyc.txt` 称 `a-cyc` 从第 2 步起就已崩溃。循环流显示它是在第 3 步崩溃的。
- `30-scale/`：突发测试没有产出数据。池在 1,748 s 内达到 520 个 worker 中的 443 个，随后该集群的 Kubernetes API server 停止响应。
