# ویژگی های ذخیره سازی و آموزش  تفاوت خدمات

> یک ویژگی تنها یک تعریف دارد، اما دو روش خواندن دارد. آموزش خواندن ارزش تاریخی هر برچسب زمانی، آنلاین خدمات خواندن آخرین ارزش.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 2，第 08 课（特征工程）、第 13 课（机器学习流水线）、第 15 课（时间序列）和第 19 课（机器学习系统设计）
**Time:** ~100 分钟

## هدف یادگیری

- توضیح معنی ذخیره سازی غیر آنلاین ▌خزنه سازی آنلاین ٬ زمان واقعی٬ رویداد  و TTL و وظایف آنها
- 实现时点正确关联,并 نشان دادن ساده ارتباط چگونه به ارزش آینده کپی در داده های آموزش
- 列出训练服务偏差的四个原因:两条代码路径、特征陈旧、默认值差和时间穿越
-  ساخت مشخصات ثبت نام، اجازه دهید یک بخش تعریف در عین حال برای راه های آموزشی و راه های خدمات استفاده
- در روز گذشته، ویژگی های جدید را پر کنید، بدون خواندن داده های بعد از هر روز
- برای یک جسم و زمان، ویژگی های مربوط به مسیر آموزش در تاریخچه خدمات را مقایسه کنید تا تفاوت را تشخیص دهید

## 问题

یک تیم مدل از دست رفته کاربران را ساخت. هر برچسب نشان می دهد که آیا کاربران در 30 روز بعد از روز استفاده از برچسب خریداری نکرده اند.`user_id`برچسب ها و ویژگی های کاربر را مرتبط با`days_since_last_purchase`訓練一条规则──离线准确率 0.948──

در جریان واقعی، این مدل متفاوت از نسخه قدیمی تر و ساده تر است. جدول ویژگی ها آخرین ارزش هر کاربر را حفظ می کند، زمان آن از روز برچسب ها چند هفته دیر است. یکی از کاربران آخرین خرید را در 115 روز تا 175 روز در حال حاضر 60 روز در حال انجام است. بنابراین ویژگی خود شامل پاسخ است. در عین حال، یک تیم دیگر در سرویس های مختلف منطق محاسبه ویژگی های آنلاین را دوباره نوشت. پنجره 30 روز آنها شامل یک روز است.

این دو دلیل همگی است: آموزش و خدمات آنلاین به دو روش مختلف محاسبه شده است یک ویژگی. این درس از هر بخش ذخیره سازی ویژگی های ساختاری صفر به ترتیب خواهد بود. شما یک نمودار ثبت نام، پر کردن منطق، زمان ارتباط، ذخیره سازی آنلاین TTL را با بررسی انحرافات، و همچنین نمایش با استفاده از ارزش های مشخص، این دو نقص را نشان می دهد.

## 概念

### دو تا از یک ویژگی

آموزش و خدمات آنلاین در خصوصیت درخواست شکل متفاوت:

| 属性 | 训练（离线） | 服务（在线） |
|---|---|---|
| 问题 | “一千万个（实体，时间）组合各自对应的值是什么？” | “这个实体现在的值是什么？” |
| 时间 | 过去的多个时点 | 当前 |
| 数据量 | 每个任务数百万行 | 每次请求一行 |
| 延迟 | 可以接受数分钟 | 几毫秒 |
| 存储 | 离线存储：在列式文件或数据仓库中保存带时间戳的完整历史 | 在线存储：在键值数据库中保存每个实体的最新值 |

ویژگی های ذخیره سازی بر اساس یک گروه از ویژگی ها تعریف شده پر کردن این دو نوع ذخیره سازی.

```mermaid
flowchart LR
    R[Raw events] --> D[Feature definitions<br/>in the registry]
    D --> O[Offline store<br/>history with timestamps]
    O --> J[Point-in-time join<br/>with labels]
    J --> T[Training set]
    O --> M[Materialize]
    M --> N[Online store<br/>latest value per entity]
    N --> S[Serving request]
    S --> L[Logged features]
    L --> K[Skew check]
    J --> K
```

### 实体、时间 与 TTL

