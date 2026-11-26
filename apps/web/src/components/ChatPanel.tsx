import { useChat } from '@ai-sdk/react';
import type { DocMessage } from '@docpilot/shared';
import { DefaultChatTransport } from 'ai';
import { useEffect, useRef } from 'react';
import { Composer } from './Composer';
import { EmptyState } from './EmptyState';
import { MessageItem } from './MessageItem';

const transport = new DefaultChatTransport<DocMessage>({ api: '/api/chat' });

export function ChatPanel() {
  const { messages, sendMessage, status, stop, error, regenerate } = useChat<DocMessage>({
    transport,
  });
  const bottomRef = useRef<HTMLDivElement>(null);
  const busy = status === 'submitted' || status === 'streaming';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, status]);

  const send = (text: string) => void sendMessage({ text });

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-6">
          {messages.length === 0 ? (
            <EmptyState onPick={send} />
          ) : (
            <div className="space-y-6">
              {messages.map((m) => (
                <MessageItem key={m.id} message={m} />
              ))}
              {status === 'submitted' && <Thinking />}
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              请求失败：{error.message}
              <button
                type="button"
                onClick={() => void regenerate()}
                className="ml-2 font-medium underline underline-offset-2"
              >
                重试
              </button>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <Composer busy={busy} onSend={send} onStop={() => void stop()} />
    </div>
  );
}

function Thinking() {
  return (
    <div className="flex items-center gap-2 pl-11 text-sm text-slate-500">
      <span className="flex gap-1">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="size-1.5 animate-bounce rounded-full bg-indigo-400"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
      正在检索文档…
    </div>
  );
}
