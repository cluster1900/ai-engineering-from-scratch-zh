# Prefix-Cache Serving  RadixAttention 与 KV 复用

> Để xem KV cache  như là lưu trữ trong cây gốc ¦ một loại ¦ có thể sử dụng được tài nguyên, cách điều chỉnh cũng sẽ thay đổi theo: khác với vLLM 默认的FCFS(lần đầu tiên đến, lần đầu tiên phục vụ) chiến lược, cache-awareness scheduler 会优先处理有更长共享预fix请求本质上是深度第一射线穿越,让热分支保持留在HBM中。SGLang là xung quanh ý tưởng này xây dựng引擎推理,不过它厂出默认的调度策略同样是`fcfs`, kích hoạt                                                                                                                                                                                                                                                              `--schedule-policy lpm`(According to SGLang v1.0.0 验证,2026 年 12 月) ⋅ bài luận của mình trên các nhiệm vụ基准 khác nhau so với năm 2023 hệ thống基线 đạt được tăng trưởng dung lượng cao nhất 6,4x, tỷ lệ hit cache từ 50% đến 99% ⋅ theo tài liệu chính thức của SGLang, hoạt động của nó trên hơn 400,000 khối GPU trên.

**Type:** Learn
**Languages:** Python (stdlib, toy radix-tree cache + cache-aware scheduler), TypeScript
**前置要求：**Giai đoạn 17 · 04 (vLLM Serving Internals), Giai đoạn 14 (Agentic RAG)
**Time:** ~75 minutes

## Học mục tiêu
- 画出 RadixFattention:prefixes 如何存储在radix树中,以及KV blocks 如何在根根于同一分支的序列 之间共享──
- 解释 lập trình lưu trữ cache, cũng như tại sao FCFS không phù hợp với giao thông cao cấp.
- 给定 tiền tố- cache hit rate 和 prompt length distribution, tính toán một số tải trọng công việc dự kiến tăng tốc.
- Nói ra để 6.4x số này thực sự xuất hiện ư không phải là lỗi thu nhập kỷ luật đơn giản.

## 问题
没有前缓存的服务引擎将每个请求的提示当作不透明整体――即使5000 RAG 请求都用同一个2000-Token系统提示加上同一个检索序言开头,它也将对这2000-Token前缓存进行5000次,让 GPU 一次又做同样工作――这是2023 SGLang 论文发表时开源推理引擎的现状――vLLM v0.4.0(2024年3月) 已支持自动前缓存,目前版本的vLLM对支持的模型默认启动该特性――

观察结论是:agentic 和 RAG workloads 中的提示 几乎总是共享长久的预写. 系统提示,工具方案,几次举例,检索头条,对话历史,全都会在请求之间重复.

RadixAttention chính là làm như vậy. Các mã thông báo được chỉ dẫn vào cây gốc; mỗi nút có chuỗi mã thông báo từ gốc đến node trên đường đi đối với các khối KV tương ứng.

挑战 nằm trong lập trình. Nếu hai yêu cầu chia sẻ 2000 Token prefix, và yêu cầu thứ ba chỉ chia sẻ 200 Token trong số đó, bạn sẽ muốn đặt hai yêu cầu chia sẻ dài cùng nhau, để cho phép prefix dài 留在HBM.

## 概念
### 作为 KV index 的根树

cây radix(tried nhỏ gọn) lưu trữ chuỗi token。 mỗi nút 拥有一个 Token range, cũng như cho phạm vi này 计算出的 KV khối。Children 会把序列 扩展一个或多个 Token。

```text
root
 |- "You are a helpful assistant..."  (2,000 tokens, 124 KV blocks)
      |- "Context: <doc A>..."        (500 tokens, 31 blocks)
           |- "Question: Alice..."    (80 tokens, 5 blocks)
           |- "Question: Bob..."      (95 tokens, 6 blocks)
      |- "Context: <doc B>..."        (520 tokens, 33 blocks)
```

Một yêu cầu mới với hệ thống yêu cầu + "Context: <doc A>" + "Question: Carol" 进来──调度器遍历:system prefix 匹配(复用124 khối),doc-A branch 匹配(复用31 khối), sau đó chỉ để "Question: Carol" phân chia các khối tươi(4 khối)──Tốc phí dự kiến: 4 khối của New Token──没有这棵树:160 khối──预填省约 ~40x──

