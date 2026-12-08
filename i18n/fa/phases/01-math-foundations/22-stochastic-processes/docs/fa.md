# فرآیندهای استوکاستیک

> 具有结构的随机性──随机走行、مارکوف زنجیره ها 和 انتشار مدل 背后的数学──

**Type:** Learn
**Language:**پیتون
**Prerequisites:** Phase 1, Lessons 06-07（probability, Bayes）
**Time:** ~75 分钟

## هدف یادگیری
- 模拟 1D و 2D تصادفی راه رفتن,并验证位移的 $\sqrt{n}$缩放规律
- 构建 Markov chain 模拟器,并通过自身组合 计算其静止分布
- 实现 متروپولیس-هستینگ MCMC و لنجوین دینامیک، برای استفاده از از اهداف توزیع
- فرآیند انتشار جلو را با حرکت براونین ارتباط دهید، و فرآیند معکوس را توضیح دهید

## 问题
بسیاری از سیستم های هوش مصنوعی شامل تصادفی تکامل در طول زمان هستند، نه تصادفی موقتی بلکه تصادفی ساختاری و ترتیب شده، که هر مرحله از آن بستگی به آنچه پیش از آن اتفاق افتاده است.

مدل های زبان یک بار یک توکن تولید می کنند. هر توکن بستگی به زمینه قبلی دارد. مدل یک توزیع احتمال را از میان می گیرد و سپس ادامه می دهد. این یک فرآیند استوکاستیک است.

مدل های انتشار  تدریجی به تصویر اضافه کردن صدا، تا آن را به صوتی خالص静态 تبدیل شود. سپس آنها به عقب روند، تدریجی انکار، تا ظهور یک张新图像.

عوامل یادگیری تقویت کننده در محیط عمل می کنند. هر عمل به احتمالاتی منجر به یک وضعیت جدید می شود. عوامل در یک دنیای تصادفی از سیاست های تصادفی پیروی می کنند. کل یک فرآیند تصمیم گیری مارکوف است.

نمونه گیری MCMC پایه ی نتیجه گیری بیزی است، که یک زنجیره مارکوف را تشکیل می دهد، توزیع ثابت آن، همان چیزی است که می خواهید از آن استفاده کنید.

همه اینها بر چهار ایده اساسی بنا شده اند:
1. رفت و آمد تصادفی  最简单的 stochastic عمل
2. زنجیره های مارکوف  带有过渡矩阵的结构化随机性
3. پویایی لانژین  带噪声 
4. متروپولیس-هستینگز  از هر گونه توزیع

## 概念
### پیاده روی های تصادفی

از موقعیت 0 开始── هر مرحله،抛一枚公平硬币──正面:向右移动(+1)──反面:向左移动(-1)──

از اونجا گذشت$n$بعد از اينکه اينجوري قرار داري$n$个随机 $\pm 1$值的总和──期望位置是0(این راه رفتن غیر جانبدار است) ──اما فاصله از نقطه اصلی با فاصله انتظار$\sqrt{n}$增长。

این نقطه برعکس است، این قدم عادلانه است، دو جهت هم حرکت نمی کنند، اما با گذشت زمان، از نقطه شروع و دورتر می شود.$n$انحراف استاندارد مرحله بعد$\sqrt{n}$

```
Step 0:  Position = 0
Step 1:  Position = +1 or -1
Step 2:  Position = +2, 0, or -2
...
Step 100: Expected distance from origin ~ 10 (sqrt(100))
Step 10000: Expected distance from origin ~ 100 (sqrt(10000))
```

**在 2D 中**,پیاده کردن از نقطه ی اول به سمت چپ یا سمت راست حرکت می کند$\sqrt{n}$缩放规律──路径会描绘出类似于 فراکتال的模式──

