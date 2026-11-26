import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const [major = 0] = process.versions.node.split('.').map(Number);
if (major < 22) {
  console.error(`❌ 当前 Node.js 版本为 ${process.version}，DocPilot 需要 Node.js 22 或更高版本（推荐 24 LTS）。`);
  process.exit(1);
}

/** 仓库根目录 */
export const ROOT_DIR = fileURLToPath(new URL('../../../', import.meta.url));

// 读取仓库根目录的 .env（Node 22+ 内置能力，无需 dotenv）
const envFile = `${ROOT_DIR}.env`;
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const CHAT_PROVIDERS = ['openai', 'anthropic', 'google', 'deepseek', 'openai-compatible'] as const;
export const EMBEDDING_PROVIDERS = ['local', 'openai', 'google', 'openai-compatible'] as const;
export type ChatProvider = (typeof CHAT_PROVIDERS)[number];
export type EmbeddingProvider = (typeof EMBEDDING_PROVIDERS)[number];

/** 官方 SDK 默认读取的 API Key 环境变量 */
export const DEFAULT_KEY_ENV: Partial<Record<ChatProvider | EmbeddingProvider, string>> = {
  openai: 'OPENAI_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  google: 'GOOGLE_GENERATIVE_AI_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
};

/** pgvector 的 HNSW 索引最多支持 2000 维 */
const MAX_INDEX_DIM = 2000;

const optional = z
  .string()
  .optional()
  .transform((v) => (v?.trim() ? v.trim() : undefined));

const schema = z
  .object({
    PORT: z.coerce.number().int().default(8787),
    DATABASE_URL: z.string().min(1),

    CHAT_PROVIDER: z.enum(CHAT_PROVIDERS).default('openai-compatible'),
    CHAT_MODEL: z.string().min(1, '请填写 CHAT_MODEL'),
    CHAT_BASE_URL: optional,
    CHAT_API_KEY: optional,

    EMBEDDING_PROVIDER: z.enum(EMBEDDING_PROVIDERS).default('local'),
    EMBEDDING_MODEL: z.string().min(1, '请填写 EMBEDDING_MODEL'),
    EMBEDDING_DIM: z.coerce.number().int().positive().max(MAX_INDEX_DIM).default(512),
    EMBEDDING_BASE_URL: optional,
    EMBEDDING_API_KEY: optional,
    EMBEDDING_BATCH_SIZE: z.coerce.number().int().positive().default(16),
    EMBEDDING_POOLING: z.enum(['cls', 'mean']).default('cls'),
    EMBEDDING_QUERY_PREFIX: z.string().default(''),
    HF_REMOTE_HOST: optional,

    TOP_K: z.coerce.number().int().positive().default(6),
    CHUNK_MAX_TOKENS: z.coerce.number().int().positive().default(450),
    CHUNK_OVERLAP_TOKENS: z.coerce.number().int().nonnegative().default(60),
  })
  .transform((v) => {
    const sameProvider = (v.EMBEDDING_PROVIDER as string) === v.CHAT_PROVIDER;
    return {
      ...v,
      // 向量模型与对话模型是同一厂商时，复用对话模型的 Key 和地址
      EMBEDDING_API_KEY: v.EMBEDDING_API_KEY ?? (sameProvider ? v.CHAT_API_KEY : undefined),
      EMBEDDING_BASE_URL: v.EMBEDDING_BASE_URL ?? (sameProvider ? v.CHAT_BASE_URL : undefined),
    };
  })
  .superRefine((v, ctx) => {
    const requireBaseURL = (provider: string, baseURL: string | undefined, field: string) => {
      if (provider === 'openai-compatible' && !baseURL) {
        ctx.addIssue({ code: 'custom', path: [field], message: `使用 openai-compatible 时必须填写 ${field}` });
      }
    };
    const requireKey = (provider: string, key: string | undefined, field: string) => {
      const fallback = DEFAULT_KEY_ENV[provider as ChatProvider];
      if (fallback && !key && !process.env[fallback]) {
        ctx.addIssue({ code: 'custom', path: [field], message: `请填写 ${field}，或设置环境变量 ${fallback}` });
      }
    };
    requireBaseURL(v.CHAT_PROVIDER, v.CHAT_BASE_URL, 'CHAT_BASE_URL');
    requireKey(v.CHAT_PROVIDER, v.CHAT_API_KEY, 'CHAT_API_KEY');
    requireBaseURL(v.EMBEDDING_PROVIDER, v.EMBEDDING_BASE_URL, 'EMBEDDING_BASE_URL');
    requireKey(v.EMBEDDING_PROVIDER, v.EMBEDDING_API_KEY, 'EMBEDDING_API_KEY');
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ 环境变量配置有误，请对照 .env.example 检查：');
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
