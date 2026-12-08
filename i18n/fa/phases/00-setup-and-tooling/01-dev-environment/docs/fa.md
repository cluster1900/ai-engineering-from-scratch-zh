# محیط زیست

> ابزار شما رو شکل ميده روش فکر شما... يه بار درست و بايد درست باشه...

**Type:** Build
**Languages:** Python, Node.js, Rust
**Prerequisites:** None
**Time:** ~45 分钟

## هدف یادگیری

- از零 ساخت پایتون 3.11+、Node.js 20+ 和 Rust 工具链
- 配置 مجازی محیط و بسته مدیر، تضمین ساخت قابل تکرار
- استفاده از CUDA/MPS 验证 GPU 访问,并跑一次测试张量运算
- درک چهار طبقه فناوری: سیستم٬ مدیریت بسته٬运行时٬ AI 库

## 问题

شما با استفاده از پایتون، تایپ اسکریپت، رست و جولیا 500+ قسمت مهندسی هوش مصنوعی را خواهید آموخت. اگر محیط خراب شود، هر بخش به یک ابزار تبدیل می شود، نه به یک یادگیری.

بیشتر مردم از محیط ساخت و ساز عبور می کنند. سپس چند ساعت برای رفع اشکال واردات، اشتباهات، تعارض و فقدان نسخه ها، کار می کنند.

## 概念

یک مهندسی هوش مصنوعی  محیط چهار طبقه دارد:

```mermaid
graph TD
    A["4. AI/ML Libraries\nPyTorch, JAX, transformers, etc."] --> B["3. Language Runtimes\nPython 3.11+, Node 20+, Rust, Julia"]
    B --> C["2. Package Managers\nuv, pnpm, cargo, juliaup"]
    C --> D["1. System Foundation\nOS, shell, git, editor, GPU drivers"]
```

ما از پايين بالا نصب شده ايم. هر طبقه ي ما به اون طبقه ي پايين وابسته است.

```figure
s0-env-stack
```

## ساختش

### مرحله 1: سیستم پایه

چک چک سیستم شما و نصب اجزای پایه

```bash
# macOS
xcode-select --install
brew install git curl wget

# Ubuntu/Debian
sudo apt update && sudo apt install -y build-essential git curl wget unzip

# Windows (use WSL2)
wsl --install -d Ubuntu-24.04
```

### 步骤 2: با استفاده از uv نصب پایتون

ما استفاده می کنیم`uv`این 10100 برابر سریع تر از پیپ است و به طور خودکار محیط مجازی را پردازش می کند

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh

uv python install 3.12

uv venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows

uv pip install numpy matplotlib jupyter
```

验证:

```python
import sys
print(f"Python {sys.version}")

import numpy as np
print(f"NumPy {np.__version__}")
a = np.array([1, 2, 3])
print(f"Vector: {a}, dot product with itself: {np.dot(a, a)}")
```

### 步骤 3: با pnpm نصب Node.js

استفاده شده در کلاس های TypeScript (آژانتها، سرورهای MCP، برنامه های وب)

```bash
curl -fsSL https://fnm.vercel.app/install | bash
fnm install 22
fnm use 22

npm install -g pnpm

node -e "console.log('Node', process.version)"
```

فنم نصب برنامه قبل از بررسی`unzip`, کمبود زمان`Not installing fnm due to missing dependencies.`退出: در لینوکس 上 باید یک فایل زپ را حذف کند، در macOS 上则通过 Homebrew 安装――macOS 自带 `unzip`.Ubuntu、Debian 和 WSL2 会通过步骤 1 命令安装它`sudo apt install -y unzip`)

**macOS / Apple Silicon（M1/M2/M3/M4）：**اگه برنامه نصب بشه`Error: Cannot install under Rosetta 2 in ARM default prefix (/opt/homebrew)`توقف، توضیح بده که آخر کار تو روزتا 2 هست`arch`输出 `i386`و Homebrew رو ساختم. مجبور کن با Arm64 نصب کنه.`fnm install 22`شروع دوباره اجرا کردن دستورات بالا:

```bash
arch -arm64 brew install fnm
echo 'eval "$(fnm env --use-on-cd)"' >> ~/.zshrc
source ~/.zshrc
```

### مرحله 4: رستا

استفاده شده برای کلاس های حساس به عملکرد (استفاده از انفرنس سیستم ها)

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

rustc --version
cargo --version
```

### 步骤 5: جولیا(可选)

با استفاده از کلاس ریاضیات جولیا

```bash
curl -fsSL https://install.julialang.org | sh

julia -e 'println("Julia ", VERSION)'
```

### 步骤 6:GPU 设置(اگر دارید)

**NVIDIA（Linux / Windows）：**

