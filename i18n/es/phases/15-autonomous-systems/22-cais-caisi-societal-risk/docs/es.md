# CAIS、CAISSI(original CAISI) con riesgo de escala social

> CAISSI (Centro para Avanzar la Innovación y los Estándares para la Superinteligencia) es un centro gubernamental bajo el NIST del Departamento de Comercio de los Estados Unidos, responsable de llevar a cabo un acuerdo voluntario y evaluación de las capacidades no relacionadas con la IA con el laboratorio de IA, San Francisco, por Hendrycks y Zhang. Antes de que el NIST cambiara su nombre en 2026, se llamaba CAISI (Centro de Estándares e Innovación de IA) (CAIS) (en inglés: Center for Advancing Innovation and Standards for AI) (en inglés: Center for AI Risk and Innovation).

**类型：**El aprendizaje
**语言：**Python (stdlib, 4 clases de medidas de aceleración y aceleración), TypeScript
**先修要求：**Fase 15 · 19(RSP),Fase 15 · 20(PF + FSF)
**时间：** 45 minutos

##  problemas

Se trata de un estudio de la capacidad de los expertos para evaluar la capacidad de los expertos. Se trata de un estudio de la capacidad de los expertos para evaluar la capacidad de los expertos.

Hay dos entidades diferentes muy importantes. CAIS es una organización de investigación sin fines de lucro, que publica un marco para pensar en el riesgo de IA, y coordina declaraciones públicas. CAISSI es el centro del gobierno de los Estados Unidos dentro del NIST, responsable del acuerdo voluntario de funcionamiento del laboratorio y la evaluación de la capacidad no relacionada. Estos dos nombres son similares, pero la misión no se superpone.

El marco de riesgo de cuatro clases del CAIS es el más amplio en la literatura que cita las categorías de riesgo de escala social. El riesgo de seguridad cultural y organizativo es uno de estos cuatro tipos, y también el más controlado directamente por los practicantes.

## 概念

### CAIS  Centro de Seguridad de la IA

- 创立时间:2022年, ubicado en San Francisco, por Dan Hendrycks 和 Oliver Zhang 创立──Hendrycks 担任执行总监和研究总监; Zhang 担任总经长──
- 状态:501(c)(3) organizaciones no lucrativas
- Resultados importantes de 2023: Declaración sobre el riesgo de extinción, firmada conjuntamente por cientos de investigadores y CEO. La declaración dice:  Reducir el riesgo de extinción de IA, debe convertirse en una prioridad global junto con otras amenazas a escala social, como las pandemias y la guerra nuclear.
- Resultados del año 2026: para el modelo fronterizo  evaluación del tablero de trabajo de IA  Índice de trabajo remoto                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                

### Cuatro tipos de riesgo

El marco de CAIS se divide en cuatro categorías principales:

1. **恶意使用**: malintencionados que utilizan IA para causar daño:
2. **AI races**La competencia entre laboratorios, empresas o países impulsa la implementación más allá de las fronteras de seguridad.
3. **组织风险**El desarrollo de la tecnología en el campo de la seguridad y la seguridad en el trabajo (en inglés, "Settings and Development") se ha convertido en un proceso de desarrollo de la tecnología en el campo de la seguridad y la seguridad en el campo de la seguridad.
4. **Rogue AIs**La capacidad de IA suficientemente fuerte para perseguir objetivos en conflicto con el bienestar humano.

Esta no es la única clasificación; pero es la más citada. Las categorías no se excluyen entre sí. Una IA Rogue, creada por una organización que cambia de velocidad de auditoría en la competencia, pertenece a todas las cuatro categorías al mismo tiempo.

###  Organizaciones de riesgo existen en donde

De las cuatro categorías, el riesgo organizacional es el más operable de los practicantes. La cultura de seguridad de un laboratorio, el grado de auditoría, la difusión de la capa y la seguridad de la información, determinan si se implementan realmente los controles en la clase 1018 o si estos controles son simplemente una lista de verificación no verificada.

具体的组织风险杆包括:

- **安全文化**¿Cree que los miembros del equipo pueden mejorar su nivel de trabajo sin pagar el costo del trabajo?
- **严格审计**La auditoría interna y externa son necesarias.
- **多层防御**No hay una sola capa suficiente suficiente.
- **信息安全**:Peso de modelo vuelta evaluación vuelta monitor-bypass 技术泄露;;RAND SL-4 del curso 19 es un estándar concreto―

### CAISSI  Centro para el avance de la innovación y las normas para la superinteligencia

- En el NIST 内部运行──在 2026年之前一直被称为AI Standards and Innovation Center(CAISI), hasta que el NIST 根据第 14434号行政命令(2026年 9月 29 日) adoptósuperintelligence一词并完成更名──
- Con los laboratorios fronterizos se ha realizado un acuerdo voluntario.
-  publicando una evaluación de la capacidad no confidencial de las armas cibernéticas, bio y químicas 
- Diferente de CAIS; abreviado; revisar la URL de la página web de https://www.nist.gov) para confirmar qué estás leyendo.

