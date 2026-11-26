import { useState, type KeyboardEvent } from 'react';
import { ArrowUpIcon, BookIcon, StopIcon } from './icons';

interface ComposerProps {
  busy: boolean;
  model?: string;
  onSend: (text: string) => void;
  onStop: () => void;
}

export function Composer({ busy, model, onSend, onStop }: ComposerProps) {
  const [value, setValue] = useState('');
  const canSend = value.trim().length > 0 && !busy;

  const submit = () => {
    const text = value.trim();
    if (!text || busy) return;
    onSend(text);
    setValue('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // isComposing：中文输入法选词时按回车不发送
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="rounded-[20px] border border-line bg-surface shadow-[0_4px_20px_rgba(20,20,19,0.04)] transition-[border-color,box-shadow] focus-within:border-line-strong focus-within:shadow-[0_4px_24px_rgba(20,20,19,0.09)]"
    >
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
        autoFocus
        placeholder="向文档提问…"
        className="field-sizing-content block max-h-60 min-h-[52px] w-full resize-none bg-transparent px-4 pt-4 pb-1 text-[15px] leading-6 text-ink outline-none placeholder:text-ink-4"
      />
      <div className="flex items-center justify-between gap-2 px-3 pt-1 pb-3">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2 py-1 text-xs text-ink-3">
          <BookIcon className="size-3.5" />
          文档问答
        </span>
        <div className="flex min-w-0 items-center gap-3">
          {model && <span className="hidden truncate text-xs text-ink-4 sm:inline">{model}</span>}
          {busy ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="停止生成"
              title="停止生成"
              className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink text-canvas transition-opacity hover:opacity-85"
            >
              <StopIcon />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="发送"
              title="发送（Enter）"
              className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
            >
              <ArrowUpIcon className="size-4" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
