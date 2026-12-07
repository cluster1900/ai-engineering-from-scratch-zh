# 按 atespace 划分的访问策略

> 一条访问策略会在单个 atespace 上授予三种角色之一，而 atespace 是 Substrate 能够保护的最小单位。

两个团队共用一个集群。团队 A 不能挂起、读取或复制团队 B 的 actor。你想找办法针对单个 actor 或单个模板授权，但 API 并不提供这个粒度。访问控制的基本单位是 atespace，这一事实决定了你如何划分工作边界。

读完本节后，你能编写一条访问策略、说清每种角色允许哪些操作，并指出访问策略无法隔离哪些对象。

我们的大多数测试使用的都是默认所有者。本节则专门针对一个 ServiceAccount（`alice`）和 atespace `lab-v` 做了实测。我们先不给它任何角色，再依次授予 viewer 与 editor 角色，并记录 API 放行了哪些操作。下文中的拒绝报错文本和策略清单都来自这次实测。未实际运行的规则均标明了源自代码或文档。

## 调用是如何被校验的 {#s-access-policies-how-a-call-is-checked}

`ate-api-server` 分两步校验每一次调用 {{docs}}。认证步骤先将凭据解析为主体，具体机制见 [客户端认证](#s-client-authentication)。随后的鉴权步骤只在以下三种情况之一成立时放行调用：

- 该主体是引导所有者
- 某条访问策略授予了该主体允许本次调用的角色
- 调用方是持有本次调用所需系统角色的 Substrate 组件

其余所有情况一律返回 `PermissionDenied`。鉴权功能无法关闭。鉴权模型在 `ate-api-server` 内部的嵌入式 OpenFGA 引擎上运行，其数据存储在与 actor 相同的 Postgres 数据库中。

**访问策略（Access policy）：** 针对单个作用域的角色绑定列表。每个作用域最多只有一条策略，名称固定为 `default`。

```figure
id: fig-5-2
kind: tree
title: 两种访问策略作用域及其各自的角色
claim: 全局作用域上的角色在每个 atespace 都生效，而单个 atespace 上的角色只在该 atespace 内生效.
caption: 从上往下读。蓝色方框表示策略可覆盖的作用域。虚线方框内是来自 pod 证书的系统角色。图中的 atespace 名称仅为示例。 From docs/guides/authorization.md and cmd/ateapi/internal/authz/model.fga at v1.0.0.
```

## 两种作用域，五种角色 {#s-access-policies-two-scopes-five-roles}

访问策略要么作用于全局作用域，要么作用于单个 atespace。全局作用域有两种角色，单个 atespace 有三种角色。角色之间存在继承关系：owner 同时具备 editor 权限，editor 同时具备 viewer 权限。

| 角色 | 允许执行的操作 | 不允许执行的操作 |
|---|---|---|
| 全局 owner | 下方各行的全部操作，创建 atespace，管理 worker | 铸造 actor JWT |
| 全局 viewer | 读取所有 atespace，列出 worker | 修改任何对象 |
| atespace owner | editor 的全部操作，修改该 atespace 的访问策略，删除该 atespace | 访问其他 atespace |
| atespace editor | 创建、恢复、挂起、回退和删除 actor，写入模板、出口策略与标签 | 修改访问策略 |
| atespace viewer | 读取 actor、模板、标签、出口策略与访问策略 | 修改任何对象 |

worker 不属于任何 atespace。只有全局角色才能列出 worker，因此仅持有 atespace 角色的团队无法运行 `kubectl ate get workers`。

## 引导所有者 {#s-access-policies-bootstrap-owners}

**引导所有者（Bootstrap owner）：** 通过服务器启动参数 `--authz-bootstrap-owners` 指定的主体，无论访问策略如何配置，始终拥有全局 owner 角色。

服务器在启动时读取该列表，且不允许列表为空 {{docs}}。使用 `ate-setup` 安装时，默认值为共享的 ServiceAccount `ate-client`，安装器也会对此打印警告。Substrate 的 kagent 发行版还会把自己的控制器加进这个列表。我们从 kagent 集群的 `ate-api-server` Deployment 中读到了以下启动参数 {{run}}：

```listing
title: kagent 安装环境中的引导所有者
source: capture/lab/K-kagent/inventory/deploy-ate-api-server.yaml
lang: yaml
note: 取自 ate-api-server 容器的一条启动参数。
---
        - --authz-bootstrap-owners=spiffe://cluster.local/ns/kagent/sa/kagent-controller,system:serviceaccount:ate-system:ate-client
```

那套安装环境有两个主体拥有全局控制权。第一个是 kagent 控制器的 pod 证书，第二个依然是 `ate-client`，因此 [客户端认证](#s-client-authentication) 中的警告同样适用于 kagent 安装环境。

在共享集群中，请将该列表设为少数运维人员的主体并尽量保持精简。日常管理员则应通过全局访问策略授予全局 owner 角色。访问策略里的角色随时可以通过 API 移除，而引导所有者只能通过重启服务器来移除。

## 编写访问策略 {#s-access-policies-write-a-policy}

访问策略是一份简短的清单文件。下面这份文件为 ServiceAccount `alice` 授予了 `lab-v` 的 viewer 角色。

```listing
title: 我们创建的访问策略文件
source: capture/lab/V-validation/08-access-control/policy-viewer.yaml
lang: yaml
note: 完整文件内容。
---
metadata:
  name: default
bindings:
- role: viewer
  members:
  - user:system:serviceaccount:ate-users:alice
```

成员项的格式是在主体前加上 `user:` 前缀。创建、读取和更新策略的三条命令与其他 `kubectl ate` 对象遵循相同的模式：

```bash
kubectl ate create access-policy -a lab-v -f policy-viewer.yaml
kubectl ate get access-policy -a lab-v -o yaml > current.yaml
kubectl ate update access-policy -a lab-v -f current.yaml
```

第四条命令会清空该作用域下的全部角色绑定，只在你确实想全部清除时才运行它：

```bash
kubectl ate delete access-policy -a lab-v
```

在授予 editor 角色时，我们只改了 `get -o yaml` 输出中的一个单词，然后把文件交给 `update`。下面是更新后服务端保存的策略。

```listing
title: 更新为 editor 后的已存储策略
source: capture/lab/V-validation/08-access-control/15-policy-lab-v-editor.yaml
lang: yaml
note: 完整文件内容。服务端自动补充了 uid、时间戳与 version。
---
bindings:
- members:
  - user:system:serviceaccount:ate-users:alice
  role: editor
metadata:
  createTime: "2026-11-12T12:51:47.968679335Z"
  name: default
  uid: a06fc82d-e269-4ce3-8471-00c1b537adff
  updateTime: "2026-11-12T12:51:51.605795572Z"
  version: "2"
```

操作全局策略时，用 `--global` 替换 `-a`。记住以下四条规则能帮你少踩坑 {{code}}：

- 全局策略只接受 `owner` 和 `viewer`。atespace 策略还额外接受 `editor`。
- `update` 会整体替换策略。提交的文件必须保留 `get -o yaml` 输出中的 `metadata.uid` 和 `metadata.version`，如果在你执行 `get` 之后策略发生过变化，更新就会失败。
- 全局策略无法删除，只能将其更新为不包含任何绑定。
- 策略修改会在下一次调用生效。

出口策略遵循同样的 `update` 规则。我们第一次执行 `update egress-policy` 就因为清单缺少这两个字段而被拒绝 {{run}}。

## 每种角色被拒绝了哪些操作 {#s-access-policies-what-each-role-was-refused}

我们对同一个 ServiceAccount 依次测试了四个阶段。每次拒绝都会返回 gRPC 错误码 `PermissionDenied` 以及固定句式，其中会写明缺失的权限和对应作用域。

```listing
title: viewer 尝试创建 actor
source: capture/lab/V-validation/08-access-control/10-access.tsv
lang: text
note: 跟踪记录中的一行，行首的时间戳与步骤名已省略。
---
…Error: failed to create actor: rpc error: code = PermissionDenied desc = permission denied: principal "user:system%3Aserviceaccount%3Aate-users%3Aalice" lacks "can_create_actor" on "atespace:lab-v" 
```

| `alice` 在 `lab-v` 的角色 | 调用操作 | 结果 |
|---|---|---|
| 无角色 | 列出 `lab-v` 中的 actor | 拒绝：缺少 `"atespace:lab-v"` 上的 `"can_list_actors"` |
| 无角色 | 列出所有 atespace | 拒绝：缺少 `"global:root"` 上的 `"can_list_atespaces"` |
| viewer | 列出 `lab-v` 中的 actor 和模板 | 允许 |
| viewer | 在 `lab-v` 中创建 actor | 拒绝：缺少 `"atespace:lab-v"` 上的 `"can_create_actor"` |
| viewer | 列出 atespace `lab-c` 中的 actor | 拒绝：缺少 `"atespace:lab-c"` 上的 `"can_list_actors"` |
| viewer | 列出 worker | 拒绝：缺少 `"global:root"` 上的 `"can_list_workers"` |
| editor | 在 `lab-v` 中创建、挂起和删除 actor | 允许 |
| editor | 在 `lab-c` 中创建 actor | 拒绝：缺少 `"atespace:lab-c"` 上的 `"can_create_actor"` |
| editor | 在 `lab-c` 上创建访问策略 | 拒绝：缺少 `"atespace:lab-c"` 上的 `"can_create_access_policy"` |
| 无角色（owner 删除策略后） | 列出 `lab-v` 中的 actor | 拒绝：缺少 `"atespace:lab-v"` 上的 `"can_list_actors"` |

**我们测得**在 x86 服务器虚拟机（24 vCPU、47 GB 内存、嵌套 KVM）上，角色变更的生效延迟如下，每次变更各测一次。创建策略 2 秒后的首次调用即被放行，更新策略 2 秒后的首次调用同样放行。删除策略 0.2 秒后的调用即被拒绝。也就是说，策略生效时间在 2 秒以内，删除生效时间在 0.2 秒以内。

拒绝信息中的两个细节值得注意。错误信息里主体名称中的冒号会被编码为 `%3A`，粘贴进策略文件前请先解码。另外，如果拒绝信息里的作用域显示 `global:root`，说明任何 atespace 角色都无法放行这次调用。

刚安装完成时，全局作用域根本没有任何策略：`kubectl ate get access-policy --global` 返回 `global has no access policy`。共享的 `ate-client` 身份之所以仍然拥有全部权限，是因为它是引导所有者。

## 访问策略无法隔离什么 {#s-access-policies-what-a-policy-cannot-separate}

atespace 是唯一的权限边界。由此衍生出五项限制，你在设计系统时必须逐一规避 {{docs}}：

- **无法针对单个 actor 或单个模板授权。** 只要是某个 atespace 的 editor，就能修改其中的每一个 actor。
- **不支持用户组。** 每个成员项对应一个主体，十人团队就需要写入十条成员项。
- **editor 可以复制任意 actor。** 标签（tag）保存了 actor 内存与磁盘的完整副本，包括其中的所有密钥。任何 editor 都可以打标签并据此启动一个新的 actor。
- **权限跟随名称。** 如果你删除一个 atespace 后又用同名重新创建，针对旧 atespace 的滞后请求可能会作用到新的 atespace 上。切勿复用曾经用过的 atespace 名称。命名规则详见 [atespace 与命名](#s-atespaces)。
- **路由器不读取访问策略。** 只要客户端位于路由器的允许列表中，就能触达任意 atespace 里的 actor。

我们的 kagent 测试提供了一个非常现实的案例 {{run}}。kagent 把所有智能体的每个会话都放进了同一个名为 `kagent` 的 atespace 中。在那套部署里，Substrate 的访问策略无法隔离不同的 kagent 用户，这项隔离工作必须由 kagent 自己承担。

## 系统角色 {#s-access-policies-system-roles}

Substrate 自身组件持有的角色无法通过任何访问策略授予。每个系统角色都由 `ate-api-server` 的启动参数直接绑定到对应组件的 pod 证书上 {{docs}}。

| 角色 | 持有方 | 允许执行的操作 |
|---|---|---|
| `ingress_router` | `atenet-router` | 恢复任意 actor，列出所有 atespace 中的 actor |
| `egress_gateway` | `atenet-egress`，以及通过可重复参数 `--egress-gateway-spiffe-id` 指定的其他身份 | 读取 actor 与出口策略，铸造 actor JWT |
| `atelet` | 每个节点上的 `atelet` | 读取任意 actor 的出口策略 |
| `controller` | `ate-controller` | 创建、获取、列出、更新、删除和排空 worker |
| `api_server_sidecar` | `ate-api-server` 所在 pod（由其 sidecar 共享） | 读取 actor，便于对象存储插件将存储凭据范围限制到单个 actor {{code}} |

有两行尤其值得再看一眼。路由器可以恢复集群里的每一个 actor，这正是 [客户端认证](#s-client-authentication) 中路由器允许列表如此关键的原因。此外，只有出口网关才能铸造 actor JWT，哪怕是全局 owner 也不行，因为持有该令牌就能冒充对应 actor 发起调用。下一节 [Actor JWT](#s-actor-jwts) 将追踪这类令牌的流向。

## 我们的立场 {#s-access-policies-our-position}

对于彼此之间不能互读 actor 的每组人员，各自划分一个独立的 atespace，并清楚这就是 Substrate 能提供的唯一隔离边界。在第二位用户接入集群之前，先替换掉默认的引导所有者。不要指望 Substrate 替你隔离产品里的终端用户：你必须在 API 和路由器前方放置自己的服务，由该服务来完成终端用户隔离。

```takeaways
- 按 atespace 划分团队，因为不存在更细粒度的授权单位。
- 在共享集群之前，先将默认引导所有者 `ate-client` 替换掉。
- 每次执行 `update` 前先运行 `get -o yaml`，并保留 `metadata.uid` 和 `metadata.version`。
- 只向被允许复制该 atespace 内全部 actor 的人员授予 editor 角色。
- 切勿使用曾经用过的名称重新创建 atespace。
```

Sources: capture/lab/V-validation/08-access-control/10-access.tsv, capture/lab/V-validation/08-access-control/policy-viewer.yaml, capture/lab/V-validation/08-access-control/14-policy-lab-v-viewer.yaml, capture/lab/V-validation/08-access-control/15-policy-lab-v-editor.yaml, capture/lab/V-validation/_scripts/v4-items-5-12.sh, capture/lab/K-kagent/inventory/deploy-ate-api-server.yaml, capture/lab/K-kagent/session1/actors-after-create.json, capture/lab/A-quickstart/22-deploy-ate-system-retry.log, capture/lab/F-egress/envoy/19-first-run-update-refused.txt; docs/guides/authorization.md, docs/guides/authentication.md at v1.0.0; cmd/kubectl-ate/internal/cmd/access_policy.go, cmd/ateapi/internal/authz/registry.go, cmd/ateapi/internal/authz/model.fga, api/ateapi/v1/ateapi.proto (AccessPolicy) at v1.0.0.
