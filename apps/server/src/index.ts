import { env } from './env';
import type { DocMessage } from '@docpilot/shared';
import { serve } from '@hono/node-server';
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from 'ai';
import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { chatModel, chatModelLabel } from './ai/models';
import { count, eq } from 'drizzle-orm';
import { client, db } from './db';
import { chunks, documents } from './db/schema';
import { buildInstructions } from './rag/prompt';
import { retrieve } from './rag/retrieve';

const app = new Hono();
app.use('*', logger());

/** 取最后一条用户消息的纯文本，作为检索问题 */
function lastUserText(messages: DocMessage[]): string {
  const last = [...messages].reverse().find((m) => m.role === 'user');
  return (last?.parts ?? [])
    .flatMap((p) => (p.type === 'text' ? [p.text] : []))
    .join('\n')
    .trim();
}

app.get('/api/health', async (c) => {
  try {
    await client`select 1`;
    return c.json({ ok: true, provider: env.CHAT_PROVIDER, model: env.CHAT_MODEL });
  } catch (err) {
    return c.json({ ok: false, error: (err as Error).message }, 503);
  }
});

/** 调试用：只看检索结果，不调用大模型 */
app.post('/api/search', async (c) => {
  const { query } = await c.req.json<{ query?: string }>();
  if (!query?.trim()) return c.json({ error: 'query 不能为空' }, 400);
  return c.json(await retrieve(query));
});

/** 已导入的文档列表（侧边栏使用） */
app.get('/api/documents', async (c) => {
  const rows = await db
    .select({
      id: documents.id,
      title: documents.title,
      source: documents.source,
      chunks: count(chunks.id),
    })
    .from(documents)
    .leftJoin(chunks, eq(chunks.documentId, documents.id))
    .groupBy(documents.id)
    .orderBy(documents.source);
  return c.json(rows);
});

app.post('/api/chat', async (c) => {
  const { messages } = await c.req.json<{ messages: DocMessage[] }>();
  const question = lastUserText(messages);
  const sources = question ? await retrieve(question) : [];

  const result = streamText({
    model: chatModel,
    instructions: buildInstructions(sources),
    messages: await convertToModelMessages(messages),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      originalMessages: messages,
      messageMetadata: ({ part }) => {
        if (part.type === 'start') return { sources, model: chatModelLabel };
        if (part.type === 'finish') return { totalTokens: part.totalUsage.totalTokens };
      },
    }),
  });
});

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: err.message }, 500);
});

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`🚀 DocPilot server 已启动: http://localhost:${info.port}`);
});
