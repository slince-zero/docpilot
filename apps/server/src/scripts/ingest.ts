/**
 * 文档入库：读取 Markdown → 切块 → 向量化 → 写入 Postgres
 * 用法（在仓库根目录）：pnpm ingest ./sample-docs
 */
import { env } from '../env';
import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { client, db } from '../db';
import { chunks, documents } from '../db/schema';
import { chunkMarkdown } from '../rag/chunker';
import { embedTexts } from '../rag/embed';

const EXTENSIONS = new Set(['.md', '.mdx']);
const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist']);

async function collectFiles(target: string): Promise<string[]> {
  const info = await stat(target);
  if (info.isFile()) return EXTENSIONS.has(path.extname(target)) ? [target] : [];
  const entries = await readdir(target, { withFileTypes: true });
  const nested = await Promise.all(
    entries
      .filter((e) => !(e.isDirectory() && IGNORED_DIRS.has(e.name)))
      .map((e) => collectFiles(path.join(target, e.name))),
  );
  return nested.flat();
}

function extractTitle(markdown: string, fallback: string): string {
  return /^#\s+(.+)$/m.exec(markdown)?.[1]?.trim() ?? fallback;
}

async function ingestFile(file: string, root: string) {
  const markdown = await readFile(file, 'utf8');
  const hash = createHash('sha256').update(markdown).digest('hex');
  const source = path.relative(root, file).split(path.sep).join('/') || path.basename(file);

  const [existing] = await db
    .select({ hash: documents.hash })
    .from(documents)
    .where(eq(documents.source, source));
  if (existing?.hash === hash) {
    console.log(`⏭  ${source}（未变化，跳过）`);
    return;
  }

  const title = extractTitle(markdown, path.basename(file, path.extname(file)));
  const pieces = chunkMarkdown(markdown, {
    maxTokens: env.CHUNK_MAX_TOKENS,
    overlapTokens: env.CHUNK_OVERLAP_TOKENS,
  });
  if (!pieces.length) {
    console.log(`⚠️  ${source}（没有可用内容）`);
    return;
  }

  // 向量化时带上标题路径，让片段的语义更完整
  const embeddings = await embedTexts(
    pieces.map((p) => `${title}${p.headingPath ? ` › ${p.headingPath}` : ''}\n\n${p.content}`),
  );

  await db.transaction(async (tx) => {
    await tx.delete(documents).where(eq(documents.source, source));
    const [doc] = await tx
      .insert(documents)
      .values({ source, title, hash })
      .returning({ id: documents.id });
    await tx.insert(chunks).values(
      pieces.map((p, i) => ({
        documentId: doc!.id,
        chunkIndex: i,
        content: p.content,
        headingPath: p.headingPath,
        startLine: p.startLine,
        endLine: p.endLine,
        tokenCount: p.tokenCount,
        embedding: embeddings[i]!,
      })),
    );
  });

  const tokens = pieces.reduce((sum, p) => sum + p.tokenCount, 0);
  console.log(`✅ ${source}：${pieces.length} 块，约 ${tokens} tokens`);
}

async function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error('用法：pnpm ingest <Markdown 文件或目录>');
    process.exit(1);
  }
  // pnpm 会把原始工作目录放在 INIT_CWD，这样相对路径按仓库根目录解析
  const target = path.resolve(process.env.INIT_CWD ?? process.cwd(), arg);
  const root = (await stat(target)).isDirectory() ? target : path.dirname(target);
  const files = await collectFiles(target);
  console.log(`📚 找到 ${files.length} 个文档，向量模型：${env.EMBEDDING_MODEL}（${env.EMBEDDING_PROVIDER}）`);

  for (const file of files) {
    try {
      await ingestFile(file, root);
    } catch (err) {
      console.error(`❌ ${file}：${(err as Error).message}`);
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => client.end());
