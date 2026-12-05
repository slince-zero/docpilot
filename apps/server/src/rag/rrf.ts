/**
 * RRF（Reciprocal Rank Fusion，倒数排名融合）：把多路检索各自的排序结果合并成一个排序。
 *
 * 原理很简单：不比较两种检索「分数」本身（向量的余弦相似度和全文检索的 ts_rank 根本不是
 * 同一个量纲，没法直接相加），只看每个文档在每一路结果里的"排名"。排名第 i（从 0 开始）的
 * 文档得分是 1 / (k + i + 1)；一个文档如果同时出现在多路结果里，把每一路的得分加起来。
 * k 是一个平滑常数，业界通用默认值是 60——这是 RRF 原始论文和主流搜索引擎（如
 * Elasticsearch、OpenSearch）都在用的值，不需要针对具体场景调参。
 */
export const RRF_K = 60;

/**
 * @param rankings 多路检索结果，每一路是按相关性从高到低排好序的 id 列表
 * @returns id -> 融合后的分数（越大越相关），尚未排序
 */
export function fuseRankings(rankings: string[][]): Map<string, number> {
  const scores = new Map<string, number>();
  for (const ranking of rankings) {
    ranking.forEach((id, rank) => {
      scores.set(id, (scores.get(id) ?? 0) + 1 / (RRF_K + rank + 1));
    });
  }
  return scores;
}
