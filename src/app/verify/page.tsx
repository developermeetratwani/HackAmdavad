'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import Button from '@/components/ui/button';

interface VerifyResult {
  valid: boolean;
  reason?: string;
  error?: string;
  ticket?: {
    ticketId: string;
    fullName: string;
    organization: string;
    role: string;
    teamCode: string;
    teamName: string;
    trackTitle: string;
    tshirtSize: string;
    dietaryPreference: string;
    paymentStatus: string;
    checkedIn: boolean;
  };
}

function VerifyInner() {
  const sp = useSearchParams();
  const ticket = sp.get('ticket') || '';
  const sig = sp.get('sig') || '';
  const [res, setRes] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkinMsg, setCheckinMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/auth')
      .then((r) => r.json() as Promise<{ authenticated?: boolean }>)
      .then((d) => setIsAdmin(Boolean(d.authenticated)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!ticket || !sig) {
      setLoading(false);
      return;
    }
    fetch(
      `/api/verify?ticket=${encodeURIComponent(ticket)}&sig=${encodeURIComponent(sig)}`
    )
      .then((r) => r.json() as Promise<VerifyResult>)
      .then((d) => setRes(d))
      .catch(() =>
        setRes({ valid: false, error: 'Verification request failed.' })
      )
      .finally(() => setLoading(false));
  }, [ticket, sig]);

  const handleAdminCheckinToggle = async () => {
    if (!res?.ticket) return;
    setCheckingIn(true);
    setCheckinMsg(null);
    try {
      const nextCheckedIn = !res.ticket.checkedIn;
      const resp = await fetch('/api/admin/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: res.ticket.ticketId,
          qrSignature: sig,
          checkedIn: nextCheckedIn,
        }),
      });
      const json = (await resp.json()) as {
        ok?: boolean;
        checkedIn?: boolean;
        error?: string;
      };
      if (resp.ok && json.ok) {
        setRes((prev) =>
          prev?.ticket
            ? {
                ...prev,
                ticket: { ...prev.ticket, checkedIn: Boolean(json.checkedIn) },
              }
            : prev
        );
        setCheckinMsg(
          json.checkedIn
            ? 'Participant checked in!'
            : 'Check-in status reverted.'
        );
      } else {
        setCheckinMsg(json.error || 'Could not update check-in status.');
      }
    } catch {
      setCheckinMsg('Network error updating check-in.');
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FFF9F0] pt-28 pb-16 px-4">
      <div className="max-w-lg mx-auto rounded-3xl border-2 border-[#D4A853] bg-white p-8 shadow-xl text-center space-y-5">
        {loading ? (
          <div className="py-8">
            <div className="loader mx-auto mb-3" />
            <p className="text-sm text-[#524a40]">
              Verifying cryptographic QR signature...
            </p>
          </div>
        ) : !ticket || !sig ? (
          <>
            <ShieldAlert className="size-12 text-amber-600 mx-auto" />
            <h1 className="font-bold text-xl text-[#171717]">
              Scan a Participant QR Pass
            </h1>
            <p className="text-sm text-[#524a40]">
              This endpoint verifies signed Amdavad Hacks 2027 QR check-in
              passes.
            </p>
            <Link href="/maxcheco">
              <Button variant="primary">Open Organizer Check-In</Button>
            </Link>
          </>
        ) : res?.valid && res.ticket ? (
          <>
            <div className="w-16 h-16 rounded-full bg-[#16A34A] text-white flex items-center justify-center mx-auto">
              <ShieldCheck className="size-9" />
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-green-100 text-green-800 text-xs font-bold uppercase">
              Authentic E-Ticket Verified
            </span>
            <h1 className="font-extrabold text-2xl text-[#171717]">
              {res.ticket.fullName}
            </h1>
            <div className="rounded-2xl bg-[#FFF9F0] border border-[#E8D5B5] p-4 text-left text-sm space-y-1.5">
              <p>
                <strong>Ticket ID:</strong> <code>{res.ticket.ticketId}</code>
              </p>
              <p>
                <strong>Team:</strong> {res.ticket.teamName} (
                <code>{res.ticket.teamCode}</code>)
              </p>
              <p>
                <strong>Track:</strong> {res.ticket.trackTitle}
              </p>
              <p>
                <strong>Organization:</strong> {res.ticket.organization}
              </p>
              <p>
                <strong>T-Shirt / Diet:</strong> {res.ticket.tshirtSize} •{' '}
                {res.ticket.dietaryPreference.toUpperCase()}
              </p>
              <p className="flex items-center gap-1.5 pt-1">
                <CheckCircle2 className="size-4 text-[#16A34A]" />
                <span>
                  Status:{' '}
                  <strong>
                    {res.ticket.checkedIn
                      ? 'ALREADY CHECKED IN'
                      : 'READY FOR CHECK-IN'}
                  </strong>
                </span>
              </p>
            </div>
            {checkinMsg && (
              <div
                role="status"
                className="rounded-xl bg-[#FFF3DF] border border-[#D4A853] px-4 py-2 text-xs font-bold text-[#9A3412]"
              >
                {checkinMsg}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {isAdmin && (
                <Button
                  type="button"
                  variant="primary"
                  disabled={checkingIn}
                  onClick={() => void handleAdminCheckinToggle()}
                  className="font-bold"
                >
                  {checkingIn
                    ? 'Updating...'
                    : res.ticket.checkedIn
                      ? 'Undo Check-In'
                      : 'Check In Participant Now'}
                </Button>
              )}
              <Link href="/maxcheco">
                <Button variant={isAdmin ? 'secondary' : 'primary'}>
                  Manage Check-In in Admin Console
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <ShieldAlert className="size-12 text-red-600 mx-auto" />
            <h1 className="font-bold text-2xl text-red-700">
              Invalid QR Ticket
            </h1>
            <p className="text-sm text-[#524a40]">
              {res?.reason || res?.error || 'Signature could not be verified.'}
            </p>
          </>
        )}
      </div>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FFF9F0] flex items-center justify-center">
          <div className="loader" />
        </div>
      }
    >
      <VerifyInner />
    </Suspense>
  );
}
