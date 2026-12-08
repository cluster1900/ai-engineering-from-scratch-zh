# Git & همکاری

> کنترل نسخه نه یک گزینه است. هر آزمایش که در این جا ساخته می شوید، هر مدل، هر بخش باید ردیابی شود.

**Type:** Learn
**Languages:** --
**Prerequisites:** Phase 0, Lesson 01
**Time:** ~30 分钟

## هدف یادگیری
- 配置 git identity,并使用 اضافه کردن, تعهد و فشار
- برای آزمایش های جداسازی، ایجاد و ادغام شاخه ها، جلوگیری از تخریب اصلی
- 编写一个 `.gitignore`، حذف نقاط بازرسی مدل و فایل های دوگانه بزرگ
- استفاده کنید`git log`浏览 تاریخچه انجام، درک تکامل پروژه

## 问题
شما در طول 20 مرحله  نوشتن صدها فایل کد٬ بدون کنترل نسخه، شما کار خود را از دست می دهید٬ چیزی را که نمی توانید از بین ببرید، و همچنین نمی توانید با دیگران همکاری کنید٬

Git 是工具──GitHub 是代码 در جایی است٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬٬

## 概念
```mermaid
sequenceDiagram
    participant WD as Working Directory
    participant SA as Staging Area
    participant LR as Local Repo
    participant R as Remote (GitHub)
    WD->>SA: git add
    SA->>LR: git commit
    LR->>R: git push
    R->>LR: git fetch
    LR->>WD: git pull
```

سه تا چيز رو يادم مياد:
1. 经常保存(`git commit`)
2. فشار بده تا ريموتر`git push`)
3. برای آزمایشات  ایجاد شاخه (((`git checkout -b experiment`)


```figure
s0-commit-dag
```

## ساختش
### 步骤 1: تنظیم git

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

### 步骤 2: روزانه

```bash
git status
git add file.py
git commit -m "Add perceptron implementation"
git push origin main
```

### مرحله 3: برای تجربه ایجاد شاخه

```bash
git checkout -b experiment/new-optimizer

# ... make changes, commit ...

git checkout main
git merge experiment/new-optimizer
```

### مرحله 4: استفاده از این دوره

شما نمیتونید مستقیماً به برنامه خود فشار دهید، فقط نگهبانان حق نوشتن دارند.`origin`به عنوان یک نسخه ی خودت:

```bash
git clone https://github.com/YOUR-USERNAME/ai-engineering-from-scratch.git
cd ai-engineering-from-scratch

git checkout -b my-progress
# work through lessons, commit your code
git push origin my-progress
```

## استفاده کن
براي اين دوره، فقط به اين دستورات نياز داري:

| Command | When |
|---------|------|
| `git clone` | 获取 course repo |
| `git add` + `git commit` | 保存你的工作 |
| `git push` | 备份到 GitHub |
| `git checkout -b` | 在不破坏 main 的情况下尝试东西 |
| `git log --oneline` | 查看你做过什么 |

در این دوره نیازی به پایه های جدید نیست.

## تمرین
1. این ریپو، کلون این فورک، ایجاد یک نام`my-progress`شاخه، یک فایل بساز، آن را انجام بده، فشار آن را
2.  ایجاد یک `.gitignore`، حذف پرونده هاي نمونه ي بازرسي`.pt``.pth``.safetensors`)
3. استفاده کن`git log --oneline`به تاريخ انجام اين رپو نگاه کن و درس ها رو هم بخون

### 提示

**练习 1。**در GitHub 上点击 فورک, دوباره استفاده کنید `git clone`隆你自己的叉 地址──运行 `git push -u origin my-progress`بعد، توي گيت هاب، شکفت رو باز کن و مطمئن شو که اون توي ليست هست`my-progress`و شامل پرونده هات باشه

**练习 2。**در فهرست مخزن`.gitignore`文件中为每扩展名添加一条模式,例如 `*.pt`✿ برای هر نوع توسعه ایجاد یک فایل خالی و سپس اجرا`git status`این اسناد نباید در لیست پرونده های زیر نظر قرار گیرند.

**练习 3。**运行 `git log --oneline`,再运行`git log --oneline -- phases/00-setup-and-tooling`, فقط نشان دادن تغییر در مرحله ارسال شده`git show --stat <hash>`،بيني که چه پرونده هاي درسي اضافه شده

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Commit | “保存” | 你的整个 project 在某个时间点的 snapshot |
| Branch | “一个副本” | 指向某个 commit 的 pointer，会随着你的工作向前移动 |
| Merge | “合并 code” | 把一个 branch 的 changes 应用到另一个 branch |
| Remote | “云端” | 托管在其他地方的 repo 副本（GitHub、GitLab） |
