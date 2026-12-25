import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || '',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim() || '',
};

export function isFirebaseWebConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
  );
}

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseWebConfigured()) return null;
  if (getApps().length > 0) return getApp();
  return initializeApp(firebaseConfig);
}

let analyticsInstance: Analytics | null = null;
let analyticsInitPromise: Promise<Analytics | null> | null = null;

export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined') return null;
  if (analyticsInstance) return analyticsInstance;
  if (analyticsInitPromise) return analyticsInitPromise;

  analyticsInitPromise = (async () => {
    const app = getFirebaseApp();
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
  const app = getFirebaseApp();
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
