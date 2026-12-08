# Initialisation du poids et stabilité de l'entraînement

> La formation n'est pas possible. La formation est facile.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Lesson 03.04 (Activation Functions), Lesson 03.07 (Regularization)
**Time:** ~90 minutes

## Objectif de l'apprentissage
- 实现 zéro、random、Xavier/Glorot 和 Kaiming/He initialisation 策略,并测量它们对50层中激活幅度的影响
- 推导为什么 Xavier init 使用 Var(w) = 2/(fan_in + fan_out), alors que Kaiming 使用 Var(w) = 2/fan_in
- 演示零初始化的对称性 问题,并解释为什么仅靠随机尺度还不够
- Pour correctement initialiser la fonction d'activation: sigmoid/tanh utiliser Xavier, ReLU/GELU utiliser Kaiming

##  problématique
Pour mettre tous les poids à zéro, tout est parfait. Chaque neurone a la même fonction, reçoit le même gradient et se met à jour de la même manière.

Les activations vont exploser dans tout le réseau. Jusqu'à la couche 10, le nombre atteint 1e15. Jusqu'à la couche 20, elles débordent en infinité.

De la distribution normale standard, le début aléatoire est valable à 3 niveaux, jusqu'à 50 niveaux, le signal se réduit à zéro ou explose à l'infini, selon l'échelle aléatoire, soit un petit ou un petit.

L'initialisation du poids est la décision la plus sous-estimée de l'apprentissage profond. L'architecture aura des articles. Les optimistes auront des articles. L'initialisation n'obtiendra généralement qu'un seul point. Mais si ici il y a une erreur, tout le reste n'a pas d'importance. Votre réseau est déjà mort avant le début de l'entraînement.

## 概念
### Le problème de la symétrie

Chaque neurone de la couche a la même structure: avec des poids multipliés par les entrées, plus les biais, l'activation de l'application. Si tous les poids commencent à partir de la même valeur, chaque neurone calculera la même sortie.

Vous êtes coincé. Les réseaux ont des centaines de paramètres, mais ils se déplacent tous ensemble. On appelle cela la symétrie, et l'initialisation aléatoire est une méthode de rupture. Chaque neurone commence à partir de différentes positions dans l'espace de poids, de sorte que chaque neurone apprend une fonction différente.

Mais le hasard n'est pas suffisant. L'échelle de l'accident décide si le réseau peut s'entraîner.

### Diffusion des variations par des couches

考虑一个具有风扇_in 个输入的单层:

```math
z = w_1 x_1 + w_2 x_2 + \cdots + w_n x_n
```

Si chaque poids $w_i$Tout est différent .$\mathrm{Var}(w)$La distribution et chaque entrée$x_i$La variance est de$\mathrm{Var}(x)$,则 sortie de la variance 为:

```math
\mathrm{Var}(z) = \text{fan}_{\text{in}} \cdot \mathrm{Var}(w) \cdot \mathrm{Var}(x)
```

Si $\mathrm{Var}(w) = 1$且 $\text{fan}_{\text{in}} = 512$, , la variance de sortie est la variance de sortie de 512 fois.$512^{10} = 1.2 \times 10^{27}$Ton signal est déjà explosé.

Si $\mathrm{Var}(w) = 0.001$, alors la variance de sortie$0.001 \cdot 512 = 0.512$Il y a 10 étages:$0.512^{10} = 0.00013$Ton signal est parti.

目标: choisir $\mathrm{Var}(w)$Je suis là .$\mathrm{Var}(z) = \mathrm{Var}(x)$La magnitude du signal reste constante entre les niveaux.

### L'initialisation Xavier/Glorot

Glorot et Bengio (2010) 推导了适用于sigmoid 和 tanh activations 的解──为了在前方和后方通过 中都保持变异恒定:

```math
\mathrm{Var}(w) = \frac{2}{\text{fan}_{\text{in}} + \text{fan}_{\text{out}}}
```

实践中,poids de la distribution suivante dans la taille:

```math
w \sim \text{Uniform}(-\text{limit}, \text{limit}) \quad \text{其中 } \text{limit} = \sqrt{\frac{6}{\text{fan}_{\text{in}} + \text{fan}_{\text{out}}}}
```

Ou:

```math
w \sim \text{Normal}\left(0, \sqrt{\frac{2}{\text{fan}_{\text{in}} + \text{fan}_{\text{out}}}}\right)
```

Ceci est donc efficace, parce que la sigmoïde et le tanh sont à proximité de zéro, tandis que les activations post-initialisation sont bien situées dans cette région.

### Initialité Kaiming/He

