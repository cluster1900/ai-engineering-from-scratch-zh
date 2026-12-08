# مدیریت داده ها

> داده سوخت است. چگونه آن را مدیریت می کنید، تصمیم می گیرد که شما می توانید سریع تر حرکت کنید.

**Type:** Build
**Language:**پیتون
**Prerequisites:** Phase 0, Lesson 01
**Time:** ~45 分钟

## هدف یادگیری
- استفاده از صورت بوسه`datasets`کتابخانه 加载、stream و cache مجموعه داده ها
- در میان قالب های CSV、JSON、Parquet و Arrow  تغییر و توضیح دادن آنها
- استفاده از دانه های تصادفی ثابت 创建可复现的 قطار/تصديق/اختبار تقسیم
- استفاده کنید`.gitignore`、Git LFS یا DVC 管理 مدل های بزرگ و فایل های مجموعه داده

## 问题
هر پروژه ای که از داده ها شروع می شود، باید مجموعه داده ها را پیدا کنید، آنها را دانلود کنید، آنها را در میان فرمت ها تغییر دهید، آنها را برای آموزش و ارزیابی تقسیم کنید، و آنها را برای نسخه بندی انجام دهید، آزمایشات را تکرار کنید. هر بار دست به این کارها کند و آسان است.

## 概念
```mermaid
graph TD
    A["Hugging Face Hub"] --> B["datasets library"]
    B --> C["Load / Stream"]
    C --> D["Local Cache<br/>~/.cache/huggingface/"]
    B --> E["Format Conversion<br/>CSV, JSON, Parquet, Arrow"]
    E --> F["Data Splits<br/>train / val / test"]
    F --> G["Your Training Pipeline"]
```

چهره ای بوسه میگیرم`datasets`کتابخانه برای کار هوش مصنوعی است. روش استاندارد بارگذاری داده ها است.


```figure
s0-data-pipeline
```

## ساختش
### 步骤 1: نصب کتابخانه مجموعه داده ها

```bash
pip install datasets huggingface_hub
```

### 步骤 2: بارگذاری مجموعه داده ها

```python
from datasets import load_dataset

dataset = load_dataset("stanfordnlp/imdb")
print(dataset)
print(dataset["train"][0])
```

این می تواند دانلود IMDB 电影评论数据集.`~/.cache/huggingface/datasets/`‫از زیرنویسش

### مرحله 3: پردازش داده های بزرگ

برخی مجموعه داده ها بسیار بزرگ هستند، نمی توانند به طور کامل به دیسک وارد شوند.

```python
dataset = load_dataset("wikimedia/wikipedia", "20231101.en", split="train", streaming=True)

for i, example in enumerate(dataset):
    print(example["title"])
    if i >= 4:
        break
```

پخش ميکنه بهت يه چيزي ميده`IterableDataset` شما در صفها تا زمان پردازش آنها خواهید بود هر چه مجموعه داده های زیادی باشد، استفاده از حافظه همیشه ثابت است

### 步骤 4: فرمت های مجموعه داده ها

`datasets`با استفاده از Apache Arrow. شما می توانید با توجه به نیاز های لوله به فرمت های دیگر تبدیل کنید.

```python
dataset = load_dataset("stanfordnlp/imdb", split="train")

dataset.to_csv("imdb_train.csv")
dataset.to_json("imdb_train.json")
dataset.to_parquet("imdb_train.parquet")
```

شکل نسبت:

| Format | Size | Read Speed | Best For |
|--------|------|-----------|----------|
| CSV | 大 | 慢 | Human readability、spreadsheets |
| JSON | 大 | 慢 | APIs、nested data |
| Parquet | 小 | 快 | Analytics、columnar queries |
| Arrow | 小 | 最快 | In-memory processing（`datasets` 内部使用的格式） |

对于 AI کار,Parquet بهترین فرمت ذخیره سازی است. arrow است که شما در حافظه استفاده می کنید.

### 步骤 5: تقسیم داده ها

هر پروژه ی ML به سه بخش نیاز دارد:

- **Train**:model از اینجا یاد گرفتن (معمولا 80%)
- **Validation**: شما در روند آموزش پیشرفت را بررسی می کنید (معمولا 10٪)
- **Test**: آموزش 完成后的最终评估 (معمولا 10٪)

برخی مجموعه داده ها قبلا تقسیم شده اند.

```python
dataset = load_dataset("stanfordnlp/imdb", split="train")

split = dataset.train_test_split(test_size=0.2, seed=42)
train_val = split["train"].train_test_split(test_size=0.125, seed=42)

train_ds = train_val["train"]
val_ds = train_val["test"]
test_ds = split["test"]

print(f"Train: {len(train_ds)}, Val: {len(val_ds)}, Test: {len(test_ds)}")
```

始终设置种子以保证复制性―― یک دانه هر بار به طور یکسان تقسیم می شود――

### 步骤 6: دانلود مدل ذخیره سازی

مدل ها یک پرونده بزرگ هستند.`huggingface_hub`کتابخانه 会处理 دانلود و ذخیره سازی

```python
from huggingface_hub import hf_hub_download, snapshot_download

model_path = hf_hub_download(
    repo_id="sentence-transformers/all-MiniLM-L6-v2",
    filename="config.json"
)
print(f"Cached at: {model_path}")

model_dir = snapshot_download("sentence-transformers/all-MiniLM-L6-v2")
print(f"Full model at: {model_dir}")
```

مدل ها تا حالا`~/.cache/huggingface/hub/`                                                                                                                                                                                                                                                              

### مرحله 7: پردازش پرونده های بزرگ

وزن مدل و مجموعه داده های بزرگ نباید وارد git شوند.

**Option A: .gitignore（最简单）**

