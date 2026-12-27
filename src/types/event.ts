export interface Organizer {
  id: string;
  name: string;
  role: string;
  stampRole?: string;
  staffCode?: string;
  stampColor?: string;
  image: string;
  phone?: string;
  email?: string;
  bio: string;
}

export interface InnovationTrack {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  iconName:
    | 'brain'
    | 'landmark'
    | 'graduation-cap'
    | 'heart-pulse'
    | 'leaf'
    | 'building-2'
    | 'shield-check'
    | 'sparkles';
  accentColor: string;
}

export interface HackathonRound {
  roundNumber: number;
  title: string;
  mode: string;
  dateStatus: string;
  location: string;
  description: string;
  highlights: string[];
}

export interface SponsorTierConfig {
  id: string;
  title: string;
  description: string;
  status: 'Open for Partnership';
}

export interface FutureIntegrationConfig {
  nativeRegistration: {
    enabled: boolean;
    route: string;
  };
  paymentGateway: {
    enabled: boolean;
    provider: string | null;
  };
  pdfTickets: {
    enabled: boolean;
  };
  smtpEmails: {
    enabled: boolean;
  };
  participantDashboard: {
    enabled: boolean;
    route: string;
  };
  adminDashboard: {
    enabled: boolean;
    route: string;
  };
}

export interface EventConfig {
  name: string;
  shortName: string;
  year: string;
  tagline: string;
  secondaryTagline: string;
  location: string;
  format: string;
  prizePoolHeadline: string;
  datesStatus: string;
  startDateIso?: string;
  endDateIso?: string;
  venueStatus: string;
  registrationFeeStatus: string;
  contact: {
    primaryName: string;
    primaryEmail?: string;
    phone: string;
    phoneHref: string;
    secondaryName?: string;
    secondaryEmail?: string;
    secondaryPhone?: string;
    secondaryPhoneHref?: string;
    tertiaryName?: string;
    tertiaryEmail?: string;
    tertiaryPhone?: string;
    tertiaryPhoneHref?: string;
    sponsorshipNote: string;
  };
  futureIntegrations: FutureIntegrationConfig;
}
