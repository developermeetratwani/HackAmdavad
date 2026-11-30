import { EventConfig } from '@/types/event';

/**
 * Centralized event configuration for Amdavad Hacks 2027.
 * Update dates, venue, registration fees, and future feature flags here
 * without modifying page or component layouts.
 */
export const EVENT_CONFIG: EventConfig = {
  name: 'Amdavad Hacks 2027',
  shortName: 'Amdavad Hacks',
  year: '2027',
  tagline: 'Where Heritage Meets Innovation.',
  secondaryTagline: 'From Amdavad to the World.',
  location: 'Ahmedabad, Gujarat, India',
  format: 'Hybrid Hackathon',
  prizePoolHeadline: 'Prizes Worth Up to ₹60,000',
  datesStatus: 'Coming Soon',
  venueStatus: 'Coming Soon — Ahmedabad, Gujarat',
  registrationFeeStatus: 'Coming Soon',
  contact: {
    primaryName: 'Meet Ratwani (Max)',
    phone: '+91 87348 24104',
    phoneHref: 'tel:+918734824104',
    secondaryName: 'Kavyaan Peswani (Checo)',
    secondaryPhone: '+91 97270 43255',
    secondaryPhoneHref: 'tel:+919727043255',
    sponsorshipNote:
      'Interested in partnering with Amdavad Hacks 2027? Reach out to our organizing team directly.',
  },
  /**
   * Architectural hooks for Phase 2 integrations (frontend-only in Phase 1).
   * Toggle these flags when backend services are connected.
   */
  futureIntegrations: {
    nativeRegistration: {
      enabled: false,
      route: '/register',
    },
    paymentGateway: {
      enabled: false,
      provider: null,
    },
    pdfTickets: {
      enabled: false,
    },
    smtpEmails: {
      enabled: false,
    },
    participantDashboard: {
      enabled: false,
      route: '/dashboard',
    },
    adminDashboard: {
      enabled: false,
      route: '/admin',
    },
  },
};
