# 调试 شبکه های عصبی

> شبکه ی شما 编译成功了――它运行了――它产生了一个数字――这个数字是错误的,而且什么都没有崩――欢迎来到最难的类型调试:没有错误消息的调试――

**类型：**ساخت
**语言：**پیتون، پیتورچ
**前置要求：**مرحله ۳ درس های 01-10 (به خصوص بازپاش، عملکردهای از دست دادن، بهینه سازی)
**时间：**~ 90 دقیقه

## هدف یادگیری

- استفاده از سیستماتیک سازی دیبگینگ 策略诊断常见 عصبی شبکه 故障(NaN از دست دادن、平坦的损失曲线、overfitting、oscillation)
- 应用 "overfit one batch" 技术,验证 مدل معماری 和 آموزش حلقه ی یا نه درست
- 检查 درجه بندی بزرگی  توزیع فعال سازی و نورم وزن، برای شناسایی ناپدید شدن / انفجار درجه بندی 问题
- 构建 یک چک لیست دیبگینگ، پوشش لوله داده ها٬ معماری مدل٬ از دست دادن عملکرد٬ بهینه سازی و نرخ یادگیری 问题

## 问题

传统软件坏掉时会崩── null pointer 会抛出例外──类型不匹配 会在编译时间中失败──off-by-one error 会产生明显错误的输出──

شبکه های عصبی این کار رو نمی کنن

یک شبکه عصبی خراب شده به طور کامل اجرا می شود، یک ارزش از دست دادن را چاپ می کند، و پیش بینی ها را صادر می کند. از دست دادن ممکن است کاهش یابد. پیش بینی ها ممکن است منطقی به نظر برسد. اما مدل درست است. اشتباه می کند: یاد گرفتن میانگارهای کوتاه، صدای حافظه، یا دریافت حداقل محلی بی فایده. محققان گوگل تخمین زده اند که 60 تا 70 درصد از دیبگ کردن ML در اشکال "خاموش" زمان را صرف می کنند. آنها اشتباه ایجاد نمی کنند، بلکه کیفیت مدل را کاهش می دهند.

بین یک مدل قابل کار و یک مدل خراب شده، همیشه فقط یک خط کد اشتباه قرار دادن: فقدان`zero_grad()`、转置的尺寸、偏差 10x 的学习率──经典的"وصفه آموزش شبکه های عصبی" (۱۹۹۹)开篇就说:" شایع ترین اشتباهات شبکه های عصبی، خطا هایی هستند که سقوط نمی کنند".

اين درس به تو ميگه که اين حشرات رو پيدا کني

## 核心概念

### تغییر طرز فکر

忘掉 چاپ و پرای 式调试――Nural Network debugging 需要系统化方法,因为反回路 很慢 (هر بار تمرین 需要几分钟到几小时) ، و علائم نیز بسیار模糊 (خسارت بد)

قانون طلا:**从简单开始，一次只增加一个复杂度，并独立验证每一部分。**

```mermaid
flowchart TD
    A["Loss not decreasing"] --> B{"Check learning rate"}
    B -->|"Too high"| C["Loss oscillates or explodes"]
    B -->|"Too low"| D["Loss barely moves"]
    B -->|"Reasonable"| E{"Check gradients"}
    E -->|"All zeros"| F["Dead ReLUs or vanishing gradients"]
    E -->|"NaN/Inf"| G["Exploding gradients"]
    E -->|"Normal"| H{"Check data pipeline"}
    H -->|"Labels shuffled"| I["Random-chance accuracy"]
    H -->|"Preprocessing bug"| J["Model learns noise"]
    H -->|"Data is fine"| K{"Check architecture"}
    K -->|"Too small"| L["Underfitting"]
    K -->|"Too deep"| M["Optimization difficulty"]
```

### علائم ۱: از دست دادن 不下降

این شایع ترین شکایت است. در حال اجرا، دوران ها به طور مداوم پیشرفت می کنند و از دست دادن ها به طور مرتب یا شدید تذبذب می کنند.

**错误的 learning rate。**太高:损失振荡或跳到NaN──太低:损失下降得非常慢,看起来像是平的──对于亚当,从1e-3 开始──对于SGD,从1e-1 或 1e-2 开始──在决定其他地方有问题之前,始终尝试 3 个相差 10x 的学习率(例如 1e-2、1e-3、1e-4)──

**Dead ReLUs。**اگر یک نورون ReLU  دریافت مقدار زیادی از ورودی منفی، آن را خارج کند 0 و درجه بندی آن به 0 است. آن را دوباره فعال نمی کند. اگر نورون های کافی از بین برود، شبکه نمی تواند یاد بگیرد.