### Lịch trình lưu trữ

Nếu cache không ngừng churn, dựa trên cây radix của tái sử dụng là không có ý nghĩa.

1. **Depth-first dispatch**◊ Từ hàng trong queue chọn 下一个请求时, ưu tiên chọn với hiện tại đang chạy đặt 根根于同一分支的请求──这将让热分支保持结──
2. **Branch level 的 LRU，而不是 block level 的 LRU**◊驱逐整条枝 (từ lá ngắn nhất được sử dụng 开始), thay vì các khối riêng biệt, hình dạng cache 才与基根形匹配──

FCFS 违反这两点――共享2000 Token请求排在共享50 Token请求后面, sau đó 2.000-Token chi nhánh bị trục xuất, để chứa50 Token 那个请求――

### Bạn nên nhớ được điểm chuẩn số

Ngoài bài viết cuối cùng, các dữ liệu sau đây đều có nguồn gốc từ SGLang 论文 ((arXiv:2312.07104), được đo lường là tương đối với kết quả của hệ thống đường sắt năm 2023:

- Trong bài luận bao gồm nhiệm vụ (trong nhiệm vụ của nhân viên kiểm soát, lập luận, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, lập trình, và lập trình, và lập trình, và lập trình, và lập trình, và lập trình, và lập trình, và lập trình, và lập trình, và lập trình, và lập trình, và lập trình, và lập trình, và lập trình, có thể hiện có thể hiện có thể có thể có thể có thể có thể có thể có thể có thể có được được được.
- Tỷ lệ hit cache trên các nhiệm vụ cơ sở này là 50% đến 99%.
- Trong Chatbot Arena trong vòng một tháng trong dịch vụ trực tuyến: LLaVA-NeXT-34B tỷ lệ sống lên đến 52,4%, Vicuna-33B đạt 74,1%, khiến Vicuna-33B đầu tiên Token 延迟 trung bình giảm 1,7x.
- So với phiên bản vLLM hiện tại, không có một số lượng cơ sở đáng nhớ.
- Theo SGLang 文档(2026 年 12 月查阅), đã có hơn 400.000 khối GPU 运行 SGLang。

### đặt hàng 陷

Để có được lợi ích của cấp độ này, điều kiện là giữ nguyên đơn đặt hàng mẫu nhanh nhất. Nếu khách hàng của bạn trong một số yêu cầu tạo ra các yêu cầu`[system, tools, context, history, question]`, trong một số yêu cầu khác tạo ra`[system, context, tools, history, question]`,tree 就找不到共享前── đối với loài người trông giống như những thứ được chia sẻ, đối với cây gốc là hai chuỗi khác nhau──

工程师的杆:你的提示模板就是缓存键──固定顺序──把所有不可变的内容(系统、工具、方案) đặt trước面──然后放回收文本──最后放用户问题──不要把动态内容 交错插入前──

Các thí nghiệm tiêu hủy trong bài viết đã giải thích lý do: tỷ lệ hit cache cao hơn sẽ mang lại kích thước lô hiệu quả lớn hơn, dung lượng cao hơn và chậm trễ thấp hơn (xố 8):

Một trường hợp công khai: ProjectDiscovery 发文称, chỉ bằng cách chuyển động nội dung chuyển ra dự trữ trước, tỷ lệ hit cache triển khai của nó tăng từ 7% lên 74%── đây là dữ liệu của công ty đối với báo cáo lưu lượng riêng của mình, không phải là kết quả thực tế của chương trình này──

### RadixAttention 赢在哪里,输在哪里

Chiến thắng:
- RAG ((những câu hỏi khác nhau trong câu hỏi này)
- Các đại lý (sự hình thức công cụ, biến đổi truy vấn)
- 带长 hệ thống nhanh chóng của trò chuyện.
- 具有重复 tiền đề của tiếng nói / thị giác tải trọng làm việc:.

Losses( không có prefix chia sẻ có thể sử dụng):
- Sử dụng các lời nhắc độc đáo của một lần chụp thế hệ mã hoàn thành không có hệ thống nhắc mở trò chuyện)。
- Mỗi yêu cầu đều đưa nội dung độc đáo 交错插入 tiền tố động của các yêu cầu.

### Tại sao đây là vấn đề lập trình viên, không chỉ là vấn đề hạt nhân

Bạn có thể thực hiện KV tái sử dụng thành một thủ thuật hạt nhân。SGLang của洞见是, chỉ khi điều chỉnh máy làm cho phân nhánh nóng 保持 resident 时,reuse 才会有收益。 một đơn giản 可用就复用策略会在混合负载下让缓存 churn。radix-tree-indexed scheduler 才是把核心 thủ thuật 转化为生产级收益的关键。

### Sự tương tác với vLLM

Hai hệ thống này không phải là mối quan hệ cạnh tranh nghiêm ngặt, và cả hai đều hỗ trợ dự trữ trước.`--enable-prefix-caching`引入自动预写缓存; trong phiên bản hiện tại,只要模型支持即默认开启(按 v0.34.0 验证,2026 年 11 月;`--no-enable-prefix-caching`可将其关闭) ・Trong các thiết kế khác nhau: vLLM sẽ phân phối mỗi khối KV với tất cả các khối trước đó của nó, lặp lại sử dụng nhanh chóng 开头最长的一段完整块;`--schedule-policy`Cũng vậy.`fcfs`(按 v1.0.0 验证,2026 年 12 月),`--schedule-policy lpm`会按最长共享前调度请求── Đối với việc sử dụng lại các khối lượng công việc chủ yếu do tiền tố, khuyến nghị sử dụng ưu tiên `--schedule-policy lpm`测试 SGLang; đối với các mô hình không có tiền tố mạnh mẽ, vLLM thường là lựa chọn cố định thường xuyên.


```figure
roofline
```

## Sử dụng nó
`code/main.py`实现 một toy radix-tree KV cache, cũng như một bộ lập trình có hai chiến lược:FCFS và cache-aware. Nó sẽ cho phép cùng một tải trọng làm việc phân biệt thông qua hai hoạt động, báo cáo tỷ lệ hit prefix-cache và thông qua delta.

- [Inside an LLM Serving GPU](https://aiengineeringfromscratch.com/inside-an-llm-serving-gpu?workload=shared&shared=4096)Máy trình bày bộ nhớ cache radix trong một lần thực sự chạy L4  Bốn nhóm mỗi nhóm có một lệnh hệ thống có mã số 4,096 token Một nhóm yêu cầu đầu tiên sẽ tính toán lệnh đó miễn là lệnh này vẫn còn trong bộ nhớ cache, yêu cầu tiếp theo của bộ này chỉ cần tính toán các vấn đề 128 token Bắt bộ nhớ cache radix, bạn có thể thấy số lượng trung bình của thời gian từ 479 ms thành 14,706 ms

## 交付 nó
本课会生成 `outputs/skill-radix-scheduler-advisor.md` Đưa ra mô tả tải trọng công việc (quantify) (quantify) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích) (giải thích)

## 练习
1. 运行 `code/main.py`◊ Trong cùng một khối lượng công việc 上比较 FCFS 和 cache-aware──delta từ đâu đến, là tiết kiệm prefill ‧ tiết kiệm decode, hay trì hoãn hàng?
2. 修改 workload,让提示 随机排列 `[system, tools, context]`                                                                                                                                                                                                                                                              
3. 计算在 Llama 3.1 8B 上, như một nhánh gốc 保持一个2000-Token hệ thống nhanh chóng cư dân của HBM cost──与没有预写重用的16序列批次成本做比──
4. 阅读 SGLang RadixAttention paper。用三句话解释为什么在前重负载 下,树形 LRU 优于块形 LRU。
5. 某客户报告缓存 hit rate chỉ 8%  nói ra ba lý do có thể, cũng như bạn sẽ chạy cho mỗi lý do chẩn đoán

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
- [SGLang GitHub](https://github.com/sgl-project/sglang) nguồn 和 docs。
- [SGLang documentation](https://sgl-project.github.io/) RadixAttention 和 lập lịch 细节──
- [SGLang paper — 高效编程 Large Language Models (arXiv:2312.07104)](https://arxiv.org/abs/2312.07104) 设计 tham chiếu
- [LMSYS blog — SGLang with RadixAttention](https://www.lmsys.org/blog/2024-01-17-sglang/) điểm số và lý luận lập trình viên
- [vLLM — Automatic Prefix Caching](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/) vLLM 基于哈希的前缓存实现(每个KV khối 生成一个与其前链式关联的哈希), được sử dụng để so sánh。
