import type { MetadataRoute } from 'next';
import { canonicalUrl } from '@/config/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return [
    {
      url: canonicalUrl('/'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: canonicalUrl('/register'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: canonicalUrl('/join'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: canonicalUrl('/interest'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: canonicalUrl('/sponsor'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: canonicalUrl('/volunteer'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: canonicalUrl('/brochure'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: canonicalUrl('/privacy'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: canonicalUrl('/terms'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: canonicalUrl('/refund-policy'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: canonicalUrl('/code-of-conduct'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: canonicalUrl('/brochures/Amdavad-Hacks-2027-Event-Brochure.pdf'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      url: canonicalUrl(
        '/brochures/Amdavad-Hacks-2027-Sponsorship-Brochure.pdf'
      ),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.65,
    },
  ];
}
