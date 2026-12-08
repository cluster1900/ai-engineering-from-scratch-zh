# خطوط لوله ML

> مدل محصول نیست. پایپ لاین فقط است. پایپ لاین از داده های خام تا پیش بینی های پیاده سازی شده را پوشش می دهد.

**Type:** Build
**Language:**پیتون
**Prerequisites:** Phase 2, Lesson 12 (Hyperparameter Tuning)
**Time:** ~120 minutes

## هدف یادگیری
- از صفر ساخت یک لوله ML، به عنوان فرض، مقیاس بندی، کدگذاری و آموزش مدل 串联 به یک شی واحد قابل تکرار
- شناسایی دزدیدن داده ها  منظر،并 توضیح پایپ لاین  چگونه فقط در آموزش داده ها را عبور کنید 上拟合变压器 防止泄漏
-  ساخت یک کالمترانسفارمر، برای ویژگی های عددی و دسته بندی  کاربرد فراری های مختلف
- 实现 سریال سازی خط لوله، و اثبات یک خط لوله آماده در آموزش و تولید نتایج یکسانی ایجاد می کند

## 问题
شما یک دفترچه دارید: آن را بارگذاری داده، با استفاده از میانگین  پر کردن ارزش های گمشده، کوچک کردن ویژگی ها، آموزش مدل، و چاپ دقت.

یک ماه بعد، کسی دوباره مدل آموزش داده، اما نتایج متفاوتی بدست آورد. متوسط در مجموعه داده های کامل شامل داده های آزمایش قرار دارد. درآمدهای مقیاس بندی، ذخیره نشده است، بنابراین نتیجه گیری با استفاده از آمار مختلف، کد مهندسی ویژگی ها در آموزش و ارائه، بین دو نسخه به تدریج تفاوت ایجاد می کند. یک کالم دسته ای در تولید، یک کدگر از ارزش جدید دیده نشده، ظاهر شد.

این ها فرضیه ای نیستند. اینها رایج ترین دلایل شکست سیستم های ML در تولید هستند.

## 概念
### خط لوله چیست

لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی لوله ی

```mermaid
flowchart LR
    A[Raw Data] --> B[Impute Missing Values]
    B --> C[Scale Numeric Features]
    C --> D[Encode Categoricals]
    D --> E[Train Model]
    E --> F[Prediction]
```

خط لوله:
- تحولات فقط در داده های آموزش بالا拟合(无泄漏)
- در این فرقه ، تغییرات کاملاً مشابهی را اعمال می کند
- کل این اشیاء می توانند به عنوان یک آرتیفاکت سریال شوند
- اعتبارسنجی در هر قسمت از خط لوله، جلوگیری از تخلیه جزئی

### اطلاعات: قاتل خاموش

در زمان آموزش آلودگی اطلاعات در مجموعه آزمایشات یا در آینده، پایش داده ها ممکن است از رایج ترین اشکال انتشار جلوگیری کند.

**Leaky（错误）：**
```python
X = df.drop("target", axis=1)
y = df["target"]

scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

X_train, X_test = X_scaled[:800], X_scaled[800:]
y_train, y_test = y[:800], y[800:]
```

مقیاس کننده به داده های آزمایش نگاه کرد. متوسط و انحراف استاندارد شامل نمونه های آزمایش شده است.

**Correct：**
```python
X_train, X_test = X[:800], X[800:]

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)
```

استفاده از لوله ای 时,你不需要专门思考这个问题―― لوله ای 会自动处理――

### لوله لوله

sklearn `Pipeline`ميتونيم يه محول و يه محاسب رو پيدا کنيم`.fit()``.predict()`و`.score()`، به ترتیب استفاده از همه مراحل

```python
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

pipe = Pipeline([
    ("scaler", StandardScaler()),
    ("model", LogisticRegression()),
])

pipe.fit(X_train, y_train)
predictions = pipe.predict(X_test)
```

وقتی که میخواستی`pipe.fit(X_train, y_train)`时:
1. Scaler در X_train 上调用 `fit_transform`
2. مدل در مقیاس X_train 上调用 `fit`

