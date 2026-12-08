# Prefijo-Cache Servir  RadixAttention 与 KV 复用

> Para que el caché KV se vea como un almacenaje en el árbol de radix, un recurso de igual calidad, el modo de regulación también cambiará con ello: diferente al de vLLM 默认的FCFS(first-come, first-served) estrategia, cronista consciente de caché 会优先处理的请求具有更长共享预先本质上是深度第一射线穿越,让热分支保持留在HBM中.`fcfs`, para activar la mayor cantidad de correlaciones se necesita una especificación clara`--schedule-policy lpm`(según SGLang v1.0.0 验证,2026年12月) ⋅ su artículo en las diferentes tareas de base de datos en comparación con el año 2023 el sistema de base de datos logró una elevación de 6,4x de la producción, tasa de caché de entre el 50% y el 99% ⋅ según SGLang 官方文档, su funcionamiento en más de 400,000 bloques de GPU ⋅ en el punto de que, cuando el prefijo de orden no coincide, el beneficio de la orden es el eje de los ingenieros ⋅

**Type:** Learn
**Languages:** Python (stdlib, toy radix-tree cache + cache-aware scheduler), TypeScript
**前置要求：**Fase 17 · 04 (VLLM Serving Internals), Fase 14 (Agentic RAG)
**Time:** ~75 minutes

## El objetivo del aprendizaje
- draw out RadixAttención:prefijos cómo almacenarse en el árbol radix, así como bloques KV cómo en las secuencias de raíz en la misma rama  compartición
- Explicar la planificación consciente de caché, y por qué FCFS no se adapta al tráfico pesado de prefijos.
- 给定 prefix-cache hit rate 和 prompt length distribution, calcular un determinado trabajo de carga de velocidad prevista―
- Para decir que 6.4x este número es real, no es una disciplina de orden de errores.

##  problemas
 sin prefijo de caché  motor de servicio va a tomar cada solicitud de la solicitud de la misma manera que no es transparente en su totalidad. Incluso 5,000 RAG peticiones se utilizan con el mismo 2,000-Token sistema de la misma manera que un prefijo de recuperación de 2000-Token  preambla de inicio, también se aplicará a este prefijo de 2000-Token preemplazo de 5.000 veces, dejar que la GPU una y otra vez hacer el mismo trabajo.

观察结论是:agentic 和 RAG workloads 中的提示 几乎总是共享长久的预写.

RadixAttention está haciendo esto. Los tokens son indexados en el árbol radix; cada nodo  posee una secuencia de tokens desde la raíz hasta el nodo  en el camino hacia los bloques KV correspondientes.

El reto está en la programación. Si dos solicitudes comparten prefijo de 2,000 tokens, y la tercera solicitudes sólo comparten el mismo prefijo de 200 tokens, usted querrá poner dos solicitudes de larga compartición juntos en el servicio, hacer que el prefijo de larga compartición permanezca en el HBM.

## 概念
### 作为 KV índice de árbol de radix

árbol radix(trie compacto) almacenamiento Secuencias de Token。 cada nodo 拥有一个 Token range,以及为该范围 计算出的 KV blocks。Children 会把 secuencia 扩展一个或多个 Token。

```text
root
 |- "You are a helpful assistant..."  (2,000 tokens, 124 KV blocks)
      |- "Context: <doc A>..."        (500 tokens, 31 blocks)
           |- "Question: Alice..."    (80 tokens, 5 blocks)
           |- "Question: Bob..."      (95 tokens, 6 blocks)
      |- "Context: <doc B>..."        (520 tokens, 33 blocks)
```

Una nueva solicitud con un sistema de solicitud + "Contexto: <doc A>" + "Preguntas: Carol" 进来──调度器遍历:system prefix 匹配(复用124 blocks),doc-A rama 匹配(复用31 blocks), entonces sólo para "Preguntas: Carol" 分配新块(4 blocks)──Prefilar costo: 4 bloques de nuevos Token──没有这个树: 160 blocks──prefill 省约 ~40x──

### Programación de almacenamiento en caché

Si el cache no se desvanece, el uso repetido de los árboles radix no tiene sentido.

1. **Depth-first dispatch**◊ Seleccionar una petición en la cola, priorizando la selección con el conjunto de ejecuciones en curso  Rooted to the same branch                                                                                                                                                                                                                                              
2. **Branch level 的 LRU，而不是 block level 的 LRU** Destruir todas las ramas de las hojas más cortas utilizadas 开始), en lugar de bloques individuales, así que la forma de caché 才与基根形 匹配──

FCFS  violaron estos dos puntos  Compartir la solicitud de 2,000 Tokens  Compartir 50 Tokens  Después de la solicitud de 50 Tokens, luego la rama de 2,000 Tokens fue expulsada, para poder admitir la solicitud de 50 Tokens 

### Debes recordar el índice de referencia

Además de la última, los siguientes datos provienen de SGLang 论文(arXiv:2312.07104), que se han evaluado en relación con los resultados comparativos del sistema de base de 2023:

- En el trabajo que cubre las tareas de los agentes control 逻辑推理 基准  JSON 解码 RAG 流水线与多轮对话) se logró un máximo de 6.4x 吞吐提升──
- La tasa de éxito de caché en estas tareas de base es del 50% al 99%.
- En Chatbot Arena durante un mes en línea de servicio: LaVA-NeXT-34B el índice de vida alcanzó el 52.4%, Vicuna-33B alcanzó el 74.1%, lo que hace que la primera ficha de Vicuna-33B se retrase de 1,7 veces en promedio.
- En comparación con la versión actual de VLLM, no hay un solo número de base de datos que vale la pena recordar.
- Según SGLang 文档(2026年 12月查阅), ya hay más de 400,000 bloques de GPU 运行 SGLang。

