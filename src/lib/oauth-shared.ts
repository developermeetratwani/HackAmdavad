export interface DirectOAuthStatus {
  google: boolean;
  github: boolean;
}

export function mapOAuthErrorCode(
  code: string | null | undefined
): string | null {
  switch (code) {
    case 'cancelled':
      return 'Sign-in was cancelled. Click the button again or continue with Email + OTP below.';
    case 'invalid_state':
      return 'Your sign-in session expired or did not match. Please click the button again.';
    case 'email_unverified':
      return 'Your account must have a verified email address. Verify your email in Google/GitHub Settings or use Email + OTP below.';
    case 'volunteer_not_found':
      return 'No volunteer account found for this Google email. Apply below to create your volunteer account first.';
    case 'rate_limited':
      return 'Too many sign-in attempts. Please wait a few minutes and try again.';
    case 'provider_unavailable':
      return 'Direct sign-in is not enabled right now. Please use Email + Password or Email OTP below.';
    case 'exchange_failed':
      return 'Could not complete sign-in with the provider. Please try again or use Email + OTP below.';
    default:
      return null;
  }
}
