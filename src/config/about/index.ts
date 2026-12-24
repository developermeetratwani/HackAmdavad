import { EVENT_CONFIG } from '@/config/event';

export const aboutConfig = {
  title: 'About Amdavad Hacks 2027',
  tagline: EVENT_CONFIG.tagline,
  secondaryTagline: EVENT_CONFIG.secondaryTagline,
  description:
    'Amdavad Hacks 2027 is an independent, student-led hybrid hackathon and coding competition in Ahmedabad, Gujarat, inviting college and engineering students across India to move from an online qualifier to an onsite grand finale where heritage meets innovation.',
  highlights: [
    {
      label: 'Format',
      value: '2-Stage Hybrid Hackathon',
    },
    {
      label: 'Tickets & Team',
      value: '₹99 / Person • Solo or 1–4',
    },
    {
      label: 'Prize Pool',
      value: EVENT_CONFIG.prizePoolHeadline,
    },
    {
      label: 'Checkout & Pass',
      value: 'Razorpay + QR Email Ticket',
    },
  ],
};
