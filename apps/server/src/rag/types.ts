import type { SourceChunk } from '@docpilot/shared';

/**
 * 单路检索（向量或全文）返回的候选片段，比最终的 SourceChunk 少两个字段：
 * - index：最终展示的引用编号，要等 RRF 融合、排好最终顺序后才能确定
 * - matchedBy：是否命中多路检索，要等两路结果都拿到、合并去重后才知道
 */
export type RetrievalCandidate = Omit<SourceChunk, 'index' | 'matchedBy'>;
