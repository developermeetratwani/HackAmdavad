import { NextRequest } from 'next/server';
import { tracksConfig } from '@/config/tracks';
import {
  DIETARY_OPTIONS,
  MAX_TEAM_SIZE,
  ParticipantFormInput,
  TeamRegistrationInput,
  TSHIRT_SIZES,
} from '@/types/registration';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STRICT_PHONE_REGEX = /^(?:\+?91[\s-]?)?0?(\d{10})$/;

export function extractStrict10DigitPhone(phone: string): string | null {
  const cleaned = phone.trim().replace(/[\s-]/g, '');
  if (!cleaned) return null;
  const match = STRICT_PHONE_REGEX.exec(cleaned);
  return match ? match[1] : null;
}

const ALLOWED_BASE_HOSTS = new Set([
  'amdavadhacks.com',
  'www.amdavadhacks.com',
  'amdavad-hacks.developermeetratwani.workers.dev',
]);

export function getBaseUrl(req?: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, '');
  }
  if (req) {
    const rawHost = (req.headers.get('host') || '').trim().toLowerCase();
    if (ALLOWED_BASE_HOSTS.has(rawHost)) {
      return `https://${rawHost}`;
    }
    if (
      process.env.NODE_ENV !== 'production' &&
      /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(rawHost)
    ) {
      return `http://${rawHost}`;
    }
  }
  return process.env.NODE_ENV === 'production'
    ? 'https://amdavadhacks.com'
    : 'http://localhost:3000';
}

/**
 * Verifies same-origin browser request headers to mitigate login CSRF.
 * Non-browser clients without Origin/Sec-Fetch-Site are allowed when calling
 * JSON APIs; browsers always send Origin/Sec-Fetch-Site on cross-site POSTs.
 */
export function isCrossSiteBrowserRequest(req: NextRequest): boolean {
  const secFetchSite = req.headers.get('sec-fetch-site')?.toLowerCase();
  if (secFetchSite === 'cross-site') {
    return true;
  }
  const origin = req.headers.get('origin')?.trim();
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    if (ALLOWED_BASE_HOSTS.has(originHost)) return false;
    if (
      process.env.NODE_ENV !== 'production' &&
      /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(originHost)
    ) {
      return false;
    }
    const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    if (configured && new URL(configured).host.toLowerCase() === originHost) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

export function normalizeOptionalUrl(value?: string): string {
  const trimmed = value?.trim() || '';
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return '';
  }
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export async function safeReadJson<T>(req: NextRequest): Promise<T | null> {
  try {
    const data = await req.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return null;
    }
    return data as T;
  } catch {
    return null;
  }
}

export function validateParticipantInput(
  raw: Partial<ParticipantFormInput> | undefined,
  label = 'Participant'
): { ok: true; data: ParticipantFormInput } | { ok: false; error: string } {
  if (!raw) {
    return { ok: false, error: `${label} details are required.` };
  }

  const fullName = raw.fullName?.trim().slice(0, 120) || '';
  const email = raw.email?.trim().toLowerCase().slice(0, 180) || '';
  const phone = raw.phone?.trim().slice(0, 24) || '';
  const whatsappNumber = raw.whatsappNumber?.trim().slice(0, 24) || phone;
  const gender = raw.gender || 'prefer-not-to-say';
  const profileType = raw.profileType || 'college';
  const organization = raw.organization?.trim().slice(0, 180) || '';
  const degreeOrRole = raw.degreeOrRole?.trim().slice(0, 120) || '';
  const graduationYear = raw.graduationYear?.trim().slice(0, 16) || '';
  const city = raw.city?.trim().slice(0, 80) || '';
  const state = raw.state?.trim().slice(0, 80) || '';
  const githubUrl = normalizeOptionalUrl(raw.githubUrl);
  const linkedinUrl = normalizeOptionalUrl(raw.linkedinUrl);
  const portfolioUrl = normalizeOptionalUrl(raw.portfolioUrl);
  const skills = Array.isArray(raw.skills)
    ? raw.skills
        .map((s) => String(s).trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const experienceLevel = raw.experienceLevel || 'first-time';
  const tshirtSize = raw.tshirtSize || 'L';
  const dietaryPreference = raw.dietaryPreference || 'veg';
  const emergencyContactName =
    raw.emergencyContactName?.trim().slice(0, 120) || '';
  const emergencyContactPhone =
    raw.emergencyContactPhone?.trim().slice(0, 24) || '';
  const agreedCodeOfConduct = Boolean(raw.agreedCodeOfConduct);
  const agreedTerms = Boolean(raw.agreedTerms);

  if (fullName.length < 2) {
    return {
      ok: false,
      error: `${label} full name must be at least 2 characters.`,
    };
  }
  if (!EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      error: `Please enter a valid ${label.toLowerCase()} email address.`,
    };
  }
  const phoneDigits = extractStrict10DigitPhone(phone);
  if (!phoneDigits) {
    return {
      ok: false,
      error: `Please enter an exact 10-digit numeric mobile number for ${label.toLowerCase()} (digits only, no letters).`,
    };
  }
  const whatsappDigits = extractStrict10DigitPhone(whatsappNumber);
  if (!whatsappDigits) {
    return {
      ok: false,
      error: `Please enter an exact 10-digit numeric WhatsApp number for ${label.toLowerCase()} (digits only, no letters).`,
    };
  }
  if (!['college', 'school', 'professional'].includes(profileType)) {
    return {
      ok: false,
      error: 'Please select a valid academic or professional category.',
    };
  }
  if (organization.length < 2) {
    return {
      ok: false,
      error: 'Please enter your college, school, or organization name.',
    };
  }
  if (!degreeOrRole) {
    return {
      ok: false,
      error: 'Please enter your degree/branch, grade, or role.',
    };
  }
  if (
    profileType !== 'professional' &&
    graduationYear &&
    !/^\d{4}$/.test(graduationYear)
  ) {
    return {
      ok: false,
      error: 'Please enter a valid 4-digit graduation year (digits only).',
    };
  }
  if (!city || !state) {
    return { ok: false, error: 'Please enter your city and state.' };
  }
  if (!TSHIRT_SIZES.includes(tshirtSize)) {
    return { ok: false, error: 'Please select a valid T-shirt size.' };
  }
  if (!DIETARY_OPTIONS.some((d) => d.id === dietaryPreference)) {
    return { ok: false, error: 'Please select a dietary preference.' };
  }
  const emergencyPhoneDigits = extractStrict10DigitPhone(emergencyContactPhone);
  if (!emergencyContactName || !emergencyPhoneDigits) {
    return {
      ok: false,
      error:
        'Please provide an emergency contact name and exact 10-digit numeric phone number.',
    };
  }
  if (!agreedCodeOfConduct || !agreedTerms) {
    return {
      ok: false,
      error:
        'You must accept the Hackathon Code of Conduct and Terms to register.',
    };
  }

  return {
    ok: true,
    data: {
      fullName,
      email,
      phone: phoneDigits,
      whatsappNumber: whatsappDigits,
      gender,
      profileType,
      organization,
      degreeOrRole,
      graduationYear,
      city,
      state,
      githubUrl,
      linkedinUrl,
      portfolioUrl,
      skills,
      experienceLevel,
      tshirtSize,
      dietaryPreference,
      emergencyContactName,
      emergencyContactPhone: emergencyPhoneDigits,
      agreedCodeOfConduct,
      agreedTerms,
    },
  };
}