هر یک از ویژگی ها می تواند با چهار اصطلاح توصیف شود:

- **实体（Entity）。**ویژگی هایی که نشان می دهد کلید های یک عنصر، به عنوان مثال`user_id`یا`card_id`
- **事件时间戳（Event timestamp）。**زمان تاسیس این ارزش. تا 14 روز، زمان وقوع این اتفاق.
- **创建时间戳（Created timestamp）。**زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان ایجاد آن برای زمان فعلی. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان اجرا. زمان نوشتن این رویداد. زمان نوشتن این رویداد. زمان اجرا. زمان اجرا. زمان نوشتن. زمان نوشتن. زمان نوشتن. زمان نوشتن. زمان نوشتن. زمان نوشتن. زمان نوشتن. زمان نوشتن. زمان نوشتن. زمان نوشتن. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان اجرا. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان. زمان.
- **TTL（time to live，生存时间）。**值 اجازه رسیدن به حداکثر سن ⋅ بیش از ارزش TTL به عنوان غیاب دیده می شود، بنابراین خواننده ها از ارزش默认 استفاده می کنند.

具有相同实体、数据源和 TTL的一组特征,通常称为特征视图(特征视图) 

### 时点正确的关联

یک صف آموزش داده ها باید برچسب ها و ویژگی های موجود در زمان برچسب ها را با هم جویی کنند.

1. 找到同一实体的特征行程
2. فقط زمان نگه داشتن رویداد  نه دیر تر از زمان برچسب 
3. تازه ترين خطي از اينها رو بردار
4. اگر زمان تگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگگ

در زیر نشان دادن یک کاربر ٬ 16 天 ٬ و همچنین ویژگی های تولید شده در هفته:

| 特征行日期 | `purchases_30d` | 时点关联 | 仅按 `user_id` 进行朴素关联 |
|---|---|---|---|
| 7 | 4 | | |
| 14 | 3 | 选中 | |
| 21 | 1 | 未来 | |
| 28 | 0 | 未来 | 选中 |

برچسب باید تعیین کند که آیا کاربر در 17 تا 46 روز هر گونه کالا را خریداری کرده است یا خیر. در 28 روز، این تعداد از روزهای بعد از روز برچسب را محاسبه کرده است. تعداد خرید را نشان می دهد که 0 است. این به این دلیل است که کاربر خرید را متوقف کرده است. این اتفاق می افتد که در اندازه گیری برچسب اتفاق افتاده است.

时间序列 一课按时间分数据,也是由于同样的原因──时点关联将这一条例应用于每一行,而不是只是一个分时点──

### علت تفاوت آموزش و خدمات

قوانین یادگیری ماشین گوگل تفاوت خدمات را به تفاوت عملکرد در زمان آموزش و در زمان خدمات آنلاین تعریف می کند و سه دلیل را ذکر می کند: دو نوع جریان جریان داده پردازش متفاوت است.

| 原因 | 发生的情况 | 演示中的例子 |
|---|---|---|
| 两条代码路径 | 训练与服务使用不同代码计算特征 | 服务窗口包含 `now - 30` 这一天，训练窗口却不包含 |
| 特征陈旧 | 服务读取的值与训练所用值的年龄不同 | 训练读取每周快照，而新服务计算实时的新值 |
| 默认值不同 | 两条路径对缺失值的填充方式不同 | 对“尚未购买”，训练使用 365，服务使用 -1 |
| 时间穿越 | 训练读取了标签时刻之后的值 | 朴素关联为每个标签读取最新快照 |

در قانون 32 قانون یک دستور، هرچه امکان پذیر است، کد را بین جریان های آموزشی و جریان های خدمات تکرار کنید.

### ویژگی های ثبت نام

فهرست ثبت نام یک فهرست تعریف شده از ویژگی ها است. هر کادر شامل نام، موجود، منبع داده، تغییر، پنجره، ارزش پیش فرض، TTL، مسئول، نسخه و توصیف است.

دو قاعده می تواند امنیت آن را تضمین کند:

- 两条路径都从注册表读取定义――任何服务都不能自维护变换逻辑的副本――
- 修改定义时创建新版本──旧版本继续保留,让旧模型仍然可以使用训练时的特征──

