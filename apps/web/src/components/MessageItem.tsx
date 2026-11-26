import type { DocMessage } from '@docpilot/shared';
import { useState } from 'react';
import { Answer } from './Answer';
import { IconButton } from './IconButton';
import { CheckIcon, CopyIcon, RetryIcon, SparkMark } from './icons';
import { SourceList } from './SourceList';

interface MessageItemProps {
  message: DocMessage;
  streaming: boolean;
  onRegenerate?: () => void;
}

export function MessageItem({ message, streaming, onRegenerate }: MessageItemProps) {
  const text = message.parts.flatMap((p) => (p.type === 'text' ? [p.text] : [])).join('');

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl bg-sand px-4 py-2.5 text-[15px] leading-7 break-words whitespace-pre-wrap text-ink">
          {text}
        </div>
      </div>
    );
  }

  const sources = message.metadata?.sources ?? [];
  const tokens = message.metadata?.totalTokens;

  return (
    <div className="group/message">
      <Answer text={text} sources={sources} messageId={message.id} />
      {sources.length > 0 && <SourceList sources={sources} messageId={message.id} />}

      <div className="mt-3 flex h-8 items-center gap-0.5">
        {streaming ? (
          <SparkMark className="size-5 animate-spin-slow text-brand" />
        ) : (
          <>
            <SparkMark className="mr-2 size-5 text-brand" />
            <CopyButton text={text} />
            {onRegenerate && (
              <IconButton label="重新生成" size="sm" onClick={onRegenerate}>
                <RetryIcon className="size-4" />
              </IconButton>
            )}
            {tokens != null && <span className="ml-2 text-xs text-ink-4">{tokens} tokens</span>}
          </>
        )}
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <IconButton label={copied ? '已复制' : '复制'} size="sm" onClick={() => void copy()}>
      {copied ? <CheckIcon className="size-4 text-success" /> : <CopyIcon className="size-4" />}
    </IconButton>
  );
}
