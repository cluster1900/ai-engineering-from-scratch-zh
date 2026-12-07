---
slug: l1-vs-l2-regularization
type: comparison
title: "L1 vs L2 正则化：Lasso 与 Ridge 详解"
description: "L1（Lasso）会将部分权重压成精确的 0；L2（Ridge）则缩小所有权重。含对比表、适用场景及从零手写代码。"
phrase: "l1 vs l2 regularization"
searches: 1000
difficulty: 1
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-16"
updated: 2026-12-04
lessons:
  - phases/01-math-foundations/14-norms-and-distances
  - phases/01-math-foundations/18-convex-optimization
  - phases/02-ml-fundamentals/02-linear-regression
  - phases/02-ml-fundamentals/18-feature-selection
  - phases/03-deep-learning-core/07-regularization
  - phases/02-ml-fundamentals/10-bias-variance
sources: []
faq:
  - q: "L1 和 L2 正则化有什么区别？"
    a: "两者都会在损失函数中加入对权重的惩罚项。L1 加上权重绝对值之和，会把部分权重压到精确的 0，从而剔除对应特征；L2 加上权重平方之和，会把所有权重向 0 收缩，但很少减到精确的 0。简而言之，L1 负责筛选特征，L2 负责平滑权重。"
  - q: "Lasso 和 Ridge 就等同于 L1 和 L2 吗？"
    a: "在线性回归场景下是的：Lasso 回归就是带 L1 惩罚的线性回归，Ridge 回归就是带 L2 惩罚的线性回归。而 L1 和 L2 这两个叫法更通用，因为同样的惩罚项也可以加到逻辑回归、神经网络和其他模型中。"
  - q: "为什么 L1 会产生稀疏权重，而 L2 不会？"
    a: "无论权重已经缩得多小，L1 将权重拉向 0 的力度始终不变，所以较弱的权重一旦触及 0，只要损失函数对它的梯度小于惩罚力度，就会停留在 0。而 L2 的拉力与权重本身成正比，权重越小拉力越弱。从几何上看，L1 的约束区域是顶点落在坐标轴上的菱形。"
  - q: "Weight Decay（权重衰减）和 L2 正则化是一回事吗？"
    a: "在使用普通随机梯度下降（SGD）时两者等价：把 L2 惩罚加入损失函数，相当于每一步将每个权重按固定比例缩小。但在 Adam 优化器下并不等价，因为 Adam 会对惩罚项的梯度重新缩放。这就是为什么 AdamW 会把权重衰减从梯度更新中解耦出来单独执行。"
  - q: "如何选择正则化强度？"
    a: "把它当作超参数来调。按 10 倍为间隔尝试几个不同取值，用交叉验证或验证集评估效果，保留验证误差最小的那个值。取值太小，模型依然会过拟合；取值太大，权重无法充分增长，模型就会欠拟合。"
---

当你怀疑许多特征没有用处、希望模型直接剔除它们时，选择 L1（Lasso）：它会把一部分权重压成精确的 0。当大多数特征都携带一定信号、你希望全部保留但又不让任何权重过大时，选择 L2（Ridge，或称权重衰减 / weight decay）。L2 也是深度学习中的常规默认选项。

## L1 vs L2 正则化一览

| | L1 | L2 |
|---|---|---|
| 加入损失函数的惩罚项 | $\lambda \sum \lvert w_i \rvert$ | $\lambda \sum w_i^2$ |
| 在线性回归中的名称 | Lasso | Ridge |
| 对每个权重的拉力（惩罚项的梯度） | 大小恒定：$\lambda \cdot \text{sign}(w_i)$ | 与权重成正比：$2 \lambda w_i$ |
| 对权重的影响 | 部分权重变为精确的 0 | 所有权重收缩；很少真正到达 0 |
| 最终模型 | 稀疏：实际使用的特征更少 | 稠密：保留每个特征，权重较小 |
| 特征选择 | 支持，内置于训练过程 | 不支持 |
| 约束区域形状 | 菱形，顶点落在坐标轴上 | 圆形 |
| 求解方式 | 没有一步闭式解；惩罚项在 0 处不可导，需用软阈值（soft-thresholding）或坐标下降法 | Ridge 回归存在一步闭式解；普通梯度下降同样适用 |
| 在神经网络中 | 较少使用 | 标准配置，通常以 weight decay 形式使用 |
| 对应的范数 | L1 范数（曼哈顿距离） | L2 范数（欧氏距离） |

两种惩罚项都是凸函数，因此把其中任意一种加到均方误差（MSE）这类凸损失函数上，整个优化问题依然保持凸性。

## 何时选择哪一种

### 选择 L1 的场景

- 特征数量很多，但预期只有一部分真正起作用，例如宽表数据或词袋（bag-of-words）文本特征。
- 希望模型更小、更易解释：权重为 0 的特征直接被排除在外。
- 需要在训练过程中顺带完成特征选择，而不想单独增加筛选步骤。

### 选择 L2 的场景

- 大多数特征都有一定贡献，丢掉任何一个都会损失信息。
- 正在训练神经网络。Weight decay 是标准做法；使用 Adam 时应改用 AdamW，让权重衰减与梯度更新分离。
- 希望惩罚项处处光滑可导，以便原封不动地使用普通梯度下降。
- 模型因为少数权重过大而过拟合。L2 对大权重的惩罚力度最大。

