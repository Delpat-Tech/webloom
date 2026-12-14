import { FAQ } from './offers';
import type { PageDoc } from './types';

// One page that answers, in plain sentences, the questions people (and answer engines) ask
// about Delpat. Every answer stands on its own without needing the rest of the page.
export const page: PageDoc = {
  slug: 'faq',
  title: 'Questions and answers | Delpat',
  kicker: 'Questions',
  headline: 'Straight answers,|before you ask.',
  lead: 'What Delpat is, what it builds, what it costs, how long it takes and what happens after launch.',
  motif: 'tangle',
  blocks: [
    {
      type: 'faq',
      heading: 'About Delpat',
      items: [
        {
          q: 'What is Delpat?',
          a: 'Delpat is a software studio. It builds products, internal systems and automation for founders and growing businesses, at a fixed price agreed before any code is written.',
        },
        {
          q: 'What does Delpat build?',
          a: 'Three things. Zero to Live takes an idea to a live product. Command Centre is the CRM, dashboards and connections a business runs on. Hands-Free automates repetitive manual work. Delpat also rescues software that is broken or stuck.',
        },
        {
          q: 'Who is Delpat for?',
          a: 'Founders with an idea and nobody to build it, operations leaders whose teams run on spreadsheets, and agencies that need a build team behind their own brand.',
        },
        {
          q: 'Where is Delpat based?',
          a: 'Delpat LLP is registered in India. Work is async-first, with a demo every week and a short written update every day.',
        },
        {
          q: 'How do I start working with Delpat?',
          a: 'Book a free discovery call or email info@delpat.in. A person replies within 24 hours, and a fixed-price proposal follows the call.',
        },
      ],
    },
    { type: 'faq', heading: 'Price and time', items: [FAQ.price, FAQ.time, FAQ.scope] },
    { type: 'faq', heading: 'Working together', items: [FAQ.involvement, FAQ.stack, FAQ.nda] },
    { type: 'faq', heading: 'After launch', items: [FAQ.after, FAQ.own] },
    {
      type: 'links',
      heading: 'Next',
      items: [
        { label: 'Find your fit', href: '/start', note: 'Two questions, then a straight answer' },
        { label: 'See the work', href: '/work', note: 'Case studies, with the numbers' },
      ],
    },
  ],
};