### ordenando 陷

Para obtener los beneficios de esta escala, el requisito es mantener un orden de plantilla de pedido coherente. Si su cliente en ciertas peticiones crea las instrucciones.`[system, tools, context, history, question]`, entre otras peticiones`[system, context, tools, history, question]`, árbol no puede encontrar prefijo compartido. Para humanos parece algo como prefijo compartido, para árbol radix, dos secuencias diferentes.

工程师的杆: tu plantilla de solicitud es la clave de caché.

La experimentación de descomposición en el artículo explica las razones: una tasa de caché más alta traerá un mayor tamaño de lote válido, una mayor descomposición y un menor retraso.

Un caso público: ProjectDiscovery 发文称, sólo mediante la transformación de los contenidos en movimiento de almacenamiento, la tasa de caché de su implementación aumentó del 7% al 74%.

### RadixAttention Win en donde,输 en donde

Las ganancias:
- RAG ((el mismo preámbulo de recuperación, pregunta de cambio)
- Agentes (esquemas de herramientas similares, consulta de cambios)
- 带长系统提示的聊天──
- 具有重复 preámbulos de la voz / visión cargas de trabajo。

Perde ((no hay prefijo compartido de repetición):
- Utiliza las instrucciones únicas de generación de un solo disparo de código completado, no hay un sistema de instrucciones de chat abierto.
- Cada solicitud tiene contenido único 交错插入 prefijo de las instrucciones dinámicas.

### ¿Por qué es un programación  problema, no sólo un núcleo  problema

Se puede hacer reutilizar KV en un truco del núcleo. Solo cuando el regulador haga que la rama caliente se mantenga residente, se puede reutilizar.

### Interacciones con el VLLM

Estos dos sistemas no son una competencia estricta, y ambos apoyan el pre缓存.`--enable-prefix-caching` introdujo el caché automático de prefijos; en la versión actual, sólo si el modelo se apoya se abre en forma de memoria según v0.34.0 验证,2026 年 11 月;`--no-enable-prefix-caching`Puede cerrarse) ―― Diferente en el diseño de ambos: vLLM pondrá cada bloque KV en cadena con todo el contenido de su anterior.`--schedule-policy`Así mismo.`fcfs`(according v1.0.0 验证,2026 年 12 月), mientras que `--schedule-policy lpm`Las solicitudes de modificación se aplican a las cargas de trabajo reutilizadas por prefijos.`--schedule-policy lpm`测试 SGLang; para los modelos de prefijos no fuertes, vLLM suele ser una opción común.


```figure
roofline
```

## Usalo
`code/main.py` Implementar una caché KV de árbol radix de juguete, así como un cronista con dos estrategias:FCFS y caché-consciente.  Permitirá que la misma carga de trabajo se separe a través de ambos.  Report prefijo-cache hit rate y delta de rendimiento.  Luego ejecutará una carga de trabajo de orden desorganizada, mostrando cómo se derrumbarán los beneficios de la utilización de la caché.

El [Inside an LLM Serving GPU](https://aiengineeringfromscratch.com/inside-an-llm-serving-gpu?workload=shared&shared=4096)La máquina mostró la caché de radix en una versión real de L4 . Cuatro grupos cada uno tiene un prompt de sistema de 4,096 tokens. La primera solicitud de un grupo calcula su prompt.

##  entregarlo
本课会生成                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          `outputs/skill-radix-scheduler-advisor.md` dar una descripción de la carga de trabajo  la forma de la plantilla de solicitud  el patrón de recuperación  la cantidad de inquilinos concurrentes  generar una receta de pedido de solicitud de solicitud, así como el uso de la opción de no-entrada de SGLang 

##  ejercicios
1. 运行                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           `code/main.py`◊ en la misma carga de trabajo 上比较FCFS 和缓存意识──delta ¿de dónde viene, es prefill ahorros ‧decode ahorros, o retraso en la cola?
2. Modificar la carga de trabajo, hacer las instrucciones 随机排列 `[system, tools, context]`¿Qué ocurrirá? ¿Por qué?
3. 计算在 Llama 3.1 8B 上, como una rama radix 保持一个2000-Token sistema de inmediato residente de HBM costo── con 16 secuencias de costo de lote de reutilización sin prefijo hacer comparación──
4. 阅读 SGLang RadixAttention paper──用三句话解释为什么在预写重负载下,arbol de forma de LRU desalojo 优于 bloque de forma de LRU──
5. 某客户报告缓存击率只有8%──说出三个可能原因,以及你会为每一个原因运行的诊断──

## 关键术语: "El hombre es un hombre"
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
- [SGLang GitHub](https://github.com/sgl-project/sglang) fuente 和 docs。
- [SGLang documentation](https://sgl-project.github.io/) RadixAttención y programación 细节──
- [SGLang paper — 高效编程 Large Language Models (arXiv:2312.07104)](https://arxiv.org/abs/2312.07104) 设计参考──
- [LMSYS blog — SGLang with RadixAttention](https://www.lmsys.org/blog/2024-01-17-sglang/) referencia numeral y razonamiento del programador。
- [vLLM — Automatic Prefix Caching](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/) vLLM 基于哈希的前缓存实现(cada bloque KV 生成一个与其前链式关联的哈希), para ser comparado。
