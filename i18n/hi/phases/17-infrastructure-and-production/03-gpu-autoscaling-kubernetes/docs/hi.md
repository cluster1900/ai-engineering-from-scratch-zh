# Kubernetes 上的 GPU ऑटोस्केलिंग  कारपेन्टर, KAI शेड्यूलर, गैंग शेड्यूलिंग

> यह तीन स्तरों पर है, एक स्तर पर नहीं है। कार्पेंट 动态供应节点(不到一分钟,比 Cluster Autoscaler 快 40%) ∙KAI शेड्यूलर 处理帮派调度、拓感知和分层队列  यह एक GPU की कमी के कारण 7 से 8 भागों के वितरण की फंसी से बच सकता हैः सात节点而等并烧钱──应用层 ऑटोस्केलर(NVIDIA Dynamo Planner, llm-d Workload Variant Autoscaler) पर आधारित है विशेष संकेत विस्तार क्षमता  队列 गहराई  केवी कैश उपयोग दर  बजाय CPU / DCGM कार्य चक्र  क्लासिक HPA 陷 में है।`DCGM_FI_DEV_GPU_UTIL`यह ड्यूटी-साइकल माप है: 100 प्रतिशत हो सकता है 10 अनुरोध, या हो सकता है 100 个.`WhenEmptyOrUnderutilized`策略, क्योंकि यह विचार प्रक्रिया के दौरान चल रहे GPU काम को समाप्त कर देगा.

**Type:** Learn
**Languages:** Python (stdlib, toy queue-depth autoscaler simulator), TypeScript
**前置要求：**चरण 17 · 02 (उपयोग मंच अर्थव्यवस्था), चरण 17 · 04 (vLLM सेवा आंतरिक)
**Time:** ~75 minutes

## 学习目标
- चित्रण तीन स्तरीय ऑटोस्केलिंग 架构 节点供给、गंग शेड्यूलिंग、应用层),并说出每一层使用的工具──
-  समझाएँ क्यों `DCGM_FI_DEV_GPU_UTIL`यह vLLM का त्रुटि HPA 信号,并说出两个替代信号(队列深度、KV कैश उपयोग दर)
-  Gang Scheduling के साथ-साथ KAI Scheduler का वर्णन करें 防止的部分 वितरण失败模式(8 个GPU में 7 个空等待) 
- कहा मिलने终止正在运行 GPU काम का कार्पेंटर समेकन 策略(`WhenEmptyOrUnderutilized`),并说明2026 के सुरक्षा विकल्प方案──

## 问题
आपके टीम ने Kubernetes पर एक LLM सेवा जारी की सेवा.`DCGM_FI_DEV_GPU_UTIL`作为信号――业务时间内服务一直卡在100%利用率――HPA 从不扩大  它已经认为你满载了――你手动增加一副本;TTFT 降落来了――HPA 仍然不扩容――这个信号在骗你――

इसके अलावा, आप उपयोग कर रहे हैं क्लस्टर ऑटोस्केलर 管理节点──凌晨2点来一个1M-Token प्रॉम्प्ट; क्लस्टर花了3分钟供应节点,请求超时──

इसके अलावा, आप एक को दो 节点 के पार करने की आवश्यकता है 8 GPU के 70B मॉडल का उपयोग करते हुए एक को तैनात करते हैं।

तीन स्तर, तीन अलग-अलग असफलता मोड──2026 वर्ष का GPU-सचेत ऑटोस्केलिंग नहीं है खुला HPA── यह है组合节点供应、गंग शेड्यूलिंग 和应用信号 ऑटोस्केलिंग──

## 概念
### परत 1  节点供给 (कार्पेन्टर)

कार्पेन्टर  निगरानी लंबित pods, और लगभग 45-60 सेकंड में आपूर्ति节点 में सेट करते हैं`NodePool`约束动态选择实例类型  यदि आपके कूप को 8 H100 की आवश्यकता होती है, और क्लस्टर में कोई मेल खाने वाला नोड नहीं होता है, तो कार्पेंटर किसी मौजूदा समूह को विस्तारित करने के बजाय सीधे एक नोड को आपूर्ति करेगा

**consolidation 陷阱**कारपेन्टर 默认的`consolidationPolicy: WhenEmptyOrUnderutilized`GPU पूल के लिए  बहुत खतरनाक है। यह चल रहे GPU 节点 को समाप्त कर देगा, इसे अधिक सस्ता और अधिक उपयुक्त आकार के उदाहरण में स्थानांतरित कर देगा।

GPU पूल की सुरक्षा सेटिंग्सः

```yaml
disruption:
  consolidationPolicy: WhenEmpty
  consolidateAfter: 1h
```

