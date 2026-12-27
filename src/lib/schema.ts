import { aboutConfig } from '@/config/about';
import { brochures } from '@/config/brochure';
import { EVENT_CONFIG } from '@/config/event';
import { questions } from '@/config/faq';
import { formatConfig } from '@/config/format';
import { SOCIALS } from '@/config/marginals';
import { prizeHeader } from '@/config/prizes';
import { canonicalUrl, SITE_URL } from '@/config/seo';
import { SPONSOR_TIERS } from '@/config/sponsors';
import { organizersData } from '@/config/team';
import { tracksConfig } from '@/config/tracks';
import { VOLUNTEER_WINGS } from '@/config/volunteers';

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const EVENT_ID = `${SITE_URL}/#event`;

function formatPhoneForSchema(phone: string): string {
  return phone.replace(/\s+/g, '');
}

export function buildOrganizationNode() {
  const founders = organizersData
    .filter((member) => member.role.toLowerCase().includes('co-founder'))
    .map((member) => ({
      '@type': 'Person',
      name: member.name,
      jobTitle: member.role,
      ...(member.email ? { email: member.email } : {}),
    }));

  const members = organizersData.map((member) => ({
    '@type': 'Person',
    name: member.name,
    jobTitle: member.role,
    ...(member.email ? { email: member.email } : {}),
  }));

  const contactPoint = [
    {
      '@type': 'ContactPoint',
      ...(EVENT_CONFIG.contact.phoneHref.startsWith('tel:')
        ? { telephone: formatPhoneForSchema(EVENT_CONFIG.contact.phone) }
        : {}),
      email: 'poonam@amdavadhacks.com',
      contactType: 'sponsorships and general enquiries',
      name: EVENT_CONFIG.contact.primaryName,
      areaServed: 'IN',
      availableLanguage: ['en', 'hi', 'gu'],
    },
    ...(EVENT_CONFIG.contact.secondaryPhone &&
    EVENT_CONFIG.contact.secondaryName
      ? [
          {
            '@type': 'ContactPoint',
            telephone: formatPhoneForSchema(
              EVENT_CONFIG.contact.secondaryPhone
            ),
            email: 'kavyaan@amdavadhacks.com',
            contactType: 'sponsorships and general enquiries',
            name: EVENT_CONFIG.contact.secondaryName,
            areaServed: 'IN',
            availableLanguage: ['en', 'hi', 'gu'],
          },
        ]
      : []),
    ...(EVENT_CONFIG.contact.tertiaryPhone && EVENT_CONFIG.contact.tertiaryName
      ? [
          {
            '@type': 'ContactPoint',
            telephone: formatPhoneForSchema(EVENT_CONFIG.contact.tertiaryPhone),
            email: 'sponsors@amdavadhacks.com',
            contactType: 'sponsorships and general enquiries',
            name: EVENT_CONFIG.contact.tertiaryName,
            areaServed: 'IN',
            availableLanguage: ['en', 'hi', 'gu'],
          },
        ]
      : []),
    {
      '@type': 'ContactPoint',
      email: 'tickets@amdavadhacks.com',
      contactType: 'customer support',
      areaServed: 'IN',
      availableLanguage: ['en', 'hi', 'gu'],
    },
  ];

  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: EVENT_CONFIG.shortName,
    alternateName: [
      EVENT_CONFIG.name,
      'Hacks Amdavad',
      'Ahmedabad Hacks',
      'Ahmedabad Hacks 2027',
    ],
    knowsAbout: [
      'Student Hackathons in Ahmedabad',
      'Hybrid Hackathons in India',
      'Gujarat Developer Community',
      ...tracksConfig.tracks.map((track) => track.title),
    ],
    url: SITE_URL,
    email: 'hello@amdavadhacks.com',
    areaServed: {
      '@type': 'Country',
      name: 'India',
    },
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/amdavad-logo.png`,
    },
    description: aboutConfig.description,
    slogan: `${EVENT_CONFIG.tagline} ${EVENT_CONFIG.secondaryTagline}`,
    location: {
      '@type': 'Place',
      name: EVENT_CONFIG.location,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Ahmedabad',
        addressRegion: 'Gujarat',
        addressCountry: 'IN',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 23.0225,
        longitude: 72.5714,
      },
    },
    founder: founders,
    member: members,
    contactPoint,
    sameAs: SOCIALS.flatMap((social) => (social.href ? [social.href] : [])),
  };
}

export function buildWebSiteNode() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE_URL,
    name: EVENT_CONFIG.name,
    description: aboutConfig.description,
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-IN',
  };
}

export function buildHomeJsonLd() {
  const hasConfirmedDates = Boolean(EVENT_CONFIG.startDateIso);

  const formatRoundsListNode = {
    '@type': 'ItemList',
    '@id': `${SITE_URL}/#format`,
    name: `${EVENT_CONFIG.name} Hybrid Format`,
    numberOfItems: formatConfig.rounds.length,
    itemListElement: formatConfig.rounds.map((round, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: `Round ${round.roundNumber}: ${round.title} (${round.mode})`,
      description: round.description,
    })),
  };

  // Emit Event schema only when verified ISO startDate is configured —
  // avoids Google Search Console "Missing field 'startDate'" critical errors
  // and complies with structured data guidelines (never emit placeholder dates).
  const eventNode = hasConfirmedDates
    ? {
        '@type': 'Event',
        '@id': EVENT_ID,
        name: EVENT_CONFIG.name,
        description: aboutConfig.description,
        url: SITE_URL,
        startDate: EVENT_CONFIG.startDateIso,
        ...(EVENT_CONFIG.endDateIso
          ? { endDate: EVENT_CONFIG.endDateIso }
          : {}),
        image: [`${SITE_URL}/opengraph-image`, `${SITE_URL}/amdavad-logo.png`],
        eventAttendanceMode: 'https://schema.org/MixedEventAttendanceMode',
        eventStatus: 'https://schema.org/EventScheduled',
        subEvent: [
          {
            '@type': 'Event',
            name: `${EVENT_CONFIG.name} — Round 1: Online Qualifier`,
            startDate: '2027-04-17',
            endDate: '2027-04-18',
            eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
            eventStatus: 'https://schema.org/EventScheduled',
            location: {
              '@type': 'VirtualLocation',
              url: SITE_URL,
            },
            organizer: { '@id': ORG_ID },
          },
        ],
        location: [
          {
            '@type': 'VirtualLocation',
            url: SITE_URL,
          },
          {
            '@type': 'Place',
            name: EVENT_CONFIG.location,
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Ahmedabad',
              addressRegion: 'Gujarat',
              addressCountry: 'IN',
            },
            geo: {
              '@type': 'GeoCoordinates',
              latitude: 23.0225,
              longitude: 72.5714,
            },
          },
        ],
        organizer: { '@id': ORG_ID },
        performer: { '@id': ORG_ID },
        offers: {
          '@type': 'Offer',
          price: '99',
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
          url: canonicalUrl('/register'),
        },
        about: tracksConfig.tracks.map((track) => ({
          '@type': 'Thing',
          name: track.title,
          description: track.description,
        })),
        award: `${prizeHeader.headline} — curated gifts, developer hardware, software/cloud credits, and certificates`,
      }
    : null;

  const mainEntityId = hasConfirmedDates ? EVENT_ID : ORG_ID;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationNode(),
      buildWebSiteNode(),
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: `${EVENT_CONFIG.name} | Student Hackathon in Ahmedabad, Gujarat`,
        description: aboutConfig.description,
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': mainEntityId },
        mainEntity: { '@id': mainEntityId },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/opengraph-image`,
        },
        inLanguage: 'en-IN',
      },
      ...(eventNode ? [eventNode] : [formatRoundsListNode]),
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}/#tracks`,
        name: 'Amdavad Hacks 2027 Innovation Tracks',
        numberOfItems: tracksConfig.tracks.length,
        itemListElement: tracksConfig.tracks.map((track, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${track.title} (${track.subtitle})`,
          description: track.description,
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: questions.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };
}

export function buildSubpageJsonLd({
  path,
  title,
  description,
  breadcrumbName,
  pageType = 'WebPage',
  extraNodes = [],
}: {
  path: string;
  title: string;
  description: string;
  breadcrumbName: string;
  pageType?: 'WebPage' | 'ContactPage' | 'CollectionPage';
  extraNodes?: Record<string, unknown>[];
}) {
  const pageUrl = canonicalUrl(path);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationNode(),
      buildWebSiteNode(),
      {
        '@type': pageType,
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${title} | ${EVENT_CONFIG.name}`,
        description,
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': ORG_ID },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        inLanguage: 'en-IN',
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: EVENT_CONFIG.name,
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: breadcrumbName,
            item: pageUrl,
          },
        ],
      },
      ...extraNodes,
    ],
  };
}

