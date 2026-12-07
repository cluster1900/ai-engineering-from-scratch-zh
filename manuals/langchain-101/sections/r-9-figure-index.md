# 图表索引

> 本手册的每一张图，按顺序列出，并附上其图注所要证明的那一个论点。

每一行都链接到对应的图，所列论点即图表代码块中的 `claim:` 字段。构建脚本按各部分中的出现顺序为图表编号，因此图号即它在所属部分中的位次。图中的实测数字出自[我们录制的实验运行](manuals/langchain-101/capture/lab)，每张统计图都读取[汇总目录](manuals/langchain-101/capture/lab/summary)中的一份文件。第 9 部分的统计图读取[生产服务汇总目录](manuals/langchain-101/capture/lab/prodapp-mac/summary)。颜色遵循前言中的调色板：

- 紫罗兰色代表你的代码：调用方、输入数据与运行配置
- 蓝色代表 LangChain：`create_agent`、中间件、消息以及工具对象
- 靛蓝色代表 LangGraph：图、节点、Pregel 循环及其流
- 梅红色代表聊天模型及每次模型调用
- 绿色代表工具及其返回结果
- 橄榄色代表进程外的外部服务，例如模型提供商、LangSmith 或 Ollama
- 琥珀色代表生命周期：步骤、下一批节点、中断与恢复
- 青色代表持久化状态：检查点、存储及其数据行
- 玫瑰色代表故障：异常、报错信息或重复执行的副作用
- 灰色代表 LangChain 之外的事物：Python、依赖包、机器与运维人员

```figure-index
```

Sources: the figure blocks of front.md and of every file under sections/; manual.json (palette)
