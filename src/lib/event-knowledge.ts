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
import { tracksConfig } from '@/config/tracks';
import { VOLUNTEER_WINGS } from '@/config/volunteers';

export function getEventOverview() {
  return {
    name: EVENT_CONFIG.name,
    shortName: EVENT_CONFIG.shortName,
    tagline: `${EVENT_CONFIG.tagline} ${EVENT_CONFIG.secondaryTagline}`,
    description: aboutConfig.description,
    format: EVENT_CONFIG.format,
    location: EVENT_CONFIG.location,
    coordinates: { latitude: 23.0225, longitude: 72.5714 },
    datesStatus: EVENT_CONFIG.datesStatus,
    venueStatus: EVENT_CONFIG.venueStatus,
    prizePool: prizeHeader.headline,
    onlineQualifierFee:
      '₹99 per person via Razorpay (UPI, Cards, Wallet, NetBanking)',
    offlineGrandFinaleFeeNote:
      'Shortlisted finalists pay an additional ₹300–₹500 (approx.) depending on final event costs.',
    teamSize:
      'Solo (1 person) or Teams of 2–4 builders (cross-college allowed)',
    rounds: formatConfig.rounds.map((r) => ({
      roundNumber: r.roundNumber,
      title: r.title,
      mode: r.mode,
      dateStatus: r.dateStatus,
      location: r.location,
      description: r.description,
      highlights: r.highlights,
    })),
    judgingCriteria: judgingCriteria.map((j) => ({
      title: j.title,
      weight: j.weight,
      description: j.description,
    })),
    organizers: organizersData.map((o) => ({
      name: o.name,
      role: o.role,
      email: o.email ?? null,
      phone: o.phone ?? null,
    })),
    contacts: {
      general: 'hello@amdavadhacks.com',
      tickets: 'tickets@amdavadhacks.com',
      sponsors: 'sponsors@amdavadhacks.com',
      team: 'team@amdavadhacks.com',
    },
    links: {
      home: SITE_URL,
      register: canonicalUrl('/register'),
      join: canonicalUrl('/join'),
      interest: canonicalUrl('/interest'),
      sponsor: canonicalUrl('/sponsor'),
      volunteer: canonicalUrl('/volunteer'),
      brochure: canonicalUrl('/brochure'),
      llmsFull: canonicalUrl('/llms-full.txt'),
    },
    socials: Object.fromEntries(
      SOCIALS.filter((s) => s.href).map((s) => [s.name, s.href as string])
    ),
  };
}

export function listTracks(query?: string) {
  const q = query?.trim().toLowerCase() || '';
  const tracks = tracksConfig.tracks
    .filter((t) =>
      !q
        ? true
        : `${t.title} ${t.subtitle} ${t.description}`.toLowerCase().includes(q)
    )
    .map((t) => ({
      id: t.id,
      title: t.title,
      subtitle: t.subtitle,
      description: t.description,
    }));
  return { count: tracks.length, query: q || null, tracks };
}

export function searchFaqs(query?: string) {
  const q = query?.trim().toLowerCase() || '';
  const matches = questions.filter((item) =>
    !q ? true : `${item.question} ${item.answer}`.toLowerCase().includes(q)
  );
  return {
    count: matches.length,
    query: q || null,
    faqs: matches.map((item) => ({
      question: item.question,
      answer: item.answer,
    })),
  };
}

export function listBrochures() {
  return {
    brochurePage: canonicalUrl('/brochure'),
    brochures: brochures.map((b) => ({
      id: b.id,
      title: b.title,
      description: b.description,
      comingSoon: b.comingSoon,
      pdfUrl: b.pdfUrl ? canonicalUrl(b.pdfUrl) : null,
    })),
  };
}

export function getRegistrationInfo() {
  return {
    registerUrl: canonicalUrl('/register'),
    joinTeamUrl: canonicalUrl('/join'),
    earlyBirdInterestUrl: canonicalUrl('/interest'),
    sponsorUrl: canonicalUrl('/sponsor'),
    volunteerUrl: canonicalUrl('/volunteer'),
    fee: {
      onlineQualifier:
        '₹99 per person via Razorpay (UPI, Cards, Wallet, NetBanking)',
      offlineGrandFinaleNote:
        'Shortlisted finalists pay an additional ₹300–₹500 (approx.) depending on final event costs.',
    },
    teamSize:
      'Solo (1 person) or Teams of 2–4 builders (cross-college welcome)',
    ticketDelivery:
      'Signed QR E-Ticket emailed from tickets@amdavadhacks.com plus 1-tap WhatsApp invite link.',
    eligibilityAndRules: eligibilityAndRules.map((c) => ({
      title: c.title,
      points: c.points,
    })),
    sponsorTiers: SPONSOR_TIERS.map((s) => ({
      id: s.id,
      title: s.title,
      status: s.status,
      description: s.description,
    })),
    volunteerWings: VOLUNTEER_WINGS.map((w) => ({
      title: w.title,
      description: w.description,
    })),
    humanOnlyNotice:
      'Payments, registrations, sponsor forms, volunteer applications, and admin actions require human browser sessions.',
  };
}

