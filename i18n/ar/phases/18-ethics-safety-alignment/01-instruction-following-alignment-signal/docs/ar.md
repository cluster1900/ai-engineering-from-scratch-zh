# إشارة التنظيم

> بعد كل انتقاد من RLHF كانوا ضد هذا النظام الأساسي. في دراسة ضغط التكيفية  كيفية تحويل وكيل  قبل ذلك، يجب أن ننظر أولا إلى هذا النظام الأساسي.

**Type:** Learn
**Languages:** Python (stdlib, toy three-stage pipeline), TypeScript
**Prerequisites:** Phase 10 · 06 (SFT), Phase 10 · 07 (RLHF), Phase 10 · 08 (DPO)
**Time:** ~45 分钟

## أهداف التعلم

- وفقًا للخطوط الثلاثة من خط الأنابيب، وفقًا لخسارة استخدام كل مرحلة.
-  شرح لماذا 1.3B النموذج المنسق للتعليمات في تقييم تفضيلات الإنسان 中击败原始 175B GPT-3──
- شرح المرحلة الثالثة من عقوبة KL في منع ما، ولماذا تحذيرها سوف تتراجع إلى سلوك البحث عن الوضع.
- وصف ضريبة التنحي، وكذلك Ouyang et al.

## المشكلة

نموذجات اللغة المتدربة مسبقا سوف تزيد من النصوص على شبكة الإنترنت.

كل مختبر صارم يستخدم لاصلاح هذه المشكلة هو تفضيل البشر. اثنين من الإكمالات. تسليم للمقيّم. المقيّم. اختيار أفضل واحدة. نموذج الجوائز. تعلم هذا المقيّم. ثم حلقة RL. وضع سياسة.

## المفهوم

### المرحلة الأولى: التأقلم المراقب (SFT)

جمع أزواج الاستجابة السريعة، والرد منها هو محتوى كتب بواسطة شخص جيد النية.

SFT عطيك شيء: النموذج الآن سوف يجيب على السؤال، بدلا من الاستمرار في إضافة كل السؤال.

### المرحلة الثانية: نموذج الجائزة (RM)

لكل طلب، من نموذج SFT 采样 K 个 تکمیلات。Labeler على ترتيبها。 تدريب نموذج مكافأة، لعدد الإجابة السريعة المترتبة على أي زوج 打分، حتى بالنسبة `y_w`تم إختيارها`y_l`أزواج:

```math
L_{\text{RM}} = -\log \sigma\big(r(x, y_w) - r(x, y_l)\big)
```

هذا هو فقدان تفضيل برادلي تيري بالتزاوج.

نماذج مكافأة 很小:6B 足足服务 175B تعليماتGPT──它们 أيضاً ضعيفة، مقال في القسم 5 节

### المرحلة الثالثة: المشاركة في المشاركة مع عقوبة KL

حدد الهدف:

```math
J(\pi) = \mathbb{E}_{x \sim D,\, y \sim \pi(\cdot \mid x)} \big[ r(x, y) \big] - \beta \, \mathrm{KL}\big(\pi(\cdot \mid x) \,\|\, \pi_{\text{SFT}}(\cdot \mid x)\big)
```

استخدام PPO أقصى تعبير`pi`لن يلتف عن سياسة SFT 太远── بدونها، سوف يجد Optimizer أمثلة معادلة، أي في RM أسفل النتيجة عالية جدا، السبب ليس البشر حقا يفضلونها، ولكن RM لم يرىها──

معدل KL `beta`هو RLHF أهم المعيار المفرط.

### ضريبة التحالف

