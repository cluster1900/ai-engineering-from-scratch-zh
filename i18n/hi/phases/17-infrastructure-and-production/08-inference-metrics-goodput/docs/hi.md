# इन्फरेंस मेट्रिक्स  TTFT、TPOT、ITL、Goodput、P99

> 五个指标决定一次推断部署 是否正常工作──TTFT 是预填 加队加网络──TPOT(经常被报告为ITL,但各工具对ITL 是否计入第一代令牌 看法不一) 是每个令牌的内存-绑定解码 成本──端到端延迟 是TTFT加上TPOT 乘以输出长度──通过输出是整个机队 聚合后每秒的令牌 数――但对产品真正重要的是好的输出:同时满足每个SLO请求的比例下面──在好输出中高出的高出中意味着正在处理中无法按时到达用户的令牌──2026年TRT-LLM 上面 Llama-3.1B-Instruct 的参考数字:中低TT,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中低T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T,中T

**Type:** 学习
**Languages:** Python（stdlib，玩具版 percentile calculator 和 goodput reporter）, TypeScript
**Prerequisites:** Phase 17 · 04（vLLM Serving Internals）
**Time:** 约 60 分钟

## 学习目标
- 精确定义 TTFT、TPOT、ITL、E2E、 throughput 和 goodput,并指出每个指标测量组件──
-  व्याख्या क्यों LLM सेवा के लिए गलत आंकड़े हैं, तथा कैसे P50/P90/P99 पढ़ना है
- 构建一个SLO बहु-प्रतिबंध (उदाहरण के लिए TTFT<500 ms AND TPOT<15 ms AND E2E<2 s),并据此计算好put──
- दो समान समय पर चल रहे TPOT के प्रति निर्णय लेने वाले बेन्चमार्क उपकरण को स्पष्ट करना,并解释原因──

## 问题
 हमारे माध्यम से प्रति सेकंड 15,000 टोकन है那又怎么样? यदि 40% अनुरोध के अंत तक 2 सेकंड से अधिक है, तो उपयोगकर्ता ने सत्र छोड़ दिया है केवल माध्यम से नहीं बता सकता है कि उत्पाद सामान्य रूप से काम करता है

इन्फेरेंस में कई लटेंसी 轴, प्रत्येक轴 के विफलता तरीके होते हैं अलग-अलग। पूर्वावलोकन गणना-सीमित है,并随即 लंबाई 扩展。 डिकोड मेमोरी-सीमित है,并随批量 扩展。 कतार देरी ऑपरेशनल समस्या है。 नेटवर्क भौतिक-दूरी समस्या है。 आपको प्रत्येक सूचक के लिए अलग-अलग संकेतकों का उपयोग करने की आवश्यकता है, आपको प्रतिशतलों की आवश्यकता है, और आपको एक एकल के समग्र की आवश्यकता है ताकि यह समझाया जा सके कि क्या उपयोगकर्ता को अपेक्षित परिणाम प्राप्त हुआ है, यह अच्छी बात है。

## 概念
### TTFT  समय पहले टोकन के लिए

`TTFT = queue_time + network_request + prefill_time`

जब प्रम्प्ट 很长时,预填 占主导── H100 上运行的 Llama-3.3-70B FP8 में, एक 32k प्रम्प्ट 需要约800 ms का शुद्ध पूर्वभरण──排列时间是负载下调度行为──网络请求是包含TLS的电线时间──TTFT是用户在任何内容流 返回之前看到的延迟──

### TPOT / ITL  इंटर-टोकन लटेंसी

एक ही मात्रा में कई नाम हैं।`TPOT`(आउटपुट टोकन प्रति समय)`ITL`(इंटर-टोकन लटेंसी)`decode latency per token`यह पहला टोकन है, इसके बाद, लगातार स्ट्रीम टोकन के बीच का समय है।

`TPOT = (decode_forward_time + scheduler_overhead) / tokens_produced`

एक साथ एक साथ टुकड़ा टुकड़ा prefill के Llama-3.3-70B H100 स्टैक ऊपर, TPOT औसत 为 7 ms── कोई टुकड़ा prefill 时,当相邻序列 正在执行长 prefill, TPOT可能spike到50 ms──关注 P99,而不是 mean──

### E2E विलंबता

`E2E = TTFT + TPOT * output_tokens + network_response`