ReLU va tuer la moitié des sorties (toutes les sorties négatives deviennent zéro) ⋅ valid fan_in ⋅ diminuer, parce que la moyenne pour voir la moitié des sorties est mise à zéro. Xavier init ⋅ n'a pas pris en compte ce point - il a sous-estimé la variance nécessaire.

He et al. (2015) 调整了公式:

```math
\mathrm{Var}(w) = \frac{2}{\text{fan}_{\text{in}}}
```

Poids de la distribution suivante:

```math
w \sim \text{Normal}\left(0, \sqrt{\frac{2}{\text{fan}_{\text{in}}}}\right)
```

Le nombre 2 utilise pour compenser la RELU, la moitié des activations sera mise à zéro.$0.5^{50} = 8.8 \times 10^{-16}$En cas de problème, il est possible de prévenir cette situation

### Initialisation du transformateur

GPT-2 introduit un autre mode: Les connexions résiduelles vont augmenter la sortie de chaque sous-couche à son entrée:

```math
x = x + \text{sublayer}(x)
```

Chaque fois que la différence augmente,$N$个 résiduelles couches, variance$N$成比例增长──GPT-2 会将残层的重量按 $1/\sqrt{2N}$缩放, parmi eux $N$Il peut maintenir la magnitude du signal accumulé stable.

