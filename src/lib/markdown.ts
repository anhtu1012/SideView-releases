/**
 * The part of Markdown that release notes use, read into plain data. Nothing here produces HTML: React
 * renders the result as text, so markup in the notes shows up as written instead of running.
 */
export type Inline =
  | string
  | { type: 'code'; text: string }
  | { type: 'strong'; parts: Inline[] }
  | { type: 'link'; text: string; href: string };

export type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'paragraph'; text: string };

export function parseBlocks(markdown: string): Block[] {
  const blocks: Block[] = [];
  /** What a following plain line belongs to. */
  let open: 'list' | 'paragraph' | null = null;
  for (const line of markdown.replace(/<!--[\s\S]*?-->/g, '').split(/\r\n|\r|\n/)) {
    const text = line.trim();
    const last = blocks.at(-1);
    const heading = /^(#{1,6})\s+(.+?)\s*#*$/.exec(text);
    const item = /^(?:[-*+]|(\d+)[.)])\s+(.+)$/.exec(text);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1]!.length, text: heading[2]! });
      open = null;
    } else if (!text || /^([-*_]\s*){3,}$/.test(text) || text.startsWith('|')) {
      open = null;
    } else if (item) {
      const ordered = item[1] !== undefined;
      if (last?.type === 'list' && last.ordered === ordered) last.items.push(item[2]!);
      else blocks.push({ type: 'list', ordered, items: [item[2]!] });
      open = 'list';
    } else if (open === 'list' && last?.type === 'list') {
      last.items[last.items.length - 1] += ` ${text}`;
    } else if (open === 'paragraph' && last?.type === 'paragraph') {
      last.text += ` ${text}`;
    } else {
      blocks.push({ type: 'paragraph', text });
      open = 'paragraph';
    }
  }
  return blocks;
}

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  let end = 0;
  for (const m of text.matchAll(/`([^`]+)`|\*\*(.+?)\*\*|!?\[([^\]]*)\]\(([^()\s]+)\)|https?:\/\/[^\s<>()]*[^\s<>().,;:!?]/g)) {
    if (m.index > end) parts.push(text.slice(end, m.index));
    end = m.index + m[0].length;
    const [all, code, strong, label, target] = m;
    if (code !== undefined) parts.push({ type: 'code', text: code });
    else if (strong !== undefined) parts.push({ type: 'strong', parts: parseInline(strong) });
    else if (label === undefined) parts.push({ type: 'link', text: all, href: all });
    else if (/^https?:\/\//i.test(target!) && !all.startsWith('!')) parts.push({ type: 'link', text: label, href: target! });
    else if (label) parts.push(label);
  }
  if (end < text.length) parts.push(text.slice(end));
  return parts;
}

/** The notes without their download section: the page has its own buttons. */
export function parseNotes(markdown: string): Block[] {
  let skipping = 0;
  return parseBlocks(markdown).filter((block) => {
    if (block.type === 'heading') {
      if (/^(tải về|tải xuống|downloads?)$/i.test(block.text.normalize('NFC'))) skipping = block.level;
      else if (block.level <= skipping) skipping = 0;
    }
    return !skipping;
  });
}
