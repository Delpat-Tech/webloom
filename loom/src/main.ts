import '@fontsource-variable/manrope';
import './style.css';
import { BOOKING } from './content/offers';
import { startCursor } from './cursor';
import { currentSlug, jsonLd, menuHtml, resolve, type Route } from './routes';
import { SITE_URL } from './site';
import type { Thread } from './thread';

/**
 * A small single-page app. The thread canvas is created once and stays alive, so going
 * from one page to another morphs the thread instead of reloading it. Each page is also
 * written out as real HTML at build time (see prerender.ts); this script then takes over.
 */

const root = document.documentElement;
const view = document.getElementById('view')!;
const canvas = document.getElementById('gl') as HTMLCanvasElement;
const menu = document.getElementById('menu')!;
const menuBtn = document.getElementById('menu-btn')!;

// The 3D engine is the heavy part of the site, so it loads after the page is on screen.
let thread: Thread | null = null;
let showThread = () => {}; // hands the current page to the engine; set by render()
import('./thread')
  .then(({ startThread }) => {
    thread = startThread(canvas);
    showThread();
    startCursor();
  })
  .catch((err) => {
    // no WebGL: every page still works as plain text on the dark background
    console.warn('WebGL unavailable, showing plain pages', err);
    root.classList.add('no-gl');
  });

// ---------------------------------------------------------------- menu

menu.innerHTML = menuHtml();

const setMenu = (open: boolean) => {
  root.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.textContent = open ? 'Close' : 'Menu';
};
menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

// ---------------------------------------------------------------- pages

/** Fades blocks in as they scroll into view. */
let io: IntersectionObserver | null = null;
function reveal() {
  io?.disconnect();
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io!.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px' }
  );
  view.querySelectorAll('.rv').forEach((n) => io!.observe(n));
}

/** Keeps the head in step with the page, for people sharing links and for crawlers that run scripts. */
function setHead(route: Route) {
  const canonical = `${SITE_URL}/${route.slug}`;
  document.title = route.title;
  const set = (sel: string, attr: string, value: string) => document.head.querySelector(sel)?.setAttribute(attr, value);
  set('meta[name="description"]', 'content', route.description);
  set('link[rel="canonical"]', 'href', canonical);
  set('meta[property="og:title"]', 'content', route.title);
  set('meta[property="og:description"]', 'content', route.description);
  set('meta[property="og:url"]', 'content', canonical);
  set('meta[name="robots"]', 'content', route.found ? 'index, follow' : 'noindex');
  const ld = document.getElementById('ld');
  if (ld) ld.textContent = jsonLd(route);
}

// the booking bar that follows on phones, on pages that sell
const dock = document.getElementById('dock') as HTMLAnchorElement;
dock.href = BOOKING;
addEventListener('scroll', () => root.classList.toggle('scrolled', scrollY > innerHeight * 0.6), { passive: true });

function render(path: string) {
  let slug = path.replace(/^\/+|\/+$/g, '');
  const now = currentSlug(slug);
  if (now !== slug) {
    slug = now;
    history.replaceState(null, '', `/${slug}`);
  }
  const route = resolve(slug);
  view.innerHTML = '';
  setMenu(false);
  root.classList.remove('end', 'scrolled');
  root.classList.toggle('sell', route.sell);

  let scene = route.scene;
  const hud = route.draw(view, {
    onScene: (sc) => {
      scene = sc;
      thread?.page(sc);
    },
  });
  showThread = () => {
    if (route.story && hud) thread?.story(hud);
    else if (scene >= 0) thread?.page(scene);
  };
  showThread();
  if (!route.story) {
    root.classList.remove('story');
    reveal();
  }
  setHead(route);
  scrollTo(0, 0);
  document.querySelectorAll<HTMLAnchorElement>('.bar-nav a, #menu a').forEach((a) => {
    // the menu marks the exact page; the top bar also lights up for pages beneath it
    const inMenu = Boolean(a.closest('#menu'));
    const here = `/${slug}`;
    a.classList.toggle('on', a.pathname !== '/' && (inMenu ? here === a.pathname : here.startsWith(a.pathname)));
  });
}

// internal links stay in the app
addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element | null)?.closest?.('a') as HTMLAnchorElement | null;
  if (!a || a.target === '_blank' || a.origin !== location.origin || a.hasAttribute('download')) return;
  e.preventDefault();
  if (a.pathname === location.pathname && a.hash) {
    // a link to a part of this page
    document.getElementById(a.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (a.pathname !== location.pathname) {
    history.pushState(null, '', a.pathname);
    render(a.pathname);
  } else setMenu(false);
});
addEventListener('popstate', () => render(location.pathname));

render(location.pathname);
