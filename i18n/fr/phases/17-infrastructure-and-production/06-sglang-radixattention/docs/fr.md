# Préfixe-Cache Servant  RadixAttention avec KV 复用

> Le mode de réglage change également avec le changement: différent de la stratégie de vLLM 默认的FCFS(first-come, first-served) stratégie, prédicateur de cache-conscient 会优先处理的请求具有更长的共享预音本质上是深度第一的基径,让热分支保持留在HBM中.`fcfs`, pour activer la plus longue précédente régulation de correspondance doit être clairement spécifiée `--schedule-policy lpm`(selon SGLang v1.0.0 验证,2026年12月) ⋅ Son article sur les différentes bases de données mises en œuvre par rapport à 2023 ⋅ s s'est avéré avoir atteint un taux de débit de 6,4 fois plus élevé, le taux de cageage de 50% à 99% ⋅ selon le document officiel de SGLang, son fonctionnement sur plus de 400 000 blocs de GPU ⋅ s'est trouvé dans le piège, lorsque la commande préfixe ne correspond pas, le bénéfice de la commande est le plus élevé des ingénieurs ⋅ s⋅ s⋅ s⋅ s⋅ s⋅ s⋅ s⋅ s

**Type:** Learn
**Languages:** Python (stdlib, toy radix-tree cache + cache-aware scheduler), TypeScript
**前置要求：**La phase 17 · 04 (service interne vLLM), la phase 14 (RAG agentique)
**Time:** ~75 minutes

## Objectif de l'apprentissage
- 画出 RadixAttention: préfixes 如何存储在radix tree, ainsi que les blocs KV 如何在根根于同一分支的序列 之间共享──
- Expliquer la planification de cache-conscient, ainsi que pourquoi le FCFS ne convient pas au trafic lourd de préfixes.
- 给定 préfixe-cache taux de succès 和 distribution de longueur rapide, calculer une certaine charge de travail de la vitesse prévue.
- Pour dire que 6.4x ce chiffre est réel apparaît, et non pas la discipline de la commande rapide de l'erreur de bénéfice.

##  problématique
 sans préfixe cache  serveur de moteur va prendre chaque demande de prompt comme une totalité non transparente  Même 5000 RAG requêtes sont toutes avec le même 2,000-Token système de prompt avec un préambule de récupération  ouverture, il va également pour ce préfixe de 2,000-Token préfixe de remplir 5000 fois, laisser le GPU une fois encore faire le même travail ⋅ c'est à dire 2023 SGLang 论文发表时开源推理引擎的现状──vLLM v0.4.0 ⋅2024 3月) depuis la prise en charge de préfixe automatique de cache, la version précédente de vLLM pour le modèle pris en charge a déjà ouvert cette fonctionnalité ⋅

观察结论是:agentic 和 RAG workloads 中的提示 几乎总是共享长的预写.──System prompt、工具 schemes、少数截图示例、检索头条、对话历史,全都会在请求之间重复──如果你把这个预写的KV缓存存一次并复用它,就不需要再预写──

RadixAttention est en train de le faire. Les jetons sont indexés dans l'arbre radix; chaque nœud possède une séquence de jetons sur le chemin de la racine à ce nœud pour les blocs KV correspondants. Une nouvelle demande se répand à travers cet arbre: tout nœud correspondant à un jeton sera utilisé à nouveau pour les blocs KV du nœud. Le coût de préemption se transforme en un nouveau suffixe correspondant au juste rapport, plutôt qu'en un prompt complet correspondant au juste rapport.

Le défi consiste à planifier. Si deux demandes partagent le préfixe de 2,000 Tokens, tandis que la troisième demande partage seulement les mêmes 200 Tokens, vous voudrez mettre deux demandes de partage en commun ensemble, faire en sorte que le préfixe reste dans le HBM.

## 概念
### 作为 KV index de radix arbre

radix tree(compact trie) stockage Sequences de jetons。 chaque nœud  possède une gamme de jetons, ainsi que des blocs KV calculés pour cette gamme。Les enfants 会把 séquence 扩展一个或多个 Token。