### 回填

ویژگی جدید هیچ تاریخ ندارد، اما تمرین نیاز به آن در هر تاریخ نشان ارزش لحظه است.

هزینه محاسبه ی پر کردن با افزایش ضرب و ضرب تعداد جسم و تعداد تاریخها٬ همچنین ممکن است منجر به انتشار پنهان شود: پر کردن امروز انجام شده اگرچه در زمان رویداد قبلی نوشته شده است٬ اما ممکن است داده های دیر شده یا داده های اصلاح شده را بخواند٬٬ همچنین می توان زمان دقیق را بررسی کرد که آیا زمان ایجاد شده٬ یا دیر تر از زمان برچسب گذاری٬٬

### 检测偏差

همچنین قانون ماده 29 این دستورالعمل، ویژگی هایی را که در هنگام استفاده از خدمات ثبت می شود، و برای آموزش استفاده می کند. حتی اگر تعداد کمی نمونه ثبت شود، همچنین می تواند مطابقت را بررسی کند.

为了定位原因,比较以下三组结果:

1. در محفظه آنلاین نتایج خواندن و تمرین مرتبط با نتایج.
2. 实时重新计算的结果与训练相关结果――
3. ۲. راه کد و نتایج محاسبه مجدد در زمان واقعی.

```figure
mlprod-pit-join
```

## 动手构建

`code/main.py`در میان کد ها فقط با استفاده از استاندارد استفاده می شود. زمان به تعداد زیادی روز نشان می دهد.

### مرحله 1: ویژگی تعریف شده و ثبت شده

`FeatureDefinition`将变换表示为数据:聚合方式、窗口和默认值──其`compute`方法 قطعاً نمی شود `as_of`بعد از اون اتفاق

```python
@dataclass(frozen=True)
class FeatureDefinition:
    name: str
    entity: str
    aggregate: str
    window_days: int | None
    default: float
    version: int = 1
    owner: str = "growth-team"
    description: str = ""

    def compute(self, events: list[Event], as_of: int) -> float:
        visible = [e for e in events if e.day <= as_of]
        if self.window_days is not None:
            visible = [e for e in visible if e.day > as_of - self.window_days]
        if self.aggregate == "count":
            return float(len(visible))
        if self.aggregate == "sum":
            return round(sum(e.amount for e in visible), 2)
        if self.aggregate == "days_since_last":
            return float(as_of - max(e.day for e in visible)) if visible else self.default
        raise ValueError(f"unknown aggregate {self.aggregate!r}")
```

`FeatureRegistry.register`اجازه می دهد تا دوباره ثبت نام به همان تعریف، اما نام و نسخه را رد می کند، اما تعریف های متفاوتی دارد.`fill_defaults`برای دو راه، عدم وجود ارزش مشابهی را ارائه می دهد.

模型通过 `spend_30d@1`اینجور تعریف ثابت است.`compute`و`fill_defaults`会解析引用,不含 `@`名称会读取最新版本──带有 `@`اما هيچ نسخه اي از اين متن وجود نداره`ValueError`، بنابراین اشتباه در نوشتن به تازگی بدون هشدار خوانده نمی شود. این اقتباس نیز کلید هر خط ذخیره سازی است. بنابراین ، ذخیره سازی آنلاین و خدمات خواندن با استفاده از تعریف ثابت هستند.

### مرحله 2: ذخیره سازی

```python
def backfill(registry: FeatureRegistry, names: list[str], events: list[Event], days: list[int]) -> list[FeatureRow]:
    rows = []
    for entity, entity_events in sorted(group_events(events).items()):
        for day in days:
            rows.append(FeatureRow(entity, day, registry.compute(names, entity_events, day)))
    return rows
```

演示为 299 用户在 25 个快照日回填三个特征,共生成 7475 行──

### 步骤 3: 时点关联

برای هر علامت،`bisect_right`找到标签日当天或之前的最后一行.

