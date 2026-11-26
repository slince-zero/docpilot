# DocPilot · 带引用来源的技术文档 AI 助手

导入技术文档后，可以用对话的方式提问。每个回答都会标注引用来源，鼠标悬停在角标上可以预览原文。

> 当前进度：**M1 基础 RAG**（文档入库 → 向量检索 → 流式问答 → 引用溯源）

## 技术栈

| 层 | 选型 |
|---|---|
| 前端 | React 19 + Vite + TypeScript + Tailwind CSS v4 |
| AI 接入 | Vercel AI SDK 7（`useChat` 流式对话，OpenAI 兼容接口） |
| 后端 | Node.js + Hono |
| 数据库 | PostgreSQL + pgvector + Drizzle ORM |
| 工程 | pnpm monorepo，前后端共享类型 |

## 目录结构

```
docpilot/
├── apps/
│   ├── web/                  # React 前端
│   │   └── src/
│   │       ├── components/   # ChatPanel / Answer / Citation / SourceList / Composer
│   │       └── lib/          # 引用解析
│   └── server/               # Hono 后端
│       └── src/
│           ├── ai/           # 模型配置（对话 / 向量）
│           ├── db/           # Drizzle schema 与连接
│           ├── rag/          # 切块 / 向量化 / 检索 / 提示词
│           └── scripts/      # 文档入库脚本
├── packages/shared/          # 前后端共享类型（DocMessage、SourceChunk）
├── sample-docs/              # 示例文档
├── docker/init.sql           # 启用 pgvector 扩展
└── docker-compose.yml
```

## 本地运行

**前置条件**：Node.js 22+（推荐 24）、pnpm、Docker Desktop

```bash
# 1. 配置环境变量，填入模型 API Key
cp .env.example .env

# 2. 安装依赖
pnpm install

# 3. 启动数据库并建表
pnpm db:up
pnpm db:push

# 4. 导入示例文档（也可以换成你自己的 Markdown 目录）
pnpm ingest ./sample-docs

# 5. 启动前后端
pnpm dev
```

打开 http://localhost:5173 即可提问。后端运行在 http://localhost:8787。

### 调试接口

```bash
# 健康检查
curl http://localhost:8787/api/health

# 只看检索结果，不调用大模型
curl -X POST http://localhost:8787/api/search \
  -H 'Content-Type: application/json' \
  -d '{"query":"文档怎么切块"}'
```

查看数据库：`pnpm db:studio`

## 模型配置

所有模型都走 OpenAI 兼容接口，修改 `.env` 即可切换：

| 服务商 | CHAT_BASE_URL | 对话模型示例 | 向量模型（维度） |
|---|---|---|---|
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` | `text-embedding-v4`（1024） |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` | 无，需另配 |
| OpenAI | `https://api.openai.com/v1` | 按需填写 | `text-embedding-3-small`（1536） |

> 修改 `EMBEDDING_DIM` 后，需要重新执行 `pnpm db:push`，并重新导入文档。

## 核心设计

- **按标题层级切块**：每块记录标题路径和原文行号，超长章节再按段落滑窗切分，相邻块之间保留重叠。代码块不会被拆开。
- **增量入库**：按文档内容哈希判断，没变化的文档跳过，避免重复消耗向量化费用。
- **引用溯源**：后端把检索结果作为消息元数据（metadata）随流式响应下发；前端把回答中的 `[n]` 解析成角标，支持悬停预览和点击定位。
- **防幻觉提示词**：模型只能根据检索到的资料回答，资料不足时明确拒答。

## 路线图

- [x] **M1 基础 RAG**：文档入库、向量检索、流式问答、引用溯源
- [ ] **M2 检索调优**：评估集、Recall@5 / MRR、混合检索（全文 + 向量 + RRF）、重排
- [ ] **M3 Agent 化**：工具调用（文档 / GitHub Issues / 示例代码），封装为 MCP Server
- [ ] **M4 工程化**：登录、异步队列、限流、语义缓存、Langfuse 监控、评估看板、CI、部署

## 评估结果

> M2 阶段补充：基线和每次优化后的 Recall@5、MRR、忠实度对比表。
