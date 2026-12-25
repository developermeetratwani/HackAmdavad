import { aboutConfig } from '@/config/about';
import { brochures } from '@/config/brochure';
import { EVENT_CONFIG } from '@/config/event';
import { questions } from '@/config/faq';
import { formatConfig } from '@/config/format';
import { eligibilityAndRules, judgingCriteria } from '@/config/guidelines';
import { SOCIALS } from '@/config/marginals';
import { prizeHeader } from '@/config/prizes';
import { canonicalUrl, SITE_URL } from '@/config/seo';
import { SPONSOR_TIERS } from '@/config/sponsors';
import { organizersData } from '@/config/team';
import { timelineData } from '@/config/timeline';
import { tracksConfig } from '@/config/tracks';
import { VOLUNTEER_WINGS } from '@/config/volunteers';

function wantsMarkdown(acceptHeader: string | null): boolean {
  if (!acceptHeader) return false;
  const parts = acceptHeader.toLowerCase().split(',');
  for (const raw of parts) {
    const [mediaType, ...params] = raw
      .trim()
      .split(';')
      .map((s) => s.trim());
    if (mediaType !== 'text/markdown') continue;
    const qParam = params.find((p) => p.startsWith('q='));
    if (qParam) {
      const qVal = Number.parseFloat(qParam.slice(2));
      if (Number.isFinite(qVal) && qVal <= 0) return false;
    }
    return true;
  }
  return false;
}

export function prefersMarkdown(acceptHeader: string | null): boolean {
  return wantsMarkdown(acceptHeader);
}

function teamSection(): string {
  return organizersData
    .map(
      (m) =>
        `- **${m.name}** — ${m.role}${m.phone ? ` | ${m.phone}` : ''}${m.email ? ` | ${m.email}` : ''}`
    )
    .join('\n');
}

function renderHomeMarkdown(): string {
  const tracksList = tracksConfig.tracks
    .map((t, i) => `${i + 1}. **${t.title}** (${t.subtitle}): ${t.description}`)
    .join('\n');

  const roundsList = formatConfig.rounds
    .map(
      (r) =>
        `### Round ${r.roundNumber}: ${r.title} (${r.mode})\n- **Status / Location:** ${r.dateStatus} • ${r.location}\n- ${r.description}\n${r.highlights.map((h) => `- ${h}`).join('\n')}`
    )
    .join('\n\n');

  const timelineList = timelineData.events
    .map(
      (e) =>
        `${e.eventNumber}. **${e.title}** (${e.duration}): ${e.description}`
    )
    .join('\n');

  const judgingList = judgingCriteria
    .map((j) => `- **${j.title} — ${j.weight}:** ${j.description}`)
    .join('\n');

  const rulesList = eligibilityAndRules
    .map(
      (card) =>
        `### ${card.title}\n${card.points.map((p) => `- ${p}`).join('\n')}`
    )
    .join('\n\n');

  const faqsList = questions
    .map((q) => `### ${q.question}\n${q.answer}`)
    .join('\n\n');

  return `# ${EVENT_CONFIG.name}

> ${EVENT_CONFIG.tagline} ${EVENT_CONFIG.secondaryTagline}

${aboutConfig.description}

## Quick Facts
- **Event Name:** ${EVENT_CONFIG.name}
- **Format:** ${EVENT_CONFIG.format} (2 stages: Online Qualifier + Onsite Grand Finale)
- **Location:** ${EVENT_CONFIG.location} (23.0225° N, 72.5714° E; exact venue: Coming Soon)
- **Dates:** ${EVENT_CONFIG.datesStatus}
- **Online Qualifier Fee:** ₹99 per person via Razorpay (UPI, Cards, Wallet, NetBanking)
- **Offline Grand Finale Fee Note:** Shortlisted finalists pay an additional ₹300–₹500 (approx.) depending on final event costs
- **Team Size:** Solo (1 person) or Teams of 2–4 builders (cross-college allowed)
- **Prize Pool:** ${prizeHeader.headline}
- **Official Website:** ${SITE_URL}
- **Full LLM Reference:** ${SITE_URL}/llms-full.txt

## Two-Stage Hybrid Format
${roundsList}

## Proposed Innovation Tracks (${tracksConfig.tracks.length})
${tracksList}

## Event Roadmap
${timelineList}

## Judging Criteria (100%)
${judgingList}

## Eligibility, Rules & Perks
${rulesList}

## Organizing Team & Official Contacts
${teamSection()}

- **General:** hello@amdavadhacks.com
- **Tickets & Support:** tickets@amdavadhacks.com
- **Sponsorships:** sponsors@amdavadhacks.com
- **Core Team:** team@amdavadhacks.com

## Frequently Asked Questions
${faqsList}

## Key Links
- [Register Your Team (₹99)](${canonicalUrl('/register')})
- [Join a Team](${canonicalUrl('/join')})
- [Early-Bird Interest](${canonicalUrl('/interest')})
- [Become a Sponsor](${canonicalUrl('/sponsor')})
- [Volunteer & Campus Ambassadors](${canonicalUrl('/volunteer')})
- [Event & Sponsorship Brochures](${canonicalUrl('/brochure')})

## Official Socials
${SOCIALS.filter((s) => s.href)
  .map((s) => `- [${s.name}](${s.href})`)
  .join('\n')}
`;
}

