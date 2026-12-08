# نوت بوک های ژوپیتر

> نوت بوک ها تجربیات مهندسی هوش مصنوعی هستند. شما در اینجا نمونه اولیه می سازید و سپس بخش موثر را به تولید منتقل می کنید.

**类型：**ساخت
**语言：**پیتون
**前置要求：**مرحله 0، درس 01
**时间：**حدود 30 دقیقه

## هدف یادگیری

- نصب و فعال کردن JupyterLab、Jupyter Notebook، یا با توسعه Jupyter VS Code
- استفاده از دستورات جادويي`%timeit``%%time``%matplotlib inline`) برای مقایسه و مشاهده
- 区分何时使用笔记本、何时使用脚本,并应用在笔记本中探索,在脚本中交付的工作流
- 识别并避免常见笔记本 陷:乱序执行、隐藏状态和内存泄漏

## 问题

هر مقاله مقاله AI٬ آموزش و رقابت Kaggle هم از نوتیبوک های Jupyter استفاده می کنند٬ آنها به شما اجازه می دهند بخش های مختلف از کار را انجام دهید٬ در اینترنت ببینید، خروجی را مشاهده کنید٬ ترکیب کنید٬ و توضیح دهید٬ و به سرعت به آن ها ادامه دهید٬ اگر سعی کنید از نوتیبوک ها استفاده نکنید، یادگیری AI، مانند انجام کارهای ریاضی بدون طرح کاغذی٬

اما نوتیبها واقعاً در هر چیزی استفاده می کنند، از جمله چیزهایی که خیلی خوب نیستند. وقتی می دانید که نوتیبها را می توانید استفاده کنید، وقتی که اسکریپت را می توانید استفاده کنید، پس از آن به شما می دهد که خیلی کم رویاهایتان را از دست بدهید.

## 概念

نوت بوک یک لیست از یک گروه از عناصر تشکیل شده است. هر واحد یا کد یا متن است.

```mermaid
graph TD
    A["**Markdown Cell**\n# My Experiment\nTesting learning rate 0.01"] --> B["**Code Cell** ► Run\nmodel.fit(X, y, lr=0.01)\n---\nOutput: loss = 0.342"]
    B --> C["**Code Cell** ► Run\nplt.plot(losses)\n---\nOutput: inline plot"]
```

هسته یک فرآیند پایتون است که در مرحله بعد اجرا می شود. وقتی یک سلول را اجرا می کنید، کد را به هسته ارسال می کند.

```mermaid
graph LR
    A[Notebook UI] <--> B[Kernel\nPython process]
    B --> C[Keeps variables in memory]
    B --> D[Runs cells in whatever order you click]
    B --> E[Dies when you restart it]
```

تو به هر ترتیب که می خوای به هر ترتیب که می خوای انجام میدی این هم فوق العاده است و هم خیلی راحت است که بر روی آن قدم بزنی


```figure
s0-cell-order
```

## ساخت و ساز

### مرحله اول:  انتخاب رابط خود را

三种选择,同一种格式:

| Interface | Install | Best for |
|-----------|---------|----------|
| JupyterLab | `pip install jupyterlab` then `jupyter lab` | 完整 IDE 体验、多标签、文件浏览器、terminal |
| Jupyter Notebook | `pip install notebook` then `jupyter notebook` | 简单、轻量、一次一个 notebook |
| VS Code | Install "Jupyter" extension | 已在你的 editor 中、git 集成、debugging |

سه تا هم با هم نوشتند`.ipynb`文件──选你喜欢的即可──JupyterLab رایج ترین انتخاب در میان AI 工作.

```bash
pip install jupyterlab
jupyter lab
```

### 步骤 2: 重要键盘快捷键

