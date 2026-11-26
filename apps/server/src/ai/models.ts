import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { env } from '../env';

// 统一走 OpenAI 兼容接口：通义 / DeepSeek / OpenAI / 本地 Ollama 都能切换
const chatProvider = createOpenAICompatible({
  name: 'chat',
  baseURL: env.CHAT_BASE_URL,
  apiKey: env.CHAT_API_KEY,
  includeUsage: true,
});

const embeddingProvider = createOpenAICompatible({
  name: 'embedding',
  baseURL: env.EMBEDDING_BASE_URL || env.CHAT_BASE_URL,
  apiKey: env.EMBEDDING_API_KEY || env.CHAT_API_KEY,
});

export const chatModel = chatProvider.chatModel(env.CHAT_MODEL);
export const embeddingModel = embeddingProvider.embeddingModel(env.EMBEDDING_MODEL);
