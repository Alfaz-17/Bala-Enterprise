import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Renders inline Markdown segments (**bold**, `code`, [label](href)) safely as React nodes.
 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${partIdx++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-bold text-[#131312]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 bg-[#FAF9F6] border border-black/10 text-xs font-mono text-[#131312]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, rawHref] = linkMatch;
        const href = rawHref.trim();
        if (href.startsWith('/')) {
          nodes.push(
            <Link
              key={key}
              href={href}
              className="font-semibold text-[#D85A30] hover:underline"
            >
              {label}
            </Link>
          );
        } else if (href.startsWith('http://') || href.startsWith('https://')) {
          nodes.push(
            <a
              key={key}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#D85A30] hover:underline"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function isTableDivider(line: string): boolean {
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim());
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

interface MarkdownArticleProps {
  content: string;
}

/**
 * Clean, XSS-safe Markdown renderer for blog guides (headings, tables, lists, bold, links).
 */
export default function MarkdownArticle({ content }: MarkdownArticleProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (/^-{3,}$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${blockKey++}`} className="border-black/10 my-6" />);
      i++;
      continue;
    }

    // Markdown headings (keep top-level # as h2 inside article body so page has one h1)
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3
          key={`h3-${blockKey++}`}
          className="font-heading text-base sm:text-lg font-bold text-[#131312] mt-6 mb-2"
        >
          {renderInline(trimmed.slice(4), `h3-${blockKey}`)}
        </h3>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const headingText = trimmed.startsWith('## ')
        ? trimmed.slice(3)
        : trimmed.slice(2);
      blocks.push(
        <h2
          key={`h2-${blockKey++}`}
          className="font-heading text-lg sm:text-2xl font-black text-[#131312] mt-8 mb-3 pt-2 border-t border-black/10 first:border-t-0 first:mt-0 first:pt-0"
        >
          {renderInline(headingText, `h2-${blockKey}`)}
        </h2>
      );
      i++;
      continue;
    }

    // Markdown tables
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableDivider(lines[i + 1])
    ) {
      const headers = parseTableCells(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseTableCells(lines[i]));
        i++;
      }

      const tableKey = `tbl-${blockKey++}`;
      blocks.push(
        <div
          key={tableKey}
          className="my-5 overflow-x-auto border border-black/10 bg-white shadow-xs"
        >
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#131312] text-white uppercase text-[11px] tracking-wider">
              <tr>
                {headers.map((header, idx) => (
                  <th key={`${tableKey}-th-${idx}`} className="px-4 py-3 font-bold">
                    {renderInline(header, `${tableKey}-h-${idx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {rows.map((row, rowIdx) => (
                <tr
                  key={`${tableKey}-tr-${rowIdx}`}
                  className={rowIdx % 2 === 0 ? 'bg-[#FAF9F6]' : 'bg-white'}
                >
                  {headers.map((_, colIdx) => (
                    <td
                      key={`${tableKey}-td-${rowIdx}-${colIdx}`}
                      className="px-4 py-3 text-[#131312]/85"
                    >
                      {renderInline(row[colIdx] || '—', `${tableKey}-c-${rowIdx}-${colIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list (* or -)
    if (/^(\*|-)\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^(\*|-)\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(\*|-)\s+/, ''));
        i++;
      }
      const listKey = `ul-${blockKey++}`;
      blocks.push(
        <ul
          key={listKey}
          className="list-disc pl-5 space-y-2 my-4 text-sm sm:text-base text-[#131312]/85"
        >
          {items.map((item, idx) => (
            <li key={`${listKey}-${idx}`}>
              {renderInline(item, `${listKey}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      const listKey = `ol-${blockKey++}`;
      blocks.push(
        <ol
          key={listKey}
          className="list-decimal pl-5 space-y-2 my-4 text-sm sm:text-base text-[#131312]/85"
        >
          {items.map((item, idx) => (
            <li key={`${listKey}-${idx}`}>
              {renderInline(item, `${listKey}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !/^-{3,}$/.test(lines[i].trim()) &&
      !/^(\*|-)\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    const paraKey = `p-${blockKey++}`;
    blocks.push(
      <p
        key={paraKey}
        className="text-sm sm:text-base leading-relaxed text-[#131312]/85 my-3"
      >
        {renderInline(paraLines.join(' '), paraKey)}
      </p>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
}
