# Prefixo-Cache Servindo  RadixAttention 与 KV 复用

> Para usar o cache KV como armazenamento em árvore de radix, um recurso de repetição, o modo de regularização também irá mudar com a mudança: diferente do FCFS vLLM 默认的FCFS(first-come, first-served) estratégia, cronista consciente de cache 会优先处理有更长共享预先的请求本质上是深度第一 radix traversal,让热分支保持留在HBM中.`fcfs`, para activar a maior anterior  regulação de correspondência precisa ser claramente especificada `--schedule-policy lpm`(segundo SGLang v1.0.0 验证,2026年12月) ⋅ seu artigo em várias missões de base base em relação a 2023 ⋅ base line sistemas alcançaram um aumento máximo de 6,4x de throughput, taxa de cachação de entre 50% a 99% ⋅ de acordo com SGLang 官方文档, sua operação em mais de 400.000 blocos de GPU ⋅ emperada em, quando prefixo de encomenda não coincide, o lucro em em encomendas é o de engenheiros ⋅杆──

**Type:** Learn
**Languages:** Python (stdlib, toy radix-tree cache + cache-aware scheduler), TypeScript
**前置要求：**Fase 17 · 04 (vLLM Serving Internals), Fase 14 (Agentic RAG)
**Time:** ~75 minutes

## Objectivo de aprendizagem
- draw out RadixAttenção:prefixos  como armazenar em árvore de radix, bem como blocos KV  como em sequências de raízes no mesmo ramo  comparticipação
- Explicar a agendamento de cache-consciente, bem como por que o FCFS não se adapta ao tráfego pesado de prefixos.
- 给定 prefix-cache hit rate 和 prompt length distribution, calculação de uma determinada carga de trabalho de velocidade prevista
- Dizer que 6.4x esse número é real, e não uma disciplina de ordens rápidas.

## 问题
 sem prefixo cache  motor de serviço vai colocar cada pedido de prompt quando não é transparente inteiro. Até mesmo 5.000 RAG solicitações são feitas com o mesmo 2.000-Token sistema de prompt, com um preâmbulo de recuperação  abre, ele também vai preencher este prefixo de 2.000-Token 5.000 vezes, deixando GPU uma e outra vez fazer o mesmo trabalho.

 observar conclusão é:agentic 和 RAG workloads 几乎总是共享长的预写.

RadixAttention está fazendo isso. Os tokens são indexados na árvore radix; cada nó possui uma sequência de tokens no caminho da raiz para o nó.

O desafio está na programação. Se dois pedidos compartilham o prefixo de 2000 tokens, e o terceiro pedido apenas compartilham o mesmo prefixo de 200 tokens, você vai querer colocar dois pedidos de partilha de tempo juntos para o serviço, deixando o prefixo de tempo longo para o HBM.

## 概念
### Como índice de KV de árvore de radix

árvore de radix(trie compacto) armazenamento Sequências de Tokens。 cada nó ▌tem um intervalo de Tokens, bem como blocos KV calculados para esse intervalo。

```text
root
 |- "You are a helpful assistant..."  (2,000 tokens, 124 KV blocks)
      |- "Context: <doc A>..."        (500 tokens, 31 blocks)
           |- "Question: Alice..."    (80 tokens, 5 blocks)
           |- "Question: Bob..."      (95 tokens, 6 blocks)
      |- "Context: <doc B>..."        (520 tokens, 33 blocks)
```

Uma nova solicitação com um sistema de pedido + "Contexto: <doc A>" + "Question: Carol" 进来──调度器遍历:system prefix 匹配(复用124 blocos),doc-A ramo 匹配(复用31 blocos), então apenas para "Question: Carol" 分配新块(4 blocos)──Pre-emplen custo: 4 blocos de novos tokens──没有这棵树:160 blocos──pre-emplen 省约 ~40x──

### Programação de cache

Se o cache não cessa de funcionar, o uso repetido de árvores radix não faz sentido.

1. **Depth-first dispatch**◊ Selecionar a seguinte solicitação na fila, priorizar a seleção com o conjunto de execução atual  Rooted to the same branch of the request― Isso fará com que o ramo quente  mantenha-se fichado―
2. **Branch level 的 LRU，而不是 block level 的 LRU** Destruir todas as ramas (de folhas mais curtas usadas 开始), em vez de blocos individuais, assim a forma do cache 才与基根形 匹配──

FCFS  violaram estes dois pontos ⋅ Compartilhar 2.000 Token requisites ⋅ Em seguida, distribuir 50 Token requisites ⋅ Depois, 2.000-Token ramo foi expulso, para acomodar 50 Token naquela solicitação ⋅

### Você deve lembrar-se de referência números

