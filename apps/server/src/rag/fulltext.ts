import { cosineDistance, eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { chunks, documents } from '../db/schema';
import type { RetrievalCandidate } from './types';

/**
 * 全文检索：提取英文术语，用 PostgreSQL 对各个术语进行匹配。
 * 这是向量检索的互补手段，专门用来找 useEffect、v7.0.2 这类向量检索不敏感的精确关键词。
 *
 * 为了和向量检索的结果能公平融合，这里也带上 queryEmbedding 算出同样口径的 similarity
 * 字段（用于前端展示），实际排序用的是 ts_rank（关键词匹配程度），不是 similarity。
 *
 * 注意：下面 'simple' 是直接写在 SQL 文本里的字面量，不是通过参数绑定传入的——这是有意为之。
 * db/schema.ts 里的 GIN 索引定义成 to_tsvector('simple', content)，Postgres 只有在查询里
 * 出现一字不差的同一个表达式（同样是常量 'simple'，不是绑定参数）时才会去匹配并用上这个索引。
 * 如果以后要换分词配置，这里和 schema.ts 的索引定义要一起改。
 */
export async function fulltextSearch(
  query: string,
  queryEmbedding: number[],
  limit: number,
): Promise<RetrievalCandidate[]> {
  // 只提取英文术语、数字版本和标识符；每个术语独立解析，再以 OR 合并。
  // PostgreSQL 决定术语内部如何切分（如下划线或点号），无关键词时走向量检索。
  const terms = [...new Set((query.match(/[A-Za-z][A-Za-z0-9]*(?:[._-][A-Za-z0-9]+)*/g) ?? [])
    .map((term) => term.toLowerCase()))].slice(0, 20);
  if (!terms.length) return [];
  const tsq = sql`(${sql.join(terms.map((term) => sql`plainto_tsquery('simple', ${term})`), sql` || `)})`;
  const tsv = sql`to_tsvector('simple', ${chunks.content})`;
  const distance = cosineDistance(chunks.embedding, queryEmbedding);

  const rows = await db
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
    // 术语通过参数传入；各项以 OR 合并，任意术语匹配即可进入候选。
    .where(sql`${tsv} @@ ${tsq}`)
    .orderBy(sql`ts_rank(${tsv}, ${tsq}) desc`)
    .limit(limit);

  // 这里不加 index：最终展示的引用编号要等 retrieve() 把两路结果 RRF 融合、排好最终顺序后才确定
  return rows.map((row) => ({ ...row, similarity: Number(row.similarity.toFixed(4)) }));
}
