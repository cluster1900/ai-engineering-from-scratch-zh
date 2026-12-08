# مدل های جهان و پخش ویدئو

> یک مدل ویدئویی که می تواند چند ثانیه آینده را پیش بینی کند، یک دستگاه شبیه سازی جهان است.

**Type:** Learn + Build
**Languages:** Python
**Prerequisites:** Phase 4 Lesson 10 (Diffusion), Phase 4 Lesson 12 (Video Understanding), Phase 4 Lesson 23 (DiT + Rectified Flow)
**Time:** ~75 分钟

## هدف یادگیری
- 解释纯视频生成模型(سورا 2) و مدل جهانی با شرایط عمل(جنس 3، DreamerV3) تفاوت
-  توضیحات ویدیو DiT:پات های فضایی-زمان                                                                         `(T, H, W)`توجه مشترک توکن ها
- 追踪 World Model 如何接入机器人:VLM 规划 → ویدئو مدل 模拟 → 역动态 输出动作
- 针对给定用例 ((تخلیقی ویدیو٬ انٹراکتیو سیم٬ ترکیب رانندگی مستقل) در Sora 2٬Genie 3٬Runway GWM-1 Worlds٬Wan-Video 和 HunyuanVideo 之间做选择

## 问题
视频生成和世界模型在2026年走向融合―― یک مدل قادر به تولید连贯一分钟视频的模型، به نوعی آموخته است که جهان چگونه حرکت می کند:قطعی دائمی٬ گرانش٬ علت٬ سبک٬٬ اگر این پیش بینی را در حرکت ((向左走、打开门) شرایط کنید، مدل ویدیویی به یک شبیه ساز قابل یادگیری تبدیل می شود، می تواند جایگزین موتور بازی٬ شبیه ساز رانندگی یا محیط رباتیک باشد٬

تاثیرات بسیار خاص است. جنی 3 می تواند از یک تصویر ساده تولید شود محیط قابل بازی.

این دوره در مرحله 4 از دوره های معماری است. این دوره تولید تصاویر، درک ویدیو و استدلال عوامل را به الگوهای معماری در حال تغییر متصل می کند.

## 概念
### مدل جهانی

```mermaid
flowchart LR
    subgraph GEN["Pure video generation"]
        G1["Text / image prompt"] --> G2["Video DiT"] --> G3["Video frames"]
    end
    subgraph ACTION["Action-conditioned world model"]
        A1["Past frames + action"] --> A2["Latent-action video DiT"] --> A3["Next frames"]
        A3 --> A1
    end
    subgraph RL["World models for RL (DreamerV3)"]
        R1["State + action"] --> R2["Latent transition model"] --> R3["Next latent + reward"]
        R3 --> R1
    end

    style GEN fill:#dbeafe,stroke:#2563eb
    style ACTION fill:#fef3c7,stroke:#d97706
    style RL fill:#dcfce7,stroke:#16a34a
```

- **Sora 2**.در حال حاضر شما نمی توانید در راه اندازی کنترل کنید
- **Genie 3****GWM-1 Worlds****Mirage / Magica**آنها از مشاهده ویدئو در نتیجه اعمال پنهان، سپس آینده را پیش بینی در حرکت قرار می دهند. آنها به صورت متقابل: شما روی کلید یا دوربین متحرک، صحنه در پاسخ است.
- **DreamerV3**和经典 RL World Model 家族 در فضای غائب انجام پیش بینی،并带有显式行动定制,基于奖励信号 训练――视觉性较弱; اما برای نمونه موثر RL 更有用――

### معماری ویدیویی

```
Video latent:          (C, T, H, W)
Patchify (spatial):    grid of P_h x P_w patches per frame
Patchify (temporal):   group P_t frames into a temporal patch
Resulting tokens:      (T / P_t) * (H / P_h) * (W / P_w) tokens
```

کدگذاری موقعیت ها 3D  : برای هر یک`(t, h, w)`坐标使用 روتر یا یادگیری ادغام.

- **Full joint** تمام توکن ها حضور دارند تا تمام توکن ها$N$个 token 是 $O(N^2)$✿ برای طولانی مدت ✿
- **Divided** 交替执行 temporal attention ((همین موقعیت فضایی、跨时间:`(H*W) * T^2`) و توجه فضایی ((( همان زمان استپ、跨空间:`T * (H*W)^2`■ ■ TimeSformer و اکثر دیت های ویدیویی از این روش استفاده می کنند ■
- **Window** در `(t, h, w)`中使用局部窗──Video Swin 使用这种方式──

هر مدل پخش ویدئو سال 2026 از این سه مدل استفاده می کند، دوباره به حالت بندی AdaLN اضافه می شود (درسی 23) و جریان اصلاح شده است.

### 基于动作的: مدل های عمل پنهان

جنتی از طریق تشخیص و پیش بینی یک حرکت بین دو مرحله، برای هر یک یاد می گیرد.**latent action** سپس مدل کدگر  شرایطی در عمل غشای خارج شده از نتیجه بالا، نه در کلید کلید مشخص  در نتیجه ، کاربر می تواند یک عمل غشای مشخص شده است یا از نمونه جدید قبلی در میان یک، مدل تولید می شود 

Sora  کاملاً از حرکت عبور کرده است. decoder آن از توکن های زمان و فضا گذشته  پیش بینی توکن های زمان و فضا بعدی.

### اعتبار فیزیکی

سال 2026 اعلام شد که سورا 2 منتشر شده**physical plausibility**وزن٬ توازن٬ دوام اشیاء٬ علت و اثر٬ تیم از طریق امتیازات مصنوعی نمرات قابل قبولیت را اندازه گیری می کند٬ در مقایسه با Sora 1 ، این مدل در موقعیت سقوط اشیاء٬ برخورد نقش و شکست قصدی ((یک بار موفق نشد) ، پیشرفت قابل توجهی داشته است٬

احتمال پذیری هنوز هم یک مدل شکست خورده اصلی است. سال های 2024-2025 مردم از طعم ایتالیا یا نوشیدن آب با شیشه در ویدیو مشکلات نماد عدم وجود نمایش اشیاء پایدار را نشان داده است. سال های 2026 مدل ((سوره 2٬ رن و Gen-5٬ HunyuanVideo) این مشکلات را کاهش داد اما از بین نرفت.

### مدل های خود رانندگی جهان

مدل های دنیای رانندگی خواهد بود تولید بر اساس مسیرها٬ جعبه های متصل یا نقشه های ناوبری  شرایطی  واقعیت جاده صحنه٬ استفاده:

- **Cosmos-Drive-Dreams**(NVIDIA)  برای آموزش RL 生成数分钟驾驶视频。
- **Gaia-2**(Wayve)  به منظور ترکیب صحنه های شرایط مسیر ارزیابی سیاست
- **DrivingWorld**(تسلا)  模拟多样气,时间,交通条件
- **Vista**(بایت دانس)  响应式驾驶场景合成──

آنها جایگزین جمع آوری داده های واقعی گران قیمت شده برای پوشش موارد گوشه ای مانند شبانه راه رفتن در جاده ها، یخ زدن در جاده ها، انواع نادر خودرو شده اند؛ در غیر این صورت این موارد به چندین میلیون مایل رانندگی برای جمع آوری نیاز دارند.

### 机器人技术:VLM + مدل ویدئویی + دینامیک معکوس

در حال ظهور سه بخش روباتيكي:

1. **VLM**解析目标 ((拿起红色杯子),规划高层行动序列──
2. **Video generation model**模拟执行每动作会是什么样子,预测未来 N  مشاهدات
3. **Inverse dynamics model**提取会产生 این مشاهدات ٬ دستورات موتورهای خاص

این جایگزین شکل دادن پاداش و نمونه گران RL است. مدل جهانی مسئول تصورات است. دینامیک معکوس در سطح اجرای محاصره بسته است.

### ارزیابی

- **Visual quality** FVD (Fréchet Video Distance) 、 مطالعه کاربر
- **Prompt alignment** هر ارزیابی در سبک CLIPScore、VQA。
- **Physical plausibility** در مجموعه معیار بالا                                                                                                                                                                                                                                                            
- **Controllability**(به سمت مدل های دنیای تعاملی)  عمل → یکپارچگی مشاهده;you能否回到以前的状态?

### مدل نسخه ای از سال 2026

| Model | Use | Parameters | Output | License |
|-------|-----|------------|--------|---------|
| Sora 2 | text-to-video, audio | — | 1-min 1080p + audio | API only |
| Runway Gen-5 | text/image-to-video | — | 10s clips | API |
| Runway GWM-1 Worlds | interactive world | — | infinite 3D rollout | API |
| Genie 3 | interactive world from image | 11B+ | playable frames | research preview |
| Wan-Video 2.1 | open text-to-video | 14B | high-quality clips | non-commercial |
| HunyuanVideo | open text-to-video | 13B | 10s clips | permissive |
| Cosmos / Cosmos-Drive | autonomous driving sim | 7-14B | driving scenes | NVIDIA open |
| Magica / Mirage 2 | AI-native game engine | — | modifiable worlds | product |


```figure
v4-world-rollout
```

## ساختش
### مرحله 1: پیچ 3D ویدیو

```python
import torch
import torch.nn as nn


class VideoPatch3D(nn.Module):
    def __init__(self, in_channels=4, dim=64, patch_t=2, patch_h=2, patch_w=2):
        super().__init__()
        self.proj = nn.Conv3d(
            in_channels, dim,
            kernel_size=(patch_t, patch_h, patch_w),
            stride=(patch_t, patch_h, patch_w),
        )
        self.patch_t = patch_t
        self.patch_h = patch_h
        self.patch_w = patch_w

    def forward(self, x):
        # x: (N, C, T, H, W)
        x = self.proj(x)
        n, c, t, h, w = x.shape
        tokens = x.reshape(n, c, t * h * w).transpose(1, 2)
        return tokens, (t, h, w)
```

یک قدم شبیه به 3D conv هسته خواهد بود به عنوان یک پیچنده فضایی-زمان.`(T, H, W) -> (T/2, H/2, W/2)`. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .

### 步骤 2: کدگذاری موقعیت چرخش 3D

تعویضات موقعیت چرخش (RoPE) 分别沿 `t``h``w`轴应用:

```python
def rope_3d(tokens, t_dim, h_dim, w_dim, grid):
    """
    tokens: (N, T*H*W, D)
    grid: (T, H, W) sizes
    t_dim + h_dim + w_dim == D
    """
    T, H, W = grid
    n, seq, d = tokens.shape
    if t_dim + h_dim + w_dim != d:
        raise ValueError(f"t_dim+h_dim+w_dim ({t_dim}+{h_dim}+{w_dim}) must equal D={d}")
    assert seq == T * H * W
    t_idx = torch.arange(T, device=tokens.device).repeat_interleave(H * W)
    h_idx = torch.arange(H, device=tokens.device).repeat_interleave(W).repeat(T)
    w_idx = torch.arange(W, device=tokens.device).repeat(T * H)
    # Simplified: just scale channels by frequencies. Real RoPE rotates pairs.
    freqs_t = torch.exp(-torch.log(torch.tensor(10000.0)) * torch.arange(t_dim // 2, device=tokens.device) / (t_dim // 2))
    freqs_h = torch.exp(-torch.log(torch.tensor(10000.0)) * torch.arange(h_dim // 2, device=tokens.device) / (h_dim // 2))
    freqs_w = torch.exp(-torch.log(torch.tensor(10000.0)) * torch.arange(w_dim // 2, device=tokens.device) / (w_dim // 2))
    emb_t = torch.cat([torch.sin(t_idx[:, None] * freqs_t), torch.cos(t_idx[:, None] * freqs_t)], dim=-1)
    emb_h = torch.cat([torch.sin(h_idx[:, None] * freqs_h), torch.cos(h_idx[:, None] * freqs_h)], dim=-1)
    emb_w = torch.cat([torch.sin(w_idx[:, None] * freqs_w), torch.cos(w_idx[:, None] * freqs_w)], dim=-1)
    return tokens + torch.cat([emb_t, emb_h, emb_w], dim=-1)
```

این یک شکل افزودنی ساده شده است.

### 步骤 3: بلاک توجه تقسیم شده

```python
class DividedAttentionBlock(nn.Module):
    def __init__(self, dim=64, heads=2):
        super().__init__()
        self.time_attn = nn.MultiheadAttention(dim, heads, batch_first=True)
        self.space_attn = nn.MultiheadAttention(dim, heads, batch_first=True)
        self.ln1 = nn.LayerNorm(dim)
        self.ln2 = nn.LayerNorm(dim)
        self.ln3 = nn.LayerNorm(dim)
        self.mlp = nn.Sequential(nn.Linear(dim, 4 * dim), nn.GELU(), nn.Linear(4 * dim, dim))

    def forward(self, x, grid):
        T, H, W = grid
        n, seq, d = x.shape
        # time attention: same (h, w), across t
        xt = x.view(n, T, H * W, d).permute(0, 2, 1, 3).reshape(n * H * W, T, d)
        a, _ = self.time_attn(self.ln1(xt), self.ln1(xt), self.ln1(xt), need_weights=False)
        xt = (xt + a).reshape(n, H * W, T, d).permute(0, 2, 1, 3).reshape(n, seq, d)
        # space attention: same t, across (h, w)
        xs = xt.view(n, T, H * W, d).reshape(n * T, H * W, d)
        a, _ = self.space_attn(self.ln2(xs), self.ln2(xs), self.ln2(xs), need_weights=False)
        xs = (xs + a).reshape(n, T, H * W, d).reshape(n, seq, d)
        xs = xs + self.mlp(self.ln3(xs))
        return xs
```

توجه زمان در هر موقعیت فضایی در عرض زمان حضور؛ توجه فضا در هر موقعیت مختلف در عرض زمان حضور.$O(T^2 + (HW)^2)$操作,替代一个 $O((THW)^2)$操作──这是TimeSformer 和每个现代视频 DiT的核心──

### مرحله 4: 组合 یک ویدیو کوچک DiT

```python
class TinyVideoDiT(nn.Module):
    def __init__(self, in_channels=4, dim=64, depth=2, heads=2):
        super().__init__()
        self.patch = VideoPatch3D(in_channels=in_channels, dim=dim, patch_t=2, patch_h=2, patch_w=2)
        self.blocks = nn.ModuleList([DividedAttentionBlock(dim, heads) for _ in range(depth)])
        self.out = nn.Linear(dim, in_channels * 2 * 2 * 2)

    def forward(self, x):
        tokens, grid = self.patch(x)
        for blk in self.blocks:
            tokens = blk(tokens, grid)
        return self.out(tokens), grid
```

این یک ژنراتور ویدیویی کارآمد نیست؛ این یک نمایشی ساختاری است که نشان می دهد هر بخش از شکل درست است.

### مرحله 5: شکل ها را بررسی کنید

```python
vid = torch.randn(1, 4, 8, 16, 16)  # (N, C, T, H, W)
model = TinyVideoDiT()
out, grid = model(vid)
print(f"input  {tuple(vid.shape)}")
print(f"tokens grid {grid}")
print(f"output {tuple(out.shape)}")
```

پیچ کردن  بعد از انتظار `grid = (4, 8, 8)`و`out = (1, 256, 32)`; سر سپس به هر توکن برای پاسخ دادن به پیچ های فضایی-زمان، آماده un-patchify 回视频。

## استفاده کن
مدل تولید 2026 سال:

- **Sora 2 API**(OpenAI)  متن به ویدیو ٬同步音频٬ پریمیوم قیمت گذاری٬
- **Runway Gen-5 / GWM-1**(در حال اجرا)  تصویر به ویدئو ٬ دنیای تعاملی
- **Wan-Video 2.1 / HunyuanVideo**                       
- **Cosmos / Cosmos-Drive**(NVIDIA)  شبیه سازی رانندگی با وزن باز
- **Genie 3** پیش نمایش تحقیقات, نیاز به درخواست بازدید

构建 интерактив world-model demo: از وان ویدئو 开始以获得质量,再叠加一个潜伏动作适配器来实现交互性―― برای شبیه سازی رانندگی خودکار:Cosmos-Drive 是 2026 سال است.

现实中的 رباتیک:

1. هدف زبان -> VLM (Qwen3-VL) -> برنامه سطح بالا
2. برنامه -> مدل ویدیویی عمل پنهان -> انتشار تصور شده
3. راه اندازی -> مدل دینامیک معکوس -> اقدامات سطح پایین
4. 执行 Actions -> مشاهده به مرحله 1 برگردانده شده است

## تحویلش بده
本课产 出:

- `outputs/prompt-video-model-picker.md`                                                                                                                                                                                                                                                              
- `outputs/skill-physical-plausibility-checks.md` یک تعریف خودکار بررسی کردن مهارت استقرار اشیاء٬ گرانش٬ ادامه) برای استفاده در تحویل قبل از بررسی هر چیزی تولید می شود.

## تمرین
1. **(Easy)**计算一个 5 秒 360p 视频在补丁 t=2、补丁 h=8、补丁 w=8 时的代币数――推理这个规模下关注内存需求――
2. **(Medium)**بگذارید بلاک توجه تقسیم شده بالا  جایگزین به بلاک توجه مشترک کامل،并测量形和参数计量── توضیح دهید چرا مدل های ویدیویی واقعی 必须使用分心──
3. **(Hard)**构建一个最小潜伏视频模型:使用 `(frame_t, action_t, frame_{t+1})`3D بازی ساده (چشم) ، آموزش یک مبتنی بر عمل  شرایط کوچک ویدیو DiT،并展示不同动作会产生不同的下一──

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| World model | “Learned simulator” | 一个在给定 state 和 action 时预测未来 observations 的模型 |
| Video DiT | “Spacetime transformer” | 使用 3D patchification 和 divided attention 的 Diffusion transformer |
| Latent action | “Inferred control” | 从帧对中推断出的离散或连续 action latent；用于条件化 next-frame generation |
| Divided attention | “Time then space” | 每个 block 中的两个 attention 操作：先跨时间，再跨空间，用来让 $O(N^2)$ 保持可控 |
| Object permanence | “Things stay real” | video models 必须学会的场景属性；在食物、玻璃器皿上的经典失败模式 |
| FVD | “Fréchet Video Distance” | FID 的视频等价物；主要 visual quality metric |
| Inverse dynamics model | “Observations to actions” | 给定 `(state, next state)`，输出连接二者的 action；闭合 robotics loop |
| Cosmos-Drive | “NVIDIA driving sim” | 用于 RL 和 evaluation 的 open-weights autonomous-driving world model |

## 延伸阅读
- [Sora technical report (OpenAI)](https://openai.com/index/video-generation-models-as-world-simulators/)
- [Genie: Generative Interactive Environments (Bruce et al., 2024)](https://arxiv.org/abs/2402.15391) مدل های دنیای عمل غش
- [TimeSformer (Bertasius et al., 2021)](https://arxiv.org/abs/2102.05095) توجه تقسیم شده از ترانسفورماتورهای ویدیویی
- [DreamerV3 (Hafner et al., 2023)](https://arxiv.org/abs/2301.04104) با استفاده از مدل های جهانی RL
- [Cosmos-Drive-Dreams (NVIDIA, 2025)](https://research.nvidia.com/labs/toronto-ai/cosmos-drive-dreams/) مدل جهانی رانندگی
- [Top 10 Video Generation Models 2026 (DataCamp)](https://www.datacamp.com/blog/top-video-generation-models)
- [From Video Generation to World Model — survey repo](https://github.com/ziqihuangg/Awesome-From-Video-Generation-to-World-Model/)
