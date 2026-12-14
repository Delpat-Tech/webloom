import { FAQ } from './offers';
import type { PageDoc } from './types';

export const page: PageDoc = {
  slug: 'zero-to-live',
  title: 'Zero to Live: MVP development at a fixed price | Delpat',
  kicker: 'Zero to Live',
  headline: 'From idea to a product|people can use.',
  lead: 'For founders with an idea and nobody to build it. A fixed scope, a fixed price, and a live product in an average of 6 weeks.',
  motif: 'warp',
  sell: true,
  blocks: [
    {
      type: 'fit',
      heading: 'Is this you?',
      items: [
        'You have the idea and the customers in mind, but nobody to build it.',
        'No-code got you a demo, and now it cannot do what you need.',
        'An agency quoted months, and a number you had no way to check.',
        'You need something real to put in front of users or investors, soon.',
      ],
    },
    {
      type: 'list',
      heading: 'What you get',
      items: [
        { title: 'A live product', body: 'Not a mock-up. Something real people can sign up for and use.' },
        { title: 'A scope you agreed to', body: 'Scope, timeline and what success means, written down before any code.' },
        { title: 'A demo every week', body: 'Working software you can click through, not a status report.' },
        { title: 'Everything handed over', body: 'Source code, documentation, and 30 days of support after launch.' },
      ],
    },
    {
      type: 'proof',
      heading: 'Founders who did it',
      ids: ['red-flag-app', 'muscle-mentor-stripe', 'omega-forex-trading'],
      quote: { text: 'Very dedicated, great communication.', by: 'Jason, Founder of Redflag.io' },
    },
    {
      type: 'steps',
      heading: 'How it goes',
      items: [
        { title: 'Scope sprint', body: 'We define the scope, the timeline and what success looks like.' },
        { title: 'Prototype and UX', body: 'Clickable flows you can try. They cut rework and speed up decisions.' },
        { title: 'Build and ship', body: 'We build the product and ship it, with clean code that is ready to hand over.' },
        { title: 'Launch loops', body: 'Short feedback cycles after release, so the product improves fast.' },
        { title: 'Support and handover', body: 'Post-launch support and documentation. The source code is yours.' },
      ],
    },
    {
      type: 'list',
      heading: 'What we build',
      items: [
        { title: 'SaaS products', body: 'First versions of a product, and demo apps.' },
        { title: 'Web and mobile apps', body: 'Trading apps, EdTech platforms, client dashboards and app prototypes.' },
        { title: 'AI features', body: 'Resume rankers and bots.' },
        { title: 'Payments and integrations', body: 'Payment, CRM and analytics APIs.' },
      ],
    },
    { type: 'promise', heading: 'What you can count on' },
    { type: 'faq', heading: 'Before you ask', items: [FAQ.price, FAQ.time, FAQ.involvement, FAQ.scope, FAQ.own] },
  ],
  cta: { line: 'Your idea,|live.', label: 'Book a free call', href: '/contact' },
};
