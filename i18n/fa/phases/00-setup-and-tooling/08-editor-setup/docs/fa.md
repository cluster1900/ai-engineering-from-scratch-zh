# تنظیمات ویرایشگر

> ویرایشگر شما همکار شماست. یک بار آن را تنظیم کنید، اجازه دهید که دیگر مانع شود و شروع به کار واقعی کند.

**Type:** Build
**Languages:** --
**Prerequisites:** Phase 0, Lesson 01
**Time:** ~20 分钟

## هدف یادگیری
- نصب کد VS،并配置 Python、Jupyter、linting و راه دور SSH نیاز به تمدید های هسته ای
- برای جریان های کاری هوش مصنوعی  تنظیم قالب-در- ذخیره٬تحقیق نوع و اسکرول ورودی نوت بوک
- 配置 SSH از راه دور، مانند ویرایش کد محلی مانند در ماشین های دور GPU  ویرایش و ترمیم کد
- 评估其他编辑器选择(Cursor、Windsurf、Neovim) و همچنین استفاده از آنها در کار هوش مصنوعی

## 问题
شما هزاران ساعت در ویرایشگر صرف می کنید: نوشتن پایتون٬ اجرا کردن نوت بوکها٬ حلقه های آموزش دیبگ، و همچنین SSH تا GPU 机器٬ ویرایشگر مناسب به هر کاری که انجام می شود، مانع می شود: بدون تکمیل خودکار٬ بدون راهنمایی های تایپ٬ بدون خط خط خطی٬ نیاز به فرمت دستی و همچنین جریان کار ترمینال سنگین٬

درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست درست

## 概念
سازمان مهندسی هوش مصنوعی به پنج چیز نیاز دارد:

```mermaid
graph TD
    L5["5. Remote Development<br/>SSH into GPU boxes, cloud VMs"] --> L4
    L4["4. Terminal Integration<br/>Run scripts, debug, monitor GPU"] --> L3
    L3["3. AI-Specific Settings<br/>Auto-format, type checking, rulers"] --> L2
    L2["2. Extensions<br/>Python, Jupyter, Pylance, GitLens"] --> L1
    L1["1. Base Editor<br/>VS Code — free, extensible, universal"]
```


```figure
s0-lsp-roundtrip
```

## ساختش
### 步骤 1: نصب کد VS

 استفاده از VS Code.‬️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️️

