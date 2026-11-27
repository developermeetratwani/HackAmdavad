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
    pdfUrl: null,
    description:
      'Partnership tiers and sponsorship opportunities for Amdavad Hacks 2027.',
    comingSoon: true,
  },
  {
    id: 2,
    title: 'Event Brochure',
    pdfUrl: null,
    description:
      'Complete information, tracks, and schedule for Amdavad Hacks 2027.',
    comingSoon: true,
  },
];
