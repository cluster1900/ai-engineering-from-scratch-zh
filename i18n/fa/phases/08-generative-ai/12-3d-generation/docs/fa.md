# نسل 3D

> 3D یکی از قوی ترین روش های 2D به 3D است. پیشرفت سال 2023 در تولید 3D Gaussian Splating است.

**Type:** Learn
**Languages:** Python, TypeScript
**先修要求:**مرحله 4 (رؤیا) ، مرحله 8 · 07 (تفرق غش)
**Time:** ~45 minutes

## 问题

3D  محتوا سخت پردازش:

- **表示。**شبکه های شبکه های فوکسل، میدان های فاصله امضاء شده (SDF) ، میدان های نورال رادیانس (NeRF) ، غوسیان های سه بعدی
- **数据稀缺。**ImageNet دارای 14M 张图像──最大的干净 3D 数据集(Objaverse-XL, 2023) حدود 10M 个物体,其中大部分质量较低──
- **内存。**یک شبکه 5123 ووکسل دارای 128 میلیون ووکسل است. یک صحنه قابل استفاده NeRF نیاز به 1 میلیون نمونه/شعاع دارد.
- **监督。**برای تصاویر دو بعدی، پیکسل هایی دارید. برای تصاویر سه بعدی، معمولاً تعداد کمی از تصاویر دو بعدی را دارید و باید به آن ها برسید.

مرحله اول، با استفاده از مدل Diffusion 生成 *2D چند منظره ای تصاویر *。 مرحله دوم،把这些图像拟合成一种 *3D نمایش*(通常是高斯的布)。

## 概念

![3D generation: multi-view diffusion + 3D reconstruction](../assets/3d-generation.svg)

### نشان دادن:3D گاسین اسپلاتینگ (Kerbl و همکارانش، 2023)

