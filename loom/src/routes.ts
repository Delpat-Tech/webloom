import { OFFERS } from './content/offers';
import type { Motif, PageDoc } from './content/types';
import { findProject, PUBLIC, splitTitle } from './data/projects';
import { esc } from './dom';
import { DESCRIPTION, HOME_TITLE, SITE_NAME, SITE_URL } from './site';
import type { StoryHud } from './thread';
import { ARTICLE_LIST, articleView, articlesView, findArticle } from './views/articles';
import { contactView } from './views/contact';
import { docView } from './views/doc';
import { homeView } from './views/home';
import { startView } from './views/start';
import { projectView, workView } from './views/work';

/**
 * Every page of the site, in one place: what it draws, and what it tells search and
 * answer engines (title, description, structured data). The browser app (main.ts) and
 * the build step that writes real HTML for each page (prerender.ts) both read this,
 * so what a visitor sees and what a crawler reads can't drift apart.
 */

// every content file in src/content exports `page`
const docs = new Map<string, PageDoc>();
for (const mod of Object.values(import.meta.glob<{ page?: PageDoc }>('./content/*.ts', { eager: true }))) {
  if (mod.page) docs.set(mod.page.slug, mod.page);
}

const SCENE: Record<Motif, number> = { tangle: 0, thread: 1, warp: 2, weave: 3, swatches: 4, mark: 5 };

/**
 * Addresses from the previous site, and where each one lives now. Google already knows
 * the old ones, so every one of them has to lead somewhere or its ranking is lost.
 */
const ALIAS: Record<string, string> = {
  home: '',
  'what-we-do/mvp-engine': 'zero-to-live',
  'what-we-do/internal-os': 'command-centre',
  'what-we-do/automation-mvp': 'hands-free',
  'services/mvp-engine': 'zero-to-live',
  'services/internal-os': 'command-centre',
  'services/automation-mvp': 'hands-free',
  services: 'what-we-do',
  proof: 'work',
  'case-studies': 'work',
  portfolios: 'work',
  'partner-with-us': 'partner',
  resources: 'notes',
  questions: 'faq',
  'test-analytics': '',
};
/** Whole sections that moved: /proof/x is now /work/x, and so on. */
const MOVED: [string, string][] = [
  ['proof/', 'work/'],
  ['case-studies/', 'work/'],
  ['portfolios/', 'work/'],
  ['resources/', 'notes/'],
];

/** The current address for any address, old or new. */
export function currentSlug(raw: string): string {
  if (raw in ALIAS) return ALIAS[raw];
  for (const [from, to] of MOVED) if (raw.startsWith(from)) return to + raw.slice(from.length);
  return raw;
}

/** Every old address with a known new home, for the build step to write redirects. */
export function redirects(): [string, string][] {
  const out: [string, string][] = Object.entries(ALIAS);
  for (const [from, to] of MOVED) {
    const ids = to === 'work/' ? PUBLIC.map((p) => p.id) : ARTICLE_LIST.map((a) => a.slug);
    for (const id of ids) out.push([from + id, to + id]);
  }
  return out;
}

// ---------------------------------------------------------------- menu

/** The menu, in groups: columns on a wide screen, a short list on a phone. */
export const NAV: { group: string; items: { label: string; href: string }[] }[] = [
  {
    group: 'Start',
    items: [
      { label: 'Start here', href: '/start' },
      { label: 'Work', href: '/work' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    group: 'What we do',
    items: [
      { label: 'All three', href: '/what-we-do' },
      { label: 'Zero to Live', href: '/zero-to-live' },
      { label: 'Command Centre', href: '/command-centre' },
      { label: 'Hands-Free', href: '/hands-free' },
    ],
  },
  {
    group: 'Delpat',
    items: [
      { label: 'How we work', href: '/how-we-work' },
      { label: 'Who we help', href: '/who-we-help' },
      { label: 'Why Delpat', href: '/why-delpat' },
      { label: 'About', href: '/about' },
      { label: 'Questions', href: '/faq' },
    ],
  },
  {
    group: 'More',
    items: [
      { label: 'Real Estate CRM', href: '/real-estate-crm' },
      { label: 'Partner with us', href: '/partner' },
      { label: 'Playbook', href: '/playbook' },
      { label: 'Notes', href: '/notes' },
    ],
  },
];

export function menuHtml(): string {
  let i = 0;
  return `<div class="menu-in"><nav aria-label="All pages" class="menu-cols">${NAV.map(
    (g) =>
      `<section><h2>${esc(g.group)}</h2><ul>${g.items
        .map((n) => `<li style="--i:${i++}"><a href="${n.href}" data-cursor="Open">${esc(n.label)}</a></li>`)
        .join('')}</ul></section>`
  ).join('')}</nav><p class="menu-foot"><a href="/legal/terms">Terms</a><a href="/legal/privacy">Privacy</a><a href="mailto:info@delpat.in">info@delpat.in</a></p></div>`;
}

// ---------------------------------------------------------------- structured data

const ORG_ID = `${SITE_URL}/#organization`;

/** A description short enough to be shown whole in a search result, cut at a word. */
function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]+$/, '')}…`;
}
const url = (slug: string) => (slug ? `${SITE_URL}/${slug}` : `${SITE_URL}/`);

const ORG = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: SITE_NAME,
  legalName: 'Delpat LLP',
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/dp.svg`,
  email: 'info@delpat.in',
  description: DESCRIPTION,
  knowsAbout: ['MVP development', 'custom software', 'internal tools', 'custom CRM', 'workflow automation', 'AI integration'],
};