```
*.bin
*.safetensors
*.pt
*.onnx
data/*.parquet
data/*.csv
models/
```

**Option B: Git LFS（在 git 中跟踪大型文件）**

```bash
git lfs install
git lfs track "*.bin"
git lfs track "*.safetensors"
git add .gitattributes
```

Git LFS در ریپو شما در شاخص های ذخیره سازی ذخیره سازی، می کند و فایل های واقعی را در سرور جداگانه ذخیره می کند.

**Option C: DVC（data version control）**

```bash
pip install dvc
dvc init
dvc add data/training_set.parquet
git add data/training_set.parquet.dvc data/.gitignore
git commit -m "Track training data with DVC"
```

DVC 会创建小型`.dvc`文件,指向你的数据──数据本体存储在S3、GCS或其他远程存储后端中──

| Approach | Complexity | Best For |
|----------|-----------|----------|
| .gitignore | 低 | 个人项目、可重新获取的 downloaded data |
| Git LFS | 中 | 通过 git 共享 model weights 的团队 |
| DVC | 高 | 可复现 experiments、大型 datasets、团队 |

对于本课程,`.gitignore`已经足够了── وقتی نیاز به آزمایشات دقیق در دستگاه های مختلف دارید، دوباره از DVC استفاده کنید──

### 步骤 8: الگوهای ذخیره سازی

**Local storage**适用于小于 ~10GB مجموعه داده ها٬ HF cache 会自动处理٬

**Cloud storage** برای محتوای بزرگتر، یا نیاز به اشتراک گذاری در دستگاه های مختلف:

```python
import os

local_path = os.path.expanduser("~/.cache/huggingface/datasets/")

# s3_path = "s3://my-bucket/datasets/"
# gcs_path = "gs://my-bucket/datasets/"
```

DVC می تواند مستقیماً با S3 و GCS 集成 شود:

```bash
dvc remote add -d myremote s3://my-bucket/dvc-store
dvc push
```

对于本课程,本地存储 足够──云存储会在您的远程GPU实例上进行细节调节时变得相关──

## 本课程使用的数据集

| Dataset | Lessons | Size | What It Teaches |
|---------|---------|------|----------------|
| IMDB | Tokenization、classification | 84 MB | Text classification 基础 |
| WikiText | Language modeling | 181 MB | Next-token prediction |
| SQuAD | QA systems | 35 MB | Question answering、spans |
| Common Crawl (subset) | Embeddings | 不定 | Large-scale text processing |
| MNIST | Vision basics | 21 MB | Image classification fundamentals |
| COCO (subset) | Multimodal | 不定 | Image-text pairs |

شما الان نیازی به دانلود این همه نیست هر فصل توضیح می دهد که چه چیزی نیاز دارد

## استفاده کن
运行 سکریپتی ابزار 验证一切正常:

```bash
python code/data_utils.py
```

این یک مجموعه داده کوچک را دانلود می کند، آن را تبدیل می کند، آن را تقسیم می کند، و خلاصه ای را چاپ می کند.

## تحویلش بده
本课产 出:
- `code/data_utils.py`- قابلیت بارگذاری و ذخیره سازی داده های قابل استفاده
- `outputs/prompt-data-helper.md`- برای انجام ماموریت جستجو برای مجموعه داده مناسب

## تمرین
1. استفاده کنید`mrpc`پیکربندی `glue`مجموعه داده ها,并检查前 5 个例子
2. جریان`c4`مجموعه داده ها،并统计 10 秒内 می توان چند نمونه را پردازش کرد
3. تبدیل یک مجموعه داده به پارکت، اندازه فایل را نسبت به CSV
4. استفاده از دانه های ثابت 创建 70/15/15 قطار/ال/اختبار تقسیم,并验证尺寸

### 提示

**练习 1。**调用 `code/data_utils.py`در وسط`load_and_inspect("glue", "mrpc")`, یا مستقیم调用`load_dataset("glue", "mrpc")`, چاپ`ds["train"][:5]`هر نمونه باید شامل باشد`sentence1``sentence2`و`label`字段。

**练习 2。**像 `stream_dataset`مثل استفاده`streaming=True`DATABET, در چرخه در حال خواندن نمونه, در حال حاضر `time.time()`超开始时间加 10秒时停止── چاپ نمونه تعداد،并运行两次,因为第一次包含连接启动开销──

**练习 3。**像 `convert_format`مثل، استفاده`to_csv`و`to_parquet`保存同一个数据集,再使用 `ls -lh`یا`os.path.getsize`با اون فایل ها مقایسه کن`load_from_parquet`重新加载 پارکت 文件, چک行数是否保持不变──

**练习 4。**ثابت`seed`، استفاده دو بار`train_test_split`: ابتدا 30 درصد را تقسیم کنید، سپس 30 درصد را به نصف تقسیم کنید. طول سه قطعه باید برابر با طول اصلی باشد.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Dataset split | "Training data" | 一个命名 subset（train/val/test），用于 ML lifecycle 的不同阶段 |
| Streaming | "Load it lazily" | 从远程 source 逐行处理 data，而不下载完整 dataset |
| Parquet | "Compressed CSV" | 一种 columnar file format，针对 analytical queries 和 storage efficiency 优化 |
| Arrow | "Fast dataframe" | `datasets` library 内部使用的 in-memory columnar format，用于 zero-copy reads |
| Git LFS | "Git for big files" | 一个 extension，将大型文件存储在 git repo 外，同时在 version control 中保留 pointers |
| DVC | "Git for data" | 一个用于 datasets 和 models 的 version control system，可与 cloud storage 集成 |
| Cache | "Already downloaded" | 之前获取过的 data 的本地副本，默认存储在 ~/.cache/huggingface/ |