**为什么是 $\sqrt{n}$？**هر مرحله با احتمال برابر +1 یا -1$n$步后,位置 $S_n = X_1 + X_2 + \cdots + X_n$، هرکدومشون$X_i$شهر$\pm 1$❖ هر مرحله ای که متفاوت است 1 است و هر مرحله ای که مستقل از هم است، بنابراین$\mathop{\mathrm{Var}}(S_n) = n$✿ انحراف استاندارد =$\sqrt{n}$❖ طبق تئورمه ي حد مرکزی،$S_n / \sqrt{n}$收到 استاندارد توزیع طبیعی

اینجوریه$\sqrt{n}$缩放在 ML 中随处可见──SGD 噪声按1/sqrt(بچ_size) 缩放──Embedding 维度按 $\sqrt{d}$缩放──平方根是独立随机加和的标志──

**与 Brownian motion 的联系。**取一个步骤尺为 $1/\sqrt{n}$、 هر واحد زمان $n$قدم به صورت تصادفی قدم می زنم$n$در زماني که اين راه رفتن به حرکت براون رسيده$B(t)$ یک فرآیند مداوم زمان، از جمله $B(t)$服从平均值为 0 变量 为$t$توزیع طبیعی...

حرکت براونین پایه ریاضی انتشار است. این فرآیند حرکات حسی و حرکت حسی ذرات در بدن را نشان می دهد.

**Gambler's ruin。**يه راهپيماي تصادفي از محل$k$开始,在 0 和 $N$.در حال حاضر موانع جذب وجود داره$N$احتمالي که به صفر برسي، چقدر است؟$P(\text{到达 } N) = k/N$                                                                                                                                                                                                                                                              

### زنجیره های مارکوف

زنجیره مارکوف یک سیستم است که بر اساس احتمال ثابت بین کشورها تغییر می کند.

```math
P(X_{t+1} = j \mid X_t = i, X_{t-1} = \ldots) = P(X_{t+1} = j \mid X_t = i)
```

این ویژگی مارکوف است. یعنی می تونی با یک ماتریس انتقالی استفاده کنی.$P$وصف تمام پویایی:

```math
P[i][j] = \text{从状态 } i \text{ 转移到状态 } j \text{ 的概率}
```

$P$هر بار که میخواستی به یه جا بر

**示例 —— Weather：**

```
States: Sunny (0), Rainy (1), Cloudy (2)

P = [[0.7, 0.1, 0.2],    (if sunny: 70% sunny, 10% rainy, 20% cloudy)
     [0.3, 0.4, 0.3],    (if rainy: 30% sunny, 40% rainy, 30% cloudy)
     [0.4, 0.2, 0.4]]    (if cloudy: 40% sunny, 20% rainy, 40% cloudy)
```

از هر کشوری شروع شود. پس از چندین انتقال، توزیع کشورها به توزیع ثابت تبدیل می شود.$\pi$، از جمله$\pi P = \pi$. اینم$P$ارزش خونی 为 1 از خونی خونی چپ

 长期来看,无论 حالت آغاز چیست,53% از زمان آفتابی است.

```mermaid
graph LR
    S["Sunny"] -->|0.7| S
    S -->|0.1| R["Rainy"]
    S -->|0.2| C["Cloudy"]
    R -->|0.3| S
    R -->|0.4| R
    R -->|0.3| C
    C -->|0.4| S
    C -->|0.2| R
    C -->|0.4| C
```

**计算 stationary distribution。**دو روش هست:

1. **Power method**: خواهد بود هرچه اولین توزیع$P$بعد از چند بار تکرارش رو تجربه کرد
2. **Eigenvalue method**: یافت $P$ارزش خونی = 1 وکتور خونی چپ$P^T$ارزش خونی 为 1 خونی ویکتور

دو روش هر دو نیاز به زنجیره ای را برآورده می کند

**收敛条件。**اگر یک زنجیره مارکوف شرایط زیر را برآورده کند، به توزیع ثابت منحصر به فرد می رسد:
- **Irreducible**هر ايالت مي تونه از هر ايالت ديگه اي به اينجا برسونه
- **Aperiodic**: زنجیره ای به دور دورانی ثابت نمی رسد