Llama 3 ((405B paramètres,126 couches) a utilisé un schéma similaire.

```mermaid
flowchart TD
    subgraph "Zero Init"
        Z1["Layer 1<br/>All weights = 0"] --> Z2["Layer 2<br/>All neurons identical"]
        Z2 --> Z3["Layer 3<br/>Still identical"]
        Z3 --> ZR["Result: 1 effective neuron<br/>regardless of width"]
    end

    subgraph "Xavier Init"
        X1["Layer 1<br/>Var = 2/(fan_in+fan_out)"] --> X2["Layer 2<br/>Signal stable"]
        X2 --> X3["Layer 50<br/>Signal stable"]
        X3 --> XR["Result: Trains with<br/>sigmoid/tanh"]
    end

    subgraph "Kaiming Init"
        K1["Layer 1<br/>Var = 2/fan_in"] --> K2["Layer 2<br/>Signal stable"]
        K2 --> K3["Layer 50<br/>Signal stable"]
        K3 --> KR["Result: Trains with<br/>ReLU/GELU"]
    end
```

###  traversé 50 niveaux de magnitude d' activation

```mermaid
graph LR
    subgraph "Mean Activation Magnitude"
        direction LR
        L1["Layer 1"] --> L10["Layer 10"] --> L25["Layer 25"] --> L50["Layer 50"]
    end

    subgraph "Results"
        R1["Random N(0,1): EXPLODES by layer 5"]
        R2["Random N(0,0.01): Vanishes by layer 10"]
        R3["Xavier + Sigmoid: ~1.0 at layer 50"]
        R4["Kaiming + ReLU: ~1.0 at layer 50"]
    end
```

### Choisir le bon cœur

```mermaid
flowchart TD
    Start["What activation?"] --> Act{"Activation type?"}

    Act -->|"Sigmoid / Tanh"| Xavier["Xavier/Glorot<br/>Var = 2/(fan_in + fan_out)"]
    Act -->|"ReLU / Leaky ReLU"| Kaiming["Kaiming/He<br/>Var = 2/fan_in"]
    Act -->|"GELU / Swish"| Kaiming2["Kaiming/He<br/>(same as ReLU)"]
    Act -->|"Transformer residual"| GPT["Scale by 1/sqrt(2N)<br/>N = num layers"]

    Xavier --> Check["Verify: activation magnitudes<br/>stay between 0.5 and 2.0<br/>through all layers"]
    Kaiming --> Check
    Kaiming2 --> Check
    GPT --> Check
```


```figure
weight-init-variance
```

## - Je le construis.
### 步骤 1: Stratégies d'initialisation

Chaque mode revient sur une liste de listes (une matrice 2D), dont il y a des fans dans la liste et des fans sortis.

```python
import math
import random


def zero_init(fan_in, fan_out):
    return [[0.0 for _ in range(fan_in)] for _ in range(fan_out)]


def random_init(fan_in, fan_out, scale=1.0):
    return [[random.gauss(0, scale) for _ in range(fan_in)] for _ in range(fan_out)]


def xavier_init(fan_in, fan_out):
    std = math.sqrt(2.0 / (fan_in + fan_out))
    return [[random.gauss(0, std) for _ in range(fan_in)] for _ in range(fan_out)]


def kaiming_init(fan_in, fan_out):
    std = math.sqrt(2.0 / fan_in)
    return [[random.gauss(0, std) for _ in range(fan_in)] for _ in range(fan_out)]
```

### 步骤 2: Fonctions d'activation

Nous avons besoin de sigmoid, de tanh et de ReLU, pour effectuer des tests avec chaque stratégie init et son activation prévue.

```python
def sigmoid(x):
    x = max(-500, min(500, x))
    return 1.0 / (1.0 + math.exp(-x))


def tanh_act(x):
    return math.tanh(x)


def relu(x):
    return max(0.0, x)
```

### 步骤 3: Passage vers l'avant à travers 50 couches

让随机数据 通过一个深度网络,并测量每层的平均激活大小──

```python
def forward_deep(init_fn, activation_fn, n_layers=50, width=64, n_samples=100):
    random.seed(42)
    layer_magnitudes = []

    inputs = [[random.gauss(0, 1) for _ in range(width)] for _ in range(n_samples)]

    for layer_idx in range(n_layers):
        weights = init_fn(width, width)
        biases = [0.0] * width

        new_inputs = []
        for sample in inputs:
            output = []
            for neuron_idx in range(width):
                z = sum(weights[neuron_idx][j] * sample[j] for j in range(width)) + biases[neuron_idx]
                output.append(activation_fn(z))
            new_inputs.append(output)
        inputs = new_inputs

        magnitudes = []
        for sample in inputs:
            magnitudes.append(sum(abs(v) for v in sample) / width)
        mean_mag = sum(magnitudes) / len(magnitudes)
        layer_magnitudes.append(mean_mag)

    return layer_magnitudes
```

### 步骤 4: L'expérience

运行所有组合:zero init、random N(0,1)、random N(0,0.01)、Xavier avec sigmoïde、Xavier avec tanh、Kaiming avec ReLU──打印关键层的大小──

```python
def run_experiment():
    configs = [
        ("Zero init + Sigmoid", lambda fi, fo: zero_init(fi, fo), sigmoid),
        ("Random N(0,1) + ReLU", lambda fi, fo: random_init(fi, fo, 1.0), relu),
        ("Random N(0,0.01) + ReLU", lambda fi, fo: random_init(fi, fo, 0.01), relu),
        ("Xavier + Sigmoid", xavier_init, sigmoid),
        ("Xavier + Tanh", xavier_init, tanh_act),
        ("Kaiming + ReLU", kaiming_init, relu),
    ]

    print(f"{'Strategy':<30} {'L1':>10} {'L5':>10} {'L10':>10} {'L25':>10} {'L50':>10}")
    print("-" * 80)

    for name, init_fn, act_fn in configs:
        mags = forward_deep(init_fn, act_fn)
        row = f"{name:<30}"
        for idx in [0, 4, 9, 24, 49]:
            val = mags[idx]
            if val > 1e6:
                row += f" {'EXPLODED':>10}"
            elif val < 1e-6:
                row += f" {'VANISHED':>10}"
            else:
                row += f" {val:>10.4f}"
        print(row)
```

### 步骤 5: démonstration de la symétrie

≈ 0, init produirait des neurones entièrement identiques.

```python
def symmetry_demo():
    random.seed(42)
    weights = zero_init(2, 4)
    biases = [0.0] * 4

    inputs = [0.5, -0.3]
    outputs = []
    for neuron_idx in range(4):
        z = sum(weights[neuron_idx][j] * inputs[j] for j in range(2)) + biases[neuron_idx]
        outputs.append(sigmoid(z))

    print("\nSymmetry Demo (4 neurons, zero init):")
    for i, out in enumerate(outputs):
        print(f"  Neuron {i}: output = {out:.6f}")
    all_same = all(abs(outputs[i] - outputs[0]) < 1e-10 for i in range(len(outputs)))
    print(f"  All identical: {all_same}")
    print(f"  Effective parameters: 1 (not {len(weights) * len(weights[0])})")
```

### 步骤 6: Rapport de grandeur couche par couche

打印 activation magnitudes 在 50 层中可视化条形图──

```python
def magnitude_report(name, magnitudes):
    print(f"\n{name}:")
    for i, mag in enumerate(magnitudes):
        if i % 5 == 0 or i == len(magnitudes) - 1:
            if mag > 1e6:
                bar = "X" * 50 + " EXPLODED"
            elif mag < 1e-6:
                bar = "." + " VANISHED"
            else:
                bar_len = min(50, max(1, int(mag * 10)))
                bar = "#" * bar_len
            print(f"  Layer {i+1:3d}: {bar} ({mag:.6f})")
```

## Utilisez-le
PyTorch va fournir ces comme fonction intégrée:

```python
import torch
import torch.nn as nn

layer = nn.Linear(512, 256)

nn.init.xavier_uniform_(layer.weight)
nn.init.xavier_normal_(layer.weight)

nn.init.kaiming_uniform_(layer.weight, nonlinearity='relu')
nn.init.kaiming_normal_(layer.weight, nonlinearity='relu')

nn.init.zeros_(layer.bias)
```

Quand tu t' en fais`nn.Linear(512, 256)`时,PyTorch 默认使用Kaiming uniform initialisation。 Voilà pourquoi la plupart des réseaux simples just work -- PyTorch 已经做了正确选择──, mais lorsque vous construisez des architectures personnalisées, ou en profondeur de plus de 20 niveaux, vous devez comprendre ce qui se passe, et vous devrez peut-être couvrir les paramètres默认──

Pour les transformateurs, les modèles HuggingFace sont généralement présents.`_init_weights`方法中处理初始化──GPT-2 实现会按 $1/\sqrt{N}$缩放残投影── si vous commencez à construire un transformateur à partir de zéro, vous devez vous-même ajouter ce point──

## Je le livre.
Le cours est ouvert à:
- `outputs/prompt-init-strategy.md`-- une initialisation du poids pour le diagnostic  problème并推正确策略的提示

## 练习
1. 添加 LeCun d'initialisation$\mathrm{Var} = 1/\text{fan}_{\text{in}}$, pour l'activation de SELU 设计) ・运行50 couches d'expérience, utilisant LeCun init + tanh,并与Xavier + tanh对比──

