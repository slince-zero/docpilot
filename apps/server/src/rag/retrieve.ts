import type { SourceChunk } from '@docpilot/shared';
import { cosineDistance, eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { chunks, documents } from '../db/schema';
import { env } from '../env';
import { embedQuery } from './embed';

/** 向量检索：返回与问题最相近的 Top-K 文档片段（M2 阶段在这里加入全文检索 + 重排） */
export async function retrieve(query: string, topK = env.TOP_K): Promise<SourceChunk[]> {
  const embedding = await embedQuery(query);
  const distance = cosineDistance(chunks.embedding, embedding);

  const rows = await db
    .select({
      id: chunks.id,
      content: chunks.content,
      headingPath: chunks.headingPath,
      startLine: chunks.startLine,
      endLine: chunks.endLine,
      title: documents.title,
      source: documents.source,
      distance: sql<number>`${distance}`.mapWith(Number),
    })
    .from(chunks)
    .innerJoin(documents, eq(chunks.documentId, documents.id))
    // 按距离升序排序才能用上 HNSW 索引
    .orderBy(distance)
    .limit(topK);

  return rows.map(({ distance: d, ...row }, i) => ({
    ...row,
    index: i + 1,
    similarity: Number((1 - d).toFixed(4)),
  }));
}
