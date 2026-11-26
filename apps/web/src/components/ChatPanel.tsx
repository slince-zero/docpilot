import { useChat } from '@ai-sdk/react';
import type { DocMessage } from '@docpilot/shared';
import { DefaultChatTransport } from 'ai';
import { useEffect, useRef } from 'react';
import { Composer } from './Composer';
import { Greeting, Suggestions } from './EmptyState';
import { SparkMark } from './icons';
import { MessageItem } from './MessageItem';

const transport = new DefaultChatTransport<DocMessage>({ api: '/api/chat' });

export function ChatPanel({ model }: { model?: string }) {
  const { messages, sendMessage, status, stop, error, regenerate } = useChat<DocMessage>({
    transport,
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  // 用户停留在底部附近时才自动跟随滚动，往上翻看时不打扰
  const stickToBottom = useRef(true);
  const busy = status === 'submitted' || status === 'streaming';

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  const send = (text: string) => {
    stickToBottom.current = true;
    void sendMessage({ text });
  };

  const composer = (
    <Composer busy={busy} model={model} onSend={send} onStop={() => void stop()} />
  );

  // 空状态：问候语 + 居中输入框，和 Claude 首页一致
  if (messages.length === 0) {
    return (
      <div className="flex h-full overflow-y-auto">
        <div className="m-auto w-full max-w-[680px] px-4 pb-[12vh]">
          <Greeting />
          {composer}
          <Suggestions onPick={send} />
        </div>
      </div>
    );
  }

  const last = messages[messages.length - 1];

  return (
    <div className="flex h-full flex-col">
      <div ref={scrollRef} onScroll={onScroll} className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 pt-4 pb-10 sm:px-6">
          <div className="space-y-8">
            {messages.map((m) => (
              <MessageItem
                key={m.id}
                message={m}
                streaming={busy && m.id === last?.id}
                onRegenerate={
                  !busy && m.id === last?.id && m.role === 'assistant'
                    ? () => void regenerate()
                    : undefined
                }
              />
            ))}
          </div>

          {status === 'submitted' && (
            <div className="mt-8 flex items-center gap-2.5 text-sm text-ink-4">
              <SparkMark className="size-5 animate-spin-slow text-brand" />
              正在检索文档…
            </div>
          )}

          {error && (
            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger">
              <span className="min-w-0 break-words">请求失败：{error.message}</span>
              <button
                type="button"
                onClick={() => void regenerate()}
                className="shrink-0 rounded-lg border border-danger/30 px-2.5 py-1 text-xs font-medium hover:bg-danger/10"
              >
                重试
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 pb-3 sm:px-6">
        {composer}
        <p className="mt-2 text-center text-xs text-ink-4">
          DocPilot 只根据已导入的文档回答，重要信息请核对引用来源。
        </p>
      </div>
    </div>
  );
}