export function buildSponsorCatalogNode() {
  return {
    '@type': 'ItemList',
    '@id': `${canonicalUrl('/sponsor')}#tiers`,
    name: 'Amdavad Hacks 2027 Sponsorship & Partnership Tiers',
    numberOfItems: SPONSOR_TIERS.length,
    itemListElement: SPONSOR_TIERS.map((tier, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: tier.title,
      description: tier.description,
    })),
  };
}

export function buildVolunteerProgramNode() {
  return {
    '@type': 'ItemList',
    '@id': `${canonicalUrl('/volunteer')}#wings`,
    name: 'Amdavad Hacks 2027 Volunteer & Campus Ambassador Roles',
    numberOfItems: VOLUNTEER_WINGS.length,
    itemListElement: VOLUNTEER_WINGS.map((wing, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: wing.title,
      description: wing.description,
    })),
  };
}

export function buildBrochureCatalogNode() {
  const published = brochures.filter((item) => item.pdfUrl);
  return {
    '@type': 'ItemList',
    '@id': `${canonicalUrl('/brochure')}#documents`,
    name: 'Amdavad Hacks 2027 Official PDF Brochures',
    numberOfItems: published.length,
    itemListElement: published.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'DigitalDocument',
        name: `${EVENT_CONFIG.name} — ${item.title}`,
        description: item.description,
        encodingFormat: 'application/pdf',
        url: canonicalUrl(item.pdfUrl as string),
        inLanguage: 'en-IN',
        publisher: { '@id': ORG_ID },
      },
    })),
  };
}