از[code.visualstudio.com](https://code.visualstudio.com/)-اون رو ببينم

در ترمینال وسط验证:

```bash
code --version
```

اگه macOS بالا پیدا نمی کنه`code`,打开 VS کد ,按 `Cmd+Shift+P`,输入 "Shell Command", سپس انتخاب کنید "نظم کد را در PATH نصب کنید"

### مرحله 2: نصب ضروری گسترش

در VS Code 中打开 متآمور شده`Ctrl+`` `یا `` Cmd+```),安装 AI کار 需要的扩展:

```bash
code --install-extension ms-python.python
code --install-extension ms-python.vscode-pylance
code --install-extension ms-toolsai.jupyter
code --install-extension eamodio.gitlens
code --install-extension ms-vscode-remote.remote-ssh
code --install-extension ms-python.debugpy
code --install-extension ms-python.black-formatter
code --install-extension charliermarsh.ruff
```

هر تمدید اثر:

| Extension | Why |
|-----------|-----|
| Python | Language 支持、virtual env 检测、run/debug |
| Pylance | 快速 type checking、autocomplete、import resolution |
| Jupyter | 在 VS Code 内运行 notebooks、variable explorer |
| GitLens | 查看谁改了什么、inline git blame |
| Remote SSH | 像本地一样打开远程 GPU 机器上的文件夹 |
| Debugpy | Python 的 step-through debugging |
| Black Formatter | 保存时自动格式化，保持风格一致 |
| Ruff | 快速 linting，捕获常见错误 |

本课中 `code/vscode/extensions.json`文件包含完整推列表──将它复制到您的项目文件中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中中`.vscode/extensions.json`. وقتی این فایل رو باز می کنی، کد VS میگه این فایل ها رو نصب کنی

### مرحله 3: تنظیم تنظیم

复制本课 `code/vscode/settings.json`در میان تنظیمات، یا از طریق `Settings > Open Settings (JSON)`دستکاری

تنظیمات کلیدی کار هوش مصنوعی:

```jsonc
{
    "python.analysis.typeCheckingMode": "basic",
    "editor.formatOnSave": true,
    "editor.rulers": [88, 120],
    "notebook.output.scrolling": true,
    "files.autoSave": "afterDelay"
}
```

چرا اينها مهم هستن؟

- **Type checking on basic**در جریان: درگیری اشتباه از انواع استدلال ها. توان صرفه جویی در اشکال تنسور و عدم مطابقت اشتباه پارامترهای API. زمان
- **Format on save**:: نه به فکر فرمول سازی.
- **Rulers at 88 and 120**: سیاه 在 88 处换行──120 标记显示docstrings 和 comments 什么时候过长──
- **Notebook output scrolling**:دوپارهاي آموزش ميخوام هزاران خط چاپ کنم.
- **Auto-save**شما فراموش می کنید نگه دارید. اسکریپت آموزش شما به کار می رود.

### مرحله 4: ترمینال 集成

ترمینال یکپارچه VS Code، مکانی است که شما در آن سکریپ های آموزشی را اجرا می کنید، GPU را کنترل می کنید، محیط های مدیریت را مدیریت می کنید.

درست تنظیمش کرد:

```jsonc
{
    "terminal.integrated.defaultProfile.osx": "zsh",
    "terminal.integrated.defaultProfile.linux": "bash",
    "terminal.integrated.fontSize": 13,
    "terminal.integrated.scrollback": 10000
}
```

کلید سریع استفاده شده:

| Action | macOS | Linux/Windows |
|--------|-------|---------------|
| Toggle terminal | `` Ctrl+` `` | `` Ctrl+` `` |
| New terminal | `Ctrl+Shift+`` ` | `Ctrl+Shift+`` ` |
| Split terminal | `Cmd+\` | `Ctrl+\` |

ترمینل های تقسیم شده بسیار مفید است: یکی برای اجرای اسکریپت شما، دیگری برای استفاده`nvidia-smi -l 1`یا`watch -n 1 nvidia-smi` نظارت بر GPU

### مرحله 5: توسعه راه دور (SSH تا GPU)

این کار هوش مصنوعی است. مهم ترین تمدید. شما در دستگاه های دور راه می روید. آموزش در VM های ابر.

تنظیم:

1. نصب تمدید SSH از راه دور ((已在 مرحله 2 完成)
2. 按 `Ctrl+Shift+P`(یا `Cmd+Shift+P`),输入 "Remote-SSH: به میزبان متصل شوید"
3. 输入 `user@your-gpu-box-ip`
4. کد VS به طور خودکار بر روی دستگاه های دور نصب می شود.

اگر نیاز به دسترسی بدون رمز عبور دارید، کلید های SSH را پیکربندی کنید:

```bash
ssh-keygen -t ed25519 -C "your-email@example.com"
ssh-copy-id user@your-gpu-box-ip
```

برای راحت بودن، میزبان رو اضافه کن`~/.ssh/config`:

```
Host gpu-box
    HostName 203.0.113.50
    User ubuntu
    IdentityFile ~/.ssh/id_ed25519
    ForwardAgent yes
```

حالا`Remote-SSH: Connect to Host > gpu-box`فوراً با هم تماس بگیرم

## گزینه های دیگر

### کلر

[cursor.com](https://cursor.com)این یک تولید کد هوش مصنوعی داخلی است. این از همان توسعه استفاده می کند.`settings.json`و`extensions.json`

### سرفنگ باد

[windsurf.com](https://windsurf.com)این یکی دیگر از AI-اولین VS Code فورک است. وضعیت مشابه: همان تمدید ها، همان تنظیمات، همان شکل، همان پشتیبانی از SSH از راه دور.

### Vim/Neovim

اگر از Vim یا Neovim استفاده کرده اید و کارایی بسیار بالا است، پس از استفاده ادامه دهید.

- **pyright**یا**pylsp**برای چک کردن نوع (منظور میسون یا دستی)
- **nvim-lspconfig**با استفاده از یکپارچه سازی سرور زبان
- **jupyter-vim**یا**molten-nvim**با استفاده از اجرای مانند نوت بوک
- **telescope.nvim**استفاده از جستجو در فایل/نمونه
- **none-ls.nvim**搭配 سیاه و روف برای فرمت کردن

اگر هنوز از Vim استفاده نکرده اید، اکنون شروع نکنید.

## استفاده کن
با اين ترتيب، سير کاري روزمره شما به اين شکل مياد:

1. در VS Code 中打开 پروژه پوشه ((( یا از طریق راه دور SSH 连接到 GPU 机器) 。
2. در ویرایشگر، ویرایش پایتون، با استفاده از خودکار تکمیل، راهنمایی های نوع و خط خط و خط استفاده کنید.
3. استفاده از افزونه Jupyter 内联运行 دفترچه ی ی Jupyter
4. استفاده از ترمینال های یکپارچه 运行 سکریپ های آموزش`uv pip install`و نظارت بر GPU
5. 提交前用 GitLens بررسی تغییرات

## تمرین
1. نصب VS کد و مرحله 2 در میان تمام افزونه های فهرست شده
2.  将本课的`settings.json`复制到你的 VS کد تنظیم 中
3. 打开一个Python文件,验证Pylance 显示提示 نوع, و Black 会在保存时格式化
4. اگه ميتوني به دستگاه هاي دور رو بگيري، راه دور SSH رو تنظیم کن و يه پرونده رو باز کن

### 提示

**练习 1。**نصب مرحله 2 表格中的扩展, یا استفاده `code --install-extension <id>`نصب کردن`code/vscode/extensions.json`در میان هر یک از این ادیت ها`code --list-extensions`, هر یک با ID در پرونده 核对。

**练习 2。**打开 تنظیمات > تنظیمات باز (JSON),将 `code/vscode/settings.json`محتوای کپی شده وارد شوید. اگر در فایل تنظیم شده باشد، لطفاً هر کید را با JSON فعال نگه دارید.

**练习 3。**编写一个带类型注解函数,将鼠标悬挂在调用它;Pylance 会显示推断出的类型――在一行中添加余空格并保存文件;Black 必须在保存时重格式化该行――

**练习 4。**先将服务器加入 `~/.ssh/config`, تایید در پایان`ssh <host>`می توان به طور طبیعی متصل شد. دوباره از دستور اتصال SSH استفاده کنید. وقتی کد VS در دستگاه های دور کار می کند، حالت به عنوان نام اصلی نمایش داده می شود.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| LSP | "Autocomplete engine" | Language Server Protocol：一种标准，让 editors 可以从特定 language 的 server 获取 type info、completions 和 diagnostics |
| Pylance | "The Python plugin" | Microsoft 的 Python language server，使用 Pyright 进行 type checking 和 IntelliSense |
| Remote SSH | "Working on the server" | VS Code extension，在远程机器上运行轻量 server，并将 UI stream 到本地 editor |
| Format on save | "Auto-prettier" | 每次保存时 editor 都会运行 formatter（Black、Ruff），因此 code style 始终一致 |
