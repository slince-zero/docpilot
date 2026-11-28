# DocPilot · 带引用来源的技术文档 AI 助手

导入技术文档后，可以用对话的方式提问。每个回答都会标注引用来源，鼠标悬停在角标上可以预览原文。

> 当前进度：**M1 基础 RAG**（文档入库 → 向量检索 → 流式问答 → 引用溯源）

## 技术栈

| 层 | 选型 |
|---|---|
| 前端 | React 19 + Vite + TypeScript + Tailwind CSS v4 |
| AI 接入 | Vercel AI SDK 7（`useChat` 流式对话），支持 OpenAI、Anthropic、Gemini、DeepSeek 及任意 OpenAI 兼容接口 |
| 向量模型 | 默认本地运行 `bge-small-zh-v1.5`（transformers.js，免费、无需 Key），也可切换到远程向量接口 |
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
├── test-docs/                # 测试文档（见下方「测试文档」一节）
├── docker/init.sql           # 启用 pgvector 扩展
└── docker-compose.yml
```

## 本地运行

**前置条件**：Node.js 22+（推荐 24 LTS）、pnpm、Docker Desktop

```bash
# 1. 配置环境变量（默认使用本地 Ollama，零成本；也可以改成任意厂商，见下方「模型配置」）
cp .env.example .env

# 2. 安装依赖
pnpm install

# 3. 自检：测试对话模型和向量模型（首次会下载约 95MB 的向量模型）
pnpm check

# 4. 启动数据库并建表
pnpm db:up
pnpm db:push

# 5. 导入测试文档（也可以换成你自己的 Markdown 目录）
pnpm ingest ./test-docs

# 6. 启动前后端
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

## 测试文档

`test-docs/` 里是一套用来测试 RAG 效果的 Markdown 文档：

- `test-docs/quillon/`：虚构框架 Quillon 的完整文档，包括快速开始、配置、路由、渲染、部署、错误码、更新日志和插件（英文）。框架是虚构的，模型只能根据文档回答，方便检验检索和引用是否准确。
- `test-docs/docpilot/`：DocPilot 项目自身的说明文档（原 `sample-docs`），介绍项目用法和 RAG 基础概念。
- `test-docs/edge-cases/`：切块器的边界情况，比如没有标题、超长段落、代码块里的 `#`、未闭合代码块、Front Matter、Setext 标题、空文件和嵌套目录。
- `eval/quillon-seed.json`：配套的测试问题和标准答案，包含版本区分、跨文档推理、跨语言检索和应当拒答的问题，M2 阶段做评估时可以直接使用。

```bash
pnpm ingest ./test-docs
```

全部导入后一共是 3 个子目录、约 23 个 Markdown 文件。

## 模型配置

对话模型和向量模型**分别配置**，可以混用不同厂商，比如用 Claude 对话、用本地模型做向量。所有选项都在 `.env` 里，不需要改代码。

### 对话模型（`CHAT_PROVIDER`）

| 取值 | 说明 | 示例 `CHAT_MODEL` |
|---|---|---|
| `openai` | OpenAI 官方 | `gpt-6-astra` |
| `anthropic` | Anthropic 官方 | `claude-haiku-5-5` |
| `google` | Google Gemini 官方 | `gemini-4-argon` |
| `deepseek` | DeepSeek 官方 | `deepseek-v4-flash` |
| `openai-compatible` | 任意 OpenAI 兼容接口，需填 `CHAT_BASE_URL` | 见下表 |

常见的 OpenAI 兼容服务：

| 服务 | `CHAT_BASE_URL` | 示例模型 |
|---|---|---|
| Ollama（本地，免费） | `http://localhost:11434/v1` | `qwen3:8b` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| OpenRouter、Token Harbor 等聚合平台 | 平台提供的 `/v1` 地址 | 平台上的模型 ID |

`CHAT_API_KEY` 留空时，官方厂商会读取各自的默认环境变量（`OPENAI_API_KEY`、`ANTHROPIC_API_KEY`、`GOOGLE_GENERATIVE_AI_API_KEY`、`DEEPSEEK_API_KEY`）。

### 向量模型（`EMBEDDING_PROVIDER`）

| 取值 | 示例 `EMBEDDING_MODEL` | `EMBEDDING_DIM` |
|---|---|---|
| `local`（默认） | `Xenova/bge-small-zh-v1.5` | 512 |
| `openai` | `text-embedding-3-small` | 1536，可调小 |
| `google` | `gemini-embedding-001` | 768，可调 |
| `openai-compatible` | 通义 `text-embedding-v4` / Ollama `bge-m3` | 1024 |

- Anthropic 和 DeepSeek 没有向量模型，用它们对话时，向量模型请选别的厂商。
- 向量模型和对话模型是同一厂商时，自动复用 `CHAT_API_KEY` 和 `CHAT_BASE_URL`。
- 维度不能超过 2000（pgvector HNSW 索引的上限）。修改维度后要重新执行 `pnpm db:push`，并重新导入文档。

配置完运行 `pnpm check`，可以分别验证对话模型和向量模型是否连通。

### 新增厂商

AI SDK 还有 Mistral、xAI、Groq 等官方包。接入方法：安装对应的 `@ai-sdk/*` 包，在 `apps/server/src/env.ts` 的厂商列表里加上名字，再在 `apps/server/src/ai/models.ts` 里加一个 `case`。

## 核心设计

- **按标题层级切块**（默认每块约 450 token，适配 bge-small 的 512 token 上限）：每块记录标题路径和原文行号，超长章节再按段落滑窗切分，相邻块之间保留重叠。代码块不会被拆开。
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
