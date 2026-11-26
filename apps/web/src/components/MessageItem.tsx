import type { DocMessage } from '@docpilot/shared';
import { Answer } from './Answer';
import { SourceList } from './SourceList';

export function MessageItem({ message }: { message: DocMessage }) {
  const text = message.parts.flatMap((p) => (p.type === 'text' ? [p.text] : [])).join('');

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2.5 text-sm leading-6 whitespace-pre-wrap text-white">
          {text}
        </div>
      </div>
    );
  }

  const sources = message.metadata?.sources ?? [];
  const tokens = message.metadata?.totalTokens;

  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold text-indigo-600 ring-1 ring-slate-200">
        AI
      </span>
      <div className="min-w-0 flex-1">
        <Answer text={text} sources={sources} messageId={message.id} />
        {sources.length > 0 && <SourceList sources={sources} messageId={message.id} />}
        {tokens != null && <p className="mt-1.5 text-xs text-slate-400">{tokens} tokens</p>}
      </div>
    </div>
  );
}
