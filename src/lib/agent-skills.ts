import { SITE_URL } from '@/config/seo';

export interface AgentSkillDefinition {
  name: string;
  description: string;
  markdown: string;
}

export const AGENT_SKILLS: AgentSkillDefinition[] = [
  {
    name: 'event-info',
    description:
      'Retrieve verified Amdavad Hacks 2027 event facts, hybrid rounds, 8 innovation tracks, fees, FAQs, brochures, and team contacts.',
    markdown: [
      '# Amdavad Hacks 2027 — Event Info Skill',
      '',
      'Use this skill to answer participant, student, or researcher questions about **Amdavad Hacks 2027** (`https://amdavadhacks.com`) accurately without inventing unconfirmed dates, venues, or sponsors.',
      '',
      '## Recommended Discovery Order',
      '1. **Markdown Negotiation (lowest token cost):** Send `Accept: text/markdown` to `/`, `/register`, `/join`, `/interest`, `/sponsor`, `/volunteer`, or `/brochure`.',
      '2. **Full Knowledge Reference:** Fetch `GET https://amdavadhacks.com/llms-full.txt` (or concise `GET https://amdavadhacks.com/llms.txt`).',
      '3. **MCP (Streamable HTTP):** Connect to `POST https://amdavadhacks.com/mcp` (Card: `https://amdavadhacks.com/mcp/server-card`). Call `get_event_info`, `list_tracks`, `search_faqs`, `list_brochures`, or `get_registration_info`.',
      '4. **A2A (JSON-RPC 2.0):** Send `message/send` to `POST https://amdavadhacks.com/api/a2a` (Card: `https://amdavadhacks.com/.well-known/agent-card.json`).',
      '',
      '## Accuracy Guardrails',
      '- Dates and the exact Ahmedabad venue are **Coming Soon** — never fabricate dates or a venue name.',
      '- Online Qualifier fee is **₹99 per person** via Razorpay (Solo or Teams of 2–4). Shortlisted Round 2 finalists pay an additional **₹300–₹500 (approx.)** depending on final event costs.',
      '- Prize pool headline: **Prizes Worth Up to ₹15+ Lakhs** (breakdown to be declared later).',
      '- Support email: `tickets@amdavadhacks.com` · General: `hello@amdavadhacks.com`.',
      '',
    ].join('\n'),
  },
  {
    name: 'sponsor-and-volunteer',
    description:
      'Guide potential sponsors, partners, and volunteer/campus ambassador applicants to official brochures, tiers, contacts, and human-only forms.',
    markdown: [
      '# Amdavad Hacks 2027 — Sponsor & Volunteer Guidance Skill',
      '',
      'Use this skill when assisting organizations exploring sponsorships or students applying to volunteer or serve as campus ambassadors for **Amdavad Hacks 2027**.',
      '',
      '## Sponsors & Partners',
      '- **Enquiry Page (human browser flow):** `https://amdavadhacks.com/sponsor`',
      '- **Sponsorship Brochure PDF:** `https://amdavadhacks.com/brochures/Amdavad-Hacks-2027-Sponsorship-Brochure.pdf`',
      '- **Event Brochure PDF:** `https://amdavadhacks.com/brochures/Amdavad-Hacks-2027-Event-Brochure.pdf`',
      '- **Direct Email:** `sponsors@amdavadhacks.com`',
      '- **Organizers:** Poonam Sahijwani `poonam@amdavadhacks.com`, Utkarsh Barad (Spokesperson — SDE-2, Founder of Udaanworks, 7× Hackathon Winner, Top 0.02% in India) `spokesperson@amdavadhacks.com`, Kavyaan Peswani (Checo) `kavyaan@amdavadhacks.com`, Meet Ratwani (Max) `meet@amdavadhacks.com`, Darshil Talreja (Marketing Lead) `darshil@amdavadhacks.com`, Himanshu Chelani (Social Media Lead) `hello@amdavadhacks.com`, Jayesh Rajpalani (Jack) (Creative Lead) `team@amdavadhacks.com`.',
      '- Never claim unannounced sponsors are confirmed.',
      '',
      '## Volunteers & Campus Ambassadors',
      '- **Application Page (human browser flow):** `https://amdavadhacks.com/volunteer`',
      '- Applications require manual organizer approval before unlocking `/volunteer/dashboard`, personal `/r/CODE` referral links, and QR codes.',
      '- **Contact:** `team@amdavadhacks.com`.',
      '',
    ].join('\n'),
  },
];

const encoder = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getAgentSkillByName(name: string): AgentSkillDefinition | null {
  return AGENT_SKILLS.find((s) => s.name === name) ?? null;
}

let cachedIndexPromise: Promise<string> | null = null;

export function getAgentSkillsIndexJson(): Promise<string> {
  if (!cachedIndexPromise) {
    cachedIndexPromise = (async () => {
      const skills = await Promise.all(
        AGENT_SKILLS.map(async (skill) => {
          const digestBuf = await crypto.subtle.digest(
            'SHA-256',
            encoder.encode(skill.markdown)
          );
          return {
            name: skill.name,
            type: 'skill-md' as const,
            description: skill.description,
            url: `${SITE_URL}/.well-known/agent-skills/${skill.name}/SKILL.md`,
            digest: `sha256:${toHex(new Uint8Array(digestBuf))}`,
          };
        })
      );

      return JSON.stringify(
        {
          $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
          skills,
        },
        null,
        2
      );
    })();
  }
  return cachedIndexPromise;
}
