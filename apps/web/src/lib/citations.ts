// 代码块（含流式输出中尚未闭合的代码块）与行内代码，里面的 [1] 不当作引用
const CODE = /(```[\s\S]*?(?:```|$)|`[^`\n]*`)/g;
// [1]、[12]；排除 arr[1] 这类下标、[1](url) 链接和 [1]: 脚注定义
const CITE = /(?<![\w\\])\[(\d{1,2})\](?![(:])/g;

const HIGHLIGHT = 'bg-brand-soft';

/** 把回答中的 [n] 转成 Markdown 链接 [n](#cite-n)，再由自定义组件渲染成引用角标 */
export function linkifyCitations(markdown: string): string {
  return markdown
    .split(CODE)
    .map((segment, i) =>
      i % 2 === 1 ? segment : segment.replace(CITE, (_, n: string) => `[${n}](#cite-${n})`),
    )
    .join('');
}

export function sourceAnchorId(messageId: string, index: number) {
  return `source-${messageId}-${index}`;
}

/** 展开来源列表，滚动到对应条目并短暂高亮 */
export function focusSource(anchorId: string) {
  const el = document.getElementById(anchorId);
  if (!el) return;
  el.closest('details')?.setAttribute('open', '');
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.add(HIGHLIGHT);
  window.setTimeout(() => el.classList.remove(HIGHLIGHT), 1500);
}