允许卡珀特 在一小时后巩固 真正空的节点,但绝不驱逐正在运行的工作──

### स्तर 2  गिरोह अनुसूची(KAI अनुसूची)

KAI Scheduler(项目原名 "Karp",后改名)处理默认 kube-scheduler 不处理的事情:

**Gang scheduling** पूर्ण या पूर्ण रहित समायोजन── 8 GPU के वितरण योग्य अनुमानक पॉड की आवश्यकता होती है, या 8 एक साथ प्रारंभ होते हैं, या एक सभी नहीं प्रारंभ होते हैं── इसके बिना, आप भाग वितरण जाल में पड़ जाएंगे:8 पॉड में 7 प्रारंभ होते हैं, अनंत समय प्रतीक्षा और जलने के लिए।

**拓扑感知** 知道哪些GPU共享 NVLink、哪些位于同一架、哪些之间有InfiniBand──并据此放置 pod──DeepSeek-V3 67B टेन्सर-समान कार्यभार 必须留在一个NVLink域内;KAI शेड्यूलर会遵守这一点──

**分层队列** प्राथमिकता एवं कोटा के साथ कई टीमें  प्रतिस्पर्धा एक GPU पूल  टीम ए की उत्पादन की तत्काल आवश्यकता केवल प्राथमिकता के नियमों के अनुसार ही है, जब केवल टीम बी के प्रशिक्षण कार्य  द्वारा संचालित किया जाएगा 

KAI 作为二级安排कर्ता与 kube-scheduler 一起部署;你通过注释 让工作负载 使用它──Ray 和 vLLM उत्पादन-स्टैक 都有集成──

### परत 3  应用层信号

**HPA 陷阱**:`DCGM_FI_DEV_GPU_UTIL`यह काम के चक्र मेट्रिक है  यह मापता है कि क्या प्रत्येक चलन के अंतराल पर GPU काम कर रहा है  100% उपयोग दर का मतलब हो सकता है 10 并发请求, या हो सकता है 100 ; कोई फर्क नहीं पड़ता, GPU व्यस्त हैं 

और भी बदतर, VLLM और इसी तरह के इंजन में KV कैश मेमोरी को पूर्व-वितरण किया जाएगा`--gpu-memory-utilization`)― एक अनुरोध के बावजूद, स्मृति उपयोग भी 90% के करीब रहता है― स्मृति आधारित एचपीए  कभी भी स्केल नहीं करता है―

**2026 年替代信号**:

- 队列深度(प्रतीक्षा पूर्ति के अनुरोध संख्या)
- KV कैश उपयोग दर (KV cache utilization rate)
- प्रत्येक प्रतिकृति का P99 TTFT(आपकी SLA 信号) 👇
- अच्छा उत्पादन (प्रत्येक सेकंड में सभी एसएलओ के अनुरोधों को पूरा करने के लिए)

एनवीआईडीए डायनामो प्लानर एवं आईएलएम-डी वर्कलोड वेरिएंट ऑटोस्केलर 会消费这些信号并扩缩复制──它们将完全取代用于LLM सेवा करने वाले HPA──

### क्या समय क्या उपयोग करने के लिए

| Scale decision | Tool |
|----------------|------|
| 添加/移除节点 | Karpenter |
| 调度 multi-GPU job | KAI Scheduler |
| 添加/移除 replica | Dynamo Planner / llm-d WVA（或基于队列深度的自定义 HPA） |
| 选择 GPU type | Karpenter NodePool |
| 抢占 low-priority | KAI Scheduler queues |

### विघटित पूर्व-पूर्ति/डिकोडिंग 会让一切更复杂

यदि आप एक विघटित प्रीफिल/डेकोड चलाना शुरू करते हैं (चरण 17 · 17) तो आपके पास दो प्रकार के पॉड होंगे, और उनमें अलग-अलग स्केलिंग ट्रिगर होंगे: पूर्वाभरण पॉड  लाइन लाइन लाइन गहराई विस्तार क्षमता पर आधारित, डीकोड पॉड  केवी कैश दबाव पर आधारित  विस्तार容量  विस्तार容量 llm-d उन्हें प्रति भूमिका एचपीए के स्वतंत्र के साथ उजागर करने के लिए होगा`Services`️ एक अलग HPA को दोनों के सामने रखने की कोशिश न करें

### यहाँ भी बहुत महत्वपूर्ण है ठंड शुरू

शीत प्रारंभ में कमी करना (Fase 17 · 10) है एक बिंदु जो समय को उपयोगकर्ता को देर से देखने में बदल देता है।`min_workers=1`), या मॉडल शैली की चेकपोइंटिंग का प्रयोग

### आप याद रखना चाहिए कि संख्या

