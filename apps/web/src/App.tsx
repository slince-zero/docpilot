import { ChatPanel } from './components/ChatPanel';

export default function App() {
  return (
    <div className="flex h-dvh flex-col bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex items-center gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            D
          </span>
          <div>
            <h1 className="text-base leading-tight font-semibold">DocPilot</h1>
            <p className="text-xs text-slate-500">带引用来源的技术文档 AI 助手</p>
          </div>
        </div>
        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-600">
          M1 · 基础 RAG
        </span>
      </header>
      <main className="min-h-0 flex-1">
        <ChatPanel />
      </main>
    </div>
  );
}