وضع صحنه را به شکل حدود 1M 个 3D Gaussians 组成的云―― هر کدام دارای 59 个参数: موقعیت (3) ٬covariance (6, یا quaternion 4 + مقیاس 3) ٬ opacity (1) ٬ spherical-harmonics color ((درجات 3 时为 48,درجات 0 时为 3) ٬

رندرینگ = پروژکتور + آلفا ترکیب کردن。快(4090 上 1080p 约 100 fps)。可微。通过 Gradient Descent برای عکس های واقعی زمین 拟合。 یک صحنه می تواند در سطح مصرف GPU 上用 5-30 分钟完成拟合。

دو تا از سال های 2023 تا 2024:
- **Generative Gaussian splats。**LGM、LRM、InstantMesh 等 مدل مستقیما از یک张 یا چند张 تصویر پیش بینی ابر گاوسی
- **4D Gaussian Splatting。**带有每框架对冲的高斯人,用于动态场景──

### پخش چند منظره

یک مدل انتشار از یک تصویر پیش تر آموزش داده شده، به آن اجازه می دهد تا از یک تصویر متن یا یک تصویر ساده به یک تصویر مشابه تولید شود.

### خط لوله های متن به 3D

| Model | Input | Output | Time |
|-------|-------|--------|------|
| DreamFusion (2022) | text | NeRF via SDS | 每个 asset ~1 小时 |
| Magic3D | text | mesh + texture | ~40 分钟 |
| Shap-E (OpenAI, 2023) | text | implicit 3D | ~1 分钟 |
| SJC / ProlificDreamer | text | NeRF / mesh | ~30 分钟 |
| LRM (Meta, 2023) | image | triplane | ~5 秒 |
| InstantMesh (2024) | image | mesh | ~10 秒 |
| SV3D (Stability, 2024) | image | novel views | ~2 分钟 |
| CAT3D (Google, 2024) | 1-64 images | 3D NeRF | ~1 分钟 |
| TripoSR (2024) | image | mesh | ~1 秒 |
| Meshy 4 (2025) | text + image | PBR mesh | ~30 秒 |
| Rodin Gen-1.5 (2025) | text + image | PBR mesh | ~60 秒 |
| Tencent Hunyuan3D 2.0 (2025) | image | mesh | ~30 秒 |

2025-2026 方向:适合游戏引擎的、带 PBR مواد مستقیم متن به شبکه مدل هایی── برای اشیاء عمومی، پخش چند منظره در میان مرحله هنوز بهترین ترکیب برای نشان دادن است──

### (نورف)

میدان نورال تابش (Mildenhall و همکاران، 2020) ✿ یک MLP کوچک 接收 `(x, y, z, view direction)`و صادرات`(color, density)`△ از طریق اشعه ها 积分 انجام شود △质量上优于基于网的新视图合成,但 render速度慢100-1000倍──对大多数实时用途已被Gaussian splatting 取代,但在研究中仍占主导地位──


```figure
v4-3d-multiview
```

## ساختش

`code/main.py`实现 یک نسخه玩具 2D Gaussian splating 拟合:把一个合成目标图像(平滑梯)表示为 2D Gaussian splats 的和──通过 Gradient Descent 优化位置、颜色 和 覆盖性,以匹配目标──你会看到两个核心操作:前进 render(splat + alpha-composite) 和通过 Gradient Descent 拟合──

### 步骤 1: 2D اسپلات گاوسی

```python
def gaussian_at(x, y, gaussian):
    px, py = gaussian["pos"]
    sigma = gaussian["sigma"]
    d2 = (x - px) ** 2 + (y - py) ** 2
    return math.exp(-d2 / (2 * sigma * sigma))
```

### مرحله 2: از طریق جمع کردن جای های اضافی

```python
def render(image_size, gaussians):
    img = [[0.0] * image_size for _ in range(image_size)]
    for g in gaussians:
        for y in range(image_size):
            for x in range(image_size):
                img[y][x] += g["color"] * gaussian_at(x, y, g)
    return img
```

واقعاً 3D گاوسی splatting 会按深度对 گاوسی 排序,并按顺序 ألفا-کمپوزیت。 نسخه 2D ما 玩具只是求和。

### مرحله 3: با گرادینت نزول 拟合

```python
for step in range(steps):
    pred = render(size, gaussians)
    loss = mse(pred, target)
    gradients = compute_grads(pred, target, gaussians)
    update(gaussians, gradients, lr)
```

## 陷

- **View inconsistency。**اگر به طور مستقل 4 دیدگاه تولید کنید، اما آنها با ساختار اشیاء مطابقت ندارند، 3D 拟合会变模糊――修复: با استفاده از انتشار چند دیدگاه توجه مشترک――
- **Back-side hallucination。**单图像 → 3D 必须想象看不见的一侧――质量差异极大――
- **Gaussian splat explosion。**无约束训练会增长到10M اسپلات并过拟合──Densification + pruning heuristics(来自3D-GS 原论文) 是必要的──
- **Topology issues。**از شبکه های زمینه های ضمنی (SDF) معمولا دارای سوراخ یا خود-تقاطعها هستند.
- **训练数据许可。**مجوز Objaverse 混杂; استفاده تجاری از مدل و الگوی

## استفاده کن

| Task | 2026 pick |
|------|-----------|
| 从照片进行场景重建 | Gaussian splatting (3DGS, Gsplat, Scaniverse) |
| 面向游戏的 Text-to-3D object | Meshy 4 or Rodin Gen-1.5 (PBR output) |
| Image-to-3D | Hunyuan3D 2.0, TripoSR, InstantMesh |
| 从少量图像进行 Novel-view synthesis | CAT3D, SV3D |
| 动态场景重建 | 4D Gaussian Splatting |
| Avatar / clothed human | Gaussian Avatar, HUGS |
| Research / SOTA | 上周刚发布的任何东西 |

برای انتشار تولید در لوله بازی یا تجارت الکترونیک در 3D: Meshy 4 یا Rodin Gen-1.5 输出可直接进入 Unity / Unreal PBR میش ها

## تحویلش بده

保存 `outputs/skill-3d-pipeline.md` مهارت در دریافت یک خلاصه ۳ بعدی (استفاده: متن / یک تصویر / چند تصویر) ؛ ورودی: میش / سپلات / NeRF؛ استفاده: رندر / بازی / VR) ،并输出: پایپ لاین (پیپ لاین) ؛ انتشار چند منظره + مناسب یا مدل میش مستقیم)

