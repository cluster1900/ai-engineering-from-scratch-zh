# Docker برای AI

> کانتینر ها به صورت گذشته روی دستگاه من می توانند اجرا شوند.

**Type:** Build
**Languages:** Docker
**Prerequisites:** Phase 0, Lessons 01 and 03
**Time:** ~60 分钟

## اهداف یادگیری

- از فایل Docker  ساخت تصویر Docker GPU فعال، شامل CUDA、PyTorch و کتابخانه های AI
- دایرکتوری های میزبان را به عنوان حجم نصب کنید تا در کانتینر بازسازی شود  میان مدل های پایدار سازی٬ مجموعه داده ها و کد
-  تنظیم NVIDIA کنتینر ابزار، اجازه کنتینر  داخلی می تواند دسترسی به GPUs
- استفاده از Docker ترکیب 编排多服务 AI برنامه های کاربردی ((سرور تعبیر + پایگاه داده ویکتور)

## 问题

شما در لپ تاپ بالا با استفاده از PyTorch 2.3、CUDA 12.4 و Python 3.12  آموزش یک مدل٬ همکاران شما با استفاده از PyTorch 2.1、CUDA 11.8 و Python 3.10٬ مدل شما در دستگاه های خود را سقوط٬ دوکتر فایل شما در هر دو طرف قادر به کار٬٬

پروژه های هوش مصنوعی کابوس های وابستگی هستند. یک دسته نمادی از جمله Python,PyTorch,CUDA رانندگان,cuDNN, سیستم سطح C کتابخانه ها و همچنین مانند فلش-attn به همین ترتیب نیاز به پیکج های تخصصی برای نسخه های کامپیلر دقیق.

## 概念

Docker خواهد کرد کد شما, زمان اجرا, کتابخانه ها و ابزار سیستم بسته به یک واحد جداسازی نامیده می شود ظرف. می توان آن را به عنوان یک ماشین مجازی سبک در نظر گرفته شود, فقط آن را به اشتراک گذاری هسته OS میزبان, و نه اجرا هسته خود را, بنابراین راه اندازی فقط چند ثانیه, و نه چند دقیقه.

```mermaid
graph TD
    subgraph without["Without Docker"]
        A1["Your machine<br/>Python 3.12<br/>CUDA 12.4<br/>PyTorch 2.3"] -->|crashes| X1["???"]
        A2["Their machine<br/>Python 3.10<br/>CUDA 11.8<br/>PyTorch 2.1"] -->|crashes| X2["???"]
        A3["Server<br/>Python 3.11<br/>CUDA 12.1<br/>PyTorch 2.2"] -->|crashes| X3["???"]
    end

    subgraph with_docker["With Docker — Same image everywhere"]
        B1["Your machine<br/>Python 3.12 | CUDA 12.4<br/>PyTorch 2.3 | Your code"]
        B2["Their machine<br/>Python 3.12 | CUDA 12.4<br/>PyTorch 2.3 | Your code"]
        B3["Server<br/>Python 3.12 | CUDA 12.4<br/>PyTorch 2.3 | Your code"]
    end
```

### چرا پروژه های هوش مصنوعی بیشتر از پروژه های بیشتر Docker نیاز دارند

1. **GPU drivers 很脆弱。**کد CUDA 12.4 不能在 CUDA 11.8 上运行── در کانتینر جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا جدا

2. **Model weights 很大。**یک مدل پارامتر 7B در fp16 پایین 14 GB دارد. شما نمی خواهید در هر بار بازسازی دوباره آن را دانلود کنید. حجم های Docker اجازه می دهد تا شما از نصب میزبان یک دایرکتوری مدل را انتخاب کنید.

3. **Multi-service architectures 很常见。**یک برنامه واقعی هوش مصنوعی نیست فقط یک اسکریپت پایتون است. این یک سرور نتیجه گیری است. برای استفاده از پایگاه داده ویکتور RAG، ممکن است وب فرونتند نیز وجود داشته باشد.

### 关键词汇

| Term | What it means |
|------|---------------|
| Image | 只读 template。你的 recipe。由 Dockerfile 构建。 |
| Container | image 的运行实例。你的 kitchen。 |
| Dockerfile | 构建 image 的 instructions。逐层构建。 |
| Volume | 可在 container restarts 后保留的持久化 storage。 |
| docker-compose | 用 YAML 定义 multi-container applications 的工具。 |

### مدل های ظرفی که معمولا در AI دیده می شوند

```
Dev Container
  完整 toolkit。Editor support。Jupyter。Debugging tools。
  用于 development 和 experimentation。

Training Container
  最小化。只有 training script 和 dependencies。
  在 GPU clusters 上运行。没有 editor，没有 Jupyter。

Inference Container
  为 serving 优化。Small image。Fast cold start。
  在 production 中运行于 load balancer 后方。
```


```figure
s0-image-layers
```

## آن را بسازید

### مرحله اول: نصب Docker

```bash
# macOS
brew install --cask docker
open /Applications/Docker.app

# Ubuntu
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
# Log out and back in for group change to take effect
```

验证:

```bash
docker --version
docker run hello-world
```

### مرحله 2: نصب NVIDIA کنتینر ابزارک ((带 NVIDIA GPU 的 Linux)

این اجازه می دهد تا کانتینر های Docker قادر به دسترسی به GPU شما باشد. MacOS و Windows (WSL2) کاربران می توانند از طریق این سیستم عامل ها به روش های مختلف از طریق GPU پردازش کنند.

```bash
distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
curl -s -L https://nvidia.github.io/libnvidia-container/$distribution/libnvidia-container.list | \
    sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
    sudo tee /etc/apt/sources.list.d/nvidia-container-toolkit.list

sudo apt-get update
sudo apt-get install -y nvidia-container-toolkit
sudo nvidia-ctk runtime configure --runtime=docker
sudo systemctl restart docker
```

در ظرف داخل آزمون دسترسی GPU:

```bash
docker run --rm --gpus all nvidia/cuda:12.4.1-base-ubuntu22.04 nvidia-smi
```

اگه اطلاعات گپيو رو ديدي، تو ابزار رو درست بيان کن

### مرحله سوم: درک تصاویر پایه

选择正确的基image 可以节省数小时调试时间──

```
nvidia/cuda:12.4.1-devel-ubuntu22.04
  完整 CUDA toolkit。包含 compilers。
  Use for: 构建需要 nvcc 的 packages（flash-attn、bitsandbytes）
  Size: ~4 GB

nvidia/cuda:12.4.1-runtime-ubuntu22.04
  仅 CUDA runtime。没有 compilers。
  Use for: 运行 pre-built code
  Size: ~1.5 GB

pytorch/pytorch:2.6.0-cuda12.4-cudnn9-runtime
  基于 CUDA 预装 PyTorch。
  Use for: 跳过 PyTorch install step
  Size: ~6 GB

python:3.12-slim
  没有 CUDA。仅 CPU。
  Use for: CPU inference、lightweight tools
  Size: ~150 MB
```

### مرحله 4: برای توسعه هوش مصنوعی 编写 Dockerfile

اینم`code/Dockerfile`در میان دوکرفایل٬ به مرحله به مرحله:

```dockerfile
FROM --platform=linux/amd64 nvidia/cuda:12.4.1-devel-ubuntu22.04

ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    software-properties-common \
    git \
    curl \
    build-essential \
    && add-apt-repository -y ppa:deadsnakes/ppa \
    && apt-get update && apt-get install -y --no-install-recommends \
    python3.12 \
    python3.12-venv \
    python3.12-dev \
    && rm -rf /var/lib/apt/lists/*

RUN update-alternatives --install /usr/bin/python python /usr/bin/python3.12 1

RUN curl -sSL https://raw.githubusercontent.com/pypa/get-pip/3b73145063be545b649ad9ca83ea8da5fc915a4f/public/get-pip.py -o /tmp/get-pip.py \
    && echo "a341e1a43e38001c551a1508a73ff23636a11970b61d901d9a1cad2a18f57055  /tmp/get-pip.py" | sha256sum -c - \
    && python /tmp/get-pip.py \
    && rm /tmp/get-pip.py \
    && update-alternatives --install /usr/bin/pip pip /usr/local/bin/pip3.12 1

RUN python -m pip install --no-cache-dir --upgrade pip setuptools wheel

RUN python -m pip install --no-cache-dir \
    torch==2.6.0+cu124 \
    torchvision==0.21.0+cu124 \
    torchaudio==2.6.0+cu124 \
    --index-url https://download.pytorch.org/whl/cu124

RUN python -m pip install --no-cache-dir \
    numpy \
    pandas \
    scikit-learn \
    matplotlib \
    jupyter \
    transformers \
    datasets \
    accelerate \
    safetensors

WORKDIR /workspace

VOLUME ["/workspace", "/models"]

EXPOSE 8888

CMD ["python"]
```

ساختش:

```bash
docker build -t ai-dev -f phases/00-setup-and-tooling/07-docker-for-ai/code/Dockerfile .
```

第一次会花一些时间(下载 CUDA پایه تصویر + PyTorch) ・・・后续构建 会使用缓存层。

**macOS / Apple Silicon（M1/M2/M3/M4）：** `FROM`در خط`--platform=linux/amd64`درست همین بود که این ساخت به Mac موفق شد. تصویر پایه CUDA نیز به دست 64 تغییر می دهد.`cu124`چرخ ها، پس`pip install torch==2.6.0+cu124`این طبقه شکست میخواد، خبرگزاری`No matching distribution found for torch==2.6.0+cu124`△ پلتفرم ثابت 会拉取 x86_64 تصویر 并在模拟下运行:بناء 更慢,容器 也没有 GPU(Mac 上本来就没有 CUDA)`docker run`命令中去掉 `--gpus all` برای انجام GPU در Apple Silicon ٫٫ لطفا با استفاده از MPS در درس 01 ساخت برنامه اصلی زندگی، این تصویر را به همراه GPU NVIDIA x86_64 لینوکس ٬

运行它:

```bash
docker run --rm -it --gpus all \
    -v $(pwd):/workspace \
    -v ~/models:/models \
    ai-dev python -c "import torch; print(f'PyTorch {torch.__version__}, CUDA: {torch.cuda.is_available()}')"
```

در ظرف داخل کار Jupyter:

```bash
docker run --rm -it --gpus all \
    -v $(pwd):/workspace \
    -v ~/models:/models \
    -p 8888:8888 \
    ai-dev jupyter notebook --ip=0.0.0.0 --port=8888 --no-browser --allow-root
```

### مرحله 5: برای استفاده از داده ها و مدل های حجم

حجم بالا برای هوش مصنوعی 工作至关重要── بدون آنها، دانلود مدل 14 گیگابایت شما می تواند در ظرف 停止 پس از ناپدید شدن──

```bash
# Mount your code
-v $(pwd):/workspace

# Mount a shared models directory
-v ~/models:/models

# Mount datasets
-v ~/datasets:/data
```

در متن آموزش شما، از راه نصب اضافه شده:

```python
from transformers import AutoModel

model = AutoModel.from_pretrained("/models/llama-7b")
```

مدل 位于您的主机文件系统 上──你可以随意重新构建容器,而无需重新下载──

### مرحله 6: Docker Compose برای برنامه های AI چند سرویس

یک برنامه واقعی RAG  نیاز به سرور نتیجه گیری و پایگاه داده ویکتورها。Docker Compose 用一条命令运行两者。

见 `code/docker-compose.yml`:

```yaml
services:
  ai-dev:
    build:
      context: .
      dockerfile: Dockerfile
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: all
              capabilities: [gpu]
    volumes:
      - ../../../:/workspace
      - ~/models:/models
      - ~/datasets:/data
    ports:
      - "8888:8888"
    stdin_open: true
    tty: true
    command: jupyter notebook --ip=0.0.0.0 --port=8888 --no-browser --allow-root

  qdrant:
    image: qdrant/qdrant:v1.12.5
    ports:
      - "6333:6333"
      - "6334:6334"
    volumes:
      - qdrant_data:/qdrant/storage

volumes:
  qdrant_data:
```

启动所有服务:

```bash
cd phases/00-setup-and-tooling/07-docker-for-ai/code
docker compose up -d
```

حالا ظرف هوش مصنوعی شما ميتونه از طریق نام سرویس باشه`http://qdrant:6333`访问 پایگاه داده ویکتورها。Docker Compose 会自动创建 مشترک شبکه。

از ظرف هوش مصنوعی 内测试连接:

```python
from qdrant_client import QdrantClient

client = QdrantClient(host="qdrant", port=6333)
print(client.get_collections())
```

停止所有服务:

```bash
docker compose down
```

اضافه شد`-v`همچنین حذف حجم:

```bash
docker compose down -v
```

### مرحله 7: دستورات Docker استفاده شده در AI 工作中

```bash
# List running containers
docker ps

# List all images and their sizes
docker images

# Remove unused images (reclaim disk space)
docker system prune -a

# Check GPU usage inside a running container
docker exec -it <container_id> nvidia-smi

# Copy a file from container to host
docker cp <container_id>:/workspace/results.csv ./results.csv

# View container logs
docker logs -f <container_id>
```

## ازش استفاده کن

شما اکنون دارای محیط توسعه هوش مصنوعی قابل تکرار هستید.

- استفاده کنید`docker compose up`همزمان با شروع محیط توسعه و پایگاه داده متری خود را
- کد، مدل ها و داده ها را به عنوان حجم نصب کنید تا اطمینان حاصل کنید که بین بازسازی ها هیچ محتوا از دست نمی رود
- وقتی که درس نیاز به بسته های جدید پایتون دارد، آن را به فایل Docker اضافه کنید و دوباره آن را بسازید
- با هم تیمیت ها فایل دوکرت رو به اشتراک بگذار... اونا کاملاً به هم محیط می رسند...

### بدون گپيو؟

移除 `--gpus all`پرچم و NVIDIA تعینات بلاک٬ کانتینر  هنوز هم برای درس های مبتنی بر CPU استفاده می شود٬ PyTorch 会自动检测没有 CUDA,并倒退到CPU٬

## تمرین

1. 构建 Dockerfile و داخل کانتینر `python -c "import torch; print(torch.__version__)"`
2.  راه اندازی استیک دوکر ترکیب,并验证可从AI容器 访问 `http://qdrant:6333/collections`بالاى Qdrant
3. .`flask`添加到Dockerfile,重建, و پورت 5000 上运行一个简单API服务器──使用 `-p 5000:5000`نقشه 端口
4. استفاده کنید`docker images`اندازه تصویر را اندازه گیری کنید`devel`切换到 `runtime`,并比较大小

### 提示

**练习 1。**用课程中`docker build -t ai-dev -f phases/00-setup-and-tooling/07-docker-for-ai/code/Dockerfile .`命令构建,再通过 `docker run --rm ai-dev`در ظرف اجرا کنید. در مک بالا، بر اساس دستورالعمل آموزش`--gpus all`◊ ظرف باید چاپ شود`2.6.0`开头的版本号――

**练习 2。**در`code/`文件中运行 `docker compose up -d`، دوباره استفاده کن`docker compose exec ai-dev bash`در`ai-dev`服务中打开 shell.`curl http://qdrant:6333/collections`؛ برگردان JSON 就说明服务名能在构成网络内解析

**练习 3。**در فایل Docker در داخل اضافه شده`RUN pip install flask`, بازسازی ,并用 `host="0.0.0.0"`启动 سرور، چون سرور میزبان محلی فقط در ظرف بسته شده است نمی تواند از خارج از ظرف دسترسی داشته باشد ٬ در دستگاه شما باز شود `http://localhost:5000`, تایید端口映射有效──

**练习 4。**运行 `docker images ai-dev`، ثبت اندازه 列──将 `FROM`در میان`devel`改为 `runtime`, با استفاده از برچسب جدید  ساخت ، دوباره مقایسه دو عکس اندازه; زمان اجرا  عکس شامل سازنده و فایل اصلی نیست

## 关键术语

| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Container | “Lightweight VM” | 使用 host kernel 的隔离进程，拥有自己的 filesystem 和 network |
| Image layer | “Cached step” | 每条 Dockerfile instruction 都会创建一个 layer。未变化的 layers 会被 cached，因此 rebuilds 很快。 |
| NVIDIA Container Toolkit | “GPU in Docker” | 一个 runtime hook，通过 `--gpus` flag 将 host GPUs 暴露给 containers |
| Volume mount | “Shared folder” | host 上映射进 container 的目录。container 停止后 changes 仍会保留。 |
| Base image | “Starting point” | 你的 Dockerfile 基于其构建的 `FROM` image。它决定了预装内容。 |
