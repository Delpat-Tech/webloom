import { BOOKING, OFFERS, PROMISES } from '../content/offers';
import type { Block, PageDoc } from '../content/types';
import { findProject, splitTitle } from '../data/projects';
import { el, esc, linkAttrs, tint } from '../dom';

/** Draws any inner page from its PageDoc: a hero over the thread, then its blocks. */

/** One real result as a card: the number, what it measures, and whose it is. */
export function proofCard(id: string): string {
  const p = findProject(id);
  if (!p) return '';
  const m = p.outcome.headlineMetric;
  return `<a class="pcard" href="/work/${esc(p.id)}" data-cursor="Read"><b>${esc(m.value)}</b><small>${esc(m.label)}</small><strong>${esc(
    splitTitle(p.cardTitle)[0]
  )} <i>→</i></strong></a>`;
}

export function promiseBlock(heading = 'What you can count on'): string {
  return `<section class="blk rv"><h2 class="h">${esc(heading)}</h2><ul class="promise">${PROMISES.map(
    (p) => `<li><h3>${esc(p.title)}</h3><p>${esc(p.body)}</p></li>`
  ).join('')}</ul></section>`;
}

export function faqBlock(items: { q: string; a: string }[], heading = 'Before you ask'): string {
  return `<section class="blk rv"><h2 class="h">${esc(heading)}</h2><div class="faq">${items
    .map((f) => `<details><summary data-cursor="Open">${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
    .join('')}</div></section>`;
}

function block(b: Block): string {
  switch (b.type) {
    case 'statement':
      return `<section class="blk statement rv"><h2 class="big">${tint(b.text)}</h2>${b.sub ? `<p class="lead">${esc(b.sub)}</p>` : ''}</section>`;
    case 'prose':
      return `<section class="blk prose rv">${b.heading ? `<h2 class="h">${esc(b.heading)}</h2>` : ''}<div class="body">${b.body
        .map((p) => `<p>${esc(p)}</p>`)
        .join('')}</div></section>`;
    case 'list':
      return `<section class="blk rv">${b.heading ? `<h2 class="h">${esc(b.heading)}</h2>` : ''}<ul class="rows">${b.items
        .map((it, i) => `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(it.title)}</h3><p>${esc(it.body)}</p></div></li>`)
        .join('')}</ul></section>`;
    case 'steps':
      return `<section class="blk rv">${b.heading ? `<h2 class="h">${esc(b.heading)}</h2>` : ''}<ol class="steps">${b.items
        .map((it) => `<li>${it.when ? `<span class="when">${esc(it.when)}</span>` : ''}<h3>${esc(it.title)}</h3><p>${esc(it.body)}</p></li>`)
        .join('')}</ol></section>`;
    case 'stats':
      return `<section class="blk rv"><dl class="stats">${b.items
        .map((it) => `<div><dt>${esc(it.value)}</dt><dd>${esc(it.label)}</dd></div>`)
        .join('')}</dl></section>`;
    case 'quote':
      return `<section class="blk rv"><figure class="quote"><blockquote>${esc(b.text)}</blockquote><figcaption>${esc(b.by)}</figcaption></figure></section>`;
    case 'links':
      return `<section class="blk rv">${b.heading ? `<h2 class="h">${esc(b.heading)}</h2>` : ''}<ul class="links">${b.items
        .map(
          (it) =>
            `<li><a ${linkAttrs(it.href)} data-cursor="Open"><span>${esc(it.label)}</span>${it.note ? `<small>${esc(it.note)}</small>` : ''}<i>→</i></a></li>`
        )
        .join('')}</ul></section>`;
    case 'fit':
      return `<section class="blk rv">${b.heading ? `<h2 class="h">${esc(b.heading)}</h2>` : ''}<ul class="fit">${b.items
        .map((it) => `<li>${esc(it)}</li>`)
        .join('')}</ul></section>`;
    case 'proof':
      return `<section class="blk rv" id="proof">${b.heading ? `<h2 class="h">${esc(b.heading)}</h2>` : ''}<div class="pcards">${b.ids
        .map(proofCard)
        .join('')}</div>${
        b.quote ? `<figure class="quote sm"><blockquote>${esc(b.quote.text)}</blockquote><figcaption>${esc(b.quote.by)}</figcaption></figure>` : ''
      }</section>`;
    case 'promise':
      return promiseBlock(b.heading);
    case 'faq':
      return faqBlock(b.items, b.heading);
    case 'offers':
      return `<section class="blk rv">${b.heading ? `<h2 class="h">${esc(b.heading)}</h2>` : ''}<div class="offers">${OFFERS.map((o, i) => {
        const p = findProject(o.proof);
        const m = p?.outcome.headlineMetric;
        return `<a class="offer g${i}" href="${o.href}" data-cursor="Open">
          <span class="offer-n">0${i + 1}</span>
          <h3>${esc(o.name)}</h3>
          <p class="offer-p">${esc(o.promise)}</p>
          <p class="offer-w"><em>For</em> ${esc(o.who)}</p>
          ${m && p ? `<p class="offer-m"><b>${esc(m.value)}</b><small>${esc(m.label)}, ${esc(splitTitle(p.cardTitle)[0])}</small></p>` : ''}
          <span class="offer-go">See how it works <i>→</i></span></a>`;
      }).join('')}</div></section>`;
  }
}

/** The booking button and its quiet reassurance, used wherever the page asks for the call. */
export function bookButton(label = 'Book a free call'): string {
  return `<a class="cta" href="${BOOKING}" target="_blank" rel="noopener" data-cursor="Book">${esc(label)} <span>→</span></a>`;
}

export function hero(kicker: string, headline: string, lead: string, sell = false): string {
  return `<header class="hero"><p class="kicker">${esc(kicker)}</p><h1 class="big">${tint(headline)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}${
    sell
      ? `<p class="hero-act">${bookButton()}<a class="ghost" href="#proof" data-cursor="See">See the proof</a></p><p class="fine">Free. A person replies within a day.</p>`
      : ''
  }</header>`;
}

/** Every page ends the same way: the line, the booking button, and a second way in. */
export function closing(line = 'Bring us your|loose end.'): string {
  return `<section class="blk closing rv"><h2 class="big">${tint(line)}</h2>
    <p class="close-act">${bookButton()}</p>
    <p class="fine">Free. A person replies within a day. A fixed price comes before any code.</p>
    <p class="close-alt"><a href="/start" data-cursor="Open">Not sure what you need? Find out in 30 seconds <span>→</span></a><a href="/contact" data-cursor="Open">Or write to us <span>→</span></a></p></section>`;
}

export function docView(into: HTMLElement, doc: PageDoc) {
  const page = el('article', doc.slug.startsWith('legal/') ? 'page legal' : 'page');
  page.innerHTML = hero(doc.kicker, doc.headline, doc.lead, doc.sell) + doc.blocks.map(block).join('') + closing(doc.cta?.line);
  into.append(page);
}
