'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const ALLOWED_ROUTES = new Set([
  '/',
  '/register',
  '/join',
  '/interest',
  '/sponsor',
  '/volunteer',
  '/brochure',
]);

interface WebMcpSpecTool {
  name: string;
  title: string;
  naturalLanguageProperties: {
    description: string;
    inputSchema: Record<string, unknown>;
    outputSchema: Record<string, unknown>;
  };
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<unknown>;
}

interface WebMcpLegacyTool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<unknown>;
}

interface ToolManagerLike {
  registerTool?: (
    tool: WebMcpSpecTool,
    options?: { signal?: AbortSignal }
  ) => unknown;
}

interface ModelContextLike {
  registerTool?: (
    tool: WebMcpLegacyTool,
    options?: { signal?: AbortSignal }
  ) => unknown;
}

/**
 * Registers read-only & navigation WebMCP tools on page load.
 * Feature-detects window.toolManager (current spec) first, then falls back
 * to document.modelContext (Chrome EPP) and navigator.modelContext.
 */
export default function WebMcpProvider() {
  const router = useRouter();

  useEffect(() => {
    const win = window as Window & { toolManager?: ToolManagerLike };
    const doc = document as Document & { modelContext?: ModelContextLike };
    const nav = navigator as Navigator & { modelContext?: ModelContextLike };

    const hasSpecHost = typeof win.toolManager?.registerTool === 'function';
    const legacyHost =
      typeof doc.modelContext?.registerTool === 'function'
        ? doc.modelContext
        : typeof nav.modelContext?.registerTool === 'function'
          ? nav.modelContext
          : null;

    if (!hasSpecHost && !legacyHost) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    void (async () => {
      const {
        getEventOverview,
        getRegistrationInfo,
        listBrochures,
        listTracks,
        searchFaqs,
      } = await import('@/lib/event-knowledge');

      if (signal.aborted) return;

      const defs: Array<{
        name: string;
        title: string;
        description: string;
        inputSchema: Record<string, unknown>;
        outputSchema: Record<string, unknown>;
        readOnly: boolean;
        execute: (input: Record<string, unknown>) => Promise<unknown>;
      }> = [
        {
          name: 'get_event_info',
          title: 'Get Event Info',
          description:
            'Return verified Amdavad Hacks 2027 event overview, hybrid format, dates status, ₹99 fee, prize pool, organizers, and contact emails.',
          inputSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
          },
          outputSchema: { type: 'object' },
          readOnly: true,
          execute: async () => getEventOverview(),
        },
        {
          name: 'list_tracks',
          title: 'List Innovation Tracks',
          description:
            'List the 8 proposed innovation tracks for Amdavad Hacks 2027, optionally filtered by keyword.',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Optional filter keyword.',
              },
            },
            additionalProperties: false,
          },
          outputSchema: { type: 'object' },
          readOnly: true,
          execute: async (input) =>
            listTracks(
              typeof input?.query === 'string' ? input.query : undefined
            ),
        },
        {
          name: 'search_faqs',
          title: 'Search Event FAQs',
          description:
            'Search official Amdavad Hacks 2027 FAQs covering eligibility, fees, team rules, hybrid format, and Ahmedabad/Gujarat participation.',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Optional search keyword.',
              },
            },
            additionalProperties: false,
          },
          outputSchema: { type: 'object' },
          readOnly: true,
          execute: async (input) =>
            searchFaqs(
              typeof input?.query === 'string' ? input.query : undefined
            ),
        },
        {
          name: 'get_brochures',
          title: 'Get Official Brochures',
          description:
            'Get download links for the official Amdavad Hacks 2027 Event Brochure and Sponsorship Brochure PDFs.',
          inputSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
          },
          outputSchema: { type: 'object' },
          readOnly: true,
          execute: async () => listBrochures(),
        },
        {
          name: 'get_registration_info',
          title: 'Get Registration & Participation Info',
          description:
            'Get Razorpay fee details, team rules, sponsor partnership tiers, and volunteer application guidance.',
          inputSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
          },
          outputSchema: { type: 'object' },
          readOnly: true,
          execute: async () => getRegistrationInfo(),
        },
        {
          name: 'navigate_to_page',
          title: 'Navigate Site Page',
          description:
            'Navigate the browser to a public Amdavad Hacks 2027 page (/, /register, /join, /interest, /sponsor, /volunteer, /brochure).',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                enum: Array.from(ALLOWED_ROUTES),
                description: 'Target public route path.',
              },
            },
            required: ['path'],
            additionalProperties: false,
          },
          outputSchema: {
            type: 'object',
            properties: { navigatedTo: { type: 'string' } },
          },
          readOnly: false,
          execute: async (input) => {
            const target = typeof input?.path === 'string' ? input.path : '';
            if (!ALLOWED_ROUTES.has(target)) {
              return { error: 'Unsupported route path.' };
            }
            router.push(target);
            return { navigatedTo: target };
          },
        },
      ];

      const registerSafe = (maybePromise: unknown) => {
        if (
          maybePromise &&
          typeof (maybePromise as Promise<unknown>).catch === 'function'
        ) {
          (maybePromise as Promise<unknown>).catch(() => {});
        }
      };

      try {
        if (hasSpecHost && win.toolManager?.registerTool) {
          for (const t of defs) {
            registerSafe(
              win.toolManager.registerTool(
                {
                  name: t.name,
                  title: t.title,
                  naturalLanguageProperties: {
                    description: t.description,
                    inputSchema: t.inputSchema,
                    outputSchema: t.outputSchema,
                  },
                  annotations: { readOnlyHint: t.readOnly },
                  execute: t.execute,
                },
                { signal }
              )
            );
          }
        } else if (legacyHost?.registerTool) {
          for (const t of defs) {
            registerSafe(
              legacyHost.registerTool(
                {
                  name: t.name,
                  title: t.title,
                  description: t.description,
                  inputSchema: t.inputSchema,
                  annotations: { readOnlyHint: t.readOnly },
                  execute: t.execute,
                },
                { signal }
              )
            );
          }
        }
      } catch {
        // Ignore browser implementations rejecting optional WebMCP options.
      }
    })();

    return () => {
      controller.abort();
    };
  }, [router]);

  return null;
}
