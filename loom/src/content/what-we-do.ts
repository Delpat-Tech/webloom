import { FAQ } from './offers';
import type { PageDoc } from './types';

export const page: PageDoc = {
  slug: 'what-we-do',
  title: 'What we do: products, internal systems and automation | Delpat',
  kicker: 'What we do',
  headline: 'Three ways to|get it built.',
  lead: 'Pick the one that sounds like your problem. Each starts with a fixed scope and a fixed price.',
  motif: 'warp',
  sell: true,
  blocks: [
    { type: 'offers' },
    {
      type: 'links',
      heading: 'Not sure which one?',
      items: [
        { label: 'Find your fit in 30 seconds', href: '/start', note: 'Two questions, then a straight answer' },
        { label: 'Something already built and broken?', href: '/contact', note: 'We take on rescues too. One was fixed in 48 hours.' },
      ],
    },
    { type: 'promise', heading: 'Whichever you pick' },
    {
      type: 'list',
      heading: 'Ways to work together',
      items: [
        { title: 'Project-based', body: 'Fixed scope, fixed timeline, fixed cost. Post-launch support is included.' },
        { title: 'Monthly retainer', body: 'Ongoing development and maintenance at a predictable monthly cost. Scope can change as you go.' },
        { title: 'Dedicated team', body: 'Developers who work only on your projects. For commitments of 3 months or more.' },
        { title: 'Hourly consulting', body: 'Advice and quick fixes as needed. No long-term commitment.' },
      ],
    },
    {
      type: 'list',
      heading: 'Add-ons',
      items: [
        { title: 'AI integration', body: 'Custom chatbots, content generation and automation features added to your application.' },
        { title: 'UI/UX design', body: 'A design system, prototypes, user testing and responsive design.' },
        { title: 'Something custom', body: 'For projects that do not fit a standard service. We scope, design and build it from the ground up.' },
      ],
    },
    { type: 'faq', heading: 'Before you ask', items: [FAQ.price, FAQ.time, FAQ.scope, FAQ.nda] },
  ],
};
