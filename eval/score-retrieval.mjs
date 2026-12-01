import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const normalise = (s) => s.replace(/\s+/g, ' ').trim();
async function main() {
  const [input, ...extra] = process.argv.slice(2);
  if (!input || extra.length) throw new Error('用法：pnpm eval:score <结果文件路径>');
  const report = JSON.parse(await readFile(input, 'utf8'));
  if (!Array.isArray(report.results) || !Array.isArray(report.indexedDocuments) || !Array.isArray(report.corpus)) throw new Error('结果文件格式不正确');
  if (!Number.isInteger(report.config?.topK) || report.config.topK < 5) throw new Error('原始结果的 topK 小于 5，不能计算 Top 5');
  const resultIds = new Set();
  const results = report.results.map((item) => {
    if (!item.id || resultIds.has(item.id) || typeof item.answerable !== 'boolean') throw new Error('题目 ID 重复或题目格式不正确');
    resultIds.add(item.id);
    if (!item.answerable) return { id: item.id, status: 'skipped', reason: '无答案题不计入检索指标' };
    if (item.error || !Array.isArray(item.sources)) return { id: item.id, status: 'error', reason: item.error || '缺少检索结果' };
    if (!Array.isArray(item.ground_truth?.evidence) || !item.ground_truth.evidence.length) throw new Error(`${item.id} 缺少参考证据`);
    const evidence = item.ground_truth.evidence.map((e) => {
      if (!report.corpus.includes(e.source) || typeof e.quote !== 'string' || !normalise(e.quote)) throw new Error(`${item.id} 的证据无效`);
      const matches = report.indexedDocuments.filter((d) => e.source === d.source || e.source.endsWith('/' + d.source));
      if (matches.length !== 1) throw new Error(`${item.id} 无法唯一确定证据对应的入库文档：${e.source}`);
      const ranks = item.sources.slice(0, 5).flatMap((s, i) => s.source === matches[0].source && typeof s.content === 'string' && normalise(s.content).includes(normalise(e.quote)) ? [i + 1] : []);
      return { source: e.source, section: e.section, quote: e.quote, matched: ranks.length > 0, ranks };
    });
    return { id: item.id, status: evidence.every((e) => e.matched) ? 'hit' : 'unmatched', evidence };
  });
  const count = (status) => results.filter((r) => r.status === status).length;
  const hits = count('hit'), unmatched = count('unmatched'), errors = count('error'), skipped = count('skipped');
  const answerable = hits + unmatched + errors;
  const rate = answerable && !errors ? hits / answerable : null;
  const output = { createdAt: new Date().toISOString(), inputFile: path.resolve(input), datasetSha256: report.datasetSha256,
    metric: 'top5_all_evidence_exact_match', definition: '每条参考证据在前5条中有同源片段完整包含原文（忽略空白），全部匹配才算命中；未匹配需人工复核。',
    total: results.length, answerable, hits, unmatched, errors, skipped, rate, results };
  const file = path.join(path.dirname(input), `score-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  await writeFile(file, JSON.stringify(output, null, 2) + '\n', { flag: 'wx' });
  for (const r of results) console.log(`${r.id.padEnd(14)} ${ { hit: '命中', unmatched: '未精确匹配（需复核）', skipped: '跳过无答案题', error: '运行失败' }[r.status] }`);
  console.log(`有答案 ${answerable} 题，命中 ${hits}，未精确匹配 ${unmatched}，运行失败 ${errors}，跳过 ${skipped}`);
  console.log(rate === null ? '存在运行失败或无可评分题目，不计算总分。' : `Top 5 全部证据精确命中率：${(rate * 100).toFixed(1)}%`);
  console.log(`统计结果：${file}`);
  if (errors) process.exitCode = 1;
}
main().catch((e) => { console.error(`统计失败：${e.message}`); process.exitCode = 1; });
