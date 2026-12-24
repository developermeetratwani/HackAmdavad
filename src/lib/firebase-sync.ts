import { utf8ToBase64 } from '@/lib/crypto-utils';
import { ParticipantDoc, PaymentDoc, TeamDoc } from '@/types/registration';

interface FirebaseAdminConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

interface CachedAccessToken {
  cacheKey: string;
  token: string;
  expiresAtMs: number;
}

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

const encoder = new TextEncoder();
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';

let cachedToken: CachedAccessToken | null = null;

function getFirebaseAdminConfig(): FirebaseAdminConfig | null {
  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    '';
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim() || '';
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY?.trim() || '';
  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  return { projectId, clientEmail, privateKey };
}

export function isFirebaseSyncConfigured(): boolean {
  return getFirebaseAdminConfig() !== null;
}

export function isFirebaseWebEnvConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim()
  );
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlUtf8(input: string): string {
  return utf8ToBase64(input)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function pemToDerBytes(pem: string): ArrayBuffer {
  const clean = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getGoogleAccessToken(
  cfg: FirebaseAdminConfig
): Promise<string | null> {
  const cacheKey = `${cfg.projectId}:${cfg.clientEmail}`;
  if (
    cachedToken &&
    cachedToken.cacheKey === cacheKey &&
    cachedToken.expiresAtMs > Date.now() + 60_000
  ) {
    return cachedToken.token;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = base64UrlUtf8(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimB64 = base64UrlUtf8(
    JSON.stringify({
      iss: cfg.clientEmail,
      scope: FIRESTORE_SCOPE,
      aud: TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const unsigned = `${headerB64}.${claimB64}`;

  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToDerBytes(cfg.privateKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    encoder.encode(unsigned)
  );
  const assertion = `${unsigned}.${bytesToBase64Url(new Uint8Array(sig))}`;

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('Firebase OAuth token exchange failed:', res.status, errText);
    return null;
  }

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) return null;

  cachedToken = {
    cacheKey,
    token: data.access_token,
    expiresAtMs: Date.now() + (data.expires_in || 3600) * 1000,
  };
  return data.access_token;
}

function toFirestoreValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }
  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return { nullValue: null };
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (typeof value === 'string') {
    return { stringValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(toFirestoreValue) } };
  }
  if (typeof value === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

function toFirestoreFields(
  data: Record<string, unknown>
): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    fields[k] = toFirestoreValue(v);
  }
  return fields;
}

export async function syncDocumentToFirestore(
  collection: string,
  docId: string,
  data: Record<string, unknown>
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const cfg = getFirebaseAdminConfig();
  if (!cfg) {
    return { ok: false, skipped: true };
  }

  try {
    const token = await getGoogleAccessToken(cfg);
    if (!token) {
      return { ok: false, error: 'Failed to obtain Firebase access token.' };
    }

    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: toFirestoreFields({
          ...data,
          syncedFrom: 'mongodb',
          syncedAt: new Date(),
        }),
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(
        `Firestore sync failed (${collection}/${docId}):`,
        res.status,
        errText
      );
      return { ok: false, error: `Firestore HTTP ${res.status}` };
    }

    return { ok: true };
  } catch (err) {
    console.error(`Firestore sync error (${collection}/${docId}):`, err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Firestore sync failed.',
    };
  }
}

export async function syncTeamToFirebase(team: TeamDoc): Promise<void> {
  if (!isFirebaseSyncConfigured()) return;
  await syncDocumentToFirestore('teams', team.teamCode, {
    teamCode: team.teamCode,
    teamName: team.teamName,
    participationType: team.participationType,
    paymentModel: team.paymentModel,
    maxTeamSize: team.maxTeamSize,
    paidSeats: team.paidSeats,
    claimedSeats: team.claimedSeats,
    allowSelfPayJoin: team.allowSelfPayJoin,
    trackId: team.trackId,
    trackTitle: team.trackTitle,
    projectTitle: team.projectTitle,
    leaderName: team.leader.name,
    leaderEmail: team.leader.email,
    leaderPhone: team.leader.phone,
    leaderOrganization: team.leader.organization,
    status: team.status,
    referralCode: team.referralCode || null,
    totalDiscountInr: team.totalDiscountInr || 0,
    totalPaidAmountInr: team.totalPaidAmountInr,
    totalPaidAmountPaise: team.totalPaidAmountPaise,
    refundStatus: team.refundStatus || 'none',
    refundIds: team.refundIds || [],
    refundedAmountInr: team.refundedAmountInr || 0,
    merchantOrderId: team.merchantOrderId || null,
    razorpayOrderId: team.razorpayOrderId || null,
    razorpayPaymentId: team.razorpayPaymentId || null,
    merchantOrderIds: team.merchantOrderIds || [],
    razorpayOrderIds: team.razorpayOrderIds || [],
    razorpayPaymentIds: team.razorpayPaymentIds || [],
    event: team.event,
    createdAt: team.createdAt,
    updatedAt: team.updatedAt,
  });
}

export async function syncParticipantToFirebase(
  participant: ParticipantDoc
): Promise<void> {
  if (!isFirebaseSyncConfigured()) return;
  await syncDocumentToFirestore('participants', participant.ticketId, {
    ticketId: participant.ticketId,
    teamCode: participant.teamCode,
    teamName: participant.teamName,
    role: participant.role,
    seatNumber: participant.seatNumber,
    fullName: participant.fullName,
    email: participant.email,
    phone: participant.phone,
    organization: participant.organization,
    profileType: participant.profileType,
    city: participant.city,
    state: participant.state,
    tshirtSize: participant.tshirtSize,
    dietaryPreference: participant.dietaryPreference,
    paymentStatus: participant.paymentStatus,
    paymentOrderId: participant.paymentOrderId,
    merchantOrderId: participant.merchantOrderId || null,
    razorpayOrderId: participant.razorpayOrderId || null,
    razorpayPaymentId: participant.razorpayPaymentId || null,
    refundId: participant.refundId || null,
    refundAmountInr: participant.refundAmountInr || 0,
    refundedAt: participant.refundedAt || null,
    ticketAmountInr: participant.ticketAmountInr,
    referralCode: participant.referralCode || null,
    checkedIn: participant.checkedIn,
    event: participant.event,
    createdAt: participant.createdAt,
    updatedAt: participant.updatedAt,
  });
}

export async function syncPaymentToFirebase(
  payment: PaymentDoc
): Promise<void> {
  if (!isFirebaseSyncConfigured()) return;
  await syncDocumentToFirestore('payments', payment.merchantOrderId, {
    merchantOrderId: payment.merchantOrderId,
    razorpayOrderId: payment.razorpayOrderId || null,
    razorpayPaymentId: payment.razorpayPaymentId || null,
    purpose: payment.purpose,
    teamCode: payment.teamCode,
    payerName: payment.payerName,
    payerEmail: payment.payerEmail,
    seatsPurchased: payment.seatsPurchased,
    amountInr: payment.amountInr,
    amountPaise: payment.amountPaise,
    referralCode: payment.referralCode || null,
    providerMode: payment.providerMode,
    providerEnv: payment.providerEnv,
    status: payment.status,
    refundId: payment.refundId || null,
    refundStatus: payment.refundStatus || null,
    refundAmountPaise: payment.refundAmountPaise || 0,
    refundAmountInr: payment.refundAmountInr || 0,
    refundedAt: payment.refundedAt || null,
    finalizedTicketId: payment.finalizedTicketId || null,
    ticketId: payment.ticketId || payment.finalizedTicketId || null,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
    completedAt: payment.completedAt || null,
  });
}
