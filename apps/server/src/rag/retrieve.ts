import type { SourceChunk } from '@docpilot/shared';
import { cosineDistance, eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { chunks, documents } from '../db/schema';
import { env } from '../env';
import { embedQuery } from './embed';
import { fulltextSearch } from './fulltext';
import { fuseRankings } from './rrf';
import type { RetrievalCandidate } from './types';

/** 每路检索取多少候选再融合；比最终返回数量多取几倍，避免漏掉"只在一路里靠前"的结果 */
const CANDIDATE_MULTIPLIER = 4;
const MIN_CANDIDATES = 20;

/** 纯向量检索：按余弦距离从近到远取 limit 条 */
async function vectorSearch(queryEmbedding: number[], limit: number): Promise<RetrievalCandidate[]> {
  const distance = cosineDistance(chunks.embedding, queryEmbedding);

  return db
    .select({
      id: chunks.id,
      content: chunks.content,
      headingPath: chunks.headingPath,
      startLine: chunks.startLine,
      endLine: chunks.endLine,
      title: documents.title,
      source: documents.source,
      similarity: sql<number>`1 - (${distance})`.mapWith(Number),
    })
    .from(chunks)
    .innerJoin(documents, eq(chunks.documentId, documents.id))
    // 按距离升序排序才能用上 HNSW 索引
    .orderBy(distance)
    .limit(limit);
}

/**
 * 混合检索：向量检索 + 全文检索各取一批候选，用 RRF 融合成一个排序，取 Top-K。
 *
 * 为什么要两路都取、融合排序，而不是简单地"向量结果 + 全文结果去重拼接"：
 * 拼接会让排在后面那一路的结果永远吃亏（哪怕它其实更相关）；RRF 按"排名"而不是
 * "原始分数"融合，两种检索方式的分数量纲完全不同（余弦相似度 0~1，ts_rank 没有固定范围），
 * 没法直接比较分数大小，但"第几名"是可比的。
 */
export type RetrievalMode = 'vector' | 'hybrid';

export async function retrieve(query: string, topK = env.TOP_K, mode: RetrievalMode = 'hybrid'): Promise<SourceChunk[]> {
  const embedding = await embedQuery(query);
  if (mode === 'vector') {
    const rows = await vectorSearch(embedding, topK);
    return rows.map((row, i) => ({ ...row, index: i + 1, matchedBy: ['vector'] as const }));
  }
  const poolSize = Math.max(topK * CANDIDATE_MULTIPLIER, MIN_CANDIDATES);

  const [vectorRows, fulltextRows] = await Promise.all([
    vectorSearch(embedding, poolSize),
    // 全文检索也带上 queryEmbedding，只是为了算出和向量结果同口径的 similarity 字段用于展示；
    // 实际排序用的是关键词匹配程度（ts_rank），不是这个 similarity
    fulltextSearch(query, embedding, poolSize),
  ]);

  const byId = new Map<string, RetrievalCandidate>();
  const matchedBy = new Map<string, Set<'vector' | 'fulltext'>>();
  const record = (rows: RetrievalCandidate[], method: 'vector' | 'fulltext') => {
    for (const row of rows) {
      byId.set(row.id, row);
      if (!matchedBy.has(row.id)) matchedBy.set(row.id, new Set());
      matchedBy.get(row.id)!.add(method);
    }
  };
  record(vectorRows, 'vector');
  record(fulltextRows, 'fulltext');

  const fused = fuseRankings([vectorRows.map((r) => r.id), fulltextRows.map((r) => r.id)]);
  const ranked = [...fused.entries()].sort((a, b) => b[1] - a[1]).slice(0, topK);

  return ranked.map(([id], i) => ({
    ...byId.get(id)!,
    index: i + 1,
    matchedBy: [...matchedBy.get(id)!],
  }));
}
