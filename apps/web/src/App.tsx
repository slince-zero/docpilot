import { useState } from 'react';
import { ChatPanel } from './components/ChatPanel';
import { IconButton } from './components/IconButton';
import { PanelLeftIcon, PlusIcon } from './components/icons';
import { Sidebar } from './components/Sidebar';
import { useJson, type DocumentInfo, type HealthInfo } from './lib/api';

const isDesktop = () => window.matchMedia('(min-width: 768px)').matches;

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(isDesktop);
  // 切换 key 让 ChatPanel 重新挂载，从而开始一段新对话
  const [chatKey, setChatKey] = useState(0);
  const health = useJson<HealthInfo>('/api/health');
  const docs = useJson<DocumentInfo[]>('/api/documents');

  const newChat = () => {
    setChatKey((k) => k + 1);
    if (!isDesktop()) setSidebarOpen(false);
  };

  return (
    <div className="flex h-dvh bg-canvas font-sans text-ink antialiased">
      {sidebarOpen && (
        <>
          <div
            className="fixed inset-0 z-20 bg-ink/20 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          <Sidebar
            onClose={() => setSidebarOpen(false)}
            onNewChat={newChat}
            health={health.data}
            healthError={health.error}
            documents={Array.isArray(docs.data) ? docs.data : docs.error ? [] : undefined}
          />
        </>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-1 px-3">
          {!sidebarOpen && (
            <>
              <IconButton label="展开侧边栏" onClick={() => setSidebarOpen(true)}>
                <PanelLeftIcon />
              </IconButton>
              <IconButton label="新对话" onClick={newChat}>
                <PlusIcon />
              </IconButton>
              <span className="ml-1.5 font-serif text-lg text-ink">DocPilot</span>
            </>
          )}
        </header>
        <div className="min-h-0 flex-1">
          <ChatPanel key={chatKey} model={health.data?.model} />
        </div>
      </main>
    </div>
  );
}
