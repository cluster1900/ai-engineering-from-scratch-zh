# kubectl ate 命令

> v1.0.0 版本的 `kubectl ate` 插件提供针对七种资源的 11 个动词，大多数命令只对应一次 Substrate API 调用。

该插件对应的二进制文件是 `kubectl-ate`。除非你传入 `--endpoint`，否则它会通过你的 kubeconfig 找到 `ate-api-server`，并在每次执行命令时打开一条端口转发。[第 2.2 节](#s-kubectl-ate)展示了如何安装和使用它。在我们的实验中，我们使用 `go install ./cmd/kubectl-ate` 从代码签出目录直接构建。

有三类命令并非恰好发起一次 API 调用。`logs actor` 还会通过 Kubernetes API 读取 worker pod 的日志。`proxy actor` 的流量经由 `atenet-router`，而不经过 `ate-api-server`。`admin` 命令直接写入 Kubernetes Secret，不调用任何 Substrate API。

## 全局标志 {#s-ref-kubectl-ate-global-flags}

```listing
title: 一条命令的帮助文本，包含全部全局标志
source: capture/lab/A-quickstart/60-state.log
lang: text
note: 我们首次运行中一条错误命令 kubectl ate get worker -A 的输出。CLI 先打印了错误，然后输出了这段帮助。
---
Error: unknown flag "-A"

Usage:
  kubectl-ate get worker [worker-name ...] [flags]

Aliases:
  worker, workers

Flags:
  -a, --atespace string        filter worker pods hosting actors in a specific atespace
  -h, --help                   help for worker
  -n, --namespace string       scope output to a specific Kubernetes namespace
      --sandbox-class string   filter by sandbox class (e.g. gvisor, microvm)
  -l, --selector string        filter by worker pool labels

Global Flags:
      --context string      kubeconfig context to use
      --endpoint string     manual override for the gRPC target (e.g., localhost:8080); if omitted, automatically port-forwards
      --kubeconfig string   path to the kubeconfig file
  -o, --output string       output format: table, json, or yaml (default "table")
      --preview             allow the use of preview features enabled on the server
      --token-file string   path to a bearer token for ate-api authentication, or - for stdin (defaults to a Kubernetes ServiceAccount token)
      --trace               enable tracing for the request
  -v, --verbose count       output verbosity; may be repeated (e.g. -v, -vv, -vvvvv)
```

| 标志 | 使用场景 |
|---|---|
| `--context` | 机器上配置了不止一个集群时。错误的 context 会把命令发往没有安装 Substrate 的集群。 |
| `--endpoint` | 你保持一条常驻端口转发并连续运行多条命令时。 |
| `--token-file` | 你需要以自己的身份执行操作时。省略该标志时，CLI 会使用共享 ServiceAccount 并打印警告，详见[第 5.1 节](#s-client-authentication)。 |
| `-o yaml` | 你需要查看对象的 `uid`、`version` 或快照列表时。 |
| `--preview` | 服务器开启了某个预览特性且你要使用它时。 |
| `--version` | 你需要查看插件版本时。它只属于根命令，因此上面子命令的帮助文本并未列出。它没有 `-v` 短形式，因为 `-v` 代表 `--verbose`。 |

## Actor {#s-ref-kubectl-ate-actors}

| 命令 | 标志 | 作用 |
|---|---|---|
| `get actor [name ...]` | `-a`, `-A` | 列出单个或全部 atespace 中的 actor，或打印指定名称的 actor。 |
| `create actor <name>` | `--template`, `-a`, `--tag` | 从模板或标签创建一个已挂起的 actor。`--template` 接受 `atespace/name` 或纯名称。 |
| `update actor <name>` | `-a`, `--template`, `--worker-selector` | 将 actor 指向另一个模板，或修改其 worker 选择器。 |
| `suspend actor <name>` | `-a`, `--mode` | 挂起 actor。`--mode` 默认为 `async`，也可设为 `sync`。 |
| `resume actor <name>` | `-a` | 在不发业务请求的情况下恢复 actor。 |
| `revert actor <name>` | `-a` | 将 actor 回退到其持久快照。 |
| `delete actor <name>` | `-a` | 删除任意状态的 actor。 |
| `logs actor <name>` | `-a`, `-f`, `-c`, `--source` | 打印日志。`--source` 可选 `all`、`containers` 或 `lifecycle`。`-c _sandbox` 打印沙箱运行时日志。 |
| `proxy actor <name> [[local:]remote ...]` | `-a`, `--address` | 打开本地端口，经由路由器把流量转发到该 actor。默认监听 `127.0.0.1`。 |

## 模板、标签与 atespace {#s-ref-kubectl-ate-templates-tags-and-atespaces}

| 命令 | 标志 | 作用 |
|---|---|---|
| `get actor-template [name ...]` | `-a`, `-A` | 列出或打印模板。 |
| `create actor-template -f <manifest>` | `-f` | 从 JSON 或 YAML 文件创建一个模板，使用 `-` 时从标准输入读取。 |
| `delete actor-template <name>` | `-a` | 删除模板及其黄金快照。 |
| `get tag [name ...]` | `-a`, `-A` | 列出或打印标签。 |
| `create tag <name>` | `-a`, `--actor`, `--scope` | 为已挂起 actor 的快照创建标签。`--scope` 可选 `atespace` 或 `published`。 |
| `update tag <name>` | `-a`, `--scope` | 修改标签作用域。 |
| `delete tag <name>` | `-a` | 删除标签及其快照。 |
| `get atespace [name ...]` | 无 | 列出或打印 atespace。 |
| `create atespace <name>` | 无 | 创建 atespace。 |
| `delete atespace <name>` | 无 | 删除空的 atespace。 |

CLI 没有用于更新模板的命令。要修改模板，需新建一个不同名称的模板，然后用 `update actor --template` 让 actor 指向它。

## 出站策略与访问策略 {#s-ref-kubectl-ate-egress-policies-and-access-policies}

| 命令 | 标志 | 作用 |
|---|---|---|
| `get egress-policy <actor>` | `-a` | 打印单个 actor 的出站策略。 |
| `create egress-policy <actor> -f <manifest>` | `-a`, `-f` | 创建出站策略。 |
| `update egress-policy <actor> -f <manifest>` | `-a`, `-f` | 替换出站策略。清单必须携带 `metadata.uid` 和 `metadata.version`。 |
| `delete egress-policy <actor>` | `-a`, `--uid`, `--version` | 删除出站策略，支持可选的前置条件。 |
| `get access-policy` | `-a` 或 `--global` | 打印某个 atespace 的访问策略，或打印全局访问策略。 |
| `create access-policy -f <manifest>` | `-a` 或 `--global`, `-f` | 创建访问策略。 |
| `update access-policy -f <manifest>` | `-a` 或 `--global`, `-f` | 替换访问策略。 |
| `delete access-policy` | `-a`, `--uid`, `--version` | 删除某个 atespace 的访问策略。全局策略没有删除命令。 |

## Worker {#s-ref-kubectl-ate-workers}

| 命令 | 标志 | 作用 |
|---|---|---|
| `get worker [name ...]` | `-n`, `-a`, `-l`, `--sandbox-class` | 列出 worker 及其状态、actor 数、CPU、内存和总容量。 |
| `top worker` | `-n`, `-a`, `-l`, `--sandbox-class` | 打印各 worker 的 CPU 和内存用量。 |

Worker 不属于任何 atespace。`get workers` 默认列出所有 Kubernetes 命名空间中的 worker，执行 `get workers -A` 会报错 `unknown flag "-A"`。`-n` 和 `-l` 用来收窄列表范围，`-a` 则只保留托管了该 atespace 下 actor 的 worker。

## 管理命令 {#s-ref-kubectl-ate-admin-commands}

这些命令直接读写 Kubernetes Secret，均接受 `--name` 和 `--secret-namespace`。

| 命令 | 标志 | 作用 |
|---|---|---|
| `admin make-ca-pool` | `--ca-id`, `--key-type`, `--validity` | 创建包含一个 CA 的池。密钥类型默认为 `ECDSAP256`，有效期为 365 天。 |
| `admin make-jwt-pool` | `--alg`, `--key-id` | 创建用于签发 actor JWT 的密钥池。算法默认为 `ES256`，也支持 `RS256`。 |
| `admin list-jwt-keys` | 无 | 列出密钥池中的密钥。 |
| `admin add-jwt-key` | `--alg`, `--key-id` | 添加一个仅用于验证、暂不用于签名的密钥。 |
| `admin activate-jwt-key` | `--key-id` | 将指定密钥设为当前签名密钥。 |
| `admin remove-jwt-key` | `--key-id` | 移除指定密钥。 |

[第 5.3 节](#s-actor-jwts)解释了这些令牌，[第 8.5 节](#s-limits-at-v1-0-0)指出密钥轮换目前需要手动完成。

## 旧文档提到但 v1.0.0 已不存在的命令 {#s-ref-kubectl-ate-commands-that-older-text-names-and-v1-0-0-does-not-have}

`kubectl ate pause actor` 以及 `--template-ref` 标志在 v1.0.0 中已不存在。[第 8.4 节](#s-upgrade-and-stale-advice)列出了它们的替代方式。

Sources: cmd/kubectl-ate/internal/cmd/root.go, verbs.go, actor.go, revert_actor.go, proxy.go, actortemplate.go, tag.go, atespace.go, egress_policy.go, access_policy.go, worker.go and admin.go, and docs/reference/kubectl-ate.md at v1.0.0; capture/lab/A-quickstart/60-state.log (the captured help text), capture/lab/B-lifecycle/20-trace-ops.tsv (suspend, resume, revert as run).
