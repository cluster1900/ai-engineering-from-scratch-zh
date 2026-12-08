# Prefeitura de São Paulo

> Três principais quadros de laboratório definiram a gestão da capacidade de fronteira do setor em 2026: Política de Escalação Responsável Antropológica v3.0 ((2 月) de 2026 introduziu níveis de segurança de IA em camadas separadas ((ASL-1 até ASL-5+), em que a ASL-3 foi lançada em maio de 2025 para modelos relacionados com CBRN.

**Type:** Learn
**Languages:** none, Python, TypeScript
**Prerequisites:** Phase 18 · 17 (WMDP), Phase 18 · 07-09 (deception failures)
**Time:** ~75 分钟

## Objectivo de aprendizagem
- Descrição da estrutura de ASL de nível antropológico, bem como o que deu início à ASL-3:
- Explicar cinco critérios de capacidade de rastreamento no OpenAI Preparedness Framework v2.
- Descrição de DeepMind Nível de Capacidade Crítica  estrutura e Manipulação Harmosa CCL。
- Explicar as cláusulas de ajustamento dos concorrentes e por que elas afetam a competitividade.
- 定義安全案例,并描述三支柱结构 (monitorização, ilegabilidade, incapacidade)

## 问题
Seção 7-17                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          
- Definir o que é necessário para novas salvaguardas.
- 定義 skaling 前所需的評估──
- Descreva o caso de segurança que deveria ser.
- 处理竞赛动态问题(Se um concorrente publicar em condições de não ter garantias, você deveria fazer?)

Estes três quadros para 2025-2026 representam as práticas mais avançadas atuais: eles não são perfeitos, ainda estão em desenvolvimento, e entre os laboratórios já estão suficientemente alinhados, para que os problemas de governança agora se tornem esses quadros suficientes, e não se eles existem.

## 概念
### Política de Escalagem Responsável Antropical v3.0(2026 年 2 月)

ASL 结构:
- ASL-1: não modelo de fronteira (被弱于边界的基线覆盖)
- ASL-2: Current frontier baseline; utilizando as salvaguardas de norma 部署。
- ASL-3: risco de erro de uso de catástrofes significativamente maior; CBRN 相关能力──于2025年5月启动──
- ASL-4:AI R&D-2 limite de cruzamento; pode automatizar-se em entrada de classe IA pesquisa de modelos.
- ASL-5+: R&D avançada de IA; capaz de acelerar significativamente a escalação eficaz de modelos.

Novos conteúdos em v3.0:
- Mapa de estrada de segurança fronteiriça (→ p.
- Relatórios de risco (quadro publicado, parte passada por revisão externa)
- A I&D da IA foi dividida em I&D-2 e I&D-4 da IA.
- Uma vez que ultrapassamos a I&D-4 da IA, precisamos de um caso de segurança definitivo, identificando os modelos que buscam metas desalinhadas e os riscos de desalinhamento que isso traz.

### OpenAI Preparedness Framework v2(2025 年 4 月 15 日)

Os cinco critérios de capacidade de rastreamento:
- **Plausible.**Existe um modelo de ameaça razoável.
- **Measurable.**Pode realizar uma avaliação experimental.
- **Severe.**O perigo é grande.
- **Net-new.**Não há risco de aumento.
- **Instantaneous-or-irremediable.**O perigo ocorre rapidamente ou é inexorável.

满足全部五项的能力会被追踪――其他能力不会――

PF v2 outras estruturas:
- Os relatórios de capacidades (模型能做什么) e os relatórios de salvaguardas (有哪些控制措施) são separados.
- Grupo Consultivo de Segurança  proceder a revisão:
- Liderança 批准;Comitê de Segurança e Segurança do Conselho 监督。
- "Cláusula de ajuste": se outro laboratório for publicado em situação de falta de garantias comparáveis, a OpenAI pode reduzir os requisitos.

### DeepMind Frontier Safety Framework v3.0(2025 年 9 月)

按领域划分的Critical Capability Levels (CCLs)
- Aumento das armas biológicas
- Cibercrime
- ML Aceleração da I&D
- Manipulação prejudicial (v3.0 新增): pode mudar significativamente o modelo de crença/comportamento em situações de risco elevado.

V2.0(2025 年 2 月) aumentou o alinhamento enganoso 部分,并为 ML R&D CCLs 增加更高的安全等级──

### Alineação transversal de laboratório

- "Predes de Capacidade" Antropico.
- DeepMind "Capacitados Críticos".
- OpenAI "Predes de alta capacidade".

Não há padrões de indústria. Na estrutura, três frameworks definem os limites de capacidade de nível e têm critérios de avaliação abertos.

### Casos de segurança

O caso de segurança é um teorema escrito, usado para explicar em piores hipóteses:

- **Monitoring.**Se houver mau comportamento, podemos verificar?
- **Illegibility.** O modelo é incapaz de executar um plano comum para causar danos?
- **Incapability.**模型是否缺乏能力造成相关伤害?

Diferentes casos de segurança 针对不同支柱──对于ASL-3 CBRN案例,不能力 (通过不学习) 是主要目标──对于欺骗性配线,监控和不读性 是目标──对于网络升级,三者都相关──

### O problema da dinâmica da corrida

As cláusulas de ajuste de concorrentes são controvertidas. Os críticos consideram que elas criam uma concorrência gradual: se três laboratórios tiverem um aumento na demanda dos concorrentes, o equilíbrio vai se transformar em um aumento na demanda dos concorrentes.

O AISI do Reino Unido, o CAISI dos EUA e o Instituto da IA da UE (§ 24 课) são mecanismos de gestão externa para a resposta.

### Está na fase 18 .

Seção 17-18 课在欺骗和红团 分析之上的测量-and-governance 层──第 19-24 课覆盖福利、偏见、隐私、水标和监管结构──第 28 课绘制研究生态图谱(MATS, Redwood, Apollo, METR), estas organizações vão realizar avaliações 落地执行──


```figure
al-asl-ladder
```

## Use-o
Este curso não tem código. Leia três fontes principais: RSP v3.0、PF v2、FSF v3.0、 irá mapear a estrutura de cada laboratório em diferentes camadas para outros laboratórios, e cada um irá encontrar um limiar definido por esse laboratório, mas não definido por outros laboratórios.

## Entrega-o
本课产 出 `outputs/skill-framework-diff.md` Fornecer um quadro de segurança ou nota de liberação, que irá comparar as definições de limiar do quadro, as avaliações necessárias e a estrutura do caso de segurança com o RSP v3.0 、PF v2、FSF v3.0 , e marcar as diferenças entre os laboratórios ∼

## 练习
1. 阅读RSP v3.0、PF v2 和 FSF v3.0──整理一张表,列出每个实验室的 CBRN threshold、各自的AI R&D threshold,以及各自的需要预部署评估──

2. Três frameworks (conhecendo uma cláusula de ajuste de concorrentes)

3. Para um modelo de design de segurança de um caso que ultrapasse o limiar de P&D-4 da IA Antropical, o sistema de monitorização, ilegualidade, incapacidade, e outros requisitos de segurança.

4. A FSF v3.0 da DeepMind introduziu o CCL de Manipulação Harmosa. Ele propôs três medidas experimentais, para mostrar que o modelo já atravessou esse limiar.

5. 阅读 METR's "Common Elements of Frontier AI Safety Policies" (Políticas de Segurança da Inteligência Artificial Fronteira) 2025) 说出三个强跨实验室趋同点,以及两个最大分歧点──

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| RSP | "Anthropic's framework" | Responsible Scaling Policy；ASL tiers；v3.0 2026 年 2 月 |
| PF | "OpenAI's framework" | Preparedness Framework；五项标准；v2 2025 年 4 月 |
| FSF | "DeepMind's framework" | Frontier Safety Framework；CCLs；v3.0 2025 年 9 月 |
| ASL-3 | "biosafety level 3-analog" | Anthropic 针对 CBRN 相关能力的层级；于 2025 年 5 月启动 |
| CCL | "critical capability level" | DeepMind 的 threshold construct；按领域划分 |
| Safety case | "the formal argument" | 书面论证，说明在 worst-case U 下部署是可接受地安全的 |
| Adjustment clause | "competitor defection allowance" | 如果竞争对手在没有可比 safeguards 的情况下发布，框架中允许降低要求的条款 |

## 延伸阅读
- [Anthropic — Responsible Scaling Policy v3.0（2026 年 2 月）](https://www.anthropic.com/responsible-scaling-policy) Níveis de ASL  Roteiros  IA R&D 解
- [OpenAI — Updating the Preparedness Framework (April 15, 2025)](https://openai.com/index/updating-our-preparedness-framework/) 五项标准,调整条款
- [DeepMind — Strengthening our Frontier Safety Framework (September 2025)](https://deepmind.google/blog/strengthening-our-frontier-safety-framework/) CCL v3.0, Manipulação prejudicial
- [METR — Common Elements of Frontier AI Safety Policies (2025)](https://metr.org/blog/2025-03-26-common-elements-of-frontier-ai-safety-policies/) Comparar laboratório
