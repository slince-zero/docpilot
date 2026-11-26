/**
 * Markdown 切块：先按标题层级切成章节，章节过长时再按段落滑窗切分（带重叠）。
 * 代码块内部的 "#" 不会被当成标题，代码块也不会被从中间拆开（除非单块超长）。
 */

export interface TextChunk {
  content: string;
  /** 例如 "快速开始 › 安装" */
  headingPath: string;
  startLine: number;
  endLine: number;
  tokenCount: number;
}

export interface ChunkOptions {
  /** 每块最大 token 数（估算） */
  maxTokens?: number;
  /** 相邻块的重叠 token 数（估算） */
  overlapTokens?: number;
}

interface Section {
  headings: string[];
  lines: string[];
  startLine: number;
  hasHeading: boolean;
}

interface Para {
  text: string;
  start: number;
  end: number;
}

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;

/** 粗略估算 token：中日韩字符约 1 token/字，其他约 4 字符/token */
export function estimateTokens(text: string): number {
  const cjk = (text.match(/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af]/g) ?? []).length;
  return Math.ceil(cjk + (text.length - cjk) / 4);
}

function splitSections(markdown: string): Section[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const sections: Section[] = [];
  let stack: string[] = [];
  let current: Section = { headings: [], lines: [], startLine: 1, hasHeading: false };
  let inFence = false;

  const pushCurrent = () => {
    const body = current.hasHeading ? current.lines.slice(1) : current.lines;
    if (body.some((l) => l.trim() !== '')) sections.push(current);
  };

  lines.forEach((line, i) => {
    if (FENCE.test(line)) inFence = !inFence;
    const match = inFence ? null : HEADING.exec(line);
    if (match) {
      pushCurrent();
      const level = match[1]!.length;
      stack = stack.slice(0, level - 1);
      stack[level - 1] = match[2]!.trim();
      current = {
        headings: stack.filter(Boolean),
        lines: [line],
        startLine: i + 1,
        hasHeading: true,
      };
    } else {
      current.lines.push(line);
    }
  });
  pushCurrent();
  return sections;
}

function splitParagraphs(section: Section): Para[] {
  const paras: Para[] = [];
  let buf: string[] = [];
  let start = section.startLine;
  let inFence = false;

  section.lines.forEach((line, idx) => {
    const lineNo = section.startLine + idx;
    if (FENCE.test(line)) inFence = !inFence;
    if (!inFence && line.trim() === '') {
      if (buf.length) paras.push({ text: buf.join('\n'), start, end: lineNo - 1 });
      buf = [];
    } else {
      if (!buf.length) start = lineNo;
      buf.push(line);
    }
  });
  if (buf.length) {
    paras.push({ text: buf.join('\n'), start, end: section.startLine + section.lines.length - 1 });
  }
  return paras;
}

/** 单个段落仍超长时，按字符硬切 */
function hardSplit(para: Para, maxTokens: number): Para[] {
  const tokens = estimateTokens(para.text);
  if (tokens <= maxTokens) return [para];
  const size = Math.max(200, Math.floor((para.text.length * maxTokens) / tokens));
  const pieces: Para[] = [];
  for (let i = 0; i < para.text.length; i += size) {
    pieces.push({ text: para.text.slice(i, i + size), start: para.start, end: para.end });
  }
  return pieces;
}

function windowParagraphs(paras: Para[], maxTokens: number, overlapTokens: number): Para[] {
  const out: Para[] = [];
  let current: Para[] = [];
  let currentTokens = 0;
  let fresh = 0; // 自上次输出后新加入的段落数，避免只含重叠内容的重复块

  const flush = () => {
    out.push({
      text: current.map((p) => p.text).join('\n\n'),
      start: current[0]!.start,
      end: current[current.length - 1]!.end,
    });
    // 保留末尾若干段作为下一块的重叠
    const keep: Para[] = [];
    let kept = 0;
    for (let i = current.length - 1; i >= 0; i--) {
      const t = estimateTokens(current[i]!.text);
      if (kept + t > overlapTokens) break;
      keep.unshift(current[i]!);
      kept += t;
    }
    current = keep;
    currentTokens = kept;
    fresh = 0;
  };

  for (const para of paras.flatMap((p) => hardSplit(p, maxTokens))) {
    const t = estimateTokens(para.text);
    if (currentTokens + t > maxTokens && fresh > 0) flush();
    if (currentTokens + t > maxTokens) {
      current = [];
      currentTokens = 0;
    }
    current.push(para);
    currentTokens += t;
    fresh++;
  }
  if (fresh > 0) flush();
  return out;
}

export function chunkMarkdown(markdown: string, options: ChunkOptions = {}): TextChunk[] {
  const { maxTokens = 700, overlapTokens = 80 } = options;
  const result: TextChunk[] = [];

  for (const section of splitSections(markdown)) {
    const headingPath = section.headings.join(' › ');
    const text = section.lines.join('\n').trim();
    const pieces =
      estimateTokens(text) <= maxTokens
        ? [{ text, start: section.startLine, end: section.startLine + section.lines.length - 1 }]
        : windowParagraphs(splitParagraphs(section), maxTokens, overlapTokens);

    for (const piece of pieces) {
      const content = piece.text.trim();
      if (!content) continue;
      result.push({
        content,
        headingPath,
        startLine: piece.start,
        endLine: piece.end,
        tokenCount: estimateTokens(content),
      });
    }
  }
  return result;
}