El papel del CAISSI es el de METR Private Have Laboratory Cooperation (n.o 21) en la respuesta pública a los gobiernos.

### California SB-53

Proyecto de ley del Senado de California (con carácter legislativo) (con carácter legislativo) para el tratamiento de los modelos fronterizos 带来的灾难性风险――:

- 触发州级义务的特定能力值──
- Protección de los denunciantes de los empleados del laboratorio de IA.
-                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              

Si se firma, se convertirá en la primera ley de regulación de riesgos de catástrofe a nivel estatal de los Estados Unidos. De cualquier manera que se firme, la expresión de la ley afectará a la forma en que otros estados traten este problema. Los practicantes de California deben seguir el estado de la ley; los practicantes de otras regiones también deben leerla para entender cómo será la regulación a nivel estatal de los Estados Unidos.

### El riesgo de la sociedad no es un problema de nivel único.

La fase 15 de la Fase 15 tiene como tema la defensa en profundidad, así como la aplicación a la sociedad.

- 实验室 publica políticas de escalación (第 19、20 课)
- Exterior evaluador产出测量结果 (sección 21)
- El gobierno de la República de China ha aprobado el proyecto de ley de la Unión Europea (UE) para la protección de las personas con discapacidad.
- Gobierno运行自愿项目和基线监管 (GVCC) y el gobierno de la Unión Europea (UE)
- 实践者构建多层控制 (en inglés)

Es el resumen final de esta fase: cada clase anterior es una capa de una, la integridad de toda la fase es más importante que la intensidad de cualquier capa.


```figure
a5-four-risks
```

## Usalo

`code/main.py` Implementar una pequeña lista de riesgos  Establecer una propuesta de implementación, que se etiquetará en función de las cuatro categorías de riesgos de la implementación, y regresará a la lista de medidas de alivio  Es un instrumento de lectura auxiliar para comprender el marco, no un sustituto del juicio humano 

##  entregarlo

`outputs/skill-societal-risk-review.md`El Comité revisará una implementación desde el punto de vista de la postura de riesgo a escala social: se refiere a qué categorías de riesgos se encuentran entre los cuatro tipos de riesgos, qué medidas de alivio ya se han adoptado, qué es el riesgo de exposición organizativa.

##  ejercicios

1. 运行                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           `code/main.py` Introducir tres diferentes tipos de implementación de la composición. • Identificar cuatro tipos de marcas de riesgo que coincidan con sus expectativas. • Identificar un caso de falta o exceso de marcas de la herramienta.

2. 完整阅读 CAIS 四类风险论文──选择一个风险类别,写两段说明你认为该类别中最重要的是什么.

3. Lea el actual borrador del SB-53 de California. Encuentra una disposición que creas que aumentará la postura de riesgo de catástrofe, así como una que creas que lo debilitará.

4.  seleccionar una que conozcas producción de IA  implementación                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                

5. 勾勒一个反映一年额外能力进步和一年额外外署经验的2028 版四类风险框架―― ¿Qué vas a añadir, eliminar o re-relocar?

## 关键术语: "El hombre es un hombre"

| 术语 | 人们的说法 | 实际含义 |
|---|---|---|
| CAIS | “Center for AI Safety” | 非营利组织；四类风险框架；2023 年灭绝声明 |
| CAISSI | “US government AI safety” | NIST 中心（2026 年前称 CAISI）；自愿协议；非涉密 evals |
| Four-risk framework | “CAIS 的分类法” | 恶意使用、AI races、组织风险、Rogue AIs |
| Malicious use | “恶意行为者使用 AI” | Bioweapons、disinformation、cyberattacks |
| AI races | “竞争压力” | 实验室/公司/国家推动部署越过安全边界 |
| Organizational risk | “实验室内部失败” | 安全文化、审计、防御、infosec |
| Rogue AI | “Misaligned agent” | 有能力的 AI 追求与人类福祉冲突的目标 |
| California SB-53 | “州级监管” | 2025–2026 年法案；如果签署，将成为 US 第一个州级灾难性风险监管法规 |

## 延伸阅读

- [Center for AI Safety](https://safe.ai/) Cuatro tipos de estructuras de riesgo
- [CAIS — AI Risks that Could Lead to Catastrophe](https://safe.ai/ai-risk) 四类风险论文──
- [CAIS — May 2023 statement on extinction risk](https://safe.ai/statement-on-ai-risk) 简短的联合声明──
- [NIST CAISSI](https://www.nist.gov/caissi) 面向政府的超级智能标准与评估中心 (Centro de Evaluación y Estándares y Evaluación de la Inteligencia)
- [Anthropic — Measuring agent autonomy in practice](https://www.anthropic.com/research/measuring-agent-autonomy) Conectar el compromiso a nivel de laboratorio con el marco de la escala social.
