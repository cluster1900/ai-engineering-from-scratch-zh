# محیط های پایتون

> *تبع جهنم* *حقیقت وجود دارد* *حقیقت مجازی*

**Type:** Build
**Languages:** Shell
**Prerequisites:** Phase 0, Lesson 01
**Time:** ~30 分钟

## اهداف یادگیری

- استفاده کنید`uv``venv`یا`conda`ایجاد محیط های مجازی جدا
- 编写带有可选依赖群的 `pyproject.toml`, و فایل های قفل تولید کند تا قابلیت تکرار را تضمین کند
- 诊断并修复常见陷:تثباتی جهانی、pip/conda 混用、CUDA نسخه مطابقت ندارد
- پروژه های وابستگی های درگیری را به دست آوردن استراتژی محیط زیست به صورت مرحله ای تقسیم کنید

## 问题

شما برای یک پروژه تنظیم دقیق نصب PyTorch 2.4... 下周، پروژه دیگری نیاز به PyTorch 2.1 دارد، چون ساخت CUDA آن ثابت شده است...

این جهنم وابستگی است. این اتفاق در AI / ML اغلب اتفاق می افتد، چون:

- PyTorch、JAX و TensorFlow هر کدام با خود پیوند CUDA خود را حمل می کنند
- کتابخانه های مدل 会固定 مخصوص چارچوب نسخه
-          `pip install`محتوای قبلی
- CUDA 11.8 ساخت غیر قابل با CUDA 12.x راننده ها 配合使用,反之亦然

راه حل: هر پروژه دارای محیط جداسازی و بسته بندی های خاص خود است.

## 概念

```mermaid
graph TD
    subgraph without["Without virtual environments"]
        SP[System Python] --> T24["torch 2.4.0 (CUDA 12.4)\nProject A needs this"]
        SP --> T21["torch 2.1.0 (CUDA 11.8)\nProject B needs this"]
        SP --> CONFLICT["CONFLICT: only one\ntorch version can exist"]
    end

    subgraph with["With virtual environments"]
        PA["Project A (.venv/)"] --> PA1["torch 2.4.0 (CUDA 12.4)"]
        PA --> PA2["transformers 4.44"]
        PB["Project B (.venv/)"] --> PB1["torch 2.1.0 (CUDA 11.8)"]
        PB --> PB2["diffusers 0.28"]
    end
```


```figure
s0-env-isolation
```

## آن را بسازید

### 选项 1:uv venv(推)

`uv`این در یک ابزار در حال پردازش محیط های مجازی است٬ نسخه های پایتون و قطعنامه وابستگی٬

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh

uv python install 3.12

cd your-project
uv venv
source .venv/bin/activate
```

بسته بندی:

```bash
uv pip install torch numpy
```

یک قدم ایجاد کنید`pyproject.toml`پروژه:

```bash
uv init my-ai-project
cd my-ai-project
uv add torch numpy matplotlib
```

### 选项 2:venv(内置)

اگه نتونستي نصب کني`uv`،پایتون خودآواز`venv`:

```bash
python3 -m venv .venv
source .venv/bin/activate  # Linux/macOS
.venv\Scripts\activate     # Windows

pip install torch numpy
```

بي`uv`آهسته، اما در محل نصب پایتون هم کار می کنه

### 选项 3:کنډا(需要时使用)

Conda 管理 CUDA toolkits、cuDNN و C کتابخانه ها و غیره غیر وابسته به پایتون٬ در موارد زیر استفاده از آن:

- شما نیاز به نسخه ابزار CUDA مشخص دارید، اما نمی خواهید در کل سیستم نصب کنید
- شما در کلستر مشترک بالا، نمی توانید بسته های سیستم نصب کنید
- 某某图书馆的安装说明写着 使用公寓

```bash
# Install miniconda (not the full Anaconda)
curl -LsSf https://repo.anaconda.com/miniconda/Miniconda3-latest-Linux-x86_64.sh -o miniconda.sh
bash miniconda.sh -b

conda create -n myproject python=3.12
conda activate myproject

conda install pytorch torchvision torchaudio pytorch-cuda=12.4 -c pytorch -c nvidia
```

یک条规则: اگر در یک محیط خاصی از کنتا استفاده کنید، با کنتا استفاده کنید 管理 این محیط تمام بسته های موجود در آن.`pip install`混进conda env باعث می شود تا درگیری های وابسته باشند و همچنین به شدت دردناک باشد.

### 本课程: طبق مرحله استراتژی

شما می توانید برای کل کلاس یک محیط ایجاد کنید. نباید این کار را انجام دهید.

策略:

```
ai-engineering-from-scratch/
├── .venv/                    <-- phases 0-3 共用的轻量 env
├── phases/
│   ├── 04-neural-networks/
│   │   └── .venv/            <-- PyTorch env
│   ├── 05-cnns/
│   │   └── .venv/            <-- 同一个 PyTorch env（symlink 或 shared）
│   ├── 08-transformers/
│   │   └── .venv/            <-- 可能需要不同的 transformer versions
│   └── 11-llm-apis/
│       └── .venv/            <-- API SDKs，不需要 torch
```

`code/env_setup.sh`در این دوره، محیط پایه ای ایجاد می شود.

## pyproject.toml 基础

هر پروژه پایتون باید یکی داشته باشه`pyproject.toml`✿ با یک فایل جایگزین شده`setup.py``setup.cfg`و`requirements.txt`

```toml
[project]
name = "ai-engineering-from-scratch"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = [
    "numpy>=1.26",
    "matplotlib>=3.8",
    "jupyter>=1.0",
    "scikit-learn>=1.4",
]

