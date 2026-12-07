# 空闲挂起器

Agent Substrate v1.0.0 不会挂起没有流量的 actor。这个程序会。它是单个无外部依赖的 Python 文件。

## 工作方式

- 它为你指定的每个 actor 启动一个 `kubectl ate proxy actor`。
- 它监听一个本地端口，并将 `/<actor>/<path>` 转发到对应的 actor。
- 它记录每个 actor 最近一次请求结束的时间。
- 它每秒检查一次，将没有正在处理的请求且持续 `--idle` 秒未收到请求的运行中 actor 挂起。
- 在挂起期间到达的请求会等待挂起结束。
- 发往已挂起 actor 的下一个请求会到达 router，由 router 恢复该 actor。

## 运行

```bash
python3 suspender.py --atespace demo-idle --idle 30 --listen 8080 busy bursty rare
curl http://127.0.0.1:8080/busy/
```

加上 `--dry-run` 可以只记录每次判定而不实际挂起。

它会为每个事件打印一行制表符分隔的记录：`watch`、`request`（附带 `resumed` 或 `warm`）和 `suspend`。

## 我们的录制运行

`run.sh setup` 创建一个可容纳两个 actor 的池，并创建三个 actor。`run.sh record` 先开启挂起器发送十分钟流量，再关闭挂起器发送两分钟流量。录制文件位于 `capture/lab/N-demos/idle-suspender/`。

录制完成后有两处改动。现在请求会等待进行中的挂起完成，而录制过程中没有请求撞上挂起。关闭挂起器的运行现在会在两分钟后结束，而录制中的 dry-run 日志持续了约 400 秒。`setup` 现在会在第一个失败步骤处停止，且中断的响应会向调用方返回 502。

## 限制

- 它只能看到经过自己的流量。走其他路径到达 router 的请求不会重置计时器。
- 它是状态保存在内存中的单进程程序。只运行一个实例。
- 它衡量的是请求，而不是计算工作。没有打开请求但仍在计算的 actor 会被视为空闲。
- 它使用 CLI 及其共享身份。生产版本应当使用独立身份调用 API。
- `kubectl ate proxy` 依赖 Kubernetes API server。

## 依赖

`python3`、`kubectl`、`kubectl-ate`。重新录制还需要 `docker`、`jq`、`curl`，以及来自 `../failure-drill` 的镜像。