const SITE = { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: SITE_NAME, description: DESCRIPTION, publisher: { '@id': ORG_ID } };

function crumbs(trail: [string, string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', ''] as [string, string], ...trail].map(([name, slug], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: url(slug),
    })),
  };
}

function faqSchema(items: { q: string; a: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

function webPage(slug: string, name: string, description: string, type = 'WebPage') {
  return { '@type': type, '@id': `${url(slug)}#page`, url: url(slug), name, description, isPartOf: { '@id': `${SITE_URL}/#website` }, about: { '@id': ORG_ID } };
}

// ---------------------------------------------------------------- routes

export interface Route {
  slug: string;
  title: string;
  description: string;
  /** thread scene behind the page; -1 lets the page choose for itself */
  scene: number;
  /** a page that sells: gets the booking bar on phones */
  sell: boolean;
  story: boolean;
  found: boolean;
  /** JSON-LD objects describing this page */
  schema: object[];
  draw(into: HTMLElement, ctx: { onScene(scene: number): void }): StoryHud | void;
}

function notFoundView(into: HTMLElement) {
  const page = document.createElement('article');
  page.className = 'page';
  page.innerHTML = `<header class="hero"><p class="kicker">Lost thread</p><h1 class="big">This page <em>came loose.</em></h1><p class="lead">It may have moved. The work and the way in are still here.</p></header>
    <section class="blk"><ul class="links"><li><a href="/" data-cursor="Open"><span>Back to the start</span><i>→</i></a></li><li><a href="/work" data-cursor="Open"><span>See the work</span><i>→</i></a></li></ul></section>`;
  into.append(page);
}

const base = { scene: 0, sell: false, story: false, found: true };

export function resolve(rawSlug: string): Route {
  const slug = currentSlug(rawSlug);

  if (slug === '') {
    return {
      ...base,
      slug,
      story: true,
      title: HOME_TITLE,
      description: DESCRIPTION,
      schema: [ORG, SITE, webPage('', HOME_TITLE, DESCRIPTION)],
      draw: (into) => homeView(into),
    };
  }

  if (slug === 'start') {
    const d = 'Two questions to find which Delpat service fits your situation, with a real client result and a free call at the end.';
    return {
      ...base,
      slug,
      scene: -1,
      title: 'Start here: find your fit | Delpat',
      description: d,
      schema: [webPage(slug, 'Find your fit', d), crumbs([['Start here', slug]])],
      draw: (into, ctx) => startView(into, ctx.onScene),
    };
  }

  if (slug === 'work') {
    const d = `${PUBLIC.length} software projects Delpat has delivered, each with the result it produced: products launched, hours saved and workflows automated.`;
    return {
      ...base,
      slug,
      scene: SCENE.swatches,
      sell: true,
      title: 'Work and case studies | Delpat',
      description: d,
      schema: [
        webPage(slug, 'Work and case studies', d, 'CollectionPage'),
        {
          '@type': 'ItemList',
          itemListElement: PUBLIC.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.cardTitle, url: url(`work/${p.id}`) })),
        },
        crumbs([['Work', slug]]),
      ],
      draw: (into) => workView(into),
    };
  }

  if (slug.startsWith('work/')) {
    const p = findProject(slug.slice(5));
    if (p) {
      const m = p.outcome.headlineMetric;
      const d = clip(`${splitTitle(p.cardTitle)[0]}: ${m.value} ${m.label}. ${p.story.problem}`);
      return {
        ...base,
        slug,
        scene: SCENE.weave,
        sell: true,
        title: `${p.cardTitle} | Delpat`,
        description: d,
        schema: [
          {
            '@type': 'Article',
            '@id': `${url(slug)}#article`,
            headline: p.cardTitle,
            description: p.story.problem,
            url: url(slug),
            author: { '@id': ORG_ID },
            publisher: { '@id': ORG_ID },
            about: p.meta.serviceTrack,
            keywords: Object.values(p.techStack).flat().join(', '),
          },
          crumbs([
            ['Work', 'work'],
            [splitTitle(p.cardTitle)[0], slug],
          ]),
        ],
        draw: (into) => projectView(into, p),
      };
    }
  }

  if (slug === 'notes') {
    const d = 'Short pieces from Delpat on building products, running on systems and choosing reliable technology.';
    return {
      ...base,
      slug,
      scene: SCENE.tangle,
      title: 'Notes | Delpat',
      description: d,
      schema: [
        webPage(slug, 'Notes', d, 'CollectionPage'),
        { '@type': 'ItemList', itemListElement: ARTICLE_LIST.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.title, url: url(`notes/${a.slug}`) })) },
        crumbs([['Notes', slug]]),
      ],
      draw: (into) => articlesView(into),
    };
  }

  if (slug.startsWith('notes/')) {
    const a = findArticle(slug.slice(6));
    if (a) {
      return {
        ...base,
        slug,
        scene: SCENE.thread,
        title: `${a.title} | Delpat`,
        description: clip(a.excerpt),
        schema: [
          {
            '@type': 'BlogPosting',
            '@id': `${url(slug)}#article`,
            headline: a.title,
            description: a.excerpt,
            url: url(slug),
            datePublished: a.published_at,
            author: { '@type': 'Person', name: a.by.name },
            publisher: { '@id': ORG_ID },
            keywords: a.tags.join(', '),
          },
          crumbs([
            ['Notes', 'notes'],
            [a.title, slug],
          ]),
        ],
        draw: (into) => articleView(into, a),
      };
    }
  }

  if (slug === 'contact') {
    const d = 'Book a free discovery call with Delpat or write to info@delpat.in. A person replies within a day, and a fixed price comes before any code.';
    return {
      ...base,
      slug,
      scene: SCENE.mark,
      title: 'Contact | Delpat',
      description: d,
      schema: [webPage(slug, 'Contact Delpat', d, 'ContactPage'), crumbs([['Contact', slug]])],
      draw: (into) => contactView(into),
    };
  }

  const doc = docs.get(slug);
  if (doc) {
    const title = /delpat/i.test(doc.title) ? doc.title : `${doc.title} | Delpat`;
    const name = doc.kicker;
    // very short leads (the legal pages) get a fuller description
    const description =
      doc.lead.length >= 60 ? clip(doc.lead) : clip(`${doc.headline.replace('|', ' ')} of Delpat LLP, the software studio at delpat.in. ${doc.lead}.`);
    const schema: object[] = [webPage(slug, name, description), crumbs([[name, slug]])];
    const offer = OFFERS.find((o) => o.key === slug);
    if (offer) {
      schema.push({
        '@type': 'Service',
        '@id': `${url(slug)}#service`,
        name: offer.name,
        serviceType: offer.promise,
        description: doc.lead,
        url: url(slug),
        provider: { '@id': ORG_ID },
        audience: { '@type': 'Audience', audienceType: offer.who },
      });
    }
    if (slug === 'what-we-do') {
      schema.push({
        '@type': 'ItemList',
        name: 'Delpat services',
        itemListElement: OFFERS.map((o, i) => ({ '@type': 'ListItem', position: i + 1, name: o.name, description: o.promise, url: url(o.key) })),
      });
    }
    // every question shown on the page, and only those
    const questions = doc.blocks.flatMap((b) => (b.type === 'faq' ? b.items : []));
    if (questions.length) schema.push(faqSchema(questions));
    return {
      ...base,
      slug,
      scene: SCENE[doc.motif] ?? 0,
      sell: Boolean(doc.sell),
      title,
      description,
      schema,
      draw: (into) => docView(into, doc),
    };
  }

  return {
    ...base,
    slug,
    found: false,
    title: 'Page not found | Delpat',
    description: DESCRIPTION,
    schema: [],
    draw: (into) => notFoundView(into),
  };
}

/** Every real page, for the build step and the sitemap. */
export function allSlugs(): string[] {
  return [
    '',
    'start',
    'work',
    ...PUBLIC.map((p) => `work/${p.id}`),
    'notes',
    ...ARTICLE_LIST.map((a) => `notes/${a.slug}`),
    'contact',
    ...[...docs.keys()].sort(),
  ];
}

/** Wraps a page's schema objects into one JSON-LD document. */
export function jsonLd(route: Route): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': route.slug === '' ? route.schema : [ORG, ...route.schema] });
}
