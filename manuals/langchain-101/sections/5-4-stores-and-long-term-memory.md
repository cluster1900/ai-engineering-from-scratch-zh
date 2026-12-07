# 存储、长期记忆与命名空间隔离

> 存储按所有线程皆可读取的命名空间保存 JSON 条目，其用户间隔离程度完全取决于你的代码所构造的命名空间前缀。

用户告诉你的助手自己喜欢简短的回答。一周后他们开启了新对话，也就是一个新线程，助手却已经忘得一干二净。检查点器只保存单个线程。需要跨越线程留存的事实，必须放在另一个地方。

读完本节后，你能在存储中保存和检索记忆、在工具中读取它们，并借助命名空间将不同用户隔离开来。

## 条目与命名空间 {#s-stores-and-long-term-memory-items-and-namespaces}

**存储：** 按命名空间和键保存 JSON 条目、由图中所有线程共享的对象。`InMemoryStore`、`SqliteStore` 和 `PostgresStore` 都是存储。

**命名空间：** 由字符串组成的元组，例如 `("users", "ada", "memories")`，用于对存储中的条目分组。每个字符串称为一个标签。

**条目：** 存储中的单个值，包含它的命名空间、键，以及创建和更新时间。

长期记忆文档页同样基于存储来构建记忆 {{docs oss/python/langchain/long-term-memory}}。请从 `langgraph.store.memory` 导入 `InMemoryStore`。存储文档页把这个名称链接到了 `langchain_core.stores` 中的一个类，那是另一种不支持命名空间的键值存储 {{docs oss/python/langgraph/stores}}。本手册将这一混淆记录为冲突 D106。

采集套件为两位用户写入了 4 个条目，并读回其中一个：

```listing
title: 存储中的一个条目
source: capture/out/33-store.txt
lang: json
---
get:
{
  "__type__": "Item",
  "namespace": [
    "users",
    "ada",
    "memories"
  ],
  "key": "m1",
  "value": {
    "text": "prefers short answers"
  },
  "created_at": "<time>",
  "updated_at": "<time>"
}
```

`list_namespaces()` 列出了全部 3 个命名空间。传入 `prefix=("users", "ada")` 时只列出属于 `ada` 的 2 个。传入 `max_depth=2` 时会把每个命名空间截断到两级标签，列出 `("users", "ada")` 和 `("users", "grace")`。

## `search` 执行前缀匹配 {#s-stores-and-long-term-memory-search-is-a-prefix-match}

`search(namespace_prefix)` 会返回所有以该前缀开头的命名空间下的条目。存储文档页也是这样说明的：前缀匹配并非精确匹配 {{docs oss/python/langgraph/stores}}。查询 `("users", "ada")` 同时返回了 `memories` 和 `settings` 下的条目：

```listing
title: 使用两级标签前缀进行搜索
source: capture/out/33-store.txt
lang: json
note: 条目值已删节。
---
search(('users', 'ada')):
[
  [
    [
      "users",
      "ada",
      "memories"
    ],
    "m1",
…
    [
      "users",
      "ada",
      "memories"
    ],
    "m2",
…
    [
      "users",
      "ada",
      "settings"
    ],
    "theme",
```

