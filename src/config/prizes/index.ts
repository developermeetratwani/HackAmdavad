import { EVENT_CONFIG } from '@/config/event';

export const prizeHeader = {
  title: 'PRIZES & REWARDS',
  headline: EVENT_CONFIG.prizePoolHeadline,
  availabilityLabel: 'Grand Prizes Available',
  declarationStatus: 'To Be Declared Later',
  subtitle:
    'Grand prizes are available for standout teams and track innovators — with total rewards worth up to ₹15+ Lakhs. Official prize details and category breakdowns will be declared later.',
};

export interface RewardHighlight {
  id: string;
  badge: string;
  title: string;
  description: string;
  iconName: 'trophy' | 'gift' | 'cloud' | 'award';
}

export const rewardHighlights: RewardHighlight[] = [
  {
    id: 'grand-prizes',
    badge: 'Grand Finale',
    title: 'Grand Prizes Available',
    description:
      'Exciting grand prizes and gifts worth up to ₹15+ Lakhs await top-performing teams. Full breakdown to be declared later.',
    iconName: 'trophy',
  },
  {
    id: 'gifts-gear',
    badge: 'Gifts & Gear',
    title: 'Curated Gifts & Tech Products',
    description:
      'Curated gifts, developer hardware, and official Amdavad Hacks 2027 merchandise — details to be announced.',
    iconName: 'gift',
  },
  {
    id: 'credits',
    badge: 'Builder Perks',
    title: 'Software & Cloud Credits',
    description:
      'Partner developer tools, API credits, and cloud resources to support finalists beyond the hackathon.',
    iconName: 'cloud',
  },
  {
    id: 'certificates',
    badge: 'Recognition',
    title: 'Certificates & Honours',
    description:
      'Verified certificates of achievement and participation for qualifiers and grand finalists.',
    iconName: 'award',
  },
];
