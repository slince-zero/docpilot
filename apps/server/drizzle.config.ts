import { existsSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';

// drizzle-kit 在 apps/server 目录下运行，从仓库根目录读取 .env
if (existsSync('../../.env')) process.loadEnvFile('../../.env');

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle', // 生成的迁移文件输出目录
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
});
