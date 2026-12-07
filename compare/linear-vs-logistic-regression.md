---
slug: linear-vs-logistic-regression
type: comparison
title: "线性回归 vs 逻辑回归：核心区别详解"
description: "线性回归预测连续数值，逻辑回归预测类别概率。含对比表、适用场景，以及用 Python 标准库从零手写的完整实现。"
phrase: "linear regression vs logistic regression"
searches: 2400
difficulty: 0
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-13"
updated: 2026-12-04
lessons:
  - phases/02-ml-fundamentals/02-linear-regression
  - phases/02-ml-fundamentals/03-logistic-regression
  - phases/02-ml-fundamentals/09-model-evaluation
  - phases/03-deep-learning-core/05-loss-functions
sources: []
faq:
  - q: "逻辑回归到底是回归算法还是分类算法？"
    a: "在实际应用中它用于分类，但在统计学含义上确实属于回归：它用输入的线性函数去拟合对数几率（log-odds）。随后，逻辑函数（即 Sigmoid）把这个值映射到 0 到 1 之间的概率，再通过与阈值（通常为 0.5）比较得到最终类别。"
  - q: "可以用线性回归来做分类吗？"
    a: "虽然可以把线性回归拟合到 0 和 1 标签上，但输出并不是真正的概率：结果可能小于 0 或大于 1。而且单个极端离群点就会拉偏整条直线，改变所有样本的预测结果。逻辑回归始终把预测值约束在 0 到 1 之间（尽管离群点仍可能影响决策边界），因此分类任务应选用逻辑回归。"
  - q: "为什么逻辑回归使用交叉熵而不是均方误差？"
    a: "把均方误差与 Sigmoid 结合会得到非凸的代价曲面，梯度下降容易卡在较差的局部极值点。而二元交叉熵对逻辑回归来说是凸函数，任何局部最小值都是全局最小值，并且它对“高度自信却预测错误”的情况惩罚远重于“犹豫不决的错误”。"
  - q: "线性回归和逻辑回归有什么共同点？"
    a: "两者都先计算相同的输入加权和加偏置，也都可以用梯度下降训练，而且更新公式长相完全一样：预测值减真实值后乘以输入，再取平均。逻辑回归只是在比较预测值与真实标签之前，对加权和套了一层 Sigmoid。"
  - q: "逻辑回归能处理多分类问题吗？"
    a: "可以。把 Sigmoid 换成 Softmax，把每个类别的得分转换成总和为 1 的概率分布，再用分类交叉熵（categorical cross-entropy）训练即可。这通常称为多项逻辑回归或 Softmax 回归，其在输入空间中的类别决策边界依然是直线或超平面。"
---

当预测目标是连续尺度上的数值（如价格、温度、分数）时，使用线性回归。当预测目标是离散类别（如通过或未通过），且你需要给出该类别的概率时，使用逻辑回归。两者都从同一个线性加权和出发，逻辑回归只是在其外面多加了一层 Sigmoid 函数。

## 线性回归 vs 逻辑回归一览

| | 线性回归 | 逻辑回归 |
|---|---|---|
| 任务类型 | 回归：预测连续数值 | 分类：预测所属类别 |
| 模型公式 | $y = w^T x + b$ | $p = \sigma(w^T x + b)$，其中 $\sigma$ 为 Sigmoid 函数 |
| 输出范围 | 任意实数 | 0 到 1 之间的概率 |
| 输出含义 | 预测值本身 | $P(y = 1 \mid x)$，即输入属于类别 1 的概率 |
| 损失函数 | 均方误差（MSE） | 二元交叉熵（对数损失 / log loss） |
| 求解方式 | 正规方程一步求解，或梯度下降 | 梯度下降；不存在一步闭式解 |
| 权重含义 | 该特征增加 1 时，预测值 $y$ 的变化量 | 该特征增加 1 时，对数几率（log-odds）的变化量 |
| 决策规则 | 无 | 将 $p$ 与阈值比较（通常为 0.5） |
| 评估指标 | MSE、$R^2$ | 混淆矩阵、精确率（Precision）、召回率（Recall）、F1 |
| 几何意义 | 用一条直线或超平面去贴合数据点 | 用一条直线或超平面将不同类别分隔开 |

## 何时选择哪一种

### 选择线性回归的场景

- 目标是连续数量，且数值之间的差值有明确含义：例如 70 分比 60 分高 10 分。
- 希望直接用目标本身的单位来解释结果：例如每多学习一小时，分数大约提高 4.5 分。
- 需要一个极速基线模型。特征较少时，正规方程无需迭代也不用调学习率，一步即可求得最优权重。
- 输入与输出的关系大致呈线性，或在加入多项式特征后呈线性。

### 选择逻辑回归的场景

