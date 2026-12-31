// Writes each page's content into its HTML file, so it shows, and the downloads work, before any script runs.
import { readFile, writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const pages = { 'dist/index.html': 'vi', 'dist/en/index.html': 'en' };
const empty = '<div id="root"></div>';

const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'warn' });
const { Home } = await vite.ssrLoadModule('/src/pages/Home.tsx');
for (const [file, lang] of Object.entries(pages)) {
  const html = await readFile(file, 'utf8');
  if (!html.includes(empty)) throw new Error(`${file} has no empty #root`);
  await writeFile(file, html.replace(empty, () => `<div id="root">${renderToString(createElement(Home, { lang }))}</div>`));
}
await vite.close();
