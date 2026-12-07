---
slug: pytorch-vs-tensorflow
type: comparison
title: "PyTorch vs TensorFlow：2026 年该先学哪一个"
description: "从执行模式、自动微分、训练循环、模型导出到端侧运行时全方位对比 PyTorch 与 TensorFlow，附同款模型双版本代码。"
phrase: "pytorch vs tensorflow"
searches: 3600
difficulty: 3
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-22"
updated: 2026-12-04
lessons:
  - phases/03-deep-learning-core/10-mini-framework
  - phases/03-deep-learning-core/11-intro-to-pytorch
  - phases/03-deep-learning-core/12-intro-to-jax
  - phases/01-math-foundations/05-chain-rule-and-autodiff
sources:
  - https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html
  - https://docs.pytorch.org/docs/2.15/generated/torch.compile.html
  - https://docs.pytorch.org/docs/2.15/user_guide/torch_compiler/export.html
  - https://docs.pytorch.org/executorch/stable/index.html
  - https://www.tensorflow.org/guide/basics
  - https://www.tensorflow.org/guide/intro_to_graphs
  - https://www.tensorflow.org/guide/keras
  - https://www.tensorflow.org/install/pip
  - https://pypi.org/project/tensorflow/
  - https://pytorch.org/get-started/locally/
  - https://www.tensorflow.org/tfx/guide/serving
  - https://keras.io/getting_started/about/
  - https://ai.google.dev/edge/litert
faq:
  - q: "PyTorch 和 TensorFlow 哪个更容易上手？"
    a: "取决于你想看到多少底层细节。在 TensorFlow 上用 Keras 只需三次调用（compile、fit、predict）就能训完模型，出结果最快。PyTorch 需要你亲手写训练循环，代码量稍多，但前向传播、计算损失、反向传播、优化器更新每一步都一目了然。"
  - q: "PyTorch 和 TensorFlow 需要两个都学吗？"
    a: "先把其中一个学透。张量、自动微分、网络层、损失函数、优化器和训练循环在两个框架里是同一套核心概念，学第二个框架时大多只是换个名字记一遍。直接从你团队、课程或要阅读的代码库所用的那个开始即可。"
  - q: "Keras 和 TensorFlow 是什么关系？"
    a: "TensorFlow 是底层平台，负责张量、自动微分、计算图和模型导出；Keras 是面向网络层、模型搭建和训练的高层 API，TensorFlow 官方文档建议所有 TensorFlow 用户默认使用它。另外，Keras 3 也作为独立的多后端库提供，可以运行在 JAX、TensorFlow 或 PyTorch 之上。"
  - q: "能把 PyTorch 模型部署到 TensorFlow Lite 运行时吗？"
    a: "Google 的端侧运行时 LiteRT 在文档中说明支持将 PyTorch、TensorFlow 和 JAX 模型直接导出为 .tflite 格式，并提供了从 TensorFlow Lite 迁移的指南。PyTorch 也有自己的端侧运行时 ExecuTorch，面向手机与嵌入式设备。确定技术路线前，务必先核对转换器对所用算子的支持情况。"
  - q: "PyTorch 也会像 TensorFlow 那样构建计算图吗？"
    a: "会的，只是时机不同。PyTorch 会在代码执行时动态记录运算并构建计算图，每次调用 backward 后都会重建，因此普通 Python 控制流可以无缝工作。TensorFlow 默认同样是即时执行（eager），而被 tf.function 装饰的函数会按每种输入签名追踪并生成可复用的静态计算图。"
---

如果你想亲手编写并调试训练循环，或者正在学习本套课程（先手写迷你框架，再进入 PyTorch），建议先学 PyTorch。如果你的团队已经在生产中交付 TensorFlow 模型，或者偏爱 `fit()` 和 SavedModel 导出流程，可以先学 TensorFlow 搭配 Keras。无论先选哪个，核心原理都是相通的。

## PyTorch vs TensorFlow 一览

