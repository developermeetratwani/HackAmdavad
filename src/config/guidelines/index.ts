export interface JudgingCriterion {
  id: string;
  title: string;
  weight: string;
  percentage: number;
  description: string;
}

export interface GuidelineCard {
  id: string;
  badge: string;
  title: string;
  points: string[];
}

export const guidelinesHeader = {
  heading: 'RULES, JUDGING & PERKS',
  subheading:
    'Everything you need to know before you register — from team eligibility and judging weights to submission rules and participant benefits.',
};

export const judgingCriteria: JudgingCriterion[] = [
  {
    id: 'execution',
    title: 'Technical Execution & Prototype',
    weight: '30%',
    percentage: 30,
    description:
      'Working code quality, system architecture, reliability during live demo, and effective use of APIs, models, or hardware.',
  },
  {
    id: 'innovation',
    title: 'Innovation & Originality',
    weight: '25%',
    percentage: 25,
    description:
      'Creative problem-solving, fresh approach within the chosen track, and depth beyond generic boilerplate templates.',
  },
  {
    id: 'impact',
    title: 'Real-World Impact & Feasibility',
    weight: '25%',
    percentage: 25,
    description:
      'Clear user pain point, practical adoption potential in India or globally, and thoughtful edge-case handling.',
  },
  {
    id: 'design-pitch',
    title: 'UI/UX & Jury Presentation',
    weight: '20%',
    percentage: 20,
    description:
      'Intuitive user flow, accessibility, crisp storytelling, and clear articulation during the Q&A with mentors and judges.',
  },
];

export const eligibilityAndRules: GuidelineCard[] = [
  {
    id: 'eligibility',
    badge: 'Eligibility',
    title: 'Who Can Participate',
    points: [
      'Open to engineering and college students, high-school builders, and early-career innovators across India.',
      'Solo participation (1 person) and teams of 2 to 4 members are allowed.',
      'Cross-college and cross-discipline teams (developers + designers + pitch leads) are welcome.',
      'Ticket fee is ₹99 per person via Razorpay (UPI, Cards, Wallet, NetBanking).',
    ],
  },
  {
    id: 'rules',
    badge: 'Rulebook',
    title: 'Submission & Fair Play',
    points: [
      'All core project code and designs must be built specifically for Amdavad Hacks 2027.',
      'Open-source packages, public datasets, and AI APIs are permitted when properly attributed.',
      'Round 1 requires a public/shared GitHub repository, architecture summary, and short demo video.',
      'Zero tolerance for plagiarism, pre-built submissions, or Code of Conduct violations.',
    ],
  },
  {
    id: 'perks',
    badge: 'Builder Perks',
    title: 'What Every Hacker Receives',
    points: [
      'Instant QR Confirmation Ticket + Email Pass and Team Dashboard access.',
      'Verified digital certificates of participation, qualification, and merit.',
      'Onsite Grand Finale finalists receive mentorship, refreshments, workspace access & official swag.',
      'Vote live for standout projects through our first-of-its-kind Crowd Voting (Offline Grand Finale only, not Online Round).',
      'Chance to win Grand Prizes worth up to ₹15+ Lakhs, tech hardware, and cloud/API credits.',
    ],
  },
];
