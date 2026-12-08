# جهت به لینوکس هوش مصنوعی

> بیشتر هوش مصنوعی در لینوکس کار می کنند. شما باید در این زمینه مهارت داشته باشید که نمی تواند در آن زندگی کند.

**类型：**学习
**语言：**- ...
**先修要求：**مرحله 0، درس 01
**时间：**~ 30 دقیقه

## هدف یادگیری

- 浏览 لینوکس فایل سیستم,并从命令行执行基本文件操作
- استفاده کنید`chmod`و`chown`管理 file permissions, برای حل خطاهای "حصول اجازه رد شده"
- استفاده کنید`apt`نصب بسته های سیستم،并为AI 工作设置一台新GPU盒
- 识别 وقتی از macOS به لینوکس می گذرد، توسعه دهنده در ماشین های دور همیشه در خرابه ای قرار می گیرد

## 问题

شما در macOS یا Windows 上开发. اما هنگامی که شما SSH به جعبه GPU ابر, استخدام مثال Lambda, یا راه اندازی یک ماشین EC2, وارد Ubuntu خواهید شد. ترمینال تنها رابط شما است. بدون Finder, بدون Explorer, بدون GUI. اگر شما نمی توانید از دستور به مرور سیستم فایل, نصب بسته های, فرآیندها مدیریت,

این یک راهنمای زنده ماندن است. این تنها مطالب لازم را برای انجام کار هوش مصنوعی در دستگاه های لینوکس دور را پوشش می دهد.

## سیستم فایل 布局

لینوکس همه چیز رو در یک ریشه سازماندهی کرد`/`.اونها نبودن`C:\`یا`/Volumes`✿ شما واقعاً با هم تماس میگیرید

```mermaid
graph TD
    root["/"] --> home["home/your-username/<br/>Your files — clone repos, run training"]
    root --> tmp["tmp/<br/>Temporary files, cleared on reboot"]
    root --> usr["usr/<br/>System programs and libraries"]
    root --> etc["etc/<br/>Config files"]
    root --> varlog["var/log/<br/>Logs — check when something breaks"]
    root --> mnt["mnt/ or /media/<br/>External drives and volumes"]
    root --> proc["proc/ and /sys/<br/>Virtual files — kernel and hardware info"]
```

دفترچه ی خانه ی تو`~`یا`/home/your-username`✿ تقریباً همه ی عملیات ها در اینجا اتفاق می افتد

## دستورات لازم

در زیر 13 دستور در بخش بعيد از کار شما را پوشش می دهد.

###  حرکت مکان

```bash
pwd                         # Where am I?
ls                          # What's here?
ls -la                      # What's here, including hidden files with details?
cd /path/to/dir             # Go there
cd ~                        # Go home
cd ..                       # Go up one level
```

### 文件和目录

```bash
mkdir my-project            # Create a directory
mkdir -p a/b/c              # Create nested directories in one shot

cp file.txt backup.txt      # Copy a file
cp -r src/ src-backup/      # Copy a directory (recursive)

mv old.txt new.txt          # Rename a file
mv file.txt /tmp/           # Move a file

rm file.txt                 # Delete a file (no trash, it's gone)
rm -rf my-dir/              # Delete a directory and everything inside
```

`rm -rf`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

### 读取文件

```bash
cat file.txt                # Print entire file
head -20 file.txt           # First 20 lines
tail -20 file.txt           # Last 20 lines
tail -f log.txt             # Follow a log file in real time (Ctrl+C to stop)
less file.txt               # Scroll through a file (q to quit)
```

###  جستجو

```bash
grep "error" training.log           # Find lines containing "error"
grep -r "learning_rate" .           # Search all files in current directory
grep -i "cuda" config.yaml          # Case-insensitive search

find . -name "*.py"                 # Find all Python files under current dir
find . -name "*.ckpt" -size +1G     # Find checkpoint files larger than 1GB
```

## مجوز

هر فایل در لینوکس دارای مالک و اجازه بیت است. وقتی اسکریپت ها نمی توانند اجرا شوند یا شما نمی توانید به یک فهرست بنویسید، با این مشکل مواجه می شوید.

```bash
ls -l train.py
# -rwxr-xr-- 1 user group 2048 Mar 19 10:00 train.py
#  ^^^             owner permissions: read, write, execute
#     ^^^          group permissions: read, execute
#        ^^        everyone else: read only
```

常见修复方式:

```bash
chmod +x train.sh           # Make a script executable
chmod 755 deploy.sh         # Owner: full, others: read+execute
chmod 644 config.yaml       # Owner: read+write, others: read only