| | PyTorch | TensorFlow |
|---|---|---|
| 默认执行模式 | 即时执行（Eager）。自动微分图随代码运行动态构建，并在每次 `.backward()` 后重建 | 即时执行（Eager）。被 `@tf.function` 装饰的代码会被追踪并作为计算图运行 |
| 自动微分 | 给张量设置 `requires_grad=True`；调用 `loss.backward()`，读取 `.grad` | 在 `with tf.GradientTape() as tape` 中记录运算，再调用 `tape.gradient(loss, variables)` |
| 模型搭建 | 继承 `nn.Module` 并实现 `forward()` | Keras `Sequential`、函数式 API 或子类化；底层为 `tf.Module` |
| 训练循环 | 自行编写：清零梯度、前向计算、算损失、反向传播、更新参数 | `model.compile(...)` 后调用 `model.fit(...)`；也支持用 `GradientTape` 自定义循环 |
| 计算图编译 | `torch.compile`，默认使用 TorchDynamo 和 `inductor` 后端 | `tf.function`，按不同输入签名捕获对应的 `tf.Graph` |
| 模型导出 | `torch.export` 生成可序列化的预追踪（ahead-of-time）计算图 | `tf.saved_model` 输出不依赖 Python 环境即可运行的 SavedModel |
| 服务端推理部署 | 基于 PyTorch 的推理引擎，例如面向大语言模型的 vLLM | TensorFlow Serving 直接加载 SavedModel |
| 端侧运行时 | ExecuTorch | LiteRT（`.tflite` 格式），同样支持导入 PyTorch 和 JAX 模型 |
| 与 Keras 的关系 | Keras 3 可将 PyTorch 作为后端运行 | Keras 是 TensorFlow 的高层 API |
| 本课程覆盖情况 | 在手写迷你框架后设有完整课程 | 无专门课程 |

表中各行均取材于本页来源所列的 PyTorch、TensorFlow、Keras 与 LiteRT 官方文档（2026-12-04 查阅）。本页不做运行速度排名：性能表现高度依赖具体模型、硬件以及是否启用了图编译。

## 何时选择哪一种

### 选择 PyTorch 的场景

- 希望把训练循环明明白白摆在眼前。循环只有五行，无论是两层小网络还是大语言模型，核心结构都是这五行。
- 需要用常规 Python 工具调试。由于计算图是边跑边建的，你可以在任意两步运算之间直接插 `print` 或打断点。
- 你要阅读或扩展的代码本来就是 PyTorch 写的。在本套课程中，PyTorch 也是依赖白名单里唯一的深度学习框架。
- 下一步计划部署大语言模型服务。例如 vLLM 的安装文档就会直接选择 PyTorch 后端。

### 选择 TensorFlow 的场景

- 团队已经有现成的 TensorFlow 模型、数据管道或 TensorFlow Serving 部署。保持技术栈统一通常比框架之间的细微差异更有价值。
- 想用最少的代码从数据走到训练好的模型。Keras 的 `fit`、`evaluate` 和 `predict` 覆盖了标准流程。
- 需要脱离 Python 环境运行的模型产物。SavedModel 可以直接被其他语言绑定或 TensorFlow Serving 加载。
- 部署目标是手机或其他端侧小设备，且现有工具链已经围绕 `.tflite` 搭建完成。

### 动手前先看平台兼容说明

TensorFlow 官方安装页面指出，目前在 macOS 上没有官方 GPU 支持，而原生 Windows 的 GPU 支持已止步于 TensorFlow 2.10，后续版本在 Windows 上使用 GPU 需要借助 WSL2。关于支持的 Python 版本，建议核对 PyPI：截至 2026-12-04，tensorflow 2.22.0 要求 Python 3.10 及以上，而安装页面当时仍写着 3.9 到 3.12。PyTorch 的安装页面提供按操作系统、包管理器和计算平台筛选的交互选择器；同一天该页面注明支持 macOS 10.15 及以上，并列出了 CUDA、ROCm 与 CPU 版本。选购或配置硬件前，务必先查阅两个框架的最新安装文档。

## 代码：双方各举一例

两段脚本都用梯度下降拟合直线 $y = 3x + 2$。我们在 2026-12-04 实测了这两段代码，运行结果均打印 `3.0 2.0`。

PyTorch 版本：由你手写训练循环。