وقتی که میخواستی`pipe.predict(X_test)`时:
1. Scaler در X_test 上调用 `transform`(不是 fit_transform)
2. مدل در مقیاس X_test 上调用 `predict`

در فرآیند نصب، هرگز داده های تست را نمی بینید.

### ستونترانسفارمر:不同列使用不同管道

مجموعه داده های واقعی هم زمان شامل ستون های عددی و دسته بندی هستند، آنها نیاز به پردازش قبلی متفاوت دارند.`ColumnTransformer`مسئول رسیدگی به این وضعیت

```python
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.impute import SimpleImputer

numeric_pipe = Pipeline([
    ("impute", SimpleImputer(strategy="median")),
    ("scale", StandardScaler()),
])

categorical_pipe = Pipeline([
    ("impute", SimpleImputer(strategy="most_frequent")),
    ("encode", OneHotEncoder(handle_unknown="ignore")),
])

preprocessor = ColumnTransformer([
    ("num", numeric_pipe, ["age", "income", "score"]),
    ("cat", categorical_pipe, ["city", "gender", "plan"]),
])

full_pipeline = Pipeline([
    ("preprocess", preprocessor),
    ("model", GradientBoostingClassifier()),
])
```

OneHotEncoder 中的 `handle_unknown="ignore"`برای تولید 至关重要── هنگامی که یک دسته جدید (مثلاً مدل هایی که هرگز دیده نشده اند) ظاهر می شود، یک ویکتور کامل صفر تولید می کند، نه یک سقوط مستقیم.

### ردیابی آزمایش

لوله کشی  اجازه آموزش قابل تکرار است، اما شما همچنین نیاز به ردیابی آزمایشات  بین اتفاق افتاده: با استفاده از چه فرامیترها ٬ کدام نسخه مجموعه داده ها ٬ متریک ها ٬ چیست٬ کدام کد اجرا می شود٬

**MLflow**رایج ترین راه حل های منبع باز:

```python
import mlflow

with mlflow.start_run():
    mlflow.log_param("max_depth", 5)
    mlflow.log_param("n_estimators", 100)
    mlflow.log_param("learning_rate", 0.1)

    pipe.fit(X_train, y_train)
    accuracy = pipe.score(X_test, y_test)

    mlflow.log_metric("accuracy", accuracy)
    mlflow.sklearn.log_model(pipe, "model")
```

هر بار اجرا می شود، پارامترها، متریکها، آثار و مدل های کامل را ثبت می کند. شما می توانید اجراها را مقایسه کنید، آزمایشات هر گونه را تکرار کنید، و نسخه هر گونه مدل را در اختیار داشته باشید.

**Weights & Biases (wandb)**提供相同功能,并带有主机仪表板:

```python
import wandb

wandb.init(project="my-pipeline")
wandb.config.update({"max_depth": 5, "n_estimators": 100})

pipe.fit(X_train, y_train)
accuracy = pipe.score(X_test, y_test)

wandb.log({"accuracy": accuracy})
```

### نسخه سازی مدل

完成 آزمایش ردیابی 之后, شما نیاز به مدیریت نسخه های مدل دارید. کدام مدل در تولید است؟ کدام مدل در مرحله است؟ کدام مدل در هفته استفاده می شود؟

MLflow's Model Registry 提供:
- **Version tracking:**هر مدل که نگهداري ميکنه يه شماره نسخه داره
- **Stage transitions:**"استجاره" ٬ "پروژکتور"٬ "آرشیو شده"
- **Approval workflow:**مدل ها باید به طور مشخص به تولید ارتقا یابند
- **Rollback:**立即切回 قبلی

### نسخه سازی داده ها با DVC

代码用 git انجام نسخه بندی. DATA نیز باید نسخه شده باشد، اما git 无法处理大文件.

```
dvc init
dvc add data/training.csv
git add data/training.csv.dvc data/.gitignore
git commit -m "Track training data"
dvc push
```

DVC می تواند ذخیره داده های واقعی را در ذخیره سازی از راه دور (S3、GCS、Azure) ذخیره کند و یک مقدار بسیار کوچک را در Git نگه دارد.`.dvc`وقتي که از حسابي خارج شدي،`dvc checkout`به اطلاعات دقیق که در آن زمان استفاده میکردیم، بازمی گردیم.

