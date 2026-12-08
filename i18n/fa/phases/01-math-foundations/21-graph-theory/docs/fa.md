# 面向 ماشین یادگیری  نظریه گراف

> گراف ساختار داده های رابطه است. اگر داده های شما شامل ارتباطات باشد، شما به نظریه گراف نیاز دارید.

**Type:** Build
**Languages:** Python, TypeScript
**Prerequisites:** Phase 1, Lessons 01-03（linear algebra, matrices）
**Time:** ~90 分钟

## هدف یادگیری
- 构建一个图类,包含邻属矩阵/列表表示,并实现 BFS 和 DFS 遍历
- 计算 گراف Laplacian,并使用其自身值 检测连接组件 和对节点 聚类
- 将一轮 GNN 风格的消息传递 实现为正常化邻行矩阵乘法
- استفاده از فیدلر ویکتور  کاربرد دسته بندی طیف برای جداسازی نمودار

## 问题
شبکه های اجتماعی٬ مولکولها٬ پایگاه های دانش٬ شبکه های نقل قول٬ نقشه های جاده ها گراف هستند٬ سنتی ML داده ها را به صورت 平表格 视将数据视为平表格 . هر سطر مستقل است٬ هر ویژگی یک سطر است٬ اما زمانی که ساختار متصل بسیار مهم است،表格就失效了٬

考虑一个社交网络――你想预测某用户会购买什么产品――他们的购买历史很重要――但他们朋友的购买历史更重要――连接本身承载信号――

یا به یک مولکول فکر کنید. شما فکر می کنید که آیا آن را با یک پروتئین ترکیب می کند. اتم ها مهم هستند، اما واقعا مهم است که اتم ها چگونه به یکدیگر متصل می شوند. ساختار داده است.

شبکه های عصبی گرافیک (GNN) در میان یادگیری عمیق سریعترین زمینه است. آنها کشف مواد مخدر، توصیه های اجتماعی، تشخیص تقلب و استدلال گرافیک دانش را هدایت می کنند.

شما به چهار چیز نیاز دارید:
1. یک نوع گراف ها را به شیوه ای برای ماتریس ها نشان می دهد (تا بتوانید با آنها ضرب کنید)
2. برای کشف ساختار گراف الگوریتم عبور
3. لاپلاسی، این نظریه گراف های طیف مهم ترین ماتریکس است
4. ارسال پيغام، اين عمل GNN است

## 概念
### نمودار: گره ها و لبه ها

یک نمودار$G = (V, E)$توسط عمق ها (عقد) $V$و حواشی$E$组成──每条边 连接两个节点──

**Directed vs undirected。**در نمودار نامرئی 中, edge $(u, v)$نشان دادن$u$ ارتباط تا $v$و$v$هم وصل شده$u$△ در نمودار هدایت شده (دیگراف) 中,Edge $(u, v)$نشان دادن$u$به سمت$v$اما برعکس این اتفاق نمی افتد.

**Weighted vs unweighted。**در نمودار بدون وزن، حواشی باید وجود داشته باشد یا وجود نداشته باشد. در نمودار با وزن، هر حواشی دارای وزن عددی است، مانند فاصله، هزینه یا قدرت.

| Graph type | Example |
|-----------|---------|
| Undirected, unweighted | Facebook friendship network |
| Directed, unweighted | Twitter follow network |
| Undirected, weighted | Road map（distances） |
| Directed, weighted | Web page links（PageRank scores） |

### ماتریکس نزدیک

ماتریکس همسایه$A$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .$n$个节点 的 نمودار:

```math
A[i][j] = \begin{cases} 1 & \text{若存在从节点 } i \text{ 到节点 } j \text{ 的 edge} \\ 0 & \text{否则} \end{cases}
```

برای نمودار های غیرمستقیم$A$همتاشه:$A[i][j] = A[j][i]$ برای نمودار های وزن شده،$A[i][j]$= کناره$(i, j)$وزن

**示例：一个 triangle：**

```
Nodes: 0, 1, 2
Edges: (0,1), (1,2), (0,2)

A = [[0, 1, 1],
     [1, 0, 1],
     [1, 1, 0]]
```

ماتریس همسایه ی هر واردات GNN است.$A$عملیات ماتریکس بالا به نمودار بالا

### درجه

