import type { Metadata } from 'next';
import Link from 'next/link';
import { FaqList } from '@/components/faq/faq-list';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Frequently Asked Questions',
  description:
    'All FAQs for Amdavad Hacks 2027 covering eligibility, fees, team size, hybrid rounds, judging, perks, and contact details.',
  path: '/faqs',
});

export default function FaqsPage() {
  return (
    <main className="min-h-screen bg-on-black pt-24 pb-10 text-[#F7F0E4]">
      <div className="max-w-5xl mx-auto px-4 sm:px-8">
        <Link
          href="/#faqs"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#E8D5B5] hover:text-[#FB923C] transition-colors"
        >
          ← Back to Home
        </Link>
      </div>

      <FaqList />
    </main>
  );
}
