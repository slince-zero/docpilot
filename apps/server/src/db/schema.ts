import { index, integer, pgTable, text, timestamp, uuid, vector } from 'drizzle-orm/pg-core';

// 向量维度需与向量模型输出一致（见 .env 中的 EMBEDDING_DIM）
export const EMBEDDING_DIM = Number(process.env.EMBEDDING_DIM ?? 1024);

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
    index('chunks_embedding_idx').using('hnsw', t.embedding.op('vector_cosine_ops')),
    index('chunks_document_idx').on(t.documentId),
  ],
);

export type Document = typeof documents.$inferSelect;
export type Chunk = typeof chunks.$inferSelect;
