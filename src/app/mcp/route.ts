import { NextRequest, NextResponse } from 'next/server';
import {
  getEventOverview,
  getRegistrationInfo,
  listBrochures,
  listTracks,
  searchFaqs,
} from '@/lib/event-knowledge';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id',
};

const MCP_TOOLS = [
  {
    name: 'get_event_info',
    description:
      'Get verified Amdavad Hacks 2027 event overview, hybrid format, dates status, fee, prize pool, organizers, and contact emails.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'list_tracks',
    description:
      'List the 8 proposed innovation tracks for Amdavad Hacks 2027, optionally filtered by keyword.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Optional keyword to filter tracks.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_faqs',
    description:
      'Search official Amdavad Hacks 2027 FAQs (eligibility, fees, team size, hybrid format, local Gujarat details).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional search keyword.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'list_brochures',
    description:
      'Get direct download URLs for the official Event Brochure and Sponsorship Brochure PDFs.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'get_registration_info',
    description:
      'Get registration, Razorpay fee notes, team rules, sponsor tiers, and volunteer application guidance.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
];

const MCP_RESOURCES = [
  {
    uri: 'amdavadhacks://event/overview',
    name: 'Event Overview',
    description: 'Structured facts about Amdavad Hacks 2027.',
    mimeType: 'application/json',
  },
  {
    uri: 'amdavadhacks://event/tracks',
    name: 'Innovation Tracks',
    description: 'All 8 proposed innovation tracks.',
    mimeType: 'application/json',
  },
  {
    uri: 'amdavadhacks://event/faqs',
    name: 'Frequently Asked Questions',
    description: 'Official FAQ entries including Ahmedabad & Gujarat details.',
    mimeType: 'application/json',
  },
  {
    uri: 'amdavadhacks://event/brochures',
    name: 'Official Brochures',
    description: 'Event & Sponsorship brochure PDF metadata and URLs.',
    mimeType: 'application/json',
  },
];

const MCP_PROMPTS = [
  {
    name: 'summarize_event',
    description:
      'Generate an accurate summary of Amdavad Hacks 2027 without fabricating unconfirmed dates or venue.',
    arguments: [],
  },
  {
    name: 'check_eligibility',
    description:
      'Check eligibility and team rules for a prospective participant.',
    arguments: [
      {
        name: 'profile',
        description:
          'Participant description (e.g. college student from Surat, solo builder).',
        required: true,
      },
    ],
  },
];

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function rpcOk(id: string | number | null | undefined, result: unknown) {
  return NextResponse.json(
    { jsonrpc: '2.0', id: id ?? null, result },
    { status: 200, headers: CORS_HEADERS }
  );
}

function rpcErr(
  id: string | number | null | undefined,
  code: number,
  message: string,
  status = 200
) {
  return NextResponse.json(
    { jsonrpc: '2.0', id: id ?? null, error: { code, message } },
    { status, headers: CORS_HEADERS }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      error:
        'Use HTTP POST with JSON-RPC 2.0 for MCP Streamable HTTP requests.',
      serverCard: 'https://amdavadhacks.com/mcp/server-card',
    },
    { status: 405, headers: { ...CORS_HEADERS, Allow: 'POST, OPTIONS' } }
  );
}

export async function POST(req: NextRequest) {
  let body: JsonRpcRequest;
  try {
    body = (await req.json()) as JsonRpcRequest;
  } catch {
    return rpcErr(null, -32700, 'Parse error: invalid JSON', 400);
  }

  if (!body || typeof body.method !== 'string') {
    return rpcErr(body?.id, -32600, 'Invalid Request: missing method', 400);
  }

  const { id, method, params = {} } = body;

  if (method.startsWith('notifications/')) {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }

  switch (method) {
    case 'initialize':
      return rpcOk(id, {
        protocolVersion: '2025-06-18',
        capabilities: { tools: {}, resources: {}, prompts: {} },
        serverInfo: {
          name: 'com.amdavadhacks/event-info',
          title: 'Amdavad Hacks 2027',
          version: '1.0.0',
        },
        instructions:
          'Read-only Amdavad Hacks 2027 event information server. Round 1 (Online Qualifier) is 17–18 April 2027. Round 2 (Onsite Grand Finale) dates and exact Ahmedabad venue are Coming Soon; do not fabricate them.',
      });

    case 'ping':
      return rpcOk(id, {});

    case 'tools/list':
      return rpcOk(id, { tools: MCP_TOOLS });

    case 'tools/call': {
      const name = typeof params.name === 'string' ? params.name : '';
      const args =
        params.arguments && typeof params.arguments === 'object'
          ? (params.arguments as Record<string, unknown>)
          : {};
      const query = typeof args.query === 'string' ? args.query : undefined;

      let payload: unknown;
      switch (name) {
        case 'get_event_info':
          payload = getEventOverview();
          break;
        case 'list_tracks':
          payload = listTracks(query);
          break;
        case 'search_faqs':
          payload = searchFaqs(query);
          break;
        case 'list_brochures':
          payload = listBrochures();
          break;
        case 'get_registration_info':
          payload = getRegistrationInfo();
          break;
        default:
          return rpcErr(id, -32602, `Unknown tool: ${name}`);
      }

      return rpcOk(id, {
        content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        isError: false,
      });
    }

    case 'resources/list':
      return rpcOk(id, { resources: MCP_RESOURCES });

    case 'resources/read': {
      const uri = typeof params.uri === 'string' ? params.uri : '';
      let data: unknown;
      switch (uri) {
        case 'amdavadhacks://event/overview':
          data = getEventOverview();
          break;
        case 'amdavadhacks://event/tracks':
          data = listTracks();
          break;
        case 'amdavadhacks://event/faqs':
          data = searchFaqs();
          break;
        case 'amdavadhacks://event/brochures':
          data = listBrochures();
          break;
        default:
          return rpcErr(id, -32002, `Resource not found: ${uri}`);
      }
      return rpcOk(id, {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(data, null, 2),
          },
        ],
      });
    }

    case 'prompts/list':
      return rpcOk(id, { prompts: MCP_PROMPTS });

    case 'prompts/get': {
      const name = typeof params.name === 'string' ? params.name : '';
      const args =
        params.arguments && typeof params.arguments === 'object'
          ? (params.arguments as Record<string, unknown>)
          : {};
      if (name === 'summarize_event') {
        return rpcOk(id, {
          description: 'Accurate Amdavad Hacks 2027 event summary',
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: `Summarize Amdavad Hacks 2027 clearly using only verified facts:\n${JSON.stringify(getEventOverview(), null, 2)}`,
              },
            },
          ],
        });
      }
      if (name === 'check_eligibility') {
        const profile =
          typeof args.profile === 'string'
            ? args.profile.slice(0, 300)
            : 'prospective participant';
        return rpcOk(id, {
          description: 'Check eligibility and team rules',
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: `Based on these verified Amdavad Hacks 2027 rules, explain eligibility, fee, and next step for: ${profile}\n\n${JSON.stringify(getRegistrationInfo(), null, 2)}`,
              },
            },
          ],
        });
      }
      return rpcErr(id, -32602, `Unknown prompt: ${name}`);
    }

    default:
      return rpcErr(id, -32601, `Method not found: ${method}`);
  }
}
