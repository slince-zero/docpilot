# DocPilot 使用指南

## 快速开始

### 环境要求

DocPilot 需要 Node.js 22 或更高版本、pnpm，以及 Docker（用于运行 PostgreSQL + pgvector）。

### 安装与启动

1. 复制 `.env.example` 为 `.env`，填入模型的 API Key。
2. 执行 `pnpm install` 安装依赖。
3. 执行 `pnpm db:up` 启动数据库，再执行 `pnpm db:push` 创建数据表。
4. 执行 `pnpm ingest ./sample-docs` 导入示例文档。
5. 执行 `pnpm dev`，打开 http://localhost:5173 开始提问。

## 文档切块策略

DocPilot 先按 Markdown 标题层级把文档切成章节，每个片段都会记录标题路径（例如"快速开始 › 安装与启动"）和原文行号，方便回答时溯源。

如果某个章节超过约 700 token，会再按段落用滑动窗口切分，相邻片段之间保留约 80 token 的重叠，避免关键信息被切断。代码块内部的 `#` 不会被误认为标题，代码块也不会从中间被拆开。

向量化时，每个片段前面会拼上文档标题和标题路径，让片段的语义更完整，检索更准确。

## 更换模型

DocPilot 通过 OpenAI 兼容接口调用模型，修改 `.env` 即可切换：

- 通义千问：`CHAT_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1`，`CHAT_MODEL=qwen-plus`
- DeepSeek：`CHAT_BASE_URL=https://api.deepseek.com/v1`，`CHAT_MODEL=deepseek-chat`

DeepSeek 没有向量模型，所以使用 DeepSeek 对话时，需要单独配置 `EMBEDDING_BASE_URL` 和 `EMBEDDING_API_KEY`，指向通义或 OpenAI 的向量接口。

修改 `EMBEDDING_DIM`（向量维度）之后，需要重新执行 `pnpm db:push` 并重新导入文档。