```python
import torch

torch.manual_seed(0)
x = torch.linspace(-1, 1, 100).unsqueeze(1)
y = 3 * x + 2

model = torch.nn.Linear(1, 1)
optimizer = torch.optim.SGD(model.parameters(), lr=0.1)
criterion = torch.nn.MSELoss()

for step in range(200):
    optimizer.zero_grad()
    loss = criterion(model(x), y)
    loss.backward()
    optimizer.step()

print(round(model.weight.item(), 2), round(model.bias.item(), 2))
```

TensorFlow + Keras 版本：由 `fit` 负责执行循环。

```python
import tensorflow as tf

tf.keras.utils.set_random_seed(0)
x = tf.reshape(tf.linspace(-1.0, 1.0, 100), (100, 1))
y = 3 * x + 2

model = tf.keras.Sequential([tf.keras.Input(shape=(1,)), tf.keras.layers.Dense(1)])
model.compile(optimizer=tf.keras.optimizers.SGD(learning_rate=0.1), loss="mse")
model.fit(x, y, epochs=200, batch_size=100, verbose=0)

weight, bias = model.layers[0].get_weights()
print(round(float(weight[0][0]), 2), round(float(bias[0]), 2))
```

两段代码的输出均为：

```text
3.0 2.0
```

落到更底层，两者的自动微分机制如出一辙。在 PyTorch 中，先定义 `x = torch.tensor(1.0, requires_grad=True)`，再算 `y = x**2 + 2*x - 5` 并调用 `y.backward()`，就能在 `x.grad` 里拿到 `4.0`。在 TensorFlow 中，用 `x = tf.Variable(1.0)` 并在 `tf.GradientTape` 中计算同一表达式，调用 `tape.gradient(y, x)` 同样得到 `4.0`。需要注意的是，GradientTape 会自动追踪可训练变量，但遇到 `tf.constant` 时必须显式调用 `tape.watch(x)`，否则算出的梯度会是 `None`。

## 常见误区

- **在 PyTorch 中忘记调用 `optimizer.zero_grad()`。** PyTorch 默认会累加梯度，不清空就会把上一步的梯度叠加上去。
- **在评估阶段仍开启梯度追踪。** 在 PyTorch 中做评估时，记得套上 `torch.no_grad()` 并切换 `model.eval()`。
- **直接序列化保存整个 PyTorch 模型对象。** 应当保存 `model.state_dict()`；用 pickle 保存整个模型对象在重构类定义后会直接失效。
- **指望 `tf.function` 里的 Python 副作用每次都触发。** `print` 只在函数被追踪构图时执行一次，后续调用只会运行捕获下来的静态图。
- **无意间频繁触发重追踪（retracing）。** `tf.function` 会为每一种新的输入签名（形状与数据类型）重新构建一张图。如果输入的签名不断变化，就会反复追踪拖慢速度。
- **明明 Keras 足够用却硬写底层 TensorFlow 代码。** TensorFlow 官方文档明确把 Core API 定位为面向“在 TensorFlow 之上构建工具”等场景。
- **默认以为 Keras 就等于 TensorFlow。** Keras 3 可以运行在 JAX、TensorFlow 或 PyTorch 三种后端之上。
- **轻信别人机器上的跑分来选框架。** 速度取决于具体模型、硬件和是否做了图编译，务必在自己的实际负载上实测。

{{faq}}

## 通过动手构建来学习

以下免费课程会先带你从零手写各个核心组件，再对应到现代深度学习框架：

1. [Chain Rule 与 Automatic Differentiation](/learn/math-foundations/chain-rule-and-autodiff)：`backward()` 和 `GradientTape` 底层究竟在算什么。
2. [构建你自己的 Mini Framework](/learn/deep-learning-core/mini-framework)：用纯 Python 手写模块、网络层、优化器和训练循环。
3. [PyTorch 入门](/learn/deep-learning-core/intro-to-pytorch)：把同一套设计映射到张量、Autograd、`nn.Module` 与 GPU 训练。
4. [JAX 入门](/learn/deep-learning-core/intro-to-jax)：第三种风格——对纯函数进行追踪与编译。
