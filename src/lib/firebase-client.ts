import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';

interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId: string;
}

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

let runtimeConfigPromise: Promise<FirebaseWebConfig | null> | null = null;

function isValidFirebaseConfig(
  cfg: Partial<FirebaseWebConfig> | null | undefined
): cfg is FirebaseWebConfig {
  return Boolean(cfg?.apiKey && cfg?.projectId && cfg?.appId);
}

export function isFirebaseWebConfigured(): boolean {
  return isValidFirebaseConfig(buildTimeFirebaseConfig);
}

export function getFirebaseApp(): FirebaseApp | null {
  if (getApps().length > 0) return getApp();
  if (!isValidFirebaseConfig(buildTimeFirebaseConfig)) return null;
  return initializeApp(buildTimeFirebaseConfig);
}

async function resolveFirebaseApp(): Promise<FirebaseApp | null> {
  const existing = getFirebaseApp();
  if (existing) return existing;
  if (typeof window === 'undefined') return null;

  // Fallback for builds where NEXT_PUBLIC_FIREBASE_* weren't inlined at build time (e.g. Cloudflare Git builds)
  if (!runtimeConfigPromise) {
    runtimeConfigPromise = fetch('/api/config/public', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: unknown) => {
        const cfg = (json as { firebaseWebConfig?: FirebaseWebConfig } | null)
          ?.firebaseWebConfig;
        return isValidFirebaseConfig(cfg) ? cfg : null;
      })
      .catch(() => null);
  }

  const runtimeConfig = await runtimeConfigPromise;
  if (!runtimeConfig) {
    runtimeConfigPromise = null;
    return null;
  }
  if (getApps().length > 0) return getApp();
  return initializeApp(runtimeConfig);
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

async function signInWithOAuthFirebase(
  providerKind: 'google' | 'github'
): Promise<{ ok: true; idToken: string } | { ok: false; error: string }> {
  const label = providerKind === 'github' ? 'GitHub' : 'Google';
  if (typeof window === 'undefined') {
    return {
      ok: false,
      error: `${label} sign-in is only available in the browser.`,
    };
  }
  const app = await resolveFirebaseApp();
  if (!app) {
    return {
      ok: false,
      error: 'Firebase Web config is not set up on this environment yet.',
    };
  }

  try {
    const {
      getAuth,
      GithubAuthProvider,
      GoogleAuthProvider,
      signInWithPopup,
      signOut,
    } = await import('firebase/auth');
    const auth = getAuth(app);
    const provider =
      providerKind === 'github'
        ? (() => {
            const p = new GithubAuthProvider();
            p.addScope('user:email');
            return p;
          })()
        : (() => {
            const p = new GoogleAuthProvider();
            p.setCustomParameters({ prompt: 'select_account' });
            return p;
          })();
    const cred = await signInWithPopup(auth, provider);
    const idToken = await cred.user.getIdToken(true);
    // Server session uses our HttpOnly cookie; clear Firebase client auth state cleanly
    await signOut(auth).catch(() => {});
    return { ok: true, idToken };
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      return { ok: false, error: `${label} sign-in window was closed.` };
    }
    if (code === 'auth/account-exists-with-different-credential') {
      return {
        ok: false,
        error:
          'An account with this email already exists using another sign-in method (such as Google or Email + Password). Please sign in with that method instead.',
      };
    }
    if (
      code === 'auth/configuration-not-found' ||
      code === 'auth/operation-not-allowed'
    ) {
      return {
        ok: false,
        error: `${label} Sign-In is not enabled in Firebase Console yet. Enable Authentication → Sign-in method → ${label} for project hack-a6687, or use Email + OTP below.`,
      };
    }
    if (code === 'auth/unauthorized-domain') {
      return {
        ok: false,
        error:
          'This domain is not authorized in Firebase Auth. Add amdavadhacks.com under Authentication → Settings → Authorized domains.',
      };
    }
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : `Unable to complete ${label} sign-in right now.`,
    };
  }
}

export async function signInWithGoogleFirebase(): Promise<
  { ok: true; idToken: string } | { ok: false; error: string }
> {
  return signInWithOAuthFirebase('google');
}

export async function signInWithGithubFirebase(): Promise<
  { ok: true; idToken: string } | { ok: false; error: string }
> {
  return signInWithOAuthFirebase('github');
}
