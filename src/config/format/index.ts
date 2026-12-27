import { HackathonRound } from '@/types/event';

export const formatConfig = {
  heading: 'HACKATHON FORMAT',
  subheading:
    'A Two-Stage Hybrid Journey — From Online Ideation to Onsite Grand Finale',
  rounds: [
    {
      roundNumber: 1,
      title: 'Online Qualifier',
      mode: 'Virtual / Remote',
      dateStatus: '17–18 April 2027',
      location: 'Online Submission & Pitching',
      description:
        'Submit your idea, architecture, and early prototype remotely. Shortlisted teams advance to Ahmedabad.',
      highlights: [
        'Open to college & engineering students across India',
        'Remote submission & evaluation',
        'Shortlist announced prior to finale',
      ],
    },
    {
      roundNumber: 2,
      title: 'Onsite Grand Finale',
      mode: 'In-Person Hackathon',
      dateStatus: 'Coming Soon',
      location: 'Ahmedabad, Gujarat, India (Venue Coming Soon)',
      description:
        'Join finalists in Ahmedabad for live mentoring, building, and final jury demos.',
      highlights: [
        'In-person collaboration & mentoring',
        'Live project demonstrations to jury',
        'Prizes worth up to ₹15+ Lakhs',
      ],
    },
  ] as HackathonRound[],
};
