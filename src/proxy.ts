import { NextRequest, NextResponse } from 'next/server';
import { prefersMarkdown, renderMarkdownForPath } from '@/lib/markdown-pages';
import { SITE_URL } from '@/config/seo';

const DISCOVERY_LINK_HEADER = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</openapi.json>; rel="service-desc"; type="application/openapi+json"',
  '</llms-full.txt>; rel="service-doc"; type="text/plain"',
  '</llms.txt>; rel="describedby"; type="text/plain"',
  '</auth.md>; rel="describedby"; type="text/markdown"',
].join(', ');

const API_CATALOG_JSON = JSON.stringify(
  {
    linkset: [
      {
        anchor: `${SITE_URL}/api/`,
        'service-desc': [
          {
            href: `${SITE_URL}/openapi.json`,
            type: 'application/openapi+json',
          },
        ],
        'service-doc': [
          {
            href: `${SITE_URL}/llms-full.txt`,
            type: 'text/plain',
          },
        ],
        status: [
          {
            href: `${SITE_URL}/api/health`,
            type: 'application/json',
          },
        ],
        describedby: [
          {
            href: `${SITE_URL}/auth.md`,
            type: 'text/markdown',
          },
        ],
      },
      {
        anchor: `${SITE_URL}/api/health`,
        'service-desc': [
          {
            href: `${SITE_URL}/openapi.json`,
            type: 'application/openapi+json',
          },
        ],
        'service-doc': [
          {
            href: `${SITE_URL}/llms.txt`,
            type: 'text/plain',
          },
        ],
        status: [
          {
            href: `${SITE_URL}/api/health`,
            type: 'application/json',
          },
        ],
      },
    ],
  },
  null,
  2
);

function appendHeaderValue(
  headers: Headers,
  name: string,
  value: string,
  checkToken?: string
) {
  const existing = headers.get(name) || '';
  if (checkToken && existing.toLowerCase().includes(checkToken.toLowerCase())) {
    return;
  }
  headers.set(name, existing ? `${existing}, ${value}` : value);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/.well-known/api-catalog') {
    return new NextResponse(API_CATALOG_JSON, {
      status: 200,
      headers: {
        'Content-Type': 'application/linkset+json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  if (prefersMarkdown(request.headers.get('accept'))) {
    const markdown = renderMarkdownForPath(pathname);
    if (markdown) {
      const approxTokens = Math.max(1, Math.ceil(markdown.length / 4));
      return new NextResponse(markdown, {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          Vary: 'Accept',
          Link: DISCOVERY_LINK_HEADER,
          'Cache-Control': 'public, max-age=300',
          'x-markdown-tokens': String(approxTokens),
        },
      });
    }
  }

  const response = NextResponse.next();
  appendHeaderValue(response.headers, 'Vary', 'Accept', 'accept');
  appendHeaderValue(
    response.headers,
    'Link',
    DISCOVERY_LINK_HEADER,
    'rel="api-catalog"'
  );
  return response;
}

export const config = {
  matcher: [
    '/',
    '/register',
    '/join',
    '/interest',
    '/sponsor',
    '/volunteer',
    '/brochure',
    '/.well-known/api-catalog',
  ],
};