شما در دو روش کار ميکنيد`Escape`进入 حالت فرمان ((左侧蓝色) ،按 `Enter`进入 حالت ویرایش (绿色)

**Command mode（最常用）：**

| Key | Action |
|-----|--------|
| `Shift+Enter` | 运行 cell，移动到下一个 |
| `A` | 在上方插入 cell |
| `B` | 在下方插入 cell |
| `DD` | 删除 cell |
| `M` | 转换为 markdown |
| `Y` | 转换为 code |
| `Z` | 撤销 cell 操作 |
| `Ctrl+Shift+H` | 显示所有快捷键 |

**Edit mode：**

| Key | Action |
|-----|--------|
| `Tab` | Autocomplete |
| `Shift+Tab` | 显示函数签名 |
| `Ctrl+/` | 切换 comment |

`Shift+Enter`هر روز با هزاران تا کلید سریع استفاده می کنی.

### مرحله 3: نوع سلول

**Code cells**运行 Python 并显示输出:

```python
import numpy as np
data = np.random.randn(1000)
data.mean(), data.std()
```

输出:`(0.0032, 0.9987)`

**Markdown cells**染格式化文本──用它们记录你正在做什么以及为什么这样做──支持标题、大胆、 italic、LaTeX math(`$E = mc^2$`)、 جدول ها و تصاویر

### 步骤 4: دستورات جادویی

اينها پايتون نيستن. اينها دستور هاي خاص يپيتر هستن.`%`(جادو خطي) يا `%%`(جادو سلول) آغاز...

**为你的代码计时：**

```python
%timeit np.random.randn(10000)
```

输出:`45.2 us +/- 1.3 us per loop`

```python
%%time
model.fit(X_train, y_train, epochs=10)
```

输出:`Wall time: 2.34 s`

`%timeit`چند بار هم کار کرد`%%time`فقط يه بار مي تونم استفاده کنم`%timeit`میکروبینچ مارک ها رو درست کن`%%time`تمرینات رو انجام بده

**启用 inline plots：**

```python
%matplotlib inline
```

حالا هر کس`plt.plot()`یا`plt.show()`مدينه ي راست و صداي در دفترچه ي يادداشت

**不离开 notebook 安装 packages：**

```python
!pip install scikit-learn
```

`!`قبل از اينکه از اين دستورات استفاده کنيم

**检查环境变量：**

```python
%env CUDA_VISIBLE_DEVICES
```

### 步骤 5: Inline 显示 Rich output

نوت بوک ها به طور خودکار آخرین عبارت را در سلول نشان می دهند... اما شما می توانید آن را کنترل کنید:

```python
import pandas as pd

df = pd.DataFrame({
    "model": ["Linear", "Random Forest", "Neural Net"],
    "accuracy": [0.72, 0.89, 0.94],
    "training_time": [0.1, 2.3, 45.6]
})
df
```

این یک جدول HTML شکل گرفته شده است، نه یک ورق متن.

```python
import matplotlib.pyplot as plt

plt.figure(figsize=(8, 4))
plt.plot([1, 2, 3, 4], [1, 4, 2, 3])
plt.title("Inline Plot")
plt.show()
```

نقشه در سلول واقع زیر واقع واقع می شود. این دلیل کار هوش مصنوعی است. شما می توانید همزمان داده ها را ببینید.

برای تصاویر:

```python
from IPython.display import Image, display
display(Image(filename="architecture.png"))
```

### مرحله 6: گوگل کولاب

Colab یک لپ تاپ Jupyter رایگان در云端 است.

1. پیش از[colab.research.google.com](https://colab.research.google.com)
2. 上传本课程中的任意 `.ipynb`文件
3. زمان اجرا > نوع زمان اجرا > GPU T4 (مفت رایگان)

تفاوت کولاب با زمین ژوپیتر:
- فایل ها نمی توانند بین جلسات حفظ شوند (save to Drive or download)
- 预装:نومپی٬پاندا٬ مات پلوتلب٬ مشعل٬ تنسرفلو٬ سکلرن
- استفاده کنید`from google.colab import files`上传/ دانلود فایل ها
- استفاده کنید`from google.colab import drive; drive.mount('/content/drive')`ذخیره سازی طولانی مدت
- جلسات رایگان در 90 دقیقه بعد از توقف

## استفاده

### نوت بوک ها در مقابل اسکریپت ها:何时使用哪一个

| Use notebooks for | Use scripts for |
|-------------------|-----------------|
| 探索 dataset | Training pipelines |
| Prototype model | Reusable utilities |
| 可视化结果 | 任何包含 `if __name__` 的东西 |
| 解释你的工作 | 按计划运行的 code |
| 快速 experiments | Production code |
| Course exercises | Packages and libraries |

قوانین:**在 notebooks 中探索，在 scripts 中交付**

AI در جریان کار:
1. در دفترچه ی یادداشت در جستجوی داده ها
2. نمونه ي شما در دفترچه يادداشت
3. وقتی که می تونیم، کد رو منتقل کنیم`.py`فایل ها
4. اینو بذار`.py`پرونده ها دوباره وارد شده به دفترچه ی نوتیب، برای آزمایشات بیشتر

### 常见陷

**乱序执行。**شما اول راه اندازی سلول 5، دوباره راه اندازی سلول 2، دوباره راه اندازی سلول 7٬ نوت بوک در دستگاه شما قابل استفاده است، اما دیگران از بالا تا پایین راه اندازی وقت خراب٬٬

**隐藏状态。**شما یک سلول را حذف کرده اید، اما مقدار ایجاد شده آن هنوز در حافظه است. نوت بوک به نظر می رسد که پاک است، اما به یک سلول که قبلاً وجود ندارد، بستگی دارد.

**内存泄漏。**√ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √`del variable_name`و`gc.collect()`، یا دوباره شروع کردن هسته

## 交付

本课会产出:
- `outputs/prompt-notebook-helper.md`, برای تدوین دفترچه ی یادداشت

## تمرین

1. 打开 JupyterLab, ایجاد یک دفترچه یادداشت,并使用 `%timeit`مقایسه درک لیست با تفاوت در ایجاد 100،000 آرایه ارقام تصادفی
2. 创建 یک دفترچه یادداشت همزمان شامل نشان دادن و سلول های کد، بارگذاری CSV٬ نمایش داده، نقشه کشی نمودار٬ سپس اجرا کردن هسته > بازخورد و اجرا کردن همه 验证 آن را می توان از بالا تا پایین به طور عادی اجرا
3. .`code/notebook_tips.py`کد 中  به لپ تاپ Colab نل و پا ٬ و استفاده از GPU رایگان 运行

### 提示

**练习 1。**استفاده کن`jupyter lab`شروع به JupyterLab، دو نسخه رو جدا ميکنيم`%timeit`开头的独立单元格──两个单元都使用了100,000的规模,确保测量是相同的工作量──

**练习 2。**استفاده کن`pd.read_csv`读取数据,将数据框架 放在单元中最后一行显示它,再使用 `df.plot()`یا نقشه نقشه 绘图.执行 Kernel > Restart & Run All 后, هر واحد از دستگاه های حسابداری اجرایی باید ارقام را نشان دهد, و نباید هیچ واحد را گزارش اشتباه.

**练习 3。**در Colab 中先选择 رن تایم > تغییر نوع رن تایم > GPU,再粘贴代码──当 `code/notebook_tips.py`هر تابع در میان آن به صورت متقابل به صورت متداول و در یک واحد اجرا می شود.`torch.cuda.is_available()`برگرد`True`. زمان، راه رفتن فقط درست بود

## 关键术语

| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Kernel | “运行我代码的东西” | 一个独立的 Python process，用来执行 cells 并在内存中保存变量 |
| Cell | “一个 code block” | Notebook 中可独立运行的单元，可以是 code 或 markdown |
| Magic command | “Jupyter 技巧” | 以 `%` 或 `%%` 为前缀、用于控制 notebook 环境的特殊命令 |
| `.ipynb` | “Notebook file” | 一个包含 cells、outputs 和 metadata 的 JSON 文件。代表 IPython Notebook |

## 延伸阅读

- [JupyterLab Docs](https://jupyterlab.readthedocs.io/)查看完整功能集
- [Google Colab FAQ](https://research.google.com/colaboratory/faq.html)查看 Colab 特定限制与功能
- [28 Jupyter Notebook Tips](https://www.dataquest.io/blog/jupyter-notebook-tips-tricks-shortcuts/)查看进阶快捷键
