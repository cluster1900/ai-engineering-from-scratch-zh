# 工具沙箱

一个运行不可信 shell 命令的 actor。除一个软件包镜像站外所有出站流量均被拒绝，actor 配有 CPU 和内存上限，每次任务完成后通过回退（revert）恢复到干净快照。

## 文件

- `sandbox.py`：接收带有 `{"cmd": "..."}` 的 `POST /`，在 `/work` 中执行命令并返回退出码与输出。
- `client.py`：发送一条命令并打印状态码、耗时和响应内容。
- `cluster.yaml`：命名空间、集群内软件包镜像站，以及一个单 worker 的池。
- `template.yaml`：为每个沙箱配置 500 毫核（millicore）和 256 MiB 内存。
- `egress-policy.yaml`：一条针对镜像站的 `http` 规则。其他所有主机均被拒绝。
- `run.sh`：`setup` 负责部署，`record` 执行六个任务并在每次任务后回退。

## 运行

```bash
export REGISTRY=localhost:5001
./run.sh setup
OUT=./out ./run.sh record
cat out/tasks.tsv
```

## 六个任务

1. 从允许访问的镜像站下载文件。
2. 按主机名向外部主机发送数据。
3. 按 IP 地址向外部主机发送数据。
4. 通过 Service 名称访问 Kubernetes API。
5. 在 500 毫核上限下执行 2 秒 CPU 计算。
6. 分配超过 256 MiB 上限的内存。

每次任务结束后，`run.sh` 会回退该 actor 并验证 `/work` 重新变为空目录。我们的录制运行位于 `capture/lab/N-demos/tool-sandbox/`。之后有两处改动。`setup` 现在会在第一个失败步骤处停止。沙箱在命令运行期间现在只保留最后 2,000 个字符的输出，此前会把全部输出留在内存中。录制中的任务输出都更短，所以结果保持一致。

## 限制

这个演示没有为 actor 启用认证。任何能访问它的调用方都可以执行命令。出站策略和资源上限约束的是命令能做什么，而不是谁能发送命令。

## 依赖

`python3`、`kubectl`、`kubectl-ate`、`docker`、`jq` 以及 Agent Substrate v1.0.0。