```text
root
 |- "You are a helpful assistant..."  (2,000 tokens, 124 KV blocks)
      |- "Context: <doc A>..."        (500 tokens, 31 blocks)
           |- "Question: Alice..."    (80 tokens, 5 blocks)
           |- "Question: Bob..."      (95 tokens, 6 blocks)
      |- "Context: <doc B>..."        (520 tokens, 33 blocks)
```

Une nouvelle demande est accompagnée d'un prompt système + "Context: <doc A>" + "Question: Carol" 进来──调度器遍历:system prefix 匹配(复用124 blocs),doc-A branche 匹配(复用31 blocs), puis uniquement pour "Question: Carol"

### Calendrier en cache

Si le cache ne cesse pas de se dérouler, la répétition basée sur le radix-tree n'a aucun sens.

1. **Depth-first dispatch**◊ Choisir la requête suivante dans la file d'attente, prioriser la sélection avec le jeu de fonctionnement actuel  rooting à la même branche de la requête── ce qui permettra à la branche chaude  de rester coincée──
2. **Branch level 的 LRU，而不是 block level 的 LRU**◊驱逐整条分类 (~) 从最短的叶片开始), et non des blocs séparés, de sorte que la forme du cache 才与基因形 匹配──

FCFS a violé ces deux points. Il a partagé la demande de 2000 Tokens.

### Vous devriez vous rappeler le nombre de référence

Outre la dernière, les données suivantes sont tirées du thèse SGLang  arXiv:2312.07104), qui ont été analysées par rapport aux résultats comparatifs du système de base de 2023:

- Dans le cadre de l'étude, les tâches de l'agent (contrôle, logique, approche, base de données, JSON, code de déchiffrement, RAG, ligne de conduite et dialogue en plusieurs tours) sont réalisées à un maximum de 6,4 fois.
- Le taux de succès de cache sur ces missions de base est de 50% à 99%.
- Dans le chatbot arena pour une période d'un mois en ligne: LaVA-NeXT-34B taux de vie atteint 52,4%, Vicuna-33B atteint 74,1%, ce qui fait que le premier jeton de Vicuna-33B a été retardé en moyenne à 1,7 fois.
- Par rapport à la version précédente de VLLM, il n'y a pas de base de données à retenir.
- Selon SGLang 文档(2026年 12月查阅), il y a déjà plus de 400 000 blocs de GPU 运行 SGLang。

### commander 陷

Pour obtenir ce niveau de bénéfices, il est nécessaire de maintenir une commande de modèle de prompt cohérente.`[system, tools, context, history, question]`, entre autres requêtes`[system, context, tools, history, question]`,arbre ne peut pas trouver de préfixe partagé. Pour l'homme, il ressemble à un préfixe partagé. Pour l'arbre radix, il y a deux séquences différentes.

工程师的杆: Votre modèle de prompt est la clé de cache.

L'expérience de dissipation dans le document explique les raisons: un taux de succès plus élevé dans le cache entraînerait une plus grande taille de lot valide, une plus grande débitation et un retard plus faible.

Un exemple public: ProjectDiscovery 发文称, uniquement en modifiant le transfert de contenu dynamique vers un cache pré-calé, dès lors que le taux de succès de cache de sa déploiement est passé de 7% à 74%[6].

### Radix Attention Win où,输 où

