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
        'Build applied AI, generative models, computer vision, and agentic workflows solving real-world bottlenecks.',
      iconName: 'brain',
      accentColor: '#F97316',
    },
    {
      id: 'fintech',
      title: 'FinTech',
      subtitle: 'Digital Finance & Inclusion',
      description:
        'Reimagine payments, financial literacy, MSME credit, fraud prevention, and accessible wealth tools.',
      iconName: 'landmark',
      accentColor: '#D4A853',
    },
    {
      id: 'edtech',
      title: 'EdTech',
      subtitle: 'Future of Learning',
      description:
        'Create adaptive learning platforms, vernacular skill-building tools, and interactive classrooms for every learner.',
      iconName: 'graduation-cap',
      accentColor: '#F97316',
    },
    {
      id: 'healthtech',
      title: 'HealthTech',
      subtitle: 'Care & Diagnostics',
      description:
        'Design telehealth solutions, preventive diagnostics, mental wellness tools, and accessible clinical workflows.',
      iconName: 'heart-pulse',
      accentColor: '#D4A853',
    },
    {
      id: 'sustainability',
      title: 'Sustainability',
      subtitle: 'Climate & Clean Energy',
      description:
        'Engineer solutions for water conservation, clean energy, waste reduction, and sustainable urban living.',
      iconName: 'leaf',
      accentColor: '#F97316',
    },
    {
      id: 'smart-cities',
      title: 'Smart Cities',
      subtitle: 'Urban Mobility & Heritage',
      description:
        'Transform civic infrastructure, public transit, heritage preservation, and citizen services for modern cities.',
      iconName: 'building-2',
      accentColor: '#D4A853',
    },
    {
      id: 'cybersecurity',
      title: 'Cybersecurity',
      subtitle: 'Trust, Privacy & Defense',
      description:
        'Strengthen digital resilience with threat detection, privacy-preserving systems, and secure-by-design tooling.',
      iconName: 'shield-check',
      accentColor: '#F97316',
    },
    {
      id: 'open-innovation',
      title: 'Open Innovation',
      subtitle: 'Unbounded Creativity',
      description:
        'Have a bold idea that spans multiple domains or invents a new category? Build it in the Open Innovation track.',
      iconName: 'sparkles',
      accentColor: '#D4A853',
    },
  ],
};
