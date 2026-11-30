// Content that floats on the scenes of the Home story. Kept here so the page,
// the labels and the canvas all read the same lists.

export const STAGE_LABELS = ['The tangle', 'One thread', 'Three ways', 'The weave', 'Proof', 'Your turn'] as const;

// The three bands of the warp, one per service.
export const ENGINE_CHIPS = [
  { label: 'Products', note: 'Idea to live product', href: '/what-we-do/mvp-engine' },
  { label: 'Internal systems', note: 'Tools that run the business', href: '/what-we-do/internal-os' },
  { label: 'Automation', note: 'Workflows that run themselves', href: '/what-we-do/automation-mvp' },
] as const;

// How a project goes, as stated on the process page. Tags on the edge of the cloth.
export const MILESTONES = [
  { when: 'Day 1', what: 'A person replies' },
  { when: 'First', what: 'A fixed price and scope' },
  { when: 'Every week', what: 'A working demo' },
  { when: 'Launch', what: 'The code is yours' },
  { when: 'After', what: '30 days of support' },
] as const;

// Real case studies from src/data/projects, Delpat's own product, and a way to the rest.
// Exactly eight: one per swatch.
export const PROJECTS = [
  { name: 'Redflag.io', metric: 'Idea to live AI product in 4 weeks', href: '/proof/red-flag-app' },
  { name: 'LiveOak.ai', metric: 'A full automation in under 48 hours', href: '/proof/grant-report-generator-v1' },
  { name: 'MuscleMentor', metric: 'Taking payments in 10 business days', href: '/proof/muscle-mentor-stripe' },
  { name: 'Omega Forex', metric: '30+ hours of manual work saved a week', href: '/proof/omega-forex-crm' },
  { name: 'CustomAssess', metric: 'Quote to payment, 90% faster', href: '/proof/custom-assess' },
  { name: 'Aditya Media', metric: 'Email deliverability from 60% to 90%', href: '/proof/email-automation' },
  { name: 'Real Estate CRM', metric: 'Our own product', href: '/real-estate-crm', own: true },
  { name: 'All the rest', metric: 'Every case study, with the numbers', href: '/proof' },
] as const;
