export interface Brochure {
  id: number;
  title: string;
  pdfUrl: string | null;
  description: string;
  comingSoon: boolean;
}

export const brochures: Brochure[] = [
  {
    id: 1,
    title: 'Sponsorship Brochure',
    pdfUrl: '/brochures/Amdavad-Hacks-2027-Sponsorship-Brochure.pdf',
    description:
      'Partnership tiers, brand touchpoints, onboarding steps, and contact details for Amdavad Hacks 2027.',
    comingSoon: false,
  },
  {
    id: 2,
    title: 'Event Brochure',
    pdfUrl: '/brochures/Amdavad-Hacks-2027-Event-Brochure.pdf',
    description:
      'Complete participant guide: hybrid format, 5-step roadmap, 8 proposed tracks, judging rubric, and ₹15+ Lakhs prizes.',
    comingSoon: false,
  },
];
