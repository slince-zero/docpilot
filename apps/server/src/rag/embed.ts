import { embedMany } from 'ai';
import { createRemoteEmbedding } from '../ai/models';
import { env } from '../env';
import { localEmbed } from './local-embedder';

function assertDim(vector: number[] | undefined) {
  if (vector && vector.length !== env.EMBEDDING_DIM) {
    throw new Error(
      `向量维度不匹配：模型返回 ${vector.length} 维，但 EMBEDDING_DIM=${env.EMBEDDING_DIM}。` +
        `请修改 .env 后执行 pnpm db:push 并重新导入文档。`,
    );
  }
}

let remote: ReturnType<typeof createRemoteEmbedding> | undefined;

async function embedBatch(values: string[]): Promise<number[][]> {
  if (env.EMBEDDING_PROVIDER === 'local') return localEmbed(values);
  remote ??= createRemoteEmbedding();
  const { embeddings } = await embedMany({
    model: remote.model,
    values,
    providerOptions: remote.providerOptions,
  });
  return embeddings;
}

/** 批量向量化文档片段（分批处理，控制内存和单次请求条数） */
export async function embedTexts(values: string[]): Promise<number[][]> {
  const result: number[][] = [];
  for (let i = 0; i < values.length; i += env.EMBEDDING_BATCH_SIZE) {
    result.push(...(await embedBatch(values.slice(i, i + env.EMBEDDING_BATCH_SIZE))));
  }
  assertDim(result[0]);
  return result;
}

/** 向量化用户问题（本地 bge 模型需要加检索指令前缀） */
export async function embedQuery(query: string): Promise<number[]> {
  const prefix = env.EMBEDDING_PROVIDER === 'local' ? env.EMBEDDING_QUERY_PREFIX : '';
  const [embedding] = await embedBatch([`${prefix}${query}`]);
  assertDim(embedding);
  return embedding!;
}
