# Estruturas regulamentares  UE, EUA, Reino Unido, Coreia

> O artigo 50 da Lei de Segurança da AI (AIE) foi adotado em 2026 e foi adotado em 2026 pelo Instituto de Segurança do Reino Unido (AISI) em 2025 para a implementação de normas de segurança e de segurança para a AI (AI) em 12 de janeiro de 2025.

**Type:** Learn
**Languages:** none, Python, TypeScript
**Prerequisites:** Phase 18 · 18（frontier frameworks），Phase 18 · 27（data governance）
**Time:** ~75 分钟

## Objectivo de aprendizagem
- 描述 EU AI Act 的风险分层 (prohibit、高风险、通用、有限风险) bem como 2025 年 8 月 / 2026 年 8 月 / 2027 年 8 月时间线──
- 描述 GPAI Code of Practice 的三章,以及每一章约束哪些提供方──
- 描述 2025 年的两次更名:UK AISI -> AI Security Institute;US AISI -> CAISI;以及每次更名对政策方向的含义──
- Explicar as disposições essenciais da Lei de Marco de IA da Coreia.

## 问题
O quadro de controlo é obrigatório. Durante o período de 2024-2026, a primeira onda de controlo de IA completa começa a ser efetiva.

## 概念
### Lei da UE sobre IA

**2024 年 8 月 1 日生效。**风险分层结构:

- **禁止性做法**(Artigo 5) ■ social evaluation ■ public场所实时远程生物识别 ■ existem excepções) ■ exploração de grupos vulneráveis ■ 2025 年 2 月 2 日适用 ・
- **高风险系统**(Annexo III) ― Emprego, Educação, Crédito, Execução, Justiça, Imigração, Requisitos de Avaliação de Qualificação, Gestão de riscos, Registro de Registros, Transparência,
- **General-Purpose AI (GPAI) models**△2025 年 8 月 2 日适用──所有GPAI 提供方有义务;系统性风险 GPAI(训练计算量 >1e25 FLOP) 有额外义务──
- **有限风险系统** Artigo 50  下的透明度义务 (→ Artigo 50 do Tratado CE)  Artigo 50 do Tratado CE

时间线:
- 2025 年 2 月 2 日: prohibit性做法 + AI 素养──
- 2025 年 8 月 2 日:GPAI + 治理。
- 2026 年 8 月 2 日: aplicativo total + Artigo 50 透明度 + 罚款最高1500万 EUR / 全球营业额3%──
- 2027 年 8 月 2 日: já tem GPAI + Embedding式高风险。

A Comissão, no final de 2025, irá ajustar a linha de tempo de alta risco para 16 meses.

### Código de Prática do GPAI

Publicado em 2025  7 月 10 日──三章:

- **Transparency。**Todos os GPAI  fornecedores 
- **Copyright。**Todos os GPAI  fornecedores 
- **Safety and Security。**系统性风险 GPAI 提供方  估计 5-15 家公司)

Compartilhar as 12 promessas.

### Artigo 50 do Código de Transparência

Primeiro edição Draft 2025 年 12 月 17 日。 Segunda edição Draft 2026 年 3 月。 Finala edição 2026 年 6 月。 abrangendo AI 生成内容标注, incluindo deepfakes这是要求23课中水印技术的监管层。

### Instituto de Segurança da IA do Reino Unido (IAI Security Institute)

Por AI Safety Institute 更名而来──更名收缩了范围: eliminate algorithmic bias 和 free-speech 相关框架;聚焦前沿能力安全──开源了 Inspection 评估工具★2024年 5月)──与 Redwood Lesson 10)

### US CAISI(2025 年 6 月)

O governo Trump transformará o Instituto de Segurança de IA do NIST em Centro de Padrões e Inovação de IA. De acordo com o discurso de VP Vance na Cúpula de Ação de IA de Paris, a direção virará para políticas de IA pró-crescimento.

### Lei-quadro coreana sobre IA

2024 ano 12 月通过──2025年 1 月颁布──2026年 1 月生效──整合了19项独立AI法案──