```python
def point_in_time_join(labels: list[LabelRow], rows: list[FeatureRow], ttl_days: int | None = None) -> list[JoinedRow]:
    by_entity: dict[str, list[FeatureRow]] = defaultdict(list)
    for row in rows:
        by_entity[row.entity].append(row)
    days_index = {}
    for entity, entity_rows in by_entity.items():
        entity_rows.sort(key=lambda r: r.day)
        days_index[entity] = [r.day for r in entity_rows]
    joined = []
    for label in labels:
        days = days_index.get(label.entity, [])
        pos = bisect.bisect_right(days, label.day) - 1
        match = by_entity[label.entity][pos] if pos >= 0 else None
        if match is not None and ttl_days is not None and label.day - match.day > ttl_days:
            match = None
        joined.append(JoinedRow(
            label.entity, label.day, label.label,
            match.day if match else None, match.values if match else None,
        ))
    return joined
```

### مرحله 4: اندازه گیری ساده ارتباط ایجاد از انتشار

`naive_latest_join`فقط به لحاظ مربوط به جسم، بنابراین برای هر برچسب به آخرین خط برگردید. نمایش در شماره 100、120 و 140، برچسب های ساخت و ساز را ارائه دهید و یک قانون ویژگی های منحصر به فرد را در هر مجموعه آموزشی طراحی کنید. سپس از ویژگی های صحیح استفاده کنید، در شماره 145، دو قانون را در برچسب تست کنید:

```console
  naive join used a snapshot from after the label day for 100% of rows
  offline accuracy, naive join: 0.948 (rule: idle > 53 days)
  offline accuracy, PIT join:   0.893 (rule: idle > 19 days)
  accuracy on day 145, trained with naive join: 0.763
  accuracy on day 145, trained with PIT join:   0.876
```

عملکرد غیر متصل به اینترنت بهتر است: 0.948 به 0.893 ...... اما در داده های جدید کمتر: 0.763 به 0.876 ...... ویژگی های انتشار به خوبی خواهد بود                                                                                                                                                                                                                                            

### مرحله 5: ذخیره سازی آنلاین و تجسم

در حال ذخیره سازی آنلاین برای هر موجود یک خط را حفظ می کند و از عبور از خط TTL انکار می کند.`materialize`فقط نوشتن روز و روز در زمان انجام وظیفه

```python
class OnlineStore:
    def __init__(self, ttl_days: int):
        self.ttl_days = ttl_days
        self._latest: dict[str, FeatureRow] = {}

    def write(self, row: FeatureRow) -> None:
        current = self._latest.get(row.entity)
        if current is None or row.day >= current.day:
            self._latest[row.entity] = row

    def read(self, entity: str, now: int) -> dict[str, float] | None:
        row = self._latest.get(entity)
        if row is None or row.day > now or now - row.day > self.ttl_days:
            return None
        return dict(row.values)
```

TTL برای 10 天时, 145 天的读取会返回 140 天的行. اگر هیچ گونه تجسم جدید وجود نداشته باشد, 160 天的读取会返回默认值, چون این行 دارای 20 天的历史.

### مرحله 6: بررسی تفاوت

`detect_skew`مقایسه دو تا`(entity, day)`برای کلید مشاهده، آن را گزارش نسبت نابرابری هر ویژگی و متوسط تفاوت مطلق، زمانی که بیش از یک درصد از ارزش متفاوت است نشان دادن این ویژگی. اگر کلید دو دیدگاه متفاوت است یا هیچ کلید، آن را تحریک می کند.`ValueError`◊ درخواست عدم وجود ممکن است تفاوت را پنهان کند، اما بدون درخواست بررسی نمی تواند هیچ مشکلی را توضیح دهد.

```python
def detect_skew(
    training: dict[tuple[str, int], dict[str, float]],
    serving: dict[tuple[str, int], dict[str, float]],
    features: list[str],
    tolerance: float = 1e-6,
    max_mismatch_rate: float = 0.01,
) -> list[SkewReport]:
    if set(training) != set(serving):
        raise ValueError(f"{len(set(training) ^ set(serving))} keys are in only one view: log and compare the same requests")
    if not training:
        raise ValueError("no requests to compare")
    keys = sorted(training)
    reports = []
    for feature in features:
        diffs = [abs(training[k][feature] - serving[k][feature]) for k in keys]
        mismatches = sum(1 for d in diffs if d > tolerance)
        rate = mismatches / len(keys)
        mean_diff = sum(diffs) / len(keys)
        reports.append(SkewReport(feature, len(keys), rate, mean_diff, rate > max_mismatch_rate))
    return reports
```

