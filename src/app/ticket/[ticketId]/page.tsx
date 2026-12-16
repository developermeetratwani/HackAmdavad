import type { Metadata } from 'next';
import { TicketClient } from '@/components/pages/ticket-client';
import { createPageMetadata } from '@/config/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Official E-Ticket',
  description:
    'View and print your official Amdavad Hacks 2027 QR Confirmation Ticket.',
  path: '/ticket',
  noIndex: true,
});

export default async function TicketPage(props: {
  params: Promise<{ ticketId: string }>;
  searchParams: Promise<{ key?: string }>;
}) {
  const { ticketId } = await props.params;
  const sp = await props.searchParams;
  return (
    <TicketClient
      ticketId={decodeURIComponent(ticketId)}
      accessKey={sp.key || ''}
    />
  );
}
