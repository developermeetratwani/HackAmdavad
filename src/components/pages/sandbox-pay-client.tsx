'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  Landmark,
  QrCode,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';

interface OrderSummary {
  status: string;
  amountInr: number;
  seatsPurchased: number;
  payerName: string;
  payerEmail: string;
  teamCode: string | null;
  purpose: string | null;
  providerMode: string;
}

export function SandboxPayClient({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [order, setOrder] = useState<OrderSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [method, setMethod] = useState<
    'UPI_QR' | 'UPI_ID' | 'CARD' | 'NETBANKING'
  >('UPI_QR');
  const [upiId, setUpiId] = useState('builder@ybl');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/payments/status?orderId=${encodeURIComponent(orderId)}`)
      .then((r) => r.json() as Promise<OrderSummary & { error?: string }>)
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setOrder(data);
          if (data.status === 'COMPLETED' || data.status === 'FAILED') {
            router.replace(
              `/payment/status?orderId=${encodeURIComponent(orderId)}`
            );
          }
        }
      })
      .catch(() => setError('Unable to load order details.'))
      .finally(() => setLoading(false));
  }, [orderId, router]);

  const handleAction = async (outcome: 'COMPLETED' | 'FAILED' | 'PENDING') => {
    setProcessing(true);
    setError(null);
    try {
      const methodLabel =
        method === 'UPI_ID' ? `SIM_UPI_${upiId}` : `SIM_${method}`;
      const res = await fetch('/api/payments/sandbox/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantOrderId: orderId,
          outcome,
          methodDetail: methodLabel,
        }),
      });
      const data = (await res.json()) as {
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok || !data.redirectTo) {
        setError(data.error || 'Unable to process simulated payment.');
        setProcessing(false);
        return;
      }
      router.push(data.redirectTo);
    } catch {
      setError('Network error while settling sandbox payment.');
      setProcessing(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f5f1fa] pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-xl mx-auto">
        <div className="mb-4 rounded-2xl border border-[#5F259F]/30 bg-surface-card px-4 py-3 text-xs text-ink-primary flex items-start gap-2.5 shadow-sm">
          <AlertTriangle className="size-4 text-[#5F259F] dark:text-[#C4A1FF] shrink-0 mt-0.5" />
          <div>
            <strong>PhonePe Sandbox Simulator Active:</strong> Real PhonePe keys
            are not active yet. Use this test checkout to verify ticket
            generation, WhatsApp team invites, MongoDB storage, and confirmation
            emails. Add live PhonePe keys anytime in{' '}
            <Link
              href="/admin"
              className="text-[#5F259F] dark:text-[#C4A1FF] font-bold underline"
            >
              /admin
            </Link>
            .
          </div>
        </div>

        <div className="rounded-3xl bg-surface-card border border-[#e5daf2] dark:border-[#5F259F]/40 shadow-xl overflow-hidden">
          {/* PhonePe Header */}
          <div className="bg-[#5F259F] text-white px-6 py-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-surface-card text-[#5F259F] dark:text-[#C4A1FF] flex items-center justify-center font-extrabold text-xl">
                पे
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-purple-200 font-semibold">
                  PhonePe Payment Gateway (Sandbox)
                </p>
                <h1 className="font-bold text-lg">Amdavad Hacks 2027</h1>
              </div>
            </div>
            {order && (
              <div className="text-right">
                <p className="text-[11px] text-purple-200">Amount</p>
                <p className="text-2xl font-extrabold flex items-center justify-end">
                  <IndianRupee className="size-5" />
                  {order.amountInr}
                </p>
              </div>
            )}
          </div>

          <div className="p-6 space-y-5">
            {loading ? (
              <div className="py-12 flex flex-col items-center gap-3">
                <div className="loader" />
                <p className="text-sm text-ink-secondary">
                  Loading PhonePe checkout...
                </p>
              </div>
            ) : error && !order ? (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-200 p-4 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            ) : order ? (
              <>
                <div className="rounded-xl bg-[#faf7ff] border border-[#e5daf2] dark:border-[#5F259F]/40 p-3.5 text-xs text-ink-primary grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-ink-muted">Order ID:</span>{' '}
                    <strong className="font-mono">{orderId}</strong>
                  </div>
                  <div>
                    <span className="text-ink-muted">Team Code:</span>{' '}
                    <strong>{order.teamCode}</strong>
                  </div>
                  <div>
                    <span className="text-ink-muted">Payer:</span>{' '}
                    <strong>{order.payerName}</strong>
                  </div>
                  <div>
                    <span className="text-ink-muted">Tickets:</span>{' '}
                    <strong>
                      {order.seatsPurchased} × ₹
                      {Math.round(
                        order.amountInr / Math.max(1, order.seatsPurchased)
                      )}{' '}
                      = ₹{order.amountInr}
                    </strong>
                  </div>
                </div>

                {/* Method Tabs */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-2">
                    Select Payment Method
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      {
                        id: 'UPI_QR' as const,
                        label: 'UPI QR',
                        icon: <QrCode className="size-4" />,
                      },
                      {
                        id: 'UPI_ID' as const,
                        label: 'UPI ID',
                        icon: <Smartphone className="size-4" />,
                      },
                      {
                        id: 'CARD' as const,
                        label: 'Card',
                        icon: <CreditCard className="size-4" />,
                      },
                      {
                        id: 'NETBANKING' as const,
                        label: 'NetBanking',
                        icon: <Landmark className="size-4" />,
                      },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setMethod(tab.id)}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          method === tab.id
                            ? 'bg-[#5F259F] text-white border-[#5F259F]'
                            : 'bg-surface-card text-ink-primary border-[#e5daf2] dark:border-[#5F259F]/40 hover:border-[#5F259F]'
                        }`}
                      >
                        {tab.icon}
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {method === 'UPI_QR' && (
                  <div className="rounded-2xl border border-dashed border-[#5F259F]/40 bg-[#faf7ff] p-5 text-center space-y-2">
                    <div className="w-28 h-28 mx-auto rounded-xl bg-surface-card border border-[#e5daf2] dark:border-[#5F259F]/40 flex items-center justify-center">
                      <QrCode className="size-20 text-[#5F259F] dark:text-[#C4A1FF]" />
                    </div>
                    <p className="text-xs text-ink-secondary">
                      Simulated PhonePe Dynamic UPI QR for ₹{order.amountInr}
                    </p>
                  </div>
                )}

                {method === 'UPI_ID' && (
                  <div>
                    <label
                      htmlFor="sim-upi"
                      className="block text-xs font-bold text-ink-primary mb-1.5"
                    >
                      Enter Test UPI ID
                    </label>
                    <input
                      id="sim-upi"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#d6c8eb] dark:border-[#5F259F]/55 text-sm"
                    />
                  </div>
                )}

                {error && (
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-200 p-3 text-xs text-red-700 dark:text-red-300 font-semibold">
                    {error}
                  </div>
                )}

                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleAction('COMPLETED')}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#5F259F] hover:bg-[#4e1d84] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    <CheckCircle2 className="size-4" />
                    <span>
                      {processing
                        ? 'Finalizing Ticket...'
                        : `Pay ₹${order.amountInr} (Simulate Success)`}
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => handleAction('PENDING')}
                      className="py-2.5 px-3 rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-amber-100"
                    >
                      <Clock className="size-3.5" />
                      <span>Simulate Pending</span>
                    </button>
                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => handleAction('FAILED')}
                      className="py-2.5 px-3 rounded-xl border border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/55 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-red-100"
                    >
                      <XCircle className="size-3.5" />
                      <span>Simulate Failure</span>
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-center text-ink-muted flex items-center justify-center gap-1.5 pt-1">
                  <ShieldCheck className="size-3.5 text-[#5F259F] dark:text-[#C4A1FF]" />
                  <span>Encrypted PhonePe Sandbox Verification Flow</span>
                </p>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}