演示记录 第141 تا 第150 天的请求,并运行概念部分介绍的三组比较――请求池中包含20 کاربر جدید بدون سابقه――

```bash
python3 code/main.py
```

```console
=== Skew checks on 383 logged requests, days 141 to 150 ===
  online store read  vs  training join (one definition, same snapshots)
    ok   days_since_last_purchase   mismatch   0.0%  mean |diff|    0.00
    ok   purchases_30d              mismatch   0.0%  mean |diff|    0.00
    ok   spend_30d                  mismatch   0.0%  mean |diff|    0.00
  fresh compute      vs  training join (staleness only)
    SKEW days_since_last_purchase   mismatch  83.0%  mean |diff|    2.77
    SKEW purchases_30d              mismatch  30.5%  mean |diff|    0.38
    SKEW spend_30d                  mismatch  37.1%  mean |diff|   16.77
  second code path   vs  fresh compute (code differences only)
    SKEW days_since_last_purchase   mismatch   5.5%  mean |diff|   20.07
    SKEW purchases_30d              mismatch  12.5%  mean |diff|    0.13
    SKEW spend_30d                  mismatch  12.5%  mean |diff|    5.09
```

بعد از این سه تا قسمت رو بخونید:

- **同一定义、相同快照。**در محفظه آنلاین و آموزش ارتباط با خواندن یک خط متمایز سازی است، بنابراین تفاوت صفر است.
- **陈旧性。**در اکثر درخواست ها، ارزش محاسبه واقعی با هر روز سریع متفاوت است.
- **代码差异。**راه کد دوم در 12.5% از پنجره ها متفاوت است، زیرا پنجره های آن شامل یک روز است.`days_since_last_purchase`بالا تفاوت ایجاد می کند، اما تفاوت بسیار بزرگ: ۱ تا ۳۶۵

## استفاده از ابزار موجود

جشن یک منبع باز است. از هر بخش از تحقق، در جشن می توان در مورد موارد زیر را پیدا کرد:

| 从零实现 | Feast |
|---|---|
| `FeatureDefinition`、`FeatureRegistry` | 特征仓库中的 `Entity`、`FeatureView` 和 `Field`，通过 `feast apply` 注册 |
| `FeatureRow` 历史记录 | 离线存储，例如基于 Parquet 文件的 `FileSource` 或数据仓库表 |
| 带 TTL 的 `point_in_time_join` | `store.get_historical_features(entity_df=..., features=[...])` |
| `materialize` | `feast materialize-incremental <end time>` |
| `OnlineStore.read` | `store.get_online_features(features=[...], entity_rows=[...])` |
| 创建时间戳检查 | 数据源上的 `created_timestamp_column` 和 `filter_by_created_timestamp=True` |

定义如下──这些代码遵循节日快速入门指南,运行本课不需要它们──

```python
from datetime import timedelta

from feast import Entity, FeatureView, Field, FileSource
from feast.types import Float32, Int64

user = Entity(name="user", join_keys=["user_id"])

user_activity_source = FileSource(
    name="user_activity_source",
    path="data/user_activity.parquet",
    timestamp_field="event_timestamp",
    created_timestamp_column="created",
)

user_activity = FeatureView(
    name="user_activity",
    entities=[user],
    ttl=timedelta(days=10),
    schema=[
        Field(name="purchases_30d", dtype=Int64),
        Field(name="spend_30d", dtype=Float32),
        Field(name="days_since_last_purchase", dtype=Int64),
    ],
    source=user_activity_source,
)
```

سپس، آموزش و خدمات آنلاین در یک ویژگی:

