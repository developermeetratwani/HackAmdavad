import { Db } from 'mongodb';
import {
  constantTimeEqual,
  decryptSecret,
  encryptSecret,
  generateSecureToken,
  hashPasskeyPbkdf2,
  sha256Hex,
  verifyPasskeyHash,
} from '@/lib/crypto-utils';
import { inferRazorpayEnv } from '@/lib/razorpay';
import {
  DEFAULT_PRIZE_POOL_LABEL,
  normalizePrizePoolLabel,
} from '@/lib/prize-pool';
import {
  EmailProviderMode,
  MAX_TEAM_SIZE,
  PaymentGatewayMode,
  RazorpayEnv,
  SiteIntegrationsSettingsDoc,
  TICKET_PRICE_INR,
} from '@/types/registration';

export interface EffectiveIntegrationsConfig {
  paymentMode: PaymentGatewayMode;
  razorpayEnv: RazorpayEnv;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  emailProvider: EmailProviderMode;
  emailFrom: string;
  resendApiKey: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  registrationOpen: boolean;
  allowVolunteerSelfSignup: boolean;
  ticketPriceInr: number;
  maxTeamSize: number;
  eventDatesText: string;
  venueText: string;
  prizePoolLabel: string;
  hasAdminConfigured: boolean;
}

export interface MaskedIntegrationsConfig {
  paymentMode: PaymentGatewayMode;
  razorpayEnv: RazorpayEnv;
  razorpayKeyId: string;
  hasRazorpayKeySecret: boolean;
  razorpayKeySecretMasked: string;
  emailProvider: EmailProviderMode;
  resolvedEmailProvider: 'resend' | 'smtp' | 'preview';
  emailFrom: string;
  hasResendApiKey: boolean;
  resendApiKeyMasked: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  hasSmtpPass: boolean;
  smtpPassMasked: string;
  registrationOpen: boolean;
  allowVolunteerSelfSignup: boolean;
  ticketPriceInr: number;
  maxTeamSize: number;
  eventDatesText: string;
  venueText: string;
  prizePoolLabel: string;
  sourceSummary: {
    razorpayFromEnv: boolean;
    emailFromEnv: boolean;
    adminKeyFromEnv: boolean;
    secretsEncryptedWithEnvKey: boolean;
  };
}

function maskSecret(val: string | undefined): string {
  if (!val) return '';
  if (val.length <= 4) return '••••';
  return `••••••••${val.slice(-4)}`;
}

async function getRawSettingsDoc(
  db: Db
): Promise<SiteIntegrationsSettingsDoc | null> {
  return db
    .collection<SiteIntegrationsSettingsDoc>('site_settings')
    .findOne({ _id: 'integrations_config' });
}

