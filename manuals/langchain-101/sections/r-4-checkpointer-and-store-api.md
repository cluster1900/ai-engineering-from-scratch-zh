# 检查点器与存储 API

> 检查点器在 `thread_id` 下逐步保存单个线程的状态，存储则按命名空间跨线程保存 JSON 条目，两者在固定版本下各有三种后端。

相关类分别位于 `langgraph-checkpoint` 4.3.2、`langgraph-checkpoint-sqlite` 3.1.3 和 `langgraph-checkpoint-postgres` 3.2.1，均出自 `langgraph` 1.2.22 仓库。下文路径均从该仓库的 `libs/` 目录算起。[第 5.2 节](#s-checkpointers-and-threads)实际运行了检查点器，[第 5.4 节](#s-stores-and-long-term-memory)实际运行了存储。

## 检查点器 {#s-ref-checkpointer-and-store-api-the-checkpointers}

| 类名 | 导入路径 | 行号 | 说明 |
|---|---|---|---|
| `InMemorySaver` | `langgraph.checkpoint.memory` | `checkpoint/.../memory/__init__.py:34` | 仅存于单个进程内；第 634 行的 `MemorySaver` 是同一个类的旧别名 |
| `SqliteSaver` | `langgraph.checkpoint.sqlite` | `checkpoint-sqlite/.../sqlite/__init__.py:49` | `from_conn_string` 在第 104 行，`setup` 在第 134 行 |
| `AsyncSqliteSaver` | `langgraph.checkpoint.sqlite.aio` | `checkpoint-sqlite/.../sqlite/aio.py:49` | `setup` 在第 317 行 |
| `PostgresSaver` | `langgraph.checkpoint.postgres` | `checkpoint-postgres/.../postgres/__init__.py:45` | `from_conn_string` 在第 69 行，`setup` 在第 90 行 |
| `AsyncPostgresSaver` | `langgraph.checkpoint.postgres.aio` | `checkpoint-postgres/.../postgres/aio.py:45` | `setup` 在第 95 行 |

{{code checkpoint/langgraph/checkpoint/memory/__init__.py:34}} {{code checkpoint-sqlite/langgraph/checkpoint/sqlite/__init__.py:49-134}} {{code checkpoint-postgres/langgraph/checkpoint/postgres/__init__.py:45-90}}

每个类都是 `BaseCheckpointSaver` 的子类 {{code checkpoint/langgraph/checkpoint/base/__init__.py:199}}，且每个方法都有一个名称前加 `a` 的异步版本。

| 方法 | 作用 | 行号 |
|---|---|---|
| `get_tuple(config)` | 返回配置指定的 `CheckpointTuple`，或该线程的最新检查点 | 262 |
| `list(config, ...)` | 按从新到旧的顺序返回线程的检查点 | 277 |
| `put(config, checkpoint, metadata, new_versions)` | 保存单个检查点 | 301 |
| `put_writes(config, writes, task_id)` | 保存单个任务的待写入项 | 324 |
| `delete_thread(thread_id)` | 删除一个线程的全部检查点与写入记录 | 344 |
| `get_next_version(current, channel)` | 返回通道的下一个版本号 | 721 |

## 磁盘上的数据表 {#s-ref-checkpointer-and-store-api-tables-on-disk}

`setup()` 负责创建数据表。在全新数据库上首次运行前需调用一次。

| 检查点器 | 数据表 |
|---|---|
| `SqliteSaver` | `checkpoints`、`writes` 两张表 {{code checkpoint-sqlite/langgraph/checkpoint/sqlite/__init__.py:147-157}} |
| `PostgresSaver` | `checkpoint_migrations`、`checkpoints`、`checkpoint_blobs`、`checkpoint_writes` 四张表 {{code checkpoint-postgres/langgraph/checkpoint/postgres/base.py:47-69}} |

## 记录结构 {#s-ref-checkpointer-and-store-api-records}

| 类型 | 字段 | 行号 |
|---|---|---|
| `CheckpointTuple` | `config`、`checkpoint`、`metadata`、`parent_config`、`pending_writes` | `base/__init__.py:140` |
| `Checkpoint` | `v`、`id`、`ts`、`channel_values`、`channel_versions`、`versions_seen`、`updated_channels` | `base/__init__.py:93` |
| `CheckpointMetadata` | `source`、`step`、`parents` | `base/__init__.py:39` |
| `StateSnapshot` | `values`、`next`、`config`、`metadata`、`created_at`、`parent_config`、`tasks`、`interrupts` | `langgraph/langgraph/types.py:721` |

{{code checkpoint/langgraph/checkpoint/base/__init__.py:39-150}} {{code langgraph/langgraph/types.py:721-746}}

`source` 的取值为 `input`、`loop`、`update` 或 `fork`。输入检查点的 `step` 为 `-1`，循环的第一个检查点为 `0`。采集文件 `30-state-history-forks.txt` 展示了 `input`、`loop` 和 `update`，[第 6.6 节](#s-time-travel-replay-update-state-and-forks)的实验重放展示了 `fork`。

## 线程的配置键 {#s-ref-checkpointer-and-store-api-config-keys-of-a-thread}

| `configurable` 中的键 | 含义 |
|---|---|
| `thread_id` | 线程标识；新值会在写入首个检查点时开启新线程 |
| `checkpoint_id` | 线程中的特定检查点，用于重放或分叉 |
| `checkpoint_ns` | 子图的命名空间；空字符串代表顶层图 |

带检查点器的图如果收到完全不含 `configurable` 条目的运行配置，会抛出 `ValueError` {{code langgraph/langgraph/pregel/main.py:2701-2705}}。如果 `configurable` 包含其他键，会绕过前置校验并在后续阶段报错，例如 `KeyError: 'checkpoint_ns'`。具体错误文本见[错误与警告参考](#s-ref-errors)。

## 已编译图的状态方法 {#s-ref-checkpointer-and-store-api-state-methods-of-a-compiled-graph}

| 方法 | 作用 | `pregel/main.py` 行号 |
|---|---|---|
| `get_state(config)` | 返回最新或指定检查点的 `StateSnapshot` | 1479 |
| `get_state_history(config)` | 按从新到旧的顺序产出线程的所有快照 | 1529 |
| `update_state(config, values, as_node=None)` | 如同某个节点返回了 `values` 一般写入新检查点 | 2636 |
| `bulk_update_state(config, supersteps)` | 按顺序批量写入多次更新 | 1634 |

{{code langgraph/langgraph/pregel/main.py:1479-2636}}

## 持久化模式 {#s-ref-checkpointer-and-store-api-durability}

`Durability` 取值为 `sync`、`async` 或 `exit` {{code langgraph/langgraph/types.py:99}}，默认值为 `async` {{code langgraph/langgraph/pregel/main.py:2715}}。旧参数 `checkpoint_during` 依然可用但会发警告：`True` 映射为 `async`，`False` 映射为 `exit` {{code langgraph/langgraph/pregel/main.py:2837-2847}}。[第 5.3 节](#s-durability-modes-and-a-crash-between-two-steps)展示了每种模式在崩溃前实际落盘的内容。

## 子图的检查点器 {#s-ref-checkpointer-and-store-api-checkpointers-of-a-subgraph}

`compile` 的 `checkpointer` 参数接受 `None`、`True`、`False` 或一个检查点器实例 {{code langgraph/langgraph/types.py:110}}。`None` 继承父图的检查点器，`True` 让子图跨调用保留独立状态，`False` 关闭检查点。[第 6.7 节](#s-subgraphs-and-multi-agent-patterns)对比了这三种配置。

## 存储 {#s-ref-checkpointer-and-store-api-the-stores}

| 类名 | 导入路径 | 行号 | 说明 |
|---|---|---|---|
| `InMemoryStore` | `langgraph.store.memory` | `checkpoint/.../store/memory/__init__.py:136` | 第 183 行默认 `index=None` |
| `SqliteStore` | `langgraph.store.sqlite` | `checkpoint-sqlite/.../store/sqlite/base.py:789` | `from_conn_string` 在第 1014 行，`setup` 在第 1064 行 |
| `PostgresStore` | `langgraph.store.postgres` | `checkpoint-postgres/.../store/postgres/base.py:668` | `from_conn_string` 在第 784 行，`setup` 在第 1121 行；建立向量索引需要 pgvector |

{{code checkpoint/langgraph/store/memory/__init__.py:136-183}} {{code checkpoint-sqlite/langgraph/store/sqlite/base.py:789-1064}} {{code checkpoint-postgres/langgraph/store/postgres/base.py:668-1121}}

`langchain_core.stores` 中的 `InMemoryStore` 是另一个完全不同的类，属于无命名空间的键值存储。冲突登记表将文档指向该类的错误链接记为 D106。

每个存储类都是 `BaseStore` 的子类 {{code checkpoint/langgraph/store/base/__init__.py:708}}，且每个方法都有名称前加 `a` 的异步版本。

| 方法 | 参数与默认值 | 行号 |
|---|---|---|
| `get` | `namespace`、`key`、`refresh_ttl=None` | 756 |
| `search` | `namespace_prefix`，后接 `query=None`、`filter=None`、`limit=10`、`offset=0`、`refresh_ttl=None` | 784 |
| `put` | `namespace`、`key`、`value`、`index=None`、`ttl` | 866 |
| `delete` | `namespace`、`key` | 952 |
| `list_namespaces` | `prefix=None`、`suffix=None`、`max_depth=None`、`limit=100`、`offset=0` | 966 |
| `batch` | 操作列表 | 733 |

{{code checkpoint/langgraph/store/base/__init__.py:733-980}}

`Item` 包含 `value`、`key`、`namespace`、`created_at` 和 `updated_at`，`SearchItem` 在此基础上增加 `score` {{code checkpoint/langgraph/store/base/__init__.py:51-151}}。`IndexConfig` 配置嵌入模型、向量维度和需要嵌入的字段，`TTLConfig` 配置过期策略 {{code checkpoint/langgraph/store/base/__init__.py:545-578}}。

命名空间标签不能为空，也不能包含句点或 NUL 字节，否则都会抛出 `InvalidNamespaceError` {{code checkpoint/langgraph/store/base/__init__.py:1317-1341}}。

| 存储 | 数据表 |
|---|---|
| `SqliteStore` | `store`、`store_vectors`、`store_migrations`、`vector_migrations` 四张表 {{code checkpoint-sqlite/langgraph/store/sqlite/base.py:44-1106}} |
| `PostgresStore` | `store`、`store_vectors` 及其迁移表 {{code checkpoint-postgres/langgraph/store/postgres/base.py:66-1132}} |

## 序列化器 {#s-ref-checkpointer-and-store-api-the-serializer}

两类检查点器默认都使用 `JsonPlusSerializer` {{code checkpoint/langgraph/checkpoint/serde/jsonplus.py:104}}。`EncryptedSerializer` 在其外层包裹 AES 加密，并从 `LANGGRAPH_AES_KEY` 读取密钥 {{code checkpoint/langgraph/checkpoint/serde/encrypted.py:54-59}}。[第 5.6 节](#s-serialization-of-state-and-what-does-not-round-trip)列出了往返序列化后会发生类型或值变化的对象。

Sources: libs/checkpoint/langgraph/checkpoint/base/__init__.py, libs/checkpoint/langgraph/checkpoint/memory/__init__.py, libs/checkpoint/langgraph/store/base/__init__.py, libs/checkpoint/langgraph/store/memory/__init__.py, libs/checkpoint/langgraph/checkpoint/serde/jsonplus.py, libs/checkpoint/langgraph/checkpoint/serde/encrypted.py, libs/checkpoint-sqlite/langgraph/checkpoint/sqlite/__init__.py, libs/checkpoint-sqlite/langgraph/checkpoint/sqlite/aio.py, libs/checkpoint-sqlite/langgraph/store/sqlite/base.py, libs/checkpoint-postgres/langgraph/checkpoint/postgres/__init__.py, libs/checkpoint-postgres/langgraph/checkpoint/postgres/aio.py, libs/checkpoint-postgres/langgraph/checkpoint/postgres/base.py, libs/checkpoint-postgres/langgraph/store/postgres/base.py, libs/langgraph/langgraph/types.py, and libs/langgraph/langgraph/pregel/main.py at langgraph 1.2.22; capture/out/28-checkpoint-memory.txt, capture/out/29-checkpoint-sqlite.txt, capture/out/30-state-history-forks.txt, capture/out/33-store.txt.