درجه گره ها به حاشیه های آن متصل است 数量── برای نمودار های هدایت شده، شما دارای حاشیه های داخل (در داخل) و خارج (در خارج) هستید.

ماتریک درجه$D$همگونی:

```math
\begin{aligned}
D[i][i] &= \text{节点 } i \text{ 的 degree} \\
D[i][j] &= 0 \quad \text{其中 } i \ne j
\end{aligned}
```

برای مثلث نمونه:$D = \mathop{\mathrm{diag}}(2, 2, 2)$، چون هر گره ای با دو گره دیگر متصل شده است.

درجه 告诉你节点的重要性――در درجه بالا = گره گره٬در درجه توزیع یک شبکه 揭示了它的结构٬در شبکه های اجتماعی 遵循 قوانین قدرت٬در تعداد کمی گره گره، در تعداد زیادی گره گره ورق٬در نمودار تصادفی٬درجات توزیع شده با Poisson٬در درجه های تصادفی٬در درجه های تصادفی٬در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های تصادفی، در درجه های توزیع شده با درجه، در درجه های توزیع شده با درجه، در درجه های پایی، در درجه های پایی، در درجه های پایی، در درجه های پایی، در درجه های پایی، در درجه های پایی، در درجه، در درجه های پاییایی، در درجه، در درجه های پاییایی، در درجه، در درجه، در درجه های پاییایی، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه، در درجه،

### BFS و DFS

دو الگوریتم عبور گراف پایه ای نیاز دارید

**Breadth-First Search (BFS)：**先探索所有邻居,再探索邻居的邻居──使用队列 (FIFO)──

```
BFS from node 0:
  Visit 0
  Queue: [1, 2]        (neighbors of 0)
  Visit 1
  Queue: [2, 3]        (add neighbors of 1)
  Visit 2
  Queue: [3]           (neighbors of 2 already visited)
  Visit 3
  Queue: []            (done)
```

BFS در نمودار های بدون وزن کوتاه ترین مسیرها را پیدا می کند. فاصله از نقطه شروع تا هر گره ای مانند سطح BFS که در آن گره برای اولین بار کشف شده است.

**Depth-First Search (DFS)：**در گذشته تا ممکن است عمیق شود. استفاده از ستک (LIFO) یا بازگشت.

```
DFS from node 0:
  Visit 0
  Stack: [1, 2]        (neighbors of 0)
  Visit 2               (pop from stack)
  Stack: [1, 3]         (add neighbors of 2)
  Visit 3               (pop from stack)
  Stack: [1]
  Visit 1               (pop from stack)
  Stack: []             (done)
```

