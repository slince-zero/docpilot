import { generateText } from 'ai';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chatModel, chatModelLabel } from '../ai/models';
import { client } from '../db';
import { env, ROOT_DIR } from '../env';
import { buildInstructions } from '../rag/prompt';
import { retrieve } from '../rag/retrieve';

type Case = { id: string; question: string; category: string; answerable: boolean; ground_truth: unknown };

async function main() {
  const args = process.argv.slice(2);
  const limitIndex = args.indexOf('--limit');
  if (args.some((arg, i) => arg !== '--limit' && i !== limitIndex + 1) ||
      (limitIndex >= 0 && (!/^\d+$/.test(args[limitIndex + 1] ?? '') || Number(args[limitIndex + 1]) < 1))) {
    throw new Error('用法：pnpm eval [--limit 正整数]');
  }
  const input = await readFile(path.join(ROOT_DIR, 'eval/dataset.json'), 'utf8');
  const dataset = JSON.parse(input) as { version: string; corpus: string[]; cases: Case[] };
  if (!Array.isArray(dataset.cases) || !dataset.cases.length) throw new Error('评估集没有题目');
  const cases = limitIndex < 0 ? dataset.cases : dataset.cases.slice(0, Number(args[limitIndex + 1]));
  const docs = await client`select source, hash from documents order by source`;
  const results: unknown[] = [];
  for (const [i, item] of cases.entries()) {
    console.log(`[${i + 1}/${cases.length}] ${item.id}`);
    try {
      const sources = await retrieve(item.question);
      const response = await generateText({ model: chatModel, instructions: buildInstructions(sources), prompt: item.question });
      results.push({ ...item, sources, answer: response.text, usage: response.usage });
    } catch (error) {
      results.push({ ...item, error: error instanceof Error ? error.message : String(error) });
      console.error(`  失败: ${item.id}`);
    }
  }
  const failures = results.filter((r) => 'error' in (r as object)).length;
  const report = { createdAt: new Date().toISOString(), datasetVersion: dataset.version,
    datasetSha256: createHash('sha256').update(input).digest('hex'), corpus: dataset.corpus,
    config: { chatModel: chatModelLabel, embeddingProvider: env.EMBEDDING_PROVIDER, embeddingModel: env.EMBEDDING_MODEL, topK: env.TOP_K },
    indexedDocuments: docs, note: '切块参数未记录在索引中，不能从当前环境变量推断历史入库参数。结果未自动评分。',
    total: cases.length, failures, results };
  const dir = path.join(ROOT_DIR, 'eval/results');
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `run-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  await writeFile(file, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`结果已保存：${file}；成功 ${cases.length - failures}，失败 ${failures}。需人工或 judge 评分。`);
  if (failures) process.exitCode = 1;
}

main().catch((error) => { console.error('评测失败：', error.message); process.exitCode = 1; }).finally(() => client.end());