export async function getSigningSecret(db: Db): Promise<string> {
  const fromEnv = process.env.TICKET_SIGNING_SECRET?.trim();
  if (fromEnv) return fromEnv;

  const existing = await getRawSettingsDoc(db);
  if (!existing?.signingSecret) {
    const generated = generateSecureToken(32);
    await db
      .collection<SiteIntegrationsSettingsDoc>('site_settings')
      .updateOne(
        { _id: 'integrations_config', signingSecret: { $exists: false } },
        {
          $setOnInsert: {
            _id: 'integrations_config',
            paymentMode: 'razorpay',
            razorpayEnv: inferRazorpayEnv(process.env.RAZORPAY_KEY_ID),
            emailProvider: 'auto',
            registrationOpen: true,
            ticketPriceInr: TICKET_PRICE_INR,
            maxTeamSize: MAX_TEAM_SIZE,
            eventDatesText:
              'Round 1 (Online): 17–18 April 2027 • Round 2 (Onsite): Coming Soon',
            venueText:
              'Ahmedabad, Gujarat, India (Online Qualifier + Onsite Finale)',
            signingSecret: generated,
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      )
      .catch(() => {});

    const reread = await getRawSettingsDoc(db);
    if (reread?.signingSecret) return reread.signingSecret;
    return generated;
  }
  return existing.signingSecret;
}

async function getEncryptionMasterKey(db: Db): Promise<string> {
  const envMaster =
    process.env.SETTINGS_ENCRYPTION_KEY?.trim() ||
    process.env.TICKET_SIGNING_SECRET?.trim() ||
    process.env.ADMIN_ACCESS_KEY?.trim();
  if (envMaster) return envMaster;
  return getSigningSecret(db);
}

export function isAdminUiSetupAllowed(): boolean {
  return (
    process.env.NODE_ENV !== 'production' ||
    process.env.ALLOW_ADMIN_UI_SETUP === 'true'
  );
}

export async function getEffectiveIntegrations(
  db: Db
): Promise<EffectiveIntegrationsConfig> {
  const doc = await getRawSettingsDoc(db);
  const masterKey = await getEncryptionMasterKey(db);

  const envEmail = process.env.EMAIL_PROVIDER?.trim() as
    EmailProviderMode | undefined;
  const emailProvider: EmailProviderMode =
    doc?.emailProvider ||
    (envEmail === 'resend' ||
    envEmail === 'smtp' ||
    envEmail === 'preview' ||
    envEmail === 'auto'
      ? envEmail
      : 'auto');

  const adminEnv = Boolean(process.env.ADMIN_ACCESS_KEY?.trim());
  const hasAdminConfigured = adminEnv || Boolean(doc?.adminPasskeyHash);

  const [dbRazorpaySecret, dbResendKey, dbSmtpPass] = await Promise.all([
    decryptSecret(doc?.razorpayKeySecret, masterKey),
    decryptSecret(doc?.resendApiKey, masterKey),
    decryptSecret(doc?.smtpPass, masterKey),
  ]);

  const razorpayKeyId =
    doc?.razorpayKeyId?.trim() || process.env.RAZORPAY_KEY_ID?.trim() || '';
  const razorpayKeySecret =
    dbRazorpaySecret || process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  const razorpayEnv: RazorpayEnv = razorpayKeyId
    ? inferRazorpayEnv(razorpayKeyId)
    : doc?.razorpayEnv === 'live'
      ? 'live'
      : 'test';

  return {
    paymentMode: 'razorpay',
    razorpayEnv,
    razorpayKeyId,
    razorpayKeySecret,
    emailProvider,
    emailFrom:
      doc?.emailFrom?.trim() ||
      process.env.EMAIL_FROM?.trim() ||
      'Amdavad Hacks 2027 <tickets@amdavadhacks.com>',
    resendApiKey: dbResendKey || process.env.RESEND_API_KEY?.trim() || '',
    smtpHost: doc?.smtpHost?.trim() || process.env.SMTP_HOST?.trim() || '',
    smtpPort: Number(doc?.smtpPort || process.env.SMTP_PORT || 587),
    smtpSecure:
      typeof doc?.smtpSecure === 'boolean'
        ? doc.smtpSecure
        : process.env.SMTP_SECURE === 'true',
    smtpUser: doc?.smtpUser?.trim() || process.env.SMTP_USER?.trim() || '',
    smtpPass: dbSmtpPass || process.env.SMTP_PASS?.trim() || '',
    registrationOpen:
      typeof doc?.registrationOpen === 'boolean' ? doc.registrationOpen : true,
    allowVolunteerSelfSignup:
      typeof doc?.allowVolunteerSelfSignup === 'boolean'
        ? doc.allowVolunteerSelfSignup
        : true,
    ticketPriceInr: doc?.ticketPriceInr || TICKET_PRICE_INR,
    maxTeamSize: Math.min(
      MAX_TEAM_SIZE,
      Math.max(1, doc?.maxTeamSize || MAX_TEAM_SIZE)
    ),
    eventDatesText:
      doc?.eventDatesText ||
      'Round 1 (Online): 17–18 April 2027 • Round 2 (Onsite): Coming Soon',
    venueText:
      doc?.venueText ||
      'Ahmedabad, Gujarat, India (Online Qualifier + Onsite Finale)',
    prizePoolLabel: normalizePrizePoolLabel(doc?.prizePoolLabel),
    hasAdminConfigured,
  };
}

export function resolveEmailTransport(
  cfg: EffectiveIntegrationsConfig
): 'resend' | 'smtp' | 'preview' {
  if (cfg.emailProvider === 'preview') return 'preview';
  if (cfg.emailProvider === 'resend') {
    return cfg.resendApiKey ? 'resend' : 'preview';
  }
  if (cfg.emailProvider === 'smtp') {
    return cfg.smtpHost && cfg.smtpUser && cfg.smtpPass ? 'smtp' : 'preview';
  }
  if (cfg.resendApiKey) return 'resend';
  if (cfg.smtpHost && cfg.smtpUser && cfg.smtpPass) return 'smtp';
  return 'preview';
}

export async function getPublicMaskedIntegrations(
  db: Db
): Promise<MaskedIntegrationsConfig> {
  const cfg = await getEffectiveIntegrations(db);
  return {
    paymentMode: cfg.paymentMode,
    razorpayEnv: cfg.razorpayEnv,
    razorpayKeyId: cfg.razorpayKeyId,
    hasRazorpayKeySecret: Boolean(cfg.razorpayKeySecret),
    razorpayKeySecretMasked: maskSecret(cfg.razorpayKeySecret),
    emailProvider: cfg.emailProvider,
    resolvedEmailProvider: resolveEmailTransport(cfg),
    emailFrom: cfg.emailFrom,
    hasResendApiKey: Boolean(cfg.resendApiKey),
    resendApiKeyMasked: maskSecret(cfg.resendApiKey),
    smtpHost: cfg.smtpHost,
    smtpPort: cfg.smtpPort,
    smtpSecure: cfg.smtpSecure,
    smtpUser: cfg.smtpUser,
    hasSmtpPass: Boolean(cfg.smtpPass),
    smtpPassMasked: maskSecret(cfg.smtpPass),
    registrationOpen: cfg.registrationOpen,
    allowVolunteerSelfSignup: cfg.allowVolunteerSelfSignup,
    ticketPriceInr: cfg.ticketPriceInr,
    maxTeamSize: cfg.maxTeamSize,
    eventDatesText: cfg.eventDatesText,
    venueText: cfg.venueText,
    prizePoolLabel: cfg.prizePoolLabel,
    sourceSummary: {
      razorpayFromEnv: Boolean(process.env.RAZORPAY_KEY_ID?.trim()),
      emailFromEnv: Boolean(
        process.env.RESEND_API_KEY || process.env.SMTP_HOST
      ),
      adminKeyFromEnv: Boolean(process.env.ADMIN_ACCESS_KEY?.trim()),
      secretsEncryptedWithEnvKey: Boolean(
        process.env.SETTINGS_ENCRYPTION_KEY?.trim() ||
        process.env.TICKET_SIGNING_SECRET?.trim() ||
        process.env.ADMIN_ACCESS_KEY?.trim()
      ),
    },
  };
}

export async function verifyAdminPasskey(
  db: Db,
  passkey: string
): Promise<boolean> {
  const candidate = passkey.trim();
  if (!candidate) return false;

  const envKey = process.env.ADMIN_ACCESS_KEY?.trim();
  if (envKey) {
    const [candDigest, envDigest] = await Promise.all([
      sha256Hex(`ah27-admin-env:${candidate}`),
      sha256Hex(`ah27-admin-env:${envKey}`),
    ]);
    // Never fall back to a stale MongoDB hash once ADMIN_ACCESS_KEY is configured
    return constantTimeEqual(candDigest, envDigest);
  }

  const doc = await getRawSettingsDoc(db);
  if (!doc?.adminPasskeyHash) return false;

  const valid = await verifyPasskeyHash(candidate, doc.adminPasskeyHash);
  // Upgrade legacy SHA-256 hash automatically to salted PBKDF2 upon valid login
  if (valid && !doc.adminPasskeyHash.startsWith('pbkdf2$')) {
    const upgradedHash = await hashPasskeyPbkdf2(candidate);
    await db
      .collection<SiteIntegrationsSettingsDoc>('site_settings')
      .updateOne(
        { _id: 'integrations_config' },
        { $set: { adminPasskeyHash: upgradedHash, updatedAt: new Date() } }
      );
  }
  return valid;
}

export async function setupInitialAdminPasskey(
  db: Db,
  passkey: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isAdminUiSetupAllowed()) {
    return {
      ok: false,
      error:
        'First-time UI setup is disabled in production. Configure ADMIN_ACCESS_KEY in environment variables.',
    };
  }

  const clean = passkey.trim();
  if (clean.length < 8) {
    return { ok: false, error: 'Admin passkey must be at least 8 characters.' };
  }

  const envKey = process.env.ADMIN_ACCESS_KEY?.trim();
  if (envKey) {
    return {
      ok: false,
      error: 'ADMIN_ACCESS_KEY is already configured via environment variable.',
    };
  }

  const existing = await getRawSettingsDoc(db);
  if (existing?.adminPasskeyHash) {
    return {
      ok: false,
      error: 'Admin passkey is already set. Please sign in instead.',
    };
  }

  const hash = await hashPasskeyPbkdf2(clean);
  await db.collection<SiteIntegrationsSettingsDoc>('site_settings').updateOne(
    { _id: 'integrations_config', adminPasskeyHash: { $exists: false } },
    {
      $setOnInsert: {
        _id: 'integrations_config',
        paymentMode: 'razorpay',
        razorpayEnv: inferRazorpayEnv(process.env.RAZORPAY_KEY_ID),
        emailProvider: 'auto',
        registrationOpen: true,
        ticketPriceInr: TICKET_PRICE_INR,
        maxTeamSize: MAX_TEAM_SIZE,
        eventDatesText:
          'Round 1 (Online): 17–18 April 2027 • Round 2 (Onsite): Coming Soon',
        venueText:
          'Ahmedabad, Gujarat, India (Online Qualifier + Onsite Finale)',
      },
      $set: {
        adminPasskeyHash: hash,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  return { ok: true };
}

export interface SaveIntegrationsPayload {
  paymentMode?: PaymentGatewayMode;
  razorpayEnv?: RazorpayEnv;
  razorpayKeyId?: string;
  razorpayKeySecret?: string;
  emailProvider?: EmailProviderMode;
  emailFrom?: string;
  resendApiKey?: string;
  smtpHost?: string;
  smtpPort?: string | number;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPass?: string;
  registrationOpen?: boolean;
  allowVolunteerSelfSignup?: boolean;
  ticketPriceInr?: number;
  maxTeamSize?: number;
  eventDatesText?: string;
  venueText?: string;
  prizePoolLabel?: string;
  clearSecrets?: string[];
}

export async function saveIntegrationsSettings(
  db: Db,
  input: SaveIntegrationsPayload
): Promise<MaskedIntegrationsConfig> {
  const existing = await getRawSettingsDoc(db);
  const masterKey = await getEncryptionMasterKey(db);
  const clearSet = new Set(
    Array.isArray(input.clearSecrets) ? input.clearSecrets : []
  );

  const nextSet: Partial<SiteIntegrationsSettingsDoc> = {
    paymentMode: 'razorpay',
    updatedAt: new Date(),
  };

  if (typeof input.razorpayKeyId === 'string') {
    const trimmedKeyId = input.razorpayKeyId.trim();
    nextSet.razorpayKeyId = trimmedKeyId;
    nextSet.razorpayEnv = trimmedKeyId
      ? inferRazorpayEnv(trimmedKeyId)
      : input.razorpayEnv === 'live'
        ? 'live'
        : 'test';
  } else if (input.razorpayEnv) {
    nextSet.razorpayEnv = input.razorpayEnv === 'live' ? 'live' : 'test';
  }

  if (clearSet.has('razorpayKeySecret')) {
    nextSet.razorpayKeySecret = '';
  } else if (input.razorpayKeySecret?.trim()) {
    nextSet.razorpayKeySecret = await encryptSecret(
      input.razorpayKeySecret.trim(),
      masterKey
    );
  }

  if (
    input.emailProvider === 'auto' ||
    input.emailProvider === 'resend' ||
    input.emailProvider === 'smtp' ||
    input.emailProvider === 'preview'
  ) {
    nextSet.emailProvider = input.emailProvider;
  }
  if (typeof input.emailFrom === 'string' && input.emailFrom.trim()) {
    nextSet.emailFrom = input.emailFrom.trim();
  }
  if (clearSet.has('resendApiKey')) {
    nextSet.resendApiKey = '';
  } else if (input.resendApiKey?.trim()) {
    nextSet.resendApiKey = await encryptSecret(
      input.resendApiKey.trim(),
      masterKey
    );
  }
  if (typeof input.smtpHost === 'string') {
    nextSet.smtpHost = input.smtpHost.trim();
  }
  if (input.smtpPort !== undefined && input.smtpPort !== '') {
    nextSet.smtpPort = String(Number(input.smtpPort) || 587);
  }
  if (typeof input.smtpSecure === 'boolean') {
    nextSet.smtpSecure = input.smtpSecure;
  }
  if (typeof input.smtpUser === 'string') {
    nextSet.smtpUser = input.smtpUser.trim();
  }
  if (clearSet.has('smtpPass')) {
    nextSet.smtpPass = '';
  } else if (input.smtpPass?.trim()) {
    nextSet.smtpPass = await encryptSecret(input.smtpPass.trim(), masterKey);
  }

  if (typeof input.registrationOpen === 'boolean') {
    nextSet.registrationOpen = input.registrationOpen;
  }
  if (typeof input.allowVolunteerSelfSignup === 'boolean') {
    nextSet.allowVolunteerSelfSignup = input.allowVolunteerSelfSignup;
  }
  if (
    typeof input.ticketPriceInr === 'number' &&
    Number.isFinite(input.ticketPriceInr) &&
    input.ticketPriceInr >= 1 &&
    input.ticketPriceInr <= 100_000
  ) {
    nextSet.ticketPriceInr = Math.round(input.ticketPriceInr);
  }
  if (
    typeof input.maxTeamSize === 'number' &&
    Number.isFinite(input.maxTeamSize)
  ) {
    nextSet.maxTeamSize = Math.min(
      MAX_TEAM_SIZE,
      Math.max(1, Math.round(input.maxTeamSize))
    );
  }
  if (typeof input.eventDatesText === 'string' && input.eventDatesText.trim()) {
    nextSet.eventDatesText = input.eventDatesText.trim();
  }
  if (typeof input.venueText === 'string' && input.venueText.trim()) {
    nextSet.venueText = input.venueText.trim();
  }
  if (typeof input.prizePoolLabel === 'string') {
    nextSet.prizePoolLabel = normalizePrizePoolLabel(input.prizePoolLabel);
  }

  const defaults: SiteIntegrationsSettingsDoc = {
    _id: 'integrations_config',
    paymentMode: existing?.paymentMode || 'razorpay',
    razorpayEnv:
      existing?.razorpayEnv || inferRazorpayEnv(process.env.RAZORPAY_KEY_ID),
    emailProvider: existing?.emailProvider || 'auto',
    registrationOpen: existing?.registrationOpen ?? true,
    ticketPriceInr: existing?.ticketPriceInr || TICKET_PRICE_INR,
    maxTeamSize: existing?.maxTeamSize || MAX_TEAM_SIZE,
    eventDatesText:
      existing?.eventDatesText ||
      'Round 1 (Online): 17–18 April 2027 • Round 2 (Onsite): Coming Soon',
    venueText:
      existing?.venueText ||
      'Ahmedabad, Gujarat, India (Online Qualifier + Onsite Finale)',
    prizePoolLabel: normalizePrizePoolLabel(
      existing?.prizePoolLabel || DEFAULT_PRIZE_POOL_LABEL
    ),
    updatedAt: new Date(),
  };

  await db.collection<SiteIntegrationsSettingsDoc>('site_settings').updateOne(
    { _id: 'integrations_config' },
    {
      $setOnInsert: defaults,
      $set: nextSet,
    },
    { upsert: true }
  );

  return getPublicMaskedIntegrations(db);
}
