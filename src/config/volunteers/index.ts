export interface VolunteerWingConfig {
  id: string;
  title: string;
  badge: string;
  description: string;
  commitment: string;
}

export interface VolunteerPerkConfig {
  id: string;
  title: string;
  description: string;
}

export interface VolunteerFaqConfig {
  question: string;
  answer: string;
}

export const VOLUNTEER_WINGS: VolunteerWingConfig[] = [
  {
    id: 'campus-ambassador',
    title: 'Campus Ambassador',
    badge: 'Affiliate + Outreach',
    description:
      'Represent Amdavad Hacks 2027 across your college clubs, hostels, and WhatsApp communities. Get your instant /r/CODE affiliate link and live team count.',
    commitment: 'Remote • Flexible hours',
  },
  {
    id: 'checkin-registration',
    title: 'Check-In & Registration Ops',
    badge: 'On-Site Ops',
    description:
      'Welcome finalists at the Ahmedabad venue, scan QR E-Tickets on /verify, verify college IDs, and distribute official hacker badges and welcome kits.',
    commitment: 'On-Site • Grand Finale Day',
  },
  {
    id: 'tech-mentor-ops',
    title: 'Technical & Mentor Support',
    badge: 'Builder Support',
    description:
      'Help teams debug APIs, cloud credits, GitHub repositories, and prototype pitches cleanly between judging checkpoints.',
    commitment: 'Hybrid / On-Site • Tech Crew',
  },
  {
    id: 'hospitality-stage',
    title: 'Hospitality & Stage Crew',
    badge: 'Venue Experience',
    description:
      'Manage stage schedules, jury room transitions, midnight snacks, tea/coffee runs, and a warm welcoming atmosphere for all 36 hours.',
    commitment: 'On-Site • Venue Shifts',
  },
  {
    id: 'media-creative',
    title: 'Media, Design & Social Crew',
    badge: 'Content & Reels',
    description:
      'Capture event photography, Instagram reels, finalist interviews, and live momentum updates from Amdavad Hacks 2027.',
    commitment: 'Hybrid • Before & During Finale',
  },
];

export const VOLUNTEER_PERKS: VolunteerPerkConfig[] = [
  {
    id: 'certificate',
    title: 'Verified Crew Certificate',
    description:
      'Receive an official Amdavad Hacks 2027 Volunteer or Campus Ambassador certificate recognizing your role and impact.',
  },
  {
    id: 'swag',
    title: 'Crew T-Shirt & Meals Pass',
    description:
      'Get official hackathon crew merchandise, all-access lanyard, and meals/refreshments during onsite shifts in Ahmedabad.',
  },
  {
    id: 'attribution',
    title: 'Live Affiliate Recognition',
    description:
      'Top Campus Ambassadors ranked on the organizer leaderboard qualify for special goodies, shoutouts, and priority perks.',
  },
  {
    id: 'network',
    title: 'Founders & Jury Network',
    description:
      'Work directly alongside core organizers, industry mentors, sponsor leads, and Gujarat builder communities.',
  },
];

export const VOLUNTEER_AVAILABILITY_OPTIONS = [
  { value: 'both', label: 'Campus Outreach + On-Site Ahmedabad Finale' },
  { value: 'campus_remote', label: 'Remote / Campus Outreach Only' },
  {
    value: 'onsite_ahmedabad',
    label: 'On-Site Ahmedabad Grand Finale Shifts Only',
  },
] as const;

export const VOLUNTEER_FAQS: VolunteerFaqConfig[] = [
  {
    question:
      'Do I get my affiliate link & coupon code immediately after applying?',
    answer:
      'Yes! As soon as you submit the Volunteer & Ambassador form here (when self-signup is enabled), your personal coupon code and /r/CODE link go live immediately alongside your live dashboard.',
  },
  {
    question: 'Do Volunteers get official certificates and crew goodies?',
    answer:
      'Yes. Verified active Volunteers and Campus Ambassadors who complete their outreach milestones or onsite shifts receive official certificates, and onsite crew receives official crew merch and meals during Round 2 in Ahmedabad.',
  },
  {
    question: 'Can a Volunteer also register a competing hackathon team?',
    answer:
      'Remote Campus Ambassadors may compete with their own team (avoiding self-referral abuse on discounts/prizes). On-site Judging/Tech Ops volunteers help run the finale rather than judging their own squads.',
  },
  {
    question:
      'How do organizers attach a ticket fee discount to my coupon code?',
    answer:
      'Every self-created code tracks clicks, teams, and hackers immediately. Organizers can enable flat ₹ or % off coupon discounts per volunteer code anytime from the Organizer Admin panel.',
  },
];