```bash
nvidia-smi

# Install PyTorch with CUDA
uv pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124
```

**macOS / Apple Silicon（M1/M2/M3/M4）：**ماک بالا بدون CUDA بود**不要**传入 `--index-url .../cuXXX`(این چرخ ها فقط برای لینوکس / ویندوز مناسب است، نصب می شود)

```bash
uv pip install torch torchvision torchaudio
```

验证( برای هر پلتفرم قابل استفاده):

```python
import torch
print(f"CUDA available: {torch.cuda.is_available()}")           # False on macOS — expected
print(f"MPS available:  {torch.backends.mps.is_available()}")   # True on Apple Silicon
if torch.cuda.is_available():
    print(f"GPU: {torch.cuda.get_device_name(0)}")
```

没有GPU?没有问题──大多数课程可在CPU上运行──对训练很重的课程,使用Google Colab或云GPU──

### مرحله 7: ثابت کن که راه شروع می کنی

هر حکم در این کلاس از فهرست مخزن رو اجرا می کنه، یعنی شامل`README.md`و`phases/`در این زمینه، یک مطالعه جدید به عنوان یک نتیجه واضح و نه یک هشدار به صورت پیش فرض انجام می شود.

شروع کامل وارد شدن:

```bash
python3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route beginner
```

يا فقط يه نگاهي به راه رو بگير:

```bash
python3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route ml-foundations
python3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route llm-engineering
python3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route agents
python3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route mcp
python3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route agent-skills
python3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route certification
```

اگر می خواهید که یک برنامه پیش بینی و بررسی بعدی را به ابزار و وابستگی های انتخاب شده استفاده کنید، اضافه کنید.`--show-later` کمبود ابزار پس از کار هرگز مانع مسیر انتخاب شده نمی شود

هر بررسی ضروری شکست خورده، مسیر یا خطای وارداتی را که بررسی شده است، و همچنین یک دستور اصلاح دقیق را ارائه می دهد. مسیر مهارت های و گواهینامه های یک عامل نیز نشان می دهد که نیاز به انجام آزمایش دستی است، زیرا اسکریپت های پایتون نمی توانند نشان دهند که میزبان هوش مصنوعی یک مهارت را کشف کرده است و نمی توانند مهارت های شما را انتخاب کنند.

در زمان ورود به آزمون، اولین دستور درست در مورد برنامه اجرا می شود:

```text
Ready to start Beginner course.
Next: python3 phases/01-math-foundations/01-linear-algebra-intuition/code/vectors.py
```

## استفاده کن

محیط شما می تواند راه هایی را که شما بررسی کرده اید آغاز کند. ابزار های بعدی و غیره نیاز به زمان نصب مجدد دارند، نیازی به اینکه کل مجموعه فن آوری ها مانع اولین کلاس شما شوند.

| Language | Used In | Package Manager |
|----------|---------|-----------------|
| Python | Phases 1-12 (ML, DL, NLP, Vision, Audio, LLMs) | uv |
| TypeScript | Phases 13-17 (Tools, Agents, Swarms, Infra) | pnpm |
| Rust | Phases 12, 15-17 (Performance-critical systems) | cargo |
| Julia | Phase 1 (Math foundations) | Pkg |

## تحویلش بده

این کلاس به عنوان یک کتابی برای بررسی محیط خود که هر کسی می تواند از آن استفاده کند، به وجود آمده است.

查看 `outputs/prompt-env-check.md`، یکی از آنها یک مشکل سریع است که می تواند به هوش مصنوعی کمک کند.

## تمرین

1. 运行验证脚本并修复任何失败项
2. برای این دوره ایجاد یک پایتون  مجازی محیط،并安装 PyTorch
3. با تمام چهار زبان نوشته شده "سلام دنیا" و به صورت جداگانه اجرا می شود

### 提示

**练习 1。**در فهرست مخزن`python3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route beginner`, اول اصلاح اول شکست , دوباره بررسی بعدی , دوباره اجرا , تمام چک های لازم را از طریق ,才算完成

**练习 2。**در فهرست مخزن`uv venv` ایجاد محیط و فعال کردن، دوباره استفاده کنید مرحله 6 در دستور نصب PyTorch برای نصب سخت افزار شما.`python -c "import torch; print(torch.__version__)"`؛输出版本号就表示安装成功。

**练习 3。**استفاده مفهوم بخشی از تکنولوژی در چهار نوع کار: پایتون در Node.js TypeScript Rust 和 Julia در قسمت نوشتن یک فایل کوچک، با استفاده از`python3``npx tsx`(Node.js 不能直接运行)`.ts`文件)`cargo run`یا`rustc``julia`هر بار که کار مي کنه بايد پيامت رو چاپ کني و از کار خارج بشي