### 两者结合的场景

弹性网络（Elastic Net）同时加入 L1 和 L2 惩罚项。它既保留了 L1 将无用特征清零的能力，又借用 L2 稳定其余权重。如果单独使用 L1 时每次重采样数据都会选出不同的一组特征，就可以考虑弹性网络。

## 代码：双方各举一例

两段脚本都只使用 Python 标准库，且运行在同一份数据上：共有四个特征，其中只有前两个影响目标值（$y = 3x_1 - 2x_2$ 加上噪声）。两者均取 `lam = 0.5`。

L2 示例。本脚本采用常见的惩罚项写法 $(\lambda/2) \sum w_i^2$，其梯度为 `lam * wi`，并在每一步加到梯度上。如果按上表写成 $\lambda \sum w_i^2$，梯度则为 `2 * lam * wi`，收缩力度会加倍。

```python
import random

random.seed(0)
X = [[random.gauss(0, 1) for _ in range(4)] for _ in range(200)]
y = [3 * row[0] - 2 * row[1] + random.gauss(0, 0.5) for row in X]


def gradient(w):
    errors = [sum(wi * xi for wi, xi in zip(w, row)) - target for row, target in zip(X, y)]
    return [sum(e * row[j] for e, row in zip(errors, X)) / len(X) for j in range(4)]


lam, lr = 0.5, 0.1
w = [0.0] * 4
for _ in range(500):
    w = [wi - lr * (g + lam * wi) for wi, g in zip(w, gradient(w))]

print([round(wi, 3) for wi in w])
```

```text
[1.997, -1.333, -0.004, -0.026]
```

L1 示例。每次梯度更新之后，软阈值函数（soft-thresholding）会将每个权重向 0 移动固定步长，并在越过 0 时直接截断为 0。

```python
import random

random.seed(0)
X = [[random.gauss(0, 1) for _ in range(4)] for _ in range(200)]
y = [3 * row[0] - 2 * row[1] + random.gauss(0, 0.5) for row in X]


def gradient(w):
    errors = [sum(wi * xi for wi, xi in zip(w, row)) - target for row, target in zip(X, y)]
    return [sum(e * row[j] for e, row in zip(errors, X)) / len(X) for j in range(4)]


def soft_threshold(value, amount):
    if value > amount:
        return value - amount
    if value < -amount:
        return value + amount
    return 0.0


lam, lr = 0.5, 0.1
w = [0.0] * 4
for _ in range(500):
    w = [soft_threshold(wi - lr * g, lr * lam) for wi, g in zip(w, gradient(w))]

print([round(wi, 3) for wi in w])
```

```text
[2.536, -1.465, 0.0, 0.0]
```

把两段输出对照着看：L2 缩小了两个真实特征的权重，同时让两个无用特征保留了较小的非零值；L1 则将两个无用特征的权重精确置为 0。两者都把真实权重拉到了真值 3 和 -2 以下——这种偏差正是正则化的代价，且会随着惩罚强度的增大而加重。

## 常见误区

- **没有先做特征缩放。** 惩罚项直接作用于权重大小，而权重大小取决于对应特征的量纲。先对特征做标准化，惩罚项才能一视同仁。
- **对偏置项（bias）施加惩罚。** 只应对权重做正则化，不应惩罚截距项。
- **只用一个固定强度。** 合适的正则化强度取决于具体数据，需要通过交叉验证来调优。
- **把 L1 得到的 0 当作特征无关的证明。** 权重为 0 只说明在已有其他特征和当前惩罚强度下，模型不需要这个特征。
- **把惩罚项和损失函数混为一谈。** L1 损失（平均绝对误差，MAE）和 L2 损失（均方误差，MSE）用来衡量预测误差；L1 和 L2 正则化则用来惩罚权重。两者是相互独立的选择。
- **在 Adam 中把 L2 直接加进损失函数。** 对于 Adam，把 L2 加在损失函数里并不等同于 weight decay，应使用 AdamW。
- **对欠拟合模型加正则化。** 如果训练误差本身已经很高，加惩罚项只会雪上加霜。正则化只用于解决过拟合。
- **指望普通梯度下降配合 L1 能算出精确的 0。** 没有软阈值截断步骤时，权重只会在 0 附近徘徊，很难准确落在 0 上。

{{faq}}

## 通过动手构建来学习

以下免费课程将从底层数学出发，带你一步步构建这些概念：

1. [范数和距离](/learn/math-foundations/norms-and-distances)：L1 范数和 L2 范数，以及它们几何形状不同的原因。
2. [凸优化](/learn/math-foundations/convex-optimization)：以约束区域视角理解 L1 和 L2，即菱形与圆形。
3. [线性回归（Linear Regression）](/learn/ml-fundamentals/linear-regression)：从零实现 Ridge 回归，并将 Lasso 作为练习。
4. [特征选择（Feature Selection）](/learn/ml-fundamentals/feature-selection)：把 L1 作为嵌入式特征选择器来使用。
5. [偏差-方差权衡（Bias-Variance Tradeoff）](/learn/ml-fundamentals/bias-variance)：为什么惩罚项能用一点点偏差换来更低的方差。
6. [正则化（Regularization）](/learn/deep-learning-core/regularization)：神经网络中的 weight decay、Dropout 与归一化。
