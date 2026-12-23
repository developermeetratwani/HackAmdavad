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
      dateStatus: 'Coming Soon',
      location: 'Online Submission & Pitching',
      description:
        'Teams submit their problem statement, architectural approach, and early prototype or proof of concept remotely. Shortlisted teams advance to the Grand Finale in Ahmedabad.',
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
        'Qualified finalists gather in Ahmedabad for an intense, high-energy build sprint, live mentorship, hardware/software prototyping, and final jury demos.',
      highlights: [
        'In-person collaboration & mentoring',
        'Live project demonstrations to jury',
        'Prizes worth up to ₹15+ Lakhs',
      ],
    },
  ] as HackathonRound[],
};
