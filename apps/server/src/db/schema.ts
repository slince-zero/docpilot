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
  ],
);

// $inferSelect 是 Drizzle 提供的一个类型推导工具
export type Document = typeof documents.$inferSelect;
export type Chunk = typeof chunks.$inferSelect;