شما در ML با اکثر زنجیره های ملاقات می کنید که این دو شرط را برآورده می کنند.

**Absorbing states。**اگه يه بار وارد ايالت بشي هميشه از اينجا نميري$P[i][i] = 1$), این حالت است جذب کردن ∙. جذب زنجیره های مارکوف قابل استفاده برای ساخت با حالت های ترمینال  یک پایان بازی ∙ یک کلر از مشتری ∙ یک زندگی در پایان متن توکن توکن توکن ترتیب ∙

**Mixing time。**需要多少步,chain 才会接近stationary distribution?形式化地说,就是 کل فاصله تغییر با فاصله ایستادگی به پایین تا یک 值 پایین.$P$                                                                                                                                                                                                                                                              

### ارتباط با مدل های زبان

مدل زبان 中的代币生成 近似是一个马科夫过程――给定当前文本,模型输出下一个代币 上的分布――温度 控制敏度:

```math
P(\text{token}_i) = \frac{\exp(\text{logit}_i / \text{temperature})}{\sum_j \exp(\text{logit}_j / \text{temperature})}
```

- دمای = 1.0: استاندارد توزیع
- دمای < 1.0:更尖(更确定性)
- درجه حرارت > 1.0:更平坦(更随机)
- درجه حرارت$\to 0$:argmax(طمع)

نمونه گیری بالا از حد بالاتر$k$个 token──Top-p(nukleus) نمونه گیری 截断到累积概率 超过 $p$دوتا هم احتمال انتقال مارکوف را تغییر می دهند.

### حرکت براون

حد زمان مداوم تصادفی راه رفتن$B(t)$سه نوع داره:
1. $B(0) = 0$
2. $B(t) - B(s)$服从平均值为 0 变量 为$t - s$توزیع عادی$t > s$)
3. افزایش در مناطق متمایز

حرکت براونین یک حرکت مداوم است، اما در هر اندازه ای حرکت دارد.

در حرکت جداسازی، می توانید به حرکت براون شبیه به این شکل:

```math
B(t + dt) = B(t) + \sqrt{dt} \, z, \quad \text{其中 } z \sim \mathcal{N}(0, 1)
```

$\sqrt{dt}$缩放 بسیار مهم است. این از نظریه محدودی مرکزی پیاده روی های تصادفی است.

### دینامیک لانژین

درجه گراد پایین آمدن 寻找最小值函数―― دینامیک لانجین 寻找与 $\exp(-U(x)/T)$توزیع احتمالات تناسب واقعی، از جمله$U$این تابع انرژی است$T$. درجه حرارت

```math
x_{t+1} = x_t - dt \, \nabla U(x_t) + \sqrt{2 T \, dt} \, z_t
```

دو نوع اثر در ذرات وجود داره:
1. **Gradient force**($-dt \cdot \nabla U$): به سمت انرژی پایین حرکت کنید
2. **Random force**($\sqrt{2T dt} \cdot z$): ترویج به سمت جستجو

در درجه حرارت$T = 0$时,这是纯渐进下降――高温下,它几乎是随机走――在合适的温度下,粒子会探索能源景观,并在低能区域中停留更久――

**与 diffusion models 的联系。**روند پیشروی مدل انتشار عبارت است از:

```math
x_t = \sqrt{\alpha_t} \, x_{t-1} + \sqrt{1 - \alpha_t} \cdot \text{noise}
```

این یک زنجیره Markov به تدریج داده ها را با صدا مخلوط می کند.$x_T$...این فقط صداهای گاسین

روند معکوس  از صدا به داده ها بازگشت  همچنین یک زنجیره مارکوف است، اما احتمال انتقال آن توسط شبکه عصبی یادگیری حاصل شده است.

