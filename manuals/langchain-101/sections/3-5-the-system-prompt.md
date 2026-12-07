# 系统提示词

> `create_agent` 会在每次模型请求开头附上系统提示词，但从不把它存进状态，因此更新后的提示词会直接作用于每个线程的下一次调用。

你用检查点器保存了一段对话，接着在代码里改了系统提示词，再恢复这个线程。模型照着新提示词行事。你去已保存的状态里翻找旧提示词，却根本找不到。

读完本节后，你能说出运行期间系统提示词存放在哪里，并能根据运行时上下文动态设置它。你也能在锁定版本下找到提示词中心。

## 字符串还是 `SystemMessage` {#s-the-system-prompt-a-string-or-a-systemmessage}

**系统提示词（System prompt）：** 智能体每次请求模型时排在最前面的指令。

智能体文档页说明，该参数接受字符串或 `SystemMessage`，而在运行时动态构造提示词则需要使用中间件 {{docs oss/python/langchain/agents}}。`create_agent` 在构建图时会一次性把字符串转换成 `SystemMessage` {{code libs/langchain_v1/langchain/agents/factory.py}}。

## 不进入状态 {#s-the-system-prompt-not-in-the-state}

`model` 节点会在每次调用时把系统消息拼到请求里，而不会把它写入 `messages`。[第 1.3 节](#s-one-create-agent-run)已经展示了这一机制的两面：两次模型调用最前面都收到了 `system: You add numbers.`，而最终状态里只有四条消息，并不包含 `SystemMessage`：

```listing
title: 模型在第二次调用时收到的内容
source: capture/out/06-agent-run.txt
lang: json
note: 仅截取第 2 次调用的消息列表。
---
    "call": 2,
    "messages": [
      "system: You add numbers.",
      "human: What is 2 + 3?",
      "ai: calls add",
      "tool: 5"
    ],
```

[图](#fig-3-5)画出了 `model` 节点组装请求的过程。由此直接推导出三条推论。

```figure
id: fig-3-5
kind: flow
title: model 节点如何组装每次请求
claim: 每次模型请求都由智能体的系统提示词加上状态中的消息拼成，且只有模型的回复会写回状态.
caption: 每一行从左到右读，一行代表一次模型调用。紫色虚线是系统提示词，每次排在最前发送但从不保存。青绿色实线是已保存的状态。梅红色箭头是模型调用，青绿色箭头只追加模型回复。 From capture/out/06-agent-run.txt and capture/out/18-mw-selection-emulation.txt.
```

- 检查点里不存系统提示词。被新代码恢复的线程会从下一次模型调用起采用新的提示词。
- 两个智能体可以用各自不同的提示词共享同一个线程。每个智能体都会把自己的提示词拼到共享消息前面发出。
- 系统提示词在每次调用时都会消耗输入 token，因为它每次都会被重新发送。长提示词的开销会随步骤数成倍放大。

如果你把一条 `SystemMessage` 直接放进输入消息里，情况就不同了。它属于普通消息，因此 `add_messages` 会把它存进状态，此后每一次调用都会带着它一起发出去。

## 来自运行时上下文的提示词 {#s-the-system-prompt-a-prompt-from-runtime-context}

`dynamic_prompt` 装饰器可以把接收模型请求的函数变成中间件，在每次调用前动态设置系统提示词。采集套件演示了从运行时上下文读取用户名：

```listing
title: 动态系统提示词
source: capture/s_middleware.py
lang: python
note: 节选自场景脚本，模型为 Ollama 上的 Qwen3 4B。
---
    @dynamic_prompt
    def by_user(request):
        return f"You are helping {request.runtime.context['user']}."
…
    out = create_agent(m, middleware=[by_user]).invoke(ask("hi, who are you helping?"), context={"user": "Ada"})
```

模型收到了填入用户名后的提示词：

```listing
title: 带动态提示词的模型请求
source: capture/out/18-mw-selection-emulation.txt
lang: json
note: 该文件的最后一部分，仅截取消息列表。
---
    "messages": [
      "system: You are helping Ada.",
      "human: hi, who are you helping?"
    ]
```

模型并没有在回答里说出这个名字。它回复了 `Hi! I'm here to help you with any questions or tasks you might have.` 等内容。提示词决定的是模型读到什么，而不是模型一定会说什么。

如果需要更精细的控制，可以用 `wrap_model_call` 中间件读取并替换每次请求的提示词。自定义中间件文档页指出，应通过 `ModelRequest` 的 `system_message` 字段来读写提示词 {{docs oss/python/langchain/middleware/custom}}。第 4 部分会讲解中间件钩子及其执行顺序。

## 提示词中心 {#s-the-system-prompt-the-prompt-hub}

提交 `04d4d4a` 对应的 LangChain 文档中已经没有面向 Python 智能体的提示词模板页面。提示词中心（prompt hub）已迁移至 LangSmith。其文档页说明它过去曾是现已弃用的 `langchainhub` 包 {{docs langsmith/manage-prompts-programmatically}}。同一页面里依然留着 `from langchain_classic import hub`，也就是[第 3.1 节](#s-install-and-the-package-map)列出的旧版路径。请改用 `langsmith` 客户端推送和拉取提示词，再将文本作为字符串传给 `create_agent`。

```takeaways
- 把系统提示词直接传给 `create_agent`，不要当作消息放进输入列表。
- 恢复已有线程时，它使用的是恢复方代码中的系统提示词。
- 估算开销时，一次运行有几次模型调用，系统提示词的 token 就按几次计费。
- 需要基于运行时上下文构造提示词时，使用 `dynamic_prompt`。
- 拉取共享提示词请用 `langsmith` 客户端，不要用旧版 `hub` 模块。
```

Sources: capture/out/06-agent-run.txt, capture/out/18-mw-selection-emulation.txt, capture/s_middleware.py; docs.langchain.com at docs commit 04d4d4a (oss/python/langchain/agents, oss/python/langchain/middleware/custom, langsmith/manage-prompts-programmatically); libs/langchain_v1/langchain/agents/factory.py at langchain==1.5.0.