- 目标属于两个类别之一：是否是垃圾邮件、客户是否流失、肿瘤是恶性还是良性。
- 不仅需要类别标签，还需要概率值，以便根据不同误判的代价来设定分类阈值。
- 需要一个训练快、权重可解释的分类基线模型。
- 存在多个类别。使用 Softmax 版本就能沿用完全相同的思路处理。

### 两者都不适用的场景

两者画出的都是直线型边界。如果数据规律呈弯曲形态，可以添加多项式特征，或换用决策树、神经网络等非线性模型。如果目标是计数、排序或事件发生前的等待时间，则有其他更贴合的模型。

## 代码：双方各举一例

两段脚本都只使用 Python 标准库。输入完全相同（学习小时数），回答两个不同的问题。

线性回归：这名学生能考多少分？

```python
hours = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
score = [52, 55, 61, 64, 70, 73, 79, 82, 88, 91]

w, b, lr, n = 0.0, 0.0, 0.01, len(hours)
for _ in range(20000):
    pred = [w * x + b for x in hours]
    dw = sum((p - y) * x for p, y, x in zip(pred, score, hours)) / n
    db = sum(p - y for p, y in zip(pred, score)) / n
    w, b = w - lr * dw, b - lr * db

print(f"score = {w:.2f} * hours + {b:.2f}")
print(f"6.5 hours -> {w * 6.5 + b:.1f}")
```

```text
score = 4.45 * hours + 47.00
6.5 hours -> 76.0
```

逻辑回归：这名学生能及格吗？

```python
import math

hours = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
passed = [0, 0, 0, 1, 0, 1, 1, 1, 1, 1]


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


w, b, lr, n = 0.0, 0.0, 0.1, len(hours)
for _ in range(20000):
    prob = [sigmoid(w * x + b) for x in hours]
    dw = sum((p - y) * x for p, y, x in zip(prob, passed, hours)) / n
    db = sum(p - y for p, y in zip(prob, passed)) / n
    w, b = w - lr * dw, b - lr * db

print(f"P(pass) = sigmoid({w:.2f} * hours + {b:.2f})")
print(f"6.5 hours -> {sigmoid(w * 6.5 + b):.2f}")
print(f"boundary at {-b / w:.1f} hours")
```

```text
P(pass) = sigmoid(1.30 * hours + -5.82)
6.5 hours -> 0.93
boundary at 4.5 hours
```

仔细对比这两段训练循环：求梯度的两行代码竟然完全一致！原因在于两个模型各自搭配了匹配的损失函数——直线搭配均方误差，Sigmoid 搭配交叉熵。如果对 Sigmoid 输出强行使用均方误差，梯度里会多出一个 `p * (1 - p)` 因子。因此，两个模型的真正区别在于 Sigmoid 以及与之配套的损失函数。

## 常见误区

- **把线性回归直接用在 0/1 标签上。** 输出会超出 0 到 1 的区间，且单个离群点就会拖歪整条直线，波及所有样本。
- **用逻辑回归去预测连续数值。** 它建模的是概率，用于分类任务。名字里的“回归”指的是用线性函数去拟合对数几率。
- **用均方误差训练逻辑回归。** 模型里带有 Sigmoid 时，均方误差损失是非凸的。应该使用交叉熵。
- **把逻辑回归权重直接理解成概率变化量。** 权重反映的是对数几率的变化；它对实际概率的影响大小取决于当前落在 S 形曲线的哪个位置。
- **只看准确率（Accuracy）评价分类器。** 如果 95% 的样本都属于同一类，永远预测该类也能拿到 95% 的准确率，却毫无用处。务必检查精确率与召回率。
- **习惯性地永远使用 0.5 作为阈值。** 如果漏检正例的代价高（例如疾病筛查），应调低阈值；如果误报代价高（例如垃圾邮件过滤），应调高阈值。
- **使用梯度下降却跳过特征缩放。** 特征量级差异悬殊时，同一个学习率对某些权重来说太大，对另一些权重来说又太小。
- **指望逻辑回归自动学出弯曲的决策边界。** 除非手工构造新特征，否则逻辑回归永远只用直线或超平面划分样本。

{{faq}}

## 通过动手构建来学习

以下免费课程会用 Python、Julia 和 Rust 带你从零实现这两个模型：

1. [线性回归（Linear Regression）](/learn/ml-fundamentals/linear-regression)：梯度下降、正规方程、多元与多项式回归以及 $R^2$。
2. [逻辑回归（Logistic Regression）](/learn/ml-fundamentals/logistic-regression)：Sigmoid、交叉熵、决策边界、Softmax 与阈值调优。
3. [模型评估（Model Evaluation）](/learn/ml-fundamentals/model-evaluation)：如何正确评估回归模型与分类模型。
4. [损失函数（Loss Functions）](/learn/deep-learning-core/loss-functions)：为什么均方误差与交叉熵分别是这两类任务的理想损失函数。
