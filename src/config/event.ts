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
  prizePoolHeadline: 'Prizes Worth Up to ₹15+ Lakhs',
  datesStatus:
    'Round 1 (Online): 17–18 April 2027 • Round 2 (Onsite): Coming Soon',
  startDateIso: '2027-04-17',
  venueStatus: 'Coming Soon — Ahmedabad, Gujarat',
  registrationFeeStatus: '₹99 per person (Solo & Teams of 1–4 via Razorpay)',
  contact: {
    primaryName: 'Poonam Sahijwani',
    primaryEmail: 'poonam@amdavadhacks.com',
    phone: '+91 79842 71795',
    phoneHref: 'tel:+917984271795',
    secondaryName: 'Kavyaan Peswani (Checo)',
    secondaryEmail: 'kavyaan@amdavadhacks.com',
    secondaryPhone: '+91 97270 43255',
    secondaryPhoneHref: 'tel:+919727043255',
    tertiaryName: 'Meet Ratwani (Max)',
    tertiaryEmail: 'meet@amdavadhacks.com',
    tertiaryPhone: '+91 87348 24104',
    tertiaryPhoneHref: 'tel:+918734824104',
    sponsorshipNote:
      'Interested in partnering with Amdavad Hacks 2027? Reach out to our organizing team directly.',
  },
  /**
   * Phase 2 live integrations: native registration, Razorpay payments, QR tickets,
   * confirmation emails, participant dashboard, and organizer admin console.
   */
  futureIntegrations: {
    nativeRegistration: {
      enabled: true,
      route: '/register',
    },
    paymentGateway: {
      enabled: true,
      provider: 'Razorpay',
    },
    pdfTickets: {
      enabled: true,
    },
    smtpEmails: {
      enabled: true,
    },
    participantDashboard: {
      enabled: true,
      route: '/dashboard',
    },
    adminDashboard: {
      enabled: true,
      route: '/maxcheco',
    },
  },
};
