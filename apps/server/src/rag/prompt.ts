import type { SourceChunk } from '@docpilot/shared';

export function buildInstructions(sources: SourceChunk[]): string {
  const context = sources.length
    ? sources
        .map(
          (s) =>
            `[${s.index}] 《${s.title}》${s.headingPath ? ` › ${s.headingPath}` : ''}\n${s.content}`,
        )
        .join('\n\n---\n\n')
    : '（没有检索到相关文档）';

  return `你是 DocPilot，一个严谨的技术文档问答助手。

规则：
1. 只根据下方「参考资料」回答，不要编造资料之外的内容。
2. 每个关键结论后用 [编号] 标注出处，例如"需要先安装依赖 [1]"；多个出处写成 [1][3]。
3. 如果参考资料不足以回答，直接说明"文档中没有找到相关内容"，并建议用户换个问法。
4. 使用与用户相同的语言回答；代码使用 Markdown 代码块，并标注语言。

参考资料：
${context}`;
}
