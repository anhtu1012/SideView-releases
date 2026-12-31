import { Fragment } from 'react';
import { parseInline, type Inline } from '../lib/markdown.ts';

function render(part: Inline, key: number) {
  if (typeof part === 'string') {
    // Browsers would break these at their hyphens.
    return <Fragment key={key}>{part.split(/(Wi-Fi|AES-256-GCM)/).map((s, i) => (i % 2 ? <span key={i} className="whole">{s}</span> : s))}</Fragment>;
  }
  if (part.type === 'strong') return <strong key={key}>{part.parts.map(render)}</strong>;
  if (part.type === 'code') return <code key={key}>{part.text}</code>;
  return (
    <a key={key} href={part.href} rel="noopener">
      {part.text}
    </a>
  );
}

/** One line of text with **bold**, `code` and links. */
export const Text = ({ children }: { children: string }) => <>{parseInline(children).map(render)}</>;
