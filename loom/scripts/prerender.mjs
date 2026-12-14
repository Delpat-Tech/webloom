// Runs after `vite build`. Writes one real HTML file per page into dist/, plus
// sitemap.xml, robots.txt, llms.txt and 404.html. See src/prerender.ts for the why.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

// the views only need a document to build their HTML in
const win = new Window({ url: 'https://www.delpat.in/' });
globalThis.window = win;
globalThis.document = win.document;
globalThis.innerWidth = 1280;
globalThis.innerHeight = 800;
globalThis.scrollTo = () => {};

const { pages, missing, menu, sitemap, robots, llms, siteUrl, moved } = await import(join(root, '.ssr', 'prerender.js'));

const template = readFileSync(join(dist, 'index.html'), 'utf8');
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const text = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function swap(html, pattern, replacement, what) {
  if (!pattern.test(html)) throw new Error(`prerender: could not find ${what} in dist/index.html`);
  return html.replace(pattern, () => replacement);
}

function fill(p) {
  const canonical = `${siteUrl}/${p.slug}`;
  let h = template;
  h = swap(h, /<title>[\s\S]*?<\/title>/, `<title>${text(p.title)}</title>`, 'the title');
  h = swap(h, /(<meta\s+name="description"\s+content=")[^"]*(")/, `<meta name="description" content="${attr(p.description)}"`, 'the description');
  h = swap(h, /(<meta\s+property="og:title"\s+content=")[^"]*(")/, `<meta property="og:title" content="${attr(p.title)}"`, 'og:title');
  h = swap(h, /(<meta\s+property="og:description"\s+content=")[^"]*(")/, `<meta property="og:description" content="${attr(p.description)}"`, 'og:description');
  h = swap(h, /(<meta\s+property="og:url"\s+content=")[^"]*(")/, `<meta property="og:url" content="${attr(canonical)}"`, 'og:url');
  h = swap(h, /(<link\s+rel="canonical"\s+href=")[^"]*(")/, `<link rel="canonical" href="${attr(canonical)}"`, 'the canonical link');
  h = swap(h, /(<meta\s+name="robots"\s+content=")[^"]*(")/, `<meta name="robots" content="${p.found ? 'index, follow' : 'noindex'}"`, 'robots');
  h = swap(h, /<script type="application\/ld\+json" id="ld"><\/script>/, `<script type="application/ld+json" id="ld">${p.ld.replace(/</g, '\\u003c')}</script>`, 'the structured data slot');
  h = swap(h, /<div id="menu" class="menu"><\/div>/, `<div id="menu" class="menu">${menu()}</div>`, 'the menu');
  h = swap(h, /<main id="view"><\/main>/, `<main id="view">${p.html}</main>`, 'the page body');
  return h;
}

let count = 0;
for (const p of pages()) {
  const file = p.slug ? join(dist, p.slug, 'index.html') : join(dist, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, fill(p));
  count++;
}
writeFileSync(join(dist, '404.html'), fill(missing()));
// Old addresses. Two layers, so it works wherever the site is hosted:
//  1. a real redirect list for the host (vercel.json and _redirects)
//  2. a small page at each old address that forwards at once and names the new address
//     as canonical, which search engines treat as a permanent move
const written = new Set(pages().map((p) => p.slug));
const redirectList = moved().filter(([from]) => !written.has(from));
for (const [from, to] of redirectList) {
  const target = `${siteUrl}/${to}`;
  const file = join(dist, from, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    `<!doctype html><html lang="en"><head><meta charset="UTF-8"><title>Moved</title><link rel="canonical" href="${attr(target)}"><meta http-equiv="refresh" content="0; url=/${attr(to)}"></head><body><p>This page has moved to <a href="/${attr(to)}">${text(target)}</a>.</p></body></html>`
  );
}
writeFileSync(join(dist, '_redirects'), redirectList.map(([from, to]) => `/${from} /${to} 301`).join('\n') + '\n');
// Vercel settings. Two copies, so the site deploys whichever folder the Vercel project
// is rooted at: loom/vercel.json (project rooted at loom) and vercel.json at the top of
// the repository (project rooted at the repository, which builds and serves loom).
const hosting = {
  cleanUrls: true,
  trailingSlash: false,
  redirects: [
    ...redirectList.map(([from, to]) => ({ source: `/${from}`, destination: `/${to}`, permanent: true })),
    { source: '/collaborate', destination: '/partner', permanent: true },
  ],
};
writeFileSync(join(root, 'vercel.json'), JSON.stringify(hosting, null, 2) + '\n');
try {
  writeFileSync(
    join(root, '..', 'vercel.json'),
    JSON.stringify(
      { framework: null, installCommand: 'npm ci --prefix loom', buildCommand: 'npm run build --prefix loom', outputDirectory: 'loom/dist', ...hosting },
      null,
      2
    ) + '\n'
  );
} catch {
  // the parent folder is not there when the project is rooted at loom; nothing to do
}

const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(dist, 'sitemap.xml'), sitemap(today));
writeFileSync(join(dist, 'robots.txt'), robots());
writeFileSync(join(dist, 'llms.txt'), llms());
console.log(`prerendered ${count} pages, ${redirectList.length} redirects, plus 404.html, sitemap.xml, robots.txt and llms.txt`);
await win.happyDOM.close();