Artigo 12o no Ministério da Ciência e das TIC (MSIT) a criação da AISI.
- Em Coreia 运营的外国AI 公司成立本地代表──
- A avaliação de risco para os sistemas de IA
- A criação de IA e a IA com alto impacto devem ser tomadas medidas de segurança.

É a primeira região de supervisão da AI na Ásia.

### 跨司法辖区动态

- UE: rigor, risco, nível, penalidade, privacidade e regulamentação de proximidade
- EUA: orientação para a inovação, decentralização, em todos os estados, por exemplo, a Califórnia AB 2013  Lição 27) preencher o espaço federal.
- Reino Unido: âmbito mais estreito de segurança, forte avaliação infraestrutura
- Coreia: por MSIT 主导,重点关注外籍提供者──

Estas são filosofias de regulação de concorrência entre si. As delegações de várias jurisdições têm de respeitar as regras mais rigorosas; em 2026, esta é normalmente a Lei da UE sobre IA.

### Está na fase 18 .

Lição 18 é Laboratório de Gestão Voluntária; Lição 24 é Regulação; Lição 25 é AI 系统中一类新兴 CVE; Lições 26-27 涵盖文档(卡片) 和训练数据治理。


```figure
an-eu-act-timeline
```

## Use-o
无代码──阅读欧盟 AI Act一手来源:法规文本、GPAI Código de Prática、U.K. AISI Inspection framework──把你的部署映射到每个司法管辖区的适用义务──

## Entrega-o
本课产 出 `outputs/skill-regulatory-map.md` A definição da implementação da legislação, que irá mapear as obrigações de repartição de cada jurisdição, bem como a estrutura de prazo,

## 练习
1. 阅读EU AI Act(Reglamento 2024/1689) e Código de Prática do GPAI(2025 年 7 月 10 日)  Identificar três obrigações aplicáveis a cada fornecedor de GPAI, bem como três apenas aplicáveis a sistemas de risco GPAI obrigações。

2. Qual é a regra aplicável a cada uma das três jurisdições jurisdicionais?

3. O renome do Instituto de Segurança da IA do Reino Unido reduziu a sua abrangência.

4. O quadro de CAISI para o crescimento pro­creve que o Instituto de Segurança da IA para 2022-2024 irá ter duas mudanças de política mensuráveis.

5. A Lei-quadro de IA da Coreia  exige que os fornecedores estrangeiros estabeleçam representantes locais  descrever um serviço que os utilizadores coreanos da Bay Area  empresas vão enfrentar quais os efeitos de operação

## 关键术语
| Term | 人们怎么说 | 它实际意味着什么 |
|------|------------|------------------|
| EU AI Act | “the regulation” | 基于风险分层的横向 AI 监管；2024 年 8 月生效 |
| GPAI | “general-purpose AI” | 大型 foundation models；系统性风险子集有额外义务 |
| Article 50 | “transparency obligations” | AI 生成内容标注；2026 年 8 月适用 |
| UK AISI | “AI Security Institute” | 2025 年 2 月更名；更窄的前沿安全重点 |
| CAISI | “US center for AI standards” | 2025 年 6 月由 AI Safety Institute 更名而来；支持增长的姿态；2026 年更名为 CAISSI |
| Korean AI Framework Act | “MSIT horizontal regulation” | 亚洲第一部综合性 AI 法；2026 年 1 月生效 |
| Systemic-risk GPAI | “the 1e25 FLOP threshold” | 额外义务分层；估计约束 5-15 家公司 |

## 延伸阅读
- [EU AI Act text (Regulation 2024/1689)](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) Lei e tempo
- [GPAI Code of Practice (10 July 2025)](https://digital-strategy.ec.europa.eu/en/library/final-version-general-purpose-ai-code-practice) 三章代码
- [UK AI Security Institute (renamed Feb 2025)](https://www.gov.uk/government/organisations/ai-security-institute) 官方页面
- [CSET — South Korea AI Framework Act Analysis (2025)](https://cset.georgetown.edu/publication/south-korea-ai-law-2025/) Coreano 框架分析
