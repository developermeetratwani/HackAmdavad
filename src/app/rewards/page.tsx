import type { Metadata } from 'next';
import Link from 'next/link';
import Prizes from '@/components/prizes/prizes';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Prizes & Rewards',
  description:
    'Explore the full prize pool, curated gifts, tech products, cloud credits, and certificates available at Amdavad Hacks 2027.',
  path: '/rewards',
});

export default function RewardsPage() {
  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 mb-2">
        <Link
          href="/#prizes"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316] transition-colors"
        >
          ← Back to Home
        </Link>
      </div>

      <Prizes />
    </main>
  );
}
