import { SITE_URL } from '@/config/seo';

// Private invite URLs (/join/[inviteCode]) and /volunteer/dashboard are
// intentionally left crawlable (not Disallowed) so crawlers can read their
// X-Robots-Tag: noindex, nofollow, noarchive header and meta noindex tag.
// Both are excluded from sitemap.xml, while public /join and /volunteer stay
// indexed. API endpoints (/api/) and referral redirects (/r/) stay disallowed.
const DISALLOWED_PATHS = [
  '/api/',
  '/dashboard',
  '/portal',
  '/pay/',
  '/payment/',
  '/ticket/',
  '/verify',
  '/r/',
  '/playground',
  '/_next/',
];

const AI_AND_SEARCH_BOTS = [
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
];

export function GET() {
  const disallowLines = DISALLOWED_PATHS.map((p) => `Disallow: ${p}`).join(
    '\n'
  );

  // Explicitly permit search indexing, RAG/AI-input citations, and model discovery
  // so Amdavad Hacks 2027 surfaces accurately in Google, Bing, ChatGPT, Perplexity,
  // Claude, and Gemini. (Change ai-train=yes to ai-train=no if you ever want to
  // disallow model training while keeping search=yes and ai-input=yes.)
  const contentSignals = [
    'Content-Signal: ai-train=yes, search=yes, ai-input=yes',
    'Content-Usage: train-ai=y, search=y, ai-use=y',
  ].join('\n');

  const botHeaders = AI_AND_SEARCH_BOTS.map((bot) => `User-Agent: ${bot}`).join(
    '\n'
  );

  const body = [
    'User-Agent: *',
    'Allow: /',
    disallowLines,
    contentSignals,
    '',
    botHeaders,
    'Allow: /',
    'Allow: /llms.txt',
    'Allow: /llms-full.txt',
    'Allow: /brochures/',
    disallowLines,
    contentSignals,
    '',
    `Host: ${new URL(SITE_URL).host}`,
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
