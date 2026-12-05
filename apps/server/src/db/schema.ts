import { sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, uuid, vector } from 'drizzle-orm/pg-core';
import { env } from '../env';

// 向量维度需与向量模型输出一致，统一从 env.ts 读取（它的默认值 512 和校验逻辑是唯一来源，
// 这里不再重复写一份默认值，避免两处默认值不一致导致维度错位）
export const EMBEDDING_DIM = env.EMBEDDING_DIM;

export const documents = pgTable('documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** 文档相对路径，作为唯一键，重复导入时覆盖 */
  source: text('source').notNull().unique(),
  title: text('title').notNull(),
  /** 内容哈希，未变化的文档跳过重新向量化 */
  hash: text('hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const chunks = pgTable(
  'chunks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // 所属文档的 ID；文档被删除时，其关联的切片也会被删除,其中 references 表示设置外键
    documentId: uuid('document_id')
      .notNull()
      .references(() => documents.id, { onDelete: 'cascade' }),
    chunkIndex: integer('chunk_index').notNull(),
    content: text('content').notNull(),
    headingPath: text('heading_path').notNull().default(''),
    startLine: integer('start_line').notNull(),
    endLine: integer('end_line').notNull(),
    tokenCount: integer('token_count').notNull(),
    embedding: vector('embedding', { dimensions: EMBEDDING_DIM }).notNull(),
  },
  (t) => [
    // index 是用来定义数据库索引，加快特定查询
    // HNSW 向量索引，使用余弦距离加速近似相似度搜索
    index('chunks_embedding_idx').using('hnsw', t.embedding.op('vector_cosine_ops')),
    index('chunks_document_idx').on(t.documentId),
    /**
     * 全文检索索引：对 content 建 GIN 索引。分词配置用 'simple' 而不是 'english'——
     * 'simple' 只做小写转换，不做英文词干还原（stemming）也不去停用词，能保留
     * "useEffect"、"v7.0.2" 这类标识符和版本号的原样匹配（这正是向量检索的短板，
     * 两者互补，见 rag/fulltext.ts）。PostgreSQL 内置的分词器对中文没有真正的分词
     * 能力，连续汉字会被当成一整个词元，所以这个索引对中文长句基本不起作用。
     * 'simple' 这里写成字面量而不是变量，是因为查询端（rag/fulltext.ts）必须用
     * 完全相同的表达式才能命中这个索引——这两处要一起改。
     */
    index('chunks_content_fts_idx').using('gin', sql`to_tsvector('simple', ${t.content})`),
  ],
);

// $inferSelect 是 Drizzle 提供的一个类型推导工具
export type Document = typeof documents.$inferSelect;
export type Chunk = typeof chunks.$inferSelect;