- कार्पेन्टर 节点 आपूर्ति: लगभग 45-60s, Cluster Autoscaler के मुकाबले लगभग 90-120s ((GPU 节点) 
- केएआई अनुसूचक  रोक भाग वितरण अपव्यय  7 से 8 陷──
- `DCGM_FI_DEV_GPU_UTIL`作为 HPA 信号:坏掉的; उपयोग队列深度或 KV उपयोग दर。
- कारपेंटर `WhenEmptyOrUnderutilized`:终止正在运行GPU工作──对推断使用 `WhenEmpty + consolidateAfter: 1h`


```figure
autoscaling
```

## इसका उपयोग करें
`code/main.py`में फटते GPU कार्यभार 上模拟一个三层的自动扩展器──比较天真的HPA( कर्तव्य चक्र) 、排列-深度 HPA 和 KAI-गँग-अनुसूचित स्केलिंग──报告未满足请求、idle-GPU 分钟数和复合分数──

## 交付 यह
本课会生成 `outputs/skill-gpu-autoscaler-plan.md`                                                                                                                                                                                                                                                              

## अभ्यास
1. 运行 `code/main.py`️ काम के बोझ के बीच, निष्क्रिय ड्यूटी चक्र HPA खो देगा कतार गहराई HPA ️कौन से अनुरोधों को पकड़ सकता है?
2. H100 SXM5 पर सेवा करने के लिए Llama 3.3 70B FP8 के क्लस्टर  डिजाइन कार्पेंटर नोडपूल 指定`capacity-type``disruption.consolidationPolicy``consolidateAfter`, और एक गैर-जीपीयू कार्यभार  इन नोड्स पर टैंक को समायोजित करने में असमर्थ 
3. GPU उपलब्ध है लेकिन pod नियमित कर सकते हैं.   यह कारपेन्टर  क्यूब-अनुसूचक है, या KAI अनुसूचक के लिए एक समस्या है? कौन से मीट्रिक न पुष्टि कर सकते हैं?
4. ⇒ विघटित पूर्वपूर्ति पॉड ⇒ चयन एक ऑटोस्केलिंग 信号,并为 डिकोड पॉड ⇒ चयन एक और अलग संकेत──说明两者理由──
5. 计算 `WhenEmptyOrUnderutilized`एक 24x7 उत्पादन सेवा पर लागत में समेकनः इस सेवा में प्रति दिन औसतन 60 बार अनुरोध-बंद घटना होती है, तथा P99 TTFT > 10s

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Karpenter | "the node provisioner" | Kubernetes 节点 autoscaler；亚分钟级供给 |
| Cluster Autoscaler | "the old scaler" | Kubernetes 节点 autoscaler 的前身；更慢，基于 group |
| KAI Scheduler | "the GPU scheduler" | 用于 gang + topology + queues 的 secondary scheduler |
| Gang scheduling | "all or nothing" | 原子化调度 N 个 pod，或全部延后 |
| Topology awareness | "rack-aware" | 基于 NVLink/IB/rack placement 放置 pod |
| `DCGM_FI_DEV_GPU_UTIL` | "GPU utilization" | Duty-cycle metric；不是 LLM 的 scaling signal |
| Queue depth | "waiting requests" | 对 prefill-bound scaling 正确的 HPA 信号 |
| KV cache utilization | "memory pressure" | 对 decode-bound scaling 正确的 HPA 信号 |
| Consolidation | "Karpenter consolidation" | 终止节点以迁移到更便宜的 instance type |
| `WhenEmpty + 1h` | "safe consolidation" | 不驱逐正在运行 GPU job 的策略 |

## 延伸阅读
- [KAI Scheduler GitHub](https://github.com/kai-scheduler/KAI-Scheduler) डिजाइन दस्तावेज एवं विन्यास उदाहरणों
- [Karpenter Disruption Controls](https://karpenter.sh/docs/concepts/disruption/) समेकन नीति 语义和 GPU- सुरक्षित 默认值──
- [NVIDIA — Disaggregated LLM Inference on Kubernetes](https://developer.nvidia.com/blog/deploying-disaggregated-llm-inference-workloads-on-kubernetes/) डायनामो प्लानर स्केलिंग सिग्नल
- [Ray docs — KAI Scheduler for RayClusters](https://docs.ray.io/en/latest/cluster/kubernetes/k8s-ecosystem/kai-scheduler.html) रे 集成模式──
- [AWS EKS Compute and Autoscaling Best Practices](https://docs.aws.amazon.com/eks/latest/best-practices/aiml-compute.html) प्रबंधित-कुबेरनेट्स-विशिष्ट मार्गदर्शन
- [llm-d GitHub](https://github.com/llm-d/llm-d) वर्कलोड वेरिएंट ऑटोस्केलर 设计。