[project.optional-dependencies]
torch = ["torch>=2.3", "torchvision>=0.18"]
llm = ["anthropic>=0.39", "openai>=1.50"]
```

بعدش نصب شد:

```bash
uv pip install -e ".[torch]"    # base + PyTorch
uv pip install -e ".[llm]"     # base + LLM SDKs
uv pip install -e ".[torch,llm]" # everything
```

## فایل های قفل

فایل قفل می کند هر وابستگی را (از جمله وابستگی های انتقالی) به نسخه مشخصی ثابت کند. این تضمین می کند که هر کسی از فایل قفل نصب شود، بسته های کاملاً یکسان را دریافت می کند.

```bash
# uv generates uv.lock automatically when using uv add
uv add numpy

# pip-tools approach
uv pip compile pyproject.toml -o requirements.lock
uv pip install -r requirements.lock
```

پس از اینکه فایل قفل رو نصب کنی، نسخه های کاملاً متفق شده رو بدست میاری

## اشتباهات معمول

### 1. تمام محوطه

```bash
pip install torch  # BAD: installs to system Python

source .venv/bin/activate
pip install torch  # GOOD: installs to virtual environment
```

بسته هات رو چک کن

```bash
which python       # should show .venv/bin/python, not /usr/bin/python
which pip           # should show .venv/bin/pip
```

### 2. 混用 pip 和 conda

```bash
conda create -n myenv python=3.12
conda activate myenv
conda install pytorch -c pytorch
pip install some-other-package   # BAD: can break conda's dependency tracking
conda install some-other-package # GOOD: let conda manage everything
```

اگه بايد توي کنتا استفاده کني، اول همه کلاه هاي کنتا و بعد کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه هاي کلاه ها رو

### 3. 忘记 فعال کردن

```bash
python train.py           # uses system Python, missing packages
source .venv/bin/activate
python train.py           # uses project Python, packages found
```

شما را باید نام محیط را نشان دهید:

```
(.venv) $ python train.py
```

### 4. . به اين رسيد

```bash
echo ".venv/" >> .gitignore
```

محیط های مجازی معمولا دارای 200MB-2GB هستند. آنها بومی هستند و نمی توانند بین دستگاه ها انتقال یابند.`pyproject.toml`و فایل قفل شده

### 5. مطابقت نابرابری نسخه CUDA

```bash
nvidia-smi                # shows driver CUDA version (e.g., 12.4)
python -c "import torch; print(torch.version.cuda)"  # shows PyTorch CUDA version

# These must be compatible.
# PyTorch CUDA version must be <= driver CUDA version.
```

## ازش استفاده کن

运行 سکریپ تنظیم  ایجاد محیط آموزشی خود را:

```bash
bash phases/00-setup-and-tooling/06-python-environments/code/env_setup.sh
```

اين در ريپو روت مياد`.venv`,并安装和验证 وابسته های اصلی

## تمرین

1. 运行 `env_setup.sh`تمام چک ها رو تایید نکردم
2.  ایجاد یک محیط مجازی دوم، نصب نسخه های مختلف از آن numpy، و تایید دو محیط  جدا از یکدیگر
3. برای یک پروژه همزمان نیاز به PyTorch و SDK انسان`pyproject.toml`
4. پس همه جا يه بسته نصب ميکنن، نگاه ميکنن کجا رفته و بعدش ازش ميکنن

### 提示

**练习 1。**در فهرست مخزن`bash phases/00-setup-and-tooling/06-python-environments/code/env_setup.sh`◊ به صورت جداگانه خواندن و انتشار؛ اگر یک بررسی شکست خورده باشد، ابتدا آن را اصلاح کنید، دوباره کار کنید تا تمام بررسی ها به پایان برسد.

**练习 2。**در پرونده های جدید`uv venv`创建第二环境并激活,通过版本固定安装较旧的numpy,例如 `numpy==1.26.4`分别在两个环境中运行 `python -c "import numpy; print(numpy.__version__)"`؛ نسخه ی صادر شده باید متفاوت باشد.

**练习 3。**از pyproject.toml 基础 中的 نمونه شروع شد، در `dependencies`中列出 `torch`و`anthropic`在新环境中运行 `uv pip install -e .`یا`uv sync`؛ دو تا بسته می توانند واردات طبیعی کنند تا مشخص شود که فایل ها درست هستند.

**练习 4。**退出所有环境,运行 `pip install --user <small package>`,再运行`pip show <package>`نه نگاه کن`Location`行──用 `pip uninstall <package>`卸载ش، دوباره运行ش`pip show`تاییدش کرد که از اينجا رفته

## 关键术语

| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Virtual environment | “A venv” | 一个隔离目录，包含 Python interpreter 和 packages，并与 system Python 分离 |
| Lockfile | “Pinned dependencies” | 一个列出每个 package 及其精确 version 的文件，保证跨机器安装一致 |
| pyproject.toml | “The new setup.py” | 标准 Python project 配置文件，替代 setup.py/setup.cfg/requirements.txt |
| Transitive dependency | “A dependency of a dependency” | Package B 依赖 C；如果你安装依赖 B 的 A，那么 C 就是 A 的 transitive dependency |
| CUDA mismatch | “My GPU isn't working” | PyTorch 编译所用的 CUDA version 与你的 GPU driver 支持的版本不同 |
