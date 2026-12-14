import { BOOKING, EMAIL, OFFERS, RESCUE, type Offer } from '../content/offers';
import { findProject } from '../data/projects';
import { el, esc } from '../dom';
import { proofCard } from './doc';

/**
 * The fit finder: two questions, then a straight answer.
 * It names the service that matches the visitor's situation, shows one real result
 * from that kind of work, and puts the booking button right under it. Nothing is
 * sent anywhere; the answers only shape the recommendation and pre-fill the email.
 */

const WHEN = [
  { key: 'now', label: 'As soon as possible' },
  { key: 'soon', label: 'In the next three months' },
  { key: 'look', label: 'Just exploring for now' },
];

export function startView(into: HTMLElement, onScene: (scene: number) => void) {
  const page = el('article', 'page finder');
  into.append(page);
  const choices = [...OFFERS, RESCUE];
  let offer: Offer | null = null;

  const step1 = () => {
    onScene(0); // the tangle
    page.innerHTML = `<header class="hero short"><p class="kicker">Start here · 1 of 2</p><h1 class="big">What is your <em>loose end?</em></h1>
      <p class="lead">Pick the one that sounds most like you.</p></header>
      <ul class="picks">${choices
        .map((o, i) => `<li><button type="button" class="pick" data-i="${i}" data-cursor="Pick"><span>${esc(o.pain)}</span><i>→</i></button></li>`)
        .join('')}</ul>`;
  };

  const step2 = () => {
    onScene(1); // pulled into one thread
    page.innerHTML = `<header class="hero short"><p class="kicker">Start here · 2 of 2</p><h1 class="big">When do you <em>need it?</em></h1>
      <p class="lead">There is no wrong answer. It only changes what we suggest next.</p></header>
      <ul class="picks">${WHEN.map(
        (w) => `<li><button type="button" class="pick" data-when="${w.key}" data-cursor="Pick"><span>${esc(w.label)}</span><i>→</i></button></li>`
      ).join('')}</ul>
      <p class="back"><button type="button" class="link" data-back data-cursor="Back">← Change my answer</button></p>`;
  };

  const result = (o: Offer, when: string) => {
    onScene(5); // the finished cloth
    const p = findProject(o.proof);
    const whenLabel = WHEN.find((w) => w.key === when)?.label ?? '';
    const mail = `mailto:${EMAIL}?subject=${encodeURIComponent(`${o.name}: a loose end for Delpat`)}&body=${encodeURIComponent(
      `My situation: ${o.pain}.\nWhen I need it: ${whenLabel}.\n\nA little more about it:\n`
    )}`;
    const exploring = when === 'look';
    page.innerHTML = `<header class="hero short"><p class="kicker">Your fit</p><h1 class="big">You need <em>${esc(o.name)}.</em></h1>
      <p class="lead">${esc(o.promise)} ${esc(`Built for ${o.who[0].toLowerCase()}${o.who.slice(1)}`)}</p></header>
      ${
        p
          ? `<section class="blk in"><h2 class="h">Someone who was where you are</h2><div class="pcards one">${proofCard(o.proof)}</div>
             <p class="proof-line">${esc(p.story.problem)}</p></section>`
          : ''
      }
      <section class="blk in closing left">
        <h2 class="big">${exploring ? 'Look around,|then talk to us.'.replace('|', ' <em>') + '</em>' : 'The next step is <em>one call.</em>'}</h2>
        <p class="close-act"><a class="cta" href="${BOOKING}" target="_blank" rel="noopener" data-cursor="Book">Book a free call <span>→</span></a></p>
        <p class="fine">Free. A person replies within a day. A fixed price comes before any code.</p>
        <p class="close-alt">
          <a href="${mail}" data-cursor="Write">Or email us this, already written <span>→</span></a>
          ${o.key === 'rescue' ? '' : `<a href="${o.href}" data-cursor="Open">See how ${esc(o.name)} works <span>→</span></a>`}
          <a href="/work" data-cursor="Open">See all the work <span>→</span></a>
        </p>
      </section>
      <p class="back"><button type="button" class="link" data-restart data-cursor="Back">← Start again</button></p>`;
    scrollTo(0, 0);
  };

  page.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const pick = t.closest<HTMLButtonElement>('.pick');
    if (pick?.dataset.i) {
      offer = choices[Number(pick.dataset.i)];
      step2();
    } else if (pick?.dataset.when && offer) result(offer, pick.dataset.when);
    else if (t.closest('[data-back]') || t.closest('[data-restart]')) step1();
  });

  step1();
}
