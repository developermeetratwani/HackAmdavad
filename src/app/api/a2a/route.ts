import { NextRequest, NextResponse } from 'next/server';
import { answerQuestion } from '@/lib/event-knowledge';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
};

interface A2aPart {
  kind?: string;
  type?: string;
  text?: string;
}

interface A2aRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: {
    message?: {
      role?: string;
      parts?: A2aPart[];
    };
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      error: 'Use HTTP POST with A2A JSON-RPC 2.0 (method: "message/send").',
      agentCard: 'https://amdavadhacks.com/.well-known/agent-card.json',
    },
    { status: 405, headers: { ...CORS_HEADERS, Allow: 'POST, OPTIONS' } }
  );
}

export async function POST(req: NextRequest) {
  let body: A2aRpcRequest;
  try {
    body = (await req.json()) as A2aRpcRequest;
  } catch {
    return NextResponse.json(
      { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON' } },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const id = body?.id ?? null;
  const method = body?.method;

  if (method !== 'message/send' && method !== 'SendMessage') {
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32601,
          message: `Method not found: ${String(method ?? '')}. Supported: message/send, SendMessage.`,
        },
      },
      { status: 200, headers: CORS_HEADERS }
    );
  }

  const parts = Array.isArray(body.params?.message?.parts)
    ? body.params.message.parts
    : [];
  const textPrompt = parts
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join(' ')
    .trim()
    .slice(0, 500);

  const replyText = answerQuestion(textPrompt);

  return NextResponse.json(
    {
      jsonrpc: '2.0',
      id,
      result: {
        id: `ah27-${crypto.randomUUID()}`,
        status: {
          state: 'completed',
          timestamp: new Date().toISOString(),
        },
        message: {
          role: 'agent',
          messageId: `msg-${crypto.randomUUID()}`,
          parts: [{ kind: 'text', text: replyText }],
        },
      },
    },
    { status: 200, headers: CORS_HEADERS }
  );
}
