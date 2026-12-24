import { NextRequest, NextResponse } from 'next/server';
import {
  getAgentSkillByName,
  getAgentSkillsIndexJson,
} from '@/lib/agent-skills';
import { prefersMarkdown, renderMarkdownForPath } from '@/lib/markdown-pages';
import { SITE_URL } from '@/config/seo';

const DISCOVERY_LINK_HEADER = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</openapi.json>; rel="service-desc"; type="application/openapi+json"',
  '</llms-full.txt>; rel="service-doc"; type="text/plain"',
  '</llms.txt>; rel="describedby"; type="text/plain"',
  '</auth.md>; rel="describedby"; type="text/markdown"',
].join(', ');

const OAUTH_PROTECTED_RESOURCE_JSON = JSON.stringify(
  {
    resource: SITE_URL,
    authorization_servers: [SITE_URL],
    scopes_supported: ['read:event'],
    bearer_methods_supported: ['header'],
    resource_documentation: `${SITE_URL}/auth.md`,
  },
  null,
  2
);

const OAUTH_AUTH_SERVER_JSON = JSON.stringify(
  {
    issuer: SITE_URL,
    registration_endpoint: `${SITE_URL}/api/agent/auth`,
    scopes_supported: ['read:event'],
    response_types_supported: [],
    grant_types_supported: [],
    service_documentation: `${SITE_URL}/auth.md`,
    agent_auth: {
      skill: `${SITE_URL}/auth.md`,
      register_uri: `${SITE_URL}/api/agent/auth`,
      claim_uri: `${SITE_URL}/register`,
      identity_types_supported: ['anonymous'],
      anonymous: {
        credential_types_supported: ['bearer_token'],
      },
    },
  },
  null,
  2
);

const MCP_SERVER_CARD_JSON = JSON.stringify(
  {
    $schema:
      'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name: 'com.amdavadhacks/event-info',
    version: '1.0.0',
    title: 'Amdavad Hacks 2027',
    description:
      'Official Amdavad Hacks 2027 event details, tracks, FAQs, brochures, and team contacts.',
    remotes: [
      {
        type: 'streamable-http',
        url: `${SITE_URL}/mcp`,
      },
    ],
  },
  null,
  2
);

const AI_CATALOG_JSON = JSON.stringify(
  {
    specVersion: '0.9',
    entries: [
      {
        identifier: 'urn:air:amdavadhacks.com:event-info:mcp',
        type: 'application/mcp-server-card+json',
        url: `${SITE_URL}/mcp/server-card`,
      },
      {
        identifier: 'urn:air:amdavadhacks.com:event-info:a2a',
        type: 'application/json',
        url: `${SITE_URL}/.well-known/agent-card.json`,
      },
    ],
  },
  null,
  2
);

const A2A_AGENT_CARD_JSON = JSON.stringify(
  {
    name: 'Amdavad Hacks 2027 Info Agent',
    version: '1.0.0',
    description:
      'Read-only A2A agent providing verified details for Amdavad Hacks 2027 — hybrid hackathon in Ahmedabad, Gujarat (tracks, fees, FAQs, brochures, and team contacts).',
    supportedInterfaces: [
      {
        url: `${SITE_URL}/api/a2a`,
        protocolBinding: 'JSONRPC',
        protocolVersion: '1.0',
      },
    ],
    capabilities: {
      streaming: false,
      pushNotifications: false,
    },
    defaultInputModes: ['text/plain', 'application/json'],
    defaultOutputModes: ['text/plain', 'application/json'],
    skills: [
      {
        id: 'event-overview',
        name: 'Event Overview & Contacts',
        description:
          'Share verified details on Amdavad Hacks 2027 format, Ahmedabad location, prize pool headline, organizers, and official email addresses.',
        tags: ['hackathon', 'ahmedabad', 'gujarat', 'overview'],
      },
      {
        id: 'tracks-and-judging',
        name: 'Innovation Tracks & Judging',
        description:
          'List all 8 proposed innovation tracks and the 4-part judging rubric weights.',
        tags: ['tracks', 'ai', 'fintech', 'judging'],
      },
      {
        id: 'registration-and-fees',
        name: 'Registration, Fees & Team Rules',
        description:
          'Explain the ₹99 Razorpay Online Qualifier fee, solo/team sizes (1–4), and Round 2 finalist fee note.',
        tags: ['register', 'fees', 'tickets', 'teams'],
      },
      {
        id: 'sponsors-and-volunteers',
        name: 'Sponsors, Brochures & Volunteers',
        description:
          'Provide direct URLs for the Event & Sponsorship Brochure PDFs, sponsor tiers, and volunteer/ambassador applications.',
        tags: ['sponsors', 'brochures', 'volunteer', 'ambassador'],
      },
    ],
  },
  null,
  2
);

const SECURITY_TXT = [
  'Contact: mailto:team@amdavadhacks.com',
  'Contact: mailto:hello@amdavadhacks.com',
  'Expires: 2027-12-22T23:59:59.000Z',
  'Preferred-Languages: en, hi, gu',
  `Canonical: ${SITE_URL}/.well-known/security.txt`,
  '',
].join('\n');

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

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/.well-known/api-catalog') {
    return new NextResponse(API_CATALOG_JSON, {
      status: 200,
      headers: {
        'Content-Type': 'application/linkset+json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (pathname === '/.well-known/oauth-protected-resource') {
    return new NextResponse(OAUTH_PROTECTED_RESOURCE_JSON, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (pathname === '/.well-known/oauth-authorization-server') {
    return new NextResponse(OAUTH_AUTH_SERVER_JSON, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (
    pathname === '/mcp/server-card' ||
    pathname === '/.well-known/mcp/server-card.json'
  ) {
    return new NextResponse(MCP_SERVER_CARD_JSON, {
      status: 200,
      headers: {
        'Content-Type': 'application/mcp-server-card+json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (pathname === '/.well-known/ai-catalog.json') {
    return new NextResponse(AI_CATALOG_JSON, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (pathname === '/.well-known/agent-card.json') {
    return new NextResponse(A2A_AGENT_CARD_JSON, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (pathname === '/.well-known/agent-skills/index.json') {
    const indexJson = await getAgentSkillsIndexJson();
    return new NextResponse(indexJson, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  const skillMatch = pathname.match(
    /^\/\.well-known\/agent-skills\/([a-z0-9-]+)\/SKILL\.md$/
  );
  if (skillMatch) {
    const skill = getAgentSkillByName(skillMatch[1]);
    if (!skill) {
      return new NextResponse('Skill not found', { status: 404 });
    }
    return new NextResponse(skill.markdown, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (pathname === '/.well-known/security.txt') {
    return new NextResponse(SECURITY_TXT, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (pathname === '/.well-known/http-message-signatures-directory') {
    const url = request.nextUrl.clone();
    url.pathname = '/api/well-known/web-bot-auth';
    return NextResponse.rewrite(url);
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
    '/mcp/server-card',
    '/.well-known/api-catalog',
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-authorization-server',
    '/.well-known/ai-catalog.json',
    '/.well-known/agent-card.json',
    '/.well-known/mcp/server-card.json',
    '/.well-known/agent-skills/:path*',
    '/.well-known/http-message-signatures-directory',
    '/.well-known/security.txt',
  ],
};
