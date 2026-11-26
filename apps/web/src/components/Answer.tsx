import type { SourceChunk } from '@docpilot/shared';
import { useMemo } from 'react';
import Markdown, { type Components } from 'react-markdown';
import { linkifyCitations, sourceAnchorId } from '../lib/citations';
import { Citation } from './Citation';

interface AnswerProps {
  text: string;
  sources: SourceChunk[];
  messageId: string;
}

export function Answer({ text, sources, messageId }: AnswerProps) {
  const components = useMemo<Components>(() => {
    const byIndex = new Map(sources.map((s) => [s.index, s]));
    return {
      a({ href, children }) {
        const match = href?.match(/^#cite-(\d+)$/);
        if (match) {
          const n = Number(match[1]);
          return (
            <Citation n={n} source={byIndex.get(n)} anchorId={sourceAnchorId(messageId, n)} />
          );
        }
        return (
          <a href={href} target="_blank" rel="noreferrer">
            {children}
          </a>
        );
      },
    };
  }, [sources, messageId]);

  return (
    <div className="markdown">
      <Markdown components={components}>{linkifyCitations(text)}</Markdown>
    </div>
  );
}