این بدان معنی است که هر یک از آنها هم زمان کد و داده ها را ثابت می کند.

### آزمایش های قابل تکرار

یک آزمایش قابل تکرار به چهار چیز نیاز دارد:

1. **Fixed random seeds:**برای نمپی٬ تصادفی و چارچوب٬ مشعل٬ مهارت
2. **Pinned dependencies:**استفاده کنید با نسخه دقیق از requirements.txt یا poetry.lock
3. **Versioned data:**استفاده از DVC یا ابزار مشابه
4. **Config files:**تمام پارامتر هاي هايپرامتر ها در سيستم قرار ميده و نه در سيستم سخت

```python
import numpy as np
import random

def set_seed(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    try:
        import torch
        torch.manual_seed(seed)
        torch.cuda.manual_seed_all(seed)
        torch.backends.cudnn.deterministic = True
    except ImportError:
        pass
```

### از نوتیب تا تولید

```mermaid
flowchart TD
    A[Jupyter Notebook] --> B[Extract functions]
    B --> C[Build Pipeline object]
    C --> D[Add config file for hyperparameters]
    D --> E[Add experiment tracking]
    E --> F[Add data validation]
    F --> G[Add tests]
    G --> H[Package for deployment]

    style A fill:#fdd,stroke:#333
    style H fill:#dfd,stroke:#333
```

典型演进过程:

1. **Notebook exploration:**آزمایشات سریع٬ تجسمات٬ ایده های ویژگی
2. **Extract functions:**پیش پردازش، مهندسی ویژگی ها، ارزیابی، انتقال به ماژول ها
3. **Build Pipeline:**将 تحولات 串联成 sklearn پایپ لاین یا کلاس سفارشی
4. **Config management:**تمام پارامترهای هیپرامیتر را به پیکربندی YAML/JSON منتقل کنید
5. **Experiment tracking:**添加 MLflow یا چوبی سازی
6. **Data validation:**در آموزش پیش بررسی طرح ها و توزیع ها و الگوهای ارزش های گمشده
7. **Tests:**برای ترانسفورماتورها  ویرایش تست های واحد، برای کامل لوله  ویرایش تست های ادغام
8. **Deployment:**سریالیز کردن پائپ لاین، با API ((FastAPI、Flask)封装،并 containerize

### اشتباهات معمول لوله کشی

| Mistake | Why it is bad | Fix |
|---------|-------------|-----|
| 在 splitting 前对完整数据 fitting | Data leakage | 使用带 cross_val_score 的 Pipeline |
| 在 Pipeline 外做 feature engineering | Train 与 serve 时 transforms 不一致 | 把所有 transforms 放入 Pipeline |
| 不处理 unknown categories | Production 中出现新值会崩溃 | OneHotEncoder(handle_unknown="ignore") |
| Hardcoded column names | schema 变化时会出错 | 从 config 使用 column name lists |
| 没有 data validation | bad data 会导致悄无声息的错误 predictions | 在 prediction 前添加 schema checks |
| Training/serving skew | 模型在 prod 中看到不同 features | training 和 serving 共用一个 Pipeline 对象 |


```figure
f3-pipeline-flow
```

## ساختش
`code/pipeline.py`در میان کد از صفر یک خط لوله کامل ML را ساخت:

### مرحله 1: ترانسفورماتور سفارشی

```python
class CustomTransformer:
    def __init__(self):
        self.means = None
        self.stds = None

    def fit(self, X):
        self.means = np.mean(X, axis=0)
        self.stds = np.std(X, axis=0)
        self.stds[self.stds == 0] = 1.0
        return self

    def transform(self, X):
        return (X - self.means) / self.stds

    def fit_transform(self, X):
        return self.fit(X).transform(X)
```

### مرحله 2: از صفر ساخت خط لوله

```python
class PipelineFromScratch:
    def __init__(self, steps):
        self.steps = steps

    def fit(self, X, y=None):
        X_current = X.copy()
        for name, step in self.steps[:-1]:
            X_current = step.fit_transform(X_current)
        name, model = self.steps[-1]
        model.fit(X_current, y)
        return self

    def predict(self, X):
        X_current = X.copy()
        for name, step in self.steps[:-1]:
            X_current = step.transform(X_current)
        name, model = self.steps[-1]
        return model.predict(X_current)
```

### مرحله 3: استفاده از خط لوله  انجام اعتبارسنجی

代码演示了使用管道的交叉验证 如何防止数据泄漏:scaler 会分别在每个折的训练数据上合――

### 第4 步: استفاده از کامل تولید لوله

يه خط لوله کامل، شامل`ColumnTransformer`、多条 مسیرهای پیش پردازش 和一个模型,并使用正确的交叉验证与实验记录 进行训练――

## تحویلش بده
本课产 出:
- `outputs/prompt-ml-pipeline.md`-- با استفاده از مهارت ساخت و تنظیم لوله های ML
- `code/pipeline.py`-- یک خط لوله کامل از نو به فروش رسانی

## تمرین
1.  ساختن یک خط لوله، پردازش شامل 3 ستون عددی و 2 ستون دسته بندی داده های مجموعه ای است.`ColumnTransformer`برای اعداد  کاربرد فرضیه میانگین + مقیاس بندی، برای دسته بندی ها  کاربرد فرضیه بیشتر + کدگذاری یک بار استفاده کنید。 استفاده از 5 بار اعتبارسنجی  تمرین کنید。

2. 故意引入数据泄漏:在分开前对完整数据集 fit scaler──比较                                                                                                                                                                                                                                                    

3. استفاده کنید`joblib.dump`سریالیز کنید Your's Pipeline. در یک کتاب جداگانه در یک کتاب جدید، آن را در حال اجرا و پیش بینی شده است.

4. به پایپ لاین  اضافه کردن یک ترانسفورماتور سفارشی، برای دو ستون عددی مهم  ایجاد ویژگی های چندگانه  درجه 2)  باید در کدام موقعیت پایپ لاین قرار گیرد؟

