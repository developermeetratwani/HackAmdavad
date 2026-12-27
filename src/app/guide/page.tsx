import type { Metadata } from 'next';
import Link from 'next/link';
import HackathonGuidelines from '@/components/guidelines/hackathon-guidelines';
import Tracks from '@/components/tracks/tracks';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Rules, Judging Criteria & Tracks',
  description:
    'Complete eligibility requirements, submission rulebook, judging weights, Live Crowd Voting details, and innovation tracks for Amdavad Hacks 2027.',
  path: '/guide',
});

export default function GuidePage() {
  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-0">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 mb-2">
        <Link
          href="/#rules"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316] transition-colors"
        >
          ← Back to Home
        </Link>
      </div>

      <HackathonGuidelines />

      <div id="tracks" className="bg-on-black">
        <Tracks />
      </div>
    </main>
  );
}
