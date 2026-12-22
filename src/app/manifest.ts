import type { MetadataRoute } from 'next';
import { EVENT_CONFIG } from '@/config/event';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: EVENT_CONFIG.name,
    short_name: EVENT_CONFIG.shortName,
    description: `${EVENT_CONFIG.name} — ${EVENT_CONFIG.tagline} Student-led hybrid hackathon in ${EVENT_CONFIG.location}.`,
    start_url: '/',
    display: 'standalone',
    background_color: '#FFF9F0',
    theme_color: '#F97316',
    icons: [
      {
        src: '/amdavad-avatar.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
