/**
 * 模型工厂：根据 .env 里的 CHAT_PROVIDER / EMBEDDING_PROVIDER 创建对应厂商的模型。
 * 新增厂商时：安装对应的 @ai-sdk/* 包，在 env.ts 的枚举里加上名字，再在这里加一个 case。
 */
import { createAnthropic } from '@ai-sdk/anthropic';
import { createDeepSeek } from '@ai-sdk/deepseek';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { env } from '../env';

function createChatModel() {
  const id = env.CHAT_MODEL;
  // apiKey / baseURL 为 undefined 时，官方 SDK 会使用各自的默认值
  const options = { apiKey: env.CHAT_API_KEY, baseURL: env.CHAT_BASE_URL };

  switch (env.CHAT_PROVIDER) {
    case 'openai':
      return createOpenAI(options)(id);
    case 'anthropic':
      return createAnthropic(options)(id);
    case 'google':
      return createGoogle(options)(id);
    case 'deepseek':
      return createDeepSeek(options)(id);
    case 'openai-compatible':
      return createOpenAICompatible({
        name: 'chat',
        baseURL: env.CHAT_BASE_URL!,
        apiKey: env.CHAT_API_KEY,
        includeUsage: true,
      }).chatModel(id);
  }
}

export const chatModel = createChatModel();

/** 当前对话模型的展示名，例如 "anthropic / claude-haiku-5-5" */
export const chatModelLabel = `${env.CHAT_PROVIDER} / ${env.CHAT_MODEL}`;

/** 远程向量模型（EMBEDDING_PROVIDER 不是 local 时使用），附带请求指定维度的参数 */
export function createRemoteEmbedding() {
  const id = env.EMBEDDING_MODEL;
  const options = { apiKey: env.EMBEDDING_API_KEY, baseURL: env.EMBEDDING_BASE_URL };

  switch (env.EMBEDDING_PROVIDER) {
    case 'openai':
      return {
        model: createOpenAI(options).embedding(id),
        // text-embedding-3 及之后的模型支持指定维度；ada-002 不支持
        providerOptions:
          id === 'text-embedding-ada-002' ? undefined : { openai: { dimensions: env.EMBEDDING_DIM } },
      };
    case 'google':
      return {
        model: createGoogle(options).embedding(id),
        providerOptions: { google: { outputDimensionality: env.EMBEDDING_DIM } },
      };
    case 'openai-compatible':
      return {
        model: createOpenAICompatible({
          name: 'embedding',
          baseURL: env.EMBEDDING_BASE_URL!,
          apiKey: env.EMBEDDING_API_KEY,
        }).embeddingModel(id),
        providerOptions: undefined,
      };
    case 'local':
      throw new Error('local 向量模型请使用 rag/local-embedder.ts');
  }
}
