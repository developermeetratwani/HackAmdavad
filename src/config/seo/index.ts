import type { Metadata } from 'next';
import { EVENT_CONFIG } from '@/config/event';

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://amdavadhacks.com'
).replace(/\/$/, '');

export const SITE_NAME = EVENT_CONFIG.name;

export function canonicalUrl(path = '/'): string {
  if (!path || path === '/') return SITE_URL;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

const description = `${EVENT_CONFIG.name} — ${EVENT_CONFIG.tagline} An independent, student-led hybrid hackathon in ${EVENT_CONFIG.location} featuring an Online Qualifier and Onsite Grand Finale across 8 innovation tracks, with ${EVENT_CONFIG.prizePoolHeadline}. ${EVENT_CONFIG.secondaryTagline}`;

const title = {
  default: `${EVENT_CONFIG.name} | Hybrid Hackathon in Ahmedabad, Gujarat`,
  template: `%s | ${EVENT_CONFIG.name}`,
};

export const defaultKeywords = [
  'Amdavad Hacks',
  'Amdavad Hacks 2027',
  'Hacks Amdavad',
  'Ahmedabad Hackathon',
  'Ahmedabad Hackathon 2027',
  'Gujarat Hackathon',
  'Student Hackathon India',
  'Hybrid Hackathon India',
  'Coding Competition Ahmedabad',
  'AI Hackathon Gujarat',
  'Hackathon 2027 India',
  '15 Lakhs Prize Hackathon',
  '99 Rupee Hackathon Registration',
  'Where Heritage Meets Innovation',
  'From Amdavad to the World',
];

export const metaDataObject: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  applicationName: EVENT_CONFIG.name,
  keywords: defaultKeywords,
  authors: [
    { name: EVENT_CONFIG.contact.primaryName },
    { name: EVENT_CONFIG.contact.secondaryName },
  ],
  creator: EVENT_CONFIG.shortName,
  publisher: EVENT_CONFIG.shortName,
  category: 'Technology',
  alternates: {
    canonical: '/',
    languages: {
      'en-IN': '/',
      'x-default': '/',
    },
  },
  other: {
    'geo.region': 'IN-GJ',
    'geo.placename': 'Ahmedabad, Gujarat, India',
    'geo.position': '23.0225;72.5714',
    ICBM: '23.0225, 72.5714',
    'llms-txt': `${SITE_URL}/llms.txt`,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: `${EVENT_CONFIG.name} | ${EVENT_CONFIG.tagline}`,
    url: SITE_URL,
    siteName: EVENT_CONFIG.name,
    description,
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${EVENT_CONFIG.name} | ${EVENT_CONFIG.tagline}`,
    description,
  },
  icons: {
    icon: [
      { url: '/logo.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '48x48' },
    ],
    shortcut: '/logo.svg',
    apple: '/amdavad-avatar.png',
  },
};

export function createPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path,
  keywords = [],
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
}): Metadata {
  const url = canonicalUrl(path);
  return {
    title: pageTitle,
    description: pageDescription,
    keywords: [...defaultKeywords, ...keywords],
    alternates: {
      canonical: path,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          googleBot: {
            index: false,
            follow: false,
          },
        }
      : metaDataObject.robots,
    openGraph: {
      title: `${pageTitle} | ${EVENT_CONFIG.name}`,
      description: pageDescription,
      url,
      siteName: EVENT_CONFIG.name,
      locale: 'en_IN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${pageTitle} | ${EVENT_CONFIG.name}`,
      description: pageDescription,
    },
  };
}
