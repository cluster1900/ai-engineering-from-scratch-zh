---
slug: supervised-vs-unsupervised-learning
type: comparison
title: "监督学习 vs 无监督学习：核心差异与选型"
description: "监督学习利用带标签的答案进行训练，无监督学习则在无标签数据中发现结构。含对比表、适用场景及双边可运行代码。"
phrase: "supervised vs unsupervised learning"
searches: 4400
difficulty: 13
searches_date: 2026-12-04
searches_source: "DataForSEO Labs keyword_overview (US, en), pulled 2026-12-04; data last updated 2026-11-22"
updated: 2026-12-04
lessons:
  - phases/02-ml-fundamentals/01-what-is-machine-learning
  - phases/02-ml-fundamentals/07-unsupervised-learning
  - phases/02-ml-fundamentals/09-model-evaluation
  - phases/01-math-foundations/10-dimensionality-reduction
  - phases/02-ml-fundamentals/16-anomaly-detection
sources: []
faq:
  - q: "监督学习和无监督学习最主要的区别是什么？"
    a: "在于有没有标签。监督学习使用“输入 + 输出”配对数据进行训练，让模型学会从输入映射到输出，并且可以用已知答案给模型打分。无监督学习只拿到输入数据，负责从中发现内在结构（如分组、压缩表示或异常点），并没有标准答案可供核对。"
  - q: "ChatGPT 属于监督学习还是无监督学习？"
    a: "大语言模型在预训练阶段采用的是自监督学习（Self-Supervised Learning）：模型预测下一个 Token，而标签就是文本中紧跟着的下一个词，因此不需要人工标注。它在形式上是监督的，但训练目标直接取自原始数据。随后，对话模型还会通过有监督微调示例与人类反馈进一步微调。"
  - q: "聚类属于监督学习还是无监督学习？"
    a: "聚类属于无监督学习。K-Means、DBSCAN、层次聚类（Hierarchical Clustering）和高斯混合模型（Gaussian Mixture Models）等算法会根据相似度将数据点分组，而无需预先告知有哪些类别。算法返回的只是簇编号而非类别名称，最终仍需人工查看每个簇并解释其业务含义。"
  - q: "什么是半监督学习？"
    a: "它将少量带标签数据与大量无标签数据结合使用，例如 100 张已标注的医学影像加上 100,000 张未标注影像。常见技术包括标签传播（Label Propagation）、伪标签（Pseudo-Labeling，让模型先给无标签数据打标再用于自身重训）以及一致性正则化（Consistency Regularization，要求模型在输入发生微小扰动时保持预测稳定）。"
  - q: "在实际工作中，监督学习和无监督学习哪个更常见？"
    a: "绝大多数直接产出具体业务预测的生产模型都是监督学习，因为明确的标签目标既方便优化，也方便评估测试。无监督方法则常作为配套环节出现在前后：探索陌生数据集、压缩特征维度、对客户进行分群，以及在缺乏已标注异常样本时筛查异常点。"
---

当你手里有附带正确答案的样本，希望为新输入预测该答案时（例如判断垃圾邮件、预测房价），使用监督学习。当你只有数据、没有答案，希望发现其中的内在结构时（例如自然分组、紧凑特征表示或离群异常点），使用无监督学习。

## 监督学习与无监督学习一览

| | 监督学习（Supervised Learning） | 无监督学习（Unsupervised Learning） |
|---|---|---|
| 训练数据 | 带标签的输入：输入与输出的配对 | 仅包含输入 |
| 目标 | 学习从输入到输出的映射关系 | 发现输入数据中的隐藏结构 |
| 主要任务 | 分类（Classification）、回归（Regression） | 聚类（Clustering）、降维（Dimensionality Reduction）、异常检测（Anomaly Detection） |
| 典型问题 | “这封邮件是垃圾邮件吗？”“这套房子能卖多少钱？” | “这些客户自然分成哪几类群体？” |
| 常见算法 | 线性回归与逻辑回归、决策树、K 近邻（KNN）、神经网络 | K-Means、DBSCAN、层次聚类、高斯混合模型、PCA |
| 评估方式 | 将预测结果与留出的真实标签对比：准确率、精确率、召回率、MSE | 没有标准真值：簇内惯性（Inertia）、轮廓系数（Silhouette Score）及人工判读 |
| 主要成本 | 获取高质量标签 | 判断模型发现的结构是否真有实际意义 |
| 输出结果 | 可直接驱动决策的预测值 | 仍需人类解读的分组编号或低维坐标 |
| 典型角色 | 产品中的核心预测模型 | 数据探索、特征预处理、群体划分 |

## 如何选择

### 何时选择监督学习

- 你可以精确定义预测目标，且已经拥有（或负担得起成本去制作）带标签的样本。
- 你需要一个可量化的指标来约束模型表现。有了标签，就可以留出测试集，汇报模型的正确率。
- 同样的判断需要高频重复执行：每一封新邮件、每一笔贷款申请、每一张图片。
- 误判会带来需要衡量和控制的业务代价，而这必须依赖已知的正确答案。

### 何时选择无监督学习

