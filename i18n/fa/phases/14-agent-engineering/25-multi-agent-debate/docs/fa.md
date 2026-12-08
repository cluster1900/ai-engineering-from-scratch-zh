# بحث و همکاری چند عامل

> Du et al. ((ICML 2024,Society of Minds)运行 N 个模型实例,这些实例先独立提出答案,然后在R 轮中相互代批评,以实现收──它能提升事实性、规则遵循和推理──Sparse topology 在代币成本上优于全网──

**Type:** 学习 + 构建
**Languages:** Python (stdlib), TypeScript
**Prerequisites:** Phase 14 · 12（Workflow Patterns），Phase 14 · 05（Self-Refine and CRITIC）
**Time:** ~60 分钟

## هدف یادگیری
- توضیح پروتکل بحث:N 个提案者、R 轮,并收到一个共享答案──
- توضیح اینکه چرا بحث می تواند واقعیت را افزایش دهد
- توضیح توپولوژی نادر: نه هر مدبر نیاز به دیدن همه مدبر دیگر دارد.
- در متن LLM 上实现 یک بحث stdlib, شامل کامل میش و نادر 变体; اندازه گیری نماد 成本与 دقت

## 问题
خود اصلاح (第 05 课) یک مدل انتقاد است خود، وجود دارد تفکر گروهی 风险――CRITIC (第 05 课) قرار دادن انتقاد به زمین به ابزار خارجی در، اما این ابزارها 并非总是可用.

## 概念
### جامعه ذهن ((Du et al., ICML 2024)

- نمونه های نماد مشابهی برای یک سوال مستقل پاسخ ارائه می دهند.
- در R 轮中, هر مدل خواندن پیشنهادات مدل های دیگر و انتقاد از آنها.
- 模型根据批评 更新自己的答案──
- پس از این، پاسخ به پاسخ بازپرداخت

آزمایش اولیه از هزینه استفاده از N=3、R=2── در مشکلات مشکلات می باشد.

组合跨 مدل 组合优于 واحد مدل بحث:ChatGPT + Bard 组合 > 任一单独模型。

### توپولوژی Sparse

بهتر کردن بحث چند عامل با Topology ارتباطات Sparse(arXiv:2406.11776,2024-2025) نشان می دهد، بحث کامل میش 并不总是最优优──Sparse topologies(star、ring、hub-and-speak) می تواند با استفاده از Token های کمتر 成本 به دقت نزدیک به اندازه برسد── هر مدبر فقط یک زیر مجموعه از همسالران را می بیند──

 تاثیر:

- شبکه کامل N=5,R=3 = 5 × 3 = 15 پیشنهاد، هر یک 4 تا همسال را مطالعه می کند = 60 بار انتقاد کنید.
- ستاره N=5,R=3 ((یک مرکز + 4 حرف) = 15 پیشنهاد، حرف فقط

### وقتی بحث کمک می کنه

- **Factuality。**پیشنهادات مستقل، چک عبور، کاهش توهمات
- **Rule-following。**در میان، یک مدل قوانین را از دست می دهد، مدل های دیگر به آن ها دست می دهند.
- **Open-ended reasoning。**چند نوع چارچوبی که به صورت دقیق به صورت دقیق صورت می گیرند.

### وقتی بحث درد می کنه

- **Latency-sensitive UX。**N × R 个串行轮次会产生 شما ممکن است تحمل نمی کند تأخیر
- **Cost-sensitive scale。**هر سوال به نماد N × R نیاز داره
- **Simple factual lookups。**يه بار از بحث هاي پنج بازي بيشتر ارزانتر بود

### 2026 نمونه های عملی

- **Anthropic orchestrator-workers**(第 12 课)  带合成 مرحله یک نوع بحث 变体。
- **LangGraph supervisor**(第 13 课)  روتر مرکزی + عوامل متخصص می توانند بحث را به یک گره تبدیل کنند.
- **OpenAI Agents SDK**(第 16 课)  عوامل 通过 انتقال来回进行 تکراری انتقاد
- **Multi-agent evals** بحث + ارزیابی کننده- بهینه ساز 配对, برای استفاده از سیگنال ارزیابی

### این روش خیلی ساده است

- **Convergence collapse。**همه ماموران به اولین اشتباه پاسخ داده شده اند.
- **Hub failure。**در توپولوژی ستاره ای، یک مرکز بد می تواند همه را آلوده کند.
- **Prompt homogenization。**تمام عوامل از یک پرامپت استفاده می کنند؛ آنها پاسخ های مشابهی را تولید می کنند.


```figure
debate-converge
```

## ساختش
`code/main.py`实现 شد بحث stdlib:

- `Debater`کلاس ((带有每个辩论者意见漂移的剧本 LLM)
- `FullMeshDebate`و`SparseDebate`راننده ها
- سه سوال: یک واقعیت، یک قانون، یک استدلال
- متریک: پاسخ متقابل٬ دور به متقابل٬ عملیات نقدی کل٬

运行:

```
python3 code/main.py
```

输出: دقت و هزینه هر پروتکل؛ سپرم در 2/3 问题以低成本匹配全网

## استفاده کن
- **Anthropic orchestrator-workers**با استفاده از بحث های ساده 2-3 کارگر...
- **LangGraph**با استفاده از بحث چند دوري از نقطه بازي
- **Custom**برای تحقیق و یا تضمین های خاص دقت استفاده می شود.

## تحویلش بده
`outputs/skill-debate.md` ایجاد یک بحث چند عامل، با توپولوژی قابل تنظیم N、R و قانون تقارب

## تمرین
1.                                                                                                                                                                                                                                                               
2. 添加 اعتماد وزن شده جمع بندی:debaters 返回 (جواب، اعتماد); جمع بندی 按 اعتماد 加权── آیا این کمک می کند؟
3. برای جایگزینی یک agent به یک LLM دیگر با نظر های متفاوت.
4. در 3 سوال شما اندازه گیری کامل میش با نماد کم حجم است.
5. مقاله انجمن ذهن ها رو مطالعه کن

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|------------------------|
| Debate | “Multi-agent critique” | N 个 proposers，R 轮 cross-critique，并收敛 |
| Full mesh | “Everyone reads everyone” | 每个 debater 每轮读取每个 peer |
| Sparse topology | “Limited peer view” | Debaters 只读取 peers 的一个子集 |
| Hub-and-spoke | “Star topology” | 一个 central debater，N-1 个 spokes 只读取 hub |
| Convergence | “Agreement” | Debaters 收敛到一个共享答案 |
| Society of Minds | “Du et al. debate paper” | ICML 2024 multi-agent debate method |

## 延伸阅读
- [Du et al., Improving Factuality and Reasoning in Language Models through Multiagent Debate (arXiv:2305.14325)](https://arxiv.org/abs/2305.14325) 经典 بحث چند عامل
- [Sparse Communication Topology (arXiv:2406.11776)](https://arxiv.org/abs/2406.11776) توپولوژی نادر 结果
- [Anthropic, Building Effective Agents](https://www.anthropic.com/research/building-effective-agents) کارگران سازنده  به عنوان یک بحث 变体
- [Madaan et al., Self-Refine (arXiv:2303.17651)](https://arxiv.org/abs/2303.17651) خودکریم یک مدل به روش های مقابله