بعد RLHF ، فإن النموذج يتحسن تفضيل البشر ، ولكن في المعايير القياسية ((SQuAD、HellaSwag、DROP) على الابتعاد.

```math
J_{\text{ptx}}(\pi) = J(\pi) + \gamma \, \mathbb{E}_{x \sim D_{\text{pretrain}}} \big[ \log \pi(x) \big]
```

أصبح PPO-ptx  أصبح الممارسة القياسية.

### النتيجة

واحد 1.3B InstructGPT(SFT + RM + PPO-ptx) من قبل المسمّعين  prefer prefer prefer prefer preference over 175B base GPT-3, نسبة حوالي 70%── في طلبات الاختبار الخفية من حركة الإنتاج فوق، فإن هذه الفجوة ستزداد── من هذا الرقم يمكن القراءة على شيئين:

1. التوجه هو مع القدرة مختلفة عن المحور. النموذج 175B لديه قدرة أقوى. النموذج 1.3B لديه مزيد من التوجه.
2. طابق القدرة من النموذج الأساسي يقرر. لا يمكنك أن تمر من خلال RLHF.

### لماذا هذه المرحلة 18

后续课程中的每个批评:奖励黑客(درس 2、DPO(درس 3、心理病症(درس 4、CAI(درس 5)、睡眠代理(درس 7)、排列假冒(درس 9),都在反对这一条的某部分.


```figure
al-instruct-pipeline
```

## استخدمها

`code/main.py`في بيانات تفضيل اللعبة 上模拟三个阶段。البساس سياسة هو واحد في الإجراءات {أ، ب، ج} فوق العملة المتحيزة。 المرحلة 1 SFT في 200 طلبات 上模拟标签器行动。 المرحلة 2 من 500 个 ترتيبات متزايدة 拟合布拉德利-تيري جائزة نموذج。 المرحلة 3 运行 تحديث PPO مبسط،并带有到 SFT سياسة مكافأة KL عقوبة──يمكنك مشاهدة ارتفاع KL الانحراف 变大、 تحرك السياسة، ويمكنك أيضا إغلاق KL المدة، انظر الاختراق في 50 步骤 تحديث مكافأة داخل ظهور──

يجب أن نلاحظ المحتوى:

- `beta = 0.1`مع`beta = 0.0`أسفل مسار مكافأة
- خطوات التدريب$\mathrm{KL}(\pi \Vert \pi_{\text{SFT}})$.
- تقسيم العمل النهائي مقارنة مع تفضيلات المُصنّف

## أرسله

本课产出 `outputs/skill-instructgpt-explainer.md` تحديد وصف خط أنابيب RLHF أو ملخص ورقية، فإنه سوف يحدد أي من المراحل الثلاثة تم تعديلها، وما هو الخسارة التي تستخدمها كل مرحلة، وكذلك ما إذا كان هناك عقوبة KL أو منظمة مساوية.

## التمارين

1. 运行 `code/main.py` إعداد`beta = 0.0`, تقرير 200 خطوة PPO 后的行动分布──用一段话解释模式寻找行为──

2. 修改奖励模型,让行动B有 +0.5偏见(模拟奖励 bug)。用 `beta = 0.1`هل منع السياسة من استخدام هذا التحيز؟`beta`هل تبدأ الاستغلال؟

3. 阅读 Ouyang et al.(arXiv:2203.02155) الشكل 1── من خلال运行 PPO 1、5、20、100 خطوات،并测量相对 SFT النموذج من الاختيارات،复现标签者-فضلية منحنى──

4. مقال القسم 4.3  تقرير 1.3B تعليمGPT  هزيمة 175B GPT-3 نسبة حوالي 70%  لماذا هذا النسبة في طلبات الإنتاج الخفية 上会高于标签者 自己的提示?

5. في نفس البيانات المفضلة، فوق، ضع خسارة PPO بدلاً من DPO ((مرحلة 10 · 08)。 مقارنة الانحراف النهائي للسياسة (((إلى KL SFT) والمكافأة النهائية。 في مكافأة مطابقة ، أي طريقة تنحرف أبعد؟

## الشروط الرئيسية

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| SFT | “instruction tuning” | Stage 1：在 prompt-response pairs 上用 cross-entropy fine-tune |
| Reward model | “the RM” | 在 (prompt, response) 上的 scalar regressor，使用 Bradley-Terry 在 pairwise labels 上训练 |
| Bradley-Terry | “pairwise preference loss” | $-\log \sigma(r_w - r_l)$；把 pairwise ranking 约简为 binary classification |
| KL penalty | “the regularizer” | `beta * KL(pi \|\| pi_SFT)` — 让 RL policy 保持接近 SFT anchor |
| PPO-ptx | “PPO with pretraining mix” | 向 PPO objective 加入一部分 pre-training log-likelihood，用来抵消 alignment tax |
| Alignment tax | “the RLHF regression” | RLHF 之后，在 RLHF 未针对的标准 benchmarks 上下降 |
| Labeler preference | “the ground truth” | human rankings 的样本；RM 是它的 statistical proxy，而不是 “human values” 的 proxy |

## المزيد من القراءة

- [Ouyang et al. — Training language models to follow instructions with human feedback (arXiv:2203.02155)](https://arxiv.org/abs/2203.02155) تعليم ورق GPT، أيضا بعد كل خط أنابيب RLHF
- [Stiennon et al. — Learning to summarize from human feedback (arXiv:2009.01325)](https://arxiv.org/abs/2009.01325) RLHF-for-summary                                                                                                                                                                                                                                                         
- [Christiano et al. — Deep reinforcement learning from human preferences (arXiv:1706.03741)](https://arxiv.org/abs/1706.03741) صيغة RL القائمة على التفضيلات
- [Bai et al. — Training a Helpful and Harmless Assistant with RLHF (arXiv:2204.05862)](https://arxiv.org/abs/2204.05862) تمديد HH للخط أنبوب InstructGPT
