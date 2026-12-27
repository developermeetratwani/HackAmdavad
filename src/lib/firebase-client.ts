import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import {
  isValidFirebaseConfig,
  type FirebaseWebConfig,
} from '@/lib/firebase-config';

const buildTimeFirebaseConfig: FirebaseWebConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || '',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim() || '',
};

type FirebaseAuthModule = typeof import('firebase/auth');

interface PreloadedAuthBundle {
  app: FirebaseApp;
  auth: ReturnType<FirebaseAuthModule['getAuth']>;
  mod: FirebaseAuthModule;
}

let runtimeFirebaseConfig: FirebaseWebConfig | null = null;
let runtimeConfigPromise: Promise<FirebaseWebConfig | null> | null = null;
let preloadedAuthBundle: PreloadedAuthBundle | null = null;
let preloadAuthPromise: Promise<PreloadedAuthBundle | null> | null = null;

export function setRuntimeFirebaseConfig(
  cfg: FirebaseWebConfig | null | undefined
): void {
  if (isValidFirebaseConfig(cfg)) {
    runtimeFirebaseConfig = cfg;
  }
}

function getImmediateFirebaseConfig(): FirebaseWebConfig | null {
  if (isValidFirebaseConfig(buildTimeFirebaseConfig)) {
    return buildTimeFirebaseConfig;
  }
  if (isValidFirebaseConfig(runtimeFirebaseConfig)) {
    return runtimeFirebaseConfig;
  }
  return null;
}

export function isFirebaseWebConfigured(): boolean {
  return getImmediateFirebaseConfig() !== null;
}

export function getFirebaseApp(): FirebaseApp | null {
  if (getApps().length > 0) return getApp();
  const cfg = getImmediateFirebaseConfig();
  if (!cfg) return null;
  return initializeApp(cfg);
}

async function resolveFirebaseApp(
  hintConfig?: FirebaseWebConfig | null
): Promise<FirebaseApp | null> {
  if (hintConfig) {
    setRuntimeFirebaseConfig(hintConfig);
  }
  const existing = getFirebaseApp();
  if (existing) return existing;
  if (typeof window === 'undefined') return null;

  // Fast zero-MongoDB endpoint fallback when NEXT_PUBLIC_FIREBASE_* weren't inlined at build time
  if (!runtimeConfigPromise) {
    runtimeConfigPromise = fetch('/api/config/public?only=firebase')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: unknown) => {
        const cfg = (json as { firebaseWebConfig?: FirebaseWebConfig } | null)
          ?.firebaseWebConfig;
        if (isValidFirebaseConfig(cfg)) {
          runtimeFirebaseConfig = cfg;
          return cfg;
        }
        return null;
      })
      .catch(() => null);
  }

  const resolvedConfig = await runtimeConfigPromise;
  if (!resolvedConfig) {
    runtimeConfigPromise = null;
    return null;
  }
  if (getApps().length > 0) return getApp();
  return initializeApp(resolvedConfig);
}

function initOrGetFastAuth(
  app: FirebaseApp,
  mod: FirebaseAuthModule
): ReturnType<FirebaseAuthModule['getAuth']> {
  try {
    // browserSessionPersistence avoids IndexedDB startup I/O while keeping
    // reliable popup handler communication across browsers (our session uses HttpOnly cookies).
    return mod.initializeAuth(app, {
      persistence: mod.browserSessionPersistence,
      popupRedirectResolver: mod.browserPopupRedirectResolver,
    });
  } catch {
    return mod.getAuth(app);
  }
}

/**
 * Eagerly initializes FirebaseApp, downloads the firebase/auth chunk, and
 * mounts Firebase's popup resolver iframe before the user clicks Sign In, so
 * signInWithPopup() runs synchronously inside the click gesture with zero lag.
 */
export function preloadFirebaseAuth(
  hintConfig?: FirebaseWebConfig | null
): Promise<PreloadedAuthBundle | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (hintConfig) {
    setRuntimeFirebaseConfig(hintConfig);
  }
  if (preloadedAuthBundle) return Promise.resolve(preloadedAuthBundle);
  if (preloadAuthPromise) return preloadAuthPromise;

  preloadAuthPromise = (async () => {
    const [app, mod] = await Promise.all([
      resolveFirebaseApp(hintConfig),
      import('firebase/auth'),
    ]);
    if (!app) {
      preloadAuthPromise = null;
      return null;
    }
    const auth = initOrGetFastAuth(app, mod);
    preloadedAuthBundle = { app, auth, mod };
    return preloadedAuthBundle;
  })().catch(() => {
    preloadAuthPromise = null;
    return null;
  });

  return preloadAuthPromise;
}

