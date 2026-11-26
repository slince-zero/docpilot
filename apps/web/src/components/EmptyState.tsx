const EXAMPLES = [
  'DocPilot 的文档是怎么切块的？',
  '为什么 RAG 要做混合检索？',
  '怎么把模型换成 DeepSeek？',
];

export function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="flex flex-col items-center pt-16 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-indigo-600 text-lg font-bold text-white">
        D
      </span>
      <h2 className="mt-4 text-xl font-semibold">向你的技术文档提问</h2>
      <p className="mt-1 text-sm text-slate-500">
        每个回答都会标注引用来源，悬停角标即可预览原文
      </p>
      <div className="mt-8 grid w-full max-w-md gap-2">
        {EXAMPLES.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onPick(q)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-left text-sm text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