5. برای لوله کشی  تنظیم ردیابی جریان ML。 استفاده از پارامترهای مختلف 运行 5 بار آزمایشات。 استفاده از UI جریان ML(`mlflow ui`) مقایسه اجرا،并选择最佳模型――

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Pipeline | "Chain of transforms + model" | 一组有序的已拟合 transformers 和一个模型，作为一个整体应用以防止泄漏 |
| Data leakage | "Test info leaked into training" | 使用 training set 之外的信息构建模型，从而夸大 performance estimates |
| ColumnTransformer | "Different preprocessing per column" | 对不同列子集应用不同 Pipelines，并合并结果 |
| Experiment tracking | "Logging your runs" | 为每次 training run 记录 parameters、metrics、artifacts 和 code versions |
| MLflow | "Track and deploy models" | 用于 experiment tracking、model registry 和 deployment 的 open-source platform |
| DVC | "Git for data" | 面向 large data files 的 version control system，在 git 中存储 hashes，在 remote storage 中存储数据 |
| Model registry | "Model version catalog" | 使用 stage labels（staging、production、archived）追踪 model versions 的系统 |
| Training/serving skew | "It worked in the notebook" | Training 与 inference 期间数据处理方式存在差异，导致 silent errors |
| Reproducibility | "Same code, same result" | 使用相同代码、数据和配置获得完全相同结果的能力 |

## 延伸阅读
- [scikit-learn Pipeline docs](https://scikit-learn.org/stable/modules/compose.html)-- 官方 مرجع خط لوله
- [MLflow documentation](https://mlflow.org/docs/latest/index.html)-- پیگیری آزمایش و ثبت مدل
- [DVC documentation](https://dvc.org/doc)-- ورژن سازی داده ها
- [Sculley et al., Hidden Technical Debt in Machine Learning Systems (2015)](https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html)--  درباره پیچیدگی سیستم های ML
- [Google ML Best Practices: Rules of ML](https://developers.google.com/machine-learning/guides/rules-of-ml)-- 实际用生产 ML 建议
