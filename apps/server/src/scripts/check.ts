/**
 * 连通性自检：分别测试对话模型和向量模型
 * 用法（在仓库根目录）：pnpm check
 */
import { env } from '../env';
import { generateText } from 'ai';
import { chatModel, chatModelLabel } from '../ai/models';
import { embedQuery, embedTexts } from '../rag/embed';

async function checkChat() {
  const started = Date.now();
  const { text, usage } = await generateText({
    model: chatModel,
    prompt: '用一句话介绍你自己。',
  });
  console.log(`✅ 对话模型 ${chatModelLabel}（${Date.now() - started}ms，${usage.totalTokens ?? '?'} tokens）`);
  console.log(`   → ${text.trim().slice(0, 120)}`);
}

async function checkEmbedding() {
  const started = Date.now();
  const [doc] = await embedTexts(['DocPilot 按 Markdown 标题层级切块。']);
  const query = await embedQuery('文档是怎么切块的？');
  const similarity = doc!.reduce((sum, v, i) => sum + v * query[i]!, 0);
  console.log(
    `✅ 向量模型 ${env.EMBEDDING_PROVIDER} / ${env.EMBEDDING_MODEL}（${doc!.length} 维，${Date.now() - started}ms）`,
  );
  console.log(`   → 示例问题与文档的相似度 ${similarity.toFixed(3)}`);
}

let failed = false;
for (const [name, fn] of [
  ['对话模型', checkChat],
  ['向量模型', checkEmbedding],
] as const) {
  try {
    await fn();
  } catch (err) {
    failed = true;
    console.error(`❌ ${name}失败：${(err as Error).message}`);
  }
}
process.exit(failed ? 1 : 0);
