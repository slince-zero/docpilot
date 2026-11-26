import { SparkMark } from './icons';

const EXAMPLES = ['DocPilot 的文档是怎么切块的？', '为什么 RAG 要做混合检索？', '怎么把模型换成 DeepSeek？'];

function greetingText() {
  const hour = new Date().getHours();
  if (hour < 5) return '夜深了';
  if (hour < 11) return '早上好';
  if (hour < 13) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function Greeting() {
  return (
    <h2 className="mb-8 flex items-center justify-center gap-3 text-center font-serif text-[32px] leading-tight font-normal text-ink-2 sm:text-[40px]">
      <SparkMark className="size-8 shrink-0 text-brand sm:size-9" />
      {greetingText()}，想查点什么？
    </h2>
  );
}

export function Suggestions({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="mt-4 flex flex-wrap justify-center gap-2">
      {EXAMPLES.map((q) => (
        <button
          key={q}
          type="button"
          onClick={() => onPick(q)}
          className="rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-ink-3 transition-colors hover:border-line-strong hover:bg-sand hover:text-ink"
        >
          {q}
        </button>
      ))}
    </div>
  );
}
