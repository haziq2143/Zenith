import * as React from 'react';

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Merender Markdown ringan secara aman sebagai React elements (tanpa dangerouslySetInnerHTML).
 */
export function EditorialMarkdown({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listBuffer: string[] = [];

  function flushList(keyPrefix: number) {
    if (listBuffer.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyPrefix}`}>
        {listBuffer.map((item, idx) => (
          <li key={idx}>{renderInlineMarkdown(item)}</li>
        ))}
      </ul>
    );
    listBuffer = [];
  }

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trimEnd();
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listBuffer.push(line.slice(2));
      return;
    }
    flushList(idx);

    if (line.trim() === '') return;

    if (line.startsWith('### ')) {
      blocks.push(<h3 key={idx}>{renderInlineMarkdown(line.slice(4))}</h3>);
    } else if (line.startsWith('## ')) {
      blocks.push(<h2 key={idx}>{renderInlineMarkdown(line.slice(3))}</h2>);
    } else if (line.startsWith('# ')) {
      blocks.push(<h1 key={idx}>{renderInlineMarkdown(line.slice(2))}</h1>);
    } else if (line.startsWith('> ')) {
      blocks.push(<blockquote key={idx}>{renderInlineMarkdown(line.slice(2))}</blockquote>);
    } else {
      blocks.push(<p key={idx}>{renderInlineMarkdown(line)}</p>);
    }
  });

  flushList(lines.length + 1);

  return <div className="editorial-prose text-sm leading-relaxed">{blocks}</div>;
}
