# 故障演练

一个把测试集群依次推进六种故障的脚本，并针对每种故障打印客户端看到的症状、actor 状态、修复命令以及恢复耗时。

请在你可以破坏的 kind 集群上运行它。它会删除一个 worker pod、从节点磁盘移除一份快照，并停止 Postgres 约 30 秒。

## 文件

- `drill_actor.py`：基于 HTTP 的计数器，提供 `/exit` 和 `/oom` 接口用来触发故障。
- `Dockerfile`、`pool.yaml`、`template.yaml`：镜像、包含两个各 1 CPU worker 的池，以及模板。
- `drill.sh`：`setup` 负责构建并部署，`run` 执行演练。

## 运行

```bash
export REGISTRY=localhost:5001
export KIND_NODE=kind-control-plane
./drill.sh setup
./drill.sh run | tee my-drill.log
```

将 `my-drill.log` 与我们在 `capture/lab/N-demos/failure-drill/drill-run.log` 中的录制结果对比。

录制完成后有三处改动。`setup` 现在会在第一个失败步骤处停止。等待超时时现在会打印 `no CRASHED state in` 或 `did not answer in`，而此前会把已过时间打印成成功。在用例 6 期间中断脚本时，现在会把 Postgres 扩回一个副本。没有失败的运行会打印与录制相同的日志行。

## 六个用例

1. 在运行中的 actor 底下删除 worker pod。
2. 在上传之前移除节点本地快照。
3. actor 进程在沙箱内部退出。
4. actor 使用的内存超过上限。
5. 运行中的 actor 数量超过池的容量。
6. Postgres 停止 30 秒。

## 依赖

`kubectl`、`kubectl-ate`、`docker`、`jq`、`curl`，以及按快速开始安装的 Agent Substrate v1.0.0。