export function validateTeamRegistrationInput(
  raw: Partial<TeamRegistrationInput> | undefined,
  configuredMaxSize = MAX_TEAM_SIZE
): { ok: true; data: TeamRegistrationInput } | { ok: false; error: string } {
  if (!raw) {
    return { ok: false, error: 'Registration payload is required.' };
  }

  const participationType = raw.participationType === 'solo' ? 'solo' : 'team';
  const paymentModel =
    raw.paymentModel === 'split_per_member'
      ? 'split_per_member'
      : 'leader_pays_all';
  const maxAllowed = Math.min(MAX_TEAM_SIZE, Math.max(1, configuredMaxSize));

  let maxTeamSize = Number(
    raw.maxTeamSize || (participationType === 'solo' ? 1 : 4)
  );
  if (participationType === 'solo') {
    maxTeamSize = 1;
  } else {
    maxTeamSize = Math.min(maxAllowed, Math.max(2, Math.round(maxTeamSize)));
  }

  let seatsToPayNow = Number(raw.seatsToPayNow || 1);
  if (participationType === 'solo') {
    seatsToPayNow = 1;
  } else if (paymentModel === 'leader_pays_all') {
    seatsToPayNow = maxTeamSize;
  } else {
    seatsToPayNow = Math.min(
      maxTeamSize,
      Math.max(1, Math.round(seatsToPayNow))
    );
  }

  const teamName = raw.teamName?.trim() || '';
  if (teamName.length < 2 || teamName.length > 60) {
    return {
      ok: false,
      error:
        participationType === 'solo'
          ? 'Please enter a Solo Hacker / Team display name (2–60 characters).'
          : 'Team name must be between 2 and 60 characters.',
    };
  }

  const trackId = raw.trackId?.trim() || 'open-innovation';
  const validTrack = tracksConfig.tracks.find((t) => t.id === trackId);
  if (!validTrack) {
    return { ok: false, error: 'Please select a valid innovation track.' };
  }

  const leaderCheck = validateParticipantInput(raw.leader, 'Team Leader');
  if (!leaderCheck.ok) return leaderCheck;

  return {
    ok: true,
    data: {
      participationType,
      paymentModel,
      maxTeamSize,
      seatsToPayNow,
      teamName,
      trackId: validTrack.id,
      projectTitle: raw.projectTitle?.trim().slice(0, 120) || '',
      projectAbstract: raw.projectAbstract?.trim().slice(0, 1200) || '',
      techStack: raw.techStack?.trim().slice(0, 200) || '',
      referralCode:
        raw.referralCode?.trim().toUpperCase().replace(/\s+/g, '') || '',
      leader: leaderCheck.data,
    },
  };
}