let analyticsInstance: Analytics | null = null;
let analyticsInitPromise: Promise<Analytics | null> | null = null;

export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined') return null;
  if (analyticsInstance) return analyticsInstance;
  if (analyticsInitPromise) return analyticsInitPromise;

  analyticsInitPromise = (async () => {
    const app = await resolveFirebaseApp();
    if (!app) return null;
    try {
      const supported = await isSupported();
      if (!supported) return null;
      analyticsInstance = getAnalytics(app);
      return analyticsInstance;
    } catch {
      return null;
    }
  })();

  return analyticsInitPromise;
}

export interface OAuthLinkHint {
  email?: string;
  pendingProvider: 'google' | 'github';
  suggestedProvider: 'google' | 'github';
}

export type OAuthPopupResult =
  | { ok: true; idToken: string; githubAccessToken?: string }
  | { ok: false; error: string; linkHint?: OAuthLinkHint };

let pendingLinkCredential: {
  pendingProvider: 'google' | 'github';
  suggestedProvider: 'google' | 'github';
  credential: import('firebase/auth').AuthCredential;
  email?: string;
} | null = null;

function extractPendingLinkHint(
  mod: FirebaseAuthModule,
  err: unknown,
  providerKind: 'google' | 'github'
): OAuthLinkHint | undefined {
  try {
    const firebaseErr = err as { customData?: { email?: unknown } };
    const cred =
      providerKind === 'github'
        ? mod.GithubAuthProvider.credentialFromError(
            err as Parameters<
              FirebaseAuthModule['GithubAuthProvider']['credentialFromError']
            >[0]
          )
        : mod.GoogleAuthProvider.credentialFromError(
            err as Parameters<
              FirebaseAuthModule['GoogleAuthProvider']['credentialFromError']
            >[0]
          );
    if (!cred) return undefined;
    const email =
      typeof firebaseErr?.customData?.email === 'string'
        ? firebaseErr.customData.email.trim().toLowerCase()
        : undefined;
    const suggestedProvider: 'google' | 'github' =
      providerKind === 'github' ? 'google' : 'github';
    pendingLinkCredential = {
      pendingProvider: providerKind,
      suggestedProvider,
      credential: cred,
      email,
    };
    return { email, pendingProvider: providerKind, suggestedProvider };
  } catch {
    return undefined;
  }
}

function mapFirebaseAuthError(
  err: unknown,
  label: string,
  fallbackMethodLabel = 'Email + OTP'
): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request'
  ) {
    return `${label} sign-in popup could not complete (closed or blocked by browser shields in Brave, Opera, or ad blockers). Lower Shields / tracker blocking for amdavadhacks.com and retry, or use ${fallbackMethodLabel} below.`;
  }
  if (code === 'auth/popup-blocked') {
    return `Your browser (Chrome, Opera, Brave, or Safari) blocked the ${label} sign-in popup. Allow popups for amdavadhacks.com and click again, or use ${fallbackMethodLabel} below.`;
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account with this email already exists using another sign-in method (such as Google or Email + Password). Please sign in with that method instead.';
  }
  if (
    code === 'auth/configuration-not-found' ||
    code === 'auth/operation-not-allowed'
  ) {
    return `${label} Sign-In is not enabled in Firebase Console yet. Enable Authentication → Sign-in method → ${label} for project hack-a6687, or use ${fallbackMethodLabel} below.`;
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Auth. Add amdavadhacks.com under Authentication → Settings → Authorized domains.';
  }
  if (code === 'auth/network-request-failed') {
    return `Network error connecting to ${label}. Check your internet connection or disable ad/tracker blockers for firebaseapp.com and try again.`;
  }
  if (code === 'auth/web-storage-unsupported') {
    return `Browser storage is blocked. Enable cookies/storage for this site or try ${fallbackMethodLabel} below.`;
  }
  if (code === 'auth/internal-error') {
    return `${label} sign-in encountered an authentication error. Try again or use ${fallbackMethodLabel} below.`;
  }
  return err instanceof Error
    ? err.message
    : `Unable to complete ${label} sign-in right now.`;
}

function buildProvider(
  mod: FirebaseAuthModule,
  providerKind: 'google' | 'github'
) {
  if (providerKind === 'github') {
    const p = new mod.GithubAuthProvider();
    p.addScope('user:email');
    p.setCustomParameters({ allow_signup: 'true' });
    return p;
  }
  const p = new mod.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
}

