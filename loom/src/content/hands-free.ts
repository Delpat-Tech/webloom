import { FAQ } from './offers';
import type { PageDoc } from './types';

export const page: PageDoc = {
  slug: 'hands-free',
  title: 'Hands-Free: workflow automation for repetitive work | Delpat',
  kicker: 'Hands-Free',
  headline: 'The manual work,|automated.',
  lead: 'For teams that repeat the same tasks every week. We automate the work with the biggest payoff first, and keep a person in the loop where it matters.',
  motif: 'warp',
  sell: true,
  blocks: [
    {
      type: 'fit',
      heading: 'Is this you?',
      items: [
        'Someone on your team spends hours a week copying, pasting and checking.',
        'The same report gets built by hand every week.',
        'Leads or orders wait because a person has to move them along.',
        'You know it could be automated, and nobody has the time to do it.',
      ],
    },
    {
      type: 'list',
      heading: 'What you get',
      items: [
        { title: 'The biggest win first', body: 'We map your workflows and automate the one that saves the most.' },
        { title: 'Tools that talk to each other', body: 'CRM, documents, email and internal tools, connected end to end.' },
        { title: 'AI where it helps', body: 'AI does the routine part. A person stays in the loop where it matters.' },
        { title: 'Nothing fails quietly', body: 'Monitoring and alerts, so a broken workflow tells you.' },
      ],
    },
    {
      type: 'proof',
      heading: 'Hours handed back',
      ids: ['grant-report-generator-v1', 'custom-assess', 'email-automation'],
      quote: {
        text: "Work completed exactly as requested and ahead of schedule. I'll be working with him again.",
        by: 'Eric Stockmeyer, LiveOak.ai',
      },
    },
    {
      type: 'steps',
      heading: 'How it goes',
      items: [
        { title: 'Workflow mapping', body: 'We find the automations with the highest payoff and do those first.' },
        { title: 'Integrations', body: 'CRMs, documents, email and internal tools get connected end to end.' },
        { title: 'Data pipelines', body: 'Clean inputs and reliable outputs.' },
        { title: 'AI assist', body: 'AI does the routine part. A person stays in the loop where it matters.' },
        { title: 'Monitoring', body: 'Visibility, alerts and safeguards keep the workflows stable.' },
      ],
    },
    {
      type: 'list',
      heading: 'What we automate',
      items: [
        { title: 'Data', body: 'Scraping, processing, data sync and reporting.' },
        { title: 'Email', body: 'Outreach and lead nurturing.' },
        { title: 'Hiring', body: 'Job reposting and resume tools.' },
        { title: 'Tool to tool', body: 'Workflows and API connections between the tools you already use.' },
      ],
    },
    { type: 'promise', heading: 'What you can count on' },
    { type: 'faq', heading: 'Before you ask', items: [FAQ.price, FAQ.stack, FAQ.time, FAQ.after, FAQ.own] },
  ],
  cta: { line: 'Get your|hours back.', label: 'Book a free call', href: '/contact' },
};