- 标签不存在，且人工标注成本高昂。比如医院可能存有数百万份从未打标的病历记录。
- 你还不清楚数据里究竟存在哪些类别。聚类可以帮助发现你未曾想到的细分群体。
- 特征维度过多，你想在训练下游模型前先精简特征。降维正是为此而生。
- 你想找出罕见且反常的样本：远离所有簇中心或落在低密度区域的点，往往是候选异常点。

### 介于两者之间的范式

- **半监督学习（Semi-Supervised Learning）** 结合少量标签与海量无标签数据。
- **自监督学习（Self-Supervised Learning）** 直接从数据本身构造标签。掩码词预测与下一 Token 预测都属于这一类，大语言模型正是靠它从原始文本中学习的。
- **强化学习（Reinforcement Learning）** 是第三大主要范式：智能体采取行动、获得奖励并学习策略。它不属于本页讨论的这两种范式。

实际流水线中经常两者并用：先用无监督方法做聚类或特征压缩，再在其结果上训练监督模型。

## 代码对比：各自一个示例

下面两段脚本均只使用 Python 标准库，处理的是完全相同的六个二维点，唯一区别在于是否提供标签。

监督学习：最近质心分类器（Nearest Centroid Classifier）。它利用标签算出每个类别的中心点，再据此判定新点的类别。

```python
points = [(1.0, 1.2), (1.5, 0.8), (0.8, 1.0), (5.0, 5.2), (5.5, 4.8), (4.8, 5.1)]
labels = ["small", "small", "small", "large", "large", "large"]


def mean(group):
    return tuple(sum(axis) / len(group) for axis in zip(*group))


def dist2(a, b):
    return sum((u - v) ** 2 for u, v in zip(a, b))


centroids = {
    name: mean([p for p, label in zip(points, labels) if label == name])
    for name in sorted(set(labels))
}


def predict(point):
    return min(centroids, key=lambda name: dist2(point, centroids[name]))


print(predict((1.2, 0.9)), predict((4.9, 5.0)))
```

```text
small large
```

无监督学习：K-Means。不给任何标签。它从任意两个点出发作为初始中心，把每个点归入最近的中心，再将中心移动到所属点的均值位置，如此循环迭代。

```python
points = [(1.0, 1.2), (1.5, 0.8), (0.8, 1.0), (5.0, 5.2), (5.5, 4.8), (4.8, 5.1)]


def mean(group):
    return tuple(sum(axis) / len(group) for axis in zip(*group))


def dist2(a, b):
    return sum((u - v) ** 2 for u, v in zip(a, b))


centroids = [points[0], points[1]]
for _ in range(10):
    assign = [min(range(2), key=lambda k: dist2(p, centroids[k])) for p in points]
    centroids = [mean([p for p, a in zip(points, assign) if a == k]) for k in range(2)]

print(assign)
print([tuple(round(v, 2) for v in c) for c in centroids])
```

```text
[0, 0, 0, 1, 1, 1]
[(1.1, 1.0), (5.1, 5.03)]
```

K-Means 同样找出了这两组点，但它只能把它们编号为 `0` 和 `1`，并不知道哪一组代表“small”、哪一组代表“large”。赋予分组以语义名称，正是标签付出成本所换来的价值。

## 常见误区

- **几条规则就能搞定，却硬上机器学习模型。** 如果业务逻辑写几个 `if` 语句就足够清晰，直接写规则即可。
- **在训练集上评估监督模型。** 必须留出模型从未见过的测试集，否则分数完全无法反映对新数据的泛化能力。
- **在类别严重不平衡时盲信准确率。** 如果 95% 的样本都属于同一类，一个永远只预测该类的模型也能拿到 95% 的准确率，却毫无用处。
- **把聚类结果直接当成真实存在的类别。** 无论数据里有没有 K 个自然分组，K-Means 都会硬拆出 K 组。务必结合轮廓系数检查，并抽样人工查看每个簇里的真实样本。
- **凭感觉拍脑袋选 K 值。** 应当尝试多个 K 值，观察簇内惯性的“肘部”（Elbow），或比较不同 K 值的轮廓系数。
- **只跑一次 K-Means。** 它只能收敛到局部最优解，不同的初始质心会得到不同的聚类结果，因此应该多次随机初始化运行。
- **在不合适的簇形状上硬用 K-Means。** 它假设簇大致呈球形，且容易被离群点拉偏。面对不规则形状和噪声数据时，应改用 DBSCAN。
- **把大语言模型统称为“无监督学习”。** 它们属于自监督学习：训练时存在明确的预测目标，只是由文本自身自动生成。

{{faq}}

## 通过动手构建来学习

下面这些免费课程将带你从零实现上述方法：

1. [什么是 Machine Learning](/learn/ml-fundamentals/what-is-machine-learning)：三大机器学习范式、分类与回归，以及你的第一个分类器。
2. [无监督学习（Unsupervised Learning）](/learn/ml-fundamentals/unsupervised-learning)：K-Means、肘部法则、轮廓系数、DBSCAN 与高斯混合模型。
3. [降维（Dimensionality Reduction）](/learn/math-foundations/dimensionality-reduction)：如何将高维特征压缩为少量关键维度。
4. [模型评估（Model Evaluation）](/learn/ml-fundamentals/model-evaluation)：训练集、验证集与测试集划分，以及监督学习核心指标。
5. [异常检测（Anomaly Detection）](/learn/ml-fundamentals/anomaly-detection)：如何揪出格格不入的离群样本。
