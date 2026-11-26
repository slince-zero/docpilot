import { embed, embedMany } from 'ai';
import { embeddingModel } from '../ai/models';
import { env } from '../env';

function assertDim(vector: number[] | undefined) {
  if (vector && vector.length !== env.EMBEDDING_DIM) {
    throw new Error(
      `向量维度不匹配：模型返回 ${vector.length} 维，但 EMBEDDING_DIM=${env.EMBEDDING_DIM}。` +
        `请修改 .env 后执行 pnpm db:push 并重新导入文档。`,
    );
  }
}

/** 批量向量化（手动分批，兼容单次条数有上限的服务商） */
export async function embedTexts(values: string[]): Promise<number[][]> {
  const result: number[][] = [];
  for (let i = 0; i < values.length; i += env.EMBEDDING_BATCH_SIZE) {
    const batch = values.slice(i, i + env.EMBEDDING_BATCH_SIZE);
    const { embeddings } = await embedMany({ model: embeddingModel, values: batch });
    result.push(...embeddings);
  }
  assertDim(result[0]);
  return result;
}

export async function embedQuery(query: string): Promise<number[]> {
  const { embedding } = await embed({ model: embeddingModel, value: query });
  assertDim(embedding);
  return embedding;
}
