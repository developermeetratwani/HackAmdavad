export const TICKET_PRICE_INR = 99;
export const TICKET_PRICE_PAISE = TICKET_PRICE_INR * 100;
export const MIN_TEAM_SIZE = 1;
export const MAX_TEAM_SIZE = 4;

export type ProfileType = 'college' | 'school' | 'professional';
export type GenderOption =
  'male' | 'female' | 'non-binary' | 'prefer-not-to-say';
export type ExperienceLevel = 'first-time' | 'intermediate' | 'veteran';
export type TshirtSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type DietaryPreference = 'veg' | 'jain' | 'non-veg' | 'vegan' | 'other';
export type ParticipationType = 'solo' | 'team';
export type PaymentModel = 'leader_pays_all' | 'split_per_member';
export type PaymentGatewayMode = 'razorpay';
export type RazorpayEnv = 'test' | 'live';
export type EmailProviderMode = 'auto' | 'resend' | 'smtp' | 'preview';
export type VolunteerDiscountType = 'none' | 'flat_per_seat' | 'percent';

export const SKILLS_OPTIONS = [
  'AI / ML',
  'Full-Stack Web',
  'Backend / APIs',
  'Frontend / UI',
  'Mobile (Flutter / RN)',
  'Web3 / FinTech',
  'Cloud / DevOps',
  'Cybersecurity',
  'UI / UX Design',
  'Hardware / IoT',
  'Data Science',
  'Product / Pitching',
] as const;

export const TSHIRT_SIZES: TshirtSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const DIETARY_OPTIONS: { id: DietaryPreference; label: string }[] = [
  { id: 'veg', label: 'Vegetarian' },
  { id: 'jain', label: 'Jain Vegetarian' },
  { id: 'non-veg', label: 'Non-Vegetarian' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'other', label: 'Other / Allergy' },
];

export interface ParticipantFormInput {
  fullName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  gender: GenderOption;
  profileType: ProfileType;
  organization: string;
  degreeOrRole: string;
  graduationYear: string;
  city: string;
  state: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  skills: string[];
  experienceLevel: ExperienceLevel;
  tshirtSize: TshirtSize;
  dietaryPreference: DietaryPreference;
  emergencyContactName: string;
  emergencyContactPhone: string;
  agreedCodeOfConduct: boolean;
  agreedTerms: boolean;
}

export interface TeamRegistrationInput {
  participationType: ParticipationType;
  paymentModel: PaymentModel;
  maxTeamSize: number;
  seatsToPayNow: number;
  teamName: string;
  trackId: string;
  projectTitle?: string;
  projectAbstract?: string;
  techStack?: string;
  referralCode?: string;
  leader: ParticipantFormInput;
}