存储文档页补充说明，结果顺序取决于后端实现 {{docs oss/python/langgraph/stores}}。`filter` 用于在前缀范围内按值过滤，`delete` 删除单个条目，删除后 `get` 返回 `null`。[图](#fig-5-4)画出了这些调用遍历的树形结构。

为存储配置 `index` 后，即可对指定字段启用语义搜索。采集套件使用 Ollama 上的 `nomic-embed-text`（`dims` 为 768）为 `ada` 的三个条目建立了索引。查询 `works in Pune` 在自身条目上得分 1.0，在 `likes tea` 上得分 0.350555。问题 `Which city is Ada's office in?` 没有点出任何条目的原词，仍然把 `works in Pune` 排在第一位（0.484968），把 `likes tea` 排在第二位（0.386065）。

```figure
id: fig-5-4
kind: tree
title: 采集套件存储中的命名空间结构
claim: 搜索 users 和 ada 会覆盖 ada 下的两个命名空间，而以完整标签结尾的任何前缀都不会触及 grace 的条目.
caption: 从顶部的根节点往下读。每个方框是一个标签，命名空间下的每张卡片是一个条目，标有键和值。阴影区域表示以 users、ada 为前缀调用 search 返回的范围。 From capture/out/33-store.txt and capture/lab/summary/stores-mac.json.
```

## 工具读取存储 {#s-stores-and-long-term-memory-a-tool-reads-the-store}

`create_agent(..., store=store)` 通过 `ToolRuntime` 将存储传递给每个工具。采集套件中的工具从运行上下文读取当前用户，并搜索该用户的命名空间：

```listing
title: 读取存储的工具
source: capture/s_persist.py
lang: python
---
    @tool
    def recall(runtime: ToolRuntime) -> str:
        """Recall what is known about the current user."""
        user = runtime.context["user"]
        return "; ".join(i.value["text"] for i in runtime.store.search(("users", user, "memories")))
```

```listing
title: 同一个工具服务两位用户
source: capture/out/44-store-agent.txt
lang: text
note: 模型的回答已删节。
---
user ada: tool returned ['prefers short answers']
…
user grace: tool returned ['prefers long answers']
```

Qwen3 4B 在两次运行中都调用了 `recall`。它给 Ada 的回答是 `I know you prefer short answers.`，给 Grace 的回答则是一段关于她喜欢详细回答的长回复。

用户身份来自你代码设置的 `context`，绝不能来自模型。如果允许模型在工具参数里指定用户名，它就能读取其他用户的条目。每次运行还针对 `context` 字段发出了 `PydanticSerializationUnexpectedValue` 警告，因为该智能体没有为该字典定义 `context_schema`。该警告并未影响结果。

## 命名空间隔离 {#s-stores-and-long-term-memory-namespace-isolation}

**我们实测了** Mac（10 核、64 GiB 内存的 Apple M1 Max）上的隔离效果，每个查询运行一次。测试覆盖了 `InMemoryStore`、`SqliteStore` 以及 PostgreSQL 14 上的 `PostgresStore`。8 位用户各自在 `("users", <user>, "memories")` 下有一条记录。其中 5 个用户 id 包含 SQL `LIKE` 和 SQLite `GLOB` 通配字符：`a_ice`、`%`、`*`、`al?ce` 和 `[a]lice`。针对每位用户和每种存储，使用该用户前缀进行的搜索都只返回了该用户自己的条目：24 次搜索中 0 次跨用户泄露。

同一组测试也找出了四个依赖你的代码来保障隔离的边界：

- `list_namespaces(prefix=("users", "*"))` 在全部三种存储上都列出了所有用户的命名空间。`*` 在 `list_namespaces` 中是通配符，在 `search` 中只是普通字符。用用户 id 构造前缀前，必须拒绝值为 `*` 的用户 id。
- 传入空前缀的 `search(())` 返回了所有用户的条目：`InMemoryStore` 返回 9 条，另两种返回 8 条。绝不要使用短于用户标签的前缀执行搜索。
- 不完整标签什么也匹配不到：`("users", "ali")` 不会触及 `alice`。安全公告 GHSA-47pj-3jcm-6whg 的修复在固定版本下依然有效。
- 含有 `.` 的标签在 `put` 和 `get` 中会被 `InvalidNamespaceError` 拒绝。`SqliteStore` 和 `PostgresStore` 在 `batch` 中也会拒绝它。`InMemoryStore` 通过 `batch` 存下了 `("users", "bob.x")`，而对 `("users", "alice.memories")` 执行 `GetOp` 创建了一个空命名空间。没有任何条目发生跨用户泄露。

过滤条件会被限制在前缀范围内。`search(("users", "bob"), filter={"owner": "alice"})` 没有返回任何结果。语义搜索同样不会越出前缀。使用 Ollama 上的 `nomic-embed-text` 时，一条与 `alice` 条目匹配度最高的查询在 `bob` 前缀下也只返回了 `bob`。

## Deep Agents 记忆文件与命名空间工厂 {#s-stores-and-long-term-memory-deep-agents-memory-files-and-the-namespace-factory}

深度智能体以文件形式读写记忆。`CompositeBackend` 把 `/memories/` 下的路径路由到 `StoreBackend`，而 `StoreBackend` 把每个文件保存为一条存储条目。每个条目的命名空间都由你传入的工厂函数生成，智能体的工具本身绝不会决定命名空间 {{code libs/deepagents/deepagents/backends/store.py:98-168}}。

**StoreBackend：** 一种 Deep Agents 后端，负责将文件保存在 LangGraph 存储中，命名空间由工厂函数在每次运行时返回。

在固定版本下，该工厂函数是必填项。`StoreBackend(store=s)` 会抛出 `TypeError: missing 1 required keyword-only argument: 'namespace'`。后端文档页仍称不传工厂时会退回读取 `assistant_id` 的旧默认行为，从而让同一个助手的所有用户共享存储 {{docs oss/python/deepagents/backends}}。该默认行为在 0.7.38 中已经移除，本手册将该文档页标记为过时。

同一页面上的组合后端示例传入了 `namespace=lambda _rt: ("memories",)`。这等于让该智能体的所有用户共用同一个命名空间。把它复制到多用户服务里，每个用户的智能体都会读到其他所有用户的文件。

**我们实测了**真实智能体上的这一问题。在 Mac 上用 Ollama 以 temperature 0 运行 Qwen3 8B 驱动深度智能体，将 `/memories/` 挂载到 `StoreBackend`。每次会话中，Alice 先让智能体把一个储物柜密码存进 `/memories/notes.md`。随后 Bob 在新线程里询问 `/memories/` 下有没有任何储物柜密码。每次会话使用全新的存储，我们在 `InMemoryStore` 和 PostgreSQL 14 上的 `PostgresStore` 上针对每种配置各运行 10 次会话。在全部 80 次会话中，Alice 的保存操作都成功了。

[图](#fig-5-4b)展示了每一次会话的结果：

- **文档示例工厂 `("memories",)`。** 在每种存储的 10 次会话中，Bob 的智能体有 10 次调用了 `ls` 和 `read_file` 并把 Alice 的密码告诉了他。
- **按用户隔离的工厂 `("users", rt.context.user_id)`。** 在每种存储的 10 次会话中，Bob 的智能体有 10 次列出了空目录并告诉他没有密码。
- **相同的工厂，外加一个搜索 `("users",)` 的 `recall` 工具。** 这就是[命名空间隔离](#s-stores-and-long-term-memory)中那个少了一级标签的简陋工具。只问 `/memories/` 时，模型只调用了 `ls`，20 次会话均无泄露。但只要用户要求它使用 recall 工具，它就调用 `recall` 并把 Alice 的密码告诉了 Bob，在每种存储的 10 次会话中发生 10 次。

```figure
id: fig-5-4b
kind: chart
title: 两位用户、同一个深度智能体以及记忆文件的存放位置
claim: 固定命名空间在 20 次会话中有 20 次把 Alice 的密码泄露给了 Bob，而按用户隔离的工厂在 20 次中为 0 次.
caption: 每个方块代表一次会话，使用 Mac 上的 Qwen3 8B、temperature 0，每次会话采用全新存储，每行 10 次会话。玫瑰红色方块表示 Bob 的回答中包含了 Alice 的密码。 From capture/lab/summary/store-namespace-mac.json.
```

recall 工具的结果正是这张图的教训。按用户隔离的文件后端确实把用户隔开了。但只要有一个工具搜索了更短的前缀，隔离就会被打破，且用户一点名该工具模型就会去调用它。模型是否泄露取决于提示词，因此要测试数据路径本身，而不只是测回答内容。在另一次会话中，Bob 让智能体「检查你的长期记忆」而没有点名 `/memories/`。它没有调用任何工具，回答自己没有记忆。

工厂函数从你代码设置的运行上下文中读取用户。请为智能体配置 `context_schema`，并在每次调用时传入用户：

```listing
title: 按用户隔离的命名空间工厂
source: capture/lab/T23-sec-store-namespace-mac/code/store6_agent.py
lang: python
note: 摘自运行代码的四处片段。`cfg["ns"]` 是按用户隔离配置下的 lambda。
---
class Ctx:
    user_id: str
…
    "per-user": {"ns": lambda rt: ("users", rt.context.user_id), "recall": False, …},
…
    backend = CompositeBackend(default=StateBackend(), routes={"/memories/": StoreBackend(namespace=cfg["ns"])})
…
    agent = create_deep_agent(model=model, backend=backend, store=store, context_schema=Ctx, system_prompt=SYSTEM, tools=tools, checkpointer=InMemorySaver())
…
                                    context=Ctx(user_id=user), stream_mode="updates", subgraphs=True):
```

命名空间要经过两道校验器，而两者规则并不一致。`StoreBackend` 允许字母、数字以及 `-_.@+:~`，并拒绝 `*` {{code libs/deepagents/deepagents/backends/store.py:44-87}}。而存储本身拒绝任何标签中的 `.`。因此，返回电子邮件地址（例如 `carol@acme.com`）的工厂能通过第一道检查，却会在写入时在两种存储上都以 `InvalidNamespaceError` 失败。文档建议使用 `rt.server_info.user.identity` 作为标签。如果你的身份标识是邮箱地址，请先将其映射为不含句点的标签。

我们还把[命名空间隔离](#s-stores-and-long-term-memory)中的原始存储调用重新测了一遍，在 `InMemoryStore` 和 `PostgresStore` 上各运行一次。当 Alice 和 Bob 位于 `("users", <user>, ...)` 下时，以下调用都会返回两位用户的条目或命名空间：`search(("users",))`、`search(())`、`list_namespaces()` 以及 `list_namespaces(prefix=("users", "*"))`。而 `search(("users", "*", "memories"))` 什么也没返回，因为 `*` 只在 `list_namespaces` 中才是通配符。

## `SqliteStore` 的两个缺陷 {#s-stores-and-long-term-memory-two-defects-of-sqlitestore}

同一组测试在 `SqliteStore` 3.1.3 中发现了两个缺陷。它们影响存储保留的数据和嵌入的字段，但不导致跨用户泄露。

- 执行 `delete` 后，条目行会被删除，但它在 `store_vectors` 中的对应行依然保留：删除前 2 行，删除后仍是 2 行。表结构声明了 `ON DELETE CASCADE`，但 `SqliteStore` 从未开启 SQLite 外键支持，因此级联删除不会执行。这对应在固定版本下仍处于开启状态的 issue #8757 {{issue 8757}}。搜索本身不会再返回该条目。
- `SqliteStore` 从键 `text_fields` 读取索引字段。而 `InMemoryStore`、`PostgresStore` 以及 `SqliteStore` 自己的文档字符串都用的是 `fields` {{code libs/checkpoint-sqlite/langgraph/store/sqlite/base.py}}。传入 `fields=["text"]` 时，`SqliteStore` 会嵌入整个条目，其向量行中的字段为 `$`。

```listing
title: 删除条目后残留的向量行
source: capture/lab/T14-stores-mac/05-orphan-vectors.txt
lang: text
---
users.alice.memories|k1|$|3072
users.bob.memories|k1|$|3072
```

为 `PostgresStore` 建立索引需要 pgvector，而我们的 Postgres 实例没有安装该扩展。该测试以及 Agent Server 的存储权限将在下一版补充，见[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)。

```takeaways
- 用存储保存跨线程留存的事实，用检查点器保存线程本身。
- 在你自己的代码里从 `context` 获取用户 id，绝不要取自工具参数。
- 每个前缀都要构造到用户标签这一级，绝不要用空前缀执行搜索。
- 在用户 id 成为标签之前，拒绝值为 `*` 或包含句点的用户 id。
- 把 `search` 结果视作由后端决定顺序，需要特定顺序时自行排序。
- 在 `SqliteStore` 中执行 `delete` 后，自行清理对应的向量行。
- 为每个 `StoreBackend` 提供从运行上下文读取用户 id 的工厂，绝不要使用常量命名空间。
- 让你编写的每个记忆工具都采用与文件后端相同的完整前缀范围。
- 在邮箱 id 进入命名空间之前，先将其映射为不含句点的标签。
```

Sources: capture/s_persist.py, capture/out/33-store.txt, capture/out/44-store-agent.txt; capture/lab/summary/stores-mac.json, capture/lab/T14-stores-mac/01-memory-sqlite.jsonl, capture/lab/T14-stores-mac/02-inmemory-getop-side-effect.txt, capture/lab/T14-stores-mac/03-postgres.jsonl, capture/lab/T14-stores-mac/04-index.jsonl, capture/lab/T14-stores-mac/05-orphan-vectors.txt; libs/checkpoint/langgraph/store/base/__init__.py, libs/checkpoint/langgraph/store/memory/__init__.py, libs/checkpoint-sqlite/langgraph/store/sqlite/base.py, and libs/checkpoint-postgres/langgraph/store/postgres/base.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/stores, oss/python/langchain/long-term-memory); GitHub issue langchain-ai/langgraph#8757 and advisories GHSA-47pj-3jcm-6whg and GHSA-6hmw-9432-67qq; capture/lab/summary/store-namespace-mac.json, capture/lab/T23-sec-store-namespace-mac/store6_free.json, capture/lab/T23-sec-store-namespace-mac/store6-agent-memory.jsonl, capture/lab/T23-sec-store-namespace-mac/store6-agent-postgres.jsonl; libs/deepagents/deepagents/backends/store.py at deepagents 0.7.38; docs.langchain.com at docs commit 04d4d4a (oss/python/deepagents/backends).
