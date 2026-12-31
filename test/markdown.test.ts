import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseBlocks, parseInline, parseNotes } from '../src/lib/markdown.ts';

// Written the way .github/workflows/release.yml of SideView writes them.
const NOTES = `
### Mới
- SideView tự cập nhật. Đây là lần
  cuối cần cài tay.
- Hãy **gỡ SideView cũ trên điện thoại rồi mới
  cài**, và ghép đôi lại.

### Sửa lỗi
- Bật phóng to (**±**) không còn làm mất cảm ứng.

### Tải về
| Thiết bị | File |
|---|---|
| Máy tính Windows 10/11 (64-bit) | \`SideView-windows-x64-setup.exe\` |

Từ v0.2.24, SideView đã cài sẽ tự cập nhật lên bản này.
`;

test('release notes keep their sections and lose the download table', () => {
  const expected = [
    { type: 'heading', level: 3, text: 'Mới' },
    {
      type: 'list',
      ordered: false,
      items: ['SideView tự cập nhật. Đây là lần cuối cần cài tay.', 'Hãy **gỡ SideView cũ trên điện thoại rồi mới cài**, và ghép đôi lại.'],
    },
    { type: 'heading', level: 3, text: 'Sửa lỗi' },
    { type: 'list', ordered: false, items: ['Bật phóng to (**±**) không còn làm mất cảm ứng.'] },
  ];
  assert.deepEqual(parseNotes(NOTES), expected);
  assert.deepEqual(parseNotes(NOTES.replaceAll('\n', '\r\n')), expected);
  assert.deepEqual(parseNotes(NOTES.normalize('NFD')).length, 4);
});

test('a section after the downloads is kept', () => {
  assert.deepEqual(parseNotes('### Tải về\n| a |\n#### Phụ\nx\n### Bảo mật\n- y').map((b) => ('text' in b ? b.text : b.items)), ['Bảo mật', ['y']]);
});

test('paragraphs, numbered lists and rules', () => {
  assert.deepEqual(parseBlocks('một\nhai\n\nba\n---\n1. x\n2) y\n<!-- ẩn -->'), [
    { type: 'paragraph', text: 'một hai' },
    { type: 'paragraph', text: 'ba' },
    { type: 'list', ordered: true, items: ['x', 'y'] },
  ]);
});

test('bold, code and links', () => {
  assert.deepEqual(parseInline('a **b `c`** `**d**` [e](https://x.y/z) https://x.y/w.'), [
    'a ',
    { type: 'strong', parts: ['b ', { type: 'code', text: 'c' }] },
    ' ',
    { type: 'code', text: '**d**' },
    ' ',
    { type: 'link', text: 'e', href: 'https://x.y/z' },
    ' ',
    { type: 'link', text: 'https://x.y/w', href: 'https://x.y/w' },
    '.',
  ]);
});

test('unsafe links and HTML stay plain text', () => {
  assert.deepEqual(parseInline('[bấm](javascript:alert)'), ['bấm']);
  assert.deepEqual(parseInline('[bấm](data:text/html,x)'), ['bấm']);
  assert.deepEqual(parseInline('<img src=x onerror=alert(1)>'), ['<img src=x onerror=alert(1)>']);
});
