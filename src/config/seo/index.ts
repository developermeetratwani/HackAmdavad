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

const description = `Student-led hybrid hackathon in Ahmedabad, Gujarat for college & engineering teams across India. ₹99 online qualifier, 8 tracks, prizes up to ₹15+ Lakhs.`;

const title = {
  default: `${EVENT_CONFIG.name} | Student Hackathon in Ahmedabad, Gujarat`,
  template: `%s | ${EVENT_CONFIG.name}`,
};

export const defaultKeywords = [
  'Amdavad Hacks 2027',
  'Ahmedabad Hacks 2027',
  'Hackathon India 2027',
  'Student Hackathon 2027',
  'Online Hackathon India',
  'College Hackathon India',
  'Ahmedabad Hackathon 2027',
  'Hackathon near me Ahmedabad',
  'Hackathons in Ahmedabad 2027',
  'Upcoming Hackathon Gujarat 2027',
  'AI Hackathon Ahmedabad',
  'Gujarat Hackathon',
  'Coding Competition India',
  'Engineering Student Hackathon',
  'Hybrid Hackathon Ahmedabad',
];

const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();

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
  ...(googleSiteVerification
    ? {
        verification: {
          google: googleSiteVerification,
        },
      }
    : {}),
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
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: `${EVENT_CONFIG.name} — ${EVENT_CONFIG.tagline} Hybrid Hackathon in Ahmedabad, Gujarat.`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@AMDAVAD_HACKS',
    creator: '@AMDAVAD_HACKS',
    title: `${EVENT_CONFIG.name} | ${EVENT_CONFIG.tagline}`,
    description,
    images: ['/twitter-image'],
  },
  icons: {
    icon: [
      { url: '/amdavad-avatar.png?v=2', type: 'image/png', sizes: '512x512' },
      { url: '/favicon.ico?v=2', sizes: '48x48' },
    ],
    shortcut: '/amdavad-avatar.png?v=2',
    apple: '/amdavad-avatar.png?v=2',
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
  const resolvedKeywords =
    keywords.length > 0
      ? keywords
      : [EVENT_CONFIG.name, 'Ahmedabad Hackathon 2027', 'Gujarat Hackathon'];
  return {
    title: pageTitle,
    description: pageDescription,
    keywords: resolvedKeywords,
    ...(noIndex
      ? {}
      : {
          alternates: {
            canonical: path,
            languages: {
              'en-IN': path,
              'x-default': path,
            },
          },
        }),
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
      images: [
        {
          url: '/opengraph-image',
          width: 1200,
          height: 630,
          alt: `${EVENT_CONFIG.name} — ${EVENT_CONFIG.tagline} Hybrid Hackathon in Ahmedabad, Gujarat.`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@AMDAVAD_HACKS',
      creator: '@AMDAVAD_HACKS',
      title: `${pageTitle} | ${EVENT_CONFIG.name}`,
      description: pageDescription,
      images: ['/twitter-image'],
    },
  };
}
