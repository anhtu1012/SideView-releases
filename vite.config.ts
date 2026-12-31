import react from '@vitejs/plugin-react';
import qrcode from 'qrcode-generator';
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { SITE_URL } from './site.config.ts';
import { content, type Lang } from './src/content.ts';

const base = new URL(SITE_URL).pathname;

/** Only this site's own files run, and the only other host it may talk to is the GitHub API. */
const CSP = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  'connect-src https://api.github.com',
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

/** Title, description and social preview of each language, taken from its text. */
function pageHead(): Plugin {
  let building = false;
  return {
    name: 'page-head',
    configResolved(config) {
      building = config.command === 'build';
    },
    transformIndexHtml(_html, { filename, bundle }) {
      const lang: Lang = filename.replaceAll('\\', '/').endsWith('/en/index.html') ? 'en' : 'vi';
      const { title, description } = content[lang].meta;
      const url = lang === 'en' ? `${SITE_URL}en/` : SITE_URL;
      const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({ tag: 'meta', attrs });
      const link = (attrs: Record<string, string>): HtmlTagDescriptor => ({ tag: 'link', attrs });
      // The fonts the first screen needs, so the headline does not change shape after it shows.
      const wanted = lang === 'en' ? /(manrope|dm-sans)-latin-wght/ : /manrope-(latin|vietnamese)-wght/;
      const fonts = Object.keys(bundle ?? {}).filter((file) => wanted.test(file) && file.endsWith('.woff2'));
      const tags: HtmlTagDescriptor[] = [
        ...fonts.map((file) => link({ rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: base + file })),
        { tag: 'title', children: title },
        meta({ name: 'description', content: description }),
        meta({ property: 'og:type', content: 'website' }),
        meta({ property: 'og:site_name', content: 'SideView' }),
        meta({ property: 'og:locale', content: lang === 'en' ? 'en_US' : 'vi_VN' }),
        meta({ property: 'og:title', content: title }),
        meta({ property: 'og:description', content: description }),
        meta({ property: 'og:url', content: url }),
        meta({ property: 'og:image', content: `${SITE_URL}social-${lang}.jpg` }),
        meta({ property: 'og:image:width', content: '1200' }),
        meta({ property: 'og:image:height', content: '630' }),
        meta({ name: 'twitter:card', content: 'summary_large_image' }),
        link({ rel: 'canonical', href: url }),
        link({ rel: 'alternate', hreflang: 'vi', href: SITE_URL }),
        link({ rel: 'alternate', hreflang: 'en', href: `${SITE_URL}en/` }),
        link({ rel: 'icon', type: 'image/png', href: `${base}icon-64.png` }),
        link({ rel: 'apple-touch-icon', href: `${base}icon-180.png` }),
      ];
      // After the charset, which browsers look for at the very start of the file.
      for (const tag of tags) tag.injectTo = 'head';
      if (building) tags.unshift({ ...meta({ 'http-equiv': 'Content-Security-Policy', content: CSP }), injectTo: 'head-prepend' });
      return tags;
    },
  };
}

/** The QR code is drawn while building, so visitors download no QR library. */
function qr(text: string) {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  let path = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (code.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
  }
  return { size, path };
}

export default defineConfig({
  base,
  plugins: [react(), pageHead()],
  define: { __QR__: JSON.stringify(qr(SITE_URL)) },
  build: {
    // Small files stay files: the policy above does not allow fonts written into the CSS.
    assetsInlineLimit: 0,
    // One entry for each page. Add a page by adding its index.html here.
    rolldownOptions: { input: ['index.html', 'en/index.html'] },
  },
});