对于长输出(>500 टोकन),E2E द्वारा TPOT 主导──对于带长提示的短输出,E2E द्वारा TTFT 主导── रिपोर्ट按输出长度分组的E2E──

### पारगमन

`throughput = total_output_tokens / elapsed_time`

聚合指标── बताओ फ्लीट की दक्षता── बताओ नहीं एक अनुरोध की स्वास्थ्य स्थिति──

### अच्छाई  तुम वास्तव में चिंता का संकेत

`goodput = fraction of requests meeting (TTFT <= a) AND (TPOT <= b) AND (E2E <= c)`

SLO एक बहु-प्रतिबंध है। केवल प्रत्येक प्रतिबन्ध को पूरा किया जाता है, एक अनुरोध केवल good🏼 अच्छाई यही अनुपात है। कुछ लेख और डैशबोर्ड  अच्छाई को रिपोर्ट करते हैं  दर के लिए रिपोर्ट करेंः प्रत्येक SLO के प्रति सेकंड अनुरोधों को पूरा करें संख्याएँ  अनुपात को अनुरोध दर में गुणा करें 即可换算── 60% अच्छाई में नीचे का उच्च उत्पादन विफल हो जाता है। लक्ष्य कम उत्पादन है नीचे का 99% अच्छाई तक पहुंचना है।

2026 तक,goodput मुल्परफ इन्फरेंस v6.0 प्रस्तुतियों के साथ-साथ एआई प्लेटफॉर्म प्रदाताओं इनसाइड एसएलए ट्रैकिंग में उपयोग के लिए सूचक बन गया है।

### क्यों मतलब है गलत आंकड़ा

LLM लटेंसी वितरण सही है। एक डिकोड बैच में, यदि एक लंबी पूर्वपूर्ति का एक पड़ोसी अनुरोध है, तो हो सकता है कि 500 टोकन का TPOT लगभग 7 ms है, जबकि 20 टोकन का TPOT लगभग 60 ms है।

始终报告三元组(P50、P90、P99) ️ उपयोगकर्ता अनुभव के लिए, P99 ️ केवल एक अनुकूलन सूचक है️

### संदर्भ संख्या  TRT-LLM 上的 लामा-3.1-8B-इंस्ट्रक्ट,2026

- औसत TTFT: 162 ms
- औसत TPOT: 7.33 ms
- औसत E2E: 1,093 ms
- P99 TPOT: 取决于碎片-prefill कॉन्फ़िगरेशन, आमतौर पर 10-25 ms के बीच परिवर्तन।

ये NVIDIA द्वारा जारी किए गए संदर्भ बिंदु हैं। वे मॉडल आकार के साथ होते हैं।

### माप जाल

2026 के दौरान एक ही समय में चलाने वाले दो सबसे आम इस्तेमाल किए जाने वाले बेंचमार्क उपकरण TPOT के लिए अलग-अलग परिणाम देंगेः

- **NVIDIA GenAI-Perf**: में ITL 计算中排除 TTFT──ITL 开始──
- **LLMPerf**: समाहित TTFT──ITL  से टोकन 1 开始──

 एक TTFT के लिए 500 ms ∙ 100 आउटपुट टोकन ∙ कुल डिकोड के लिए 700 ms                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    `ITL = 700/99 = 7.07 ms`,LLMPerf  रिपोर्ट `ITL = 1200/100 = 12.00 ms`️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️ ️  ️   ️ ️  ️ ️ ️ ️ ️ ️     ️  ️ ️   ️  ️   ️                                              

始终说明使用了哪个工具──始终发布定义──

### एसएलओ का निर्माण

उपभोक्ताओं के लिए 2026 साल के 70B चैट मॉडल का उचित SLO:

- TTFT P99 <= 800 ms。
- TPOT P99 <= 25 ms。
- < 300-टोकन 输出,E2E P99 <= 3 सेकंड
- अच्छा उत्पादन लक्ष्य >= 99%

उद्यम एसएलओ TTFT को 200-400 ms तक संरेखित करेंगे और E2E को बढ़ाएंगे।

### मापने का तरीका

- 运行真流量或逼真合成(LLMPerf 使用 `--mean-input-tokens 800 --stddev-input-tokens 300 --mean-output-tokens 150`)。
- बेंचमार्क रन का लक्ष्य 2x पीक समवर्ती है।
- 运行 30-50 बार पुनरावृत्ति,对合并样本取百分比──
- 发布时包含工具名称、工具版本、模型、 हार्डवेयर、竞争、 त्वरित वितरण──