DFS قابل استفاده:
- 查找 متصل شده اجزای ((从未访问的节点 运行 DFS)
- تشخیص چرخه ((درخت DFS 中的后边)
- طبقه بندی توپولوژیک ((反向 DFS ترتیب پایان)

| Algorithm | Data structure | Finds | Use case |
|-----------|---------------|-------|----------|
| BFS | Queue | Shortest paths | Social network distance, knowledge graph traversal |
| DFS | Stack | Components, cycles | Connectivity, topological sort |

### گراف لاپلاسی

$L = D - A$✿ نظریه نمودار های طیف در مهم ترین ماتریکس

برای مثلث:

```math
D = \begin{bmatrix} 2 & 0 & 0 \\ 0 & 2 & 0 \\ 0 & 0 & 2 \end{bmatrix} \qquad A = \begin{bmatrix} 0 & 1 & 1 \\ 1 & 0 & 1 \\ 1 & 1 & 0 \end{bmatrix} \qquad L = \begin{bmatrix} 2 & -1 & -1 \\ -1 & 2 & -1 \\ -1 & -1 & 2 \end{bmatrix}
```

لپلاسیان دارای ویژگی های بسیار مهم است:

1. **$L$ 是 positive semi-definite。**تمام ارزش های شخصی$\ge 0$

2. **zero eigenvalues 的数量等于 connected components 的数量。**یک نمودار متصل به اتفاق یک ارزش خاص صفر دارد. یک دارای سه عنصر قطع شده است.

3. **最小的 non-zero eigenvalue（Fiedler value）衡量 connectivity。**较大的Fiedler value 表示图 连接良好──较小的Fiedler value 表示图 有一个薄弱点,也就是瓶──

4. **Fiedler value 的 eigenvector（Fiedler vector）揭示最佳切分。**值为正的节点 进入一组,值为负的节点 进入另一组――这是光谱集群――

```mermaid
graph TD
    subgraph "Graph to Matrices"
        G["Graph G"] --> A["Adjacency Matrix A"]
        G --> D["Degree Matrix D"]
        A --> L["Laplacian L = D - A"]
        D --> L
    end
    subgraph "Spectral Analysis"
        L --> E["Eigenvalues of L"]
        L --> V["Eigenvectors of L"]
        E --> C["Connected components (zeros)"]
        E --> F["Connectivity (Fiedler value)"]
        V --> S["Spectral clustering"]
    end
```

### خواص طیف

ارزش های خود متیکس و Laplacian در حالت بدون انجام هیچ عبور می تواند خواص ساختاری را آشکار کند.

**Spectral clustering**روش کار این است:
1. 计算 لاپلاسی $L$
2. 找到 $L$$k$个最小 eigenvectors(跳过第一个; برای نمودار های متصل، آن است
3. این متری های خاص را به عنوان یک سیگنال جدید برای هر گره استفاده کنید
4. در اين سياره ها راه مي رود$k$-به معنی

چرا اين کار ميکنه؟$L$وکتورهای خاص 编码了图 上最平滑的函数。 ارتباط خوب گره ها 会得到相似的 eigenvector اقدار。 توسط گره گیره تقسیم گره ها 会得到不同的值。 eigenvectors 会自然地分离集群──

**Random walk connection。**توزیع ثابت و ثابت راه رفتن تصادفی با درجه گره 成比例──وقت مخلوط شدن (((رفتن 收得有多快) بستگی به شکاف طیف دارد。

### ارسال پیام

این کار اصلی شبکه های عصبی گرافیک است. هر گره ای از همسایه های خود پیام جمع آوری می کند، آنها را جمع می کند و سپس وضعیت خود را به روز می کند.

```math
h_v^{(k+1)} = \text{UPDATE}\left(h_v^{(k)}, \text{AGGREGATE}\left(\{h_u^{(k)} : u \in \text{neighbors}(v)\}\right)\right)
```

در ساده ترین شکل,AGGREGATE = متوسط,UPDATE = تغییر خطی + فعال سازی:

```math
h_v^{(k+1)} = \sigma\left(W \cdot \text{mean}\left(\{h_u^{(k)} : u \in \text{neighbors}(v)\}\right)\right)
```

این در واقع به شکل دیگری از ضرب ماتریکس ساخته شده است.$H$تمام ویژگی های گره ها$A$همدستگي ماتريک:

```math
H^{(k+1)} = \sigma\left(A_{\text{norm}} H^{(k)} W\right)
```

در میان آنها$A_{\text{norm}}$نماد مساوات عادی شده است.

یک دور ارسال پیام 让每个节点 看到它的邻居......两轮让它看到邻居的邻居――$K$轮让每个节点 获得从其 $K$- اطلاعات محله ها

```mermaid
graph LR
    subgraph "Round 0"
        A0["Node A: [1,0]"]
        B0["Node B: [0,1]"]
        C0["Node C: [1,1]"]
    end
    subgraph "Round 1 (aggregate neighbors)"
        A1["Node A: avg(B,C) = [0.5, 1.0]"]
        B1["Node B: avg(A,C) = [1.0, 0.5]"]
        C1["Node C: avg(A,B) = [0.5, 0.5]"]
    end
    A0 --> A1
    B0 --> A1
    C0 --> A1
    A0 --> B1
    C0 --> B1
    A0 --> C1
    B0 --> C1
```

### 概念与 ML 应用

| Concept | ML Application |
|---------|---------------|
| Adjacency matrix | GNN input representation |
| Graph Laplacian | Spectral clustering, community detection |
| BFS/DFS | Knowledge graph traversal, path finding |
| Degree distribution | Node importance, feature engineering |
| Message passing | GNN layers (GCN, GAT, GraphSAGE) |
| Eigenvalues of L | Community detection, graph partitioning |
| Spectral clustering | Unsupervised node grouping |
| PageRank | Node importance, web search |


```figure
graph-degree-distribution
```

## ساختش
### مرحله 1: از صفر به دست آوردن نمودار

```python
class Graph:
    def __init__(self, n_nodes, directed=False):
        self.n = n_nodes
        self.directed = directed
        self.adj = {i: {} for i in range(n_nodes)}

    def add_edge(self, u, v, weight=1.0):
        self.adj[u][v] = weight
        if not self.directed:
            self.adj[v][u] = weight

    def neighbors(self, node):
        return list(self.adj[node].keys())

    def degree(self, node):
        return len(self.adj[node])

    def weighted_degree(self, node):
        return sum(self.adj[node].values())

    def adjacency_matrix(self):
        import numpy as np
        A = np.zeros((self.n, self.n))
        for u in range(self.n):
            for v, w in self.adj[u].items():
                A[u][v] = w
        return A

    def degree_matrix(self):
        import numpy as np
        D = np.zeros((self.n, self.n))
        for i in range(self.n):
            D[i][i] = self.weighted_degree(i)
        return D

    def laplacian(self):
        return self.degree_matrix() - self.adjacency_matrix()
```

لیست همسایه ها`self.adj`) می توان به سرعت ذخیره سازی همسایه ها می شود.

### 步骤 2: BFS و DFS

```python
from collections import deque

def bfs(graph, start):
    visited = set()
    order = []
    distances = {}
    queue = deque([(start, 0)])
    visited.add(start)
    while queue:
        node, dist = queue.popleft()
        order.append(node)
        distances[node] = dist
        for neighbor in graph.neighbors(node):
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, dist + 1))
    return order, distances


def dfs(graph, start):
    visited = set()
    order = []
    stack = [start]
    while stack:
        node = stack.pop()
        if node in visited:
            continue
        visited.add(node)
        order.append(node)
        for neighbor in reversed(graph.neighbors(node)):
            if neighbor not in visited:
                stack.append(neighbor)
    return order
```

BFS استفاده از قطار دوگانه) تا تحقق یابد$O(1)$popleft。DFS استفاده از لیست 作为堆──两者都会恰好访问每个节点 一次,时间复杂度为 $O(V + E)$

### 步骤 3:مكونات متصل و ارزش های خاص لاپلاسی

```python
def connected_components(graph):
    visited = set()
    components = []
    for node in range(graph.n):
        if node not in visited:
            order, _ = bfs(graph, node)
            visited.update(order)
            components.append(order)
    return components


def laplacian_eigenvalues(graph):
    import numpy as np
    L = graph.laplacian()
    eigenvalues = np.linalg.eigvalsh(L)
    return eigenvalues
```

`eigvalsh`برای ماتریس های متقابل استفاده می شود، اما برای گراف های غیرمستقیم Laplacian همیشه متقابل است.

### مرحله 4: گروه بندی طیف

```python
def spectral_clustering(graph, k=2):
    import numpy as np
    L = graph.laplacian()
    eigenvalues, eigenvectors = np.linalg.eigh(L)
    features = eigenvectors[:, 1:k+1]

    labels = np.zeros(graph.n, dtype=int)
    for i in range(graph.n):
        if features[i, 0] >= 0:
            labels[i] = 0
        else:
            labels[i] = 1
    return labels
```

برای$k=2$,فیدلر ویکتور علامت ها را به دو دسته تقسیم می کند$k>2$، تو در مقابل$k$个自向量(排除 معمولی همه-گان خود向量) 上运行 $k$-به معنی...

### 步骤 5: ارسال پیام

```python
def message_passing(graph, features, weight_matrix):
    import numpy as np
    A = graph.adjacency_matrix()
    row_sums = A.sum(axis=1, keepdims=True)
    row_sums[row_sums == 0] = 1
    A_norm = A / row_sums
    aggregated = A_norm @ features
    output = aggregated @ weight_matrix
    return output
```

این یک چرخه از انتقال پیام GNN است. ویژگی های جدید هر گره، متوسط وزن ویژگی های همسایه آن است.

## استفاده کن
استفاده از شبکه x و numpy، همان عملیات یک خط هستند:

```python
import networkx as nx
import numpy as np

G = nx.karate_club_graph()

A = nx.adjacency_matrix(G).toarray()
L = nx.laplacian_matrix(G).toarray()

eigenvalues = np.linalg.eigvalsh(L.astype(float))
print(f"Smallest eigenvalues: {eigenvalues[:5]}")
print(f"Connected components: {nx.number_connected_components(G)}")

communities = nx.community.greedy_modularity_communities(G)
print(f"Communities found: {len(communities)}")

pr = nx.pagerank(G)
top_nodes = sorted(pr.items(), key=lambda x: x[1], reverse=True)[:5]
print(f"Top 5 PageRank nodes: {top_nodes}")
```

شبکهx می تواند از پس زمینه های C بهینه سازی شده استفاده کند  پردازش نمودار های هر اندازه ای ٬ در تولید از آن استفاده کنید٬ با استفاده از نسخه ای از صفر برای درک آنچه انجام می دهد٬

### تجزیه و تحلیل طیف نومی

```python
import numpy as np

A = np.array([
    [0, 1, 1, 0, 0],
    [1, 0, 1, 0, 0],
    [1, 1, 0, 1, 0],
    [0, 0, 1, 0, 1],
    [0, 0, 0, 1, 0]
])

D = np.diag(A.sum(axis=1))
L = D - A

eigenvalues, eigenvectors = np.linalg.eigh(L)
print(f"Eigenvalues: {np.round(eigenvalues, 4)}")
print(f"Fiedler value: {eigenvalues[1]:.4f}")
print(f"Fiedler vector: {np.round(eigenvectors[:, 1], 4)}")

fiedler = eigenvectors[:, 1]
group_a = np.where(fiedler >= 0)[0]
group_b = np.where(fiedler < 0)[0]
print(f"Cluster A: {group_a}")
print(f"Cluster B: {group_b}")
```

فیدلر ویکتور 承担了主要工作──正值条目位于一个集群,负值条目位于另一个集群──不需要再进化优化,只需要一次自构──

## تحویلش بده
本课产 出:
- `outputs/skill-graph-analysis.md`: برای تجزیه و تحلیل داده های ساختار یافته نمودار

## ارتباطات

| Concept | Where it shows up |
|---------|------------------|
| Adjacency matrix | GCN, GAT, GraphSAGE input |
| Laplacian | Spectral clustering, ChebNet filters |
| BFS | Knowledge graph traversal, shortest path queries |
| Message passing | Every GNN layer, neural message passing |
| Spectral gap | Graph connectivity, mixing time of random walks |
| Degree distribution | Power-law networks, node feature engineering |
| Connected components | Preprocessing, handling disconnected graphs |
| PageRank | Node importance ranking, attention initialization |

GNN 值得特别说明──GCN(Kipf & Welling, 2017) در عملیات پیچیدگی گراف استفاده اضافه شده است از خود حلقه های ماتیریکس همسایه،$\hat{A} = A + I$:

```math
H^{(l+1)} = \sigma\left(\hat{D}^{-1/2} \hat{A} \hat{D}^{-1/2} H^{(l)} W^{(l)}\right)
```

در میان آنها$\hat{A} = A + I$(به هم نزديک بودن و خودپوشيدن)$\hat{D}$آره$\hat{A}$در طول جمع بندی، هر گره دارای ویژگی های خود است. این درست است با ارسال پیام های نرمال سازی همتایی.$\hat{D}^{-1/2} \hat{A} \hat{D}^{-1/2}$. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .$L_{\text{sym}} = I - D^{-1/2} A D^{-1/2}$相关──理解 拉普拉西亚语,就意味着理解 GCN为什么有效──

## تمرین
1. **从零实现 PageRank。**از نمره های یکسره 开始──每一步:score(v) = (1-d) /n + d * مجموع(score(u) /out_degree(u)), از جمله u 是所有指向 v 的节点──使用 d=0.85──运行直到收(改变 < 1e-6)──在一个小型网页图上测试──

2. **使用 spectral clustering 查找 communities。**创建 نمودار شامل دو دسته بندی آشکار جدا شده را به عنوان مثال، دو کلیک 通过一条边 连接)  راه اندازی دسته بندی طیف،并验证它能找到正确分──当你添加更多跨集群边 时会发生什么?

3. **为 weighted graphs 中的 shortest paths 实现 Dijkstra's algorithm。**در همان نمودار با وزن های یکسانی، نتایج با BFS مقایسه خواهد شد.

4. **构建一个 2-layer message passing network。**استفاده از ماتریس های وزن مختلف 应用两次消息传递――展示经过2轮后,每个节点都拥有来自其2hop社区的信息――

5. **分析一个真实世界 graph。**استفاده از نمودار کلب کاراته ((34 گره، 78 لبه)  محاسبه توزیع درجه、 ارزش های خونی لاپلاسی و خوشه بندی طیف。 خواهد خوشه بندی طیف  نتایج با تقسیم حقیقت زمین شناخته شده مقایسه。

### 提示

**练习 1。**استفاده از فرمول در تمرین داده شده. √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ √ `pagerank(graph)`مقایسه

**练习 2。**استفاده کنید`add_edge`دو تا کلک بساز، با یک لبه آنها را به هم وصل کن، سپس آنها را به هم وصل کن`spectral_clustering(graph, k=2)` چک هر کلیک آیا هر کدام از آنها یک برچسب دریافت می کنند.`laplacian()`۲-مجموعه های متصل شده با یکدیگر نزدیک تر می شوند، ارزش آن افزایش می یابد.

**练习 3。**استفاده کنید`heapq`维护优先排列,总是扩展已知距离最小节点――将每条边的重量都设为1,检查Dijkstra 得到的每距离是否等于`bfs(graph, start)`در این بخش، BFS 层数

**练习 4。**میترس هویت را استفاده کنید`features`، هر ردیف رو به عنوان یک نقطه نشان بده و بعدش دو بار استفاده کن`message_passing`✿ لحظه ای،节点$v$نوشته های غیر صفر در حال اجرا هستند که نشان می دهد چه اطلاعاتی از نقاط رسیده است$v$将这个集合与宽度第一搜索中距离不超过2的节点集合比较

**练习 5。** `networkx.karate_club_graph()` ارائه لیست لبه و همچنین ویژگی های نقطه `club`در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در واقع، در، در واقع، در، در، در واقع، در، در، است.`Graph`در میان،并 چک کنید آیا آن را 34 节点 و 78 条边 دارد.`spectral_clustering`برچسب ها و`club`                                                                                                                                                                                                                                                              

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Graph | “Nodes and edges” | 一种数学结构 $G=(V,E)$，用于编码 pairwise relationships |
| Adjacency matrix | “The connection table” | 一个 $n \times n$ matrix，其中如果 nodes $i$ 和 $j$ 相连，则 $A[i][j] = 1$ |
| Degree | “一个 node 有多 connected” | 接触某个 node 的 edges 数量 |
| Laplacian | “D minus A” | $L = D - A$，其 eigenvalues 会揭示 graph structure 的 matrix |
| Fiedler value | “The algebraic connectivity” | $L$ 的最小 non-zero eigenvalue，用于衡量 graph 连接得有多好 |
| BFS | “Level-by-level search” | 在深入之前先访问所有 neighbors 的 traversal，可找到 shortest paths |
| DFS | “Go deep first” | 在回溯之前沿一条 path 走到末端的 traversal |
| Message passing | “Nodes talk to neighbors” | 每个 node 从其 neighbors 聚合信息，这是 GNNs 的核心 |
| Spectral clustering | “Cluster by eigenvectors” | 使用 graph 的 Laplacian 的 eigenvectors 来划分 graph |
| Connected component | “A separate piece” | 一个 maximal subgraph，其中每个 node 都能到达其他每个 node |

## 延伸阅读
- **Kipf & Welling (2017)**: طبقه بندی نیمه نظارت شده با شبکه های کنولوشن گرافیک―开启现代 GNNs 的论文── نشان داد که چگونه کنولوشن گرافیک طیف را برای انتقال پیام ساده کند―
- **Spielman (2012)**: نظریه نمودار های طیف یادداشت های سخنرانی― درباره لاپلاسیان٬ شکاف های طیف و تقسیم نمودار
- **Hamilton (2020)**:گراف نمایندگی یادگیری。一本 از پایه تا کاربرد پوشش GNNs
- **Bronstein et al. (2021)**: آموزش عمیق هندسی: شبکه ها، گروه ها، نمودارها، زمین شناسی و اندازه گیری ها
- **Veličković et al. (2018)**: شبکه های توجه نمودارها。 با مکانیسم های توجه  گسترش انتقال پیامها。
