#  ساخت چارچوب کوچک خود را

> شما سلول های عصبی، لایه ها، شبکه ها، پشتپروپی، فعال سازی ها، عملکردهای از دست دادن، بهینه سازی ها، تنظیمات، ابتدایی ها و برنامه های LR را ساخته اید. اینها همه اجزای مستقل و متمایز هستند. اکنون آنها را به یک چارچوب متصل کنید.

**类型:**ساخت و ساز
**语言:**پایتون، تایپ اسکریپت
**前置知识:**مرحله 3 全部内容 ((درسه ها 01-09)
**时间:**~ 120 دقیقه

## هدف یادگیری

- ساخت یک چارچوب کامل یادگیری عمیق (حدود 500 خط) شامل ماژولها، خطی، ReLU، Sigmoid، Dropout، BatchNorm، Sequential، Loss Functions، Optimizers و DataLoader
- توضیح ماژول انتزاع ((پیش و عقب و پارامترهای) و چرا باید به حالت قطار/ایول تغییر دهد
- تمام اجزای را به یک حلقه آموزشی قابل کار متصل کنید، برای استفاده در طبقه بندی دایره
- هر بخش از چارچوب خود را به اندازه اندازه گیری با استفاده از PyTorch 等价物 (nn.Module、nn.Sequential、optim.Adam、DataLoader)

## 问题

تو در 10 فصل ساختمون ساختمون هاي پراكنده در دو پرونده مختلف بود`Value`کلاس، یک حلقه آموزشی وجود دارد، یک فایل دیگر دارای شروع وزن، یک فایل دیگر دارای برنامه های نرخ یادگیری است. برای آموزش یک شبکه، شما باید از پنج بخش مختلف در کلاس، کد های پیوند را کپی کنید و سپس آنها را به دست متصل کنید.

این چارچوبی است که باید حلش کنیم.`nn.Module``nn.Sequential``optim.Adam``DataLoader`, و همچنین ترکیب کردن آنها با الگوی حلقه آموزشی ایجاد شده است.`keras.Layer``keras.Sequential``keras.optimizers.Adam` اینها همه جادویی نیستند آنها الگوهای سازماندهی هستند که شما را قادر می سازد شبکه ها را تعریف، آموزش و ارزیابی کنید، بدون اینکه هر بار دوباره منطق اتصال زیر ایجاد کنید

شما با استفاده از حدود 500 行 پایتون 构建 همان چیزی هستید. نیازی به numpy نیست. نیازی به وابستگی خارجی نیست. این چارچوب می تواند هر شبکه ای را با استفاده از SGD یا Adam 训练 تعریف کند.

بعد از اينکه تموم شد، تو بايد درست فهمي کني`model = nn.Sequential(...)`وقتی چی شده می فهمی چرا هستی`model.train()`و`model.eval()`✿تو می فهمی چرا`optimizer.zero_grad()`فقط يه تدوين منحصر به فرد هست. تو همه اين ها رو مي فهمي چون اونا همشون دستتون ساخته.

## 核心概念

### انتزاع ماژول

هر لایه اي از پيترچ در خودش رو به ارث برده`nn.Module`◊ یک ماژول دارای سه وظیفه است:

1. **forward()**-- 给定输入,计算输出
2. **parameters()**-- 返回所有 قابل آموزش وزنه ها
3. **backward()**-- 计算 gradients ((( در PyTorch 中 توسط autograd 处理, در چارچوب ما در واقع تحقق)

لایه خطی یک ماژول است. فعال سازی RELU یک ماژول است. لایه تخفیف یک ماژول است. لایه عادی سازی دسته نیز یک ماژول است.

### کنتینر ترتیب

`nn.Sequential`会串联模块──前传:让数据依次通过模块1、模块2、模块3──后传:反向遍历这条链──容器 本身也是一个模块--它有前传() 参数() 和后传()──这是复合模式:一串模块 本身也是一个模块──

### 训练 vs ارزیابی 模式

در تمرین هر وقت سلول های عصبی را به صفر می اندازم، اما در ارزیابی همه چیز را از دست می دهد.`train()`و`eval()`روش هایی برای تغییر این رفتارها استفاده می شود.`training`پرچم

### بهینه سازی

بهینه سازی استفاده از گرادیان پارامترها برای بروزرسانی آنها.`param -= lr * grad`✿ آدم:维护 momentum 和 variance estimates, سپس انجام تازه¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬

### DataLoader

دسته بندی بسیار مهم است، دو دلیل وجود دارد. اول، برای مشکلات بزرگ، شما نمی توانید کل مجموعه داده ها را به حافظه بگذارید. دوم، گرادینت گرادینت دسته بندی، به کمک فرار از حداقل های محلی کمک می کند.

### معماری چارچوب

```mermaid
graph TD
    subgraph "Modules"
        Linear["Linear<br/>W*x + b"]
        ReLU["ReLU<br/>max(0, x)"]
        Sigmoid["Sigmoid<br/>1/(1+e^-x)"]
        Dropout["Dropout<br/>random zero mask"]
        BatchNorm["BatchNorm<br/>normalize activations"]
    end

    subgraph "Containers"
        Sequential["Sequential<br/>chains modules"]
    end

    subgraph "Loss Functions"
        MSE["MSELoss<br/>(pred - target)^2"]
        BCE["BCELoss<br/>binary cross-entropy"]
    end

    subgraph "Optimizers"
        SGD["SGD<br/>param -= lr * grad"]
        Adam["Adam<br/>adaptive moments"]
    end

    subgraph "Data"
        DataLoader["DataLoader<br/>batching + shuffle"]
    end

    Sequential --> |"contains"| Linear
    Sequential --> |"contains"| ReLU
    Sequential --> |"forward/backward"| MSE
    SGD --> |"updates"| Sequential
    DataLoader --> |"feeds"| Sequential
```

### چرخه آموزش

```mermaid
sequenceDiagram
    participant DL as DataLoader
    participant M as Model
    participant L as Loss
    participant O as Optimizer

    loop Each Epoch
        DL->>M: batch of inputs
        M->>M: forward pass (layer by layer)
        M->>L: predictions
        L->>L: compute loss
        L->>M: backward pass (gradients)
        M->>O: parameters + gradients
        O->>M: updated parameters
        O->>O: zero gradients
    end
```

### سلسله مراتب ماژول

```mermaid
classDiagram
    class Module {
        +forward(x)
        +backward(grad)
        +parameters()
        +train()
        +eval()
    }

    class Linear {
        -weights
        -biases
        +forward(x)
        +backward(grad)
    }

    class ReLU {
        +forward(x)
        +backward(grad)
    }

    class Sequential {
        -modules[]
        +forward(x)
        +backward(grad)
        +parameters()
    }

    Module <|-- Linear
    Module <|-- ReLU
    Module <|-- Sequential
    Sequential *-- Module
```


```figure
gradient-clipping
```

## ساختش

### 步骤 1: کلاس پایه ماژول

هر لایه باید رابط انتزاعی را تحقق بخشید.

```python
class Module:
    def __init__(self):
        self.training = True

    def forward(self, x):
        raise NotImplementedError

    def backward(self, grad):
        raise NotImplementedError

    def parameters(self):
        return []

    def train(self):
        self.training = True

    def eval(self):
        self.training = False
```

### 步骤 2: لایه خطی

آخرین بلوک اساسی ساختمان: وزن ذخیره سازی و تعصب، پیش بینی وزن Wx + b، عقب بینی وزن / گرادینت ورودی

```python
import math
import random


class Linear(Module):
    def __init__(self, fan_in, fan_out):
        super().__init__()
        std = math.sqrt(2.0 / fan_in)
        self.weights = [[random.gauss(0, std) for _ in range(fan_in)] for _ in range(fan_out)]
        self.biases = [0.0] * fan_out
        self.weight_grads = [[0.0] * fan_in for _ in range(fan_out)]
        self.bias_grads = [0.0] * fan_out
        self.fan_in = fan_in
        self.fan_out = fan_out
        self.input = None

    def forward(self, x):
        self.input = x
        output = []
        for i in range(self.fan_out):
            val = self.biases[i]
            for j in range(self.fan_in):
                val += self.weights[i][j] * x[j]
            output.append(val)
        return output

    def backward(self, grad):
        input_grad = [0.0] * self.fan_in
        for i in range(self.fan_out):
            self.bias_grads[i] += grad[i]
            for j in range(self.fan_in):
                self.weight_grads[i][j] += grad[i] * self.input[j]
                input_grad[j] += grad[i] * self.weights[i][j]
        return input_grad

    def parameters(self):
        params = []
        for i in range(self.fan_out):
            for j in range(self.fan_in):
                params.append((self.weights, i, j, self.weight_grads))
            params.append((self.biases, i, None, self.bias_grads))
        return params
```

### 步骤 3: ماژول های فعال سازی

برای RELU、Sigmoid 和 Tanh 实现 برای ماژولها٬ هر یک از ماژول ها به صورت عقب ذخیره می شود٬

```python
class ReLU(Module):
    def __init__(self):
        super().__init__()
        self.mask = None

    def forward(self, x):
        self.mask = [1.0 if v > 0 else 0.0 for v in x]
        return [max(0.0, v) for v in x]

    def backward(self, grad):
        return [g * m for g, m in zip(grad, self.mask)]


class Sigmoid(Module):
    def __init__(self):
        super().__init__()
        self.output = None

    def forward(self, x):
        self.output = []
        for v in x:
            v = max(-500, min(500, v))
            self.output.append(1.0 / (1.0 + math.exp(-v)))
        return self.output

    def backward(self, grad):
        return [g * o * (1 - o) for g, o in zip(grad, self.output)]


class Tanh(Module):
    def __init__(self):
        super().__init__()
        self.output = None

    def forward(self, x):
        self.output = [math.tanh(v) for v in x]
        return self.output

    def backward(self, grad):
        return [g * (1 - o * o) for g, o in zip(grad, self.output)]
```

### مرحله 4: ماژول ترک

訓練时随机将元素置零──将保留下来的元素按1/(1-p) 缩小,使期望值保持不变──在评估时不做任何处理──

```python
class Dropout(Module):
    def __init__(self, p=0.5):
        super().__init__()
        self.p = p
        self.mask = None

    def forward(self, x):
        if not self.training:
            return x
        self.mask = [0.0 if random.random() < self.p else 1.0 / (1 - self.p) for _ in x]
        return [v * m for v, m in zip(x, self.mask)]

    def backward(self, grad):
        if self.mask is None:
            return grad
        return [g * m for g, m in zip(grad, self.mask)]
```

### 步骤 5: ماژول BatchNorm

按 ویژگی در دسته 维度上将激活 归一化为零 mean 和单位变量――为 eval mode 维护运行统计――

```python
class BatchNorm(Module):
    def __init__(self, size, momentum=0.1, eps=1e-5):
        super().__init__()
        self.size = size
        self.gamma = [1.0] * size
        self.beta = [0.0] * size
        self.gamma_grads = [0.0] * size
        self.beta_grads = [0.0] * size
        self.running_mean = [0.0] * size
        self.running_var = [1.0] * size
        self.momentum = momentum
        self.eps = eps
        self.x_norm = None
        self.std_inv = None
        self.batch_input = None

    def forward_batch(self, batch):
        batch_size = len(batch)
        output_batch = []

        if self.training:
            mean = [0.0] * self.size
            for sample in batch:
                for j in range(self.size):
                    mean[j] += sample[j]
            mean = [m / batch_size for m in mean]

            var = [0.0] * self.size
            for sample in batch:
                for j in range(self.size):
                    var[j] += (sample[j] - mean[j]) ** 2
            var = [v / batch_size for v in var]

            self.std_inv = [1.0 / math.sqrt(v + self.eps) for v in var]

            self.x_norm = []
            self.batch_input = batch
            for sample in batch:
                normed = [(sample[j] - mean[j]) * self.std_inv[j] for j in range(self.size)]
                self.x_norm.append(normed)
                output = [self.gamma[j] * normed[j] + self.beta[j] for j in range(self.size)]
                output_batch.append(output)

            for j in range(self.size):
                self.running_mean[j] = (1 - self.momentum) * self.running_mean[j] + self.momentum * mean[j]
                self.running_var[j] = (1 - self.momentum) * self.running_var[j] + self.momentum * var[j]
        else:
            std_inv = [1.0 / math.sqrt(v + self.eps) for v in self.running_var]
            for sample in batch:
                normed = [(sample[j] - self.running_mean[j]) * std_inv[j] for j in range(self.size)]
                output = [self.gamma[j] * normed[j] + self.beta[j] for j in range(self.size)]
                output_batch.append(output)

        return output_batch

    def forward(self, x):
        result = self.forward_batch([x])
        return result[0]

    def backward(self, grad):
        if self.x_norm is None:
            return grad
        for j in range(self.size):
            self.gamma_grads[j] += self.x_norm[0][j] * grad[j]
            self.beta_grads[j] += grad[j]
        return [grad[j] * self.gamma[j] * self.std_inv[j] for j in range(self.size)]

    def parameters(self):
        params = []
        for j in range(self.size):
            params.append((self.gamma, j, None, self.gamma_grads))
            params.append((self.beta, j, None, self.beta_grads))
        return params
```

### 步骤 6: کنتینر دنباله دار

串联模块──向前从左到右,向后从右到左──

```python
class Sequential(Module):
    def __init__(self, *modules):
        super().__init__()
        self.modules = list(modules)

    def forward(self, x):
        for module in self.modules:
            x = module.forward(x)
        return x

    def backward(self, grad):
        for module in reversed(self.modules):
            grad = module.backward(grad)
        return grad

    def parameters(self):
        params = []
        for module in self.modules:
            params.extend(module.parameters())
        return params

    def train(self):
        self.training = True
        for module in self.modules:
            module.train()

    def eval(self):
        self.training = False
        for module in self.modules:
            module.eval()
```

### مرحله 7: از دست دادن عملکرد

MSE و Binary Cross-Entropy٬ هر یک از آنها ارزش خروجی را بازمی گرداند،并 ارائه یک عقب نشینی می دهد٬) تا به درجه بندی بازگردد٬

```python
class MSELoss:
    def __call__(self, predicted, target):
        self.predicted = predicted
        self.target = target
        n = len(predicted)
        self.loss = sum((p - t) ** 2 for p, t in zip(predicted, target)) / n
        return self.loss

    def backward(self):
        n = len(self.predicted)
        return [2 * (p - t) / n for p, t in zip(self.predicted, self.target)]


class BCELoss:
    def __call__(self, predicted, target):
        self.predicted = predicted
        self.target = target
        eps = 1e-7
        n = len(predicted)
        self.loss = 0
        for p, t in zip(predicted, target):
            p = max(eps, min(1 - eps, p))
            self.loss += -(t * math.log(p) + (1 - t) * math.log(1 - p))
        self.loss /= n
        return self.loss

    def backward(self):
        eps = 1e-7
        n = len(self.predicted)
        grads = []
        for p, t in zip(self.predicted, self.target):
            p = max(eps, min(1 - eps, p))
            grads.append((-t / p + (1 - t) / (1 - p)) / n)
        return grads
```

### 步骤 8: SGD و آدم بهینه سازی

两者都接收参数 لیست,并使用梯度 更新重量──

```python
class SGD:
    def __init__(self, parameters, lr=0.01):
        self.params = parameters
        self.lr = lr

    def step(self):
        for container, i, j, grad_container in self.params:
            if j is not None:
                container[i][j] -= self.lr * grad_container[i][j]
            else:
                container[i] -= self.lr * grad_container[i]

    def zero_grad(self):
        for container, i, j, grad_container in self.params:
            if j is not None:
                grad_container[i][j] = 0.0
            else:
                grad_container[i] = 0.0


class Adam:
    def __init__(self, parameters, lr=0.001, beta1=0.9, beta2=0.999, eps=1e-8):
        self.params = parameters
        self.lr = lr
        self.beta1 = beta1
        self.beta2 = beta2
        self.eps = eps
        self.t = 0
        self.m = [0.0] * len(parameters)
        self.v = [0.0] * len(parameters)

    def step(self):
        self.t += 1
        for idx, (container, i, j, grad_container) in enumerate(self.params):
            if j is not None:
                g = grad_container[i][j]
            else:
                g = grad_container[i]

            self.m[idx] = self.beta1 * self.m[idx] + (1 - self.beta1) * g
            self.v[idx] = self.beta2 * self.v[idx] + (1 - self.beta2) * g * g

            m_hat = self.m[idx] / (1 - self.beta1 ** self.t)
            v_hat = self.v[idx] / (1 - self.beta2 ** self.t)

            update = self.lr * m_hat / (math.sqrt(v_hat) + self.eps)

            if j is not None:
                container[i][j] -= update
            else:
                container[i] -= update

    def zero_grad(self):
        for container, i, j, grad_container in self.params:
            if j is not None:
                grad_container[i][j] = 0.0
            else:
                grad_container[i] = 0.0
```

### 步骤 9: DataLoader

داده ها را به دسته ها تقسیم کنید، و در هر دوره ای می توانید آنها را تغییر دهید.

```python
class DataLoader:
    def __init__(self, data, batch_size=32, shuffle=True):
        self.data = data
        self.batch_size = batch_size
        self.shuffle = shuffle

    def __iter__(self):
        indices = list(range(len(self.data)))
        if self.shuffle:
            random.shuffle(indices)
        for start in range(0, len(indices), self.batch_size):
            batch_indices = indices[start:start + self.batch_size]
            batch = [self.data[i] for i in batch_indices]
            inputs = [item[0] for item in batch]
            targets = [item[1] for item in batch]
            yield inputs, targets

    def __len__(self):
        return (len(self.data) + self.batch_size - 1) // self.batch_size
```

### 第 10 步: در طبقه بندی دایره بالا آموزش شبکه چهار لایه

همه چیز را به طور کامل متصل کنید، مدل را تعریف کنید، عملکرد از دست دادن را انتخاب کنید، بهینه سازی را انتخاب کنید، چرخه آموزشی را اجرا کنید.

```python
def make_circle_data(n=500, seed=42):
    random.seed(seed)
    data = []
    for _ in range(n):
        x = random.uniform(-2, 2)
        y = random.uniform(-2, 2)
        label = 1.0 if x * x + y * y < 1.5 else 0.0
        data.append(([x, y], [label]))
    return data


def train():
    random.seed(42)

    model = Sequential(
        Linear(2, 16),
        ReLU(),
        Linear(16, 16),
        ReLU(),
        Linear(16, 8),
        ReLU(),
        Linear(8, 1),
        Sigmoid(),
    )

    criterion = BCELoss()
    optimizer = Adam(model.parameters(), lr=0.01)

    data = make_circle_data(500)
    split = int(len(data) * 0.8)
    train_data = data[:split]
    test_data = data[split:]

    loader = DataLoader(train_data, batch_size=16, shuffle=True)

    model.train()

    for epoch in range(100):
        total_loss = 0
        total_correct = 0
        total_samples = 0

        for batch_inputs, batch_targets in loader:
            batch_loss = 0
            for x, t in zip(batch_inputs, batch_targets):
                pred = model.forward(x)
                loss = criterion(pred, t)
                batch_loss += loss

                optimizer.zero_grad()
                grad = criterion.backward()
                model.backward(grad)
                optimizer.step()

                predicted_class = 1.0 if pred[0] >= 0.5 else 0.0
                if predicted_class == t[0]:
                    total_correct += 1
                total_samples += 1

            total_loss += batch_loss

        avg_loss = total_loss / total_samples
        accuracy = total_correct / total_samples * 100

        if epoch % 10 == 0 or epoch == 99:
            print(f"Epoch {epoch:3d} | Loss: {avg_loss:.6f} | Train Accuracy: {accuracy:.1f}%")

    model.eval()
    correct = 0
    for x, t in test_data:
        pred = model.forward(x)
        predicted_class = 1.0 if pred[0] >= 0.5 else 0.0
        if predicted_class == t[0]:
            correct += 1
    test_accuracy = correct / len(test_data) * 100
    print(f"\nTest Accuracy: {test_accuracy:.1f}% ({correct}/{len(test_data)})")

    return model, test_accuracy
```

## استفاده کن

در زیر نسخه ی قیمت PyTorch شما را به ساخت آن ها معرفی می کند:

```python
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

model = nn.Sequential(
    nn.Linear(2, 16),
    nn.ReLU(),
    nn.Linear(16, 16),
    nn.ReLU(),
    nn.Linear(16, 8),
    nn.ReLU(),
    nn.Linear(8, 1),
    nn.Sigmoid(),
)

criterion = nn.BCELoss()
optimizer = torch.optim.Adam(model.parameters(), lr=0.01)

for epoch in range(100):
    model.train()
    for inputs, targets in dataloader:
        optimizer.zero_grad()
        predictions = model(inputs)
        loss = criterion(predictions, targets)
        loss.backward()
        optimizer.step()

    model.eval()
    with torch.no_grad():
        test_predictions = model(test_inputs)
```

ساختار کاملاً متفق است.`Sequential``Linear``ReLU``Sigmoid``BCELoss``Adam``zero_grad``backward``step``train``eval`△ هر مفهوم یک对应的──区别在于 PyTorch 会自动处理自动化(不需要在每个模块内实现向后()),可以在 GPU 上运行,并且经过多年优化──但结构是一样的──

حالا، وقتي که کد PyTorch رو ببيني، تو واقعا ميدوني هر خطي چه اتفاق ميفته

## 交付内容

本课会产出:
- `outputs/prompt-framework-architect.md`-- یک پرامپت برای استفاده از استخراجات مبتنی بر چارچوب  طراحی معماری شبکه عصبی

## تمرین

1. برای طبقه بندی چند طبقه 添加一个 `SoftmaxCrossEntropyLoss`کلاس。 برای پیش بینی ها انجام نرم حداکثر، محاسبه عبور از آنترپی،并处理组合后的倒退通过──在一个3级螺旋数据集上测试它──

2. در بهینه سازی در پیاده سازی برنامه ریزی نرخ یادگیری: 添加一个 `set_lr()`روش,并接入 درس 09 中的 کوسین جدول.

3. برای دنباله دار 添加 `save()`و`load()`روش، تمام وزن ها را به JSON فایل ترتیب می دهد، و دوباره بارگذاری می شود.

4. در ادم آپتیماژر در کاهش وزن (L2)`weight_decay`پارامتر، باعث می شود که وزن ها در هر مرحله به سمت صفر کاهش یابد.

5. با استفاده از واقعی کمی دسته تراکم درجه بندی  جایگزین per-sample training loop: در یک دسته از تمام نمونه ها 上 تراکم gradients، سپس جدا به اندازه دسته، دوباره انجام یک بار بهینه سازی قدم── اندازه گیری است که آیا خواهد شد تغییر سرعت دریافت──

## 关键术语

| Term | 人们通常怎么说 | 它真正的含义 |
|------|----------------|----------------------|
| Module | “一个 layer” | framework 中的基础 abstraction -- 任何具有 forward()、backward() 和 parameters() 的东西 |
| Sequential | “按顺序堆叠 layers” | 一个串联 modules 的 container，在 forward 时按顺序应用，在 backward 时反向应用 |
| Forward pass | “运行 network” | 按顺序让 input 通过每个 module 来计算 output |
| Backward pass | “计算 gradients” | 将 Loss Gradient Backpropagation通过每个 module，以计算 parameter gradients |
| Parameters | “可训练 weights” | network 中 Optimizer 可以更新的所有值 -- weights 和 biases |
| Optimizer | “更新 weights 的东西” | 一种使用 gradients 更新 parameters 的算法，实现 SGD、Adam 或其他规则 |
| DataLoader | “喂 data 的东西” | 一个 iterator，将 dataset 切分为 batches，并可选择在 epochs 之间 shuffle |
| Training mode | “model.train()” | 一个启用 stochastic 行为的 flag，例如 dropout，以及使用 batch stats 的 batch normalization |
| Evaluation mode | “model.eval()” | 一个禁用 dropout 并让 batch normalization 使用 running statistics 的 flag |
| Zero grad | “清空 gradients” | 在计算下一个 batch 的 gradients 之前，将所有 parameter gradients 重置为零 |

## 延伸阅读

- Paszke et al., "PyTorch: یک سبک ضروری، کتابخانه یادگیری عمیق با عملکرد بالا" (2019) -- 描述 PyTorch 设计决策的论文
- چولت، "تعلمی عمیق با پایتون، نسخه دوم" (2021) -- فصل 3 介绍 Keras internals,使用相同的模块/层抽象
- جانسون، "تینی-داینن" (https://github.com/tiny-dnn/tiny-dnn) -- یک چارچوب یادگیری عمیق C ++ فقط با عنوان، برای درک داخلی چارچوب
