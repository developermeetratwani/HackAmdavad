import type { Metadata } from 'next';
import { DevMenu } from '@/components/dev/dev-menu';

export const metadata: Metadata = {
  title: 'Playground',
  robots: {
    index: false,
    follow: false,
  },
};

export default function DevLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <div className="flex flex-col min-h-screen">
        <DevMenu />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