chown user:group file.txt   # Change who owns a file (needs sudo)
```

وقتی یه چیزی میگه "ذریعتی رد شده" ٬ تقریبا همیشه اجازه ها ٬ سوال میشن`chmod +x`یا`sudo`ميتونم بیشتر موارد رو اصلاح کنم

## مدیریت بسته (اپت)

Ubuntu 使用 `apt`این روش نصب نرم افزار سطح سیستم است

```bash
sudo apt update             # Refresh the package list (always do this first)
sudo apt install -y htop    # Install a package (-y skips confirmation)
sudo apt install -y build-essential  # C compiler, make, etc. Needed by many Python packages
sudo apt install -y tmux    # Terminal multiplexer (keep sessions alive after disconnect)

apt list --installed        # What's installed?
sudo apt remove htop        # Uninstall
```

تو جعبه ی جدید گپتوپ ها رو می بینی

```bash
sudo apt update && sudo apt install -y \
    build-essential \
    git \
    curl \
    wget \
    tmux \
    htop \
    unzip \
    python3-venv
```

## کاربران و sudo

شما معمولا به عنوان کاربر عادی 登录. برخی از عملیات نیاز به ریشه.

```bash
whoami                      # What user am I?
sudo command                # Run a single command as root
sudo su                     # Become root (exit to go back, use sparingly)
```

در موارد GPU ابر، شما معمولا تنها کاربر هستید و دسترسی به sudo را دارید.

## فرآیندها و سیستم

وقتی که تمرین می کنی، یا وقتی که نیاز به بررسی کردن در حال اجرا است:

```bash
htop                        # Interactive process viewer (q to quit)
ps aux | grep python        # Find running Python processes
kill 12345                  # Gracefully stop process with PID 12345
kill -9 12345               # Force kill (use when graceful doesn't work)
nvidia-smi                  # GPU processes and memory usage
```

سیستمد 管理 services ((background daemons) ・・・ اگه از سرورهای نتیجه گیری استفاده کنی، به آن استفاده می کنی:

```bash
sudo systemctl start nginx          # Start a service
sudo systemctl stop nginx           # Stop it
sudo systemctl restart nginx        # Restart it
sudo systemctl status nginx         # Check if it's running
sudo systemctl enable nginx         # Start automatically on boot
```

## 磁盘空间

فضای دیسک جعبه های GPU معمولا محدود است.

```bash
df -h                       # Disk usage for all mounted drives
df -h /home                 # Disk usage for /home specifically

du -sh *                    # Size of each item in current directory
du -sh ~/.cache             # Size of your cache (pip, huggingface models land here)
du -sh /data/checkpoints/   # Check how big your checkpoints are

# Find the biggest space hogs
du -h --max-depth=1 / 2>/dev/null | sort -hr | head -20
```

常见省空间方式:

```bash
# Clear pip cache
pip cache purge

# Clear apt cache
sudo apt clean

# Remove old checkpoints you don't need
rm -rf checkpoints/epoch_01/ checkpoints/epoch_02/
```

## شبکه سازی

شما از دستورات و مدل ها، فایل های انتقال و استفاده از API ها، دانلود می کنید.

```bash
# Download files
wget https://example.com/model.bin                   # Download a file
curl -O https://example.com/data.tar.gz              # Same thing with curl
curl -s https://api.example.com/health | python3 -m json.tool  # Hit an API, pretty-print JSON

# Transfer files between machines
scp model.bin user@remote:/data/                     # Copy file to remote machine
scp user@remote:/data/results.csv .                  # Copy file from remote to local
scp -r user@remote:/data/checkpoints/ ./local-dir/   # Copy directory

# Sync directories (faster than scp for large transfers, resumes on failure)
rsync -avz --progress ./data/ user@remote:/data/
rsync -avz --progress user@remote:/results/ ./results/
```

برای هر انتقال بزرگ، استفاده اولی`rsync`نه`scp` آن تنها انتقال تغییر بیت ها را انجام می دهد و می تواند از قطع ارتباط استفاده کند

## tmux:保持 Sessions 存活

وقتي که تو به سمت جعبه دور رسي، همراهي با لپ تاپت ميتونه باعث مرگ عمليات تلقينت بشه

```bash
tmux new -s train           # Start a new session named "train"
# ... start your training, then:
# Ctrl+B, then D            # Detach (training keeps running)

tmux ls                     # List sessions
tmux attach -t train        # Reattach to session

# Inside tmux:
# Ctrl+B, then %            # Split pane vertically
# Ctrl+B, then "            # Split pane horizontally
# Ctrl+B, then arrow keys   # Switch between panes
```

长时间训练任务总是放在tmux 里运行――总是如此――

## جهت به ویندوز WSL2

اگر در ویندوز، WSL2 می تواند در شرایط بدون نیاز به دو-بوت محیط واقعی لینوکس ارائه دهد.

```bash
# In PowerShell (admin)
wsl --install -d Ubuntu-24.04

