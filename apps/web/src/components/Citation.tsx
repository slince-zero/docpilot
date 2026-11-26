import type { SourceChunk } from '@docpilot/shared';
import { focusSource } from '../lib/citations';

interface CitationProps {
  n: number;
  source?: SourceChunk;
  anchorId: string;
}

/** 回答中的引用角标：悬停预览原文片段，点击定位到来源列表 */
export function Citation({ n, source, anchorId }: CitationProps) {
  if (!source) return <sup className="text-slate-400">[{n}]</sup>;

  const snippet = source.content.length > 320 ? `${source.content.slice(0, 320)}…` : source.content;

  return (
    <span className="group relative inline-block align-baseline">
      <button
        type="button"
        onClick={() => focusSource(anchorId)}
        className="mx-0.5 inline-flex h-5 min-w-5 -translate-y-0.5 items-center justify-center rounded bg-indigo-50 px-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-600 hover:text-white"
        aria-label={`查看来源 ${n}`}
      >
        {n}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-20 mb-2 w-80 -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-3 text-left text-xs leading-5 opacity-0 shadow-xl transition group-hover:visible group-hover:opacity-100"
      >
        <span className="block font-semibold text-slate-800">{source.title}</span>
        <span className="block truncate text-slate-500">
          {source.headingPath || '—'} · {source.source}:{source.startLine}-{source.endLine}
        </span>
        <span className="mt-2 block max-h-40 overflow-hidden whitespace-pre-wrap text-slate-600">
          {snippet}
        </span>
      </span>
    </span>
  );
}