```python
from feast import FeatureStore

store = FeatureStore(repo_path=".")

training_df = store.get_historical_features(
    entity_df=labels_df,
    features=["user_activity:purchases_30d", "user_activity:days_since_last_purchase"],
    filter_by_created_timestamp=True,
).to_df()

online = store.get_online_features(
    features=["user_activity:purchases_30d", "user_activity:days_since_last_purchase"],
    entity_rows=[{"user_id": 42}],
).to_dict()
```

`labels_df`برای هر برچسب نگهدارید یک خط، شامل`user_id``event_timestamp`و برچسب ها:  Feast 文档指出,TTL نسبت به هر زمان در چارچوب داده های فیزیکی, نه زمان جستجو.`point_in_time_join` 中的 TTL 检查一致──同一页还介绍了 `filter_by_created_timestamp=True`این می تواند از انتشار مجدد ارزش به داده های آموزش جلوگیری کند. همه مخزن های غیر آنلاین این گزینه را پشتیبانی نمی کنند.

Tecton、Hopsworks 和 ویژگی های ذخیره سازی در پلتفرم یادگیری ماشین آلات ابر بزرگ، همچنین از الگوهای جداسازی آنلاین و آنلاین استفاده می شود.

## 交付成果

本课产 出 `outputs/skill-feature-skew-audit.md` مهارت های معاینه ی ویژگی های زمان عبور و آموزش در جریان آب  تفاوت خدمات، بررسی منطقی مرتبط  تعریف  ارزش های پیش فرض  تازه بودن داده های هر مسیر و همچنین تاریخچه مورد نیاز برای بررسی تفاوت

## تمرین

1. 将快照间隔从 7 天改为 1 天――再运行陈旧性比较,并解释结果――
2. به عنوان TTL 设为3天──统计有多少训行失去了特征、转而使用默认值──
3. برای`FeatureRow`添加创建日期──让关联忽略标签日后写入的行──
4. .`spend_7d`ثبت نام کنید`spend_30d`نسخه 2... دوباره پرش کنید، و از ثبت نام دو نسخه چاپ کنید.
5. 修复 `legacy_serving_features`, تا اینکه گروه سوم از بازرسی تفاوت ها از طریق...

## 关键术语

| 术语 | 常见说法 | 实际含义 |
|------|----------------|----------------------|
| 特征存储 | “存特征的数据库” | 根据同一组定义计算特征，并同时提供给训练与在线服务的系统 |
| 离线存储 | “训练数据” | 带事件时间戳的完整特征历史，由训练任务和回填任务读取 |
| 在线存储 | “特征缓存” | 每个实体的最新值，供服务路径以毫秒级延迟读取 |
| 实体 | “ID” | 特征所描述对象的键，例如用户或银行卡 |
| 事件时间戳 | “何时发生” | 特征值成立的时刻 |
| 时点关联 | “截至某时刻的关联” | 为每个标签匹配标签时刻当天或之前的最新特征行 |
| TTL | “有效期” | 特征值在被读取方视为缺失之前允许达到的最大年龄 |
| 物化 | “同步到线上” | 将最新特征值从离线存储复制到在线存储的任务 |
| 回填 | “计算历史” | 在过去的日期执行特征定义，以生成其历史记录 |
| 训练—服务偏差 | “离线时明明有效” | 训练与在线服务中的特征或行为差异 |

## 延伸阅读

- [Feast：时点关联](https://docs.feast.dev/getting-started/concepts/point-in-time-joins):TTL 语义与创建时间过
- [Feast 文档](https://docs.feast.dev/): ویژگی های نظارو
- [Google：《机器学习规则》](https://developers.google.com/machine-learning/guides/rules-of-ml): ماده 29 تا ماده 37 条 آموزش  قوانین تفاوت خدمات
- [Breck 等：《机器学习的数据验证》（SysML 2019）](https://research.google/pubs/data-validation-for-machine-learning/): Google's Data Verification, شامل آموزش خدمات متمایز
- [TensorFlow Data Validation 指南](https://www.tensorflow.org/tfx/guide/tfdv): مدل چک ٬ انحراف چک و漂移 چک
- [Sculley 等：《机器学习系统中隐藏的技术债》（NeurIPS 2015）](https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html): مدل اطراف داده ها وابسته به جریان های تکنولوژی
