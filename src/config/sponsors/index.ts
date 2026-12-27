import { EVENT_CONFIG } from '@/config/event';
import { SponsorTierConfig } from '@/types/event';

export const sponsorshipConfig = {
  heading: 'SPONSORS & PARTNERS',
  invitationTitle: 'Partner With Amdavad Hacks 2027',
  invitationDescription:
    'We are welcoming visionary organizations, technology leaders, and community brands to co-create Ahmedabad’s flagship student-led hackathon. Official sponsors and partners will be announced soon.',
  ctaLabel: 'Become a Sponsor',
  contactName: EVENT_CONFIG.contact.primaryName,
  contactPhone: EVENT_CONFIG.contact.phone,
  contactHref: EVENT_CONFIG.contact.phoneHref,
  secondaryContactName: EVENT_CONFIG.contact.secondaryName,
  secondaryContactPhone: EVENT_CONFIG.contact.secondaryPhone,
  secondaryContactHref: EVENT_CONFIG.contact.secondaryPhoneHref,
  tertiaryContactName: EVENT_CONFIG.contact.tertiaryName,
  tertiaryContactPhone: EVENT_CONFIG.contact.tertiaryPhone,
  tertiaryContactHref: EVENT_CONFIG.contact.tertiaryPhoneHref,
};

export const SPONSOR_TIERS: SponsorTierConfig[] = [
  {
    id: 'title',
    title: 'Title Sponsor',
    description:
      'Premier naming rights, keynote stage presence, and flagship brand integration across Amdavad Hacks 2027.',
    status: 'Open for Partnership',
  },
  {
    id: 'platinum',
    title: 'Platinum Sponsors',
    description:
      'High-visibility partnership with dedicated mentorship slots, judging panel seats, and branded problem statements.',
    status: 'Open for Partnership',
  },
  {
    id: 'gold',
    title: 'Gold Sponsors',
    description:
      'Prominent event branding, workshop hosting opportunities, and direct engagement with finalist teams.',
    status: 'Open for Partnership',
  },
  {
    id: 'silver',
    title: 'Silver Sponsors',
    description:
      'Digital and onsite brand recognition, swag kit inclusion, and community outreach.',
    status: 'Open for Partnership',
  },
  {
    id: 'technology',
    title: 'Technology Partners',
    description:
      'Empower builders with APIs, cloud credits, developer tooling, and technical mentorship.',
    status: 'Open for Partnership',
  },
  {
    id: 'refreshment',
    title: 'Refreshment Partners',
    description:
      'Fuel our onsite finalists in Ahmedabad with meals, coffee, and energizing refreshments.',
    status: 'Open for Partnership',
  },
  {
    id: 'merchandise',
    title: 'Merchandise Partners',
    description:
      'Co-brand custom apparel, stickers, and memorabilia worn by innovators across the region.',
    status: 'Open for Partnership',
  },
  {
    id: 'community',
    title: 'Community Partners',
    description:
      'Student clubs, developer communities, and tech ecosystems amplifying From Amdavad to the World.',
    status: 'Open for Partnership',
  },
];
