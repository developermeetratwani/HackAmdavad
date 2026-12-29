import { EVENT_CONFIG } from '@/config/event';

export const navItems = [
  { name: 'About', href: '/#about' },
  { name: 'Format', href: '/#format' },
  { name: 'Rules', href: '/#rules' },
  { name: 'Prizes', href: '/#prizes' },
  { name: 'Timeline', href: '/#timeline' },
  { name: 'Sponsors', href: '/#sponsors' },
  { name: 'FAQs', href: '/#faqs' },
  { name: 'Volunteers', href: '/volunteer' },
  { name: 'Join Team', href: '/join' },
  { name: 'Register (₹99)', href: '/register' },
];

export const logo = {
  href: '/#hero',
  src: '/amdavad-logo.webp',
  alt: 'Amdavad Hacks 2027 — Home',
  width: 140,
  height: 48,
};

export const hamburgerIcon = {
  src: '/hamburger.svg',
  alt: 'Menu',
  width: 30,
  height: 30,
};

export type Social = {
  name: string;
  href: string | null;
  status: string;
};

/**
 * Official social media links.
 */
export const SOCIALS: Social[] = [
  {
    name: 'INSTAGRAM',
    href: 'https://www.instagram.com/amdavad_hacks/',
    status: 'Live',
  },
  {
    name: 'X / TWITTER',
    href: 'https://x.com/AMDAVAD_HACKS',
    status: 'Live',
  },
  {
    name: 'REDDIT',
    href: 'https://www.reddit.com/u/Amdavad_Hacks/',
    status: 'Live',
  },
  {
    name: 'LINKEDIN',
    href: 'https://www.linkedin.com/company/amdavadhacks/',
    status: 'Live',
  },
];

export const FOOTER_INFO = {
  brandName: EVENT_CONFIG.name,
  tagline: EVENT_CONFIG.tagline,
  secondaryTagline: EVENT_CONFIG.secondaryTagline,
  location: EVENT_CONFIG.location,
  contactName: EVENT_CONFIG.contact.primaryName,
  contactEmail: EVENT_CONFIG.contact.primaryEmail,
  contactPhone: EVENT_CONFIG.contact.phone,
  contactHref: EVENT_CONFIG.contact.phoneHref,
  secondaryContactName: EVENT_CONFIG.contact.secondaryName,
  secondaryContactEmail: EVENT_CONFIG.contact.secondaryEmail,
  secondaryContactPhone: EVENT_CONFIG.contact.secondaryPhone,
  secondaryContactHref: EVENT_CONFIG.contact.secondaryPhoneHref,
  tertiaryContactName: EVENT_CONFIG.contact.tertiaryName,
  tertiaryContactEmail: EVENT_CONFIG.contact.tertiaryEmail,
  tertiaryContactPhone: EVENT_CONFIG.contact.tertiaryPhone,
  tertiaryContactHref: EVENT_CONFIG.contact.tertiaryPhoneHref,
  copyright: `© ${EVENT_CONFIG.year} ${EVENT_CONFIG.shortName}. All rights reserved.`,
  attribution: 'Where Heritage Meets Innovation • Ahmedabad, Gujarat, India',
};

export const playgroundMenu = [
  { name: 'Home', href: '/' },
  { name: 'Playground', href: '/playground' },
];
