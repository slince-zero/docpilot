import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// 读取仓库根目录的 .env（Node 22+ 内置能力，无需 dotenv）
const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const schema = z.object({
  PORT: z.coerce.number().int().default(8787),
  DATABASE_URL: z.string().min(1),

  CHAT_BASE_URL: z.string().min(1),
  CHAT_API_KEY: z.string().min(1),
  CHAT_MODEL: z.string().min(1),

  EMBEDDING_BASE_URL: z.string().optional(),
  EMBEDDING_API_KEY: z.string().optional(),
  EMBEDDING_MODEL: z.string().min(1),
  EMBEDDING_DIM: z.coerce.number().int().positive().default(1024),
  EMBEDDING_BATCH_SIZE: z.coerce.number().int().positive().default(10),

  TOP_K: z.coerce.number().int().positive().default(6),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ 环境变量配置有误，请对照 .env.example 检查：');
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