export function renderMarkdownForPath(pathname: string): string | null {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  switch (clean) {
    case '/':
      return renderHomeMarkdown();

    case '/register':
      return `# Register for ${EVENT_CONFIG.name}

> Online Qualifier registration is open at ${canonicalUrl('/register')}.

- **Fee:** ₹99 per person via Razorpay (UPI, Cards, Wallet, NetBanking)
- **Offline Grand Finale Note:** Shortlisted finalists pay an additional ₹300–₹500 (approx.) depending on final event costs
- **Team Size:** Solo (1 person) or Teams of 2–4 builders (cross-college welcome)
- **Instant Confirmation:** Signed QR E-Ticket emailed from \`tickets@amdavadhacks.com\` + 1-tap WhatsApp teammate invite link
- **Tracks:** ${tracksConfig.tracks.map((t) => t.title).join(', ')}

Already have a team invite code? Visit [Join a Team](${canonicalUrl('/join')}).
Need help? Email \`tickets@amdavadhacks.com\`.
`;

    case '/join':
      return `# Join a Team — ${EVENT_CONFIG.name}

Have an invite link or team code from a team leader? Open ${canonicalUrl('/join')} to claim your seat or pay your ₹99 Online Qualifier ticket individually via Razorpay.

- **Max Team Size:** 4 builders per team
- **Location:** ${EVENT_CONFIG.location}
- **Support:** tickets@amdavadhacks.com
`;

    case '/interest':
      return `# Early-Bird Interest — ${EVENT_CONFIG.name}

Sign up at ${canonicalUrl('/interest')} to receive date announcements, venue updates, and Round 1 details for ${EVENT_CONFIG.name} (${EVENT_CONFIG.location}).

Open to college students, high-school innovators, and early-career builders across India.
`;

    case '/sponsor':
      return `# Sponsor & Partner With ${EVENT_CONFIG.name}

> Partner with Ahmedabad’s student-led hybrid hackathon — ${EVENT_CONFIG.tagline}

Enquire online at ${canonicalUrl('/sponsor')} or download the [Sponsorship Brochure PDF](${canonicalUrl('/brochures/Amdavad-Hacks-2027-Sponsorship-Brochure.pdf')}).

## Open Partnership Tiers (${SPONSOR_TIERS.length})
${SPONSOR_TIERS.map((tier) => `- **${tier.title}** (${tier.status}): ${tier.description}`).join('\n')}

## Direct Contact
${teamSection()}

- **Sponsorships Desk:** sponsors@amdavadhacks.com
`;

    case '/volunteer':
      return `# Volunteer & Campus Ambassador Program — ${EVENT_CONFIG.name}

Apply at ${canonicalUrl('/volunteer')}. Applications are reviewed and approved by organizers before unlocking dashboard access (\`${canonicalUrl('/volunteer/dashboard')}\`), a personal \`/r/CODE\` referral link, and downloadable QR code.

## Volunteer Wings
${VOLUNTEER_WINGS.map((w) => `- **${w.title}:** ${w.description}`).join('\n')}

- **Location:** ${EVENT_CONFIG.location}
- **Contact:** team@amdavadhacks.com
`;

    case '/brochure':
      return `# Official Brochures — ${EVENT_CONFIG.name}

Preview and download official PDF decks at ${canonicalUrl('/brochure')}:

${brochures
  .map((b) =>
    b.pdfUrl
      ? `- **[${b.title} (PDF)](${canonicalUrl(b.pdfUrl)}):** ${b.description}`
      : `- **${b.title}:** ${b.description} (Coming Soon)`
  )
  .join('\n')}

- **Official Website:** ${SITE_URL}
- **Sponsorships:** sponsors@amdavadhacks.com
`;

    default:
      return null;
  }
}
