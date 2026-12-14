// The things Delpat sells, what every client can count on, and the questions people
// ask before buying. Shared by the service pages, the fit finder and the closing block.
// Every statement here comes from the old site's own content.

/** Where "Book a free call" goes: the same booking page the current site uses. */
export const BOOKING = 'https://calendar.app.google/EcquL1pfD3PBvicq8';
export const EMAIL = 'info@delpat.in';

export interface Offer {
  key: string;
  name: string;
  /** the result, in one line */
  promise: string;
  /** who it is for */
  who: string;
  /** the situation, in the reader's own words (used by the fit finder) */
  pain: string;
  href: string;
  /** the case study that proves it */
  proof: string;
  /** matching serviceTrack values in the project data */
  tracks: string[];
}

export const OFFERS: Offer[] = [
  {
    key: 'zero-to-live',
    name: 'Zero to Live',
    promise: 'From idea to a product people can use.',
    who: 'Founders with an idea and nobody to build it.',
    pain: 'I have an idea and no product yet',
    href: '/zero-to-live',
    proof: 'red-flag-app',
    tracks: ['Product MVP'],
  },
  {
    key: 'command-centre',
    name: 'Command Centre',
    promise: 'One place your business runs from.',
    who: 'Teams held together by spreadsheets and chat threads.',
    pain: 'My business runs on spreadsheets and chats',
    href: '/command-centre',
    proof: 'omega-forex-crm',
    tracks: ['Internal OS'],
  },
  {
    key: 'hands-free',
    name: 'Hands-Free',
    promise: 'The manual work, automated.',
    who: 'Teams repeating the same manual tasks every week.',
    pain: 'We repeat the same manual work every week',
    href: '/hands-free',
    proof: 'custom-assess',
    tracks: ['Automation MVP'],
  },
];

/** Not a packaged service, but real work Delpat takes on (the "Custom" case studies). */
export const RESCUE: Offer = {
  key: 'rescue',
  name: 'A rescue',
  promise: 'Something already built, put right.',
  who: 'Teams with software that is broken, stuck or half finished.',
  pain: 'Something we built is broken or stuck',
  href: '/contact',
  proof: 'apollo-ventures-script-fix',
  tracks: ['Custom'],
};

/** What every client gets, whatever they buy. */
export const PROMISES = [
  { title: 'A fixed price first', body: 'Scope, timeline and cost are agreed in writing before any code.' },
  { title: 'A demo every week', body: 'You see working software each week, so problems show up early.' },
  { title: 'The code is yours', body: 'All of the source code, with the documentation to run it.' },
  { title: '30 days of support', body: 'Included after launch, along with training for your team.' },
  { title: 'A person replies', body: 'Within 24 hours. We do not go quiet.' },
];

export const FAQ = {
  price: {
    q: 'How much does it cost?',
    a: 'It depends on the scope, so we do not publish a price list. After a free discovery call you get a fixed-price proposal with the scope, timeline and deliverables. There are no hidden fees and no surprise hourly charges.',
  },
  time: {
    q: 'How long does it take?',
    a: 'Discovery and the proposal take a few days. The build itself usually runs 4 to 6 weeks, followed by 3 to 5 days of review and testing, then launch and handover.',
  },
  involvement: {
    q: 'How much of my time will it need?',
    a: 'About 2 to 4 hours a week for feedback and decisions. Most of it is written, so you can reply when it suits you.',
  },
  scope: {
    q: 'What if I change my mind half way?',
    a: 'Small changes are expected and planned for. A bigger change is discussed first, with its effect on time and cost written down before anything is built.',
  },
  after: {
    q: 'What happens after launch?',
    a: 'You get 30 days of support and your team is trained to run it. After that, ongoing maintenance is optional.',
  },
  stack: {
    q: 'Can you work with the tools we already use?',
    a: 'Yes. We look at what you have and recommend either improving it or moving off it, whichever is the shorter path.',
  },
  nda: {
    q: 'Will you sign an NDA?',
    a: 'Yes. We sign NDAs regularly and keep client work confidential.',
  },
  own: {
    q: 'Who owns what you build?',
    a: 'You do. The source code and the documentation are handed over, and nothing ties you to us.',
  },
};