2. ¢ réaliser l'échelle des résidus de GPT-2: ¢ avant d'intégrer le flux résiduel ¢, ¢ augmenter la production de chaque couche ¢$1/\sqrt{2N}$ Se décomposer en fonction de 50 niveaux, mesurer la magnitude résiduelle  augmenter de plus en plus rapidement

3. Créer une fonction de "commande init" de santé, de la dimension de couche du réseau de réception et de type d'activation, puis de recommander une initialisation correcte, et de donner un avertissement à l'initial présent.

4. Utilisation $\text{fan} _{\text{in}} = 16$Avec $\text{fan} _{\text{in}} = 1024$运行实验──Xavier 和 Kaiming 会适配 fan_in, mais init init init 不会──how to expand with layer 变大,works和break之间的 différence

5. 实现 orthogonal initialisation(Generer une matrice aléatoire, calculer son SVD, utiliser la matrice orthogonale U)。 Avec des réseaux de 50 niveaux ReLU

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Weight initialization | “随机设置 starting weights” | 选择 initial weight values 的策略，它决定一个 network 是否有可能训练 |
| Symmetry breaking | “让 neurons 变得不同” | 使用 random initialization 确保 neurons 学习不同 features，而不是计算完全相同的函数 |
| Fan-in | “一个 neuron 的 inputs 数量” | incoming connections 的数量，它决定 input variance 如何在 weighted sum 中累积 |
| Fan-out | “一个 neuron 的 outputs 数量” | outgoing connections 的数量，与在 Backpropagation 期间维持 Gradient variance 有关 |
| Xavier/Glorot init | “sigmoid initialization” | $\mathrm{Var}(w) = 2/(\text{fan} _{\text{in}} + \text{fan} _{\text{out}})$，旨在通过 sigmoid 和 tanh activations 保持 variance |
| Kaiming/He init | “ReLU initialization” | $\mathrm{Var}(w) = 2/\text{fan}_{\text{in}}$，考虑了 ReLU 会将一半 activations 置零 |
| Variance propagation | “signals 如何在 layers 中增长或缩小” | 基于 weight scale，逐层分析 activation variance 如何变化的数学分析 |
| Residual scaling | “GPT-2 的 init trick” | 将 residual connection weights 按 $1/\sqrt{2N}$ 缩放，以防止 variance 在 $N$ 个 transformer layers 中增长 |
| Dead network | “什么都训练不了” | 一个因 initialization 不佳而导致所有 Gradients 为 zero 或所有 activations 饱和的 network |
| Exploding activations | “数值走向 infinity” | 当 weight variance 过高时，activation magnitudes 会在 layers 中指数级增长 |

## 延伸阅读
- Glorot & Bengio, "Comprendre la difficulté de former des réseaux neuronaux en flux approfondi" (2010) -- 原始 Xavier initialisation 论文,包含变化分析
- He et al., "Profondir profondément dans les correcteurs" (2015) -- introduit pour les réseaux ReLU l'initialisation de Kaiming
- Radford et coll., "Les modèles de langage sont des apprenants multitâches non supervisés" (2019) -- GPT-2 论文, dont la mise en œuvre de l'évolutivité résiduelle
- Mishkin et Matas, "All You Need is a Good Init" (2016) -- initialisation de l'unité-variance de couche séquentielle, un mode de traitement de l'expérience