**Vanishing gradients。**در شبکه های عمیق از فعال سازی های sigmoid یا tanh در، gradients در عقب گسترش می یابد. در زمانی که آنها به سطح اول می رسند، تقریبا برای ~0♦، قبل از چند طبقه متوقف می شوند.

**Exploding gradients。**相反问题:Gradients 指数级增长──常见于RNNs 和 بسیار عمیق شبکه──Loss 跳到NaN──修复方法:gradient clipping(`torch.nn.utils.clip_grad_norm_`)、 کاهش نرخ یادگیری یا اضافه کردن نورمالیزیشن

### علامت 2: خسارت پایین می آید اما مدل خیلی بد است

کاهش کاهش یافته است. دقت آموزش به 99 درصد رسیده است. اما دقت آزمایش 55 درصد است. یا در داده های واقعی، تولید بدون معنی در مدل وجود دارد.

**Overfitting。**مدل 记住了训练数据,而不是学习模式―― training loss 和 validation loss 之间的差 会随时间变大――修复方法:更多数据、减肥、减肥、早期停止、数据增长――

**Data leakage。**داده های آزمون 泄漏进了训练―― دقت 高得可疑――常见原因:split 之前 shuffle、使用完整数据集的统计做做预处理、不同分割 之间存在重复样品──修复方法:先分割,再预处理,检查重复──

**Label errors。**در میان مجموعه داده های واقعی، ۵ تا ۱۰ درصد برچسب ها اشتباه هستند.

### علائم سوم: بروز NaN یا Inf در میان از دست دادن

ارزش خسارت 变成 `nan`یا`inf`آموزش شکست خورده

**Learning rate 太高。**بروزرسانی های تدریجی 跨得太远, منجر به انفجار وزنه ها میشود.

**log(0) 或 log(negative)。**خسارت های کراس انترپی 会计算 `log(p)`اگه مدل شما احتمال 0 یا منفی مشخص داشته باشه، لاگ انفجار خواهد کرد.`[eps, 1-eps]`، از جمله`eps=1e-7`

**除以零。**تنظیمات دسته بندی 会除以 انحراف استاندارد──بایدار ثابت ها٬ دارای std=0──修复方法:在命名器中添加epsilon(PyTorch默认会这样做,但定制实现可能不会)

**Numerical overflow。**فعال کردن ها`exp()`会产生 Inf――Softmax 特别容易出现这种问题――修复方法:在指数化之前减去 max (log-sum-exp) 

### تکنیک ۱: بررسی درجه

مقایسه گرادین های تحلیلی شما را با گرادین های عددی مقایسه کنید اگر آنها با هم مطابقت نداشته باشند، نشان دهید که پاس عقب خطا دارد.

参数`w`درجه عددی:

```math
\text{grad\_numerical} = \frac{\text{loss}(w + \text{eps}) - \text{loss}(w - \text{eps})}{2 \cdot \text{eps}}
```

یک致性指标 (متباينات نسبی):

```math
\text{rel\_diff} = \frac{\lvert \text{grad\_analytical} - \text{grad\_numerical} \rvert}{\max(\lvert \text{grad\_analytical} \rvert, \lvert \text{grad\_numerical} \rvert, 10^{-8})}
```

اگه`rel_diff < 1e-5`درست بود اگه`rel_diff > 1e-3`. تقریباً حتماً يه خطاي وجود داره

```mermaid
flowchart LR
    A["Parameter w"] --> B["w + eps"]
    A --> C["w - eps"]
    B --> D["Forward pass"]
    C --> E["Forward pass"]
    D --> F["loss+"]
    E --> G["loss-"]
    F --> H["(loss+ - loss-) / 2eps"]
    G --> H
    H --> I["Compare to backprop gradient"]
```

### تکنیک ۲: آمار فعال سازی

در طول آموزش  نظارت بر میانگین فعال شدن هر لایه بعد و انحراف استاندارد٬ شبکه های سالم٬ به میانگین نزدیک به 0٬std٬ نزدیک به 1٬ یا حداقل به حدودی٬

| Health indicator | Mean | Std | Diagnosis |
|-----------------|------|-----|-----------|
| Healthy | ~0 | ~1 | Network 正常学习 |
| Saturated | >>0 or <<0 | ~0 | Activations 卡在极端值 |
| Dead | 0 | 0 | Neurons 已经 dead（全为零） |
| Exploding | >>10 | >>10 | Activations 无界增长 |