export interface TeamDoc {
  _id?: string;
  teamCode: string;
  inviteToken: string;
  leaderAccessToken: string;
  teamName: string;
  teamNameNormalized: string;
  participationType: ParticipationType;
  paymentModel: PaymentModel;
  maxTeamSize: number;
  paidSeats: number;
  claimedSeats: number;
  allowSelfPayJoin: boolean;
  trackId: string;
  trackTitle: string;
  projectTitle: string;
  projectAbstract: string;
  techStack: string;
  leader: {
    name: string;
    email: string;
    phone: string;
    whatsappNumber: string;
    organization: string;
    profileType: ProfileType;
    city: string;
    state: string;
  };
  status: 'confirmed' | 'cancelled';
  referralCode?: string | null;
  volunteerName?: string | null;
  discountPerSeatInr?: number;
  totalDiscountInr?: number;
  totalPaidAmountInr: number;
  totalPaidAmountPaise: number;
  refundStatus?: 'none' | 'pending' | 'partially_refunded' | 'refunded';
  refundIds?: string[];
  refundedAmountInr?: number;
  merchantOrderId?: string | null;
  paymentOrderId?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  merchantOrderIds?: string[];
  razorpayOrderIds?: string[];
  razorpayPaymentIds?: string[];
  event: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ParticipantDoc {
  _id?: string;
  ticketId: string;
  qrSignature: string;
  teamCode: string;
  teamName: string;
  role: 'leader' | 'member';
  seatNumber: number;
  fullName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  gender: GenderOption;
  profileType: ProfileType;
  organization: string;
  degreeOrRole: string;
  graduationYear: string;
  city: string;
  state: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  skills: string[];
  experienceLevel: ExperienceLevel;
  tshirtSize: TshirtSize;
  dietaryPreference: DietaryPreference;
  emergencyContactName: string;
  emergencyContactPhone: string;
  agreedCodeOfConduct: boolean;
  agreedTerms: boolean;
  paymentStatus:
    'paid' | 'covered_by_leader' | 'partially_refunded' | 'refunded';
  paymentOrderId: string;
  merchantOrderId?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  refundId?: string | null;
  refundAmountInr?: number;
  refundedAt?: Date | null;
  ticketAmountInr: number;
  referralCode?: string | null;
  checkedIn: boolean;
  checkedInAt?: Date | null;
  checkedInBy?: string | null;
  confirmationEmailSent: boolean;
  confirmationEmailSentAt?: Date | null;
  confirmationEmailProvider?: string | null;
  confirmationEmailError?: string | null;
  event: string;
  createdAt: Date;
  updatedAt: Date;
}

export type PaymentPurpose = 'team_registration' | 'member_join' | 'add_seats';
export type PaymentStatus =
  | 'INITIATED'
  | 'PENDING'
  | 'COMPLETED'
  | 'FAILED'
  | 'EXPIRED'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED'
  | 'NEEDS_REFUND_TEAM_FULL';

export interface PaymentRefundEntry {
  refundId: string;
  amountPaise: number;
  amountInr: number;
  status: 'pending' | 'processed' | 'failed';
  reason?: string | null;
  speedProcessed?: string | null;
  rrn?: string | null;
  source: 'admin_console' | 'razorpay_webhook' | 'razorpay_sync';
  createdAt: Date;
  processedAt?: Date | null;
  updatedAt: Date;
}

export interface PaymentDoc {
  _id?: string;
  merchantOrderId: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  purpose: PaymentPurpose;
  teamCode: string;
  payerName: string;
  payerEmail: string;
  payerPhone: string;
  seatsPurchased: number;
  unitPriceInr: number;
  originalAmountInr?: number;
  discountInr?: number;
  referralCode?: string | null;
  amountInr: number;
  amountPaise: number;
  providerMode: PaymentGatewayMode;
  providerEnv: RazorpayEnv;
  status: PaymentStatus;
  paymentMethodDetail?: string | null;
  checkoutUrl?: string | null;
  draftPayload: Record<string, unknown>;
  finalizedAt?: Date | null;
  finalizedTicketId?: string | null;
  ticketId?: string | null;
  refundId?: string | null;
  refundStatus?: 'pending' | 'processed' | 'failed' | null;
  refundAmountPaise?: number;
  refundAmountInr?: number;
  refundedAt?: Date | null;
  refunds?: PaymentRefundEntry[];
  failureReason?: string | null;
  webhookEvents: Array<{
    receivedAt: Date;
    source: string;
    status: string;
    raw?: unknown;
  }>;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date | null;
}

export interface AdminEmailSender {
  email: string;
  defaultName: string;
  label: string;
}

export const ADMIN_EMAIL_SENDERS: AdminEmailSender[] = [
  {
    email: 'meet@amdavadhacks.com',
    defaultName: 'Meet Ratwani — Amdavad Hacks',
    label: 'meet@amdavadhacks.com (Forwards to Meet)',
  },
  {
    email: 'kavyaan@amdavadhacks.com',
    defaultName: 'Kavyaan Peswani — Amdavad Hacks',
    label: 'kavyaan@amdavadhacks.com (Forwards to Kavyaan)',
  },
  {
    email: 'poonam@amdavadhacks.com',
    defaultName: 'Poonam Sahijwani — Amdavad Hacks',
    label: 'poonam@amdavadhacks.com (Forwards to Poonam)',
  },
  {
    email: 'hello@amdavadhacks.com',
    defaultName: 'Amdavad Hacks 2027',
    label: 'hello@amdavadhacks.com (General / Team Inbox)',
  },
  {
    email: 'tickets@amdavadhacks.com',
    defaultName: 'Amdavad Hacks 2027 Tickets',
    label: 'tickets@amdavadhacks.com (Tickets & Registrations)',
  },
  {
    email: 'contact@amdavadhacks.com',
    defaultName: 'Amdavad Hacks 2027',
    label: 'contact@amdavadhacks.com (Support / Contact)',
  },
  {
    email: 'sponsors@amdavadhacks.com',
    defaultName: 'Amdavad Hacks 2027 Sponsors',
    label: 'sponsors@amdavadhacks.com (Sponsorships)',
  },
  {
    email: 'team@amdavadhacks.com',
    defaultName: 'Amdavad Hacks 2027 Team',
    label: 'team@amdavadhacks.com (Organizing Team)',
  },
];

export interface EmailLogDoc {
  _id?: string;
  to: string;
  from?: string;
  replyTo?: string;
  subject: string;
  type:
    | 'confirmation_ticket'
    | 'leader_member_joined'
    | 'seat_upgrade'
    | 'volunteer_welcome'
    | 'auth_otp'
    | 'test_email'
    | 'custom_email';
  teamCode?: string;
  ticketId?: string;
  provider: 'resend' | 'nodemailer_smtp' | 'preview_vault';
  status: 'sent' | 'logged_preview' | 'failed';
  messageId?: string | null;
  error?: string | null;
  htmlBody: string;
  textBody: string;
  createdAt: Date;
}

export type LeadStatus = 'new' | 'contacted' | 'confirmed' | 'archived';

export interface InterestLeadDoc {
  _id?: string;
  name: string;
  email: string;
  profileType: 'college' | 'school' | 'professional';
  organization: string;
  professionRole?: string;
  event?: string;
  status?: LeadStatus;
  adminNotes?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface SponsorEnquiryDoc {
  _id?: string;
  contactName: string;
  organization: string;
  email: string;
  phone: string;
  tier: string;
  howToHelp: string;
  event?: string;
  status?: LeadStatus;
  adminNotes?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface UserAccountDoc {
  _id?: string;
  email: string;
  name: string;
  phone?: string;
  organization?: string;
  profileType?: ProfileType;
  passwordHash: string;
  emailVerified?: boolean;
  event: string;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

export interface EmailOtpDoc {
  _id?: string;
  email: string;
  purpose: 'signup' | 'reset';
  salt: string;
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  consumed: boolean;
  expiresAt: Date;
  createdAt: Date;
}

export interface SiteIntegrationsSettingsDoc {
  _id: 'integrations_config';
  adminPasskeyHash?: string | null;
  signingSecret?: string | null;
  paymentMode?: PaymentGatewayMode;
  razorpayEnv?: RazorpayEnv;
  razorpayKeyId?: string;
  razorpayKeySecret?: string;
  emailProvider: EmailProviderMode;
  emailFrom?: string;
  resendApiKey?: string;
  smtpHost?: string;
  smtpPort?: string;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPass?: string;
  registrationOpen: boolean;
  allowVolunteerSelfSignup?: boolean;
  ticketPriceInr: number;
  maxTeamSize: number;
  eventDatesText: string;
  venueText: string;
  prizePoolLabel?: string;
  updatedAt: Date;
}

export type VolunteerAvailability =
  'both' | 'campus_remote' | 'onsite_ahmedabad';

export type VolunteerApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface VolunteerDoc {
  _id?: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  organization: string;
  roleTitle: string;
  city?: string;
  availability?: VolunteerAvailability;
  motivation?: string;
  pinHash: string;
  discountType: VolunteerDiscountType;
  discountValue: number;
  active: boolean;
  approvalStatus?: VolunteerApprovalStatus;
  reviewedAt?: Date | null;
  linkClicks: number;
  createdBy: 'admin' | 'self';
  createdAt: Date;
  updatedAt: Date;
}
