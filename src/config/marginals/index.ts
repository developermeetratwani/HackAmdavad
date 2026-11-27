import { EVENT_CONFIG } from '@/config/event';

export const navItems = [
  { name: 'About', href: '/#about' },
  { name: 'Format', href: '/#format' },
  { name: 'Tracks', href: '/#tracks' },
  { name: 'Prizes', href: '/#prizes' },
  { name: 'Timeline', href: '/#timeline' },
  { name: 'Sponsors', href: '/#sponsors' },
  { name: 'Team', href: '/#team' },
  { name: 'FAQs', href: '/#faqs' },
  { name: 'Show Interest', href: '/interest' },
];

export const logo = {
  href: '/#hero',
  src: '/amdavad-logo.png',
  alt: 'Hacks Amdavad 2027 Logo',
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
 * Official social media links — marked Coming Soon until finalized.
 */
export const SOCIALS: Social[] = [
  {
    name: 'INSTAGRAM',
    href: null,
    status: 'Coming Soon',
  },
  {
    name: 'LINKEDIN',
    href: null,
    status: 'Coming Soon',
  },
  {
    name: 'X / TWITTER',
    href: null,
    status: 'Coming Soon',
  },
];

export const FOOTER_INFO = {
  brandName: EVENT_CONFIG.name,
  tagline: EVENT_CONFIG.tagline,
  secondaryTagline: EVENT_CONFIG.secondaryTagline,
  location: EVENT_CONFIG.location,
  contactName: EVENT_CONFIG.contact.primaryName,
  contactPhone: EVENT_CONFIG.contact.phone,
  contactHref: EVENT_CONFIG.contact.phoneHref,
  secondaryContactName: EVENT_CONFIG.contact.secondaryName,
  secondaryContactPhone: EVENT_CONFIG.contact.secondaryPhone,
  secondaryContactHref: EVENT_CONFIG.contact.secondaryPhoneHref,
  copyright: `© ${EVENT_CONFIG.year} ${EVENT_CONFIG.shortName}. All rights reserved.`,
  attribution: 'Where Heritage Meets Innovation • Ahmedabad, Gujarat, India',
};

export const playgroundMenu = [
  { name: 'Home', href: '/' },
  { name: 'Playground', href: '/playground' },
];
