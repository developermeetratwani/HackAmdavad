import { Db } from 'mongodb';
import {
  constantTimeEqual,
  decryptSecret,
  encryptSecret,
  generateSecureToken,
  hashPasskeyPbkdf2,
  verifyPasskeyHash,
} from '@/lib/crypto-utils';
import {
  EmailProviderMode,
  MAX_TEAM_SIZE,
  PhonePeEnv,
  PhonePeMode,
  SiteIntegrationsSettingsDoc,
  TICKET_PRICE_INR,
} from '@/types/registration';

export interface EffectiveIntegrationsConfig {
  phonepeMode: PhonePeMode;
  phonepeEnv: PhonePeEnv;
  phonepeClientId: string;
  phonepeClientSecret: string;
  phonepeClientVersion: string;
  phonepeWebhookUsername: string;
  phonepeWebhookPassword: string;
  phonepeMerchantId: string;
  phonepeSaltKey: string;
  phonepeSaltIndex: string;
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
  hasAdminConfigured: boolean;
}

export interface MaskedIntegrationsConfig {
  phonepeMode: PhonePeMode;
  phonepeEnv: PhonePeEnv;
  phonepeClientId: string;
  hasPhonepeClientSecret: boolean;
  phonepeClientSecretMasked: string;
  phonepeClientVersion: string;
  phonepeWebhookUsername: string;
  hasPhonepeWebhookPassword: boolean;
  phonepeMerchantId: string;
  hasPhonepeSaltKey: boolean;
  phonepeSaltKeyMasked: string;
  phonepeSaltIndex: string;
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
  sourceSummary: {
    phonepeFromEnv: boolean;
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
  if (existing?.signingSecret) return existing.signingSecret;

  const generated = generateSecureToken(32);
  await db.collection<SiteIntegrationsSettingsDoc>('site_settings').updateOne(
    { _id: 'integrations_config' },
    {
      $setOnInsert: {
        _id: 'integrations_config',
        phonepeMode: 'simulator',
        phonepeEnv: 'sandbox',
        emailProvider: 'auto',
        registrationOpen: true,
        ticketPriceInr: TICKET_PRICE_INR,
        maxTeamSize: MAX_TEAM_SIZE,
        eventDatesText: 'Coming Soon (2-Stage Hybrid Hackathon)',
        venueText:
          'Ahmedabad, Gujarat, India (Online Qualifier + Onsite Finale)',
      },
      $set: {
        signingSecret: generated,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  return generated;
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

  const envMode = process.env.PHONEPE_MODE?.trim() as PhonePeMode | undefined;
  const phonepeMode: PhonePeMode =
    doc?.phonepeMode ||
    (envMode === 'phonepe_v1' ||
    envMode === 'phonepe_v2' ||
    envMode === 'simulator'
      ? envMode
      : 'simulator');

  const envStage = process.env.PHONEPE_ENV?.trim() as PhonePeEnv | undefined;
  const phonepeEnv: PhonePeEnv =
    doc?.phonepeEnv || (envStage === 'production' ? 'production' : 'sandbox');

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

  const [dbClientSecret, dbWebhookPass, dbSaltKey, dbResendKey, dbSmtpPass] =
    await Promise.all([
      decryptSecret(doc?.phonepeClientSecret, masterKey),
      decryptSecret(doc?.phonepeWebhookPassword, masterKey),
      decryptSecret(doc?.phonepeSaltKey, masterKey),
      decryptSecret(doc?.resendApiKey, masterKey),
      decryptSecret(doc?.smtpPass, masterKey),
    ]);

  return {
    phonepeMode,
    phonepeEnv,
    phonepeClientId:
      doc?.phonepeClientId?.trim() ||
      process.env.PHONEPE_CLIENT_ID?.trim() ||
      '',
    phonepeClientSecret:
      dbClientSecret || process.env.PHONEPE_CLIENT_SECRET?.trim() || '',
    phonepeClientVersion:
      doc?.phonepeClientVersion?.trim() ||
      process.env.PHONEPE_CLIENT_VERSION?.trim() ||
      '1',
    phonepeWebhookUsername:
      doc?.phonepeWebhookUsername?.trim() ||
      process.env.PHONEPE_WEBHOOK_USERNAME?.trim() ||
      '',
    phonepeWebhookPassword:
      dbWebhookPass || process.env.PHONEPE_WEBHOOK_PASSWORD?.trim() || '',
    phonepeMerchantId:
      doc?.phonepeMerchantId?.trim() ||
      process.env.PHONEPE_MERCHANT_ID?.trim() ||
      '',
    phonepeSaltKey: dbSaltKey || process.env.PHONEPE_SALT_KEY?.trim() || '',
    phonepeSaltIndex:
      doc?.phonepeSaltIndex?.trim() ||
      process.env.PHONEPE_SALT_INDEX?.trim() ||
      '1',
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
      doc?.eventDatesText || 'Coming Soon (2-Stage Hybrid Hackathon)',
    venueText:
      doc?.venueText ||
      'Ahmedabad, Gujarat, India (Online Qualifier + Onsite Finale)',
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
    phonepeMode: cfg.phonepeMode,
    phonepeEnv: cfg.phonepeEnv,
    phonepeClientId: cfg.phonepeClientId,
    hasPhonepeClientSecret: Boolean(cfg.phonepeClientSecret),
    phonepeClientSecretMasked: maskSecret(cfg.phonepeClientSecret),
    phonepeClientVersion: cfg.phonepeClientVersion,
    phonepeWebhookUsername: cfg.phonepeWebhookUsername,
    hasPhonepeWebhookPassword: Boolean(cfg.phonepeWebhookPassword),
    phonepeMerchantId: cfg.phonepeMerchantId,
    hasPhonepeSaltKey: Boolean(cfg.phonepeSaltKey),
    phonepeSaltKeyMasked: maskSecret(cfg.phonepeSaltKey),
    phonepeSaltIndex: cfg.phonepeSaltIndex,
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
    sourceSummary: {
      phonepeFromEnv: Boolean(
        process.env.PHONEPE_CLIENT_ID || process.env.PHONEPE_MERCHANT_ID
      ),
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
  if (envKey && constantTimeEqual(candidate, envKey)) {
    return true;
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
    { _id: 'integrations_config' },
    {
      $setOnInsert: {
        _id: 'integrations_config',
        phonepeMode: 'simulator',
        phonepeEnv: 'sandbox',
        emailProvider: 'auto',
        registrationOpen: true,
        ticketPriceInr: TICKET_PRICE_INR,
        maxTeamSize: MAX_TEAM_SIZE,
        eventDatesText: 'Coming Soon (2-Stage Hybrid Hackathon)',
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
  phonepeMode?: PhonePeMode;
  phonepeEnv?: PhonePeEnv;
  phonepeClientId?: string;
  phonepeClientSecret?: string;
  phonepeClientVersion?: string;
  phonepeWebhookUsername?: string;
  phonepeWebhookPassword?: string;
  phonepeMerchantId?: string;
  phonepeSaltKey?: string;
  phonepeSaltIndex?: string;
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
  clearSecrets?: string[];
}

export async function saveIntegrationsSettings(
  db: Db,
  input: SaveIntegrationsPayload
): Promise<MaskedIntegrationsConfig> {
  const existing = await getRawSettingsDoc(db);
  const masterKey = await getEncryptionMasterKey(db);
  const clearSet = new Set(input.clearSecrets || []);

  const nextSet: Partial<SiteIntegrationsSettingsDoc> = {
    updatedAt: new Date(),
  };

  if (input.phonepeMode) nextSet.phonepeMode = input.phonepeMode;
  if (input.phonepeEnv) nextSet.phonepeEnv = input.phonepeEnv;
  if (typeof input.phonepeClientId === 'string') {
    nextSet.phonepeClientId = input.phonepeClientId.trim();
  }
  if (clearSet.has('phonepeClientSecret')) {
    nextSet.phonepeClientSecret = '';
  } else if (input.phonepeClientSecret?.trim()) {
    nextSet.phonepeClientSecret = await encryptSecret(
      input.phonepeClientSecret.trim(),
      masterKey
    );
  }
  if (typeof input.phonepeClientVersion === 'string') {
    nextSet.phonepeClientVersion = input.phonepeClientVersion.trim() || '1';
  }
  if (typeof input.phonepeWebhookUsername === 'string') {
    nextSet.phonepeWebhookUsername = input.phonepeWebhookUsername.trim();
  }
  if (clearSet.has('phonepeWebhookPassword')) {
    nextSet.phonepeWebhookPassword = '';
  } else if (input.phonepeWebhookPassword?.trim()) {
    nextSet.phonepeWebhookPassword = await encryptSecret(
      input.phonepeWebhookPassword.trim(),
      masterKey
    );
  }
  if (typeof input.phonepeMerchantId === 'string') {
    nextSet.phonepeMerchantId = input.phonepeMerchantId.trim();
  }
  if (clearSet.has('phonepeSaltKey')) {
    nextSet.phonepeSaltKey = '';
  } else if (input.phonepeSaltKey?.trim()) {
    nextSet.phonepeSaltKey = await encryptSecret(
      input.phonepeSaltKey.trim(),
      masterKey
    );
  }
  if (typeof input.phonepeSaltIndex === 'string') {
    nextSet.phonepeSaltIndex = input.phonepeSaltIndex.trim() || '1';
  }

  if (input.emailProvider) nextSet.emailProvider = input.emailProvider;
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
  if (typeof input.ticketPriceInr === 'number' && input.ticketPriceInr > 0) {
    nextSet.ticketPriceInr = Math.round(input.ticketPriceInr);
  }
  if (typeof input.maxTeamSize === 'number') {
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

  const defaults: SiteIntegrationsSettingsDoc = {
    _id: 'integrations_config',
    phonepeMode: existing?.phonepeMode || 'simulator',
    phonepeEnv: existing?.phonepeEnv || 'sandbox',
    emailProvider: existing?.emailProvider || 'auto',
    registrationOpen: existing?.registrationOpen ?? true,
    ticketPriceInr: existing?.ticketPriceInr || TICKET_PRICE_INR,
    maxTeamSize: existing?.maxTeamSize || MAX_TEAM_SIZE,
    eventDatesText:
      existing?.eventDatesText || 'Coming Soon (2-Stage Hybrid Hackathon)',
    venueText:
      existing?.venueText ||
      'Ahmedabad, Gujarat, India (Online Qualifier + Onsite Finale)',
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