export function answerQuestion(prompt: string): string {
  const q = prompt.trim().toLowerCase();

  if (
    /\b(track|tracks|theme|themes|domain|domains|category|categories|ai|fintech|edtech|healthtech|cyber|sustain|smart cit)\b/.test(
      q
    )
  ) {
    const res = listTracks();
    const lines = res.tracks.map(
      (t) => `- ${t.title} (${t.subtitle}): ${t.description}`
    );
    return `${EVENT_CONFIG.name} features ${res.count} proposed innovation tracks:\n${lines.join('\n')}`;
  }

  if (/\b(brochure|deck|pdf|pitch)\b/.test(q)) {
    const res = listBrochures();
    const lines = res.brochures.map(
      (b) => `- ${b.title}: ${b.pdfUrl ?? 'Coming Soon'} — ${b.description}`
    );
    return `Official brochures are previewable at ${res.brochurePage}:\n${lines.join('\n')}`;
  }

  if (/\b(sponsor|partner|tier|sponsorship)\b/.test(q)) {
    const tiers = SPONSOR_TIERS.map((s) => s.title).join(', ');
    return `Sponsor enquiries are open at ${canonicalUrl('/sponsor')} or via sponsors@amdavadhacks.com. Open tiers: ${tiers}. Sponsorship Brochure PDF: ${canonicalUrl('/brochures/Amdavad-Hacks-2027-Sponsorship-Brochure.pdf')}.`;
  }

  if (/\b(volunteer|ambassador|campus|wing)\b/.test(q)) {
    const wings = VOLUNTEER_WINGS.map((w) => w.title).join(', ');
    return `Apply to volunteer or become a campus ambassador at ${canonicalUrl('/volunteer')}. Applications are reviewed by organizers before unlocking /volunteer/dashboard, referral links (/r/CODE), and QR codes. Wings: ${wings}. Contact: team@amdavadhacks.com.`;
  }

  if (
    /\b(fee|price|cost|register|ticket|join|team|razorpay|upi|solo)\b/.test(q)
  ) {
    return `Registration is open at ${canonicalUrl('/register')}. Online Qualifier fee is ₹99 per person via Razorpay (Solo or Teams of 2–4; cross-college welcome). Shortlisted Round 2 finalists pay an additional ₹300–₹500 (approx.) depending on final event costs. Teammates can join at ${canonicalUrl('/join')}. Support: tickets@amdavadhacks.com.`;
  }

  if (
    /\b(contact|email|organizer|team|founder|meet|kavyaan|poonam|jayesh|phone)\b/.test(
      q
    )
  ) {
    const people = organizersData
      .map(
        (o) =>
          `- ${o.name} (${o.role})${o.email ? ` — ${o.email}` : ''}${o.phone ? ` | ${o.phone}` : ''}`
      )
      .join('\n');
    return `Organizing team for ${EVENT_CONFIG.name}:\n${people}\nDesks: hello@amdavadhacks.com · tickets@amdavadhacks.com · sponsors@amdavadhacks.com · team@amdavadhacks.com`;
  }

  if (/\b(date|when|venue|where|location|city|gujarat|ahmedabad)\b/.test(q)) {
    return `${EVENT_CONFIG.name} is a ${EVENT_CONFIG.format} based in ${EVENT_CONFIG.location} (23.0225° N, 72.5714° E). Round 1 is online (open across India); Round 2 is onsite in Ahmedabad. Confirmed dates and exact venue are ${EVENT_CONFIG.datesStatus} — sign up for updates at ${canonicalUrl('/interest')}.`;
  }

  if (q) {
    const faqHits = searchFaqs(q.split(/\s+/).find((w) => w.length >= 4) || q);
    if (faqHits.count > 0) {
      return faqHits.faqs
        .slice(0, 3)
        .map((f) => `Q: ${f.question}\nA: ${f.answer}`)
        .join('\n\n');
    }
  }

  return `${EVENT_CONFIG.name} — ${EVENT_CONFIG.tagline} ${aboutConfig.description} Online Qualifier tickets are ₹99/person via Razorpay (Solo or Teams of 2–4) at ${canonicalUrl('/register')}, with prizes worth up to ₹15+ Lakhs across ${tracksConfig.tracks.length} tracks. Confirmed dates & exact Ahmedabad venue: ${EVENT_CONFIG.datesStatus}. Full reference: ${canonicalUrl('/llms-full.txt')}.`;
}
