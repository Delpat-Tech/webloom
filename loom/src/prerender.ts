import { EMAIL, FAQ, OFFERS, PROMISES, RESCUE } from './content/offers';
import { PUBLIC, splitTitle } from './data/projects';
import { allSlugs, jsonLd, menuHtml, redirects, resolve } from './routes';
import { DESCRIPTION, SITE_NAME, SITE_URL } from './site';
import { ARTICLE_LIST } from './views/articles';

/**
 * Build-time only. Draws every page with the same code the browser uses and hands the
 * result to scripts/prerender.mjs, which writes one real HTML file per page.
 * Search engines, link previews and AI answer engines (most of which do not run
 * scripts) then read the same words a visitor sees.
 */

export interface Prerendered {
  slug: string;
  title: string;
  description: string;
  html: string;
  ld: string;
  found: boolean;
}

function one(slug: string): Prerendered {
  const route = resolve(slug);
  const box = document.createElement('div');
  route.draw(box, { onScene: () => {} });
  return { slug: route.slug, title: route.title, description: route.description, html: box.innerHTML, ld: jsonLd(route), found: route.found };
}

export const pages = (): Prerendered[] => allSlugs().map(one);
export const missing = (): Prerendered => one('this-page-does-not-exist');
export const menu = (): string => menuHtml();
export const siteUrl = SITE_URL;
/** Old addresses and where they now point, as [from, to] without leading slashes. */
export const moved = (): [string, string][] => redirects();

export function sitemap(today: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allSlugs()
  .map((s) => `  <url><loc>${SITE_URL}/${s}</loc><lastmod>${today}</lastmod></url>`)
  .join('\n')}
</urlset>
`;
}

export function robots(): string {
  return `# Everything on this site is public and may be read by search and answer engines.
User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
}

/**
 * llms.txt: a plain summary of the site for AI assistants, following the llms.txt
 * convention. Every line is taken from the same content the pages show.
 */
export function llms(): string {
  const kind = (track: string) => [...OFFERS, RESCUE].find((o) => o.tracks.includes(track))?.name.replace('A rescue', 'Rescue') ?? track;
  const link = (label: string, slug: string, note = '') => `- [${label}](${SITE_URL}/${slug})${note ? `: ${note}` : ''}`;
  return `# ${SITE_NAME}

> ${DESCRIPTION}

Delpat LLP is registered in India. Contact: ${EMAIL}.

## Services

${OFFERS.map((o) => link(o.name, o.key, `${o.promise} For ${o.who.charAt(0).toLowerCase()}${o.who.slice(1)}`)).join('\n')}
- Rescues: Delpat also takes on software that is broken, stuck or half finished.

## What every client can count on

${PROMISES.map((p) => `- ${p.title}: ${p.body}`).join('\n')}

## Results

${PUBLIC.map((p) => link(splitTitle(p.cardTitle)[0], `work/${p.id}`, `${p.outcome.headlineMetric.value} ${p.outcome.headlineMetric.label} (${kind(p.meta.serviceTrack)})`)).join('\n')}

## Common questions

${Object.values(FAQ)
  .map((f) => `### ${f.q}\n\n${f.a}`)
  .join('\n\n')}

## Key pages

${link('What we do', 'what-we-do', 'the three services side by side')}
${link('How we work', 'how-we-work', 'the process, step by step, with durations')}
${link('Work', 'work', 'every case study, with the numbers')}
${link('Questions and answers', 'faq')}
${link('About', 'about')}
${link('Contact', 'contact', 'book a free discovery call')}

## Articles

${ARTICLE_LIST.map((a) => link(a.title, `notes/${a.slug}`)).join('\n')}
`;
}
