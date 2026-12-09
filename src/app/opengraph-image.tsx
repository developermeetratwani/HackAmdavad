import { renderSocialImage } from '@/lib/social-image';

export const alt =
  'Amdavad Hacks 2027 — Where Heritage Meets Innovation. Hybrid Hackathon in Ahmedabad, Gujarat.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return renderSocialImage();
}
