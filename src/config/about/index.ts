import { EVENT_CONFIG } from '@/config/event';

export const aboutConfig = {
  title: 'About Amdavad Hacks 2027',
  tagline: EVENT_CONFIG.tagline,
  secondaryTagline: EVENT_CONFIG.secondaryTagline,
  description:
    'Amdavad Hacks 2027 is an independent, student-led hybrid hackathon in Ahmedabad, Gujarat, bringing together passionate innovators, developers, designers, and problem-solvers to build impactful technology where heritage meets innovation.',
  highlights: [
    {
      label: 'Format',
      value: EVENT_CONFIG.format,
    },
    {
      label: 'City',
      value: EVENT_CONFIG.location,
    },
    {
      label: 'Prize Pool',
      value: EVENT_CONFIG.prizePoolHeadline,
    },
    {
      label: 'Dates & Venue',
      value: EVENT_CONFIG.datesStatus,
    },
  ],
};
