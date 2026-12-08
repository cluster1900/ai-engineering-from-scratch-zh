# Modèles vidéo: Tokens temporels et de la mise au sol

> Vidéo-LLaMA, Zhang et al., juin 2023) a publié la première vidéo ouverte dotée de fondement audiovisuel LLM, Vidéo-Chat et Vidéo-LLaVA ont élargi ce modèle. Jusqu'en 2025, M-RoPE aligné sur le temps de Qwen2.5 VL a réduit la différence entre les modèles propriétaires frontaliers. Chaque système a été créé pour résoudre les jetons temporaux: Q-former par clip, M-RoPE aligné sur le temps, M-RoPE par jeton.

**Type:** Build
**Languages:** Python (stdlib, frame sampler + temporal-grounding evaluator), TypeScript
**Prerequisites:** Phase 12 · 08 (LLaVA-OneVision)
**Time:** ~180 minutes

## Objectif de l'apprentissage
- 解释为什么时间定位编码会独立于视觉编码器 改变视频VLM性能──
- Comparer l'échantillonnage de cadres de type uniforme, dynamique et événement-orienté avec la précision de mise au sol.
- 描述 Q-former-per-clip(Video-LLaMA)、pooled-per-frame(Video-LLaVA) et M-RoPE aligné sur le temps par jeton(Qwen2.5-VL)
- Il y a quatre critères de référence: Vidéo-MME, TempCompass, EgoSchema, Vidéo-MMMU.

##  problématique
Une vidéo de 1 min 30 FPS a 1800 images. Pour chaque image, 196 images.

Il existe trois stratégies de contraction:

