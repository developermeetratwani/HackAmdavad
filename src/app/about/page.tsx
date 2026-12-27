import type { Metadata } from 'next';
import Link from 'next/link';
import OrganizingTeam from '@/components/team/team';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'About & Organizing Team',
  description:
    'Meet the student-led organizing team behind Amdavad Hacks 2027 — roles, bios, and contact details.',
  path: '/about',
});

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-on-black pt-24 pb-10 text-[#F7F0E4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <Link
          href="/#team"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#E8D5B5] hover:text-[#FB923C] transition-colors"
        >
          ← Back to Home
        </Link>
      </div>

      <OrganizingTeam />
    </main>
  );
}
