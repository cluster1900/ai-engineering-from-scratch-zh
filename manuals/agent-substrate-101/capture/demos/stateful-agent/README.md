# 有状态 agent actor

一个写成单个 Python 文件的 agent 形态 actor。它把对话同时保存在进程内存和持久化目录里的 SQLite 中，并通过一条注入 API key 的出站规则调用模型。

模型是在集群中运行的模拟服务（`mock_llm.py`）。它根据收到的消息作答，并报告网关是否发送了真实密钥。

## 文件

- `agent.py`：提供 `POST /chat`、`POST /note`、`GET /history`。
- `mock_llm.py`：OpenAI chat 格式的模拟模型。
- `cluster.yaml`：两个命名空间、Secret、模拟模型，以及一个单 worker 的池。
- `template.yaml`：同一份模板，创建两次，分别使用 memory 保真度和 volumes 保真度。
- `egress-policy.yaml`：一条针对模型主机的 `http` 规则，带有请求头替换。
- `provider-policy.yaml`：允许 atespace `demo-agent` 读取 `demo-agent-secrets` 中的 Secret。
- `run.sh`：`setup` 负责部署，`record` 为每种保真度运行一次会话。

## 运行

```bash
export REGISTRY=localhost:5001
./run.sh setup
OUT=./out ./run.sh record
```

`setup` 会替换内置凭证提供程序的命名空间策略。如果该策略已经授权给其他 atespace，它会停止执行，避免移除既有授权。此时请手动添加 `provider-policy.yaml` 中的条目。

## 关注哪些内容

- `out/session-memory.tsv` 和 `out/session-volumes.tsv`：每一轮对话、耗时，以及 agent 保留的状态。
- `note` 和 `scratch_file`：仅存在于内存和 `/tmp` 中的状态。
- `process_age_s`：在 memory 保真度下持续增长，在 volumes 保真度下会重新归零计时。
- `rehydrated_from_db`：agent 进程启动时从 SQLite 重新加载的轮次数。

我们的录制运行位于 `capture/lab/N-demos/stateful-agent/`。该 agent 现在每次只处理一轮对话。录制原本就是逐轮发送的，所以行为一致。agent 现在会在 SQLite 存盘后再将该轮加入内存，且 `setup` 会在第一个失败步骤处停止。

## 依赖

`kubectl`、`kubectl-ate`、`docker`、`curl`，以及带有内置 `k8s.io` 凭证提供程序的 Agent Substrate v1.0.0。
