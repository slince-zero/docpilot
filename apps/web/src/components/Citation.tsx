import type { SourceChunk } from '@docpilot/shared';
import { focusSource } from '../lib/citations';

interface CitationProps {
  n: number;
  source?: SourceChunk;
  anchorId: string;
}

/** 回答中的引用角标：悬停预览原文片段，点击定位到来源列表 */
export function Citation({ n, source, anchorId }: CitationProps) {
  if (!source) return <sup className="font-sans text-ink-4">[{n}]</sup>;

  const snippet = source.content.length > 320 ? `${source.content.slice(0, 320)}…` : source.content;

  return (
    <span className="group relative inline-block align-baseline">
      <button
        type="button"
        onClick={() => focusSource(anchorId)}
        className="mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-px items-center justify-center rounded-md bg-sand px-1 font-sans text-[11px] font-medium text-ink-3 no-underline transition-colors hover:bg-brand hover:text-white"
        aria-label={`查看来源 ${n}`}
      >
        {n}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-20 mb-2 w-80 -translate-x-1/2 translate-y-1 rounded-xl border border-line bg-surface p-3 text-left font-sans text-xs leading-5 opacity-0 shadow-[0_8px_30px_rgba(20,20,19,0.12)] transition duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100"
      >
        <span className="block font-medium text-ink">{source.title}</span>
        <span className="mt-0.5 block truncate text-ink-4">
          {source.headingPath || '—'} · {source.source}:{source.startLine}-{source.endLine}
        </span>
        <span className="mt-2 block max-h-40 overflow-hidden border-t border-line pt-2 whitespace-pre-wrap text-ink-3">
          {snippet}
        </span>
      </span>
    </span>
  );
}
