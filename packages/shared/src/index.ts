import type { UIMessage } from 'ai';

/** 检索命中的文档片段，前后端共用 */
export interface SourceChunk {
  id: string;
  /** 引用编号，从 1 开始，对应回答里的 [1] [2] */
  index: number;
  title: string;
  /** 文档的相对路径 */
  source: string;
  /** 标题层级，如 "快速开始 › 安装" */
  headingPath: string;
  startLine: number;
  endLine: number;
  content: string;
  /** 余弦相似度 0~1 */
  similarity: number;
  /** 这条片段是被哪种检索方式找到的：'vector' 向量检索、'fulltext' 全文检索，可能同时命中两种 */
  matchedBy: ('vector' | 'fulltext')[];
}

/** 随助手消息一起下发的元数据 */
export interface DocMessageMetadata {
  sources?: SourceChunk[];
  model?: string;
  totalTokens?: number;
}

export type DocMessage = UIMessage<DocMessageMetadata>;