async function completePopupCredential(
  bundle: PreloadedAuthBundle,
  providerKind: 'google' | 'github',
  popupPromise: ReturnType<FirebaseAuthModule['signInWithPopup']>,
  fallbackMethodLabel?: string
): Promise<OAuthPopupResult> {
  const label = providerKind === 'github' ? 'GitHub' : 'Google';
  try {
    const cred = await popupPromise;
    // Complete automatic provider linking if the user previously hit
    // auth/account-exists-with-different-credential with the other provider.
    if (
      pendingLinkCredential &&
      pendingLinkCredential.suggestedProvider === providerKind
    ) {
      const target = pendingLinkCredential;
      pendingLinkCredential = null;
      const signedInEmail = (cred.user.email || '').trim().toLowerCase();
      if (!target.email || !signedInEmail || signedInEmail === target.email) {
        await bundle.mod
          .linkWithCredential(cred.user, target.credential)
          .catch(() => {});
      }
    }
    const githubAccessToken =
      providerKind === 'github'
        ? bundle.mod.GithubAuthProvider.credentialFromResult(cred)
            ?.accessToken || undefined
        : undefined;
    // Token is freshly minted by signInWithPopup; avoid forcing a redundant refresh round-trip.
    const idToken = await cred.user.getIdToken(false);
    // Clear in-memory Firebase client state without blocking navigation.
    void bundle.mod.signOut(bundle.auth).catch(() => {});
    return { ok: true, idToken, githubAccessToken };
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'auth/account-exists-with-different-credential') {
      const linkHint = extractPendingLinkHint(bundle.mod, err, providerKind);
      if (linkHint) {
        const pendingLabel =
          linkHint.pendingProvider === 'github' ? 'GitHub' : 'Google';
        const suggestedLabel =
          linkHint.suggestedProvider === 'github' ? 'GitHub' : 'Google';
        const emailSuffix = linkHint.email ? ` (${linkHint.email})` : '';
        return {
          ok: false,
          linkHint,
          error: `This email${emailSuffix} is already registered using ${suggestedLabel} (or Email + Password). Click below to sign in with ${suggestedLabel} and automatically link ${pendingLabel} — next time both will work.`,
        };
      }
    }
    return {
      ok: false,
      error: mapFirebaseAuthError(err, label, fallbackMethodLabel),
    };
  }
}

export function signInWithOAuthFirebase(
  providerKind: 'google' | 'github',
  hintConfig?: FirebaseWebConfig | null,
  fallbackMethodLabel?: string
): Promise<OAuthPopupResult> {
  const label = providerKind === 'github' ? 'GitHub' : 'Google';
  if (typeof window === 'undefined') {
    return Promise.resolve({
      ok: false,
      error: `${label} sign-in is only available in the browser.`,
    });
  }

  // Hot synchronous path: zero awaits before signInWithPopup preserves user activation!
  if (preloadedAuthBundle) {
    const bundle = preloadedAuthBundle;
    const provider = buildProvider(bundle.mod, providerKind);
    const popupPromise = bundle.mod.signInWithPopup(
      bundle.auth,
      provider,
      bundle.mod.browserPopupRedirectResolver
    );
    return completePopupCredential(
      bundle,
      providerKind,
      popupPromise,
      fallbackMethodLabel
    );
  }

  // Cold fallback (if user clicked within milliseconds of initial HTML paint)
  return preloadFirebaseAuth(hintConfig).then((bundle) => {
    if (!bundle) {
      return {
        ok: false,
        error: 'Firebase Web config is not set up on this environment yet.',
      };
    }
    const provider = buildProvider(bundle.mod, providerKind);
    const popupPromise = bundle.mod.signInWithPopup(
      bundle.auth,
      provider,
      bundle.mod.browserPopupRedirectResolver
    );
    return completePopupCredential(
      bundle,
      providerKind,
      popupPromise,
      fallbackMethodLabel
    );
  });
}

export function signInWithGoogleFirebase(
  hintConfig?: FirebaseWebConfig | null,
  fallbackMethodLabel?: string
): Promise<OAuthPopupResult> {
  return signInWithOAuthFirebase('google', hintConfig, fallbackMethodLabel);
}

export function signInWithGithubFirebase(
  hintConfig?: FirebaseWebConfig | null
): Promise<OAuthPopupResult> {
  return signInWithOAuthFirebase('github', hintConfig);
}
