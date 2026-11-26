import type { DocumentInfo, HealthInfo } from '../lib/api';
import { IconButton } from './IconButton';
import { FileIcon, PanelLeftIcon, PlusIcon, SparkMark } from './icons';

interface SidebarProps {
  onClose: () => void;
  onNewChat: () => void;
  health?: HealthInfo;
  healthError?: string;
  documents?: DocumentInfo[];
}

export function Sidebar({ onClose, onNewChat, health, healthError, documents }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[272px] shrink-0 flex-col border-r border-line bg-sidebar md:static">
      <div className="flex h-14 items-center justify-between px-3">
        <div className="flex items-center gap-2 pl-1.5">
          <SparkMark className="size-5 text-brand" />
          <span className="font-serif text-[19px] text-ink">DocPilot</span>
        </div>
        <IconButton label="收起侧边栏" onClick={onClose}>
          <PanelLeftIcon />
        </IconButton>
      </div>

      <div className="px-2">
        <button
          type="button"
          onClick={onNewChat}
          className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium text-ink-2 transition-colors hover:bg-sand-strong/70"
        >
          <span className="grid size-6 place-items-center rounded-full bg-brand text-white transition-transform group-hover:scale-105">
            <PlusIcon className="size-3.5" />
          </span>
          新对话
        </button>
      </div>

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        <p className="px-2 pb-1.5 text-xs font-medium text-ink-4">
          知识库{documents?.length ? ` · ${documents.length}` : ''}
        </p>
        {documents === undefined ? (
          <p className="px-2 py-1.5 text-sm text-ink-4">加载中…</p>
        ) : documents.length === 0 ? (
          <div className="mx-1 rounded-lg border border-dashed border-line-strong px-3 py-3 text-xs leading-5 text-ink-3">
            还没有导入文档，运行
            <code className="mx-1 rounded bg-sand px-1 py-0.5 font-mono text-[11px]">
              pnpm ingest ./sample-docs
            </code>
            后刷新页面。
          </div>
        ) : (
          <ul className="space-y-0.5">
            {documents.map((doc) => (
              <li
                key={doc.id}
                title={doc.source}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink-2 transition-colors hover:bg-sand-strong/70"
              >
                <FileIcon className="size-4 shrink-0 text-ink-4" />
                <span className="min-w-0 flex-1 truncate">{doc.title}</span>
                <span className="shrink-0 text-xs text-ink-4">{doc.chunks} 块</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-line px-4 py-3">
        <Status health={health} error={healthError} />
      </div>
    </aside>
  );
}

function Status({ health, error }: { health?: HealthInfo; error?: string }) {
  const state = health?.ok ? 'ok' : health || error ? 'error' : 'loading';
  const text = {
    ok: health?.model ? `${health.provider ? `${health.provider} · ` : ''}${health.model}` : '已连接',
    error: health ? '数据库未连接' : '后端未连接',
    loading: '连接中…',
  }[state];

  return (
    <div className="flex items-center gap-2 text-xs text-ink-3" title={error}>
      <span
        className={`size-2 shrink-0 rounded-full ${
          state === 'ok' ? 'bg-success' : state === 'error' ? 'bg-danger' : 'bg-ink-4'
        }`}
      />
      <span className="truncate">{text}</span>
    </div>
  );
}
