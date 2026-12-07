# 快照保真度与快照的存放位置

> 快照只保留其保真度指定的状态层，体积与实际存有数据的内存量相当，而且在挂起后的前五分钟里只存在于单个节点上。

你的智能体往 `/tmp` 写了一个文件、启动了一个后台进程，然后结束了当前轮次。到了下一轮，文件没了，进程也没了。系统并没有出错。原因只是模板请求的保真度仅保存文件，而 `/tmp` 不在保留范围内。节点上还有第二个意料之外的细节：你一分钟前拍下的快照，此时还没有传进对象存储。

读完本节后，你能为模板选择合适的保真度，并估算已挂起 actor 所需的磁盘空间。你还能说出挂起后每一分钟里快照分别存放在哪里。

## 三种保真度 {#s-snapshot-fidelity-and-where-a-snapshot-lives-three-fidelities}

**快照保真度：** 快照所涵盖的状态层集合。模板在 `snapshotConfig.preferredFidelity` 中声明期望的最高级别，每个级别都会自动包含其下方的所有层级 {{code}}。

| 保真度 | 快照保留的内容 | 恢复时的行为 |
|---|---|---|
| `SNAPSHOT_FIDELITY_VOLUMES` | `durableDir` 卷 | 从镜像重新启动容器，并挂载回这些卷 |
| `SNAPSHOT_FIDELITY_ROOTFS` | 上述卷，加上启动后写入根文件系统的变更 | 从镜像重新启动容器，并带回这些写入 |
| `SNAPSHOT_FIDELITY_MEMORY` | 上述卷、根文件系统写入以及进程内存 | 直接继续运行原有进程 |

kagent 使用的是第一级。它的模板在 `/data` 挂载了一个 `durableDir` 卷，并将保真度设为 `SNAPSHOT_FIDELITY_VOLUMES`。在一次会话的第一轮中，我们让智能体往三个位置写文件并启动一个后台进程。

```listing
title: 第 1 轮写入的内容
source: capture/lab/K-kagent/session1/turn1.txt
lang: text
note: 文件的第一行。命令末尾仅用于打印数值的部分已删节。
---
RUN: mkdir -p /data/workspace && echo hello-from-turn1 > /data/workspace/note.txt; echo scratch-turn1 > /tmp/scratch.txt; echo rootfs-turn1 > /root-marker.txt 2>/dev/null; (nohup sleep 100000 >/dev/null 2>&1 &) ;…
```

该轮结束后，kagent 挂起了这个 actor。第二轮再去读取同样的位置。

```listing
title: 第 2 轮读到的结果
source: capture/lab/K-kagent/session1/turn2.out
lang: text
note: 文件的前四行。
---
note=hello-from-turn1
scratch=cat: can't open '/tmp/scratch.txt': No such file or directory
bg=
uptime=0.74
```

`/data` 下的笔记还在。`/tmp` 中的文件没了，`sleep` 进程也没了，沙箱的运行时间只有 0.74 秒。第 1 轮往 `/` 的写入本身就失败了，因为 harness 并不是以 root 身份运行的。

另一端则是 `SNAPSHOT_FIDELITY_MEMORY`，我们的计数器和内存测试都采用了这一级。为了横向比较全部三级，我们在每个级别下各跑了一个 actor。该 actor 持有 50 MiB 随机字节并派生一个子进程，同时维护三个计数器：一个在内存里，一个在根文件系统的文件里，还有一个在 `durableDir` 卷的文件里。

| 保真度 | 内存计数 | 根文件系统计数 | 卷计数 | 恢复后的进程 | 节点快照大小 | 10 次恢复中位数 |
|---|---|---|---|---|---|---|
| `SNAPSHOT_FIDELITY_VOLUMES` | 重置为 1 | 重置为 1 | 延续到 25 | 新进程，存活 0.2 到 0.4 s | 44 KiB | 0.52 s |
| `SNAPSHOT_FIDELITY_ROOTFS` | 重置为 1 | 延续到 25 | 延续到 25 | 新进程，存活 0.2 到 0.3 s | 72 KiB | 0.50 s |
| `SNAPSHOT_FIDELITY_MEMORY` | 延续到 25 | 延续到 25 | 延续到 25 | 原进程，带同一个子进程 | 56.9 MiB | 0.25 s |

