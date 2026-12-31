import { parseNotes } from '../lib/markdown.ts';
import { Text } from './Text.tsx';

/** The release notes. They are always written in Vietnamese. */
export function Notes({ markdown }: { markdown: string }) {
  return (
    <div className="notes" lang="vi">
      {parseNotes(markdown).map((block, i) => {
        if (block.type === 'heading') return <h3 key={i}><Text>{block.text}</Text></h3>;
        if (block.type === 'paragraph') return <p key={i}><Text>{block.text}</Text></p>;
        const List = block.ordered ? 'ol' : 'ul';
        return (
          <List key={i}>
            {block.items.map((item, j) => <li key={j}><Text>{item}</Text></li>)}
          </List>
        );
      })}
    </div>
  );
}
