'use client';

import Link from 'next/link';

import Typography from '@/components/Typography';
import Button from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-surface-page flex items-center justify-center px-4 pt-16">
      <div className="text-center max-w-2xl mx-auto">
        <div className="mb-6">
          <Typography.H1 className="text-[7rem] sm:text-[10rem] md:text-[12rem] font-grutch-shaded text-[#F97316] leading-none mb-0">
            404
          </Typography.H1>
        </div>
        <Typography.H2 className="text-ink-primary mb-4 font-averta-std">
          Page Not Found
        </Typography.H2>
        <Typography.Lead className="text-ink-secondary mb-8 max-w-md mx-auto">
          Oops! The page you&apos;re looking for seems to have wandered off into
          the digital void. Don&apos;t worry, even the best hackers get lost
          sometimes.
        </Typography.Lead>
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link href="/">
            <Button className="min-w-[160px] py-2.5 text-white font-semibold">
              Go Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
