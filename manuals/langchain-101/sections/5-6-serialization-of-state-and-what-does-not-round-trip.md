# 状态序列化与无法完整往返的值

> 检查点器使用 msgpack 存储状态，因此大多数 Python 值能原样读回，但元组、元组集合、字典子类以及时区在读回后会发生变化。

你的节点往状态里放了一个 `Counter`，并在下一步给它累加。在单次运行中代码一切正常。但恢复线程后代码直接报错，因为从检查点读回来的值变成了普通 `dict`。经过检查点后你能读到的状态，只是序列化器能够重建的状态。

读完本节后，你能预测哪些值能完整跨过检查点、选择能原样往返的类型，并阻止检查点行执行任意类构造代码。

## `JsonPlusSerializer` {#s-serialization-of-state-and-what-does-not-round-trip-jsonplusserializer}

**序列化器：** 负责在状态值与字节流之间双向转换以供检查点器存取的对象。默认实现是位于 `langgraph.checkpoint.serde.jsonplus` 的 `JsonPlusSerializer`。

**往返：** 一个值先写入检查点再读回来的过程。如果读回后的值类型不变且内容相等，则称它能完整往返。

`JsonPlusSerializer` 用 msgpack 编码大多数值，并为每个值标注类型标签，例如 `msgpack`、`bytes` 或 `null`。检查点器文档页说明它底层使用 ormsgpack 和 JSON，并且在你主动开启时允许启用 pickle 模式 {{docs oss/python/langgraph/checkpointers}}。[第 5.2 节](#s-checkpointers-and-threads)中 SQLite 文件的每一行都标为 `msgpack`。消息、Pydantic 模型、dataclass 和枚举等已知类型会附带其模块名和类名，以便加载器重新构造实例。

## 读回时发生变化的值 {#s-serialization-of-state-and-what-does-not-round-trip-what-comes-back-changed}

**我们实测了** Mac（10 核、64 GiB 内存的 Apple M1 Max）上使用 `langgraph-checkpoint` 4.3.2 时的 29 个值，每个值测一次。每个值先经过 `dumps_typed` 与 `loads_typed`，再经过 `SqliteSaver` 上的单节点图和 `get_state`。两条路径对每个值给出了完全一致的结果。有 20 个值完整往返：

- `str`、`int`、`float`、`bool`、`None`、`list` 和 `bytes`
- 整数键 `dict`，以及整数元素构成的 `set` 和 `frozenset`
- `Decimal`、`UUID`、`Path`、`date`、`timedelta`，以及 UTC 时区的 `datetime`
- `Enum`、dataclass、Pydantic 模型和 `AIMessage`

有 9 个值在读回时发生了变化，或者根本无法保存。[图](#fig-5-6)对它们进行了归类。

```figure
id: fig-5-6
kind: decision
title: 检查点对九种值的读回结果
claim: 元组与元组集合读回后变成列表，字典子类变成普通字典，时区变成固定偏移，普通类则无法保存.
caption: 每一行代表我们实测中的一个值。先看左侧原始值，再看 get_state 读回的结果。琥珀色行改变了类型，玫瑰红色行在写入检查点前就抛出异常。 From capture/lab/summary/serde-mac.json.
```

| 原始值 | 读回结果 | 值是否相等 |
|---|---|---|
| `(1, 2)` | `[1, 2]`，变为 `list` | 否 |
| `{(1, 2), (3, 4)}` | `[[1, 2], [3, 4]]`，变为 `list` | 否 |
| `frozenset({(1, 2)})` | `[[1, 2]]`，变为 `list` | 否 |
| `defaultdict(list, ...)` | 不带默认工厂的 `dict` | 相等 |
| `Counter("abca")` | 普通 `dict` | 相等 |
| `OrderedDict(...)` | 普通 `dict` | 相等 |
| `Asia/Kolkata` 时区的 `datetime` | 带有固定 `+05:30` 偏移的同一时刻 | 相等 |
| `America/New_York` 时区且 `fold=1` 的 `datetime` | 固定偏移，`fold` 变为 0 | 否 |
| 普通类的实例 | `TypeError: Type is not msgpack serializable: Plain` | 未保存 |

元组集合在重建时失败，加载器直接返回了其原始序列化数据并打出一行日志：

```listing
title: 往返测试输出的日志行
source: capture/lab/T13-serde-mac/04-round-trip-log.txt
lang: text
note: `Point` 和 `Card` 对应的日志行已删节。
---
Could not reconstruct builtins.set from checkpoint (TypeError); returning its serialized data instead.
Could not reconstruct builtins.frozenset from checkpoint (TypeError); returning its serialized data instead.
Deserializing unregistered type __main__.Color from checkpoint. This will be blocked in a future version. Set LANGGRAPH_STRICT_MSGPACK=true to block now, or add to allowed_msgpack_modules to allow explicitly: [('__main__', 'Color')]
…
```

三个仍处于开启状态的 issue 报告了这些情况。Issue #8388 称元组集合读回后会变成 `None` {{issue 8388}}。在固定版本下它变成了嵌套列表。Issue #8184 报告了字典子类问题，issue #8826 报告了时区与 `fold` 问题 {{issue 8184}} {{issue 8826}}。两者在固定版本下均可复现。

退化为固定偏移的 `ZoneInfo` 时间在做相等比较时仍会判等。但跨过下一次夏令时切换后，它的本地时间就会出错。

请只把能完整往返的类型放进状态。时间存成 UTC `datetime`，再单独用字符串保存时区名称。把 `Counter` 或 `defaultdict` 存成普通 `dict`，在节点内部按需重建。用列表代替元组，用嵌套列表代替元组集合。自定义类请改写成 Pydantic 模型或 dataclass。

## 自定义类型与严格 msgpack 模式 {#s-serialization-of-state-and-what-does-not-round-trip-your-own-types-and-strict-msgpack}

上面的日志里还有第二条警告。来自你自己模块的枚举、dataclass 或 Pydantic 模型属于未注册类型。加载器目前仍会构造它们，但警告未来版本将会拦截。设置 `LANGGRAPH_STRICT_MSGPACK=true` 后，加载器会立即拦截并返回原始字段。警告本身也给出了修法：在 `JsonPlusSerializer` 的 `allowed_msgpack_modules` 中列出你的模块和类名。

同一条规则也能防御被篡改的检查点行。检查点行中记录着模块名和类名，加载器会按它导入并实例化该类。

**我们实测了** Mac 上加载器会接受哪些输入，每个用例测一次。测试用的实验类在被构造时会写下一个标记文件。默认配置下，26 个用例中有 5 个构造了该类。其中 2 个是显式开启的 `allowed_json_modules=True` 和 `pickle_fallback=True`，2 个是直接点名该实验类的 msgpack 数据。第 5 个则是我们手工修改了 `SqliteSaver` 的一条检查点行使其指向该类，结果 `get_state` 直接构造了它。开启 `LANGGRAPH_STRICT_MSGPACK=true` 后，只有那两个显式开启的选项构造了该类，而被篡改的检查点行只被读成了一个普通字典。

因此在固定版本下，任何能向检查点表写入一行数据的人，都能让你的进程导入并构造他们指定的任意类。`JsonPlusSerializer` 的文档字符串对此发出了警告 {{code libs/checkpoint/langgraph/checkpoint/serde/jsonplus.py}}。请设置 `LANGGRAPH_STRICT_MSGPACK=true`，显式注册你自己的模块，并且只把检查点数据库的写权限授予运行该图的服务。[第 8.4 节](#s-security-deserialization-store-isolation-approvals-and-mcp-subprocesses)介绍了 `load()` 以及这些案例背后的安全公告。

`PostgresSaver` 使用同一个序列化器，本节未单独重测。`EncryptedSerializer` 以及关于它接受明文行的 issue #8938 将在下一版补充，见[第 8.8 节](#s-limits-at-the-pin-and-what-comes-in-the-next-edition)。

```takeaways
- 只在状态中保留能完整往返的类型：字典、列表、字符串、数字、模型和 dataclass。
- 将时间以 UTC 存储，并把时区名称单独存为字符串。
- 在写入状态前，先把元组、元组集合和字典子类转换掉。
- 设置 `LANGGRAPH_STRICT_MSGPACK=true`，并在 `allowed_msgpack_modules` 中列出你的模块。
- 严格限制检查点数据库的写权限，因为检查点行决定了加载器会实例化哪个类。
```

Sources: capture/out/29-checkpoint-sqlite.txt; capture/lab/summary/serde-mac.json, capture/lab/T13-serde-mac/01-serde-default.jsonl, capture/lab/T13-serde-mac/02-serde-strict-msgpack.jsonl, capture/lab/T13-serde-mac/03-round-trip.jsonl, capture/lab/T13-serde-mac/04-round-trip-log.txt, capture/lab/T13-serde-mac/t13_roundtrip.py; libs/checkpoint/langgraph/checkpoint/serde/jsonplus.py and libs/checkpoint/langgraph/checkpoint/serde/_msgpack.py at langgraph 1.2.22; docs.langchain.com at docs commit 04d4d4a (oss/python/langgraph/checkpointers); GitHub issues langchain-ai/langgraph#8388, #8184, #8826, #8938, and advisories GHSA-g48c-2wqr-h844 and GHSA-fjqc-hq36-qh5p.
