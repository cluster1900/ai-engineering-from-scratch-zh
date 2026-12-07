# 图表索引

> 本手册的每一张图，按顺序列出，并附上它表达的那一个论点。

每一行都链接到对应的图，所列论点即图表块中的 `claim:` 字段。图中的实测数字来自[我们的实测记录](manuals/agent-substrate-101/capture/lab)，数据图表直接读取[汇总文件](manuals/agent-substrate-101/capture/lab/summary)。其中图 1.2b 和图 6.6 例外，它们直接读取原始记录文件。颜色遵循前言中的调色板：

- 蓝色是 Substrate 控制面：`ate-api-server`、`ate-controller` 和 `ate-idp-server`
- 紫罗兰色是 worker 和沙箱：`atelet`、worker pod、gVisor 和 microVM
- 绿色是 actor，即你运行的工作负载
- 梅红色是智能体运行框架及其模型调用：kagent 和模型
- 橄榄色是客户端和集群外的主机
- 靛蓝色是数据面：`atenet-router`、`atenet-egress`、Envoy 和 agentgateway
- 琥珀色是生命周期状态或两个状态之间的转换步骤
- 青色是持久状态：Postgres、对象存储和快照
- 玫瑰色是故障：崩溃的 actor、500、503 或丢失的调用
- 灰色是 Substrate 之外的部分：Kubernetes、节点和运维人员

```figure-index
```

Sources: the figure blocks of front.md and of every file under sections/; manual.json (palette)