### تکنیک 3: درجه بندی

绘制 هر لایه متوسط بزرگی درجه بندی شده است. در شبکه های سالم، بزرگی درجه بندی شده در هر لایه باید تقریباً نزدیک باشد. اگر درجه بندی های لایه های اولیه از لایه های بعدی کمتر از 1000 برابر باشد، گرادیانتی ناپدید می شوند.

```mermaid
graph LR
    subgraph "Healthy Gradient Flow"
        L1["Layer 1<br/>grad: 0.05"] --- L2["Layer 2<br/>grad: 0.04"] --- L3["Layer 3<br/>grad: 0.06"] --- L4["Layer 4<br/>grad: 0.05"]
    end
```

```mermaid
graph LR
    subgraph "Vanishing Gradient Flow"
        V1["Layer 1<br/>grad: 0.0001"] --- V2["Layer 2<br/>grad: 0.003"] --- V3["Layer 3<br/>grad: 0.02"] --- V4["Layer 4<br/>grad: 0.08"]
    end
```

### تکنیک ۴: آزمایش بیش از حد مناسب در یک دسته

این یکی از مهم ترین تکنیک های دیپ لرنینگ است.

取一个小批量(8-32个样本) ――在它上面训练100+ تکراری――输 应该接近零,训练精度 应该达到100%――如果没有,说明你的模型或训练循环有根本性 bug,不要继续进行完整训练――

این آزمایش می تواند:
- 损坏 损失 عملکرد
- 损坏的 پشت سر گذر
- معماری 太小,不能表示数据
- بهینه سازی  هیچ ارتباط با پارامترهای مدل
- داده ها و برچسب ها غیرقابل تنظیم

فقط 30 ثانیه طول می کشد تا اجرا شود اما می تواند چند ساعت زمان کامل تمرین را صرفه جویی کند

### تکنیک ۵:تکنیک تعیین نرخ یادگیری