**我们实测了**这三个 actor，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），使用 gVisor，每个级别一个 actor。每个 actor 接收 25 次请求，中间穿插 13 次挂起，全部 75 次请求均返回 200。恢复列是在快照位于节点本地时，在客户端测得的单次请求耗时。每个级别各测 10 次异步挂起，较低两级的中位耗时为 0.32 秒，内存级为 0.54 秒。

在较低的两个保真度级别下，恢复本质上就是容器冷启动。快照只有几十 KiB，因此耗时取决于应用自身的启动速度。我们的 Go actor 启动只需 0.3 秒，恢复耗时 0.5 秒，是内存级恢复的两倍。kagent 的测试跑在第二台 x86 服务器虚拟机（16 vCPU、31 GB）上，其 harness 镜像在 `SNAPSHOT_FIDELITY_VOLUMES` 下的中位恢复耗时为 0.38 秒。

Python 智能体的启动则慢得多。我们在同一台虚拟机上（使用第 9 部分示例集群）为两个级别各跑了三轮对话。在 `SNAPSHOT_FIDELITY_VOLUMES` 下，挂起后恢复并完成一轮需要 4.5 到 5.1 秒。换成 `SNAPSHOT_FIDELITY_MEMORY` 后，只需 0.30 到 0.32 秒。[有状态智能体 actor](#s-a-stateful-agent-actor)展示了那次实验。

```figure
id: fig-3-4b
kind: comparison
title: 每种保真度保留的状态层
claim: 只有 SNAPSHOT_FIDELITY_MEMORY 会保留进程，较低的两个级别在每次恢复时都会启动新进程.
caption: 每列从上往下读。蓝绿色层保存在快照中，灰色层在挂起时丢失。底部几行给出每个级别单个 actor 的中位恢复耗时和三个计数结果，测于 x86 服务器虚拟机。 From capture/lab/summary/validation-fidelity-x86.json.
```

`preferredFidelity` 只是上限，内存快照在恢复时可能降级。内存快照会记录拍摄时所在 worker 的 CPU 架构、CPU 特性以及沙箱构建版本，只有条件匹配的 worker 才能恢复它。如果没有匹配的空闲 worker，Substrate 会在另一个 worker 上只恢复文件，然后重新启动进程 {{docs}}。我们在所有实测中都没有遇到过这种降级。但即便选了内存级别，编写 actor 时也要保证它能仅凭磁盘文件重新启动。

## 快照体积与存有数据的内存量相当 {#s-snapshot-fidelity-and-where-a-snapshot-lives-a-snapshot-is-as-large-as-the-memory-that-holds-data}

先看最坏情况：actor 的内存全部填满随机字节。

| actor 持有的内存量 | 节点上的快照大小 |
|---|---|
| 0 MiB | 1.3 MiB |
| 50 MiB | 51.7 MiB |
| 200 MiB | 201.9 MiB |
| 500 MiB | 502.2 MiB |
| 1,000 MiB | 1,002.7 MiB |

几乎全部体积都集中在同一个文件里。

```listing
title: 200 MiB actor 快照中最大的文件
source: capture/lab/C-resume-vs-size/snapdir-b200-1.txt
lang: text
note: 文件的最后一行。第一个数字是字节大小，检查点目录名已删节。
---
211574784 /var/lib/ate/snapshots/a77c2723-c524-46d0-9a7e-caa97f36ab9c/local-checkpoint/…/pages.img
```

**我们实测了**这些体积，方法是在 x86 服务器虚拟机的 kind 节点上对每个规格的一个 actor 运行 `du`。内存填的是随机字节。每个 actor 的快照目录都以该 actor 的 uid 命名。

随机字节对应着该内存规格下快照体积的上限。我们用全零字节、以及一半全零一半随机字节重新跑了同一个 actor。

```figure
id: fig-3-4d
kind: chart
title: 三种内存填充下节点上的快照体积
claim: 持有 500 MiB 全零字节的 actor 快照只有 4.6 MiB，而填入随机字节的同一 actor 快照达到 504.1 MiB.
caption: 每个点代表一个 actor 在节点上的快照大小，每条折线连接同一种内存填充下的两个规格。虚线表示快照大小等于所持内存量。紫色数字是十次从节点恢复的中位耗时。测于 x86 服务器虚拟机。 From capture/lab/summary/validation-memory-x86.json.
```

| actor 持有的内存 | 节点快照大小 | 对象存储副本大小 | 从节点恢复中位数 | 异步挂起中位数 |
|---|---|---|---|---|
| 200 MiB 全零字节 | 4.0 MiB | 1.1 MiB | 0.24 s | 0.35 s |
| 500 MiB 全零字节 | 4.6 MiB | 1.1 MiB | 0.23 s | 0.35 s |
| 200 MiB，一半全零、一半随机 | 103.8 MiB | 101.1 MiB | 0.28 s | 0.66 s |
| 500 MiB，一半全零、一半随机 | 254.4 MiB | 251.2 MiB | 0.57 s | 0.79 s |
| 200 MiB 随机字节 | 203.8 MiB | 201.2 MiB | 0.42 s | 0.80 s |
| 500 MiB 随机字节 | 504.1 MiB | 501.3 MiB | 1.07 s | 1.07 s |

**我们实测了**六个 actor，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），每行对应一个 actor。每个 actor 经历 10 次恢复和 10 次异步挂起。全部 60 次恢复均返回 200，计数全部延续。每个体积数字都是用 `du` 分别在节点目录和对象存储数据目录测得的单次读数。

由此可见，快照体积和恢复耗时一样，都取决于实际存有数据的内存量。持有 500 MiB 全零页的 actor 在 0.23 秒内就恢复完成，和空 actor 一样快。但在真实堆内存中不要指望这样的压缩效果。前面那个装着一百万个随机值字典的 Python 进程，峰值内存为 245 MiB，节点上的快照大小为 215.2 MiB。[第 3.3 节](#s-suspendactor-and-resumeactor)给出了它的恢复耗时。

对象存储并没有把随机字节快照变小。虽然 Substrate 在上传前会压缩每个对象 {{code}}，但随机字节本身不可压缩。那个 Python actor 在对象存储里的副本是 110.1 MiB，大约只有节点副本的一半。我们尚未定位是哪一步让它缩减了一半，这项排查计划放在下一版。

| 存放位置 | 25 个已挂起 actor 存在时 | 将它们全部删除后 |
|---|---|---|
| 节点上的快照目录 | 8,801 MiB | 1 MiB |
| 节点上的快照缓存 | 1,765 MiB | 1,765 MiB |
| 对象存储 | 10,824 MiB | 2,064 MiB |

**我们实测了**这组磁盘占用，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM）。节点上五种规格各有五个 actor，合计持有 8,750 MiB 内存。每个 actor 存在了 3 到 8 分钟。删完 actor 后对象存储里剩下的 2,064 MiB 属于黄金快照。只要不删除模板，它的黄金快照就会一直保留。

```figure
id: fig-3-4c
kind: chart
title: 25 个已挂起 actor 的磁盘占用及删除后的残留
claim: 合计持有 8,750 MiB 内存的 25 个已挂起 actor 在节点上占用 8,801 MiB，在对象存储中占用 10,824 MiB.
caption: 每对柱条对应一个存放位置。实心柱是 25 个已挂起 actor 存在时的占用，空心柱是全部删除后的占用。虚线标出这些 actor 合计持有的内存总量。测于 x86 服务器虚拟机。 From capture/lab/summary/footprint-x86.json.
```

一个 actor 在对象存储里通常拥有一份快照，但在异步挂起后可能短暂拥有两份。同步挂起会立刻删除旧快照。异步挂起则会保留旧快照，因为新快照还没有完成持久化。等新快照持久化完成后，下一次挂起才会删掉旧快照，而删除 actor 会把两份一并清掉 {{docs}}。

因此规划对象存储容量时，要按所有已挂起 actor 有效数据内存总量的最多两倍来算，再加上每个模板一份黄金快照。规划节点磁盘时，要按最近 30 分钟内挂起过的 actor 内存量来算，再加上快照缓存（这里删完 25 个 actor 后，缓存仍然占着 1,765 MiB）。

## 两个计时器决定快照的存放位置 {#s-snapshot-fidelity-and-where-a-snapshot-lives-two-timers-decide-where-the-snapshot-is}

**节点本地快照：** 挂起时由 worker 写入所在节点磁盘的副本，由 atelet 负责管理。

**持久化快照：** 存放在对象存储中的副本。上传完成前状态为 `SNAPSHOT_STORAGE_STATE_PENDING`，完成后变为 `SNAPSHOT_STORAGE_STATE_COMPLETED`。

每次异步挂起后，atelet 都会为这份快照启动两个计时器 {{code}}。

- `--snapshot-upload-delay` 默认 5 分钟：等待多久后将快照上传到对象存储。
- `--snapshot-detach-delay` 默认 30 分钟：经过多久后由 atelet 删掉节点本地副本并清除 actor 的节点绑定。

我们挂起了五个 actor，并在接下来的 42 分钟里每 10 秒读一次它们的状态。第五个 1,000 MiB 的 actor 因为池里没有空位，始终没有分到 worker，也就没有生成自己的快照，所以下面的数据来自其余四个 actor。

```listing
title: 挂起五分钟后完成上传
source: capture/lab/D-durability/10-watch-part1.tsv
lang: text
note: actor d0 的三行记录。每行里排在前面的黄金快照已删节。
---
2026-11-12T10:31:10.270Z	d0	suspended-async	ACTOR_STATE_SUSPENDED	kind-control-plane	…SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_PENDING:gen2:kind-control-plane
…
2026-11-12T10:36:01.379Z	d0	state	ACTOR_STATE_SUSPENDED	kind-control-plane	…SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_PENDING:gen2:kind-control-plane
2026-11-12T10:36:12.367Z	d0	state	ACTOR_STATE_SUSPENDED	kind-control-plane	…SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:kind-control-plane
```

```listing
title: 挂起三十分钟后从节点卸载
source: capture/lab/D-durability/10-watch-part2.tsv
lang: text
note: actor d0 的两行记录。第五列和快照末尾的节点名都变成了一条短横线。
---
2026-11-12T11:01:02.649Z	d0	state	ACTOR_STATE_SUSPENDED	kind-control-plane	…SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:kind-control-plane
2026-11-12T11:01:13.670Z	d0	state	ACTOR_STATE_SUSPENDED	-	…SNAPSHOT_OWNER_ACTOR:SNAPSHOT_STORAGE_STATE_COMPLETED:gen2:-
```

**我们实测了**这四个 actor，环境为 x86 服务器虚拟机（24 vCPU、47 GB、嵌套 KVM），使用默认计时器，它们分别持有 0、50、200 和 500 MiB 内存。挂起后 301 到 311 秒，上传全部完成。挂起后 1,801 到 1,803 秒，节点副本被清除。就在那一刻，节点上的快照总占用从 758 MiB 骤降到 1 MiB。因为采样间隔是 10 秒，所以每个时刻最多有 10 秒的观测滞后。

```figure
id: fig-3-4
kind: timeline
title: 异步挂起后快照的存放阶段
claim: 异步挂起后的前五分钟里，新快照的唯一副本只存在于单个节点上.
caption: 每一行代表一个 actor 及其内存 MiB 数。玫红色表示只有一份副本的窗口，紫色表示双副本共存期，蓝绿色表示仅剩对象存储副本的阶段。琥珀色圆点是结束观察的那次恢复及客户端耗时。下方圆点表示节点磁盘上的快照总占用。 From capture/lab/summary/timers-x86.json and capture/lab/summary/resume-x86.json.
```

这三个阶段对你意味着三件截然不同的事。

1. 在前 5 分钟里，节点存着唯一副本。如果这份副本丢了，actor 会变成 `ACTOR_STATE_CRASHED`，上一次持久化快照之后的所有工作都会丢失。[第 3.5 节](#s-crashed-and-revertactor)展示了这种数据丢失。
2. 从第 5 分钟到第 30 分钟，两份副本同时存在。恢复操作会直接走节点本地，耗时落在[第 3.3 节](#s-suspendactor-and-resumeactor)下方那条曲线上。
3. 30 分钟之后，只有对象存储里还留着快照。恢复操作必须先下载，每 MiB 的耗时大约翻倍。这还是存储桶就在本集群内的情况，[第 8.1 节](#s-postgres-and-the-object-store)展示了存储桶往返延迟 20 ms 时的表现。

官方文档既不保证上传何时开始，也不保证何时结束 {{docs}}。请把 5 分钟当成最短风险窗口，而不是上限。

我们的立场：对于重要状态，不要接受第一阶段的单副本风险窗口。对单个 actor 使用同步挂起可以直接消除这个窗口。调小 atelet 的 `--snapshot-upload-delay` 能在集群层面缩短窗口，但无法彻底消除。我们在一次测试中把 atelet 的上传和卸载延迟分别调成了 3 秒和 10 秒，该轮全部 55 次请求都成功了。较短的卸载延迟可以节省节点磁盘，但代价是每次恢复都得重新下载。

## Tag 是不依赖节点的快照副本 {#s-snapshot-fidelity-and-where-a-snapshot-lives-a-tag-is-a-copy-that-does-not-depend-on-the-node}

**Tag：** 已挂起 actor 持久化快照的一份具名副本。运行 `kubectl ate create tag <name> --actor <actor>` 即可创建。如果快照尚未上传，该调用会先把它上传 {{code}}。随后用 `kubectl ate create actor <new> --tag <name>` 就能从这份副本拉起一个新的 actor。

每个 tag 在对象存储里都有独立对象，位于 atespace 路径下、actor 目录之外。因此它不依赖原 actor 所在的节点，也不会随着原 actor 继续运行而改变。这让 tag 成为把 actor 状态从停机节点上抢救出来的唯一手段。

```listing
title: 一个 atespace 下的全部 tag
source: capture/lab/P-node-loss/86-tags.txt
lang: text
note: 完整文件。前两个是两个模板的黄金 tag，后三个是我们为两个 actor 创建的 tag。
---
ATESPACE   NAME                                   SCOPE                 STATE   SNAPSHOT                                                                       FIDELITY                   AGE
lab-n      09fee120-cd19-4121-8bae-5623fcbe70eb   TAG_SCOPE_PUBLISHED   Ready   gs://ate-snapshots/atespaces/lab-n/tags/1010ca2e-25b0-44d6-864f-a31a80da48c2   SNAPSHOT_FIDELITY_MEMORY   147m
lab-n      d8328610-2fdb-4974-a6ab-7c8671586d37   TAG_SCOPE_PUBLISHED   Ready   gs://ate-snapshots/atespaces/lab-n/tags/8d60620d-653e-469f-9dd1-9f11a89ce7e0   SNAPSHOT_FIDELITY_MEMORY   147m
lab-n      keep-t1                                TAG_SCOPE_ATESPACE    Ready   gs://ate-snapshots/atespaces/lab-n/tags/aca8c8e0-6dfd-4ee5-9e55-ced17f7c346e   SNAPSHOT_FIDELITY_MEMORY   12m
lab-n      keep-u1                                TAG_SCOPE_ATESPACE    Ready   gs://ate-snapshots/atespaces/lab-n/tags/13e4dabd-ad64-417f-95a5-ec1d5909c786   SNAPSHOT_FIDELITY_MEMORY   72s
lab-n      pend-u1                                TAG_SCOPE_ATESPACE    Ready   gs://ate-snapshots/atespaces/lab-n/tags/cfefcc57-5a75-418c-ae29-424958706266   SNAPSHOT_FIDELITY_MEMORY   69s
```

**我们实测了**节点停机实验中的三个 tag，环境为第二台 x86 服务器虚拟机（16 vCPU、23 GB），每种情况各测一次。对使用 `--mode sync` 挂起的 actor 打 tag，不到 1 秒状态就变成 `Ready`。对最新快照仍处于 `PENDING` 状态的 actor 打 tag 同样不到 1 秒就 `Ready`，而且保存的正是最新状态。随后我们停掉了原节点。从每个 tag 创建出的新 actor 在执行 create 命令后 1.2 秒就在另一台节点上响应了首次请求，该首次请求耗时 0.48 到 0.58 秒。

Tag 有三条限制。它定格在被复制的那次挂起时刻，不包含之后的新工作。从它创建出的 actor 必须换一个新名字。而且你不能事后补救：对困在已停机节点上的 actor 执行 `create tag` 会报错 `must be ACTOR_STATE_SUSPENDED to be tagged`。[第 8.2 节](#s-when-a-dependency-is-down)把 tag 编进了节点停机的应急手册。

### 不要删除黄金 tag {#s-snapshot-fidelity-and-where-a-snapshot-lives-do-not-delete-a-golden-tag}

模板的黄金 tag 也在同一张 tag 列表里。它的作用域是 `TAG_SCOPE_PUBLISHED`，名称是一个 uid。`kubectl ate delete tag` 会照单全收地删掉它，我们自己的清理脚本就踩过这个坑。脚本删光了该 atespace 里的所有 tag，把两个模板的黄金 tag 也一起删掉了。

```listing
title: 黄金 tag 被删掉之后的模板
source: capture/lab/P-node-loss/96-golden-tag-deleted.txt
lang: text
note: 文件中的八行。后面创建两个新模板的行已删节。
---
## get actor-templates
ATESPACE   NAME         GOLDEN TAG                             ERROR   AGE
lab-n      ballast-0    d8328610-2fdb-4974-a6ab-7c8671586d37           170m
lab-n      ballast-50   09fee120-cd19-4121-8bae-5623fcbe70eb           170m
## get tags
ATESPACE   NAME   SCOPE   STATE   SNAPSHOT   FIDELITY   AGE
## create actor from template ballast-50
Error: failed to create actor: rpc error: code = FailedPrecondition desc = Tag not found
…
```

模板表面上看起来一切正常，实际上已经坏了。`get actor-templates` 仍然显示旧的黄金 tag ID，`ERROR` 列也是空的。但每次执行 `create actor --template` 都会报错 `Tag not found`。我们在同一台虚拟机上遇到过一次这种情况，当时只能重建模板继续实验。黄金 tag 能否修复留待下一版验证。

```takeaways
- 只有在进程必须无缝延续时才选择 SNAPSHOT_FIDELITY_MEMORY。
- 在较低的两个保真度级别下，把必须留存的文件放进 durableDir 卷。
- 即便选用内存级别，也要让 actor 能仅靠文件重新启动。
- 按 actor 中实际存有数据的内存量规划节点磁盘和对象存储空间。
- 在较低两个级别下，要为每次恢复预留完整的应用冷启动时间。
- 把处于 PENDING 状态的快照视为单节点孤本。
- 对不能丢失的状态，调低 --snapshot-upload-delay 或改用 --mode sync 挂起。
- 如果需要能把某个已挂起 actor 的状态迁离原节点，提前给它打 tag。
- 删除 tag 时按名称精确删除，绝不要误删模板正在引用的 TAG_SCOPE_PUBLISHED 标签。
```

Sources: capture/lab/summary/timers-x86.json, capture/lab/summary/footprint-x86.json, capture/lab/summary/validation-memory-x86.json, capture/lab/summary/validation-fidelity-x86.json, capture/lab/summary/demos-x86.json, capture/lab/summary/kagent-turns-x86.json, capture/lab/V-validation/01-compressible/10-compressible.tsv, capture/lab/V-validation/02-python-runtime/10-python.tsv, capture/lab/V-validation/04-fidelity/10-fidelity.tsv, capture/lab/D-durability/10-watch-part1.tsv, capture/lab/D-durability/10-watch-part2.tsv, capture/lab/D-durability/00-atelet-args.txt, capture/lab/C-resume-vs-size/20-storage-footprint.txt, capture/lab/C-resume-vs-size/23-storage-after-delete.txt, capture/lab/C-resume-vs-size/snapdir-b200-1.txt, capture/lab/C-resume-vs-size/31-atelet-args-patched.txt, capture/lab/C-resume-vs-size/32-object-store.tsv, capture/lab/K-kagent/session1/turn1.txt, capture/lab/K-kagent/session1/turn2.out, capture/lab/K-kagent/session1/actor-template.yaml, capture/lab/B-lifecycle/20-trace-ops.tsv, capture/lab/B-lifecycle/22-actor-after-async-suspend.yaml, capture/lab/P-node-loss/86-tags.txt, capture/lab/P-node-loss/80-tag-rescue.tsv, capture/lab/P-node-loss/85-tag-rescue-running-and-pending.tsv, capture/lab/P-node-loss/96-golden-tag-deleted.txt, capture/lab/summary/node-loss-x86.json. Agent Substrate v1.0.0: cmd/ateapi/internal/controlapi (CreateTag, DeleteTag), api/ateapi/v1/ateapi.proto (SnapshotFidelity, Snapshot, SnapshotStorageState), cmd/atelet/internal/snapshottracker/background.go (the two delays), internal/objectstoreplugin/node.go (compressed objects), docs/reference/api-guide.md (Snapshot Storage Layout, Snapshot lifetime, Eviction).
