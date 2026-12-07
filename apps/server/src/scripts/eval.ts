import { generateText } from 'ai';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chatModel, chatModelLabel } from '../ai/models';
import { client } from '../db';
import { env, ROOT_DIR } from '../env';
import { buildInstructions } from '../rag/prompt';
import { retrieve, type RetrievalMode } from '../rag/retrieve';

type Evidence = { source: string; section: string; quote: string };
type Case = { id: string; question: string; category: string; answerable: boolean; ground_truth: { evidence: Evidence[] } };
type Source = { source: string; content: string };
type Score = { status: 'hit' | 'unmatched' | 'skipped' | 'unavailable'; score: number | null; reason?: string };
const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();

function scoreRetrieval(item: Case, sources: Source[], corpus: string[], docs: { source: string }[]): Score {
  if (!item.answerable) return { status: 'skipped', score: null, reason: '无答案题不计入检索指标' };
  if (env.TOP_K < 5) return { status: 'unavailable', score: null, reason: 'TOP_K 小于 5' };
  const evidence = item.ground_truth?.evidence;
  if (!Array.isArray(evidence) || !evidence.length) return { status: 'unavailable', score: null, reason: '缺少参考证据' };
  const matched: boolean[] = [];
  for (const e of evidence) {
    if (!corpus.includes(e.source) || typeof e.quote !== 'string' || !normalize(e.quote)) return { status: 'unavailable', score: null, reason: '参考证据无效' };
    const docsMatch = docs.filter((d) => e.source === d.source || e.source.endsWith('/' + d.source));
    if (docsMatch.length !== 1) return { status: 'unavailable', score: null, reason: `无法唯一匹配文档：${e.source}` };
    matched.push(sources.slice(0, 5).some((source) => source.source === docsMatch[0]!.source && normalize(source.content).includes(normalize(e.quote))));
  }
  return matched.every(Boolean) ? { status: 'hit', score: 1 } : { status: 'unmatched', score: 0, reason: '未精确匹配，请人工复核' };
}

async function main() {
  const { values } = parseArgs({
    options: {
      limit: { type: 'string' },
      retrieval: { type: 'string', default: 'hybrid' },
      'retrieval-only': { type: 'boolean', default: false },
    },
    strict: true,
  });
  const limitArg = values.limit;
  if (limitArg !== undefined && (!/^\d+$/.test(limitArg) || Number(limitArg) < 1)) {
    throw new Error('--limit 必须是正整数');
  }
  if (values.retrieval !== 'vector' && values.retrieval !== 'hybrid') {
    throw new Error('--retrieval 必须是 vector 或 hybrid');
  }
  const mode: RetrievalMode = values.retrieval;
  const retrievalOnly = values['retrieval-only'] ?? false;
  const input = await readFile(path.join(ROOT_DIR, 'eval/dataset.json'), 'utf8');
  const dataset = JSON.parse(input) as { version: string; corpus: string[]; cases: Case[] };
  if (!Array.isArray(dataset.cases) || !dataset.cases.length) throw new Error('评估集没有题目');
  const cases = limitArg === undefined ? dataset.cases : dataset.cases.slice(0, Number(limitArg));
  const docs = await client<{ source: string; hash: string }[]>`select source, hash from documents order by source`;
  // 评分只针对固定的评估语料：避免额外或过期文档改变检索结果。
  const usedSources = new Set<string>();
  for (const file of dataset.corpus) {
    const matches = docs.filter((doc) => file === doc.source || file.endsWith('/' + doc.source));
    if (matches.length !== 1 || usedSources.has(matches[0]!.source)) {
      throw new Error(`评估文档无法唯一对应数据库中的文档：${file}`);
    }
    const doc = matches[0]!;
    usedSources.add(doc.source);
    const content = await readFile(path.join(ROOT_DIR, file));
    const hash = createHash('sha256').update(content).digest('hex');
    if (hash !== doc.hash) throw new Error(`数据库文档与评估文档版本不一致：${file}，请先重新导入`);
  }
  if (docs.length !== usedSources.size) throw new Error('数据库中包含评估语料以外的文档，请使用隔离的评估数据库');
  const results: Array<Case & { retrievalScore: Score; sources?: Source[]; answer?: string; usage?: unknown; error?: string }> = [];
  for (const [i, item] of cases.entries()) {
    console.log(`[${i + 1}/${cases.length}] ${item.id}`);
    let sources;
    try {
      sources = await retrieve(item.question, env.TOP_K, mode);
    } catch (error) {
      results.push({ ...item, retrievalScore: { status: 'unavailable', score: null, reason: '检索失败' }, error: error instanceof Error ? error.message : String(error) });
      console.error(`  检索失败: ${item.id}`);
      continue;
    }
    const retrievalScore = scoreRetrieval(item, sources, dataset.corpus, docs);
    if (retrievalOnly) {
      results.push({ ...item, sources, retrievalScore });
      continue;
    }
    try {
      const response = await generateText({ model: chatModel, instructions: buildInstructions(sources), prompt: item.question });
      results.push({ ...item, sources, retrievalScore, answer: response.text, usage: response.usage });
    } catch (error) {
      results.push({ ...item, sources, retrievalScore, error: error instanceof Error ? error.message : String(error) });
      console.error(`  回答生成失败: ${item.id}`);
    }
  }
  const failures = results.filter((r) => 'error' in (r as object)).length;
  const scored = results.filter((r) => r.answerable && r.retrievalScore.score !== null);
  const answerable = results.filter((r) => r.answerable).length;
  const hits = scored.filter((r) => r.retrievalScore.score === 1).length;
  const retrievalSummary = { metric: 'top5_all_evidence_exact_match', answerable, hits,
    unmatched: scored.length - hits, unavailable: answerable - scored.length,
    skipped: results.length - answerable, rate: answerable && scored.length === answerable ? hits / answerable : null,
    definition: '前5条中同源片段完整包含每条证据原文（忽略空白）才算命中；未匹配需复核。' };
  const report = { createdAt: new Date().toISOString(), datasetVersion: dataset.version,
    datasetSha256: createHash('sha256').update(input).digest('hex'), corpus: dataset.corpus,
    config: { chatModel: chatModelLabel, embeddingProvider: env.EMBEDDING_PROVIDER, embeddingModel: env.EMBEDDING_MODEL, topK: env.TOP_K, retrieval: mode, retrievalOnly },
    indexedDocuments: docs, note: '切块参数未记录在索引中，不能从当前环境变量推断历史入库参数。检索分数不评价回答质量。', retrievalSummary,
    total: cases.length, failures, results };
  const dir = path.join(ROOT_DIR, 'eval/results');
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `run-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  await writeFile(file, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`结果已保存：${file}；成功 ${cases.length - failures}，失败 ${failures}。`);
  console.log(retrievalSummary.rate === null ? '检索分数不可用，请查看各题状态。' : `Top 5 证据命中率：${hits}/${answerable} (${(retrievalSummary.rate * 100).toFixed(1)}%)`);
  if (failures) process.exitCode = 1;
}

main().catch((error) => { console.error('评测失败：', error.message); process.exitCode = 1; }).finally(() => client.end());
