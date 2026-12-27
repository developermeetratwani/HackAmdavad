import { InnovationTrack } from '@/types/event';

/**
 * Easily configurable innovation tracks for Amdavad Hacks 2027.
 * Add, remove, or update tracks here.
 */
export const tracksConfig: {
  heading: string;
  subheading: string;
  tracks: InnovationTrack[];
} = {
  heading: 'INNOVATION TRACKS',
  subheading:
    'Proposed problem domains designed to spark high-impact solutions — from Amdavad to the World.',
  tracks: [
    {
      id: 'ai',
      title: 'Artificial Intelligence',
      subtitle: 'Intelligent Systems & ML',
      description:
        'Applied AI, generative models, computer vision, and agentic workflows.',
      iconName: 'brain',
      accentColor: '#F97316',
    },
    {
      id: 'fintech',
      title: 'FinTech',
      subtitle: 'Digital Finance & Inclusion',
      description:
        'Payments, financial literacy, MSME credit, and fraud prevention.',
      iconName: 'landmark',
      accentColor: '#D4A853',
    },
    {
      id: 'edtech',
      title: 'EdTech',
      subtitle: 'Future of Learning',
      description:
        'Adaptive learning, vernacular skilling, and interactive classrooms.',
      iconName: 'graduation-cap',
      accentColor: '#F97316',
    },
    {
      id: 'healthtech',
      title: 'HealthTech',
      subtitle: 'Care & Diagnostics',
      description:
        'Telehealth, preventive diagnostics, and accessible clinical workflows.',
      iconName: 'heart-pulse',
      accentColor: '#D4A853',
    },
    {
      id: 'sustainability',
      title: 'Sustainability',
      subtitle: 'Climate & Clean Energy',
      description:
        'Water conservation, clean energy, waste reduction, and green cities.',
      iconName: 'leaf',
      accentColor: '#F97316',
    },
    {
      id: 'smart-cities',
      title: 'Smart Cities',
      subtitle: 'Urban Mobility & Heritage',
      description:
        'Civic infrastructure, public transit, and heritage preservation.',
      iconName: 'building-2',
      accentColor: '#D4A853',
    },
    {
      id: 'cybersecurity',
      title: 'Cybersecurity',
      subtitle: 'Trust, Privacy & Defense',
      description:
        'Threat detection, privacy systems, and secure-by-design tooling.',
      iconName: 'shield-check',
      accentColor: '#F97316',
    },
    {
      id: 'open-innovation',
      title: 'Open Innovation',
      subtitle: 'Unbounded Creativity',
      description: 'Cross-domain or original ideas that invent a new category.',
      iconName: 'sparkles',
      accentColor: '#D4A853',
    },
  ],
};
