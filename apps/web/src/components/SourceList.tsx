import type { SourceChunk } from '@docpilot/shared';
import { sourceAnchorId } from '../lib/citations';
import { ChevronDownIcon, FileIcon } from './icons';

export function SourceList({ sources, messageId }: { sources: SourceChunk[]; messageId: string }) {
  return (
    <details className="group/sources mt-4">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink-3 transition-colors select-none hover:bg-sand hover:text-ink [&::-webkit-details-marker]:hidden">
        <FileIcon className="size-3.5" />
        {sources.length} 个参考来源
        <ChevronDownIcon className="size-3.5 transition-transform group-open/sources:rotate-180" />
      </summary>
      <ol className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {sources.map((s) => (
          <li
            key={s.id}
            id={sourceAnchorId(messageId, s.index)}
            className="px-3 py-2.5 text-xs transition-colors duration-500"
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-sand px-1 font-medium text-ink-3">
                {s.index}
              </span>
              <span className="truncate text-[13px] font-medium text-ink-2">{s.title}</span>
              <span className="ml-auto shrink-0 text-ink-4">{(s.similarity * 100).toFixed(0)}%</span>
            </div>
            <div className="mt-1 truncate pl-7 text-ink-4">
              {s.headingPath || '—'} · {s.source}:{s.startLine}-{s.endLine}
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}