Além da última, os dados seguintes são de SGLang 论文 ((arXiv:2312.07104), que foram testados em relação aos resultados comparativos do sistema de linha de base de 2023:

- Em um trabalho que cobre as tarefas de agente (control, logical, logical, few-shot, JSON, code, RAG, waterline, and many rounds of dialogue) a máxima realização é de 6,4x.
- A taxa de hits de cache nessas tarefas base é de 50% a 99%. A agendamento de cache-consciente pode atingir em média 96% da taxa de melhores resultados teóricos.
- Em Chatbot Arena por um mês em linha de serviço: LLaVA-NeXT-34B A taxa de vida de vida de Vicuna-33B chegou a 52,4%, Vicuna-33B a 74,1%, fazendo com que o primeiro Token de Vicuna-33B 延迟平均下降 1.7x.
- Em comparação com a versão atual do VLLM, não há um número de base de dados de uma mão digno de ser lembrado.
- Segundo o SGLang 文档(2026年 12月查阅), já existem mais de 400.000 blocos de GPUs 运行 SGLang。

### Ordenar 陷

Para obter os benefícios desta quantidade, a condição é manter um pedido de modelo de pedido de pedido de pedido.`[system, tools, context, history, question]`, entre outros pedidos ,`[system, context, tools, history, question]`, árvore não consegue encontrar prefixo compartilhado. Para humanos parece-se com algo compartilhado. Para árvore radix, são duas sequências diferentes.

工程师的杆: Seu modelo de prompt é o cache key. Fixação de ordem. Coloque todos os imutáveis conteúdos.

O experimento de dissi­mimento no artigo explica as razões: uma taxa de hits de cache mais elevada traz maior tamanho de lote válido, maior pronóstico e menor atraso.

Um exemplo público: ProjectDiscovery 发文称, apenas através da mudança de transferência de conteúdo em movimento para armazenamento, assim que a taxa de hit de cache de sua implantação aumentou de 7% para 74%.

### RadixAttention Win Where,输 Where

Ganhos:
- RAG ((a mesma preâmbulo de recuperação, alteração da questão)
- Agentes (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s) (s)
- 带长系统提示 的聊天──
- 具有重复 preámbulos de voz / visão cargas de trabalho。

Perde ((no cópico de uso comum):
- Use unique prompts of single-shot generation ((completamento de código、 não há sistema de prompts de chat aberto)。
- Cada pedido dá um conteúdo único 交错插入 prefixo de pedidos dinâmicos。

### Por que é um cronograma  problema, não apenas kernel  problema

Você pode fazer reutilização de KV  implementar em um truque de kernel. SGLang 洞见是, apenas quando o ajustador deixar o ramo quente 保持 resident 时,reuse 才会有收益.

### Interações com o VLLM

Estes dois sistemas não são uma concorrência rigorosa, e ambos apoiam o pre缓存.`--enable-prefix-caching`Introduziu o Caching Automático de Prefixos; em versões anteriores, apenas se o modelo for suportado em modo emérito em v0.34.0 验证,2026 年 11 月;`--no-enable-prefix-caching`Pode ser fechado) ―― Diferente entre os dois: vLLM irá colocar cada bloco KV com todo o conteúdo de sua frente em cadeia hash, repete o prompt 开头最长的一段完整块; seu调度器默认为先来先服务 (FCFS) ・SGLang 则使用基杆树索引缓存;它默认的`--schedule-policy`É o mesmo.`fcfs`(conforme v1.0.0 验证,2026 年 12 月), enquanto `--schedule-policy lpm`O uso de pré-fixos reutiliza-los, por exemplo, para a utilização de pré-fixos.`--schedule-policy lpm`测试 SGLang; para não haver padrões de prefixos fortes, o VLLM é normalmente uma escolha comum.


```figure
roofline
```

## Use-o
`code/main.py` implementar um cache KV de brinquedo radix-tree, bem como um cronista com duas estratégias:FCFS e cache-aware── permite que a mesma carga de trabalho seja separada através de ambos os operadores, relatar a taxa de acidente do prefixo-cache e o delta de rendimento──, para depois executar uma ordem de carga de trabalho, demonstrando como o pre duplo uso de receita se desmorona──

O [Inside an LLM Serving GPU](https://aiengineeringfromscratch.com/inside-an-llm-serving-gpu?workload=shared&shared=4096)A máquina mostrou o cache do radix em uma única verdadeira operação L4 ⋅ apresentação. Quatro grupos cada um tem um prompt de sistema de 4,096 tokens. O primeiro pedido de um grupo calcula o seu prompt.

## Entrega-o
本课会生成 `outputs/skill-radix-scheduler-advisor.md` fornecer uma descrição da carga de trabalho (formato de modelo de solicitação, padrão de recuperação, número de inquilinos concorrentes), que gerará uma receita de solicitação de solicitação, bem como uma decisão sobre se é necessário adotar o SGLang.

## 练习
1. 运行 `code/main.py`◊ Na mesma carga de trabalho 上比较FCFS 和缓存意识──delta De onde vem, é prefill poupança ‧decode poupança, ou atraso na fila?
2. Modificar carga de trabalho, fazer pedidos 随机排列 `[system, tools, context]`O que é que vai acontecer?
3. 计算在 Llama 3.1 8B 上, como uma branca de radix 保持一个2000-Token system prompt resident 的 HBM cost──与没有预写的重复使用的16序列批费做比较──
4. 阅读 SGLang RadixAttention paper──用三句话解释为什么在前重负载下,树形 LRU expulso 优于块形 LRU──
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
- [SGLang GitHub](https://github.com/sgl-project/sglang) fonte 和 docs。
- [SGLang documentation](https://sgl-project.github.io/) RadixAttention 和 agendamento 细节──
- [SGLang paper — 高效编程 Large Language Models (arXiv:2312.07104)](https://arxiv.org/abs/2312.07104) design referência。
- [LMSYS blog — SGLang with RadixAttention](https://www.lmsys.org/blog/2024-01-17-sglang/) referência numeral e racionalização do agendador。
- [vLLM — Automatic Prefix Caching](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/) vLLM 基于哈希的前缓存实现(cada bloco KV 生成一个与其前链式关联的哈希), para comparar。