## تمرین

1. **Easy。**4 16 64 تا گاسین ها`code/main.py` گزارش نهایی MSE در مقابل هدف
2. **Medium。**扩展为 رنگ گاسیان (RGB) ――确认重建匹配 هدف رنگ الگوی――
3. **Hard。**استفاده از gsplat یا Nerfstudio، از 50 عکس گرفتن 重建真实物体―― گزارش زمان مناسب و دید های طولانی بالا از نهایی SSIM――

## 关键术语
| Term | 人们怎么说 | 它实际意味着什么 |
|------|------------|------------------|
| 3D Gaussian Splatting | "3DGS" | 把场景作为 3D Gaussians 的 cloud；可微的 alpha-composite render。 |
| NeRF | "Neural radiance field" | 在 3D point 输出 color + density 的 MLP；通过 ray integration render。 |
| Triplane | "Three 2-D planes" | 把 3D 分解成三个 2-D axis-aligned feature grids；比 volumetric 更便宜。 |
| SDS | "Score distillation sampling" | 使用 2D-diffusion score 作为 pseudo-Gradient 来训练 3D model。 |
| Multi-view diffusion | "Many views at once" | 输出一批一致 camera views 的 Diffusion model。 |
| PBR | "Physically-based rendering" | 具有 albedo、roughness、metallic、normal channels 的 material。 |
| Densification | "Grow splats" | 3DGS 训练 heuristic：在高 Gradient 区域 split / clone splats。 |

## 生产备注:3D هنوز زیربنای مشترک وجود ندارد

不同于图片(لاتنت انتشار + DiT) 和视频(Space-Temporal DiT),2026 سال 3D هنوز هیچ یک راه اندازی اصلی ندارد.

- **NeRF / triplane。**انفرنس هم رادای مارشینگ + هر نمونه یک بار MLP جلو٬ یک بار 5122 render  نیاز به چند میلیون بار MLP جلو٬ نمونه های پرتو پرتو فعال٬ SDPA/xformers 适用٬
- **Multi-view diffusion + LRM reconstruction。**两阶段管道。 مرحله 1(多视频 DiT) 是和 درس 07 一样 Diffusion server。 مرحله 2(LRM трансформатор) 是对视频的一次性前进通过──整体延迟配置是diffusion + one-shot,因此必须按阶段选择服务原始性──
- **SDS / DreamFusion。**بهینه سازی در هر دارایی، نه نتیجه گیری، بلکه ایجاد شغل، نه مدیریت درخواست.

برای اکثر محصولات 2026، پاسخ درست این است که به صورت درخواست، مدل انتشار چند منظره را اجرا کنید، به طور مختلف بازسازی تا 3DGS، و به طور کامل 3DGS را برای مشاهده در زمان واقعی استفاده کنید.

## 延伸阅读
- [Mildenhall et al. (2020). NeRF: Representing Scenes as Neural Radiance Fields](https://arxiv.org/abs/2003.08934) نی آر ایف
- [Kerbl et al. (2023). 3D Gaussian Splatting for Real-Time Radiance Field Rendering](https://arxiv.org/abs/2308.04079) 3DGS
- [Poole et al. (2022). DreamFusion: Text-to-3D using 2D Diffusion](https://arxiv.org/abs/2209.14988) SDS。
- [Liu et al. (2023). Zero-1-to-3: Zero-shot One Image to 3D Object](https://arxiv.org/abs/2303.11328) صفر123。
- [Shi et al. (2023). MVDream](https://arxiv.org/abs/2308.16512) پخش چند منظره
- [Hong et al. (2023). LRM: Large Reconstruction Model for Single Image to 3D](https://arxiv.org/abs/2311.04400) LRM。
- [Gao et al. (2024). CAT3D: Create Anything in 3D with Multi-View Diffusion Models](https://arxiv.org/abs/2405.10314) CAT3D
- [Stability AI (2024). Stable Video 3D (SV3D)](https://stability.ai/research/sv3d) SV3D