1. Les cadres de sous-échantillons (en fonction du contenu utilisé à partir de 1 à 8 FPS)
2. Pour chaque cadre de patch tokens  effectuer un fort force pooling ((3x3 ou 4x4 bilinéaire pool) 👇
3. 通过 Q-former 压缩:输入一个16frame clip,输出64tokens。

Chaque échantillon est différent. Les échantillons perdent les détails temporels. Les poulings perdent les détails spatiaux.

Le codeur de position temporelle est une autre dimension: modèle comment savoir que le cadre 5 se produit dans le cadre 6 之前?

## 概念
### Vidéo-LLaMA: chaque clip Un ancien Q + branche audio

Vidéo-LLaMA(2023) est la première vidéo-LLM à être mise à jour:

- Clips à 16 images à 2 FPS ((即 8 秒) ⋅
- Les fonctionnalités de ViT par cadre -> Vidéo Q-ancien, pour l'ensemble des 16 cadres faire des interventions -> 32 requêtes apprises -> LLM。
- Il s'agit d'un codeur audio de type imageBind.

优势:réflexion conjointe audiovisuelle―défaut: longueur de clip fixe, incapable de traiter le repérage de temps arbitraire―

### VidéoChat et Vidéo-LLaVA

Le vidéochat a gardé le chemin du vidéo-LAMA, mais a supprimé l'audio et l'a simplifié. Le vidéo-LAVA, Lin et al., 2023)

Deuxièmement, il n'y a pas de système de 8 à 16 images.

### Qwen2,5-VL et M-RoPE aligné sur le temps

Qwen2.5-VL 沿用 Qwen2-VL 的 M-RoPE(Multimodal Rotary Position Embedding),并把它的时间轴与绝对时间对齐──每个补丁符号 携带一个 (t, h, w) 位置, dont t 跟随实际时间印章(不是框架索引)──Qwen2.5-Omni(第 12.20 课)

Les principales différences avec l'intégration temporaire simple:

- Le temps est absolument le même que l'index. Le modèle est de 4,2 secondes, pas de 15 secondes.
- Rotation par jeton, et non par clip. Chaque jeton visuel fonctionne selon son propre timestamp.
- 兼容动态FPS──如果这里以2FPS采样、那里以4FPS采样,M-RoPE aligné sur le temps peut être traité à l'origine avec un intervalle de temps

Le modèle peut être sorti en 4,2 secondes.

### Stratégies de prélèvement d'échantillons

Unique: pendant toute la durée, les cadres sont simples, mais perdent des pics de mouvement.

FPS dynamique: selon l'intensité du mouvement 自适应采样――Optique flux ou différenciation de cadre 会在高动作段 选择更密集的采样――Qwen2.5-VL 会这样训练――

Événement-driven:运行一个轻量探测器,在行动 发生处采样更多──VideoAgent 使用这种方式──

Tasté + contexte: dans les limites de la prise de vue + cadres adjacents 采样── pour le contenu cinématographique──

### Rassemblement par cadre

Dans un cadre de 1 FPS avec 576 jetons, un clip de 5 minutes est de 172.800 jetons. Cela dépasse le contexte 128k de Qwen2.5-VL-72B, donc il faut d'abord réduire le taux de mise en commun de jetons.

3x3 bilinéaire pool sera chaque cadre réduit à 64 jetons -> 5 minutes pour 19 200 jetons― pour la plupart des tâches c'est un bon point―

Pour les flux de travail des agents, il est possible de mieux gérer le pooling (en 6x6 -> 16 jetons par cadre), car les détails spatiaux sont importants.

### Les quatre critères de référence vidéo

- Vidéo-MME: compréhension globale de la vidéo, comprenant courte + moyenne + longue。
- TempCompass:细粒度 raisonnement temporel, contenant des questions "avant" / "après"
- Il est également connu pour sa grande popularité.
- Vidéo-MMMU:Multimodal 多学科视频问题──

完整视频-VLM evaluation 会覆盖全部四个──它们强调不同维度:TempCompass 关注订单,EgoSchema 关注3+minutes de raisonnement,VideoMME 覆盖多种持续时间──

### Format de sortie de mise au sol

Temporal de la mise à terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre de la mise en terre

- Textes libres:"Le chat saute autour de la marque de 4 secondes. " 于解析但不精确。
- JSON structuré:`{"event": "jump", "start": 4.1, "end": 4.3}`◊ Quwen2.5VL 会训练这种形式──
- Basé sur des jetons: speciale `<time>4.1</time>`Les jetons avec l'option sont utilisés de cette façon; Qwen2.5-VL 则把时间编码在M-RoPE position ID,并以文字或JSON 回答──

Le format de sortie JSON de Qwen2.5VL peut être directement résolu.

### 2026 les meilleures pratiques

Les meilleures pratiques des VLMs vidéo de 2026:

- Encodeur:SigLIP 2 ou original生分辨率 ViT,LLM 中使用时间对齐的M-RoPE(Qwen2.5-VL)
- Prise d'échantillons de cadres: FPS dynamique (en fonction du mouvement utilisé 1 à 4), avec capot maximal de cadres
- Le regroupement par cadre: 3x3 bilinéaire.
- Résultats: contenant le temps + événement 字段的结构化 JSON。
- Benchmarks: Vidéo PME + TempCompass Utilisé pour le général; EgoSchema Utilisé pour le long horizon。


```figure
video-temporal-patches
```

## Utilisez-le
`code/main.py`包含:

- Pratiquant de cadres uniques et dynamiques FPS
- Un évaluateur de la fondation temporelle du jouet: donné à un temps déterminé, la "vérité de base" de l'événement et la sortie du modèle, dans la tolérance, dans l'évaluation de la précision.
- Comparison entre les images de la vidéo-LLaMA ((16 images, Q-ancien) 、Vidéo-LLaVA ((8 images, MLP) 、Qwen2.5-VL ((FPS dynamique + M-RoPE aligné dans le temps) ⋅

## Je le livre.
本课会产出 `outputs/skill-video-vlm-frame-planner.md` Donner une tâche vidéo (monitoring, action recognition, temporalisation, synthèse), elle choisit le format de l'échantillon de cadre, le facteur de regroupement, le format de sortie et le niveau de précision attendu.

## 练习
1. Pour une démo de cuisson de 3 minutes, choisissez l'uniforme ou le FPS dynamique.

2. M-RoPE aligné sur le temps  spécifiquement augmenté quoi, est simple temporelle table d'intégration faire pas jusqu'à?

3. 写一个VLM 可学习输出 temporale de mise à terre du schéma JSON―contenant des cas d'erreur―

4. 阅读 Video-LLaVA Section 3 中的"Alignment Before Projection"── Pourquoi est-ce mieux que d'entraîner les encoders d'images et de vidéos indépendants ?

5. détail Le classement des PME vidéo, jusqu'en 2026, quelle est la différence entre le modèle ouvert supérieur et le modèle propriétaire supérieur?

## 关键术语
| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| Temporal grounding | "Time-localized answers" | VLM 会为事件发生时间输出具体 timestamp range |
| Time-aligned M-RoPE | "TMRoPE" | 时间轴跟随绝对 timestamps 的 3D rotary position；Qwen2.5-VL 用于视频，Qwen2.5-Omni 把其音频与视频形式命名为 TMRoPE |
| Dynamic FPS | "Motion-aware sampling" | 在 high-motion segments 采样更多 frames，在 static segments 采样更少 |
| Frame pooling | "Spatial compress per frame" | 在进入 LLM 前用 bilinear interpolation 减少每个 frame 的 patches |
| Video Q-former | "Clip compressor" | 将 N frames 映射到 K learned queries 的 cross-attention bottleneck |
| VideoMME | "Video bench" | 综合 short/medium/long video benchmark，2500+ samples |

## 延伸阅读
- [Zhang et al. — Video-LLaMA (arXiv:2306.02858)](https://arxiv.org/abs/2306.02858)
- [Li et al. — VideoChat (arXiv:2305.06355)](https://arxiv.org/abs/2305.06355)
- [Lin et al. — Video-LLaVA (arXiv:2311.10122)](https://arxiv.org/abs/2311.10122)
- [Qwen Team — Qwen2.5-VL (arXiv:2502.13923)](https://arxiv.org/abs/2502.13923)
- [Lin et al. — VILA-1.5 (arXiv:2312.07533)](https://arxiv.org/abs/2312.07533)
