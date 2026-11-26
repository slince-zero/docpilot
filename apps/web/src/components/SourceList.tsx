import type { SourceChunk } from '@docpilot/shared';
import { sourceAnchorId } from '../lib/citations';

export function SourceList({ sources, messageId }: { sources: SourceChunk[]; messageId: string }) {
  return (
    <details className="group mt-3 rounded-lg border border-slate-200 bg-white">
      <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-slate-600 select-none">
        参考来源（{sources.length}）
      </summary>
      <ol className="divide-y divide-slate-100 border-t border-slate-100">
        {sources.map((s) => (
          <li
            key={s.id}
            id={sourceAnchorId(messageId, s.index)}
            className="px-3 py-2 text-xs transition-colors duration-500"
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-slate-100 px-1 font-medium text-slate-600">
                {s.index}
              </span>
              <span className="truncate font-medium text-slate-800">{s.title}</span>
              <span className="ml-auto shrink-0 text-slate-400">
                相似度 {(s.similarity * 100).toFixed(0)}%
              </span>
            </div>
            <div className="mt-0.5 truncate pl-7 text-slate-500">
              {s.headingPath || '—'} · {s.source}:{s.startLine}-{s.endLine}
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}