```figure
throughput-latency
```

## इसका उपयोग करें
`code/main.py`यह एक खेल उपकरण संस्करण गुडपुट कैलकुलेटर है। यह सिंथेटिक लेटेंसी वितरण उत्पन्न करता है, एसएलओ लागू करता है, और गुडपुट का गणना करता है। यह भी एक ही निशान दिखाता है।

[Inside an LLM Serving GPU](https://aiengineeringfromscratch.com/inside-an-llm-serving-gpu?users=1)机器显示NVIDIA L4 पर प्रत्येक आउटपुट टोकन का समय किससे आया। एक बार डिकोड करने के लिए एक चरण में 16.41 GB का वजन पढ़ने के लिए, 300 GB / s में कम से कम 54.7 ms की आवश्यकता होती है, जबकि वास्तविकता यह चरण 60.16 ms का समय लेता है।

## 交付 यह
本课会生成 `outputs/skill-slo-goodput-gate.md` एक कार्यभार और SLO निर्धारित करने के लिए, यह एक उपयोगी CI/CD बेंचमार्क नुस्खा उत्पन्न करेगा, अच्छा उत्पादन के साथ, न कि आउटपुट के साथ, गेट तैनाती के साथ

## अभ्यास
1. 运行 `code/main.py`️ उत्पादन के साथ 1% पूंछ की नोक का वितरण️ जब आप P99 TPOT 30 ms 收紧 से 15 ms 时, अच्छा उत्पादन 如何变化?
2. 某 विक्रेता 引用Llama 3.3 70B H100 上 15,000 tok/s──在相信之前,应提出哪三个问题?
3. क्यों टुकड़े टुकड़े प्रीफिल P99 TPOT को संरक्षित कर सकता है, लेकिन TPOT का मतलब नहीं बचा सकता है?
4. आवाज सहायक  निर्माण एक उपभोक्ता SLO(पहला टोकन है सुना जाता है, बजाय पढ़ा जाता है) ◊ कौन सा संकेत उपयोगकर्ता के लिए सबसे अधिक दिखाई देता है?
5. 阅读LLMPerf README 和 GenAI-Perf डॉक्स──找到另外三个这些工具定义不一致的指标──

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| TTFT | “time to first token” | Queue + network + prefill；在长 prompts 下由 prefill 主导 |
| TPOT | “time per output token” | 首个 Token 之后每个 Token 的 memory-bound decode 成本 |
| ITL | “inter-token latency” | 在大多数工具中与 TPOT 相同（不是全部，见 GenAI-Perf） |
| E2E | “end to end” | TTFT + TPOT * output_len；再加上 response-side network |
| Throughput | “tok/s” | Fleet efficiency；没有 latency percentiles 时没有意义 |
| Goodput | “SLO-met rate” | 同时满足每个 SLO constraint 的请求比例 |
| P99 | “tail” | 百分之一最差情形 latency；用户体验指标 |
| SLO multi-constraint | “the joint” | 三个 latency bounds 的 AND；只要违反任意一个，请求就失败 |
| GenAI-Perf vs LLMPerf | “the tool trap” | 工具对 ITL 是否包含 TTFT 的定义不一致 |

## 延伸阅读
- [NVIDIA NIM — LLM Benchmarking Metrics](https://docs.nvidia.com/nim/benchmarking/llm/latest/metrics.html) TTFT、ITL、TPOT का अधिकार परिभाषा。
- [Anyscale — LLM Serving Benchmarking Metrics](https://docs.anyscale.com/llm/serving/benchmarking/metrics) 替代定义与测量 नुस्खा──
- [BentoML — LLM Inference Metrics](https://bentoml.com/llm/inference-optimization/llm-inference-metrics) वास्तविक तैनाती  上的应用测量──
- [LLMPerf](https://github.com/ray-project/llmperf)  रे के ओपन सोर्स बेंचमार्क पर आधारित है
- [GenAI-Perf](https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/client/src/c++/perf_analyzer/genai-perf/README.html) NVIDIA का बेंचमार्क टूल。
- [MLPerf Inference](https://mlcommons.org/benchmarks/inference-datacenter/) उद्योग द्वारा स्वीकृत  अच्छा प्रदर्शन के आधार पर बेंचमार्क