```mermaid
graph LR
    subgraph "Forward Process (add noise)"
        X0["x_0 (data)"] -->|"+ noise"| X1["x_1"]
        X1 -->|"+ noise"| X2["x_2"]
        X2 -->|"..."| XT["x_T (pure noise)"]
    end
    subgraph "Reverse Process (denoise)"
        XT2["x_T (noise)"] -->|"neural net"| XR2["x_{T-1}"]
        XR2 -->|"neural net"| XR1["x_{T-2}"]
        XR1 -->|"..."| XR0["x_0 (generated data)"]
    end
```

### MCMC: زنجیره مارکوف مونت کارلو

گاهی اوقات شما نیاز به یک مقدار می توانید دریافت کنید اجازه دهید تا یک عدد ثابت را تغییر دهید اما نمی توانید به طور مستقیم از توزیع استفاده کنید$p(x)$中采样──بایسی پس از نمونه های کلاسیک  شما می دانید احتمال 乘以 قبلی، اما عادی سازی ثابت 难以处理──

**Metropolis-Hastings**ساخت یک توزیع ثابت برای$p(x)$زنجیره مارکوف:

1. از يه جاي ديگه$x$شروع
2. از توزیع پیشنهادات$Q(x' \mid x)$提议 یک موقعیت جدید $x'$
3. 计算 نسبت پذیرش:$a = p(x') Q(x \mid x') / (p(x) Q(x' \mid x))$
4.      $\min(1, a)$قبول کن$x'$否则留在 $x$
5. تکرار کردم

اگه$Q$همتایی از$Q(x' \mid x) = Q(x \mid x') = \mathcal{N}(x, \sigma^2){}$), نسبت قابل ساده سازی$a = p(x') / p(x)$ شما فقط نیاز به نسبت احتمال دارید  عادی سازی ثابت 会相互抵消

در شرایط گرما و خنک، این زنجیره تضمین دریافت شده است.$p(x)$ اما اگر پیشنهاد  خیلی کوچک (چراغ تصادفی) یا خیلی بزرگ (بسیاری از آن ها پذیرفته شود) ، دریافت  ممکن است خیلی کند باشد.

**为什么它有效。**تناسب پذیرش  اطمینان از تعادل دقیق: در$x$نه حرکت کرد$x'$احتمالي، به اندازه ي واقع شدن$x'$نه حرکت کرد$x$احتمال توازن مفصل معنی دارد$p(x)$این توزیع ثابت زنجیره است. بنابراین مراحل کافی را طی کرده ایم.$p(x)$

**实践注意事项：**
- **Burn-in**: ترک کرد$N$个样本――链 需要时间从起点到静止分布――
- **Thinning**: هر قسمت$k$个样本保留一个,以减少自相性.
- **Multiple chains**: از نقطه های مختلف چندین زنجیره را اجرا می کند. اگر آنها به یک توزیع یکسان برسند، شواهد دریافتی وجود دارد.
- **Acceptance rate**برای:$d$维 پیشنهادات گاسیان، بهترین نرخ پذیرش 大约是 23% ((Roberts & Rosenthal، 2001)  بیش از حد به معنای زنجیره 几乎不移── بیش از حد به معنای آن است تقریبا همه رد──

### فرآیندهای استوکاستیکی در هوش مصنوعی

| Process | AI Application |
|---------|---------------|
| Random walk | RL 中的 exploration、Node2Vec embeddings |
| Markov chain | Text generation、MCMC sampling |
| Brownian motion | Diffusion models（forward process） |
| Langevin dynamics | Score-based generative models、SGLD |
| Markov decision process | Reinforcement learning |
| Metropolis-Hastings | Bayesian inference、posterior sampling |


```figure
random-walk-diffusion
```

## ساختش
### 步骤 1: شبیه ساز راه رفتن تصادفی

```python
import numpy as np

def random_walk_1d(n_steps, seed=None):
    rng = np.random.RandomState(seed)
    steps = rng.choice([-1, 1], size=n_steps)
    positions = np.concatenate([[0], np.cumsum(steps)])
    return positions


def random_walk_2d(n_steps, seed=None):
    rng = np.random.RandomState(seed)
    directions = rng.choice(4, size=n_steps)
    dx = np.zeros(n_steps)
    dy = np.zeros(n_steps)
    dx[directions == 0] = 1   # right
    dx[directions == 1] = -1  # left
    dy[directions == 2] = 1   # up
    dy[directions == 3] = -1  # down
    x = np.concatenate([[0], np.cumsum(dx)])
    y = np.concatenate([[0], np.cumsum(dy)])
    return x, y
```

1D راه رفتن  ذخیره مجموعی مبالغ ٬ هر مرحله یک +1 یا -1 ٬$n$步后,位置就是总和.$n$线性增长، بنابراین انحراف استاندارد 按 $\sqrt{n}$增长。

### مرحله 2: زنجیره مارکوف

```python
class MarkovChain:
    def __init__(self, transition_matrix, state_names=None):
        self.P = np.array(transition_matrix, dtype=float)
        self.n_states = len(self.P)
        self.state_names = state_names or [str(i) for i in range(self.n_states)]

    def step(self, current_state, rng=None):
        if rng is None:
            rng = np.random.RandomState()
        probs = self.P[current_state]
        return rng.choice(self.n_states, p=probs)

    def simulate(self, start_state, n_steps, seed=None):
        rng = np.random.RandomState(seed)
        states = [start_state]
        current = start_state
        for _ in range(n_steps):
            current = self.step(current, rng)
            states.append(current)
        return states

    def stationary_distribution(self):
        eigenvalues, eigenvectors = np.linalg.eig(self.P.T)
        idx = np.argmin(np.abs(eigenvalues - 1.0))
        stationary = np.real(eigenvectors[:, idx])
        stationary = stationary / stationary.sum()
        return np.abs(stationary)
```

توزیع ثابت است$P$√ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √$P^T$وکتورهای خروجی را برای پیدا کردن آن ((تحول می کند وکتورهای خروجی چپ را به وکتورهای خروجی راست تبدیل می کند)

### مرحله 3: دینامیک لانژوین

```python
def langevin_dynamics(grad_U, x0, dt, temperature, n_steps, seed=None):
    rng = np.random.RandomState(seed)
    x = np.array(x0, dtype=float)
    trajectory = [x.copy()]
    for _ in range(n_steps):
        noise = rng.randn(*x.shape)
        x = x - dt * grad_U(x) + np.sqrt(2 * temperature * dt) * noise
        trajectory.append(x.copy())
    return np.array(trajectory)
```

درجه بندی$x$推向低能量──噪声 防止它陷入局部停滞──在平衡时,样本分布与$\exp(-U(x)/\text{temperature})$. واقعاً

### مرحله 4: متروپولیس-هستینگز

```python
def metropolis_hastings(target_log_prob, proposal_std, x0, n_samples, seed=None):
    rng = np.random.RandomState(seed)
    x = np.array(x0, dtype=float)
    samples = [x.copy()]
    accepted = 0
    for _ in range(n_samples - 1):
        x_proposed = x + rng.randn(*x.shape) * proposal_std
        log_ratio = target_log_prob(x_proposed) - target_log_prob(x)
        if np.log(rng.rand()) < log_ratio:
            x = x_proposed
            accepted += 1
        samples.append(x.copy())
    acceptance_rate = accepted / (n_samples - 1)
    return np.array(samples), acceptance_rate
```

این الگوریتم یک نقطه جدید را پیشنهاد می کند، بررسی می کند که آیا احتمال بیشتری دارد یا نه، پس از آن تکرار می کند.

## استفاده کن
در عمل، شما از کتابخانه های بالغ برای اجرای این الگوریتم ها استفاده می کنید. اما درک مکانیسم برای دیبگینگ و تنظیم سازی بسیار مهم است.

```python
import numpy as np

rng = np.random.RandomState(42)
walk = np.cumsum(rng.choice([-1, 1], size=10000))
print(f"Final position: {walk[-1]}")
print(f"Expected distance: {np.sqrt(10000):.1f}")
print(f"Actual distance: {abs(walk[-1])}")
```

### با استفاده از ماتریس های انتقال

```python
import numpy as np

P = np.array([[0.7, 0.1, 0.2],
              [0.3, 0.4, 0.3],
              [0.4, 0.2, 0.4]])

distribution = np.array([1.0, 0.0, 0.0])
for _ in range(100):
    distribution = distribution @ P

print(f"Stationary distribution: {np.round(distribution, 4)}")
```

توزیع اولیه را تکرار کنید$P$△ پس از تکرار های کافی، به توزیع ثابت می رسد، هر کجا که از آن شروع کنید.

### ارتباط با چارچوب واقعی

- **PyTorch diffusion：**چهره ای بوسه میگیرم`diffusers`در وسط`DDPMScheduler`实现 شد جلو و عقب زنجیره های مارکوف
- **NumPyro / PyMC：**با استفاده از نمونه ی MCMC (NUTS) ، این یک اصلاح برای Metropolis-Hastings است) برای انجام نتیجه گیری بایزی
- **Gymnasium (RL)：**تابع مرحله محیط زیست  تعریف یک فرآیند تصمیم گیری مارکوف

### 验证 تراکنش زنجیره مارکوف

```python
import numpy as np

P = np.array([[0.9, 0.1], [0.3, 0.7]])

eigenvalues = np.linalg.eigvals(P)
spectral_gap = 1 - sorted(np.abs(eigenvalues))[-2]
print(f"Eigenvalues: {eigenvalues}")
print(f"Spectral gap: {spectral_gap:.4f}")
print(f"Approximate mixing time: {1/spectral_gap:.1f} steps")
```

فاصله اسپکترالی  به شما بگو زنجیره  فراموش کنید سرعت حالت اولیه آن٬ فاصله 0.2 معنی تقریبا 5 قدم است که می تواند مخلوط شود٬ فاصله 0.01 معنی تقریبا 100 قدم٬ راه اندازی طول شبیه سازی  پیش از آن ضروری است که بررسی کنید این نقطه  مخلوط کردن  بسیار کند زنجیره 会浪费计算。

## تحویلش بده
本课产 出:
- `outputs/prompt-stochastic-process-advisor.md` یک سریع، برای کمک به شناسایی مشکلات مشخص مناسب به چه چارچوب فرآیند استوکاستک

## ارتباطات

| Concept | Where it shows up |
|---------|------------------|
| Random walk | Node2Vec graph embeddings、RL 中的 exploration |
| Markov chain | LLMs 中的 Token generation、MCMC sampling |
| Brownian motion | DDPM 中的 forward diffusion process、SDE-based models |
| Langevin dynamics | Score-based generative models、stochastic gradient Langevin dynamics (SGLD) |
| Stationary distribution | MCMC convergence target、PageRank |
| Metropolis-Hastings | Bayesian posterior sampling、simulated annealing |
| Temperature | LLM sampling、RL 中的 Boltzmann exploration、simulated annealing |
| Mixing time | MCMC 的 convergence speed、spectral gap analysis |
| Absorbing state | End-of-sequence token、RL 中的 terminal states |
| Detailed balance | MCMC samplers 的 correctness guarantee |

مدل های انتشار (DDPM) (Ho et al., 2020) یک زنجیره مارکوف پیشرو را تعریف کرده اند:

```math
q(x_t \mid x_{t-1}) = \mathcal{N}\left(x_t; \sqrt{1-\beta_t} \, x_{t-1}, \beta_t I\right)
```

در میان آنها$\beta_t$يه برنامه شوريه.$T$بعد از$x_T$نزدیک به$\mathcal{N}(0, I)$◊ فرآیند معکوس توسط یک پیش بینی صدا از شبکه عصبی 参数化:

```math
p_\theta(x_{t-1} \mid x_t) = \mathcal{N}\left(x_{t-1}; \mu_\theta(x_t, t), \sigma_t^2 I\right)
```

هر مرحله از تولید یک مرحله در زنجیره مارکوف است. درک زنجیره مارکوف به معنای درک مدل های انتشار و چگونگی و چرا می توان داده تولید کرد.

SGLD(Stochastic Gradient Langevin Dynamics) می تواند دسته کوچک از گرادینت پایین آمدن با صدای Langevin 结合起来──你不计算完整的 Gradient,而是使用 stochastic تخمین并添加校准的噪声──随着学习率 衰退,SGLD 会从优化 过渡到样本采集  你几乎免费得到近似的贝叶斯后样本──这是从神经网络 获得不确定性估计的最简单方式之一──

穿越这些联系的关键洞见是: فرآیندهای استوکاستیکی نه تنها ابزار نظری هستند. آنها مکانیسم محاسباتی مدرن AI هستند. وقتی شما دمای LLM را تنظیم می کنید، شما در حال تنظیم یک زنجیره مارکوف هستید. وقتی شما مدل انتشار را تمرین می کنید، شما در حال یادگیری در حال تغییر یک فرآیند شبیه به حرکت براون هستید. وقتی شما در حال انجام نتیجه گیری بیزیایی هستید، شما در حال ساخت یک زنجیره دریافتی به عقب هستید.

## تمرین
1. **模拟 1000 条 10000 步的 random walks。**绘制 نهایی موقعیت های توزیع ٬验证 آن نزدیک به متوسط 0٬ انحراف استاندارد $\sqrt{10000} = 100$‫از گاسین

2. **使用 Markov chain 构建 text generator。**در یک corpus کوچک 上 آموزش: برای هر کلمه،统计 تا بعدی کلمه انتقالها―― ساخت ماتریس انتقالها―― از طریق زنجیره در حال استفاده از نمونه تولید جمله های جدید――

3. **使用 Metropolis-Hastings 实现 simulated annealing。**از دمای بالا شروع کنید (تقریباً همه چیز را قبول کنید) ، سپس به تدریج کاهش حرارت (تقریباً فقط اصلاح را قبول کنید) استفاده کنید تا حداقل ارزش عملکردی با بسیاری از حداقل های محلی را پیدا کنید.

4. **比较不同 temperatures 下的 Langevin dynamics。**از پتانسیل دوگانه چاه$U(x) = (x^2 - 1)^2$时,样本 聚集在一个井中.时,它们分布在两个井中.时,它们分布在两个井中.时,样本 聚集在一个井中.时,它们分布在两个井中.时,它们分布在两个井中.时,它们分布在两个井中.时,它们分布在两个井中.时,样本 聚集在一个井中.时,它们分布在两个井中.时,它们分布在两个井中.时,它们分布在两个井中.时,它们分布在两个井中.时,它们分布在两个井中.时,样本 聚集在一个井中.时,它们分布在两个井中.时,它们分布在两个井中.时,它们分布在两个井中.

5. **实现 forward diffusion process。**از یک سیگنال یک بعدی (مانند امواج سینوس) شروع کنید، از برنامه های سر و صدا خطی استفاده کنید، در 100 مرحله به تدریج اضافه کنید.

### 提示

**练习 1。**برای 1000 دانه مختلف استفاده کنید`random_walk_1d(10000, seed=i)`,并保留 هر بار موقعیت نهایی. بررسی معنی نزدیک به 0 یا نزدیک به 100 انحراف استاندارد و همچنین اینکه آیا موقعیت نهایی حدود 68 درصد در بین -100 تا 100 قرار دارد.

**练习 2。**统计 هر بار که به کلمات همسایه اش ظاهر می شوند، هر خط را به مجموع خط تقسیم می کند، و هر خط را به 1 می رساند.`MarkovChain(transition_matrix, state_names)`,并调用 `simulate`◊ بررسی کنید که آیا هر کلمه در میان دو کلمه در میان دو کلمه وجود دارد.

**练习 3。**以$\exp(-\Delta / T)$احتمال پذیرش نقاط کمتر و بعد از هر مرحله$T$乘以 یک عامل، به عنوان مثال 0.99 ⋅ در یک حداقل شناخته شده از عملکرد تست،并与细网格搜索的结果核对 ⋅

**练习 4。**درجه بندی$4x(x^2 - 1)$، به من ميده`langevin_dynamics(grad_U, x0, dt, temperature, n_steps)`$x = 0$در فاصله ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده ی محدوده قرار قرار قرار قرار قرار قرار قرار قرار قرار قرار قرار قرار قرار قرار قرار قرار قرار قرار می گیرد.$x$ تغییر علامت ها، پیدا کردن این تعداد شروع به افزایش سریع دمای.

**练习 5。**调用 `diffusion_forward(signal, 100)`,并将所有 $(1 - \beta_t)$به اندازه ي آخرين قدم بريم$\bar{\alpha}$✿ اگر$\bar{\alpha}$هنوز از صفر فاصله داره، سیگنال هنوز فقط صدا نیست، نیاز به افزایش داره`beta_end`✿先使用真实的噪音 测试 ڈینوایزر:此时 ✿$(x_t - \sqrt{1 - \bar{\alpha}_t} \epsilon)/\sqrt{\bar{\alpha}_t}$باید مشخص بشه که چه چیزی هست

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Random walk | “抛硬币式移动” | 一个 position 在每一步按随机 increments 改变的过程 |
| Markov property | “无记忆性” | future 只依赖当前 state，而不依赖 history |
| Transition matrix | “概率表” | $P[i][j]$ = 从 state $i$ 移动到 state $j$ 的概率 |
| Stationary distribution | “长期平均” | 满足 $\pi P = \pi$ 的分布 $\pi$ —— chain 的 equilibrium |
| Brownian motion | “随机抖动” | random walk 的 continuous-time limit，$B(t) \sim \mathcal{N}(0, t)$ |
| Langevin dynamics | “带噪声的 Gradient Descent” | 结合 deterministic Gradient 与 random perturbation 的 update rule |
| MCMC | “向目标行走” | 构造一个 stationary distribution 为你想要的分布的 Markov chain |
| Metropolis-Hastings | “提议并接受/拒绝” | 使用 acceptance ratios 来确保收敛的 MCMC algorithm |
| Temperature | “随机性旋钮” | 控制 exploration 与 exploitation 之间权衡的参数 |
| Diffusion process | “噪声进，噪声出” | Forward：逐渐添加 noise。Reverse：逐渐移除 noise。生成 data。 |

## 延伸阅读
- **Ho, Jain, Abbeel (2020)**   رد کردن مدل های احتمال انتشار.  开启 مدل انتشار 革命的 DDPM 论文──清晰推导了前进和逆马科夫链──
- **Song & Ermon (2019)**  مدل سازی ژنراتیویی با تخمین زدنی درجه بندی توزیع داده ها. استفاده از دینامیک لنجوین  انجام نمونه گیری 方法 مبتنی بر امتیازها。
- **Roberts & Rosenthal (2004)** حکومت عمومی فضا زنجیره های مارکوف و الگوریتم های MCMC.   درباره MCMC 何时以及为什么有效的理论──
- **Norris (1997)**  مارکوف زنجیری. 标准教材―― پوشش تقارب、 توزیع ثابت و زمان ضربه¬ها
- **Welling & Teh (2011)**  یادگیری بیزی از طریق دینامیک لنجین درجه بندی استوکاستیک. به SGD و دینامیک لنجین 结合, برای گسترش نتیجه گیری بیزیانو استفاده کنید.
