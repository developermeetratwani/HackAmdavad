import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/config/seo';

export default function robots(): MetadataRoute.Robots {
  const disallowed = [
    '/api/',
    '/admin',
    '/dashboard',
    '/pay/',
    '/payment/',
    '/ticket/',
    '/verify',
    '/r/',
    '/playground',
    '/_next/',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: disallowed,
      },
      {
        userAgent: [
          'Googlebot',
          'Bingbot',
          'OAI-SearchBot',
          'GPTBot',
          'ChatGPT-User',
          'PerplexityBot',
          'Perplexity-User',
          'ClaudeBot',
          'Claude-SearchBot',
          'Google-Extended',
          'GoogleOther',
          'Applebot',
          'Applebot-Extended',
          'DuckAssistBot',
          'MistralBot',
          'Amazonbot',
          'cohere-ai',
          'Meta-ExternalAgent',
        ],
        allow: ['/', '/llms.txt', '/llms-full.txt', '/brochures/'],
        disallow: disallowed,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
