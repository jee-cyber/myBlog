export const disciplines = [
  {
    id: 'core',
    label: 'AI 应用',
    skills: [
      {
        id: 'ai',
        label: 'AI Agent',
        description: '把消息接收、任务执行和回复投递交给不同的 Worker，断线后按任务类型决定能否重试。',
        tags: ['Node.js', 'SQLite', 'Workflow', 'RAG'],
      },
      {
        id: 'langgraph',
        label: 'LangGraph',
        description: '让查询直接返回，写入前暂停工作流。用户确认草稿后，从检查点继续执行。',
        tags: ['Python', 'Agent', 'LLM'],
      },
      {
        id: 'vision',
        label: '多模态识别',
        description: '逐页解析 PDF，把模型提取的值和来源页放在一起，让人能对照原文校正。',
        tags: ['PDFBox', 'LLM'],
      },
    ],
  },
  {
    id: 'backend',
    label: '后端工程',
    skills: [
      {
        id: 'java',
        label: 'Java · Spring Boot',
        description: '用有时限的任务租约协调多个调度器，写回运输轨迹前再核对单号和租约。',
        tags: ['微服务', 'REST', 'Feign'],
      },
      {
        id: 'python',
        label: 'Python · FastAPI',
        description: '在账本接口核对会话、草稿和凭据的有效期，重复提交时返回已有结果。',
        tags: ['Python', 'SQLite'],
      },
      {
        id: 'node',
        label: 'Node.js',
        description: '在消息队列里让同一工单的任务串行执行，避免多个助手同时改动一份代码。',
        tags: ['Worker', 'SQLite'],
      },
    ],
  },
  {
    id: 'database',
    label: '数据存储',
    skills: [
      {
        id: 'mysql',
        label: 'MySQL · SQLite',
        description: '用条件更新领取写入权，检查受影响的行数，再决定是否继续处理。',
        tags: ['事务', '查询优化'],
      },
      {
        id: 'oracle',
        label: 'Oracle',
        description: '用 SQL 追踪业务单据的关联关系，借助 PL/SQL 处理批量校验。',
        tags: ['SQL', 'PL/SQL'],
      },
      {
        id: 'es',
        label: 'Elasticsearch',
        description: '按追踪号和时间窗口检索日志，还原请求经过的服务和失败位置。',
        tags: ['全文检索', '日志分析'],
      },
    ],
  },
  {
    id: 'observability',
    label: '可观测性',
    skills: [
      {
        id: 'prometheus',
        label: 'Prometheus',
        description: '用 PromQL 按服务聚合请求速率和失败率，交给 Alertmanager 分组告警。',
        tags: ['PromQL', 'Alertmanager'],
      },
      {
        id: 'influxdb',
        label: 'InfluxDB',
        description: '按时间窗口聚合时序指标，用 Flux 比较不同时间段的变化。',
        tags: ['时序数据', 'Flux'],
      },
      {
        id: 'grafana',
        label: 'Grafana',
        description: '把吞吐量、延迟和错误率对齐到同一时间轴，观察异常从哪里开始。',
        tags: ['监控', '数据可视化'],
      },
    ],
  },
  {
    id: 'infra',
    label: '基础设施',
    skills: [
      {
        id: 'linux',
        label: 'Linux · Shell',
        description: '检查进程、端口和资源占用，把重复执行的构建与检查步骤写成脚本。',
        tags: ['Shell', '性能调优'],
      },
      {
        id: 'k8s',
        label: 'Kubernetes',
        description: '用 Helm 管理部署参数，发布后核对工作负载的就绪状态和实际镜像。',
        tags: ['Deployment', 'Service', 'Ingress', 'Helm'],
      },
      {
        id: 'nginx',
        label: 'Nginx',
        description: '处理 HTTPS、反向代理和负载均衡，区分网关超时与上游任务失败。',
        tags: ['TLS', '反向代理'],
      },
    ],
  },
  {
    id: 'frontend',
    label: '前端工程',
    skills: [
      {
        id: 'vue3',
        label: 'Vue 3 · TypeScript',
        description: '在表单里分开记录人工编辑和模型候选值，让异步回填尊重用户主动清空的字段。',
        tags: ['Composition API', 'Pinia'],
      },
      {
        id: 'vite',
        label: 'Vite',
        description: '根据模块归属调整小程序共享代码的位置，再从构建产物检查跨包引用。',
        tags: ['Rollup', '小程序'],
      },
      {
        id: 'three',
        label: 'Three.js · Canvas',
        description: '在摄影游戏里用同一套取景坐标驱动两种渲染方式，让对焦判定保持一致。',
        tags: ['WebGL', 'GLSL', 'Blender'],
      },
    ],
  },
]