# After restart, open Ubuntu from Start menu
sudo apt update && sudo apt upgrade -y
```

WSL2 运行真实Linux kernel──本课中的所有内容都能在其中工作──从 WSL 内部看,你的Windows文件 位于`/mnt/c/Users/YourName/`

GPU از طریق  نیاز به ویندوز 侧安装 NVIDIA 드라이버──安装 Windows NVIDIA driver(不是 لینوکس درنده),CUDA 就会在 WSL2 内可用──

## ماکوس تا لینوکس

اگه از macOS بودي اين چيزها تو رو تحت تاثیر قرار ميده

| macOS | Linux | 说明 |
|-------|-------|-------|
| `brew install` | `sudo apt install` | package names 有时不同。`brew install htop` 和 `sudo apt install htop` 效果相同，但 `brew install readline` 和 `sudo apt install libreadline-dev` 不同。 |
| `open file.txt` | `xdg-open file.txt` | 但远程 box 上通常没有 GUI。使用 `cat` 或 `less`。 |
| `pbcopy` / `pbpaste` | 不可用 | SSH 上不存在 pipe 到/来自 clipboard 的能力。 |
| `~/.zshrc` | `~/.bashrc` | macOS 默认使用 zsh。大多数 Linux servers 使用 bash。 |
| `/opt/homebrew/` | `/usr/bin/`, `/usr/local/bin/` | Binaries 位于不同位置。 |
| `sed -i '' 's/a/b/' file` | `sed -i 's/a/b/' file` | macOS sed 需要在 `-i` 后加一个空字符串。Linux 不需要。 |
| Case-insensitive filesystem | Case-sensitive filesystem | 在 Linux 上，`Model.py` 和 `model.py` 是两个不同文件。 |
| Line endings `\n` | Line endings `\n` | 相同。但 Windows 使用 `\r\n`，会破坏 bash scripts。运行 `dos2unix` 修复。 |

## 快速参考卡

```
Navigation:     pwd, ls, cd, find
Files:          cp, mv, rm, mkdir, cat, head, tail, less
Search:         grep, find
Permissions:    chmod, chown, sudo
Packages:       apt update, apt install
Processes:      htop, ps, kill, nvidia-smi
Services:       systemctl start/stop/restart/status
Disk:           df -h, du -sh
Network:        curl, wget, scp, rsync
Sessions:       tmux new/attach/detach
```


```figure
s0-process-fork
```

## تمرین

1. SSH به هر ماشین لینوکس ((( یا打开 WSL2),并导航到你的家目录──创建一个项目文件,其中使用 `touch`创建三个空文件, سپس استفاده کنید `ls -la`.اونها رو از اينجا بيرون آوردم
2. استفاده مناسب نصب`htop`، اجراش کن، و بفهمي که کدام فرآیند با بیشترین حافظه استفاده مي کنه
3. شروع کردن جلسه tmux در میان آن ها`sleep 300`، جدا شدن، جلسه هاي خارج شدن و بعد دوباره وصل شدن
4. استفاده کنید`df -h` چکش قابل استفاده از فضای دیسک، سپس استفاده کنید `du -sh ~/.cache/*`找出 cache 中占空间的内容──
5. استفاده کنید`scp`یک فایل را از دستگاه محلی به دستگاه های دور منتقل کنید و سپس از آن استفاده کنید`rsync`انجام دادن همان انتقال،并比较体验.

### 提示

**练习 1。**运行 `cd ~`، استفاده`mkdir`创建新文件,再使用 `cd`داخلش شو و بعدش استفاده کن`touch`创建三个文件――在 `ls -la`输出中, چک این سه فایل را بررسی کنید که آیا اندازه آنها 0 است، آیا مالک آنها برای نام کاربر شما است.

**练习 2。**استفاده کن`sudo apt install -y htop`نصب并启动 htop,按 `F6`(یا点击列名)按 `MEM%`排序──列表顶部的进程占内存最大的──

**练习 3。**استفاده در کلاس`tmux new -s train`،运行`sleep 300`، دوباره استفاده کن`Ctrl+B`بعدش`d`. جدا از اون`tmux ls`查看会话,再用 `tmux attach -t train`重新连接`sleep`باید هنوز هم در راه باشد

**练习 4。**运行 `df -h`, به فهرست اصلي در سيستم پرونده ها نگاه کن`Avail`列──再运行 `du -sh ~/.cache/* | sort -h`، اجازه بده بزرگترین پرونده ها در آخرين خط قرار بگيرن

**练习 5。**استفاده کن`scp file.txt user@host:~/`复制文件,再对同一文件运行 `rsync -avP file.txt user@host:~/`✿ دومین بار`rsync`در زمان دستور، تقریبا هیچ محتوا ارسال نمی کند، چون فایل های دور نه تغییر می کند.