لزلی اسمیت ((2017) مطرح کرد، در یک دوره در حال حاضر نرخ یادگیری از بسیار کوچک ((1e-7) پاکش تا بسیار بزرگ ((10) ، در عین حال ثبت خسارت٬ نقشه کشی از دست دادن در مقابل نرخ یادگیری٬ بهترین نرخ یادگیری٬ حدود این است که از دست دادن شروع به سریع ترین کاهش در نرخ بازخوردان ۱۰ برابر٬٬

```mermaid
graph TD
    subgraph "LR Finder Plot"
        direction LR
        A["1e-7: loss=2.3"] --> B["1e-5: loss=2.3"]
        B --> C["1e-3: loss=1.8"]
        C --> D["1e-2: loss=0.9 -- steepest"]
        D --> E["1e-1: loss=0.5"]
        E --> F["1.0: loss=NaN -- too high"]
    end
```

بهترین LR در میان مثال ها: ~1e-3 ((عمق ترین نقطه 之前一个数量级)

### 常见 حشرات پیتورک

اينها بهترين بقاي وقت تلف شده در جامعه PyTorch هستند:

| Bug | Symptom | Fix |
|-----|---------|-----|
| 忘记 `optimizer.zero_grad()` | Gradients 在 batches 之间累积，loss oscillates | 在 `loss.backward()` 之前添加 `optimizer.zero_grad()` |
| test time 忘记 `model.eval()` | Dropout 和 batch norm 行为不同，test accuracy 在不同 runs 之间变化 | 添加 `model.eval()` 和 `torch.no_grad()` |
| 错误的 tensor shapes | Silent broadcasting 产生错误结果，没有报错 | debugging 期间在每个 operation 后打印 shapes |
| CPU/GPU mismatch | `RuntimeError: expected CUDA tensor` | 对 model 和 data 都使用 `.to(device)` |
| 没有 detach tensors | Computation graph 不断增长，OOM | 使用 `.detach()` 或 `with torch.no_grad()` |
| In-place operations 破坏 autograd | `RuntimeError: modified by in-place operation` | 将 `x += 1` 替换为 `x = x + 1` |
| Data 未 normalized | Loss 卡在 random-chance 水平 | 将 inputs normalize 到 mean=0, std=1 |
| Labels dtype 错误 | Cross-entropy 期望 `Long`，却得到 `Float` | 转换 labels：`labels.long()` |

### میز بازبینی اصلی

| Symptom | Likely cause | First thing to try |
|---------|-------------|-------------------|
| Loss 卡在 -log(1/num_classes) | Model 正在预测 uniform distribution | 检查 data pipeline，验证 labels 匹配 inputs |
| 几步后 Loss NaN | Learning rate 太高 | 将 LR 降低 10x |
| Loss 立即 NaN | log(0) 或除以零 | 在 log/division operations 中添加 epsilon |
| Loss 剧烈 oscillating | LR 太高或 batch size 太小 | 降低 LR，增大 batch size |
| Loss 下降后 plateau | LR 对 fine-tuning phase 来说太高 | 添加 LR schedule（cosine 或 step decay） |
| Training acc 高，test acc 低 | Overfitting | 添加 dropout、weight decay、更多数据 |
| Training acc = test acc = chance | Model 没有学到任何东西 | 运行 overfit-one-batch test |
| Training acc = test acc 但都很低 | Underfitting | 更大的 model、更多 layers、更多 features |
| Gradients 全为零 | Dead ReLUs 或 detached computation graph | 切换到 LeakyReLU，检查 `.requires_grad` |
| Training 期间 out of memory | Batch 太大或 graph 未释放 | 降低 batch size，在 eval 使用 `torch.no_grad()` |


```figure
learning-curves
```

## ساختش

یک ابزار تشخیصی برای نظارت بر فعال سازی ها٬ گرادین ها و منحنیات از دست دادنها٬ شما قصد دارید یک شبکه را خراب کنید و از این ابزار استفاده کنید تا هر مشکلی را تشخیص دهید٬

### 步骤 1: کلاس شبکه

در مدل PyTorch، ثبت فعال سازی هر لایه و آمار گرادینت

```python
import torch
import torch.nn as nn
import math


class NetworkDebugger:
    def __init__(self, model):
        self.model = model
        self.activation_stats = {}
        self.gradient_stats = {}
        self.loss_history = []
        self.lr_losses = []
        self.hooks = []
        self._register_hooks()

    def _register_hooks(self):
        for name, module in self.model.named_modules():
            if isinstance(module, (nn.Linear, nn.Conv2d, nn.ReLU, nn.LeakyReLU)):
                hook = module.register_forward_hook(self._make_activation_hook(name))
                self.hooks.append(hook)
                hook = module.register_full_backward_hook(self._make_gradient_hook(name))
                self.hooks.append(hook)

    def _make_activation_hook(self, name):
        def hook(module, input, output):
            with torch.no_grad():
                out = output.detach().float()
                self.activation_stats[name] = {
                    "mean": out.mean().item(),
                    "std": out.std().item(),
                    "fraction_zero": (out == 0).float().mean().item(),
                    "min": out.min().item(),
                    "max": out.max().item(),
                }
        return hook

    def _make_gradient_hook(self, name):
        def hook(module, grad_input, grad_output):
            if grad_output[0] is not None:
                with torch.no_grad():
                    grad = grad_output[0].detach().float()
                    self.gradient_stats[name] = {
                        "mean": grad.mean().item(),
                        "std": grad.std().item(),
                        "abs_mean": grad.abs().mean().item(),
                        "max": grad.abs().max().item(),
                    }
        return hook

    def record_loss(self, loss_value):
        self.loss_history.append(loss_value)

    def check_loss_health(self):
        if len(self.loss_history) < 2:
            return "NOT_ENOUGH_DATA"
        recent = self.loss_history[-10:]
        if any(math.isnan(v) or math.isinf(v) for v in recent):
            return "NAN_OR_INF"
        if len(self.loss_history) >= 20:
            first_half = sum(self.loss_history[:10]) / 10
            second_half = sum(self.loss_history[-10:]) / 10
            if second_half >= first_half * 0.99:
                return "NOT_DECREASING"
        if len(recent) >= 5:
            diffs = [recent[i+1] - recent[i] for i in range(len(recent)-1)]
            if max(diffs) - min(diffs) > 2 * abs(sum(diffs) / len(diffs)):
                return "OSCILLATING"
        return "HEALTHY"

    def check_activations(self):
        issues = []
        for name, stats in self.activation_stats.items():
            if stats["fraction_zero"] > 0.5:
                issues.append(f"DEAD_NEURONS: {name} has {stats['fraction_zero']:.0%} zero activations")
            if abs(stats["mean"]) > 10:
                issues.append(f"EXPLODING_ACTIVATIONS: {name} mean={stats['mean']:.2f}")
            if stats["std"] < 1e-6:
                issues.append(f"COLLAPSED_ACTIVATIONS: {name} std={stats['std']:.2e}")
        return issues if issues else ["HEALTHY"]

    def check_gradients(self):
        issues = []
        grad_magnitudes = []
        for name, stats in self.gradient_stats.items():
            grad_magnitudes.append((name, stats["abs_mean"]))
            if stats["abs_mean"] < 1e-7:
                issues.append(f"VANISHING_GRADIENT: {name} abs_mean={stats['abs_mean']:.2e}")
            if stats["abs_mean"] > 100:
                issues.append(f"EXPLODING_GRADIENT: {name} abs_mean={stats['abs_mean']:.2e}")
        if len(grad_magnitudes) >= 2:
            first_mag = grad_magnitudes[0][1]
            last_mag = grad_magnitudes[-1][1]
            if last_mag > 0 and first_mag / last_mag > 100:
                issues.append(f"GRADIENT_RATIO: first/last = {first_mag/last_mag:.0f}x (vanishing)")
        return issues if issues else ["HEALTHY"]

    def print_report(self):
        print("\n=== NETWORK DEBUGGER REPORT ===")
        print(f"\nLoss health: {self.check_loss_health()}")
        if self.loss_history:
            print(f"  Last 5 losses: {[f'{v:.4f}' for v in self.loss_history[-5:]]}")
        print("\nActivation diagnostics:")
        for item in self.check_activations():
            print(f"  {item}")
        print("\nGradient diagnostics:")
        for item in self.check_gradients():
            print(f"  {item}")
        print("\nPer-layer activation stats:")
        for name, stats in self.activation_stats.items():
            print(f"  {name}: mean={stats['mean']:.4f} std={stats['std']:.4f} zero={stats['fraction_zero']:.1%}")
        print("\nPer-layer gradient stats:")
        for name, stats in self.gradient_stats.items():
            print(f"  {name}: abs_mean={stats['abs_mean']:.2e} max={stats['max']:.2e}")

    def remove_hooks(self):
        for hook in self.hooks:
            hook.remove()
        self.hooks.clear()
```

### مرحله 2: آزمون بیش از حد مناسب

```python
def overfit_one_batch(model, x_batch, y_batch, criterion, lr=0.01, steps=200):
    optimizer = torch.optim.Adam(model.parameters(), lr=lr)
    model.train()
    print("\n=== OVERFIT ONE BATCH TEST ===")
    print(f"Batch size: {x_batch.shape[0]}, Steps: {steps}")

    for step in range(steps):
        optimizer.zero_grad()
        output = model(x_batch)
        loss = criterion(output, y_batch)
        loss.backward()
        optimizer.step()

        if step % 50 == 0 or step == steps - 1:
            with torch.no_grad():
                preds = (output > 0).float() if output.shape[-1] == 1 else output.argmax(dim=1)
                targets = y_batch if y_batch.dim() == 1 else y_batch.squeeze()
                acc = (preds.squeeze() == targets).float().mean().item()
            print(f"  Step {step:3d} | Loss: {loss.item():.6f} | Accuracy: {acc:.1%}")

    final_loss = loss.item()
    if final_loss > 0.1:
        print(f"\n  FAIL: Loss did not converge ({final_loss:.4f}). Model or training loop is broken.")
        return False
    print(f"\n  PASS: Loss converged to {final_loss:.6f}")
    return True
```

### 步骤 3:علم سنجی نرخ

```python
def find_learning_rate(model, x_data, y_data, criterion, start_lr=1e-7, end_lr=10, steps=100):
    import copy
    original_state = copy.deepcopy(model.state_dict())
    optimizer = torch.optim.SGD(model.parameters(), lr=start_lr)
    lr_mult = (end_lr / start_lr) ** (1 / steps)

    model.train()
    results = []
    best_loss = float("inf")
    current_lr = start_lr

    print("\n=== LEARNING RATE FINDER ===")

    for step in range(steps):
        optimizer.zero_grad()
        output = model(x_data)
        loss = criterion(output, y_data)

        if math.isnan(loss.item()) or loss.item() > best_loss * 10:
            break

        best_loss = min(best_loss, loss.item())
        results.append((current_lr, loss.item()))

        loss.backward()
        optimizer.step()

        current_lr *= lr_mult
        for param_group in optimizer.param_groups:
            param_group["lr"] = current_lr

    model.load_state_dict(original_state)

    if len(results) < 10:
        print("  Could not complete LR sweep -- loss diverged too quickly")
        return results

    min_loss_idx = min(range(len(results)), key=lambda i: results[i][1])
    suggested_lr = results[max(0, min_loss_idx - 10)][0]

    print(f"  Swept {len(results)} steps from {start_lr:.0e} to {results[-1][0]:.0e}")
    print(f"  Minimum loss {results[min_loss_idx][1]:.4f} at lr={results[min_loss_idx][0]:.2e}")
    print(f"  Suggested learning rate: {suggested_lr:.2e}")

    return results
```

### 步骤 4:گرادیننت چک

```python
def _flat_to_multi_index(flat_idx, shape):
    multi_idx = []
    remaining = flat_idx
    for dim in reversed(shape):
        multi_idx.insert(0, remaining % dim)
        remaining //= dim
    return tuple(multi_idx)


def gradient_check(model, x, y, criterion, eps=1e-4):
    model.train()
    x_double = x.double()
    y_double = y.double()
    model_double = model.double()

    print("\n=== GRADIENT CHECK ===")
    overall_max_diff = 0
    checked = 0

    for name, param in model_double.named_parameters():
        if not param.requires_grad:
            continue

        layer_max_diff = 0

        model_double.zero_grad()
        output = model_double(x_double)
        loss = criterion(output, y_double)
        loss.backward()
        analytical_grad = param.grad.clone()

        num_checks = min(5, param.numel())
        for i in range(num_checks):
            idx = _flat_to_multi_index(i, param.shape)
            original = param.data[idx].item()

            param.data[idx] = original + eps
            with torch.no_grad():
                loss_plus = criterion(model_double(x_double), y_double).item()

            param.data[idx] = original - eps
            with torch.no_grad():
                loss_minus = criterion(model_double(x_double), y_double).item()

            param.data[idx] = original

            numerical = (loss_plus - loss_minus) / (2 * eps)
            analytical = analytical_grad[idx].item()

            denom = max(abs(numerical), abs(analytical), 1e-8)
            rel_diff = abs(numerical - analytical) / denom

            layer_max_diff = max(layer_max_diff, rel_diff)
            checked += 1

        overall_max_diff = max(overall_max_diff, layer_max_diff)
        status = "OK" if layer_max_diff < 1e-5 else "MISMATCH"
        print(f"  {name}: max_rel_diff={layer_max_diff:.2e} [{status}]")

    model.float()

    print(f"\n  Checked {checked} parameters")
    if overall_max_diff < 1e-5:
        print("  PASS: Gradients match (rel_diff < 1e-5)")
    elif overall_max_diff < 1e-3:
        print("  WARN: Small differences (1e-5 < rel_diff < 1e-3)")
    else:
        print("  FAIL: Gradient mismatch detected (rel_diff > 1e-3)")
    return overall_max_diff
```

### مرحله 5: تخریب شبکه ها

حالا ميخوام ابزارها رو به شبکه هاي خرابي برسونم و هر مشکل رو تشخیص بدم

```python
def demo_broken_networks():
    torch.manual_seed(42)
    x = torch.randn(64, 10)
    y = (x[:, 0] > 0).long()

    print("\n" + "=" * 60)
    print("BUG 1: Learning rate too high (lr=10)")
    print("=" * 60)
    model1 = nn.Sequential(nn.Linear(10, 32), nn.ReLU(), nn.Linear(32, 2))
    debugger1 = NetworkDebugger(model1)
    optimizer1 = torch.optim.SGD(model1.parameters(), lr=10.0)
    criterion = nn.CrossEntropyLoss()
    for step in range(20):
        optimizer1.zero_grad()
        out = model1(x)
        loss = criterion(out, y)
        debugger1.record_loss(loss.item())
        loss.backward()
        optimizer1.step()
    debugger1.print_report()
    debugger1.remove_hooks()

    print("\n" + "=" * 60)
    print("BUG 2: Dead ReLUs from bad initialization")
    print("=" * 60)
    model2 = nn.Sequential(nn.Linear(10, 32), nn.ReLU(), nn.Linear(32, 32), nn.ReLU(), nn.Linear(32, 2))
    with torch.no_grad():
        for m in model2.modules():
            if isinstance(m, nn.Linear):
                m.weight.fill_(-1.0)
                m.bias.fill_(-5.0)
    debugger2 = NetworkDebugger(model2)
    optimizer2 = torch.optim.Adam(model2.parameters(), lr=1e-3)
    for step in range(50):
        optimizer2.zero_grad()
        out = model2(x)
        loss = criterion(out, y)
        debugger2.record_loss(loss.item())
        loss.backward()
        optimizer2.step()
    debugger2.print_report()
    debugger2.remove_hooks()

    print("\n" + "=" * 60)
    print("BUG 3: Missing zero_grad (gradients accumulate)")
    print("=" * 60)
    model3 = nn.Sequential(nn.Linear(10, 32), nn.ReLU(), nn.Linear(32, 2))
    debugger3 = NetworkDebugger(model3)
    optimizer3 = torch.optim.SGD(model3.parameters(), lr=0.01)
    for step in range(50):
        out = model3(x)
        loss = criterion(out, y)
        debugger3.record_loss(loss.item())
        loss.backward()
        optimizer3.step()
    debugger3.print_report()
    debugger3.remove_hooks()

    print("\n" + "=" * 60)
    print("HEALTHY NETWORK: Correct setup for comparison")
    print("=" * 60)
    model_good = nn.Sequential(nn.Linear(10, 32), nn.ReLU(), nn.Linear(32, 2))
    debugger_good = NetworkDebugger(model_good)
    optimizer_good = torch.optim.Adam(model_good.parameters(), lr=1e-3)
    for step in range(50):
        optimizer_good.zero_grad()
        out = model_good(x)
        loss = criterion(out, y)
        debugger_good.record_loss(loss.item())
        loss.backward()
        optimizer_good.step()
    debugger_good.print_report()
    debugger_good.remove_hooks()

    print("\n" + "=" * 60)
    print("OVERFIT-ONE-BATCH TEST (healthy model)")
    print("=" * 60)
    model_test = nn.Sequential(nn.Linear(10, 32), nn.ReLU(), nn.Linear(32, 2))
    overfit_one_batch(model_test, x[:8], y[:8], criterion)

    print("\n" + "=" * 60)
    print("LEARNING RATE FINDER")
    print("=" * 60)
    model_lr = nn.Sequential(nn.Linear(10, 32), nn.ReLU(), nn.Linear(32, 2))
    find_learning_rate(model_lr, x, y, criterion)

    print("\n" + "=" * 60)
    print("GRADIENT CHECK")
    print("=" * 60)
    model_grad = nn.Sequential(nn.Linear(10, 8), nn.ReLU(), nn.Linear(8, 2))
    gradient_check(model_grad, x[:4], y[:4], criterion)
```

## استفاده کن

### ابزار های ساخته شده PyTorch

```python
import torch
import torch.nn as nn

model = nn.Sequential(
    nn.Linear(768, 256),
    nn.ReLU(),
    nn.Linear(256, 10),
)

with torch.autograd.detect_anomaly():
    output = model(input_tensor)
    loss = criterion(output, target)
    loss.backward()

for name, param in model.named_parameters():
    if param.grad is not None:
        print(f"{name}: grad_mean={param.grad.abs().mean():.2e}")
```

### وزن و تعصب 集成

```python
import wandb

wandb.init(project="debug-training")

for epoch in range(100):
    loss = train_one_epoch()
    wandb.log({
        "loss": loss,
        "lr": optimizer.param_groups[0]["lr"],
        "grad_norm": torch.nn.utils.clip_grad_norm_(model.parameters(), float("inf")),
    })

    for name, param in model.named_parameters():
        if param.grad is not None:
            wandb.log({f"grad/{name}": wandb.Histogram(param.grad.cpu().numpy())})
```

### صفحه تنسور

```python
from torch.utils.tensorboard import SummaryWriter

writer = SummaryWriter("runs/debug_experiment")

for epoch in range(100):
    loss = train_one_epoch()
    writer.add_scalar("Loss/train", loss, epoch)

    for name, param in model.named_parameters():
        writer.add_histogram(f"weights/{name}", param, epoch)
        if param.grad is not None:
            writer.add_histogram(f"gradients/{name}", param.grad, epoch)
```

### چک لیست اصلاحات (مطابق کامل آموزش)

1. 运行 Overfit-one-batch test―― اگه شکست خورد، توقف――
2. 打印 مدل خلاصه، تایید پارامتر شمارش 合理。
3. با استفاده از داده های تصادفی یک بار به جلو عبور کنید، شکل خروجی را بررسی کنید.
4. پنج دوره تمرین، از دست دادن مدرک
5. آمار فعاليت بازي: هيچ لایه مرده اي، هيچ انفجاري نيست
6. 检查梯度流: هیچ ناپدید شدن، هیچ انفجار نیست
7. 验证 data pipeline:打印 5 نمونه تصادفی 及其标签──

## تحویلش بده

本课会产出:
- `outputs/prompt-nn-debugger.md`-- براي تشخیص شکست هاي آموزش شبکه عصبي استفاده مي شود
- `outputs/skill-debug-checklist.md`-- برای تنظیم مشکلات آموزش لیست چک درخت تصمیم گیری

اشکال زدایی 关键部署 الگوهای:
- به اسکریپت های آموزش تولید 添加 هک های نظارت
- هر N مرحله فعال سازی و آمار گرادینت را به W&B یا TensorBoard ثبت می کند
- برای از دست دادن نورون های مرده ((> 80٪ صفر) یا انفجار گرادینت
- هر بار اصلاح معماری یا لوله های داده 时,始终运行过拟一批测试

## تمرین

1. **添加 exploding gradient detector。**修改 `NetworkDebugger`, اجازه دهید آن را تست gradients هر زمان بیش از حد,并 به طور خودکار توصیه کند gradient برش ارزش.

2. **构建 dead neuron resurrector。**编写一个函数,识别死的RLU神经元(始终输出 0),并使用Kaiming初始化 重新初始化它们的输入重量──展示能恢复一个>70%神经元都死的网络──

3. **实现带 plotting 的 learning rate finder。**扩展 `find_learning_rate`, نتیجه را برای CSV ذخیره کنید, و یک کتاب جداگانه را بنویسید, CSV را بخوانید, با استفاده از یک کتاب ساز, LR را در مقابل منحنی از دست دادن نشان دهید, CIFAR-10 را شناسایی کنید, و بهترین LR را از ResNet-18 شناسایی کنید.

4. **创建 data pipeline validator。**编写一个函数,检查:train/test split 之间重复样品、标签分布不平衡(>10:1 تناسب)、输入 عادی شدن(معناه 接近 0,std 接近 1),以及数据中的 NaN/Inf值──在一个故意腐败的数据集上运行它──

5. **Debug 一个真实 failure。**استفاده از قالب کوچک در درس 10، ایجاد یک خطا ظریف (مثلا در ماتریس وزن در مرکز تغییر تغییر) ، استفاده از بررسی گرادیانت 精确定位哪个参数的 گرادیانت 不正确――记录 debugging فرآیند――

## 关键术语

| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Silent bug | "它能运行，但结果很差" | 不产生错误但降低 model quality 的 bug，是 ML 中占主导的 failure mode |
| Dead ReLU | "neurons 死了" | 输入始终为负的 ReLU neuron，因此它输出 0，并永久接收 0 Gradient |
| Vanishing gradients | "Early layers 停止学习" | Gradients 在 layers 中指数级缩小，使 early layers 的 weights 实际上被冻结 |
| Exploding gradients | "Loss 变成了 NaN" | Gradients 在 layers 中指数级增长，导致 weight updates 大到 overflow |
| Gradient checking | "验证 backprop 是否正确" | 将 backprop 得到的 analytical gradients 与 finite differences 得到的 numerical gradients 比较 |
| Overfit-one-batch | "最重要的 debug test" | 在单个小 batch 上训练，以验证 model 是否能学习；如果不能，说明存在根本性问题 |
| LR finder | "Sweep 以找到正确的 learning rate" | 在一个 epoch 内指数级增大 learning rate，并选择 loss diverge 前的 rate |
| Data leakage | "Test data 泄漏进 training" | test set 的信息污染了 training，产生人为偏高的 accuracy |
| Activation statistics | "监控 layer health" | 跟踪每层 output 的 mean、std 和 zero-fraction，以检测 dead、saturated 或 exploding neurons |
| Gradient clipping | "限制 Gradient magnitude" | 当 Gradients 的 norm 超过 threshold 时将其缩小，防止 exploding gradient updates |

## 延伸阅读

- اسمیت، " نرخ های یادگیری چرخه ای برای آموزش شبکه های عصبی" (2017) -- 提出 learning rate range test (در مورد یافتن LR)
- Northcutt و همکارانش، "خطای گسترده برچسب در مجموعه های تست استقرار بر اساس معیار های یادگیری ماشین" (2021) -- اثبات ImageNet、CIFAR-10 و سایر معیار های اصلی در میان 3-6٪ از برچسب ها اشتباه است
- ژانگ و همکارانش، "فهمیدن یادگیری عمیق نیازمند بازبینی عمومی" (2017) -- این مقاله نشان می دهد که شبکه های عصبی می توانند برچسب های تصادفی را به یاد داشته باشند، این دلیل موثر تست یک دسته بیش از حد مناسب است
- مستندات PyTorch 中关于 `torch.autograd.detect_anomaly`و`torch.autograd.set_detect_anomaly`تشخیص داخلی NaN/Inf
