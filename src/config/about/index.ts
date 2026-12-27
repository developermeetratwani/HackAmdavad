import { EVENT_CONFIG } from '@/config/event';

export const aboutConfig = {
  title: 'About Amdavad Hacks 2027',
  tagline: EVENT_CONFIG.tagline,
  secondaryTagline: EVENT_CONFIG.secondaryTagline,
  description:
    'An independent, student-led hybrid hackathon in Ahmedabad combining an Online Qualifier with an Onsite Grand Finale — built for college and engineering students across India.',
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
