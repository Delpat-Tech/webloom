import { FAQ } from './offers';
import type { PageDoc } from './types';

export const page: PageDoc = {
  slug: 'command-centre',
  title: 'Command Centre: custom CRM, dashboards and internal tools | Delpat',
  kicker: 'Command Centre',
  headline: 'One place|your business runs from.',
  lead: 'For teams held together by spreadsheets and chat threads. We build the CRM, the dashboards and the connections your operations run on.',
  motif: 'warp',
  sell: true,
  blocks: [
    {
      type: 'fit',
      heading: 'Is this you?',
      items: [
        'The real state of the business lives in five spreadsheets and one person.',
        'Your team copies the same data between tools every day.',
        'Off-the-shelf software almost fits, and the gap costs you hours.',
        'A simple question about your numbers means asking three people.',
      ],
    },
    {
      type: 'list',
      heading: 'What you get',
      items: [
        { title: 'One source of truth', body: 'Customers, work and numbers in one system, shaped around how your team already works.' },
        { title: 'Dashboards you can trust', body: 'Reporting in one place, kept up to date on its own.' },
        { title: 'Your tools, connected', body: 'Data moves between teams without anyone retyping it.' },
        { title: 'Control built in', body: 'Permissions and an audit trail from the start.' },
      ],
    },
    {
      type: 'proof',
      heading: 'A business that runs on one',
      ids: ['omega-forex-crm'],
      quote: {
        text: 'Users are loving the platform. The new features reflect their habits and usability, making it easy to learn the interface.',
        by: 'Omega Forex Team',
      },
    },
    {
      type: 'links',
      heading: 'We run one ourselves',
      items: [{ label: 'Real Estate CRM', href: '/real-estate-crm', note: 'Our own product, built the same way' }],
    },
    {
      type: 'steps',
      heading: 'How it goes',
      items: [
        { title: 'Systems audit', body: 'We map the bottlenecks, then define the smallest system that removes them.' },
        { title: 'Dashboards', body: 'Reporting you can rely on, in one place.' },
        { title: 'Integrations', body: 'Your tools get connected, so data flows across teams on its own.' },
        { title: 'Automation', body: 'Repetitive operations work moves into workflows.' },
        { title: 'Governance', body: 'Permissions and an audit trail are built in.' },
      ],
    },
    { type: 'promise', heading: 'What you can count on' },
    { type: 'faq', heading: 'Before you ask', items: [FAQ.price, FAQ.stack, FAQ.time, FAQ.after, FAQ.nda] },
  ],
  cta: { line: 'Run it all|from one place.', label: 'Book a free call', href: '/contact' },
};
