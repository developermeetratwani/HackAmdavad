import { EVENT_CONFIG } from '@/config/event';

const images = ['/amdavad-logo.png', '/logo.png'];

const description = `${EVENT_CONFIG.name} — ${EVENT_CONFIG.tagline} An independent, student-led hybrid hackathon in ${EVENT_CONFIG.location} featuring Online Qualifier & Onsite Grand Finale, with ${EVENT_CONFIG.prizePoolHeadline}. ${EVENT_CONFIG.secondaryTagline}`;

const title = {
  default: `${EVENT_CONFIG.name} | ${EVENT_CONFIG.tagline}`,
  template: `%s | ${EVENT_CONFIG.name}`,
};

const url = 'https://hacksamdavad.in/';
const metadataBase = new URL(url);

export const metaDataObject = {
  metadataBase,
  title,
  description,
  keywords: [
    'Amdavad Hacks',
    'Amdavad Hacks 2027',
    'Hacks Amdavad',
    'Ahmedabad Hackathon',
    'Gujarat Hackathon',
    'Student Hackathon India',
    'Where Heritage Meets Innovation',
    'Hybrid Hackathon',
  ],
  openGraph: {
    title: EVENT_CONFIG.name,
    url,
    description,
    images,
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: EVENT_CONFIG.name,
    description,
    images,
  },
  icons: {
    icon: '/amdavad-logo.png',
    apple: '/amdavad-logo.png',
  },
};