Les gagnants:
- RAG ((le même préambule de récupération, la question de la modification)
- Les agents (les mêmes schémas d'outils, la requête de modification)
- Le système de chat est rapide.
- 具有重复 préambules   Voix / vision des charges de travail

Perte de préfixe commun (pas de préfixe réutilisable):
- Utilisez des commandes uniques de génération à coup unique de code complet, pas de système de commandes de chat ouvert)
- Chaque requête met en avant des instructions dynamiques de contenu unique.

### Pourquoi c'est un scheduler  problème, pas juste un noyau  problème

Vous pouvez faire refaire KV en un truc du noyau. Le SGLang de l'inconvénient est que lorsque le régulateur permet de garder la branche chaude résidente, la refaire aura des avantages.

### Interaction avec le VLLM

Ces deux systèmes ne sont pas une concurrence stricte, mais ils sont tous deux compatibles avec la prévention et la mise en œuvre de la mise en cache.`--enable-prefix-caching` introduit le caching automatique préfixe; dans la version actuelle, il est mis en place en version automatique en version automatique.`--no-enable-prefix-caching`Le système de réglage de l'arbre de radix est un système de réglage de la ligne de radix.`--schedule-policy`C' est le même.`fcfs`(selon la version 1.0.0 验证,2026 年 12 月), alors que `--schedule-policy lpm`Pour les charges de travail principalement dirigées par le préfixe, il est recommandé de prioriser l'utilisation `--schedule-policy lpm`测试 SGLang; Pour les services généraux de préfixe sans modèle fort, vLLM est généralement une option standard.


```figure
roofline
```

## Utilisez-le
`code/main.py` mettre en œuvre un cache KV de jouet radix-tree, ainsi qu'un planificateur avec deux stratégies:FCFS et cache-conscient.  Il permettra de faire la même charge de travail séparément à travers les deux opérations, de rapporter le taux de succès du préfixe-cache et le delta de débit.

Le [Inside an LLM Serving GPU](https://aiengineeringfromscratch.com/inside-an-llm-serving-gpu?workload=shared&shared=4096)Les machines ont montré le cache radix dans une vraie L4 运行上的表现――四组每个组有一个4,096代币系统提示――一组的第一请求将计算它的提示――只要该提示仍然存在缓存中,这个组后续的请求就只需要计算128-代币的问题――关闭radix缓存,可以看到首代币 时间的中位数从479 ms 变成14706 ms――

## Je le livre.
本课会生成 `outputs/skill-radix-scheduler-advisor.md` donner une description de la charge de travail (formate-template, retrieval pattern, tenants concurrents, nombre de locataires), elle génère une prescription de commande rapide, ainsi que le choix de la décision de la mise en service de SGLang.

## 练习
1. 运行  référencement`code/main.py`◊ Dans la même charge de travail 上比较FCFS 和 cache-aware──delta De qui vient, est-ce que l'épargne de pré-remplissage, décode de l'épargne, ou de retard de file d'attente?
2. Modifier la charge de travail, faire des commentaires`[system, tools, context]`- Pourquoi ? - Je ne sais pas.
3. 计算在 Llama 3.1 8B 上,作为一条 radix branch 保持一个2000-Token系统提示居民的HBM成本──与没有预写的重复使用的16序列批次成本做比较──
4. 阅读 SGLang RadixAttention paper。用三句话解释为什么在前兆重负载下,LRU en forme d'arbre éviction 优于LRU en forme de bloc。
5. 某客户报告缓存击率 只有8%──说出三个可能原因,以及你会为每一个原因运行的诊断──

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| RadixAttention | "SGLang 那个东西" | KV cache 以 radix tree 索引，使 shared prefixes 能复用 blocks |
| Radix tree | "compact trie" | 每个 node 拥有一个 Token range 及其 KV blocks 的 tree |
| Cache-aware scheduler | "hot-branch-first" | 优先处理共享 resident branch 的请求的调度器 |
| Prefix-cache hit rate | "你的 prompt 有多少是免费的" | 从复用 KV blocks 服务的 prompt Tokens 比例 |
| FCFS | "first-come first-served" | 会破坏 prefix locality 的默认 scheduling |
| Branch-level LRU | "驱逐 leaf" | 与 radix shape 匹配的 eviction policy |
| Prompt template ordering | "cache key" | prompt 的 component order 决定 tree 能共享什么 |
| System prompt pinning | "resident prefix" | 保持 immutable system portion pinned，以避免 eviction thrash |

## 延伸阅读
- [SGLang GitHub](https://github.com/sgl-project/sglang) source 和 docs。
- [SGLang documentation](https://sgl-project.github.io/) RadixAttention 和 planification 细节──
- [SGLang paper — 高效编程 Large Language Models (arXiv:2312.07104)](https://arxiv.org/abs/2312.07104) 设计参考──
- [LMSYS blog — SGLang with RadixAttention](https://www.lmsys.org/blog/2024-01-17-sglang/) référence numérique et raison de planification
- [vLLM — Automatic Prefix Caching](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/) vLLM 基于哈希的前缓存实现((每个KV bloc 生成一个与其前链式关联的哈希), est utilisé pour comparer。
